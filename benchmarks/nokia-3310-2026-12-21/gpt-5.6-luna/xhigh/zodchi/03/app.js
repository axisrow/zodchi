const screenContent = document.querySelector('#screen-content');
const softLeft = document.querySelector('#soft-left');
const softRight = document.querySelector('#soft-right');

const menuItems = [
  { title: 'ЗМЕЙКА', sub: 'ИГРА', view: 'snake' },
  { title: 'SMS', sub: 'СООБЩЕНИЕ', view: 'sms' },
  { title: 'РИНГТОН', sub: 'ВИЗУАЛИЗАТОР', view: 'tone' }
];

const state = {
  view: 'home',
  menuIndex: 0,
  sms: '',
  smsStatus: '',
  lastKey: '',
  lastTap: 0,
  snake: null,
  snakeTimer: null,
  tonePlaying: false,
  toneLoop: null,
  toneFrame: null,
  tonePhase: 0,
  audioCtx: null
};

const t9Map = {
  '1': '.,!?',
  '2': 'АБВГ',
  '3': 'ДЕЖЗ',
  '4': 'ИЙКЛ',
  '5': 'МНОП',
  '6': 'РСТУ',
  '7': 'ФХЦЧ',
  '8': 'ШЩЪЫ',
  '9': 'ЬЭЮЯ',
  '*': '.,?!',
  '0': ' ',
  '#': String.fromCharCode(10)
};

function pad(value) {
  return String(value).padStart(2, '0');
}

