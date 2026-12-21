const GRID = { cols: 28, rows: 16, cell: 6 };
const menuItems = [
  { id: 'snake', label: 'Змейка', detail: 'ИГРА', icon: '✣' },
  { id: 'sms', label: 'Новое SMS', detail: 'СООБЩЕНИЕ', icon: '✉' },
  { id: 'tone', label: 'Рингтон', detail: 'ВИЗУАЛИЗАТОР', icon: '♫' }
];
const melody = [
  { frequency: 659.25, name: 'E5' },
  { frequency: 587.33, name: 'D5' },
  { frequency: 369.99, name: 'F#4' },
  { frequency: 415.30, name: 'G#4' },
  { frequency: 554.37, name: 'C#5' },
  { frequency: 493.88, name: 'B4' },
  { frequency: 311.13, name: 'D#4' },
  { frequency: 369.99, name: 'F#4' },
  { frequency: 493.88, name: 'B4' },
  { frequency: 440.00, name: 'A4' },
  { frequency: 277.18, name: 'C#4' },
  { frequency: 329.63, name: 'E4' }
];

function initialSnake() {
  return [
    { x: 13, y: 8 },
    { x: 12, y: 8 },
    { x: 11, y: 8 },
    { x: 10, y: 8 }
  ];
}

const state = {
  view: 'home',
  menuIndex: 0,
  sms: { to: '', text: '', sent: false },
  snake: {
    body: initialSnake(),
    direction: { x: 1, y: 0 },
    next: { x: 1, y: 0 },
    food: { x: 21, y: 8 },
    score: 0,
    running: false,
    gameOver: false,
    timer: null
  },
  tone: {
    playing: false,
    index: 0,
    note: '—',
    timer: null
  }
};

