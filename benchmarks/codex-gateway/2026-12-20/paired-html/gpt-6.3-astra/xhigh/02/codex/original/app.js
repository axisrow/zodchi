"use strict";

const $ = selector => document.querySelector(selector);
const $$ = selector => document.querySelectorAll(selector);
const colors = [
  ["Синий", "#283759"],
  ["Серебристый", "#b6c1cc"],
  ["Бирюзовый", "#348e91"],
  ["Вишнёвый", "#b44553"],
  ["Жёлтый", "#e7ae38"]
];

// All the contours use the same coordinates, including the clickable rubber keys.
function handset(base) {
  function shade(value) {
    const target = value > 0 ? 255 : 0;
    const rgb = base.slice(1).match(/../g).map(part => {
      const component = parseInt(part, 16);
      return Math.round(component + (target - component) * Math.abs(value));
    });
    return 'rgb(' + rgb.join(',') + ')';
  }
  function gradient(id, stops, direction = 'x2="0" y2="1"') {
    return `<linearGradient id="${id}" ${direction}>${stops.map(([offset, color, opacity = 1]) =>
      `<stop offset="${offset}%" stop-color="${typeof color === 'number' ? shade(color) : color}" stop-opacity="${opacity}"/>`
    ).join('')}</linearGradient>`;
  }
  const sideways = 'x2="1" y2="0"';
  const diagonal = 'x1="0.14" y1="0" x2="0.83" y2="1"';
  const shell = 'M160 6 C211 6 260 9 285 25 C306 39 312 69 314 111 C318 184 307 294 304 367 C301 440 309 538 305 605 C302 657 295 684 264 698 C239 709 193 712 160 712 C127 712 81 709 56 698 C25 684 18 657 15 605 C11 538 19 440 16 367 C13 294 2 184 6 111 C8 69 14 39 35 25 C60 9 109 6 160 6Z';
  const surround = 'M160 70 Q221 70 267 78 C291 82 300 93 300 120 C300 176 297 235 294 293 C292 341 278 374 246 398 Q210 425 160 425 Q110 425 74 398 C42 374 28 341 26 293 C23 235 20 176 20 120 C20 93 29 82 53 78 Q99 70 160 70Z';
  const glass = 'M160 84 Q225 84 264 92 C282 96 285 103 285 122 Q285 218 280 293 C279 312 275 317 259 323 Q160 360 61 323 C45 317 41 312 40 293 Q35 218 35 122 C35 103 38 96 56 92 Q95 84 160 84Z';
  const leftKey = 'M-39 -8 C-37 -21 -31 -24 -20 -21 Q-1 -16 23 -16 C35 -16 39 -10 39 3 C39 16 33 22 21 22 Q-7 22 -29 12 C-38 8 -41 2 -39 -8Z';
  const midKey = 'M-40 -3 C-40 -15 -36 -20 -24 -19 Q0 -17 24 -19 C36 -20 40 -15 40 -3 C40 12 35 18 25 20 Q0 25 -25 20 C-35 18 -40 12 -40 -3Z';
  const navi = 'M-53 -4 C-54 -19 -45 -24 -33 -22 Q0 -16 33 -22 C45 -24 54 -19 53 -4 C52 14 41 23 24 26 Q0 31 -24 26 C-41 23 -52 14 -53 -4Z';
  const cancel = 'M-29 -22 C-27 -30 -21 -31 -14 -26 Q4 -14 22 -8 C30 -5 31 1 27 13 C24 23 19 28 10 25 C-10 18 -32 -6 -29 -22Z';
  const rocker = 'M-29 12 C-32 1 -30 -5 -22 -8 Q-1 -15 15 -27 C23 -33 29 -30 30 -21 C31 -6 12 17 -10 25 C-20 29 -26 23 -29 12Z';
  let svg = `
    <defs>
      ${gradient("edge", [[0,-.28],[2,.19],[5,-.4],[32,-.33],[75,-.56],[96,-.44],[99,.04],[100,-.6]],sideways)}
      ${gradient("housing", [[0,-.38],[.65,.11],[1.45,.32],[2.5,.18],[4,.04],[7,0],[20,.015],[50,0],[83,-.06],[92,-.13],[96,-.24],[98,-.38],[99,-.18],[100,-.56]],sideways)}
      ${gradient("cap", [[0,"#fff",.8],[.45,"#fff",.38],[1.4,"#fff",.17],[4,"#fff",.025],[9,"#fff",0],[56,"#020518",.1],[87,"#0a0c1a",.09],[94,"#080f20",.2],[98.7,"#00020b",.48],[100,"#fff",.08]])}
      ${gradient("silver", [[0,"#a3abb4"],[2,"#f8f9fb"],[6,"#d4d7da"],[48,"#fafaf8"],[81,"#d9dbde"],[97,"#afb4bc"],[99,"#d2d3d5"],[100,"#bdbec5"]],sideways)}
      ${gradient("silverShine", [[0,"#fff",1],[2,"#fff",.05],[59,"#fff",0],[85,"#5e6572",.2],[98,"#444657",.5],[100,"#bcc3ca",.5]])}
      ${gradient("frame", [[0,"#69717f"],[2,"#333a47"],[10,"#212839"],[60,"#151b2a"],[90,"#131927"],[99,"#242b39"],[100,"#414856"]])}
      ${gradient("sheen", [[0,"#ffffff",.2],[19,"#ffffff",.04],[37,"#ffffff",.09],[37.25,"#fff",0],[95,"#161a22",0],[100,"#a8b0be",.16]], 'x1="0" y1="0" x2="1" y2=".6"')}
      ${gradient("rubber", [[0,"#ffffff"],[15,"#f4f4f3"],[65,"#dedfe1"],[86,"#d2d4d8"],[100,"#b4b8c0"]],diagonal)}
      ${gradient("rubberBevel", [[0,"#fafbfa"],[8,"#f2f2ef"],[34,"#c0c6ce"],[74,"#a6aeb8"],[96,"#848b95"],[100,"#787e89"]])}
      ${gradient("lip", [[0,"#0a101d"],[52,"#080e16"],[95,"#3d4349"],[100,"#777f87"]])}
      ${gradient("slot", [[0,"#000413"],[88,"#111627"],[100,"#202433"]])}
      ${gradient("topButton", [[0,"#656975"],[24,"#2c3041"],[100,"#141925"]])}
      <filter id="soft" x="-35%" y="-30%" width="180%" height="170%"><feGaussianBlur stdDeviation="3"/></filter>
      <filter id="grain" x="0%" y="0%" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency=".87" numOctaves="3" stitchTiles="stitch"/>
        <feColorMatrix type="saturate" values="0"/>
      </filter>
      <clipPath id="bodyClip"><path d="${shell}"/></clipPath>
    </defs>
    <g class="shadow" fill="#102442">
      <path d="${shell}" transform="translate(24 30)" opacity=".26" style="filter:blur(24px)"/>
      <path d="${shell}" transform="translate(7 13)" opacity=".30" style="filter:blur(9px)"/>
      <path d="${shell}" transform="translate(1 5)" opacity=".28" style="filter:blur(3px)"/>
    </g>
    <path d="${shell}" transform="translate(0 5)" stroke="${shade(-.58)}" stroke-width="2" fill="url(#edge)"/>
    <path d="${shell}" stroke="${shade(-.42)}" stroke-width="5" fill="url(#edge)"/>
    <path d="${shell}" stroke="url(#housing)" stroke-width="2.5" fill="url(#housing)"/>
    <path d="${shell}" fill="url(#cap)"/>
    <path d="M12 142 Q11 62 32 41 Q51 18 98 18 Q43 26 31 53 Q18 75 12 142" fill="white" opacity=".14"/>
    <path d="M26 630 Q30 683 66 694 Q157 718 254 694 Q286 684 293 634 Q283 685 249 691 Q157 711 70 691 Q38 685 26 630Z" fill="#fff" opacity=".11"/>

    <g class="key" tabindex="0" role="button" aria-label="Питание" data-key="power">
      <rect x="116" y="-3" width="88" height="36" fill="transparent"/>
      <g class="face">
        <path d="M130 8Q130 2 136 2Q160 0 184 2Q190 2 190 8Q160 6 130 8" stroke="#111424" stroke-width="2" fill="url(#topButton)"/>
        <path d="M155 18a7 7 0 1 0 10 0M160 15v7" stroke="${shade(.65)}" stroke-width="2.2" stroke-linecap="round"/>
      </g>
    </g>
    <g>${[12,18,22,24,22,18,12].map((h,i) => {
      const x = 119 + i*12.5;
      const y = 48 - h/2;
      return `<rect x="${x-.6}" y="${y}" width="8.2" height="${h+1.6}" rx="4" fill="white" opacity=".28"/>
        <rect x="${x}" y="${y}" width="7" height="${h}" rx="3.5" stroke="${shade(-.56)}" stroke-width="1.2" fill="url(#slot)"/>`;
    }).join('')}</g>

    <path d="${surround}" transform="translate(0 1.8)" stroke="${shade(.24)}" stroke-width="3"/>
    <path d="${surround}" fill="url(#silver)" stroke="${shade(-.58)}" stroke-width="3.5"/>
    <path d="${surround}" fill="url(#silverShine)" stroke="#fff" stroke-opacity=".68" stroke-width="1.6"/>
    <path d="${glass}" transform="translate(0 1.6)" stroke="#fff" stroke-opacity=".7" stroke-width="4"/>
    <path d="${glass}" fill="url(#frame)" stroke="#111725" stroke-width="3"/>
    <path d="${glass}" fill="url(#sheen)" stroke="#838b99" stroke-opacity=".5" stroke-width="1.4"/>
    <use href="#wordmark" transform="translate(101 99) scale(.486 .49)" fill="#f3f4f4"/>
    <rect x="46" y="130" width="228" height="162" rx="12" fill="url(#lip)" stroke="#0e131a" stroke-width="1.5"/>
    <rect x="50" y="135" width="220" height="152" rx="9" fill="#b3cb82"/>
    <path d="M82 323Q160 348 238 323Q160 351 82 323Z" fill="#ffffff" opacity=".12"/>
    <g clip-path="url(#bodyClip)" opacity=".082" pointer-events="none">
      <rect width="320" height="720" filter="url(#grain)"/>
    </g>`;

  function key(code, name, x, y, shape, label, turn = 0, mirror = false) {
    const transform = mirror ? 'scale(-1 1)' : '';
    return `<g class="key" role="button" tabindex="0" aria-label="${name}" data-key="${code}" transform="translate(${x} ${y}) rotate(${turn})">
      <g transform="${transform}">
        <path d="${shape}" stroke="#040714" stroke-width="6" fill="#060911" opacity=".55" transform="translate(1 4)" filter="url(#soft)"/>
        <path d="${shape}" stroke="white" opacity=".29" stroke-width="6" transform="translate(0 2.5)"/>
        <path d="${shape}" stroke="#0a1120" stroke-width="6" fill="#080b19" transform="translate(0 1)"/>
      </g>
      <g class="face">
        <g transform="${transform}">
          <path d="${shape}" fill="url(#rubberBevel)" stroke="#a2aab4" stroke-width="1" transform="translate(0 1)"/>
          <path d="${shape}" fill="url(#rubber)" transform="translate(0 -1.7) scale(.966 .921)" stroke="#fafafa" stroke-opacity=".65" stroke-width="1.4"/>
          <path d="${shape}" transform="translate(0 -2.6) scale(.89 .78)" fill="none" stroke="#fff" stroke-width="1.6" opacity=".22"/>
        </g>
        <g fill="#202539">${label}</g>
      </g>
    </g>`;
  }

  svg += key('c', 'C — назад', 70, 364, cancel, '<text x="-7" y="7" font-size="24" transform="rotate(32)">C</text>');
  svg += key('navi', 'Выбрать', 160, 377, navi, `
    <path d="M-25 -2 Q0 3 25 -2" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/>
    <path d="M-25 -4 Q0 1 25 -4" stroke="#1540a0" stroke-width="6" fill="none" stroke-linecap="round"/>
    <path d="M-25 -4 Q0 1 25 -4" stroke="#2365e9" stroke-width="3.5" fill="none" stroke-linecap="round"/>`);
  svg += key('down', 'Вниз', 250, 364, rocker, `
    <path d="M-15 -11L3 15" stroke="#9299a5" stroke-width="2"/>
    <path d="M-13 -12L5 14" stroke="#fff" stroke-width="1.6"/>
    <path d="M-23 3L-9 -4L-10 10Z M3 -8L14 -19L17 -5Z"/> `);
  svg += `<g class="key" tabindex="0" role="button" data-key="up" aria-label="Вверх">
    <path d="M235 353L253 379L288 339L280 326Z" fill="transparent"/>
  </g>`;
  const numbers = [
    ['1',''],['2','abc'],['3','def'],
    ['4','ghi'],['5','jkl'],['6','mno'],
    ['7','pqrs'],['8','tuv'],['9','wxyz'],
    ['*','+'],['0',''],['#','']
  ];
  const arrowAngles = { '2':0, '4':-90, '6':90, '8':180 };
  numbers.forEach(([num, letters], i) => {
    const col = i%3 - 1;
    const row = Math.floor(i/3);
    const x = 160 + col * [88,89,89,88][row];
    const y = [462,522,582,642][row] - (col ? [20,16,12,9][row] : 0);
    const rot = -col * [9,6,3,1][row];
    const digit = num === '*' ? '∗' : num;
    const dx = letters.length === 4 ? -20 : -16;
    let label = `<text x="${dx}" y="8" text-anchor="middle" font-size="${num === '*' ? 34 : 26}">${digit}</text>`;
    if (letters) {
      label += `<text x="10" y="6" text-anchor="middle" font-size="${num === '*' ? '21' : '14.5'}" letter-spacing="-.45">${letters}</text>`;
    }
    if (num in arrowAngles) {
      label += `<path class="direction" transform="translate(11 -1) rotate(${arrowAngles[num]-rot})" d="M0 -8L8 1H3V7H-3V1H-8Z" fill="#2044aa"/>`;
    }
    if (num === '1') label += '<path d="M6 4a5 5 0 1 1 .1 0h12a5 5 0 1 1 .1 0" fill="none" stroke="#22273a" stroke-width="2.1"/>';
    if (num === '5') label += '<path d="M-7 14H7" stroke="#adb0b6" stroke-width="2.8" stroke-linecap="round"/><path d="M-7 13H7" stroke="#fff" stroke-width="1.7" stroke-linecap="round"/>';
    if (num === '0') label += '<path d="M2 0v5h17V0" fill="none" stroke="#22273a" stroke-width="2.1"/>';
    if (num === '#') label += '<path d="M1 3L11 -7L21 3H15V8H7V3Z" fill="none" stroke="#22273a" stroke-width="1.8"/>';
    svg += key(num, num + ' ' + letters, x, y, col ? leftKey : midKey, label, rot, col === 1);
  });
  return svg;
}

