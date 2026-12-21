'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
const phone = $('#phone');
const display = $('#lcd');
const app = $('#app');
let mode = 'snake';

// The faceplate, screen surround and key caps all share a 360 × 790 coordinate system.
const finishes = {
  blue:   ['#090f1c', '#19243c', '#283653', '#455474', '#7483a0'],
  silver: ['#373f50', '#798396', '#adb6c5', '#d2d8e0', '#f7f9ff'],
  teal:   ['#062228', '#104449', '#196568', '#359498', '#78c3bf'],
  red:    ['#350f1a', '#751522', '#ac2a35', '#d74950', '#f9827f']
};

function gradient(id, stops, direction = 'x') {
  const end = {x: 'x2="1" y2="0"', y: 'x2="0" y2="1"', diagonal: 'x2=".68" y2="1"'};
  return `<linearGradient id="${id}" ${end[direction]}>${stops.map(([offset, color, opacity = 1]) =>
    `<stop offset="${offset}%" stop-color="${color}" stop-opacity="${opacity}"/>`
  ).join('')}</linearGradient>`;
}

function materials(cover) {
  const [deep, low, middle, high, light] = finishes[cover];
  return `<defs>
    ${gradient('rim', [[0,deep],[1,high],[2,light],[4,low],[47,deep],[96,deep],[98,low],[99,high],[100,deep]])}
    ${gradient('plastic', [
      [0,deep],[.7,low],[1.6,middle],[3.3,high],[5.3,middle],[9,middle],[21,high],[53,middle],
      [82,middle],[92,low],[96,low],[98,middle],[99,low],[100,deep]
    ])}
    ${gradient('faceLight', [
      [0,light],[.5,high],[1.3,light],[3.4,high,.55],[9,middle,.08],
      [30,low,.1],[62,deep,.06],[88,deep,.23],[96,deep,.12],[99,deep,.68],[100,deep]
    ], 'y')}
    ${gradient('edgeLight', [[0,'#fff',.74],[4,light,.55],[18,light,.18],[70,light,.2],[96,light,.12],[100,deep,.8]],'y')}
    ${gradient('edgeShade', [[0,'#03060a',.6],[5,deep,.1],[34,deep,0],[84,deep,.09],[99,deep,.62],[100,deep,.4]],'x')}
    ${gradient('trim', [
      [0,'#5d616b'],[.6,'#a8aeb5'],[1.6,'#f3f5f8'],[3.5,'#dcdee2'],[8,'#c7cacf'],
      [32,'#d7dadf'],[62,'#c9ccd1'],[90,'#acafb7'],[97,'#c0c4ca'],[99,'#888c95'],[100,'#3f424b']
    ])}
    ${gradient('trimLight', [
      [0,'#fff'],[1,'#fafbff',.6],[6,'#fff',0],[63,'#7c8290',0],[85,'#2e3442',.07],
      [94,'#fff',.22],[97,'#fff',.1],[99,'#30323b',.34],[100,'#30343e',.69]
    ], 'y')}
    ${gradient('glass', [
      [0,'#0e111b'],[1,'#343c4a'],[2.5,'#252b37'],[12,'#252d3b'],
      [52,'#1b2230'],[96,'#141925'],[99,'#242a37'],[100,'#070d13']
    ])}
    ${gradient('glassLight', [[0,'#bec9d8',.54],[.7,'#c7ccda',.3],[2.5,'#c7ccda',.09],[20,'#fff',0],[85,'#040813',.21],[99,'#111629',.05],[100,'#c3d0e7',.36]],'y')}
    ${gradient('well', [[0,'#07090e'],[60,'#0c0e18'],[78,'#3f4551'],[100,'#626877']], 'y')}
    ${gradient('lcdBase', [[0,'#7f955c'],[5,'#adc77e'],[25,'#bfd98c'],[78,'#b9d385'],[96,'#b3cc80'],[100,'#94ae67']], 'y')}
    ${gradient('lcdSide', [[0,'#273b18',.5],[3,'#33491a',.15],[8,'#354d13',0],[88,'#314517',0],[98,'#435819',.11],[100,'#29391b',.55]])}
    ${gradient('keyRim', [[0,'#707680'],[11,'#303339'],[39,'#171c28'],[65,'#262832'],[94,'#4e5057'],[100,'#0f131c']], 'y')}
    ${gradient('keySide', [[0,'#fff'],[28,'#dde0e5'],[58,'#b1b5b9'],[83,'#999da4'],[94,'#686d77'],[100,'#505461']], 'y')}
    ${gradient('keyFace', [
      [0,'#e3e5e9'],[6,'#fdfdff'],[19,'#ecedf0'],[55,'#d7d9de'],[88,'#c9ccd1'],[100,'#adb1ba']
    ], 'y')}
    ${gradient('keyGleam', [
      [0,'#696e7b',.84],[3,'#fff',.05],[10,'#fff',.29],[31,'#fff',.17],[55,'#fff',.03],
      [82,'#757782',.04],[95,'#4e5464',.16],[100,'#484e5b',.6]
    ])}
    ${gradient('selectBar', [[0,'#0b1959'],[34,'#0c35b3'],[80,'#295fe6'],[100,'#729fff']], 'y')}
    <pattern id="grid" width="2.5" height="2.5" x="0" y="2" patternUnits="userSpaceOnUse">
      <path d="M0 2.5V0H2.5" fill="none" stroke="#304713" stroke-width=".34" opacity=".23"/>
    </pattern>
    <filter id="blur" x="-35%" y="-40%" width="170%" height="200%">
      <feGaussianBlur stdDeviation="2.1"/>
    </filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".87" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
      <feComposite in2="SourceGraphic" operator="in"/>
    </filter>
  </defs>`;
}

const rim = `M180 5C226 5 293 9 323 32C350 52 358 83 358 142
  C358 237 347 337 347 410C347 481 351 580 345 663
  C341 728 325 757 276 774Q240 787 180 788Q120 787 84 774
  C35 757 19 728 15 663C9 580 13 481 13 410C13 337 2 237 2 142
  C2 83 10 52 37 32C67 9 134 5 180 5Z`;

const face = `M180 7C226 7 292 11 322 34C349 54 355 86 355 142
  C355 237 342 336 342 410C342 483 348 581 341 660
  C336 720 323 746 275 763Q240 775 180 776Q120 775 85 763
  C37 746 24 720 19 660C12 581 18 483 18 410C18 336 5 237 5 142
  C5 86 11 54 38 34C68 11 134 7 180 7Z`;

const trim = `M180 84Q249 84 300 96C331 104 338 120 337 158
  L328 343C325 402 310 433 263 451Q228 465 180 466Q132 465 97 451
  C50 433 35 402 32 343L23 158C22 120 29 104 60 96Q111 84 180 84Z`;

const glass = `M180 101Q251 101 290 111C313 116 321 125 320 152
  L314 319C313 343 302 352 279 358Q228 372 180 373Q132 372 81 358
  C58 352 47 343 46 319L40 152C39 125 47 116 70 111Q109 101 180 101Z`;

