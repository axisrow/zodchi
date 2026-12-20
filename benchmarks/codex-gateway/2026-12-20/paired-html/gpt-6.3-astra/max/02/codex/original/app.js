"use strict";

const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const pad = (n, width = 2) => String(n).padStart(width, "0");

function readSetting(key, fallback) {
  try { return localStorage.getItem("3310." + key) ?? fallback; }
  catch { return fallback; }
}

function saveSetting(key, value) {
  try { localStorage.setItem("3310." + key, value); }
  catch { /* The phone also works when storage is disabled. */ }
}

const layouts = {
  ru: [" ", ".,?!1", "абвг2", "деёжз3", "ийкл4", "мноп5", "рсту6", "фхцч7", "шщъы8", "ьэюя9"],
  en: [" ", ".,?!1", "abc2", "def3", "ghi4", "jkl5", "mno6", "pqrs7", "tuv8", "wxyz9"]
};
const alphabets = {ru: "АБВ", en: "ABC", numbers: "123"};
const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

// The three columns have different profiles. Each cap sits above its own socket.
function makeHardware() {
  $("#earpiece").innerHTML = [24, 34, 39, 38, 31, 21].map((w, index) => {
    const y = 31 + index * 8.5;
    return `<rect x="${179 - w/2}" y="${y}" width="${w+2}" height="6.5" rx="3.2" fill="url(#port)"/>
      <rect x="${180 - w/2}" y="${y+.65}" width="${w}" height="4.3" rx="2.1" fill="#060b17"/>
      <path d="M${183 - w/2} ${y+3.3}h${w-6}" stroke="#62646c" stroke-dasharray="1 1.8" opacity=".58"/>`;
  }).join("");

  function key(id, label, x, y, angle, d, legend) {
    return `<g transform="translate(${x} ${y}) rotate(${angle})">
      <g class="key" role="button" aria-label="${label}" tabindex="0" data-key="${id}">
        <path d="${d}" transform="translate(0 5)" fill="#080b13" stroke="url(#port)" stroke-width="10"/>
        <path d="${d}" transform="translate(0 4)" fill="#0a0c13" stroke="#080b14" stroke-width="6.5"/>
        <path d="${d}" transform="translate(0 5)" fill="url(#keySide)" stroke="url(#keySide)" stroke-width="1.5"/>
        <g class="cap">
          <path d="${d}" fill="url(#keyRim)" stroke="url(#keyRim)" stroke-width="2.3" transform="translate(0 1.6)"/>
          <path class="surface" d="${d}" fill="url(#keyTop)" stroke="url(#keyLight)" stroke-width="1.7"/>
          <g class="legend" fill="#161925" text-anchor="middle">${legend}</g>
        </g>
      </g>
    </g>`;
  }

  let buttons = key("ok", "Выбрать", 180, 403, 0,
    "M-57 -6 Q-55 -24 0 -25 Q55 -24 57 -6 Q59 9 44 17 Q32 24 0 24 Q-32 24 -44 17 Q-59 9 -57 -6Z",
    `<rect x="-32" y="-3" width="64" height="9.5" rx="4" fill="#ffffffbc"/>
     <rect x="-32" y="-4" width="64" height="9" rx="4" fill="#182249"/>
     <rect x="-31" y="-2.5" width="62" height="7.5" rx="3.5" fill="#2b4d9e"/>
     <rect x="-29" y="-1.5" width="58" height="2" rx="1" fill="#638ae1"/>`);
  buttons += key("c", "C — стереть или выйти", 82, 420, 42,
    "M-42 -2 C-42 -23 -27 -23 -8 -21 Q21 -19 40 -9 Q51 -1 39 9 Q30 18 2 21 C-24 23 -42 14 -42 -2Z",
    '<text transform="rotate(-42)" y="10" font-size="29" font-weight="bold">C</text>');
  buttons += key("prev", "Вниз", 259, 436, -42,
    "M-20 -6 Q-18 -14 15 -18 Q24 0 16 21 Q-4 22 -17 12 Q-24 5 -20 -6Z",
    '<path transform="rotate(42)" d="M-9 -4H9L0 6Z"/>');
  buttons += key("next", "Вверх", 295, 403, -42,
    "M-20 -19 Q21 -27 21 -3 Q22 14 -19 21 Q-12 0 -20 -19Z",
    '<path transform="rotate(42)" d="M-8 5H10L1 -5Z"/>');

  const shapes = [
    "M-39 -2 C-39 -20 -26 -24 -8 -22 L24 -18 Q39 -16 39 -1 Q40 17 20 21 C-9 26 -39 17 -39 -2Z",
    "M-40 0 Q-40 -20 -23 -21 Q0 -23 23 -21 Q40 -20 40 0 Q40 19 23 21 Q0 24 -23 21 Q-40 19 -40 0Z",
    "M39 -2 C39 -20 26 -24 8 -22 L-24 -18 Q-39 -16 -39 -1 Q-40 17 -20 21 C9 26 39 17 39 -2Z"
  ];
  keys.forEach((value, i) => {
    const row = Math.floor(i / 3), col = i % 3;
    const x = 180 + (col - 1) * (92 + row * .7);
    const y = 502 + row * 65 - (col === 1 ? 0 : 11);
    const angle = (1 - col) * (13 - row * 1.4);
    let legend = `<text class="number" x="-17" y="10" font-size="29">${value}</text>`;
    if (value === "0") legend += '<path d="M4 0v6h21V0" fill="none" stroke="#191d25" stroke-width="2.6"/>';
    else if (value === "*") legend = '<path d="M-15 -12v24M-25 -6l20 12m0-12-20 12M9 0h14m-7-7V7" stroke-width="3.5" stroke="#181c25" fill="none"/>';
    else if (value === "#") legend += '<path d="M4 1l10-10L24 1h-5v7H9V1z"/>';
    else {
      legend += `<text class="letters" x="12.5" y="7" font-size="16">${layouts.en[value].slice(0, -1)}</text>`;
    }
    if (value === "5") legend += '<path d="M-5 16h10" stroke="#9d9c9b" stroke-width="3" stroke-linecap="round"/><path d="M-5 15h10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>';
    buttons += key(value, value, x, y, angle, shapes[col], legend);
  });
  $("#keyArt").innerHTML = buttons;
}
makeHardware();

