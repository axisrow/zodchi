'use strict';

const $ = id => document.getElementById(id);
const modes = ['snake', 'sms', 'tone'];
const titles = {snake: 'ЗМЕЙКА', sms: 'SMS', tone: 'РИНГТОН'};
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const lcdButtons = [...document.querySelectorAll('[data-lcd-mode]')];
const physicalKeys = [...document.querySelectorAll('[data-key]')];
const canvas = $('pixels');
const pixels = canvas.getContext('2d');
const ink = '#293b1c';
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let mode = 'snake';
let menu = false;
let menuIndex = 0;

// Змейка: каждая клетка занимает 4 × 4 пикселя LCD.
const columns = 18, rows = 7;
const directions = {up: [0,-1], down: [0,1], left: [-1,0], right: [1,0]};
const directionKeys = {'2':'up', '4':'left', '6':'right', '8':'down'};
let snake, food, direction, nextDirection;
let phase = 'idle';
let gameTimer = 0;
let score = 0, record = 0;
try { record = Math.max(0, Number(localStorage.getItem('n3310-snake-record')) || 0); } catch {}

function resetSnake() {
  snake = [[11,3],[10,3],[9,3],[8,3],[8,4],[8,5],[7,5],[6,5],[5,5]];
  food = [14,2];
  direction = nextDirection = directions.right;
  score = 0;
}

function drawSnake() {
  if (!pixels) return;
  pixels.clearRect(0, 0, 84, 48);
  pixels.fillStyle = '#293b1c68';
  pixels.fillRect(6, 9, 72, 1);
  pixels.fillRect(6, 38, 72, 1);
  pixels.fillRect(5, 10, 1, 28);
  pixels.fillRect(78, 10, 1, 28);
  pixels.fillStyle = '#293b1c24';
  for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) pixels.fillRect(7 + x*4, 11 + y*4, 1, 1);
  pixels.fillStyle = ink;
  for (const [x, y] of snake) pixels.fillRect(6 + x*4, 10 + y*4, 4, 4);
  const [hx, hy] = snake[0];
  const fx = direction[0] === 1 ? 2 : 1, fy = direction[1] === 1 ? 2 : 1;
  pixels.clearRect(6 + hx*4 + fx, 10 + hy*4 + fy, 1, 1);
  if (food) {
    const [x,y] = food;
    pixels.fillRect(7 + x*4, 10 + y*4, 2, 4);
    pixels.fillRect(6 + x*4, 11 + y*4, 4, 2);
    pixels.clearRect(7 + x*4, 11 + y*4, 1, 1);
  }
}

function saveRecord() {
  if (score <= record) return;
  record = score;
  try { localStorage.setItem('n3310-snake-record', String(record)); } catch {}
}

function putFood() {
  const free = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
    if (!snake.some(([sx,sy]) => sx === x && sy === y)) free.push([x,y]);
  }
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}

function snakeTick() {
  if (phase !== 'running') return;
  direction = nextDirection;
  const x = snake[0][0] + direction[0], y = snake[0][1] + direction[1];
  const eating = food && x === food[0] && y === food[1];
  if (x < 0 || y < 0 || x >= columns || y >= rows || snake.some(([sx,sy], i) => (eating || i < snake.length-1) && x === sx && y === sy)) {
    phase = 'over';
    render();
    return;
  }
  snake.unshift([x,y]);
  if (eating) {
    score++;
    saveRecord();
    food = putFood();
    if (!food) phase = 'won';
    render();
  } else {
    snake.pop();
    drawSnake();
  }
  if (phase === 'running') gameTimer = window.setTimeout(snakeTick, Math.max(75, 181 - score*5));
}

function pauseSnake() {
  if (phase !== 'running') return;
  window.clearTimeout(gameTimer);
  phase = 'paused';
}

function toggleSnake() {
  if (phase === 'running') pauseSnake();
  else {
    if (phase !== 'paused') resetSnake();
    phase = 'running';
    gameTimer = window.setTimeout(snakeTick, 181);
  }
  render();
}

function steer(key) {
  const delta = directions[key];
  if (!delta || phase !== 'running') return;
  if (delta[0] !== -direction[0] || delta[1] !== -direction[1]) nextDirection = delta;
}

