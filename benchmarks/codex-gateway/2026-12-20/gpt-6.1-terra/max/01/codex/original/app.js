(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const views = { game: $('#game-screen'), sms: $('#sms-screen'), tone: $('#tone-screen') };
  const modeCards = $$('.mode-card');
  const announcement = $('#announcement');
  const actionLabel = $('#action-label');
  const screenPrimary = $('#screen-primary');
  const screenSecondary = $('#screen-secondary');
  const detailText = $('#detail-text');
  const smsInput = $('#sms-input');
  const canvas = $('#snake-canvas');
  const context = canvas.getContext('2d');
  const visualizerBars = $('#visualizer-bars');
  const screenBars = $('#screen-bars');
  const soundToggle = $('#sound-toggle');

  const modes = {
    game: {
      title: 'ЗМЕЙКА II', kicker: 'ПРАВИЛА ИГРЫ',
      text: 'Собирай точки и не врезайся в стены. Управляй стрелками или кнопками 2, 4, 6, 8.',
      hint: 'или нажми центральную кнопку телефона', secondary: 'C: СБРОС'
    },
    sms: {
      title: 'СООБЩЕНИЯ', kicker: 'НОВОЕ СООБЩЕНИЕ',
      text: 'Пиши прямо на экране или нажимай цифры несколько раз, чтобы выбрать букву. # меняет регистр.',
      hint: 'сохранить черновик в этом браузере', secondary: 'C: СТЕРЕТЬ'
    },
    tone: {
      title: 'МЕЛОДИИ', kicker: 'ЗВУЧИТ ЗНАКОМО?',
      text: 'Нажми «слушать» и узнай мелодию с первых нот. Полоски двигаются в такт звуку.',
      hint: 'или нажми центральную кнопку телефона', secondary: 'C: СТОП'
    }
  };

  let currentMode = 'game';
  let isSoundOn = true;
  let smsUppercase = true;
  let lastTap = null;
  let smsStatusTimer;

  function announce(message) {
    announcement.textContent = '';
    window.setTimeout(() => { announcement.textContent = message; }, 30);
  }

  function readStorage(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; } catch (_) { return fallback; }
  }

  function writeStorage(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (_) { return false; }
  }

  function selectMode(mode) {
    if (!modes[mode]) return;
    if (currentMode === 'game' && mode !== 'game' && game.status === 'playing') pauseGame();
    if (currentMode === 'tone' && mode !== 'tone') stopTone();
    currentMode = mode;
    lastTap = null;
    Object.entries(views).forEach(([name, view]) => { view.hidden = name !== mode; });
    modeCards.forEach((card) => {
      const active = card.dataset.mode === mode;
      card.classList.toggle('active', active);
      card.setAttribute('aria-pressed', String(active));
    });
    $('#screen-title').textContent = modes[mode].title;
    $('#detail-kicker').textContent = modes[mode].kicker;
    detailText.textContent = modes[mode].text;
    $('#control-hint').textContent = modes[mode].hint;
    screenSecondary.textContent = modes[mode].secondary;
    $('#visualizer').hidden = mode !== 'tone';
    updateAction();
  }

  function updateAction() {
    if (currentMode === 'game') {
      const playing = game.status === 'playing';
      const label = playing ? 'ПАУЗА' : game.status === 'paused' ? 'ПРОДОЛЖИТЬ' : game.status === 'over' ? 'ИГРАТЬ ЕЩЁ' : 'НАЧАТЬ ИГРУ';
      actionLabel.textContent = label;
      screenPrimary.textContent = playing ? 'ПАУЗА' : game.status === 'over' ? 'ЗАНОВО' : 'ИГРАТЬ';
    } else if (currentMode === 'sms') {
      actionLabel.textContent = 'СОХРАНИТЬ ЧЕРНОВИК';
      screenPrimary.textContent = 'СОХР.';
    } else {
      actionLabel.textContent = tone.playing ? 'ОСТАНОВИТЬ' : 'СЛУШАТЬ РИНГТОН';
      screenPrimary.textContent = tone.playing ? 'СТОП' : 'ИГРАТЬ';
    }
  }

  // Snake uses the same small, discrete grid as a monochrome phone display.
  const columns = 20;
  const rows = 10;
  const cellSize = 8;
  const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const game = {
    snake: [], food: { x: 15, y: 3 }, direction: directions.right, nextDirection: directions.right,
    score: 0, best: Math.max(0, Number.parseInt(readStorage('nokia3310-best', '0'), 10) || 0),
    status: 'ready', timer: null, turned: false
  };

  function resetGame() {
    window.clearInterval(game.timer);
    game.timer = null;
    game.snake = [{ x: 7, y: 5 }, { x: 6, y: 5 }, { x: 5, y: 5 }, { x: 4, y: 5 }, { x: 4, y: 6 }, { x: 3, y: 6 }];
    game.food = { x: 15, y: 3 };
    game.direction = directions.right;
    game.nextDirection = directions.right;
    game.score = 0;
    game.status = 'ready';
    game.turned = false;
    showGameOverlay('ЗМЕЙКА II', 'НАЖМИ OK');
    drawGame();
    updateGameScore();
    if (currentMode === 'game') updateAction();
  }

  function showGameOverlay(title, text) {
    $('#game-overlay-title').textContent = title;
    $('#game-overlay-text').textContent = text;
    $('#game-overlay').hidden = false;
  }

  function drawGame() {
    context.fillStyle = '#b7c8a4';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = 'rgba(63, 91, 61, .13)';
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) context.fillRect(x * cellSize + 3, y * cellSize + 3, 1, 1);
    }
    context.fillStyle = '#304a32';
    context.fillRect(game.food.x * cellSize + 1, game.food.y * cellSize + 1, 6, 6);
    context.fillStyle = '#b7c8a4';
    context.fillRect(game.food.x * cellSize + 3, game.food.y * cellSize + 3, 2, 2);
    context.fillStyle = '#304a32';
    game.snake.forEach((segment, index) => {
      context.fillRect(segment.x * cellSize, segment.y * cellSize, 7, 7);
      if (index === 0) {
        context.fillStyle = '#b7c8a4';
        context.fillRect(segment.x * cellSize + 2, segment.y * cellSize + 2, 2, 2);
        context.fillStyle = '#304a32';
      }
    });
  }

  function updateGameScore() {
    $('#score').textContent = String(game.score).padStart(2, '0');
    $('#best-score').textContent = String(game.best).padStart(2, '0');
  }

  function placeFood() {
    const empty = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        if (!game.snake.some((part) => part.x === x && part.y === y)) empty.push({ x, y });
      }
    }
    if (!empty.length) {
      endGame(true);
      return;
    }
    game.food = empty[Math.floor(Math.random() * empty.length)];
  }

  function gameTick() {
    game.direction = game.nextDirection;
    game.turned = false;
    const head = { x: game.snake[0].x + game.direction.x, y: game.snake[0].y + game.direction.y };
    const eating = head.x === game.food.x && head.y === game.food.y;
    const body = eating ? game.snake : game.snake.slice(0, -1);
    if (head.x < 0 || head.x >= columns || head.y < 0 || head.y >= rows || body.some((part) => part.x === head.x && part.y === head.y)) {
      endGame(false);
      return;
    }
    game.snake.unshift(head);
    if (eating) {
      game.score++;
      if (game.score > game.best) {
        game.best = game.score;
        writeStorage('nokia3310-best', String(game.best));
      }
      updateGameScore();
      placeFood();
    } else {
      game.snake.pop();
    }
    drawGame();
  }

  function endGame(won) {
    window.clearInterval(game.timer);
    game.timer = null;
    game.status = 'over';
    showGameOverlay(won ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА', `СЧЁТ: ${game.score}`);
    updateAction();
    announce(`${won ? 'Победа' : 'Игра окончена'}. Счёт: ${game.score}.`);
  }

  function startGame() {
    if (game.status === 'over') resetGame();
    game.status = 'playing';
    $('#game-overlay').hidden = true;
    window.clearInterval(game.timer);
    game.timer = window.setInterval(gameTick, 165);
    updateAction();
  }

  function pauseGame() {
    if (game.status !== 'playing') return;
    window.clearInterval(game.timer);
    game.timer = null;
    game.status = 'paused';
    showGameOverlay('ПАУЗА', 'НАЖМИ OK');
    if (currentMode === 'game') updateAction();
  }

  function turnSnake(name) {
    const next = directions[name];
    if (!next || game.turned || game.status === 'over') return;
    if (next.x === -game.direction.x && next.y === -game.direction.y) return;
    game.nextDirection = next;
    game.turned = true;
    if (game.status === 'ready') startGame();
  }

  // A phone-key press cycles through its letters while the cursor stays in place.
  const letterKeys = {
    '1': '.,?!', '2': 'АБВГ', '3': 'ДЕЖЗ', '4': 'ИЙКЛ', '5': 'МНОП',
    '6': 'РСТУ', '7': 'ФХЦЧ', '8': 'ШЩЪЫ', '9': 'ЬЭЮЯ', '0': ' ', '*': '+-/:;()'
  };

  function updateSms() {
    $('#sms-count').textContent = smsInput.value.length;
    $('#sms-case').textContent = smsUppercase ? 'АБВ' : 'абв';
    $('#sms-status').textContent = 'ЧЕРНОВИК';
  }

  function pressDigit(digit) {
    if (digit === '#') {
      smsUppercase = !smsUppercase;
      lastTap = null;
      updateSms();
      return;
    }
    const characters = letterKeys[digit];
    if (!characters) return;
    const now = Date.now();
    const start = smsInput.selectionStart;
    const end = smsInput.selectionEnd;
    const repeat = digit !== '0' && lastTap && lastTap.digit === digit && now - lastTap.time < 1100 && start === end && start === lastTap.index + 1;
    const index = repeat ? lastTap.index : start;
    const cycle = repeat ? (lastTap.cycle + 1) % characters.length : 0;
    const character = smsUppercase ? characters[cycle] : characters[cycle].toLowerCase();
    const replaceEnd = repeat ? index + 1 : end;
    if (smsInput.value.length - (replaceEnd - index) + character.length > 160) return;
    smsInput.setRangeText(character, index, replaceEnd, 'end');
    lastTap = { digit, index, cycle, time: now };
    updateSms();
  }

  function deleteSmsCharacter() {
    const start = smsInput.selectionStart;
    const end = smsInput.selectionEnd;
    if (start !== end) smsInput.setRangeText('', start, end, 'end');
    else if (start > 0) smsInput.setRangeText('', start - 1, start, 'end');
    lastTap = null;
    updateSms();
  }

  function saveSms() {
    const saved = writeStorage('nokia3310-draft', smsInput.value);
    const message = saved ? 'СОХРАНЕНО' : 'НЕ СОХРАНЕНО';
    $('#sms-status').textContent = message;
    announce(saved ? 'Черновик сохранён в этом браузере.' : 'Не удалось сохранить черновик в этом браузере.');
    window.clearTimeout(smsStatusTimer);
    smsStatusTimer = window.setTimeout(() => { $('#sms-status').textContent = 'ЧЕРНОВИК'; }, 2500);
  }

  smsInput.value = readStorage('nokia3310-draft', '').slice(0, 160);
  smsInput.addEventListener('input', () => { lastTap = null; updateSms(); });
  smsInput.addEventListener('click', () => { lastTap = null; });

  // A monophonic arrangement of the familiar Nokia Tune, made with Web Audio.
  const notes = [
    [659.25, .16], [587.33, .16], [369.99, .32], [415.30, .32],
    [554.37, .16], [493.88, .16], [293.66, .32], [329.63, .32],
    [493.88, .16], [440.00, .16], [277.18, .32], [329.63, .32], [440.00, .58]
  ];
  const tone = { audio: null, analyser: null, master: null, filter: null, oscillators: [], playing: false, startedAt: 0, duration: notes.reduce((sum, note) => sum + note[1], 0), timer: null, frame: null };
  const idlePattern = [4, 7, 11, 6, 14, 8, 18, 11, 7, 15, 22, 12, 8, 17, 11, 20, 9, 15, 7, 12, 19, 8, 14, 6, 10, 5, 8, 4];
  for (let i = 0; i < idlePattern.length; i++) visualizerBars.appendChild(document.createElement('i'));
  for (let i = 0; i < 9; i++) screenBars.appendChild(document.createElement('i'));

  function drawIdleBars() {
    Array.from(visualizerBars.children).forEach((bar, i) => { bar.style.height = `${idlePattern[i]}px`; });
    Array.from(screenBars.children).forEach((bar, i) => { bar.style.height = `${[8, 15, 11, 24, 17, 30, 20, 13, 7][i]}px`; });
  }

  function createAudio() {
    if (tone.audio) return true;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return false;
    try {
      tone.audio = new AudioContext();
      tone.filter = tone.audio.createBiquadFilter();
      tone.filter.type = 'lowpass';
      tone.filter.frequency.value = 2300;
      tone.analyser = tone.audio.createAnalyser();
      tone.analyser.fftSize = 512;
      tone.analyser.smoothingTimeConstant = .65;
      tone.master = tone.audio.createGain();
      tone.master.gain.value = isSoundOn ? .065 : 0;
      tone.filter.connect(tone.analyser);
      tone.analyser.connect(tone.master);
      tone.master.connect(tone.audio.destination);
      return true;
    } catch (_) {
      tone.audio = null;
      return false;
    }
  }

  function formatTime(seconds) {
    return `0:${String(Math.max(0, Math.floor(seconds))).padStart(2, '0')}`;
  }

  function animateTone() {
    if (!tone.playing) return;
    const elapsed = Math.max(0, Math.min(tone.duration, tone.audio.currentTime - tone.startedAt));
    $('#tone-time').textContent = formatTime(elapsed);
    $('#visualizer-label').textContent = `NOKIA TUNE · ${formatTime(elapsed).padStart(5, '0')}`;
    const frequencies = new Uint8Array(tone.analyser.frequencyBinCount);
    tone.analyser.getByteFrequencyData(frequencies);
    Array.from(visualizerBars.children).forEach((bar, i) => {
      const value = frequencies[Math.min(frequencies.length - 1, 2 + i)] / 255;
      bar.style.height = `${Math.max(3, Math.round(value * 29))}px`;
    });
    Array.from(screenBars.children).forEach((bar, i) => {
      const value = frequencies[3 + i * 3] / 255;
      bar.style.height = `${Math.max(4, Math.round(value * 37))}px`;
    });
    tone.frame = window.requestAnimationFrame(animateTone);
  }

  async function startTone() {
    if (!createAudio()) {
      detailText.textContent = 'К сожалению, этот браузер не поддерживает воспроизведение звука.';
      announce('Этот браузер не поддерживает воспроизведение звука.');
      return;
    }
    try {
      await tone.audio.resume();
    } catch (_) {
      detailText.textContent = 'Не удалось включить звук. Попробуй ещё раз.';
      return;
    }
    if (currentMode !== 'tone' || tone.playing) return;
    tone.playing = true;
    tone.startedAt = tone.audio.currentTime + .04;
    let position = tone.startedAt;
    tone.oscillators = notes.map(([frequency, duration]) => {
      const oscillator = tone.audio.createOscillator();
      const envelope = tone.audio.createGain();
      oscillator.type = 'square';
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(.0001, position);
      envelope.gain.linearRampToValueAtTime(1, position + .012);
      envelope.gain.setValueAtTime(1, position + Math.max(.013, duration - .035));
      envelope.gain.exponentialRampToValueAtTime(.0001, position + duration - .005);
      oscillator.connect(envelope);
      envelope.connect(tone.filter);
      oscillator.start(position);
      oscillator.stop(position + duration);
      position += duration;
      return oscillator;
    });
    $('#tone-state').textContent = 'ВОСПРОИЗВОДИТСЯ';
    updateAction();
    animateTone();
    tone.timer = window.setTimeout(() => stopTone(true), (tone.duration + .12) * 1000);
  }

  function stopTone(finished = false) {
    if (tone.timer) window.clearTimeout(tone.timer);
    if (tone.frame) window.cancelAnimationFrame(tone.frame);
    tone.timer = null;
    tone.frame = null;
    tone.oscillators.forEach((oscillator) => {
      try { oscillator.stop(); } catch (_) { /* Already stopped. */ }
      oscillator.disconnect();
    });
    tone.oscillators = [];
    tone.playing = false;
    $('#tone-state').textContent = finished ? 'МЕЛОДИЯ ОКОНЧЕНА' : 'ГОТОВ К ВОСПР.';
    $('#tone-time').textContent = finished ? formatTime(tone.duration) : '0:00';
    $('#visualizer-label').textContent = `NOKIA TUNE · ${finished ? formatTime(tone.duration).padStart(5, '0') : '00:00'}`;
    drawIdleBars();
    if (currentMode === 'tone') updateAction();
  }

  function primaryAction() {
    if (currentMode === 'game') {
      if (game.status === 'playing') pauseGame();
      else startGame();
    } else if (currentMode === 'sms') {
      saveSms();
    } else if (tone.playing) {
      stopTone();
    } else {
      startTone();
    }
  }

  function secondaryAction() {
    if (currentMode === 'game') resetGame();
    else if (currentMode === 'sms') deleteSmsCharacter();
    else stopTone();
  }

  modeCards.forEach((card) => card.addEventListener('click', () => selectMode(card.dataset.mode)));
  $('#action-button').addEventListener('click', primaryAction);
  $('#phone-ok').addEventListener('click', primaryAction);
  $('#phone-back').addEventListener('click', secondaryAction);
  $('#phone-menu').addEventListener('click', () => {
    const names = ['game', 'sms', 'tone'];
    selectMode(names[(names.indexOf(currentMode) + 1) % names.length]);
  });
  $$('.direction').forEach((button) => button.addEventListener('click', () => {
    if (currentMode === 'game') turnSnake(button.dataset.direction);
  }));
  $$('[data-digit]').forEach((button) => button.addEventListener('click', () => {
    const digit = button.dataset.digit;
    if (currentMode === 'sms') pressDigit(digit);
    else if (currentMode === 'game') {
      const digitDirections = { '2': 'up', '4': 'left', '6': 'right', '8': 'down' };
      if (digitDirections[digit]) turnSnake(digitDirections[digit]);
      else if (digit === '5') primaryAction();
    }
  }));
  soundToggle.addEventListener('click', () => {
    isSoundOn = !isSoundOn;
    soundToggle.setAttribute('aria-pressed', String(isSoundOn));
    soundToggle.setAttribute('aria-label', isSoundOn ? 'Выключить звук' : 'Включить звук');
    $('#sound-label').textContent = isSoundOn ? 'ЗВУК ВКЛЮЧЁН' : 'ЗВУК ВЫКЛЮЧЕН';
    if (tone.master) tone.master.gain.setTargetAtTime(isSoundOn ? .065 : 0, tone.audio.currentTime, .02);
  });

  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.target === smsInput) return;
    if (currentMode === 'game') {
      const keyDirections = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', '2': 'up', '4': 'left', '6': 'right', '8': 'down' };
      if (keyDirections[event.key]) {
        event.preventDefault();
        turnSnake(keyDirections[event.key]);
      } else if ((event.key === ' ' || event.key === 'Enter' || event.key === '5') && event.target.tagName !== 'BUTTON') {
        event.preventDefault();
        primaryAction();
      }
    } else if (currentMode === 'sms') {
      if (event.key === 'Backspace') {
        event.preventDefault();
        deleteSmsCharacter();
      } else if (event.key.length === 1 && !(event.key === ' ' && event.target.tagName === 'BUTTON')) {
        event.preventDefault();
        const start = smsInput.selectionStart;
        const end = smsInput.selectionEnd;
        if (smsInput.value.length - (end - start) < 160) smsInput.setRangeText(event.key, start, end, 'end');
        lastTap = null;
        updateSms();
        smsInput.focus({ preventScroll: true });
      }
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseGame();
      if (tone.playing) stopTone();
    }
  });

  updateSms();
  drawIdleBars();
  resetGame();
  selectMode('game');
})();
