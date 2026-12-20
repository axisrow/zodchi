'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));

const letters = {
  ru: [' ', '.,?!-:()', 'абвг', 'деёжз', 'ийкл', 'мноп', 'рсту', 'фхцч', 'шщъы', 'ьэюя'],
  en: [' ', '.,?!-:()', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz']
};

function makeHardware() {
  const speaker = [29, 42, 49, 42, 29].map((w, i) => {
    const x = 160 - w / 2, y = 27 + i * 8;
    return `<rect x="${x - 1}" y="${y + 1}" width="${w + 2}" height="5" rx="2.5" fill="#ecf1ff" opacity=".32"/>
      <rect x="${x}" y="${y}" width="${w}" height="4.6" rx="2.3" fill="#191f31"/>
      <rect x="${x + 1}" y="${y}" width="${w - 2}" height="3.3" rx="1.7" fill="#050814"/>`;
  });
  $('#speaker').innerHTML = speaker.join('');

  function cap(key, label, x, y, angle, d, face, flip = false) {
    const outline = `<path d="${d}"${flip ? ' transform="scale(-1 1)"' : ''}`;
    return `<g transform="translate(${x} ${y}) rotate(${angle})" class="key" data-key="${key}" role="button" aria-label="${label}" tabindex="0">
      ${outline} fill="#080d1a" stroke="#101323" stroke-width="8" opacity=".45" class="shadow"/>
      ${outline} fill="#090d1a" stroke="#070a15" stroke-width="4.5"/>
      <g class="cap">
        ${outline} fill="url(#keyEdge)"/>
        <g transform="translate(-.6 -3.2) scale(.964 .886)">
          ${outline} fill="url(#keyFace)" stroke="#d7dce5" stroke-width=".8"/>
          ${outline} fill="url(#shine)"/>
        </g>
        <g fill="#152039" font-family="Arial, sans-serif" text-anchor="middle">${face}</g>
      </g></g>`;
  }

  let markup = cap('ok', 'Выбор', 160, 355, 0,
    'M-60-8C-67-26-52-30-35-27Q0-22 35-27C52-30 67-26 60-8C49 17 26 29 0 29S-49 17-60-8Z',
    '<path d="M-32-7Q0-1 32-7" stroke="#fff" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M-32-8Q0-2 32-8" stroke="#2548ab" stroke-width="7" stroke-linecap="round" fill="none"/>');
  const side = 'M-48-1Q-49-25-23-21L26-13C55-9 54 18 29 20Q-1 23-32 19Q-48 17-48-1Z';
  markup += cap('clear', 'C, стереть или вернуться', 73, 376, 32, side,
    '<text x="-5" y="6" transform="rotate(-14)" font-weight="bold" font-size="24">C</text>');
  const rocker = cap('rocker', 'Навигация', 247, 376, -32, side,
    '<path d="M-32-6l8 10 8-10M15 1l8-10 8 10" stroke="#192447" fill="none" stroke-linejoin="round" stroke-linecap="round" stroke-width="4"/><path d="M1-12V12" stroke="#9fa8b9" stroke-width="2"/><path d="M3-12V12" stroke="#fff" stroke-width="1.4"/>', true);
  markup += rocker.replace('role="button"', 'role="group"').replace('tabindex="0"', '')
    .replace(/<\/g>$/, `<rect x="-53" y="-25" width="53" height="50" opacity="0" pointer-events="all" data-key="down" role="button" tabindex="0" aria-label="Вниз"/>
    <rect x="0" y="-25" width="53" height="50" opacity="0" pointer-events="all" data-key="up" role="button" tabindex="0" aria-label="Вверх"/></g>`);

  const middle = 'M-40-7Q-40-22-21-22Q0-23 21-22Q40-22 40-7V2Q38 22 0 23Q-38 22-40 2Z';
  const outer = 'M-40-4Q-40-25-17-23L21-18Q40-16 40 1Q40 20 21 21Q-6 24-27 17Q-40 12-40-4Z';
  [...'123456789*0#'].forEach((key, i) => {
    const row = Math.floor(i / 3), col = i % 3 - 1;
    const x = 160 + col * (92 - row * 1.2);
    const y = 457 + row * 63 - Math.abs(col) * (12 - row * 1.6);
    let face;
    if (key === '1') face = '<path d="M2 3h6v-8h8v8h6v-8h8v8h4" fill="none" stroke="#152039" stroke-width="2"/>';
    else if (key === '*') face = '<text x="15" y="5" font-size="20">+</text>';
    else if (key === '#') face = '<path d="M6 4h6v-7H8l8-8 8 8h-4v7h6" fill="none" stroke="#152039" stroke-width="2"/>';
    else if (key === '0') face = '<path d="M4-4v6h18v-6" fill="none" stroke="#152039" stroke-width="2.5"/>';
    else face = `<text class="letters" x="11" y="3" font-size="15" font-weight="bold">${letters.en[key]}</text>`;
    const num = `<text x="${key === '1' ? -17 : -16}" y="${key === '*' ? 14 : 6}" font-size="${key === '*' ? 34 : 26}" font-weight="bold">${key}</text>`;
    markup += cap(key, key, x, y, -col * (8 - row * 1.3), col ? outer : middle, num + face, col === 1);
  });
  $('#keypad').innerHTML = markup;
}
makeHardware();

// An 84 × 48 framebuffer. Each byte of a glyph encodes a column, top bit first.
const glyphs = {
  ' ': '000000', '.':'03', ',':'0102', ':':'12', ';':'0112', '!':'7d', '?':'2040454830',
  '-':'080808', '_':'0101010101', '+':'081c08', '=':'141414', '/':'0102040810',
  '(': '1c2241', ')':'41221c', '"':'600060', "'":'60', '#':'147f147f14', '*':'281c28',
  '%':'6166083363', '@':'3e4155493c', '<':'081422', '>':'221408', '|':'7f', '…':'0100010001',
  '–':'08080808', '—':'080808080808', '«':'08140814', '»':'14081408',
  '“':'30403040', '”':'10601060', '’':'1060', '[':'7f4141', ']':'41417f',
  '&':'3649552205', '$':'122a7f2a24', '₽':'147f545420', '^':'204020',
  '0':'3e4549513e', '1':'21417f0101', '2':'2345494931', '3':'2241494936', '4':'0c14247f04',
  '5':'7249494946', '6':'3e49494926', '7':'4047485060', '8':'3649494936', '9':'324949493e',
  A:'3f4848483f', B:'7f49494936', C:'3e41414122', D:'7f4141221c', E:'7f49494941',
  F:'7f48484840', G:'3e4141492e', H:'7f0808087f', I:'417f41', J:'0201417e40',
  K:'7f08142241', L:'7f01010101', M:'7f2010207f', N:'7f1008047f', O:'3e4141413e',
  P:'7f48484830', Q:'3e4145423d', R:'7f484c4a31', S:'3249494926', T:'40407f4040',
  U:'7e0101017e', V:'7c0201027c', W:'7f0204027f', X:'6314081463', Y:'7008070870', Z:'4345495161',
  Б:'7f49494946', Г:'7f40404040', Д:'03063a427e03', Ё:'3f55551511', Ж:'63147f1463',
  З:'2241494936', И:'7f0204087f', Й:'3f0224083f', Л:'011e20407f', П:'7f4040407f',
  У:'710909097e', Ф:'38447f4438', Ц:'7e0202027f', Ч:'780808087f', Ш:'7f017f017f',
  Щ:'7e027e027f', Ъ:'407f090906', Ы:'7f0906007f', Ь:'7f09090906', Э:'224149493e',
  Ю:'7f083e41413e', Я:'314a4c487f',
  a:'021515150f', b:'7f110e', c:'0e11110a', d:'0e117f', e:'0e15150c',
  f:'083f4840', g:'0915151e', h:'7f10100f', i:'5f', j:'01015e', k:'7f040a11',
  l:'7f', m:'1f100f101f', n:'1f10100f', o:'0e11110e', p:'1f141408', q:'0814141f',
  r:'1f081010', s:'09151512', t:'103e1102', u:'1e01011f', v:'1c0201021c',
  w:'1e0106011e', x:'110a040a11', y:'1915151e', z:'13151519',
  б:'1e29292e', в:'1f15150a', г:'1f1010', д:'030e121e03', ё:'0e55154c',
  ж:'110a1f0a11', з:'1115150a', и:'1f0204081f', й:'1f2244281f', к:'1f040a11',
  л:'010e101f', м:'1f0804081f', н:'1f04041f', п:'1f10101f', т:'101f10',
  ф:'08147f1408', ц:'1e02021f', ч:'1c04041f', ш:'1f011f011f', щ:'1e021e021f',
  ъ:'101f0502', ы:'1f0502001f', ь:'1f050502', э:'0a11150e', ю:'1f040e110e', я:'0916161f'
};
[...'АВСЕНКМОРТХасеорух'].forEach((letter, i) => { glyphs[letter] = glyphs['ABCEHKMOPTXaceopyx'[i]] });
const font = Object.fromEntries(Object.entries(glyphs).map(([ch, hex]) =>
  [ch, hex.match(/../g).map(s => parseInt(s, 16))]));

const frame = new Uint8Array(84 * 48);
const ctx = $('canvas').getContext('2d');
const lcd = $('#lcd');
const glyph = ch => font[ch] || font['?'];
const textWidth = value => [...value].reduce((w, ch) => w + glyph(ch).length + 1, -1);

function rect(x, y, w = 1, h = 1, value = 1) {
  for (let r = Math.max(y, 0); r < Math.min(y + h, 48); r++) {
    for (let c = Math.max(x, 0); c < Math.min(x + w, 84); c++) frame[84 * r + c] = value;
  }
}
function lcdText(value, x, y, bold = false, ink = 1) {
  for (const ch of value) {
    const cols = glyph(ch);
    cols.forEach((v, i) => {
      for (let j = 0; j < 7; j++) if (v & (64 >> j)) rect(x + i, y + j, bold ? 2 : 1, 1, ink);
    });
    x += cols.length + (bold ? 2 : 1);
  }
}
function center(value, y, bold = false, ink = 1) {
  const width = textWidth(value) + (bold ? value.length : 0);
  lcdText(value, Math.round((84 - width) / 2), y, bold, ink);
}
function sprite(rows, x, y) {
  rows.forEach((row, j) => [...row].forEach((pixel, i) => {
    if (pixel !== '.') rect(x + i, y + j, 1, 1, pixel === '0' ? 0 : 1);
  }));
}
function paint() {
  ctx.clearRect(0, 0, 840, 480);
  ctx.fillStyle = '#182510';
  for (let i = 0; i < frame.length; i++) {
    const x = (i % 84) * 10, y = Math.floor(i / 84) * 10;
    ctx.globalAlpha = frame[i] ? .99 : .045;
    ctx.fillRect(x, y, frame[i] ? 9.5 : 8.6, frame[i] ? 9.5 : 8.6);
  }
}
const pair = n => String(n).padStart(2, '0');
function landscape() {
  // Distant snow, reflections on the lake and two banks of pines.
  const peaks = [[4, 25], [17, 18], [29, 23], [43, 11], [58, 24], [67, 16], [81, 26]];
  for (let i = 1; i < peaks.length; i++) {
    const [x0, y0] = peaks[i - 1], [x1, y1] = peaks[i];
    for (let x = x0; x < x1; x++) {
      const z = x - x0;
      const y = Math.round(y0 + (y1 - y0) * z / (x1 - x0));
      const shade = y1 > y0;
      const snow = Math.min(25 - y, 2 + (x * 17 % 5));
      rect(x, y);
      for (let j = y + 1; j <= 28; j++) {
        if (shade ? z <= (j - y) * 2 + 2 || j >= y + snow : j >= y + snow && (x + j) % 2) rect(x, j);
      }
    }
  }
  sprite(['..###..', '.#####.', '#######', '#######', '#######', '.#####.', '..###..'], 56, 11);
  rect(52, 16, 8, 1, 0);
  rect(49, 17, 10);
  rect(63, 14, 5);
  rect(66, 12, 4);
  rect(18, 12, 6);
  rect(22, 13, 7);
  rect(32, 15, 3);
  rect(0, 29, 84);
  for (let i = 0; i < 7; i++) {
    const w = 34 - i * 4;
    rect(0, 30 + i, w - i % 3);
    rect(87 - w, 30 + i, w);
  }
  for (const [x, y, w] of [[37,31,16],[44,33,12],[30,33,8],[55,35,11],[19,35,10],[34,36,13],[25,38,5],[61,37,8]]) rect(x, y, w);
  for (const [x, y, size] of [[17,21,3],[66,20,3],[12,17,5],[72,14,6],[1,19,4],[6,10,7],[82,16,5],[78,10,7]]) {
    for (let j = 0; j < size; j++) {
      const w = 1 + Math.round(.82 * j);
      rect(x, y + j * 3);
      rect(x - w + 1, y + j * 3 + 1, 2 * w - 1);
      rect(x - w, y + j * 3 + 2, 2 * w + 1);
    }
    rect(x - 1, y + size * 3, 3, 3);
  }
}
function standby() {
  const now = new Date();
  center(pair(now.getHours()) + ':' + pair(now.getMinutes()), 0);
  sprite(['#...#', '#.#.#', '.###.', '..#..', '..#..', '..#..', '..#..'], 0, 0);
  for (let i = 0; i < 4; i++) rect(6 + i * 3, 5 - i * 2, 2, 2 + i * 2);
  rect(68, 0, 14, 7);
  rect(82, 2, 2, 3);
  rect(69, 1, 12, 5, 0);
  for (let i = 0; i < 4; i++) rect(70 + 3 * i, 2, 2, 3);
  landscape();
  center('Меню', 41, true);
}
function menu() {
  ['Змейка', 'SMS', 'Рингтон'].forEach((name, i) => {
    if (i === selected) rect(0, i * 12, 84, 11);
    lcdText((i + 1) + ' ' + name, 3, 2 + i * 12, false, i === selected ? 0 : 1);
  });
  center('Выбрать', 41, true);
}

// Player. The monophonic phrase from Tárrega's Gran Vals uses eighth-note units.
let view = 'home', selected = 0, sound = true;
let audio, output;
const volume = $('input[type=range]');
const loop = $('#loop');
const bars = Array.from({length: 40}, () => $('#wave').appendChild(document.createElement('i')));
const melody = [
  [88,1], [86,1], [78,2], [80,2], [85,1], [83,1], [74,2],
  [76,2], [83,1], [81,1], [73,2], [76,2], [81,4]
];
const beat = 60 / 180 / 2;
let duration = 0;
const notes = melody.map(([pitch, length]) => {
  const start = duration;
  duration += length * beat;
  return { start, end: duration, pitch };
});
const player = { playing: false, elapsed: 0, origin: 0, note: null, voice: null };

function unlockAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || !sound) return;
  if (!audio) {
    audio = new Audio();
    output = audio.createGain();
    output.connect(audio.destination);
    output.gain.value = +volume.value / 100;
  }
  if (audio.state === 'suspended') audio.resume().catch(() => {});
}
function tone(hz, seconds, level = .07, delay = 0) {
  if (!audio || !sound || seconds < .012) return;
  const osc = audio.createOscillator(), gain = audio.createGain();
  const t = audio.currentTime + delay;
  osc.type = 'square';
  osc.frequency.value = hz;
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(level, t + .005);
  gain.gain.setValueAtTime(level, t + seconds - .006);
  gain.gain.linearRampToValueAtTime(0, t + seconds);
  osc.connect(gain).connect(output);
  osc.start(t);
  osc.stop(t + seconds);
  return osc;
}
function updateVolume() {
  const enabled = sound && +volume.value > 0;
  $('.sound').setAttribute('aria-pressed', enabled);
  $('.sound').title = enabled ? 'Выключить звук' : 'Включить звук';
  for (const use of $$('.sound use, .player .setting:last-child > svg use')) {
    use.setAttribute('href', enabled ? '#volume' : '#muted');
  }
  if (output) output.gain.setTargetAtTime(enabled ? +volume.value / 100 : 0, audio.currentTime, .01);
}
function setAction(button, label, active) {
  $(button + ' span').textContent = label;
  $(button + ' use').setAttribute('href', active ? '#pause' : '#play');
}
function musicToggle() {
  if (player.playing) {
    player.playing = false;
    player.voice?.stop();
    player.note = null;
  } else {
    if (player.elapsed >= duration) player.elapsed = 0;
    player.origin = performance.now() / 1000 - player.elapsed;
    player.playing = true;
  }
  setAction('#listen', player.playing ? 'Пауза' : player.elapsed >= duration || !player.elapsed ? 'Слушать' : 'Продолжить', player.playing);
  render();
}
function musicStep() {
  player.elapsed = performance.now() / 1000 - player.origin;
  if (player.elapsed >= duration) {
    if (loop.getAttribute('aria-pressed') !== 'true') {
      player.elapsed = duration;
      musicToggle();
      return;
    }
    if (player.elapsed >= duration + .48) {
      player.origin += duration + .48;
      player.elapsed = 0;
    }
  }
  const note = notes.find(n => player.elapsed >= n.start && player.elapsed < n.end);
  if (note !== player.note) {
    player.note = note;
    if (note) player.voice = tone(440 * 2 ** ((note.pitch - 69) / 12), note.end - player.elapsed - .023, .105);
  }
  render();
}
function musicScreen() {
  const t = player.elapsed;
  const note = player.note;
  const energy = note ? Math.max(0, 1 - (t - note.start) / (note.end - note.start)) : 0;
  function level(i) {
    if (!note) return .09 + .24 * Math.sin(i * 42) ** 2;
    const distance = (i - 1 - (note.pitch - 73) * .78);
    const peak = Math.exp(-distance * distance / 11);
    const harmonic = Math.sin(i * 1.53 + t * 9) ** 2;
    return .08 + (.25 + energy * .65) * (.6 * peak + .4 * harmonic);
  }
  center('Nokia Tune', 1, true);
  sprite(['..##','..#.','..#.','###.','###.'], 1, 3);
  sprite(['..##','..#.','..#.','###.','###.'], 79, 3);
  for (let i = 0; i < 14; i++) {
    const height = Math.round(level(i) * 12);
    for (let j = 0; j < height; j++) rect(6 * i, 33 - 2 * j, 5);
  }
  rect(0, 36, 84);
  rect(0, 37, Math.round(84 * Math.min(1, t / duration)));
  center(player.playing ? 'Пауза' : 'Играть', 41, true);
  bars.forEach((bar, i) => { bar.style.height = Math.round(100 * level(i / 3)) + '%' });
  $('#time').textContent = '0:' + pair(t >= duration ? Math.ceil(duration) : Math.floor(t)) + ' / 0:' + pair(Math.ceil(duration));
}