// SMS: повторное нажатие той же клавиши меняет последнюю букву.
const alphabets = [
  [' ', '.,?!', 'АБВГ', 'ДЕЁЖЗ', 'ИЙКЛ', 'МНОП', 'РСТУ', 'ФХЦЧ', 'ШЩЪЫ', 'ЬЭЮЯ'],
  [' ', '.,?!', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ'],
  ['0','1','2','3','4','5','6','7','8','9']
];
let sms = '';
let layout = 0, upper = true, preview = false;
let pending = null, smsTimer = 0;

function commitSms() {
  window.clearTimeout(smsTimer);
  pending = null;
}

function appendSms(text) {
  commitSms();
  if (sms.length + text.length <= 160) sms += text;
  preview = false;
  render();
}

function tapSms(key) {
  if (key === '*' || key === '#') {
    commitSms();
    if (key === '*') layout = (layout + 1) % alphabets.length;
    else upper = !upper;
    render();
    return;
  }
  const set = alphabets[layout][Number(key)];
  if (set === undefined) return;
  if (set.length === 1) { appendSms(set); return; }
  const same = pending && pending.key === key;
  const index = same ? (pending.index + 1) % set.length : 0;
  if (!same && sms.length >= 160) return;
  commitSms();
  const letter = upper ? set[index] : set[index].toLowerCase();
  sms = (same ? sms.slice(0,-1) : sms) + letter;
  preview = false;
  pending = {key, index};
  smsTimer = window.setTimeout(commitSms, 760);
  render();
}

function deleteSms() {
  commitSms();
  sms = sms.slice(0,-1);
  preview = false;
  render();
}

function togglePreview() {
  commitSms();
  if (sms.trim()) preview = !preview;
  render();
}

// Nokia Tune: один голос, короткая огибающая и анализ звучащего сигнала.
const tune = [[88,1],[86,1],[78,2],[80,2],[85,1],[83,1],[74,2],[76,2],[83,1],[81,1],[73,2],[76,2],[81,4]];
const beat = 60 / 225 / 2;
const idleBars = [2,3,5,8,12,17,10,5,8,14,19,12,6,4,7,10,5,3,2];
const bars = idleBars.map(() => {
  const bar = document.createElement('i');
  $('wave').append(bar);
  return bar;
});
let audio, analyser, bins, voice = null;
let tonePlaying = false, toneError = false, toneFrame = 0, toneToken = 0;

function drawTone(levels = idleBars) {
  if (pixels) {
    pixels.clearRect(0, 0, 84, 48);
    pixels.fillStyle = '#293b1c60';
    pixels.fillRect(5, 37, 74, 1);
    pixels.fillStyle = ink;
  }
  levels.forEach((value,i) => {
    if (pixels) pixels.fillRect(5 + i*4, 37 - value, 2, value);
    bars[i].style.setProperty('--bar', `${3 + value*1.72}px`);
  });
}

function animateTone() {
  if (!tonePlaying || !voice || menu || mode !== 'tone') return;
  analyser.getByteFrequencyData(bins);
  const hzPerBin = audio.sampleRate / analyser.fftSize;
  const levels = idleBars.map((base, i) => {
    const from = Math.floor(400 * Math.pow(1.13, i) / hzPerBin);
    const to = Math.ceil(400 * Math.pow(1.13, i + 1) / hzPerBin);
    let peak = 0;
    for (let j = from; j <= to && j < bins.length; j++) peak = Math.max(peak, bins[j]);
    return Math.max(1, Math.round(peak * 19 / 255), Math.floor(base / 7));
  });
  drawTone(levels);
  toneFrame = window.requestAnimationFrame(animateTone);
}

function stopTone() {
  toneToken++;
  tonePlaying = false;
  window.cancelAnimationFrame(toneFrame);
  if (voice) {
    const oldVoice = voice;
    voice = null;
    try { oldVoice.stop(); } catch {}
  }
}

async function toggleTone() {
  if (tonePlaying) { stopTone(); render(); return; }
  const token = ++toneToken;
  tonePlaying = true;
  toneError = false;
  render();
  try {
    if (!audio) {
      const Engine = window.AudioContext || window.webkitAudioContext;
      if (!Engine) throw new Error('AudioContext');
      audio = new Engine();
      analyser = audio.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = .58;
      analyser.connect(audio.destination);
      bins = new Uint8Array(analyser.frequencyBinCount);
    }
    await audio.resume();
    if (token !== toneToken || mode !== 'tone' || menu) return;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    const filter = audio.createBiquadFilter();
    voice = osc;
    osc.type = 'square';
    filter.type = 'lowpass';
    filter.frequency.value = 3400;
    osc.connect(gain); gain.connect(filter); filter.connect(analyser);
    let time = audio.currentTime + .025;
    const start = time;
    gain.gain.value = 0;
    for (const [note, units] of tune) {
      const duration = beat * units;
      osc.frequency.setValueAtTime(440 * Math.pow(2, (note-69)/12), time);
      gain.gain.setValueAtTime(0, time);
      gain.gain.linearRampToValueAtTime(.075, time + .009);
      gain.gain.setValueAtTime(.075, time + duration*.66);
      gain.gain.linearRampToValueAtTime(0, time + duration*.90);
      time += duration;
    }
    osc.onended = () => {
      osc.disconnect(); gain.disconnect(); filter.disconnect();
      if (voice === osc) { voice = null; stopTone(); render(); }
    };
    osc.start(start);
    osc.stop(time);
    if (!reducedMotion.matches) animateTone();
  } catch {
    if (token !== toneToken) return;
    stopTone();
    toneError = true;
    render();
  }
}

const gameLabels = {
  idle: ['Играть','ИГРАТЬ','▶',''], running: ['Пауза','ПАУЗА','Ⅱ',''],
  paused: ['Продолжить','ДАЛЬШЕ','▶','ПАУЗА'], over: ['Играть снова','ЗАНОВО','↻','ИГРА ОКОНЧЕНА'],
  won: ['Играть снова','ЗАНОВО','↻','ПОБЕДА']
};

function render() {
  modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  for (const key of modes) $(`${key}-panel`).hidden = key !== mode;
  lcdButtons.forEach((button, i) => {
    button.classList.toggle('is-selected', i === menuIndex);
    button.setAttribute('aria-pressed', String(i === menuIndex));
  });
  $('lcd-title').textContent = menu ? 'МЕНЮ' : mode === 'sms' && preview ? 'ЧЕРНОВИК' : titles[mode];
  $('lcd-title').setAttribute('aria-expanded', String(menu));
  $('lcd-menu').hidden = !menu;
  $('lcd-sms').hidden = menu || mode !== 'sms';
  canvas.hidden = menu || mode === 'sms';
  $('lcd-notice').hidden = true;
  const legends = mode === 'sms' ? alphabets[layout] : alphabets[0];
  for (const button of physicalKeys) {
    const key = button.dataset.key;
    if (key.length === 1 && key >= '0' && key <= '9') {
      const legend = legends[Number(key)];
      button.querySelector('small').textContent = legend === ' ' ? '␣' : legend === key ? '' : legend;
    }
  }
  const [gameLabel, gameSoft, gameSymbol, gameNotice] = gameLabels[phase];
  $('snake-label').textContent = gameLabel;
  $('snake-symbol').textContent = gameSymbol;
  $('score').textContent = String(score).padStart(2,'0');
  $('record').textContent = String(record).padStart(2,'0');
  $('layout').textContent = layout === 2 ? '123' : layout === 0 ? (upper ? 'АБВ' : 'абв') : (upper ? 'ABC' : 'abc');
  $('count').textContent = `${sms.length} / 160`;
  $('sms-action').disabled = !sms.trim();
  $('sms-action').textContent = preview ? 'Редактировать' : 'Готово';
  $('sms-delete').disabled = $('sms-clear').disabled = !sms.length;
  $('tone-label').textContent = tonePlaying ? 'Остановить' : 'Воспроизвести';
  $('tone-symbol').textContent = tonePlaying ? '■' : '▶';
  $('tone-status').textContent = toneError ? 'Звук недоступен в этом браузере' : tonePlaying ? 'Мелодия звучит' : 'Пиксельный визуализатор';
  if (menu) { $('lcd-action').textContent = 'ВЫБРАТЬ'; return; }
  if (mode === 'snake') {
    $('lcd-action').textContent = gameSoft;
    $('lcd-notice').textContent = gameNotice;
    $('lcd-notice').hidden = !gameNotice;
    drawSnake();
  } else if (mode === 'sms') {
    $('lcd-action').textContent = preview ? 'ПРАВИТЬ' : 'ГОТОВО';
    $('draft-text').textContent = sms || 'Введите текст';
    $('caret').hidden = preview;
    $('lcd-sms').classList.toggle('is-empty', !sms);
    $('lcd-sms').scrollTop = preview ? 0 : $('lcd-sms').scrollHeight;
  } else {
    $('lcd-action').textContent = tonePlaying ? 'СТОП' : 'СЛУШАТЬ';
    if (!tonePlaying || !voice) drawTone();
  }
}

function chooseMode(key) {
  if (key !== mode) {
    pauseSnake();
    commitSms();
    if (mode === 'tone') stopTone();
  }
  mode = key;
  menu = false;
  render();
}

function toggleMenu() {
  menu = !menu;
  if (menu) {
    menuIndex = modes.indexOf(mode);
    pauseSnake();
    commitSms();
    if (mode === 'tone') stopTone();
  }
  render();
}

function primary() {
  if (menu) { chooseMode(modes[menuIndex]); return; }
  if (mode === 'snake') toggleSnake();
  else if (mode === 'sms') togglePreview();
  else toggleTone();
}

function keyAction(key) {
  if (key === 'select') { primary(); return; }
  if (key === 'clear') {
    if (!menu && mode === 'sms' && preview) togglePreview();
    else if (!menu && mode === 'sms' && sms) deleteSms();
    else toggleMenu();
    return;
  }
  const movement = directionKeys[key] || key;
  if (menu) {
    if (movement === 'up' || movement === 'left') menuIndex = (menuIndex + modes.length - 1) % modes.length;
    else if (movement === 'down' || movement === 'right') menuIndex = (menuIndex + 1) % modes.length;
    else if (key === '1' || key === '2' || key === '3') { chooseMode(modes[Number(key)-1]); return; }
    render();
  } else if (mode === 'snake') steer(movement);
  else if (mode === 'sms') {
    if (key === 'up' || key === 'down') $('lcd-sms').scrollTop += key === 'up' ? -18 : 18;
    else if (key.length === 1) tapSms(key);
  }
}

modeButtons.forEach(button => button.addEventListener('click', () => chooseMode(button.dataset.mode)));
lcdButtons.forEach(button => button.addEventListener('click', () => { chooseMode(button.dataset.lcdMode); $('lcd-title').focus(); }));
physicalKeys.forEach(button => button.addEventListener('click', () => keyAction(button.dataset.key)));
$('lcd-title').addEventListener('click', toggleMenu);
$('snake-action').addEventListener('click', () => { if (menu) chooseMode('snake'); toggleSnake(); });
$('sms-action').addEventListener('click', () => { if (menu) chooseMode('sms'); togglePreview(); });
$('sms-delete').addEventListener('click', () => { if (menu) chooseMode('sms'); deleteSms(); });
$('sms-clear').addEventListener('click', () => { if (menu) chooseMode('sms'); commitSms(); sms = ''; preview = false; render(); });
$('tone-action').addEventListener('click', () => { if (menu) chooseMode('tone'); toggleTone(); });

const keyboard = {ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right', Enter:'select', Backspace:'clear'};
const flashes = new WeakMap();
window.addEventListener('keydown', event => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing || event.defaultPrevented) return;
  const {key} = event;
  if (key === 'Enter' && event.target instanceof Element && event.target.matches('button:focus-visible')) return;
  if (key === 'Escape') { if (!event.repeat) { event.preventDefault(); toggleMenu(); } return; }
  if (!menu && mode === 'sms' && (/^[a-zа-яё.,!?;:—-]$/i.test(key) || key === ' ')) {
    event.preventDefault();
    appendSms(key);
    return;
  }
  const mapped = keyboard[key] || (/^[0-9*#]$/.test(key) ? key : '');
  if (!mapped) return;
  if (!menu && mode !== 'snake' && mode !== 'sms' && mapped in directions) return;
  event.preventDefault();
  if (event.repeat && mapped === 'select') return;
  const button = physicalKeys.find(item => item.dataset.key === (directionKeys[mapped] ? mapped : mapped === 'left' ? '4' : mapped === 'right' ? '6' : mapped));
  if (button) {
    window.clearTimeout(flashes.get(button));
    button.classList.add('is-pressed');
    flashes.set(button, window.setTimeout(() => button.classList.remove('is-pressed'), 110));
  }
  keyAction(mapped);
});

resetSnake();
render();
