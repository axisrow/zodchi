const lcd = document.querySelector('#lcd');
const ctx = lcd.getContext('2d');
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const modes = ['snake', 'sms', 'ring'];
const titles = ['Змейка', 'SMS', 'Рингтон'];
const keypad = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
const letters = ['.,?!1', 'АБВГ2', 'ДЕЁЖЗ3', 'ИЙКЛ4', 'МНОП5', 'РСТУ6', 'ФХЦЧ7', 'ШЩЪЫ8', 'ЬЭЮЯ9', '', ' 0', ''];
const labels = ['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ', '+', '␣', ''];
document.querySelector('#keypad').innerHTML = keypad.map((key, index) =>
  `<button data-key="${key}" aria-label="${key} ${letters[index].trim()}">${key}<small>${labels[index]}</small></button>`
).join('');

let screen = 'home';
let selection = 0;
let message = '';
let lastKey = '';
let lastTime = 0;
let letterIndex = 0;
let lowercase = false;
let snake, direction, nextDirection, food, snakeState, score, snakeTimer;
let audioContext, oscillator, ringTimer, noteIndex = -1;
const tune = [[76,2],[74,2],[66,4],[68,4],[73,2],[71,2],[62,4],[64,4],[71,2],[69,2],[61,4],[64,4],[69,8]];

