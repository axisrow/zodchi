"use strict";

const $ = selector => document.querySelector(selector);
const keys = $("#keys");
const padLetters = {
  ru: ["", "", "абвг", "дежз", "ийкл", "мноп", "рсту", "фхцч", "шщъы", "ьэюя"],
  en: ["", "", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"]
};

// One mould for each key shape, with a recessed socket and a raised cap.
function makeKey(shape, x, y, label, name, key, mirror = false) {
  const scale = mirror ? -1 : 1;
  const attrs = key ? `role="button" tabindex="0" aria-label="${name}" data-key="${key}"` : "";
  return `<g transform="translate(${x} ${y})" class="button" ${attrs}>
    <g transform="scale(${scale} 1)">
      <use xlink:href="#${shape}" y="2" fill="#060b1e" stroke="url(#keyWell)" stroke-width="9"/>
      <use xlink:href="#${shape}" y="2" fill="#080d20" stroke="#080b1b" stroke-width="4.5"/>
    </g>
    <g class="cap">
      <g transform="scale(${scale} 1)">
        <use xlink:href="#${shape}" fill="url(#keyEdge)" stroke="url(#keyEdge)" stroke-width="1.5"/>
        <g transform="translate(-.6 -2.3) scale(.965 .915)">
          <use xlink:href="#${shape}" fill="url(#pearl)"/>
          <use xlink:href="#${shape}" fill="url(#keyGloss)"/>
        </g>
        <use xlink:href="#${shape}" class="key-light" fill="#fff" opacity="0"/>
      </g>
      ${label}
    </g>
  </g>`;
}

function buildKeypad() {
  let markup = makeKey("navi", 180, 378, `
    <path d="M-25 -5Q0 -2 25 -5" fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round"/>
    <path d="M-25 -6Q0 -3 25 -6" fill="none" stroke="url(#naviBlue)" stroke-width="6" stroke-linecap="round"/>`,
    "Выбрать", "ok");
  markup += makeKey("wing", 73, 414, `
    <text x="-5" y="6" class="cancel" text-anchor="middle" fill="#152141" font-size="26" font-weight="bold">C</text>`,
    "Назад или удалить", "clear");
  markup += makeKey("wing", 287, 414, `
    <path d="M-11 -15Q2 -9 14 15" fill="none" stroke="#8591a9" stroke-width="1.2"/>
    <path d="M-12 -14Q1 -8 13 16" fill="none" stroke="white" opacity=".8"/>
    <g role="button" aria-label="Вверх" tabindex="0" data-key="up">
      <path class="key-light" fill="white" opacity="0" d="M-11 -15Q39 -58 41 -18Q41 0 14 15Z"/>
      <path d="M9 -8 17 -17 25 -8" fill="none" stroke="#152141" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
    <g role="button" aria-label="Вниз" tabindex="0" data-key="down">
      <path class="key-light" fill="white" opacity="0" d="M-11 -15Q-52 15 -37 29Q-26 40 14 15Z"/>
      <path d="M-24 8 -16 17 -8 8" fill="none" stroke="#152141" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round"/>
    </g>`, "", "", true);

  const symbols = {
    "1": '<path d="M-6 4H6a4 4 0 1 0-4-4v4h-4V0a4 4 0 1 0-4 4Z"/>',
    "0": '<path d="M-6 0v4H6V0"/>',
    "*": '<path d="M-5 0H5M0 -5V5"/>',
    "#": '<path d="M-6 4V0H6M2 -4l4 4-4 4"/>'
  };
  [..."123456789*0#"].forEach((key, index) => {
    const col = index % 3 - 1;
    const row = Math.floor(index / 3);
    const x = 180 + col * 104;
    const y = 510 + row * 63 - Math.abs(col) * 19;
    const symbol = symbols[key];
    const label = `<g fill="#111e40" text-anchor="middle" transform="translate(0 -1)">
      <text x="-15" y="${key === "*" ? 16 : 8}" font-size="${key === "*" ? 38 : 27}" font-weight="bold">${key}</text>
      ${symbol ? `<g transform="translate(12 0)" fill="none" stroke="#152141" stroke-linecap="round" stroke-linejoin="round" stroke-width="2">${symbol}</g>` :
        `<text class="letters" x="12.5" y="5" font-size="14" font-weight="bold">${padLetters.en[key]}</text>`}
    </g>`;
    markup += makeKey(col ? "side" : "middle", x, y, label, key, key, col === 1);
  });
  keys.innerHTML = markup;
}
buildKeypad();

const lcd = $(".lcd");
const screenCanvas = $("#screen");
const context = screenCanvas.getContext("2d");
const statusLine = $("#status");
const message = $("#message");
const instructions = $("#instructions");
const soundButton = $("#sound");
const modes = [...document.querySelectorAll(".mode")];

// 84 by 48 cells. The extra samples leave a fine gap between neighbouring pixels.
const WIDTH = 84, HEIGHT = 48;
const pixels = new Uint8Array(WIDTH * HEIGHT);
function dot(x, y, ink = 1) {
  if (x >= 0 && x < WIDTH && y >= 0 && y < HEIGHT) pixels[y * WIDTH + x] = ink;
}
function rect(x, y, width, height, ink = 1) {
  for (let i = 0; i < height; i++)
    for (let j = 0; j < width; j++) dot(x + j, y + i, ink);
}
function sprite(x, y, rows) {
  rows.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) if (row[j] === "#") dot(x + j, y + i);
  });
}
function display() {
  context.clearRect(0, 0, screenCanvas.width, screenCanvas.height);
  const colors = ["#3447100b", "#18260f", "#26381470"];
  for (let ink = 0; ink < colors.length; ink++) {
    context.fillStyle = colors[ink];
    pixels.forEach((value, i) => {
      if (value === ink) context.fillRect(i % WIDTH * 8, Math.floor(i / WIDTH) * 8, 7.7, 7.7);
    });
  }
}