// Snake uses a 28 × 12 grid. Two queued turns allow quick successive corners.
let best = 0;
try { best = +localStorage.getItem('3310-best') || 0 } catch {}
const directions = { 2:[0,-1], 4:[-1,0], 6:[1,0], 8:[0,1] };
const game = { speed: 2, state: 'ready' };
const speeds = [300, 225, 175, 130, 90];
function newGame() {
  Object.assign(game, {
    state: 'ready', score: 0, turns: [], direction: directions[6],
    body: [[11,5],[10,5],[9,5],[8,5],[7,5],[7,6],[7,7],[6,7],[5,7]],
    food: [19,5]
  });
  updateGame();
}
function updateGame() {
  const labels = {ready:'Играть', running:'Пауза', paused:'Продолжить', over:'Ещё раз', won:'Ещё раз'};
  setAction('#start', labels[game.state], game.state === 'running');
  $('#score').textContent = String(game.score).padStart(3, '0');
  $('#best').textContent = String(best).padStart(3, '0');
  $$('#speeds button').forEach((el, i) => el.setAttribute('aria-pressed', game.speed === i + 1));
  render();
}
function toggleGame() {
  if (['won', 'over'].includes(game.state)) newGame();
  game.state = game.state === 'running' ? 'paused' : 'running';
  game.next = performance.now() + speeds[game.speed - 1];
  updateGame();
}
function turn(key) {
  if (game.state === 'ready') toggleGame();
  if (game.state !== 'running' || game.turns.length > 1) return;
  const prev = game.turns.at(-1) || game.direction;
  const d = directions[key];
  if (d[0] * prev[0] + d[1] * prev[1] === 0) game.turns.push(d);
}
function gameStep() {
  const {body, food, turns} = game;
  game.next = performance.now() + speeds[game.speed - 1];
  if (turns.length) game.direction = turns.shift();
  const x = body[0][0] + game.direction[0], y = body[0][1] + game.direction[1];
  const ate = x === food[0] && y === food[1];
  if (x < 0 || x >= 28 || y < 0 || y >= 12 ||
      body.slice(0, ate ? body.length : -1).some(([a,b]) => a === x && b === y)) {
    game.state = 'over';
    tone(370, .14); tone(247, .25, .075, .16);
    updateGame();
    return;
  }
  body.unshift([x,y]);
  if (!ate) {
    body.pop();
    render();
    return;
  }
  game.score++;
  if (game.score > best) {
    best = game.score;
    try { localStorage.setItem('3310-best', String(best)) } catch {}
  }
  tone(1175, .08);
  const taken = new Set(body.map(([a,b]) => b * 28 + a));
  const free = [];
  for (let i = 0; i < 336; i++) if (!taken.has(i)) free.push(i);
  if (free.length) {
    const spot = free[Math.floor(Math.random() * free.length)];
    game.food = [spot % 28, Math.floor(spot / 28)];
  } else game.state = 'won';
  updateGame();
}
function gameScreen() {
  const {body, state, score, food} = game;
  body.forEach(([x,y], i) => {
    rect(x * 3, y * 3, 3, 3);
    if (i) rect(x * 3, y * 3, 1, 1, 0);
    else rect(x * 3 + 1, y * 3 + 1, 1, 1, 0);
  });
  sprite(['.#.','###','.#.'], food[0] * 3, food[1] * 3);
  if (state === 'over' || state === 'won' || state === 'paused') {
    rect(6, 8, 72, 20, 0);
    rect(8, 10, 68, 16);
    center({over:'Конец игры', won:'Победа!', paused:'Пауза'}[state], 14, true, 0);
  }
  rect(0, 37, 84);
  lcdText(String(score).padStart(3, '0'), 0, 41);
  center({ready:'Старт', running:'Пауза', paused:'Далее', over:'Снова', won:'Снова'}[state], 41);
  for (let i = 0; i < game.speed; i++) rect(69 + i * 3, 45 - i, 2, 3 + i);
}

