"use strict";

const byId = (id) => document.getElementById(id);
const canvas = byId("screen");
const pixels = canvas.getContext("2d");
const phone = byId("phone");
const stage = byId("stage");
const lcd = byId("lcd");
const smsInput = byId("sms-input");
const modeCards = [...document.querySelectorAll(".mode-card")];
const digitKeys = [...document.querySelectorAll(".digit-key")];
const modeIds = ["snake", "sms", "tone"];
const modeLabels = ["Змейка", "Сообщения", "Рингтон"];
const ink = "#293b20";
const dimInk = "#748b4e";
const lightInk = "#c8d887";

const icons = {
  phone: [
    ".....######", "....########", "....##....##", "....##.##.##",
    "....##....##", "....########", "....##....##", "....##....##",
    "....########", "....##.##.##", "....########", "....##.##.##",
    "....########", ".....######",
  ],
  snake: [
    "", "", ".......######", "......########", "......##....###", "......##....#.#",
    "......##....###", "..######", ".#######", ".##..........#", ".##.........###",
    ".##..........#", ".##########", "..#########",
  ],
  sms: [
    "", "", "", ".##############", ".##..........##", ".###........###",
    ".#.##......##.#", ".#..##....##..#", ".#...##..##...#", ".#....####....#",
    ".#............#", ".#............#", ".##############",
  ],
  tone: [
    "", "..##", "..##", "..##..##", "..##..##......##", "..##..##......##",
    "..##..##..##..##", "..##..##..##..##", "..##..##..##..##",
    "..##..##..##..##", "..##..##..##..##", "..##..##..##..##", "..##..##..##..##",
  ],
  sound: [
    "", "", ".......#...#", "......##....#", ".....###..#..#", "..######...#..#",
    "..######.#..#.#", "..######.#..#.#", "..######...#..#",
    ".....###..#..#", "......##....#", ".......#...#",
  ],
  muted: [
    "", "", ".......#", "......##", ".....###", "..######..#...#",
    "..######...#.#", "..######....#", "..######...#.#",
    ".....###..#...#", "......##", ".......#",
  ],
  light: [
    ".......#", ".......#", "..#.........#", "...#..###..#", ".....#####",
    "....##...##", "...###...###", "###.#.....#.###", "...###...###",
    "....##...##", ".....#####", "...#..###..#", "..#.........#", ".......#", ".......#",
  ],
  keyboard: [
    "", "", "", "", "################", "#..............#", "#.#.#.#.#.#.#..#",
    "#..............#", "#.#.#.#.#.#.#..#", "#..............#", "#...########...#",
    "#..............#", "################",
  ],
};

function paintIcon(element, name) {
  const context = element.getContext("2d");
  context.clearRect(0, 0, 16, 16);
  context.fillStyle = getComputedStyle(element).color;
  icons[name].forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] === "#") context.fillRect(x, y, 1, 1);
    }
  });
}