function box(x, y, width, height, color = '#26381d') {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

function write(value, x, y, size = 10, color = '#26381d', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

function draw() {
  box(0, 0, 168, 96, '#bdce88');
  for (let y = 0; y < 96; y += 2) box(0, y, 168, 1, '#283d1709');
  box(0, 0, 168, 2, '#647b4550');
  box(0, 0, 2, 96, '#647b4550');
  const footer = (left, right) => {
    box(6, 79, 156, 1, '#758951');
    write(left, 7, 91);
    write(right, 161, 91, 10, '#26381d', 'right');
  };
  if (screen === 'home') {
    for (let i = 0; i < 4; i++) box(8 + i * 4, 17 - i * 3, 3, 3 + i * 3);
    box(144, 9, 15, 8);
    box(159, 11, 2, 4);
    box(145, 10, 13, 6, '#bdce88');
    box(146, 11, 10, 4);
    write('NOKIA', 84, 49, 25, '#26381d', 'center');
    write('3310', 84, 66, 12, '#26381d', 'center');
    footer('Меню', '');
  } else if (screen === 'menu') {
    titles.forEach((title, i) => {
      if (i === selection) box(7, 9 + i * 22, 154, 19);
      write(`${i + 1}. ${title}`, 13, 23 + i * 22, 12, i === selection ? '#bdce88' : '#26381d');
    });
    footer('Выбрать', 'C Назад');
  } else if (screen === 'sms') {
    write('SMS', 7, 13, 12);
    write(`${message.length}/160`, 161, 13, 10, '#26381d', 'right');
    box(6, 17, 156, 1, '#758951');
    const visible = (message + '_').match(/.{1,24}/g).slice(-5);
    visible.forEach((line, i) => write(line, 7, 29 + i * 11));
    footer(lowercase ? '# абв' : '# АБВ', '* Назад');
  } else if (screen === 'snake') {
    write(`ЗМЕЙКА   СЧЁТ ${score}`, 8, 11);
    box(5, 15, 158, 62, '#758951');
    box(6, 16, 156, 60, '#bdce88');
    snake.forEach(([x, y]) => box(6 + x * 6, 16 + y * 6, 5, 5));
    if (food) box(7 + food[0] * 6, 17 + food[1] * 6, 4, 4);
    if (snakeState !== 'playing') {
      box(31, 33, 106, 23);
      write(snakeState === 'ready' ? 'Нажми старт' : snakeState === 'won' ? 'Победа!' : 'Игра окончена', 84, 48, 10, '#bdce88', 'center');
    }
    footer(snakeState === 'playing' ? '2 4 6 8 / ↑↓←→' : 'Старт', 'C Назад');
  } else {
    write('NOKIA TUNE', 8, 14, 12);
    tune.forEach(([pitch], i) => {
      const height = 8 + (pitch - 60) * 2;
      box(7 + i * 12, 68 - height, 8, height, i === noteIndex ? '#26381d' : '#839853');
    });
    footer(noteIndex < 0 ? 'Играть' : 'Стоп', 'C Назад');
  }
  lcd.setAttribute('aria-label', screen === 'sms' ? `SMS ${message.length} из 160. ${message}` :
    screen === 'snake' ? `Змейка. Счёт ${score}` :
    screen === 'menu' ? `Меню. ${titles[selection]}` :
    screen === 'ring' ? 'Визуализатор Nokia Tune' : 'Главный экран Nokia 3310');
}

function stopRing() {
  clearTimeout(ringTimer);
  if (oscillator) {
    oscillator.stop();
    oscillator = null;
  }
  noteIndex = -1;
}

function playNote(index) {
  stopRing();
  if (index >= tune.length || screen !== 'ring') {
    draw();
    return;
  }
  noteIndex = index;
  const [pitch, duration] = tune[index];
  if (audioContext) {
    const now = audioContext.currentTime;
    const gain = audioContext.createGain();
    oscillator = audioContext.createOscillator();
    oscillator.type = 'triangle';
    oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    gain.gain.setValueAtTime(0.13, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration * 0.073);
    oscillator.connect(gain).connect(audioContext.destination);
    oscillator.start();
  }
  draw();
  ringTimer = setTimeout(() => playNote(index + 1), duration * 83);
}

function placeFood() {
  const available = [];
  for (let y = 0; y < 10; y++) {
    for (let x = 0; x < 26; x++) {
      if (!snake.some(([sx, sy]) => sx === x && sy === y)) available.push([x, y]);
    }
  }
  food = available[Math.floor(Math.random() * available.length)];
}

function resetSnake() {
  snake = [[7, 5], [6, 5], [5, 5]];
  direction = nextDirection = [1, 0];
  score = 0;
  placeFood();
}

function tick() {
  direction = nextDirection;
  const x = snake[0][0] + direction[0];
  const y = snake[0][1] + direction[1];
  const eats = x === food[0] && y === food[1];
  const body = eats ? snake : snake.slice(0, -1);
  if (x < 0 || x >= 26 || y < 0 || y >= 10 || body.some(([sx, sy]) => x === sx && y === sy)) {
    snakeState = 'lost';
    clearInterval(snakeTimer);
  } else {
    snake.unshift([x, y]);
    if (eats) {
      score += 1;
      placeFood();
      if (!food) {
        snakeState = 'won';
        clearInterval(snakeTimer);
      }
    } else snake.pop();
  }
  draw();
}

function open(target) {
  clearInterval(snakeTimer);
  stopRing();
  lastKey = '';
  screen = target;
  if (modes.includes(target)) selection = modes.indexOf(target);
  if (target === 'snake') {
    resetSnake();
    snakeState = 'ready';
  }
  modeButtons.forEach(button => {
    const active = button.dataset.mode === target;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', active);
  });
  draw();
}

function press(key) {
  if (key === 'clear' && screen === 'sms' && message) {
    message = message.slice(0, -1);
    lastKey = '';
  } else if (key === 'clear' || (key === 'escape' && screen !== 'home') || (key === '*' && screen === 'sms')) {
    if (screen !== 'home') open(screen === 'menu' ? 'home' : 'menu');
  } else if (screen === 'home') {
    if (['select', 'up', 'down'].includes(key)) open('menu');
  } else if (screen === 'menu') {
    if (key === 'select') open(modes[selection]);
    if (key === 'up' || key === 'down') selection = (selection + (key === 'up' ? 2 : 1)) % 3;
    if (['1', '2', '3'].includes(key)) open(modes[Number(key) - 1]);
  } else if (screen === 'snake') {
    const moves = { up: [0,-1], down: [0,1], left: [-1,0], right: [1,0] };
    const move = moves[({2:'up',4:'left',6:'right',8:'down'})[key] || key];
    if (key === 'select' && snakeState !== 'playing') {
      resetSnake();
      snakeState = 'playing';
      snakeTimer = setInterval(tick, 150);
    } else if (move && direction[0] * move[0] + direction[1] * move[1] === 0) nextDirection = move;
  } else if (screen === 'ring' && key === 'select') {
    if (noteIndex >= 0) stopRing();
    else {
      if (window.AudioContext) {
        audioContext ??= new AudioContext();
        audioContext.resume().catch(() => {});
      }
      playNote(0);
    }
  } else if (screen === 'sms') {
    const group = letters[keypad.indexOf(key)];
    if (key === '#') {
      lowercase = !lowercase;
      lastKey = '';
    } else if (key === 'select' || key === 'right') lastKey = '';
    else if (group) {
      const now = Date.now();
      const cycle = key === lastKey && now - lastTime < 850;
      if (cycle || message.length < 160) {
        letterIndex = cycle ? (letterIndex + 1) % group.length : 0;
        const letter = group[letterIndex];
        message = (cycle ? message.slice(0, -1) : message) + (lowercase ? letter.toLowerCase() : letter);
        lastKey = key;
        lastTime = now;
      }
    } else if (/^[а-яёa-z .,!?]$/i.test(key) && message.length < 160) {
      message += key;
      lastKey = '';
    }
  }
  draw();
}

document.querySelector('.phone').addEventListener('click', event => {
  const button = event.target.closest('[data-key]');
  if (button) press(button.dataset.key);
});
modeButtons.forEach(button => button.addEventListener('click', event => {
  open(button.dataset.mode);
  if (event.detail) button.blur();
}));
window.addEventListener('keydown', event => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'select', Escape: 'escape', Backspace: 'clear', Delete: 'clear' };
  const key = keys[event.key] || event.key;
  if ((event.key === 'Enter' || event.key === ' ') && event.target instanceof HTMLButtonElement) return;
  if (!keys[event.key] && !keypad.includes(key) && !(screen === 'sms' && /^[а-яёa-z .,!?]$/i.test(key))) return;
  event.preventDefault();
  press(key);
});
open('home');