// Each pair of hex digits gives one column of the phone's bitmap typeface.
const glyphs = {
  " ": "0000", "!": "5f", '"': "070007", "#": "147f147f14", "$": "242a7f2a12",
  "%": "2313086462", "&": "3649552250", "'": "03", "(": "1c2241", ")": "41221c",
  "*": "14083e0814", "+": "08083e0808", ",": "8050", "-": "08080808", ".": "4040",
  "/": "6010080403", ":": "24", ";": "8054", "<": "08142241", "=": "14141414",
  ">": "41221408", "?": "0201510906", "@": "324979413e", "[": "7f4141", "]": "41417f",
  "\\": "0304081060", "^": "0402010204", "_": "4040404040", "`": "0102",
  "{": "083641", "}": "413608", "|": "7f", "~": "0804081008",
  "«": "08140814", "»": "14081408", "—": "0808080808", "…": "4000400040",
  "♥": "0e1f3e7c3e1f0e", "№": "7f02107f17", "₽": "147f151502",
  "0": "3e4141413e", "1": "427f40", "2": "6251494946", "3": "2241494936",
  "4": "1814127f10", "5": "2745454539", "6": "3e49494932", "7": "0161110907",
  "8": "3649494936", "9": "264949493e",
  A: "7e0909097e", B: "7f49494936", C: "3e41414122", D: "7f4141221c",
  E: "7f49494941", F: "7f09090901", G: "3e4141497a", H: "7f0808087f",
  I: "417f41", J: "2040413f01", K: "7f08142241", L: "7f40404040",
  M: "7f020c027f", N: "7f0408107f", O: "3e4141413e", P: "7f09090906",
  Q: "3e4151215e", R: "7f09192946", S: "2649494932", T: "01017f0101",
  U: "3f4040403f", V: "0f3040300f", W: "7f2018207f", X: "6314081463",
  Y: "0304780403", Z: "6151494543",
  a: "2054545478", b: "7f48484438", c: "3844444428", d: "384444487f",
  e: "3854545418", f: "087e0901", g: "18a4a4a47c", h: "7f08040478",
  i: "7d", j: "40847d", k: "7f102844", l: "3f40", m: "7c04180478",
  n: "7c08040478", o: "3844444438", p: "fc24242418", q: "18242424fc",
  r: "7c080404", s: "4854545424", t: "043f4440", u: "3c4040207c",
  v: "1c2040201c", w: "3c4030403c", x: "4428102844", y: "1ca0a0a07c", z: "4464544c44",
  Б: "7f49494931", Г: "7f01010101", Д: "e03e21213fe0", Ё: "7c55545544",
  Ж: "63147f1463", З: "2241494936", И: "7f2010087f", Й: "7e22130a7e",
  Л: "403e01017f", П: "7f0101017f", У: "274848483f", Ф: "1c227f221c",
  Ц: "7f4040407fc0", Ч: "0f1010107f", Ш: "7f40407f40407f", Щ: "7f40407f40407fc0",
  Ъ: "017f484830", Ы: "7f4830007f", Ь: "7f48484830", Э: "224949493e",
  Ю: "7f083e41413e", Я: "462919097f",
  б: "3c4a4a4931", в: "7c545428", г: "7c040404", д: "c03824243cc0",
  ё: "3855545518", ж: "44287c2844", з: "2844545428", и: "7c2010087c",
  й: "7c2112097c", к: "7c102844", л: "403804047c", м: "7c0810087c",
  н: "7c1010107c", п: "7c0404047c", т: "04047c0404", у: "1ca0a0a07c",
  ф: "18247f2418", ц: "7c40407cc0", ч: "1c2020207c", ш: "7c40407c40407c",
  щ: "7c40407c40407cc0", ъ: "047c505020", ы: "7c5020007c", ь: "7c505020",
  э: "2854545438", ю: "7c10384438", я: "485434147c"
};
[..."АВЕКМНОРСТХаеорсх"].forEach((ch, index) => {
  glyphs[ch] = glyphs["ABEKMHOPCTXaeopcx"[index]];
});
const tiny = {
  "0": "1f111f", "1": "121f10", "2": "1d1517", "3": "15151f", "4": "07041f",
  "5": "17151d", "6": "1f151d", "7": "011903", "8": "1f151f", "9": "17151f",
  ":": "0a", "/": "180403", " ": "00"
};
for (const font of [glyphs, tiny]) {
  for (const ch in font) font[ch] = font[ch].match(/../g).map(hex => parseInt(hex, 16));
}

