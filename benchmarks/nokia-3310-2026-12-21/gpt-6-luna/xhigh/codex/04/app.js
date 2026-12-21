const app = document.querySelector('#app');

app.innerHTML = `
  <div class="scene">
    <header class="masthead">
      <div class="brand-mark"><span class="pixel-mark" aria-hidden="true"></span><span>Музей карманной классики</span></div>
      <div class="masthead-note">серия 3310 <span>·</span> выпуск 2000</div>
    </header>
    <section class="intro" aria-labelledby="page-title">
      <p class="eyebrow">Возвращение в 2000-й</p>
      <h1 id="page-title">Маленький телефон. Большие воспоминания.</h1>
      <p>Поиграйте в «Змейку», наберите сообщение или включите мелодию, которую узнают с первых нот.</p>
    </section>
    <nav class="mode-nav" aria-label="Режим телефона">
      <button class="active" type="button" data-mode="home"><span class="nav-index">01</span>Меню</button>
      <button type="button" data-mode="snake"><span class="nav-index">02</span>Змейка</button>
      <button type="button" data-mode="sms"><span class="nav-index">03</span>SMS</button>
      <button type="button" data-mode="tone"><span class="nav-index">04</span>Рингтон</button>
    </nav>
    <div class="layout">
      <aside class="side-column" aria-label="О телефоне">
        <section class="side-card">
          <p class="side-kicker">01 / знакомство</p>
          <h2>Одна кнопка — одно действие</h2>
          <p>Управляйте телефоном с экрана или настоящими на вид клавишами. Всё уже внутри.</p>
        </section>
        <section class="side-card">
          <p class="side-kicker">02 / дисплей</p>
          <h2>Монохромный. Пиксельный. Свой.</h2>
          <p>Мягкий зелёный LCD и крупная графика — почти как на вашем первом телефоне.</p>
        </section>
      </aside>

      <div class="phone-wrap">
        <section class="phone" aria-label="Nokia 3310">
          <div class="phone-top"><div class="speaker" aria-hidden="true"></div><div class="nokia-logo">NOKIA</div><span class="infrared" aria-hidden="true"></span></div>
          <div class="bezel">
            <section class="lcd" id="lcd" aria-label="Экран телефона" aria-live="polite"></section>
          </div>
          <div class="key-controls">
            <div class="soft-row">
              <button class="soft-button" type="button" data-action="back" aria-label="Назад">назад</button>
              <div class="dpad" role="group" aria-label="Навигация">
                <button class="direction-key up" type="button" data-direction="up" aria-label="Вверх">▲</button>
                <button class="direction-key left" type="button" data-direction="left" aria-label="Влево">◀</button>
                <button class="direction-key select" type="button" data-action="select" aria-label="Выбрать">OK</button>
                <button class="direction-key right" type="button" data-direction="right" aria-label="Вправо">▶</button>
              </div>
              <button class="soft-button" type="button" data-action="select" aria-label="Открыть или выбрать">выбор</button>
            </div>
            <div class="call-row">
              <button class="call-key answer" type="button" data-action="answer" aria-label="Вызов">⌕</button>
              <button class="call-key end" type="button" data-action="back" aria-label="Завершить или назад">●</button>
            </div>
            <div class="keypad" aria-label="Цифровая клавиатура">
              <button class="digit-key" type="button" data-digit="1"><strong>1</strong><span>.,?!</span></button>
              <button class="digit-key" type="button" data-digit="2"><strong>2</strong><span>АБВГ</span></button>
              <button class="digit-key" type="button" data-digit="3"><strong>3</strong><span>ДЕЁЖЗ</span></button>
              <button class="digit-key" type="button" data-digit="4"><strong>4</strong><span>ИЙКЛ</span></button>
              <button class="digit-key" type="button" data-digit="5"><strong>5</strong><span>МНОП</span></button>
              <button class="digit-key" type="button" data-digit="6"><strong>6</strong><span>РСТУ</span></button>
              <button class="digit-key" type="button" data-digit="7"><strong>7</strong><span>ФХЦЧ</span></button>
              <button class="digit-key" type="button" data-digit="8"><strong>8</strong><span>ШЩЪЫ</span></button>
              <button class="digit-key" type="button" data-digit="9"><strong>9</strong><span>ЬЭЮЯ</span></button>
              <button class="digit-key" type="button" data-digit="*"><strong>*</strong><span>+ − ×</span></button>
              <button class="digit-key" type="button" data-digit="0"><strong>0</strong><span>пробел</span></button>
              <button class="digit-key" type="button" data-digit="#"><strong>#</strong><span>символ</span></button>
            </div>
          </div>
          <div class="device-bottom"><span>3310 · GSM</span><span>connecting people</span></div>
        </section>
        <div class="phone-rim" aria-hidden="true"></div>
      </div>

      <aside class="side-column side-right" aria-label="Подсказки">
        <section class="side-card">
          <p class="side-kicker">03 / классика</p>
          <h2>«Змейка» ждёт рекорд</h2>
          <p>Собирайте точки и не кусайте себя. Клавиши со стрелками тоже работают.</p>
        </section>
        <section class="side-card">
          <p class="side-kicker">04 / мелодия</p>
          <h2>Вальс в кармане</h2>
          <div class="sound-meter" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
          <p>Ноты из «Gran Vals» — знакомая мелодия первого звонка.</p>
        </section>
      </aside>
    </div>
    <footer class="microcopy"><span>собрано из пикселей и воспоминаний</span><span>июнь 2000 · карманная классика</span></footer>
  </div>`;

