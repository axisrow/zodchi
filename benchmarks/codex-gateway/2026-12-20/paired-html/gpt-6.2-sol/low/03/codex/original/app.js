const screen = document.querySelector('#screen');
const action = document.querySelector('#action');
const hint = document.querySelector('#hint');
const groups = [' ', '.,!?', 'АБВГ', 'ДЕЁЖЗ', 'ИЙКЛ', 'МНОП', 'РСТУ', 'ФХЦЧ', 'ШЩЪЫ', 'ЬЭЮЯ'];
const legends = ['␣', '.,!?', 'АБВГ', 'ДЕЖЗ', 'ИЙКЛ', 'МНОП', 'РСТУ', 'ФХЦЧ', 'ШЩЪЫ', 'ЬЭЮЯ'];
let mode, timer, audio, oscillator, playback, animation;
let draft = '', lastKey = null, lastTime = 0, cycle = 0, caret = 0;
let snake, direction, next, food, score, running, message;
let canvas, ctx;
const vectors = {up:[0,-1], down:[0,1], left:[-1,0], right:[1,0]};
const notes = [76,74,66,68,73,71,62,64,71,69,61,64,69];
const lengths = [1,1,2,2,1,1,2,2,1,1,2,2,4];

function makeCanvas() {
  canvas = document.createElement('canvas');
  canvas.width = 84;
  canvas.height = 40;
  ctx = canvas.getContext('2d');
  screen.replaceChildren(canvas);
}

function stop() {
  clearInterval(timer);
  cancelAnimationFrame(animation);
  if (oscillator) {
    oscillator.disconnect();
    oscillator = null;
  }
  playback = null;
  running = false;
}

function show(name) {
  stop();
  mode = name;
  lastKey = null;
  document.querySelectorAll('[data-mode]').forEach(button => {
    const active = button.dataset.mode === name;
    button.classList.toggle('selected', active);
    button.setAttribute('aria-pressed', active);
  });
  document.querySelector('#screen-title').textContent = {snake:'ЗМЕЙКА', sms:'НОВОЕ SMS', tone:'NOKIA TUNE', menu:'МЕНЮ'}[name];
  action.textContent = {snake:'Старт', sms:'Готово', tone:'Играть', menu:'Выбрать'}[name];
  hint.innerHTML = {
    snake:'↑ ↓ ← → <b>Движение</b> <kbd>Enter</kbd> <b>Старт</b>',
    sms:'<kbd>0–9</kbd> <b>Набор</b> <kbd>*</kbd> <b>Удалить</b>',
    tone:'<kbd>Enter</kbd> <b>Играть / Стоп</b>',
    menu:'<kbd>Enter</kbd> <b>Выбрать режим</b>'
  }[name];
  if (name === 'snake') {
    resetSnake();
    message = '';
    drawSnake();
  } else if (name === 'sms') {
    screen.innerHTML = '<div class="sms-box"><textarea maxlength="160" placeholder="Введите сообщение" aria-label="Текст SMS"></textarea><small></small></div>';
    const field = screen.querySelector('textarea');
    field.value = draft;
    field.addEventListener('input', () => {
      draft = field.value;
      lastKey = null;
      count();
    });
    count();
  } else if (name === 'tone') {
    makeCanvas();
    drawTone(-1);
  } else {
    screen.textContent = 'Змейка · SMS · Рингтон';
  }
}

function resetSnake() {
  makeCanvas();
  snake = [[7,5],[6,5],[5,5],[4,5]];
  direction = next = vectors.right;
  food = [14,5];
  score = 0;
}

function drawSnake() {
  ctx.clearRect(0,0,84,40);
  ctx.fillStyle = '#344927';
  for (let x = 1; x < 84; x += 4) {
    for (let y = 1; y < 40; y += 4) {
      ctx.globalAlpha = .23;
      ctx.fillRect(x,y,1,1);
    }
  }
  ctx.globalAlpha = 1;
  snake.forEach(([x,y]) => ctx.fillRect(x*4,y*4,4,4));
  ctx.fillRect(food[0]*4+1,food[1]*4+1,2,2);
  screen.querySelector('.overlay')?.remove();
  if (message) {
    const label = document.createElement('span');
    label.className = 'overlay';
    label.textContent = message;
    screen.append(label);
  }
  document.querySelector('#screen-title').textContent = 'ЗМЕЙКА · ' + score;
}

function finishSnake(label) {
  stop();
  message = label + ' · ' + score;
  action.textContent = 'Снова';
  drawSnake();
}

function tick() {
  direction = next;
  const [x,y] = snake[0].map((value,index) => value + direction[index]);
  const eats = x === food[0] && y === food[1];
  if (x < 0 || x >= 21 || y < 0 || y >= 10 ||
      snake.slice(0, eats ? snake.length : -1).some(([a,b]) => a === x && b === y)) {
    finishSnake('Конец игры');
    return;
  }
  snake.unshift([x,y]);
  if (eats) {
    score++;
    const free = [];
    for (let i = 0; i < 210; i++) {
      const cell = [i % 21, Math.floor(i / 21)];
      if (!snake.some(([a,b]) => a === cell[0] && b === cell[1])) free.push(cell);
    }
    if (!free.length) {
      finishSnake('Победа');
      return;
    }
    food = free[Math.floor(Math.random()*free.length)];
  } else {
    snake.pop();
  }
  drawSnake();
}

