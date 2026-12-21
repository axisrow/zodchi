'use strict';

const $ = id => document.getElementById(id);
const featureNames = ['snake', 'sms', 'tone'];
const guides = {
  snake: 'Управляй стрелками или клавишами 2, 4, 6, 8. OK — старт и пауза.',
  sms: 'Печатай на клавиатуре или нажимай цифры несколько раз для выбора буквы. C удаляет символ.',
  tone: 'Нажми OK или кнопку справа, чтобы включить знакомую мелодию.'
};
let currentView = 'snake';
let activeFeature = 'snake';
let menuIndex = 0;
let tonePlaying = false;

function setSoftLabels() {
  $('lcd-left').textContent = currentView === 'menu' ? 'НАЗАД' : 'МЕНЮ';
  const labels = { snake: running ? 'ПАУЗА' : 'СТАРТ', sms: 'ПЕЧАТЬ', tone: tonePlaying ? 'СТОП' : 'СЛУШАТЬ', menu: 'ВЫБОР' };
  $('lcd-right').textContent = labels[currentView];
  $('menu-key').setAttribute('aria-label', currentView === 'menu' ? 'Вернуться из меню' : 'Открыть меню');
}

function renderMenu() {
  document.querySelectorAll('.menu-option').forEach((item, index) => item.classList.toggle('selected', index === menuIndex));
  $('menu-position').textContent = (menuIndex + 1) + '/3';
}

function renderScreen() {
  ['snake', 'sms', 'tone', 'menu'].forEach(name => { $('screen-' + name).hidden = currentView !== name; });
  document.querySelectorAll('[data-feature]').forEach(button => {
    const selected = button.dataset.feature === activeFeature;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
  $('guide-copy').textContent = guides[activeFeature];
  renderMenu();
  setSoftLabels();
}

function selectFeature(name) {
  if (!featureNames.includes(name)) return;
  if (currentView === 'snake' && name !== 'snake') pauseSnake();
  if (currentView === 'tone' && name !== 'tone') stopTone();
  activeFeature = name;
  currentView = name;
  renderScreen();
}

function toggleMenu() {
  if (currentView === 'menu') {
    currentView = activeFeature;
  } else {
    if (currentView === 'snake') pauseSnake();
    if (currentView === 'tone') stopTone();
    menuIndex = featureNames.indexOf(activeFeature);
    currentView = 'menu';
  }
  renderScreen();
}

const canvas = $('snake-canvas');
const ctx = canvas.getContext('2d');
const columns = 24;
const rows = 8;
const cell = 8;
const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
let snake = [];
let food = null;
let direction = directions.right;
let nextDirection = directions.right;
let turnReady = true;
let running = false;
let started = false;
let gameOver = false;
let won = false;
let points = 0;
let gameTimer = null;

function drawSnake() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#293f29';
  snake.forEach(part => ctx.fillRect(part.x * cell + 1, part.y * cell + 1, 6, 6));
  if (snake.length) {
    const head = snake[0];
    ctx.fillStyle = '#b0bf91';
    ctx.fillRect(head.x * cell + (direction.x < 0 ? 2 : 5), head.y * cell + (direction.y > 0 ? 5 : 2), 1, 1);
  }
  if (food) {
    ctx.fillStyle = '#293f29';
    ctx.fillRect(food.x * cell + 1, food.y * cell + 1, 6, 6);
    ctx.clearRect(food.x * cell + 3, food.y * cell + 3, 2, 2);
  }
}

function updateGameUi() {
  $('score').textContent = String(points).padStart(2, '0');
  $('game-hint').textContent = gameOver ? (won ? 'ПОБЕДА · OK — ЕЩЁ РАЗ' : 'КОНЕЦ · OK — ЕЩЁ РАЗ') : running ? 'СТРЕЛКИ ИЛИ 2 4 6 8 — ХОД' : started ? 'ПАУЗА · OK — ПРОДОЛЖИТЬ' : 'OK — НАЧАТЬ ИГРУ';
  setSoftLabels();
}

function resetGame() {
  clearInterval(gameTimer);
  gameTimer = null;
  snake = [{ x: 8, y: 4 }, { x: 7, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 4 }];
  food = { x: 17, y: 4 };
  direction = directions.right;
  nextDirection = directions.right;
  turnReady = true;
  running = false;
  started = false;
  gameOver = false;
  won = false;
  points = 0;
  drawSnake();
  updateGameUi();
}

function findFood() {
  const available = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      if (!snake.some(part => part.x === x && part.y === y)) available.push({ x, y });
    }
  }
  return available.length ? available[Math.floor(Math.random() * available.length)] : null;
}