// Five-bit rows for the LCD font. Cyrillic letters share matching Latin shapes.
const font = {
  " ": [], "0": [14,17,17,17,17,17,14], "1": [4,12,4,4,4,4,14],
  "2": [14,17,1,2,4,8,31], "3": [30,1,1,14,1,1,30], "4": [2,6,10,18,31,2,2],
  "5": [31,16,16,30,1,1,30], "6": [6,8,16,30,17,17,14], "7": [31,1,2,4,8,8,8],
  "8": [14,17,17,14,17,17,14], "9": [14,17,17,15,1,2,12],
  A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[14,17,16,16,16,17,14],
  D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
  G:[14,17,16,23,17,17,15], H:[17,17,17,31,17,17,17], I:[14,4,4,4,4,4,14],
  J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17], N:[17,17,25,21,19,17,17], O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,21,10], X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
  Б:[31,16,16,30,17,17,30], Г:[31,16,16,16,16,16,16], Д:[6,10,10,10,10,31,17],
  Ё:[10,0,31,16,30,16,31], Ж:[21,21,21,14,21,21,21], З:[14,17,1,6,1,17,14],
  И:[17,17,19,21,25,17,17], Й:[10,4,17,19,21,25,17], Л:[7,9,9,9,9,9,17],
  П:[31,17,17,17,17,17,17], У:[17,17,17,15,1,1,14], Ф:[4,14,21,21,21,14,4],
  Ц:[18,18,18,18,18,31,1], Ч:[17,17,17,15,1,1,1], Ш:[21,21,21,21,21,21,31],
  Щ:[21,21,21,21,21,31,1], Ъ:[24,8,8,14,9,9,14], Ы:[17,17,17,29,21,21,29],
  Ь:[16,16,16,30,17,17,30], Э:[14,17,1,7,1,17,14], Ю:[18,21,21,29,21,21,18],
  Я:[15,17,17,15,5,9,17],
  a:[0,0,14,1,15,17,15], b:[16,16,30,17,17,17,30], c:[0,0,14,17,16,17,14],
  d:[1,1,15,17,17,17,15], e:[0,0,14,17,31,16,14], f:[6,9,8,28,8,8,8],
  g:[0,0,15,17,15,1,14], h:[16,16,30,17,17,17,17], i:[4,0,12,4,4,4,14],
  j:[2,0,6,2,2,18,12], k:[16,16,18,20,24,20,18], l:[12,4,4,4,4,4,14],
  m:[0,0,26,21,21,21,21], n:[0,0,30,17,17,17,17], o:[0,0,14,17,17,17,14],
  p:[0,0,30,17,30,16,16], q:[0,0,15,17,15,1,1], r:[0,0,22,25,16,16,16],
  s:[0,0,15,16,14,1,30], t:[8,8,28,8,8,9,6], u:[0,0,17,17,17,19,13],
  v:[0,0,17,17,17,10,4], w:[0,0,17,17,21,21,10], x:[0,0,17,10,4,10,17],
  y:[0,0,17,17,15,1,14], z:[0,0,31,2,4,8,31],
  б:[3,12,16,30,17,17,14], в:[0,0,30,17,30,17,30], г:[0,0,31,16,16,16,16],
  д:[0,0,6,10,10,31,17], ё:[10,0,14,17,31,16,14], ж:[0,0,21,21,14,21,21],
  з:[0,0,30,1,14,1,30], и:[0,0,17,19,21,25,17], й:[10,4,17,19,21,25,17],
  к:[0,0,17,18,28,18,17], л:[0,0,7,9,9,9,17], м:[0,0,17,27,21,17,17],
  н:[0,0,17,17,31,17,17], п:[0,0,31,17,17,17,17], р:[0,0,30,17,17,30,16],
  т:[0,0,31,4,4,4,4], ф:[4,4,14,21,21,14,4], ц:[0,0,18,18,18,31,1],
  ч:[0,0,17,17,15,1,1], ш:[0,0,21,21,21,21,31], щ:[0,0,21,21,21,31,1],
  ъ:[0,0,24,8,14,9,14], ы:[0,0,17,17,29,21,29], ь:[0,0,16,16,30,17,30],
  э:[0,0,14,17,7,17,14], ю:[0,0,18,21,29,21,18], я:[0,0,15,17,15,9,17],
  ".":[0,0,0,0,0,6,6], ",":[0,0,0,0,6,6,4], ":":[0,4,4,0,4,4,0],
  "!":[4,4,4,4,4,0,4], "?":[14,17,1,2,4,0,4], "-":[0,0,0,31,0,0,0],
  "+":[0,4,4,31,4,4,0], "/":[0,1,2,4,8,16,0], "*":[0,21,14,31,14,21,0],
  "#":[10,10,31,10,31,10,10], "@":[14,17,23,21,23,16,14], "_":[0,0,0,0,0,0,31],
  "(":[2,4,8,8,8,4,2], ")":[8,4,2,2,2,4,8], '"':[10,10,0,0,0,0,0],
  "'":[4,4,0,0,0,0,0], ";":[0,4,4,0,6,6,4], "=":[0,0,31,0,31,0,0],
  "♥":[0,10,31,31,14,4,0], "☺":[14,17,27,17,21,17,14]
};
for (const [letter, model] of Object.entries({
  А:"A",В:"B",Е:"E",К:"K",М:"M",Н:"H",О:"O",Р:"P",С:"C",Т:"T",Х:"X",
  а:"a",е:"e",о:"o",с:"c",у:"y",х:"x","—":"-","–":"-","❤":"♥","🙂":"☺"
})) font[letter] = font[model];

