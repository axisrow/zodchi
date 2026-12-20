'use strict';

const $ = id => document.getElementById(id);
const tabs = [...document.querySelectorAll('.tab')];
const modes = { snake: ['01', 'Змейка'], sms: ['02', 'SMS'], ring: ['03', 'Рингтон'] };
let mode = 'snake';

function readLocal(key) {
  try { return localStorage.getItem(key) || ''; } catch { return ''; }
}
function writeLocal(key, value) {
  try { localStorage.setItem(key, value); return true; } catch { return false; }
}
function setStatus(id, text, state) {
  const el = $(id);
  if (el.textContent !== text) el.textContent = text;
  el.dataset.state = state;
}
function actionIcon(id, name) { $(id).setAttribute('href', '#i-' + name); }

// A 5×7 bitmap alphabet. Each pair of hex digits is one row of pixels.
const glyphs = {
  A:'0e11111f111111', B:'1e11111e11111e', C:'0e11101010110e', D:'1e11111111111e', E:'1f10101e10101f', F:'1f10101e101010', G:'0e11101711110f', H:'1111111f111111', I:'0e04040404040e', J:'0702020212120c', K:'11121418141211', L:'1010101010101f', M:'111b1515111111', N:'11191513111111', O:'0e11111111110e', P:'1e11111e101010', Q:'0e11111115120d', R:'1e11111e141211', S:'0f10100e01011e', T:'1f040404040404', U:'1111111111110e', V:'11111111110a04', W:'1111111515150a', X:'11110a040a1111', Y:'11110a04040404', Z:'1f01020408101f',
  'Б':'1f10101e11111e', 'Г':'1f101010101010', 'Д':'0e0a0a0a121f11', 'Ё':'0a001f101e101f', 'Ж':'1515150e151515', 'З':'1e01010601011e', 'И':'11111315191111', 'Й':'0a041113151911', 'Л':'07090909090911', 'П':'1f111111111111', 'У':'1111110f01011e', 'Ф':'040e1515150e04', 'Ц':'12121212121f01', 'Ч':'1111110f010101', 'Ш':'1515151515151f', 'Щ':'15151515151f01', 'Ъ':'1810101e11111e', 'Ы':'1111111d15151d', 'Ь':'1010101e11111e', 'Э':'1e01010701011e', 'Ю':'1215151d151512', 'Я':'0f11110f050911',
  '0':'0e11131519110e', '1':'040c040404040e', '2':'0e11010204081f', '3':'1e01010601011e', '4':'02060a121f0202', '5':'1f10101e01011e', '6':'0608101e11110e', '7':'1f010204080808', '8':'0e11110e11110e', '9':'0e11110f01020c',
  '.':'00000000000c0c', ',':'000000000c0c08', ':':'000c0c000c0c00', '!':'04040404040004', '?':'0e110102040004', '-':'0000001f000000', '+':'0004041f040400', '/':'01010204081010', '*':'00150e1f0e1500', '#':'0a0a1f0a1f0a0a', '@':'0e11171517100e'
};
const aliases = { 'А':'A', 'В':'B', 'Е':'E', 'К':'K', 'М':'M', 'Н':'H', 'О':'O', 'Р':'P', 'С':'C', 'Т':'T', 'Х':'X' };
const lcd = $('lcd-screen').getContext('2d');
const INK = '#26371e';
const GLASS = '#b2c67b';
const BAND = '#a7ba6d';
const GRID = '#9eb36a';

function pixelText(text, x, y, color = INK) {
  lcd.fillStyle = color;
  for (const ch of text) {
    if (ch !== ' ') {
      const upper = ch.toUpperCase();
      const glyph = glyphs[aliases[upper] || upper] || glyphs['?'];
      for (let row = 0; row < 7; row++) {
        const bits = parseInt(glyph.slice(row * 2, row * 2 + 2), 16);
        for (let col = 0; col < 5; col++) {
          if (bits & (16 >> col)) lcd.fillRect(x + col, y + row, 1, 1);
        }
      }
    }
    x += 6;
  }
}
function lcdHeader(title, number) {
  lcd.fillStyle = BAND;
  lcd.fillRect(0, 0, 84, 9);
  lcd.fillStyle = INK;
  for (let i = 0; i < 3; i++) lcd.fillRect(1 + i * 3, 5 - i * 2, 2, 2 + i * 2);
  pixelText(title, 13, 1);
  if (number !== undefined) {
    pixelText(number, 66, 1);
  } else {
    lcd.fillRect(72, 2, 9, 6);
    lcd.fillRect(81, 4, 2, 2);
    lcd.fillStyle = GLASS;
    lcd.fillRect(73, 3, 7, 4);
    lcd.fillStyle = INK;
    lcd.fillRect(74, 4, 5, 2);
  }
}
function paintLCD() {
  if (!lcd) return;
  lcd.fillStyle = GLASS;
  lcd.fillRect(0, 0, 84, 48);
  if (mode === 'snake') paintSnake();
  else if (mode === 'sms') paintSms();
  else paintTone();
}