// SMS is composed in the native field. The LCD follows its text and caret.
const field = $('textarea');
const sms = { layout: 'ru', upper: true, tap: null, sent: false, blink: true };
function layoutLabel() {
  const lower = {ru:'абв', en:'abc', num:'123'}[sms.layout];
  return sms.upper ? lower.toUpperCase() : lower;
}
function keyLegends() {
  const layout = view === 'sms' ? sms.layout : 'en';
  $$('.letters').forEach((el, i) => {
    const s = layout === 'num' ? '' : letters[layout][i + 2];
    el.textContent = s;
    el.setAttribute('font-size', s.length >= 5 ? 10 : s.length === 4 ? 12 : 15);
  });
}
function updateSms() {
  sms.blink = true;
  $('#counter').textContent = field.value.length + ' / 160';
  $('#alphabet').textContent = layoutLabel();
  $('#alphabet').disabled = sms.sent;
  $('#send').disabled = !sms.sent && !field.value.trim();
  $('#send').lastChild.textContent = sms.sent ? 'Новое SMS' : 'Отправить';
  field.readOnly = sms.sent;
  $('#sms-hint').textContent = sms.sent
    ? 'Отправка показана на экране. Сообщение не передавалось в сеть.'
    : 'На телефоне ✱ меняет язык, # — регистр. Отправка SMS имитируется.';
  keyLegends();
  render();
}
function editSms(text, start = field.selectionStart, end = field.selectionEnd) {
  if (field.value.length - (end - start) + text.length > 160) return false;
  field.setRangeText(text, start, end, 'end');
  field.scrollTop = field.scrollHeight;
  sms.tap = null;
  return true;
}
function smsKey(key) {
  const now = performance.now();
  const pos = field.selectionStart;
  if (sms.sent) {
    if (key === 'clear') return go('home');
    sms.sent = false;
    field.value = '';
    sms.upper = true;
    if (key === 'ok') return updateSms();
  }
  if (key === 'clear' && !field.value) return go('home');
  if (key === 'ok') {
    if (!field.value.trim()) return field.focus();
    sms.sent = true;
    tone(784, .1); tone(1047, .14, .075, .12);
    sms.tap = null;
  } else if (key === 'clear') {
    const before = [...field.value.slice(0, pos)].pop() || '';
    editSms('', field.selectionEnd > pos ? pos : pos - before.length);
    if (!field.value) sms.upper = true;
  } else if (key === 'up' || key === 'down') {
    const p = key === 'up' ? Math.max(0, pos - 1) : Math.min(field.value.length, pos + 1);
    field.setSelectionRange(p, p);
    sms.tap = null;
  } else if (key === '*' || key === '#') {
    if (key === '*') sms.layout = {ru:'en', en:'num', num:'ru'}[sms.layout];
    else sms.upper = !sms.upper;
    sms.tap = null;
  } else if (/^\d$/.test(key)) {
    if (sms.layout === 'num' || key === '0') {
      editSms(sms.layout === 'num' ? key : ' ');
    } else {
      const options = letters[sms.layout][key] + key;
      const last = sms.tap;
      const cycle = last && key === last.key && now < last.until && pos === last.pos && pos === field.selectionEnd;
      const index = cycle ? (last.index + 1) % options.length : 0;
      const upper = cycle ? last.upper : sms.upper;
      const ch = options[index];
      if (editSms(upper ? ch.toUpperCase() : ch, cycle ? pos - 1 : pos)) {
        sms.tap = { key, upper, index, until: now + 850, pos: field.selectionStart };
        if (key !== '1') sms.upper = false;
      }
    }
  }
  updateSms();
}
function smsScreen() {
  if (sms.sent) {
    rect(28, 2, 28, 17);
    rect(30, 4, 24, 13, 0);
    for (let i = 0; i < 12; i++) {
      rect(30 + i, 4 + Math.floor(i * .7), 1, 2);
      rect(53 - i, 4 + Math.floor(i * .7), 1, 2);
    }
    center('Отправлено', 24, true);
    center('Новое SMS', 41);
    return;
  }
  lcdText(layoutLabel(), 0, 0);
  const remaining = String(160 - field.value.length);
  lcdText(remaining, 84 - textWidth(remaining), 0);
  rect(0, 8, 84);
  const rows = [''];
  const pos = field.selectionStart;
  let row = 0, x = 0, caret = { x: 0, row: 0 };
  for (let i = 0; i < field.value.length; i++) {
    const ch = field.value[i], w = glyph(ch).length + 1;
    if (ch === '\n' || x + w > 83) {
      rows.push('');
      row++; x = 0;
    }
    if (ch !== '\n') {
      rows[row] += ch;
      x += w;
    }
    if (i < pos) caret = { x, row };
  }
  const first = Math.max(0, caret.row - 2);
  for (let i = 0; i < 3; i++) lcdText(rows[first + i] || '', 0, 11 + i * 9);
  const y = 11 + (caret.row - first) * 9;
  if (sms.tap && sms.tap.until > performance.now()) rect(Math.max(0, caret.x - 6), y + 7, 5);
  else if (sms.blink) rect(caret.x, y, 1, 7);
  center('Отправить', 41, true);
}
field.addEventListener('input', () => {
  sms.tap = null;
  sms.upper = !field.value;
  updateSms();
});
field.addEventListener('pointerdown', () => { sms.tap = null });
field.addEventListener('selectionchange', () => {
  if (view === 'sms') render();
});

