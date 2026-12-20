'use strict';

const $ = id => document.getElementById(id);
const modes = ['snake', 'sms', 'ring'];
const titles = {snake: 'ЗМЕЙКА', sms: 'НОВОЕ SMS', ring: 'РИНГТОН'};
const clearLabels = {snake: 'Сбросить игру', sms: 'Удалить символ', ring: 'Остановить рингтон'};
const buttons = [...document.querySelectorAll('[data-mode]')];
const navi = document.querySelector('[data-control=navi]');
const clear = document.querySelector('[data-control=clear]');
const rocker = [...document.querySelectorAll('.rocker button')];
let mode = 'snake';

function load(key) {
  try { return localStorage.getItem('3310-' + key); } catch { return null; }
}
function store(key, value) {
  try { localStorage.setItem('3310-' + key, value); return true; } catch { return false; }
}

const cols = 22, rows = 11, cell = 8;
const snakeCtx = $('snake').getContext('2d');
const preview = [[14, 3], [13, 3], [12, 3], [11, 3], [10, 3], [10, 4], [10, 5], [10, 6], [10, 7], [9, 7], [8, 7], [7, 7], [6, 7], [5, 7], [4, 7], [4, 6], [4, 5], [4, 4], [4, 3], [4, 2], [5, 2], [6, 2], [7, 2]];
const dirs = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};
const numericDirs = {'2': 'up', '4': 'left', '6': 'right', '8': 'down'};
const keyboardDirs = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyA: 'left', KeyS: 'down', KeyD: 'right'};
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
const snake = {state: 'ready', body: [], food: null, dir: dirs.right, queue: [], score: 0, best: Math.max(0, Number(load('best')) || 0), timer: null};
const pad = n => String(n).padStart(2, '0');

function paintSnake() {
  const ctx = snakeCtx;
  if (!ctx) return;
  ctx.clearRect(0, 0, cols * cell, rows * cell);
  ctx.fillStyle = '#4d66364a';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) ctx.fillRect(x * cell + 4, y * cell + 4, 1, 1);
  }
  const body = snake.state === 'ready' ? preview : snake.body;
  const food = snake.state === 'ready' ? [18, 3] : snake.food;
  function square(x, y, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x * cell + 1, y * cell + 1, 6, 6);
  }
  body.forEach(([x, y], i) => {
    square(x, y, i === 0 ? '#1d341b' : '#314e28');
    const next = body[i + 1];
    if (!next) return;
    const [nx, ny] = next;
    if (ny === y) ctx.fillRect(Math.min(x, nx) * cell + 7, y * cell + 2, 2, 4);
    else ctx.fillRect(x * cell + 2, Math.min(y, ny) * cell + 7, 4, 2);
  });
  if (body.length) {
    const [x, y] = body[0];
    const [dx, dy] = snake.state === 'ready' ? dirs.right : snake.dir;
    ctx.fillStyle = '#c9e78f';
    ctx.fillRect(x * cell + 3 + dx * 2, y * cell + 3 + dy * 2, 2, 2);
  }
  if (food) {
    const [x, y] = food.map(v => v * cell);
    ctx.fillStyle = '#263d20';
    ctx.fillRect(x + 2, y + 3, 5, 3);
    ctx.fillRect(x + 3, y + 2, 3, 5);
    ctx.fillRect(x + 5, y, 2, 1);
  }
}