const COLS = 20;
const ROWS = 9;
const START = [[10,3],[9,3],[8,3],[7,3],[7,4],[7,5],[7,6],[6,6],[5,6],[4,6]];
const directions = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0] };
const digitDirections = { '2':'ArrowUp', '4':'ArrowLeft', '6':'ArrowRight', '8':'ArrowDown' };
const letterDirections = { w:'ArrowUp', a:'ArrowLeft', s:'ArrowDown', d:'ArrowRight' };
const gameLabels = {
  ready: ['Готова', 'Начать игру', 'play'],
  playing: ['В игре', 'Пауза', 'pause'],
  paused: ['Пауза', 'Продолжить', 'play'],
  over: ['Игра окончена', 'Играть снова', 'play'],
  won: ['Победа', 'Играть снова', 'play']
};
let trail, fruit, vector, queuedVector, points, gameState, gameTimer;
let record = Math.max(0, Math.min(COLS * ROWS, parseInt(readLocal('nokia3310.record'), 10) || 0));
const scoreText = score => String(score).padStart(3, '0');

function resetGame() {
  clearTimeout(gameTimer);
  trail = START.map(cell => [...cell]);
  fruit = [15, 3];
  vector = directions.ArrowRight;
  queuedVector = null;
  points = 0;
  gameState = 'ready';
}
function syncGame() {
  const [status, action, icon] = gameLabels[gameState];
  setStatus('game-status', status, gameState);
  $('snake-action').textContent = action;
  actionIcon('snake-icon', icon);
  $('score').textContent = scoreText(points);
  $('record').textContent = scoreText(record);
  if (mode === 'snake') paintLCD();
}
function paintSnake() {
  lcdHeader('ЗМЕЙКА', scoreText(points));
  lcd.fillStyle = GRID;
  lcd.fillRect(0, 9, 84, 1);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) lcd.fillRect(3 + 4 * x, 12 + 4 * y, 1, 1);
  }
  lcd.fillStyle = INK;
  for (const [x, y] of trail) lcd.fillRect(2 + 4 * x, 11 + 4 * y, 4, 4);
  if (fruit) {
    const [x, y] = fruit;
    lcd.fillRect(4 + 4 * x, 11 + 4 * y, 1, 1);
    lcd.fillRect(2 + 4 * x, 12 + 4 * y, 4, 2);
    lcd.fillRect(3 + 4 * x, 14 + 4 * y, 2, 1);
  }
  lcd.fillStyle = GLASS;
  lcd.fillRect(3 + 4 * trail[0][0] + (vector[0] > 0 ? 1 : 0), 12 + 4 * trail[0][1] + (vector[1] > 0 ? 1 : 0), 1, 1);
  const message = { paused:'ПАУЗА', over:'ФИНИШ', won:'ПОБЕДА' }[gameState];
  if (message) {
    const width = message.length * 6 + 7;
    const x = Math.floor((84 - width) / 2);
    lcd.fillStyle = INK;
    lcd.fillRect(x, 21, width, 15);
    lcd.fillStyle = GLASS;
    lcd.fillRect(x + 1, 22, width - 2, 13);
    pixelText(message, x + 4, 25);
  }
}
function placeFruit() {
  const empty = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (!trail.some(([sx, sy]) => x === sx && y === sy)) empty.push([x, y]);
    }
  }
  return empty.length ? empty[Math.floor(Math.random() * empty.length)] : null;
}
function queueTick() { gameTimer = setTimeout(tickSnake, Math.max(95, 235 - points * 8)); }
function tickSnake() {
  if (gameState !== 'playing') return;
  vector = queuedVector || vector;
  queuedVector = null;
  const x = trail[0][0] + vector[0];
  const y = trail[0][1] + vector[1];
  const eating = fruit && x === fruit[0] && y === fruit[1];
  const occupied = eating ? trail : trail.slice(0, -1);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS || occupied.some(([sx, sy]) => x === sx && y === sy)) {
    gameState = 'over';
    syncGame();
    return;
  }
  trail.unshift([x, y]);
  if (eating) {
    points++;
    if (points > record) {
      record = points;
      writeLocal('nokia3310.record', String(record));
    }
    fruit = placeFruit();
    if (!fruit) gameState = 'won';
    syncGame();
  } else {
    trail.pop();
    paintLCD();
  }
  if (gameState === 'playing') queueTick();
}
function pauseGame() {
  if (gameState !== 'playing') return;
  clearTimeout(gameTimer);
  queuedVector = null;
  gameState = 'paused';
  syncGame();
}
function toggleGame() {
  if (gameState === 'playing') { pauseGame(); return; }
  if (gameState !== 'paused') resetGame();
  gameState = 'playing';
  syncGame();
  queueTick();
}
function steer(key) {
  const next = directions[key];
  if (!next || gameState !== 'playing' || queuedVector) return;
  if (next === vector || (next[0] + vector[0] === 0 && next[1] + vector[1] === 0)) return;
  queuedVector = next;
}

