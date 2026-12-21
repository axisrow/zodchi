const app = document.querySelector('#app');

const menu = [
  { name: 'Змейка', icon: '◆', page: 'snake' },
  { name: 'Сообщения', icon: '✉', page: 'sms' },
  { name: 'Рингтон', icon: '♫', page: 'ringtone' }
];

const melody = [
  659, 659, 659, 523, 659, 784, 392,
  523, 392, 330, 440, 494, 466, 440,
  392, 659, 784, 880, 698, 784, 659
];

const state = {
  page: 'home',
  menuIndex: 0,
  sms: '',
  sent: false,
  playing: false,
  phase: 0,
  snake: {
    body: [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }],
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    food: { x: 15, y: 6 },
    score: 0
  }
};

let snakeTimer = null;

app.innerHTML = `
  <section class="phone" aria-label="Nokia 3310">
    <div class="brand">NOKIA<span>3310</span></div>
    <div class="screen-frame">
      <section id="screen" class="lcd" aria-live="polite"></section>
    </div>
    <div class="controls">
      <button class="softkey" id="softLeft" data-action="soft-left">Меню</button>
      <button class="nav-button" data-action="select" aria-label="Выбрать">●</button>
      <button class="softkey" id="softRight" data-action="soft-right">Выбор</button>
    </div>
    <div class="keypad" aria-label="Клавиатура">
      <button class="key" data-action="digit" data-digit="1">1<small>.,?!</small></button>
      <button class="key" data-action="digit" data-digit="2">2<small>ABC</small></button>
      <button class="key" data-action="digit" data-digit="3">3<small>DEF</small></button>
      <button class="key" data-action="digit" data-digit="4">4<small>GHI</small></button>
      <button class="key" data-action="digit" data-digit="5">5<small>JKL</small></button>
      <button class="key" data-action="digit" data-digit="6">6<small>MNO</small></button>
      <button class="key" data-action="digit" data-digit="7">7<small>PQRS</small></button>
      <button class="key" data-action="digit" data-digit="8">8<small>TUV</small></button>
      <button class="key" data-action="digit" data-digit="9">9<small>WXYZ</small></button>
      <button class="key" data-action="digit" data-digit="*">*</button>
      <button class="key" data-action="digit" data-digit="0">0<small>+</small></button>
      <button class="key" data-action="digit" data-digit="#">#</button>
    </div>
    <p class="hint">↑ ↓ навигация · ● открыть · левая клавиша назад</p>
  </section>
`;

const screen = document.querySelector('#screen');

function render() {
  if (state.page === 'home') renderHome();
  if (state.page === 'snake') renderSnake();
  if (state.page === 'sms') renderSms();
  if (state.page === 'ringtone') renderRingtone();
  updateSoftkeys();
}

function statusBar() {
  return `<div class="statusbar"><span class="signal">▮▮▮▮  NOKIA</span><span>12:21</span><span>▰ 87%</span></div>`;
}

function renderHome() {
  screen.innerHTML = `
    ${statusBar()}
    <div class="lcd-content">
      <div class="home-logo">NOKIA 3310<small>добро пожаловать</small></div>
      <div class="menu-list">
        ${menu.map((item, index) => `
          <div class="menu-item ${index === state.menuIndex ? 'selected' : ''}">
            <span class="menu-icon">${item.icon}</span><span>${item.name}</span>
          </div>
        `).join('')}
      </div>
      <p class="page-note">Выберите классическое приложение</p>
    </div>
  `;
}

function renderSnake() {
  screen.innerHTML = `
    ${statusBar()}
    <div class="titlebar"><span>ЗМЕЙКА</span><span>ИГРА</span></div>
    <div class="lcd-content game-wrap">
      <canvas id="snakeCanvas" width="84" height="48" aria-label="Поле игры Змейка"></canvas>
      <div class="game-meta"><span>СЧЁТ: ${state.snake.score}</span><span>● пауза</span></div>
      <div class="page-note">стрелки меняют направление</div>
    </div>
  `;
  drawSnake();
  startSnake();
}