function snakeReadout() {
  $('score').textContent = pad(snake.score);
  $('best').textContent = pad(snake.best);
  const status = {pause: 'ПАУЗА', lost: 'ИГРА ОКОНЧЕНА', win: 'ПОБЕДА'}[snake.state];
  $('snake-state').textContent = status || '';
  $('snake-state').hidden = !status;
  paintSnake();
}
function placeFood() {
  const free = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!snake.body.some(([bx, by]) => bx === x && by === y)) free.push([x, y]);
  }
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}
function stopSnake(state) {
  clearInterval(snake.timer);
  snake.timer = null;
  snake.state = state;
  snake.queue = [];
  snakeReadout();
  updateControls();
}
function tickSnake() {
  if (snake.queue.length) snake.dir = snake.queue.shift();
  const [x, y] = snake.body[0];
  const next = [x + snake.dir[0], y + snake.dir[1]];
  const [nx, ny] = next;
  const eating = same(next, snake.food);
  const collision = snake.body.some((p, i) => i < snake.body.length - (eating ? 0 : 1) && same(p, next));
  if (nx < 0 || nx >= cols || ny < 0 || ny >= rows || collision) return stopSnake('lost');
  snake.body.unshift(next);
  if (eating) {
    snake.score++;
    if (snake.score > snake.best) {
      snake.best = snake.score;
      store('best', snake.best);
    }
    snake.food = placeFood();
    if (!snake.food) return stopSnake('win');
  } else snake.body.pop();
  snakeReadout();
}
function toggleSnake() {
  if (snake.state === 'run') return stopSnake('pause');
  if (snake.state !== 'pause') {
    snake.body = [[7, 5], [6, 5], [5, 5], [4, 5]];
    snake.dir = dirs.right;
    snake.queue = [];
    snake.score = 0;
    snake.food = [13, 5];
  }
  snake.state = 'run';
  snake.timer = setInterval(tickSnake, 155);
  snakeReadout();
  updateControls();
}
function steer(which) {
  if (snake.state !== 'run' || !dirs[which] || snake.queue.length >= 2) return;
  const target = dirs[which];
  const last = snake.queue[snake.queue.length - 1] || snake.dir;
  if (target[0] * last[0] + target[1] * last[1] === 0) snake.queue.push(target);
}

const sms = $('sms');
const groups = {'1': '.,!?-1', '2': 'АБВГ2', '3': 'ДЕЁЖЗ3', '4': 'ИЙКЛ4', '5': 'МНОП5', '6': 'РСТУ6', '7': 'ФХЦЧ7', '8': 'ШЩЪЫ8', '9': 'ЬЭЮЯ9', '*': '+*/=()'};
let upper = true, tap = null, noticeTimer;
sms.value = (load('draft') || '').slice(0, 160);
function smsCount() { $('sms-count').textContent = sms.value.length + '/160'; }
function dismissNotice() {
  clearTimeout(noticeTimer);
  $('sms-notice').textContent = '';
}
function smsFocus() { sms.focus({preventScroll: true}); }
function writeSms(text, from, to) {
  if (sms.value.length - (to - from) + text.length > sms.maxLength) return false;
  sms.setRangeText(text, from, to, 'end');
  smsCount();
  return true;
}
function dialSms(key) {
  smsFocus();
  dismissNotice();
  if (key === '#') {
    tap = null;
    upper = !upper;
    $('sms-case').textContent = upper ? 'РЕГИСТР АБВ' : 'РЕГИСТР абв';
    return;
  }
  const {selectionStart: start, selectionEnd: end} = sms;
  if (key === '0') {
    tap = null;
    writeSms(' ', start, end);
    return;
  }
  const group = groups[key];
  if (!group) return;
  const now = performance.now();
  const cycle = tap && tap.key === key && now - tap.time < 850 && start === end && start === tap.at + 1;
  const index = cycle ? (tap.index + 1) % group.length : 0;
  const at = cycle ? tap.at : start;
  const ch = upper ? group[index] : group[index].toLowerCase();
  tap = writeSms(ch, at, end) ? {key, time: now, index, at} : null;
}
function eraseSms() {
  smsFocus();
  dismissNotice();
  tap = null;
  const {selectionStart: start, selectionEnd: end} = sms;
  let from = start;
  if (start === end && start > 0) {
    const chars = Array.from(sms.value.slice(0, start));
    from -= chars[chars.length - 1].length;
  }
  writeSms('', from, end);
}
function moveSms(delta) {
  smsFocus();
  tap = null;
  const pos = (delta < 0 ? sms.selectionStart : sms.selectionEnd) + delta;
  const clamped = Math.max(0, Math.min(sms.value.length, pos));
  sms.setSelectionRange(clamped, clamped);
}
function saveSms() {
  tap = null;
  dismissNotice();
  $('sms-notice').textContent = store('draft', sms.value) ? 'ЧЕРНОВИК СОХРАНЁН' : 'ЧЕРНОВИК В ПАМЯТИ';
  noticeTimer = setTimeout(dismissNotice, 1600);
}
sms.addEventListener('input', () => { tap = null; dismissNotice(); smsCount(); });
sms.addEventListener('keydown', () => { tap = null; });
sms.addEventListener('pointerdown', () => { tap = null; });

