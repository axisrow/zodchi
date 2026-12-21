(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const read = (key, fallback = '') => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, String(value)); return true; } catch { return false; } };
  const pad = (number) => String(number).padStart(3, '0');
  const clock = () => { $('#phone-time').textContent = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); };
  clock();
  setInterval(clock, 30000);
  let mode = 'snake';
  let toastTimer;
  function toast(message) {
    clearTimeout(toastTimer);
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 2800);
  }

  // All sounds are synthesized locally; nothing plays until a user asks for it.
  let audio, master, analyser, soundOn = false, volume = 0.4;
  const ringVoices = new Set();
  function ensureAudio() {
    try {
      if (!audio) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return false;
        audio = new Audio();
        master = audio.createGain();
        master.gain.value = soundOn ? volume * 0.32 : 0;
        analyser = audio.createAnalyser();
        analyser.fftSize = 128;
        analyser.connect(master);
        master.connect(audio.destination);
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      return true;
    } catch { return false; }
  }
  function setSound(enabled) {
    soundOn = enabled;
    if (enabled && !ensureAudio()) {
      soundOn = false;
      toast('Звук недоступен в этом браузере. Пиксели всё равно танцуют.');
    }
    if (master) master.gain.setTargetAtTime(soundOn ? volume * 0.32 : 0, audio.currentTime, 0.02);
    $('#sound-toggle').classList.toggle('muted', !soundOn);
    $('#sound-toggle').setAttribute('aria-pressed', String(soundOn));
    $('#sound-toggle').setAttribute('aria-label', soundOn ? 'Выключить звук' : 'Включить звук');
    $('#sound-icon').setAttribute('href', soundOn ? '#i-volume' : '#i-muted');
    $('#sound-label').textContent = soundOn ? 'Звук вкл.' : 'Звук выкл.';
  }
  function tone(frequency, duration = 0.06, ringtone = false) {
    if (!audio || (!soundOn && !ringtone)) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const now = audio.currentTime;
    oscillator.type = ringtone ? 'triangle' : 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(ringtone ? 0.8 : 0.25, now + 0.008);
    gain.gain.setValueAtTime(ringtone ? 0.8 : 0.25, now + Math.max(0.01, duration - 0.025));
    gain.gain.linearRampToValueAtTime(0, now + duration);
    oscillator.connect(gain);
    gain.connect(analyser);
    if (ringtone) ringVoices.add(oscillator);
    oscillator.onended = () => { ringVoices.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(now);
    oscillator.stop(now + duration + 0.01);
  }
  function setVolume(value) {
    volume = Math.max(0, Math.min(1, Number(value)));
    if (master) master.gain.setTargetAtTime(soundOn ? volume * 0.32 : 0, audio.currentTime, 0.02);
    const slider = $('#volume-range');
    if (slider) slider.value = Math.round(volume * 100);
    const label = $('#volume-number');
    if (label) label.textContent = Math.round(volume * 100) + '%';
  }
  $('#sound-toggle').addEventListener('click', () => { setSound(!soundOn); if (soundOn) tone(740, 0.08); });

  // Snake: a 22 × 11 pixel-cell playing field.
  const gameCanvas = $('#snake-canvas');
  const ctx = gameCanvas.getContext('2d');
  const cols = 22, rows = 11, cell = 10;
  let snake = [], direction = { x: 1, y: 0 }, nextDirection = { x: 1, y: 0 }, food;
  let gameState = 'ready', score = 0, gameTimer, turnQueued = false, won = false;
  const storedBest = Number(read('nokia3310-best', '0'));
  let best = Number.isFinite(storedBest) ? Math.max(0, storedBest) : 0;
  function placeFood() {
    const free = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (!snake.some(part => part.x === x && part.y === y)) free.push({ x, y });
    }
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }
  function readySnake() {
    clearTimeout(gameTimer);
    gameState = 'ready'; score = 0; won = false; turnQueued = false;
    direction = nextDirection = { x: 1, y: 0 };
    snake = [[14,8],[13,8],[12,8],[11,8],[10,8],[9,8],[9,7],[8,7],[7,7],[6,7],[5,7]].map(([x,y]) => ({ x, y }));
    food = { x: 18, y: 7 };
    renderGame();
    syncLabels();
  }
  function startSnake() {
    clearTimeout(gameTimer);
    gameState = 'running'; score = 0; won = false; turnQueued = false;
    snake = [{ x: 7, y: 5 }, { x: 6, y: 5 }, { x: 5, y: 5 }, { x: 4, y: 5 }];
    direction = nextDirection = { x: 1, y: 0 };
    food = placeFood();
    renderGame(); syncLabels();
    gameTimer = setTimeout(tick, 160);
  }
  function pauseSnake() {
    if (gameState !== 'running') return;
    clearTimeout(gameTimer); gameState = 'paused'; renderGame(); syncLabels();
  }
  function resumeSnake() {
    if (gameState !== 'paused') return;
    gameState = 'running'; renderGame(); syncLabels();
    gameTimer = setTimeout(tick, 150);
  }
  function changeDirection(x, y) {
    if (gameState === 'ready' || gameState === 'over') startSnake();
    if (gameState !== 'running' || turnQueued || (x === -direction.x && y === -direction.y)) return;
    nextDirection = { x, y }; turnQueued = true;
  }
  function tick() {
    if (gameState !== 'running') return;
    direction = nextDirection; turnQueued = false;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    const eats = food && head.x === food.x && head.y === food.y;
    const body = eats ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || body.some(part => part.x === head.x && part.y === head.y)) {
      gameState = 'over'; tone(150, 0.2); renderGame(); syncLabels(); return;
    }
    snake.unshift(head);
    if (eats) {
      score += 10; tone(1040, 0.065);
      if (score > best) { best = score; write('nokia3310-best', best); }
      food = placeFood();
      if (!food) { won = true; gameState = 'over'; }
      const record = $('#best-value');
      if (record) record.textContent = pad(best);
    } else snake.pop();
    renderGame();
    if (gameState === 'running') gameTimer = setTimeout(tick, Math.max(75, 160 - score / 5));
    else syncLabels();
  }
  function renderGame() {
    ctx.clearRect(0, 0, 220, 110);
    ctx.fillStyle = 'rgba(49,69,43,0.12)';
    for (let x = 0; x < cols; x++) for (let y = 0; y < rows; y++) ctx.fillRect(x * cell + 4, y * cell + 4, 1, 1);
    ctx.fillStyle = '#31452b';
    snake.forEach(part => ctx.fillRect(part.x * cell + 1, part.y * cell + 1, 8, 8));
    if (snake.length) {
      const head = snake[0];
      ctx.fillStyle = '#b7c794';
      if (direction.x) {
        const eyeX = head.x * cell + (direction.x > 0 ? 6 : 2);
        ctx.fillRect(eyeX, head.y * cell + 2, 2, 2); ctx.fillRect(eyeX, head.y * cell + 6, 2, 2);
      } else {
        const eyeY = head.y * cell + (direction.y > 0 ? 6 : 2);
        ctx.fillRect(head.x * cell + 2, eyeY, 2, 2); ctx.fillRect(head.x * cell + 6, eyeY, 2, 2);
      }
    }
    if (food) {
      ctx.fillStyle = '#31452b';
      ctx.fillRect(food.x * cell + 2, food.y * cell + 3, 6, 5);
      ctx.fillRect(food.x * cell + 3, food.y * cell + 2, 4, 7);
      ctx.fillRect(food.x * cell + 5, food.y * cell, 2, 2);
    }
    $('#game-score').textContent = pad(score);
    const overlay = $('#game-overlay');
    overlay.hidden = gameState === 'running';
    overlay.classList.toggle('ready', gameState === 'ready');
    $('#game-title').textContent = gameState === 'ready' ? 'ЗМЕЙКА' : gameState === 'paused' ? 'ПАУЗА' : won ? 'ВОТ ЭТО ДА!' : 'ОЙ, ВСЁ.';
    $('#game-subtitle').textContent = gameState === 'ready' ? 'Ну что, ещё раз?' : gameState === 'paused' ? 'Можно никуда не спешить.' : 'Счёт: ' + pad(score) + ' · Ещё раз?';
  }

  // SMS supports both ordinary keyboard input and classic multi-tap entry.
  const editor = $('#sms-editor');
  editor.value = read('nokia3310-draft').slice(0, 160);
  let smsSaved = false, uppercase = false;
  let tap = { key: '', index: 0, time: 0, position: -1 };
  const letters = { '1': '.,!?1', '2': 'абвг2', '3': 'деёжз3', '4': 'ийкл4', '5': 'мноп5', '6': 'рсту6', '7': 'фхцч7', '8': 'шщъы8', '9': 'ьэюя9', '0': ' ', '*': '.,!?*' };
  function syncSms() {
    $('#sms-count').textContent = editor.value.length + '/160';
    $('#sms-case').textContent = uppercase ? 'АБВ' : 'абв';
    const counter = $('#context-count');
    if (counter) counter.textContent = editor.value.length;
    write('nokia3310-draft', editor.value);
  }
  function showSms() {
    editor.hidden = smsSaved;
    $('#sms-done').hidden = !smsSaved;
    syncSms(); syncLabels();
  }
  function focusEditor() { editor.focus({ preventScroll: true }); }
  function smsKey(key) {
    if (smsSaved) { smsSaved = false; editor.value = ''; showSms(); }
    if (key === '#') { uppercase = !uppercase; tap.key = ''; syncSms(); toast(uppercase ? 'Заглавные буквы · АБВ' : 'Строчные буквы · абв'); return; }
    const alphabet = letters[key];
    if (!alphabet) return;
    const now = performance.now();
    const start = editor.selectionStart, end = editor.selectionEnd;
    const repeat = key !== '0' && tap.key === key && now - tap.time < 850 && start === tap.position + 1 && start === end;
    const position = repeat ? tap.position : start;
    const index = repeat ? (tap.index + 1) % alphabet.length : 0;
    const character = uppercase ? alphabet[index].toUpperCase() : alphabet[index];
    const result = editor.value.slice(0, position) + character + editor.value.slice(repeat ? position + 1 : end);
    if (result.length > 160) { toast('Все 160 символов уже заняты.'); return; }
    editor.value = result;
    focusEditor(); editor.setSelectionRange(position + 1, position + 1);
    tap = { key, index, time: now, position };
    syncSms();
  }
  function deleteSms() {
    if (smsSaved) { smsSaved = false; showSms(); focusEditor(); return; }
    const start = editor.selectionStart, end = editor.selectionEnd;
    const position = start === end ? Math.max(0, start - 1) : start;
    editor.value = editor.value.slice(0, position) + editor.value.slice(end);
    tap.key = ''; focusEditor(); editor.setSelectionRange(position, position); syncSms();
  }
  function saveSms() {
    if (smsSaved) { smsSaved = false; editor.value = ''; tap.key = ''; showSms(); focusEditor(); return; }
    if (!editor.value.trim()) { toast('Сначала напиши пару слов.'); focusEditor(); return; }
    const saved = write('nokia3310-last-sms', editor.value);
    $('#sms-done-detail').textContent = saved ? 'Сохранено. Без отправки.' : 'Демо · без отправки.';
    smsSaved = true; tap.key = ''; editor.blur(); showSms();
  }
  editor.addEventListener('input', () => { tap.key = ''; syncSms(); });
  editor.addEventListener('pointerdown', () => { tap.key = ''; });

  // A monophonic Nokia-style melody and its pixel spectrum.
  const melody = [[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
  const noteUnit = 220;
  const ringTotal = melody.reduce((sum, note) => sum + note[1] * noteUnit, 0);
  const ringCtx = $('#ring-canvas').getContext('2d');
  let ringRunning = false, ringTimer, ringFrame, ringIndex = 0, ringStart = 0, ringElapsed = 0;
  const formatTime = milliseconds => '00:' + String(Math.floor(milliseconds / 1000)).padStart(2, '0');
  $('#ring-duration').textContent = formatTime(ringTotal);
  function playNextNote() {
    if (!ringRunning) return;
    if (ringIndex >= melody.length) {
      stopRing(false); ringElapsed = ringTotal; drawRing(); $('#ring-caption').textContent = 'Ещё раз?'; return;
    }
    const [midi, length] = melody[ringIndex++];
    const duration = length * noteUnit;
    tone(440 * Math.pow(2, (midi - 69) / 12), duration / 1000 * 0.88, true);
    const names = ['до','до♯','ре','ре♯','ми','фа','фа♯','соль','соль♯','ля','ля♯','си'];
    $('#ring-caption').textContent = '♪ ' + names[midi % 12] + ' ♪';
    ringTimer = setTimeout(playNextNote, duration);
  }
  function startRing() {
    setSound(true);
    ringRunning = true; ringIndex = 0; ringElapsed = 0; ringStart = performance.now();
    playNextNote();
    cancelAnimationFrame(ringFrame);
    const frame = () => { if (!ringRunning) return; drawRing(); ringFrame = requestAnimationFrame(frame); };
    frame(); syncLabels();
  }
  function stopRing(reset = true) {
    ringRunning = false;
    clearTimeout(ringTimer); cancelAnimationFrame(ringFrame);
    for (const voice of ringVoices) { try { voice.stop(); } catch {} }
    ringVoices.clear();
    if (reset) { ringElapsed = 0; $('#ring-caption').textContent = 'Звучит знакомо?'; }
    drawRing(); syncLabels();
  }
  function toggleRing() { if (ringRunning) stopRing(); else startRing(); }
  function drawRing() {
    const now = performance.now();
    if (ringRunning) ringElapsed = Math.min(ringTotal, now - ringStart);
    ringCtx.clearRect(0, 0, 220, 68);
    let spectrum;
    if (analyser && ringRunning) { spectrum = new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(spectrum); }
    const resting = [5,8,14,20,29,20,14,8,5,8,14,23,32,23,14,8,5,5];
    for (let i = 0; i < 18; i++) {
      let height = resting[i];
      if (ringRunning) {
        const energy = spectrum ? spectrum[Math.min(spectrum.length - 1, i + 1)] / 255 : 0;
        const wave = (Math.sin(now / 95 + i * 0.7 + ringIndex) + 1) / 2;
        height = 6 + wave * 28 + energy * 24;
      }
      height = Math.round(height / 3) * 3;
      ringCtx.fillStyle = '#31452b';
      for (let y = 0; y < height; y += 4) ringCtx.fillRect(4 + i * 12, 61 - y, 8, 3);
    }
    $('#ring-progress-fill').style.width = (ringElapsed / ringTotal * 100) + '%';
    $('#ring-current').textContent = formatTime(ringElapsed);
  }

  function renderContext() {
    if (mode === 'snake') {
      $('#mode-info').innerHTML = `<div class="context-heading"><span>ТВОЙ РЕКОРД</span><strong id="best-value">${pad(best)}</strong></div><div class="control-hint"><span class="keycap">↑</span><span class="keycap">←</span><span class="keycap">↓</span><span class="keycap">→</span><span>или 2, 4, 6, 8</span></div><p class="context-copy">Enter — играть / пауза</p>`;
    } else if (mode === 'sms') {
      $('#mode-info').innerHTML = `<div class="context-heading"><span>ИЗ 160 СИМВОЛОВ</span><strong id="context-count">${editor.value.length}</strong></div><p class="context-copy">Печатай с клавиатуры или перебирай буквы<br>на кнопках. # — регистр, C — удалить.</p><div class="context-actions"><button class="context-action" type="button" data-context-action>Сохранить SMS ↗</button><button class="clear-action" type="button" data-clear>Очистить</button></div>`;
    } else {
      $('#mode-info').innerHTML = `<div class="context-heading"><span>ТА САМАЯ МЕЛОДИЯ</span><svg class="icon"><use href="#i-music"/></svg></div><label class="volume-label" for="volume-range">Громкость<span id="volume-number">${Math.round(volume * 100)}%</span></label><input class="volume-range" id="volume-range" type="range" min="0" max="100" value="${Math.round(volume * 100)}" aria-label="Громкость мелодии"><button class="context-action" type="button" data-context-action>Слушать мелодию ↗</button><p class="context-copy">Пиксели тоже умеют танцевать.</p>`;
    }
  }
  function syncLabels() {
    let left, select;
    if (mode === 'snake') { left = 'Сброс'; select = gameState === 'running' ? 'Пауза' : gameState === 'paused' ? 'Продолж.' : gameState === 'over' ? 'Ещё раз' : 'Играть'; }
    else if (mode === 'sms') { left = smsSaved ? 'Назад' : 'Удалить'; select = smsSaved ? 'Новое' : 'Сохранить'; }
    else { left = 'Стоп'; select = ringRunning ? 'Стоп' : 'Слушать'; }
    $('#left-soft-label').textContent = left;
    $('#select-label').textContent = select;
    $('#select-key').setAttribute('aria-label', select);
    $('#back-key').setAttribute('aria-label', left);
    const action = $('[data-context-action]');
    if (action) action.textContent = mode === 'sms' ? (smsSaved ? 'Новое сообщение ↗' : 'Сохранить SMS ↗') : (ringRunning ? 'Остановить мелодию ■' : 'Слушать мелодию ↗');
  }
  function selectMode(next, focus = true) {
    if (mode === 'snake' && next !== 'snake') pauseSnake();
    if (mode === 'ring' && next !== 'ring') stopRing();
    mode = next; tap.key = '';
    document.querySelectorAll('[data-mode]').forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $('#snake-screen').hidden = mode !== 'snake';
    $('#sms-screen').hidden = mode !== 'sms';
    $('#ring-screen').hidden = mode !== 'ring';
    renderContext(); syncLabels();
    if (mode === 'snake') renderGame();
    if (mode === 'sms') { showSms(); if (focus && !smsSaved) focusEditor(); }
    if (mode === 'ring') drawRing();
  }
  function selectAction() {
    if (mode === 'snake') {
      if (gameState === 'running') pauseSnake();
      else if (gameState === 'paused') resumeSnake();
      else startSnake();
    } else if (mode === 'sms') saveSms();
    else toggleRing();
  }
  function moveAction(x, y) {
    if (mode === 'snake') changeDirection(x, y);
    else if (mode === 'ring') setVolume(volume + (y < 0 || x > 0 ? 0.1 : -0.1));
    else {
      if (smsSaved) { smsSaved = false; showSms(); }
      const position = Math.max(0, Math.min(editor.value.length, editor.selectionStart + (y < 0 ? -18 : 18)));
      focusEditor(); editor.setSelectionRange(position, position); tap.key = '';
    }
  }
  function backAction() {
    if (mode === 'snake') readySnake();
    else if (mode === 'sms') deleteSms();
    else stopRing();
  }
  function digitAction(key) {
    if (mode === 'sms') { smsKey(key); return; }
    if (mode === 'snake') {
      const directions = { '2': [0,-1], '4': [-1,0], '6': [1,0], '8': [0,1] };
      if (directions[key]) changeDirection(...directions[key]);
      else if (key === '5') selectAction();
      else if (key === '*') readySnake();
    } else {
      if (key === '5') toggleRing();
      else if (key === '#') setSound(!soundOn);
      else if (/^\d$/.test(key)) setVolume(Number(key) / 9);
      else if (key === '*') stopRing();
    }
  }
  document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => selectMode(button.dataset.mode)));
  document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => { tone(820, 0.035); digitAction(button.dataset.key); }));
  document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => {
    tone(740, 0.035);
    if (button.dataset.action === 'select') selectAction();
    else if (button.dataset.action === 'back') backAction();
    else moveAction(0, button.dataset.action === 'up' ? -1 : 1);
  }));
  $('#mode-info').addEventListener('click', event => {
    if (event.target.closest('[data-context-action]')) selectAction();
    if (event.target.closest('[data-clear]')) { smsSaved = false; editor.value = ''; tap.key = ''; showSms(); focusEditor(); }
  });
  $('#mode-info').addEventListener('input', event => { if (event.target.id === 'volume-range') setVolume(Number(event.target.value) / 100); });
  $('#launch-button').addEventListener('click', () => {
    selectMode('snake', false); startSnake();
    if (window.matchMedia('(max-width: 680px)').matches) $('.device-stage').scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
  });
  $('.wordmark').addEventListener('click', event => { event.preventDefault(); selectMode('snake', false); readySnake(); window.scrollTo({ top: 0, behavior: 'smooth' }); });

  const help = $('#help-dialog');
  $('#help-button').addEventListener('click', () => { pauseSnake(); if (ringRunning) stopRing(); help.showModal(); });
  $('#close-help').addEventListener('click', () => help.close());
  $('#confirm-help').addEventListener('click', () => help.close());
  help.addEventListener('click', event => { if (event.target === help) { const rect = help.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) help.close(); } });
  document.addEventListener('keydown', event => {
    if (help.open || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target === editor) {
      if (event.key === 'Escape') { editor.blur(); event.preventDefault(); }
      return;
    }
    if (event.target.matches('input')) return;
    if (event.target.closest('button') && (event.key === 'Enter' || event.key === ' ')) return;
    const arrows = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0] };
    if (arrows[event.key]) { event.preventDefault(); moveAction(...arrows[event.key]); return; }
    if (event.key === 'Enter' || (event.key === ' ' && mode !== 'sms')) { event.preventDefault(); if (!event.repeat) selectAction(); return; }
    if (event.key === 'Backspace' || event.key === 'Escape' || (mode !== 'sms' && event.key.toLowerCase() === 'c')) { event.preventDefault(); backAction(); return; }
    if (mode === 'snake' && /^[24568*]$/.test(event.key)) { event.preventDefault(); if (!event.repeat || event.key !== '5') digitAction(event.key); return; }
    if (mode === 'ring' && /^[0-9*#]$/.test(event.key)) { event.preventDefault(); if (!event.repeat || event.key !== '5') digitAction(event.key); return; }
    if (mode === 'sms' && event.key.length === 1 && !event.target.closest('button')) {
      event.preventDefault();
      if (smsSaved) { smsSaved = false; editor.value = ''; showSms(); }
      const start = editor.selectionStart, end = editor.selectionEnd;
      const value = editor.value.slice(0, start) + event.key + editor.value.slice(end);
      if (value.length <= 160) { editor.value = value; focusEditor(); editor.setSelectionRange(start + 1, start + 1); tap.key = ''; syncSms(); }
    }
  });
  window.addEventListener('blur', pauseSnake);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseSnake(); if (ringRunning) stopRing(); } });
  readySnake(); syncSms(); drawRing(); selectMode('snake', false);
})();
