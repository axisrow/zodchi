const screen = document.getElementById('screen-main');
const leftLabel = document.getElementById('soft-left-label');
const rightLabel = document.getElementById('soft-right-label');
const timeLabel = document.getElementById('status-time');
const featureCards = [...document.querySelectorAll('.feature-card')];

const modes = ['snake', 'sms', 'ringtone'];
let mode = 'home';
let menuIndex = 0;

function readStorage(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}
function writeStorage(key, value) {
  try { localStorage.setItem(key, value); } catch { /* Private browsing may disable storage. */ }
}
function clockText() {
  return new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
}
function updateClock() { timeLabel.textContent = clockText(); }
updateClock();
setInterval(updateClock, 30000);

const snake = {
  cols: 20, rows: 10, body: [], food: { x: 15, y: 5 },
  direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 },
  turnLocked: false, score: 0, best: Number(readStorage('nokia3310-snake-best', '0')) || 0,
  status: 'ready', timer: null
};

function resetSnake() {
  clearTimeout(snake.timer);
  snake.body = [{ x: 6, y: 5 }, { x: 5, y: 5 }, { x: 4, y: 5 }];
  snake.food = { x: 15, y: 5 };
  snake.direction = { x: 1, y: 0 };
  snake.nextDirection = { x: 1, y: 0 };
  snake.turnLocked = false;
  snake.score = 0;
  snake.status = 'ready';
}
resetSnake();

function placeFood() {
  const empty = [];
  for (let y = 0; y < snake.rows; y++) {
    for (let x = 0; x < snake.cols; x++) {
      if (!snake.body.some(segment => segment.x === x && segment.y === y)) empty.push({ x, y });
    }
  }
  snake.food = empty[Math.floor(Math.random() * empty.length)] || null;
}