const root = document.querySelector('#app');
root.innerHTML = `
  <div class='app-frame'>
    <header class='app-header'>
      <p class='eyebrow'><span class='led'></span> PIXEL EDITION</p>
      <div class='header-line'>
        <div>
          <h1>NOKIA <span>3310</span></h1>
          <p>Пиксельный телефон с классическими режимами</p>
        </div>
        <div class='header-badge'>01 / 03<br><span>режима</span></div>
      </div>
    </header>

    <div class='device-layout'>
      <section class='phone-shell' aria-label='Телефон Nokia 3310'>
        <div class='phone-speaker' aria-hidden='true'></div>
        <div class='phone-brand'>NOKIA</div>
        <div class='screen-frame'>
          <div class='screen' id='screen' tabindex='0'>
            <div class='status-bar'>
              <span class='status-signal'>▮▮▮</span>
              <span id='screen-clock'>10:31</span>
              <span>▮▮▯</span>
            </div>
            <div class='screen-content' id='screen-content'></div>
            <div class='softbar'>
              <span id='screen-soft-left'>МЕНЮ</span>
              <span id='screen-mode'>ГОТОВ</span>
              <span id='screen-soft-right'>—</span>
            </div>
          </div>
        </div>

        <div class='control-deck'>
          <div class='soft-keys'>
            <button class='soft-button' type='button' data-action='soft-left' aria-label='Левая софт-клавиша'><span id='phone-soft-left'>МЕНЮ</span></button>
            <button class='soft-button' type='button' data-action='soft-right' aria-label='Правая софт-клавиша'><span id='phone-soft-right'>—</span></button>
          </div>
          <div class='nav-area'>
            <div class='nav-cluster' aria-label='Навигация'>
              <button class='nav-button up' type='button' data-action='up' aria-label='Вверх'>▲</button>
              <button class='nav-button left' type='button' data-action='nav-left' aria-label='Влево'>◀</button>
              <button class='nav-button select' type='button' data-action='select' aria-label='Выбрать'>OK</button>
              <button class='nav-button right' type='button' data-action='nav-right' aria-label='Вправо'>▶</button>
              <button class='nav-button down' type='button' data-action='down' aria-label='Вниз'>▼</button>
            </div>
          </div>
          <div class='quick-row'>
            <button class='phone-key call' type='button' data-action='call' aria-label='Открыть SMS'>☎</button>
            <button class='phone-key' type='button' data-action='menu'>MENU</button>
            <button class='phone-key hangup' type='button' data-action='hangup' aria-label='На главный экран'>×</button>
          </div>
          <div class='number-pad' aria-label='Цифровая клавиатура'>
            <button class='phone-key' type='button' data-key='1'>1<small>.,?!</small></button>
            <button class='phone-key' type='button' data-key='2'>2<small>ABC</small></button>
            <button class='phone-key' type='button' data-key='3'>3<small>DEF</small></button>
            <button class='phone-key' type='button' data-key='4'>4<small>GHI</small></button>
            <button class='phone-key' type='button' data-key='5'>5<small>JKL</small></button>
            <button class='phone-key' type='button' data-key='6'>6<small>MNO</small></button>
            <button class='phone-key' type='button' data-key='7'>7<small>PQRS</small></button>
            <button class='phone-key' type='button' data-key='8'>8<small>TUV</small></button>
            <button class='phone-key' type='button' data-key='9'>9<small>WXYZ</small></button>
            <button class='phone-key' type='button' data-key='*'>*</button>
            <button class='phone-key' type='button' data-key='0'>0<small>+</small></button>
            <button class='phone-key' type='button' data-key='#'>#</button>
          </div>
        </div>
        <div class='device-footer'>SELECT • NAVIGATE • PLAY</div>
      </section>

      <aside class='companion'>
        <div class='companion-top'>
          <div>
            <p class='eyebrow'>ИНТЕРАКТИВНАЯ ПАНЕЛЬ</p>
            <h2>Выберите режим</h2>
          </div>
          <div class='mode-chip' id='mode-chip'>ГОТОВ</div>
        </div>
        <div class='feature-list'>
          <button class='feature-card' type='button' data-open='snake'>
            <span class='feature-icon'>✣</span>
            <span><b>Змейка</b><small>Пиксельная игра</small></span>
            <span class='feature-arrow'>→</span>
          </button>
          <button class='feature-card' type='button' data-open='sms'>
            <span class='feature-icon'>✉</span>
            <span><b>Новое SMS</b><small>Составить сообщение</small></span>
            <span class='feature-arrow'>→</span>
          </button>
          <button class='feature-card' type='button' data-open='tone'>
            <span class='feature-icon'>♫</span>
            <span><b>Рингтон</b><small>Классический визуализатор</small></span>
            <span class='feature-arrow'>→</span>
          </button>
        </div>
        <div class='howto'>
          <div class='howto-title'>Управление</div>
          <div class='howto-grid'>
            <div class='howto-item'><span class='keycap'>▲▼</span> выбрать пункт</div>
            <div class='howto-item'><span class='keycap'>OK</span> открыть</div>
            <div class='howto-item'><span class='keycap'>←→</span> вести Змейку</div>
            <div class='howto-item'><span class='keycap'>ESC</span> назад</div>
          </div>
        </div>
        <div class='sound-note'><span>◒</span><div><b>Экран оживает</b><p>Пиксели, SMS и музыка — в одном корпусе.</p></div></div>
      </aside>
    </div>
  </div>
`;

const screenContent = document.querySelector('#screen-content');
const screenClock = document.querySelector('#screen-clock');
const modeChip = document.querySelector('#mode-chip');
let audioContext = null;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/'/g, '&#39;');
}

function timeString() {
  return new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}

