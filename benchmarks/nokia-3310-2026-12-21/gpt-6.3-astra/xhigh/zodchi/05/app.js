'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const clamp = (x, low, high) => Math.min(high, Math.max(low, x));
const icons = {
  snake: `<path fill='currentColor' stroke='none' fill-rule='evenodd' d='M1 11H4V16H8V6H10V4H16V6H18V13H20V11H24V17H20V16H17V14H15V7H11V17H9V19H3V17H1ZM21 12V13H22V12Z'/>`,
  mail: `<rect x='3' y='5' width='18' height='14' rx='2.5'/><path d='M4 7L12 13L20 7'/>`,
  music: `<path d='M9 17V5L21 3V15M9 9L21 7'/><ellipse cx='6' cy='17.5' rx='3' ry='2.5'/><ellipse cx='18' cy='15.5' rx='3' ry='2.5'/>`,
  play: `<path d='M5 4.4Q5 2 7.1 3.2L20 10.7Q22 12 20 13.3L7.1 20.8Q5 22 5 19.6Z' fill='currentColor' stroke='none'/>`,
  pause: `<rect x='5' y='4' width='5' height='16' rx='1' fill='currentColor' stroke='none'/><rect x='14' y='4' width='5' height='16' rx='1' fill='currentColor' stroke='none'/>`,
  reset: `<path d='M3.5 10a8.6 8.6 0 1 1 1.4 7M3.5 4.5V10H9'/>`,
  sound: `<path d='M3 9H7L12 5V19L7 15H3ZM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9.3 9.3 0 0 1 0 13'/>`,
  mute: `<path d='M3 9H7L12 5V19L7 15H3ZM16 9L22 15M22 9L16 15'/>`,
  quiet: `<path d='M3 9H7L12 5V19L7 15H3ZM16 8.5a5 5 0 0 1 0 7'/>`,
  plus: `<path d='M5 12H19M12 5V19'/>`, minus: `<path d='M5 12H19'/>`,
  left: `<path d='M20 12H4M11 5L4 12L11 19'/>`, right: `<path d='M4 12H20M13 5L20 12L13 19'/>`,
  up: `<path d='M12 20V4M5 11L12 4L19 11'/>`, down: `<path d='M12 4V20M5 13L12 20L19 13'/>`,
  send: `<path d='M3 3L22 12L3 21L6 12ZM6 12H15'/>`,
  trash: `<path d='M3 6H21M9 6V3H15V6M5 6L6 20Q6 21 7 21H17Q18 21 18 20L19 6M10 10V17M14 10V17'/>`,
  repeat: `<path d='M4 11V8Q4 5 7 5H20M16 1L20 5L16 9M20 13V16Q20 19 17 19H4M8 15L4 19L8 23'/>`
};
function icon(name) {
  return `<svg viewBox='0 0 24 24' aria-hidden='true' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'>${icons[name]}</svg>`;
}
$$('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

// A ten-pixel-high block typeface shared by the heading and counters.
const numerals = [
  'M1 0H6V1H7V9H6V10H1V9H0V1H1ZM2 2V8H5V2Z',
  'M3 0H5V8H7V10H0V8H3V3H1V1H3Z',
  'M0 0H6V1H7V5H6V6H2V8H7V10H0V5H1V4H5V2H0Z',
  'M0 0H6V1H7V4H6V6H7V9H6V10H0V8H5V6H2V4H5V2H0Z',
  'M0 0H2V4H5V0H7V10H5V6H0Z',
  'M0 0H7V2H2V4H6V5H7V9H6V10H0V8H5V6H0Z',
  'M1 0H7V2H2V4H6V5H7V9H6V10H1V9H0V1H1ZM2 6V8H5V6Z',
  'M0 0H7V4H6V6H5V8H4V10H2V7H3V5H4V3H5V2H0Z',
  'M1 0H6V1H7V4H6V6H7V9H6V10H1V9H0V6H1V4H0V1H1ZM2 2V4H5V2ZM2 6V8H5V6Z',
  'M1 0H6V1H7V9H6V10H0V8H5V6H1V5H0V1H1ZM2 2V4H5V2Z'
];
function digits(value) {
  const s = String(value);
  return `<svg viewBox='0 0 ${s.length * 8.4 - 1.4} 10' fill='currentColor' fill-rule='evenodd' aria-hidden='true'>${[...s].map((n, i) => `<path transform='translate(${i * 8.4} 0)' d='${numerals[n]}'/>`).join('')}</svg>`;
}
$('#model').innerHTML = digits(3310);

// The physical keypad is built from beveled, individually pressable keycaps.
const speakers = $('#speaker');
for (let i = -3; i <= 3; i++) {
  const x = 180 + i * 13.5;
  const y = 41.5 + Math.abs(i) * .8;
  const h = 16 - Math.abs(i) * 1.3;
  speakers.innerHTML += `<g transform='translate(${x} ${y}) rotate(${i * 3})'><rect x='-3.7' y='${-h / 2 + 1.4}' width='7.4' height='${h}' rx='3.7' fill='#6e81a0'/><rect x='-3.7' y='${-h / 2}' width='7.4' height='${h}' rx='3.7' fill='#0b1424'/><rect x='-2.1' y='${-h / 2 + 1}' width='4.2' height='${h - 3}' rx='2.1' fill='#030911'/></g>`;
}
const latin = ['', '', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];
const russian = ['', '', 'абвг', 'деёжз', 'ийкл', 'мноп', 'рсту', 'фхцч', 'шщъы', 'ьэюя'];
function keyCap(key, label, x, y, angle, shape, contents, mirror = false) {
  const flip = mirror ? -1 : 1;
  const scaleY = shape === 'menuKey' ? 1.22 : 1.27;
  const layer = (style, transform = '') => `<use href='#${shape}' transform='${transform} scale(${flip} 1)' ${style}/>`;
  return `<g class='physical' data-key='${key}' role='button' tabindex='0' aria-label='${label}' transform='translate(${x} ${y}) rotate(${angle})'>
    ${layer(`fill='#050b19' opacity='.85' filter='url(#keyShadow)'`, 'translate(0 5) scale(1.08 1.18)')}
    ${layer(`fill='url(#well)'`, `translate(0 2.5) scale(1.105 ${scaleY})`)}
    ${layer(`fill='#0a1120'`, 'translate(0 2) scale(1.065 1.15)')}
    <g class='cap'>
      ${layer(`fill='url(#keySide)'`, 'translate(0 4.5) scale(1.015 1.02)')}
      ${layer(`class='surface' fill='url(#keyFace)' stroke='url(#keyStroke)' stroke-width='1.6'`)}
      ${contents}
    </g>
  </g>`;
}
let keys = keyCap('menu', 'Выбрать', 180, 350, 0, 'menuKey', `<path d='M-28 -3Q0 6 28 -3' fill='none' stroke='#f5fbff' stroke-width='7' stroke-linecap='round'/><path d='M-28 -4Q0 5 28 -4' fill='none' stroke='#2f5194' stroke-width='6.5' stroke-linecap='round'/><path d='M-27 -5Q0 3 27 -5' fill='none' stroke='#587cc0' stroke-width='1.3' stroke-linecap='round'/>`);
keys += keyCap('C', 'Стереть или сбросить', 76, 370, 34, 'functionKey', `<text y='8' text-anchor='middle' font-size='25' transform='rotate(-23)'>C</text>`);
keys += keyCap('rock', 'Вверх или вниз', 284, 370, -34, 'functionKey', `<g fill='#26334b'><path transform='translate(-19 0) rotate(34)' d='M-7 -4H7L0 5Z'/><path transform='translate(19 0) rotate(34)' d='M-7 4H7L0 -5Z'/></g><path d='M0 -12V12' stroke='#9aa5b7' stroke-width='1.3'/><path d='M1.5 -12V12' stroke='#f3f5fa' stroke-width='1'/>`, true);
['1','2','3','4','5','6','7','8','9','*','0','#'].forEach((key, index) => {
  const row = Math.floor(index / 3), col = index % 3;
  const x = [84, 180, 276][col];
  const y = col === 1 ? 464 + row * 70 : 442 + row * 72;
  const angle = (1 - col) * (15 - row * 2);
  let legend;
  if (key === '1') {
    legend = `<text x='-14' y='8' text-anchor='middle' font-size='25'>1</text><g stroke='#253048' fill='none' stroke-width='2.1'><circle cx='5' cy='1' r='4.5'/><circle cx='19' cy='1' r='4.5'/><path d='M5 5.5H19'/></g>`;
  } else if (key === '*') {
    legend = `<path d='M-12 -11V10M-21 -5L-3 5M-21 5L-3 -5M8 0H22M15 -7V7' fill='none' stroke='#1b2539' stroke-width='3.5' stroke-linecap='round'/>`;
  } else if (key === '#') {
    legend = `<text x='-11' y='9' font-size='26' text-anchor='middle'>#</text><path d='M7 1L14 -6L21 1H17V8H11V1Z' fill='#24334c'/>`;
  } else if (key === '0') {
    legend = `<text x='-9' y='8' text-anchor='middle' font-size='25'>0</text><path d='M6 1V5H22V1' fill='none' stroke='#253048' stroke-width='2.3'/>`;
  } else {
    legend = `<text x='-17' y='8' text-anchor='middle' font-size='25'>${key}</text><text class='letters' data-number='${key}' x='10' y='5' font-size='13.5' text-anchor='middle' letter-spacing='-.3'>${latin[+key]}</text>`;
  }
  if (key === '5') legend += `<circle cx='-32' cy='0' r='1.9' fill='#f8fbff'/><circle cx='32' cy='0' r='1.9' fill='#f8fbff'/>`;
  keys += keyCap(key, key, x, y, angle, col === 1 ? 'centerKey' : 'sideKey', `<g transform='rotate(${-angle * .58})'>${legend}</g>`, col === 2);
});
$('#keys').innerHTML = keys;

// Monochrome 84 × 48 LCD. Each glyph consists of seven 5-bit rows.
const font = {
  '0':'0e11131519110e','1':'040c040404040e','2':'0e11010204081f','3':'1e01010e01011e','4':'02060a121f0202','5':'1f10101e01011e','6':'0e10101e11110e','7':'1f010204080808','8':'0e11110e11110e','9':'0e11110f01010e',
  A:'0e11111f111111',B:'1e11111e11111e',C:'0e11101010110e',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',G:'0e11101711110e',H:'1111111f111111',I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
  Б:'1f10101e11111e',Г:'1f101010101010',Д:'07090909091f11',Ё:'0a001f101e101f',Ж:'1515150e151515',З:'1e01010e01011e',И:'11111315191111',Й:'0a041113151911',Л:'07090909090911',П:'1f111111111111',У:'1111110f01010e',Ф:'040e1515150e04',Ц:'12121212121f01',Ч:'1111110f010101',Ш:'1515151515151f',Щ:'15151515151f01',Ъ:'1810101e11111e',Ы:'1111111d15151d',Ь:'1010101e11111e',Э:'0e11010701110e',Ю:'1215151d151512',Я:'0f11110f050911',
  а:'00000e010f110f',б:'030c101e11110e',в:'00001e111e111e',г:'00001f10101010',д:'00000e0a0a1f11',е:'00000e111f100e',ё:'0a000e111f100e',ж:'000015150e1515',з:'00001e010e011e',и:'00001113151911',й:'0a041113151911',к:'000011121c1211',л:'00000709090911',м:'0000111b151111',н:'000011111f1111',о:'00000e1111110e',п:'00001f11111111',р:'00001e11111e10',с:'00000f1010100f',т:'00001f04040404',у:'000011110f010e',ф:'04040e15150e04',х:'0000110a040a11',ц:'00001212121f01',ч:'000011110f0101',ш:'0000151515151f',щ:'00001515151f01',ъ:'000018101e111e',ы:'000011111d151d',ь:'000010101e111e',э:'00001e0107011e',ю:'000012151d1512',я:'00000f110f0911',
  ':':'00040400040400','.':'00000000000606',',':'00000000040408','!':'04040404040004','?':'0e110102040004','-':'0000001f000000','+':'0004041f040400','/':'01010204081010','*':'000a041f040a00','#':'0a0a1f0a1f0a0a','(':'02040808080402',')':'08040202020408','@':'0e11171517100e','=':'00001f001f0000',' ':'00000000000000','_':'0000000000001f',';':'00040400040408','%':'19190204081313'
};
Object.entries({А:'A',В:'B',С:'C',Е:'E',Н:'H',К:'K',М:'M',О:'O',Р:'P',Т:'T',Х:'X'}).forEach(([a, b]) => font[a] = font[b]);
const glyphs = {};
Object.entries(font).forEach(([letter, rows]) => glyphs[letter] = rows.match(/../g).map(x => parseInt(x, 16)));
const canvas = $('#lcd');
const ctx = canvas.getContext('2d');
const pixels = new Uint8Array(84 * 48);
function box(x, y, w, h, color = 1) {
  for (let j = Math.max(0, y); j < Math.min(48, y + h); j++) {
    for (let i = Math.max(0, x); i < Math.min(84, x + w); i++) pixels[j * 84 + i] = color;
  }
}
function dot(x, y, color = 1) { box(x, y, 1, 1, color); }
function lcdText(text, x, y) {
  for (const letter of String(text)) {
    const glyph = glyphs[letter] || glyphs[letter.toUpperCase()] || glyphs['?'];
    glyph.forEach((row, j) => {
      for (let i = 0; i < 5; i++) if (row & (16 >> i)) dot(x + i, y + j);
    });
    x += 6;
  }
}
function centered(text, y) { lcdText(text, Math.round((85 - text.length * 6) / 2), y); }
function softLabel(text) {
  const margin = Math.floor((84 - text.length * 6) / 2) - 4;
  box(1, 43, margin, 1); box(83 - margin, 43, margin, 1);
  centered(text, 39);
}
function statusLine(text) {
  box(1, 1, 5, 1); box(3, 1, 1, 7); dot(1, 2); dot(5, 2); dot(2, 3); dot(4, 3);
  for (let i = 0; i < 4; i++) box(6 + i * 2, 7 - i * 2, 1, i * 2 + 1);
  box(70, 1, 12, 7); box(71, 2, 10, 5, 0); box(82, 3, 1, 3);
  for (let i = 0; i < 3; i++) box(72 + 3 * i, 3, 2, 3);
  centered(text, 1);
}
function paintPixels() {
  ctx.clearRect(0, 0, 504, 288);
  ctx.fillStyle = '#17280c';
  for (let i = 0; i < pixels.length; i++) {
    if (pixels[i]) ctx.fillRect((i % 84) * 6, Math.floor(i / 84) * 6, 6, 6);
  }
  ctx.fillStyle = 'rgba(255,255,255,.19)';
  for (let x = 0; x < 504; x += 6) ctx.fillRect(x, 0, 1, 288);
  for (let y = 0; y < 288; y += 6) ctx.fillRect(0, y, 504, 1);
  ctx.fillStyle = 'rgba(39,59,15,.07)';
  for (let x = 0; x < 504; x += 6) ctx.fillRect(x, 0, 1, 288);
  for (let y = 0; y < 288; y += 6) ctx.fillRect(0, y, 504, 1);
}
function previewSnake() {
  function block(x, y) { box(x + 1, y, 3, 5); box(x, y + 1, 5, 3); }
  box(6, 19, 3, 6); dot(7, 18);
  block(5, 24);
  for (let x = 5; x <= 25; x += 5) block(x, 29);
  for (let y = 14; y <= 24; y += 5) block(25, y);
  for (let x = 30; x <= 45; x += 5) block(x, 14);
  block(45, 19); block(45, 24); block(50, 24);
  box(55, 23, 8, 6); box(56, 22, 6, 8); box(59, 23, 2, 2, 0);
  box(63, 26, 4, 1); dot(67, 25); dot(67, 27);
  box(71, 23, 9, 5); box(72, 22, 7, 7); box(73, 29, 2, 1); box(76, 29, 2, 1);
  dot(75, 22, 0); box(75, 19, 1, 3); box(76, 18, 3, 2); dot(79, 17); box(72, 24, 1, 2, 0);
}

let mode = 'snake';
let dirty = true;
let muted = false;
let volume = .65;
let audioContext, master;
function unlockAudio() {
  try {
    if (!audioContext) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      audioContext = new Audio();
      master = audioContext.createGain();
      master.gain.value = muted ? 0 : volume;
      master.connect(audioContext.destination);
    }
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
  } catch (_) { /* The visualizer also works without audio hardware. */ }
}
function tone(frequency, duration = .06, level = .055, type = 'square') {
  if (!audioContext || !frequency) return null;
  const osc = audioContext.createOscillator(), envelope = audioContext.createGain();
  const t = audioContext.currentTime;
  duration = Math.max(.02, duration);
  osc.type = type;
  osc.frequency.value = frequency;
  envelope.gain.setValueAtTime(0, t);
  envelope.gain.linearRampToValueAtTime(level, t + .005);
  envelope.gain.setValueAtTime(level * .82, t + duration * .7);
  envelope.gain.exponentialRampToValueAtTime(.0001, t + duration);
  osc.connect(envelope); envelope.connect(master);
  osc.start(t); osc.stop(t + duration + .01);
  osc.onended = () => { osc.disconnect(); envelope.disconnect(); };
  return osc;
}
function updateVolume() {
  if (master) master.gain.setTargetAtTime(muted ? 0 : volume, audioContext.currentTime, .012);
  $('#volume').value = Math.round(volume * 100);
  $('#percent').textContent = Math.round(volume * 100) + '%';
  $('#volume').style.background = `linear-gradient(to right, var(--lime) ${volume * 100}%, #344157 ${volume * 100}%)`;
  setIconButton($('#sound'), muted || !volume ? 'sound' : 'mute', muted || !volume ? 'Включить звук' : 'Выключить звук');
  $('#sound').innerHTML = icon(muted || !volume ? 'mute' : 'sound');
  $('#sound').setAttribute('aria-pressed', String(muted || !volume));
}

