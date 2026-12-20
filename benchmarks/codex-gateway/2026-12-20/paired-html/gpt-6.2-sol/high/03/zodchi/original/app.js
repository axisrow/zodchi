'use strict';

const $ = id => document.getElementById(id);
const buttons = [...document.querySelectorAll('[data-mode]')];
const modes = { snake: ['Snake', 'ЗМЕЙКА'], sms: ['Sms', 'СООБЩЕНИЕ'], ring: ['Ring', 'РИНГТОН'] };
const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };
const fmt = value => String(value).padStart(2, '0');
let mode = 'snake';

// Snake: the canvas is drawn at the LCD's native pixel size.
const canvas = $('board');
const ctx = canvas.getContext('2d');
const cols = 18, rows = 9, cell = 9;
const directions = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
let body, food, direction, pending, score, game, gameTimer;
let best = Math.min(cols * rows, Math.max(0, Math.floor(Number(read('3310-best')) || 0)));
const same = (a, b) => a[0] === b[0] && a[1] === b[1];

function paintBoard() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#506b373c';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) ctx.fillRect(x * cell + 4, y * cell + 4, 1, 1);
  }
  if (food) {
    const [x, y] = food.map(n => n * cell);
    ctx.fillStyle = '#293d23';
    ctx.fillRect(x + 3, y + 1, 3, 7);
    ctx.fillRect(x + 1, y + 3, 7, 3);
    ctx.clearRect(x + 4, y + 4, 1, 1);
  }
  body.forEach(([x, y], i) => {
    const px = x * cell, py = y * cell;
    ctx.fillStyle = i === 0 ? '#263c22' : '#405a31';
    ctx.fillRect(px + 1, py + 1, 7, 7);
    if (i > 0) {
      const [tx, ty] = body[i - 1];
      if (tx !== x) ctx.fillRect(px + (tx > x ? 8 : -1), py + 2, 2, 5);
      if (ty !== y) ctx.fillRect(px + 2, py + (ty > y ? 8 : -1), 5, 2);
    }
    if (i === 0) {
      const [dx, dy] = direction;
      if (dy) {
        ctx.clearRect(px + 2, py + (dy > 0 ? 6 : 2), 1, 1);
        ctx.clearRect(px + 6, py + (dy > 0 ? 6 : 2), 1, 1);
      } else {
        ctx.clearRect(px + (dx > 0 ? 6 : 2), py + 2, 1, 1);
        ctx.clearRect(px + (dx > 0 ? 6 : 2), py + 6, 1, 1);
      }
    }
  });
  const message = { paused: 'ПАУЗА', over: 'КОНЕЦ ИГРЫ', won: 'ПОБЕДА!' }[game];
  if (message) {
    ctx.fillStyle = '#c9da94';
    ctx.fillRect(23, 30, 116, 21);
    ctx.strokeStyle = '#405a31';
    ctx.strokeRect(23.5, 30.5, 115, 20);
    ctx.fillStyle = '#293d23';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(message, 81, 45);
  }
}

function resetGame() {
  clearInterval(gameTimer);
  body = [[9, 3], [8, 3], [7, 3], [6, 3], [5, 3], [5, 4], [5, 5], [5, 6], [4, 6], [3, 6]];
  food = [13, 3];
  direction = [1, 0]; pending = null; score = 0; game = 'ready';
  paintBoard();
}
function updateGame() {
  $('bestScore').textContent = fmt(best);
  $('lcdState').textContent = `СЧЁТ ${fmt(score)}`;
  $('lcdAction').textContent = { ready: 'СТАРТ', running: 'ПАУЗА', paused: 'ДАЛЕЕ', over: 'СНОВА', won: 'СНОВА' }[game];
  $('gameButton').firstElementChild.textContent = { ready: 'Начать игру', running: 'Пауза', paused: 'Продолжить', over: 'Играть снова', won: 'Играть снова' }[game];
  $('gameButton').setAttribute('aria-label', game === 'over' ? `Конец игры. Счёт ${score}. Играть снова` : game === 'won' ? `Победа. Счёт ${score}. Играть снова` : $('gameButton').firstElementChild.textContent);
}
function endGame(state) {
  clearInterval(gameTimer);
  game = state;
  if (state !== 'paused') pending = null;
  paintBoard();
  updateGame();
}
function placeFood() {
  const free = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!body.some(segment => segment[0] === x && segment[1] === y)) free.push([x, y]);
    }
  }
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}
function tick() {
  if (pending) { direction = pending; pending = null; }
  const next = [body[0][0] + direction[0], body[0][1] + direction[1]];
  const eating = food && same(next, food);
  const occupied = eating ? body : body.slice(0, -1);
  if (next[0] < 0 || next[1] < 0 || next[0] >= cols || next[1] >= rows || occupied.some(n => same(n, next))) return endGame('over');
  body.unshift(next);
  if (eating) {
    score++;
    if (score > best) { best = score; write('3310-best', best); }
    food = placeFood();
    if (!food) return endGame('won');
    updateGame();
  } else body.pop();
  paintBoard();
}
function toggleGame() {
  if (game === 'running') return endGame('paused');
  if (game === 'over' || game === 'won') resetGame();
  game = 'running';
  gameTimer = setInterval(tick, 205);
  paintBoard();
  updateGame();
}
function turn(next) {
  if (game !== 'running' || pending || !next) return;
  if (same(next, direction) || (next[0] + direction[0] === 0 && next[1] + direction[1] === 0)) return;
  pending = next;
}
let swipeStart;
canvas.addEventListener('pointerdown', event => {
  if (game !== 'running' || !event.isPrimary) return;
  swipeStart = [event.clientX, event.clientY];
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointerup', event => {
  if (!swipeStart || !event.isPrimary) return;
  const dx = event.clientX - swipeStart[0], dy = event.clientY - swipeStart[1];
  swipeStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return;
  turn(Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)]);
});
canvas.addEventListener('pointercancel', () => { swipeStart = null; });

