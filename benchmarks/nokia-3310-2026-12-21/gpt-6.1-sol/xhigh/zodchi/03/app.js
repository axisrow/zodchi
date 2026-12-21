(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];
  const read = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem(key, String(value)); } catch { /* Still works without storage. */ } };
  const pad = number => String(number).padStart(3, '0');
  const clock = seconds => '00:' + String(Math.max(0, Math.floor(seconds))).padStart(2, '0');
  let mode = 'snake';
  let toastTimer;
  function toast(message) {
    clearTimeout(toastTimer);
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3200);
  }

  // Monophonic sound, created only after a user gesture.
  let audio = null;
  let master = null;
  let muted = false;
  let volume = .45;
  const voices = new Set();
  function getAudio() {
    try {
      if (!audio) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return null;
        audio = new Audio();
        master = audio.createGain();
        master.gain.value = muted ? 0 : volume;
        master.connect(audio.destination);
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      return audio;
    } catch { return null; }
  }
  function tone(frequency, start, duration, level = .12) {
    if (!audio || !master) return;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    oscillator.type = 'square';
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(level, start + .006);
    envelope.gain.setValueAtTime(level, start + duration * .7);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(master);
    voices.add(oscillator);
    oscillator.onended = () => { voices.delete(oscillator); oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(start);
    oscillator.stop(start + duration + .01);
  }
  function clickSound() {
    if (muted || playing) return;
    const context = getAudio();
    if (context) tone(1050, context.currentTime, .035, .035);
  }
  function updateSound() {
    $('#sound-on-icon').hidden = muted;
    $('#sound-off-icon').hidden = !muted;
    $('#sound-toggle').setAttribute('aria-pressed', String(muted));
    const label = muted ? 'Включить звук' : 'Выключить звук';
    $('#sound-toggle').setAttribute('aria-label', label);
    $('#sound-toggle').title = label;
    if (master && audio) master.gain.setTargetAtTime(muted ? 0 : volume, audio.currentTime, .02);
  }
  $('#sound-toggle').addEventListener('click', () => { muted = !muted; if (!muted) getAudio(); updateSound(); });

  // Snake: one turn per tick, real collision detection, persistent high score.
  const gameCanvas = $('#snake-canvas');
  const game = gameCanvas.getContext('2d');
  const cols = 21, rows = 11, cell = 8;
  let snake = [], direction = {x: 1, y: 0}, nextDirection = {x: 1, y: 0};
  let food = {x: 15, y: 7};
  let score = 0;
  let best = Math.max(0, Number(read('nokia3310.best', 0)) || 0);
  let roundBest = best;
  let phase = 'ready';
  let gameTimer;
  let turnQueued = false;
  let speed = 2;
  const directions = {up: {x: 0, y: -1}, down: {x: 0, y: 1}, left: {x: -1, y: 0}, right: {x: 1, y: 0}};
  function drawSnake() {
    game.fillStyle = '#adbd83';
    game.fillRect(0, 0, 168, 88);
    game.fillStyle = '#293b250d';
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) game.fillRect(x * cell + 3, y * cell + 3, 1, 1);
    game.fillStyle = '#293b25';
    snake.forEach((part, index) => {
      game.fillRect(part.x * cell + 1, part.y * cell + 1, 7, 7);
      if (index > 0) {
        game.fillStyle = '#adbd83';
        game.fillRect(part.x * cell + 3, part.y * cell + 3, 2, 2);
        game.fillStyle = '#293b25';
      }
    });
    if (snake[0]) {
      const head = snake[0];
      game.fillStyle = '#adbd83';
      if (direction.x) {
        const eyeX = head.x * cell + (direction.x > 0 ? 5 : 2);
        game.fillRect(eyeX, head.y * cell + 2, 1, 1);
        game.fillRect(eyeX, head.y * cell + 5, 1, 1);
      } else {
        const eyeY = head.y * cell + (direction.y > 0 ? 5 : 2);
        game.fillRect(head.x * cell + 2, eyeY, 1, 1);
        game.fillRect(head.x * cell + 5, eyeY, 1, 1);
      }
    }
    if (food) {
      game.fillStyle = '#293b25';
      game.fillRect(food.x * cell + 2, food.y * cell + 3, 5, 4);
      game.fillRect(food.x * cell + 3, food.y * cell + 2, 3, 5);
      game.fillRect(food.x * cell + 4, food.y * cell, 2, 2);
      game.fillStyle = '#adbd83';
      game.fillRect(food.x * cell + 3, food.y * cell + 3, 1, 1);
    }
  }
  function softKeys() {
    const labels = mode === 'snake'
      ? [phase === 'running' ? 'Пауза' : phase === 'paused' ? 'Дальше' : phase === 'over' ? 'Ещё раз' : 'Играть', 'Назад']
      : mode === 'sms' ? ['Отправ.', draft ? 'Стереть' : 'Назад'] : [playing ? 'Стоп' : 'Играть', 'Назад'];
    $('#soft-left').textContent = labels[0];
    $('#soft-right').textContent = labels[1];
  }
  function updateGame() {
    $('#lcd-score').textContent = pad(score);
    $('#lcd-best').textContent = pad(best);
    $('#best-score').textContent = pad(best);
    $('#game-overlay').hidden = phase === 'running';
    $('#game-overlay').classList.toggle('is-ready', phase === 'ready');
    $('#game-heading').textContent = phase === 'ready' ? 'ЗМЕЙКА II' : phase === 'paused' ? 'ПАУЗА' : 'КОНЕЦ ИГРЫ';
    $('#game-prompt').textContent = phase === 'ready' ? 'НАЖМИ NAVI' : phase === 'paused' ? 'NAVI — ПРОДОЛЖИТЬ' : 'СЧЁТ ' + pad(score) + ' · ЕЩЁ РАЗ?';
    softKeys();
  }
  function resetSnake() {
    clearTimeout(gameTimer);
    snake = [{x: 9, y: 7}, {x: 8, y: 7}, {x: 7, y: 7}, {x: 6, y: 7}, {x: 5, y: 7}, {x: 4, y: 7}, {x: 4, y: 8}, {x: 4, y: 9}];
    direction = {x: 1, y: 0}; nextDirection = {...direction};
    food = {x: 15, y: 7}; score = 0; turnQueued = false; phase = 'ready';
    updateGame(); drawSnake();
  }
  function placeFood() {
    const free = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!snake.some(p => p.x === x && p.y === y)) free.push({x, y});
    food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }
  function endGame(won = false) {
    clearTimeout(gameTimer); phase = 'over'; updateGame();
    if (won) $('#game-heading').textContent = 'ТЫ ЛЕГЕНДА!';
    toast(won ? 'Всё поле ваше. Это победа!' : score > roundBest ? 'Новый рекорд: ' + score + ' очков!' : 'Ещё одна попытка? Navi — начать заново.');
  }
  function scheduleTick() {
    clearTimeout(gameTimer);
    if (phase === 'running') gameTimer = setTimeout(tick, Math.max(65, {1: 220, 2: 155, 3: 105}[speed] - Math.floor(score / 50) * 7));
  }
  function tick() {
    if (phase !== 'running') return;
    direction = {...nextDirection}; turnQueued = false;
    const head = {x: snake[0].x + direction.x, y: snake[0].y + direction.y};
    const eating = food && head.x === food.x && head.y === food.y;
    const body = eating ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || body.some(p => p.x === head.x && p.y === head.y)) { endGame(); return; }
    snake.unshift(head);
    if (eating) {
      score += 10;
      if (score > best) { best = score; save('nokia3310.best', best); }
      if (!muted) { const context = getAudio(); if (context) tone(1450, context.currentTime, .06, .045); }
      placeFood(); updateGame();
      if (!food) { drawSnake(); endGame(true); return; }
    } else snake.pop();
    drawSnake(); scheduleTick();
  }
  function startGame() {
    if (phase === 'ready' || phase === 'over') { resetSnake(); roundBest = best; }
    phase = 'running'; updateGame(); scheduleTick();
  }
  function pauseGame() { if (phase !== 'running') return; clearTimeout(gameTimer); phase = 'paused'; updateGame(); }
  function toggleGame() { if (phase === 'running') pauseGame(); else startGame(); }
  function turn(name) {
    if (!directions[name]) return;
    if (phase === 'ready' || phase === 'over') startGame();
    if (phase === 'paused') startGame();
    const next = directions[name];
    if (turnQueued || (next.x === -direction.x && next.y === -direction.y)) return;
    nextDirection = {...next}; turnQueued = true;
  }
  $$('.speed-options button').forEach(button => button.addEventListener('click', () => {
    speed = Number(button.dataset.speed);
    $$('.speed-options button').forEach(b => { b.classList.toggle('active', b === button); b.setAttribute('aria-pressed', String(b === button)); });
    $('#speed-name').textContent = {1: 'Не спешим', 2: 'Классика', 3: 'Хардкор'}[speed];
    if (phase === 'running') scheduleTick();
  }));
  $$('[data-direction]').forEach(button => button.addEventListener('click', () => turn(button.dataset.direction)));
  $('#game-overlay').addEventListener('click', () => { clickSound(); toggleGame(); });
  gameCanvas.addEventListener('click', () => { clickSound(); toggleGame(); });

  // Multi-tap Cyrillic composition, with a regular keyboard as an alternative.
  let draft = String(read('nokia3310.draft', '')).slice(0, 160);
  let uppercase = false;
  let tapKey = '', tapIndex = 0, lastTap = 0, tapTimer, sentTimer;
  const alphabet = {'1': '.,?!1', '2': 'абвг2', '3': 'дежз3', '4': 'ийкл4', '5': 'мноп5', '6': 'рсту6', '7': 'фхцч7', '8': 'шщъы8', '9': 'ьэюя9', '0': ' '};
  function commitTap() { clearTimeout(tapTimer); tapKey = ''; tapIndex = 0; }
  function renderSms() {
    clearTimeout(sentTimer);
    $('#sms-sent').hidden = true; $('#sms-writing').hidden = false;
    if ($('#sms-input').value !== draft) $('#sms-input').value = draft;
    $('#sms-count').textContent = draft.length;
    $('#lcd-sms-count').textContent = draft.length + ' / 160';
    $('#letter-case').textContent = uppercase ? 'АБВ' : 'абв';
    $('#screen-message').textContent = draft ? (draft.length > 78 ? '…' + draft.slice(-77) : draft) : 'Новое сообщение...';
    $('#screen-message').classList.toggle('placeholder', !draft);
    $('#send-sms').disabled = !draft.trim();
    save('nokia3310.draft', draft); softKeys();
  }
  function appendText(text) { commitTap(); draft = (draft + text).slice(0, 160); renderSms(); }
  function typeNumber(key) {
    if (key === '#') { commitTap(); uppercase = !uppercase; renderSms(); return; }
    if (key === '*') { appendText(':)'); return; }
    const letters = alphabet[key];
    if (!letters) return;
    const now = performance.now();
    if (tapKey === key && now - lastTap < 850 && draft.length) {
      tapIndex = (tapIndex + 1) % letters.length;
      const letter = uppercase ? letters[tapIndex].toUpperCase() : letters[tapIndex];
      draft = draft.slice(0, -1) + letter;
    } else {
      commitTap();
      if (draft.length >= 160) { toast('Все 160 символов заняты. Краткость — искусство.'); return; }
      tapKey = key; tapIndex = 0;
      draft += uppercase ? letters[0].toUpperCase() : letters[0];
    }
    lastTap = now;
    renderSms(); clearTimeout(tapTimer); tapTimer = setTimeout(commitTap, 850);
  }
  function deleteLetter() { commitTap(); draft = Array.from(draft).slice(0, -1).join(''); renderSms(); }
  function sendSms() {
    commitTap();
    if (!draft.trim()) { toast('Сначала напишите пару слов.'); return; }
    clickSound(); draft = ''; renderSms();
    $('#sms-writing').hidden = true; $('#sms-sent').hidden = false;
    toast('Демо-SMS отправлено. Настоящие сообщения не отправляются.');
    sentTimer = setTimeout(() => { $('#sms-writing').hidden = false; $('#sms-sent').hidden = true; }, 2500);
  }
  $('#sms-input').addEventListener('input', event => { commitTap(); draft = event.target.value.slice(0, 160); renderSms(); });
  $('#sms-input').addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) { event.preventDefault(); sendSms(); }
    if (event.key === 'Escape') { event.target.blur(); backAction(); }
  });
  $('#send-sms').addEventListener('click', sendSms);

  // The familiar thirteen-note tune, scheduled against the audio clock.
  const notes = [
    ['E5',659.25,1],['D5',587.33,1],['F#4',369.99,2],['G#4',415.30,2],
    ['C#5',554.37,1],['B4',493.88,1],['D4',293.66,2],['E4',329.63,2],
    ['B4',493.88,1],['A4',440,1],['C#4',277.18,2],['E4',329.63,2],['A4',440,4]
  ];
  let playing = false, tuneFrame = 0, tuneStart = 0, tuneLength = 0;
  let timeline = [];
  const visual = $('#tune-canvas').getContext('2d');
  const noteElements = notes.map((note, i) => {
    const span = document.createElement('span');
    span.style.height = (12 + (note[1] - 270) / 17) + 'px';
    span.title = note[0]; span.dataset.note = i;
    $('#note-sequence').append(span); return span;
  });
  function drawTune(time = 0, note = -1) {
    visual.fillStyle = '#adbd83'; visual.fillRect(0, 0, 168, 72);
    visual.fillStyle = '#293b25';
    for (let i = 0; i < 21; i++) {
      const idle = 5 + Math.abs(Math.sin(i * 1.9)) * 14;
      const live = 7 + Math.abs(Math.sin(time * 8 + i * .72)) * 26 + Math.abs(Math.cos(i * .6 + note)) * 25;
      const height = note < 0 ? idle : live;
      for (let y = 0; y < height; y += 4) visual.fillRect(i * 8 + 2, 66 - y, 5, 2);
    }
    visual.fillRect(0, 70, 168, 1);
  }
  function updateTune() {
    $('#play-label').textContent = playing ? 'Остановить мелодию' : 'Включить ностальгию';
    $('#play-symbol').textContent = playing ? '■' : '▶';
    $('#play-tune').setAttribute('aria-pressed', String(playing));
    $('#lcd-tune-state').textContent = playing ? 'ИГРАЕТ ♪' : 'ГОТОВ К ИГРЕ';
    if (!playing) $('#lcd-note').textContent = '13 НОТ';
    softKeys();
  }
  function stopTune() {
    playing = false; cancelAnimationFrame(tuneFrame);
    voices.forEach(oscillator => { try { oscillator.stop(); } catch { /* Already ended. */ } });
    voices.clear();
    $('#track-progress').style.width = '0%'; $('#track-time').textContent = '00:00';
    noteElements.forEach(element => element.classList.remove('active'));
    drawTune(); updateTune();
  }
  function animateTune() {
    if (!playing || !audio) return;
    const elapsed = Math.max(0, audio.currentTime - tuneStart);
    if (elapsed >= tuneLength) {
      const loop = $('#loop-tune').checked;
      stopTune(); if (loop && mode === 'tune') playTune();
      return;
    }
    const index = timeline.findIndex(part => elapsed >= part.from && elapsed < part.to);
    drawTune(elapsed, index);
    noteElements.forEach((element, i) => element.classList.toggle('active', i === index));
    $('#lcd-note').textContent = index >= 0 ? notes[index][0] : '♪';
    $('#track-progress').style.width = (elapsed / tuneLength * 100) + '%';
    $('#track-time').textContent = clock(elapsed);
    tuneFrame = requestAnimationFrame(animateTune);
  }
  function playTune() {
    const context = getAudio();
    if (!context) { toast('Этот браузер не поддерживает синтез звука.'); return; }
    stopTune(); playing = true;
    tuneStart = context.currentTime + .06;
    let cursor = tuneStart; timeline = [];
    notes.forEach(note => {
      const duration = note[2] * .16;
      timeline.push({from: cursor - tuneStart, to: cursor - tuneStart + duration + .035});
      tone(note[1], cursor, duration);
      cursor += duration + .035;
    });
    tuneLength = cursor - tuneStart;
    $('#track-duration').textContent = clock(Math.ceil(tuneLength));
    updateTune(); animateTune();
    if (muted) toast('Мелодия играет без звука. Включите звук вверху страницы.');
  }
  function toggleTune() { if (playing) stopTune(); else playTune(); }
  function setVolume(value) {
    volume = Math.max(0, Math.min(1, value));
    $('#volume').value = Math.round(volume * 100);
    $('#volume-value').textContent = Math.round(volume * 100) + '%';
    updateSound();
  }
  $('#play-tune').addEventListener('click', toggleTune);
  $('#tune-canvas').addEventListener('click', toggleTune);
  $('#volume').addEventListener('input', event => setVolume(Number(event.target.value) / 100));

  // Every physical control has a purpose in the current mode.
  function selectMode(next) {
    if (next === mode) return;
    if (phase === 'running') pauseGame();
    stopTune(); commitTap(); mode = next;
    $$('.mode-button').forEach(button => {
      const selected = button.dataset.mode === mode;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    ['snake', 'sms', 'tune'].forEach(name => {
      $('#' + name + '-view').hidden = name !== mode;
      $('#' + name + '-panel').hidden = name !== mode;
    });
    $('#lcd-title').textContent = {snake: 'SNAKE II', sms: 'СООБЩЕНИЯ', tune: 'МЕЛОДИИ'}[mode];
    if (mode === 'sms') renderSms();
    if (mode === 'snake') drawSnake();
    softKeys();
  }
  function primaryAction() { clickSound(); if (mode === 'snake') toggleGame(); else if (mode === 'sms') sendSms(); else toggleTune(); }
  function backAction() {
    clickSound();
    if (mode === 'sms') { if (draft) deleteLetter(); else selectMode('snake'); }
    else if (mode === 'tune') selectMode('snake');
    else if (phase === 'running') pauseGame();
    else resetSnake();
  }
  function numberAction(key) {
    clickSound();
    if (mode === 'sms') { typeNumber(key); return; }
    if (mode === 'tune') {
      if (key === '5') toggleTune();
      else if (key === '0') stopTune();
      else if (key === '2') setVolume(volume + .1);
      else if (key === '8') setVolume(volume - .1);
      return;
    }
    const name = {'2': 'up', '4': 'left', '6': 'right', '8': 'down'}[key];
    if (name) turn(name);
    else if (key === '5' || key === '0') toggleGame();
  }
  $$('.mode-button').forEach(button => button.addEventListener('click', () => selectMode(button.dataset.mode)));
  $$('.number-key').forEach(button => button.addEventListener('click', () => numberAction(button.dataset.key)));
  $('#navi-key').addEventListener('click', primaryAction);
  $('#back-key').addEventListener('click', backAction);
  $$('[data-nav]').forEach(button => button.addEventListener('click', () => {
    clickSound();
    if (mode === 'snake') turn(button.dataset.nav);
    else if (mode === 'tune') setVolume(volume + (button.dataset.nav === 'up' ? .1 : -.1));
    else $('#sms-input').focus({preventScroll: true});
  }));
  document.addEventListener('keydown', event => {
    if (event.target.closest('input, textarea, select, [contenteditable=true]') || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (event.target.closest('button, a') && (event.key === 'Enter' || event.key === ' ')) return;
    const key = event.key;
    const arrow = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right'}[key];
    if (mode === 'snake' && arrow) { event.preventDefault(); turn(arrow); return; }
    if (key === 'Enter' || (key === ' ' && mode !== 'sms')) { event.preventDefault(); if (!event.repeat) primaryAction(); return; }
    if (key === 'Escape' || key === 'Backspace') { event.preventDefault(); backAction(); return; }
    if (/^[0-9*#]$/.test(key)) { event.preventDefault(); numberAction(key); return; }
    if (mode === 'sms' && key.length === 1) { event.preventDefault(); appendText(key); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (phase === 'running') pauseGame(); if (playing) stopTune(); }
  });
  resetSnake(); renderSms(); drawTune(); updateTune(); updateSound();
})();