// LCD. Each pair of hex digits is one five-dot row of a character.
const font = {
  ' ':'00000000000000', '0':'0e11131519110e', '1':'040c040404040e',
  '2':'0e11010204081f', '3':'1e01010e01011e', '4':'02060a121f0202',
  '5':'1f10101e01011e', '6':'0608101e11110e', '7':'1f010204080808',
  '8':'0e11110e11110e', '9':'0e11110f01020c',
  A:'0e11111f111111', B:'1e11111e11111e', C:'0f10101010100f',
  D:'1e11111111111e', E:'1f10101e10101f', F:'1f10101e101010',
  G:'0f10101311110f', H:'1111111f111111', I:'0e04040404040e',
  J:'0702020212120c', K:'11121418141211', L:'1010101010101f',
  M:'111b1515111111', N:'11191513111111', O:'0e11111111110e',
  P:'1e11111e101010', Q:'0e11111115120d', R:'1e11111e141211',
  S:'0f10100e01011e', T:'1f040404040404', U:'1111111111110e',
  V:'11111111110a04', W:'1111111515150a', X:'11110a040a1111',
  Y:'11110a04040404', Z:'1f01020408101f',
  a:'00000e010f110f', b:'1010161911111e', c:'00000f1010100f',
  d:'01010d1311110f', e:'00000e111f100e', f:'0609081c080808',
  g:'00000f110f010e', h:'10101e11111111', i:'04000c0404040e',
  j:'0200020202120c', k:'10101214181412', l:'0c04040404040e',
  m:'00001a15151515', n:'00001619111111', o:'00000e1111110e',
  p:'00001e111e1010', q:'00000f110f0101', r:'00001619101010',
  s:'00000f100e011e', t:'08081e08080906', u:'0000111111130d',
  v:'00001111110a04', w:'0000111115150a', x:'0000110a040a11',
  y:'000011110f010e', z:'00001f0204081f',
  Б:'1f10101e11111e', Г:'1f101010101010', Д:'07090909091f11',
  Ё:'0a001f101e101f', Ж:'1515150e151515', З:'1e01010e01011e',
  И:'11111315191111', Й:'0a041113151911', Л:'07090909090911',
  П:'1f111111111111', У:'1111110f01010e', Ф:'040e1515150e04',
  Ц:'12121212121f01', Ч:'1111110f010101', Ш:'1515151515151f',
  Щ:'15151515151f01', Ъ:'1818080e09090e', Ы:'1111111d15151d',
  Ь:'1010101e11111e', Э:'1e01010f01011e', Ю:'1215151d151512',
  Я:'0f11110f050911', б:'030c100e11110e', в:'00001e111e111e',
  г:'00001f10101010', д:'0000060a0a1f11', ё:'0a000e111f100e',
  ж:'000015150e1515', з:'00001e0106011e', и:'00001113151911',
  й:'0a041113151911', к:'000011121c1211', л:'00000709090911',
  м:'0000111b151111', н:'000011111f1111', п:'00001f11111111',
  т:'00001f04040404', ф:'04040e15150e04', ц:'00001212121f01',
  ч:'000011110f0101', ш:'0000151515151f', щ:'00001515151f01',
  ъ:'000018080e090e', ы:'000011111d151d', ь:'000010101e111e',
  э:'00001e0107011e', ю:'000012151d1512', я:'00000f110f0911',
  '.':'00000000000c0c', ',':'00000000000c08', '!':'04040404040004',
  '?':'0e110102040004', ':':'000c0c000c0c00', ';':'000c0c000c0c08',
  '-':'0000001f000000', '+':'0004041f040400', '=':'00001f001f0000',
  '#':'0a0a1f0a1f0a0a', '*':'000a040e040a00', '/':'01010204081010',
  '(':'02040808080402', ')':'08040202020408', '_':'0000000000001f',
  '%':'19190204081313', '@':'0e11151716100e', '"':'0a0a0000000000',
  "'":'04040000000000', '<':'01020408040201', '>':'10080402040810',
  '[':'0e08080808080e', ']':'0e02020202020e', '&':'0c120c0815120d'
};
for (const [letter, alias] of Object.entries({
  А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X',
  а:'a',е:'e',о:'o',р:'p',с:'c',у:'y',х:'x','—':'-','–':'-','«':'<','»':'>'
})) font[letter] = font[alias];

