"use strict";

const lcd = document.querySelector("#lcd");
const display = lcd.getContext("2d");
const phone = document.querySelector(".phone");
const screenStatus = document.querySelector("#screen-status");
const controls = document.querySelector("#controls");
const soundButton = document.querySelector("#sound");
const powerButton = document.querySelector("#power");
const modeButtons = [...document.querySelectorAll("[data-mode]")];
const keys = new Map([...document.querySelectorAll("[data-key]")].map(button => [button.dataset.key, button]));
const modes = ["snake", "sms", "ring"];
const modeNames = ["ЗМЕЙКА", "SMS", "РИНГТОН"];
const ink = "#2c4123";
const dim = "#667b43";

const icons = {
  archive: ["3,2,4,4", "9,2,4,4", "3,8,4,4", "9,8,4,4", "7,12,2,2"],
  snake: ["2,3,7,2", "2,3,2,7", "2,8,10,2", "10,8,2,5", "10,12,4,2", "7,2,3,4", "13,3,2,2"],
  sms: ["2,4,12,1", "2,5,1,7", "13,5,1,7", "2,12,12,1", "3,5,2,1", "5,6,2,1", "7,7,2,1", "9,6,2,1", "11,5,2,1"],
  ring: ["6,3,8,2", "6,4,2,7", "12,4,2,6", "3,10,4,3", "9,9,4,3"],
  sound: ["2,6,3,4", "5,5,2,6", "7,3,1,10", "9,5,1,1", "10,6,1,4", "9,10,1,1", "11,3,1,1", "12,4,1,2", "13,6,1,4", "12,10,1,2", "11,12,1,1"],
  mute: ["2,6,3,4", "5,5,2,6", "7,3,1,10", "10,6,1,1", "13,6,1,1", "11,7,2,2", "10,9,1,1", "13,9,1,1"],
};

function paintIcon(canvas, icon) {
  const context = canvas.getContext("2d");
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#35432a";
  for (const rect of icons[icon]) context.fillRect(...rect.split(",").map(Number));
}

document.querySelectorAll("[data-icon]").forEach(canvas => paintIcon(canvas, canvas.dataset.icon));

