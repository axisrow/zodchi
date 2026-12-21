const screen = document.querySelector('#screen');
const screenMain = document.querySelector('#screen-main');
const screenClock = document.querySelector('#screen-clock');
const screenNetwork = document.querySelector('#status-network');
const softLeft = document.querySelector('#soft-left');
const softRight = document.querySelector('#soft-right');
const phone = document.querySelector('#phone');

const menuItems = [
  { id: 'snake', label: 'ЗМЕЙКА', caption: 'ПИКСЕЛЬНАЯ ИГРА', glyph: '01' },
  { id: 'sms', label: 'НОВОЕ SMS', caption: 'СОСТАВИТЬ СООБЩЕНИЕ', glyph: '02' },
  { id: 'ringtone', label: 'РИНГТОН', caption: 'ВИЗУАЛИЗАТОР ЗВУКА', glyph: '03' },
  { id: 'about', label: 'О ТЕЛЕФОНЕ', caption: 'ПИКСЕЛЬНЫЙ РЕЖИМ', glyph: '04' }
];

const t9 = {
  1: '.,?!1',
  2: 'абвг2',
  3: 'дежз3',
  4: 'ийкл4',
  5: 'мноп5',
  6: 'рсту6',
  7: 'фхцч7',
  8: 'шщъы8',
  9: 'ьэюя9',
  0: ' 0'
};

const pixelFont = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  U: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  '1': ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100']
};

const ringPattern = [
  { frequency: 659, duration: 180 },
  { frequency: 659, duration: 180 },
  { frequency: 0, duration: 90 },
  { frequency: 659, duration: 180 },
  { frequency: 0, duration: 90 },
  { frequency: 523, duration: 180 },
  { frequency: 659, duration: 180 },
  { frequency: 784, duration: 330 },
  { frequency: 392, duration: 330 },
  { frequency: 0, duration: 120 },
  { frequency: 523, duration: 180 },
  { frequency: 392, duration: 180 },
  { frequency: 330, duration: 180 },
  { frequency: 440, duration: 180 },
  { frequency: 494, duration: 180 },
  { frequency: 466, duration: 180 },
  { frequency: 440, duration: 180 },
  { frequency: 392, duration: 180 },
  { frequency: 659, duration: 180 },
  { frequency: 784, duration: 220 },
  { frequency: 880, duration: 220 },
  { frequency: 698, duration: 180 },
  { frequency: 784, duration: 180 },
  { frequency: 659, duration: 180 },
  { frequency: 523, duration: 180 },
  { frequency: 587, duration: 180 },
  { frequency: 494, duration: 330 }
];

const state = {
  view: 'home',
  menuIndex: 0,
  powered: true,
  sms: {
    recipient: '',
    text: '',
    field: 'text',
    lastDigit: '',
    lastAt: 0,
    lastIndex: 0
  },
  snake: {
    body: [],
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    food: { x: 15, y: 4 },
    score: 0,
    running: false,
    over: false,
    timer: null
  },
  ringer: {
    playing: false,
    step: 0,
    timer: null,
    raf: null,
    context: null,
    master: null,
    analyser: null,
    data: null
  }
};

let toastTimer = null;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&#39;');
}

function showToast(message) {
  const toast = document.querySelector('#toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 1800);
}

function updateClock() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  screenClock.textContent = `${hours}:${minutes}`;
}