const pixels = new Uint8Array(84*48);
function block(x,y,w=1,h=1,color=1) {
  for (let row=Math.max(0,y); row<Math.min(48,y+h); row++) {
    pixels.fill(color, row*84+Math.max(0,x), row*84+Math.min(84,x+w));
  }
}
function write(value,x,y,bold=false,color=1) {
  for (const letter of String(value)) {
    const glyph = font[letter] || font['?'];
    for (let row=0; row<7; row++) {
      const bits = parseInt(glyph.slice(2*row, 2*row+2),16);
      for (let j=0; j<5; j++) {
        if (bits & (16>>j)) block(x+j,y+row,bold ? 2 : 1,1,color);
      }
    }
    x += bold ? 7 : 6;
  }
}
function center(value,y,bold=false,color=1) {
  const size = value.length * (bold ? 7 : 6) - 1;
  write(value, Math.round((84-size)/2), y, bold, color);
}
function sprite(x,y,rows) {
  rows.forEach((row,i) => {
    for (let j=0; j<row.length; j++) {
      if (row[j]==='#') block(x+j,y+i);
    }
  });
}
function drawStatus() {
  sprite(0,0,['#####','#.#.#','.###.','..#..','..#..','..#..','..#..']);
  for (let i=0; i<4; i++) block(5+3*i, 6-i*2, 2, 1+i*2);
  const now = new Date();
  const pad = n => String(n).padStart(2,'0');
  center(pad(now.getHours())+':'+pad(now.getMinutes()),0);
  block(69,0,14,7);
  block(83,2,1,3);
  block(70,1,12,5,0);
  for (let i=0;i<4;i++) block(71+i*3,2,2,3);
}
function softkey(label) {
  const width = Math.floor((84-label.length*7)/2)-4;
  block(0,43,width,1);
  block(84-width,43,width,1);
  center(label,40,true);
}
function snakeWelcome() {
  drawStatus();
  sprite(4,11,[
    '....................................#########',
    '..................................#############',
    '.................................###############',
    '................................#######...#######',
    '...........#########...........########...#######',
    '.........#############.........########...#######',
    '........###############.......###################',
    '.......#################......###################',
    '......########...#######......#################...####...##',
    '......#######.....#######.....#########...........#######',
    '......######......#######.....#################.......##.##',
    '......######......#######.....################',
    '#.....######......#######.....##############',
    '##....######......#######.....#######',
    '###...######......#######.....#######',
    '.###########......#######.....#######',
    '.##########........#######...#######',
    '..########.........#################',
    '....####............###############',
    '.....................#############',
    '.......................#########'
  ]);
  sprite(64,14,[
    '........###',
    '.......###',
    '....#..##',
    '.....##',
    '..####.####',
    '.###########',
    '###..########',
    '##..#########',
    '##.##########',
    '#############',
    '#############',
    '.###########',
    '.###########',
    '..#########',
    '...###.###'
  ]);
  softkey('Играть');
}