const font = {
  A: "0e11111f111111", B: "1e11111e11111e", C: "0f10101010100f", D: "1e11111111111e",
  E: "1f10101e10101f", F: "1f10101e101010", G: "0f10101711110f", H: "1111111f111111",
  I: "0e04040404040e", J: "0702020212120c", K: "11121418141211", L: "1010101010101f",
  M: "111b1515111111", N: "11191915131311", O: "0e11111111110e", P: "1e11111e101010",
  Q: "0e11111115120d", R: "1e11111e141211", S: "0f10100e01011e", T: "1f040404040404",
  U: "1111111111110e", V: "11111111110a04", W: "1111111515150a", X: "11110a040a1111",
  Y: "11110a04040404", Z: "1f01020408101f",
  a: "00000e010f110f", b: "1010161911111e", c: "00000f1010100f", d: "01010d1311110f",
  e: "00000e111f100f", f: "0609081c080808", g: "00000f11110f011e", h: "10101619111111",
  i: "04000c0404040e", j: "0200060202120c", k: "10101214181412", l: "0c04040404040e",
  m: "00001a15151515", n: "00001619111111", o: "00000e1111110e", p: "00001e11111e1010",
  q: "00000f11110f0101", r: "00001619101010", s: "00000f100e011e", t: "08081e08080906",
  u: "0000111111130d", v: "00001111110a04", w: "0000111115150a", x: "0000110a040a11",
  y: "00001111110f011e", z: "00001f0204081f",
  "0": "0e11131519110e", "1": "040c040404040e", "2": "0e11010204081f", "3": "1e01010601011e",
  "4": "02060a121f0202", "5": "1f101e0101110e", "6": "0610101e11110e", "7": "1f010204080808",
  "8": "0e11110e11110e", "9": "0e11110f01020c",
  "А": "A", "Б": "1f10101e11111e", "В": "B", "Г": "1f101010101010", "Д": "0e0a0a0a0a1f11",
  "Е": "E", "Ё": "0a001f101e101f", "Ж": "15150e040e1515", "З": "1e01010601011e",
  "И": "11111315191911", "Й": "0a041113151911", "К": "K", "Л": "07151515151519",
  "М": "M", "Н": "H", "О": "O", "П": "1f111111111111", "Р": "P", "С": "C", "Т": "T", "У": "Y",
  "Ф": "040e1515150e04", "Х": "X", "Ц": "12121212121f01", "Ч": "1111110f010101",
  "Ш": "1515151515151f", "Щ": "15151515151f01", "Ъ": "1808080e09090e", "Ы": "1111111d15151d",
  "Ь": "1010101e11111e", "Э": "1e01010f01011e", "Ю": "1215151d151512", "Я": "0f11110f050911",
  "а": "a", "б": "030c100e11110e", "в": "00001e111e111e", "г": "00001f10101010", "д": "00000e0a0a1f11",
  "е": "e", "ё": "0a000e111f100f", "ж": "0000150e040e15", "з": "00001e0106011e", "и": "00001113151911",
  "й": "0a041113151911", "к": "k", "л": "00000715151519", "м": "0000111b151111",
  "н": "000011111f1111", "о": "o", "п": "00001f11111111", "р": "p", "с": "c", "т": "00001f04040404",
  "у": "y", "ф": "04040e15150e04", "х": "x", "ц": "0000121212121f01", "ч": "000011110f0101",
  "ш": "0000151515151f", "щ": "0000151515151f01", "ъ": "000018080e090e", "ы": "000011111d151d",
  "ь": "000010101e111e", "э": "00001e0107011e", "ю": "000012151d1512", "я": "00000f110f0911",
  ".": "00000000000c0c", ",": "00000000000c08", "!": "04040404040004", "?": "0e110204040004",
  ":": "00000c0c000c0c", ";": "00000c0c000c08", "-": "0000001f000000", "/": "01010204081010",
  "@": "0e11171517100e", "'": "04040000000000", '"': "0a0a0000000000", "(": "02040808080402",
  ")": "08040202020408", "+": "0004041f040400", "=": "00001f001f0000", "*": "00150e1f0e1500",
  "#": "0a0a1f0a1f0a0a", "&": "0c12140815120d", "_": "0000000000001f", "%": "19190204081313",
  "^": "040a1100000000",
  " ": "00000000000000",
};

const glyphs = Object.fromEntries(Object.entries(font).map(([letter, code]) => [
  letter, (font[code] || code).match(/../g).map(row => parseInt(row, 16)),
]));

function pixel(x, y, width = 1, height = 1, color = ink) {
  display.fillStyle = color;
  display.fillRect(x, y, width, height);
}

function line(x, y, endX, endY, color = ink) {
  const steps = Math.max(Math.abs(endX - x), Math.abs(endY - y), 1);
  for (let i = 0; i <= steps; i++) {
    pixel(Math.round(x + (endX - x) * i / steps), Math.round(y + (endY - y) * i / steps), 1, 1, color);
  }
}

function label(value, x, y, { scale = 1, align = "left", color = ink } = {}) {
  const width = (value.length * 6 - 1) * scale;
  let start = x - (align === "center" ? Math.floor(width / 2) : align === "right" ? width : 0);
  for (const letter of value) {
    (glyphs[letter] || glyphs["?"]).forEach((row, rowIndex) => {
      for (let bit = 0; bit < 5; bit++) {
        if (row & (16 >> bit)) pixel(start + bit * scale, y + rowIndex * scale, scale, scale, color);
      }
    });
    start += 6 * scale;
  }
}

function softLabel(value) {
  const width = value.length * 6 + 4;
  const x = Math.floor((84 - width) / 2);
  pixel(x, 38, width, 10);
  label(value, 42, 40, { align: "center", color: "#c5d889" });
}

const pixelGrid = document.createElement("canvas");
pixelGrid.width = lcd.width;
pixelGrid.height = lcd.height;
const grid = pixelGrid.getContext("2d");
grid.fillStyle = "#435b2513";
for (let y = 0; y < lcd.height; y++) {
  for (let x = y % 2; x < lcd.width; x += 2) grid.fillRect(x, y, 1, 1);
}