const lcd = document.querySelector('#lcd');
const navButtons = [...document.querySelectorAll('.mode-nav button')];
let mode = 'home';
let homeSelection = 0;
let draftTo = '';
let draftText = '';
let sentMessage = null;
let t9LastDigit = '';
let t9LastAt = 0;
const keymap = {
  '1': '.,?!1', '2': 'АБВГ2', '3': 'ДЕЁЖЗ3', '4': 'ИЙКЛ4', '5': 'МНОП5',
  '6': 'РСТУ6', '7': 'ФХЦЧ7', '8': 'ШЩЪЫ8', '9': 'ЬЭЮЯ9', '*': '*+-', '0': ' ', '#': '#'
};

function clockText() {
  return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date());
}
function dateText() {
  return new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
}
function shell(title, page, body) {
  return `<div class="lcd-inner">
    <div class="screen-status"><span>OPERATOR&nbsp; <b>001</b></span><span class="status-icons"><span class="signal" aria-label="Сигнал"><i></i><i></i><i></i><i></i></span><span class="battery" aria-label="Батарея"><i></i></span><b>${clockText()}</b></span></div>
    <div class="screen-body"><div class="screen-title-row"><h2 class="screen-title">${title}</h2><span class="screen-page">${page}</span></div>${body}</div>
  </div>`;
}

function homeScreen() {
  return shell('Главное меню', '3310', `
    <div class="screen-clock">${clockText()}</div>
    <p class="screen-date">${dateText()}</p>
    <canvas class="pixel-art" id="pixel-art" width="260" height="42" aria-label="Пиксельная змейка"></canvas>
    <div class="home-tiles">
      <button class="home-tile" type="button" data-open="snake" aria-pressed="${homeSelection === 0}"><span class="tile-icon">▦</span>Игра</button>
      <button class="home-tile" type="button" data-open="sms" aria-pressed="${homeSelection === 1}"><span class="tile-icon">✉</span>Сообщения</button>
      <button class="home-tile" type="button" data-open="tone" aria-pressed="${homeSelection === 2}"><span class="tile-icon">♫</span>Мелодии</button>
      <button class="home-tile" type="button" data-open="tone" aria-pressed="${homeSelection === 3}"><span class="tile-icon">◖</span>Звонок</button>
    </div>
    <div class="screen-foot"><span>Меню</span><span>Выбрать ▶</span></div>`);
}

