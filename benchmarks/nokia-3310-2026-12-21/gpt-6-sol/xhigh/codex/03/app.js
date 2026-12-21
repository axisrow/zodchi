const screen = document.querySelector('#screen-content');
const statusTitle = document.querySelector('#status-title');
const softLeft = document.querySelector('#softkey-left');
const softRight = document.querySelector('#softkey-right');
const hint = document.querySelector('#mode-hint');
const modeCards = [...document.querySelectorAll('.mode-card')];

const storage = {
  get(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(key, value); } catch { /* Private browsing can block storage. */ }
  }
};

const modeInfo = {
  home: { title: 'NOKIA', left: 'Меню', right: 'SMS', hint: 'Выберите режим справа или откройте меню на телефоне. Стрелки работают и на клавиатуре.' },
  menu: { title: 'МЕНЮ', left: 'Выбрать', right: 'Назад', hint: 'Перемещайтесь стрелками и нажмите центральную кнопку, чтобы открыть режим.' },
  snake: { title: 'ЗМЕЙКА', left: 'Пауза', right: 'Назад', hint: 'Управляйте стрелками или кнопками 2, 4, 6, 8. Центральная кнопка ставит игру на паузу.' },
  sms: { title: 'СООБЩЕНИЕ', left: 'Отправить', right: 'Назад', hint: 'Печатайте на клавиатуре или нажимайте цифровые кнопки телефона. Повторное нажатие меняет букву.' },
  ringtone: { title: 'МЕЛОДИИ', left: 'Играть', right: 'Назад', hint: 'Нажмите центральную кнопку или пробел, чтобы услышать мелодию Nokia Tune и увидеть её ритм.' }
};

let mode = 'home';
let menuIndex = 0;
const menuModes = ['snake', 'sms', 'ringtone'];

const columns = 18;
const rows = 10;
let snake = [];
let food = { x: 12, y: 5 };
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let snakeStatus = 'ready';
let snakeTimer = null;
let score = 0;
let best = Number(storage.get('nokia3310-best', '0')) || 0;

let draft = storage.get('nokia3310-draft', '').slice(0, 140);
let tapState = null;
let sentTimer = null;
const keyMap = {
  '1': '.,?!', '2': 'АБВГ', '3': 'ДЕЖЗ', '4': 'ИЙКЛ',
  '5': 'МНОП', '6': 'РСТУ', '7': 'ФХЦЧ', '8': 'ШЩЪЫ',
  '9': 'ЬЭЮЯ', '*': '+-@:', '0': ' ', '#': ''
};

const melody = [
  ['E5', 659.25, 1], ['D5', 587.33, 1], ['F#4', 369.99, 2],
  ['G#4', 415.30, 2], ['C#5', 554.37, 1], ['B4', 493.88, 1],
  ['D4', 293.66, 2], ['E4', 329.63, 2], ['B4', 493.88, 1],
  ['A4', 440, 1], ['C#4', 277.18, 2], ['E4', 329.63, 2],
  ['A4', 440, 3]
];
let audioContext = null;
let activeOscillators = [];
let ringTimers = [];
let playing = false;
let ringStarting = false;

function setMode(next) {
  if (mode === 'snake' && next !== 'snake') clearInterval(snakeTimer);
  if (mode === 'ringtone' && next !== 'ringtone') stopRingtone();
  clearTimeout(sentTimer);
  tapState = null;
  mode = next;
  if (next === 'snake') resetSnake();
  render();
  if (next === 'sms') requestAnimationFrame(() => screen.querySelector('textarea')?.focus());
}

function render() {
  const info = modeInfo[mode];
  statusTitle.textContent = info.title;
  softLeft.textContent = info.left;
  softRight.textContent = info.right;
  hint.textContent = info.hint;
  modeCards.forEach(card => card.classList.toggle('active', card.dataset.mode === mode));
  if (mode === 'home') renderHome();
  if (mode === 'menu') renderMenu();
  if (mode === 'snake') renderSnake();
  if (mode === 'sms') renderSms();
  if (mode === 'ringtone') renderRingtone();
}

function renderHome() {
  const now = new Date();
  const time = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  screen.innerHTML = '<div class="home-screen"><div class="home-time"></div><div class="home-date"></div><div class="home-art" aria-hidden="true">▟▙ ▟▙</div><div class="home-prompt">Нажмите МЕНЮ</div></div>';
  screen.querySelector('.home-time').textContent = time;
  screen.querySelector('.home-date').textContent = date;
}