function drawHome() {
  line(2, 1, 5, 4);
  line(8, 1, 5, 4);
  pixel(5, 3, 1, 6);
  for (let i = 0; i < 4; i++) pixel(9 + i * 3, 8 - i * 2, 2, 2 + i * 2);
  pixel(71, 2, 10, 7);
  pixel(81, 4, 2, 3);
  pixel(72, 3, 8, 5, "#bbce7a");
  pixel(73, 4, 6, 3);
  const time = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  label(time, 42, 2, { align: "center" });
  label("NOKIA", 42, 17, { align: "center", scale: 2 });
  softLabel("МЕНЮ");
}

function drawMenu() {
  label("МЕНЮ", 1, 0);
  label((menuIndex + 1) + "/3", 83, 0, { align: "right" });
  modeNames.forEach((name, index) => {
    const y = 10 + index * 9;
    if (index === menuIndex) pixel(0, y - 1, 84, 9);
    label(name, 6, y, { color: index === menuIndex ? "#c5d889" : ink });
  });
  softLabel("ВЫБРАТЬ");
}

function recall(key, fallback) {
  try {
    return localStorage.getItem("retro3310-" + key) ?? fallback;
  } catch {
    return fallback;
  }
}

function remember(key, value) {
  try {
    localStorage.setItem("retro3310-" + key, value);
  } catch {
    // All modes also work without storage.
  }
}

let view = "home";
let menuIndex = 0;
let powered = true;
let soundEnabled = recall("sound", "on") !== "off";

const standardControls = controls.innerHTML;
const modeControls = {
  snake: "<kbd>↑</kbd><kbd>↓</kbd><kbd>←</kbd><kbd>→</kbd><span>или 2 / 4 / 6 / 8</span><kbd>Enter</kbd><span>старт / пауза</span><kbd>Esc</kbd><span>назад</span>",
  sms: "<kbd>*</kbd><span>язык</span><kbd>#</kbd><span>регистр</span><kbd>C / ⌫</kbd><span>стереть</span><kbd>Esc</kbd><span>назад</span>",
  ring: "<kbd>Enter</kbd><span>играть / пауза</span><kbd>Esc</kbd><span>назад</span>",
};

function announce(message) {
  screenStatus.textContent = message;
}

function changeView(next) {
  if (view === "snake" && next !== "snake") pauseSnake();
  if (view === "ring" && next !== "ring") stopTune();
  if (view === "sms" && next !== "sms") {
    commitTap();
    review = false;
  }
  view = next;
  updateKeyLabels();
  modeButtons.forEach(button => button.setAttribute("aria-pressed", String(powered && button.dataset.mode === view)));
  controls.innerHTML = modeControls[view] || standardControls;
  const announcements = {
    home: "Главный экран. Нажмите Выбрать, чтобы открыть меню.",
    menu: "Меню. " + modeNames[menuIndex],
    snake: snake.status === "paused" ? "Змейка. Нажмите Выбрать, чтобы продолжить." : "Змейка. Нажмите Выбрать, чтобы начать.",
    sms: "Набор SMS. Можно печатать на клавиатуре. Звёздочка меняет язык, решётка меняет регистр.",
    ring: "Nokia Tune. Нажмите Выбрать для воспроизведения.",
  };
  announce(powered ? announcements[view] : "Телефон выключен.");
  render();
}

function setPower(on) {
  powered = on;
  powerButton.setAttribute("aria-pressed", String(on));
  phone.classList.toggle("is-off", !on);
  changeView("home");
}

function openMode(mode) {
  if (!powered) setPower(true);
  menuIndex = modes.indexOf(mode);
  changeView(mode);
}

const boardWidth = 20;
const boardHeight = 7;
const directions = {
  up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0],
};
const snake = {
  status: "ready",
  body: [[7, 3], [6, 3], [5, 3]],
  food: [13, 3],
  direction: directions.right,
  nextDirection: directions.right,
  score: 0,
  best: Number(recall("record", 0)) || 0,
  timer: 0,
};

