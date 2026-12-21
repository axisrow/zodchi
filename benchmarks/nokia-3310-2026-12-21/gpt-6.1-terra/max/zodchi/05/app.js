(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const modes = ['snake', 'sms', 'tone'];
  let activeMode = 'snake';

  function updateClock() {
    byId('phone-clock').textContent = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', hour12: false });
  }
  updateClock();
  setInterval(updateClock, 30000);

  const canvas = byId('snake-canvas');
  const ctx = canvas.getContext('2d');
  const cols = 21;
  const rows = 10;
  const cell = 4;
  let snake = [];
  let direction = { x: 1, y: 0 };
  let nextDirection = { x: 1, y: 0 };
  let turnQueued = false;
  let food = { x: 15, y: 5 };
  let score = 0;
  let gameState = 'ready';
  let gameTimer = null;

  function stopGameTimer() {
    if (gameTimer !== null) clearInterval(gameTimer);
    gameTimer = null;
  }

  function drawSnake() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = 'rgba(58, 84, 53, .13)';
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) ctx.fillRect(x * cell + 1, y * cell + 1, 1, 1);
    }
    ctx.fillStyle = '#2c442d';
    ctx.fillRect(food.x * cell + 1, food.y * cell, 2, 4);
    ctx.fillRect(food.x * cell, food.y * cell + 1, 4, 2);
    snake.forEach((part, index) => {
      ctx.fillRect(part.x * cell, part.y * cell, 3, 3);
      if (index === 0) {
        ctx.fillStyle = '#b6c798';
        ctx.fillRect(part.x * cell + 1, part.y * cell + 1, 1, 1);
        ctx.fillStyle = '#2c442d';
      }
    });
  }

  function updateGameUI() {
    const labels = {
      ready: ['ГОТОВЫ?', 'Начать игру', 'СТАРТ'],
      running: ['ИГРА ИДЁТ', 'Пауза', 'ПАУЗА'],
      paused: ['ПАУЗА', 'Продолжить', 'ПРОДОЛЖ.'],
      over: ['ИГРА ОКОНЧЕНА', 'Играть снова', 'ЗАНОВО'],
      won: ['ПОБЕДА!', 'Играть снова', 'ЗАНОВО']
    };
    const current = labels[gameState];
    const value = String(score).padStart(2, '0');
    byId('lcd-score').textContent = value;
    byId('game-score').textContent = value;
    if (byId('game-state').textContent !== current[0]) byId('game-state').textContent = current[0];
    byId('game-toggle-label').textContent = current[1];
    byId('snake-overlay').textContent = current[0];
    byId('snake-overlay').hidden = gameState === 'running';
    if (activeMode === 'snake') {
      byId('lcd-action').textContent = current[2];
      byId('select-key').setAttribute('aria-label', current[1]);
    }
  }

  function resetGame() {
    stopGameTimer();
    snake = [{ x: 6, y: 5 }, { x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    turnQueued = false;
    food = { x: 15, y: 5 };
    score = 0;
    gameState = 'ready';
    drawSnake();
    updateGameUI();
  }

  function pauseGame() {
    if (gameState !== 'running') return;
    stopGameTimer();
    gameState = 'paused';
    updateGameUI();
  }

  function toggleGame() {
    if (gameState === 'running') {
      pauseGame();
      return;
    }
    if (gameState === 'over' || gameState === 'won') resetGame();
    gameState = 'running';
    stopGameTimer();
    gameTimer = setInterval(gameTick, 220);
    updateGameUI();
  }

  function placeFood() {
    const free = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!snake.some((part) => part.x === x && part.y === y)) free.push({ x, y });
      }
    }
    if (!free.length) return false;
    food = free[Math.floor(Math.random() * free.length)];
    return true;
  }

  function gameTick() {
    direction = nextDirection;
    turnQueued = false;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    const eating = head.x === food.x && head.y === food.y;
    const body = eating ? snake : snake.slice(0, -1);
    const collision = head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows ||
      body.some((part) => part.x === head.x && part.y === head.y);
    if (collision) {
      stopGameTimer();
      gameState = 'over';
      updateGameUI();
      return;
    }
    snake.unshift(head);
    if (eating) {
      score++;
      if (!placeFood()) {
        stopGameTimer();
        gameState = 'won';
      }
    } else {
      snake.pop();
    }
    drawSnake();
    updateGameUI();
  }

  function steer(dx, dy) {
    if (activeMode !== 'snake' || gameState === 'paused' || gameState === 'over' || gameState === 'won') return;
    if (gameState === 'ready') toggleGame();
    if (turnQueued || (dx === direction.x && dy === direction.y) ||
      (dx === -direction.x && dy === -direction.y)) return;
    nextDirection = { x: dx, y: dy };
    turnQueued = true;
  }

  const smsInput = byId('sms-input');
  const storageKey = 'nokia3310-sms-draft';
  let lastTap = null;
  const keyCharacters = {
    '1': '.,?!1', '2': 'АБВГ2', '3': 'ДЕЖЗ3', '4': 'ИЙКЛ4',
    '5': 'МНОП5', '6': 'РСТУ6', '7': 'ФХЦЧ7', '8': 'ШЩЪЫ8',
    '9': 'ЬЭЮЯ9', '0': ' 0', '*': '*+', '#': '#'
  };

  function updateSms() {
    const value = smsInput.value;
    byId('sms-count').textContent = value.length + ' / 160';
    byId('lcd-count').textContent = value.length + '/160';
    const display = byId('lcd-message');
    display.textContent = value || 'Введите сообщение...';
    display.classList.toggle('is-placeholder', !value);
    display.scrollTop = display.scrollHeight;
  }

  function smsChanged() {
    byId('sms-feedback').textContent = 'Сообщения не отправляются.';
    updateSms();
  }

  function typePhoneKey(key) {
    const chars = keyCharacters[key];
    if (!chars) return;
    const start = smsInput.selectionStart;
    const end = smsInput.selectionEnd;
    const now = Date.now();
    const cycling = lastTap && lastTap.key === key && now - lastTap.time < 1100 &&
      start === end && start === lastTap.end && smsInput.value.slice(start - 1, start) === lastTap.character;
    const index = cycling ? (lastTap.index + 1) % chars.length : 0;
    const character = chars[index];
    if (cycling) {
      smsInput.setRangeText(character, start - 1, start, 'end');
    } else {
      if (smsInput.value.length - (end - start) >= 160) return;
      smsInput.setRangeText(character, start, end, 'end');
    }
    lastTap = { key, index, character, end: smsInput.selectionEnd, time: now };
    smsChanged();
  }

  function deleteSmsCharacter() {
    const start = smsInput.selectionStart;
    const end = smsInput.selectionEnd;
    if (start !== end) smsInput.setRangeText('', start, end, 'end');
    else if (start > 0) {
      const previous = Array.from(smsInput.value.slice(0, start)).pop();
      smsInput.setRangeText('', start - previous.length, start, 'end');
    }
    lastTap = null;
    smsChanged();
  }

  try {
    smsInput.value = (localStorage.getItem(storageKey) || '').slice(0, 160);
  } catch (error) {
    // Composing still works when browser storage is unavailable.
  }
  updateSms();
  smsInput.addEventListener('input', () => { lastTap = null; smsChanged(); });
  smsInput.addEventListener('click', () => { lastTap = null; });
  byId('sms-clear').addEventListener('click', () => {
    smsInput.value = '';
    lastTap = null;
    smsChanged();
  });
  byId('sms-save').addEventListener('click', () => {
    try {
      localStorage.setItem(storageKey, smsInput.value);
      byId('sms-feedback').textContent = 'Черновик сохранён в этом браузере. Сообщения не отправляются.';
    } catch (error) {
      byId('sms-feedback').textContent = 'Не удалось сохранить черновик. Сообщения не отправляются.';
    }
  });

  const notes = [
    [659.26, .16], [587.33, .16], [369.99, .32], [415.30, .32],
    [554.37, .16], [493.88, .16], [293.66, .32], [329.63, .32],
    [493.88, .16], [440.00, .16], [277.18, .32], [329.63, .32], [440.00, .64]
  ];
  const toneDuration = notes.reduce((sum, note) => sum + note[1], 0);
  const idleHeights = [8, 13, 20, 12, 27, 38, 22, 14, 30, 45, 28, 17, 34, 49, 31, 18, 30, 41, 24, 15, 26, 18, 11, 7];
  const visualBars = idleHeights.map((height) => {
    const bar = document.createElement('i');
    bar.style.height = height + 'px';
    byId('visual-bars').appendChild(bar);
    return bar;
  });
  const lcdBars = idleHeights.filter((_, index) => index % 2 === 0).map((height) => {
    const bar = document.createElement('i');
    bar.style.height = Math.max(4, Math.round(height / 2)) + 'px';
    byId('lcd-bars').appendChild(bar);
    return bar;
  });
  let audioContext = null;
  let analyser = null;
  let toneState = 'idle';
  let toneToken = 0;
  let toneFrame = null;
  let toneOscillators = [];
  let toneStart = 0;

  function formatTime(seconds) {
    const value = Math.max(0, Math.floor(seconds));
    return Math.floor(value / 60) + ':' + String(value % 60).padStart(2, '0');
  }
  byId('tone-total').textContent = formatTime(Math.ceil(toneDuration));

  function idleVisualization() {
    visualBars.forEach((bar, index) => { bar.style.height = idleHeights[index] + 'px'; });
    lcdBars.forEach((bar, index) => { bar.style.height = Math.max(4, Math.round(idleHeights[index * 2] / 2)) + 'px'; });
  }

  function updateToneControls() {
    const playing = toneState !== 'idle';
    byId('tone-toggle-label').textContent = playing ? 'Остановить' : 'Слушать рингтон';
    byId('lcd-tone-state').textContent = playing ? 'ИГРАЕТ' : 'НАЖМИТЕ ИГРАТЬ';
    if (activeMode === 'tone') {
      byId('lcd-action').textContent = playing ? 'СТОП' : 'ИГРАТЬ';
      byId('select-key').setAttribute('aria-label', playing ? 'Остановить рингтон' : 'Слушать рингтон');
    }
  }

  function stopTone(completed = false) {
    toneToken++;
    if (toneFrame !== null) cancelAnimationFrame(toneFrame);
    toneFrame = null;
    toneOscillators.forEach((oscillator) => {
      try { oscillator.stop(); } catch (error) { /* Already stopped. */ }
    });
    toneOscillators = [];
    toneState = 'idle';
    byId('tone-progress').style.width = completed ? '100%' : '0%';
    byId('tone-elapsed').textContent = completed ? formatTime(Math.ceil(toneDuration)) : '0:00';
    byId('tone-status').textContent = completed ? 'Мелодия завершена.' : 'Звук появится после нажатия.';
    idleVisualization();
    updateToneControls();
  }

  function animateTone(token) {
    if (token !== toneToken || toneState !== 'playing') return;
    const elapsed = Math.max(0, audioContext.currentTime - toneStart);
    if (elapsed >= toneDuration) {
      stopTone(true);
      return;
    }
    byId('tone-progress').style.width = Math.min(100, elapsed / toneDuration * 100) + '%';
    byId('tone-elapsed').textContent = formatTime(elapsed);
    const data = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(data);
    visualBars.forEach((bar, index) => {
      const bin = 1 + Math.floor(index * 23 / (visualBars.length - 1));
      bar.style.height = (4 + Math.round(data[bin] / 255 * 50)) + 'px';
    });
    lcdBars.forEach((bar, index) => {
      const bin = 1 + Math.floor(index * 17 / (lcdBars.length - 1));
      bar.style.height = (3 + Math.round(data[bin] / 255 * 22)) + 'px';
    });
    toneFrame = requestAnimationFrame(() => animateTone(token));
  }

  async function startTone() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) {
      byId('tone-status').textContent = 'В этом браузере звук недоступен.';
      return;
    }
    const token = ++toneToken;
    toneState = 'starting';
    byId('tone-status').textContent = 'Подготовка звука...';
    updateToneControls();
    try {
      if (!audioContext) {
        audioContext = new Audio();
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = .65;
        analyser.connect(audioContext.destination);
      }
      await audioContext.resume();
      if (token !== toneToken || activeMode !== 'tone') return;
      toneState = 'playing';
      toneStart = audioContext.currentTime + .05;
      let start = toneStart;
      toneOscillators = [];
      notes.forEach(([frequency, duration]) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(frequency, start);
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.exponentialRampToValueAtTime(.045, start + .012);
        gain.gain.setValueAtTime(.045, start + duration * .72);
        gain.gain.exponentialRampToValueAtTime(.0001, start + duration * .96);
        oscillator.connect(gain);
        gain.connect(analyser);
        oscillator.start(start);
        oscillator.stop(start + duration);
        toneOscillators.push(oscillator);
        start += duration;
      });
      byId('tone-status').textContent = 'Воспроизведение...';
      updateToneControls();
      animateTone(token);
    } catch (error) {
      if (token === toneToken) {
        stopTone();
        byId('tone-status').textContent = 'Не удалось воспроизвести звук.';
      }
    }
  }

  function toggleTone() {
    if (toneState === 'idle') startTone();
    else stopTone();
  }

  function setMode(mode) {
    if (!modes.includes(mode)) return;
    if (activeMode !== mode) {
      if (activeMode === 'snake') pauseGame();
      if (activeMode === 'tone') stopTone();
    }
    activeMode = mode;
    modes.forEach((item, index) => {
      byId('display-' + item).hidden = item !== mode;
      byId('detail-' + item).hidden = item !== mode;
      const tab = document.querySelector('.feature-tab[data-mode=' + item + ']');
      tab.classList.toggle('active', item === mode);
      tab.setAttribute('aria-pressed', String(item === mode));
      if (item === mode) byId('lcd-page').textContent = String(index + 1).padStart(2, '0');
    });
    if (mode === 'snake') {
      byId('clear-key').setAttribute('aria-label', 'Пауза игры');
      updateGameUI();
    } else if (mode === 'sms') {
      byId('lcd-action').textContent = 'ПИСАТЬ';
      byId('select-key').setAttribute('aria-label', 'Написать сообщение');
      byId('clear-key').setAttribute('aria-label', 'Удалить символ');
      updateSms();
    } else {
      byId('clear-key').setAttribute('aria-label', 'Остановить рингтон');
      updateToneControls();
    }
  }

  function phoneKey(key) {
    if (activeMode === 'sms') {
      typePhoneKey(key);
    } else if (activeMode === 'snake') {
      const directions = { '2': [0, -1], '4': [-1, 0], '6': [1, 0], '8': [0, 1] };
      if (directions[key]) steer(...directions[key]);
      else if (key === '5') toggleGame();
    }
  }

  document.querySelectorAll('.feature-tab').forEach((tab) => tab.addEventListener('click', () => setMode(tab.dataset.mode)));
  document.querySelectorAll('.number-key').forEach((key) => key.addEventListener('click', () => phoneKey(key.dataset.key)));
  byId('hero-play').addEventListener('click', () => {
    setMode('snake');
    if (gameState !== 'running') toggleGame();
    if (window.matchMedia && window.matchMedia('(max-width: 620px)').matches) {
      document.querySelector('.phone-stage').scrollIntoView({ behavior: 'auto', block: 'center' });
    }
  });
  byId('game-toggle').addEventListener('click', toggleGame);
  byId('game-reset').addEventListener('click', () => { resetGame(); toggleGame(); });
  byId('tone-toggle').addEventListener('click', toggleTone);
  byId('select-key').addEventListener('click', () => {
    if (activeMode === 'snake') toggleGame();
    else if (activeMode === 'sms') smsInput.focus();
    else toggleTone();
  });
  byId('clear-key').addEventListener('click', () => {
    if (activeMode === 'snake') pauseGame();
    else if (activeMode === 'sms') deleteSmsCharacter();
    else stopTone();
  });
  byId('previous-mode').addEventListener('click', () => setMode(modes[(modes.indexOf(activeMode) + modes.length - 1) % modes.length]));
  byId('next-mode').addEventListener('click', () => setMode(modes[(modes.indexOf(activeMode) + 1) % modes.length]));

  document.addEventListener('keydown', (event) => {
    const target = event.target;
    if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const arrows = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (activeMode === 'snake' && arrows[event.key]) {
      event.preventDefault();
      steer(...arrows[event.key]);
    } else if ((activeMode === 'snake' || activeMode === 'sms') && /^[0-9*#]$/.test(event.key)) {
      event.preventDefault();
      phoneKey(event.key);
    } else if (activeMode === 'sms' && event.key === 'Backspace') {
      event.preventDefault();
      deleteSmsCharacter();
    }
  });

  resetGame();
  setMode('snake');
})();