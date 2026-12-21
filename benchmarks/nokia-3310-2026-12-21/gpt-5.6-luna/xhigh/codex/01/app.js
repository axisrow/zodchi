(() => {
  'use strict';

  const views = [...document.querySelectorAll('.screen-view')];
  const menuTiles = [...document.querySelectorAll('.menu-tile')];
  const toast = document.querySelector('#toast');
  const statusTime = document.querySelector('#statusTime');
  const homeTime = document.querySelector('#homeTime');
  const homeDay = document.querySelector('.home-day');
  const softLeft = document.querySelector('#softLeft');
  const softRight = document.querySelector('#softRight');
  const dpadCenter = document.querySelector('#dpadCenter');
  const smsInput = document.querySelector('#smsInput');
  const recipientInput = document.querySelector('#recipientInput');
  const smsCount = document.querySelector('#smsCount');
  const smsStatus = document.querySelector('#smsStatus');
  const ringtoneState = document.querySelector('#ringtoneState');
  const visualizer = document.querySelector('#visualizer');

  let currentMode = 'home';
  let toastTimer;
  let audioContext;
  let melodyTimer;
  let melodyPlaying = false;

  function getStoredBest() {
    try { return Number(localStorage.getItem('nokia3310-best') || 0); }
    catch { return 0; }
  }

  function storeBest(score) {
    try { localStorage.setItem('nokia3310-best', String(score)); }
    catch { /* local storage can be disabled in private browsing */ }
  }

  const snake = {
    cols: 16,
    rows: 10,
    body: [],
    food: { x: 10, y: 4 },
    direction: { x: 1, y: 0 },
    queuedDirection: { x: 1, y: 0 },
    score: 0,
    best: getStoredBest(),
    timer: null,
    running: false,
    gameOver: false
  };

  const melody = [
    [659.25, .16], [659.25, .16], [659.25, .16], [523.25, .28],
    [783.99, .28], [659.25, .16], [523.25, .16], [440, .28],
    [659.25, .16], [659.25, .16], [659.25, .16], [523.25, .16],
    [783.99, .28], [659.25, .16], [523.25, .16], [440, .34]
  ];

  function updateClock() {
    const now = new Date();
    const time = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    statusTime.textContent = time;
    homeTime.textContent = time;
    homeDay.textContent = now.toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 1800);
  }

  function setMode(mode) {
    if (!['home', 'snake', 'sms', 'ringtone'].includes(mode)) return;
    if (currentMode === 'snake' && mode !== 'snake') stopSnake();
    if (currentMode === 'ringtone' && mode !== 'ringtone') stopRingtone();
    currentMode = mode;
    views.forEach(view => view.classList.toggle('is-active', view.dataset.view === mode));
    menuTiles.forEach(tile => tile.classList.toggle('active', tile.dataset.mode === (mode === 'home' ? 'snake' : mode)));

    if (mode === 'home') {
      softLeft.textContent = 'МЕНЮ';
      softRight.textContent = 'ВЫХОД';
    } else if (mode === 'snake') {
      softLeft.textContent = snake.running ? 'ПАУЗА' : 'СТАРТ';
      softRight.textContent = 'НАЗАД';
      resetSnake();
    } else if (mode === 'sms') {
      softLeft.textContent = 'ОТПР.';
      softRight.textContent = 'НАЗАД';
      updateSmsCount();
    } else {
      softLeft.textContent = 'PLAY';
      softRight.textContent = 'НАЗАД';
      renderVisualizer();
    }
  }

  function selectMenuTile(tile) {
    setMode(tile.dataset.mode);
  }

  function resetSnake() {
    clearInterval(snake.timer);
    snake.body = [{ x: 4, y: 5 }, { x: 3, y: 5 }, { x: 2, y: 5 }];
    snake.direction = { x: 1, y: 0 };
    snake.queuedDirection = { x: 1, y: 0 };
    snake.score = 0;
    snake.running = false;
    snake.gameOver = false;
    snake.food = placeFood();
    renderSnake();
    document.querySelector('#snakeState').textContent = 'ГОТОВЫ?';
    document.querySelector('#snakeScore').textContent = '000';
    softLeft.textContent = 'СТАРТ';
  }

  function startSnake() {
    if (snake.gameOver) resetSnake();
    if (snake.running) {
      clearInterval(snake.timer);
      snake.running = false;
      document.querySelector('#snakeState').textContent = 'ПАУЗА';
      softLeft.textContent = 'СТАРТ';
      return;
    }
    snake.running = true;
    snake.timer = setInterval(tickSnake, 175);
    document.querySelector('#snakeState').textContent = 'ИГРАЕМ';
    softLeft.textContent = 'ПАУЗА';
  }

  function stopSnake() {
    clearInterval(snake.timer);
    snake.running = false;
  }

  function placeFood() {
    let food;
    do {
      food = { x: Math.floor(Math.random() * snake.cols), y: Math.floor(Math.random() * snake.rows) };
    } while (snake.body?.some(part => part.x === food.x && part.y === food.y));
    return food;
  }

  function tickSnake() {
    snake.direction = snake.queuedDirection;
    const head = snake.body[0];
    const next = { x: head.x + snake.direction.x, y: head.y + snake.direction.y };
    const hitWall = next.x < 0 || next.x >= snake.cols || next.y < 0 || next.y >= snake.rows;
    const hitBody = snake.body.some(part => part.x === next.x && part.y === next.y);
    if (hitWall || hitBody) {
      endSnake();
      return;
    }
    snake.body.unshift(next);
    if (next.x === snake.food.x && next.y === snake.food.y) {
      snake.score += 10;
      if (snake.score > snake.best) {
        snake.best = snake.score;
        storeBest(snake.best);
      }
      snake.food = placeFood();
      beep(560, .06, 'square', .025);
    } else {
      snake.body.pop();
    }
    renderSnake();
  }

  function endSnake() {
    stopSnake();
    snake.gameOver = true;
    document.querySelector('#snakeState').textContent = 'ИГРА ОКОНЧЕНА';
    softLeft.textContent = 'СНОВА';
    showToast(`ОЧКИ: ${String(snake.score).padStart(3, '0')}`);
    beep(160, .18, 'sawtooth', .035);
  }

  function renderSnake() {
    const board = document.querySelector('#snakeBoard');
    const cells = [];
    for (let y = 0; y < snake.rows; y += 1) {
      for (let x = 0; x < snake.cols; x += 1) {
        const cell = document.createElement('i');
        cell.className = 'snake-cell';
        const bodyIndex = snake.body.findIndex(part => part.x === x && part.y === y);
        if (bodyIndex === 0) cell.classList.add('snake-head');
        else if (bodyIndex > -1) cell.classList.add('snake-body');
        if (snake.food.x === x && snake.food.y === y) cell.classList.add('food');
        cells.push(cell);
      }
    }
    board.replaceChildren(...cells);
    document.querySelector('#snakeScore').textContent = String(snake.score).padStart(3, '0');
    document.querySelector('#snakeBest').textContent = String(snake.best).padStart(3, '0');
  }

  function setDirection(direction) {
    const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const next = directions[direction];
    if (!next || currentMode !== 'snake') return;
    if (next.x + snake.direction.x === 0 && next.y + snake.direction.y === 0) return;
    snake.queuedDirection = next;
    if (!snake.running && !snake.gameOver) startSnake();
  }

  function updateSmsCount() {
    const count = smsInput.value.length;
    smsCount.textContent = `${count}/160`;
    smsStatus.textContent = count ? `${160 - count} СИМВ. ОСТАЛОСЬ` : 'ГОТОВО К ВВОДУ';
  }

  function sendSms() {
    if (!smsInput.value.trim()) {
      showToast('НАПИШИТЕ СООБЩЕНИЕ');
      smsInput.focus();
      return;
    }
    showToast('СООБЩЕНИЕ ОТПРАВЛЕНО ✓');
    smsStatus.textContent = 'ОТПРАВЛЕНО';
  }

  function insertSmsKey(key) {
    if (currentMode !== 'sms') return;
    if (key === '0') insertAtCursor(' ');
    else if (key === '*') insertAtCursor('+');
    else if (key === '#') showToast('РЕЖИМ ABC');
    else insertAtCursor(key);
    updateSmsCount();
    smsInput.focus();
  }

  function insertAtCursor(text) {
    const start = smsInput.selectionStart;
    const end = smsInput.selectionEnd;
    smsInput.value = `${smsInput.value.slice(0, start)}${text}${smsInput.value.slice(end)}`.slice(0, 160);
    smsInput.selectionStart = smsInput.selectionEnd = Math.min(start + text.length, 160);
  }

  function renderVisualizer() {
    if (visualizer.children.length) return;
    for (let i = 0; i < 22; i += 1) {
      const bar = document.createElement('i');
      bar.style.setProperty('--bar-height', `${20 + Math.floor(Math.random() * 75)}%`);
      visualizer.appendChild(bar);
    }
  }

  function playRingtone() {
    if (melodyPlaying) {
      stopRingtone();
      return;
    }
    melodyPlaying = true;
    visualizer.classList.add('is-playing');
    ringtoneState.textContent = 'сейчас играет · nokia tune';
    softLeft.textContent = 'STOP';
    let noteIndex = 0;
    const playNext = () => {
      if (!melodyPlaying) return;
      const [frequency, duration] = melody[noteIndex];
      beep(frequency, duration, 'square', .035);
      noteIndex = (noteIndex + 1) % melody.length;
      melodyTimer = setTimeout(playNext, duration * 1000 + 34);
    };
    playNext();
  }

  function stopRingtone() {
    melodyPlaying = false;
    clearTimeout(melodyTimer);
    visualizer.classList.remove('is-playing');
    ringtoneState.textContent = 'нажмите PLAY для прослушивания';
    softLeft.textContent = 'PLAY';
  }

  function beep(frequency, duration, type = 'square', volume = .03) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audioContext ||= new AudioCtx();
    if (audioContext.state === 'suspended') audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + duration);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
  }

  function activateSoftLeft() {
    if (currentMode === 'home') {
      const active = document.querySelector('.menu-tile.active') || menuTiles[0];
      selectMenuTile(active);
    } else if (currentMode === 'snake') {
      startSnake();
    } else if (currentMode === 'sms') {
      sendSms();
    } else if (currentMode === 'ringtone') {
      playRingtone();
    }
  }

  function goBack() {
    if (currentMode !== 'home') setMode('home');
    else showToast('ВЫ В ГЛАВНОМ МЕНЮ');
  }

  menuTiles.forEach(tile => tile.addEventListener('click', () => selectMenuTile(tile)));
  document.querySelectorAll('[data-direction]').forEach(button => button.addEventListener('click', () => setDirection(button.dataset.direction)));
  document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => insertSmsKey(button.dataset.key)));
  softLeft.addEventListener('click', activateSoftLeft);
  softRight.addEventListener('click', goBack);
  dpadCenter.addEventListener('click', activateSoftLeft);
  smsInput.addEventListener('input', updateSmsCount);

  document.addEventListener('keydown', event => {
    const directionKeys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (directionKeys[event.key]) {
      event.preventDefault();
      if (currentMode === 'snake') setDirection(directionKeys[event.key]);
      return;
    }
    if (event.key === 'Enter' && currentMode === 'snake') { event.preventDefault(); startSnake(); }
    if (event.key === 'Escape') goBack();
    if (/^[0-9*#]$/.test(event.key) && currentMode === 'sms' && document.activeElement !== smsInput && document.activeElement !== recipientInput) insertSmsKey(event.key);
    if (event.key.toLowerCase() === 'm') activateSoftLeft();
  });

  updateClock();
  setInterval(updateClock, 1000);
  renderVisualizer();
  resetSnake();
})();