function tick() {
  direction = nextDirection;
  turnReady = true;
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  const eating = food && head.x === food.x && head.y === food.y;
  const body = eating ? snake : snake.slice(0, -1);
  if (head.x < 0 || head.x >= columns || head.y < 0 || head.y >= rows || body.some(part => part.x === head.x && part.y === head.y)) {
    clearInterval(gameTimer);
    running = false;
    gameOver = true;
    updateGameUi();
    return;
  }
  snake.unshift(head);
  if (eating) {
    points++;
    food = findFood();
    if (!food) {
      clearInterval(gameTimer);
      running = false;
      gameOver = true;
      won = true;
    }
  } else {
    snake.pop();
  }
  drawSnake();
  updateGameUi();
}

function startSnake() {
  if (running) return;
  if (gameOver) resetGame();
  running = true;
  started = true;
  gameTimer = setInterval(tick, 180);
  updateGameUi();
}

function pauseSnake() {
  if (!running) return;
  clearInterval(gameTimer);
  gameTimer = null;
  running = false;
  updateGameUi();
}

function toggleSnake() {
  if (running) pauseSnake();
  else startSnake();
}

function pressDirection(name) {
  if (currentView === 'menu') {
    if (name === 'up' || name === 'left') menuIndex = (menuIndex + 2) % 3;
    if (name === 'down' || name === 'right') menuIndex = (menuIndex + 1) % 3;
    renderMenu();
    return;
  }
  if (currentView === 'sms') {
    if (name === 'left' || name === 'right') {
      const position = Math.max(0, Math.min(smsInput.value.length, smsInput.selectionStart + (name === 'left' ? -1 : 1)));
      smsInput.setSelectionRange(position, position);
      lastTap = null;
    }
    return;
  }
  if (currentView !== 'snake') return;
  if (gameOver) resetGame();
  const next = directions[name];
  if (!next || !turnReady || (next.x === -direction.x && next.y === -direction.y)) return;
  nextDirection = next;
  turnReady = false;
  if (!running) startSnake();
}

const smsInput = $('sms-input');
const smsCharacters = { '1': '.,?!1', '2': 'АБВГ2', '3': 'ДЕЖЗ3', '4': 'ИЙКЛ4', '5': 'МНОП5', '6': 'РСТУ6', '7': 'ФХЦЧ7', '8': 'ШЩЪЫ8', '9': 'ЬЭЮЯ9', '0': ' 0', '*': '*', '#': '#' };
let lastTap = null;

function updateSms() {
  $('sms-count').textContent = smsInput.value.length + '/160';
}

function typePhoneKey(key) {
  const chars = smsCharacters[key];
  if (!chars) return;
  const start = smsInput.selectionStart;
  const end = smsInput.selectionEnd;
  const now = Date.now();
  const cycle = lastTap && chars.length > 1 && lastTap.key === key && now - lastTap.time < 900 && start === end && start === lastTap.at + 1 && smsInput.value.charAt(lastTap.at) === lastTap.char;
  const index = cycle ? (lastTap.index + 1) % chars.length : 0;
  const from = cycle ? start - 1 : start;
  if (smsInput.value.length - (end - from) + 1 > 160) return;
  smsInput.setRangeText(chars[index], from, end, 'end');
  lastTap = { key, index, at: from, char: chars[index], time: now };
  updateSms();
}

function eraseSms() {
  let start = smsInput.selectionStart;
  const end = smsInput.selectionEnd;
  if (start === end && start > 0) start--;
  smsInput.setRangeText('', start, end, 'end');
  lastTap = null;
  updateSms();
}

const pattern = [22, 38, 54, 35, 72, 48, 88, 59, 38, 80, 100, 54, 74, 42, 86, 59, 35, 68, 28];
const waves = [$('screen-wave'), $('side-wave')];
waves.forEach(wave => pattern.forEach(() => wave.appendChild(document.createElement('i'))));
function renderWaves(index) {
  waves.forEach(wave => Array.from(wave.children).forEach((bar, i) => {
    bar.style.height = pattern[(i + (index < 0 ? 0 : index)) % pattern.length] + '%';
    bar.classList.toggle('lit', index >= 0 && i === index % pattern.length);
  }));
}

const notes = [
  [659.25, 180, 'МИ'], [587.33, 180, 'РЕ'], [369.99, 340, 'ФА♯'], [415.30, 340, 'СОЛЬ♯'],
  [554.37, 180, 'ДО♯'], [493.88, 180, 'СИ'], [293.66, 340, 'РЕ'], [329.63, 340, 'МИ'],
  [493.88, 180, 'СИ'], [440.00, 180, 'ЛЯ'], [277.18, 340, 'ДО♯'], [329.63, 340, 'МИ'], [440.00, 650, 'ЛЯ']
];
let audioContext = null;
let activeOscillator = null;
let toneTimer = null;
let toneToken = 0;

