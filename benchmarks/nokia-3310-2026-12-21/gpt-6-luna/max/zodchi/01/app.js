const screen = document.querySelector('#screen');
const leftLabel = document.querySelector('#soft-left-label');
const rightLabel = document.querySelector('#soft-right-label');
const menuItems = [
  { id: 'snake', title: 'ЗМЕЙКА', caption: 'ИГРА' },
  { id: 'sms', title: 'СООБЩЕНИЕ', caption: 'SMS' },
  { id: 'ringtone', title: 'РИТОН', caption: 'ВИЗУАЛИЗАТОР' }
];
const ringShape = [5, 9, 14, 8, 17, 12, 6, 15, 10, 18, 7, 13, 9, 16, 5, 11];
const phoneLetters = { '1': '.,?!1', '2': 'ABC2', '3': 'DEF3', '4': 'GHI4', '5': 'JKL5', '6': 'MNO6', '7': 'PQRS7', '8': 'TUV8', '9': 'WXYZ9' };
const state = {
  view: 'home',
  returnTo: 'home',
  menuIndex: 0,
  smsDraft: '',
  smsSent: false,
  smsNotice: '',
  smsPending: null,
  ringPlaying: false,
  ringStep: 0,
  ringTimer: null,
  game: { status: 'ready', snake: [], direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 }, food: { x: 14, y: 6 }, score: 0, timer: null }
};

function screenTop(title) {
  return `<div class='screen-status'><span class='status-signal' aria-label='Сигнал'><i></i><i></i><i></i></span><span>3310 · ПРИЁМ</span><span class='status-battery' aria-label='Заряд батареи'>▰▰▰</span></div><div class='screen-heading'>${title}</div>`;
}