function measure(text, bold = false, font = glyphs) {
  let width = 0;
  for (const ch of text) width += (font[ch] || glyphs["?"]).length + 1 + Number(bold);
  return Math.max(0, width - 1);
}
function drawText(text, x, y, bold = false, ink = 1, font = glyphs) {
  for (const ch of text) {
    for (const column of font[ch] || glyphs["?"]) {
      for (let i = 0; i < 8; i++) {
        if (column & (1 << i)) {
          dot(x, y + i, ink);
          if (bold) dot(x + 1, y + i, ink);
        }
      }
      x++;
    }
    x += bold ? 2 : 1;
  }
}
function center(text, y, bold = false, ink = 1, font = glyphs) {
  drawText(text, Math.floor((WIDTH - measure(text, bold, font)) / 2), y, bold, ink, font);
}
function softLabel(text, arrows = false) {
  center(text, 39, true);
  if (arrows) {
    sprite(2, 39, ["...#", "..##", ".###", "####", ".###", "..##", "...#"]);
    sprite(78, 39, ["#...", "##..", "###.", "####", "###.", "##..", "#..."]);
  }
}
function statusBar() {
  sprite(1, 0, ["#.#.#", "#####", ".###.", "..#..", "..#..", "..#..", "..#.."]);
  for (let i = 0; i < 4; i++) rect(6 + i * 3, 5 - i, 2, i + 2);
  const time = new Date();
  const digits = n => String(n).padStart(2, "0");
  center(digits(time.getHours()) + ":" + digits(time.getMinutes()), 1, false, 1, tiny);
  rect(69, 0, 13, 7);
  rect(70, 1, 11, 5, 0);
  rect(71, 2, 9, 3);
  rect(82, 2, 1, 3);
}

const serpent = [
  "................................######",
  "..............................##########",
  ".............................############",
  "............................####....######",
  "...........................####......########",
  "..........................#####...##..########",
  "..........................#####...##..#########",
  ".........................#######.....#######.##",
  ".........................########...###########",
  "........................##########.############",
  "........................###########..",
  "........................##..#########.........",
  ".......................###..#################",
  "............######.....#####################",
  "..........##########...######..##########",
  ".........####..######.#######..#",
  "........#####..#################",
  "#......########################",
  "##....########...##############",
  ".#####..#####.....####..######",
  "..####..####.......###..#####",
  "...#######..........########",
  ".....###..............####"
];
const fruit = [
  ".......###",
  "....#.###.",
  ".....##...",
  "..###..###..",
  ".##########.",
  "##..########",
  "#..#########",
  "#.##########",
  "############",
  ".##########.",
  ".##########.",
  "..########..",
  "...##..##..."
];
function snakeIntro() {
  statusBar();
  sprite(5, 11, serpent);
  sprite(65, 16, fruit);
  rect(46, 21, 12, 1);
  dot(58, 20);
  dot(58, 22);
  for (const [x, y] of [[10, 15], [25, 10], [57, 31], [78, 12]]) {
    rect(x - 1, y, 3, 1);
    rect(x, y - 1, 1, 3);
  }
  softLabel("Играть", true);
}

// Application state
let mode = "snake";
let sound = true;
let audio, output;

function readLocal(name, fallback) {
  try { return localStorage.getItem("3310." + name) ?? fallback; }
  catch { return fallback; }
}
function writeLocal(name, value) {
  try { localStorage.setItem("3310." + name, value); }
  catch { /* The phone can also be used in a private, memory-only session. */ }
}

function audioReady() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return false;
  try {
    if (!audio) {
      audio = new Audio();
      output = audio.createGain();
      output.gain.value = sound ? 1 : 0;
      output.connect(audio.destination);
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
    return true;
  } catch { return false; }
}