const views = {
  home() {
    return `
      <div class='home-view'>
        <div class='home-logo'>NOKIA</div>
        <div class='home-divider'></div>
        <div class='home-time'>${timeString()}</div>
        <div class='home-date'>ПИКСЕЛЬНЫЙ ЭКРАН</div>
        <p class='home-message'>Нажмите MENU или OK</p>
      </div>
    `;
  },
  menu() {
    return `
      <div class='menu-view'>
        <div class='screen-heading'><span>ГЛАВНОЕ МЕНЮ</span><span>${String(state.menuIndex + 1).padStart(2, '0')} / 03</span></div>
        <div class='menu-list'>
          ${menuItems.map((item, index) => `
            <button class='menu-item ${index === state.menuIndex ? 'selected' : ''}' type='button' data-open='${item.id}'>
              <span class='menu-icon'>${item.icon}</span>
              <span>${item.label}</span>
              <small>${item.detail}</small>
            </button>
          `).join('')}
        </div>
        <p class='menu-hint'>▲▼ выбор · OK открыть</p>
      </div>
    `;
  },
  snake() {
    return `
      <div class='snake-view'>
        <div class='screen-heading'><span>ЗМЕЙКА</span><span><span id='snake-score'>${String(state.snake.score).padStart(3, '0')}</span> ОЧК</span></div>
        <canvas id='snake-canvas' width='168' height='96' aria-label='Игровое поле Змейки'></canvas>
        <div class='snake-meta'><span id='snake-status'>${snakeStatus()}</span><span>28 × 16</span></div>
        <div class='snake-help'>Ведите Змейку стрелками. Не врезайтесь в стену или в себя.</div>
      </div>
    `;
  },
  sms() {
    return `
      <div class='sms-view'>
        <div class='screen-heading'><span>НОВОЕ SMS</span><span>ЧЕРНОВИК</span></div>
        <label class='pixel-label' for='sms-to'>Кому</label>
        <input id='sms-to' maxlength='16' autocomplete='off' placeholder='номер или имя' value='${escapeHtml(state.sms.to)}'>
        <label class='pixel-label' for='sms-text'>Сообщение</label>
        <textarea id='sms-text' maxlength='120' placeholder='Введите текст...'>${escapeHtml(state.sms.text)}</textarea>
        <div class='sms-footer'>
          <span class='sms-count' id='sms-count'>${state.sms.text.length} / 120</span>
          <button class='sms-send' type='button' data-action='sms-send'>${state.sms.sent ? 'СОХРАНЕНО' : 'СОХРАНИТЬ'}</button>
        </div>
      </div>
    `;
  },
  tone() {
    return `
      <div class='tone-view'>
        <div class='screen-heading'><span>РИНГТОН</span><span>WAVEFORM</span></div>
        <canvas id='tone-canvas' width='224' height='70' aria-label='Визуализатор рингтона'></canvas>
        <div class='tone-copy'>Классическая мелодия в пикселях. Нажмите PLAY, чтобы услышать её.</div>
        <div class='tone-status'><span>НОТА</span><span class='tone-note' id='tone-note'>${state.tone.note}</span></div>
        <button class='tone-control' id='tone-toggle' type='button' data-action='tone-toggle'>${state.tone.playing ? 'Ⅱ ПАУЗА' : '▶ ИГРАТЬ'}</button>
      </div>
    `;
  }
};

function snakeStatus() {
  if (state.snake.gameOver) return 'ИГРА ОКОНЧЕНА';
  if (state.snake.running) return 'ИДЁТ ИГРА';
  return 'НАЖМИ СТАРТ';
}

function render() {
  screenContent.innerHTML = views[state.view]();
  const labels = {
    home: { left: 'МЕНЮ', right: '—', mode: 'ГОТОВ' },
    menu: { left: 'ВЫБРАТЬ', right: 'ВЫХОД', mode: 'МЕНЮ' },
    snake: { left: 'СТАРТ', right: 'НАЗАД', mode: 'ИГРА' },
    sms: { left: 'ФОКУС', right: 'НАЗАД', mode: 'SMS' },
    tone: { left: 'ИГРАТЬ', right: 'НАЗАД', mode: 'ЗВУК' }
  }[state.view];
  document.querySelector('#screen-soft-left').textContent = labels.left;
  document.querySelector('#screen-soft-right').textContent = labels.right;
  document.querySelector('#phone-soft-left').textContent = labels.left;
  document.querySelector('#phone-soft-right').textContent = labels.right;
  document.querySelector('#screen-mode').textContent = labels.mode;
  modeChip.textContent = labels.mode;
  updateSmsUi();
  updateSnakeUi();
  updateToneUi();
  if (state.view === 'snake') drawSnake();
  if (state.view === 'tone') drawTone();
}