function drawSnake() {
  const canvas = document.getElementById('snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b7c994';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(45, 70, 42, .15)';
  for (let y = 0; y < snake.rows; y++) {
    for (let x = 0; x < snake.cols; x++) ctx.fillRect(x * 10 + 5, y * 10 + 5, 1, 1);
  }
  if (snake.food) {
    const x = snake.food.x * 10, y = snake.food.y * 10;
    ctx.fillStyle = '#30482f';
    ctx.fillRect(x + 2, y + 2, 6, 6);
    ctx.fillRect(x + 4, y, 2, 2);
    ctx.fillRect(x + 4, y + 8, 2, 1);
  }
  snake.body.forEach((segment, index) => {
    const x = segment.x * 10, y = segment.y * 10;
    ctx.fillStyle = index === 0 ? '#263c2b' : '#3b5636';
    ctx.fillRect(x + 1, y + 1, 8, 8);
    if (index === 0) {
      ctx.fillStyle = '#b7c994';
      const eyeX = snake.direction.x < 0 ? x + 2 : x + 6;
      ctx.fillRect(eyeX, y + 3, 1, 1);
      ctx.fillRect(eyeX, y + 6, 1, 1);
    }
  });
}

function snakeTick() {
  if (snake.status !== 'playing' || mode !== 'snake') return;
  snake.direction = snake.nextDirection;
  snake.turnLocked = false;
  const head = { x: snake.body[0].x + snake.direction.x, y: snake.body[0].y + snake.direction.y };
  const ate = snake.food && head.x === snake.food.x && head.y === snake.food.y;
  const bodyToCheck = ate ? snake.body : snake.body.slice(0, -1);
  const hit = head.x < 0 || head.x >= snake.cols || head.y < 0 || head.y >= snake.rows ||
    bodyToCheck.some(segment => segment.x === head.x && segment.y === head.y);
  if (hit) {
    snake.status = 'over';
    render();
    return;
  }
  snake.body.unshift(head);
  if (ate) {
    snake.score++;
    if (snake.score > snake.best) {
      snake.best = snake.score;
      writeStorage('nokia3310-snake-best', String(snake.best));
    }
    placeFood();
    if (!snake.food) {
      snake.status = 'over';
      render();
      return;
    }
  } else {
    snake.body.pop();
  }
  const scoreLabel = document.getElementById('snake-score-value');
  const bestLabel = document.getElementById('snake-best-value');
  if (scoreLabel) scoreLabel.textContent = String(snake.score).padStart(2, '0');
  if (bestLabel) bestLabel.textContent = String(snake.best).padStart(2, '0');
  drawSnake();
  snake.timer = setTimeout(snakeTick, Math.max(90, 185 - snake.score * 5));
}

function toggleSnake() {
  if (snake.status === 'playing') {
    clearTimeout(snake.timer);
    snake.status = 'paused';
    render();
    return;
  }
  if (snake.status === 'over') resetSnake();
  snake.status = 'playing';
  render();
  snake.timer = setTimeout(snakeTick, 185);
}

function snakeDirection(x, y) {
  if (snake.status !== 'playing' || snake.turnLocked) return;
  if (x === -snake.direction.x && y === -snake.direction.y) return;
  snake.nextDirection = { x, y };
  snake.turnLocked = true;
}

const draft = (() => {
  try {
    const saved = JSON.parse(readStorage('nokia3310-sms-draft', '{}'));
    return saved && typeof saved === 'object' ? saved : {};
  } catch { return {}; }
})();
const sms = {
  to: typeof draft.to === 'string' ? draft.to.slice(0, 20) : '',
  text: typeof draft.text === 'string' ? draft.text.slice(0, 160) : '',
  language: draft.language === 'EN' ? 'EN' : 'RU',
  field: 'text', lastKey: '', lastIndex: 0, lastAt: 0, lastStart: -1,
  noticeTimer: null
};
const letters = {
  RU: { '1': '.,?!', '2': 'АБВГ', '3': 'ДЕЁЖЗ', '4': 'ИЙКЛ', '5': 'МНОП', '6': 'РСТУ', '7': 'ФХЦЧ', '8': 'ШЩЪЫ', '9': 'ЬЭЮЯ' },
  EN: { '1': '.,?!', '2': 'ABC', '3': 'DEF', '4': 'GHI', '5': 'JKL', '6': 'MNO', '7': 'PQRS', '8': 'TUV', '9': 'WXYZ' }
};

function saveDraft() { writeStorage('nokia3310-sms-draft', JSON.stringify({ to: sms.to, text: sms.text, language: sms.language })); }
function clearMultiTap() { sms.lastKey = ''; sms.lastAt = 0; sms.lastStart = -1; }
function updateSmsCounter() {
  const counter = document.getElementById('sms-count');
  if (counter) counter.textContent = `${String(sms.text.length).padStart(3, '0')}/160`;
}
function showSmsNotice(message) {
  if (mode !== 'sms') return;
  clearTimeout(sms.noticeTimer);
  document.querySelector('.sms-notice')?.remove();
  const notice = document.createElement('div');
  notice.className = 'sms-notice';
  notice.textContent = message;
  screen.appendChild(notice);
  sms.noticeTimer = setTimeout(() => notice.remove(), 1800);
}
function syncSmsText() {
  const textarea = document.getElementById('sms-text');
  if (!textarea) return;
  sms.text = textarea.value;
  saveDraft();
  updateSmsCounter();
  rightLabel.textContent = sms.text || sms.to ? 'СТЕРЕТЬ' : 'НАЗАД';
}
function smsInsert(key) {
  const recipient = document.getElementById('sms-recipient');
  const textarea = document.getElementById('sms-text');
  if (!recipient || !textarea) return;
  if (key === '#') {
    sms.language = sms.language === 'RU' ? 'EN' : 'RU';
    document.getElementById('sms-lang').textContent = sms.language;
    saveDraft();
    clearMultiTap();
    return;
  }
  if (key === '*') { smsBackspace(); return; }
  if (sms.field === 'to') {
    if (/^[0-9]$/.test(key) && recipient.value.length < 20) {
      recipient.setRangeText(key, recipient.selectionStart, recipient.selectionEnd, 'end');
    }
    sms.to = recipient.value;
    saveDraft();
    rightLabel.textContent = 'СТЕРЕТЬ';
    clearMultiTap();
    return;
  }
  const group = key === '0' ? ' ' : letters[sms.language][key];
  if (!group) return;
  const now = Date.now();
  const start = textarea.selectionStart;
  const end = textarea.selectionEnd;
  const cycle = key !== '0' && key === sms.lastKey && now - sms.lastAt < 950 &&
    start === end && start === sms.lastStart + 1;
  if (cycle) {
    sms.lastIndex = (sms.lastIndex + 1) % group.length;
    textarea.setRangeText(group[sms.lastIndex], sms.lastStart, sms.lastStart + 1, 'end');
  } else {
    if (textarea.value.length - (end - start) >= 160) { showSmsNotice('ЛИМИТ: 160 СИМВОЛОВ'); return; }
    sms.lastIndex = 0;
    sms.lastStart = start;
    textarea.setRangeText(group[0], start, end, 'end');
  }
  sms.lastKey = key;
  sms.lastAt = now;
  syncSmsText();
}
function smsBackspace() {
  if (sms.field === 'to' && !sms.to && sms.text) {
    sms.field = 'text';
    const textarea = document.getElementById('sms-text');
    textarea.setSelectionRange(textarea.value.length, textarea.value.length);
  } else if (sms.field === 'text' && !sms.text && sms.to) {
    sms.field = 'to';
    const recipient = document.getElementById('sms-recipient');
    recipient.setSelectionRange(recipient.value.length, recipient.value.length);
  }
  const input = document.getElementById(sms.field === 'to' ? 'sms-recipient' : 'sms-text');
  if (!input) return;
  const start = input.selectionStart, end = input.selectionEnd;
  if (start !== end) input.setRangeText('', start, end, 'end');
  else if (start > 0) input.setRangeText('', start - 1, start, 'end');
  if (sms.field === 'to') { sms.to = input.value; saveDraft(); }
  else syncSmsText();
  clearMultiTap();
  rightLabel.textContent = sms.text || sms.to ? 'СТЕРЕТЬ' : 'НАЗАД';
}
function sendSms() {
  if (!sms.to) { sms.field = 'to'; showSmsNotice('СНАЧАЛА УКАЖИТЕ НОМЕР'); return; }
  if (!sms.text.trim()) { sms.field = 'text'; showSmsNotice('НАПИШИТЕ СООБЩЕНИЕ'); return; }
  sms.to = '';
  sms.text = '';
  sms.field = 'text';
  clearMultiTap();
  saveDraft();
  render();
  showSmsNotice('ДЕМО: SMS ОТПРАВЛЕНО');
}

const melody = [
  ['E5', 659.25, 1], ['D5', 587.33, 1], ['F#4', 369.99, 2], ['G#4', 415.30, 2],
  ['C#5', 554.37, 1], ['B4', 493.88, 1], ['D4', 293.66, 2], ['E4', 329.63, 2],
  ['B4', 493.88, 1], ['A4', 440.00, 1], ['C#4', 277.18, 2], ['E4', 329.63, 2],
  ['A4', 440.00, 3]
];
const ring = { playing: false, index: 0, active: -1, timer: null, frame: null, context: null, gain: null, noteStarted: 0, noteDuration: 0 };

function playNote(frequency, duration) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!ring.context) ring.context = new Audio();
    if (ring.context.state === 'suspended') ring.context.resume();
    const now = ring.context.currentTime;
    const oscillator = ring.context.createOscillator();
    const gain = ring.context.createGain();
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(.001, now);
    gain.gain.exponentialRampToValueAtTime(.07, now + .018);
    gain.gain.setValueAtTime(.07, now + Math.max(.02, duration / 1000 - .055));
    gain.gain.exponentialRampToValueAtTime(.001, now + duration / 1000 - .01);
    oscillator.connect(gain);
    gain.connect(ring.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration / 1000);
    ring.gain = gain;
  } catch { /* The visualizer remains usable when audio is unavailable. */ }
}
function updateRingLabels() {
  const note = document.getElementById('ring-note');
  const state = document.getElementById('ring-state');
  if (state) state.textContent = ring.playing ? 'ЗВУЧИТ' : 'НАЖМИТЕ 5 ИЛИ PLAY';
  if (note) note.textContent = ring.active < 0 ? '♪ 13 НОТ · ПОВТОР' : `♪ ${melody[ring.active][0]} · ${String(ring.active + 1).padStart(2, '0')}/13`;
  leftLabel.textContent = ring.playing ? 'СТОП' : 'ИГРАТЬ';
}
function ringStep() {
  if (!ring.playing || mode !== 'ringtone') return;
  ring.active = ring.index;
  const [, frequency, beats] = melody[ring.index];
  ring.noteStarted = performance.now();
  ring.noteDuration = beats * 175;
  ring.index = (ring.index + 1) % melody.length;
  playNote(frequency, ring.noteDuration * .91);
  updateRingLabels();
  ring.timer = setTimeout(ringStep, ring.noteDuration);
}
function stopRing() {
  clearTimeout(ring.timer);
  cancelAnimationFrame(ring.frame);
  if (ring.gain && ring.context) {
    try {
      ring.gain.gain.cancelScheduledValues(ring.context.currentTime);
      ring.gain.gain.setValueAtTime(0, ring.context.currentTime);
    } catch { /* Audio may already have ended. */ }
  }
  ring.playing = false;
  ring.index = 0;
  ring.active = -1;
  ring.frame = null;
}
function toggleRing() {
  if (ring.playing) { stopRing(); render(); return; }
  ring.playing = true;
  ring.index = 0;
  render();
  ringStep();
}
function drawRing() {
  const canvas = document.getElementById('ring-canvas');
  if (!canvas || mode !== 'ringtone') return;
  const ctx = canvas.getContext('2d');
  const now = performance.now();
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(40, 59, 40, .18)';
  ctx.fillRect(0, 65, 220, 1);
  for (let i = 0; i < 22; i++) {
    const wave = Math.abs(Math.sin(i * .83 + now * .009 + ring.active * .9));
    const swell = Math.abs(Math.sin(i * .39 - now * .004));
    const height = ring.playing ? 8 + Math.round((wave * .7 + swell * .3) * 48) : 5 + (i * 7 % 4) * 2;
    ctx.fillStyle = '#30482f';
    for (let y = 63; y > 63 - height; y -= 5) ctx.fillRect(i * 10 + 1, y - 3, 6, 3);
  }
  const progress = document.querySelector('.ring-progress span');
  if (progress) {
    const part = ring.playing ? Math.min(1, (now - ring.noteStarted) / ring.noteDuration) : 0;
    progress.style.width = ring.playing ? `${((ring.active + part) / melody.length) * 100}%` : '0%';
  }
  if (ring.playing) ring.frame = requestAnimationFrame(drawRing);
}

