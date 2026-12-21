const app = document.getElementById('app');

app.innerHTML = `
  <div class="phone" aria-label="Nokia 3310">
    <div class="antenna"></div>
    <div class="brand">NOKIA</div>
    <div class="screen-frame">
      <div class="screen">
        <div class="statusbar">
          <span class="status-left"><span class="signal">▮▮▮</span><span id="status-mode">ГОТОВ</span></span>
          <span><span id="clock">12:00</span> <span class="battery"></span></span>
        </div>
        <div class="screen-content">
          <section class="screen-view active" data-view="home">
            <div class="home-logo">NOKIA 3310<small>CONNECTING PEOPLE</small></div>
            <div class="pixel-art" aria-hidden="true">${'<i></i>'.repeat(64)}</div>
            <p class="hint">ВЫБЕРИТЕ РЕЖИМ<br>СТРЕЛКАМИ ИЛИ КНОПКАМИ НИЖЕ</p>
          </section>
          <section class="screen-view" data-view="snake">
            <div class="view-title"><span>ЗМЕЙКА</span><span id="snake-state">ПАУЗА</span></div>
            <canvas id="snake-canvas" width="160" height="96"></canvas>
            <div class="score"><span>СЧЁТ: <b id="score">0</b></span><span>РЕКОРД: <b id="high-score">0</b></span></div>
            <p class="hint">▲ ◀ ▶ ▼ — ДВИЖЕНИЕ<br>OK — СТАРТ / ПАУЗА</p>
          </section>
          <section class="screen-view" data-view="sms">
            <div class="view-title"><span>НОВОЕ SMS</span><span>01</span></div>
            <div class="sms-meta"><span>КОМУ: МАМА</span><span id="char-count">0/160</span></div>
            <textarea id="message" maxlength="160" placeholder="Введите сообщение..." aria-label="Текст SMS"></textarea>
            <p class="sms-example">СОЗДАЙТЕ СООБЩЕНИЕ И НАЖМИТЕ «ОТПР.»</p>
          </section>
          <section class="screen-view" data-view="tone">
            <div class="view-title"><span>РИГТОН</span><span>♫</span></div>
            <div class="tone-label">КЛАССИЧЕСКИЙ NOKIA</div>
            <canvas id="tone-canvas" width="320" height="90"></canvas>
            <p class="tone-note">МЕЛОДИЯ: ТЕСТОВЫЙ РИНГТОН</p>
            <p class="hint">НАЖМИТЕ PLAY ДЛЯ ПРОСЛУШИВАНИЯ</p>
          </section>
        </div>
        <div class="toast" id="toast"> </div>
        <div class="soft-row"><span id="soft-left">МЕНЮ</span><span id="soft-right">ВЫХОД</span></div>
      </div>
    </div>
    <div class="quick-nav">
      <button class="nav-key active" data-page="home">HOME</button>
      <button class="nav-key" data-page="snake">ЗМЕЙКА</button>
      <button class="nav-key" data-page="sms">SMS</button>
      <button class="nav-key" data-page="tone">♫ ТОН</button>
    </div>
    <div class="controls">
      <div class="dpad" aria-label="Навигация">
        <button data-dir="up" aria-label="Вверх">▲</button>
        <button data-dir="left" aria-label="Влево">◀</button>
        <button data-dir="right" aria-label="Вправо">▶</button>
        <button data-dir="down" aria-label="Вниз">▼</button>
      </div>
      <div class="keypad" aria-label="Клавиатура">
        <button data-key="1">1<small>.,?</small></button>
        <button data-key="2">2<small>ABC</small></button>
        <button data-key="3">3<small>DEF</small></button>
        <button data-key="4">4<small>GHI</small></button>
        <button data-key="5">5<small>JKL</small></button>
        <button data-key="6">6<small>MNO</small></button>
        <button data-key="7">7<small>PQRS</small></button>
        <button data-key="8">8<small>TUV</small></button>
        <button data-key="9">9<small>WXYZ</small></button>
        <button data-key="*">*</button>
        <button data-key="0">0<small>+</small></button>
        <button data-key="#">#</button>
      </div>
      <div class="side-actions">
        <button class="action-key" data-action="ok">OK</button>
        <button class="action-key" data-action="send">ОТПР.</button>
        <button class="action-key" data-action="play">PLAY</button>
      </div>
    </div>
    <p class="legend">RETRO EDITION • PIXEL DISPLAY</p>
  </div>
`;

const views = [...document.querySelectorAll('.screen-view')];
const navButtons = [...document.querySelectorAll('[data-page]')];
const statusMode = document.getElementById('status-mode');
const softLeft = document.getElementById('soft-left');
const softRight = document.getElementById('soft-right');
const toast = document.getElementById('toast');
let currentPage = 'home';
let toastTimer;

