'use strict';

const app = document.querySelector('#app');

app.innerHTML = `
  <div class='phone'>
    <div class='brand'>NOKIA</div>
    <div class='speaker' aria-hidden='true'></div>
    <div class='display-frame'>
      <div class='display-top'>
        <span id='statusText'>Готово</span>
        <span id='clock'>12:00</span>
      </div>
      <div class='screen' id='pixelScreen'>
        <section id='homeScreen' class='screen-panel home-screen active'>
          <div class='home-logo'>3310</div>
          <p class='home-subtitle'>ПИКСЕЛЬНЫЙ ЭКРАН</p>
          <div class='menu-list'>
            <button class='menu-item selected' data-open='snake' type='button'><span class='menu-number'>1</span><span>Змейка</span><span>›</span></button>
            <button class='menu-item' data-open='sms' type='button'><span class='menu-number'>2</span><span>Новое SMS</span><span>›</span></button>
            <button class='menu-item' data-open='ringtone' type='button'><span class='menu-number'>3</span><span>Рингтон</span><span>›</span></button>
          </div>
          <p class='home-hint'>↑ ↓ выберите • OK откройте</p>
        </section>

        <section id='snakeScreen' class='screen-panel'>
          <h2 class='panel-title'><span>ЗМЕЙКА</span><small>ПИКСЕЛИ</small></h2>
          <div class='game-wrap'>
            <canvas id='snakeCanvas' width='180' height='120' aria-label='Игровое поле Змейки'></canvas>
            <div class='game-stats'><span>СЧЁТ: <b id='snakeScore'>0</b></span><span id='snakeMessage'>Игра началась</span></div>
            <button class='lcd-button wide' id='snakeRestart' type='button'>Повторить игру</button>
          </div>
          <p class='feedback'>Стрелки или 2 / 4 / 6 / 8 для движения</p>
        </section>

        <section id='smsScreen' class='screen-panel'>
          <h2 class='panel-title'><span>НОВОЕ SMS</span><small>160</small></h2>
          <textarea id='smsText' maxlength='160' placeholder='Введите сообщение...' aria-label='Текст SMS'></textarea>
          <div class='sms-meta'><span id='charCount'>0/160</span><button class='text-button' id='clearSms' type='button'>Очистить</button></div>
          <button class='lcd-button wide' id='sendSms' type='button'>Отправить SMS</button>
          <p class='feedback' id='smsStatus'>Черновик готов</p>
        </section>

        <section id='ringtoneScreen' class='screen-panel'>
          <h2 class='panel-title'><span>РИНГТОН</span><small>8-BIT</small></h2>
          <p class='tone-intro'>Классический мотив оживает в пиксельном визуализаторе.</p>
          <canvas id='toneCanvas' width='300' height='132' aria-label='Визуализатор классического рингтона'></canvas>
          <div class='tone-meta'><span id='toneNote'>Готово</span><span id='toneStatus'>Пауза</span></div>
          <button class='lcd-button wide' id='toggleTone' type='button'>▶ Играть</button>
        </section>
      </div>
    </div>

    <div class='keypad'>
      <div class='soft-row'>
        <button class='hardware-key' data-back type='button'>Назад</button>
        <div class='dpad' aria-label='Навигация'>
          <button class='nav-key nav-up' data-direction='up' type='button' aria-label='Вверх'>▲</button>
          <button class='nav-key nav-left' data-direction='left' type='button' aria-label='Влево'>◀</button>
          <button class='nav-key nav-ok' data-action='open' type='button'>OK</button>
          <button class='nav-key nav-right' data-direction='right' type='button' aria-label='Вправо'>▶</button>
          <button class='nav-key nav-down' data-direction='down' type='button' aria-label='Вниз'>▼</button>
        </div>
        <button class='hardware-key' data-action='menu' type='button'>Меню</button>
      </div>
      <div class='number-grid'>
        <button class='number-key' data-key='1' type='button'>1<span>.,?!</span></button>
        <button class='number-key' data-key='2' type='button'>2<span>ABC</span></button>
        <button class='number-key' data-key='3' type='button'>3<span>DEF</span></button>
        <button class='number-key' data-key='4' type='button'>4<span>GHI</span></button>
        <button class='number-key' data-key='5' type='button'>5<span>JKL</span></button>
        <button class='number-key' data-key='6' type='button'>6<span>MNO</span></button>
        <button class='number-key' data-key='7' type='button'>7<span>PQRS</span></button>
        <button class='number-key' data-key='8' type='button'>8<span>TUV</span></button>
        <button class='number-key' data-key='9' type='button'>9<span>WXYZ</span></button>
        <button class='number-key' data-key='*' type='button'>*</button>
        <button class='number-key' data-key='0' type='button'>0<span>+</span></button>
        <button class='number-key' data-key='#' type='button'>#</button>
      </div>
    </div>
  </div>
`;