const lcd = $("#screen");
const ctx = lcd.getContext("2d");
const pixels = new Uint8Array(84 * 48);

function block(x, y, w = 1, h = 1, ink = 1) {
  for (let row = Math.max(y, 0); row < Math.min(y + h, 48); row++) {
    pixels.fill(ink, row * 84 + Math.max(x, 0), row * 84 + Math.min(x + w, 84));
  }
}

function sprite(x, y, lines) {
  lines.forEach((line, dy) => {
    for (let dx = 0; dx < line.length; dx++) {
      if (line[dx] === "#") block(x + dx, y + dy);
    }
  });
}

function lcdText(str, x, y, bold = false, ink = 1) {
  const width = bold ? 2 : 1;
  for (const char of str) {
    (font[char] || font["?"]).forEach((bits, row) => {
      for (let i = 0; i < 5; i++) {
        if (bits & (16 >> i)) block(x+i, y+row, width, 1, ink);
      }
    });
    x += width + 5;
  }
}

function centered(str, y, bold = false) {
  lcdText(str, Math.floor((85 - [...str].length * (bold ? 7 : 6)) / 2), y, bold);
}

let displayedMinute;
function showClock() {
  const now = new Date();
  displayedMinute = Math.floor(now.getTime() / 60000);
  const time = pad(now.getHours()) + ":" + pad(now.getMinutes());
  centered(time, 2);
  sprite(3, 2, [
    "#####........#", ".###.........#", "..#.......#..#", "..#.......#..#",
    "..#....#..#..#", "..#....#..#..#", "..#.#..#..#..#"
  ]);
  sprite(67, 2, [
    "#############.", "#...........#.", "#.##.##.##.###", "#.##.##.##.###",
    "#.##.##.##.###", "#...........#.", "#############."
  ]);
}

function splash() {
  showClock();
  sprite(6, 13, [
    ".....................................##########",
    "...................................#############",
    "..................................###############",
    ".................................##########..####",
    ".................................##########..####",
    "..........##########.............################",
    "........##############...........################",
    ".......################..........###########",
    ".......################..........###############.....#",
    ".......#####......######.........#####################",
    ".......#####.......#####.........#####..########.....#",
    ".......#####.......#####.........#####",
    "......######.......#####.........#####",
    ".....######........#####.........#####",
    "###########........######.......######",
    ".#########..........#################",
    "...######...........#################",
    ".....................###############",
    "......................#############",
    "........................#########"
  ]);
  sprite(65, 16, [
    "......###", ".....###.", "....#....", ".###.###.", "#########",
    "#########", "#########", "#########", ".#######.", ".#######.", "..##.##.."
  ]);
  centered("Змейка", 38, true);
  sprite(6, 39, ["..#", ".##", "###", ".##", "..#"]);
  sprite(75, 39, ["#..", "##.", "###", "##.", "#.."]);
}

function drawScreen() {
  pixels.fill(0);
  if (mode === "snake") drawGame();
  if (mode === "sms") drawMessage();
  if (mode === "ring") drawRingtone();
  ctx.clearRect(0, 0, lcd.width, lcd.height);
  ctx.fillStyle = "#233314";
  for (let i = 0; i < pixels.length; i++) {
    if (pixels[i]) ctx.fillRect((i % 84) * 8, Math.floor(i / 84) * 8, 7.72, 7.72);
  }
}

// Larger, heavier numerals for the two counters beside the phone.
const numerals = [
  [62,99,99,99,99,99,99,99,99,62], [12,28,60,12,12,12,12,12,12,63],
  [62,99,99,3,6,12,24,48,96,127], [62,99,3,3,30,3,3,3,99,62],
  [6,14,30,54,102,102,127,6,6,6], [127,96,96,96,126,3,3,3,99,62],
  [30,48,96,96,126,99,99,99,99,62], [127,3,3,6,6,12,12,24,24,24],
  [62,99,99,99,62,99,99,99,99,62], [62,99,99,99,99,63,3,3,6,60]
];

function showScore(target, value) {
  const digits = pad(value, 4);
  if (target.dataset.number === digits) return;
  target.dataset.number = digits;
  let path = "";
  [...digits].forEach((digit, n) => {
    numerals[digit].forEach((bits, y) => {
      for (let x = 0; x < 7; x++) {
        if (bits & (64 >> x)) path += `M${n * 9 + x} ${y}h1v1h-1z`;
      }
    });
  });
  target.innerHTML = `<svg class="digits" role="img" viewBox="0 0 34 10"><title>${digits}</title><path d="${path}"/></svg>`;
}