function openView(view) {
  if (!views[view]) return;
  if (state.view === 'snake' && view !== 'snake') pauseSnake();
  if (state.view === 'tone' && view !== 'tone') stopTone();
  if (view === 'snake' && state.view !== 'snake') resetSnake();
  state.view = view;
  render();
}

function moveMenu(delta) {
  state.menuIndex = (state.menuIndex + delta + menuItems.length) % menuItems.length;
  render();
}

function focusInput(id) {
  const field = document.querySelector(`#${id}`);
  if (field) {
    field.focus();
    field.setSelectionRange(field.value.length, field.value.length);
  }
}

function updateSmsUi() {
  const to = document.querySelector('#sms-to');
  const text = document.querySelector('#sms-text');
  const count = document.querySelector('#sms-count');
  const send = document.querySelector('#sms-send');
  if (to && to.value !== state.sms.to) to.value = state.sms.to;
  if (text && text.value !== state.sms.text) text.value = state.sms.text;
  if (count) count.textContent = `${state.sms.text.length} / 120`;
  if (send) send.textContent = state.sms.sent ? 'СОХРАНЕНО' : 'СОХРАНИТЬ';
}

function appendPhoneKey(key) {
  if (state.view !== 'sms') return;
  let field = document.activeElement;
  if (!field || !['sms-to', 'sms-text'].includes(field.id)) {
    field = document.querySelector('#sms-text');
    if (!field) return;
    field.focus();
  }
  if (field.id === 'sms-to' && state.sms.to.length < 16) {
    state.sms.to += key;
    field.value = state.sms.to;
  }
  if (field.id === 'sms-text' && state.sms.text.length < 120) {
    state.sms.text += key;
    field.value = state.sms.text;
  }
  state.sms.sent = false;
  updateSmsUi();
}

function sendSms() {
  state.sms.sent = true;
  render();
}

function resetSnake() {
  clearInterval(state.snake.timer);
  state.snake.body = initialSnake();
  state.snake.direction = { x: 1, y: 0 };
  state.snake.next = { x: 1, y: 0 };
  state.snake.food = { x: 21, y: 8 };
  state.snake.score = 0;
  state.snake.running = false;
  state.snake.gameOver = false;
  state.snake.timer = null;
}

function spawnFood() {
  let food;
  do {
    food = { x: Math.floor(Math.random() * GRID.cols), y: Math.floor(Math.random() * GRID.rows) };
  } while (state.snake.body.some(part => part.x === food.x && part.y === food.y));
  state.snake.food = food;
}

function startSnake() {
  if (state.view !== 'snake') return;
  if (state.snake.gameOver) resetSnake();
  if (state.snake.running) return;
  state.snake.running = true;
  state.snake.timer = setInterval(stepSnake, 155);
  updateSnakeUi();
}

function pauseSnake() {
  clearInterval(state.snake.timer);
  state.snake.timer = null;
  state.snake.running = false;
  updateSnakeUi();
}

function setSnakeDirection(direction) {
  const current = state.snake.direction;
  if (state.snake.body.length > 1 && direction.x === -current.x && direction.y === -current.y) return;
  state.snake.next = direction;
  if (!state.snake.running && !state.snake.gameOver) startSnake();
}

function stepSnake() {
  state.snake.direction = state.snake.next;
  const head = state.snake.body[0];
  const next = { x: head.x + state.snake.direction.x, y: head.y + state.snake.direction.y };
  const hitWall = next.x < 0 || next.y < 0 || next.x >= GRID.cols || next.y >= GRID.rows;
  const hitSelf = state.snake.body.some(part => part.x === next.x && part.y === next.y);
  if (hitWall || hitSelf) {
    state.snake.gameOver = true;
    pauseSnake();
    updateSnakeUi();
    return;
  }
  state.snake.body.unshift(next);
  if (next.x === state.snake.food.x && next.y === state.snake.food.y) {
    state.snake.score += 10;
    spawnFood();
  } else {
    state.snake.body.pop();
  }
  updateSnakeUi();
}