const statusText = document.querySelector('#statusText');
const clock = document.querySelector('#clock');
const panels = Array.from(document.querySelectorAll('.screen-panel'));
const menuItems = Array.from(document.querySelectorAll('.menu-item'));
let currentScreen = 'home';
let menuIndex = 0;

const statusByScreen = {
  home: 'Готово',
  snake: 'Игра',
  sms: 'Сообщение',
  ringtone: 'Рингтон'
};

function showScreen(name) {
  currentScreen = name;
  panels.forEach(panel => {
    panel.classList.toggle('active', panel.id === name + 'Screen');
  });
  statusText.textContent = statusByScreen[name] || 'Готово';
  if (name === 'snake') {
    startSnake();
  } else {
    stopSnake();
  }
  if (name === 'ringtone') {
    drawTone();
  } else if (tonePlaying) {
    stopTone();
  }
}

function updateClock() {
  const now = new Date();
  clock.textContent = now.toLocaleTimeString('ru-RU', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function setMenuFocus(index) {
  menuIndex = (index + menuItems.length) % menuItems.length;
  menuItems.forEach((item, itemIndex) => {
    item.classList.toggle('selected', itemIndex === menuIndex);
  });
}

function activateCurrent() {
  if (currentScreen === 'home') {
    menuItems[menuIndex].click();
  } else if (currentScreen === 'snake') {
    snakeRestart.click();
  }
}

menuItems.forEach((item, index) => {
  item.addEventListener('click', () => {
    setMenuFocus(index);
    showScreen(item.dataset.open);
  });
});

document.querySelectorAll('[data-back]').forEach(button => {
  button.addEventListener('click', () => showScreen('home'));
});

document.querySelectorAll('[data-action]').forEach(button => {
  button.addEventListener('click', () => {
    if (button.dataset.action === 'menu') {
      showScreen('home');
    }
    if (button.dataset.action === 'open') {
      activateCurrent();
    }
  });
});

document.querySelectorAll('[data-direction]').forEach(button => {
  button.addEventListener('click', () => {
    const direction = button.dataset.direction;
    if (currentScreen === 'home' && direction === 'up') {
      setMenuFocus(menuIndex - 1);
    } else if (currentScreen === 'home' && direction === 'down') {
      setMenuFocus(menuIndex + 1);
    } else if (currentScreen === 'snake') {
      const moves = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      if (moves[direction]) {
        setSnakeDirection(moves[direction][0], moves[direction][1]);
      }
    } else if (direction === 'left' && currentScreen !== 'home') {
      showScreen('home');
    } else if (direction === 'right' && currentScreen === 'home') {
      activateCurrent();
    }
  });
});

const snakeCanvas = document.querySelector('#snakeCanvas');
const snakeCtx = snakeCanvas.getContext('2d');
const snakeScore = document.querySelector('#snakeScore');
const snakeMessage = document.querySelector('#snakeMessage');
const snakeRestart = document.querySelector('#snakeRestart');
const cellSize = 10;
const columns = 18;
const rows = 12;
let snake = [];
let food = { x: 12, y: 6 };
let snakeDirection = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let snakeLoop = null;
let score = 0;
let snakeOver = false;

function placeFood() {
  let candidate;
  do {
    candidate = {
      x: Math.floor(Math.random() * columns),
      y: Math.floor(Math.random() * rows)
    };
  } while (snake.some(part => part.x === candidate.x && part.y === candidate.y));
  return candidate;
}

function drawSnake() {
  snakeCtx.fillStyle = '#9bbc0f';
  snakeCtx.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);
  snakeCtx.strokeStyle = '#8aa90c';
  snakeCtx.lineWidth = 1;
  for (let x = 0; x <= columns; x += 1) {
    snakeCtx.beginPath();
    snakeCtx.moveTo(x * cellSize + .5, 0);
    snakeCtx.lineTo(x * cellSize + .5, snakeCanvas.height);
    snakeCtx.stroke();
  }
  for (let y = 0; y <= rows; y += 1) {
    snakeCtx.beginPath();
    snakeCtx.moveTo(0, y * cellSize + .5);
    snakeCtx.lineTo(snakeCanvas.width, y * cellSize + .5);
    snakeCtx.stroke();
  }
  snakeCtx.fillStyle = '#63820a';
  snakeCtx.fillRect(food.x * cellSize + 2, food.y * cellSize + 2, 6, 6);
  snake.forEach((part, index) => {
    snakeCtx.fillStyle = index === 0 ? '#132d1a' : '#294d20';
    snakeCtx.fillRect(part.x * cellSize + 1, part.y * cellSize + 1, 8, 8);
    if (index === 0) {
      snakeCtx.fillStyle = '#c4d93b';
      snakeCtx.fillRect(part.x * cellSize + 3, part.y * cellSize + 3, 2, 2);
    }
  });
}

function startSnake() {
  stopSnake();
  snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
  snakeDirection = { x: 1, y: 0 };
  nextDirection = { x: 1, y: 0 };
  score = 0;
  snakeOver = false;
  food = placeFood();
  snakeScore.textContent = score;
  snakeMessage.textContent = 'Игра началась';
  drawSnake();
  snakeLoop = window.setInterval(snakeTick, 180);
}

function stopSnake() {
  if (snakeLoop !== null) {
    window.clearInterval(snakeLoop);
    snakeLoop = null;
  }
}

function setSnakeDirection(x, y) {
  if (snakeDirection.x + x === 0 && snakeDirection.y + y === 0) {
    return;
  }
  nextDirection = { x, y };
}

function snakeTick() {
  if (snakeOver) {
    return;
  }
  snakeDirection = nextDirection;
  const head = snake[0];
  const nextHead = { x: head.x + snakeDirection.x, y: head.y + snakeDirection.y };
  const hitsWall = nextHead.x < 0 || nextHead.x >= columns || nextHead.y < 0 || nextHead.y >= rows;
  const hitsSelf = snake.some(part => part.x === nextHead.x && part.y === nextHead.y);
  if (hitsWall || hitsSelf) {
    snakeOver = true;
    stopSnake();
    snakeMessage.textContent = 'Конец игры';
    drawSnake();
    return;
  }
  snake.unshift(nextHead);
  if (nextHead.x === food.x && nextHead.y === food.y) {
    score += 1;
    food = placeFood();
    snakeScore.textContent = score;
  } else {
    snake.pop();
  }
  drawSnake();
}

snakeRestart.addEventListener('click', startSnake);

const smsText = document.querySelector('#smsText');
const charCount = document.querySelector('#charCount');
const clearSms = document.querySelector('#clearSms');
const sendSms = document.querySelector('#sendSms');
const smsStatus = document.querySelector('#smsStatus');

function updateSmsCounter() {
  charCount.textContent = smsText.value.length + '/160';
}

smsText.addEventListener('input', updateSmsCounter);
clearSms.addEventListener('click', () => {
  smsText.value = '';
  smsStatus.textContent = 'Черновик очищен';
  updateSmsCounter();
  smsText.focus();
});
sendSms.addEventListener('click', () => {
  if (!smsText.value.trim()) {
    smsStatus.textContent = 'Введите текст сообщения';
    smsText.focus();
    return;
  }
  smsStatus.textContent = 'SMS подготовлено к отправке';
});

const toneCanvas = document.querySelector('#toneCanvas');
const toneCtx = toneCanvas.getContext('2d');
const toggleTone = document.querySelector('#toggleTone');
const toneNote = document.querySelector('#toneNote');
const toneStatus = document.querySelector('#toneStatus');
const melody = [659, 587, 740, 784, 659, 587, 494, 523, 587, 659, 587, 523, 494, 440];
let tonePlaying = false;
let toneIndex = -1;
let toneTimer = null;
let toneFrame = null;
let audioContext = null;

function drawTone() {
  const width = toneCanvas.width;
  const height = toneCanvas.height;
  toneCtx.fillStyle = '#9bbc0f';
  toneCtx.fillRect(0, 0, width, height);
  toneCtx.strokeStyle = '#8aa90c';
  toneCtx.lineWidth = 1;
  for (let y = 15; y < height - 12; y += 19) {
    toneCtx.beginPath();
    toneCtx.moveTo(0, y + .5);
    toneCtx.lineTo(width, y + .5);
    toneCtx.stroke();
  }
  const slot = width / melody.length;
  const barWidth = slot - 5;
  melody.forEach((frequency, index) => {
    const barHeight = Math.max(18, Math.min(89, 18 + (frequency - 330) / 8));
    const x = index * slot + 2;
    const y = height - barHeight - 10;
    toneCtx.fillStyle = tonePlaying && index === toneIndex ? '#132d1a' : '#63820a';
    toneCtx.fillRect(x, y, barWidth, barHeight);
    toneCtx.fillStyle = '#c4d93b';
    toneCtx.fillRect(x + 3, y + 3, Math.max(1, barWidth - 6), 2);
  });
  toneCtx.fillStyle = '#294d20';
  toneCtx.fillRect(0, height - 8, width, 2);
}

function playToneNote() {
  toneIndex = (toneIndex + 1) % melody.length;
  const frequency = melody[toneIndex];
  toneNote.textContent = frequency + ' Hz';
  if (audioContext) {
    try {
      const now = audioContext.currentTime;
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'square';
      oscillator.frequency.setValueAtTime(frequency, now);
      gain.gain.setValueAtTime(.0001, now);
      gain.gain.exponentialRampToValueAtTime(.055, now + .01);
      gain.gain.exponentialRampToValueAtTime(.0001, now + .2);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + .21);
    } catch (error) {
      audioContext = null;
    }
  }
  drawTone();
}