function escapeText(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

function renderHome() {
  return `${screenTop('ГЛАВНЫЙ ЭКРАН')}<div class='home-display'><div class='home-logo'>NOKIA</div><span class='home-divider'></span><div class='home-strap'>КНОПОЧНАЯ КЛАССИКА</div><div class='home-meta'>ЗМЕЙКА · SMS · РИТОН</div></div><div class='screen-bottomline'><span>МЕНЮ</span><span>РИНГТОН</span></div>`;
}

function renderMenu() {
  return `${screenTop('МЕНЮ')}<div class='menu-list'>${menuItems.map((item, index) => `<button class='menu-item ${index === state.menuIndex ? 'selected' : ''}' data-menu='${item.id}'><span class='menu-cursor'>${index === state.menuIndex ? '▶' : ' '}</span><span>${item.title}</span><small>${item.caption}</small></button>`).join('')}</div><div class='screen-bottomline'><span>ВЫБРАТЬ</span><span>НАЗАД</span></div>`;
}

function gameMessage() {
  if (state.game.status === 'paused') return ['ПАУЗА', 'НАЖМИ OK, ЧТОБЫ ПРОДОЛЖИТЬ'];
  if (state.game.status === 'over') return ['ИГРА ОКОНЧЕНА', 'OK — ЕЩЁ РАЗ'];
  return ['ЗМЕЙКА', 'НАЖМИ OK, ЧТОБЫ НАЧАТЬ'];
}

function renderSnake() {
  const game = state.game;
  const status = game.status === 'running' ? 'В ИГРЕ' : game.status === 'paused' ? 'ПАУЗА' : game.status === 'over' ? 'ФИНИШ' : 'ГОТОВ';
  const message = gameMessage();
  const overlay = game.status === 'running' ? '' : `<div class='game-overlay'><strong>${message[0]}</strong><span>${message[1]}</span></div>`;
  return `${screenTop('ЗМЕЙКА')}<div class='game-hud'><span>СЧЁТ <strong id='score-number'>${String(game.score).padStart(2, '0')}</strong></span><span>${status}</span></div><div class='game-canvas-wrap'><canvas id='snake-canvas' width='160' height='96' aria-label='Пиксельное поле игры Змейка'></canvas>${overlay}</div><div class='game-foot'>СТРЕЛКИ · OK — ПУСК / ПАУЗА</div>`;
}

function renderSms() {
  const notice = state.smsSent ? 'СООБЩЕНИЕ ГОТОВО' : state.smsNotice || '2–9: БУКВЫ · 0: ПРОБЕЛ';
  return `${screenTop('СООБЩЕНИЕ')}<div class='sms-label'><span>НОВОЕ SMS</span><span id='sms-count'>${state.smsDraft.length}/160</span></div><textarea class='sms-text' id='sms-text' maxlength='160' aria-label='Текст SMS' placeholder='НАПИШИТЕ СООБЩЕНИЕ...'>${escapeText(state.smsDraft)}</textarea><div class='sms-status' id='sms-status'>${escapeText(notice)}</div><button class='screen-send' data-action='send' ${state.smsDraft.trim() ? '' : 'disabled'}>ОТПРАВИТЬ</button>`;
}

function renderRingtone() {
  const bars = ringShape.map((height, index) => `<i style='height:${ringShape[(index + state.ringStep) % ringShape.length]}px'></i>`).join('');
  return `${screenTop('РИТОН')}<div class='ring-kicker'><span>КЛАССИКА · 01</span><span>${state.ringPlaying ? 'ВОЛНА ИДЁТ' : 'МОНОФОНИЯ'}</span></div><h2 class='ring-title'>Классический рингтон</h2><p class='ring-subtitle'>Пиксельный визуализатор</p><div class='viz-box'><div class='viz-bars ${state.ringPlaying ? 'is-playing' : ''}' id='viz-bars' role='img' aria-label='Анимированная визуализация рингтона'>${bars}</div></div><div class='ring-readout'><span>ВОЛНА 01</span><span>${state.ringPlaying ? '▶ PLAY' : '■ STOP'}</span></div><button class='ring-toggle ${state.ringPlaying ? 'is-playing' : ''}' data-action='toggle-ring'><span>${state.ringPlaying ? 'ПАУЗА' : 'ЗАПУСТИТЬ ВОЛНУ'}</span><b aria-hidden='true'>${state.ringPlaying ? 'Ⅱ' : '▶'}</b></button>`;
}

function updateSoftkeys() {
  const labels = {
    home: ['МЕНЮ', 'РИНГТОН'],
    menu: ['ОТКРЫТЬ', 'НАЗАД'],
    snake: [state.game.status === 'running' ? 'ПАУЗА' : 'СТАРТ', 'НАЗАД'],
    sms: ['ОТПР.', 'НАЗАД'],
    ringtone: [state.ringPlaying ? 'ПАУЗА' : 'СТАРТ', 'НАЗАД']
  }[state.view];
  leftLabel.textContent = labels[0];
  rightLabel.textContent = labels[1];
  document.querySelector('#soft-left').setAttribute('aria-label', labels[0]);
  document.querySelector('#soft-right').setAttribute('aria-label', labels[1]);
}

function render() {
  const views = { home: renderHome, menu: renderMenu, snake: renderSnake, sms: renderSms, ringtone: renderRingtone };
  screen.innerHTML = views[state.view]();
  updateSoftkeys();
  if (state.view === 'snake') drawSnake();
}

function resetGame() {
  state.game.status = 'ready';
  state.game.snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
  state.game.direction = { x: 1, y: 0 };
  state.game.nextDirection = { x: 1, y: 0 };
  state.game.food = { x: 14, y: 6 };
  state.game.score = 0;
}

function stopTimers() {
  if (state.game.timer) {
    clearInterval(state.game.timer);
    state.game.timer = null;
    if (state.game.status === 'running') state.game.status = 'paused';
  }
  if (state.ringTimer) {
    clearInterval(state.ringTimer);
    state.ringTimer = null;
    state.ringPlaying = false;
  }
}

function openView(view) {
  if (view === state.view) return;
  if (state.view !== 'menu') state.returnTo = state.view;
  stopTimers();
  state.view = view;
  if (view === 'snake') resetGame();
  if (view === 'sms') {
    state.smsSent = false;
    state.smsNotice = '';
    state.smsPending = null;
  }
  render();
}

function goBack() {
  if (state.view === 'home') return;
  const nextView = state.view === 'menu' ? state.returnTo : state.returnTo;
  stopTimers();
  state.view = nextView || 'home';
  render();
}

function drawSnake() {
  const canvas = document.querySelector('#snake-canvas');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  if (!context) return;
  const cell = 8;
  context.fillStyle = '#c9d99b';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = 'rgba(57, 78, 48, .08)';
  for (let x = 0; x < 20; x += 1) {
    for (let y = 0; y < 12; y += 1) {
      if ((x + y) % 2 === 0) context.fillRect(x * cell, y * cell, cell, cell);
    }
  }
  context.fillStyle = '#b77843';
  context.fillRect(state.game.food.x * cell + 1, state.game.food.y * cell + 1, cell - 2, cell - 2);
  state.game.snake.forEach((part, index) => {
    context.fillStyle = index === 0 ? '#21382d' : '#40593b';
    context.fillRect(part.x * cell + 1, part.y * cell + 1, cell - 2, cell - 2);
  });
}

function placeFood() {
  let next;
  do {
    next = { x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 12) };
  } while (state.game.snake.some(part => part.x === next.x && part.y === next.y));
  state.game.food = next;
}