function playButton(button, playing, label) {
  const path = playing
    ? "M2 1h4v14H2zm8 0h4v14h-4z"
    : "M2 1h2v1h2v1h2v1h2v1h2v1h2v1h1v2h-1v1h-2v1h-2v1H8v1H6v1H4v1H2z";
  button.firstElementChild.innerHTML = `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="${path}"/></svg>`;
  button.lastElementChild.textContent = label;
}

let mode = "snake";

// Four pixels per cell, with a small margin under the glass on each side.
const cols = 20, rows = 9;
const directions = {up: [0,-1], down: [0,1], left: [-1,0], right: [1,0]};
const numberDirs = {"2":"up", "4":"left", "6":"right", "8":"down"};
const snake = {
  status: "ready", body: [], turns: [], direction: "right", apple: null, score: 0,
  best: clamp(Number.parseInt(readSetting("best", "0"), 10) || 0, 0, 9999),
  timer: null
};

function gameUI() {
  const labels = {
    ready: "Начать игру", running: "Пауза", paused: "Продолжить",
    lost: "Ещё раз", won: "Ещё раз"
  };
  showScore($("#score"), snake.score);
  showScore($("#best"), snake.best);
  playButton($("#game-action"), snake.status === "running", labels[snake.status]);
  drawScreen();
}

function resetGame() {
  clearTimeout(snake.timer);
  snake.status = "ready";
  snake.score = 0;
  snake.turns = [];
  gameUI();
}

function startGame(direction = "right") {
  clearTimeout(snake.timer);
  const [dx, dy] = directions[direction];
  snake.status = "running";
  snake.direction = direction;
  snake.turns = [];
  snake.score = 0;
  snake.body = Array.from({length: 5}, (_, i) => ({x: 8 - i * dx, y: 4 - i * dy}));
  snake.apple = {x: 16, y: 4};
  gameUI();
  snake.timer = setTimeout(advance, 430);
}

function pauseGame() {
  if (snake.status !== "running") return;
  clearTimeout(snake.timer);
  snake.status = "paused";
  gameUI();
}

function gameAction() {
  if (snake.status === "running") {
    pauseGame();
  } else if (snake.status === "paused") {
    snake.status = "running";
    gameUI();
    snake.timer = setTimeout(advance, 240);
  } else {
    startGame();
  }
}

function turn(direction) {
  if (snake.status === "ready") return startGame(direction);
  if (snake.status === "paused") gameAction();
  if (snake.status !== "running" || snake.turns.length >= 2) return;
  const last = snake.turns[snake.turns.length-1] || snake.direction;
  const [dx, dy] = directions[direction];
  const [oldX, oldY] = directions[last];
  if (dx * oldX + dy * oldY === 0) snake.turns.push(direction);
}

function placeApple() {
  const taken = new Set(snake.body.map(p => p.x + p.y * cols));
  const open = [];
  for (let i = 0; i < cols * rows; i++) {
    if (!taken.has(i)) open.push(i);
  }
  if (!open.length) return null;
  const cell = open[Math.floor(Math.random() * open.length)];
  return {x: cell % cols, y: Math.floor(cell / cols)};
}

function advance() {
  if (snake.status !== "running") return;
  snake.direction = snake.turns.shift() || snake.direction;
  const [dx, dy] = directions[snake.direction];
  const head = {
    x: (snake.body[0].x + dx + cols) % cols,
    y: (snake.body[0].y + dy + rows) % rows
  };
  const eating = head.x === snake.apple.x && head.y === snake.apple.y;
  // A non-growing tail vacates its cell on this same tick.
  if (!eating) snake.body.pop();
  if (snake.body.some(p => p.x === head.x && p.y === head.y)) {
    snake.status = "lost";
    beep(196, .27, .12);
    gameUI();
    return;
  }
  snake.body.unshift(head);
  if (eating) {
    snake.score += 10;
    if (snake.score > snake.best) {
      snake.best = snake.score;
      saveSetting("best", snake.best);
    }
    beep(1174.66, .067);
    snake.apple = placeApple();
    if (!snake.apple) snake.status = "won";
    gameUI();
  } else drawScreen();
  if (snake.status === "running") {
    snake.timer = setTimeout(advance, Math.max(80, 219 - snake.score * .48));
  }
}

function drawGame() {
  if (snake.status === "ready") return splash();
  if (snake.status === "lost" || snake.status === "won") {
    centered(snake.status === "won" ? "Победа!" : "Конец игры", 6, true);
    centered("Счёт " + pad(snake.score, 4), 20);
    centered("Ещё раз", 35);
    return;
  }
  sprite(2, 1, ["...##", "..#..", "##.##", "#####", "#####", ".###.", ".#.#."]);
  lcdText(pad(snake.score, 4), 10, 1);
  sprite(50, 1, ["#######", "#.###.#", "#######", "..###..", "...#...", "..###..", ".#####."]);
  lcdText(pad(snake.best, 4), 59, 1);
  block(2, 9, 80);
  for (const [i, p] of snake.body.entries()) {
    const x = 2 + p.x * 4, y = 11 + p.y * 4;
    if (i === 0) {
      block(x, y, 4, 4);
      const [dx, dy] = directions[snake.direction];
      block(x + (dx > 0 ? 2 : 1), y + (dy > 0 ? 2 : 1), 1, 1, 0);
    } else {
      sprite(x, y, [".##.", "####", "####", ".##."]);
    }
  }
  sprite(2 + 4 * snake.apple.x, 10 + 4 * snake.apple.y, ["..#.", "####", "#.##", "####", ".##."]);
  if (snake.status === "paused") {
    block(17, 18, 50, 19, 0);
    block(18, 19, 48, 17);
    block(19, 20, 46, 15, 0);
    centered("Пауза", 24, true);
  }
}