function renderSms() {
  screen.innerHTML = `
    ${statusBar()}
    <div class="titlebar"><span>СООБЩЕНИЕ</span><span>${state.sent ? 'ГОТОВО' : 'NEW'}</span></div>
    <div class="lcd-content sms-form">
      <textarea id="message" maxlength="160" aria-label="Текст SMS" placeholder="Введите текст SMS..."></textarea>
      <div class="sms-tools">
        <span id="counter">0/160</span>
        <button class="screen-button" data-action="clear-sms">Очистить</button>
        <button class="screen-button" data-action="send-sms">Отправить</button>
      </div>
      <p class="page-note">Пишите с клавиатуры или используйте цифры</p>
    </div>
  `;
  const field = document.querySelector('#message');
  field.value = state.sms;
  field.addEventListener('input', () => {
    state.sms = field.value;
    state.sent = false;
    document.querySelector('#counter').textContent = `${state.sms.length}/160`;
  });
  field.focus();
  field.setSelectionRange(field.value.length, field.value.length);
  document.querySelector('#counter').textContent = `${state.sms.length}/160`;
}

function renderRingtone() {
  screen.innerHTML = `
    ${statusBar()}
    <div class="titlebar"><span>РИГТОН</span><span>♫</span></div>
    <div class="lcd-content tune-wrap">
      <div class="tune-title">NOKIA TUNE</div>
      <div class="tune-subtitle">классическая мелодия</div>
      <canvas id="tuneCanvas" width="220" height="92" aria-label="Визуализатор рингтона"></canvas>
      <div class="tune-meta"><span>♪ ${melody.length} нот</span><span>${state.playing ? '▶ ИГРАЕТ' : 'Ⅱ СТОП'}</span></div>
      <button class="screen-button" data-action="toggle-tone">${state.playing ? 'Пауза' : 'Воспроизвести'}</button>
    </div>
  `;
  drawRingtone();
}

function updateSoftkeys() {
  document.querySelector('#softLeft').textContent = state.page === 'home' ? 'Меню' : 'Назад';
  document.querySelector('#softRight').textContent = state.page === 'home' ? 'Выбор' : 'Опции';
}

function openPage(page) {
  if (state.page === 'snake' && page !== 'snake' && snakeTimer) {
    clearInterval(snakeTimer);
    snakeTimer = null;
  }
  state.page = page;
  render();
}

function activateSelection() {
  if (state.page === 'home') openPage(menu[state.menuIndex].page);
  else if (state.page === 'snake') {
    state.snake.paused = !state.snake.paused;
    renderSnake();
  } else if (state.page === 'ringtone') {
    toggleTone();
  } else if (state.page === 'sms') {
    document.querySelector('#message')?.focus();
  }
}

function goHome() {
  state.playing = false;
  openPage('home');
}

function handleAction(action, button) {
  if (action === 'up') {
    if (state.page === 'home') {
      state.menuIndex = (state.menuIndex + menu.length - 1) % menu.length;
      renderHome();
    } else if (state.page === 'snake') changeDirection(0, -1);
    return;
  }
  if (action === 'down') {
    if (state.page === 'home') {
      state.menuIndex = (state.menuIndex + 1) % menu.length;
      renderHome();
    } else if (state.page === 'snake') changeDirection(0, 1);
    return;
  }
  if (action === 'left' && state.page === 'snake') changeDirection(-1, 0);
  if (action === 'right' && state.page === 'snake') changeDirection(1, 0);
  if (action === 'select' || action === 'soft-right') activateSelection();
  if (action === 'soft-left') goHome();
  if (action === 'clear-sms') {
    state.sms = '';
    state.sent = false;
    renderSms();
  }
  if (action === 'send-sms') {
    state.sent = true;
    renderSms();
  }
  if (action === 'toggle-tone') toggleTone();
  if (action === 'digit' && state.page === 'sms') {
    const field = document.querySelector('#message');
    state.sms = `${field ? field.value : state.sms}${button.dataset.digit}`.slice(0, 160);
    state.sent = false;
    renderSms();
  }
}