const sms = $('sms-text');
const tapLetters = { '1':'.,?!1', '2':'абвг2', '3':'деёжз3', '4':'ийкл4', '5':'мноп5', '6':'рсту6', '7':'фхцч7', '8':'шщъы8', '9':'ьэюя9', '0':' 0', '*':'@+-*' };
const draftKey = 'nokia3310.draft';
sms.value = readLocal(draftKey).slice(0, sms.maxLength);
sms.setSelectionRange(sms.value.length, sms.value.length);
let savedDraft = !!sms.value;
let caps = false;
let pendingTap = null;

function syncSms() {
  $('sms-count').textContent = sms.value.length + ' / ' + sms.maxLength;
  $('sms-save').disabled = !sms.value.trim();
  $('sms-clear').disabled = !sms.value;
  $('sms-case').textContent = caps ? 'АБВ' : 'абв';
  setStatus('sms-status', savedDraft ? 'Сохранено' : 'Черновик', savedDraft ? 'saved' : 'ready');
  if (mode === 'sms') paintLCD();
}
function paintSms() {
  lcdHeader(savedDraft ? 'СОХРАНЕНО' : 'SMS');
  lcd.fillStyle = BAND;
  for (let y = 20; y < 48; y += 9) lcd.fillRect(3, y, 78, 1);
  if (!sms.value) {
    pixelText('НАБЕРИТЕ', 3, 12, '#5e7543');
    pixelText('ТЕКСТ', 3, 21, '#5e7543');
    return;
  }
  const rows = [[]];
  for (const ch of sms.value) {
    if (ch === '\n') { rows.push([]); continue; }
    if (rows[rows.length - 1].length === 13) rows.push([]);
    rows[rows.length - 1].push(ch);
  }
  rows.slice(-4).forEach((row, i) => pixelText(row.join(''), 3, 12 + i * 9));
}
function editedSms() {
  savedDraft = false;
  $('sms-feedback').textContent = '';
  syncSms();
}
function typeOnPhone(key) {
  if (key === '#') { caps = !caps; pendingTap = null; syncSms(); return; }
  const letters = tapLetters[key];
  if (!letters) return;
  const from = sms.selectionStart;
  const to = sms.selectionEnd;
  const now = performance.now();
  const repeat = pendingTap && pendingTap.key === key && pendingTap.end === from && from === to && now - pendingTap.time < 900;
  const start = repeat ? pendingTap.start : from;
  const index = repeat ? (pendingTap.index + 1) % letters.length : 0;
  const glyph = caps ? letters[index].toUpperCase() : letters[index];
  if (sms.value.length - (to - start) + glyph.length > sms.maxLength) return;
  sms.setRangeText(glyph, start, to, 'end');
  pendingTap = { key, index, start, end: sms.selectionEnd, time: now };
  editedSms();
}
function eraseOnPhone() {
  pendingTap = null;
  let start = sms.selectionStart;
  const end = sms.selectionEnd;
  if (start === end && start > 0) {
    const previous = Array.from(sms.value.slice(0, start)).pop();
    start -= previous.length;
  }
  if (start === end) return;
  sms.setRangeText('', start, end, 'end');
  editedSms();
}
function saveSms() {
  if (!sms.value.trim()) return;
  pendingTap = null;
  const stored = writeLocal(draftKey, sms.value);
  savedDraft = true;
  $('sms-feedback').textContent = stored ? 'Черновик сохранён на этом устройстве.' : 'Черновик сохранён до закрытия страницы.';
  syncSms();
}