// SMS uses one shared selection for the textarea and the phone's multi-tap input.
const editor = $("#message");
let alphabet = "ru";
let multiTap = null;
let tapTimeout, messageTimeout;
let sent = false;
let cursorOn = true;
const smsHint = "Отправка имитируется на телефоне";

function commitTap() {
  clearTimeout(tapTimeout);
  multiTap = null;
}

function updateMessage() {
  cursorOn = true;
  if (sent) {
    sent = false;
    clearTimeout(messageTimeout);
    $("#sms-feedback").textContent = smsHint;
  }
  $("#counter").textContent = editor.value.length + " / 160";
  $("#send").disabled = !editor.value.trim();
  if (mode === "sms") drawScreen();
}

function setAlphabet(next) {
  commitTap();
  alphabet = next;
  for (const button of $$("[data-alphabet]")) {
    button.setAttribute("aria-pressed", String(button.dataset.alphabet === next));
  }
  updateLegends();
  drawScreen();
}

function updateLegends() {
  for (const label of $$(".hardware .letters")) {
    const key = label.closest("[data-key]");
    const number = key.dataset.key;
    const active = mode === "sms" ? alphabet : "en";
    const letters = active === "numbers" ? "" : layouts[active][number].slice(0, -1);
    label.textContent = letters;
    label.style.fontSize = active === "ru" && number !== "1" ? (letters.length > 4 ? "12px" : "14px") : "";
    key.querySelector(".number").setAttribute("x", letters ? "-17" : "0");
    key.setAttribute("aria-label", number + " " + letters);
  }
}

function typeOnPhone(key) {
  if (key === "#") {
    const choices = Object.keys(alphabets);
    setAlphabet(choices[(choices.indexOf(alphabet) + 1) % choices.length]);
    return;
  }
  const symbols = ".,?!-:()@+*/#♥☺";
  const chars = key === "*" ? symbols : alphabet === "numbers" ? key : layouts[alphabet][key];
  let from = editor.selectionStart, to = editor.selectionEnd, index = 0;
  if (multiTap && multiTap.key === key && from === multiTap.pos + 1 && from === to) {
    from = multiTap.pos;
    index = (multiTap.index + 1) % chars.length;
  }
  commitTap();
  if (editor.value.length - (to - from) >= editor.maxLength) return;
  const capital = !from || /[.!?]\s+$/.test(editor.value.slice(0, from));
  const letter = capital ? chars[index].toUpperCase() : chars[index];
  editor.setRangeText(letter, from, to, "end");
  if (chars.length > 1) {
    multiTap = {key, index, pos: from};
    tapTimeout = setTimeout(() => {
      commitTap();
      cursorOn = true;
      if (mode === "sms") drawScreen();
    }, 850);
  }
  updateMessage();
}

function moveCursor(delta) {
  commitTap();
  const pos = delta > 0 ? editor.selectionEnd : editor.selectionStart;
  const before = editor.value.slice(0, pos);
  const after = editor.value.slice(pos);
  const amount = (delta > 0 ? [...after][0] : [...before].pop())?.length || 0;
  editor.setSelectionRange(pos + amount * delta, pos + amount * delta);
  cursorOn = true;
  drawScreen();
}

function erase() {
  commitTap();
  let start = editor.selectionStart;
  const end = editor.selectionEnd;
  if (start === end && start) start -= [...editor.value.slice(0, start)].pop().length;
  editor.setRangeText("", start, end, "end");
  updateMessage();
}

function sendMessage() {
  if (!editor.value.trim()) return;
  commitTap();
  editor.value = "";
  updateMessage();
  sent = true;
  $("#sms-feedback").textContent = "SMS отправлено в симуляторе";
  beep(880, .13);
  drawScreen();
  messageTimeout = setTimeout(() => {
    sent = false;
    $("#sms-feedback").textContent = smsHint;
    if (mode === "sms") drawScreen();
  }, 2400);
}

function drawMessage() {
  if (sent) {
    sprite(32, 6, [
      "####################", "###..............###", "#..##..........##..#", "#....##......##....#",
      "#......##..##......#", "#........##........#", "#..................#", "#..................#",
      "#..................#", "#..................#", "#..................#", "####################"
    ]);
    centered("SMS", 23, true);
    centered("Отправлено", 34);
    return;
  }
  const left = String(editor.maxLength - editor.value.length);
  lcdText(alphabets[alphabet], 3, 1);
  lcdText(left, 82 - left.length * 6, 1);
  block(2, 9, 80);
  const lines = [""];
  let position = 0, line = 0, column = 0;
  for (const char of editor.value) {
    if (char === "\n") lines.push("");
    else {
      lines[lines.length-1] += char;
      if ([...lines[lines.length-1]].length === 13) lines.push("");
    }
    position += char.length;
    if (position <= editor.selectionEnd) {
      line = lines.length - 1;
      column = [...lines[line]].length;
    }
  }
  const offset = Math.max(0, line - 2);
  lines.slice(offset, offset+3).forEach((text, i) => lcdText(text, 3, 11 + i * 9));
  if (multiTap) {
    const wrap = column === 0;
    block(wrap ? 75 : 3 + (column - 1) * 6, 18 + (line - offset - Number(wrap)) * 9, 5);
  } else if (cursorOn) block(2 + column * 6, 11 + (line - offset) * 9, 1, 7);
  centered("Отправить", 39, true);
}

