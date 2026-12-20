const screen = document.querySelector('#screen');
const title = document.querySelector('#screen-title');
const soft = document.querySelector('#soft-label');
const hint = document.querySelector('#hint');
const modes = ['snake', 'sms', 'tone'];
const labels = ['Змейка', 'SMS', 'Рингтон'];
let mode = 'menu', selected = 0;

function open(next) {
  clearInterval(gameTimer);
  playing = false;
  stopTone();
  lastTap = null;
  mode = next;
  if (modes.includes(mode)) selected = modes.indexOf(mode);
  document.querySelectorAll('.feature').forEach(button => {
    const active = button.dataset.mode === mode;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  title.textContent = mode === 'menu' ? 'МЕНЮ' : labels[selected].toUpperCase();
  if (mode === 'menu') {
    drawMenu();
    hint.innerHTML = 'Листай меню кнопками <kbd>↑</kbd> <kbd>↓</kbd><br>и нажимай <kbd>Enter</kbd> для выбора.';
  } else if (mode === 'snake') {
    hint.innerHTML = 'Управление: стрелки или <kbd>2</kbd> <kbd>4</kbd> <kbd>6</kbd> <kbd>8</kbd>.<br><kbd>C</kbd> — в меню.';
    resetSnake();
  } else if (mode === 'sms') {
    hint.innerHTML = 'Печатай в поле или нажимай цифру несколько раз для выбора буквы. <kbd>0</kbd> — пробел, <kbd>C</kbd> — стереть, <kbd>Esc</kbd> — в меню.';
    drawSms();
  } else {
    hint.innerHTML = 'Нажми центральную кнопку или <kbd>Enter</kbd>, чтобы включить или остановить мелодию.';
    screen.innerHTML = '<p class="tone-name">♫ Nokia Tune</p><div class="bars" aria-hidden="true">' + '<i></i>'.repeat(13) + '</div><p class="screen-meta" id="tone-state">ОЖИДАНИЕ</p>';
    drawTone(-1);
  }
}

function drawMenu() {
  soft.textContent = 'Выбрать';
  screen.replaceChildren(...labels.map((label, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'menu-item' + (selected === index ? ' chosen' : '');
    button.textContent = (selected === index ? '▸ ' : '  ') + label;
    button.addEventListener('click', () => open(modes[index]));
    return button;
  }));
}

const width = 21, height = 10;
let snake, direction, nextDirection, food, score, best = 0;
let playing = false, gameTimer, turned;
try { best = Number(localStorage.getItem('n3310-best')) || 0; } catch {}
function resetSnake() {
  snake = [{x: 7, y: 5}, {x: 6, y: 5}, {x: 5, y: 5}];
  direction = nextDirection = {x: 1, y: 0};
  turned = false;
  score = 0;
  food = {x: 13, y: 5};
  screen.innerHTML = '<canvas width="84" height="40" aria-label="Игровое поле Змейки"></canvas><p class="screen-meta" id="score"></p>';
  soft.textContent = 'Старт';
  drawSnake();
}
function drawSnake() {
  const ctx = screen.querySelector('canvas').getContext('2d');
  ctx.clearRect(0, 0, 84, 40);
  ctx.fillStyle = '#a4ba80';
  for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) ctx.fillRect(x * 4, y * 4, 1, 1);
  ctx.fillStyle = '#263e23';
  snake.forEach(({x, y}, index) => ctx.fillRect(x * 4, y * 4, index ? 3 : 4, index ? 3 : 4));
  if (food) {
    ctx.fillRect(food.x * 4 + 1, food.y * 4, 2, 4);
    ctx.fillRect(food.x * 4, food.y * 4 + 1, 4, 2);
  }
  document.querySelector('#score').textContent = `СЧЁТ ${score} · РЕКОРД ${best}`;
}
function finishSnake(text) {
  clearInterval(gameTimer);
  playing = false;
  soft.textContent = text;
}
function step() {
  direction = nextDirection;
  turned = false;
  const head = {x: snake[0].x + direction.x, y: snake[0].y + direction.y};
  const eats = food && head.x === food.x && head.y === food.y;
  if (head.x < 0 || head.x >= width || head.y < 0 || head.y >= height || snake.some((part, i) => (eats || i < snake.length - 1) && part.x === head.x && part.y === head.y)) {
    finishSnake('Конец · Ещё?');
    return;
  }
  snake.unshift(head);
  if (eats) {
    score++;
    if (score > best) {
      best = score;
      try { localStorage.setItem('n3310-best', String(best)); } catch {}
    }
    const free = [];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (!snake.some(part => part.x === x && part.y === y)) free.push({x, y});
    food = free[Math.floor(Math.random() * free.length)];
  } else snake.pop();
  drawSnake();
  if (!food) finishSnake('Победа · Ещё?');
}
function snakeKey(key) {
  if (key === 'ok') {
    if (playing) return;
    resetSnake();
    playing = true;
    soft.textContent = 'Игра идёт';
    gameTimer = setInterval(step, 155);
    return;
  }
  const vector = ({up: [0,-1], down: [0,1], left: [-1,0], right: [1,0], 2: [0,-1], 8: [0,1], 4: [-1,0], 6: [1,0]})[key];
  if (!playing || !vector || turned) return;
  const [x, y] = vector;
  if (x * direction.x + y * direction.y === 0) {
    nextDirection = {x, y};
    turned = true;
  }
}

const groups = {'1': '.,!?1', '2': 'АБВГ2', '3': 'ДЕЁЖЗ3', '4': 'ИЙКЛ4', '5': 'МНОП5', '6': 'РСТУ6', '7': 'ФХЦЧ7', '8': 'ШЩЪЫ8', '9': 'ЬЭЮЯ9', '0': ' 0', '*': '*', '#': '#'};
let draft = '', lastTap = null;
function drawSms(message) {
  screen.innerHTML = '<textarea maxlength="160" placeholder="Текст сообщения…" aria-label="Текст SMS"></textarea><p class="screen-meta" id="sms-meta"></p>';
  const input = screen.querySelector('textarea');
  input.value = draft;
  input.addEventListener('input', () => {
    draft = input.value;
    lastTap = null;
    updateSms();
  });
  input.addEventListener('pointerdown', () => { lastTap = null; });
  updateSms(message);
  soft.textContent = 'Сохранить';
}
function updateSms(message) {
  document.querySelector('#sms-meta').textContent = message || `${draft.length} / 160`;
}
function smsKey(key) {
  const input = screen.querySelector('textarea');
  let start = input.selectionStart, end = input.selectionEnd;
  if (key === 'ok') {
    lastTap = null;
    if (!draft.trim()) return updateSms('ВВЕДИ ТЕКСТ');
    try {
      localStorage.setItem('n3310-sms', draft);
      updateSms('ЧЕРНОВИК СОХРАНЁН');
    } catch { updateSms('НЕ УДАЛОСЬ СОХРАНИТЬ'); }
  } else if (key === 'clear') {
    lastTap = null;
    if (!input.value) return open('menu');
    if (start === end && start > 0) start -= Array.from(input.value.slice(0, start)).at(-1).length;
    input.setRangeText('', start, end, 'end');
    draft = input.value;
    updateSms();
  } else if (Object.hasOwn(groups, key)) {
    const now = performance.now();
    const repeat = lastTap && lastTap.key === key && now - lastTap.time < 750 && start === end && start === lastTap.end;
    const letters = groups[key];
    const index = repeat ? (lastTap.index + 1) % letters.length : 0;
    if (repeat) start--;
    if (input.value.length - (end - start) >= 160) return;
    input.setRangeText(letters[index], start, end, 'end');
    lastTap = {key, time: now, index, end: start + 1};
    draft = input.value;
    updateSms();
  }
}
try { draft = (localStorage.getItem('n3310-sms') || '').slice(0, 160); } catch {}

const tune = [[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
let audioContext, toneOn = false, toneFrame = 0, voices = [], toneRun = 0;
function drawTone(index) {
  screen.querySelectorAll('.bars i').forEach((bar, i) => {
    bar.style.height = (index < 0 ? 4 + (i * 3 % 9) : 5 + ((i * 11 + index * 7) % 29)) + 'px';
    bar.style.opacity = index < 0 || i === index ? '1' : '.68';
  });
  soft.textContent = toneOn ? 'Стоп' : 'Играть';
  document.querySelector('#tone-state').textContent = toneOn ? 'ВОСПРОИЗВЕДЕНИЕ' : 'ОЖИДАНИЕ';
}
function stopTone() {
  toneRun++;
  toneOn = false;
  cancelAnimationFrame(toneFrame);
  voices.forEach(voice => { try { voice.stop(); } catch {} });
  voices = [];
}
async function toggleTone() {
  if (toneOn) {
    stopTone();
    drawTone(-1);
    return;
  }
  const run = ++toneRun;
  toneOn = true;
  drawTone(-1);
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    audioContext ||= new Audio();
    await audioContext.resume();
    if (mode !== 'tone' || toneRun !== run) return;
    const start = audioContext.currentTime + 0.04;
    let t = start;
    const times = tune.map(([note, units]) => {
      const duration = units * 0.138;
      const oscillator = audioContext.createOscillator();
      const volume = audioContext.createGain();
      oscillator.type = 'triangle';
      oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
      volume.gain.setValueAtTime(0, t);
      volume.gain.linearRampToValueAtTime(0.13, t + 0.012);
      volume.gain.exponentialRampToValueAtTime(0.001, t + duration * 0.89);
      oscillator.connect(volume).connect(audioContext.destination);
      oscillator.start(t);
      oscillator.stop(t + duration);
      oscillator.onended = () => { oscillator.disconnect(); volume.disconnect(); };
      voices.push(oscillator);
      const from = t;
      t += duration;
      return from;
    });
    function frame() {
      if (mode !== 'tone' || toneRun !== run) return;
      const now = audioContext.currentTime;
      if (now >= t) { stopTone(); drawTone(-1); return; }
      let index = -1;
      while (index + 1 < times.length && now >= times[index + 1]) index++;
      drawTone(index);
      toneFrame = requestAnimationFrame(frame);
    }
    frame();
  } catch {
    if (mode !== 'tone' || toneRun !== run) return;
    stopTone();
    drawTone(-1);
    document.querySelector('#tone-state').textContent = 'ЗВУК НЕДОСТУПЕН';
  }
}

function keyPress(key) {
  if (key === 'back' || (key === 'clear' && mode !== 'sms')) return open('menu');
  if (mode === 'menu') {
    if (key === 'up' || key === '2') selected = (selected + modes.length - 1) % modes.length;
    else if (key === 'down' || key === '8') selected = (selected + 1) % modes.length;
    else if (key === 'ok' || key === '5') return open(modes[selected]);
    drawMenu();
  } else if (mode === 'snake') snakeKey(key);
  else if (mode === 'sms') smsKey(key);
  else if (key === 'ok' || key === '5') toggleTone();
}
document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => open(button.dataset.mode)));
document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => keyPress(button.dataset.key)));
document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  if (event.target instanceof HTMLTextAreaElement && event.key !== 'Escape') return;
  if (event.target.closest('button, a') && (event.key === 'Enter' || event.key === ' ')) return;
  const key = ({ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right', Enter:'ok', Escape:'back', Backspace:'clear', c:'clear', C:'clear', 'с':'clear', 'С':'clear'})[event.key] || (/^[0-9*#]$/.test(event.key) ? event.key : null);
  if (!key) return;
  event.preventDefault();
  if (!event.repeat || key !== 'ok') keyPress(key);
});
open('menu');