const panels = { snake: 'Змейка', sms: 'Сообщения', music: 'Рингтон' };
function render() {
  frame.fill(0);
  const draw = { home: standby, menu, snake: gameScreen, sms: smsScreen, music: musicScreen }[view];
  if (draw) draw();
  paint();
  let label = 'Телефон выключен';
  if (view === 'home') label = 'Экран ожидания. Меню';
  if (view === 'menu') label = 'Меню. ' + Object.values(panels)[selected];
  if (view === 'snake') label = 'Змейка. Счёт ' + game.score;
  if (view === 'sms') label = sms.sent ? 'SMS отправлено в демонстрационном режиме' : 'SMS. ' + field.value;
  if (view === 'music') label = 'Nokia Tune';
  lcd.setAttribute('aria-label', label);
}
function showMenu(index) {
  if (view === 'off') return;
  view = 'menu';
  selected = (index + 3) % 3;
  $$('[data-mode]').forEach((el, i) => el.classList.toggle('chosen', selected === i));
  render();
}
function go(next, focusField = false) {
  if (player.playing) musicToggle();
  if (game.state === 'running') toggleGame();
  sms.tap = null;
  if (view === 'sms' && sms.sent) {
    field.value = '';
    sms.sent = false;
    sms.upper = true;
  }
  view = next;
  lcd.classList.toggle('off', next === 'off');
  $('#power').setAttribute('aria-pressed', next !== 'off');
  $('#home').hidden = !!panels[next];
  $('#feature').hidden = !panels[next];
  $('h2').textContent = panels[next] || '';
  for (const id of Object.keys(panels)) $('#' + id).hidden = next !== id;
  $$('[data-mode]').forEach(el => el.classList.remove('chosen'));
  keyLegends();
  if (next === 'snake') newGame();
  if (next === 'music') musicToggle();
  if (next === 'sms') {
    updateSms();
    if (focusField && !sms.sent && matchMedia('(pointer:fine)').matches) field.focus({preventScroll:true});
  }
  render();
}
function press(key) {
  unlockAudio();
  const node = $('#hardware [data-key="' + key + '"]')?.closest('.key');
  if (node) {
    node.classList.add('pushed');
    setTimeout(() => node.classList.remove('pushed'), 120);
  }
  if (key === 'power' || view === 'off') {
    go(view === 'off' ? 'home' : 'off');
    tone(view === 'home' ? 784 : 392, .15);
    return;
  }
  if (view !== 'music' && view !== 'snake' && key !== 'ok') tone(660, .042, .045);
  if (view === 'sms') return smsKey(key);
  if (key === 'clear') return go('home');
  if (view === 'home' || view === 'menu') {
    if (['1', '2', '3'].includes(key)) return go(Object.keys(panels)[+key - 1]);
    if (view === 'home') return showMenu(key === 'up' ? 2 : 0);
    if (key === 'ok' || key === '5') return go(Object.keys(panels)[selected]);
    return showMenu(selected + (key === 'up' ? -1 : 1));
  }
  if (view === 'snake') {
    const direction = {up: '2', down: '8'}[key] || key;
    if (directions[direction]) turn(direction);
    else if (key === 'ok' || key === '5') toggleGame();
  } else if (view === 'music') {
    if (key === 'ok' || key === '5') musicToggle();
    else if (key === 'up' || key === 'down' || key === '2' || key === '8') {
      volume.value = +volume.value + (key === 'up' || key === '2' ? 10 : -10);
      volume.dispatchEvent(new Event('input'));
    }
  }
}