const font = {
  " ": [0, 0, 0, 0, 0, 0, 0],
  "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31], "3": [30, 1, 1, 14, 1, 1, 30],
  "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 16, 30, 1, 1, 30],
  "6": [6, 8, 16, 30, 17, 17, 14], "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 2, 12],
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  Б: [31, 16, 16, 30, 17, 17, 30], Г: [31, 16, 16, 16, 16, 16, 16],
  Д: [6, 10, 10, 10, 10, 31, 17], Ё: [10, 31, 16, 30, 16, 16, 31],
  Ж: [21, 21, 14, 4, 14, 21, 21], З: [14, 17, 1, 6, 1, 17, 14],
  И: [17, 17, 19, 21, 25, 17, 17], Й: [10, 4, 17, 19, 21, 25, 17],
  Л: [7, 9, 9, 9, 9, 9, 17], П: [31, 17, 17, 17, 17, 17, 17],
  У: [17, 17, 17, 15, 1, 17, 14], Ф: [4, 14, 21, 21, 21, 14, 4],
  Ц: [18, 18, 18, 18, 18, 31, 1], Ч: [17, 17, 17, 15, 1, 1, 1],
  Ш: [21, 21, 21, 21, 21, 21, 31], Щ: [21, 21, 21, 21, 21, 31, 1],
  Ъ: [24, 8, 8, 14, 9, 9, 14], Ы: [17, 17, 17, 29, 21, 21, 29],
  Ь: [16, 16, 16, 30, 17, 17, 30], Э: [14, 17, 1, 7, 1, 17, 14],
  Ю: [18, 21, 21, 29, 21, 21, 18], Я: [15, 17, 17, 15, 5, 9, 17],
  ".": [0, 0, 0, 0, 0, 12, 12], ",": [0, 0, 0, 0, 0, 4, 8],
  "!": [4, 4, 4, 4, 4, 0, 4], "?": [14, 17, 1, 2, 4, 0, 4],
  ":": [0, 4, 4, 0, 4, 4, 0], ";": [0, 4, 4, 0, 4, 4, 8],
  "+": [0, 4, 4, 31, 4, 4, 0], "-": [0, 0, 0, 31, 0, 0, 0],
  "/": [1, 1, 2, 4, 8, 16, 16], "*": [0, 21, 14, 31, 14, 21, 0],
  "#": [10, 10, 31, 10, 31, 10, 10], "@": [14, 17, 23, 21, 23, 16, 14],
  "(": [2, 4, 8, 8, 8, 4, 2], ")": [8, 4, 2, 2, 2, 4, 8],
  '"': [10, 10, 10, 0, 0, 0, 0], "'": [4, 4, 8, 0, 0, 0, 0],
};

const tinyFont = {
  " ": "00000", "?": "71202", "0": "75557", "1": "26227", "2": "71747",
  "3": "71717", "4": "55711", "5": "74717", "6": "74757", "7": "71122",
  "8": "75757", "9": "75717", ":": "02020", "/": "11244", "-": "00700",
  A: "25755", B: "65656", C: "34443", E: "74647", F: "74644", H: "55755",
  I: "72227", K: "55655", M: "57755", N: "55775", O: "25552", P: "75644",
  R: "65655", S: "34216", T: "72222", U: "55557", X: "55255",
  Б: "74656", Г: "74444", Д: "32275", Ё: "57647", Ж: "55755", З: "61216",
  И: "55775", Й: "25775", Л: "31115", П: "75555", У: "55716", Ф: "27772",
  Ц: "55571", Ч: "55311", Ш: "55577", Щ: "55571", Ъ: "62323", Ы: "55757",
  Ь: "44656", Э: "61316", Ю: "57775", Я: "75355",
};

const lookalikes = { А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", Х: "X" };

function print(text, x, y, { tiny = false, align = "left", color = ink } = {}) {
  const glyphs = tiny ? tinyFont : font;
  const width = tiny ? 3 : 5;
  const letters = Array.from(text.toUpperCase());
  const lineWidth = letters.length * (width + 1) - 1;
  if (align === "center") x -= Math.floor(lineWidth / 2);
  if (align === "right") x -= lineWidth;
  pixels.fillStyle = color;

  for (const letter of letters) {
    const rows = glyphs[letter] || glyphs[lookalikes[letter]] || glyphs["?"];
    for (let row = 0; row < rows.length; row++) {
      for (let column = 0; column < width; column++) {
        if (Number(rows[row]) & (1 << (width - 1 - column))) {
          pixels.fillRect(x + column, y + row, 1, 1);
        }
      }
    }
    x += width + 1;
  }
}

function numberPair(value) {
  return String(value).padStart(2, "0");
}

function softLabel(label) {
  print(label, 42, 42, { tiny: true, align: "center" });
}

const readLocal = (key, fallback) => {
  try {
    return localStorage.getItem("nokia3310." + key) ?? fallback;
  } catch {
    return fallback;
  }
};

function saveLocal(key, value) {
  try {
    localStorage.setItem("nokia3310." + key, value);
    return true;
  } catch {
    return false;
  }
}

const alphabet = {
  ru: { 2: "АБВГ", 3: "ДЕЁЖЗ", 4: "ИЙКЛ", 5: "МНОП", 6: "РСТУ", 7: "ФХЦЧ", 8: "ШЩЪЫ", 9: "ЬЭЮЯ" },
  en: { 2: "ABC", 3: "DEF", 4: "GHI", 5: "JKL", 6: "MNO", 7: "PQRS", 8: "TUV", 9: "WXYZ" },
};

const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const keyboardDirections = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  w: "up", s: "down", a: "left", d: "right", ц: "up", ы: "down", ф: "left", в: "right",
  2: "up", 8: "down", 4: "left", 6: "right",
};
const field = { columns: 20, rows: 9, cell: 4, x: 2, y: 10 };
const smsLimit = 160;
const tapDelay = 900;