// Application state and display
const canvas = $('#lcd');
const ctx = canvas.getContext('2d');
const phone = $('#handset');
const display = $('.display');
const guide = $('#guide');
const message = $('#message');
const slider = $('#tempo');
let mode = 'snake';
let powered = true;
let sound = true;

function paint() {
  pixels.fill(0);
  let caption = 'Телефон выключен';
  if (powered) {
    if (mode === 'snake') caption = drawGame();
    if (mode === 'sms') caption = drawMessage();
    if (mode === 'music') caption = drawMusic();
  }
  const steering = powered && mode === 'snake' && ['running','paused'].includes(game.phase);
  phone.classList.toggle('steering',steering);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = '#1c3019';
  for (let i=0; i<pixels.length; i++) {
    if (pixels[i]) ctx.fillRect(i%84*8, Math.floor(i/84)*8, 7.7, 7.7);
  }
  if (canvas.getAttribute('aria-label') !== caption) canvas.setAttribute('aria-label',caption);
}

// Synthesizer: the analyser listens to the ringtone before the mute switch.
let audio, master, analyser, bins, audioFailed = false;
function enableAudio() {
  try {
    if (!audio) {
      const Context = window.AudioContext || window.webkitAudioContext;
      audio = new Context();
      master = audio.createGain();
      master.gain.value = sound ? 1 : 0;
      master.connect(audio.destination);
      analyser = audio.createAnalyser();
      analyser.fftSize = 2048;
      analyser.smoothingTimeConstant = .55;
      analyser.connect(master);
      bins = new Uint8Array(analyser.frequencyBinCount);
    }
    if (audio.state === 'suspended') audio.resume().catch(audioError);
  } catch {
    audioError();
  }
}
function audioError() {
  audioFailed = true;
  $('#audio-info').textContent = 'Браузер не поддерживает воспроизведение звука.';
}
function tone(hz, seconds, volume, delay=0, melody=false) {
  if (!audio || !master || (!sound && !melody)) return;
  const osc = audio.createOscillator();
  const voice = audio.createGain();
  const start = audio.currentTime + delay;
  osc.type = melody ? 'square' : 'sine';
  osc.frequency.value = hz;
  voice.gain.setValueAtTime(0,start);
  voice.gain.linearRampToValueAtTime(volume,start+.005);
  voice.gain.setValueAtTime(volume*.8,start+seconds*.85);
  voice.gain.exponentialRampToValueAtTime(.00001,start+seconds);
  osc.connect(voice);
  voice.connect(melody ? analyser : master);
  osc.start(start);
  osc.stop(start+seconds+.01);
  return osc;
}
$('#sound').addEventListener('click', () => {
  sound = !sound;
  $('#sound').setAttribute('aria-pressed',String(sound));
  if (sound) enableAudio();
  if (master) master.gain.setTargetAtTime(sound ? 1 : 0,audio.currentTime,.008);
  if (sound && !music.playing) tone(880,.085,.075);
  if (!audioFailed) $('#audio-info').textContent = sound ? '' : 'Звук выключен';
});

