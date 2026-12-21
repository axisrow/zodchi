const app = document.getElementById('app');
app.innerHTML = `
<div class="page">
  <header class="topbar"><strong>NOKIA / 3310</strong><span>Цифровая ностальгия</span></header>
  <div class="layout">
    <section class="intro"><div class="eyebrow">Легенда в ваших руках</div><h1>Nokia <span>3310.</span></h1><p>Знакомые кнопки, пиксельный экран и маленькие радости большого времени.</p><div class="rule"></div><div class="small">Выберите пункт меню на телефоне</div></section>
    <div class="phone-wrap"><section class="phone" aria-label="Телефон Nokia 3310">
      <div class="speaker"></div><div class="brand">NOKIA</div>
      <div class="screen-frame"><div class="screen"><div class="screen-top"><span>▮▮▮ СЕТЬ</span><span>БАТАРЕЯ ▰</span></div><div id="screen-body" class="screen-body"></div></div></div>
      <div class="controls"><div class="nav-row"><button class="soft" data-action="back" aria-label="Назад">НАЗАД</button><div class="nav"><button data-action="up" aria-label="Вверх">▲</button><button data-action="down" aria-label="Вниз">▼</button></div><button class="soft" data-action="ok" aria-label="Выбрать">OK</button></div>
      <div class="keypad">
        <button class="key" data-key="1"><b>1</b><small>.,?!</small></button><button class="key" data-key="2"><b>2</b><small>ABC</small></button><button class="key" data-key="3"><b>3</b><small>DEF</small></button>
        <button class="key" data-key="4"><b>4</b><small>GHI</small></button><button class="key" data-key="5"><b>5</b><small>JKL</small></button><button class="key" data-key="6"><b>6</b><small>MNO</small></button>
        <button class="key" data-key="7"><b>7</b><small>PQRS</small></button><button class="key" data-key="8"><b>8</b><small>TUV</small></button><button class="key" data-key="9"><b>9</b><small>WXYZ</small></button>
        <button class="key" data-key="*"><b>✱</b><small>&nbsp;</small></button><button class="key" data-key="0"><b>0</b><small>ПРОБЕЛ</small></button><button class="key" data-key="#"><b>#</b><small>&nbsp;</small></button>
      </div></div>
    </section></div>
    <aside class="guide"><div class="section-label">Как пользоваться</div><h2>Всё как раньше.</h2><div class="guide-item"><span>01</span><div><strong>Выберите пункт</strong><p>Листайте меню стрелками на телефоне и нажмите OK.</p></div></div><div class="guide-item"><span>02</span><div><strong>Играйте и пишите</strong><p>Управляйте змейкой стрелками клавиатуры или кнопками 2, 4, 6 и 8. SMS можно набрать на клавиатуре.</p></div></div><div class="guide-item"><span>03</span><div><strong>Включите звук</strong><p>Запустите мелодию и наблюдайте за её ритмом на экране.</p></div></div></aside>
  </div><footer class="footer"><span>Ностальгия в пикселях</span><span>Змейка · SMS · Рингтон</span></footer>
</div>`;

const screen = document.getElementById('screen-body');
const items = ['Змейка', 'Написать SMS', 'Рингтон'];
let view = 'menu', selected = 0, message = '', snake = [], direction = [1, 0], nextDirection = [1, 0], food = null, score = 0, gameOver = false, won = false, gameTimer = null;
let audioContext = null, melodyTimer = null, playing = false, noteIndex = 0, lastKey = '', lastKeyTime = 0, lastKeyIndex = 0;
const letters = {'1': '.,?!1', '2': 'ABC2', '3': 'DEF3', '4': 'GHI4', '5': 'JKL5', '6': 'MNO6', '7': 'PQRS7', '8': 'TUV8', '9': 'WXYZ9', '0': ' 0', '*': '*', '#': '#'};