function drawSnake() {
  label(String(snake.score).padStart(2, "0"), 1, 0);
  label("РЕК " + snake.best, 83, 0, { align: "right" });
  pixel(0, 9, 84, 1, dim);
  pixel(0, 39, 84, 1, dim);
  pixel(0, 10, 1, 29, dim);
  pixel(83, 10, 1, 29, dim);
  for (const [x, y] of snake.body) pixel(3 + 4 * x, 11 + 4 * y, 3, 3);
  if (snake.food) {
    const [foodX, foodY] = snake.food;
    pixel(4 + 4 * foodX, 11 + 4 * foodY, 1, 3);
    pixel(3 + 4 * foodX, 12 + 4 * foodY, 3, 1);
  }
  const action = { ready: "СТАРТ", playing: "ПАУЗА", paused: "ДАЛЕЕ", lost: "ЕЩЁ РАЗ", won: "ПОБЕДА" };
  label(action[snake.status], 42, 41, { align: "center" });
  if (snake.status === "lost" || snake.status === "paused" || snake.status === "won") {
    const message = { lost: "КОНЕЦ", paused: "ПАУЗА", won: "ПОБЕДА" }[snake.status];
    pixel(22, 18, 40, 12, "#bccf7e");
    label(message, 42, 20, { align: "center" });
  }
}

function placeFood() {
  const free = [];
  for (let y = 0; y < boardHeight; y++) {
    for (let x = 0; x < boardWidth; x++) {
      if (!snake.body.some(([bodyX, bodyY]) => x === bodyX && y === bodyY)) free.push([x, y]);
    }
  }
  return free[Math.floor(Math.random() * free.length)] || null;
}

function scheduleSnake() {
  clearTimeout(snake.timer);
  snake.timer = setTimeout(stepSnake, Math.max(75, 235 - snake.score * 9));
}

function startSnake() {
  if (snake.status !== "paused") {
    snake.body = [[7, 3], [6, 3], [5, 3]];
    snake.score = 0;
    snake.direction = directions.right;
    snake.nextDirection = directions.right;
    snake.food = placeFood();
  }
  snake.status = "playing";
  announce("Змейка в игре.");
  scheduleSnake();
}

function pauseSnake() {
  if (snake.status !== "playing") return;
  clearTimeout(snake.timer);
  snake.status = "paused";
  announce("Змейка на паузе.");
}

function stepSnake() {
  const [headX, headY] = snake.body[0];
  const [dx, dy] = snake.direction = snake.nextDirection;
  const x = headX + dx;
  const y = headY + dy;
  const ate = x === snake.food?.[0] && y === snake.food[1];
  const checkedBody = ate ? snake.body : snake.body.slice(0, -1);
  const collision = x < 0 || y < 0 || x >= boardWidth || y >= boardHeight
    || checkedBody.some(([bodyX, bodyY]) => x === bodyX && y === bodyY);

  if (collision) {
    snake.status = "lost";
    announce("Игра окончена. Счёт " + snake.score + ". Нажмите Выбрать для новой игры.");
    beep(190, .16);
  } else {
    snake.body.unshift([x, y]);
    if (ate) {
      snake.score++;
      if (snake.score > snake.best) {
        snake.best = snake.score;
        remember("record", snake.best);
      }
      snake.food = placeFood();
      if (!snake.food) {
        snake.status = "won";
        announce("Победа! Счёт " + snake.score + ".");
      }
      beep(760, .08);
    } else {
      snake.body.pop();
    }
  }

  if (snake.status === "playing") scheduleSnake();
  render();
}

function steerSnake(direction) {
  if (snake.status === "ready") startSnake();
  if (snake.status !== "playing") return;
  const next = directions[direction];
  if (next[0] !== -snake.direction[0] || next[1] !== -snake.direction[1]) snake.nextDirection = next;
}

