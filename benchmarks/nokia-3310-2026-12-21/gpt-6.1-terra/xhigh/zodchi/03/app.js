const app = document.querySelector('#app');
app.innerHTML = `
<div class='page'>
  <header class='topbar'><div class='brand'><span></span>NOKIA 3310</div><div class='topnote'>Маленькое путешествие в прошлое</div></header>
  <div class='layout'>
    <section class='intro'><div class='eyebrow'>Легенда в твоих руках · 01 / 03</div><h1>Снова<br><em>на связи.</em></h1><p>Знакомые кнопки, пиксельный экран и немного ностальгии. Включай звук и возвращайся в те самые времена.</p><div class='intro-foot'><i></i> ПРОСТОТА, КОТОРАЯ НАВСЕГДА</div></section>
    <div class='phone-wrap'><div class='phone' aria-label='Интерактивный телефон Nokia 3310'>
      <div class='earpiece'></div><div class='phone-brand'>NOKIA</div>
      <div class='screen-frame'><div class='screen'><div class='status'><span>▮▮▮ ▴</span><span id='status-label'>NOKIA</span><span>▰▰▰</span></div><div class='display' id='display'></div><div class='screen-footer'><span id='left-label'>МЕНЮ</span><span id='right-label'>НАЗАД</span></div></div></div>
      <div class='controls'><div class='soft-row'><button class='soft small' data-action='back' aria-label='На главный экран'>↶</button><button class='soft main' data-action='select' aria-label='Выбрать'>●</button><button class='soft small' data-action='delete' aria-label='Удалить символ'>C</button></div>
      <div class='keypad'><button class='key' data-key='1'>1<small> </small></button><button class='key' data-key='2'>2<small>АБВГ</small></button><button class='key' data-key='3'>3<small>ДЕЖЗ</small></button><button class='key' data-key='4'>4<small>ИЙКЛ</small></button><button class='key' data-key='5'>5<small>МНОП</small></button><button class='key' data-key='6'>6<small>РСТУ</small></button><button class='key' data-key='7'>7<small>ФХЦЧ</small></button><button class='key' data-key='8'>8<small>ШЩЪЫ</small></button><button class='key' data-key='9'>9<small>ЬЭЮЯ</small></button><button class='key' data-key='*'>*<small> </small></button><button class='key' data-key='0'>0<small>ПРОБЕЛ</small></button><button class='key' data-key='#'>#<small> </small></button></div></div>
    </div></div>
    <aside class='features'><div class='section-label'>Вспомнить всё</div><h2>Чем займёмся?</h2><button class='feature' data-mode='snake'><span class='feature-icon'>▦</span><span class='feature-copy'><strong>Змейка</strong><small>Ещё один рекорд?</small></span><span class='feature-arrow'>↗</span></button><button class='feature' data-mode='sms'><span class='feature-icon'>✉</span><span class='feature-copy'><strong>Написать SMS</strong><small>Всего 160 символов</small></span><span class='feature-arrow'>↗</span></button><button class='feature' data-mode='tone'><span class='feature-icon'>♫</span><span class='feature-copy'><strong>Тот самый рингтон</strong><small>Мелодия, которую знают все</small></span><span class='feature-arrow'>↗</span></button><p class='tip'><strong>Подсказка:</strong> выбирай раздел справа или нажимай центральную кнопку телефона. В «Змейке» используй стрелки или клавиши 2, 4, 6, 8.</p></aside>
  </div><footer class='bottom'><span>Сделано с ностальгией</span><span>Знакомо с первого нажатия ✳</span></footer>
</div>`;

const display = document.querySelector('#display');
const leftLabel = document.querySelector('#left-label');
const rightLabel = document.querySelector('#right-label');
const statusLabel = document.querySelector('#status-label');
let mode = 'home';
let sms = '';
let lastTap = { key: '', time: 0, index: 0 };
let snake = [], direction = {x: 1, y: 0}, nextDirection = direction, food = null, score = 0, running = false, gameOver = false;
let audioContext, toneTimer, tonePlaying = false, noteIndex = 0;
const letters = {'1': '1.,!?', '2': 'АБВГ', '3': 'ДЕЖЗ', '4': 'ИЙКЛ', '5': 'МНОП', '6': 'РСТУ', '7': 'ФХЦЧ', '8': 'ШЩЪЫ', '9': 'ЬЭЮЯ', '0': ' ', '*': '*', '#': '#'};
const notes = [659.25,587.33,369.99,415.3,554.37,493.88,293.66,329.63,493.88,440,277.18,329.63,440];