const theme = [
  [76, 0.5], [74, 0.5], [66, 1], [68, 1], [73, 0.5], [71, 0.5],
  [62, 1], [64, 1], [71, 0.5], [69, 0.5], [61, 1], [64, 1], [69, 2],
];
let duration = 0;
const notes = [];
for (let repeat = 0; repeat < 2; repeat++) {
  if (repeat) duration += 0.55;
  theme.forEach(([pitch, beats], index) => {
    const length = beats * 0.34;
    notes.push({ pitch, length, start: duration, index });
    duration += length;
  });
}

const state = {
  powered: true,
  backlight: true,
  sound: true,
  screen: "home",
  menuIndex: 0,
};

const sms = {
  value: readLocal("sms", "").slice(0, smsLimit),
  lang: "ru",
  tap: null,
  tapTimer: 0,
  message: "",
};

const game = {
  status: "ready",
  best: Number(readLocal("best", "0")) || 0,
  timer: 0,
};

const tone = {
  playing: false,
  position: 0,
  startAt: 0,
  frame: 0,
  context: null,
  voice: null,
  audioVersion: 0,
};

function drawHome() {
  const now = new Date();
  pixels.fillStyle = ink;
  pixels.fillRect(3, 6, 2, 2);
  pixels.fillRect(6, 4, 2, 4);
  pixels.fillRect(9, 2, 2, 6);
  pixels.fillRect(12, 1, 2, 7);
  print(numberPair(now.getHours()) + ":" + numberPair(now.getMinutes()), 42, 2, { tiny: true, align: "center" });
  pixels.fillRect(68, 2, 12, 6);
  pixels.fillRect(80, 4, 1, 2);
  pixels.clearRect(69, 3, 10, 4);
  for (let x = 70; x <= 76; x += 3) pixels.fillRect(x, 4, 2, 2);

  pixels.fillStyle = dimInk;
  pixels.fillRect(3, 10, 78, 1);
  pixels.fillStyle = ink;
  pixels.fillRect(19, 29, 17, 4);
  pixels.fillRect(32, 18, 4, 12);
  pixels.fillRect(33, 18, 20, 4);
  pixels.fillRect(49, 20, 4, 10);
  pixels.fillRect(50, 26, 13, 4);
  pixels.fillRect(60, 25, 5, 6);
  pixels.clearRect(63, 26, 1, 1);
  pixels.fillRect(71, 21, 1, 3);
  pixels.fillRect(70, 22, 3, 1);
  softLabel("МЕНЮ");
}

function drawMenu() {
  print("МЕНЮ", 42, 2, { tiny: true, align: "center" });
  modeLabels.forEach((label, index) => {
    const y = 10 + index * 10;
    if (index === state.menuIndex) {
      pixels.fillStyle = ink;
      pixels.fillRect(2, y, 80, 9);
      pixels.fillStyle = lightInk;
      pixels.fillRect(5, y + 3, 1, 3);
      pixels.fillRect(6, y + 4, 1, 1);
    }
    print(label, 10, y + 1, { color: index === state.menuIndex ? lightInk : ink });
  });
  softLabel("ВЫБРАТЬ");
}