function updateSnakeUi() {
  const score = document.querySelector('#snake-score');
  const status = document.querySelector('#snake-status');
  if (score) score.textContent = String(state.snake.score).padStart(3, '0');
  if (status) status.textContent = snakeStatus();
}

function drawSnake() {
  const canvas = document.querySelector('#snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const size = GRID.cell;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#c5d39a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(36, 74, 67, .12)';
  for (let x = 0; x < GRID.cols; x += 1) ctx.fillRect(x * size, 0, 1, canvas.height);
  for (let y = 0; y < GRID.rows; y += 1) ctx.fillRect(0, y * size, canvas.width, 1);
  const food = state.snake.food;
  ctx.fillStyle = '#a64b45';
  ctx.fillRect(food.x * size + 1, food.y * size + 1, size - 2, size - 2);
  state.snake.body.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? '#173e39' : '#2c5a4d';
    ctx.fillRect(part.x * size + 1, part.y * size + 1, size - 2, size - 2);
  });
  if (state.snake.body[0]) {
    const head = state.snake.body[0];
    ctx.fillStyle = '#c5d39a';
    if (state.snake.direction.x !== 0) {
      ctx.fillRect(head.x * size + (state.snake.direction.x > 0 ? 4 : 1), head.y * size + 2, 1, 1);
      ctx.fillRect(head.x * size + (state.snake.direction.x > 0 ? 4 : 1), head.y * size + 4, 1, 1);
    } else {
      ctx.fillRect(head.x * size + 2, head.y * size + (state.snake.direction.y > 0 ? 4 : 1), 1, 1);
      ctx.fillRect(head.x * size + 4, head.y * size + (state.snake.direction.y > 0 ? 4 : 1), 1, 1);
    }
  }
}

function startTone() {
  if (state.tone.playing) return;
  state.tone.playing = true;
  state.tone.index = 0;
  try {
    if (!audioContext) audioContext = new (window.AudioContext || window.webkitAudioContext)();
    if (audioContext.state === 'suspended') audioContext.resume();
  } catch (error) {
    audioContext = null;
  }
  playToneNote();
  state.tone.timer = setInterval(playToneNote, 210);
  updateToneUi();
}

function stopTone() {
  clearInterval(state.tone.timer);
  state.tone.timer = null;
  state.tone.playing = false;
  state.tone.note = '—';
  updateToneUi();
}

function playToneNote() {
  if (!state.tone.playing) return;
  const note = melody[state.tone.index % melody.length];
  state.tone.note = note.name;
  state.tone.index += 1;
  if (!audioContext) {
    updateToneUi();
    return;
  }
  try {
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'square';
    oscillator.frequency.value = note.frequency;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.07, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.2);
  } catch (error) {
    audioContext = null;
  }
  updateToneUi();
}

function updateToneUi() {
  const note = document.querySelector('#tone-note');
  const button = document.querySelector('#tone-toggle');
  if (note) note.textContent = state.tone.note;
  if (button) button.textContent = state.tone.playing ? 'Ⅱ ПАУЗА' : '▶ ИГРАТЬ';
}