function beep(frequency, length = .055, level = .045, wave = "sine") {
  if (!sound || !audioReady()) return;
  const oscillator = audio.createOscillator();
  oscillator.frequency.value = frequency;
  oscillator.type = wave;
  const envelope = audio.createGain();
  const t = audio.currentTime;
  envelope.gain.setValueAtTime(0, t);
  envelope.gain.linearRampToValueAtTime(level, t + .005);
  envelope.gain.setValueAtTime(level, t + length * .75);
  envelope.gain.exponentialRampToValueAtTime(.0001, t + length);
  oscillator.connect(envelope);
  envelope.connect(output);
  oscillator.start(t);
  oscillator.stop(t + length + .01);
  return oscillator;
}

const cols = 21, rows = 10;
const directions = {
  "2": {x: 0, y: -1}, "4": {x: -1, y: 0},
  "6": {x: 1, y: 0}, "8": {x: 0, y: 1}
};
const game = {
  state: "ready", best: Number(readLocal("record", 0)), score: 0,
  body: [], moves: [], timer: 0, direction: directions[6], fruit: null
};

function gameState(value) {
  clearTimeout(game.timer);
  game.state = value;
  if (value === "running") scheduleTick();
  render();
}

function beginGame(key = "6") {
  game.score = 0;
  game.direction = directions[key];
  game.moves = [];
  game.body = Array.from({length: 5}, (_, i) =>
    ({x: 7 - game.direction.x * i, y: 5 - game.direction.y * i}));
  game.fruit = {x: 13, y: 5};
  gameState("running");
}
function scheduleTick() {
  game.timer = setTimeout(tick, Math.max(100, 275 - game.score * 8));
}
function placeFruit() {
  const free = [];
  const occupied = new Set(game.body.map(cell => cell.y * cols + cell.x));
  for (let i = 0; i < cols * rows; i++) {
    if (!occupied.has(i)) free.push(i);
  }
  if (!free.length) return null;
  const cell = free[Math.floor(Math.random() * free.length)];
  return {x: cell % cols, y: Math.floor(cell / cols)};
}
function tick() {
  if (game.state !== "running" || mode !== "snake") return;
  const head = game.body[0];
  game.direction = game.moves.shift() || game.direction;
  const x = (head.x + game.direction.x + cols) % cols;
  const y = (head.y + game.direction.y + rows) % rows;
  const eating = x === game.fruit.x && y === game.fruit.y;
  // The tail vacates its cell on the same tick, except when the snake grows.
  if (!eating) game.body.pop();
  if (game.body.some(cell => cell.x === x && cell.y === y)) {
    beep(156, .35, .065, "triangle");
    gameState("lost");
    return;
  }

  game.body.unshift({x, y});
  if (eating) {
    game.score++;
    if (game.score > game.best) {
      game.best = game.score;
      writeLocal("record", game.best);
    }
    beep(1250, .08, .045, "square");
    game.fruit = placeFruit();
    if (!game.fruit) {
      gameState("won");
      return;
    }
  }
  render();
  scheduleTick();
}

function turn(key) {
  if (game.state === "ready") {
    beginGame(key);
    return;
  }
  if (game.state === "paused") gameState("running");
  if (game.state !== "running" || game.moves.length >= 2) return;
  const next = directions[key];
  const last = game.moves[game.moves.length - 1] || game.direction;
  if (last.x * next.x + last.y * next.y === 0) game.moves.push(next);
}

function snakeKey(key) {
  if (key === "clear") {
    gameState("ready");
  } else if (key === "ok" || key === "5") {
    if (game.state === "running") gameState("paused");
    else if (game.state === "paused") gameState("running");
    else beginGame();
  } else if (key === "up" || key === "down") {
    if (game.state === "ready") switchMode(key === "up" ? "tone" : "sms");
    else turn(key === "up" ? "2" : "8");
  } else if (directions[key]) {
    turn(key);
  }
}

