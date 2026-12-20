const screen = document.querySelector('#screen-view');
const clock = document.querySelector('#screen-clock');
const status = document.querySelector('#screen-status');
const hint = document.querySelector('#hint');
const tabs = [...document.querySelectorAll('.mode-tab')];
const softLeft = document.querySelector('#left-soft');
const softRight = document.querySelector('#right-soft');
const softLeftLabel = document.querySelector('#soft-left');
const softRightLabel = document.querySelector('#soft-right');
let mode = 'snake';
let snake = [], food = {x: 10, y: 5}, direction = {x: 1, y: 0}, nextDirection = {x: 1, y: 0};
let score = 0, gameTimer = null, gameStarted = false, gameOver = false;
let message = '', sent = [], t9Key = '', t9Index = 0, t9Timer = null;
let audioContext = null, ringing = false, ringTimer = null;

const hints = {
  snake: 'Управляйте стрелками или кнопками на телефоне. Соберите как можно больше точек.',
  sms: 'Составьте сообщение: используйте клавиатуру телефона или печатайте на компьютере.',
  ringtone: 'Нажмите на экран или центральную кнопку, чтобы услышать знакомую мелодию.'
};

function setClock() {
  const now = new Date();
  clock.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}
setClock();
setInterval(setClock, 15000);

function chooseMode(next) {
  if (mode === 'snake' && next !== 'snake' && gameTimer) {
    clearInterval(gameTimer); gameTimer = null; gameStarted = false;
  }
  if (mode === 'ringtone' && ringing) stopRingtone();
  mode = next;
  tabs.forEach(tab => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
  });
  hint.textContent = hints[mode];
  status.textContent = mode === 'snake' ? 'Игра' : mode === 'sms' ? 'Сообщения' : 'Профили';
  render();
}
tabs.forEach(tab => tab.addEventListener('click', () => chooseMode(tab.dataset.mode)));

function render() {
  screen.innerHTML = '';
  softLeft.onclick = null;
  softRight.onclick = null;
  if (mode === 'snake') renderSnake();
  if (mode === 'sms') renderSms();
  if (mode === 'ringtone') renderRingtone();
}