const help = $('dialog');
function pauseActivity() {
  if (game.state === 'running') toggleGame();
  if (player.playing) musicToggle();
}
$('.help').onclick = () => {
  pauseActivity();
  help.showModal();
};
$('dialog button').onclick = () => help.close();
help.addEventListener('click', event => {
  if (event.target !== help) return;
  const r = help.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) help.close();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pauseActivity();
  else render();
});
$('.brand').onclick = event => {
  event.preventDefault();
  go('home');
};
$('#back').onclick = () => go('home');
$$('[data-mode]').forEach(button => {
  button.onclick = () => {
    unlockAudio();
    go(button.dataset.mode, true);
  };
});
$$('.finishes button').forEach(button => {
  button.onclick = () => {
    for (const b of $$('.finishes button')) b.setAttribute('aria-pressed', b === button);
    $('.phone').style.color = button.style.getPropertyValue('--paint');
  };
});
$('#start').onclick = () => press('ok');
$('#listen').onclick = () => press('ok');
$('#send').onclick = () => press('ok');
$('#alphabet').onclick = () => press('*');
$$('#speeds button').forEach((el, i) => {
  el.onclick = () => {
    game.speed = i + 1;
    updateGame();
  };
});
$('.sound').onclick = () => {
  sound = !sound || +volume.value === 0;
  if (!+volume.value) volume.value = 55;
  unlockAudio();
  updateVolume();
  if (!player.playing) tone(880, .07);
};
volume.oninput = () => {
  sound = +volume.value > 0;
  unlockAudio();
  updateVolume();
};
loop.onclick = () => loop.setAttribute('aria-pressed', loop.getAttribute('aria-pressed') !== 'true');
document.addEventListener('click', event => {
  const target = event.target.closest('[data-key]');
  if (target) press(target.dataset.key);
  if (event.detail > 0 && document.activeElement.matches('button, [data-key]')) document.activeElement.blur();
});