function drawSnake() {
  print("СЧЁТ " + game.score, 3, 1, { tiny: true });
  print("РЕК " + game.best, 81, 1, { tiny: true, align: "right" });
  pixels.strokeStyle = ink;
  pixels.strokeRect(1.5, 9.5, field.columns * field.cell + 1, field.rows * field.cell + 1);
  pixels.fillStyle = dimInk;
  for (let y = 0; y < field.rows; y++) {
    for (let x = 0; x < field.columns; x++) {
      if ((x + y) % 2 === 0) pixels.fillRect(field.x + x * field.cell + 1, field.y + y * field.cell + 1, 1, 1);
    }
  }

  pixels.fillStyle = ink;
  if (game.food) {
    const foodX = field.x + game.food.x * field.cell;
    const foodY = field.y + game.food.y * field.cell;
    pixels.fillRect(foodX + 1, foodY, 2, 4);
    pixels.fillRect(foodX, foodY + 1, 4, 2);
  }
  game.body.forEach(({ x, y }, index) => {
    const left = field.x + x * field.cell;
    const top = field.y + y * field.cell;
    pixels.fillRect(left, top, field.cell, field.cell);
    if (index === 0) {
      pixels.clearRect(left + 2, top + 1, 1, 1);
      pixels.clearRect(left + 2, top + 2, 1, 1);
    } else {
      pixels.clearRect(left + 1, top + 1, 1, 1);
    }
  });

  if (game.status === "running") return;
  const messages = {
    ready: ["ЗМЕЙКА", "СТАРТ"],
    paused: ["ПАУЗА", "ПРОДОЛЖИТЬ"],
    over: ["КОНЕЦ ИГРЫ", "ПОВТОР"],
    won: ["ПОБЕДА!", "ПОВТОР"],
  };
  const [title, action] = messages[game.status];
  pixels.fillStyle = lightInk;
  pixels.fillRect(6, 16, 72, 24);
  pixels.strokeRect(6.5, 16.5, 71, 23);
  print(title, 42, 20, { align: "center" });
  print(action, 42, 32, { tiny: true, align: "center" });
}

function drawSms() {
  print("SMS " + sms.lang, 3, 1, { tiny: true });
  print(sms.value.length + "/" + smsLimit, 81, 1, { tiny: true, align: "right" });
  pixels.fillStyle = dimInk;
  pixels.fillRect(3, 8, 78, 1);

  if (!sms.value) {
    print("ПИШИТЕ SMS", 42, 21, { align: "center" });
  } else {
    const lines = [""];
    for (const char of sms.value) {
      if (char === "\n") {
        lines.push("");
      } else {
        if (Array.from(lines[lines.length - 1]).length === 13) lines.push("");
        lines[lines.length - 1] += char;
      }
    }
    const last = lines[lines.length - 1];
    if (!sms.tap && Array.from(last).length === 13) lines.push("");
    const visible = lines.slice(-4);
    visible.forEach((line, index) => print(line, 3, 10 + index * 8));
    const length = Array.from(visible[visible.length - 1]).length;
    const column = sms.tap ? Math.max(0, length - 1) : length;
    pixels.fillStyle = ink;
    pixels.fillRect(3 + 6 * column, 17 + (visible.length - 1) * 8, 5, 1);
  }

  print("НАЗАД", 3, 42, { tiny: true });
  print(sms.message || "СОХРАНИТЬ", 81, 42, { tiny: true, align: "right" });
}

function elapsedTone() {
  return tone.playing ? Math.min(duration, (performance.now() - tone.startAt) / 1000) : tone.position;
}

function formatTime(seconds) {
  return Math.floor(seconds / 60) + ":" + numberPair(Math.floor(seconds) % 60);
}