const alphabets = {
  RU: [" 0", ".,!?-:;()1", "АБВГ2", "ДЕЁЖЗ3", "ИЙКЛ4", "МНОП5", "РСТУ6", "ФХЦЧ7", "ШЩЪЫ8", "ЬЭЮЯ9"],
  EN: [" 0", ".,!?-:;()1", "ABC2", "DEF3", "GHI4", "JKL5", "MNO6", "PQRS7", "TUV8", "WXYZ9"],
};
const smsLimit = 160;
const smsColumns = 13;
const keypadLabels = [...document.querySelectorAll(".number small")].map(element => ({
  element, key: element.parentElement.dataset.key, original: element.textContent,
}));
let draft = recall("draft", "").slice(0, smsLimit);
let language = "RU";
let caps = true;
let tap = null;
let tapTimer = 0;
let review = false;
let smsScroll = 0;

function updateKeyLabels() {
  for (const { element, key, original } of keypadLabels) {
    if (view === "sms" && /^[2-9]$/.test(key)) {
      element.textContent = alphabets[language][Number(key)].slice(0, -1);
    } else {
      element.textContent = original;
    }
  }
}

function smsLines(value) {
  const lines = [];
  for (const paragraph of value.split("\n")) {
    if (!paragraph.length) lines.push("");
    for (let i = 0; i < paragraph.length; i += smsColumns) lines.push(paragraph.slice(i, i + smsColumns));
  }
  return lines;
}

function drawSms() {
  const heading = review ? "SMS" : language[0] + (caps ? language[1] : language[1].toLowerCase());
  label(heading, 1, 0);
  label(draft.length + "/160", 83, 0, { align: "right" });
  pixel(0, 8, 84, 1, dim);
  const lines = smsLines(draft);
  if (!review && !tap && lines.at(-1).length === smsColumns) lines.push("");
  const firstLine = review ? smsScroll : Math.max(0, lines.length - 3);
  lines.slice(firstLine, firstLine + 3).forEach((part, index) => label(part, 1, 11 + index * 9));

  if (!review && draft.length < smsLimit) {
    const length = lines.at(-1).length;
    const cursor = tap ? Math.max(0, length - 1) : length;
    pixel(1 + cursor * 6, 18 + (lines.length - firstLine - 1) * 9, 5, 1);
  }
  if (review && firstLine > 0) label("^", 83, 11, { align: "right" });
  if (review && firstLine + 3 < lines.length) label("v", 83, 29, { align: "right" });
  softLabel(review ? "РЕДАКТ." : "ГОТОВО");
}

function commitTap() {
  clearTimeout(tapTimer);
  tap = null;
}

function updateDraft(value) {
  draft = value.slice(0, smsLimit);
  remember("draft", draft);
}

function tapDigit(key) {
  const options = alphabets[language][Number(key)];
  if (tap?.key === key) {
    tap.index = (tap.index + 1) % options.length;
  } else {
    commitTap();
    if (draft.length >= smsLimit) return;
    tap = { key, index: 0 };
    draft += " ";
  }
  let character = options[tap.index];
  if (!caps) character = character.toLowerCase();
  updateDraft(draft.slice(0, -1) + character);
  clearTimeout(tapTimer);
  tapTimer = setTimeout(() => {
    commitTap();
    render();
  }, 720);
}

function handleSms(key) {
  if (key === "select") {
    commitTap();
    review = !review;
    smsScroll = 0;
    announce(review ? "Сообщение сохранено. " + (draft || "Черновик пуст.") : "Редактирование SMS.");
  } else if (review) {
    if (key === "clear") review = false;
    if (key === "up") smsScroll = Math.max(0, smsScroll - 1);
    if (key === "down") smsScroll = Math.min(Math.max(0, smsLines(draft).length - 3), smsScroll + 1);
  } else if (/^[0-9]$/.test(key)) {
    tapDigit(key);
  } else if (key === "*") {
    commitTap();
    language = language === "RU" ? "EN" : "RU";
    updateKeyLabels();
    announce(language === "RU" ? "Русский набор." : "Латинский набор.");
  } else if (key === "#") {
    commitTap();
    caps = !caps;
    announce(caps ? "Верхний регистр." : "Нижний регистр.");
  } else if (key === "clear") {
    commitTap();
    if (draft) updateDraft(draft.slice(0, -1));
    else changeView("menu");
  }
}

let audioContext;
let audioOutput;