function timeText() { return new Date().toLocaleTimeString('ru-RU', {hour:'2-digit', minute:'2-digit'}); }
function setMode(next) {
  if (mode === 'tone' && next !== 'tone') stopTone();
  if (mode === 'snake' && next !== 'snake') running = false;
  mode = next;
  document.querySelectorAll('.feature').forEach(button => button.classList.toggle('active', button.dataset.mode === mode));
  render();
}
function render() {
  statusLabel.textContent = mode === 'home' ? 'NOKIA' : timeText();
  rightLabel.textContent = 'НАЗАД';
  if (mode === 'home') {
    leftLabel.textContent = 'МЕНЮ';
    display.innerHTML = `<div class='home-screen'><div class='clock'>${timeText()}</div><p>NOKIA 3310</p><p>ПРИВЕТ!</p></div>`;
  } else if (mode === 'snake') {
    leftLabel.textContent = running ? 'ПАУЗА' : 'СТАРТ';
    display.innerHTML = `<div class='screen-title'>ЗМЕЙКА</div><div class='game-row'><canvas id='game' width='100' height='80' aria-label='Игровое поле Змейки'></canvas><div class='game-meta'>СЧЁТ<br><strong id='score'>${score}</strong><br><span id='game-state'>${gameOver ? 'КОНЕЦ ИГРЫ' : running ? 'ИГРА' : 'НАЖМИ ●'}</span></div></div>`;
    drawGame();
  } else if (mode === 'sms') {
    leftLabel.textContent = 'СОХРАНИТЬ';
    display.innerHTML = `<div class='screen-title'>НОВОЕ СООБЩЕНИЕ</div><textarea class='sms-box' maxlength='160' aria-label='Текст SMS' placeholder='Напиши что-нибудь...'></textarea><div class='sms-bottom'><span id='sms-message'>ЧЕРНОВИК</span><span id='sms-count'></span></div>`;
    const field = display.querySelector('textarea');
    field.value = sms;
    field.addEventListener('input', () => { sms = field.value; lastTap.key = ''; updateSms(); });
    updateSms();
  } else {
    leftLabel.textContent = tonePlaying ? 'СТОП' : 'ИГРАТЬ';
    display.innerHTML = `<div class='screen-title'>РИНГТОН</div><div class='tone-bars ${tonePlaying ? 'playing' : ''}' aria-label='Визуализатор мелодии'><i style='height:18px'></i><i style='height:32px'></i><i style='height:24px'></i><i style='height:42px'></i><i style='height:30px'></i><i style='height:20px'></i><i style='height:36px'></i><i style='height:17px'></i></div><p class='screen-hint'>${tonePlaying ? 'ВОСПРОИЗВЕДЕНИЕ...' : 'НАЖМИ ● ДЛЯ ПРОСЛУШИВАНИЯ'}</p>`;
  }
}
function updateSms(message) {
  const count = document.querySelector('#sms-count');
  if (count) count.textContent = `${sms.length}/160`;
  const label = document.querySelector('#sms-message');
  if (label) label.textContent = message || 'ЧЕРНОВИК';
}
function placeFood() {
  const free = [];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 20; x++) if (!snake.some(part => part.x === x && part.y === y)) free.push({x,y});
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}
function resetGame() {
  snake = [{x:7,y:8},{x:6,y:8},{x:5,y:8}];
  direction = {x:1,y:0}; nextDirection = direction; score = 0; gameOver = false; food = placeFood();
}
function drawGame() {
  const canvas = document.querySelector('#game');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#b1c496'; ctx.fillRect(0,0,100,80);
  ctx.fillStyle = '#324d38';
  snake.forEach(part => ctx.fillRect(part.x * 5, part.y * 5, 4, 4));
  if (food) { ctx.fillStyle = '#58744e'; ctx.fillRect(food.x * 5, food.y * 5, 4, 4); }
}
function stepGame() {
  if (mode !== 'snake' || !running) return;
  direction = nextDirection;
  const head = {x:snake[0].x + direction.x, y:snake[0].y + direction.y};
  const eating = food && head.x === food.x && head.y === food.y;
  const body = eating ? snake : snake.slice(0, -1);
  if (head.x < 0 || head.x >= 20 || head.y < 0 || head.y >= 16 || body.some(part => part.x === head.x && part.y === head.y)) { running = false; gameOver = true; render(); return; }
  snake.unshift(head);
  if (eating) { score++; food = placeFood(); if (!food) { running = false; gameOver = true; } } else snake.pop();
  if (gameOver) render(); else { document.querySelector('#score').textContent = score; drawGame(); }
}
function turn(x, y) {
  if (mode !== 'snake' || !running) return;
  if (x !== -direction.x || y !== -direction.y) nextDirection = {x,y};
}
function stopTone() {
  clearInterval(toneTimer); toneTimer = null; tonePlaying = false;
}
function playNote() {
  if (!audioContext || !tonePlaying) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  oscillator.type = 'square'; oscillator.frequency.value = notes[noteIndex++ % notes.length];
  gain.gain.setValueAtTime(0.0001, now); gain.gain.exponentialRampToValueAtTime(0.07, now + 0.01); gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
  oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(now); oscillator.stop(now + 0.2);
}
function select() {
  if (mode === 'home') { resetGame(); setMode('snake'); }
  else if (mode === 'snake') { if (gameOver) resetGame(); running = !running; render(); }
  else if (mode === 'sms') { lastTap.key = ''; updateSms(sms.trim() ? 'ЧЕРНОВИК СОХРАНЁН' : 'НАПИШИ ТЕКСТ'); }
  else if (tonePlaying) { stopTone(); render(); }
  else {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) { display.querySelector('.screen-hint').textContent = 'ЗВУК НЕ ПОДДЕРЖИВАЕТСЯ'; return; }
      audioContext = audioContext || new Audio(); audioContext.resume(); noteIndex = 0; tonePlaying = true; playNote(); toneTimer = setInterval(playNote, 220); render();
    } catch (error) { display.querySelector('.screen-hint').textContent = 'ЗВУК НЕДОСТУПЕН'; }
  }
}
function pressKey(key) {
  if (mode === 'snake') {
    const moves = {'2':[0,-1], '4':[-1,0], '6':[1,0], '8':[0,1]};
    if (moves[key]) turn(...moves[key]);
    if (key === '5') select();
  } else if (mode === 'sms') {
    const chars = letters[key]; if (!chars) return;
    const now = Date.now();
    if (lastTap.key === key && now - lastTap.time < 900 && sms.length) { lastTap.index = (lastTap.index + 1) % chars.length; sms = sms.slice(0,-1) + chars[lastTap.index]; }
    else if (sms.length < 160) { lastTap.index = 0; sms += chars[0]; }
    lastTap.key = key; lastTap.time = now;
    display.querySelector('textarea').value = sms; updateSms();
  } else if (mode === 'home') {
    if (key === '1') { resetGame(); setMode('snake'); }
    if (key === '2') setMode('sms');
    if (key === '3') setMode('tone');
  }
}
app.addEventListener('click', event => {
  const feature = event.target.closest('[data-mode]');
  if (feature) { if (feature.dataset.mode === 'snake') resetGame(); setMode(feature.dataset.mode); return; }
  const key = event.target.closest('[data-key]');
  if (key) { pressKey(key.dataset.key); return; }
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'back') setMode('home');
  if (action === 'select') select();
  if (action === 'delete' && mode === 'sms') { sms = sms.slice(0,-1); lastTap.key = ''; display.querySelector('textarea').value = sms; updateSms(); }
});
document.addEventListener('keydown', event => {
  if (event.target.matches('textarea')) return;
  const moves = {ArrowUp:[0,-1], ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowDown:[0,1]};
  if (mode === 'snake' && moves[event.key]) { event.preventDefault(); turn(...moves[event.key]); }
  else if (mode === 'snake' && event.key === ' ') { event.preventDefault(); select(); }
});
resetGame(); render();
setInterval(stepGame, 150);
setInterval(() => { if (mode === 'home') render(); else statusLabel.textContent = timeText(); }, 30000);