function newGame() {
  snake = [{x: 4, y: 5}, {x: 3, y: 5}, {x: 2, y: 5}];
  food = {x: 13, y: 5};
  direction = {x: 1, y: 0};
  nextDirection = {x: 1, y: 0};
  score = 0; gameOver = false; gameStarted = true;
  if (gameTimer) clearInterval(gameTimer);
  gameTimer = setInterval(tick, 155);
  render();
}
function drawGame(canvas) {
  const ctx = canvas.getContext('2d');
  const cell = 6, cols = 20, rows = 15;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#294637';
  ctx.fillRect(food.x * cell + 1, food.y * cell + 1, 4, 4);
  snake.forEach((part, i) => {
    ctx.fillStyle = i ? '#355b43' : '#203e2e';
    ctx.fillRect(part.x * cell, part.y * cell, cell - 1, cell - 1);
  });
  ctx.fillStyle = '#34513c';
  ctx.fillRect(0, 0, cols * cell, 1);
  ctx.fillRect(0, 0, 1, rows * cell);
  ctx.fillRect(0, rows * cell - 1, cols * cell, 1);
  ctx.fillRect(cols * cell - 1, 0, 1, rows * cell);
}
function renderSnake() {
  const info = document.createElement('div');
  info.className = 'snake-info';
  info.innerHTML = `<span>ОЧКИ <b>${score}</b></span><span>${gameOver ? 'ИГРА ОКОНЧЕНА' : 'SNAKE II'}</span>`;
  screen.append(info);
  const canvas = document.createElement('canvas');
  canvas.className = 'game-canvas'; canvas.width = 120; canvas.height = 90;
  screen.append(canvas);
  drawGame(canvas);
  if (!gameStarted || gameOver) {
    const overlay = document.createElement('div');
    overlay.className = 'snake-overlay';
    overlay.innerHTML = `<div><strong>${gameOver ? 'КОНЕЦ ИГРЫ' : 'SNAKE II'}</strong><span>${gameOver ? `Счёт ${score} · нажмите ●` : 'Нажмите ●, чтобы начать'}</span></div>`;
    screen.append(overlay);
  }
  softLeftLabel.textContent = 'Играть'; softRightLabel.textContent = 'Меню';
  softLeft.onclick = newGame;
  softRight.onclick = () => { if (gameTimer) clearInterval(gameTimer); gameStarted = false; gameOver = false; score = 0; render(); };
}
function tick() {
  direction = nextDirection;
  const head = {x: snake[0].x + direction.x, y: snake[0].y + direction.y};
  const hit = head.x < 0 || head.x >= 20 || head.y < 0 || head.y >= 15 || snake.some(p => p.x === head.x && p.y === head.y);
  if (hit) {
    clearInterval(gameTimer); gameTimer = null; gameOver = true; gameStarted = false; render(); return;
  }
  snake.unshift(head);
  if (head.x === food.x && head.y === food.y) {
    score += 10;
    do { food = {x: Math.floor(Math.random() * 18) + 1, y: Math.floor(Math.random() * 13) + 1}; }
    while (snake.some(p => p.x === food.x && p.y === food.y));
  } else snake.pop();
  const canvas = screen.querySelector('canvas');
  if (canvas) drawGame(canvas);
  screen.querySelector('.snake-info b')?.replaceChildren(String(score));
}
function setDirection(x, y) {
  if (mode !== 'snake' || !gameStarted) return;
  if (x + direction.x === 0 && y + direction.y === 0) return;
  nextDirection = {x, y};
}

const letters = {'2':'ABC','3':'DEF','4':'GHI','5':'JKL','6':'MNO','7':'PQRS','8':'TUV','9':'WXYZ','1':'.,!?' };
function addKey(key) {
  if (key === '0') { message += ' '; clearTimeout(t9Timer); t9Key = ''; }
  else if (key === '*') { message = message.slice(0, -1); clearTimeout(t9Timer); t9Key = ''; }
  else if (letters[key]) {
    const chars = letters[key];
    if (t9Key === key && Date.now() - (addKey.last || 0) < 850) {
      t9Index = (t9Index + 1) % chars.length;
      message = message.slice(0, -1) + chars[t9Index].toLowerCase();
    } else {
      t9Key = key; t9Index = 0; message += chars[0].toLowerCase();
    }
    addKey.last = Date.now();
    clearTimeout(t9Timer); t9Timer = setTimeout(() => { t9Key = ''; }, 850);
  } else if (key === '#') { message += '#'; t9Key = ''; }
  render();
}
function renderSms() {
  const box = document.createElement('div'); box.className = 'sms-compose';
  box.innerHTML = `<div class="sms-label">КОМУ: МАМА</div><div class="sms-text"></div><div class="sms-count">${message.length}/160</div><div class="sms-actions"><button type="button" class="send-sms">Отправить</button><button type="button" class="clear-sms">Стереть</button></div>`;
  box.querySelector('.sms-text').textContent = message || (sent.length ? `Последнее: ${sent[sent.length - 1]}` : 'Напишите сообщение…');
  box.querySelector('.send-sms').onclick = sendSms;
  box.querySelector('.clear-sms').onclick = () => { message = ''; render(); };
  screen.append(box);
  softLeftLabel.textContent = 'Отправить'; softRightLabel.textContent = 'Стереть';
  softLeft.onclick = sendSms;
  softRight.onclick = () => { message = message.slice(0, -1); render(); };
}
function sendSms() {
  if (!message.trim()) { showToast('Сначала напишите сообщение'); return; }
  sent.push(message); message = ''; render(); showToast('Сообщение отправлено ✓');
}