// Snake
const directions = {2:[0,-1], 4:[-1,0], 6:[1,0], 8:[0,1]};
const columns = 27, rows = 12;
const game = { phase:'welcome', best:0, score:0, timer:null };
try {
  game.best = Number(localStorage.getItem('3310-record')) || 0;
} catch { /* Storage can be disabled for local documents. */ }
$('#best').textContent = game.best;

function startGame(key='6') {
  clearTimeout(game.timer);
  const [dx,dy] = directions[key];
  const x = dx < 0 ? 17 : 9;
  game.body = Array.from({length:5}, (_,i) => [x-dx*i,6-dy*i]);
  game.food = [dx<0 ? 7 : 19, 6];
  game.direction = directions[key];
  game.turns = [];
  game.score = 0;
  game.phase = 'running';
  tone(657,.07,.07);
  tone(880,.10,.08,.08);
  advanceAfter(390);
}
function advanceAfter(delay) {
  game.timer = setTimeout(() => {
    step();
    paint();
    if (game.phase === 'running') advanceAfter(Math.max(88, 225-game.score*6));
  },delay);
}
function pauseGame() {
  clearTimeout(game.timer);
  if (game.phase === 'running') game.phase = 'paused';
}
function step() {
  if (game.turns.length) game.direction = game.turns.shift();
  const x = game.body[0][0]+game.direction[0];
  const y = game.body[0][1]+game.direction[1];
  const eating = x === game.food[0] && y === game.food[1];
  const collision = game.body.some(([a,b],i) =>
    (eating || i < game.body.length-1) && a === x && b === y);
  if (x<0 || y<0 || x>=columns || y>=rows || collision) {
    game.phase = 'over';
    tone(392,.11,.08);
    tone(293,.12,.08,.12);
    tone(196,.22,.07,.25);
    return;
  }
  game.body.unshift([x,y]);
  if (!eating) {
    game.body.pop();
    return;
  }
  game.score++;
  tone(1047,.055,.09);
  tone(1318,.09,.07,.065);
  if (game.score > game.best) {
    game.best = game.score;
    $('#best').textContent = game.best;
    try { localStorage.setItem('3310-record',String(game.best)); } catch {}
  }
  const occupied = new Set(game.body.map(([a,b]) => a+columns*b));
  const free = [];
  for (let i=0; i<columns*rows; i++) if (!occupied.has(i)) free.push(i);
  if (!free.length) {
    game.phase = 'won';
    return;
  }
  const cell = free[Math.floor(Math.random()*free.length)];
  game.food = [cell%columns,Math.floor(cell/columns)];
}
function controlGame(key) {
  if (key === 'c') {
    pauseGame();
    game.phase = 'welcome';
    return;
  }
  if (key === 'reset') return startGame();
  if (key === 'navi' || key === '5') {
    if (game.phase === 'running') return pauseGame();
    if (game.phase !== 'paused') return startGame();
    game.phase = 'running';
    return advanceAfter(220);
  }
  if (!directions[key]) return;
  if (game.phase === 'welcome') return startGame(key);
  if (game.phase === 'paused') controlGame('navi');
  if (game.phase !== 'running') return;
  const [dx,dy] = game.turns.at(-1) || game.direction;
  const next = directions[key];
  if (game.turns.length < 2 && dx*next[0]+dy*next[1] === 0) game.turns.push(next);
}
function drawGame() {
  if (game.phase === 'welcome') {
    snakeWelcome();
    return 'Змейка. Играть';
  }
  sprite(0,0,['....##','...##.','.##.##','#######','#######','.#####.','..#.#..']);
  write(String(game.score).padStart(3,'0'),10,0,true);
  sprite(53,0,['.#####.','#.###.#','#######','..###..','...#...','..###..','.#####.']);
  write(String(game.best).padStart(3,'0'),63,0,true);
  if (game.phase === 'over' || game.phase === 'won') {
    block(0,9,84,1);
    center(game.phase === 'won' ? 'Победа!' : 'Конец игры',15,true);
    center('Счёт: '+game.score,26);
    softkey('Заново');
    return 'Игра завершена. Счёт '+game.score+'. Заново';
  }
  block(0,9,84,1);
  block(0,47,84,1);
  block(0,10,1,37);
  block(83,10,1,37);
  game.body.forEach(([x,y],i) => {
    const sx = 2+x*3, sy = 11+y*3;
    block(sx,sy,3,3);
    if (i) block(sx+1,sy+1,1,1,0);
  });
  const [fx,fy] = game.food;
  sprite(fx*3+1,fy*3+10,['...#.','.##..','#####','.###.','..#..']);
  if (game.phase === 'paused') {
    block(9,16,66,25);
    block(10,17,64,23,0);
    center('Пауза',20,true);
    center('Продолжить',30);
  }
  return 'Счёт '+game.score+(game.phase === 'paused' ? '. Пауза' : '. Идёт игра');
}