function renderScreen() {
  let markup = '';
  let leftLabel = 'MENU';
  let rightLabel = 'CONTACTS';

  if (state.view === 'home') {
    markup = `
      <div class='home-view'>
        <div class='screen-kicker'>ПИКСЕЛЬНЫЙ ТЕЛЕФОН</div>
        <canvas class='pixel-canvas home-canvas' id='home-canvas' width='160' height='100' aria-label='Пиксельный логотип'></canvas>
        <div class='home-baseline'><span>3310</span><small>ГОТОВ К ИГРЕ</small></div>
      </div>`;
  }

  if (state.view === 'menu') {
    leftLabel = 'SELECT';
    rightLabel = 'BACK';
    const items = menuItems.map((item, index) => `
      <button class='screen-menu-item${state.menuIndex === index ? ' active' : ''}' data-menu-index='${index}'>
        <span class='menu-number'>${item.glyph}</span>
        <span><strong>${item.label}</strong><small>${item.caption}</small></span>
        <span class='menu-arrow'>›</span>
      </button>`).join('');
    markup = `
      <div class='menu-view'>
        <div class='screen-title'><span>ГЛАВНОЕ МЕНЮ</span><span>${String(state.menuIndex + 1).padStart(2, '0')}/04</span></div>
        <div class='menu-list'>${items}</div>
        <div class='menu-hint'>▲▼ ВЫБОР · OK ОТКРЫТЬ</div>
      </div>`;
  }

  if (state.view === 'snake') {
    leftLabel = state.snake.running ? 'PAUSE' : 'START';
    rightLabel = 'BACK';
    const note = state.snake.over ? 'ИГРА ОКОНЧЕНА · OK — ЗАНОВО' : state.snake.running ? 'OK — ПАУЗА · СТРЕЛКИ — ДВИЖЕНИЕ' : 'OK — СТАРТ · СТРЕЛКИ — ДВИЖЕНИЕ';
    markup = `
      <div class='snake-view'>
        <div class='screen-title'><span>ЗМЕЙКА</span><span class='snake-score' id='snake-score'>${String(state.snake.score).padStart(3, '0')}</span></div>
        <canvas class='pixel-canvas snake-canvas' id='snake-canvas' width='160' height='96' aria-label='Игра Змейка'></canvas>
        <div class='game-note'>${note}</div>
      </div>`;
  }

  if (state.view === 'sms') {
    leftLabel = 'SEND';
    rightLabel = 'BACK';
    markup = `
      <div class='sms-view'>
        <div class='screen-title'><span>НОВОЕ SMS</span><span>✦</span></div>
        <label class='sms-line'>КОМУ <input class='sms-input' id='sms-recipient' inputmode='tel' maxlength='18' value='${escapeHtml(state.sms.recipient)}' aria-label='Номер получателя'></label>
        <textarea class='sms-text' id='sms-text' maxlength='160' placeholder='Введите сообщение...' aria-label='Текст сообщения'>${escapeHtml(state.sms.text)}</textarea>
        <div class='sms-meta'><span id='sms-counter'>${state.sms.text.length}/160</span><span>ABC / T9</span></div>
        <div class='sms-help'>ЦИФРЫ — НАБОР · C — УДАЛИТЬ</div>
        <button class='screen-action' data-action='send-sms'>СОХРАНИТЬ SMS</button>
      </div>`;
  }

  if (state.view === 'ringtone') {
    leftLabel = state.ringer.playing ? 'STOP' : 'PLAY';
    rightLabel = 'BACK';
    markup = `
      <div class='ringer-view'>
        <div class='screen-title'><span>РИНГТОН</span><span class='ring-status'>${state.ringer.playing ? 'ON AIR' : 'READY'}</span></div>
        <canvas class='pixel-canvas ring-canvas' id='ring-canvas' width='160' height='80' aria-label='Визуализатор рингтона'></canvas>
        <div class='ring-note'>КЛАССИЧЕСКАЯ МЕЛОДИЯ · SQUARE WAVE</div>
        <button class='screen-action ring-button' data-action='toggle-ring'>${state.ringer.playing ? 'ОСТАНОВИТЬ' : 'ВОСПРОИЗВЕСТИ'}</button>
        <div class='tone-leds'><i></i><i></i><i></i><span>ЗВУКОВАЯ ЛИНИЯ</span></div>
      </div>`;
  }

  if (state.view === 'about') {
    leftLabel = 'MENU';
    rightLabel = 'BACK';
    markup = `
      <div class='about-view'>
        <div class='screen-title'><span>О ТЕЛЕФОНЕ</span><span>INFO</span></div>
        <h3>NOKIA 3310</h3>
        <p>Три режима в одном пиксельном экране: игра, сообщение и звук.</p>
        <div class='about-lines'><span><b>ЭКРАН</b><b>PIXEL</b></span><span><b>ИГРА</b><b>SNAKE</b></span><span><b>СВЯЗЬ</b><b>SMS</b></span></div>
      </div>`;
  }

  screenMain.innerHTML = markup;
  softLeft.textContent = leftLabel;
  softRight.textContent = rightLabel;
  const statusLabels = { home: 'NOKIA', menu: 'MENU', snake: 'GAME', sms: 'SMS', ringtone: 'RING', about: 'INFO' };
  screenNetwork.textContent = statusLabels[state.view] || 'NOKIA';

  if (state.view === 'home') drawHomeCanvas();
  if (state.view === 'snake') drawSnake();
  if (state.view === 'ringtone') drawRingerCanvas();
  if (state.view === 'sms') bindSmsFields();
}