function drawSnake() {
  if (game.state === "ready") {
    snakeIntro();
    return "Змейка. Играть";
  }
  const score = String(game.score).padStart(3, "0");
  const best = String(game.best).padStart(3, "0");
  sprite(0, 0, ["....##.", "...#...", ".##.##.", "#######", "#######", ".#####.", "..#.#.."]);
  drawText(score, 9, 0);
  sprite(56, 0, ["#######", "#.###.#", "#######", "..###..", "...#...", "...#...", ".#####."]);
  drawText(best, 83 - measure(best), 0);
  if (game.state === "running") {
    rect(39, 1, 2, 5);
    rect(43, 1, 2, 5);
    game.body.forEach(({x, y}, i) => {
      const px = x * 4, py = y * 4 + 8;
      if (i) {
        rect(px, py, 3, 3);
      } else {
        rect(px, py, 4, 4);
        const {x: dx, y: dy} = game.direction;
        if (dx) rect(px + (dx > 0 ? 2 : 1), py + 1, 1, 2, 0);
        else rect(px + 1, py + (dy > 0 ? 2 : 1), 2, 1, 0);
      }
    });
    sprite(game.fruit.x * 4, 8 + game.fruit.y * 4, [".##.", "####", "####", ".##."]);
    return "Змейка. Счёт " + game.score + ". Рекорд " + game.best;
  }
  const paused = game.state === "paused";
  const label = paused ? "Пауза" : game.state === "lost" ? "Игра окончена" : "Победа!";
  rect(0, 9, 84, 1);
  center(label, 20, paused || game.state === "won");
  softLabel(paused ? "Дальше" : "Ещё раз");
  return label + ". Счёт " + game.score + ". Рекорд " + game.best;
}

// SMS shares one text buffer between the physical keyboard and the phone keys.
message.value = readLocal("draft", "").slice(0, message.maxLength);
const sms = {
  language: "ru", casing: 0, pending: null, saved: false,
  blinkFrom: 0, noticeUntil: 0, layout: []
};
function caretMoved() {
  sms.pending = null;
  sms.blinkFrom = performance.now();
  sms.noticeUntil = 0;
}
function edit(start, end, value) {
  if (message.value.length - end + start + value.length > message.maxLength) return false;
  message.setRangeText(value, start, end, "end");
  caretMoved();
  writeLocal("draft", message.value);
  return true;
}
function updateLabels() {
  const language = mode === "sms" ? sms.language : "en";
  keys.querySelectorAll(".letters").forEach((label, index) => {
    label.textContent = padLetters[language][index + 2];
    label.classList.toggle("ru", language === "ru");
  });
}

function smsKey(key) {
  const now = performance.now();
  let start = message.selectionStart, end = message.selectionEnd;
  const text = message.value;
  if (sms.saved) {
    if (key === "clear") {
      switchMode("snake");
      return;
    }
    sms.saved = false;
    message.hidden = false;
    caretMoved();
    focusMessage();
    if (key === "ok") {
      render();
      return;
    }
  }

  if (key === "clear") {
    if (start === end && start > 0) start -= [...text.slice(0, start)].pop().length;
    if (text) edit(start, end, "");
    else switchMode("snake");
  } else if (key === "ok") {
    caretMoved();
    if (text.trim()) {
      sms.saved = true;
      writeLocal("draft", text);
      message.blur();
      message.hidden = true;
      beep(1047, .12);
    } else {
      sms.noticeUntil = now + 1300;
    }
  } else if (key === "*" || key === "#") {
    caretMoved();
    if (key === "*") {
      sms.language = sms.language === "ru" ? "en" : "ru";
      if (sms.casing === 3) sms.casing = 0;
      updateLabels();
    } else {
      sms.casing = (sms.casing + 1) % 4;
    }
  } else if (key === "up" || key === "down") {
    caretMoved();
    let at = start;
    if (key === "up" && start) at = start - [...text.slice(0, start)].pop().length;
    if (key === "down" && end < text.length) at = end + String.fromCodePoint(text.codePointAt(end)).length;
    message.setSelectionRange(at, at);
  } else if (/^[0-9]$/.test(key)) {
    if (sms.casing === 3 || key === "0") {
      edit(start, end, sms.casing === 3 ? key : " ");
    } else {
      const previous = sms.pending;
      let index = 0;
      if (previous && previous.key === key && previous.end === end &&
          start === end && now < previous.until) {
        start = previous.start;
        index = previous.index + 1;
      }
      const capital = sms.casing === 2 ||
        (sms.casing === 0 && /(^|[.!?]\s+)$/.test(text.slice(0, start)));
      let letters = padLetters[sms.language][key];
      if (sms.language === "ru" && key === "3") letters += "ё";
      const choices = key === "1" ? ".,!?-:1" : (capital ? letters.toUpperCase() : letters) + key;
      if (edit(start, end, choices[index % choices.length])) {
        sms.pending = {start, key, index, end: start + 1, until: now + 820};
      }
    }
  }
  render();
}