// SMS. The textarea is also the source of truth for the LCD and the multi-tap keypad.
const alphabets = [
  ['', '.,!?-:1', 'абвг2', 'деёжз3', 'ийкл4', 'мноп5', 'рсту6', 'фхцч7', 'шщъы8', 'ьэюя9'],
  ['', '.,!?-:1', 'abc2', 'def3', 'ghi4', 'jkl5', 'mno6', 'pqrs7', 'tuv8', 'wxyz9']
];
const sms = { language:0, caps:'auto', tap:null, preview:false, top:0 };
let copyTimer;

function updateLettering() {
  const russian = mode === 'sms' && sms.language === 0;
  for (let i=2;i<=9;i++) {
    const node = phone.querySelector(`[data-key="${i}"] text:nth-of-type(2)`);
    node.textContent = alphabets[russian ? 0 : 1][i].slice(0,-1);
    node.setAttribute('font-size', russian ? (i===3 ? 10.5 : 12.5) : 14.5);
    node.closest('[data-key]').setAttribute('aria-label',i+' '+node.textContent);
  }
}
function edited() {
  sms.preview = false;
  sms.tap = null;
  const length = message.value.length;
  $('#counter').textContent = length+' / 160';
  $('#clear').disabled = !length;
  $('#copy').disabled = !length;
  clearTimeout(copyTimer);
  $('#copy').textContent = 'Скопировать SMS';
  if (mode === 'sms') paint();
}
function insertText(text, start = message.selectionStart) {
  const end = message.selectionEnd;
  const capacity = 160-message.value.length+end-start;
  if (capacity === 0 && text) return false;
  message.setRangeText(text.slice(0,capacity),start,end,'end');
  edited();
  message.scrollTop = message.scrollHeight;
  return true;
}
function multiTap(key) {
  if (sms.language === 2 || key === '0') return insertText(sms.language === 2 ? key : ' ');
  const letters = alphabets[sms.language][key];
  const now = performance.now();
  const tap = sms.tap;
  const cursor = message.selectionStart;
  const again = tap && tap.key === key && tap.end === cursor && now-tap.time<900;
  const start = again ? cursor-1 : cursor;
  const index = again ? (tap.index+1)%letters.length : 0;
  const auto = sms.caps === 'auto' && /(^|[.!?]\s+)$/.test(message.value.slice(0,start));
  const char = auto || sms.caps === 'upper' ? letters[index].toUpperCase() : letters[index];
  if (insertText(char,start)) sms.tap = {key,index,end:start+1,time:now};
}
function moveCursor(delta) {
  const index = message.selectionStart;
  const glyph = delta<0 ? Array.from(message.value.slice(0,index)).at(-1) : Array.from(message.value.slice(index))[0];
  return index+delta*(glyph?.length || 0);
}
function controlSms(key) {
  const delta = ({2:-1,4:-1,6:1,8:1,left:-1,right:1})[key];
  if (sms.preview) {
    if (delta) sms.top = Math.min(Math.max(0,messageLines().length-3),Math.max(0,sms.top+delta));
    if (key === 'c' || key === 'navi') sms.preview = false;
    return;
  }
  if (/^[0-9]$/.test(key)) return multiTap(key);
  sms.tap = null;
  if (key === 'navi') {
    if (!message.value) {
      message.focus();
      return;
    }
    sms.top = 0;
    sms.preview = true;
  } else if (key === 'left' || key === 'right') {
    const cursor = moveCursor(delta);
    message.setSelectionRange(cursor,cursor);
  } else if (key === 'c') {
    const selected = message.selectionStart !== message.selectionEnd;
    insertText('',selected ? message.selectionStart : moveCursor(-1));
  } else if (key === '*') {
    sms.language = (sms.language+1)%3;
    updateLettering();
  } else if (key === '#') {
    sms.caps = sms.caps === 'auto' ? 'upper' : sms.caps === 'upper' ? 'lower' : 'auto';
  }
}
function messageLines() {
  const lines = [''];
  for (const char of message.value) {
    if (char === '\n') lines.push('');
    else {
      if (lines.at(-1).length === 13) lines.push('');
      lines[lines.length-1] += char.length === 1 ? char : '?';
    }
  }
  return lines;
}
function drawMessage() {
  const text = message.value;
  const pos = message.selectionStart;
  const lines = messageLines();
  const before = Array.from(text.slice(0,pos)).join('').split('\n');
  const count = Array.from(before.pop()).length;
  const cursorY = before.reduce((sum,s) => sum + Math.max(1,Math.ceil(Array.from(s).length/13)),0) +
    Math.floor(Math.max(0,count-1)/13);
  const cursorX = count ? 1+(count-1)%13 : 0;
  const top = sms.preview ? sms.top : Math.max(0,cursorY-2);
  const alphabet = [['Абв','АБВ','абв'],['Abc','ABC','abc'],['123','123','123']][sms.language];
  const indicator = sms.preview ? 'SMS' : alphabet[['auto','upper','lower'].indexOf(sms.caps)];
  write(indicator,0,0);
  sprite(36,0,['###########','##.......##','#.##...##.#','#...###...#','#.........#','#.........#','###########']);
  const remaining = String(160-text.length);
  write(remaining,85-remaining.length*6,0);
  block(0,8,84,1);
  lines.slice(top,top+3).forEach((line,i) => write(line,1,11+i*9));
  if (top) sprite(79,11,['..#..','.###.','#####']);
  if (top+3<lines.length) sprite(79,33,['#####','.###.','..#..']);
  if (!sms.preview) {
    const x = cursorX*6, y = 11+(cursorY-top)*9;
    if (sms.tap && performance.now()-sms.tap.time<900) block(x-5,y+7,5,1);
    else if (Math.floor(performance.now()/550)%2 === 0) block(x,y,1,7);
  }
  softkey(sms.preview ? 'Изменить' : text ? 'Готово' : 'Написать');
  return 'SMS. '+text+'. Осталось символов: '+remaining;
}

