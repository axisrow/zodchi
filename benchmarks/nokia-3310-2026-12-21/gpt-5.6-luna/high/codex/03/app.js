(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const views = ['home', 'snake', 'messages', 'ringtone'];
  const viewLabels = { home: 'Главное меню', snake: 'Змейка', messages: 'Составление SMS', ringtone: 'Визуализатор рингтона' };
  const state = {
    view: 'home',
    menuIndex: 0,
    upperCase: true,
    smsText: '',
    smsTap: { digit: '', index: 0, timestamp: 0 },
    snake: { body: [], direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 }, food: { x: 15, y: 7 }, score: 0, high: 0, timer: null, running: false, over: false },
    ringtone: { playing: false, timer: null, step: 0, context: null, nodes: [] }
  };

  function readHighScore() {
    try { return Number(localStorage.getItem('nokia3310-high')) || 0; } catch (_) { return 0; }
  }

  function writeHighScore(value) {
    try { localStorage.setItem('nokia3310-high', String(value)); } catch (_) { /* storage is optional */ }
  }

  state.snake.high = readHighScore();

  const snakeCanvas = $('#snakeCanvas');
  const snakeContext = snakeCanvas.getContext('2d');
  const visualizer = $('#visualizer');
  const visualizerContext = visualizer.getContext('2d');
  const snakeGrid = { width: 20, height: 12, cell: 12 };
  const tapMap = { '1': '.,!?1', '2': 'ABC2', '3': 'DEF3', '4': 'GHI4', '5': 'JKL5', '6': 'MNO6', '7': 'PQRS7', '8': 'TUV8', '9': 'WXYZ9' };
  const melody = [
    [659, 180], [587, 180], [740, 180], [784, 360], [740, 180], [587, 180], [659, 180], [494, 360],
    [659, 180], [587, 180], [740, 180], [784, 180], [740, 180], [659, 180], [587, 180], [659, 440]
  ];

  function setView(nextView) {
    if (!views.includes(nextView)) return;
    if (state.view === 'snake' && nextView !== 'snake') stopSnake();
    if (state.view === 'ringtone' && nextView !== 'ringtone') stopRingtone();
    state.view = nextView;
    $$('.screen-view').forEach((view) => view.classList.toggle('is-active', view.dataset.view === nextView));
    $('#panelMode').textContent = viewLabels[nextView];
    if (nextView === 'snake') drawSnake();
    if (nextView === 'ringtone') drawVisualizer(performance.now());
    updateSoftKeys();
  }

  function updateSoftKeys() {
    const labels = {
      home: ['МЕНЮ', 'ИГРЫ'],
      snake: ['СТАРТ', 'НАЗАД'],
      messages: ['ОТПР.', 'НАЗАД'],
      ringtone: [state.ringtone.playing ? 'СТОП' : 'ИГРАТЬ', 'НАЗАД']
    };
    const [left, right] = labels[state.view];
    $('#screenFooterLeft').textContent = left;
    $('#screenFooterRight').textContent = right;
    $$('.soft-keys button')[0].textContent = left;
    $$('.soft-keys button')[1].textContent = right;
  }

  function selectMenu() {
    const target = ['snake', 'messages', 'ringtone'][state.menuIndex];
    setView(target);
  }

  function moveMenu(amount) {
    if (state.view !== 'home') return;
    state.menuIndex = (state.menuIndex + amount + 3) % 3;
    $$('.menu-card').forEach((card, index) => card.classList.toggle('is-selected', index === state.menuIndex));
  }

  function goBack() {
    if (state.view === 'home') return;
    setView('home');
  }

  function handleNavigation(action) {
    if (action === 'up') {
      if (state.view === 'home') moveMenu(-1);
      else if (state.view === 'snake') changeDirection(0, -1);
    } else if (action === 'down') {
      if (state.view === 'home') moveMenu(1);
      else if (state.view === 'snake') changeDirection(0, 1);
    } else if (action === 'left' && state.view === 'snake') changeDirection(-1, 0);
    else if (action === 'right' && state.view === 'snake') changeDirection(1, 0);
    else if (action === 'select') {
      if (state.view === 'home') selectMenu();
      else if (state.view === 'snake') toggleSnake();
      else if (state.view === 'ringtone') toggleRingtone();
      else if (state.view === 'messages') sendSms();
    }
  }

  function resetSnake() {
    const game = state.snake;
    game.body = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
    game.direction = { x: 1, y: 0 };
    game.nextDirection = { x: 1, y: 0 };
    game.food = { x: 15, y: 6 };
    game.score = 0;
    game.over = false;
    $('#snakeScore').textContent = '000';
    $('#snakeStatus').textContent = 'готово';
    $('#snakeOverlay').textContent = 'НАЖМИТЕ СТАРТ';
    $('#snakeOverlay').classList.remove('is-hidden');
    drawSnake();
  }

  function startSnake() {
    const game = state.snake;
    if (game.running) return;
    if (game.over) resetSnake();
    game.running = true;
    $('#snakeStatus').textContent = 'игра идёт';
    $('#snakeOverlay').classList.add('is-hidden');
    game.timer = window.setInterval(tickSnake, 175);
  }

  function stopSnake() {
    const game = state.snake;
    game.running = false;
    if (game.timer) window.clearInterval(game.timer);
    game.timer = null;
  }

  function toggleSnake() {
    if (state.snake.running) {
      stopSnake();
      $('#snakeStatus').textContent = 'пауза';
      $('#snakeOverlay').textContent = 'ПАУЗА';
      $('#snakeOverlay').classList.remove('is-hidden');
    } else startSnake();
    updateSoftKeys();
  }

  function changeDirection(x, y) {
    const game = state.snake;
    if ((x === -game.direction.x && y === -game.direction.y) || (x === game.direction.x && y === game.direction.y)) return;
    game.nextDirection = { x, y };
  }

  function tickSnake() {
    const game = state.snake;
    game.direction = game.nextDirection;
    const head = game.body[0];
    const next = { x: head.x + game.direction.x, y: head.y + game.direction.y };
    const hitWall = next.x < 0 || next.x >= snakeGrid.width || next.y < 0 || next.y >= snakeGrid.height;
    const hitSelf = game.body.some((part) => part.x === next.x && part.y === next.y);
    if (hitWall || hitSelf) {
      stopSnake();
      game.over = true;
      game.high = Math.max(game.high, game.score);
      writeHighScore(game.high);
      $('#highScore').textContent = String(game.high).padStart(3, '0');
      $('#snakeStatus').textContent = 'конец игры';
      $('#snakeOverlay').textContent = 'GAME OVER · OK';
      $('#snakeOverlay').classList.remove('is-hidden');
      drawSnake();
      return;
    }
    game.body.unshift(next);
    if (next.x === game.food.x && next.y === game.food.y) {
      game.score += 10;
      game.high = Math.max(game.high, game.score);
      $('#snakeScore').textContent = String(game.score).padStart(3, '0');
      $('#highScore').textContent = String(game.high).padStart(3, '0');
      placeFood();
    } else game.body.pop();
    drawSnake();
  }

  function placeFood() {
    const game = state.snake;
    const available = [];
    for (let y = 0; y < snakeGrid.height; y += 1) {
      for (let x = 0; x < snakeGrid.width; x += 1) {
        if (!game.body.some((part) => part.x === x && part.y === y)) available.push({ x, y });
      }
    }
    game.food = available[Math.floor(Math.random() * available.length)] || { x: 15, y: 6 };
  }

  function drawSnake() {
    const ctx = snakeContext;
    ctx.clearRect(0, 0, snakeCanvas.width, snakeCanvas.height);
    ctx.fillStyle = '#9bab6c';
    ctx.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);
    ctx.strokeStyle = 'rgba(55, 74, 34, .16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= snakeGrid.width; x += 1) { ctx.beginPath(); ctx.moveTo(x * 12, 0); ctx.lineTo(x * 12, 144); ctx.stroke(); }
    for (let y = 0; y <= snakeGrid.height; y += 1) { ctx.beginPath(); ctx.moveTo(0, y * 12); ctx.lineTo(240, y * 12); ctx.stroke(); }
    const game = state.snake;
    game.body.forEach((part, index) => {
      ctx.fillStyle = index === 0 ? '#263c1b' : '#3f5b25';
      ctx.fillRect(part.x * 12 + 1, part.y * 12 + 1, 10, 10);
      if (index === 0) {
        ctx.fillStyle = '#b7c77f';
        ctx.fillRect(part.x * 12 + (game.direction.x < 0 ? 3 : 7), part.y * 12 + (game.direction.y < 0 ? 3 : 7), 2, 2);
      }
    });
    ctx.fillStyle = '#263c1b';
    ctx.fillRect(game.food.x * 12 + 3, game.food.y * 12 + 3, 6, 6);
    ctx.fillStyle = '#b7c77f';
    ctx.fillRect(game.food.x * 12 + 5, game.food.y * 12 + 5, 2, 2);
  }

  function refreshSms() {
    const content = state.smsText || '_';
    $('#smsText').textContent = content;
    $('#smsCount').textContent = `${state.smsText.length}/160`;
  }

  function appendSmsDigit(digit) {
    if (state.view !== 'messages') return;
    const now = Date.now();
    if (digit === '0') {
      state.smsText = `${state.smsText} `;
      state.smsTap = { digit: '', index: 0, timestamp: 0 };
    } else if (digit === '*') {
      deleteSmsChar();
      return;
    } else if (digit === '#') {
      state.upperCase = !state.upperCase;
      $('#smsStatus').textContent = state.upperCase ? 'ЗАГЛАВНЫЕ' : 'строчные';
      return;
    } else if (tapMap[digit]) {
      const chars = state.upperCase ? tapMap[digit] : tapMap[digit].toLowerCase();
      const sameTap = state.smsTap.digit === digit && now - state.smsTap.timestamp < 900 && state.smsText.length;
      if (sameTap) {
        state.smsTap.index = (state.smsTap.index + 1) % chars.length;
        state.smsText = state.smsText.slice(0, -1) + chars[state.smsTap.index];
      } else {
        state.smsTap = { digit, index: 0, timestamp: now };
        state.smsText += chars[0];
      }
      state.smsTap.timestamp = now;
      $('#smsStatus').textContent = `${digit} · ${chars}`;
    }
    refreshSms();
  }

  function deleteSmsChar() {
    if (state.view !== 'messages') return;
    state.smsText = state.smsText.slice(0, -1);
    state.smsTap = { digit: '', index: 0, timestamp: 0 };
    $('#smsStatus').textContent = 'удалено';
    refreshSms();
  }

  function sendSms() {
    if (state.view !== 'messages') return;
    $('#smsStatus').textContent = state.smsText ? 'SMS ОТПРАВЛЕНО ✓' : 'СООБЩЕНИЕ ПУСТО';
    if (state.smsText) {
      state.smsText = '';
      state.smsTap = { digit: '', index: 0, timestamp: 0 };
      refreshSms();
    }
  }

  function playTone() {
    const tune = state.ringtone;
    if (!tune.playing) return;
    const [frequency, duration] = melody[tune.step];
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
      if (!tune.context) tune.context = new AudioContext();
      if (tune.context.state === 'suspended') tune.context.resume();
      const oscillator = tune.context.createOscillator();
      const gain = tune.context.createGain();
      oscillator.type = 'square';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.035, tune.context.currentTime);
      gain.gain.exponentialRampToValueAtTime(.001, tune.context.currentTime + duration / 1000 - .025);
      oscillator.connect(gain).connect(tune.context.destination);
      oscillator.start();
      oscillator.stop(tune.context.currentTime + duration / 1000);
      tune.nodes.push(oscillator);
    }
    $('#toneStep').textContent = `NOTE ${String(tune.step + 1).padStart(2, '0')} / ${frequency}Hz`;
    $('#toneProgress').style.width = `${((tune.step + 1) / melody.length) * 100}%`;
    tune.timer = window.setTimeout(() => {
      tune.step = (tune.step + 1) % melody.length;
      playTone();
    }, duration + 30);
  }

  function startRingtone() {
    const tune = state.ringtone;
    if (tune.playing) return;
    tune.playing = true;
    tune.step = 0;
    $('#toneStep').textContent = 'STARTING...';
    updateSoftKeys();
    playTone();
  }

  function stopRingtone() {
    const tune = state.ringtone;
    tune.playing = false;
    if (tune.timer) window.clearTimeout(tune.timer);
    tune.timer = null;
    tune.nodes.forEach((node) => { try { node.stop(); } catch (_) { /* already stopped */ } });
    tune.nodes = [];
    $('#toneStep').textContent = 'READY';
    $('#toneProgress').style.width = '0%';
    updateSoftKeys();
  }

  function toggleRingtone() { if (state.ringtone.playing) stopRingtone(); else startRingtone(); }

  function drawVisualizer(time) {
    const ctx = visualizerContext;
    const width = visualizer.width;
    const height = visualizer.height;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#9bab6c';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(55, 74, 34, .2)';
    ctx.lineWidth = 1;
    for (let x = 0; x < width; x += 12) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
    for (let y = 0; y < height; y += 12) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
    const activeStep = state.ringtone.playing ? state.ringtone.step : -1;
    for (let i = 0; i < 24; i += 1) {
      const beat = Math.sin(time / 155 + i * .72) * 8;
      const melodyBoost = state.ringtone.playing ? Math.max(4, (melody[activeStep]?.[0] || 600) / 85 * Math.abs(Math.sin(i * .8 + activeStep))) : 4 + Math.abs(beat);
      const barHeight = Math.min(87, 10 + Math.abs(beat) + melodyBoost);
      ctx.fillStyle = state.ringtone.playing && i === (activeStep % 24) ? '#213817' : '#3e5b25';
      ctx.fillRect(i * 10 + 2, height - barHeight - 8, 6, barHeight);
    }
    ctx.fillStyle = '#293c1d';
    ctx.font = '8px Courier New';
    ctx.fillText(state.ringtone.playing ? '♪  PLAYING  ♪' : 'PRESS OK TO PLAY', 8, 13);
    requestAnimationFrame(drawVisualizer);
  }

  function handleSoftKey(side) {
    if (side === 'right') { goBack(); return; }
    if (state.view === 'home') selectMenu();
    else if (state.view === 'snake') toggleSnake();
    else if (state.view === 'messages') sendSms();
    else if (state.view === 'ringtone') toggleRingtone();
  }

  $$('.menu-card').forEach((card, index) => card.addEventListener('click', () => { state.menuIndex = index; selectMenu(); }));
  $$('[data-nav]').forEach((button) => button.addEventListener('click', () => handleNavigation(button.dataset.nav)));
  $$('[data-soft]').forEach((button) => button.addEventListener('click', () => handleSoftKey(button.dataset.soft)));
  $$('[data-digit]').forEach((button) => button.addEventListener('click', () => appendSmsDigit(button.dataset.digit)));

  document.addEventListener('keydown', (event) => {
    const key = event.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter', 'Escape', 'Backspace', ' '].includes(key)) event.preventDefault();
    if (key === 'ArrowUp') handleNavigation('up');
    else if (key === 'ArrowDown') handleNavigation('down');
    else if (key === 'ArrowLeft') handleNavigation('left');
    else if (key === 'ArrowRight') handleNavigation('right');
    else if (key === 'Enter' || key === ' ') handleNavigation('select');
    else if (key === 'Escape') goBack();
    else if (key === 'Backspace') deleteSmsChar();
    else if (/^[0-9*#]$/.test(key)) appendSmsDigit(key);
  });

  $('#highScore').textContent = String(state.snake.high).padStart(3, '0');
  resetSnake();
  updateSoftKeys();
  setInterval(() => {
    $('#statusTime').textContent = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date());
  }, 1000);
  $('#statusTime').textContent = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date());
  requestAnimationFrame(drawVisualizer);
})();