function renderRingtone() {
  const box = document.createElement('div'); box.className = `ring-screen${ringing ? ' playing' : ''}`;
  const bars = Array.from({length: 23}, (_, i) => `<i style="--h:${7 + ((i * 13) % 29)}px"></i>`).join('');
  box.innerHTML = `<div class="ring-title">NOKIA TUNE</div><div class="ring-sub">${ringing ? '♪ играет' : 'классический рингтон'}</div><div class="bars" aria-hidden="true">${bars}</div><div class="ring-sub">${ringing ? '● остановить' : '● прослушать'}</div>`;
  box.onclick = toggleRingtone;
  screen.append(box);
  softLeftLabel.textContent = ringing ? 'Стоп' : 'Играть'; softRightLabel.textContent = 'Назад';
  softLeft.onclick = toggleRingtone; softRight.onclick = () => { if (ringing) stopRingtone(); else showToast('Настроение: классика'); };
}
const tune = [[783.99,.18],[698.46,.18],[440,.36],[493.88,.36],[587.33,.18],[523.25,.18],[392,.18],[440,.18],[523.25,.36],[493.88,.18],[392,.18],[440,.65]];
function toggleRingtone() { ringing ? stopRingtone() : playRingtone(); }
function playRingtone() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) { showToast('Звук недоступен в этом браузере'); return; }
  audioContext ||= new AudioCtx();
  audioContext.resume(); ringing = true; render();
  let at = audioContext.currentTime + .06;
  const cycle = () => {
    if (!ringing) return;
    tune.forEach(([frequency, length]) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'square'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, at); gain.gain.exponentialRampToValueAtTime(.045, at + .015); gain.gain.exponentialRampToValueAtTime(.0001, at + length - .015);
      oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(at); oscillator.stop(at + length);
      at += length + .035;
    });
    ringTimer = setTimeout(cycle, 2800);
  };
  cycle();
}
function stopRingtone() { ringing = false; clearTimeout(ringTimer); render(); }
function showToast(text) {
  document.querySelector('.toast')?.remove();
  const toast = document.createElement('div'); toast.className = 'toast'; toast.textContent = text;
  document.querySelector('.phone').append(toast); setTimeout(() => toast.remove(), 2100);
}

document.querySelector('#nav-up').addEventListener('click', () => setDirection(0, -1));
document.querySelector('#nav-down').addEventListener('click', () => setDirection(0, 1));
document.querySelector('#nav-left').addEventListener('click', () => setDirection(-1, 0));
document.querySelector('#nav-right').addEventListener('click', () => setDirection(1, 0));
document.querySelector('#nav-select').addEventListener('click', () => {
  if (mode === 'snake') gameStarted ? null : newGame();
  else if (mode === 'ringtone') toggleRingtone();
  else showToast('Введите текст с клавиатуры');
});
document.querySelector('#left-soft').addEventListener('click', () => {});
document.querySelector('#right-soft').addEventListener('click', () => {});
document.querySelectorAll('.keypad button').forEach(button => button.addEventListener('click', () => {
  if (mode === 'sms') addKey(button.dataset.key);
  else if (mode === 'snake' && button.dataset.key === '5') gameStarted ? null : newGame();
}));
document.addEventListener('keydown', event => {
  if (mode === 'snake') {
    const dirs = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],s:[0,1],a:[-1,0],d:[1,0]};
    if (dirs[event.key]) { event.preventDefault(); setDirection(...dirs[event.key]); }
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!gameStarted) newGame(); }
  } else if (mode === 'sms') {
    if (event.key === 'Backspace') { event.preventDefault(); message = message.slice(0, -1); render(); }
    else if (event.key === 'Enter') { event.preventDefault(); sendSms(); }
    else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) { message += event.key; render(); }
  } else if (mode === 'ringtone' && (event.key === ' ' || event.key === 'Enter')) { event.preventDefault(); toggleRingtone(); }
});
render();