function drawTone(position) {
  const current = notes.find((note) => position >= note.start && position < note.start + note.length);
  print("РИНГТОН", 3, 1, { tiny: true });
  print(formatTime(position), 81, 1, { tiny: true, align: "right" });
  pixels.fillStyle = dimInk;
  for (const y of [12, 19, 26]) {
    for (let x = 3; x < 82; x += 4) pixels.fillRect(x, y, 1, 1);
  }
  pixels.fillRect(3, 37, 78, 1);

  theme.forEach(([pitch], index) => {
    const x = 4 + index * 6;
    const active = current?.index === index && tone.playing;
    const decay = active ? (position - current.start) / current.length : 0;
    const height = 5 + Math.round((pitch - 61) * 0.83) + (active ? Math.round((1 - decay) * 8) : 0);
    pixels.fillStyle = active ? ink : dimInk;
    for (let step = 0; step < height; step += 3) {
      pixels.fillRect(x, 34 - step, 4, 2);
    }
  });

  softLabel(tone.playing ? "ПАУЗА" : "СЛУШАТЬ");
}

function render() {
  pixels.clearRect(0, 0, 84, 48);
  if (!state.powered) return;
  switch (state.screen) {
    case "home": drawHome(); break;
    case "menu": drawMenu(); break;
    case "snake": drawSnake(); break;
    case "sms": drawSms(); break;
    case "tone": drawTone(elapsedTone()); break;
  }
}

function resetGame() {
  game.status = "ready";
  game.score = 0;
  game.body = [{ x: 8, y: 4 }, { x: 7, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 4 }];
  game.direction = directions.right;
  game.nextDirection = null;
  game.food = { x: 13, y: 4 };
}

function pauseGame() {
  clearTimeout(game.timer);
  if (game.status === "running") game.status = "paused";
}

function putFood() {
  const empty = [];
  for (let y = 0; y < field.rows; y++) {
    for (let x = 0; x < field.columns; x++) {
      if (!game.body.some((segment) => segment.x === x && segment.y === y)) empty.push({ x, y });
    }
  }
  game.food = empty[Math.floor(Math.random() * empty.length)];
}

function scheduleStep() {
  game.timer = setTimeout(moveSnake, Math.max(65, 165 - game.score * 5));
}

function moveSnake() {
  if (game.status !== "running") return;
  if (game.nextDirection) {
    game.direction = game.nextDirection;
    game.nextDirection = null;
  }
  const [dx, dy] = game.direction;
  const x = game.body[0].x + dx;
  const y = game.body[0].y + dy;
  const eating = x === game.food.x && y === game.food.y;
  const collision = game.body.some((segment, index) => {
    return segment.x === x && segment.y === y && (eating || index < game.body.length - 1);
  });

  if (x < 0 || x >= field.columns || y < 0 || y >= field.rows || collision) {
    game.status = "over";
    updateView();
    announce("Игра окончена. Счёт " + game.score + ".");
    return;
  }

  game.body.unshift({ x, y });
  if (eating) {
    game.score++;
    if (game.score > game.best) {
      game.best = game.score;
      saveLocal("best", game.best);
    }
    putFood();
    if (!game.food) {
      game.status = "won";
      updateView();
      announce("Победа! Счёт " + game.score + ".");
      return;
    }
    updateScore();
  } else {
    game.body.pop();
  }
  render();
  scheduleStep();
}

function toggleGame() {
  if (game.status === "running") {
    pauseGame();
  } else {
    if (game.status === "over" || game.status === "won") resetGame();
    game.status = "running";
    scheduleStep();
  }
  updateView();
}

function steer(direction) {
  if (game.status === "over" || game.status === "won") return;
  if (game.status !== "running") toggleGame();
  if (game.nextDirection) return;
  const [dx, dy] = directions[direction];
  if (dx * game.direction[0] + dy * game.direction[1] === 0) {
    game.nextDirection = directions[direction];
  }
}

function endTap() {
  clearTimeout(sms.tapTimer);
  sms.tap = null;
}