const labels = {
  home: ['МЕНЮ', 'ВЫХОД'],
  snake: ['ПАУЗА', 'ВЫХОД'],
  sms: ['ОЧИСТ.', 'ОТПР.'],
  tone: ['PLAY', 'ВЫХОД']
};

function showToast(message) {
  toast.textContent = message;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toast.textContent = ' '; }, 2600);
}

function setPage(page) {
  currentPage = page;
  views.forEach(view => view.classList.toggle('active', view.dataset.view === page));
  navButtons.forEach(button => button.classList.toggle('active', button.dataset.page === page));
  statusMode.textContent = page === 'home' ? 'ГОТОВ' : page.toUpperCase();
  softLeft.textContent = labels[page][0];
  softRight.textContent = labels[page][1];
  if (page === 'snake') drawSnake();
  if (page === 'tone') drawTone();
}

document.querySelectorAll('[data-page]').forEach(button => button.addEventListener('click', () => setPage(button.dataset.page)));

const message = document.getElementById('message');
const charCount = document.getElementById('char-count');
message.addEventListener('input', () => { charCount.textContent = `${message.value.length}/160`; });

const keys = document.querySelectorAll('[data-key]');
keys.forEach(key => key.addEventListener('click', () => {
  if (currentPage !== 'sms') return;
  const value = key.dataset.key;
  const start = message.selectionStart;
  const end = message.selectionEnd;
  message.value = message.value.slice(0, start) + value + message.value.slice(end);
  message.selectionStart = message.selectionEnd = start + value.length;
  message.dispatchEvent(new Event('input'));
  message.focus();
}));

const snakeCanvas = document.getElementById('snake-canvas');
const snakeCtx = snakeCanvas.getContext('2d');
const grid = { width: 20, height: 12, size: 8 };
let snake = [];
let food = { x: 14, y: 5 };
let direction = { x: 1, y: 0 };
let queuedDirection = { x: 1, y: 0 };
let snakeTimer = null;
let snakeRunning = false;
let score = 0;
let highScore = Number(localStorage.getItem('nokia-high-score') || 0);
document.getElementById('high-score').textContent = highScore;

function resetSnake() {
  snake = [{ x: 7, y: 6 }, { x: 6, y: 6 }, { x: 5, y: 6 }];
  direction = { x: 1, y: 0 };
  queuedDirection = { x: 1, y: 0 };
  food = { x: 14, y: 5 };
  score = 0;
  document.getElementById('score').textContent = score;
  document.getElementById('snake-state').textContent = 'ПАУЗА';
  drawSnake();
}

function drawSnake() {
  snakeCtx.fillStyle = '#d7e8a7';
  snakeCtx.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);
  snakeCtx.strokeStyle = 'rgba(49,91,59,.16)';
  for (let x = 0; x <= grid.width; x++) { snakeCtx.beginPath(); snakeCtx.moveTo(x * grid.size, 0); snakeCtx.lineTo(x * grid.size, snakeCanvas.height); snakeCtx.stroke(); }
  for (let y = 0; y <= grid.height; y++) { snakeCtx.beginPath(); snakeCtx.moveTo(0, y * grid.size); snakeCtx.lineTo(snakeCanvas.width, y * grid.size); snakeCtx.stroke(); }
  snakeCtx.fillStyle = '#315b3b';
  snakeCtx.fillRect(food.x * grid.size + 1, food.y * grid.size + 1, grid.size - 2, grid.size - 2);
  snake.forEach((part, index) => {
    snakeCtx.fillStyle = index === 0 ? '#173c2b' : '#315b3b';
    snakeCtx.fillRect(part.x * grid.size, part.y * grid.size, grid.size - 1, grid.size - 1);
  });
}

function placeFood() {
  do { food = { x: Math.floor(Math.random() * grid.width), y: Math.floor(Math.random() * grid.height) }; }
  while (snake.some(part => part.x === food.x && part.y === food.y));
}

function endSnake() {
  clearInterval(snakeTimer);
  snakeTimer = null;
  snakeRunning = false;
  document.getElementById('snake-state').textContent = 'ИГРА ОКОНЧЕНА';
  showToast('ИГРА ОКОНЧЕНА • OK — СНОВА');
}

function snakeStep() {
  direction = queuedDirection;
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  const hitWall = head.x < 0 || head.x >= grid.width || head.y < 0 || head.y >= grid.height;
  const hitSelf = snake.some(part => part.x === head.x && part.y === head.y);
  if (hitWall || hitSelf) { endSnake(); return; }
  snake.unshift(head);
  if (head.x === food.x && head.y === food.y) {
    score += 10;
    document.getElementById('score').textContent = score;
    if (score > highScore) { highScore = score; localStorage.setItem('nokia-high-score', highScore); document.getElementById('high-score').textContent = highScore; }
    placeFood();
  } else snake.pop();
  drawSnake();
}