// Audio is created on a user gesture. Both the speaker and the LCD follow
// the same timeline, measured in eighth notes.
let audio, master, tuneBuffer, source;
let soundEnabled = readSetting("sound", "on") !== "off";
const tune = [
  [88,1], [86,1], [78,2], [80,2],
  [85,1], [83,1], [74,2], [76,2],
  [83,1], [81,1], [73,2], [76,2], [81,6]
];
const tuneLength = tune.reduce((n, [, length]) => n + length, 0);
const ring = {playing: false, loop: true, offset: 0, start: 0, bpm: 135, frame: 0};
const progress = $("#progress");
const volume = $("#volume");

function ensureAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!audio) {
    audio = new Audio();
    master = audio.createGain();
    master.connect(audio.destination);
    setGain();
  }
  if (audio.state === "suspended") audio.resume();
}

function setGain() {
  $("#sound").setAttribute("aria-checked", String(soundEnabled));
  volume.style.setProperty("--fill", volume.value + "%");
  if (master) master.gain.setTargetAtTime(soundEnabled ? Number(volume.value) / 100 : 0, audio.currentTime, .008);
}

function beep(frequency, length, level = .065) {
  if (!soundEnabled || !audio) return;
  const tone = audio.createOscillator(), envelope = audio.createGain();
  const t = audio.currentTime;
  tone.type = "square";
  tone.frequency.value = frequency;
  envelope.gain.setValueAtTime(0, t);
  envelope.gain.linearRampToValueAtTime(level, t + .004);
  envelope.gain.setValueAtTime(level, t + length * .65);
  envelope.gain.linearRampToValueAtTime(0, t + length);
  tone.connect(envelope);
  envelope.connect(master);
  tone.start(t);
  tone.stop(t + length);
}

function amplitude(time, length) {
  const end = length * .89;
  return Math.max(0, Math.min(1, time * 38, (end - time) * 13)) * Math.exp(-time * .17);
}

function synthesize() {
  // Change the length of each note without shifting the tuning.
  const unit = audio.sampleRate * 30 / ring.bpm;
  const buffer = audio.createBuffer(1, Math.round(tuneLength * unit), audio.sampleRate);
  const channel = buffer.getChannelData(0);
  let beat = 0;
  for (const [pitch, length] of tune) {
    const frequency = 440 * 2 ** ((pitch - 69) / 12);
    const step = 2 * Math.PI * frequency / audio.sampleRate;
    const start = Math.round(beat * unit);
    beat += length;
    const end = Math.round(beat * unit);
    for (let i = 0; i < end - start; i++) {
      const phase = i * step;
      const wave = Math.sin(phase) + .36 * Math.sin(phase * 3) + .16 * Math.sin(phase * 5);
      channel[start + i] = .34 * wave * amplitude(i / unit, length);
    }
  }
  return buffer;
}

function audioTime() {
  return audio ? audio.currentTime : performance.now() / 1000;
}

function position() {
  if (!ring.playing) return ring.offset;
  const now = ring.offset + (audioTime() - ring.start) * ring.bpm / 30;
  return ring.loop ? now % tuneLength : Math.min(tuneLength, now);
}

function disconnectSource() {
  if (!source) return;
  source.stop();
  source.disconnect();
  source = null;
}

function startSource() {
  disconnectSource();
  ensureAudio();
  if (audio) {
    tuneBuffer ??= synthesize();
    source = audio.createBufferSource();
    source.buffer = tuneBuffer;
    source.loop = ring.loop;
    source.connect(master);
    source.start(0, ring.offset * 30 / ring.bpm);
  }
  ring.start = audioTime();
}

function displayTime(units) {
  return "0:" + pad(Math.floor(units * 30 / ring.bpm));
}

function refreshProgress() {
  const units = position();
  progress.value = Math.round(units / tuneLength * 1000);
  progress.style.setProperty("--fill", progress.value / 10 + "%");
  $("#elapsed").textContent = displayTime(units);
  progress.setAttribute("aria-valuetext", displayTime(units) + " из " + displayTime(tuneLength));
  if (mode === "ring") drawScreen();
}

function ringUI() {
  playButton($("#ring-action"), ring.playing, ring.playing ? "Пауза" : "Слушать");
  $("#duration").textContent = displayTime(tuneLength);
  $("#bpm").textContent = ring.bpm + " BPM";
  $("#slower").disabled = ring.bpm <= 80;
  $("#faster").disabled = ring.bpm >= 200;
  $("#loop").setAttribute("aria-checked", String(ring.loop));
  refreshProgress();
}

function animateRing() {
  if (!ring.playing) return;
  if (position() >= tuneLength) {
    pauseRing(true);
    return;
  }
  refreshProgress();
  ring.frame = requestAnimationFrame(animateRing);
}

function pauseRing(reset = false) {
  ring.offset = reset ? 0 : position();
  ring.playing = false;
  cancelAnimationFrame(ring.frame);
  disconnectSource();
  ringUI();
}

function ringAction() {
  if (ring.playing) return pauseRing();
  if (ring.offset >= tuneLength) ring.offset = 0;
  ring.playing = true;
  startSource();
  ringUI();
  animateRing();
}

function adjustTempo(by) {
  ring.offset = position();
  ring.bpm = clamp(ring.bpm + by, 80, 200);
  tuneBuffer = null;
  if (ring.playing) startSource();
  ringUI();
}