// SMS: repeated presses cycle a letter until the next key or a short pause.
const sms = $('smsInput');
const smsMaps = {
  RU: [' .', '.,!?1', 'АБВГ2', 'ДЕЁЖЗ3', 'ИЙКЛ4', 'МНОП5', 'РСТУ6', 'ФХЦЧ7', 'ШЩЪЫ8', 'ЬЭЮЯ9'],
  EN: [' .', '.,!?1', 'ABC2', 'DEF3', 'GHI4', 'JKL5', 'MNO6', 'PQRS7', 'TUV8', 'WXYZ9']
};
let lang = 'RU', multi = null, multiTimer;
sms.value = (read('3310-sms') || '').slice(0, 160);
function commit() {
  multi = null;
  clearTimeout(multiTimer);
}
function showSms() {
  $('smsPreview').textContent = sms.value || 'Наберите сообщение…';
  $('screenSms').scrollTop = $('screenSms').scrollHeight;
  $('smsCount').textContent = `${sms.value.length} / 160`;
  if (mode === 'sms') {
    $('lcdState').textContent = `${lang} ${sms.value.length}/160`;
    $('lcdAction').textContent = 'СОХР.';
  }
}
function editSms(key) {
  $('smsFeedback').textContent = '';
  const start = sms.selectionStart, end = sms.selectionEnd;
  if (key === '#') { commit(); lang = lang === 'RU' ? 'EN' : 'RU'; }
  else if (key === 'C') {
    commit();
    const from = start === end ? start - (Array.from(sms.value.slice(0, start)).pop()?.length || 0) : start;
    sms.setRangeText('', from, end, 'end');
  } else {
    const group = key === '*' ? '+-*' : smsMaps[lang][Number(key)];
    if (!group) return;
    const isRepeat = multi && multi.key === key && start === multi.at + 1 && start === end;
    if (isRepeat) {
      multi.index = (multi.index + 1) % group.length;
      sms.setRangeText(group[multi.index], multi.at, multi.at + 1, 'end');
    } else {
      commit();
      if (sms.value.length - (end - start) >= 160) return;
      sms.setRangeText(group[0], start, end, 'end');
      multi = { key, at: start, index: 0 };
    }
    clearTimeout(multiTimer);
    multiTimer = setTimeout(commit, 750);
  }
  showSms();
}
function saveDraft() {
  commit();
  $('smsFeedback').textContent = write('3310-sms', sms.value) ? 'Черновик сохранён на этом устройстве.' : 'Не удалось сохранить черновик в браузере.';
}
sms.addEventListener('input', () => { commit(); $('smsFeedback').textContent = ''; showSms(); });