function render() {
  if (view === 'menu') {
    screen.innerHTML = `<div class="home-title">МЕНЮ</div><div class="menu-list">${items.map((item, i) => `<div class="menu-item ${i === selected ? 'active' : ''}">${i === selected ? '▶' : '&nbsp;'} ${item}</div>`).join('')}</div><div class="screen-foot"><span>▲ ▼ Листать</span><span>OK Выбрать</span></div>`;
  } else if (view === 'snake') {
    const cells = Array.from({length: 96}, (_, i) => {
      const x = i % 12, y = Math.floor(i / 12);
      const cls = snake.some(p => p[0] === x && p[1] === y) ? 'snake' : food && food[0] === x && food[1] === y ? 'food' : '';
      return `<i class="${cls}"></i>`;
    }).join('');
    screen.innerHTML = `<div class="screen-heading">ЗМЕЙКА · ${score}</div><div class="snake-grid" aria-label="Игровое поле">${cells}</div><div class="screen-foot"><span>${gameOver ? (won ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА') : '2 4 6 8 / ← ↑ → ↓'}</span><span>${gameOver ? 'OK Заново' : 'НАЗАД'}</span></div>`;
  } else if (view === 'sms') {
    screen.innerHTML = `<div class="screen-heading">НОВОЕ SMS</div><textarea class="sms-input" maxlength="160" aria-label="Текст SMS" placeholder="Введите сообщение..."></textarea><div class="sms-meta"><span id="count"></span> / 160</div><div class="screen-foot"><span>НАЗАД Меню</span><span>OK Очистить</span></div>`;
    const input = screen.querySelector('textarea');
    input.value = message;
    screen.querySelector('#count').textContent = message.length;
    input.addEventListener('input', () => { message = input.value; screen.querySelector('#count').textContent = message.length; lastKey = ''; });
  } else {
    screen.innerHTML = `<div class="screen-heading">РИНГТОН</div><div class="visualizer ${playing ? 'playing' : ''}" aria-label="${playing ? 'Мелодия играет' : 'Мелодия остановлена'}">${'<i></i>'.repeat(13)}</div><div class="screen-message">${playing ? '♪ ИГРАЕТ ♪' : 'КЛАССИЧЕСКАЯ МЕЛОДИЯ'}</div><div class="screen-foot"><span>НАЗАД Меню</span><span>OK ${playing ? 'Стоп' : 'Играть'}</span></div>`;
  }
}
function placeFood() {
  const free = [];
  for (let y = 0; y < 8; y++) for (let x = 0; x < 12; x++) if (!snake.some(p => p[0] === x && p[1] === y)) free.push([x, y]);
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}
function startGame() {
  clearInterval(gameTimer); snake = [[4, 4], [3, 4], [2, 4]]; direction = [1, 0]; nextDirection = [1, 0]; score = 0; gameOver = false; won = false; food = placeFood();
  gameTimer = setInterval(tick, 190); render();
}
function tick() {
  direction = nextDirection;
  const head = [snake[0][0] + direction[0], snake[0][1] + direction[1]];
  const eating = food && head[0] === food[0] && head[1] === food[1];
  const body = eating ? snake : snake.slice(0, -1);
  if (head[0] < 0 || head[0] >= 12 || head[1] < 0 || head[1] >= 8 || body.some(p => p[0] === head[0] && p[1] === head[1])) { gameOver = true; clearInterval(gameTimer); render(); return; }
  snake.unshift(head);
  if (eating) { score++; food = placeFood(); if (!food) { won = true; gameOver = true; clearInterval(gameTimer); } } else snake.pop();
  render();
}
function steer(x, y) { if (!gameOver && !(direction[0] === -x && direction[1] === -y)) nextDirection = [x, y]; }
const notes = [659.25, 587.33, 369.99, 415.30, 554.37, 493.88, 293.66, 329.63, 493.88, 440, 277.18, 329.63, 440];
function playNote() {
  if (!audioContext || audioContext.state !== 'running') return;
  const oscillator = audioContext.createOscillator(), gain = audioContext.createGain(), now = audioContext.currentTime;
  oscillator.type = 'triangle'; oscillator.frequency.value = notes[noteIndex++ % notes.length];
  gain.gain.setValueAtTime(0.0001, now); gain.gain.exponentialRampToValueAtTime(0.12, now + 0.015); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
  oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(now); oscillator.stop(now + 0.2);
}
function stopMelody() { playing = false; clearInterval(melodyTimer); melodyTimer = null; }
async function toggleMelody() {
  if (playing) { stopMelody(); render(); return; }
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Audio unavailable');
    audioContext = audioContext || new Audio(); await audioContext.resume();
    if (view !== 'ringtone') return;
    playing = true; noteIndex = 0; playNote(); melodyTimer = setInterval(playNote, 220); render();
  } catch (error) { screen.querySelector('.screen-message').textContent = 'ЗВУК НЕДОСТУПЕН'; }
}
function openSelected() {
  if (selected === 0) { view = 'snake'; startGame(); }
  else if (selected === 1) { view = 'sms'; render(); }
  else { view = 'ringtone'; render(); }
}
function back() { clearInterval(gameTimer); stopMelody(); view = 'menu'; lastKey = ''; render(); }
function action(name) {
  if (name === 'back') { back(); return; }
  if (view === 'menu') { if (name === 'up') selected = (selected + items.length - 1) % items.length; if (name === 'down') selected = (selected + 1) % items.length; if (name === 'ok') { openSelected(); return; } render(); }
  else if (view === 'snake') { if (name === 'up') steer(0, -1); if (name === 'down') steer(0, 1); if (name === 'ok' && gameOver) startGame(); }
  else if (view === 'sms' && name === 'ok') { message = ''; lastKey = ''; render(); }
  else if (view === 'ringtone' && name === 'ok') toggleMelody();
}
function keypad(key) {
  if (view === 'snake') { const dirs = {'2': [0, -1], '4': [-1, 0], '6': [1, 0], '8': [0, 1]}; if (dirs[key]) steer(...dirs[key]); return; }
  if (view !== 'sms' || !letters[key]) return;
  const now = Date.now(), chars = letters[key];
  if (key === lastKey && now - lastKeyTime < 900 && message.length) { lastKeyIndex = (lastKeyIndex + 1) % chars.length; message = message.slice(0, -1) + chars[lastKeyIndex]; }
  else if (message.length < 160) { lastKeyIndex = 0; message += chars[0]; }
  lastKey = key; lastKeyTime = now;
  screen.querySelector('textarea').value = message; screen.querySelector('#count').textContent = message.length;
}
app.addEventListener('click', event => { const button = event.target.closest('button'); if (!button) return; if (button.dataset.action) action(button.dataset.action); else if (button.dataset.key) keypad(button.dataset.key); });
document.addEventListener('keydown', event => {
  if (event.target.tagName === 'TEXTAREA') { if (event.key === 'Escape') { event.preventDefault(); back(); } return; }
  if (event.key === 'Escape' || event.key === 'Backspace') { event.preventDefault(); back(); return; }
  if (event.key === 'Enter') { event.preventDefault(); action('ok'); return; }
  const dirs = {ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0]};
  if (dirs[event.key]) { event.preventDefault(); if (view === 'snake') steer(...dirs[event.key]); else if (event.key === 'ArrowUp') action('up'); else if (event.key === 'ArrowDown') action('down'); return; }
  if (letters[event.key]) keypad(event.key);
});
render();