function renderHome() {
  const date = new Date().toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'short' });
  screen.innerHTML = `<div class="home-view"><div class="home-wordmark">NOKIA</div><div class="home-tagline">Connecting people</div><div class="home-line"><span></span></div><div class="home-date">${date}</div></div>`;
}
function renderMenu() {
  screen.innerHTML = `<div class="menu-view"><div class="screen-heading"><span>МЕНЮ</span><small>1–3</small></div>${[
    'Змейка', 'Сообщения', 'Рингтон'
  ].map((title, index) => `<div class="menu-item ${index === menuIndex ? 'is-selected' : ''}" data-index="${index}"><span class="menu-number">${index + 1}</span><span>${title}</span></div>`).join('')}<div class="menu-hint">▲ ▼ ВЫБРАТЬ</div></div>`;
}
function renderSnake() {
  const overlays = {
    ready: ['ЗМЕЙКА', '5 — НАЧАТЬ'],
    paused: ['ПАУЗА', '5 — ПРОДОЛЖИТЬ'],
    over: ['ИГРА ОКОНЧЕНА', '5 — ЕЩЁ РАЗ']
  };
  const overlay = overlays[snake.status];
  screen.innerHTML = `<div class="snake-view"><div class="snake-score"><span>СЧЁТ <b id="snake-score-value">${String(snake.score).padStart(2, '0')}</b></span><span>РЕКОРД <b id="snake-best-value">${String(snake.best).padStart(2, '0')}</b></span></div><div class="snake-board-wrap"><canvas id="snake-canvas" width="200" height="100" aria-label="Игровое поле Змейки"></canvas>${overlay ? `<div class="snake-overlay"><strong>${overlay[0]}</strong><small>${overlay[1]}</small></div>` : ''}</div><div class="snake-help">2 4 6 8 — ХОД · 5 — ПАУЗА</div></div>`;
  drawSnake();
}
function renderSms() {
  screen.innerHTML = `<div class="sms-view"><div class="sms-meta"><span>НОВОЕ SMS</span><span id="sms-lang">${sms.language}</span></div><label class="sms-recipient">КОМУ:<input id="sms-recipient" type="tel" inputmode="tel" maxlength="20" autocomplete="off" placeholder="+7 999..."></label><textarea class="sms-text" id="sms-text" maxlength="160" aria-label="Текст SMS" placeholder="Ваше сообщение..."></textarea><div class="sms-foot"><span>1–9 БУКВЫ · # ЯЗЫК</span><span id="sms-count">000/160</span></div></div>`;
  const recipient = document.getElementById('sms-recipient');
  const textarea = document.getElementById('sms-text');
  recipient.value = sms.to;
  textarea.value = sms.text;
  updateSmsCounter();
  recipient.addEventListener('focus', () => { sms.field = 'to'; clearMultiTap(); });
  textarea.addEventListener('focus', () => { sms.field = 'text'; clearMultiTap(); });
  recipient.addEventListener('input', () => {
    sms.to = recipient.value.slice(0, 20);
    saveDraft();
    rightLabel.textContent = sms.text || sms.to ? 'СТЕРЕТЬ' : 'НАЗАД';
  });
  textarea.addEventListener('input', () => { clearMultiTap(); syncSmsText(); });
}
function renderRing() {
  cancelAnimationFrame(ring.frame);
  ring.frame = null;
  screen.innerHTML = `<div class="ring-view"><div class="ring-title">РИНГТОН / 01</div><div class="ring-name">Grande Valse</div><div class="ring-sub" id="ring-state">НАЖМИТЕ 5 ИЛИ PLAY</div><canvas class="ring-visual" id="ring-canvas" width="220" height="68" aria-label="Визуализатор мелодии"></canvas><div class="ring-progress"><span></span></div><div class="ring-note" id="ring-note">♪ 13 НОТ · ПОВТОР</div></div>`;
  updateRingLabels();
  drawRing();
}
function render() {
  featureCards.forEach(card => card.classList.toggle('is-active', card.dataset.mode === mode));
  if (mode === 'home') { leftLabel.textContent = 'МЕНЮ'; rightLabel.textContent = ''; renderHome(); }
  if (mode === 'menu') { leftLabel.textContent = 'ВЫБРАТЬ'; rightLabel.textContent = 'НАЗАД'; renderMenu(); }
  if (mode === 'snake') {
    leftLabel.textContent = { ready: 'СТАРТ', playing: 'ПАУЗА', paused: 'ПРОД.', over: 'ЗАНОВО' }[snake.status];
    rightLabel.textContent = 'НАЗАД';
    renderSnake();
  }
  if (mode === 'sms') {
    leftLabel.textContent = 'ОТПР.';
    rightLabel.textContent = sms.text || sms.to ? 'СТЕРЕТЬ' : 'НАЗАД';
    renderSms();
  }
  if (mode === 'ringtone') { rightLabel.textContent = 'НАЗАД'; renderRing(); }
}