function drawPixelText(ctx, text, x, y, scale, color) {
  let cursor = x;
  ctx.fillStyle = color;
  text.toUpperCase().split('').forEach((character) => {
    const pattern = pixelFont[character] || pixelFont['?'];
    pattern.forEach((row, rowIndex) => {
      row.split('').forEach((cell, columnIndex) => {
        if (cell === '1') ctx.fillRect(cursor + columnIndex * scale, y + rowIndex * scale, scale, scale);
      });
    });
    cursor += (pattern[0].length + 1) * scale;
  });
}

function drawHomeCanvas() {
  const canvas = document.querySelector('#home-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#b7ce78';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  drawPixelText(ctx, 'NOKIA', 39, 8, 2, '#213b28');
  ctx.fillStyle = '#78965a';
  ctx.fillRect(12, 28, 136, 1);
  drawPixelText(ctx, '3310', 68, 61, 2, '#213b28');
  const body = [[17, 72], [23, 72], [29, 72], [29, 66], [35, 66], [41, 66], [41, 72], [47, 72]];
  body.forEach((point, index) => {
    ctx.fillStyle = index === body.length - 1 ? '#213b28' : '#78965a';
    ctx.fillRect(point[0], point[1], 5, 5);
  });
  ctx.fillStyle = '#213b28';
  ctx.fillRect(51, 72, 2, 2);
  ctx.fillRect(49, 70, 2, 2);
  ctx.fillStyle = '#78965a';
  ctx.fillRect(15, 88, 130, 1);
}

function drawSnake() {
  const canvas = document.querySelector('#snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const columns = 20;
  const rows = 12;
  const cell = 8;
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#b7ce78';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#9db566';
  ctx.lineWidth = 1;
  for (let x = 0; x <= columns; x += 1) {
    ctx.beginPath();
    ctx.moveTo(x * cell + .5, 0);
    ctx.lineTo(x * cell + .5, rows * cell);
    ctx.stroke();
  }
  for (let y = 0; y <= rows; y += 1) {
    ctx.beginPath();
    ctx.moveTo(0, y * cell + .5);
    ctx.lineTo(columns * cell, y * cell + .5);
    ctx.stroke();
  }
  const food = state.snake.food;
  ctx.fillStyle = '#213b28';
  ctx.fillRect(food.x * cell + 2, food.y * cell + 2, 4, 4);
  state.snake.body.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? '#172f22' : '#46653e';
    ctx.fillRect(part.x * cell + 1, part.y * cell + 1, cell - 2, cell - 2);
    if (index === 0) {
      ctx.fillStyle = '#b7ce78';
      ctx.fillRect(part.x * cell + 5, part.y * cell + 2, 1, 1);
    }
  });
  if (state.snake.over) {
    ctx.fillStyle = 'rgba(183,206,120,.86)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#213b28';
    ctx.font = 'bold 10px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText('ИГРА ОКОНЧЕНА', canvas.width / 2, 43);
    ctx.textAlign = 'start';
  }
}

function spawnFood() {
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const candidate = { x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 12) };
    if (!state.snake.body.some((part) => part.x === candidate.x && part.y === candidate.y)) {
      state.snake.food = candidate;
      return;
    }
  }
  state.snake.food = { x: 1, y: 1 };
}

