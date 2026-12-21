(() => {
  'use strict';

  const modes = ['snake', 'sms', 'tune'];
  const menuNames = ['ЗМЕЙКА', 'СООБЩЕНИЯ', 'МЕЛОДИЯ'];
  const state = { mode: 'menu', selected: 0, sms: '', upper: false };
  const screen = document.getElementById('screen-content');
  const screenLabel = document.getElementById('screen-label');
  const softLeft = document.getElementById('soft-left');
  const softRight = document.getElementById('soft-right');
  const selectKey = document.getElementById('select-key');
  const soundButton = document.getElementById('sound-toggle');
  const audioStatus = document.getElementById('audio-status');
  const waveHeights = [18, 30, 45, 28, 54, 72, 40, 62, 88, 52, 72, 100, 66, 82, 48, 70, 38, 58, 34, 48, 24, 35, 18];
  const waveMarkup = () => waveHeights.map(height => `<i class='wave-bar' style='--idle:${height}%'></i>`).join('');
  document.getElementById('preview-wave').innerHTML = waveMarkup();

  let lastTap = null;
  let game = freshGame();
  let gameTimer = null;
  let audioContext = null;
  let analyser = null;
  let frequencies = null;
  let oscillators = [];
  let playing = false;
  let audioGeneration = 0;
  let audioTimer = null;
  let animationFrame = null;

  function freshGame() {
    return { body: [{ x: 6, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 4 }], direction: { x: 1, y: 0 }, queued: { x: 1, y: 0 }, food: { x: 12, y: 4 }, score: 0, status: 'ready' };
  }

  function render() {
    const labels = { menu: 'МЕНЮ', snake: 'ИГРА', sms: 'СООБЩЕНИЕ', tune: 'МЕЛОДИЯ' };
    screenLabel.textContent = labels[state.mode];
    if (state.mode === 'menu') {
      screen.innerHTML = `<div class='menu-caption'><span>ГЛАВНОЕ МЕНЮ</span><span>${state.selected + 1}/3</span></div>` + menuNames.map((name, index) => `<button type='button' class='menu-item ${index === state.selected ? 'is-selected' : ''}' data-menu='${index}'><span>0${index + 1}</span><b>${name}</b><span>${index === state.selected ? '▶' : ''}</span></button>`).join('');
      screen.querySelectorAll('[data-menu]').forEach(button => button.addEventListener('click', () => openMode(modes[Number(button.dataset.menu)])));
      softLeft.textContent = 'ВЫБРАТЬ';
      softRight.textContent = 'НАЗАД';
    } else if (state.mode === 'snake') {
      const hints = { ready: 'НАЖМИТЕ СТАРТ', playing: 'СТРЕЛКИ ИЛИ 2 4 6 8', paused: 'ПАУЗА', over: 'ИГРА ОКОНЧЕНА', won: 'ПОБЕДА!' };
      screen.innerHTML = `<div class='game-heading'><span>ЗМЕЙКА</span><span>СЧЁТ <span id='snake-score'>${String(game.score).padStart(2, '0')}</span></span></div><canvas id='snake-canvas' class='game-canvas' width='144' height='72' aria-label='Игровое поле Змейки'></canvas><div class='lcd-note'>${hints[game.status]}</div>`;
      softLeft.textContent = game.status === 'playing' ? 'ПАУЗА' : game.status === 'paused' ? 'ПРОДОЛЖ.' : game.status === 'ready' ? 'СТАРТ' : 'СНОВА';
      softRight.textContent = 'НАЗАД';
      drawGame();
    } else if (state.mode === 'sms') {
      screen.innerHTML = `<div class='sms-heading'><span>НОВОЕ SMS</span><span id='sms-count'></span></div><textarea id='sms-text' class='sms-input' maxlength='160' placeholder='Ваше сообщение...' aria-label='Текст SMS'></textarea><div class='sms-meta'><span>C — УДАЛИТЬ</span><span id='sms-case'></span></div>`;
      const input = document.getElementById('sms-text');
      input.value = state.sms;
      input.addEventListener('input', () => { state.sms = input.value; lastTap = null; updateSms(); });
      input.addEventListener('click', () => { lastTap = null; });
      updateSms();
      softLeft.textContent = 'ГОТОВО';
      softRight.textContent = 'C: СТЕРЕТЬ';
    } else {
      screen.innerHTML = `<div class='tune-heading'>КЛАССИЧЕСКИЙ<small>РИНГТОН 01</small></div><div class='wave lcd-wave' aria-hidden='true'>${waveMarkup()}</div><div class='tune-status' id='tune-status'></div>`;
      softRight.textContent = 'НАЗАД';
      syncAudioUI();
    }
    const active = state.mode === 'menu' ? modes[state.selected] : state.mode;
    document.querySelectorAll('.mode-card').forEach(button => {
      const selected = button.dataset.mode === active;
      button.classList.toggle('is-active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
  }

  function focusControls(mode) {
    if (mode === 'sms' && window.matchMedia && window.matchMedia('(pointer: fine)').matches) {
      requestAnimationFrame(() => {
        const input = document.getElementById('sms-text');
        if (state.mode === 'sms' && input) input.focus({ preventScroll: true });
      });
    } else {
      selectKey.focus({ preventScroll: true });
    }
  }

  function openMode(mode) {
    if (!modes.includes(mode)) return;
    if (mode !== 'snake') pauseGame();
    if (mode !== 'tune') stopTune();
    state.mode = mode;
    state.selected = modes.indexOf(mode);
    lastTap = null;
    render();
    focusControls(mode);
  }

  function goHome() {
    pauseGame();
    stopTune();
    state.mode = 'menu';
    lastTap = null;
    render();
    selectKey.focus({ preventScroll: true });
  }

  function activate() {
    if (state.mode === 'menu') openMode(modes[state.selected]);
    else if (state.mode === 'snake') toggleGame();
    else if (state.mode === 'sms') goHome();
    else toggleTune();
  }

  function direction(name) {
    if (state.mode === 'menu') {
      const delta = name === 'up' || name === 'left' ? -1 : 1;
      state.selected = (state.selected + delta + modes.length) % modes.length;
      render();
    } else if (state.mode === 'snake') {
      const vectors = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
      const next = vectors[name];
      if (next && !(next.x === -game.direction.x && next.y === -game.direction.y)) game.queued = next;
    }
  }

  function pauseGame() {
    if (gameTimer !== null) clearInterval(gameTimer);
    gameTimer = null;
    if (game.status === 'playing') game.status = 'paused';
  }

  function toggleGame() {
    if (game.status === 'playing') {
      pauseGame();
    } else {
      if (game.status === 'over' || game.status === 'won') game = freshGame();
      game.status = 'playing';
      gameTimer = setInterval(stepGame, 165);
    }
    render();
  }

  function stepGame() {
    game.direction = game.queued;
    const head = { x: game.body[0].x + game.direction.x, y: game.body[0].y + game.direction.y };
    const grows = head.x === game.food.x && head.y === game.food.y;
    const occupied = grows ? game.body : game.body.slice(0, -1);
    if (head.x < 0 || head.x >= 18 || head.y < 0 || head.y >= 9 || occupied.some(part => part.x === head.x && part.y === head.y)) {
      pauseGame();
      game.status = 'over';
      render();
      return;
    }
    game.body.unshift(head);
    if (grows) {
      game.score += 1;
      const free = [];
      for (let y = 0; y < 9; y += 1) for (let x = 0; x < 18; x += 1) {
        if (!game.body.some(part => part.x === x && part.y === y)) free.push({ x, y });
      }
      if (!free.length) {
        pauseGame();
        game.status = 'won';
        render();
        return;
      }
      game.food = free[Math.floor(Math.random() * free.length)];
    } else {
      game.body.pop();
    }
    const score = document.getElementById('snake-score');
    if (score) score.textContent = String(game.score).padStart(2, '0');
    drawGame();
  }

  function drawGame() {
    const canvas = document.getElementById('snake-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#b8ce91';
    ctx.fillRect(0, 0, 144, 72);
    ctx.fillStyle = 'rgba(43, 69, 40, .12)';
    for (let y = 0; y < 9; y += 1) for (let x = 0; x < 18; x += 1) ctx.fillRect(x * 8, y * 8, 1, 1);
    ctx.fillStyle = '#304a2f';
    game.body.forEach(part => ctx.fillRect(part.x * 8 + 1, part.y * 8 + 1, 6, 6));
    ctx.fillRect(game.food.x * 8 + 3, game.food.y * 8 + 1, 2, 6);
    ctx.fillRect(game.food.x * 8 + 1, game.food.y * 8 + 3, 6, 2);
    ctx.fillStyle = '#c9dc9e';
    ctx.fillRect(game.body[0].x * 8 + 4, game.body[0].y * 8 + 2, 1, 1);
  }

  function updateSms() {
    const count = document.getElementById('sms-count');
    const letterCase = document.getElementById('sms-case');
    if (count) count.textContent = `${state.sms.length}/160`;
    if (letterCase) letterCase.textContent = state.upper ? 'АБВ' : 'абв';
  }

  function typePadKey(key) {
    const input = document.getElementById('sms-text');
    if (!input) return;
    if (key === '#') {
      state.upper = !state.upper;
      lastTap = null;
      updateSms();
      return;
    }
    const groups = { '1': '.,!?1', '2': 'абвг2', '3': 'деёжз3', '4': 'ийкл4', '5': 'мноп5', '6': 'рсту6', '7': 'фхцч7', '8': 'шщъы8', '9': 'ьэюя9', '0': ' 0', '*': '+-*' };
    const chars = groups[key];
    if (!chars) return;
    let start = input.selectionStart;
    let end = input.selectionEnd;
    const now = Date.now();
    const same = lastTap && lastTap.key === key && now - lastTap.time < 1000 && start === end && start === lastTap.position + 1 && state.sms.charAt(lastTap.position) === lastTap.character;
    const cycle = same ? (lastTap.cycle + 1) % chars.length : 0;
    let character = chars.charAt(cycle);
    if (state.upper) character = character.toUpperCase();
    if (same) { start = lastTap.position; end = start + 1; }
    if (state.sms.length - (end - start) + character.length > 160) return;
    state.sms = state.sms.slice(0, start) + character + state.sms.slice(end);
    input.value = state.sms;
    input.setSelectionRange(start + character.length, start + character.length);
    lastTap = { key, position: start, cycle, character, time: now };
    updateSms();
  }

  function deleteSms() {
    const input = document.getElementById('sms-text');
    if (!input) return;
    let start = input.selectionStart;
    const end = input.selectionEnd;
    if (start === end && start > 0) {
      const previous = Array.from(state.sms.slice(0, start)).pop();
      start -= previous.length;
    }
    state.sms = state.sms.slice(0, start) + state.sms.slice(end);
    input.value = state.sms;
    input.setSelectionRange(start, start);
    lastTap = null;
    updateSms();
  }

  function handleNumber(key) {
    if (state.mode === 'sms') typePadKey(key);
    else if (state.mode === 'menu' && ['1', '2', '3'].includes(key)) openMode(modes[Number(key) - 1]);
    else if (state.mode === 'snake') {
      const keys = { '2': 'up', '4': 'left', '6': 'right', '8': 'down' };
      if (keys[key]) direction(keys[key]);
      else if (key === '5') toggleGame();
    }
  }

  function syncAudioUI(message) {
    soundButton.querySelector('span').textContent = playing ? 'Ⅱ' : '▶';
    soundButton.setAttribute('aria-label', playing ? 'Остановить рингтон' : 'Включить классический рингтон');
    audioStatus.textContent = message || (playing ? 'ИГРАЕТ' : 'НАЖМИТЕ PLAY');
    const tuneStatus = document.getElementById('tune-status');
    if (tuneStatus) tuneStatus.textContent = message || (playing ? 'ЗВУЧИТ МЕЛОДИЯ' : 'НАЖМИТЕ ИГРАТЬ');
    if (state.mode === 'tune') softLeft.textContent = playing ? 'СТОП' : 'ИГРАТЬ';
  }

  function stopTune() {
    audioGeneration += 1;
    playing = false;
    if (audioTimer !== null) clearTimeout(audioTimer);
    if (animationFrame !== null) cancelAnimationFrame(animationFrame);
    audioTimer = null;
    animationFrame = null;
    oscillators.forEach(oscillator => { try { oscillator.stop(); } catch (_) {} });
    oscillators = [];
    document.querySelectorAll('.wave-bar').forEach(bar => bar.style.removeProperty('height'));
    syncAudioUI();
  }

  function animateWave() {
    if (!playing || !analyser) return;
    analyser.getByteFrequencyData(frequencies);
    document.querySelectorAll('.wave').forEach(wave => {
      const bars = wave.querySelectorAll('.wave-bar');
      bars.forEach((bar, index) => {
        const mirrored = Math.min(index, bars.length - 1 - index);
        const bin = Math.min(frequencies.length - 1, 1 + Math.floor(mirrored * .65));
        bar.style.height = `${Math.max(9, Math.round(frequencies[bin] / 255 * 100))}%`;
      });
    });
    animationFrame = requestAnimationFrame(animateWave);
  }

  async function toggleTune() {
    if (playing) { stopTune(); return; }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) { syncAudioUI('ЗВУК НЕДОСТУПЕН'); return; }
    const generation = ++audioGeneration;
    playing = true;
    syncAudioUI();
    try {
      if (!audioContext) {
        audioContext = new AudioContextClass();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        frequencies = new Uint8Array(analyser.frequencyBinCount);
        const master = audioContext.createGain();
        master.gain.value = .45;
        analyser.connect(master);
        master.connect(audioContext.destination);
      }
      await audioContext.resume();
      if (generation !== audioGeneration || !playing) return;
      const melody = [[659.25, .16], [587.33, .16], [369.99, .32], [415.30, .32], [554.37, .16], [493.88, .16], [293.66, .32], [329.63, .32], [493.88, .16], [440, .16], [277.18, .32], [329.63, .32], [440, .52]];
      let time = audioContext.currentTime + .04;
      melody.forEach(([frequency, duration]) => {
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();
        oscillator.type = 'square';
        oscillator.frequency.value = frequency;
        envelope.gain.setValueAtTime(.0001, time);
        envelope.gain.exponentialRampToValueAtTime(.09, time + .01);
        envelope.gain.setValueAtTime(.09, time + duration - .035);
        envelope.gain.exponentialRampToValueAtTime(.0001, time + duration - .005);
        oscillator.connect(envelope);
        envelope.connect(analyser);
        oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
        oscillator.start(time);
        oscillator.stop(time + duration);
        oscillators.push(oscillator);
        time += duration;
      });
      audioTimer = setTimeout(() => { if (generation === audioGeneration) stopTune(); }, Math.max(0, (time - audioContext.currentTime) * 1000 + 50));
      animateWave();
    } catch (_) {
      if (generation === audioGeneration) { stopTune(); syncAudioUI('ЗВУК НЕДОСТУПЕН'); }
    }
  }

  document.querySelectorAll('.mode-card').forEach(button => button.addEventListener('click', () => openMode(button.dataset.mode)));
  document.querySelectorAll('[data-direction]').forEach(button => button.addEventListener('click', () => direction(button.dataset.direction)));
  document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => handleNumber(button.dataset.key)));
  selectKey.addEventListener('click', activate);
  document.getElementById('clear-key').addEventListener('click', () => { if (state.mode === 'sms') deleteSms(); else goHome(); });
  document.getElementById('home-key').addEventListener('click', goHome);
  soundButton.addEventListener('click', () => { if (state.mode !== 'tune') openMode('tune'); toggleTune(); });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); goHome(); return; }
    if (event.target instanceof HTMLTextAreaElement || event.ctrlKey || event.metaKey || event.altKey) return;
    if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) return;
    const arrows = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (arrows[event.key]) { event.preventDefault(); direction(arrows[event.key]); }
    else if (event.key === 'Backspace') { event.preventDefault(); if (state.mode === 'sms') deleteSms(); else goHome(); }
    else if (event.key === 'Enter') { event.preventDefault(); activate(); }
    else if (state.mode === 'sms' && event.key.length === 1) {
      event.preventDefault();
      const input = document.getElementById('sms-text');
      if (!input) return;
      const remaining = 160 - (input.value.length - (input.selectionEnd - input.selectionStart));
      if (event.key.length <= remaining) input.setRangeText(event.key, input.selectionStart, input.selectionEnd, 'end');
      state.sms = input.value;
      lastTap = null;
      updateSms();
      input.focus({ preventScroll: true });
    } else if (event.key.length === 1 && '0123456789*#'.includes(event.key)) {
      event.preventDefault();
      handleNumber(event.key);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pauseGame(); stopTune(); render(); }
  });
  render();
})();