function tickGame() {
  const game = state.game;
  game.direction = { ...game.nextDirection };
  const head = game.snake[0];
  const nextHead = { x: head.x + game.direction.x, y: head.y + game.direction.y };
  const eats = nextHead.x === game.food.x && nextHead.y === game.food.y;
  const bodyToCheck = eats ? game.snake : game.snake.slice(0, -1);
  const hitWall = nextHead.x < 0 || nextHead.x >= 20 || nextHead.y < 0 || nextHead.y >= 12;
  const hitBody = bodyToCheck.some(part => part.x === nextHead.x && part.y === nextHead.y);
  if (hitWall || hitBody) {
    clearInterval(game.timer);
    game.timer = null;
    game.status = 'over';
    render();
    return;
  }
  game.snake.unshift(nextHead);
  if (eats) {
    game.score += 1;
    placeFood();
  } else {
    game.snake.pop();
  }
  drawSnake();
  const score = document.querySelector('#score-number');
  if (score) score.textContent = String(game.score).padStart(2, '0');
}

function toggleGame() {
  const game = state.game;
  if (game.status === 'running') {
    clearInterval(game.timer);
    game.timer = null;
    game.status = 'paused';
  } else {
    if (game.status === 'over') resetGame();
    game.status = 'running';
    game.timer = setInterval(tickGame, 170);
  }
  render();
}

function changeDirection(x, y) {
  const current = state.game.nextDirection;
  if (x === -current.x && y === -current.y) return;
  state.game.nextDirection = { x, y };
  if (state.view === 'snake') drawSnake();
}

function updateSmsUi() {
  const count = document.querySelector('#sms-count');
  const status = document.querySelector('#sms-status');
  const send = document.querySelector('.screen-send');
  if (count) count.textContent = `${state.smsDraft.length}/160`;
  if (status) status.textContent = state.smsSent ? 'СООБЩЕНИЕ ГОТОВО' : state.smsNotice || '2–9: БУКВЫ · 0: ПРОБЕЛ';
  if (send) send.disabled = !state.smsDraft.trim();
}

function insertSmsText(value) {
  const input = document.querySelector('#sms-text');
  if (!input) return;
  const start = input.selectionStart ?? input.value.length;
  const end = input.selectionEnd ?? input.value.length;
  const available = Math.max(0, 160 - (input.value.length - (end - start)));
  const addition = value.slice(0, available);
  state.smsDraft = input.value.slice(0, start) + addition + input.value.slice(end);
  input.value = state.smsDraft;
  input.focus();
  input.setSelectionRange(start + addition.length, start + addition.length);
  state.smsPending = null;
  state.smsSent = false;
  state.smsNotice = '';
  updateSmsUi();
}

function typePhoneKey(key) {
  if (state.view !== 'sms') return;
  if (key === '0') {
    insertSmsText(' ');
    return;
  }
  if (key === '*') {
    insertSmsText('.');
    return;
  }
  if (key === '#') {
    insertSmsText('#');
    return;
  }
  const letters = phoneLetters[key];
  const input = document.querySelector('#sms-text');
  if (!letters || !input) return;
  const now = Date.now();
  const cursor = input.selectionStart ?? input.value.length;
  const selectionEnd = input.selectionEnd ?? cursor;
  const pending = state.smsPending;
  const cycling = pending && pending.key === key && now - pending.time < 900 && cursor === pending.start + 1 && selectionEnd === cursor;
  const start = cycling ? pending.start : cursor;
  const end = cycling ? start + 1 : selectionEnd;
  const index = cycling ? (pending.index + 1) % letters.length : 0;
  const available = Math.max(0, 160 - (input.value.length - (end - start)));
  if (!available) return;
  const character = letters[index];
  state.smsDraft = input.value.slice(0, start) + character + input.value.slice(end);
  input.value = state.smsDraft;
  input.focus();
  input.setSelectionRange(start + 1, start + 1);
  state.smsPending = { key, index, time: now, start };
  state.smsSent = false;
  state.smsNotice = '';
  updateSmsUi();
}