function resetSnake() {
  state.snake.body = [{ x: 9, y: 6 }, { x: 8, y: 6 }, { x: 7, y: 6 }];
  state.snake.direction = { x: 1, y: 0 };
  state.snake.nextDirection = { x: 1, y: 0 };
  state.snake.score = 0;
  state.snake.running = false;
  state.snake.over = false;
  spawnFood();
}

function stopSnake() {
  if (state.snake.timer) clearInterval(state.snake.timer);
  state.snake.timer = null;
  state.snake.running = false;
}

function startSnake() {
  if (state.snake.over) resetSnake();
  if (state.snake.timer) clearInterval(state.snake.timer);
  state.snake.running = true;
  state.snake.timer = setInterval(tickSnake, 155);
  renderScreen();
}

function tickSnake() {
  if (!state.snake.running) return;
  const game = state.snake;
  game.direction = game.nextDirection;
  const head = game.body[0];
  const next = { x: head.x + game.direction.x, y: head.y + game.direction.y };
  const hitWall = next.x < 0 || next.x >= 20 || next.y < 0 || next.y >= 12;
  const hitBody = game.body.some((part) => part.x === next.x && part.y === next.y);
  if (hitWall || hitBody) {
    stopSnake();
    game.over = true;
    renderScreen();
    return;
  }
  game.body.unshift(next);
  if (next.x === game.food.x && next.y === game.food.y) {
    game.score += 1;
    spawnFood();
  } else {
    game.body.pop();
  }
  drawSnake();
  const score = document.querySelector('#snake-score');
  if (score) score.textContent = String(game.score).padStart(3, '0');
}

function setSnakeDirection(direction) {
  if (state.view !== 'snake') return;
  const vectors = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const next = vectors[direction];
  if (!next) return;
  const current = state.snake.direction;
  if (next.x === -current.x && next.y === -current.y) return;
  state.snake.nextDirection = next;
  if (!state.snake.running && !state.snake.over) startSnake();
}

function bindSmsFields() {
  const recipient = document.querySelector('#sms-recipient');
  const text = document.querySelector('#sms-text');
  if (!recipient || !text) return;
  recipient.addEventListener('focus', () => { state.sms.field = 'recipient'; state.sms.lastDigit = ''; });
  recipient.addEventListener('input', () => { state.sms.recipient = recipient.value; state.sms.lastDigit = ''; });
  text.addEventListener('focus', () => { state.sms.field = 'text'; state.sms.lastDigit = ''; });
  text.addEventListener('input', () => {
    state.sms.text = text.value;
    state.sms.lastDigit = '';
    updateSmsCounter();
  });
}

function updateSmsCounter() {
  const counter = document.querySelector('#sms-counter');
  if (counter) counter.textContent = `${state.sms.text.length}/160`;
}

function focusSms(field) {
  if (state.view !== 'sms') return;
  state.sms.field = field;
  const input = document.querySelector(field === 'recipient' ? '#sms-recipient' : '#sms-text');
  if (!input) return;
  input.focus();
  const end = input.value.length;
  input.setSelectionRange(end, end);
}

function handleDigit(digit) {
  if (state.view !== 'sms') return;
  const isRecipient = state.sms.field === 'recipient';
  const input = document.querySelector(isRecipient ? '#sms-recipient' : '#sms-text');
  if (!input) return;
  if (isRecipient) {
    input.value += digit;
    state.sms.recipient = input.value;
    state.sms.lastDigit = '';
  } else {
    const characters = t9[digit] || digit;
    const now = Date.now();
    const canCycle = state.sms.lastDigit === digit && now - state.sms.lastAt < 900 && input.selectionStart === input.value.length && input.value.length > 0;
    if (canCycle) {
      state.sms.lastIndex = (state.sms.lastIndex + 1) % characters.length;
      input.value = input.value.slice(0, -1) + characters[state.sms.lastIndex];
    } else {
      state.sms.lastIndex = 0;
      input.value += characters[0];
    }
    state.sms.lastDigit = digit;
    state.sms.lastAt = now;
    state.sms.text = input.value;
  }
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
  updateSmsCounter();
}