function updateSmsText(value) {
  sms.value = value.slice(0, smsLimit);
  sms.message = "";
  if (smsInput.value !== sms.value) smsInput.value = sms.value;
  byId("sms-count").textContent = sms.value.length + " / " + smsLimit;
  byId("save-button").disabled = !sms.value.trim();
  byId("sms-status").textContent = "Кнопка # меняет язык";
  render();
}

function dialLetter(key) {
  if (key === "#") {
    endTap();
    sms.lang = sms.lang === "ru" ? "en" : "ru";
    updateView();
    announce(sms.lang === "ru" ? "Русская раскладка" : "Английская раскладка");
    return;
  }

  const symbols = { 0: " 0", 1: ".,!?1", "*": "+-:;()@*" };
  const group = symbols[key] || alphabet[sms.lang][key] + key;
  const repeat = sms.tap?.key === key;
  if (!repeat && sms.value.length >= smsLimit) return;
  const index = repeat ? (sms.tap.index + 1) % group.length : 0;
  const text = repeat ? sms.value.slice(0, -1) : sms.value;
  endTap();
  sms.tap = { key, index };
  sms.tapTimer = setTimeout(() => {
    endTap();
    if (state.screen === "sms") render();
  }, tapDelay);
  updateSmsText(text + group[index]);
}

function saveSms() {
  endTap();
  if (!sms.value.trim()) {
    sms.message = "ПУСТО";
    render();
    return;
  }
  const saved = saveLocal("sms", sms.value);
  sms.message = saved ? "СОХРАНЕНО" : "ГОТОВО";
  byId("sms-status").textContent = saved ? "Сообщение сохранено в браузере" : "Сообщение открыто в редакторе";
  render();
}

function removeLetter() {
  endTap();
  const letters = Array.from(sms.value);
  letters.pop();
  updateSmsText(letters.join(""));
}

function releaseVoice() {
  tone.audioVersion++;
  if (!tone.voice) return;
  tone.voice.gain.disconnect();
  for (const oscillator of tone.voice.sources) oscillator.stop();
  tone.voice = null;
}

function playAudio() {
  releaseVoice();
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!state.sound || !tone.playing || !Audio) return;
  const version = tone.audioVersion;

  try {
    tone.context ??= new Audio();
  } catch {
    return;
  }
  const context = tone.context;
  context.resume().then(() => {
    if (version !== tone.audioVersion) return;
    const position = elapsedTone();
    const origin = context.currentTime + 0.012 - position;
    const gain = context.createGain();
    const sources = new Set();
    gain.gain.value = 0.22;
    gain.connect(context.destination);
    tone.voice = { gain, sources };

    for (const note of notes) {
      const end = note.start + note.length * 0.9;
      if (end <= position) continue;
      const startAt = origin + Math.max(position, note.start);
      const endAt = origin + end;
      const envelope = context.createGain();
      envelope.gain.setValueAtTime(0, startAt);
      envelope.gain.linearRampToValueAtTime(0.8, Math.min(startAt + 0.011, (startAt + endAt) / 2));
      envelope.gain.exponentialRampToValueAtTime(0.01, endAt);
      envelope.connect(gain);

      const oscillator = context.createOscillator();
      oscillator.type = "triangle";
      oscillator.frequency.value = 440 * 2 ** ((note.pitch - 69) / 12);
      oscillator.connect(envelope);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
        sources.delete(oscillator);
      };
      sources.add(oscillator);
      oscillator.start(startAt);
      oscillator.stop(endAt);
    }
  }).catch(() => {
    // The animation can continue if the browser blocks audio playback.
  });
}

function pauseTone() {
  tone.position = elapsedTone();
  tone.playing = false;
  cancelAnimationFrame(tone.frame);
  releaseVoice();
}

function animateTone() {
  const position = elapsedTone();
  updateToneProgress(position);
  if (position >= duration) {
    pauseTone();
    updateView();
    return;
  }
  render();
  tone.frame = requestAnimationFrame(animateTone);
}

