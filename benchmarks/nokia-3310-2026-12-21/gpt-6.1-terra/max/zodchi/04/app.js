(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const screen = $('#screen');
  const ctx = screen.getContext('2d');
  const scoreEl = $('#score');
  const bestEl = $('#best');
  const gameMessage = $('#game-message');
  const gameButton = $('#game-toggle');
  const smsField = $('#sms-field');
  const smsCount = $('#sms-count');
  const smsStatus = $('#sms-status');
  const ringButton = $('#ring-toggle');
  const ringStatus = $('#ring-status');
  const volume = $('#volume');
  const progress = $('#tune-progress');
  const tuneTime = $('#tune-time');
  const modes = ['snake', 'sms', 'ring'];
  const modeLabels = ['ИГРА', 'СООБЩЕНИЕ', 'МЕЛОДИЯ'];
  const directions = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};
  const cols = 20;
  const rows = 9;
  const cell = 7;
  const ink = '#283e29';
  const lcd = '#b9cb9d';
  let mode = 'snake';
  let snake = [];
  let food = {x: 14, y: 3};
  let direction = {x: 1, y: 0};
  let turnTaken = false;
  let gameState = 'ready';
  let timer = null;
  let score = 0;
  let best = 0;
  let sms = '';
  let lastTap = null;
  try { best = Math.max(0, Number(localStorage.getItem('nokia3310-best')) || 0); } catch (error) {}
  try { sms = (localStorage.getItem('nokia3310-draft') || '').slice(0, 160); } catch (error) {}
  smsField.value = sms;

  const notes = [[659.25,.18],[587.33,.18],[369.99,.34],[415.30,.34],[554.37,.18],[493.88,.18],[293.66,.34],[329.63,.34],[493.88,.18],[440,.18],[277.18,.34],[329.63,.34],[440,.62]];
  const duration = notes.reduce((sum, note) => sum + note[1], 0);
  const idleBars = [8,14,22,12,26,38,19,32,46,26,18,31,42,19,32,22,13,22,12,8];
  const levels = idleBars.map(() => 0);
  const bars = idleBars.map((height) => {
    const bar = document.createElement('span');
    bar.style.height = height + 'px';
    $('#visualizer').appendChild(bar);
    return bar;
  });
  let audioContext = null;
  let analyser = null;
  let masterGain = null;
  let frequencyData = null;
  let oscillators = [];
  let ringPlaying = false;
  let playToken = 0;
  let animation = 0;
  let ringStart = 0;

  const two = (number) => String(number).padStart(2, '0');
  const clock = (seconds) => {
    const value = Math.floor(seconds);
    return Math.floor(value / 60) + ':' + two(value % 60);
  };
  const totalTime = clock(Math.ceil(duration));
  tuneTime.textContent = '0:00 / ' + totalTime;

  function screenBase(title) {
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = lcd;
    ctx.fillRect(0, 0, 168, 112);
    ctx.fillStyle = 'rgba(42,65,35,.055)';
    for (let x = 0; x < 168; x += 4) {
      for (let y = 0; y < 112; y += 4) ctx.fillRect(x, y, 1, 1);
    }
    ctx.fillStyle = ink;
    [3, 5, 7].forEach((height, index) => ctx.fillRect(4 + index * 3, 11 - height, 2, height));
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(title, 19, 10);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(151.5, 4.5, 11, 6);
    ctx.fillRect(163, 6, 2, 3);
    ctx.fillRect(153, 6, 7, 3);
    ctx.fillRect(4, 14, 160, 1);
    ctx.fillRect(4, 98, 160, 1);
  }
  function screenFooter(left, right) {
    ctx.font = 'bold 7px monospace';
    ctx.fillStyle = ink;
    ctx.textAlign = 'left';
    ctx.fillText(left, 6, 108);
    ctx.textAlign = 'right';
    ctx.fillText(right, 162, 108);
    ctx.textAlign = 'left';
  }
  function drawSnake() {
    screenBase('ЗМЕЙКА');
    ctx.fillText('СЧЁТ ' + two(score), 7, 25);
    ctx.textAlign = 'right';
    ctx.fillText('РЕК ' + two(best), 161, 25);
    ctx.textAlign = 'left';
    ctx.strokeRect(12.5, 29.5, 143, 65);
    ctx.fillStyle = 'rgba(40,62,41,.16)';
    for (let x = 0; x < cols; x++) {
      for (let y = 0; y < rows; y++) ctx.fillRect(17 + x * cell, 33 + y * cell, 1, 1);
    }
    ctx.fillStyle = ink;
    snake.forEach((part) => ctx.fillRect(14 + part.x * cell, 31 + part.y * cell, 6, 6));
    if (snake.length) {
      ctx.fillStyle = lcd;
      ctx.fillRect(16 + snake[0].x * cell, 32 + snake[0].y * cell, 1, 1);
      ctx.fillRect(18 + snake[0].x * cell, 32 + snake[0].y * cell, 1, 1);
    }
    ctx.fillStyle = ink;
    const fx = 14 + food.x * cell;
    const fy = 31 + food.y * cell;
    ctx.fillRect(fx + 1, fy + 1, 4, 4);
    ctx.fillRect(fx + 2, fy, 2, 6);
    ctx.fillRect(fx, fy + 2, 6, 2);
    if (gameState === 'over' || gameState === 'won' || gameState === 'paused') {
      ctx.fillStyle = lcd;
      ctx.fillRect(30, 48, 108, 27);
      ctx.strokeStyle = ink;
      ctx.strokeRect(30.5, 48.5, 107, 26);
      ctx.fillStyle = ink;
      ctx.textAlign = 'center';
      ctx.fillText(gameState === 'over' ? 'ИГРА ОКОНЧЕНА' : gameState === 'won' ? 'ПОБЕДА!' : 'ПАУЗА', 84, 60);
      ctx.fillText(gameState === 'paused' ? 'ПРОДОЛЖИТЬ?' : 'ЕЩЁ РАЗ?', 84, 69);
      ctx.textAlign = 'left';
    }
    screenFooter('МЕНЮ', gameState === 'playing' ? 'ПАУЗА' : 'СТАРТ');
  }
  function drawSms() {
    screenBase('НОВОЕ SMS');
    ctx.fillText('СООБЩЕНИЕ', 7, 25);
    ctx.textAlign = 'right';
    ctx.fillText(sms.length + '/160', 161, 25);
    ctx.textAlign = 'left';
    const lines = [];
    let line = '';
    for (const character of Array.from(sms)) {
      if (character === String.fromCharCode(10)) {
        lines.push(line);
        line = '';
      } else {
        if (Array.from(line).length >= 30) { lines.push(line); line = ''; }
        line += character;
      }
    }
    lines.push(line);
    const visible = sms ? lines.slice(-6) : ['НАПИШИ СООБЩЕНИЕ', 'НА КЛАВИАТУРЕ'];
    if (!sms) ctx.fillStyle = 'rgba(40,62,41,.55)';
    visible.forEach((text, index) => ctx.fillText(text, 7, 39 + index * 9));
    screenFooter('МЕНЮ', 'ТЕКСТ');
  }
  function drawRing() {
    screenBase('РИНГТОН');
    ctx.textAlign = 'center';
    ctx.fillText('КЛАССИЧЕСКИЙ', 84, 27);
    ctx.fillStyle = ink;
    ctx.fillRect(26, 39, 3, 25);
    ctx.fillRect(29, 39, 10, 4);
    ctx.fillRect(36, 39, 3, 19);
    ctx.fillRect(20, 61, 9, 5);
    ctx.fillRect(30, 55, 9, 5);
    for (let index = 0; index < 12; index++) {
      const height = ringPlaying ? Math.max(3, Math.round(levels[index + 3] * 30)) : 3 + idleBars[index + 3] / 3;
      ctx.fillRect(55 + index * 8, 78 - height, 5, height);
    }
    ctx.fillText(ringPlaying ? 'ИГРАЕТ' : 'ГОТОВО', 84, 92);
    ctx.textAlign = 'left';
    screenFooter('МЕНЮ', ringPlaying ? 'СТОП' : 'СЛУШАТЬ');
  }
  function drawScreen() {
    if (mode === 'snake') drawSnake();
    else if (mode === 'sms') drawSms();
    else drawRing();
  }

  function updateGame() {
    scoreEl.textContent = two(score);
    bestEl.textContent = two(best);
    const labels = {ready: 'Начать игру', playing: 'Пауза', paused: 'Продолжить', over: 'Играть ещё раз', won: 'Играть ещё раз'};
    const messages = {ready: 'Готова? Нажми «Начать игру».', playing: 'Собирай точки и избегай стен.', paused: 'Игра на паузе.', over: 'Игра окончена. Попробуй ещё раз!', won: 'Победа! Всё поле заполнено.'};
    gameButton.querySelector('.button-text').textContent = labels[gameState];
    if (gameMessage.textContent !== messages[gameState]) gameMessage.textContent = messages[gameState];
  }
  function resetGame() {
    clearInterval(timer);
    timer = null;
    snake = [{x:8,y:4},{x:7,y:4},{x:6,y:4},{x:5,y:4},{x:5,y:5},{x:5,y:6}];
    food = {x:14,y:3};
    direction = {x:1,y:0};
    turnTaken = false;
    score = 0;
    gameState = 'ready';
    updateGame();
    drawScreen();
  }
  function placeFood() {
    const free = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!snake.some((part) => part.x === x && part.y === y)) free.push({x, y});
      }
    }
    if (free.length) food = free[Math.floor(Math.random() * free.length)];
  }
  function step() {
    const head = {x: snake[0].x + direction.x, y: snake[0].y + direction.y};
    const eating = head.x === food.x && head.y === food.y;
    const hitBody = snake.some((part, index) => (eating || index < snake.length - 1) && part.x === head.x && part.y === head.y);
    if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || hitBody) {
      clearInterval(timer);
      timer = null;
      gameState = 'over';
      updateGame();
      drawScreen();
      return;
    }
    snake.unshift(head);
    if (eating) {
      score++;
      if (score > best) {
        best = score;
        try { localStorage.setItem('nokia3310-best', String(best)); } catch (error) {}
      }
      if (snake.length === cols * rows) {
        clearInterval(timer);
        timer = null;
        gameState = 'won';
      } else placeFood();
    } else snake.pop();
    turnTaken = false;
    updateGame();
    drawScreen();
  }
  function toggleGame() {
    if (gameState === 'playing') {
      clearInterval(timer);
      timer = null;
      gameState = 'paused';
    } else {
      if (gameState === 'over' || gameState === 'won') resetGame();
      gameState = 'playing';
      timer = setInterval(step, 160);
    }
    updateGame();
    drawScreen();
  }
  function changeDirection(x, y) {
    if (mode !== 'snake' || gameState === 'over' || gameState === 'won') return;
    if (gameState !== 'playing') turnTaken = false;
    if (turnTaken || (direction.x === -x && direction.y === -y)) return;
    direction = {x, y};
    turnTaken = true;
    if (gameState !== 'playing') toggleGame();
  }

  function syncSms() {
    sms = smsField.value;
    smsCount.textContent = String(sms.length);
    smsStatus.textContent = '';
    drawScreen();
  }
  function smsKey(key) {
    const groups = {'1': '.,?!1', '2': 'ABC2', '3': 'DEF3', '4': 'GHI4', '5': 'JKL5', '6': 'MNO6', '7': 'PQRS7', '8': 'TUV8', '9': 'WXYZ9'};
    if (key === '0' || key === '*' || key === '#') {
      if (smsField.value.length >= 160) return;
      smsField.value += key === '0' ? ' ' : key;
      lastTap = null;
    } else if (groups[key]) {
      const now = Date.now();
      const group = groups[key];
      if (lastTap && lastTap.key === key && now - lastTap.time < 900 && smsField.value.length) {
        lastTap.index = (lastTap.index + 1) % group.length;
        lastTap.time = now;
        smsField.value = smsField.value.slice(0, -1) + group[lastTap.index];
      } else {
        if (smsField.value.length >= 160) return;
        smsField.value += group[0];
        lastTap = {key, time: now, index: 0};
      }
    }
    syncSms();
  }
  smsField.addEventListener('input', () => { lastTap = null; syncSms(); });
  smsField.addEventListener('click', () => { lastTap = null; });
  $('#sms-save').addEventListener('click', () => {
    if (!sms.trim()) { smsStatus.textContent = 'Сначала напиши сообщение.'; return; }
    try {
      localStorage.setItem('nokia3310-draft', sms);
      smsStatus.textContent = 'Черновик сохранён в этом браузере.';
    } catch (error) { smsStatus.textContent = 'Не удалось сохранить черновик.'; }
  });
  $('#sms-clear').addEventListener('click', () => {
    smsField.value = '';
    lastTap = null;
    try { localStorage.removeItem('nokia3310-draft'); } catch (error) {}
    syncSms();
    smsStatus.textContent = 'Сообщение очищено.';
  });

  function paintBars(playing) {
    bars.forEach((bar, index) => {
      bar.style.height = (playing ? Math.max(4, Math.round(levels[index] * 58)) : idleBars[index]) + 'px';
    });
  }
  function updateRing() {
    ringButton.querySelector('.button-text').textContent = ringPlaying ? 'Остановить' : 'Слушать мелодию';
    ringStatus.textContent = ringPlaying ? 'Играет классическая мелодия.' : 'Включи звук, чтобы услышать мелодию.';
  }
  function stopTune(finished = false) {
    playToken++;
    if (animation) cancelAnimationFrame(animation);
    animation = 0;
    oscillators.forEach((oscillator) => { try { oscillator.stop(); } catch (error) {} });
    oscillators = [];
    ringPlaying = false;
    levels.fill(0);
    paintBars(false);
    progress.style.width = finished ? '100%' : '0%';
    tuneTime.textContent = (finished ? totalTime : '0:00') + ' / ' + totalTime;
    updateRing();
    if (finished) ringStatus.textContent = 'Мелодия закончилась.';
    drawScreen();
  }
  async function toggleTune() {
    if (ringPlaying) { stopTune(); return; }
    const token = ++playToken;
    ringPlaying = true;
    progress.style.width = '0%';
    tuneTime.textContent = '0:00 / ' + totalTime;
    updateRing();
    drawScreen();
    try {
      if (!audioContext) {
        const AudioEngine = window.AudioContext || window.webkitAudioContext;
        if (!AudioEngine) throw new Error('Audio unavailable');
        audioContext = new AudioEngine();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = .65;
        frequencyData = new Uint8Array(analyser.frequencyBinCount);
        masterGain = audioContext.createGain();
        masterGain.gain.value = Number(volume.value) / 100 * .12;
        analyser.connect(masterGain);
        masterGain.connect(audioContext.destination);
      }
      if (audioContext.state === 'suspended') await audioContext.resume();
      if (token !== playToken || mode !== 'ring') return;
      ringStart = audioContext.currentTime + .05;
      let offset = 0;
      notes.forEach(([frequency, length]) => {
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();
        const start = ringStart + offset;
        oscillator.type = 'square';
        oscillator.frequency.value = frequency;
        envelope.gain.setValueAtTime(.0001, start);
        envelope.gain.linearRampToValueAtTime(.7, start + .015);
        envelope.gain.setValueAtTime(.7, start + length * .72);
        envelope.gain.exponentialRampToValueAtTime(.0001, start + length * .9);
        oscillator.connect(envelope);
        envelope.connect(analyser);
        oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
        oscillator.start(start);
        oscillator.stop(start + length * .94);
        oscillators.push(oscillator);
        offset += length;
      });
      const frame = () => {
        if (!ringPlaying || token !== playToken) return;
        const elapsed = Math.max(0, audioContext.currentTime - ringStart);
        if (elapsed >= duration) { stopTune(true); return; }
        analyser.getByteFrequencyData(frequencyData);
        for (let index = 0; index < levels.length; index++) {
          const bin = 2 + index * 3;
          levels[index] = Math.max(frequencyData[bin], frequencyData[bin + 1], frequencyData[bin + 2]) / 255;
        }
        paintBars(true);
        progress.style.width = Math.min(100, elapsed / duration * 100) + '%';
        tuneTime.textContent = clock(elapsed) + ' / ' + totalTime;
        drawScreen();
        animation = requestAnimationFrame(frame);
      };
      frame();
    } catch (error) {
      if (token !== playToken) return;
      stopTune();
      ringStatus.textContent = 'Не удалось включить звук в этом браузере.';
    }
  }
  volume.addEventListener('input', () => {
    $('#volume-value').textContent = volume.value + '%';
    if (masterGain && audioContext) masterGain.gain.setTargetAtTime(Number(volume.value) / 100 * .12, audioContext.currentTime, .03);
  });

  function setMode(next) {
    if (!modes.includes(next) || next === mode) return;
    if (mode === 'snake' && gameState === 'playing') {
      clearInterval(timer);
      timer = null;
      gameState = 'paused';
      updateGame();
    }
    if (mode === 'ring') stopTune();
    mode = next;
    lastTap = null;
    const index = modes.indexOf(mode);
    document.querySelectorAll('[data-mode]').forEach((button) => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    document.querySelectorAll('[data-panel]').forEach((panel) => { panel.hidden = panel.dataset.panel !== mode; });
    $('#card-mode-label').textContent = modeLabels[index];
    $('#mode-counter').textContent = two(index + 1) + ' / 03';
    drawScreen();
  }
  function phoneAction() {
    if (mode === 'snake') toggleGame();
    else if (mode === 'sms') smsField.focus();
    else toggleTune();
  }
  function pressKey(key) {
    if (mode === 'sms') { smsKey(key); return; }
    if (mode === 'ring') { if (key === '5') toggleTune(); return; }
    const numericDirections = {'2': [0, -1], '4': [-1, 0], '6': [1, 0], '8': [0, 1]};
    if (numericDirections[key]) changeDirection(...numericDirections[key]);
    else if (key === '5') toggleGame();
  }
  document.querySelectorAll('[data-mode]').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
  document.querySelectorAll('[data-direction]').forEach((button) => button.addEventListener('click', () => changeDirection(...directions[button.dataset.direction])));
  $('.keypad').addEventListener('click', (event) => {
    const button = event.target.closest('[data-key]');
    if (button) pressKey(button.dataset.key);
  });
  $('#phone-menu').addEventListener('click', () => setMode(modes[(modes.indexOf(mode) + 1) % modes.length]));
  $('#phone-ok').addEventListener('click', phoneAction);
  $('#phone-action').addEventListener('click', phoneAction);
  gameButton.addEventListener('click', toggleGame);
  $('#game-reset').addEventListener('click', resetGame);
  ringButton.addEventListener('click', toggleTune);
  document.addEventListener('keydown', (event) => {
    const tag = event.target.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT' || event.ctrlKey || event.metaKey || event.altKey) return;
    if (mode === 'snake') {
      const arrows = {ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0]};
      if (arrows[event.key]) { event.preventDefault(); changeDirection(...arrows[event.key]); }
      else if (event.key === ' ' && tag !== 'BUTTON') { event.preventDefault(); toggleGame(); }
    } else if (mode === 'sms') {
      if (event.key === 'Backspace') {
        event.preventDefault();
        smsField.value = Array.from(smsField.value).slice(0, -1).join('');
        lastTap = null;
        syncSms();
      } else if (event.key.length === 1 && '0123456789*#'.includes(event.key)) {
        event.preventDefault();
        smsKey(event.key);
      }
    } else if (event.key === ' ' && tag !== 'BUTTON') {
      event.preventDefault();
      toggleTune();
    }
  });
  resetGame();
  syncSms();
  paintBars(false);
})();