function clearSms() {
  if (state.view !== 'sms') return;
  const input = document.querySelector(state.sms.field === 'recipient' ? '#sms-recipient' : '#sms-text');
  if (!input) return;
  const start = input.selectionStart || input.value.length;
  const end = input.selectionEnd || input.value.length;
  if (start !== end) input.value = input.value.slice(0, start) + input.value.slice(end);
  else if (start > 0) input.value = input.value.slice(0, start - 1) + input.value.slice(start);
  if (state.sms.field === 'recipient') state.sms.recipient = input.value;
  else state.sms.text = input.value;
  state.sms.lastDigit = '';
  input.focus();
  const caret = Math.max(0, start - (start === end ? 1 : 0));
  input.setSelectionRange(caret, caret);
  updateSmsCounter();
}

function ensureAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return false;
  if (!state.ringer.context) {
    try {
      state.ringer.context = new AudioContextClass();
      state.ringer.master = state.ringer.context.createGain();
      state.ringer.master.gain.value = .22;
      state.ringer.analyser = state.ringer.context.createAnalyser();
      state.ringer.analyser.fftSize = 64;
      state.ringer.data = new Uint8Array(state.ringer.analyser.frequencyBinCount);
      state.ringer.master.connect(state.ringer.analyser);
      state.ringer.analyser.connect(state.ringer.context.destination);
    } catch (error) {
      return false;
    }
  }
  return true;
}

function startRingtone() {
  if (!ensureAudio()) {
    showToast('Звук недоступен в этом браузере');
    return;
  }
  state.ringer.context.resume();
  state.ringer.playing = true;
  state.ringer.step = 0;
  renderScreen();
  playRingStep();
  animateRinger();
}

function stopRingtone(redraw = true) {
  if (state.ringer.timer) clearTimeout(state.ringer.timer);
  if (state.ringer.raf) cancelAnimationFrame(state.ringer.raf);
  state.ringer.timer = null;
  state.ringer.raf = null;
  state.ringer.playing = false;
  if (redraw && state.view === 'ringtone') renderScreen();
}

function playRingStep() {
  if (!state.ringer.playing) return;
  const note = ringPattern[state.ringer.step];
  const audio = state.ringer.context;
  const start = audio.currentTime;
  const end = start + note.duration / 1000;
  if (note.frequency) {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(note.frequency, start);
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(.22, start + .012);
    gain.gain.exponentialRampToValueAtTime(.0001, end - .025);
    oscillator.connect(gain);
    gain.connect(state.ringer.master);
    oscillator.start(start);
    oscillator.stop(end);
  }
  state.ringer.step = (state.ringer.step + 1) % ringPattern.length;
  state.ringer.timer = setTimeout(playRingStep, note.duration);
}

function drawRingerCanvas() {
  const canvas = document.querySelector('#ring-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#b7ce78';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#9db566';
  ctx.lineWidth = 1;
  for (let y = 16; y < canvas.height; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y + .5);
    ctx.lineTo(canvas.width, y + .5);
    ctx.stroke();
  }
  if (state.ringer.analyser && state.ringer.data) state.ringer.analyser.getByteFrequencyData(state.ringer.data);
  const phase = performance.now() / 190;
  const barWidth = 4;
  for (let index = 0; index < 31; index += 1) {
    const measured = state.ringer.data ? state.ringer.data[index % state.ringer.data.length] / 255 : 0;
    const pulse = state.ringer.playing ? Math.abs(Math.sin(phase + index * .55)) * .7 : Math.abs(Math.sin(index * .7)) * .12;
    const height = Math.max(3, Math.round((measured * .55 + pulse) * 47));
    const x = 2 + index * 5;
    ctx.fillStyle = index % 4 === 0 ? '#213b28' : '#46653e';
    ctx.fillRect(x, 58 - height / 2, barWidth, height);
  }
  ctx.fillStyle = '#213b28';
  ctx.fillRect(0, 58, canvas.width, 1);
  ctx.font = 'bold 7px Courier New';
  ctx.fillText(state.ringer.playing ? 'PLAYING' : 'READY', 5, 11);
}