function toggleTone() {
  if (tone.playing) {
    pauseTone();
  } else {
    if (tone.position >= duration) tone.position = 0;
    tone.startAt = performance.now() - tone.position * 1000;
    tone.playing = true;
    playAudio();
    tone.frame = requestAnimationFrame(animateTone);
  }
  updateView();
}

const hints = {
  home: [["↑", "↓", "Навигация"], ["Enter", "Выбрать"], ["Esc", "Назад"]],
  snake: [["↑", "↓", "←", "→", "Поворот"], ["Enter", "Старт / пауза"], ["Esc", "Назад"]],
  sms: [["C", "Удалить на телефоне"], ["#", "Язык"], ["Esc", "Назад"]],
  tone: [["Enter", "Старт / пауза"], ["Esc", "Назад"]],
};

function updateShortcuts() {
  const rows = hints[state.screen] || hints.home;
  const items = rows.map((row) => {
    const item = document.createElement("span");
    item.className = "shortcut";
    for (const key of row.slice(0, -1)) {
      const cap = document.createElement("kbd");
      cap.textContent = key;
      item.append(cap);
    }
    const label = document.createElement("span");
    label.textContent = row[row.length - 1];
    item.append(label);
    return item;
  });
  byId("shortcuts").replaceChildren(...items);
}

function updateScore() {
  byId("score").textContent = game.score;
  byId("high-score").textContent = game.best;
}

function updateToneProgress(position) {
  byId("tone-progress").value = position / duration;
  const time = formatTime(position) + " / " + formatTime(duration);
  if (byId("tone-time").textContent !== time) byId("tone-time").textContent = time;
}

function updateView() {
  const screen = state.screen;
  phone.classList.toggle("is-off", !state.powered);
  phone.classList.toggle("is-unlit", !state.backlight);
  const composing = state.powered && screen === "sms";
  lcd.classList.toggle("is-composing", composing);
  phone.querySelector(".power-key").setAttribute("aria-pressed", state.powered);
  byId("backlight-toggle").setAttribute("aria-pressed", state.backlight);
  byId("lcd-action").disabled = !state.powered;
  byId("lcd-back").hidden = !composing;

  for (const card of modeCards) {
    const active = state.powered && screen === card.dataset.mode;
    card.setAttribute("aria-pressed", active);
    byId(card.dataset.mode + "-panel").hidden = !active;
  }

  for (const key of digitKeys) {
    const language = screen === "sms" ? sms.lang : "en";
    const label = alphabet[language][key.dataset.key];
    if (label) key.querySelector("small").textContent = label;
    if (key.dataset.key === "#") key.querySelector("small").textContent = language === "ru" ? "АБВ" : "ABC";
  }

  const gameLabels = { ready: "Играть", running: "Пауза", paused: "Продолжить", over: "Заново", won: "Заново" };
  const gameAction = gameLabels[game.status];
  const toneAction = tone.playing ? "Пауза" : tone.position > 0 && tone.position < duration ? "Продолжить" : "Слушать";
  const actions = { home: "Открыть меню", menu: "Выбрать режим", snake: gameAction, sms: "Сохранить SMS", tone: toneAction };
  byId("game-button").textContent = gameAction;
  byId("tone-button").textContent = toneAction;
  byId("select-key").setAttribute("aria-label", actions[screen]);
  byId("lcd-action").setAttribute("aria-label", actions[screen]);
  updateScore();
  updateToneProgress(elapsedTone());
  render();
}

function announce(message) {
  byId("announcement").textContent = message;
}

