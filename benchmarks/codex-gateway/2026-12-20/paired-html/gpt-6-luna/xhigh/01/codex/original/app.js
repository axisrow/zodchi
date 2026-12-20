(() => {
  const content = document.querySelector('#screen-content');
  const displayClock = document.querySelector('#phone-clock');
  const smsInput = document.querySelector('#sms-input');
  const smsCount = document.querySelector('#sms-count');
  const ringToggle = document.querySelector('#ring-toggle');
  const ringCanvas = document.querySelector('#ring-wave');
  const ringTime = document.querySelector('#ring-time');
  const ringCtx = ringCanvas.getContext('2d');

  const state = {
    screen: 'home', menuIndex: 0, message: '', language: 'RU', t9: null,
    snake: [], food: { x: 14, y: 4 }, direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 },
    score: 0, snakeRunning: false, snakePaused: false, snakeOver: false, audio: null, ringPlaying: false,
    ringStart: 0, ringElapsed: 0, ringTimer: null, ringFrame: 0, ringOscillators: []
  };

  const menuItems = [
    { id: 'snake', glyph: '▦', label: 'Змейка' },
    { id: 'sms', glyph: '✉', label: 'Сообщения' },
    { id: 'ring', glyph: '♫', label: 'Мелодии' },
    { id: 'clock', glyph: '◷', label: 'Часы' }
  ];

  const tune = [
    ['E5', .34], ['D5', .34], ['F#4', .68], ['G#4', .68],
    ['C#5', .34], ['B4', .34], ['D4', .68], ['E4', .68],
    ['B4', .34], ['A4', .34], ['C#4', .68], ['E4', .68], ['A4', 1.15]
  ];
  const frequencies = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };

  function formatClock() {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }

  function updateClock() {
    const now = new Date();
    displayClock.textContent = formatClock();
    const dateNode = document.querySelector('.home-date');
    if (dateNode) dateNode.textContent = now.toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' }).replace('.', '').toUpperCase();
  }

  function homeArt() {
    return `<canvas class="home-art" width="120" height="62" aria-hidden="true"></canvas>`;
  }

  function drawHomeArt() {
    const canvas = content.querySelector('.home-art');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 120, 62);
    ctx.fillStyle = '#b0c487'; ctx.fillRect(0, 0, 120, 62);
    ctx.fillStyle = '#809a5f';
    [[5, 14, 2, 2], [12, 21, 1, 1], [22, 9, 2, 2], [39, 19, 1, 1], [53, 8, 2, 2], [83, 12, 1, 1], [102, 20, 2, 1], [110, 8, 1, 1]].forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));
    ctx.fillStyle = '#d4dda6'; ctx.fillRect(88, 8, 10, 10); ctx.fillRect(86, 10, 14, 6);
    ctx.fillStyle = '#8fa96a'; ctx.fillRect(0, 42, 120, 20);
    ctx.fillStyle = '#627d53';
    ctx.fillRect(0, 43, 9, 5); ctx.fillRect(6, 40, 8, 8); ctx.fillRect(11, 45, 16, 5);
    ctx.fillRect(25, 39, 14, 10); ctx.fillRect(34, 43, 13, 7); ctx.fillRect(44, 37, 17, 12);
    ctx.fillRect(60, 42, 13, 8); ctx.fillRect(70, 38, 13, 11); ctx.fillRect(80, 43, 20, 7);
    ctx.fillRect(97, 39, 12, 10); ctx.fillRect(108, 43, 12, 6);
    ctx.fillStyle = '#3b573f'; ctx.fillRect(0, 49, 120, 13);
    ctx.fillRect(5, 51, 2, 2); ctx.fillRect(16, 55, 3, 1); ctx.fillRect(28, 51, 2, 2); ctx.fillRect(41, 57, 3, 1);
    ctx.fillRect(55, 52, 2, 2); ctx.fillRect(68, 56, 3, 1); ctx.fillRect(83, 51, 2, 2); ctx.fillRect(101, 55, 3, 1); ctx.fillRect(113, 51, 2, 2);
    ctx.fillStyle = '#d2dda0'; ctx.fillRect(45, 31, 8, 8); ctx.fillRect(43, 33, 12, 4);
    ctx.fillStyle = '#496246'; ctx.fillRect(47, 33, 4, 4); ctx.fillRect(48, 34, 2, 3);
  }

  function renderHome() {
    content.innerHTML = `<div class="home-screen">${homeArt()}<div class="home-clock">${formatClock()} <small>24H</small></div><div class="home-date"></div><div class="home-caption"><i></i> DIGITAL SOUND</div></div>`;
    setSoftkeys('Меню', 'Мелодия', 'menu', 'ring');
    drawHomeArt();
    updateClock();
  }

  function renderMenu() {
    content.innerHTML = `<div class="menu-screen"><div class="menu-title"><span>ГЛАВНОЕ МЕНЮ</span><span>${String(state.menuIndex + 1).padStart(2, '0')} / 04</span></div><div class="menu-list">${menuItems.map((item, index) => `<div class="menu-item${state.menuIndex === index ? ' active' : ''}"><span class="menu-glyph">${item.glyph}</span><span>${item.label}</span>${state.menuIndex === index ? '<span class="menu-arrow">›</span>' : ''}</div>`).join('')}</div></div>`;
    setSoftkeys('Назад', 'Выбрать', 'back', 'select');
  }

  function renderSms() {
    const safeText = escapeHtml(state.message);
    content.innerHTML = `<div class="sms-screen"><div class="sms-title"><span>НОВОЕ СООБЩЕНИЕ</span><span>${state.language}</span></div><div class="sms-recipient">Кому: <b>Мой контакт</b></div><div class="sms-preview">${safeText || '<span style="opacity:.58">Введите текст…</span>'}<i class="sms-cursor"></i></div></div>`;
    setSoftkeys('Назад', 'Очистить', 'back', 'clear');
  }

  function renderRingScreen() {
    const bars = Array.from({ length: 19 }, (_, i) => `<i style="--h:${6 + ((i * 13 + 7) % 17)}px;--delay:${(i % 5) * -0.13}s"></i>`).join('');
    content.innerHTML = `<div class="ring-screen${state.ringPlaying ? ' playing' : ''}"><div class="ring-screen-title"><span>ВЫБОР МЕЛОДИИ</span><span>01 / 20</span></div><div class="ring-screen-melody">Nokia Tune</div><div class="ring-screen-notes">♪ E D F# G# C# B D E</div><div class="ring-mini-bars">${bars}</div></div>`;
    setSoftkeys('Назад', state.ringPlaying ? 'Стоп' : 'Слушать', 'back', 'ring');
  }

  function renderSnake() {
    const message = state.snakeOver ? 'ИГРА ОКОНЧЕНА<br>OK — ЕЩЁ РАЗ' : state.snakePaused ? 'ПАУЗА<br>OK — ПРОДОЛЖИТЬ' : 'Нажмите OK<br>чтобы начать';
    content.innerHTML = `<div class="snake-screen"><div class="snake-score"><span>ЗМЕЙКА</span><span>СЧЁТ <strong>${String(state.score).padStart(3, '0')}</strong></span></div><div class="snake-canvas-wrap"><canvas id="snake-canvas" width="160" height="72"></canvas></div><div class="snake-message" ${state.snakeRunning ? 'hidden' : ''}>${message}</div></div>`;
    setSoftkeys('Выход', state.snakeRunning ? 'Пауза' : state.snakePaused ? 'Дальше' : 'Старт', 'back', 'snake-toggle');
    drawSnake();
  }

  function setSoftkeys(left, right, leftAction, rightAction) {
    document.querySelector('#soft-left').textContent = left;
    document.querySelector('#soft-right').textContent = right;
    document.querySelector('.soft-left').dataset.action = leftAction;
    document.querySelector('.soft-right').dataset.action = rightAction;
  }

  function render() {
    if (state.screen === 'home') renderHome();
    else if (state.screen === 'menu') renderMenu();
    else if (state.screen === 'sms') renderSms();
    else if (state.screen === 'ring') renderRingScreen();
    else if (state.screen === 'snake') renderSnake();
  }

  function escapeHtml(text) {
    return text.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }

  function openApp(app) {
    if (app === 'snake') {
      state.screen = 'snake';
      stopSnake();
      state.snakePaused = false;
      state.snakeOver = false;
      state.score = 0;
      state.snake = [];
    } else if (app === 'sms') state.screen = 'sms';
    else if (app === 'ring') state.screen = 'ring';
    else if (app === 'menu') { state.screen = 'menu'; state.menuIndex = 0; }
    else if (app === 'clock') { state.screen = 'home'; }
    render();
  }

  function goBack() {
    if (state.screen === 'home') return;
    if (state.screen === 'snake') stopSnake();
    state.screen = 'home';
    render();
  }

  function select() {
    if (state.screen === 'home') openApp('menu');
    else if (state.screen === 'menu') openApp(menuItems[state.menuIndex].id);
    else if (state.screen === 'snake') state.snakePaused ? resumeSnake() : startSnake();
    else if (state.screen === 'sms') smsInput.focus();
    else if (state.screen === 'ring') toggleRingtone();
  }

  function navigate(delta) {
    if (state.screen === 'home') {
      openApp(delta < 0 ? 'ring' : 'menu');
    } else if (state.screen === 'menu') {
      state.menuIndex = (state.menuIndex + delta + menuItems.length) % menuItems.length;
      renderMenu();
    } else if (state.screen === 'snake') {
      setSnakeDirection(delta < 0 ? 'up' : 'down');
    } else if (state.screen === 'sms' && delta < 0) {
      moveSmsCursor(-1);
    } else if (state.screen === 'sms') {
      moveSmsCursor(1);
    }
  }

  function act(action) {
    if (action === 'back') return goBack();
    if (action === 'menu') return openApp('menu');
    if (action === 'select') return select();
    if (action === 'ring') return toggleRingtone();
    if (action === 'snake-toggle') return state.snakeRunning ? pauseSnake() : state.snakePaused ? resumeSnake() : startSnake();
    if (action === 'clear') {
      state.message = '';
      state.t9 = null;
      syncSms();
      renderSms();
      return;
    }
    if (action === 'up' || action === 'down') return navigate(action === 'up' ? -1 : 1);
    if (action === 'left' || action === 'right') {
      if (state.screen === 'snake') setSnakeDirection(action);
      else if (state.screen === 'sms') moveSmsCursor(action === 'left' ? -1 : 1);
      return;
    }
  }

  function drawSnake() {
    const canvas = content.querySelector('#snake-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#b8c88e'; ctx.fillRect(0, 0, 160, 72);
    ctx.fillStyle = '#9aac76';
    for (let x = 4; x < 160; x += 8) for (let y = 4; y < 72; y += 8) ctx.fillRect(x, y, 1, 1);
    ctx.fillStyle = '#334d36';
    state.snake.forEach((part, index) => {
      ctx.fillRect(part.x * 8 + 1, part.y * 8 + 1, 6, 6);
      if (index === 0) {
        ctx.fillStyle = '#c9d89d';
        ctx.fillRect(part.x * 8 + 2, part.y * 8 + 2, 1, 1);
        ctx.fillRect(part.x * 8 + 5, part.y * 8 + 2, 1, 1);
        ctx.fillStyle = '#334d36';
      }
    });
    if (state.snake.length) {
      ctx.fillStyle = '#d56646';
      ctx.fillRect(state.food.x * 8 + 2, state.food.y * 8 + 2, 4, 4);
    }
  }

  function placeFood() {
    let candidate;
    do { candidate = { x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 9) }; }
    while (state.snake.some(part => part.x === candidate.x && part.y === candidate.y));
    state.food = candidate;
  }

  function startSnake(initialDirection = { x: 1, y: 0 }) {
    state.snake = [{ x: 7, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 4 }];
    state.direction = initialDirection;
    state.nextDirection = initialDirection;
    state.score = 0;
    state.snakeOver = false;
    state.snakePaused = false;
    state.snakeRunning = true;
    placeFood();
    renderSnake();
    stopSnakeTimer();
    state.snakeTimer = setInterval(tickSnake, 145);
  }

  function stopSnakeTimer() {
    if (state.snakeTimer) clearInterval(state.snakeTimer);
    state.snakeTimer = null;
  }

  function stopSnake() {
    state.snakeRunning = false;
    state.snakePaused = false;
    stopSnakeTimer();
  }

  function pauseSnake() {
    state.snakeRunning = false;
    state.snakePaused = true;
    stopSnakeTimer();
    renderSnake();
  }

  function resumeSnake() {
    if (!state.snakePaused) return startSnake();
    state.snakePaused = false;
    state.snakeRunning = true;
    state.snakeTimer = setInterval(tickSnake, 145);
    renderSnake();
  }

  function tickSnake() {
    state.direction = state.nextDirection;
    const head = { x: state.snake[0].x + state.direction.x, y: state.snake[0].y + state.direction.y };
    const eating = head.x === state.food.x && head.y === state.food.y;
    const body = eating ? state.snake : state.snake.slice(0, -1);
    if (head.x < 0 || head.x >= 20 || head.y < 0 || head.y >= 9 || body.some(part => part.x === head.x && part.y === head.y)) {
      state.snakeRunning = false;
      state.snakePaused = false;
      state.snakeOver = true;
      stopSnakeTimer();
      renderSnake();
      return;
    }
    state.snake.unshift(head);
    if (eating) {
      state.score += 10;
      placeFood();
      const score = content.querySelector('.snake-score strong');
      if (score) score.textContent = String(state.score).padStart(3, '0');
    } else state.snake.pop();
    drawSnake();
  }

  function setSnakeDirection(direction) {
    const vector = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[direction];
    if (!vector || (vector.x === -state.direction.x && vector.y === -state.direction.y)) return;
    state.nextDirection = vector;
    if (!state.snakeRunning && !state.snakeOver && !state.snakePaused) startSnake(vector);
  }

  const ruKeys = { '1': '.,!?', '2': 'АБВГ', '3': 'ДЕЁЖЗ', '4': 'ИЙКЛ', '5': 'МНОП', '6': 'РСТУ', '7': 'ФХЦЧ', '8': 'ШЩЪЫ', '9': 'ЬЭЮЯ' };
  const enKeys = { '1': '.,!?', '2': 'ABC', '3': 'DEF', '4': 'GHI', '5': 'JKL', '6': 'MNO', '7': 'PQRS', '8': 'TUV', '9': 'WXYZ' };

  function handlePhoneKey(key) {
    if (state.screen !== 'sms') return;
    const now = Date.now();
    if (key === '#') {
      state.language = state.language === 'RU' ? 'EN' : 'RU';
      state.t9 = null;
      renderSms();
      return;
    }
    if (key === '0') { insertSmsCharacter(' ', now); return; }
    if (key === '*') { insertSmsCharacter('+', now, false); return; }
    const chars = (state.language === 'RU' ? ruKeys : enKeys)[key];
    if (!chars) return;
    if (state.t9 && state.t9.key === key && now - state.t9.time < 900 && state.t9.position === state.message.length - 1) {
      state.t9.index = (state.t9.index + 1) % chars.length;
      state.message = state.message.slice(0, -1) + chars[state.t9.index];
      state.t9.time = now;
      syncSms();
      return;
    }
    insertSmsCharacter(chars[0], now, true, key, chars.length);
  }

  function insertSmsCharacter(character, now, cycle = false, key = '', length = 1) {
    if (state.message.length >= 160) return;
    state.message += character;
    state.t9 = cycle ? { key, time: now, position: state.message.length - 1, index: 0, length } : null;
    syncSms();
  }

  function syncSms() {
    smsInput.value = state.message;
    smsCount.textContent = String(state.message.length);
    if (state.screen === 'sms') renderSms();
  }

  function moveSmsCursor(delta) {
    smsInput.focus();
    const start = smsInput.selectionStart ?? state.message.length;
    const target = Math.max(0, Math.min(state.message.length, start + delta));
    smsInput.setSelectionRange(target, target);
  }

  function midiFrequency(note) {
    const match = note.match(/^([A-G]#?)(\d)$/);
    const midi = (Number(match[2]) + 1) * 12 + frequencies[match[1]];
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  function playTunePhrase() {
    if (!state.ringPlaying || !state.audio) return;
    const duration = tune.reduce((sum, item) => sum + item[1], 0);
    const baseTime = state.audio.currentTime + 0.035;
    let cursor = 0;
    tune.forEach(([note, beat]) => {
      const start = baseTime + cursor;
      const end = start + beat * .88;
      const oscillator = state.audio.createOscillator();
      const gain = state.audio.createGain();
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(midiFrequency(note), start);
      gain.gain.setValueAtTime(.0001, start);
      gain.gain.exponentialRampToValueAtTime(.13, start + .018);
      gain.gain.setValueAtTime(.13, Math.max(start + .019, end - .035));
      gain.gain.exponentialRampToValueAtTime(.0001, end);
      oscillator.connect(gain); gain.connect(state.audio.destination);
      oscillator.start(start); oscillator.stop(end + .015);
      state.ringOscillators.push(oscillator);
      oscillator.addEventListener('ended', () => {
        state.ringOscillators = state.ringOscillators.filter(item => item !== oscillator);
      }, { once: true });
      cursor += beat;
    });
    state.ringTimer = setTimeout(playTunePhrase, duration * 1000 + 80);
  }

  async function toggleRingtone() {
    if (state.ringPlaying) {
      stopRingtone();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!state.audio) state.audio = new AudioContext();
    if (state.audio.state === 'suspended') await state.audio.resume();
    state.ringPlaying = true;
    state.ringStart = performance.now();
    ringToggle.classList.add('is-playing');
    ringToggle.setAttribute('aria-label', 'Остановить рингтон');
    ringToggle.querySelector('.play-symbol').textContent = '■';
    document.querySelector('.ring-led').classList.add('active');
    playTunePhrase();
    if (state.screen === 'ring') renderRingScreen();
    animateRing();
  }

  function stopRingtone() {
    state.ringPlaying = false;
    clearTimeout(state.ringTimer);
    state.ringTimer = null;
    const stopAt = state.audio ? state.audio.currentTime + .01 : 0;
    state.ringOscillators.forEach(oscillator => {
      try { oscillator.stop(stopAt); } catch (_) { /* A note may have ended already. */ }
    });
    state.ringOscillators = [];
    cancelAnimationFrame(state.ringFrame);
    ringToggle.classList.remove('is-playing');
    ringToggle.setAttribute('aria-label', 'Воспроизвести рингтон');
    ringToggle.querySelector('.play-symbol').textContent = '▶';
    document.querySelector('.ring-led').classList.remove('active');
    if (state.screen === 'ring') renderRingScreen();
    paintWave(0);
  }

  function animateRing() {
    if (!state.ringPlaying) return;
    state.ringElapsed = (performance.now() - state.ringStart) / 1000;
    ringTime.textContent = `0:${String(Math.floor(state.ringElapsed) % 60).padStart(2, '0')}`;
    paintWave(state.ringElapsed);
    state.ringFrame = requestAnimationFrame(animateRing);
  }

  function paintWave(seconds) {
    const ctx = ringCtx;
    const width = ringCanvas.width, height = ringCanvas.height;
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(204,222,193,.08)';
    ctx.lineWidth = 1;
    for (let y = 12; y < height; y += 16) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
    const activeX = state.ringPlaying ? (seconds * 60) % width : -1;
    ctx.beginPath();
    for (let x = 0; x < width; x += 2) {
      const phase = x * .115 + seconds * 7;
      const envelope = .15 + .85 * Math.abs(Math.sin(x * .022 + seconds * 1.3));
      const y = height / 2 + Math.sin(phase) * 17 * envelope;
      if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = state.ringPlaying ? '#c4ef65' : '#829b69';
    ctx.lineWidth = state.ringPlaying ? 1.8 : 1.2;
    ctx.stroke();
    if (state.ringPlaying) {
      ctx.strokeStyle = 'rgba(196,239,101,.33)';
      ctx.beginPath(); ctx.moveTo(activeX, 2); ctx.lineTo(activeX, height - 2); ctx.stroke();
    }
  }

  function pressKey(key) {
    if (state.screen === 'sms') handlePhoneKey(key);
  }

  document.querySelector('#app').addEventListener('click', event => {
    const actionButton = event.target.closest('[data-action]');
    const launchButton = event.target.closest('[data-open]');
    const phoneKey = event.target.closest('[data-key]');
    if (actionButton) act(actionButton.dataset.action);
    else if (launchButton) openApp(launchButton.dataset.open);
    else if (phoneKey) pressKey(phoneKey.dataset.key);
  });

  smsInput.addEventListener('input', () => {
    state.message = smsInput.value.slice(0, 160);
    state.t9 = null;
    smsCount.textContent = String(state.message.length);
    if (state.screen === 'sms') renderSms();
  });

  ringToggle.addEventListener('click', toggleRingtone);
  smsInput.addEventListener('focus', () => {
    if (state.screen !== 'sms') openApp('sms');
  });

  document.addEventListener('keydown', event => {
    const editingText = event.target === smsInput;
    if (editingText) {
      if (event.key === 'Escape') { smsInput.blur(); goBack(); }
      return;
    }
    if (event.key === 'ArrowUp') { event.preventDefault(); act('up'); }
    else if (event.key === 'ArrowDown') { event.preventDefault(); act('down'); }
    else if (event.key === 'ArrowLeft') { event.preventDefault(); act('left'); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); act('right'); }
    else if (event.key === 'Enter') { event.preventDefault(); select(); }
    else if (event.key === 'Escape' || event.key === 'Backspace') { event.preventDefault(); goBack(); }
    else if (event.key === ' ' && state.screen === 'snake') { event.preventDefault(); act('snake-toggle'); }
    else if (/^[0-9*#]$/.test(event.key)) pressKey(event.key);
  });

  ringCanvas.addEventListener('pointermove', event => {
    if (state.ringPlaying) return;
    const rect = ringCanvas.getBoundingClientRect();
    paintWave((event.clientX - rect.left) / rect.width * 4);
  });
  ringCanvas.addEventListener('pointerleave', () => { if (!state.ringPlaying) paintWave(0); });

  smsInput.value = '';
  paintWave(0);
  render();
  setInterval(updateClock, 10000);
})();