function updateStatus() {
  const now = new Date();
  const clock = document.querySelector('[data-clock]');
  if (clock) clock.textContent = `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  const date = document.querySelector('[data-date]');
  if (date) {
    const days = ['ВС', 'ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ'];
    date.textContent = `${days[now.getDay()]}  ${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${now.getFullYear()}`;
  }
}

function setSoft(left, right) {
  softLeft.textContent = left;
  softRight.textContent = right;
}

function setView(view) {
  if (state.view === 'snake' && view !== 'snake') stopSnake();
  if (state.view === 'tone' && view !== 'tone') stopTone(true);
  state.view = view;
  if (view === 'home') renderHome();
  if (view === 'menu') renderMenu();
  if (view === 'snake') renderSnake();
  if (view === 'sms') renderSms();
  if (view === 'tone') renderTone();
  updateStatus();
}

function renderHome() {
  screenContent.innerHTML = `
    <div class='home-screen'>
      <div class='home-signal'><span>ГОТОВО</span><span>ПИКСЕЛЬНЫЙ ЭКРАН</span></div>
      <div class='nokia-mark'>NOKIA</div>
      <div class='home-sub'>3310  /  РЕТРО-МЕНЮ</div>
      <div class='home-date' data-date></div>
      <div class='home-bubble' aria-hidden='true'>⌁</div>
      <div class='home-hint'>НАЖМИТЕ «МЕНЮ»</div>
    </div>`;
  setSoft('МЕНЮ', ' ');
}

function renderMenu() {
  screenContent.innerHTML = `
    <div class='view-head'><span>ГЛАВНОЕ МЕНЮ</span><span>${state.menuIndex + 1}/3</span></div>
    <div class='menu-list'>
      ${menuItems.map((item, index) => `<div class='menu-item ${index === state.menuIndex ? 'selected' : ''}' data-menu-index='${index}'><span>${item.title}<small>${item.sub}</small></span></div>`).join('')}
    </div>
    <div class='menu-footer'>▲▼ выбор · OK открыть</div>`;
  screenContent.querySelectorAll('[data-menu-index]').forEach(item => {
    item.addEventListener('click', () => {
      state.menuIndex = Number(item.dataset.menuIndex);
      setView(menuItems[state.menuIndex].view);
    });
  });
  setSoft('ОТКРЫТЬ', 'НАЗАД');
}

function initSnake() {
  state.snake = {
    body: [{ x: 8, y: 5 }, { x: 7, y: 5 }, { x: 6, y: 5 }],
    dir: { x: 1, y: 0 },
    next: { x: 1, y: 0 },
    food: { x: 14, y: 5 },
    score: 0,
    paused: false,
    over: false
  };
}

function randomFood() {
  const game = state.snake;
  let food;
  do {
    food = { x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 10) };
  } while (game.body.some(part => part.x === food.x && part.y === food.y));
  return food;
}

function renderSnake() {
  stopSnake();
  initSnake();
  screenContent.innerHTML = `
    <div class='view-head'><span>ЗМЕЙКА</span><span>СЧЁТ <b data-score>00</b></span></div>
    <canvas class='snake-canvas' id='snake-canvas' width='180' height='90' aria-label='Игра Змейка'></canvas>
    <div class='game-tip'><span>СТРЕЛКИ — ДВИЖЕНИЕ</span><span data-game-state>ИГРА</span></div>`;
  setSoft('ПАУЗА', 'НАЗАД');
  drawSnake();
  state.snakeTimer = setInterval(tickSnake, 145);
}

function stopSnake() {
  if (state.snakeTimer) {
    clearInterval(state.snakeTimer);
    state.snakeTimer = null;
  }
}

function setSnakeDirection(x, y) {
  const game = state.snake;
  if (!game || game.over || (game.dir.x === -x && game.dir.y === -y)) return;
  game.next = { x, y };
}

function tickSnake() {
  const game = state.snake;
  if (!game || game.paused || game.over || state.view !== 'snake') return;
  game.dir = game.next;
  const head = { x: game.body[0].x + game.dir.x, y: game.body[0].y + game.dir.y };
  const eating = head.x === game.food.x && head.y === game.food.y;
  const checkBody = eating ? game.body : game.body.slice(0, -1);
  if (head.x < 0 || head.x >= 20 || head.y < 0 || head.y >= 10 || checkBody.some(part => part.x === head.x && part.y === head.y)) {
    game.over = true;
    document.querySelector('[data-game-state]').textContent = 'КОНЕЦ';
    setSoft('ЗАНОВО', 'НАЗАД');
    drawSnake();
    return;
  }
  game.body.unshift(head);
  if (eating) {
    game.score += 1;
    game.food = randomFood();
  } else {
    game.body.pop();
  }
  const score = document.querySelector('[data-score]');
  if (score) score.textContent = pad(game.score);
  drawSnake();
}

function drawSnake() {
  const canvas = document.querySelector('#snake-canvas');
  const game = state.snake;
  if (!canvas || !game) return;
  const ctx = canvas.getContext('2d');
  const cell = 9;
  ctx.fillStyle = '#b8cb7d';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(57,91,49,.16)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 20; x += 1) {
    ctx.beginPath();
    ctx.moveTo(x * cell + .5, 0);
    ctx.lineTo(x * cell + .5, 90);
    ctx.stroke();
  }
  for (let y = 0; y <= 10; y += 1) {
    ctx.beginPath();
    ctx.moveTo(0, y * cell + .5);
    ctx.lineTo(180, y * cell + .5);
    ctx.stroke();
  }
  ctx.fillStyle = '#29492f';
  ctx.fillRect(game.food.x * cell + 2, game.food.y * cell + 2, 5, 5);
  game.body.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? '#193929' : '#2c5938';
    ctx.fillRect(part.x * cell + 1, part.y * cell + 1, 7, 7);
    if (index === 0) {
      ctx.fillStyle = '#dbe99a';
      ctx.fillRect(part.x * cell + 3, part.y * cell + 3, 1, 1);
      ctx.fillRect(part.x * cell + 6, part.y * cell + 3, 1, 1);
    }
  });
  if (game.over) {
    ctx.fillStyle = 'rgba(184,203,125,.86)';
    ctx.fillRect(20, 32, 140, 27);
    ctx.strokeStyle = '#213b2a';
    ctx.strokeRect(20.5, 32.5, 139, 26);
    ctx.fillStyle = '#213b2a';
    ctx.font = 'bold 12px Courier New';
    ctx.textAlign = 'center';
    ctx.fillText('ИГРА ОКОНЧЕНА', 90, 50);
  }
}

function renderSms() {
  screenContent.innerHTML = `
    <div class='sms-screen'>
      <div class='sms-label'><span>НОВОЕ SMS</span><small>0–160</small></div>
      <textarea id='sms-input' class='sms-input' maxlength='160' placeholder='НАПИШИТЕ ТЕКСТ...' aria-label='Текст SMS'></textarea>
      <div class='sms-bottom'><span><b data-count>0</b>/160</span><span class='sms-status' data-sms-status></span></div>
      <div class='sms-help'>2–9: Т9 · 0: пробел</div>
    </div>`;
  const input = document.querySelector('#sms-input');
  input.value = state.sms;
  input.addEventListener('input', () => {
    state.sms = input.value.slice(0, 160);
    state.smsStatus = '';
    updateSmsMeta();
  });
  setSoft('ГОТОВО', 'НАЗАД');
  updateSmsMeta();
  input.focus();
  input.setSelectionRange(input.value.length, input.value.length);
}

function updateSmsMeta() {
  const count = document.querySelector('[data-count]');
  const status = document.querySelector('[data-sms-status]');
  if (count) count.textContent = state.sms.length;
  if (status) status.textContent = state.smsStatus;
}

function insertSmsChar(key) {
  const chars = t9Map[key];
  if (!chars) return;
  const now = Date.now();
  let value = state.sms;
  if (state.lastKey === key && now - state.lastTap < 900 && value.length) {
    const previous = value.slice(-1);
    const index = chars.indexOf(previous);
    if (index >= 0) value = value.slice(0, -1) + chars[(index + 1) % chars.length];
    else value += chars[0];
  } else {
    value += chars[0];
  }
  state.lastKey = key;
  state.lastTap = now;
  state.sms = value.slice(0, 160);
  state.smsStatus = '';
  const input = document.querySelector('#sms-input');
  if (input) {
    input.value = state.sms;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }
  updateSmsMeta();
}

function saveSms() {
  state.smsStatus = state.sms.trim() ? 'СОХРАНЕНО' : 'ПУСТОЕ СООБЩЕНИЕ';
  updateSmsMeta();
}

function renderTone() {
  screenContent.innerHTML = `
    <div class='tone-screen'>
      <div class='view-head'><span>РИНГТОН</span><span data-tone-state>СТОП</span></div>
      <canvas id='tone-canvas' class='tone-canvas' width='180' height='90' aria-label='Визуализатор рингтона'></canvas>
      <div class='tone-meta'><span class='tone-notes'>♪ ♫ ♪ ♫</span><span>CLASSIC TONE</span></div>
      <div class='tone-help'>OK — ИГРАТЬ / СТОП</div>
    </div>`;
  setSoft(state.tonePlaying ? 'СТОП' : 'ИГРАТЬ', 'НАЗАД');
  drawTone();
}

function drawTone() {
  const canvas = document.querySelector('#tone-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  state.tonePhase += state.tonePlaying ? .12 : .025;
  ctx.fillStyle = '#b8cb7d';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(57,91,49,.22)';
  ctx.beginPath();
  ctx.moveTo(0, height / 2 + .5);
  ctx.lineTo(width, height / 2 + .5);
  ctx.stroke();
  for (let x = 0; x < width; x += 10) {
    ctx.beginPath();
    ctx.moveTo(x + .5, 0);
    ctx.lineTo(x + .5, height);
    ctx.stroke();
  }
  const bars = 18;
  for (let index = 0; index < bars; index += 1) {
    const wave = Math.sin(index * .82 + state.tonePhase) * (state.tonePlaying ? 7 : 3);
    const level = 13 + Math.abs(Math.sin(index * .7 + state.tonePhase * .7)) * 22 + wave;
    ctx.fillStyle = index % 3 === 0 ? '#213f2c' : '#315a39';
    ctx.fillRect(8 + index * 9, height - 8 - level, 6, level);
  }
  ctx.strokeStyle = '#1f3b2a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x < width; x += 2) {
    const y = height / 2 + Math.sin(x * .16 + state.tonePhase) * (state.tonePlaying ? 12 : 7);
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (state.view === 'tone') state.toneFrame = requestAnimationFrame(drawTone);
}

function ensureAudio() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return;
  if (!state.audioCtx) state.audioCtx = new AudioContextClass();
  if (state.audioCtx.state === 'suspended') state.audioCtx.resume();
}

function playSequence() {
  if (!state.audioCtx) return;
  const notes = [659.25, 784.88, 523.25, 587.33, 659.25, 784.88];
  const start = state.audioCtx.currentTime + .03;
  notes.forEach((frequency, index) => {
    const oscillator = state.audioCtx.createOscillator();
    const gain = state.audioCtx.createGain();
    const time = start + index * .17;
    oscillator.type = 'square';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001, time);
    gain.gain.exponentialRampToValueAtTime(.11, time + .01);
    gain.gain.exponentialRampToValueAtTime(.0001, time + .14);
    oscillator.connect(gain);
    gain.connect(state.audioCtx.destination);
    oscillator.start(time);
    oscillator.stop(time + .15);
  });
}

function toggleTone() {
  if (state.tonePlaying) {
    stopTone(false);
  } else {
    state.tonePlaying = true;
    ensureAudio();
    playSequence();
    state.toneLoop = setInterval(playSequence, 1100);
  }
  const label = document.querySelector('[data-tone-state]');
  if (label) label.textContent = state.tonePlaying ? 'ИГРАЕТ' : 'СТОП';
  setSoft(state.tonePlaying ? 'СТОП' : 'ИГРАТЬ', 'НАЗАД');
}

function stopTone(leaving) {
  if (state.toneLoop) {
    clearInterval(state.toneLoop);
    state.toneLoop = null;
  }
  state.tonePlaying = false;
  if (state.audioCtx && state.audioCtx.state === 'running') state.audioCtx.suspend();
  if (leaving && state.toneFrame) {
    cancelAnimationFrame(state.toneFrame);
    state.toneFrame = null;
  }
}

function toggleSnakePause() {
  const game = state.snake;
  if (!game) return;
  if (game.over) {
    renderSnake();
    return;
  }
  game.paused = !game.paused;
  const label = document.querySelector('[data-game-state]');
  if (label) label.textContent = game.paused ? 'ПАУЗА' : 'ИГРА';
  setSoft(game.paused ? 'ПУСК' : 'ПАУЗА', 'НАЗАД');
}

function openSelected() {
  setView(menuItems[state.menuIndex].view);
}

function handleNav(direction) {
  if (state.view === 'menu') {
    if (direction === 'up') state.menuIndex = (state.menuIndex + menuItems.length - 1) % menuItems.length;
    if (direction === 'down') state.menuIndex = (state.menuIndex + 1) % menuItems.length;
    if (direction === 'center') openSelected();
    if (direction === 'up' || direction === 'down') renderMenu();
    return;
  }
  if (state.view === 'snake') {
    if (direction === 'up') setSnakeDirection(0, -1);
    if (direction === 'down') setSnakeDirection(0, 1);
    if (direction === 'left') setSnakeDirection(-1, 0);
    if (direction === 'right') setSnakeDirection(1, 0);
    if (direction === 'center') toggleSnakePause();
    return;
  }
  if (state.view === 'tone' && direction === 'center') toggleTone();
  if (state.view === 'home' && direction === 'center') setView('menu');
}

function handleSoftLeft() {
  if (state.view === 'home') setView('menu');
  else if (state.view === 'menu') openSelected();
  else if (state.view === 'snake') toggleSnakePause();
  else if (state.view === 'sms') saveSms();
  else if (state.view === 'tone') toggleTone();
}

function handleSoftRight() {
  if (state.view !== 'home') setView('home');
}

function handleKeypad(key) {
  if (state.view === 'sms') {
    insertSmsChar(key);
    return;
  }
  if (state.view === 'home') {
    const shortcuts = { '1': 'snake', '2': 'sms', '3': 'tone' };
    if (shortcuts[key]) setView(shortcuts[key]);
  }
  if (state.view === 'menu' && /^[123]$/.test(key)) {
    state.menuIndex = Number(key) - 1;
    openSelected();
  }
}

softLeft.addEventListener('click', handleSoftLeft);
softRight.addEventListener('click', handleSoftRight);
document.querySelectorAll('[data-nav]').forEach(button => {
  button.addEventListener('click', () => handleNav(button.dataset.nav));
});
document.querySelectorAll('[data-key]').forEach(button => {
  button.addEventListener('click', () => handleKeypad(button.dataset.key));
});
window.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault();
    setView('home');
    return;
  }
  if (event.target && (event.target.tagName === 'TEXTAREA' || event.target.tagName === 'INPUT')) return;
  const directions = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  if (directions[event.key]) {
    event.preventDefault();
    handleNav(directions[event.key]);
    return;
  }
  if (event.key === 'Enter') {
    event.preventDefault();
    handleNav('center');
    return;
  }
  if (t9Map[event.key]) handleKeypad(event.key);
});

renderHome();
updateStatus();
setInterval(updateStatus, 1000);