function setMode(next) {
  if (mode === 'ringtone' && next !== 'ringtone') stopRing();
  if (mode === 'snake' && next !== 'snake' && snake.status === 'playing') {
    clearTimeout(snake.timer);
    snake.status = 'paused';
  }
  clearTimeout(sms.noticeTimer);
  if (next === 'sms' && mode !== 'sms') sms.field = 'text';
  mode = next;
  render();
}
function handleKey(key) {
  if (key === 'end') { setMode('home'); return; }
  if (mode === 'home') {
    if (['soft-left', 'select', 'call', 'up', 'down'].includes(key)) setMode('menu');
    else if (/^[1-3]$/.test(key)) setMode(modes[Number(key) - 1]);
    return;
  }
  if (mode === 'menu') {
    if (key === 'up' || key === 'down') { menuIndex = (menuIndex + (key === 'up' ? 2 : 1)) % 3; render(); }
    else if (['soft-left', 'select', 'call'].includes(key)) setMode(modes[menuIndex]);
    else if (key === 'soft-right') setMode('home');
    else if (/^[1-3]$/.test(key)) setMode(modes[Number(key) - 1]);
    return;
  }
  if (mode === 'snake') {
    if (key === 'soft-right') setMode('menu');
    else if (['soft-left', 'select', 'call', '5'].includes(key)) toggleSnake();
    else if (key === 'up' || key === '2') snakeDirection(0, -1);
    else if (key === 'down' || key === '8') snakeDirection(0, 1);
    else if (key === '4' || key === 'left') snakeDirection(-1, 0);
    else if (key === '6' || key === 'right') snakeDirection(1, 0);
    return;
  }
  if (mode === 'sms') {
    if (key === 'soft-left' || key === 'select' || key === 'call') sendSms();
    else if (key === 'soft-right') {
      if (sms.text || sms.to) smsBackspace(); else setMode('menu');
    } else if (key === 'up') document.getElementById('sms-recipient')?.focus();
    else if (key === 'down') document.getElementById('sms-text')?.focus();
    else if (/^[0-9*#]$/.test(key)) smsInsert(key);
    return;
  }
  if (mode === 'ringtone') {
    if (key === 'soft-right') setMode('menu');
    else if (['soft-left', 'select', 'call', '5'].includes(key)) toggleRing();
  }
}

document.querySelectorAll('.phone [data-key]').forEach(button => {
  button.addEventListener('click', () => handleKey(button.dataset.key));
});
featureCards.forEach(card => card.addEventListener('click', () => setMode(card.dataset.mode)));
screen.addEventListener('click', event => {
  if (mode === 'home') setMode('menu');
  else if (mode === 'menu') {
    const item = event.target.closest('.menu-item');
    if (item) setMode(modes[Number(item.dataset.index)]);
  } else if (mode === 'snake' && event.target.closest('.snake-board-wrap')) toggleSnake();
  else if (mode === 'ringtone' && event.target.closest('.ring-visual')) toggleRing();
});

document.addEventListener('keydown', event => {
  const editing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
  if (editing) {
    if (event.key === 'Escape') { event.preventDefault(); setMode('menu'); }
    else if (event.key === 'Enter' && event.target instanceof HTMLInputElement) {
      event.preventDefault(); document.getElementById('sms-text')?.focus();
    }
    return;
  }
  const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'select', Escape: 'soft-right', Backspace: 'soft-right' };
  const key = keys[event.key] || (/^[0-9*#]$/.test(event.key) ? event.key : null);
  if (!key) return;
  event.preventDefault();
  handleKey(key);
  const button = [...document.querySelectorAll('.phone [data-key]')].find(item => item.dataset.key === key);
  if (button) {
    button.classList.add('is-pressed');
    setTimeout(() => button.classList.remove('is-pressed'), 110);
  }
});

render();