let storedBest = 0;
try { storedBest = Number(localStorage.getItem('nokia3310-best') || 0); } catch (_) { /* storage can be disabled */ }
const game = {
  cols: 36, rows: 14,
  snake: [{x: 9, y: 7}, {x: 8, y: 7}, {x: 7, y: 7}],
  food: {x: 16, y: 6}, direction: 'right', nextDirection: 'right',
  score: 0, best: storedBest, state: 'idle', timer: null
};

function gameScreen() {
  let actionLabel = game.state === 'running' ? 'ПАУЗА' : game.state === 'over' ? 'ЕЩЁ РАЗ' : game.state === 'paused' ? 'ДАЛЬШЕ' : 'СТАРТ';
  let gameHint = game.state === 'over' ? 'Столкновение! Попробуйте ещё раз.' : game.state === 'paused' ? 'Пауза · выберите продолжить' : game.state === 'idle' ? 'Нажмите старт и ведите змейку' : 'Стрелки · соберите все точки';
  return shell('Змейка', 'ИГРА 01', `
    <div class="game-top"><span>СЧЁТ <b id="game-score">${String(game.score).padStart(3, '0')}</b></span><span>РЕКОРД <b id="game-best">${String(game.best).padStart(3, '0')}</b></span></div>
    <div class="game-board-wrap"><canvas id="snake-canvas" width="288" height="112" aria-label="Игровое поле Змейки"></canvas></div>
    <div class="game-bottom"><span id="game-hint">${gameHint}</span><button class="lcd-button" type="button" data-action="game-toggle">${actionLabel}</button></div>`);
}

function smsScreen() {
  if (sentMessage) {
    return shell('Сообщения', 'SMS 01', `<div class="sent-state"><div class="sent-check">✓</div><strong>Сообщение готово</strong><p>Набрано для ${escapeHTML(sentMessage.to)}<br>«${escapeHTML(sentMessage.text)}»</p><button class="lcd-button" type="button" data-action="new-message">НОВОЕ SMS</button></div>`);
  }
  return shell('Новое сообщение', 'SMS 01', `
    <form class="sms-form" id="sms-form">
      <label class="lcd-field-label">Кому <input class="lcd-input" id="sms-to" type="tel" inputmode="tel" maxlength="24" placeholder="номер телефона" value="${escapeAttribute(draftTo)}"></label>
      <label class="lcd-field-label" style="align-items:start;padding-top:2px">Текст <textarea class="lcd-textarea" id="sms-text" maxlength="160" placeholder="Ваше сообщение…">${escapeHTML(draftText)}</textarea></label>
      <div class="sms-footer"><span id="sms-count">${draftText.length}/160</span><button class="lcd-button" type="submit">ГОТОВО ↗</button></div>
      <div class="sms-notice" id="sms-notice" role="status">${draftTo || draftText ? 'Введите текст и номер получателя' : '160 символов · нажмите 2–9 для T9'}</div>
    </form>`);
}

const melody = [
  { note: 'E5', hz: 659.25, ms: 310 }, { note: 'D5', hz: 587.33, ms: 310 }, { note: 'F♯4', hz: 370.00, ms: 620 },
  { note: 'G♯4', hz: 415.30, ms: 620 }, { note: 'C♯5', hz: 554.37, ms: 310 }, { note: 'B4', hz: 493.88, ms: 310 },
  { note: 'D4', hz: 293.66, ms: 620 }, { note: 'E4', hz: 329.63, ms: 620 }, { note: 'B4', hz: 493.88, ms: 310 },
  { note: 'A4', hz: 440.00, ms: 310 }, { note: 'C♯4', hz: 277.18, ms: 620 }, { note: 'E4', hz: 329.63, ms: 620 }, { note: 'A4', hz: 440.00, ms: 930 }
];
let audioContext = null;
let playing = false;
let toneIndex = 0;
let toneTimer = null;
let toneOscillators = [];
let toneVolume = .65;