// Fit proportionally spaced glyphs, keeping the insertion point in view.
function layoutMessage() {
  let x = 1, line = 0, index = 0;
  const layout = [];
  for (const word of message.value.match(/\S+|\s/g) || []) {
    const wordWidth = measure(word) + 1;
    if (wordWidth <= 82 && x + wordWidth > 83 && word !== " ") {
      x = 1;
      line++;
    }
    for (const ch of word) {
      const width = measure(ch) + 1;
      if (x > 83 || (x + width > 83 && ch !== " ")) { x = 1; line++; }
      layout.push({index, ch, x, line, width});
      x += width;
      index += ch.length;
    }
  }
  if (x > 83) { x = 1; line++; }
  layout.push({index, ch: "", x, line, width: 1});
  return layout;
}

function drawMessage() {
  const now = performance.now();
  if (sms.saved) {
    sprite(26, 4, [
      "####################", "##................##", "#.##............##.#",
      "#...##........##...#", "#.....##....##.....#", "#.......####.......#",
      "#..................#", "#..................#", "#..................#",
      "#..................#", "#..................#", "####################"
    ]);
    sprite(48, 7, [".........##", "........###", ".......###.", "......###..", "##...###...",
      "###.###....", ".#####.....", "..###......", "...#......."]);
    center("Сохранено", 22, true);
    softLabel("Изменить");
    return "Черновик сохранён. Изменить";
  }
  const cases = sms.language === "ru" ? ["Абв", "абв", "АБВ", "123"] : ["Abc", "abc", "ABC", "123"];
  drawText(cases[sms.casing], 1, 0);
  sprite(36, 0, ["###########", "##.......##", "#.##...##.#", "#...###...#", "#.........#", "#.........#", "###########"]);
  const counter = message.value.length + "/160";
  drawText(counter, 83 - measure(counter, false, tiny), 1, false, 1, tiny);
  rect(0, 8, 84, 1);
  const a = message.selectionStart, b = message.selectionEnd;
  const layout = layoutMessage();
  const cursor = layout.find(cell => cell.index >= b);
  const firstLine = Math.max(0, cursor.line - 2);
  const pending = sms.pending && now < sms.pending.until;
  sms.layout = layout.filter(cell => cell.line >= firstLine && cell.line < firstLine + 3);
  for (const cell of sms.layout) {
    const {index, ch, x, line, width} = cell;
    const y = 11 + (line - firstLine) * 9;
    const highlight = (index >= a && index < b) || (pending && index === sms.pending.start);
    if (highlight) rect(x - 1, y - 1, width + 1, 9);
    drawText(ch, x, y, false, highlight ? 0 : 1);
    if (cell === cursor && !pending && a === b && (now - sms.blinkFrom) % 1000 < 620) rect(x - 1, y, 1, 8);
  }
  if (!message.value) drawText("Введите текст", 3, 11, false, 2);
  softLabel(now < sms.noticeUntil ? "Нет текста" : "Готово");
  return "SMS. " + message.value.length + " из 160 символов";
}

function focusMessage() {
  if (!message.hidden && matchMedia("(pointer:fine)").matches) message.focus({preventScroll: true});
}
message.addEventListener("input", () => {
  if (message.value.includes("\n")) {
    const at = message.selectionStart;
    message.value = message.value.replace(/\n/g, " ");
    message.setSelectionRange(at, at);
  }
  writeLocal("draft", message.value);
  caretMoved();
  render();
});
message.addEventListener("keyup", () => {
  caretMoved();
  render();
});
message.addEventListener("pointerup", event => {
  const bounds = screenCanvas.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width * WIDTH;
  const y = (event.clientY - bounds.top) / bounds.height * HEIGHT;
  const line = Math.max(0, Math.floor((y - 10) / 9)) + sms.layout[0].line;
  const cell = sms.layout.find(c => c.line > line || (c.line === line && x < c.x + c.width / 2));
  const index = cell ? cell.index : message.value.length;
  // Wait for the browser to finish its native tap selection first.
  requestAnimationFrame(() => {
    caretMoved();
    message.setSelectionRange(index, index);
    render();
  });
});

// The monophonic phrase from Gran Vals, in hertz and eighth notes.
const tune = [
  [1318.51, 1], [1174.66, 1], [739.99, 2], [830.61, 2],
  [1108.73, 1], [987.77, 1], [587.33, 2], [659.25, 2],
  [987.77, 1], [880, 1], [554.37, 2], [659.25, 2], [880, 4], [0, 3]
];
const beat = 60000 / 174 / 2;
const phrase = tune.reduce((length, note) => length + note[1] * beat, 0);
const player = {
  playing: false, position: 0, origin: 0, index: -1,
  volume: 4, showVolumeUntil: 0, voice: null
};