message.addEventListener('input',edited);
message.addEventListener('focus', () => {
  sms.preview = false;
  sms.tap = null;
  if (!powered) power(true);
  paint();
});
for (const name of ['click','keyup','select']) message.addEventListener(name, () => {
  if (mode === 'sms') paint();
});
$('#clear').addEventListener('click', () => {
  message.value = '';
  edited();
});
$('#copy').addEventListener('click', async () => {
  let ok = false;
  try {
    await navigator.clipboard.writeText(message.value);
    ok = true;
  } catch {
    message.focus();
    message.select();
    try { ok = document.execCommand('copy'); } catch {}
  }
  $('#copy').textContent = ok ? 'Скопировано!' : 'Выделено для копирования';
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => { $('#copy').textContent = 'Скопировать SMS'; },2000);
});

// Nokia Tune, from the phrase in Gran Vals. Durations are in eighth notes.
const tune = [
  [659.26,1], [587.33,1], [369.99,2], [415.3,2],
  [554.37,1], [493.88,1], [293.66,2], [329.63,2],
  [493.88,1], [440,1], [277.18,2], [329.63,2], [440,4], [0,2]
];
const duration = tune.reduce((sum,n) => sum+n[1],0);
const music = {
  playing:false, repeat:true, position:0, frame:0, voice:null, note:-1,
  tempo:140, time:0, levels:Array(21).fill(0)
};
function stopNote() {
  if (music.voice) {
    music.voice.stop();
    music.voice = null;
  }
  music.note = -1;
}
function pauseMusic(reset=false) {
  cancelAnimationFrame(music.frame);
  stopNote();
  music.playing = false;
  if (reset) {
    music.position = 0;
    music.levels.fill(0);
  }
  $('#play').textContent = music.position ? 'Продолжить' : 'Слушать';
}
function musicTick() {
  const now = performance.now();
  const unit = 30000/music.tempo;
  music.position += (now-music.time)/unit;
  music.time = now;
  if (music.position >= duration) {
    if (!music.repeat) {
      pauseMusic(true);
      paint();
      return;
    }
    music.position %= duration;
  }
  let end = 0;
  const index = tune.findIndex(([,length]) => {
    end += length;
    return end > music.position;
  });
  const [frequency] = tune[index];
  if (index !== music.note) {
    stopNote();
    music.note = index;
    const seconds = Math.max(.025,(end-music.position)*unit*.00092);
    if (frequency) music.voice = tone(frequency,seconds,.075,0,true);
  }
  if (analyser) analyser.getByteFrequencyData(bins);
  music.levels.forEach((previous,i) => {
    let magnitude = 0;
    // Logarithmic frequency bands from 180 Hz up through the upper harmonics.
    const from = 180*Math.pow(1.2,i);
    if (analyser && !audioFailed) {
      const scale = analyser.fftSize/audio.sampleRate;
      for (let j=Math.round(from*scale);j<Math.round(from*1.2*scale);j++) {
        magnitude = Math.max(magnitude,bins[j] || 0);
      }
    } else if (frequency) {
      magnitude = 225*Math.max(0,1-Math.abs(Math.log(frequency/from))) + 24*Math.sin(i+music.position*5);
    }
    music.levels[i] = Math.max(0,previous-.6,magnitude/255*10);
  });
  paint();
  music.frame = requestAnimationFrame(musicTick);
}
function playMusic() {
  enableAudio();
  music.playing = true;
  music.time = performance.now();
  $('#play').textContent = 'Пауза';
  musicTick();
}
function setTempo(value) {
  slider.value = Math.max(60,Math.min(220,value));
  music.tempo = Number(slider.value);
  $('#bpm').textContent = music.tempo+' BPM';
  if (music.playing) stopNote();
}
function controlMusic(key) {
  if (key === 'navi' || key === '5') {
    if (music.playing) pauseMusic();
    else playMusic();
  } else if (key === 'c' || key === 'reset') {
    const restart = key === 'reset' && music.playing;
    pauseMusic(true);
    if (restart) playMusic();
  } else if (key === '#') {
    music.repeat = !music.repeat;
    $('#repeat').setAttribute('aria-pressed',String(music.repeat));
  } else if (directions[key]) {
    setTempo(music.tempo+(['2','6'].includes(key) ? 5 : -5));
  }
}
function drawMusic() {
  center('Nokia Tune',0);
  const note = ['..###','..#.#','..#..','..#..','###..','###..','.#...'];
  sprite(0,0,note);
  sprite(79,0,note);
  const idle = [2,3,5,4,7,9,6,4,3,4,7,6,8,5,3,2,6,4,5,3,2];
  music.levels.forEach((value,i) => {
    const h = music.playing || music.position ? Math.max(1,Math.round(value)) : idle[i];
    for (let j=0;j<h;j++) block(i*4,30-j*2,3,1);
  });
  block(0,35,84,1);
  block(Math.round(music.position/duration*81),34,3,3);
  const action = music.playing ? 'Пауза' : music.position ? 'Продолжить' : 'Слушать';
  softkey(action);
  return 'Nokia Tune. '+action;
}
slider.addEventListener('input', () => setTempo(Number(slider.value)));
$('#repeat').addEventListener('click', () => controlMusic('#'));