function animateTone() {
  drawTone();
  if (tonePlaying) {
    toneFrame = window.requestAnimationFrame(animateTone);
  }
}

function startTone() {
  if (tonePlaying) {
    return;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (AudioContextClass && !audioContext) {
    try {
      audioContext = new AudioContextClass();
    } catch (error) {
      audioContext = null;
    }
  }
  if (audioContext && audioContext.state === 'suspended') {
    audioContext.resume();
  }
  tonePlaying = true;
  toneIndex = -1;
  toneStatus.textContent = 'Играет';
  toggleTone.textContent = '■ Стоп';
  playToneNote();
  toneTimer = window.setInterval(playToneNote, 240);
  toneFrame = window.requestAnimationFrame(animateTone);
}

function stopTone() {
  tonePlaying = false;
  if (toneTimer !== null) {
    window.clearInterval(toneTimer);
    toneTimer = null;
  }
  if (toneFrame !== null) {
    window.cancelAnimationFrame(toneFrame);
    toneFrame = null;
  }
  if (audioContext && audioContext.state === 'running') {
    audioContext.suspend();
  }
  toneStatus.textContent = 'Пауза';
  toggleTone.textContent = '▶ Играть';
  drawTone();
}

toggleTone.addEventListener('click', () => {
  if (tonePlaying) {
    stopTone();
  } else {
    startTone();
  }
});

document.addEventListener('keydown', event => {
  const key = event.key.toLowerCase();
  if (currentScreen === 'snake') {
    const moves = {
      arrowup: [0, -1],
      w: [0, -1],
      arrowdown: [0, 1],
      s: [0, 1],
      arrowleft: [-1, 0],
      a: [-1, 0],
      arrowright: [1, 0],
      d: [1, 0],
      2: [0, -1],
      4: [-1, 0],
      6: [1, 0],
      8: [0, 1]
    };
    if (moves[key]) {
      event.preventDefault();
      setSnakeDirection(moves[key][0], moves[key][1]);
      return;
    }
  }
  if (currentScreen === 'home') {
    if (key === 'arrowup') {
      setMenuFocus(menuIndex - 1);
    } else if (key === 'arrowdown') {
      setMenuFocus(menuIndex + 1);
    } else if (key === 'enter') {
      activateCurrent();
    } else if (key === '1' || key === '2' || key === '3') {
      const destinations = { 1: 'snake', 2: 'sms', 3: 'ringtone' };
      showScreen(destinations[key]);
    }
  }
  if (key === 'escape' && currentScreen !== 'home') {
    showScreen('home');
  }
});

updateClock();
window.setInterval(updateClock, 1000);
drawTone();
showScreen('home');