function renderMenu() {
  const labels = [['▣', 'Змейка'], ['✉', 'Сообщения'], ['♫', 'Мелодии']];
  screen.innerHTML = '<div class="menu-screen"><div class="menu-heading">Выберите режим</div>' +
    labels.map(([icon, label], index) =>
      `<div class="menu-item ${index === menuIndex ? 'selected' : ''}"><span>${icon}</span>${label}</div>`
    ).join('') + '</div>';
}

function resetSnake() {
  clearInterval(snakeTimer);
  snakeTimer = null;
  snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
  direction = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  food = randomFood();
  score = 0;
  snakeStatus = 'ready';
}

function randomFood() {
  const empty = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      if (!snake.some(segment => segment.x === x && segment.y === y)) empty.push({ x, y });
    }
  }
  return empty[Math.floor(Math.random() * empty.length)] || null;
}

function renderSnake() {
  const occupied = new Set(snake.map(segment => `${segment.x},${segment.y}`));
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const position = `${x},${y}`;
      const cellClass = snake[0].x === x && snake[0].y === y ? 'head' :
        occupied.has(position) ? 'body' : food?.x === x && food?.y === y ? 'food' : '';
      cells.push(`<i class="snake-cell ${cellClass}"></i>`);
    }
  }
  const overlay = snakeStatus === 'ready'
    ? '<div class="snake-overlay"><strong>ЗМЕЙКА</strong>Нажмите ОК</div>'
    : snakeStatus === 'paused'
      ? '<div class="snake-overlay"><strong>ПАУЗА</strong>Нажмите ОК</div>'
      : snakeStatus === 'over'
        ? '<div class="snake-overlay"><strong>ИГРА ОКОНЧЕНА</strong>ОК — ещё раз</div>'
        : '';
  screen.innerHTML = `<div class="snake-screen"><div class="snake-top"><span>СЧЁТ ${String(score).padStart(3, '0')}</span><span>РЕКОРД ${String(best).padStart(3, '0')}</span></div><div class="snake-board">${cells.join('')}${overlay}</div><div class="snake-bottom">2 ↑ &nbsp; 4 ← &nbsp; 6 → &nbsp; 8 ↓</div></div>`;
  softLeft.textContent = snakeStatus === 'running' ? 'Пауза' : 'Играть';
}

function startSnake() {
  if (snakeStatus === 'over') resetSnake();
  if (snakeStatus === 'running') {
    snakeStatus = 'paused';
    clearInterval(snakeTimer);
    snakeTimer = null;
  } else {
    snakeStatus = 'running';
    snakeTimer = setInterval(stepSnake, Math.max(90, 180 - score * 3));
  }
  renderSnake();
}

function changeDirection(name) {
  const vectors = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const wanted = vectors[name];
  if (!wanted) return;
  if (snakeStatus === 'ready' || snakeStatus === 'over') {
    if (snakeStatus === 'over') resetSnake();
    snakeStatus = 'running';
    clearInterval(snakeTimer);
    snakeTimer = setInterval(stepSnake, 180);
  }
  if (wanted.x !== -direction.x || wanted.y !== -direction.y) nextDirection = wanted;
  renderSnake();
}

function stepSnake() {
  direction = nextDirection;
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  const eating = food && head.x === food.x && head.y === food.y;
  const bodyToCheck = eating ? snake : snake.slice(0, -1);
  if (head.x < 0 || head.x >= columns || head.y < 0 || head.y >= rows ||
      bodyToCheck.some(segment => segment.x === head.x && segment.y === head.y)) {
    snakeStatus = 'over';
    clearInterval(snakeTimer);
    snakeTimer = null;
    renderSnake();
    return;
  }
  snake.unshift(head);
  if (eating) {
    score += 1;
    if (score > best) {
      best = score;
      storage.set('nokia3310-best', String(best));
    }
    food = randomFood();
    if (!food) {
      snakeStatus = 'over';
      clearInterval(snakeTimer);
      snakeTimer = null;
    } else {
      clearInterval(snakeTimer);
      snakeTimer = setInterval(stepSnake, Math.max(90, 180 - score * 3));
    }
  } else snake.pop();
  renderSnake();
}

function renderSms() {
  screen.innerHTML = '<div class="sms-screen"><div class="sms-line"><span>Новое SMS</span><span>✎</span></div><textarea class="sms-compose" maxlength="140" spellcheck="false" aria-label="Текст SMS" placeholder="Напишите сообщение..."></textarea><div class="sms-footer"><span>ОК: отправить</span><span id="sms-count"></span></div></div>';
  const textarea = screen.querySelector('textarea');
  textarea.value = draft;
  updateSmsCount();
  textarea.addEventListener('input', () => {
    draft = textarea.value.slice(0, 140);
    storage.set('nokia3310-draft', draft);
    tapState = null;
    updateSmsCount();
  });
}