function drawRingtone() {
  const current = position();
  const note = ["...##", "...##", "...#.", "...#.", ".###.", "####.", ".##.."];
  centered("Nokia Tune", 3, true);
  sprite(1, 3, note);
  sprite(78, 3, note);

  let part = current, pitch = 81, length = 1;
  for (const item of tune) {
    [pitch, length] = item;
    if (part < length) break;
    part -= length;
  }
  const level = amplitude(part, length);
  const peak = (pitch - 73) * .54 + 2;
  for (let i = 0; i < 13; i++) {
    const distance = Math.abs(i - peak);
    const harmonics = .5 + .5 * Math.cos(1.33 * distance + part * 3);
    const height = current === 0 ? [2,4,6,3,7,5,8,6,4,7,5,3,2][i]
      : Math.round(1 + level * (4 * harmonics + 5 / (1 + distance * .42)));
    for (let n = 0; n < height; n++) block(4 + i * 6, 34 - n * 2, 4);
    block(4 + i * 6, 31 - height * 2, 4);
  }
  if (ring.playing) {
    block(3, 39, 2, 7);
    block(7, 39, 2, 7);
  } else sprite(3, 39, ["#...", "##..", "###.", "####", "###.", "##..", "#..."]);
  block(12, 42, 42);
  block(12 + Math.round(current / tuneLength * 39), 40, 3, 5);
  lcdText(displayTime(current), 57, 39);
}

// Hardware, keyboard, and touch controls all use the same actions.
const guide = $("#guide");
const panels = {snake: $("#snake-panel"), sms: $("#sms-panel"), ring: $("#ring-panel")};
const hardware = Object.fromEntries($$("[data-key]").map(el => [el.dataset.key, el]));
const arrowHints = Object.fromEntries($$("[data-dir]").map(el => [el.dataset.dir, el]));

function changeMode(next) {
  if (mode === next) return;
  if (mode === "snake") pauseGame();
  if (mode === "ring") pauseRing();
  commitTap();
  mode = next;
  for (const button of $$("[data-mode]")) {
    button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
  }
  for (const name in panels) panels[name].hidden = name !== mode;
  updateLegends();
  if (mode === "sms" && matchMedia("(hover: hover) and (min-width: 851px)").matches) {
    editor.focus({preventScroll: true});
  }
  if (mode === "ring") ringUI();
  drawScreen();
}

function setCover(color) {
  $(".phone").dataset.cover = color;
  for (const button of $$(".swatches button")) {
    button.setAttribute("aria-pressed", String(button.dataset.cover === color));
  }
}

function flash(element) {
  if (!element) return;
  element.classList.add("pressed");
  clearTimeout(element.pressTimeout);
  element.pressTimeout = setTimeout(() => element.classList.remove("pressed"), 115);
}

function move(direction) {
  flash(arrowHints[direction]);
  const number = Object.keys(numberDirs).find(key => numberDirs[key] === direction);
  flash(hardware[number]);
  turn(direction);
}

function phoneKey(key) {
  flash(hardware[key]);
  if (mode === "snake") {
    if (numberDirs[key]) move(numberDirs[key]);
    else if (key === "ok" || key === "5") gameAction();
    else if (key === "c") resetGame();
    else if (key === "prev" || key === "next") {
      if (snake.status === "ready") changeMode(key === "prev" ? "ring" : "sms");
      else move(key === "prev" ? "down" : "up");
    }
  } else if (mode === "sms") {
    if (key === "ok") {
      if (editor.value.trim()) sendMessage();
      else editor.focus();
    } else if (key === "c") erase();
    else if (key === "prev" || key === "next") moveCursor(key === "prev" ? -1 : 1);
    else if (keys.includes(key)) {
      beep(660 + keys.indexOf(key) * 32, .045, .04);
      typeOnPhone(key);
    }
  } else {
    if (key === "ok" || key === "5") ringAction();
    else if (key === "c") pauseRing(true);
    else if (key === "prev" || key === "2" || key === "4") adjustTempo(-5);
    else if (key === "next" || key === "8" || key === "6") adjustTempo(5);
  }
}

for (const el of Object.values(hardware)) {
  el.addEventListener("pointerdown", () => el.classList.add("pressed"));
  for (const event of ["pointerup", "pointerleave", "pointercancel"]) {
    el.addEventListener(event, () => el.classList.remove("pressed"));
  }
  el.addEventListener("click", () => phoneKey(el.dataset.key));
}

for (const button of $$("[data-mode]")) {
  button.addEventListener("click", () => changeMode(button.dataset.mode));
}
for (const button of $$(".swatches button")) {
  button.addEventListener("click", () => {
    setCover(button.dataset.cover);
    saveSetting("cover", button.dataset.cover);
  });
}
for (const [dir, btn] of Object.entries(arrowHints)) {
  btn.addEventListener("click", () => move(dir));
}
$("#game-action").addEventListener("click", () => phoneKey("ok"));
$("#space").addEventListener("click", () => phoneKey("ok"));
$("#restart").addEventListener("click", () => startGame());
$("#send").addEventListener("click", sendMessage);
for (const button of $$("[data-alphabet]")) {
  button.addEventListener("click", () => setAlphabet(button.dataset.alphabet));
}
editor.addEventListener("input", () => {
  commitTap();
  updateMessage();
});
editor.addEventListener("pointerdown", commitTap);
editor.addEventListener("keyup", () => {
  cursorOn = true;
  drawScreen();
});
editor.addEventListener("click", () => {
  cursorOn = true;
  drawScreen();
});