// The visualizer follows the same note schedule as the oscillator.
const tune = [[88, 125], [86, 125], [78, 250], [80, 250], [85, 125], [83, 125], [74, 250], [76, 250], [83, 125], [81, 125], [73, 250], [76, 250], [81, 500]];
const noteTime = tune.reduce((sum, [, ms]) => sum + ms, 0);
const bars = tune.map(([note]) => {
  const bar = document.createElement('i');
  bar.style.height = `${22 + (note - 73) * 5}%`;
  $('wave').append(bar);
  return bar;
});
let audio, voice = [], ringPlaying = false, ringVersion = 0, ringFrame = 0, shownNote = -1;
function markNote(index) {
  if (index === shownNote) return;
  shownNote = index;
  bars.forEach((bar, i) => bar.classList.toggle('active', i === index));
}
function renderRing() {
  $('ringButton').firstElementChild.textContent = ringPlaying ? 'Остановить' : 'Воспроизвести';
  if (mode === 'ring') {
    $('lcdState').textContent = ringPlaying ? 'ИГРАЕТ' : 'ГОТОВО';
    $('lcdAction').textContent = ringPlaying ? 'СТОП' : 'ПУСК';
  }
}
function stopRing(finished = false) {
  ringVersion++;
  cancelAnimationFrame(ringFrame);
  voice.forEach(osc => { try { osc.stop(); } catch {} osc.disconnect(); });
  voice = [];
  ringPlaying = false;
  markNote(-1);
  $('ringProgress').value = finished ? tune.length : 0;
  renderRing();
}
async function toggleRing() {
  if (ringPlaying) return stopRing();
  const version = ++ringVersion;
  ringPlaying = true;
  $('ringProgress').value = 0;
  $('ringFeedback').textContent = '';
  renderRing();
  let track;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Audio unavailable');
    audio ||= new Audio();
    await audio.resume();
    track = audio;
  } catch {
    if (version === ringVersion) $('ringFeedback').textContent = 'Звук недоступен. Визуализатор продолжит работу.';
  }
  if (version !== ringVersion || mode !== 'ring') return;
  const audioStart = track ? track.currentTime + 0.035 : 0;
  const clockStart = performance.now();
  if (track) {
    let when = audioStart;
    tune.forEach(([note, ms]) => {
      const osc = track.createOscillator(), gain = track.createGain();
      const end = when + ms / 1000;
      osc.type = 'triangle';
      osc.frequency.value = 440 * 2 ** ((note - 69) / 12);
      gain.gain.setValueAtTime(0.001, when);
      gain.gain.exponentialRampToValueAtTime(0.17, when + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, end - 0.015);
      osc.connect(gain); gain.connect(track.destination);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
      osc.start(when); osc.stop(end);
      voice.push(osc); when = end;
    });
  }
  function draw(now) {
    if (version !== ringVersion) return;
    const elapsed = Math.max(0, track ? (track.currentTime - audioStart) * 1000 : now - clockStart);
    if (elapsed >= noteTime) return stopRing(true);
    let index = 0, rest = elapsed;
    while (rest >= tune[index][1] && index < tune.length - 1) rest -= tune[index++][1];
    markNote(index);
    $('ringProgress').value = index + rest / tune[index][1];
    ringFrame = requestAnimationFrame(draw);
  }
  ringFrame = requestAnimationFrame(draw);
}

function choose(next) {
  if (mode === 'snake' && next !== mode && game === 'running') endGame('paused');
  if (mode === 'ring' && next !== mode) stopRing();
  commit();
  mode = next;
  for (const [key, [id]] of Object.entries(modes)) {
    $(`screen${id}`).hidden = key !== mode;
    $(`panel${id}`).hidden = key !== mode;
  }
  buttons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  $('lcdMode').textContent = modes[mode][1];
  if (mode === 'snake') updateGame();
  else if (mode === 'sms') showSms();
  else renderRing();
}
function primary() {
  if (mode === 'snake') toggleGame();
  else if (mode === 'sms') saveDraft();
  else toggleRing();
}
function clear() {
  if (mode === 'snake') { resetGame(); updateGame(); }
  else if (mode === 'sms') editSms('C');
  else stopRing();
}
const gameKeys = { '2': 'ArrowUp', '4': 'ArrowLeft', '6': 'ArrowRight', '8': 'ArrowDown' };
function press(key) {
  if (mode === 'snake') {
    if (key === '5') toggleGame();
    else turn(directions[gameKeys[key]]);
  } else if (mode === 'sms') editSms(key);
  else if (key === '5') toggleRing();
}
function rock(key, step) {
  if (mode === 'snake' && game === 'running') turn(directions[key]);
  else if (mode === 'sms') $('screenSms').scrollTop += step * 24;
  else {
    const order = Object.keys(modes);
    choose(order[(order.indexOf(mode) + step + order.length) % order.length]);
  }
}
buttons.forEach(button => button.addEventListener('click', event => {
  choose(button.dataset.mode);
  if (event.detail > 0) button.blur();
}));
document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => press(button.dataset.key)));
$('selectKey').addEventListener('click', primary);
$('clearKey').addEventListener('click', clear);
$('upKey').addEventListener('click', () => rock('ArrowUp', -1));
$('downKey').addEventListener('click', () => rock('ArrowDown', 1));
$('gameButton').addEventListener('click', toggleGame);
$('saveSms').addEventListener('click', saveDraft);
$('ringButton').addEventListener('click', toggleRing);

document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.target === sms) return;
  const key = event.key;
  if (mode === 'snake' && directions[key]) { event.preventDefault(); turn(directions[key]); return; }
  if (event.repeat) return;
  if ((key === ' ' || key === 'Enter') && !event.target.closest('button')) {
    event.preventDefault(); primary();
  } else if (key === 'Escape' || (key === 'Backspace' && mode === 'sms')) {
    event.preventDefault(); clear();
  } else if ('0123456789*#'.includes(key) && key.length === 1) {
    event.preventDefault(); press(key);
  } else if (mode === 'sms' && (key.length === 1 || Array.from(key).length === 1) && key !== ' ') {
    const start = sms.selectionStart, end = sms.selectionEnd;
    if (sms.value.length - (end - start) + key.length <= 160) {
      commit(); sms.setRangeText(key, start, end, 'end'); $('smsFeedback').textContent = ''; showSms();
    }
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (mode === 'snake' && game === 'running') endGame('paused');
  if (ringPlaying) stopRing();
});
resetGame();
choose('snake');