function endNote() {
  if (player.voice) {
    player.voice.stop();
    player.voice = null;
  }
  player.index = -1;
}
function stopTone(reset = false) {
  if (player.playing) player.position = (performance.now() - player.origin) % phrase;
  player.playing = false;
  if (reset) {
    player.position = 0;
    player.showVolumeUntil = 0;
  }
  endNote();
}
function toggleTone() {
  if (player.playing) stopTone();
  else {
    if (sound) audioReady();
    player.origin = performance.now() - player.position;
    player.playing = true;
  }
  render();
}
function toneKey(key) {
  if (key === "ok" || key === "5") toggleTone();
  if (key === "clear") switchMode("snake");
  if (["up", "down", "2", "8"].includes(key)) {
    const louder = key === "up" || key === "2";
    player.volume = Math.min(6, Math.max(1, player.volume + (louder ? 1 : -1)));
    player.showVolumeUntil = performance.now() + 1350;
    if (louder && !sound) setSound(true);
    endNote();
    render();
  }
}

function drawTone() {
  const now = performance.now();
  if (player.playing) player.position = (now - player.origin) % phrase;
  let index = 0, offset = player.position;
  while (index < tune.length - 1 && offset >= tune[index][1] * beat) {
    offset -= tune[index][1] * beat;
    index++;
  }
  const [frequency, duration] = tune[index];
  const phase = offset / (beat * duration);
  if (player.playing && index !== player.index) {
    endNote();
    player.index = index;
    const remaining = (duration * beat * .91 - offset) / 1000;
    if (frequency && remaining > .02) {
      player.voice = beep(frequency, remaining, .0019 * player.volume ** 2, "square");
    }
  }

  if (now < player.showVolumeUntil) {
    drawText("Громк.", 1, 0);
    for (let i = 0; i < 6; i++) rect(43 + i * 7, 0, 5, 7, sound && i < player.volume ? 1 : 2);
  } else {
    sprite(1, 0, [".######", ".######", ".#....#", ".#....#", ".#...##", "##...##", "##....."]);
    drawText("Nokia Tune", 13, 0, true);
    if (!sound) sprite(77, 1, ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"]);
  }

  // The peak follows the pitch. The neighbouring bars decay over the note.
  const peak = Math.log2(Math.max(554, frequency) / 554) * 13 + 1;
  for (let i = 0; i < 21; i++) {
    const distance = Math.abs(i - peak);
    const strength = frequency ? Math.max(0, 1 - phase ** 2) : 0;
    const partials = 2.5 * (1 + Math.cos(i * 1.7 + index * 2.5 + phase * 4));
    const height = 1 + Math.round((6 / (1 + distance * .61) + partials) * strength);
    for (let row = 0; row < height; row++) rect(4 * i, 30 - row * 2, 3, 1);
  }
  rect(0, 34, 84, 1, 2);
  const position = Math.floor(player.position / phrase * 81);
  rect(0, 34, position, 1);
  rect(position, 33, 3, 3);
  softLabel(player.playing ? "Пауза" : "Играть");
  return "Nokia Tune. " + (player.playing ? "Воспроизведение" : "Пауза") +
    (sound ? ". Громкость " + player.volume + " из 6" : ". Звук выключен");
}

function render() {
  pixels.fill(0);
  const label = mode === "snake" ? drawSnake() : mode === "sms" ? drawMessage() : drawTone();
  if (statusLine.textContent !== label) {
    statusLine.textContent = label;
    screenCanvas.setAttribute("aria-label", label);
  }
  display();
}
function setSound(enabled) {
  sound = enabled;
  soundButton.setAttribute("aria-checked", String(sound));
  if (sound) audioReady();
  if (output) output.gain.setTargetAtTime(sound ? 1 : 0, audio.currentTime, .005);
  if (mode === "tone") {
    endNote();
    render();
  } else if (sound) beep(988, .08);
}
function switchMode(nextMode) {
  if (mode === "snake" && game.state === "running") gameState("paused");
  if (mode === "tone") stopTone(true);
  mode = nextMode;
  modes.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.mode === mode)));
  sms.saved = false;
  message.hidden = mode !== "sms";
  updateLabels();
  if (mode === "sms") {
    caretMoved();
    focusMessage();
  }
  if (mode === "tone") toggleTone();
  else render();
}

function press(key) {
  const button = keys.querySelector(`[data-key="${key}"]`);
  if (button) {
    button.classList.add("pressed");
    setTimeout(() => button.classList.remove("pressed"), 120);
  }
  const opensTone = mode === "snake" && game.state === "ready" && key === "up";
  if (!opensTone && mode !== "tone" && game.state !== "running") {
    beep(key === "clear" ? 620 : 880, .038);
  }
  if (mode === "snake") snakeKey(key);
  else if (mode === "tone") toneKey(key);
  else smsKey(key);
}