function openScreen(screen, reveal = false) {
  if (state.screen !== screen) {
    if (state.screen === "snake") pauseGame();
    if (state.screen === "tone") pauseTone();
    endTap();
    state.screen = screen;
    if (modeIds.includes(screen)) state.menuIndex = modeIds.indexOf(screen);
    updateShortcuts();
    const screens = { home: "Главный экран", menu: "Меню. " + modeLabels[state.menuIndex] };
    announce(screens[screen] || modeLabels[state.menuIndex]);
  }
  state.powered = true;
  updateView();

  if (reveal) {
    phone.focus({ preventScroll: true });
    if (matchMedia("(max-width: 750px)").matches) {
      stage.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }
}

function select() {
  if (!state.powered) return;
  switch (state.screen) {
    case "home": openScreen("menu"); break;
    case "menu": openScreen(modeIds[state.menuIndex]); break;
    case "snake": toggleGame(); break;
    case "sms": saveSms(); break;
    case "tone": toggleTone(); break;
  }
}

function goBack() {
  if (state.screen === "home") return;
  openScreen(state.screen === "menu" ? "home" : "menu");
}

function move(direction) {
  if (state.screen === "snake") {
    steer(direction);
    return;
  }
  if (direction !== "up" && direction !== "down") return;
  if (state.screen === "home") {
    openScreen("menu");
  } else if (state.screen === "menu") {
    const step = direction === "up" ? -1 : 1;
    state.menuIndex = (state.menuIndex + step + modeIds.length) % modeIds.length;
    render();
    announce(modeLabels[state.menuIndex]);
  }
}

function togglePower() {
  if (state.powered) {
    openScreen("home");
    state.powered = false;
    updateView();
  } else {
    openScreen("home");
  }
  announce(state.powered ? "Телефон включён" : "Телефон выключен");
}

function toggleSound() {
  state.sound = !state.sound;
  byId("sound-toggle").setAttribute("aria-pressed", state.sound);
  byId("sound-label").textContent = state.sound ? "Звук вкл." : "Звук выкл.";
  paintIcon(byId("sound-icon"), state.sound ? "sound" : "muted");
  playAudio();
}

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  if (button.dataset.mode) {
    openScreen(button.dataset.mode, true);
    return;
  }
  if (button.id === "sound-toggle") {
    toggleSound();
    return;
  }
  if (button.id === "backlight-toggle") {
    state.backlight = !state.backlight;
    updateView();
    return;
  }
  const { action, key } = button.dataset;
  if (action === "home") openScreen("home");
  if (action === "power") togglePower();
  if (!state.powered) return;
  if (action === "select") select();
  if (action === "exit") goBack();
  if (action === "up" || action === "down") move(action);
  if (action === "back") {
    if (state.screen === "sms" && sms.value) removeLetter();
    else goBack();
  }
  if (key) {
    if (state.screen === "sms") dialLetter(key);
    else if (Object.hasOwn(keyboardDirections, key)) move(keyboardDirections[key]);
    else if (key === "5") select();
  }
});

document.addEventListener("keydown", (event) => {
  if (!state.powered || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
  const key = event.key.toLowerCase();
  if (key === "escape") {
    event.preventDefault();
    goBack();
    phone.focus({ preventScroll: true });
    return;
  }
  if (event.target === smsInput) return;
  const buttonFocused = event.target instanceof HTMLButtonElement && event.target.matches(":focus-visible");
  if ((key === "enter" || key === " ") && buttonFocused) return;
  if (key === "enter" || (key === " " && state.screen !== "sms")) {
    event.preventDefault();
    if (!event.repeat) select();
  } else if (state.screen === "sms") {
    if (key === "backspace") {
      event.preventDefault();
      removeLetter();
    } else if (event.key.length === 1) {
      event.preventDefault();
      endTap();
      updateSmsText(sms.value + event.key);
    }
  } else {
    const direction = keyboardDirections[event.key] || keyboardDirections[key];
    if (typeof direction === "string") {
      event.preventDefault();
      move(direction);
    }
  }
});

smsInput.addEventListener("input", () => {
  endTap();
  updateSmsText(smsInput.value);
});

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) return;
  pauseGame();
  pauseTone();
  updateView();
});

document.querySelectorAll("canvas[data-icon]").forEach((element) => paintIcon(element, element.dataset.icon));
paintIcon(byId("sound-icon"), "sound");
resetGame();
updateSmsText(sms.value);
updateView();
setInterval(() => {
  if (state.powered && state.screen === "home") render();
}, 15000);