let startPoint;
lcd.addEventListener('pointerdown', e => {
  startPoint = [e.clientX, e.clientY];
  lcd.setPointerCapture(e.pointerId);
});
lcd.addEventListener('pointerup', e => {
  if (!startPoint) return;
  const x = e.clientX - startPoint[0], y = e.clientY - startPoint[1];
  startPoint = null;
  if (Math.max(Math.abs(x), Math.abs(y)) < 10) press('ok');
  else if (view === 'snake' && Math.abs(x) > Math.abs(y)) press(x > 0 ? '6' : '4');
  else press(y > 0 ? 'down' : 'up');
});
lcd.addEventListener('pointercancel', () => { startPoint = null });

document.addEventListener('keydown', e => {
  if (help.open || e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const key = e.key;
  const target = e.target;
  const activate = key === 'Enter' || key === ' ';
  if (activate && target.closest?.('a, button')) return;
  if (activate && target.dataset?.key) {
    e.preventDefault();
    if (!e.repeat) press(target.dataset.key);
    return;
  }
  if (key === 'Escape') {
    e.preventDefault();
    return go('home');
  }
  if (target === volume && key.startsWith('Arrow')) return;
  if (view === 'sms') {
    if (key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!e.repeat) press('ok');
      return;
    }
    if (target === field) return;
    if (key.length === 1 && !sms.sent) {
      e.preventDefault();
      field.focus({preventScroll:true});
      editSms(key);
      sms.upper = false;
      return updateSms();
    }
  }
  const gameKeys = { ArrowLeft:'4', ArrowRight:'6', ArrowDown:'8', ArrowUp:'2', KeyW:'2', KeyA:'4', KeyS:'8', KeyD:'6' };
  const navKeys = { ArrowUp:'up', ArrowDown:'down', ArrowLeft:'up', ArrowRight:'down',
    Enter:'ok', ' ':'ok', Backspace:'clear', Delete:'clear', c:'clear', C:'clear' };
  let action = view === 'snake' && (gameKeys[key] || gameKeys[e.code]);
  action ||= navKeys[key] || (/^[0-9*#]$/.test(key) && key);
  if (!action) return;
  e.preventDefault();
  if (!e.repeat || key.startsWith('Arrow') || action === 'clear') press(action);
});

setInterval(() => {
  if (document.hidden) return;
  if (view === 'music' && player.playing) musicStep();
  if (view === 'snake' && game.state === 'running' && performance.now() >= game.next) gameStep();
}, 25);
setInterval(() => {
  if (document.hidden) return;
  if (view === 'sms' && !sms.sent) {
    sms.blink = !sms.blink;
    render();
  } else if (view === 'home' && new Date().getSeconds() === 0) render();
}, 550);
render();