modes.forEach(button => {
  button.addEventListener("click", () => {
    const selected = button.dataset.mode;
    if (mode !== selected) {
      if (selected !== "tone") beep(880);
      switchMode(selected);
    } else if (mode === "sms" && !sms.saved) {
      message.focus({preventScroll: true});
    } else press("ok");
  });
});

keys.addEventListener("click", event => {
  const key = event.target.closest("[data-key]");
  if (key) press(key.dataset.key);
});
keys.addEventListener("pointerdown", event => {
  if (mode === "sms") event.preventDefault();
});

soundButton.addEventListener("click", () => setSound(!sound));

let gesture = null;
lcd.addEventListener("pointerdown", event => {
  if (event.target === message) return;
  gesture = {x: event.clientX, y: event.clientY};
  lcd.setPointerCapture(event.pointerId);
});
lcd.addEventListener("pointercancel", () => { gesture = null; });
lcd.addEventListener("pointerup", event => {
  if (!gesture) return;
  const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
  gesture = null;
  if (mode === "snake" && Math.max(Math.abs(dx), Math.abs(dy)) > 10) {
    press(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "6" : "4") : (dy > 0 ? "8" : "2"));
    return;
  }
  const box = lcd.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width, y = (event.clientY - box.top) / box.height;
  if (mode === "sms" && !sms.saved && y < .76) {
    message.focus({preventScroll: true});
  } else if (mode === "snake" && game.state === "ready" && y > .7 && (x < .22 || x > .78)) {
    press(x < .22 ? "up" : "down");
  } else press("ok");
});

const keyMap = {
  Enter: "ok", " ": "ok", Escape: "clear", Backspace: "clear",
  ArrowRight: "6", ArrowLeft: "4", ArrowUp: "2", ArrowDown: "8",
  w: "2", a: "4", s: "8", d: "6", c: "clear", p: "ok"
};
document.addEventListener("keydown", event => {
  if (instructions.open || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
  const k = event.key;
  const target = event.target;
  const activate = k === "Enter" || k === " ";
  if (activate && target.matches(":focus-visible")) {
    if (target.closest("button")) return;
    if (target.closest("[data-key]")) {
      event.preventDefault();
      if (!event.repeat) press(target.closest("[data-key]").dataset.key);
      return;
    }
  }
  if (mode === "sms" && !sms.saved) {
    if (k === "Escape") {
      event.preventDefault();
      switchMode("snake");
    } else if (k === "Enter") {
      event.preventDefault();
      if (!event.repeat) press("ok");
    } else if (k === "ArrowUp" || k === "ArrowDown") {
      event.preventDefault();
      press(k === "ArrowUp" ? "up" : "down");
    } else if (target !== message) {
      if (k === "Backspace") press("clear");
      else if (k.length === 1) {
        edit(message.selectionStart, message.selectionEnd, k);
        render();
      } else return;
      event.preventDefault();
      focusMessage();
    }
    return;
  }
  let key = keyMap[k] || keyMap[k.toLowerCase()] || (/^[0-9*#]$/.test(k) && k);
  if (mode === "tone" && ["+", "=", "-"].includes(k)) key = k === "-" ? "down" : "up";
  if (!key) return;
  event.preventDefault();
  if (!event.repeat) press(key);
});

function pause() {
  if (mode === "snake" && game.state === "running") gameState("paused");
  if (mode === "tone" && player.playing) {
    stopTone();
    render();
  }
}
$("#help").addEventListener("click", () => {
  pause();
  instructions.showModal();
});
instructions.addEventListener("click", event => {
  if (event.target !== instructions) return;
  const box = instructions.getBoundingClientRect();
  if (event.clientX < box.left || event.clientX > box.right ||
      event.clientY < box.top || event.clientY > box.bottom) instructions.close();
});
instructions.addEventListener("close", focusMessage);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
  else render();
});

// A small locally generated grain tile softens the gradients.
function texture() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = 144;
  const ctx = tile.getContext("2d");
  const noise = ctx.createImageData(144, 144);
  for (let i = 0; i < noise.data.length; i += 4) {
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = Math.random() * 255;
    noise.data[i + 3] = 255;
  }
  ctx.putImageData(noise, 0, 0);
  document.documentElement.style.setProperty("--texture", "url(" + tile.toDataURL() + ")");
}

texture();
render();
setInterval(() => {
  if (document.hidden) return;
  if (mode === "sms" && !sms.saved) render();
  if (mode === "tone" && !player.playing && player.showVolumeUntil) {
    if (performance.now() >= player.showVolumeUntil) player.showVolumeUntil = 0;
    render();
  }
}, 170);
setInterval(() => {
  if (mode === "snake" && game.state === "ready" && !document.hidden) render();
}, 10000);
setInterval(() => {
  if (mode === "tone" && player.playing && !document.hidden) render();
}, 33);