function drawTone() {
  const canvas = document.querySelector('#tone-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  const time = performance.now();
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = '#c5d39a';
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(36, 74, 67, .2)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, height / 2);
  ctx.lineTo(width, height / 2);
  ctx.stroke();
  const bars = 18;
  for (let index = 0; index < bars; index += 1) {
    const wave = Math.sin(time * 0.006 + index * 0.75);
    const pulse = state.tone.playing ? Math.abs(Math.sin(time * 0.004 + index)) : .35;
    const barHeight = 8 + pulse * 34 + wave * 4;
    ctx.fillStyle = index === state.tone.index % bars ? '#173e39' : '#2c5a4d';
    ctx.fillRect(index * 12 + 3, height - barHeight - 4, 7, barHeight);
  }
  ctx.strokeStyle = '#173e39';
  ctx.beginPath();
  for (let x = 0; x < width; x += 2) {
    const y = height / 2 + Math.sin(x * .18 + time * .006) * (state.tone.playing ? 12 : 3);
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function handleAction(action) {
  if (action === 'menu') {
    openView('menu');
    return;
  }
  if (action === 'hangup') {
    openView('home');
    return;
  }
  if (action === 'back' || action === 'soft-right') {
    if (state.view === 'home') return;
    openView(state.view === 'menu' ? 'home' : 'menu');
    return;
  }
  if (action === 'up') {
    if (state.view === 'menu') moveMenu(-1);
    else if (state.view === 'snake') setSnakeDirection({ x: 0, y: -1 });
    return;
  }
  if (action === 'down') {
    if (state.view === 'menu') moveMenu(1);
    else if (state.view === 'snake') setSnakeDirection({ x: 0, y: 1 });
    return;
  }
  if (action === 'nav-left' && state.view === 'snake') setSnakeDirection({ x: -1, y: 0 });
  if (action === 'nav-right' && state.view === 'snake') setSnakeDirection({ x: 1, y: 0 });
  if (action === 'soft-left') {
    if (state.view === 'home') openView('menu');
    else if (state.view === 'menu') openView(menuItems[state.menuIndex].id);
    else if (state.view === 'snake') state.snake.running ? pauseSnake() : startSnake();
    else if (state.view === 'sms') focusInput('sms-text');
    else if (state.view === 'tone') state.tone.playing ? stopTone() : startTone();
    return;
  }
  if (action === 'select') {
    if (state.view === 'home') openView('menu');
    else if (state.view === 'menu') openView(menuItems[state.menuIndex].id);
    else if (state.view === 'snake') state.snake.running ? pauseSnake() : startSnake();
    else if (state.view === 'sms') focusInput('sms-text');
    else if (state.view === 'tone') state.tone.playing ? stopTone() : startTone();
    return;
  }
  if (action === 'call') {
    openView('sms');
    focusInput('sms-to');
    return;
  }
  if (action === 'sms-send') sendSms();
  if (action === 'tone-toggle') state.tone.playing ? stopTone() : startTone();
}

root.addEventListener('click', event => {
  const target = event.target.closest('[data-open], [data-action], [data-key]');
  if (!target || !root.contains(target)) return;
  if (target.dataset.open) {
    openView(target.dataset.open);
    return;
  }
  if (target.dataset.key !== undefined) {
    appendPhoneKey(target.dataset.key);
    return;
  }
  handleAction(target.dataset.action);
});

root.addEventListener('input', event => {
  if (event.target.id === 'sms-to') state.sms.to = event.target.value.slice(0, 16);
  if (event.target.id === 'sms-text') state.sms.text = event.target.value.slice(0, 120);
  if (event.target.id === 'sms-to' || event.target.id === 'sms-text') {
    state.sms.sent = false;
    updateSmsUi();
  }
});

document.addEventListener('keydown', event => {
  const editing = event.target && ['INPUT', 'TEXTAREA'].includes(event.target.tagName);
  if (editing && event.key !== 'Escape') return;
  const keyActions = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'nav-left',
    ArrowRight: 'nav-right',
    Enter: 'select',
    Escape: 'back'
  };
  if (keyActions[event.key]) {
    event.preventDefault();
    handleAction(keyActions[event.key]);
  }
});

function animate() {
  if (state.view === 'snake') drawSnake();
  if (state.view === 'tone') drawTone();
  requestAnimationFrame(animate);
}

render();
setInterval(() => {
  if (screenClock) screenClock.textContent = timeString();
  const homeTime = document.querySelector('.home-time');
  if (homeTime && state.view === 'home') homeTime.textContent = timeString();
}, 1000);
animate();