function audio() {
  if (!audioContext && window.AudioContext) {
    audioContext = new AudioContext();
    audioOutput = audioContext.createGain();
    audioOutput.gain.value = soundEnabled ? 1 : 0;
    audioOutput.connect(audioContext.destination);
  }
  if (audioContext?.state === "suspended") audioContext.resume().catch(() => {});
  return audioContext;
}

function tone(frequency, duration, volume) {
  const context = audio();
  if (!context) return null;
  const oscillator = context.createOscillator();
  const envelope = context.createGain();
  const start = context.currentTime;
  oscillator.type = "square";
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + .008);
  envelope.gain.setValueAtTime(volume, start + Math.max(.009, duration - .045));
  envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
  oscillator.connect(envelope);
  envelope.connect(audioOutput);
  oscillator.start(start);
  oscillator.stop(start + duration);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
  return oscillator;
}

function beep(frequency, duration) {
  if (soundEnabled) tone(frequency, duration, .025);
}

function updateSound() {
  soundButton.setAttribute("aria-pressed", String(soundEnabled));
  document.querySelector("#sound-label").textContent = soundEnabled ? "Звук включён" : "Звук выключен";
  paintIcon(soundButton.querySelector("canvas"), soundEnabled ? "sound" : "mute");
  if (audioOutput) audioOutput.gain.setTargetAtTime(soundEnabled ? 1 : 0, audioContext.currentTime, .02);
}

const melody = [
  [76, 1], [74, 1], [66, 2], [68, 2], [73, 1], [71, 1], [62, 2],
  [64, 2], [71, 1], [69, 1], [61, 2], [64, 2], [69, 4],
];
const beat = 155;
const totalUnits = melody.reduce((sum, [, units]) => sum + units, 0);
const ring = { status: "ready", position: 0, elapsed: 0, progress: 0, timer: 0, frame: 0, voice: null };

function drawRing() {
  label("NOKIA TUNE", 42, 0, { align: "center" });
  pixel(1, 9, 82, 1, dim);
  pixel(1, 32, 82, 1, dim);
  for (let x = 2; x < 83; x += 3) pixel(x, 21, 1, 1, dim);
  const current = melody[ring.position]?.[0] ?? 69;
  const phase = ring.status === "playing" ? ring.elapsed / 31 : 0;
  let previousY = 21;
  for (let x = 2; x < 83; x++) {
    const envelope = Math.sin(Math.PI * (x - 2) / 81);
    const amplitude = ring.status === "playing" ? 6 + 3 * Math.sin(x / 8 + phase / 3) : 5;
    const y = 21 + Math.round(amplitude * envelope * Math.sin(x * (current - 58) / 18 + phase));
    if (x > 2) line(x - 1, previousY, x, y);
    previousY = y;
  }
  pixel(1, 35, 82, 1, dim);
  pixel(1, 34, Math.round(82 * ring.progress), 3);
  softLabel(ring.status === "playing" ? "ПАУЗА" : ring.status === "paused" ? "ДАЛЕЕ" : "ИГРАТЬ");
}

function stopTune(status = "ready") {
  clearTimeout(ring.timer);
  cancelAnimationFrame(ring.frame);
  if (ring.voice && audioContext) ring.voice.stop(audioContext.currentTime);
  ring.voice = null;
  ring.status = status;
  if (status === "ready") {
    ring.position = 0;
    ring.elapsed = 0;
    ring.progress = 0;
  }
}

function playNote(offset = 0) {
  const [midi, length] = melody[ring.position];
  const duration = length * beat;
  const started = performance.now() - offset;
  const completedUnits = melody.slice(0, ring.position).reduce((sum, [, units]) => sum + units, 0);
  const frequency = 440 * 2 ** ((midi - 69) / 12);
  if (duration - offset > 29) ring.voice = tone(frequency, (duration - offset - 15) / 1000, .045);

  function animate(now) {
    ring.elapsed = Math.min(duration, now - started);
    ring.progress = (completedUnits + ring.elapsed / beat) / totalUnits;
    render();
    ring.frame = requestAnimationFrame(animate);
  }

  ring.frame = requestAnimationFrame(animate);
  ring.timer = setTimeout(() => {
    cancelAnimationFrame(ring.frame);
    ring.voice = null;
    ring.position++;
    ring.elapsed = 0;
    if (ring.position < melody.length) {
      playNote();
    } else {
      ring.status = "finished";
      ring.progress = 1;
      announce("Мелодия завершилась. Нажмите Выбрать для повтора.");
      render();
    }
  }, duration - offset);
}