function sendSms() {
  if (!state.smsDraft.trim()) {
    state.smsNotice = 'НАПИШИТЕ ТЕКСТ';
    render();
    return;
  }
  state.smsSent = true;
  state.smsNotice = '';
  render();
}

function toggleRingtone() {
  state.ringPlaying = !state.ringPlaying;
  if (state.ringTimer) {
    clearInterval(state.ringTimer);
    state.ringTimer = null;
  }
  if (state.ringPlaying) {
    state.ringTimer = setInterval(() => {
      state.ringStep = (state.ringStep + 1) % ringShape.length;
      const bars = document.querySelectorAll('#viz-bars i');
      bars.forEach((bar, index) => {
        bar.style.height = `${ringShape[(index + state.ringStep) % ringShape.length]}px`;
      });
    }, 140);
  }
  render();
}

function activate() {
  if (state.view === 'home') openView('menu');
  else if (state.view === 'menu') openView(menuItems[state.menuIndex].id);
  else if (state.view === 'snake') toggleGame();
  else if (state.view === 'sms') document.querySelector('#sms-text')?.focus();
  else if (state.view === 'ringtone') toggleRingtone();
}

function handleAction(action, key) {
  if (action === 'soft-left') {
    if (state.view === 'home') openView('menu');
    else if (state.view === 'menu') openView(menuItems[state.menuIndex].id);
    else if (state.view === 'snake') toggleGame();
    else if (state.view === 'sms') sendSms();
    else if (state.view === 'ringtone') toggleRingtone();
    return;
  }
  if (action === 'soft-right') {
    if (state.view === 'home') openView('ringtone');
    else goBack();
    return;
  }
  if (action === 'menu') {
    if (state.view === 'home') openView('menu');
    return;
  }
  if (action === 'back' || action === 'end') {
    goBack();
    return;
  }
  if (action === 'call') {
    if (state.view === 'sms') sendSms();
    else openView('sms');
    return;
  }
  if (action === 'select') {
    activate();
    return;
  }
  if (action === 'send') {
    sendSms();
    return;
  }
  if (action === 'toggle-ring') {
    toggleRingtone();
    return;
  }
  if (action === 'key') {
    if (state.view === 'snake' && key === '2') changeDirection(0, -1);
    else if (state.view === 'snake' && key === '4') changeDirection(-1, 0);
    else if (state.view === 'snake' && key === '6') changeDirection(1, 0);
    else if (state.view === 'snake' && key === '8') changeDirection(0, 1);
    else if (state.view === 'snake' && key === '5') toggleGame();
    else typePhoneKey(key);
    return;
  }
  if (action === 'up' || action === 'down') {
    if (state.view === 'menu') {
      const delta = action === 'up' ? -1 : 1;
      state.menuIndex = (state.menuIndex + delta + menuItems.length) % menuItems.length;
      render();
    } else if (state.view === 'snake') changeDirection(0, action === 'up' ? -1 : 1);
    return;
  }
  if (action === 'left' || action === 'right') {
    if (state.view === 'snake') changeDirection(action === 'left' ? -1 : 1, 0);
    else if (state.view === 'menu' && action === 'right') openView(menuItems[state.menuIndex].id);
    else if (state.view === 'menu' && action === 'left') goBack();
  }
}

document.addEventListener('click', event => {
  const target = event.target instanceof Element ? event.target : null;
  if (!target) return;
  const launcher = target.closest('[data-open]');
  if (launcher) {
    openView(launcher.dataset.open);
    return;
  }
  const menuItem = target.closest('[data-menu]');
  if (menuItem) {
    const index = menuItems.findIndex(item => item.id === menuItem.dataset.menu);
    if (index >= 0) state.menuIndex = index;
    openView(menuItem.dataset.menu);
    return;
  }
  const control = target.closest('[data-action]');
  if (control) handleAction(control.dataset.action, control.dataset.key);
});

document.addEventListener('input', event => {
  if (event.target?.id !== 'sms-text') return;
  state.smsDraft = event.target.value.slice(0, 160);
  state.smsPending = null;
  state.smsSent = false;
  state.smsNotice = '';
  updateSmsUi();
});

document.addEventListener('keydown', event => {
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('input, textarea, [contenteditable=true]')) {
    if (event.key !== 'Escape') return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    goBack();
    return;
  }
  const arrows = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  if (arrows[event.key]) {
    event.preventDefault();
    handleAction(arrows[event.key]);
    return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    activate();
    return;
  }
  if (/^[0-9]$/.test(event.key)) typePhoneKey(event.key);
});

resetGame();
render();