function toggleTone() {
  state.playing = !state.playing;
  renderRingtone();
}

function resetSnake() {
  state.snake.body = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
  state.snake.direction = { x: 1, y: 0 };
  state.snake.nextDirection = { x: 1, y: 0 };
  state.snake.food = { x: 15, y: 6 };
  state.snake.score = 0;
}

function changeDirection(x, y) {
  const current = state.snake.direction;
  if (current.x + x !== 0 || current.y + y !== 0) {
    state.snake.nextDirection = { x, y };
  }
}

function startSnake() {
  if (!snakeTimer) snakeTimer = setInterval(stepSnake, 180);
}

function stepSnake() {
  if (state.page !== 'snake' || state.snake.paused) return;
  const game = state.snake;
  game.direction = game.nextDirection;
  const head = game.body[0];
  const next = {
    x: (head.x + game.direction.x + 21) % 21,
    y: (head.y + game.direction.y + 12) % 12
  };
  if (game.body.some(part => part.x === next.x && part.y === next.y)) {
    resetSnake();
    drawSnake();
    return;
  }
  game.body.unshift(next);
  if (next.x === game.food.x && next.y === game.food.y) {
    game.score += 10;
    game.food = { x: Math.floor(Math.random() * 21), y: Math.floor(Math.random() * 12) };
  } else {
    game.body.pop();
  }
  drawSnake();
  const score = screen.querySelector('.game-meta span');
  if (score) score.textContent = `СЧЁТ: ${game.score}`;
}

function drawSnake() {
  const canvas = document.querySelector('#snakeCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const cell = 4;
  ctx.fillStyle = '#b8c99a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#49624b';
  for (let x = 0; x < 84; x += 4) {
    for (let y = 0; y < 48; y += 4) ctx.fillRect(x, y, 1, 1);
  }
  ctx.fillStyle = '#172a22';
  ctx.fillRect(state.snake.food.x * cell + 1, state.snake.food.y * cell + 1, 3, 3);
  state.snake.body.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? '#172a22' : '#304c37';
    ctx.fillRect(part.x * cell, part.y * cell, 4, 4);
  });
}

function drawRingtone() {
  const canvas = document.querySelector('#tuneCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b8c99a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(73,98,75,.35)';
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 11) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
  }
  for (let y = 8; y < canvas.height; y += 14) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
  }
  const width = canvas.width / melody.length;
  melody.forEach((note, index) => {
    const wave = Math.sin(state.phase + index * .75) * (state.playing ? 6 : 1);
    const height = 14 + (note % 43) + wave;
    ctx.fillStyle = index % 4 === 0 ? '#172a22' : '#304c37';
    ctx.fillRect(index * width + 2, canvas.height - height - 10, Math.max(4, width - 4), height);
    ctx.fillStyle = '#49624b';
    ctx.fillRect(index * width + width / 2 - 1, canvas.height - height - 15, 2, 5);
  });
  ctx.fillStyle = '#172a22';
  ctx.fillRect(0, canvas.height - 8, canvas.width, 2);
}

function visualizerLoop() {
  if (state.page === 'ringtone' && state.playing) {
    state.phase += .13;
    drawRingtone();
  }
  requestAnimationFrame(visualizerLoop);
}

app.addEventListener('click', event => {
  const button = event.target.closest('button[data-action]');
  if (button) handleAction(button.dataset.action, button);
});

window.addEventListener('keydown', event => {
  const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'select', Escape: 'soft-left', ' ': 'select' };
  if (keys[event.key]) {
    event.preventDefault();
    handleAction(keys[event.key]);
  }
});

render();
visualizerLoop();