// Shared controls
function chooseColor(i) {
  phone.innerHTML = handset(colors[i][1]);
  updateLettering();
  $$('#swatches button').forEach((node,index) => node.setAttribute('aria-pressed',String(index === i)));
}
colors.forEach(([name,hex],i) => {
  const button = document.createElement('button');
  button.title = name;
  button.setAttribute('aria-label',name);
  button.style.setProperty('--color',hex);
  button.addEventListener('click', () => chooseColor(i));
  $('#swatches').append(button);
});

function suspend() {
  pauseGame();
  if (music.playing) pauseMusic();
  sms.tap = null;
  paint();
}
function power(on) {
  powered = on;
  display.classList.toggle('off',!powered);
  if (!powered) suspend();
  else paint();
}
function selectApp(name) {
  if (mode !== name) suspend();
  mode = name;
  $$('[data-app]').forEach(node => {
    const current = node.dataset.app === name;
    node.setAttribute('aria-pressed',String(current));
    $('#'+node.dataset.app+'-panel').hidden = !current;
  });
  power(true);
  updateLettering();
}
$$('[data-app]').forEach(node => node.addEventListener('click', () => selectApp(node.dataset.app)));
$('#help').addEventListener('click', () => {
  suspend();
  guide.showModal();
});
guide.addEventListener('click', event => {
  if (event.target !== guide) return;
  const r = guide.getBoundingClientRect();
  if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) guide.close();
});

function press(key) {
  if (sound) enableAudio();
  if (key === 'power') {
    power(!powered);
    tone(powered ? 960 : 380,.12,.08);
    return;
  }
  if (!powered) power(true);
  const flash = key === 'up' ? 'down' : key;
  $$('[data-key="'+flash+'"]').forEach(node => {
    node.classList.add('pressed');
    setTimeout(() => node.classList.remove('pressed'),130);
  });
  if (key === 'up') key = mode === 'sms' ? 'left' : '2';
  if (key === 'down') key = mode === 'sms' ? 'right' : '8';
  if (mode === 'snake') controlGame(key);
  if (mode === 'sms') {
    tone(670+(Number(key)||0)*31,.055,.05);
    controlSms(key);
  }
  if (mode === 'music') controlMusic(key);
  paint();
}
$('#app').addEventListener('click', event => {
  const node = event.target.closest('[data-key]');
  if (node) press(node.dataset.key);
});

let startPoint;
display.addEventListener('pointerdown', event => {
  display.setPointerCapture(event.pointerId);
  startPoint = [event.clientX,event.clientY];
});
display.addEventListener('pointercancel', () => { startPoint = null; });
display.addEventListener('pointerup', event => {
  if (!startPoint) return;
  const dx = event.clientX-startPoint[0], dy = event.clientY-startPoint[1];
  startPoint = null;
  if (Math.max(Math.abs(dx),Math.abs(dy)) < 12) return press('navi');
  const horizontal = Math.abs(dx)>Math.abs(dy);
  if (mode === 'sms') press((horizontal ? dx : dy)<0 ? 'up' : 'down');
  else press(horizontal ? (dx<0 ? '4' : '6') : (dy<0 ? '2' : '8'));
});

const arrowKeys = {ArrowUp:'2',ArrowDown:'8',ArrowLeft:'4',ArrowRight:'6'};
const gameKeys = {w:'2',s:'8',a:'4',d:'6','ц':'2','ы':'8','ф':'4','в':'6'};
let usingTab = false;
document.addEventListener('pointerdown', () => { usingTab = false; });
document.addEventListener('keydown', event => {
  const key = event.key, lower = key.toLowerCase();
  if (key === 'Tab') usingTab = true;
  if (guide.open || event.metaKey || event.ctrlKey || event.altKey || event.isComposing) return;
  if (event.target === message) {
    if (key === 'Escape') message.blur();
    return;
  }
  if (event.target === slider && (arrowKeys[key] || ['Home','End','PageUp','PageDown'].includes(key))) return;
  if (usingTab && (key === 'Enter' || key === ' ')) {
    if (event.target.closest('button')) return;
    if (event.target.matches('.key')) {
      event.preventDefault();
      press(event.target.dataset.key);
      return;
    }
  }
  let action;
  if (key === 'Escape' || key === 'Backspace') action = 'c';
  else if (key === 'Enter') action = 'navi';
  else if (mode === 'sms') {
    if (arrowKeys[key]) action = ['ArrowUp','ArrowLeft'].includes(key) ? 'up' : 'down';
    else if (key.length === 1) {
      event.preventDefault();
      if (!powered) power(true);
      insertText(key);
      return;
    }
  } else if (key === ' ') action = 'navi';
  else if (lower === 'r' || lower === 'к') action = 'reset';
  else if (arrowKeys[key]) action = arrowKeys[key];
  else if (gameKeys[lower]) action = gameKeys[lower];
  else if (/^[0-9#*]$/.test(key)) action = key;
  if (!action) return;
  event.preventDefault();
  if (event.repeat && ['navi','5','reset'].includes(action)) return;
  press(action);
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend();
});
window.addEventListener('blur', () => {
  if (game.phase === 'running') {
    pauseGame();
    paint();
  }
});
setInterval(() => {
  if (powered && mode === 'sms' && !sms.preview) paint();
},275);
setInterval(() => {
  if (powered && mode === 'snake' && game.phase === 'welcome') paint();
},1000);

chooseColor(0);
paint();