function setDirection(name) {
  const dirs = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const next = dirs[name];
  if (!next || next.x === -direction.x && next.y === -direction.y) return;
  queuedDirection = next;
}

function toggleSnake() {
  if (currentPage !== 'snake') { setPage('snake'); return; }
  if (snakeRunning) {
    clearInterval(snakeTimer);
    snakeTimer = null;
    snakeRunning = false;
    document.getElementById('snake-state').textContent = 'ПАУЗА';
  } else {
    snakeRunning = true;
    document.getElementById('snake-state').textContent = 'ИГРАЕТ';
    snakeTimer = setInterval(snakeStep, 155);
  }
}

function resetAndStartSnake() {
  resetSnake();
  snakeRunning = true;
  document.getElementById('snake-state').textContent = 'ИГРАЕТ';
  clearInterval(snakeTimer);
  snakeTimer = setInterval(snakeStep, 155);
}

document.querySelectorAll('[data-dir]').forEach(button => button.addEventListener('click', () => setDirection(button.dataset.dir)));

const toneCanvas = document.getElementById('tone-canvas');
const toneCtx = toneCanvas.getContext('2d');
let tonePlaying = false;
let toneFrame = 0;
let audioContext = null;
let toneTimer = null;

function drawTone() {
  const width = toneCanvas.width;
  const height = toneCanvas.height;
  toneCtx.fillStyle = '#d7e8a7';
  toneCtx.fillRect(0, 0, width, height);
  toneCtx.strokeStyle = 'rgba(49,91,59,.2)';
  for (let y = 10; y < height; y += 14) { toneCtx.beginPath(); toneCtx.moveTo(0, y); toneCtx.lineTo(width, y); toneCtx.stroke(); }
  toneCtx.strokeStyle = '#315b3b';
  toneCtx.lineWidth = 2;
  toneCtx.beginPath();
  for (let x = 0; x < width; x += 2) {
    const wave = Math.sin(x * .12 + toneFrame * .08) * (tonePlaying ? 19 : 6) + Math.sin(x * .035) * 5;
    const y = height / 2 + wave;
    if (x === 0) toneCtx.moveTo(x, y); else toneCtx.lineTo(x, y);
  }
  toneCtx.stroke();
  toneCtx.fillStyle = '#173c2b';
  toneCtx.font = 'bold 9px Courier New';
  toneCtx.fillText(tonePlaying ? '♪  PLAYING  ♪' : 'READY  ▸', 9, 14);
  if (tonePlaying) { toneFrame++; requestAnimationFrame(drawTone); }
}

function playTone() {
  if (tonePlaying) return;
  tonePlaying = true;
  drawTone();
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) { showToast('ВИЗУАЛИЗАТОР ЗАПУЩЕН'); setTimeout(() => { tonePlaying = false; drawTone(); }, 2800); return; }
  audioContext = audioContext || new AudioCtx();
  audioContext.resume();
  const notes = [659, 784, 523, 587, 659, 784, 523, 587, 659, 784, 659, 587, 523, 440];
  const start = audioContext.currentTime + .04;
  notes.forEach((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'square';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001, start + index * .19);
    gain.gain.exponentialRampToValueAtTime(.12, start + index * .19 + .015);
    gain.gain.exponentialRampToValueAtTime(.0001, start + index * .19 + .17);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start(start + index * .19);
    oscillator.stop(start + index * .19 + .18);
  });
  clearTimeout(toneTimer);
  toneTimer = setTimeout(() => { tonePlaying = false; drawTone(); }, notes.length * 190 + 250);
}

function sendMessage() {
  if (currentPage !== 'sms') { setPage('sms'); return; }
  if (!message.value.trim()) { showToast('НАПИШИТЕ СООБЩЕНИЕ'); message.focus(); return; }
  showToast('SMS СОХРАНЕНО В ЧЕРНОВИКАХ');
}

document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => {
  const action = button.dataset.action;
  if (action === 'ok') { if (currentPage === 'snake') toggleSnake(); else if (currentPage === 'tone') playTone(); else setPage('snake'); }
  if (action === 'send') sendMessage();
  if (action === 'play') { if (currentPage !== 'tone') setPage('tone'); else playTone(); }
}));

document.addEventListener('keydown', event => {
  const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  if (map[event.key]) { event.preventDefault(); setDirection(map[event.key]); if (currentPage === 'snake' && !snakeRunning) toggleSnake(); }
  if (event.key === 'Enter') { event.preventDefault(); if (currentPage === 'snake') toggleSnake(); else if (currentPage === 'tone') playTone(); }
});

document.getElementById('clock').textContent = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
setInterval(() => { document.getElementById('clock').textContent = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); }, 30000);
resetSnake();
drawTone();