const melody = [[76, 1], [74, 1], [66, 2], [68, 2], [73, 1], [71, 1], [62, 2], [64, 2], [71, 1], [69, 1], [61, 2], [64, 2], [69, 4]];
const beat = .147;
let duration = 0;
const notes = melody.map(([pitch, length]) => {
  const note = {pitch, at: duration, length: length * beat};
  duration += note.length;
  return note;
});
const ringCtx = $('ring').getContext('2d');
const bars = [2, 3, 2, 4, 6, 5, 7, 5, 8, 7, 6, 7, 4, 5, 3, 4, 2];
let player = null, audio, master, level = 70, muted = load('muted') === '1';

function paintRing(index = -1, phase = 0, progress = 0) {
  const ctx = ringCtx;
  if (!ctx) return;
  ctx.clearRect(0, 0, 176, 88);
  bars.forEach((base, i) => {
    const height = index < 0 ? base : Math.max(1, Math.min(9, Math.round(base * (.55 + .45 * (1 - phase)) + 2 * Math.sin(i * 1.08 + index * 1.18 + phase * 7))));
    for (let j = 0; j < 9; j++) {
      ctx.fillStyle = j >= height ? '#49682e28' : j === height - 1 ? '#4b6c36' : '#294623';
      ctx.fillRect(4 + i * 10, 73 - j * 8, 7, 6);
    }
  });
  ctx.fillStyle = '#49682e50';
  ctx.fillRect(4, 83, 167, 2);
  ctx.fillStyle = '#294623';
  ctx.fillRect(4, 83, Math.round(167 * progress), 2);
}
function gainValue() { return muted ? 0 : level / 100; }
function updateGain() {
  if (master) master.gain.setTargetAtTime(gainValue(), audio.currentTime, .02);
  $('ring-level').textContent = 'ГРОМК. ' + level + '%';
  $('sound').setAttribute('aria-pressed', String(!muted));
  $('sound-label').textContent = muted ? 'ЗВУК ВЫКЛ' : 'ЗВУК ВКЛ';
  $('sound-icon').setAttribute('href', muted ? '#i-muted' : '#i-sound');
}
function playTones(run) {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    if (!audio) {
      audio = new Context();
      master = audio.createGain();
      master.gain.value = gainValue();
      master.connect(audio.destination);
    }
    audio.resume().catch(() => {});
    run.audioStart = audio.currentTime + .04;
    notes.forEach(note => {
      const osc = audio.createOscillator();
      const env = audio.createGain();
      const start = run.audioStart + note.at;
      const end = start + note.length * .91;
      osc.type = 'triangle';
      osc.frequency.value = 440 * 2 ** ((note.pitch - 69) / 12);
      env.gain.setValueAtTime(0, start);
      env.gain.linearRampToValueAtTime(.23, start + .008);
      env.gain.setValueAtTime(.17, end - .035);
      env.gain.linearRampToValueAtTime(0, end);
      osc.connect(env);
      env.connect(master);
      osc.onended = () => { osc.disconnect(); env.disconnect(); };
      osc.start(start);
      osc.stop(end + .005);
      run.voices.push(osc);
    });
  } catch { /* The display also works without audio. */ }
}
function stopRing() {
  if (!player) return;
  const run = player;
  player = null;
  cancelAnimationFrame(run.frame);
  run.voices.forEach(osc => { try { osc.stop(); } catch { /* Already ended. */ } });
  $('ring-note').textContent = 'НОТА — / ' + notes.length;
  paintRing();
  updateControls();
}
function toggleRing() {
  if (player) return stopRing();
  const run = {start: performance.now() + 40, audioStart: null, voices: [], frame: 0, note: -1};
  player = run;
  playTones(run);
  updateControls();
  function animate(now) {
    if (player !== run) return;
    const elapsed = Math.max(0, run.audioStart !== null && audio.state === 'running' ? audio.currentTime - run.audioStart : (now - run.start) / 1000);
    if (elapsed >= duration) return stopRing();
    let index = 0;
    while (index + 1 < notes.length && elapsed >= notes[index + 1].at) index++;
    if (index !== run.note) {
      run.note = index;
      $('ring-note').textContent = 'НОТА ' + pad(index + 1) + ' / ' + notes.length;
    }
    paintRing(index, (elapsed - notes[index].at) / notes[index].length, elapsed / duration);
    run.frame = requestAnimationFrame(animate);
  }
  run.frame = requestAnimationFrame(animate);
}
function volumeStep(delta) {
  level = Math.max(0, Math.min(100, level + delta));
  updateGain();
}
$('sound').addEventListener('click', () => {
  muted = !muted;
  store('muted', muted ? '1' : '0');
  updateGain();
});

