const screen = document.querySelector('#screen');
const keypad = document.querySelector('#keypad');
const features = document.querySelectorAll('.feature');
const keys = [['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['*','+'],['0','ПРОБЕЛ'],['#','']];
keys.forEach(([number, letters]) => {
  const button = document.createElement('button');
  button.dataset.key = number;
  button.setAttribute('aria-label', `Клавиша ${number} ${letters}`);
  button.innerHTML = `${number}<small>${letters || '&nbsp;'}</small>`;
  keypad.append(button);
});

let mode = 'snake';
let message = '';
let lastTap = { key: '', time: 0, index: 0 };
let snake = [], direction = {x: 1, y: 0}, nextDirection = direction, food = {}, score = 0, gameState = 'ready', gameTimer;
let audioContext, ringTimer, ringPlaying = false, ringIndex = 0, oscillator;
const melody = [659,587,370,415,554,494,294,330,494,440,277,330,440];
const durations = [180,180,360,360,180,180,360,360,180,180,360,360,600];
const status = '<div class="screen-top"><span>▂▄▆ █</span><span>● ▰▰▰</span></div>';

function stopGame() { clearInterval(gameTimer); gameTimer = null; }
function stopRing() {
  clearTimeout(ringTimer); ringTimer = null; ringPlaying = false;
  if (oscillator) { try { oscillator.stop(); } catch (_) {} oscillator = null; }
}
function changeMode(next) {
  stopGame(); stopRing(); mode = next;
  if (mode === 'snake') gameState = 'ready';
  features.forEach(item => item.classList.toggle('active', item.dataset.mode === mode));
  render();
}
function render() {
  if (mode === 'snake') renderSnake();
  else if (mode === 'sms') renderSms();
  else renderRing();
}
function renderSnake() {
  if (gameState === 'ready') {
    screen.innerHTML = `${status}<div class="screen-center"><div class="big">ЗМЕЙКА</div><p>Собирайте точки</p><p>и растите!</p><p class="sms-hint">2 · 4 · 6 · 8 — движение</p></div><div class="screen-actions"><span>ИГРАТЬ</span><span>МЕНЮ</span></div>`;
  } else if (gameState === 'over') {
    screen.innerHTML = `${status}<div class="screen-center"><div class="big">ИГРА ОКОНЧЕНА</div><p>СЧЁТ: ${score}</p><p>Ещё раз?</p></div><div class="screen-actions"><span>ИГРАТЬ</span><span>МЕНЮ</span></div>`;
  } else {
    screen.innerHTML = `${status}<div class="screen-title">${gameState === 'paused' ? 'ПАУЗА' : 'ЗМЕЙКА'} · ${score}</div><canvas width="150" height="99" aria-label="Игровое поле змейки"></canvas><div class="screen-actions"><span>${gameState === 'paused' ? 'ДАЛЕЕ' : 'ПАУЗА'}</span><span>ВЫХОД</span></div>`;
    drawGame();
  }
}
function placeFood() {
  const empty = [];
  for (let y = 0; y < 9; y++) for (let x = 0; x < 15; x++) if (!snake.some(p => p.x === x && p.y === y)) empty.push({x,y});
  if (!empty.length) { gameState = 'over'; stopGame(); return; }
  food = empty[Math.floor(Math.random() * empty.length)];
}
function startGame() {
  snake = [{x:7,y:4},{x:6,y:4},{x:5,y:4}]; direction = {x:1,y:0}; nextDirection = direction; score = 0; gameState = 'playing'; placeFood();
  stopGame(); gameTimer = setInterval(tick, 170); renderSnake();
}
function drawGame() {
  const canvas = screen.querySelector('canvas'); if (!canvas) return;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#263f2b';
  snake.forEach(p => ctx.fillRect(p.x * 10 + 1, p.y * 11 + 1, 8, 9));
  ctx.fillRect(food.x * 10 + 2, food.y * 11 + 2, 6, 7);
}
function tick() {
  direction = nextDirection;
  const head = {x: snake[0].x + direction.x, y: snake[0].y + direction.y};
  const eating = head.x === food.x && head.y === food.y;
  const body = eating ? snake : snake.slice(0, -1);
  if (head.x < 0 || head.x >= 15 || head.y < 0 || head.y >= 9 || body.some(p => p.x === head.x && p.y === head.y)) { stopGame(); gameState = 'over'; renderSnake(); return; }
  snake.unshift(head);
  if (eating) { score++; placeFood(); } else snake.pop();
  renderSnake();
}
function turn(x, y) {
  if (gameState === 'playing' && !(direction.x === -x && direction.y === -y)) nextDirection = {x,y};
}
function toggleGame() {
  if (gameState === 'ready' || gameState === 'over') startGame();
  else if (gameState === 'playing') { stopGame(); gameState = 'paused'; renderSnake(); }
  else { gameState = 'playing'; gameTimer = setInterval(tick, 170); renderSnake(); }
}
function renderSms() {
  screen.innerHTML = `${status}<div class="screen-title">НОВОЕ СООБЩЕНИЕ <span id="count"></span></div><textarea class="sms-display" aria-label="Текст сообщения" maxlength="160" placeholder="Напишите сообщение..."></textarea><div class="screen-actions"><span>ПРОБЕЛ</span><span>УДАЛИТЬ</span></div>`;
  const field = screen.querySelector('textarea'); field.value = message;
  const updateCount = () => { screen.querySelector('#count').textContent = `${message.length}/160`; };
  updateCount();
  field.addEventListener('input', () => { message = field.value; lastTap.time = 0; updateCount(); });
}
function updateSms() {
  const field = screen.querySelector('textarea'); field.value = message; screen.querySelector('#count').textContent = `${message.length}/160`;
}
function smsKey(key) {
  const letters = {'1': '.,!?1', '2':'ABC2', '3':'DEF3', '4':'GHI4', '5':'JKL5', '6':'MNO6', '7':'PQRS7', '8':'TUV8', '9':'WXYZ9', '0':' 0', '*':'+*', '#':'#'}[key];
  if (!letters) return;
  const now = Date.now();
  if (lastTap.key === key && now - lastTap.time < 900 && message.length) {
    lastTap.index = (lastTap.index + 1) % letters.length; message = message.slice(0, -1) + letters[lastTap.index];
  } else if (message.length < 160) { lastTap.index = 0; message += letters[0]; }
  lastTap.key = key; lastTap.time = now; updateSms();
}
function renderRing() {
  screen.innerHTML = `${status}<div class="screen-center"><div class="big">NOKIA TUNE</div><div class="ring-bars ${ringPlaying ? 'playing' : ''}">${Array.from({length: 13}, (_, i) => `<i style="height:${5 + (i % 4) * 5}px"></i>`).join('')}</div><p>${ringPlaying ? 'ВОСПРОИЗВЕДЕНИЕ ♪' : 'КЛАССИЧЕСКИЙ РИНГТОН'}</p></div><div class="screen-actions"><span>${ringPlaying ? 'СТОП' : 'СЛУШАТЬ'}</span><span>МЕНЮ</span></div>`;
}
function playNote() {
  if (!ringPlaying) return;
  if (ringIndex >= melody.length) { stopRing(); renderRing(); return; }
  const duration = durations[ringIndex];
  oscillator = audioContext.createOscillator(); const gain = audioContext.createGain();
  oscillator.type = 'square'; oscillator.frequency.value = melody[ringIndex];
  gain.gain.setValueAtTime(0.055, audioContext.currentTime); gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration / 1000);
  oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(); oscillator.stop(audioContext.currentTime + duration / 1000);
  const current = oscillator; current.onended = () => { if (oscillator === current) oscillator = null; };
  ringIndex++; ringTimer = setTimeout(playNote, duration + 35);
}
function toggleRing() {
  if (ringPlaying) { stopRing(); renderRing(); return; }
  try { audioContext ||= new (window.AudioContext || window.webkitAudioContext)(); audioContext.resume(); ringPlaying = true; ringIndex = 0; renderRing(); playNote(); }
  catch (_) { screen.querySelector('.screen-center p').textContent = 'ЗВУК НЕДОСТУПЕН'; }
}
function handleKey(key) {
  if (mode === 'snake') {
    if (key === 'select' || key === 'left' || key === '5') toggleGame();
    else if (key === 'right' || key === 'back') { stopGame(); gameState = 'ready'; renderSnake(); }
    else if (key === 'up' || key === '2') turn(0,-1);
    else if (key === 'down' || key === '8') turn(0,1);
    else if (key === '4') turn(-1,0);
    else if (key === '6') turn(1,0);
  } else if (mode === 'sms') {
    if (key === 'left') { if (message.length < 160) message += ' '; lastTap.time = 0; updateSms(); }
    else if (key === 'right' || key === 'back') { message = message.slice(0,-1); lastTap.time = 0; updateSms(); }
    else smsKey(key);
  } else if (key === 'left' || key === 'select' || key === '5') toggleRing();
  else if (key === 'right' || key === 'back') { stopRing(); renderRing(); }
}
document.querySelector('.phone').addEventListener('click', event => { const button = event.target.closest('[data-key]'); if (button) handleKey(button.dataset.key); });
features.forEach(button => button.addEventListener('click', () => changeMode(button.dataset.mode)));
document.addEventListener('keydown', event => {
  if (event.target.tagName === 'TEXTAREA') return;
  const map = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'4',ArrowRight:'6',Enter:'select',' ':'select',Escape:'back',Backspace:'back'};
  const key = map[event.key] || (/^[0-9*#]$/.test(event.key) ? event.key : null);
  if (key) { event.preventDefault(); handleKey(key); }
});
render();