$("#sound").addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  if (soundEnabled && Number(volume.value) === 0) volume.value = 65;
  saveSetting("sound", soundEnabled ? "on" : "off");
  setGain();
  if (!ring.playing) beep(988, .08);
});
$("#ring-action").addEventListener("click", () => phoneKey("ok"));
$("#slower").addEventListener("click", () => adjustTempo(-5));
$("#faster").addEventListener("click", () => adjustTempo(5));
$("#loop").addEventListener("click", () => {
  ring.offset = position();
  ring.loop = !ring.loop;
  if (ring.playing) startSource();
  ringUI();
});
progress.addEventListener("input", () => {
  ring.offset = Number(progress.value) / 1000 * tuneLength;
  if (ring.playing && ring.offset === tuneLength && ring.loop) ring.offset = 0;
  if (ring.playing) startSource();
  refreshProgress();
});
volume.addEventListener("input", () => {
  soundEnabled = Number(volume.value) > 0;
  saveSetting("sound", soundEnabled ? "on" : "off");
  setGain();
});

$("#help").addEventListener("click", () => {
  pauseGame();
  if (ring.playing) pauseRing();
  guide.showModal();
});
guide.addEventListener("click", event => {
  if (event.target !== guide) return;
  const r = guide.getBoundingClientRect();
  if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) guide.close();
});

let touchOrigin;
lcd.addEventListener("pointerdown", event => {
  lcd.setPointerCapture(event.pointerId);
  touchOrigin = {x: event.clientX, y: event.clientY};
});
lcd.addEventListener("pointercancel", () => { touchOrigin = null; });
lcd.addEventListener("pointerup", event => {
  if (!touchOrigin) return;
  const dx = event.clientX - touchOrigin.x, dy = event.clientY - touchOrigin.y;
  touchOrigin = null;
  if (mode === "sms") {
    editor.focus();
  } else if (mode === "snake" && Math.max(Math.abs(dx), Math.abs(dy)) > 10) {
    if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
    else move(dy > 0 ? "down" : "up");
  } else if (mode === "snake" && snake.status === "ready" && event.offsetY > lcd.clientHeight * .72 &&
             (event.offsetX < lcd.clientWidth * .22 || event.offsetX > lcd.clientWidth * .78)) {
    phoneKey(event.offsetX < lcd.clientWidth / 2 ? "prev" : "next");
  } else phoneKey("ok");
});

const directionKeys = {
  ArrowUp:"up", ArrowRight:"right", ArrowDown:"down", ArrowLeft:"left",
  KeyW:"up", KeyD:"right", KeyS:"down", KeyA:"left"
};
// After a pointer click, Space remains a play/pause shortcut. Tab navigation
// restores the normal Space and Enter behavior of each focused control.
let tabFocus = false;
document.addEventListener("pointerdown", () => {
  tabFocus = false;
  ensureAudio();
});
document.addEventListener("keydown", event => {
  if (guide.open || event.isComposing || event.altKey) return;
  const {code, key, target} = event;
  if (key === "Tab") {
    tabFocus = true;
    return;
  }
  if (target === editor) {
    commitTap();
    if (key === "Enter" && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      sendMessage();
    } else if (key === "Escape") editor.blur();
    return;
  }
  if (event.metaKey || event.ctrlKey) return;
  const confirm = key === "Enter" || key === " ";
  if (confirm && tabFocus && target.tagName === "BUTTON") return;
  if (target.type === "range" && key.startsWith("Arrow")) return;
  const focusKey = target.dataset.key;
  const direction = directionKeys[code] || directionKeys[key];
  if (confirm && focusKey && tabFocus) {
    event.preventDefault();
    if (!event.repeat) phoneKey(focusKey);
    return;
  }
  if (mode === "sms" && key.length === 1 && !keys.includes(key)) {
    event.preventDefault();
    commitTap();
    editor.focus();
    if (editor.value.length - editor.selectionEnd + editor.selectionStart < editor.maxLength) {
      editor.setRangeText(key, editor.selectionStart, editor.selectionEnd, "end");
      updateMessage();
    }
    return;
  }
  if (mode === "snake" && direction) {
    event.preventDefault();
    if (!event.repeat) move(direction);
    return;
  }
  if (mode === "snake" && code === "KeyR") {
    event.preventDefault();
    if (!event.repeat) {
      flash($("#restart"));
      startGame();
    }
    return;
  }
  let action;
  if (confirm) action = "ok";
  else if (keys.includes(key)) action = key;
  else if (key === "Backspace" || key === "Escape") action = "c";
  else if (key === "ArrowLeft" || key === "ArrowDown") action = "prev";
  else if (key === "ArrowRight" || key === "ArrowUp") action = "next";
  if (action) {
    event.preventDefault();
    if (event.repeat && action === "ok") return;
    if (key === " ") flash($("#space"));
    phoneKey(action);
  }
});
document.addEventListener("keydown", ensureAudio, {once: true});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  pauseGame();
  if (ring.playing) pauseRing();
});
window.addEventListener("blur", pauseGame);

setInterval(() => {
  if (mode === "sms" && !sent) {
    cursorOn = !cursorOn;
    drawScreen();
  } else if (mode === "snake" && snake.status === "ready" && displayedMinute !== Math.floor(Date.now() / 60000)) {
    drawScreen();
  }
}, 500);

const initialCover = readSetting("cover", "blue");
if ($$(".swatches button").some(el => el.dataset.cover === initialCover)) setCover(initialCover);
setGain();
gameUI();