// Snake wraps around the edges, as on the classic monochrome handset.
const directions = {up:[0,-1], down:[0,1], left:[-1,0], right:[1,0]};
let phase = 'ready', speed = 3, score = 0, best = 0;
let snake = [], fruit = [18, 5], direction = 'right', turns = [], nextStep = 0;
try { best = clamp(parseInt(localStorage.getItem('nokia3310.best'), 10) || 0, 0, 999); } catch (_) {}
function resetGame() {
  phase = 'ready'; score = 0; direction = 'right'; turns = [];
  snake = [[13,5],[12,5],[11,5],[10,5],[9,5]];
  fruit = [18,5];
  refresh();
}
function interval() { return [0, 270, 210, 160, 115, 82][speed]; }
function gameAction() {
  if (phase === 'running') {
    phase = 'paused'; tone(440);
  } else {
    if (phase === 'over' || phase === 'won') resetGame();
    phase = 'running'; nextStep = performance.now() + interval(); tone(880);
  }
  refresh();
}
function changeSpeed(delta) {
  speed = clamp(speed + delta, 1, 5);
  if (phase === 'running') nextStep = performance.now() + interval();
  tone(480 + speed * 110, .045, .035);
  refresh();
}
function turn(next) {
  if (phase === 'over' || phase === 'won') return;
  if (phase === 'ready') {
    if (next === 'left') { snake.reverse(); direction = 'left'; fruit = [3,5]; }
    gameAction();
  }
  if (phase !== 'running' || turns.length >= 2) return;
  const old = directions[turns[turns.length - 1] || direction];
  const d = directions[next];
  if (old[0] * d[0] + old[1] * d[1] === 0) turns.push(next);
}
function advance(now) {
  nextStep = now + interval();
  if (turns.length) direction = turns.shift();
  const d = directions[direction];
  const x = (snake[0][0] + d[0] + 21) % 21, y = (snake[0][1] + d[1] + 10) % 10;
  const ate = x === fruit[0] && y === fruit[1];
  const length = snake.length - (ate ? 0 : 1);
  if (snake.some(([sx, sy], i) => i < length && sx === x && sy === y)) {
    phase = 'over'; tone(155, .36, .12); refresh(); return;
  }
  snake.unshift([x,y]);
  if (!ate) snake.pop();
  else {
    score++;
    if (score > best) {
      best = score;
      try { localStorage.setItem('nokia3310.best', String(best)); } catch (_) {}
    }
    tone(1175, .095, .09);
    const free = [];
    for (let i = 0; i < 210; i++) {
      const px = i % 21, py = Math.floor(i / 21);
      if (!snake.some(([sx,sy]) => sx === px && sy === py)) free.push([px,py]);
    }
    if (!free.length) phase = 'won';
    else fruit = free[Math.floor(Math.random() * free.length)];
    refresh();
  }
  dirty = true;
}
function drawGame() {
  if (phase === 'ready') {
    const now = new Date();
    statusLine(String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'));
    previewSnake(); softLabel('Старт'); return;
  }
  statusLine(String(score).padStart(3, '0'));
  if (phase === 'paused') {
    box(36, 15, 4, 10); box(44, 15, 4, 10);
    centered('Пауза', 28); softLabel('Дальше'); return;
  }
  if (phase === 'over' || phase === 'won') {
    centered(phase === 'won' ? 'Победа!' : 'Конец игры', 15);
    centered('Счёт ' + score, 26); softLabel('Снова'); return;
  }
  snake.forEach(([x, y], i) => {
    x *= 4; y = 8 + y * 4;
    box(x, y, 4, 4);
    if (i) { dot(x, y, 0); dot(x + 3, y + 3, 0); }
    else {
      const [dx,dy] = directions[direction];
      dot(x + 1 + (dx > 0 ? 1 : 0), y + 1 + (dy > 0 ? 1 : 0), 0);
    }
  });
  const x = fruit[0] * 4, y = 8 + fruit[1] * 4;
  box(x, y + 1, 4, 2); box(x + 1, y + 3, 2, 1); dot(x + 2, y);
}

// Multi-tap SMS entry, with a synchronized native keyboard editor.
const message = $('#message');
let layout = 0, lastTap = null, sentUntil = 0;
const layouts = ['АБВ', 'ABC', '123'];
function changeLabels() {
  $$('.letters').forEach(el => {
    const n = Number(el.dataset.number);
    el.textContent = mode === 'sms' && layout === 0 ? russian[n] : mode === 'sms' && layout === 2 ? '' : latin[n];
    el.setAttribute('font-size', el.textContent.length > 3 ? '11.6' : '13.5');
  });
  $('#language').textContent = layouts[layout];
}
function editSMS() {
  sentUntil = 0; $('#status').textContent = '';
  $('#count').textContent = `${message.value.length} / 160`;
  refresh();
}
function smsKey(key) {
  tone(650, .035, .028);
  let start = message.selectionStart, end = message.selectionEnd;
  if (key === '#') {
    layout = (layout + 1) % 3; lastTap = null; changeLabels(); dirty = true; return;
  }
  if (key === 'C') {
    if (start === end && start) {
      start--;
      if (start > 0 && message.value.charCodeAt(start) >= 0xdc00 && message.value.charCodeAt(start) <= 0xdfff) start--;
    }
    message.setRangeText('', start, end, 'end'); lastTap = null;
  } else if (key === 'up' || key === 'down') {
    const pos = clamp(start + (key === 'up' ? -1 : 1), 0, message.value.length);
    message.setSelectionRange(pos, pos); lastTap = null; dirty = true; return;
  } else {
    const alphabet = layout === 0 ? russian : latin;
    const options = key === '*' ? '.,?!+-=()@*' : layout === 2 ? key : key === '0' ? ' 0' : key === '1' ? '.,?!1' : alphabet[Number(key)] + key;
    const now = performance.now();
    let index = 0;
    if (lastTap && lastTap.key === key && now - lastTap.time < 850 && start === end && start === lastTap.end && options.length > 1) {
      index = (lastTap.index + 1) % options.length;
      start--;
    }
    if (message.value.length - (end - start) >= 160) return;
    let letter = options[index];
    if (start === 0 || /[.!?] $/.test(message.value.slice(0, start))) letter = letter.toUpperCase();
    message.setRangeText(letter, start, end, 'end');
    lastTap = {key, index, end: start + 1, time: now};
  }
  message.scrollTop = message.scrollHeight;
  editSMS();
}
function sendSMS() {
  if (!message.value.trim()) return;
  message.value = ''; lastTap = null; editSMS();
  sentUntil = performance.now() + 2600;
  $('#status').textContent = 'Сообщение отправлено в эмуляторе';
  tone(988, .13, .07); setTimeout(() => tone(1319, .18, .07), 145);
  dirty = true;
}
function drawSMS() {
  if (sentUntil) {
    const x = 28, y = 6;
    box(x, y, 28, 17); box(x + 2, y + 2, 24, 13, 0);
    for (let i = 0; i < 12; i++) {
      const dy = 2 + Math.floor(i * .65);
      box(x + i + 2, y + dy, 1, 2); box(x + 25 - i, y + dy, 1, 2);
    }
    centered('Отправлено', 29); return;
  }
  lcdText(layouts[layout], 1, 0);
  const count = String(message.value.length) + '/160';
  lcdText(count, 84 - 6 * count.length, 0);
  box(0, 8, 84, 1);
  const lines = [''];
  let cursorRow = 0, cursorCol = 0, offset = 0;
  const caret = message.selectionEnd;
  for (const c of message.value) {
    if (c === '\n') lines.push('');
    else {
      if (lines[lines.length - 1].length === 14) lines.push('');
      lines[lines.length - 1] += c.length > 1 ? '?' : c;
    }
    offset += c.length;
    if (offset <= caret) { cursorRow = lines.length - 1; cursorCol = lines[cursorRow].length; }
  }
  if (cursorCol === 14) { cursorRow++; cursorCol = 0; }
  const first = Math.max(0, cursorRow - 2);
  for (let i = 0; i < 3; i++) lcdText(lines[i + first] || '', 0, 11 + i * 9);
  if (Math.floor(performance.now() / 480) % 2 === 0) box(cursorCol * 6, 11 + (cursorRow - first) * 9, 1, 7);
  softLabel('Отпр.');
}
message.addEventListener('input', () => { lastTap = null; editSMS(); });
message.addEventListener('select', () => dirty = true);
message.addEventListener('pointerdown', () => lastTap = null);
message.addEventListener('keyup', () => dirty = true);

// Monophonic classic melody and a note-synchronized, seekable visualizer.
const notes = [[1318.51,1],[1174.66,1],[739.99,2],[830.61,2],[1108.73,1],[987.77,1],[587.33,2],[659.26,2],[987.77,1],[880,1],[554.37,2],[659.26,2],[880,4],[0,2]];
let elapsed = 0;
const melody = notes.map(([frequency, units]) => {
  const start = elapsed; elapsed += units / 6;
  return {frequency, start, end: elapsed};
});
let playing = false, repeat = true, position = 0, anchor = 0, playingNote = -1, voice = null;
let levels = [];
const bars = $('#bars');
for (let i = 0; i < 48; i++) bars.append(document.createElement('i'));
function stopVoice() {
  if (voice) { try { voice.stop(); } catch (_) {} }
  voice = null; playingNote = -1;
}
function pauseRingtone() {
  if (playing) position = clamp((performance.now() - anchor) / 1000, 0, 4);
  playing = false; stopVoice(); refresh();
}
function ringAction() {
  if (playing) { pauseRingtone(); return; }
  if (position >= 3.999) position = 0;
  playing = true; anchor = performance.now() - position * 1000;
  updateRing(performance.now()); refresh();
}
function seekTo(t) {
  position = clamp(t, 0, 4); anchor = performance.now() - position * 1000;
  stopVoice(); updateRing(performance.now()); dirty = true;
}
function updateRing(now) {
  if (playing) {
    position = Math.max(0, (now - anchor) / 1000);
    if (position >= 4) {
      if (repeat) { position %= 4; anchor = now - position * 1000; stopVoice(); }
      else { playing = false; position = 4; stopVoice(); refresh(); }
    }
  }
  const index = melody.findIndex(n => position < n.end);
  const note = melody[index] || melody[melody.length - 1];
  if (playing && index !== playingNote) {
    stopVoice(); playingNote = index;
    voice = tone(note.frequency, Math.max(.02, note.end - position - .018), .09);
  }
  const pulse = playing && note.frequency ? Math.exp(-(position - note.start) * 3.6) : 0;
  levels = [];
  for (let i = 0; i < 48; i++) {
    const idle = .15 + .35 * Math.abs(Math.sin(i * 1.93) * Math.sin(i * .28)) + .2 * Math.abs(Math.cos(i * .62));
    const frequency = note.frequency / 1400;
    const motion = .1 + .85 * Math.abs(Math.sin(i * .36 + position * 9) * Math.cos(i * .16 - position * 8 + frequency * 5));
    const level = playing ? clamp(.08 + pulse * motion * 1.28, .08, 1) : idle;
    levels.push(level);
    const bar = bars.children[i];
    bar.style.height = Math.round(level * 100) + '%';
    bar.classList.toggle('lit', i / 48 < position / 4 || (playing && level > .64));
  }
  $('#time').textContent = '0:0' + Math.floor(position) + ' / 0:04';
  $('#seek').value = position;
  dirty = true;
}
function drawRing() {
  statusLine('NOKIA');
  for (let i = 0; i < 20; i++) {
    const h = Math.round((levels[Math.floor(i * 2.4)] || .2) * 20);
    for (let j = 0; j < Math.max(1, h); j += 3) box(2 + 4 * i, 33 - j, 3, 2);
  }
  softLabel(playing ? 'Пауза' : 'Играть');
}
$('#seek').addEventListener('input', e => { unlockAudio(); seekTo(+e.target.value); });
$('#volume').addEventListener('input', e => { unlockAudio(); volume = +e.target.value / 100; muted = false; updateVolume(); });

function setIconButton(button, glyph, label) {
  button.innerHTML = icon(glyph);
  button.title = label; button.setAttribute('aria-label', label);
}
function refresh() {
  dirty = true;
  const action = $('#action'), extra = $('#extra');
  action.disabled = false; extra.disabled = false;
  extra.classList.remove('on'); extra.removeAttribute('aria-pressed');
  let caption, glyph = 'play';
  if (mode === 'snake') {
    caption = {ready:'Начать игру', running:'Пауза', paused:'Продолжить', over:'Играть снова', won:'Играть снова'}[phase];
    if (phase === 'running') glyph = 'pause';
    $('#score').innerHTML = digits(String(score).padStart(3, '0'));
    $('#best').innerHTML = digits(String(best).padStart(3, '0'));
    $('#speed').innerHTML = digits(speed);
    $('#score').setAttribute('aria-label', 'Счёт: ' + score);
    $('#best').setAttribute('aria-label', 'Рекорд: ' + best);
    $('#speed').setAttribute('aria-label', 'Скорость: ' + speed);
    $('#slower').disabled = speed === 1; $('#faster').disabled = speed === 5;
    setIconButton(extra, 'reset', 'Начать заново');
  } else if (mode === 'sms') {
    caption = 'Отправить'; glyph = 'send';
    action.disabled = !message.value.trim(); extra.disabled = !message.value;
    setIconButton(extra, 'trash', 'Очистить сообщение');
  } else {
    caption = playing ? 'Пауза' : position > 0 && position < 4 ? 'Продолжить' : 'Воспроизвести';
    glyph = playing ? 'pause' : 'play';
    setIconButton(extra, 'repeat', repeat ? 'Отключить повтор' : 'Включить повтор');
    extra.classList.toggle('on', repeat); extra.setAttribute('aria-pressed', String(repeat));
  }
  action.innerHTML = icon(glyph) + `<span>${caption}</span>`;
  $('[data-key=menu]').setAttribute('aria-label', caption);
  canvas.setAttribute('aria-label', mode === 'snake' ? `Змейка. Счёт: ${score}. ${caption}` : mode === 'sms' ? 'SMS: ' + message.value : 'Nokia Tune. ' + caption);
}
function selectMode(next) {
  if (mode !== next && phase === 'running') phase = 'paused';
  if (mode !== next && playing) pauseRingtone();
  mode = next; lastTap = null; sentUntil = 0; $('#status').textContent = '';
  $$('.tabs button').forEach(button => {
    const isActive = button.dataset.tab === mode;
    button.classList.toggle('active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
  });
  $$('[data-mode]').forEach(el => el.hidden = el.dataset.mode !== mode);
  $('#device').classList.toggle('game', mode === 'snake');
  changeLabels();
  if (mode === 'ring') updateRing(performance.now());
  refresh();
}
function mainAction() {
  unlockAudio();
  if (mode === 'snake') gameAction();
  else if (mode === 'sms') sendSMS();
  else ringAction();
}
function extraAction() {
  unlockAudio();
  if (mode === 'snake') { resetGame(); tone(330, .07); }
  else if (mode === 'sms') { message.value = ''; lastTap = null; editSMS(); }
  else { repeat = !repeat; refresh(); }
}
function hardware(key) {
  unlockAudio();
  if (key === 'menu') { mainAction(); return; }
  if (mode === 'sms') { smsKey(key); return; }
  if (mode === 'ring') {
    if (key === 'C') { pauseRingtone(); seekTo(0); refresh(); }
    else if (key === 'up' || key === 'down') {
      volume = clamp(volume + (key === 'up' ? .05 : -.05), 0, 1); muted = false; updateVolume();
    } else if (key === '5') ringAction();
    else if (key === '*' || key === '#') extraAction();
    else if (key === '4' || key === '6') seekTo(position + (key === '6' ? .5 : -.5));
    else if (/^[0-9]$/.test(key)) seekTo(Number(key) * .4);
    return;
  }
  const arrow = {'2':'up', '4':'left', '6':'right', '8':'down'}[key];
  if (arrow) turn(arrow);
  else if (key === 'C') extraAction();
  else if (key === '5' || key === '0') gameAction();
  else if (key === 'up' || key === 'down') {
    if (phase === 'running') turn(key);
    else changeSpeed(key === 'up' ? 1 : -1);
  } else if (key === '7' || key === '9') {
    const cycle = ['up','right','down','left'];
    const current = turns[turns.length - 1] || direction;
    turn(cycle[(cycle.indexOf(current) + (key === '9' ? 1 : 3)) % 4]);
  } else changeSpeed(key === '1' || key === '*' ? -1 : 1);
}
function flash(el) {
  if (!el) return;
  el.classList.add('pressed');
  clearTimeout(el.pressTimer); el.pressTimer = setTimeout(() => el.classList.remove('pressed'), 120);
}
let swipe = null, swipeCompleted = false;
const device = $('#device');
device.addEventListener('pointerdown', e => {
  swipeCompleted = false;
  if (mode === 'snake') swipe = {x:e.clientX, y:e.clientY, id:e.pointerId};
});
device.addEventListener('pointerup', e => {
  if (!swipe || swipe.id !== e.pointerId || mode !== 'snake') return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
  swipe = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
  swipeCompleted = true; unlockAudio();
  turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
});
device.addEventListener('pointercancel', () => swipe = null);
$$('.physical').forEach(el => {
  el.addEventListener('click', e => {
    if (swipeCompleted) return;
    let key = el.dataset.key;
    if (key === 'rock') {
      const rect = el.getBoundingClientRect();
      key = e.clientX > rect.left + rect.width / 2 ? 'up' : 'down';
    }
    flash(el); hardware(key);
  });
  el.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.code !== 'Space') return;
    e.preventDefault(); e.stopPropagation();
    if (!e.repeat) { flash(el); hardware(el.dataset.key === 'rock' ? (e.shiftKey ? 'down' : 'up') : el.dataset.key); }
  });
});
$$('.tabs button').forEach(button => button.addEventListener('click', () => selectMode(button.dataset.tab)));
$('#action').addEventListener('click', mainAction);
$('#extra').addEventListener('click', extraAction);
$('#slower').addEventListener('click', () => { unlockAudio(); changeSpeed(-1); });
$('#faster').addEventListener('click', () => { unlockAudio(); changeSpeed(1); });
$('#sound').addEventListener('click', () => {
  unlockAudio();
  if (!volume) { volume = .65; muted = false; } else muted = !muted;
  updateVolume();
  if (!muted && !playing) tone(880, .07, .05);
});
window.addEventListener('keydown', e => {
  if (e.altKey || e.metaKey || e.ctrlKey) {
    if (mode === 'sms' && e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); mainAction(); }
    return;
  }
  if (e.target === message || e.target.tagName === 'INPUT') return;
  if (e.key === 'Escape') {
    if (phase === 'running' && mode === 'snake') gameAction();
    else if (mode === 'ring' && playing) pauseRingtone();
    return;
  }
  if (mode === 'sms') {
    if (e.key === 'Backspace') { e.preventDefault(); hardware('C'); }
    else if (e.key.length === 1 && !(e.code === 'Space' && e.target.tagName === 'BUTTON')) {
      e.preventDefault(); message.focus();
      if (message.value.length - (message.selectionEnd - message.selectionStart) < 160) {
        message.setRangeText(e.key, message.selectionStart, message.selectionEnd, 'end'); lastTap = null; editSMS();
      }
    }
    return;
  }
  const arrow = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'}[e.code];
  if (arrow) {
    e.preventDefault(); unlockAudio();
    if (mode === 'snake') {
      turn(arrow);
      const key = {up:2,down:8,left:4,right:6}[arrow];
      flash($(`[data-key='${key}']`));
    } else if (arrow === 'up' || arrow === 'down') hardware(arrow);
    else seekTo(position + (arrow === 'right' ? .25 : -.25));
  } else if (e.code === 'Space') {
    e.preventDefault(); if (!e.repeat) { mainAction(); flash($('[data-key=menu]')); }
  } else if (/^[0-9*#]$/.test(e.key) && !e.repeat) {
    e.preventDefault(); hardware(e.key); flash($(`[data-key='${e.key}']`));
  } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON' && !e.repeat) mainAction();
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) return;
  if (phase === 'running') { phase = 'paused'; refresh(); }
  if (playing) pauseRingtone();
});

let lastFrame = 0, lastPaint = 0;
function frame(now) {
  if (mode === 'snake' && phase === 'running' && now >= nextStep) advance(now);
  if (mode === 'ring' && playing && now - lastFrame > 30) { updateRing(now); lastFrame = now; }
  if (sentUntil && now >= sentUntil) { sentUntil = 0; $('#status').textContent = ''; dirty = true; }
  if (dirty || now - lastPaint > 460) {
    pixels.fill(0);
    if (mode === 'snake') drawGame();
    else if (mode === 'sms') drawSMS();
    else drawRing();
    paintPixels(); lastPaint = now; dirty = false;
  }
  requestAnimationFrame(frame);
}
resetGame(); selectMode('snake'); updateVolume(); frame(performance.now());