function updateSmsCount() {
  const count = screen.querySelector('#sms-count');
  if (count) count.textContent = `${draft.length}/140`;
}

function pressSmsKey(key) {
  const textarea = screen.querySelector('textarea');
  if (!textarea) return;
  const start = textarea.selectionStart ?? draft.length;
  const end = textarea.selectionEnd ?? start;
  if (key === '#') {
    if (start !== end) textarea.setRangeText('', start, end, 'end');
    else if (start > 0) textarea.setRangeText('', start - 1, start, 'end');
    tapState = null;
  } else {
    const characters = keyMap[key];
    if (!characters) return;
    const now = Date.now();
    if (tapState && tapState.key === key && now - tapState.time < 900 &&
        tapState.position === start - 1 && start === end) {
      const index = (tapState.index + 1) % characters.length;
      textarea.setRangeText(characters[index], start - 1, start, 'end');
      tapState = { key, index, position: start - 1, time: now };
    } else if (draft.length < 140) {
      textarea.setRangeText(characters[0], start, end, 'end');
      tapState = { key, index: 0, position: start, time: now };
    }
  }
  draft = textarea.value.slice(0, 140);
  storage.set('nokia3310-draft', draft);
  updateSmsCount();
  textarea.focus();
}

function sendSms() {
  if (!draft.trim()) {
    hint.textContent = 'Сначала напишите сообщение. Можно использовать клавиатуру или кнопки телефона.';
    screen.querySelector('textarea')?.focus();
    return;
  }
  draft = '';
  storage.set('nokia3310-draft', draft);
  tapState = null;
  screen.insertAdjacentHTML('beforeend', '<div class="sms-sent"><strong>ОТПРАВЛЕНО ✓</strong><small>Сообщение в пути...</small></div>');
  softLeft.textContent = 'Готово';
  sentTimer = setTimeout(() => {
    if (mode === 'sms') {
      renderSms();
      screen.querySelector('textarea')?.focus();
      softLeft.textContent = 'Отправить';
    }
  }, 1800);
}

function renderRingtone() {
  const heights = [12, 24, 35, 18, 43, 27, 15, 36, 48, 29, 13, 31, 42, 20, 33, 16, 39, 25, 12, 28, 19, 36];
  const bars = heights.map((height, index) => `<i style="--bar-height:${height}px;--delay:${(index % 7) * -.08}s"></i>`).join('');
  const notes = melody.map(([name], index) => `<span data-note="${index}">${name.replace('5', '⁵').replace('4', '⁴')}</span>`).join('');
  screen.innerHTML = `<div class="ring-screen ${playing ? 'playing' : ''}"><div class="ring-title">NOKIA TUNE</div><div class="ring-subtitle">GRAN VALS · 1902</div><div class="visualizer" aria-hidden="true">${bars}</div><div class="ring-notes">${notes}</div><div class="ring-instruction">${playing ? '♪ ИГРАЕТ · ОК: СТОП' : '▶ НАЖМИТЕ ОК ДЛЯ ПРОСЛУШИВАНИЯ'}</div></div>`;
  softLeft.textContent = playing ? 'Стоп' : 'Играть';
}

async function playRingtone() {
  if (playing) {
    stopRingtone();
    renderRingtone();
    return;
  }
  if (ringStarting) return;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) {
    hint.textContent = 'Этот браузер не поддерживает воспроизведение через Web Audio.';
    return;
  }
  ringStarting = true;
  try {
    audioContext ||= new Context();
    await audioContext.resume();
  } catch {
    ringStarting = false;
    hint.textContent = 'Не удалось включить звук. Проверьте настройки браузера.';
    return;
  }
  ringStarting = false;
  if (mode !== 'ringtone') return;
  playing = true;
  renderRingtone();
  const beat = 0.19;
  let offset = 0;
  const startAt = audioContext.currentTime + 0.04;
  for (let repeat = 0; repeat < 2; repeat++) {
    melody.forEach(([name, frequency, beats], index) => {
      const duration = beats * beat;
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      oscillator.type = 'square';
      oscillator.frequency.value = frequency;
      volume.gain.setValueAtTime(0.0001, startAt + offset);
      volume.gain.exponentialRampToValueAtTime(0.032, startAt + offset + 0.008);
      volume.gain.setValueAtTime(0.032, startAt + offset + duration * 0.72);
      volume.gain.exponentialRampToValueAtTime(0.0001, startAt + offset + duration * 0.93);
      oscillator.connect(volume).connect(audioContext.destination);
      oscillator.start(startAt + offset);
      oscillator.stop(startAt + offset + duration);
      activeOscillators.push(oscillator);
      const noteDelay = offset * 1000;
      ringTimers.push(setTimeout(() => highlightNote(index, name), noteDelay));
      offset += duration;
    });
    offset += beat * 2;
  }
  ringTimers.push(setTimeout(() => {
    stopRingtone();
    if (mode === 'ringtone') renderRingtone();
  }, offset * 1000));
}