function updateControls() {
  const snakeCopy = {ready: ['Играть в Змейку', 'Старт', 'play'], run: ['Пауза', 'Пауза', 'pause'], pause: ['Продолжить игру', 'Дальше', 'play'], lost: ['Играть снова', 'Заново', 'play'], win: ['Играть снова', 'Заново', 'play']};
  const [main, soft, icon] = mode === 'snake' ? snakeCopy[snake.state] : mode === 'sms' ? ['Написать SMS', 'Сохранить', 'sms'] : player ? ['Остановить рингтон', 'Стоп', 'stop'] : ['Включить рингтон', 'Играть', 'play'];
  $('primary-label').textContent = main;
  $('primary-icon').setAttribute('href', '#i-' + icon);
  $('lcd-action').textContent = soft;
  navi.setAttribute('aria-label', mode === 'sms' ? 'Сохранить черновик' : soft);
  clear.setAttribute('aria-label', clearLabels[mode]);
  const rockerLabels = mode === 'sms' ? ['Курсор влево', 'Курсор вправо'] : mode === 'ring' ? ['Громче', 'Тише'] : ['Вверх', 'Вниз'];
  rocker.forEach((button, i) => button.setAttribute('aria-label', rockerLabels[i]));
}
function revealPhone() {
  if (!window.matchMedia('(max-width: 760px)').matches) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('stage').scrollIntoView({block: 'center', behavior: reduce ? 'auto' : 'smooth'});
}
function selectMode(next) {
  if (mode !== next) {
    if (mode === 'snake' && snake.state === 'run') stopSnake('pause');
    if (mode === 'ring') stopRing();
    tap = null;
    dismissNotice();
    mode = next;
  }
  modes.forEach(name => {
    $('pane-' + name).hidden = name !== mode;
    $('hint-' + name).hidden = name !== mode;
  });
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  $('lcd-title').textContent = titles[mode];
  updateControls();
}
function phoneAction(control) {
  if (control === 'navi') {
    if (mode === 'snake') toggleSnake();
    if (mode === 'sms') saveSms();
    if (mode === 'ring') toggleRing();
  } else if (control === 'clear') {
    if (mode === 'snake') { snake.score = 0; stopSnake('ready'); }
    if (mode === 'sms') eraseSms();
    if (mode === 'ring') stopRing();
  } else if (mode === 'snake') steer(control);
  else if (mode === 'sms') moveSms(control === 'up' ? -1 : 1);
  else volumeStep(control === 'up' ? 10 : -10);
}
buttons.forEach(button => button.addEventListener('click', () => {
  selectMode(button.dataset.mode);
  if (mode === 'sms') smsFocus();
  revealPhone();
}));
$('primary').addEventListener('click', () => {
  if (mode === 'sms') smsFocus();
  else phoneAction('navi');
  revealPhone();
});
document.querySelector('.phone').addEventListener('pointerdown', event => {
  if (mode === 'sms' && document.activeElement === sms && event.target.closest('button')) event.preventDefault();
});
document.querySelector('.phone').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.control) phoneAction(button.dataset.control);
  else if (mode === 'sms') dialSms(button.dataset.key);
  else if (mode === 'snake') steer(numericDirs[button.dataset.key]);
});
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target === sms) return;
  const dir = keyboardDirs[event.code] || numericDirs[event.key];
  if (mode === 'snake' && dir && snake.state === 'run') {
    event.preventDefault();
    steer(dir);
  } else if (mode === 'ring' && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
    event.preventDefault();
    volumeStep(event.key === 'ArrowUp' ? 10 : -10);
  } else if (mode !== 'sms' && event.code === 'Space' && !event.target.closest('button')) {
    event.preventDefault();
    if (!event.repeat) phoneAction('navi');
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && snake.state === 'run') stopSnake('pause');
  if (document.hidden) stopRing();
});

smsCount();
updateGain();
snakeReadout();
paintRing();
selectMode('snake');