function updateToneUi() {
  $('tone-shortcut').textContent = tonePlaying ? '■' : '▶';
  $('tone-shortcut').setAttribute('aria-label', tonePlaying ? 'Остановить рингтон' : 'Воспроизвести рингтон');
  $('tone-shortcut').setAttribute('aria-pressed', String(tonePlaying));
  $('side-tone-state').textContent = tonePlaying ? 'ИГРАЕТ' : 'PLAY';
  setSoftLabels();
}

function stopTone(hint) {
  toneToken++;
  clearTimeout(toneTimer);
  toneTimer = null;
  if (activeOscillator) {
    try { activeOscillator.stop(); } catch (error) { /* Уже остановлен. */ }
    activeOscillator = null;
  }
  tonePlaying = false;
  $('tone-hint').textContent = hint || 'OK — СЛУШАТЬ';
  $('tone-note').textContent = '♪ КЛАССИКА';
  renderWaves(-1);
  updateToneUi();
}

function playToneStep(index, token) {
  if (!tonePlaying || token !== toneToken) return;
  if (index >= notes.length) {
    stopTone('OK — ПОВТОРИТЬ');
    return;
  }
  const note = notes[index];
  $('tone-note').textContent = '♪ ' + note[2];
  renderWaves(index);
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const now = audioContext.currentTime;
  const length = note[1] / 1000;
  oscillator.type = 'triangle';
  oscillator.frequency.setValueAtTime(note[0], now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + length * .85);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.onended = () => {
    if (activeOscillator === oscillator) activeOscillator = null;
    oscillator.disconnect();
    gain.disconnect();
  };
  activeOscillator = oscillator;
  oscillator.start(now);
  oscillator.stop(now + length * .9);
  toneTimer = setTimeout(() => playToneStep(index + 1, token), note[1]);
}

async function startTone() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    stopTone('ЗВУК НЕДОСТУПЕН');
    return;
  }
  const token = ++toneToken;
  tonePlaying = true;
  $('tone-hint').textContent = 'OK — СТОП';
  updateToneUi();
  try {
    if (!audioContext) audioContext = new AudioContextClass();
    if (audioContext.state === 'suspended') await audioContext.resume();
    if (tonePlaying && token === toneToken) playToneStep(0, token);
  } catch (error) {
    if (token === toneToken) stopTone('ЗВУК НЕДОСТУПЕН');
  }
}

function toggleTone() {
  if (tonePlaying) stopTone();
  else startTone();
}

function pressOk() {
  if (currentView === 'menu') selectFeature(featureNames[menuIndex]);
  else if (currentView === 'snake') toggleSnake();
  else if (currentView === 'sms') smsInput.focus();
  else if (currentView === 'tone') toggleTone();
}

function pressClear() {
  if (currentView === 'menu') toggleMenu();
  else if (currentView === 'snake') resetGame();
  else if (currentView === 'sms') eraseSms();
  else if (currentView === 'tone') stopTone();
}

function pressDigit(key) {
  if (currentView === 'menu') {
    const index = Number(key) - 1;
    if (index >= 0 && index < featureNames.length && key !== '0') selectFeature(featureNames[index]);
  } else if (currentView === 'sms') {
    typePhoneKey(key);
  } else if (currentView === 'snake') {
    const movement = { '2': 'up', '4': 'left', '6': 'right', '8': 'down' };
    if (movement[key]) pressDirection(movement[key]);
    else if (key === '5') toggleSnake();
  } else if (currentView === 'tone' && key === '5') {
    toggleTone();
  }
}

document.querySelectorAll('[data-feature]').forEach(button => button.addEventListener('click', () => selectFeature(button.dataset.feature)));
document.querySelectorAll('[data-dir]').forEach(button => button.addEventListener('click', () => pressDirection(button.dataset.dir)));
document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => pressDigit(button.dataset.key)));
$('menu-key').addEventListener('click', toggleMenu);
$('ok-key').addEventListener('click', pressOk);
$('clear-key').addEventListener('click', pressClear);
$('tone-shortcut').addEventListener('click', () => {
  if (currentView !== 'tone') selectFeature('tone');
  toggleTone();
});
smsInput.addEventListener('input', () => { lastTap = null; updateSms(); });

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target === smsInput) {
    if (event.key === 'Escape') smsInput.blur();
    return;
  }
  const arrows = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  if (arrows[event.key]) {
    event.preventDefault();
    pressDirection(arrows[event.key]);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    toggleMenu();
  } else if (event.key === 'Backspace') {
    event.preventDefault();
    pressClear();
  } else if (event.key === 'Enter' || event.key === ' ') {
    if (event.target.closest('button')) return;
    event.preventDefault();
    pressOk();
  } else if (/^[0-9*#]$/.test(event.key)) {
    event.preventDefault();
    pressDigit(event.key);
  }
});

resetGame();
updateSms();
renderWaves(-1);
renderScreen();