function speaker() {
  let holes = '';
  for (let n = -2; n <= 2; n++) {
    const h = 25 - n * n * 2;
    holes += `<g transform="translate(${180 + n * 16} ${49 - h / 2})">
      <rect x="-4.5" y="1.5" width="9" height="${h}" rx="4.5" fill="#c6d3ec" opacity=".34"/>
      <rect x="-4.6" width="9.2" height="${h}" rx="4.6" fill="#171c2a" opacity=".75"/>
      <rect x="-3.1" y="1" width="6.2" height="${h - 3}" rx="3" fill="#060a11"/>
    </g>`;
  }
  return holes;
}

function bezel() {
  return `
    <path d="${trim}" transform="translate(0 3)" fill="#080d16" stroke="#01040a" stroke-width="5" opacity=".8" filter="url(#blur)"/>
    <path d="${trim}" fill="url(#trim)" stroke="#090e1b" stroke-width="2.3"/>
    <path d="${trim}" fill="url(#trimLight)" stroke="#ffffff" stroke-opacity=".28" stroke-width="1"/>
    <path d="${glass}" fill="url(#glass)" stroke="#fff" stroke-opacity=".56" stroke-width="2.8" transform="translate(0 1.4)"/>
    <path d="${glass}" fill="url(#glass)" stroke="#080b15" stroke-width="2.4"/>
    <path d="${glass}" fill="url(#glassLight)"/>
    <g transform="translate(117 126) scale(.42)" color="#f0f3f5">
      <use href="#nokia" fill="currentColor"/>
    </g>
    <rect x="49.5" y="165" width="261" height="164" rx="8" fill="url(#well)"/>
    <rect x="52.5" y="167" width="255" height="158" rx="5" fill="#111613"/>
    <rect x="54" y="169" width="252" height="156" rx="4" fill="url(#lcdBase)"/>
    <rect x="54" y="169" width="252" height="156" rx="4" fill="url(#lcdSide)"/>
    <rect x="60" y="177" width="240" height="140" fill="url(#grid)"/>
    <path d="M56 172H304V312M56 173V322" stroke="#23300d" stroke-width="3" opacity=".42" filter="url(#blur)" fill="none"/>
    <path d="M47 164Q42 124 72 115Q180 91 291 115Q177 97 82 122Q53 130 47 164" fill="#fff" opacity=".055"/>
  `;
}

// Local paths are centred at the origin of each key. The rim stays fixed on a press.
function key(id, label, placement, shape, legend, split = false) {
  const attrs = (value, name) => `class="key" role="button" aria-label="${name}" data-key="${value}" tabindex="0"`;
  return `<g transform="${placement}" ${split ? 'class="rocker"' : attrs(id, label)}>
    <path d="${shape}" transform="translate(0 4)" stroke="#090c17" stroke-width="8" opacity=".78" filter="url(#blur)"/>
    <path d="${shape}" transform="translate(0 2)" stroke="#11141c" stroke-width="6" fill="#11141c"/>
    <path d="${shape}" transform="translate(0 2)" stroke="url(#keyRim)" stroke-width="3.5" fill="url(#keyRim)"/>
    <g class="top">
      <path d="${shape}" transform="translate(0 1)" fill="url(#keySide)" stroke="#343843" stroke-width=".8"/>
      <g transform="translate(-.6 -2.4) scale(.968 .915)">
        <path d="${shape}" fill="url(#keyFace)"/>
        <path d="${shape}" fill="url(#keyGleam)"/>
      </g>
      <g fill="#172037" transform="translate(0 -1.5)">${legend}</g>
    </g>
    ${split ? `<rect ${attrs('up','Вверх')} x="-27" y="-35" width="64" height="34" fill="transparent"/>
      <rect ${attrs('down','Вниз')} x="-37" y="-1" width="64" height="35" fill="transparent"/>` : ''}
  </g>`;
}

function navigationKeys() {
  const left = 'M-25 -26C-22 -35 -10 -32 0 -28Q14 -23 18 -12L27 17C31 33 21 35 6 28C-12 20 -29 -9 -25 -26Z';
  const right = 'M25 -26C22 -35 10 -32 0 -28Q-14 -23 -18 -12L-27 17C-31 33 -21 35 -6 28C12 20 29 -9 25 -26Z';
  const navi = 'M-66 -14Q-68 -32 -44 -29Q0 -24 44 -29Q68 -32 66 -14C63 12 41 30 0 30S-63 12 -66 -14Z';
  return key('c', 'Сброс', 'translate(78 397)', left,
    '<text x="-2" y="6" font-size="25" text-anchor="middle" transform="rotate(23)">C</text>') +
    key('select', 'Выбор', 'translate(180 413)', navi, `
      <path d="M-39 -2Q0 6 39 -2" transform="translate(0 1.4)" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
      <path d="M-39 -2Q0 6 39 -2" fill="none" stroke="url(#selectBar)" stroke-width="7" stroke-linecap="round"/>`) +
    key('rocker', '', 'translate(282 397)', right, `
      <path d="M-2 -10L10 -20L13 -6Z M-15 6L0 11L-13 20Z" fill="none" stroke="#252e40" stroke-width="3" stroke-linejoin="round"/>
      <path d="M-20 -6L16 6" fill="none" stroke="#747884" opacity=".38"/>`, true);
}

const latin = [' ', '.,?!', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];
const russian = [' ', '.,?!', 'абвг', 'деёжз', 'ийкл', 'мноп', 'рсту', 'фхцч', 'шщъы', 'ьэюя'];
const numbers = ['1','2','3','4','5','6','7','8','9','*','0','#'];

function keypad() {
  const centre = 'M-42 -3C-40 -19 -20 -24 0 -24S40 -19 42 -3C44 13 27 23 0 23S-44 13 -42 -3Z';
  const side = 'M-40 1C-40 -16 -22 -23 -4 -23C16 -23 40 -17 40 1C40 18 20 22 1 22C-20 22 -40 17 -40 1Z';
  const arrows = {2:0,4:270,6:90,8:180};
  return numbers.map((n, i) => {
    const row = Math.floor(i / 3), col = i % 3 - 1;
    const x = 180 + col * (100 - row * 1.5);
    const y = 493 + 65 * row + (col === 0 ? 13 - row * 1.5 : 0);
    const tilt = col * (-12 + row * 1.25);
    let legend;
    if (n === '*') legend = '<path d="M-9 -12V12M-20 -6L2 6M-20 6L2 -6" stroke="#172037" stroke-width="4"/><text x="9" y="9" font-size="17">+</text>';
    else if (n === '#') legend = '<text x="-16" y="10" font-size="28">#</text><path d="M8 3L15 -4L22 3H18V9H12V3Z" fill="none" stroke="#172037" stroke-width="1.8"/>';
    else {
      const letters = n === '1' ? '<path d="M8 6H21M6 6a4 4 0 1 0 0 -8 4 4 0 1 0 0 8M23 6a4 4 0 1 0 0 -8 4 4 0 1 0 0 8" stroke="#172037" stroke-width="2" fill="none"/>' :
        n === '0' ? '<path d="M4 3V7H21V3" stroke="#172037" fill="none" stroke-width="2.5"/>' :
        `<text class="letters" data-n="${n}" x="12" y="6.2" font-size="13.5" text-anchor="middle">${latin[n]}</text>`;
      legend = `<text x="-14" y="9.5" text-anchor="middle" font-size="27">${n}</text>${letters}`;
      if (n in arrows) {
        legend += `<path class="direction" fill="#1e48b0" d="M-3.6 0L0 -4L3.6 0Z" transform="translate(12 -6) rotate(${arrows[n]} 0 -2)"/>`;
      }
      if (n === '5') legend += '<path d="M-7 15H7" stroke="#fdfdfd" stroke-linecap="round" stroke-width="3"/><path d="M-7 16H7" stroke="#848992" stroke-linecap="round" stroke-width="1"/>';
    }
    return key(n, n, `translate(${x} ${y}) rotate(${tilt})`, col ? side : centre, legend);
  }).join('');
}