function highlightNote(index, name) {
  if (!playing || mode !== 'ringtone') return;
  screen.querySelectorAll('.ring-notes span').forEach((note, noteIndex) => {
    note.classList.toggle('current', noteIndex === index);
  });
  const frequency = melody[index][1];
  screen.querySelectorAll('.visualizer i').forEach((bar, barIndex) => {
    const height = 8 + Math.round((Math.sin(barIndex * .9 + frequency / 75) + 1) * 16);
    bar.style.setProperty('--bar-height', `${height}px`);
  });
}

function stopRingtone() {
  ringTimers.forEach(clearTimeout);
  ringTimers = [];
  activeOscillators.forEach(oscillator => {
    try { oscillator.stop(); } catch { /* Already stopped. */ }
  });
  activeOscillators = [];
  playing = false;
  ringStarting = false;
}

function selectAction() {
  if (mode === 'home') setMode('menu');
  else if (mode === 'menu') setMode(menuModes[menuIndex]);
  else if (mode === 'snake') startSnake();
  else if (mode === 'sms') sendSms();
  else if (mode === 'ringtone') playRingtone();
}

function backAction() {
  if (mode === 'home') return;
  if (mode === 'menu') setMode('home');
  else setMode('menu');
}

function handleDirection(name) {
  if (mode === 'menu') {
    if (name === 'up' || name === 'left') menuIndex = (menuIndex + 2) % 3;
    if (name === 'down' || name === 'right') menuIndex = (menuIndex + 1) % 3;
    renderMenu();
  } else if (mode === 'snake') changeDirection(name);
  else if (mode === 'home') setMode('menu');
}

function handleKeypad(key) {
  if (mode === 'sms') pressSmsKey(key);
  else if (mode === 'snake') {
    const directions = { '2': 'up', '4': 'left', '6': 'right', '8': 'down' };
    if (directions[key]) changeDirection(directions[key]);
    else if (key === '5') selectAction();
  } else if (mode === 'ringtone') {
    if (key === '5' || key === '0') selectAction();
  } else if (mode === 'menu') {
    if (['1', '2', '3'].includes(key)) setMode(menuModes[Number(key) - 1]);
  } else if (['1', '2', '3'].includes(key)) setMode(menuModes[Number(key) - 1]);
}

document.addEventListener('click', event => {
  const modeButton = event.target.closest('[data-mode]');
  if (modeButton) {
    setMode(modeButton.dataset.mode);
    return;
  }
  const directionButton = event.target.closest('[data-direction]');
  if (directionButton) {
    handleDirection(directionButton.dataset.direction);
    return;
  }
  const actionButton = event.target.closest('[data-action]');
  if (actionButton) {
    if (actionButton.dataset.action === 'select') selectAction();
    else if (actionButton.dataset.action === 'back') {
      if (mode === 'home') setMode('sms');
      else backAction();
    }
    else setMode('home');
    return;
  }
  const keyButton = event.target.closest('[data-key]');
  if (keyButton) handleKeypad(keyButton.dataset.key);
  if (event.target.closest('.wordmark')) {
    event.preventDefault();
    setMode('home');
  }
});

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    event.preventDefault();
    backAction();
    return;
  }
  if (event.target instanceof HTMLTextAreaElement) {
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      sendSms();
    }
    return;
  }
  if ((event.key === 'Enter' || event.key === ' ') &&
      event.target instanceof HTMLElement &&
      event.target.closest('button, a')) return;
  const arrows = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  if (arrows[event.key]) {
    event.preventDefault();
    handleDirection(arrows[event.key]);
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    selectAction();
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    backAction();
  } else if (keyMap[event.key] !== undefined) {
    handleKeypad(event.key);
  }
});

setInterval(() => {
  if (mode === 'home') renderHome();
}, 15000);
render();