function animateRinger() {
  if (!state.ringer.playing) return;
  drawRingerCanvas();
  state.ringer.raf = requestAnimationFrame(animateRinger);
}

function openView(view) {
  if (state.view === 'snake' || view === 'snake') stopSnake();
  if (state.view === 'ringer' && view !== 'ringtone') stopRingtone(false);
  if (view === 'snake') resetSnake();
  state.view = view;
  renderScreen();
}

function goBack() {
  if (state.view === 'home') return;
  if (state.view === 'menu') openView('home');
  else openView('menu');
}

function navigate(direction) {
  if (state.view === 'menu') {
    if (direction === 'up' || direction === 'left') state.menuIndex = (state.menuIndex + menuItems.length - 1) % menuItems.length;
    if (direction === 'down' || direction === 'right') state.menuIndex = (state.menuIndex + 1) % menuItems.length;
    renderScreen();
    return;
  }
  if (state.view === 'snake') {
    setSnakeDirection(direction);
    return;
  }
  if (state.view === 'sms' && (direction === 'up' || direction === 'down')) {
    focusSms(state.sms.field === 'text' ? 'recipient' : 'text');
  }
}

function activateSelected() {
  if (state.view === 'home') {
    openView('menu');
    return;
  }
  if (state.view === 'menu') {
    openView(menuItems[state.menuIndex].id);
    return;
  }
  if (state.view === 'snake') {
    if (state.snake.running) stopSnake();
    else startSnake();
    return;
  }
  if (state.view === 'sms') {
    focusSms('text');
    return;
  }
  if (state.view === 'ringtone') {
    if (state.ringer.playing) stopRingtone();
    else startRingtone();
    return;
  }
  if (state.view === 'about') goBack();
}

function handleAction(action) {
  if (action === 'menu') {
    openView('menu');
    return;
  }
  if (action === 'back') {
    goBack();
    return;
  }
  if (action === 'select') {
    activateSelected();
    return;
  }
  if (action === 'clear') {
    if (state.view === 'sms') clearSms();
    else goBack();
    return;
  }
  if (action === 'power') {
    state.powered = !state.powered;
    phone.classList.toggle('powered-down', !state.powered);
    showToast(state.powered ? 'Экран включён' : 'Экран выключен');
    return;
  }
  if (action === 'toggle-ring') {
    if (state.ringer.playing) stopRingtone();
    else startRingtone();
    return;
  }
  if (action === 'send-sms') {
    showToast(state.sms.text.trim() ? 'SMS сохранено на экране' : 'Добавьте текст сообщения');
  }
}

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.open) {
    openView(button.dataset.open);
    return;
  }
  if (button.dataset.menuIndex !== undefined) {
    state.menuIndex = Number(button.dataset.menuIndex);
    activateSelected();
    return;
  }
  if (button.dataset.direction) {
    navigate(button.dataset.direction);
    return;
  }
  if (button.dataset.digit !== undefined) {
    handleDigit(button.dataset.digit);
    return;
  }
  if (button.dataset.action) handleAction(button.dataset.action);
});

document.addEventListener('keydown', (event) => {
  const tag = event.target.tagName;
  if ((tag === 'INPUT' || tag === 'TEXTAREA') && event.key !== 'Escape') return;
  if (event.key === 'ArrowUp') { event.preventDefault(); navigate('up'); }
  else if (event.key === 'ArrowDown') { event.preventDefault(); navigate('down'); }
  else if (event.key === 'ArrowLeft') { event.preventDefault(); navigate('left'); }
  else if (event.key === 'ArrowRight') { event.preventDefault(); navigate('right'); }
  else if (event.key === 'Enter') { event.preventDefault(); activateSelected(); }
  else if (event.key === 'Escape') { event.preventDefault(); goBack(); }
  else if (event.key.toLowerCase() === 'm') { event.preventDefault(); openView('menu'); }
  else if (event.key === 'Backspace' && state.view === 'sms') { event.preventDefault(); clearSms(); }
});

resetSnake();
renderScreen();
updateClock();
setInterval(updateClock, 1000);