function toggleTune() {
  if (ring.status === "playing") {
    stopTune("paused");
    announce("Мелодия на паузе.");
  } else {
    if (ring.status !== "paused") stopTune();
    ring.status = "playing";
    announce("Играет Nokia Tune.");
    playNote(ring.elapsed);
  }
}

function render() {
  display.clearRect(0, 0, 84, 48);
  if (!powered) return;
  display.drawImage(pixelGrid, 0, 0);
  const frames = { home: drawHome, menu: drawMenu, snake: drawSnake, sms: drawSms, ring: drawRing };
  frames[view]();
}

function goBack() {
  if (view === "sms" && review) {
    review = false;
    announce("Редактирование SMS.");
    render();
  } else {
    changeView(view === "menu" || view === "home" ? "home" : "menu");
  }
}

function handleKey(key) {
  if (!powered) return;
  if (key === "back") {
    goBack();
    return;
  }
  if (view === "sms") {
    handleSms(key);
  } else if (key === "clear") {
    goBack();
  } else if (view === "home" && ["select", "up", "down"].includes(key)) {
    changeView("menu");
  } else if (view === "menu") {
    if (key === "select") openMode(modes[menuIndex]);
    if (["up", "down", "left", "right", "2", "8"].includes(key)) {
      const previous = ["up", "left", "2"].includes(key);
      menuIndex = (menuIndex + (previous ? modes.length - 1 : 1)) % modes.length;
      announce("Меню. " + modeNames[menuIndex]);
    }
  } else if (view === "snake") {
    const keypadDirection = { "2": "up", "4": "left", "6": "right", "8": "down" };
    if (key === "select") {
      if (snake.status === "playing") pauseSnake();
      else startSnake();
    } else if (directions[key] || keypadDirection[key]) {
      steerSnake(keypadDirection[key] || key);
    }
  } else if (view === "ring" && key === "select") {
    toggleTune();
  }
  render();
}

for (const [key, button] of keys) button.addEventListener("click", () => handleKey(key));
for (const button of modeButtons) {
  button.addEventListener("click", () => {
    openMode(button.dataset.mode);
    keys.get("select").focus({ preventScroll: true });
    if (matchMedia("(max-width: 750px)").matches) {
      const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
      phone.scrollIntoView({ block: "nearest", behavior: reducedMotion ? "instant" : "smooth" });
    }
  });
}
powerButton.addEventListener("click", () => setPower(!powered));
soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  remember("sound", soundEnabled ? "on" : "off");
  updateSound();
});

const keyboardKeys = {
  Enter: "select", Escape: "back", Backspace: "clear",
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
};

const keyFlashes = new Map();
document.addEventListener("keydown", event => {
  if (!powered || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  if (event.target instanceof HTMLButtonElement && event.key === "Enter" && event.target.matches(":focus-visible")) return;

  const key = keyboardKeys[event.key] || (/^[0-9*#]$/.test(event.key) ? event.key : "");
  if (key) {
    event.preventDefault();
    if (event.repeat && ["select", "back", "*", "#"].includes(key)) return;
    const button = keys.get(key);
    if (button) {
      button.classList.add("pressed");
      clearTimeout(keyFlashes.get(button));
      keyFlashes.set(button, setTimeout(() => button.classList.remove("pressed"), 120));
    }
    handleKey(key);
  } else if (view === "sms" && !review && event.key.length === 1 && Object.hasOwn(glyphs, event.key)) {
    event.preventDefault();
    commitTap();
    updateDraft(draft + event.key);
    render();
  }
});

updateSound();
changeView("home");
setInterval(() => {
  if (powered && view === "home") render();
}, 15000);