function toneScreen() {
  return shell('Мелодии', 'ЗВОНОК 01', `
    <h3 class="tone-title">Nokia Tune</h3>
    <p class="tone-copy">Gran Vals · Francisco Tárrega<br>Мелодия входящего звонка</p>
    <canvas id="tone-canvas" width="260" height="75" aria-label="Визуализатор нот мелодии Nokia Tune"></canvas>
    <div class="tone-controls"><button class="lcd-button" type="button" data-action="tone-toggle">${playing ? 'Ⅱ ПАУЗА' : '▶ СЛУШАТЬ'}</button><label for="tone-volume">ГРОМК.</label><input id="tone-volume" type="range" min="0" max="100" value="${Math.round(toneVolume * 100)}" aria-label="Громкость"></div>
    <div class="tone-position" id="tone-position">${playing ? `${toneIndex} / ${melody.length} нот` : '13 нот · квадратная волна'}</div>`);
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function escapeAttribute(value) { return escapeHTML(value); }

function setMode(next) {
  if (!['home', 'snake', 'sms', 'tone'].includes(next)) return;
  if (mode === 'sms' && !sentMessage) {
    draftTo = document.querySelector('#sms-to')?.value ?? draftTo;
    draftText = document.querySelector('#sms-text')?.value ?? draftText;
  }
  if (mode === 'snake' && game.state === 'running') pauseGame();
  if (mode === 'tone' && next !== 'tone' && playing) stopTone();
  mode = next;
  navButtons.forEach(button => {
    const active = button.dataset.mode === mode;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current', 'page'); else button.removeAttribute('aria-current');
  });
  renderScreen();
}

function renderScreen() {
  lcd.innerHTML = mode === 'home' ? homeScreen() : mode === 'snake' ? gameScreen() : mode === 'sms' ? smsScreen() : toneScreen();
  if (mode === 'home') drawHomeArt();
  if (mode === 'snake') drawGame();
  if (mode === 'tone') drawTone();
  if (mode === 'sms') bindSMS();
}

function drawHomeArt() {
  const canvas = document.querySelector('#pixel-art');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const cells = [[48, 22], [57, 22], [66, 22], [75, 22], [84, 22], [93, 22], [102, 22], [111, 22], [120, 22], [129, 22], [138, 22], [147, 22], [156, 22], [165, 22]];
  ctx.fillStyle = '#42613f';
  cells.forEach(([x,y], i) => { ctx.fillRect(x, y, 7, 7); if (i % 3 === 0) ctx.fillRect(x+2, y-2, 3, 3); });
  ctx.fillStyle = '#2c442e'; ctx.fillRect(40, 20, 7, 7); ctx.fillRect(47, 20, 2, 2);
  ctx.fillStyle = '#3a5638'; ctx.fillRect(178, 18, 8, 8); ctx.fillRect(180, 16, 4, 2);
  ctx.fillStyle = 'rgba(48,70,44,.45)';
  for (let x = 14; x < 246; x += 16) ctx.fillRect(x, 32, 4, 2);
}

function drawGame() {
  const canvas = document.querySelector('#snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const cell = 8;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(220,233,191,.4)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = 'rgba(47,70,45,.11)';
  for (let x = 0; x < game.cols; x++) for (let y = 0; y < game.rows; y++) if ((x + y) % 2 === 0) ctx.fillRect(x * cell, y * cell, cell, cell);
  ctx.strokeStyle = 'rgba(42,64,43,.4)'; ctx.lineWidth = 1; ctx.strokeRect(.5, .5, canvas.width - 1, canvas.height - 1);
  ctx.fillStyle = '#354e34';
  ctx.fillRect(game.food.x * cell + 1, game.food.y * cell + 1, 6, 6);
  ctx.fillStyle = '#314b33';
  game.snake.forEach((part, index) => {
    ctx.fillRect(part.x * cell + (index ? 1 : 0), part.y * cell + (index ? 1 : 0), index ? 6 : 8, index ? 6 : 8);
    if (!index) { ctx.fillStyle = '#d7e8b3'; ctx.fillRect(part.x * cell + 2, part.y * cell + 2, 2, 2); ctx.fillStyle = '#314b33'; }
  });
  if (game.state === 'idle' || game.state === 'over') {
    ctx.fillStyle = 'rgba(194,213,163,.81)'; ctx.fillRect(35, 44, 122, 24);
    ctx.fillStyle = '#2f4931'; ctx.font = 'bold 8px monospace'; ctx.textAlign = 'center';
    ctx.fillText(game.state === 'over' ? 'ИГРА ОКОНЧЕНА' : 'ГОТОВЫ К ИГРЕ?', 96, 59);
  }
}

function placeFood() {
  do { game.food = { x: Math.floor(Math.random() * game.cols), y: Math.floor(Math.random() * game.rows) }; }
  while (game.snake.some(part => part.x === game.food.x && part.y === game.food.y));
}
const vector = { up: {x:0,y:-1}, down: {x:0,y:1}, left: {x:-1,y:0}, right: {x:1,y:0} };
function changeDirection(direction) {
  if (mode !== 'snake' || game.state === 'over') return;
  const next = vector[direction];
  const current = vector[game.direction];
  if (!next || (next.x === -current.x && next.y === -current.y)) return;
  game.nextDirection = direction;
}
function startGame() {
  if (game.state === 'running') { pauseGame(); return; }
  if (game.state === 'over') {
    game.snake = [{x: 9, y: 7}, {x: 8, y: 7}, {x: 7, y: 7}];
    game.direction = 'right'; game.nextDirection = 'right'; game.score = 0; placeFood();
  }
  game.state = 'running';
  clearInterval(game.timer);
  game.timer = setInterval(tickGame, 145);
  renderScreen();
}
function pauseGame() {
  clearInterval(game.timer); game.timer = null;
  if (game.state === 'running') game.state = 'paused';
  if (mode === 'snake') renderScreen();
}
function endGame() {
  clearInterval(game.timer); game.timer = null; game.state = 'over';
  if (game.score > game.best) {
    game.best = game.score;
    try { localStorage.setItem('nokia3310-best', String(game.best)); } catch (_) { /* storage can be disabled */ }
  }
  renderScreen();
}
function tickGame() {
  game.direction = game.nextDirection;
  const delta = vector[game.direction];
  const head = { x: game.snake[0].x + delta.x, y: game.snake[0].y + delta.y };
  const eating = head.x === game.food.x && head.y === game.food.y;
  const body = eating ? game.snake : game.snake.slice(0, -1);
  if (head.x < 0 || head.x >= game.cols || head.y < 0 || head.y >= game.rows || body.some(part => part.x === head.x && part.y === head.y)) {
    endGame(); return;
  }
  game.snake.unshift(head);
  if (eating) { game.score += 10; placeFood(); }
  else game.snake.pop();
  const score = document.querySelector('#game-score');
  if (score) score.textContent = String(game.score).padStart(3, '0');
  if (game.score > game.best) {
    game.best = game.score;
    const best = document.querySelector('#game-best');
    if (best) best.textContent = String(game.best).padStart(3, '0');
    try { localStorage.setItem('nokia3310-best', String(game.best)); } catch (_) { /* storage can be disabled */ }
  }
  drawGame();
}

function bindSMS() {
  const form = document.querySelector('#sms-form');
  const to = document.querySelector('#sms-to');
  const text = document.querySelector('#sms-text');
  const counter = document.querySelector('#sms-count');
  const notice = document.querySelector('#sms-notice');
  const update = () => {
    draftTo = to.value; draftText = text.value;
    counter.textContent = `${text.value.length}/160`;
    notice.textContent = text.value.length >= 140 ? `${160 - text.value.length} символов осталось` : '160 символов · нажмите 2–9 для T9';
  };
  to.addEventListener('input', update); text.addEventListener('input', update);
  form.addEventListener('submit', event => {
    event.preventDefault();
    draftTo = to.value.trim(); draftText = text.value.trim();
    if (!draftTo || !draftText) { notice.textContent = !draftTo ? 'Укажите номер получателя' : 'Введите текст сообщения'; return; }
    sentMessage = { to: draftTo, text: draftText }; renderScreen();
  });
}

function insertAtCursor(element, value) {
  if (!element) return;
  const start = element.selectionStart ?? element.value.length;
  const end = element.selectionEnd ?? element.value.length;
  element.setRangeText(value, start, end, 'end');
  element.dispatchEvent(new Event('input', { bubbles: true }));
  element.focus();
}
function pressDigit(digit) {
  if (mode !== 'sms') return;
  const to = document.querySelector('#sms-to');
  const text = document.querySelector('#sms-text');
  if (document.activeElement === to) { insertAtCursor(to, digit); return; }
  if (!text) return;
  const now = Date.now();
  const map = keymap[digit] || digit;
  const same = digit === t9LastDigit && now - t9LastAt < 850 && text.selectionStart === text.selectionEnd;
  if (same && text.selectionStart > 0) {
    const before = text.value.slice(0, text.selectionStart);
    if (map.includes(before.slice(-1))) {
      const current = before.slice(-1);
      const next = map[(map.indexOf(current) + 1) % map.length];
      text.setRangeText(next, text.selectionStart - 1, text.selectionStart, 'end');
    } else insertAtCursor(text, map[0]);
  } else insertAtCursor(text, digit === '0' ? ' ' : map[0]);
  t9LastDigit = digit; t9LastAt = now;
}

function drawTone() {
  const canvas = document.querySelector('#tone-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(220,233,191,.4)'; ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(52,76,48,.15)'; ctx.lineWidth = 1;
  for (let y = 15; y < h; y += 15) { ctx.beginPath(); ctx.moveTo(0, y + .5); ctx.lineTo(w, y + .5); ctx.stroke(); }
  const gap = 4, barW = (w - gap * (melody.length + 1)) / melody.length;
  melody.forEach((item, index) => {
    const barH = 10 + (item.hz - 260) / 400 * 44;
    const x = gap + index * (barW + gap);
    ctx.fillStyle = index < toneIndex && !playing ? 'rgba(54,79,51,.34)' : index === toneIndex && playing ? '#243f2c' : '#58724b';
    ctx.fillRect(x, h - 12 - barH, barW, barH);
    ctx.fillStyle = 'rgba(222,235,192,.65)'; ctx.fillRect(x, h - 12 - barH, barW, 2);
  });
  ctx.fillStyle = '#3f5a3c'; ctx.font = '8px monospace'; ctx.fillText('♪', 5, 10);
}
function playNextNote() {
  if (!playing) return;
  if (toneIndex >= melody.length) {
    playing = false; toneIndex = 0; renderScreen(); return;
  }
  const item = melody[toneIndex++];
  if (audioContext) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = 'square'; oscillator.frequency.value = item.hz;
    gain.gain.setValueAtTime(0, audioContext.currentTime);
    gain.gain.linearRampToValueAtTime(toneVolume * .25, audioContext.currentTime + .012);
    gain.gain.setValueAtTime(toneVolume * .25, audioContext.currentTime + Math.max(.02, item.ms / 1000 - .035));
    gain.gain.linearRampToValueAtTime(0, audioContext.currentTime + item.ms / 1000 - .005);
    oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(); oscillator.stop(audioContext.currentTime + item.ms / 1000);
    toneOscillators.push(oscillator);
    oscillator.addEventListener('ended', () => { toneOscillators = toneOscillators.filter(active => active !== oscillator); }, { once: true });
  }
  const position = document.querySelector('#tone-position');
  if (position) position.textContent = `${toneIndex} / ${melody.length} · ${item.note}`;
  drawTone();
  toneTimer = setTimeout(playNextNote, item.ms);
}
function stopTone() {
  playing = false; toneIndex = 0; clearTimeout(toneTimer); toneTimer = null;
  toneOscillators.forEach(oscillator => { try { oscillator.stop(); } catch (_) {} }); toneOscillators = [];
}
async function toggleTone() {
  if (playing) {
    playing = false; clearTimeout(toneTimer); toneTimer = null;
    toneOscillators.forEach(oscillator => { try { oscillator.stop(); } catch (_) {} }); toneOscillators = [];
    renderScreen(); return;
  }
  if (toneIndex >= melody.length) toneIndex = 0;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (AudioCtor && !audioContext) audioContext = new AudioCtor();
  if (audioContext?.state === 'suspended') await audioContext.resume();
  playing = true; playNextNote();
}

function backAction() {
  if (mode !== 'home') { setMode('home'); return; }
  homeSelection = (homeSelection + 1) % 4;
  const tiles = [...document.querySelectorAll('.home-tile')];
  tiles.forEach((tile, index) => tile.style.outline = index === homeSelection ? '1px solid #2f4931' : '');
}
function navigate(direction) {
  if (mode === 'snake') { changeDirection(direction); return; }
  if (mode === 'home') {
    const step = direction === 'left' || direction === 'up' ? -1 : 1;
    homeSelection = (homeSelection + step + 4) % 4;
    const tiles = [...document.querySelectorAll('.home-tile')];
    tiles.forEach((tile, index) => {
      tile.style.outline = index === homeSelection ? '1px solid #2f4931' : '';
      tile.setAttribute('aria-pressed', String(index === homeSelection));
    });
  }
}
function selectAction() {
  if (mode === 'home') {
    const destination = ['snake', 'sms', 'tone', 'tone'][homeSelection]; setMode(destination);
  } else if (mode === 'snake') startGame();
  else if (mode === 'tone') toggleTone();
  else document.querySelector('#sms-to')?.focus();
}
function handleAction(action) {
  if (action === 'back') backAction();
  else if (action === 'select' || action === 'answer') selectAction();
  else if (action === 'game-toggle') startGame();
  else if (action === 'tone-toggle') toggleTone();
  else if (action === 'new-message') { sentMessage = null; draftText = ''; draftTo = ''; setMode('sms'); }
}

navButtons.forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
document.addEventListener('click', event => {
  const tile = event.target.closest('[data-open]');
  if (tile) {
    homeSelection = [...document.querySelectorAll('.home-tile')].indexOf(tile);
    setMode(tile.dataset.open); return;
  }
  const action = event.target.closest('[data-action]');
  if (action) { handleAction(action.dataset.action); return; }
  const direction = event.target.closest('[data-direction]');
  if (direction) navigate(direction.dataset.direction);
  const digit = event.target.closest('[data-digit]');
  if (digit) pressDigit(digit.dataset.digit);
});
document.addEventListener('input', event => {
  if (event.target.id === 'tone-volume') {
    toneVolume = Number(event.target.value) / 100;
    const position = document.querySelector('#tone-position');
    if (position && !playing) position.textContent = `Громкость ${event.target.value}% · ${melody.length} нот`;
  }
});
document.addEventListener('keydown', event => {
  const editing = event.target.matches('input, textarea');
  if (editing) return;
  if (event.key === 'Escape' || event.key === 'Backspace') { event.preventDefault(); backAction(); return; }
  if (mode === 'snake') {
    const directions = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
    if (directions[event.key]) { event.preventDefault(); changeDirection(directions[event.key]); }
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); startGame(); }
  } else if (mode === 'home') {
    const directions = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (directions[event.key]) { event.preventDefault(); navigate(directions[event.key]); }
    else if (event.key === 'Enter') selectAction();
  } else if (mode === 'tone' && event.key === 'Enter') toggleTone();
});
document.addEventListener('mousedown', event => {
  if (event.target.closest('[data-digit]')) event.preventDefault();
});

renderScreen();