function handset(cover) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="790" viewBox="0 0 360 790">
    ${materials(cover)}
    <path d="M151 7Q152 1 159 1H201Q208 1 209 7Z" fill="#22293a" stroke="#0f131c"/>
    <path d="${rim}" stroke="#0c101b" stroke-width="1.5" fill="url(#rim)"/>
    <path d="${face}" stroke="#070b15" stroke-width="2.2" fill="url(#plastic)"/>
    <path d="${face}" fill="url(#faceLight)"/>
    <path d="${face}" fill="url(#edgeShade)" stroke="url(#edgeLight)" stroke-width="1.9"/>
    <path d="M12 202Q4 76 41 40Q69 11 180 11Q278 11 315 39Q278 15 180 15Q82 15 46 44Q11 73 12 202" fill="#fff" opacity=".14"/>
    <path d="M30 672C38 743 77 758 180 766Q306 762 325 695Q301 770 180 772C81 769 35 744 30 672" opacity=".17" fill="#030612"/>
    ${speaker()}
    ${bezel()}
    ${navigationKeys()}
    ${keypad()}
    <ellipse cx="180" cy="749" rx="8" ry="4.3" fill="#b4c9fc" opacity=".25"/>
    <ellipse cx="180" cy="748" rx="8" ry="4" fill="#101426"/>
    <ellipse cx="180" cy="748" rx="6" ry="2.6" fill="#030711"/>
    <path d="${face}" filter="url(#grain)" opacity=".085" pointer-events="none" style="mix-blend-mode:overlay"/>
  </svg>`;
}

// Small pixel illustrations above the controls. Coordinates are whole canvas pixels.
const art = $('#art').getContext('2d');
const palette = {
  k:'#142345', w:'#ffffff', s:'#c1cee0', b:'#3272ef', B:'#184ab8', a:'#78bcff', h:'#c1e3ff',
  g:'#89df44', G:'#3eb847', d:'#168357', l:'#c8f863', y:'#ffde6e', Y:'#f6aa34',
  r:'#ff5350', R:'#de2b44', p:'#ff9578', P:'#9159e7', v:'#bd8bff'
};
function box(color, x, y, w, h) {
  art.fillStyle = palette[color] || color;
  art.fillRect(x, y, w, h);
}
function bands(color, ...ranges) {
  for (const [x1, y1, x2, y2] of ranges) box(color, x1, y1, x2 - x1, y2 - y1);
}
function sprite(x, y, rows) {
  rows.forEach((row, i) => [...row].forEach((value, j) => {
    if (value !== '.') box(value, x + j, y + i, 1, 1);
  }));
}
function sparkle(x, y, size, color) {
  box(color, x - size, y, 2 * size + 1, 1);
  box(color, x, y - size, 1, 2 * size + 1);
  if (size > 2) box(color, x - 1, y - 1, 3, 3);
}
function snakeArt() {
  sparkle(11, 12, 3, 'b');
  sparkle(50, 5, 2, 'b');
  sparkle(52, 33, 3, 'Y');
  sparkle(69, 29, 1, 'b');
  box('s', 9, 41, 32, 2);
  box('s', 14, 43, 21, 1);
  box('s', 59, 31, 7, 1);
  // Tail and coils
  bands('k', [5,27,9,36],[7,32,14,39],[10,35,20,41],[15,34,32,42],
    [24,31,38,42],[32,29,39,41],[36,30,42,40],[40,32,44,38],[42,34,45,37]);
  bands('g', [7,30,9,35],[9,34,13,37],[11,35,19,39],[15,34,38,40],[29,32,40,38],[32,31,38,33],[37,34,42,38]);
  bands('G', [11,37,15,39],[15,38,35,40],[34,36,39,39],[37,34,41,37]);
  bands('d', [16,39,35,40],[35,38,39,39],[39,36,42,38]);
  bands('k', [14,29,23,37],[17,27,33,38],[19,26,34,35],[29,28,37,37],[35,31,39,35]);
  bands('g', [16,30,22,35],[18,29,33,36],[20,28,32,34],[30,30,35,35],[34,32,37,34]);
  bands('G', [29,33,35,35],[17,33,31,36],[30,30,33,33]);
  bands('l',[17,30,19,32],[19,29,23,30],[32,31,34,32]);
  // Neck, belly and head
  bands('k',[20,13,31,33],[22,31,34,35],[18,17,27,28],[19,15,27,30],
    [22,10,37,27],[24,7,40,26],[27,5,39,25],[30,4,36,7],[38,9,42,26],
    [40,12,44,25],[41,14,46,23],[45,16,47,21],[31,22,40,27]);
  bands('G',[20,18,26,28],[21,16,27,30],[22,13,28,32],[23,28,32,33],[24,31,33,34]);
  bands('g',[22,16,28,27],[23,25,30,31],[24,30,32,33],[24,11,38,25],[26,8,38,21],
    [28,7,38,21],[30,6,36,15],[38,10,40,23],[40,13,42,23],[41,15,44,22],[43,17,45,21]);
  bands('y',[27,20,42,23],[26,21,30,30],[28,22,40,25],[27,29,31,32],[29,32,33,34]);
  bands('Y',[27,26,31,27],[27,30,31,31],[31,24,40,25]);
  bands('l',[23,14,25,18],[25,11,27,14],[27,9,30,11],[30,7,35,9],[22,18,23,21],[39,15,42,16]);
  bands('G',[21,23,23,25],[24,25,25,27],[23,28,25,30],[26,16,28,18]);
  bands('k',[30,12,34,18],[29,13,35,17],[39,12,41,16],[42,17,43,18],
    [32,20,45,22],[31,19,33,21]);
  box('w', 30, 13, 2, 2);
  box('p', 27, 18, 3, 1);
  bands('R',[43,21,51,23],[49,20,53,21],[50,23,53,24]);
  box('r', 46, 21, 5, 1);
  sprite(55, 10, [
    '..........kkkk...',
    '.....kk..kkggk...',
    '.....kk.kklggk...',
    '......kkkggkk....',
    '....kkkkkkkkk....',
    '..kkrrrrkrrrrkk..',
    '.kkrrprrrrrrrRkk.',
    '.krpwwrrrrrrrRRk.',
    'kkrwwrrrrrrrrRRkk',
    'krrwrrrrrrrrrRRRk',
    'krrrrrrrrrrrrRRRk',
    'krrrrrrrrrrrRRRRk',
    '.krrrrrrrrrrRRRk.',
    '.krrrrrrrrrRRRRk.',
    '..krrrrrrRRRRRk..',
    '..kkrrrRRRRRRkk..',
    '....kkRRRkRkk....',
    '......kkk.kk.....'
  ]);
}

function smsArt() {
  sparkle(9, 20, 3, 'b');
  sparkle(60, 6, 2, 'b');
  sparkle(67, 26, 3, 'Y');
  sparkle(11, 33, 1, 'Y');
  box('s', 21, 41, 35, 2);
  bands('k',[17,16,59,39],[19,37,57,41],[19,14,57,17]);
  bands('B',[19,16,57,38],[21,37,55,39]);
  bands('k',[22,6,54,29],[24,4,52,30]);
  bands('h',[24,7,52,30],[25,6,51,27]);
  bands('w',[25,7,50,27],[26,6,49,26]);
  sprite(31, 10, [
    '..kkkk...kkkk..',
    '.krrrrk.krrrrk.',
    'krrpprrkrrrrrRk',
    'krpwrrrrrrrrrRk',
    'krwrrrrrrrrrRRk',
    'krrrrrrrrrrRRRk',
    '.krrrrrrrrRRRk.',
    '..krrrrrrRRRk..',
    '...krrrrRRRk...',
    '....krrRRRk....',
    '.....krRRk.....',
    '......kRk......',
    '.......k.......'
  ]);
  for (let i=0; i<10; i++) {
    for (const x of [19+i*2,55-i*2]) {
      box('k',x,17+i,2,20-i);
      box('a',x,19+i,2,18-i);
      box('b',x,21+i,2,16-i);
    }
    box('k',19+2*i,35-i,38-4*i,2);
    box('a',19+2*i,37-i,38-4*i,1);
    box('b',19+2*i,38-i,38-4*i,1);
  }
  box('B',20,38,36,1);
  box('a',26,35,3,1);
  box('a',29,33,3,1);
}

function tuneArt() {
  sparkle(10, 23, 3, 'Y');
  sparkle(39, 39, 2, 'b');
  sparkle(62, 16, 3, 'b');
  box('s', 17, 42, 16, 2);
  box('s', 40, 40, 14, 2);
  bands('k',[26,10,34,36],[47,5,55,31],[26,9,36,23],[32,7,43,21],[39,5,49,19],[46,3,55,17]);
  bands('b',[28,11,32,36],[49,6,53,30],[28,11,36,21],[34,9,43,19],[41,7,49,17],[48,5,53,15]);
  bands('a',[28,11,34,13],[34,9,41,11],[41,7,48,9],[48,5,53,7],[28,13,29,30],[49,15,50,25]);
  bands('B',[30,19,34,21],[32,17,41,19],[39,15,48,17],[46,13,53,15],[31,21,32,33],[52,14,53,27]);
  for (const [x,y] of [[15,27],[36,22]]) {
    sprite(x,y,[
      '......kkkkkkkbbbbBk',
      '....kkbbbbbbbaabbBk',
      '..kkbaaaaabbbbbbbBk',
      '.kbbaahhabbbbbbbbBk',
      'kkbaahhabbbbbbbbBBk',
      'kbaahhabbbbbbbbbBBk',
      'kbbaabbbbbbbbbbBBkk',
      'kbbbbbbbbbbbbBBBBk.',
      'kBbbbbbbbbbBBBBBkk.',
      'kBBbbbbbbBBBBBBkk..',
      '.kBBBBBBBBBBBkk....',
      '..kkBBBBBBBkk......',
      '....kkkkkkk........'
    ]);
  }
  sprite(10,4,['.....kkk','...kkrrk','.kkrrrrk','.krrrkkk','.krkk...','.krk....','.krk....','kkkk....','krrk....','kkkk....']);
  sprite(61,29,['...kk...','...kkk..','...kggk.','...kgkkk','...kgk.k','...kgk..','.kkkkk..','kggggk..','kggGkk..','.kkk....']);
}

function drawArt() {
  art.clearRect(0, 0, 76, 46);
  ({snake: snakeArt, sms: smsArt, tune: tuneArt})[mode]();
}

// Five-bit rows, top to bottom. A fixed six-pixel advance keeps the SMS cursor aligned.
const font = {
  ' ':[0], '0':[14,17,19,21,25,17,14], '1':[4,12,4,4,4,4,14],
  '2':[14,17,1,2,4,8,31], '3':[30,1,1,14,1,1,30], '4':[2,6,10,18,31,2,2],
  '5':[31,16,30,1,1,17,14], '6':[6,8,16,30,17,17,14], '7':[31,1,2,2,4,4,4],
  '8':[14,17,17,14,17,17,14], '9':[14,17,17,15,1,2,12],
  A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[14,17,16,16,16,17,14],
  D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
  G:[14,17,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14],
  J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,17,25,21,19,17,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,27,17], X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
  Б:[31,16,16,30,17,17,30], Г:[31,16,16,16,16,16,16], Д:[6,10,10,10,10,31,17],
  Ё:[10,0,31,16,30,16,31], Ж:[21,21,21,14,21,21,21], З:[14,17,1,6,1,17,14],
  И:[17,17,19,21,25,17,17], Й:[10,4,17,19,21,25,17], Л:[7,9,9,9,9,9,17],
  П:[31,17,17,17,17,17,17], У:[17,17,17,15,1,17,14], Ф:[4,14,21,21,21,14,4],
  Ц:[18,18,18,18,18,31,1], Ч:[17,17,17,15,1,1,1], Ш:[21,21,21,21,21,21,31],
  Щ:[21,21,21,21,21,31,1], Ъ:[24,8,8,14,9,9,14], Ы:[17,17,17,29,21,21,29],
  Ь:[16,16,16,30,17,17,30], Э:[14,17,1,7,1,17,14], Ю:[18,21,21,29,21,21,18],
  Я:[15,17,17,15,5,9,17],
  a:[0,0,14,1,15,17,15], b:[16,16,30,17,17,17,30], c:[0,0,14,16,16,16,14],
  d:[1,1,15,17,17,17,15], e:[0,0,14,17,31,16,14], f:[6,9,8,28,8,8,8],
  g:[0,0,15,17,15,1,14], h:[16,16,30,17,17,17,17], i:[4,0,12,4,4,4,14],
  j:[2,0,6,2,2,18,12], k:[16,16,18,20,24,20,18], l:[12,4,4,4,4,4,14],
  m:[0,0,26,21,21,21,21], n:[0,0,30,17,17,17,17], o:[0,0,14,17,17,17,14],
  p:[0,0,30,17,30,16,16], q:[0,0,15,17,15,1,1], r:[0,0,22,25,16,16,16],
  s:[0,0,15,16,14,1,30], t:[8,8,28,8,8,9,6], u:[0,0,17,17,17,17,15],
  v:[0,0,17,17,17,10,4], w:[0,0,17,17,21,21,10], x:[0,0,17,10,4,10,17],
  y:[0,0,17,17,15,1,14], z:[0,0,31,2,4,8,31],
  б:[3,12,16,30,17,17,14], в:[0,0,30,17,30,17,30], г:[0,0,31,16,16,16,16],
  д:[0,0,6,10,10,31,17], ё:[10,0,14,17,31,16,14], ж:[0,0,21,21,14,21,21],
  з:[0,0,30,1,6,1,30], и:[0,0,17,19,21,25,17], й:[10,4,17,19,21,25,17],
  к:[0,0,17,18,28,18,17], л:[0,0,15,9,9,9,17], м:[0,0,17,27,21,17,17],
  н:[0,0,17,17,31,17,17], п:[0,0,31,17,17,17,17], т:[0,0,31,4,4,4,4],
  ф:[0,4,14,21,21,14,4], ц:[0,0,18,18,18,31,1], ч:[0,0,17,17,15,1,1],
  ш:[0,0,21,21,21,21,31], щ:[0,0,21,21,21,31,1], ъ:[0,0,24,8,14,9,14],
  ы:[0,0,17,17,29,21,29], ь:[0,0,16,16,30,17,30], э:[0,0,14,1,7,1,14],
  ю:[0,0,18,21,29,21,18], я:[0,0,15,17,15,9,17],
  '.':[0,0,0,0,0,6,6], ',':[0,0,0,0,6,6,4], ':':[0,4,4,0,4,4,0],
  '!':[4,4,4,4,4,0,4], '?':[14,17,1,2,4,0,4], '-':[0,0,0,31],
  '+':[0,4,4,31,4,4], '=':[0,0,31,0,31], '_':[0,0,0,0,0,0,31],
  '/':[1,1,2,4,8,16,16], '#':[10,10,31,10,31,10,10], '*':[0,21,14,31,14,21],
  '(': [2,4,8,8,8,4,2], ')':[8,4,2,2,2,4,8], '"':[10,10], "'":[4,4],
  '@':[14,17,23,21,23,16,14], '%':[24,25,2,4,8,19,3], ';':[0,4,4,0,4,4,8],
  '♥':[0,10,31,31,14,4], '♪':[3,3,2,2,14,30,12], '□':[31,17,17,17,17,17,31]
};
for (const [char, from] of Object.entries({
  А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X',
  а:'a',е:'e',о:'o',р:'p',с:'c',у:'y',х:'x','❤':'♥','–':'-','—':'-'
})) font[char] = font[from];

const lcd = display.getContext('2d');
lcd.scale(4,4);
lcd.fillStyle = '#1f2c20';
function pixel(x, y, w = 1, h = 1) {
  lcd.fillRect(x, y, w, h);
}
function bitmap(rows, x, y, width = 5) {
  rows.forEach((bits, j) => {
    for (let i=0; i<width; i++) {
      if (bits & (1 << (width - 1 - i))) pixel(x + i, y + j);
    }
  });
}
function printPixels(text, x, y) {
  for (const char of text) {
    bitmap(font[char] || font['□'], x, y);
    x += 6;
  }
}
function centre(text, y) {
  printPixels(text, 48 - [...text].length * 3, y);
}
function statusLine(text) {
  for (let i=0; i<4; i++) pixel(i * 3, 6 - i*2, 2, 1 + i*2);
  centre(text, 0);
  pixel(82, 0, 13);
  pixel(82, 6, 13);
  pixel(82, 0, 1, 7);
  pixel(94, 0, 1, 7);
  pixel(95, 2, 1, 3);
  for (let i=0; i<3; i++) pixel(84 + i * 3, 2, 2, 3);
}
function softKey(text) {
  const offset = text.length * 3 + 5;
  pixel(35 - offset, 52, 13);
  pixel(47 + offset, 52, 13);
  centre(text, 49);
}

// Snake. The four edges wrap onto each other. Turns are queued one grid step apart.
const moves = {left:[-1,0], right:[1,0], up:[0,-1], down:[0,1]};
const game = { best:0 };
try { game.best = Number(localStorage.getItem('3310-best')) || 0; } catch {}
const formatScore = n => String(n).padStart(3, '0');

function resetGame() {
  clearTimeout(game.timer);
  Object.assign(game, {
    state:'ready', score:0, dir:'right', turns:[], food:[20,5],
    body:[[16,5],[15,5],[14,5],[13,5],[13,4],[13,3],[13,2],[13,1],
      [12,1],[11,1],[10,1],[9,1],[8,1],[8,2],[8,3],[8,4],[8,5],[8,6],
      [7,6],[6,6],[5,6],[4,6],[3,6],[3,5]]
  });
}

function toggleGame() {
  if (game.state === 'playing') {
    clearTimeout(game.timer);
    game.state = 'paused';
  } else {
    if (game.state !== 'paused') resetGame();
    game.state = 'playing';
    game.timer = setTimeout(step, 300);
  }
  refresh();
}
function turn(dir) {
  if (game.state === 'over' || game.state === 'won') return;
  if (game.state !== 'playing') toggleGame();
  const last = game.turns[game.turns.length - 1] || game.dir;
  if (moves[last][0] !== moves[dir][0] && moves[last][1] !== moves[dir][1] && game.turns.length < 2) {
    game.turns.push(dir);
  }
}
function step() {
  if (game.state !== 'playing') return;
  game.dir = game.turns.shift() || game.dir;
  const [dx,dy] = moves[game.dir];
  const x = (game.body[0][0] + dx + 24) % 24;
  const y = (game.body[0][1] + dy + 9) % 9;
  const ate = x === game.food[0] && y === game.food[1];
  if (!ate) game.body.pop();
  if (game.body.some(([a,b]) => a === x && b === y)) {
    game.state = 'over';
    chirp(320, .12);
    chirp(195, .23, .13);
    refresh();
    return;
  }
  game.body.unshift([x,y]);
  if (ate) {
    game.score++;
    chirp(1050, .07);
    chirp(1480, .08, .07);
    if (game.score > game.best) {
      game.best = game.score;
      try { localStorage.setItem('3310-best', game.best); } catch {}
    }
    const empty = [];
    for (let row=0; row<9; row++) {
      for (let col=0; col<24; col++) {
        if (!game.body.some(([a,b]) => a === col && b === row)) empty.push([col,row]);
      }
    }
    if (!empty.length) {
      game.state = 'won';
      refresh();
      return;
    }
    game.food = empty[Math.floor(Math.random() * empty.length)];
  }
  if (ate) refresh();
  else drawScreen();
  game.timer = setTimeout(step, Math.max(100, 235 - game.score * 5));
}

function drawSnake() {
  statusLine('Счёт ' + formatScore(game.score));
  if (game.state === 'playing' || game.state === 'ready') {
    game.body.forEach(([col,row], index) => {
      const x = 4 * col, y = 10 + 4 * row;
      pixel(x, y, 4, 4);
      if (index) {
        lcd.clearRect(x, y, 1, 1);
      } else {
        const [dx, dy] = moves[game.dir];
        pixel(x - Math.abs(dx), y - Math.abs(dy), 4 + 2 * Math.abs(dx), 4 + 2 * Math.abs(dy));
        pixel(x - Math.abs(dy), y - Math.abs(dx), 4 + 2 * Math.abs(dy), 4 + 2 * Math.abs(dx));
        lcd.clearRect(x + 1 + dx, y + 1 + dy, 1, 1);
        pixel(x + 2 + dx*4, y + 2 + dy*4, 1 + Math.abs(dx), 1 + Math.abs(dy));
      }
    });
    bitmap([4,8,54,127,127,127,54], game.food[0]*4 - 1, game.food[1]*4 + 8, 7);
  } else {
    const title = { paused:'Пауза', over:'Игра окончена', won:'Победа!' }[game.state];
    centre(title, 17);
    centre('Рекорд ' + formatScore(game.best), 31);
  }
  softKey({ready:'Играть', playing:'Пауза', paused:'Продолжить', over:'Заново', won:'Заново'}[game.state]);
}

// Messages. The native text area is also the editing buffer for the multi-tap keypad.
const message = $('#message');
const layouts = ['Абв','Abc','123'];
const sms = { layout:0, pending:null, sent:false };
function commitTap() {
  clearTimeout(sms.timeout);
  sms.pending = null;
}
function replaceText(text, start = message.selectionStart, end = message.selectionEnd) {
  if (message.value.length - (end - start) + text.length > message.maxLength) return false;
  sms.sent = false;
  message.setRangeText(text, start, end, 'end');
  if (message.selectionEnd === message.value.length) message.scrollTop = message.scrollHeight;
  return true;
}
function tapNumber(n) {
  const pos = message.selectionStart;
  const last = sms.pending;
  const cycling = last && last.key === n && pos === last.start + 1 && message.selectionEnd === pos;
  const start = cycling ? last.start : pos;
  let chars;
  if (n === '*') chars = '*+#-/():;♥@';
  else if (sms.layout === 2) chars = n;
  else if (n === '0') chars = ' 0';
  else chars = (sms.layout === 0 ? russian : latin)[n] + n;
  const index = cycling ? (last.index + 1) % chars.length : 0;
  let char = chars[index];
  if (/(^|[.!?\n])\s*$/.test(message.value.slice(0,start))) char = char.toUpperCase();
  commitTap();
  if (replaceText(char, start) && chars.length > 1) {
    sms.pending = {key:n, index, start};
    sms.timeout = setTimeout(() => {
      commitTap();
      if (mode === 'sms') drawScreen();
    }, 850);
  }
  refresh();
}
function editSms(action) {
  commitTap();
  const start = message.selectionStart, end = message.selectionEnd;
  if (action === 'lang') {
    sms.layout = (sms.layout + 1) % layouts.length;
    updateKeypad();
  } else if (action === 'delete') {
    const prev = [...message.value.slice(0, start)].pop() || '';
    replaceText('', start === end ? start - prev.length : start);
  } else if (action === 'clear') {
    replaceText('', 0, message.value.length);
  } else if (action === 'space') {
    replaceText(' ');
  } else if (action in moves) {
    const before = action === 'left' || action === 'up';
    const offset = before ? -([...message.value.slice(0,start)].pop() || '').length :
      ([...message.value.slice(end)][0] || '').length;
    const pos = (before ? start : end) + (start === end ? offset : 0);
    message.setSelectionRange(pos, pos);
  } else if (action === 'select') {
    if (message.value.trim()) {
      message.value = '';
      message.blur();
      sms.sent = true;
      chirp(990,.075);
      chirp(1320,.12,.1);
    } else {
      sms.sent = false;
      message.focus();
    }
  }
  refresh();
}
function drawMessage() {
  statusLine(layouts[sms.layout] + '  ' + (message.maxLength - message.value.length));
  if (sms.sent) {
    pixel(36, 12, 24, 15);
    lcd.clearRect(38, 14, 20, 11);
    for (let i=0; i<6; i++) {
      pixel(37 + i*2, 14+i, 2, 2);
      pixel(57 - i*2, 14+i, 2, 2);
    }
    centre('Отправлено', 33);
    softKey('Новое SMS');
    return;
  }
  if (!message.value) {
    centre(sms.layout === 2 ? '0-9 Цифры' : '2-9 Буквы', 14);
    centre('# Язык', 25);
    centre('* Символы', 36);
    softKey('Написать');
    return;
  }
  const cursor = sms.pending ? sms.pending.start : message.selectionStart;
  const lines = [[]];
  let line = lines[0], pos = 0, row = 0, col = 0;
  for (const token of message.value.match(/\S+|\s/g)) {
    const chars = [...token];
    if (token.trim() && chars.length <= 16 && line.length + chars.length > 16) {
      lines.push(line = []);
    }
    for (const char of chars) {
      if (pos === cursor) {
        row = lines.length - 1;
        col = line.length;
      }
      if (char !== '\n') line.push(char);
      if (char === '\n' || line.length === 16) lines.push(line = []);
      pos += char.length;
    }
  }
  if (cursor === pos) {
    row = lines.length - 1;
    col = line.length;
  }
  const from = Math.max(0, row - 3);
  lines.slice(from, from + 4).forEach((line,i) => printPixels(line,0,10+i*9));
  if (sms.pending) pixel(col*6, 17 + (row-from)*9, 5);
  else pixel(Math.max(0,col*6 - 1), 10 + (row-from)*9, 1, 8);
  softKey('Отправить');
}

message.addEventListener('input', () => {
  commitTap();
  sms.sent = false;
  refresh();
});
message.addEventListener('focus', () => {
  sms.sent = false;
  commitTap();
  refresh();
});
for (const event of ['keyup', 'pointerup', 'select']) {
  message.addEventListener(event, () => {
    if (mode === 'sms') drawScreen();
  });
}

// Both the key clicks and the monophonic melody are synthesised locally.
let audioContext, master, analyser, bins;
let soundOn = true;
function unlockSound() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!audioContext) {
    audioContext = new Audio();
    master = audioContext.createGain();
    master.gain.value = soundOn ? .15 : 0;
    master.connect(audioContext.destination);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = .55;
    bins = new Uint8Array(analyser.frequencyBinCount);
    analyser.connect(master);
  }
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
}
function chirp(hz, seconds = .038, delay = 0) {
  if (!soundOn || !audioContext) return;
  const osc = audioContext.createOscillator(), envelope = audioContext.createGain();
  const t = audioContext.currentTime + delay;
  osc.frequency.value = hz;
  envelope.gain.setValueAtTime(0,t);
  envelope.gain.linearRampToValueAtTime(.42,t + .004);
  envelope.gain.exponentialRampToValueAtTime(.003,t + seconds);
  osc.connect(envelope).connect(master);
  osc.start(t);
  osc.stop(t + seconds);
}

// The familiar phrase from Francisco Tárrega's Gran Vals, in sixteenth notes.
const melody = [
  [1318.51,1], [1174.66,1], [739.99,2], [830.61,2],
  [1108.73,1], [987.77,1], [587.33,2], [659.25,2],
  [987.77,1], [880,1], [554.37,2], [659.25,2], [880,4], [0,2]
];
const duration = melody.reduce((sum,[,length]) => sum + length, 0);
const tune = { tempo:120, playing:false, loop:true, position:0, bars:[] };
const seek = $('#position');
const clockTime = () => audioContext ? audioContext.currentTime : performance.now()/1000;

function stopVoice() {
  if (tune.voice) {
    tune.voice.stop();
    tune.voice.disconnect();
    tune.voice = null;
  }
}
function scheduleTune() {
  stopVoice();
  const unit = 15 / tune.tempo;
  tune.origin = clockTime() - tune.position * unit;
  if (!audioContext) return;
  const osc = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  const filter = audioContext.createBiquadFilter();
  osc.type = 'square';
  filter.type = 'lowpass';
  filter.frequency.value = 3800;
  envelope.gain.value = 0;
  osc.connect(filter).connect(envelope).connect(analyser);
  let offset = 0;
  for (const [pitch,length] of melody) {
    const start = tune.origin + Math.max(offset, tune.position) * unit;
    offset += length;
    const end = tune.origin + (offset - .10) * unit;
    if (!pitch || end - start < .015) continue;
    osc.frequency.setValueAtTime(pitch, start);
    envelope.gain.setValueAtTime(0,start);
    envelope.gain.linearRampToValueAtTime(.64,start + .005);
    envelope.gain.linearRampToValueAtTime(.44,end - .01);
    envelope.gain.linearRampToValueAtTime(0,end);
  }
  osc.start();
  osc.stop(tune.origin + duration * unit);
  tune.voice = osc;
}
function pauseTune() {
  tune.playing = false;
  cancelAnimationFrame(tune.frame);
  stopVoice();
}
function updateTune() {
  if (!tune.playing) return;
  tune.position = (clockTime() - tune.origin) * tune.tempo / 15;
  if (tune.position >= duration) {
    tune.position = 0;
    if (!tune.loop) {
      pauseTune();
      refresh();
      return;
    }
    scheduleTune();
  }
  drawScreen();
  tune.frame = requestAnimationFrame(updateTune);
}
function controlTune(action) {
  if (action === 'select') {
    if (tune.playing) pauseTune();
    else {
      if (tune.position >= duration) tune.position = 0;
      tune.playing = true;
      scheduleTune();
      updateTune();
    }
  } else if (action === 'reset') {
    pauseTune();
    tune.position = 0;
  } else {
    if (action === 'up' || action === 'down') {
      tune.tempo = Math.min(200, Math.max(60, tune.tempo + (action === 'up' ? 10 : -10)));
    }
    if (action === 'left' || action === 'right') {
      tune.position = Math.max(0, Math.min(duration, tune.position + moves[action][0] * 2));
    }
    if (action === 'seek') tune.position = Number(seek.value) / 1000 * duration;
    if (tune.playing) scheduleTune();
  }
  refresh();
}
function drawTune() {
  statusLine('Nokia Tune');
  seek.value = Math.round(tune.position / duration * 1000);
  if (tune.playing && analyser) analyser.getByteFrequencyData(bins);
  let time = tune.position;
  const note = melody.find(([,length]) => (time -= length) < 0);
  const pitch = note ? note[0] : 0;
  for (let i=0; i<24; i++) {
    let bar = 3 + Math.round(2 * Math.sin(i*.94) + 1.6 * Math.sin(i*.42));
    if (tune.playing) {
      const centreHz = 245 * 1.15 ** i;
      let energy = 0;
      if (analyser) {
        const bin = centreHz * analyser.fftSize / audioContext.sampleRate;
        for (let b=Math.floor(.88*bin); b<=Math.ceil(1.12*bin); b++) {
          energy = Math.max(energy, bins[b] / 255);
        }
      }
      const peak = Math.max(0, 1 - Math.abs(Math.log(pitch / centreHz)) * 1.9);
      const wave = .1 * (1 + Math.sin(i + tune.position * 3));
      bar = 1 + Math.round(8 * Math.min(1, .62 * peak + .73 * energy + (pitch ? wave : 0)));
      tune.bars[i] = bar;
    } else if (tune.position && tune.bars[i]) bar = tune.bars[i];
    for (let j=0; j<Math.max(1,bar); j++) pixel(i*4, 37 - j*3, 3, 2);
  }
  pixel(0, 43, 96);
  pixel(Math.round(tune.position/duration * 93),42,3,3);
  softKey(tune.playing ? 'Пауза' : 'Играть');
}

seek.addEventListener('input', () => controlTune('seek'));
$('#loop').addEventListener('click', event => {
  tune.loop = !tune.loop;
  event.currentTarget.setAttribute('aria-pressed', String(tune.loop));
});
$('#audio').addEventListener('click', event => {
  unlockSound();
  soundOn = !soundOn;
  if (master) master.gain.setTargetAtTime(soundOn ? .15 : 0, audioContext.currentTime, .01);
  event.currentTarget.setAttribute('aria-pressed', String(soundOn));
  event.currentTarget.title = soundOn ? 'Выключить звук' : 'Включить звук';
  if (soundOn && !tune.playing) chirp(830,.075);
});

// UI and input routing
const actionIcons = {
  play:'M5 4Q5 1 8 3L21 11Q23 12 21 13L8 21Q5 23 5 20Z',
  pause:'M5 3H10V21H5ZM14 3H19V21H14Z',
  send:'M2 3L23 12L2 21V14L15 12L2 10Z',
  new:'M10 3H14V10H21V14H14V21H10V14H3V10H10Z'
};
const digitDirections = {2:'up', 4:'left', 6:'right', 8:'down'};
const arrows = { ArrowLeft:'left', ArrowUp:'up', ArrowRight:'right', ArrowDown:'down' };

function drawScreen() {
  lcd.clearRect(0,0,96,56);
  if (mode === 'snake') drawSnake();
  if (mode === 'sms') drawMessage();
  if (mode === 'tune') drawTune();
}

function actionButton(icon, label, status) {
  $('#action-icon').setAttribute('d',actionIcons[icon]);
  $('#action-label').textContent = label;
  display.setAttribute('aria-label',status);
  if ($('#status').textContent !== status) $('#status').textContent = status;
  $('[data-key="select"]').setAttribute('aria-label',label);
}
function refresh() {
  app.dataset.playing = String(mode === 'snake' && game.state === 'playing');
  if (mode === 'snake') {
    const playing = game.state === 'playing';
    const label = {ready:'Играть', playing:'Пауза', paused:'Продолжить', over:'Заново', won:'Заново'}[game.state];
    const state = {ready:'Змейка', playing:'Игра идёт', paused:'Пауза', over:'Игра окончена', won:'Победа'}[game.state];
    actionButton(playing ? 'pause' : 'play', label, state + '. Счёт ' + game.score + '. Рекорд ' + game.best);
  } else if (mode === 'sms') {
    $('#counter').textContent = message.value.length + ' / ' + message.maxLength;
    $('#lang').textContent = layouts[sms.layout];
    $('#sms-note').textContent = sms.sent ? 'Готово! Отправка SMS смоделирована.' : 'Имитация отправки без сети';
    const empty = !message.value.trim();
    actionButton(empty ? 'new' : 'send', sms.sent ? 'Новое SMS' : empty ? 'Написать' : 'Отправить',
      sms.sent ? 'Имитация отправки выполнена' : 'Новое SMS. ' + layouts[sms.layout]);
  } else {
    $('#tempo').textContent = tune.tempo + ' BPM';
    actionButton(tune.playing ? 'pause' : 'play', tune.playing ? 'Пауза' : 'Слушать',
      'Nokia Tune. ' + (tune.playing ? 'Воспроизведение' : 'Остановлено'));
  }
  drawScreen();
}
function updateKeypad() {
  const useRussian = mode === 'sms' && sms.layout === 0;
  phone.classList.toggle('playing-keys', mode === 'snake');
  for (const letters of $$('.letters')) {
    const n = letters.dataset.n;
    letters.textContent = useRussian ? russian[n] : latin[n];
    letters.setAttribute('font-size', useRussian ? '11' : '13.5');
    letters.setAttribute('x', useRussian ? '12.5' : '12');
    letters.setAttribute('lengthAdjust','spacingAndGlyphs');
    letters.setAttribute('textLength', useRussian ? '32' : latin[n].length === 4 ? '30' : '23');
    letters.closest('.key').setAttribute('aria-label', n + ' ' + letters.textContent);
  }
  const descriptions = mode === 'sms' ? {
    '#':'Раскладка', '*':'Символы', c:'Удалить символ', up:'Курсор влево', down:'Курсор вправо'
  } : { '#':'Решётка','*':'Звёздочка',c:'Сброс',up:'Вверх',down:'Вниз' };
  for (const [id, label] of Object.entries(descriptions)) {
    const key = $('[data-key="' + id + '"]');
    key.setAttribute('aria-label',label);
  }
}
function selectCover(cover) {
  phone.innerHTML = handset(cover);
  for (const button of $$('[data-cover]')) button.setAttribute('aria-pressed',String(button.dataset.cover === cover));
  updateKeypad();
  refresh();
}
function selectMode(next) {
  if (mode !== next) {
    if (game.state === 'playing') toggleGame();
    if (tune.playing) pauseTune();
    commitTap();
  }
  mode = next;
  app.dataset.view = mode;
  for (const button of $$('.mode')) {
    const active = button.dataset.mode === mode;
    button.setAttribute('aria-pressed',String(active));
    $('#' + button.dataset.mode).hidden = !active;
  }
  drawArt();
  updateKeypad();
  refresh();
}

function act(action) {
  if (!action) return;
  if (mode === 'snake') {
    if (action === 'select') toggleGame();
    else if (action === 'reset') { resetGame(); refresh(); }
    else if (action in moves) turn(action);
  } else if (mode === 'sms') editSms(action);
  else controlTune(action);
}
function flash(element) {
  if (!element) return;
  if (element.tagName.toLowerCase() === 'rect') element = element.parentElement;
  element.classList.add('pressed');
  clearTimeout(element.release);
  element.release = setTimeout(() => element.classList.remove('pressed'), 120);
}
function phoneKey(key) {
  flash($('[data-key="' + key + '"]'));
  if (mode !== 'tune') chirp(670 + Math.max(0,numbers.indexOf(key)) * 37);
  if (mode === 'sms') {
    if (key === 'c') editSms('delete');
    else if (key === '#') editSms('lang');
    else if (numbers.includes(key)) tapNumber(key);
    else act(key);
  } else if (['0','5','select'].includes(key)) act('select');
  else if (key === 'c') act('reset');
  else if (key in moves) act(key);
  else if (digitDirections[key]) act(digitDirections[key]);
}
for (const button of $$('.arrows .cap')) {
  const angle = {left:180,up:270,down:90,right:0}[button.dataset.action];
  button.innerHTML = `<svg viewBox="0 0 20 20" class="line-icon" aria-hidden="true">
    <path d="M3 10H17M11 4L17 10L11 16" transform="rotate(${angle} 10 10)"/></svg>`;
}
for (const button of $$('.mode')) button.addEventListener('click', () => selectMode(button.dataset.mode));
for (const button of $$('[data-cover]')) button.addEventListener('click', () => selectCover(button.dataset.cover));
for (const button of $$('[data-action]')) {
  button.addEventListener('click', () => {
    unlockSound();
    act(button.dataset.action);
  });
}

// Keep focus on the text cursor when typing with the simulated keys.
app.addEventListener('mousedown', event => {
  if (event.target.closest('.key, [data-action]')) event.preventDefault();
});
app.addEventListener('click', event => {
  // A mouse click on a mode or setting shouldn't capture the next space bar press.
  const button = event.target.closest('button');
  if (event.detail && button && document.activeElement === button) button.blur();
});
let holdTimer, longPress;
phone.addEventListener('pointerdown', event => {
  const key = event.target.closest('.key');
  longPress = false;
  if (!key || event.button !== 0) return;
  if (mode === 'sms' && key.dataset.key === 'c') {
    holdTimer = setTimeout(() => {
      longPress = true;
      editSms('clear');
    },600);
  }
});
for (const event of ['pointerup','pointercancel','pointerleave']) {
  phone.addEventListener(event, () => clearTimeout(holdTimer));
}
phone.addEventListener('click', event => {
  const key = event.target.closest('.key');
  if (!key || longPress) return;
  unlockSound();
  phoneKey(key.dataset.key);
});

let swipe;
display.addEventListener('pointerdown', event => {
  swipe = { x:event.clientX, y:event.clientY };
  display.setPointerCapture(event.pointerId);
});
display.addEventListener('pointerup', event => {
  if (!swipe) return;
  unlockSound();
  const dx = event.clientX - swipe.x, dy = event.clientY - swipe.y;
  swipe = null;
  if (mode === 'sms') message.focus();
  else if (mode === 'snake' && Math.max(Math.abs(dx),Math.abs(dy)) > 12) {
    turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right':'left') : (dy > 0 ? 'down':'up'));
  } else act('select');
});
display.addEventListener('pointercancel', () => swipe = null);

document.addEventListener('keydown', event => {
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
  const target = event.target, key = event.key, code = event.code;
  if (target === message) {
    if (key === 'Escape') message.blur();
    else if (key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      unlockSound();
      editSms('select');
    }
    return;
  }
  if (target === seek && key in arrows) return;
  const activate = key === 'Enter' || key === ' ';
  if (activate && target.closest('button') && target.matches(':focus-visible')) return;
  if (activate && target.closest('.key')) {
    event.preventDefault();
    unlockSound();
    if (!event.repeat) phoneKey(target.closest('.key').dataset.key);
    return;
  }
  const direction = arrows[key] || (mode !== 'sms' && {KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right'}[code]);
  let action;
  if (direction) action = direction;
  else if (key === ' ' && mode === 'sms') action = 'space';
  else if (activate) action = 'select';
  else if (key === 'Backspace' || key === 'Delete') action = mode === 'sms' ? 'delete' : 'reset';
  else if (mode !== 'sms' && (code === 'KeyR' || code === 'KeyC')) action = 'reset';
  else if (key === 'Escape' && (game.state === 'playing' || tune.playing)) action = 'select';
  else if (numbers.includes(key)) {
    event.preventDefault();
    if (!event.repeat) { unlockSound(); phoneKey(key); }
    return;
  } else if (mode === 'sms' && key.length === 1) {
    event.preventDefault();
    commitTap();
    replaceText(key);
    refresh();
    return;
  } else return;
  event.preventDefault();
  if (event.repeat && action !== 'delete' && mode !== 'sms') return;
  unlockSound();
  flash($('.panel section:not([hidden]) [data-action="' + action + '"]'));
  act(action);
});
function suspend() {
  if (game.state === 'playing') toggleGame();
  if (tune.playing) { pauseTune(); refresh(); }
}
window.addEventListener('blur', suspend);
document.addEventListener('visibilitychange', () => { if (document.hidden) suspend(); });

resetGame();
selectCover('blue');
selectMode('snake');