// Monophonic ringtone sequence: MIDI pitch and duration in beats.
const melody = [[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
const beat = .17;
const noteTimes = [];
const tuneLength = melody.reduce((time, [, beats]) => { noteTimes.push(time); return time + beats * beat; }, 0);
const bars = melody.map(([pitch]) => {
  const bar = document.createElement('span');
  bar.className = 'note-bar';
  bar.style.setProperty('--pitch', (26 + (pitch - 61) * 4.5) + '%');
  $('note-bars').append(bar);
  return bar;
});
let audioContext, toneFrame;
let voices = [];
let toneState = 'idle';
let toneTicket = 0;
let toneIndex = -1;
let toneRatio = 0;

function paintTone() {
  lcdHeader('МЕЛОДИЯ');
  melody.forEach(([pitch], i) => {
    const height = 7 + Math.round((pitch - 61) * 1.12);
    lcd.fillStyle = i === toneIndex ? INK : i < toneIndex ? '#526c36' : '#7b9450';
    lcd.fillRect(4 + i * 6, 39 - height, 4, height);
    if (i === toneIndex) lcd.fillRect(5 + i * 6, 40, 2, 1);
  });
  lcd.fillStyle = GRID;
  lcd.fillRect(3, 44, 78, 2);
  lcd.fillStyle = INK;
  lcd.fillRect(3, 44, Math.floor(78 * toneRatio), 2);
}
function toneVisual(index, ratio) {
  if (index !== toneIndex) {
    toneIndex = index;
    bars.forEach((bar, i) => {
      bar.classList.toggle('is-current', i === index);
      bar.classList.toggle('is-passed', i < index);
    });
    $('tone-counter').textContent = String(Math.min(index + 1, melody.length)).padStart(2, '0') + ' / ' + melody.length;
  }
  toneRatio = ratio;
  $('tone-progress').style.transform = 'scaleX(' + ratio + ')';
  if (mode === 'ring') paintLCD();
}
function syncTone() {
  const busy = toneState !== 'idle';
  setStatus('tone-status', toneState === 'loading' ? 'Подготовка' : busy ? 'Звучит' : 'Готов', toneState);
  $('tone-action').textContent = busy ? 'Остановить' : 'Воспроизвести';
  actionIcon('tone-icon', busy ? 'stop' : 'play');
}
function stopTone(completed = false) {
  toneTicket++;
  cancelAnimationFrame(toneFrame);
  for (const [osc, amp] of voices) {
    try { osc.stop(); } catch { /* already stopped */ }
    osc.disconnect();
    amp.disconnect();
  }
  voices = [];
  toneState = 'idle';
  syncTone();
  toneVisual(completed ? melody.length : -1, completed ? 1 : 0);
}
function scheduleMelody(context, start) {
  melody.forEach(([pitch, beats], i) => {
    const osc = context.createOscillator();
    const amp = context.createGain();
    const at = start + noteTimes[i];
    const off = at + beats * beat * .88;
    osc.type = 'square';
    osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    amp.gain.setValueAtTime(.0001, at);
    amp.gain.linearRampToValueAtTime(.075, at + .009);
    amp.gain.exponentialRampToValueAtTime(.037, off - .022);
    amp.gain.exponentialRampToValueAtTime(.0001, off);
    osc.connect(amp).connect(context.destination);
    voices.push([osc, amp]);
    osc.start(at);
    osc.stop(off);
  });
}
async function toggleTone() {
  if (toneState !== 'idle') { stopTone(); return; }
  const ticket = ++toneTicket;
  toneState = 'loading';
  syncTone();
  toneVisual(-1, 0);
  const Audio = window.AudioContext || window.webkitAudioContext;
  let context;
  try {
    if (Audio) {
      audioContext ||= new Audio();
      await audioContext.resume();
      if (audioContext.state === 'running') context = audioContext;
    }
  } catch { /* The visual sequence still works without audio. */ }
  if (ticket !== toneTicket || mode !== 'ring') return;
  let clock = () => performance.now() / 1000;
  let start;
  if (context) {
    try {
      start = context.currentTime + .035;
      scheduleMelody(context, start);
      clock = () => context.currentTime;
    } catch {
      for (const [osc, amp] of voices) { osc.disconnect(); amp.disconnect(); }
      voices = [];
      context = undefined;
    }
  }
  if (!context) start = clock();
  $('tone-hint').textContent = context ? 'Монофония · 13 нот' : 'Звук недоступен. Ноты показаны без звука.';
  toneState = 'playing';
  syncTone();
  function frame() {
    if (ticket !== toneTicket) return;
    const elapsed = clock() - start;
    if (elapsed >= tuneLength) { stopTone(true); return; }
    let index = -1;
    while (index + 1 < noteTimes.length && noteTimes[index + 1] <= elapsed) index++;
    toneVisual(index, Math.max(0, elapsed / tuneLength));
    toneFrame = requestAnimationFrame(frame);
  }
  frame();
}

function selectMode(next) {
  if (next !== mode) {
    if (mode === 'snake') pauseGame();
    if (mode === 'ring') stopTone();
    pendingTap = null;
    mode = next;
  }
  for (const tab of tabs) {
    const active = tab.dataset.mode === mode;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    $(tab.getAttribute('aria-controls')).hidden = !active;
  }
  $('mode-index').textContent = modes[mode][0];
  $('lcd-mode').textContent = modes[mode][1];
  paintLCD();
}
function activate() {
  if (mode === 'snake') toggleGame();
  else if (mode === 'sms') saveSms();
  else toggleTone();
}
function back() {
  if (mode === 'sms') eraseOnPhone();
  else if (mode === 'ring') stopTone();
  else if (gameState === 'playing') pauseGame();
  else { resetGame(); syncGame(); }
}
for (const tab of tabs) {
  tab.addEventListener('click', () => selectMode(tab.dataset.mode));
  tab.addEventListener('keydown', event => {
    const current = tabs.indexOf(tab);
    let next;
    if (event.key === 'ArrowRight') next = (current + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (current + tabs.length - 1) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    selectMode(tabs[next].dataset.mode);
    tabs[next].focus();
  });
}
for (const button of document.querySelectorAll('[data-dir]')) {
  button.addEventListener('click', () => {
    if (mode === 'snake') steer(button.dataset.dir);
    else if (mode === 'sms') {
      pendingTap = null;
      const pos = button.dataset.dir === 'ArrowUp' ? Math.max(0, sms.selectionStart - 1) : Math.min(sms.value.length, sms.selectionEnd + 1);
      sms.setSelectionRange(pos, pos);
    }
  });
}
for (const button of document.querySelectorAll('[data-key]')) {
  button.addEventListener('click', () => {
    const key = button.dataset.key;
    if (mode === 'snake') steer(digitDirections[key]);
    else if (mode === 'sms') typeOnPhone(key);
  });
}
$('phone-ok').addEventListener('click', activate);
$('phone-clear').addEventListener('click', back);
$('snake-toggle').addEventListener('click', toggleGame);
$('tone-toggle').addEventListener('click', toggleTone);
$('sms-save').addEventListener('click', saveSms);
$('sms-clear').addEventListener('click', () => {
  sms.value = '';
  pendingTap = null;
  writeLocal(draftKey, '');
  editedSms();
  sms.focus();
});
sms.addEventListener('input', () => { pendingTap = null; editedSms(); });
sms.addEventListener('pointerdown', () => { pendingTap = null; });
document.addEventListener('keydown', event => {
  if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest('input, textarea, select, [contenteditable]')) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (mode === 'snake' && gameState === 'playing' && !target?.closest('.tab')) {
    const dir = letterDirections[key] || digitDirections[key] || key;
    if (directions[dir]) { event.preventDefault(); if (!event.repeat) steer(dir); return; }
  }
  if (mode === 'sms' && (tapLetters[key] || key === '#' || key === 'Backspace')) {
    event.preventDefault();
    if (!event.repeat) { if (key === 'Backspace') eraseOnPhone(); else typeOnPhone(key); }
    return;
  }
  if (key === 'Escape') {
    if (mode === 'snake') pauseGame();
    if (mode === 'ring' && toneState !== 'idle') stopTone();
  }
  if ((key === 'Enter' || (key === ' ' && mode === 'snake')) && !target?.closest('button, a')) {
    event.preventDefault();
    if (!event.repeat) activate();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pauseGame();
    if (toneState !== 'idle') stopTone();
  }
});
resetGame();
syncGame();
syncSms();
syncTone();
selectMode('snake');