function count() {
  screen.querySelector('small').textContent = draft.length + '/160';
}

function typeKey(key) {
  const field = screen.querySelector('textarea');
  if (!field) return;
  const start = field.selectionStart;
  const end = field.selectionEnd;
  const now = performance.now();
  if (key === '*') {
    field.setRangeText('', start === end ? Math.max(0,start-1) : start, end, 'end');
    lastKey = null;
  } else {
    const chars = key === '#' ? '\n' : groups[Number(key)];
    const repeat = key !== '#' && key === lastKey && now-lastTime < 850 && start === caret && end === start;
    if (!repeat && draft.length - (end-start) >= 160) return;
    cycle = repeat ? (cycle+1)%chars.length : 0;
    field.setRangeText(chars[cycle], repeat ? start-1 : start, end, 'end');
    lastKey = key;
    lastTime = now;
  }
  caret = field.selectionStart;
  draft = field.value;
  count();
}

function drawTone(index) {
  ctx.clearRect(0,0,84,40);
  ctx.fillStyle = '#344927';
  notes.forEach((note,i) => {
    const height = 6 + (note-60)*1.6;
    ctx.globalAlpha = index < 0 || i === index ? 1 : .35;
    ctx.fillRect(4+i*6, 34-height, 4, height);
  });
  ctx.globalAlpha = 1;
  ctx.fillRect(3,35,78,1);
}

async function playTone() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) {
    screen.textContent = 'Звук недоступен';
    return;
  }
  const attempt = {};
  playback = attempt;
  action.textContent = 'Стоп';
  try {
    audio ??= new Audio();
    await audio.resume();
    if (playback !== attempt) return;
    const gain = audio.createGain();
    gain.connect(audio.destination);
    oscillator = audio.createOscillator();
    oscillator.type = 'triangle';
    oscillator.connect(gain);
    const start = audio.currentTime + .025;
    let end = start;
    const times = notes.map((note,i) => {
      const time = end;
      end += lengths[i]*.125;
      oscillator.frequency.setValueAtTime(440*2**((note-69)/12), time);
      gain.gain.setValueAtTime(0,time);
      gain.gain.linearRampToValueAtTime(.17,time+.012);
      gain.gain.linearRampToValueAtTime(0,end-.016);
      return time;
    });
    oscillator.onended = () => {
      gain.disconnect();
      if (playback === attempt) {
        stop();
        action.textContent = 'Играть';
        drawTone(-1);
      }
    };
    oscillator.start(start);
    oscillator.stop(end);
    function frame() {
      const index = times.findIndex((time,i) => audio.currentTime >= time && audio.currentTime < (times[i+1] ?? end));
      drawTone(index);
      animation = requestAnimationFrame(frame);
    }
    frame();
  } catch {
    if (playback !== attempt) return;
    stop();
    action.textContent = 'Играть';
    screen.textContent = 'Звук недоступен';
  }
}

function press(key) {
  if (key === 'back') {
    if (mode === 'sms' && screen.querySelector('textarea') && draft) typeKey('*');
    else show('menu');
    return;
  }
  if (key === 'action') {
    if (mode === 'snake') {
      if (running) {
        stop();
        message = 'Пауза';
        action.textContent = 'Дальше';
      } else {
        if (message !== 'Пауза') resetSnake();
        message = '';
        running = true;
        timer = setInterval(tick, 165);
        action.textContent = 'Пауза';
      }
      drawSnake();
    } else if (mode === 'tone') {
      if (playback) {
        stop();
        action.textContent = 'Играть';
        drawTone(-1);
      } else {
        makeCanvas();
        playTone();
      }
    } else if (mode === 'sms') {
      if (!screen.querySelector('textarea')) show('sms');
      else if (draft.trim()) {
        screen.textContent = 'Черновик готов';
        action.textContent = 'Править';
      } else screen.querySelector('textarea').focus();
    } else show('snake');
    return;
  }
  if (mode === 'sms' && /^[0-9*#]$/.test(key)) typeKey(key);
  if (mode === 'snake' && running) {
    const vector = vectors[({2:'up',4:'left',6:'right',8:'down'})[key] ?? key];
    if (vector && (direction[0]*vector[0]+direction[1]*vector[1]) !== -1) next = vector;
  }
}

for (const key of '123456789*0#') {
  const button = document.createElement('button');
  button.dataset.key = key;
  button.textContent = key;
  const legend = document.createElement('small');
  legend.textContent = legends[key] ?? (key === '*' ? '⌫' : '↵');
  button.append(legend);
  document.querySelector('#keypad').append(button);
}
document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => press(button.dataset.key)));
document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', () => show(button.dataset.mode)));
action.addEventListener('click', () => press('action'));
document.querySelector('#back').addEventListener('click', () => show('menu'));
document.addEventListener('keydown', event => {
  if (event.target instanceof HTMLTextAreaElement || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) return;
  const key = ({Enter:'action',Escape:'back',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Backspace:'*'})[event.key] ?? event.key;
  if (['action','back', ...Object.keys(vectors)].includes(key) || /^[0-9*#]$/.test(key)) {
    event.preventDefault();
    press(key);
  }
});
show('snake');
