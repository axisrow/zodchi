"use strict";

const get = (id) => document.getElementById(id);
const lcd = get("lcd").getContext("2d");
const display = get("display-button");
const select = get("select");
const clear = get("clear");
const sound = get("sound");
const message = get("message");
const feedback = get("feedback");
const modeButtons = [...document.querySelectorAll("[data-mode]")];
const numberKeys = [...document.querySelectorAll("[data-key]")];
const rockers = [...document.querySelectorAll("[data-rocker]")];
const modes = modeButtons.map((button) => button.dataset.mode);
const pixelInk = "#293d20";
const pixelSoft = "#687d43";
const pixelFaint = "#8b9b5b";
const pixelLight = "#c8d89a";

let mode = "snake";
let soundEnabled = true;

function paintIcon(id, rows, color = "#293744") {
  const icon = get(id);
  const context = icon.getContext("2d");
  context.clearRect(0, 0, icon.width, icon.height);
  context.fillStyle = color;
  rows.forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (pixel === "#") context.fillRect(x, y, 1, 1);
    });
  });
}

paintIcon("brand-icon", [
  "............", "..###.......", "..###..###..", "..###..###..",
  ".......###..", "....###.....", "....###.....", "....###..#..",
  ".##......#..", ".##..#####..", ".....#####..",
], "#dbf780");

paintIcon("snake-icon", [
  "................", "................", "............##..", "............##..",
  ".......#####....", ".......#####....", ".......##..#....", ".......#####....",
  ".......##.......", "..###..##.......", "..###..##.......", "...##..##.......",
  "...######.......", "...######.......",
]);

paintIcon("sms-icon", [
  "................", "................", "................", ".##############.",
  ".##..........##.", ".#.#........#.#.", ".#..#......#..#.", ".#...#....#...#.",
  ".#....#..#....#.", ".#.....##.....#.", ".#............#.", ".#............#.",
  ".##############.",
]);

paintIcon("tune-icon", [
  "................", "................", ".......##.......", ".......##.......",
  ".......##.......", "....##.##.......", "....##.##.##....", ".##.##.##.##....",
  ".##.##.##.##.##.", ".##.##.##.##.##.", ".##.##.##.##.##.", "....##.##.##....",
  ".......##.......", ".......##.......",
]);

function paintSoundIcon() {
  const waves = soundEnabled
    ? [".........#..", "....#.....#.", "...##...#..#", ".####....#.#", ".####....#.#", "...##...#..#", "....#.....#.", ".........#.."]
    : ["............", "....#.......", "...##..#...#", ".####...#.#.", ".####....#..", "...##...#.#.", "....#..#...#", "............"];
  paintIcon("sound-icon", ["............", "............", ...waves]);
}

// Five pixel rows per character. Wide glyphs use two hexadecimal digits per row.
const glyphs = {
  "0": "75557", "1": "26227", "2": "71247", "3": "71217", "4": "55711",
  "5": "74616", "6": "34657", "7": "71122", "8": "75757", "9": "75616",
  A: "25755", B: "65656", C: "34443", D: "65556", E: "74647", F: "74644",
  G: "34553", H: "55755", I: "72227", J: "11152", K: "55655", L: "44447",
  M: "111b151111", N: "1119151311", O: "25552", P: "65644", Q: "25573",
  R: "65655", S: "34216", T: "72222", U: "55557", V: "11110a0a04",
  W: "1111151b11", X: "55255", Y: "55222", Z: "71247",
  А: "25755", Б: "74656", В: "65656", Г: "74444", Д: "060a0a1f11",
  Е: "74647", Ё: "50767", Ж: "15150e1515", З: "61216", И: "55777",
  Й: "0a00131519", К: "55655", Л: "0305050911", М: "111b151111",
  Н: "55755", О: "25552", П: "75555", Р: "65644", С: "34443", Т: "72222",
  У: "55616", Ф: "040e15150e", Х: "55255", Ц: "1414141e02", Ч: "55311",
  Ш: "151515151f", Щ: "2a2a2a3e02", Ъ: "1808080e09", Ы: "1111191519",
  Ь: "44656", Э: "31613", Ю: "12151d1512", Я: "35355",
  а: "03173", б: "34656", в: "06565", г: "07444", д: "00060a1f11",
  е: "02743", ё: "50273", ж: "00150e1515", з: "06123", и: "05577",
  й: "25257", к: "05665", л: "0003050911", м: "00111b1511", н: "05755",
  о: "02552", п: "07555", р: "06564", с: "03443", т: "07222",
  у: "05536", ф: "040e15150e", х: "05225", ц: "0014141e02", ч: "05531",
  ш: "001515151f", щ: "002a2a3e02", ъ: "0018080e09", ы: "0011191519",
  ь: "04465", э: "03163", ю: "0012151d12", я: "03535",
  " ": "00000", ".": "00002", ",": "00024", ":": "02020", "-": "00700",
  "/": "11244", "?": "61202", "!": "22202", "…": "00005", "+": "02720",
  "*": "52725", "#": "57575", "(": "24442", ")": "21112", "@": "0e1715110e",
};

function glyphFor(character) {
  return glyphs[character] ?? glyphs[character.toUpperCase()] ?? glyphs["?"];
}

function glyphWidth(character) {
  const glyph = glyphFor(character);
  if (character === " " || character === "." || character === ":" || character === "!") return 3;
  if (character.toUpperCase() === "Щ") return 6;
  return glyph.length === 10 ? 5 : 3;
}

function textWidth(label) {
  return Math.max(0, [...label].reduce((width, character) => width + glyphWidth(character) + 1, 0) - 1);
}

function pixels(x, y, width, height, color = pixelInk) {
  lcd.fillStyle = color;
  lcd.fillRect(x, y, width, height);
}

function textAt(label, x, y, color = pixelInk) {
  lcd.fillStyle = color;
  for (const character of label) {
    const glyph = glyphFor(character);
    const rowSize = glyph.length / 5;
    const width = glyphWidth(character);
    for (let row = 0; row < 5; row += 1) {
      const rowBits = parseInt(glyph.slice(row * rowSize, (row + 1) * rowSize), 16);
      for (let column = 0; column < width; column += 1) {
        if (rowBits & (1 << (width - column - 1))) lcd.fillRect(x + column, y + row, 1, 1);
      }
    }
    x += width + 1;
  }
}

function centered(label, y, color) {
  textAt(label, Math.floor((84 - textWidth(label)) / 2), y, color);
}

function lcdHeader(label) {
  lcd.clearRect(0, 0, 84, 48);
  for (let bar = 0; bar < 4; bar += 1) pixels(2 + bar * 2, 7 - bar, 1, 1 + bar);
  pixels(71, 2, 10, 1);
  pixels(71, 7, 10, 1);
  pixels(71, 3, 1, 4);
  pixels(80, 3, 1, 4);
  pixels(81, 4, 1, 2);
  pixels(73, 4, 6, 2);
  centered(label, 3);
  pixels(1, 10, 82, 1, pixelSoft);
}

function lcdAction(label) {
  const width = textWidth(label) + 8;
  pixels(Math.floor((84 - width) / 2), 39, width, 9);
  centered(label, 41, pixelLight);
}

const grid = { columns: 20, rows: 9 };
const directions = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
};
const snakeNumbers = { "2": "up", "4": "left", "6": "right", "8": "down" };
const snakeKeys = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  w: "up", a: "left", s: "down", d: "right",
  ц: "up", ф: "left", ы: "down", в: "right",
};
const sameCell = (first, second) => first.x === second.x && first.y === second.y;
const sameDirection = (first, second) => first.x === second.x && first.y === second.y;

let snakeState = "ready";
let snake = [];
let direction = directions.right;
let turns = [];
let food;
let points = 0;
let snakeTimer;

function drawSnake() {
  if (snakeState === "ready") {
    lcdHeader("SNAKE II");
    for (let y = 15; y < 37; y += 4) {
      for (let x = 3; x < 82; x += 4) pixels(x, y, 1, 1, pixelFaint);
    }
    pixels(12, 29, 21, 4);
    pixels(12, 24, 4, 6);
    pixels(29, 18, 4, 13);
    pixels(29, 18, 19, 4);
    pixels(45, 17, 7, 6);
    pixels(49, 18, 1, 1, pixelLight);
    pixels(49, 21, 1, 1, pixelLight);
    drawFruit(65, 24);
    lcdAction("СТАРТ");
    return;
  }

  lcdHeader(`СЧЁТ ${String(points).padStart(2, "0")}`);
  snake.forEach(({ x, y }, index) => {
    pixels(2 + x * 4, 12 + y * 4, 4, 4);
    if (index === 0) pixels(3 + x * 4 + direction.x, 13 + y * 4 + direction.y, 1, 1, pixelLight);
  });
  if (food) drawFruit(3 + food.x * 4, 12 + food.y * 4);

  const overlays = { paused: ["ПАУЗА", "ДАЛЕЕ"], over: ["ФИНИШ", "ЕЩЁ"], won: ["ПОБЕДА", "ЕЩЁ"] };
  const labels = overlays[snakeState];
  if (labels) {
    pixels(13, 17, 58, 18, pixelLight);
    pixels(13, 17, 58, 1, pixelSoft);
    pixels(13, 34, 58, 1, pixelSoft);
    centered(labels[0], 24);
    lcdAction(labels[1]);
  }
}

function drawFruit(x, y) {
  pixels(x, y, 1, 3);
  pixels(x - 1, y + 1, 3, 1);
}

function placeFood() {
  const empty = [];
  for (let y = 0; y < grid.rows; y += 1) {
    for (let x = 0; x < grid.columns; x += 1) {
      const cell = { x, y };
      if (!snake.some((segment) => sameCell(cell, segment))) empty.push(cell);
    }
  }
  return empty[Math.floor(Math.random() * empty.length)];
}

function setSnakeState(state) {
  clearInterval(snakeTimer);
  snakeState = state;
  if (state === "playing") {
    snakeTimer = setInterval(moveSnake, Math.max(80, 190 - points * 5));
  }
  if (mode === "snake") {
    updateActions();
    drawSnake();
  }
}

function startSnake(startDirection = directions.right) {
  const head = { x: 8, y: 4 };
  snake = Array.from({ length: 4 }, (_, index) => ({
    x: head.x - index * startDirection.x,
    y: head.y - index * startDirection.y,
  }));
  direction = startDirection;
  turns = [];
  points = 0;
  food = placeFood();
  feedback.textContent = "";
  setSnakeState("playing");
}

function moveSnake() {
  direction = turns.shift() ?? direction;
  const next = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  const eating = sameCell(next, food);
  const body = eating ? snake : snake.slice(0, -1);
  const outside = next.x < 0 || next.y < 0 || next.x >= grid.columns || next.y >= grid.rows;
  if (outside || body.some((segment) => sameCell(next, segment))) {
    setSnakeState("over");
    feedback.textContent = `Игра окончена. Счёт ${points}.`;
    return;
  }

  snake.unshift(next);
  if (eating) {
    points += 1;
    food = placeFood();
    setSnakeState(food ? "playing" : "won");
    if (!food) feedback.textContent = `Победа! Счёт ${points}.`;
  } else {
    snake.pop();
    drawSnake();
  }
}

function steerSnake(key) {
  const next = directions[key];
  if (snakeState === "ready") {
    startSnake(next);
    return;
  }
  if (snakeState !== "playing" || turns.length >= 2) return;

  const last = turns.at(-1) ?? direction;
  const opposite = last.x === -next.x && last.y === -next.y;
  if (!opposite && !sameDirection(last, next)) turns.push(next);
}

function snakeAction() {
  if (snakeState === "playing") setSnakeState("paused");
  else if (snakeState === "paused") setSnakeState("playing");
  else startSnake();
}

const smsLimit = 160;
const tapWindow = 850;
const smsGroups = {
  "1": ".,!?1", "2": "АБВГ2", "3": "ДЕЖЗ3", "4": "ИЙКЛ4", "5": "МНОП5",
  "6": "РСТУ6", "7": "ФХЦЧ7", "8": "ШЩЪЫ8", "9": "ЬЭЮЯ9", "0": " 0", "*": "-+@*",
};
const smsLabels = { "1": ".,!?", "0": "␣", "*": "-+@", "#": "⇧" };
let uppercase = false;
let tap;
let tapTimer;

function readDraft() {
  try {
    return (localStorage.getItem("retrolab-sms") ?? "").slice(0, smsLimit);
  } catch {
    return "";
  }
}

function saveDraft() {
  try {
    localStorage.setItem("retrolab-sms", message.value);
  } catch {
    // The editor works for the current page when local storage is unavailable.
  }
}

function wrapPixels(value, lineWidth) {
  const lines = [""];
  let width = 0;
  for (const character of value) {
    const step = glyphWidth(character) + 1;
    if (character === "\n" || width + step - 1 > lineWidth) {
      lines.push("");
      width = 0;
    }
    if (character !== "\n") {
      lines[lines.length - 1] += character;
      width += step;
    }
  }
  return lines;
}

function drawSms() {
  lcdHeader("SMS");
  const lines = wrapPixels(message.value, 79).slice(-4);
  if (!message.value) textAt("НОВОЕ SMS", 3, 16, pixelSoft);
  else lines.forEach((line, index) => textAt(line, 3, 13 + index * 6));
  if (tap && message.value) {
    const last = lines.at(-1);
    const end = 3 + textWidth(last);
    const width = glyphWidth(message.value[tap.index]);
    pixels(end - width, 18 + (lines.length - 1) * 6, width, 1, pixelSoft);
  }
  pixels(1, 38, 82, 1, pixelSoft);
  textAt(uppercase ? "АБВ" : "абв", 2, 41);
  const amount = String(message.value.length);
  textAt(amount, 82 - textWidth(amount), 41);
  centered("КОПИЯ", 41);
}

function refreshSms() {
  get("message-count").textContent = `${message.value.length} / ${smsLimit}`;
  get("copy").disabled = message.value.length === 0;
  if (mode === "sms") drawSms();
}

function commitTap() {
  clearTimeout(tapTimer);
  tap = undefined;
  if (mode === "sms") drawSms();
}

function changeMessage(value) {
  message.value = value;
  feedback.textContent = "";
  saveDraft();
  refreshSms();
}

function smsKey(key) {
  if (key === "#") {
    commitTap();
    uppercase = !uppercase;
    feedback.textContent = uppercase ? "Прописные буквы" : "Строчные буквы";
    drawSms();
    return;
  }

  const group = smsGroups[key];
  if (!group) return;
  const cycling = tap?.key === key;
  if (!cycling && message.value.length >= smsLimit) {
    feedback.textContent = "Достигнут предел сообщения";
    return;
  }

  const position = cycling ? (tap.position + 1) % group.length : 0;
  const index = cycling ? tap.index : message.value.length;
  const character = uppercase ? group[position] : group[position].toLowerCase();
  tap = { key, position, index };
  clearTimeout(tapTimer);
  tapTimer = setTimeout(commitTap, tapWindow);
  changeMessage(message.value.slice(0, index) + character);
}

function eraseSms() {
  commitTap();
  const characters = [...message.value];
  characters.pop();
  changeMessage(characters.join(""));
}

async function copySms() {
  commitTap();
  const value = message.value;
  if (!value) {
    message.focus();
    return;
  }

  let copied = false;
  try {
    await navigator.clipboard.writeText(value);
    copied = true;
  } catch {
    if (mode !== "sms" || value !== message.value) return;
    message.focus();
    message.select();
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
  }
  if (mode === "sms" && value === message.value) {
    feedback.textContent = copied ? "SMS скопировано" : "Текст выделен для копирования";
  }
}

message.value = readDraft();
message.addEventListener("input", () => {
  commitTap();
  feedback.textContent = "";
  saveDraft();
  refreshSms();
});
refreshSms();

const tune = [
  [76, 0.23], [74, 0.23], [66, 0.46], [68, 0.46],
  [73, 0.23], [71, 0.23], [62, 0.46], [64, 0.46],
  [71, 0.23], [69, 0.23], [61, 0.46], [64, 0.46], [69, 0.86],
];
let tuneDuration = 0;
const notes = tune.map(([pitch, length]) => {
  const note = { pitch, length, start: tuneDuration };
  tuneDuration += length;
  return note;
});
const timeLabel = (seconds) => `0:${String(seconds).padStart(2, "0")}`;
const durationLabel = timeLabel(Math.round(tuneDuration));
const noteBars = notes.map(({ pitch }) => {
  const bar = document.createElement("span");
  bar.style.setProperty("--note-height", `${28 + (pitch - 61) * 4.7}%`);
  get("tune-viz").append(bar);
  return bar;
});
let tuneRun;
let tuneElapsed = 0;
let currentNote = -1;
let audioContext;
let audioBus;
let audioAttempt = 0;

function drawTune() {
  lcdHeader("NOKIA TUNE");
  const drawnTime = tuneElapsed || 0;
  for (const [index, note] of notes.entries()) {
    const x = 4 + index * 6;
    const height = 4 + Math.round((note.pitch - 61) * 0.9);
    pixels(x, 32 - height, 4, height, index === currentNote ? pixelInk : pixelFaint);
    if (note.start + note.length <= drawnTime) pixels(x, 32 - height, 4, 1, pixelInk);
  }
  pixels(3, 33, 77, 1, pixelSoft);
  if (tuneRun) {
    pixels(3, 35, Math.floor((tuneElapsed / tuneDuration) * 77), 1);
    lcdAction("СТОП");
  } else {
    lcdAction("ПУСК");
  }
}

function refreshTune() {
  const seconds = tuneRun ? Math.floor(tuneElapsed) : Math.round(tuneElapsed);
  get("tune-time").textContent = `${timeLabel(seconds)} / ${durationLabel}`;
  notes.forEach((note, index) => {
    noteBars[index].classList.toggle("current", index === currentNote);
    noteBars[index].classList.toggle("played", note.start + note.length <= tuneElapsed);
  });
  if (mode === "tune") drawTune();
}

function silenceTune() {
  audioAttempt += 1;
  if (!audioBus) return;
  audioBus.disconnect();
  audioBus = undefined;
}

async function soundTune(run) {
  const attempt = ++audioAttempt;
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  if (!Audio) return;

  try {
    audioContext ??= new Audio();
    await audioContext.resume();
    if (attempt !== audioAttempt || !soundEnabled || tuneRun !== run) return;

    const clock = audioContext.currentTime;
    const elapsed = (performance.now() - run.start) / 1000;
    const bus = audioContext.createGain();
    bus.gain.value = 0.095;
    bus.connect(audioContext.destination);
    audioBus = bus;

    notes.forEach(({ pitch, length, start }) => {
      const remaining = start + length * 0.9 - elapsed;
      if (remaining <= 0.015) return;

      const oscillator = audioContext.createOscillator();
      const envelope = audioContext.createGain();
      const begin = clock + Math.max(0, start - elapsed);
      const end = clock + remaining;
      oscillator.type = "square";
      oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      envelope.gain.setValueAtTime(0, begin);
      envelope.gain.linearRampToValueAtTime(1, begin + 0.007);
      envelope.gain.setValueAtTime(1, end - 0.008);
      envelope.gain.linearRampToValueAtTime(0, end);
      oscillator.connect(envelope);
      envelope.connect(bus);
      oscillator.start(begin);
      oscillator.stop(end);
    });
  } catch {
    if (tuneRun === run && attempt === audioAttempt) {
      feedback.textContent = "Воспроизведение звука недоступно";
    }
  }
}

function stopTune(finished = false) {
  if (tuneRun) cancelAnimationFrame(tuneRun.frame);
  tuneRun = undefined;
  silenceTune();
  currentNote = -1;
  tuneElapsed = finished ? tuneDuration : 0;
  if (mode === "tune") updateActions();
  refreshTune();
}

function startTune() {
  const run = { start: performance.now(), frame: 0 };
  tuneRun = run;
  feedback.textContent = "";
  if (soundEnabled) void soundTune(run);
  updateActions();

  function tick(now) {
    if (tuneRun !== run) return;
    tuneElapsed = Math.max(0, (now - run.start) / 1000);
    if (tuneElapsed >= tuneDuration) {
      stopTune(true);
      return;
    }

    currentNote = notes.findLastIndex((note) => note.start <= tuneElapsed);
    refreshTune();
    run.frame = requestAnimationFrame(tick);
  }

  tick(run.start);
}

function tuneAction() {
  if (tuneRun) stopTune();
  else startTune();
}

function updateActions() {
  let action;
  let screenAction;
  if (mode === "snake") {
    const actions = {
      ready: "Начать игру", playing: "Пауза", paused: "Продолжить игру",
      over: "Играть снова", won: "Играть снова",
    };
    action = actions[snakeState];
    get("game-action").setAttribute("aria-label", action);
    const hints = { ready: "Старт / пауза", playing: "Пауза", paused: "Продолжить", over: "Играть снова", won: "Играть снова" };
    get("game-hint").textContent = hints[snakeState];
    get("score").textContent = `Счёт ${String(points).padStart(2, "0")}`;
    clear.setAttribute("aria-label", "Сбросить игру");
  } else if (mode === "sms") {
    action = "Копировать SMS";
    screenAction = "Набрать SMS";
    clear.setAttribute("aria-label", "Удалить последний символ");
  } else {
    action = tuneRun ? "Остановить рингтон" : "Воспроизвести рингтон";
    get("play").textContent = tuneRun ? "Остановить" : "Воспроизвести";
    clear.setAttribute("aria-label", "Остановить рингтон");
  }

  select.setAttribute("aria-label", action);
  display.setAttribute("aria-label", `Экран телефона. ${screenAction ?? action}`);
}

function setMode(next) {
  if (next === mode) return;
  if (mode === "snake" && snakeState === "playing") setSnakeState("paused");
  if (mode === "sms") commitTap();
  if (mode === "tune") stopTune();
  mode = next;
  feedback.textContent = "";
  modeButtons.forEach((button) => {
    const active = button.dataset.mode === mode;
    button.setAttribute("aria-pressed", String(active));
    get(`${button.dataset.mode}-panel`).hidden = !active;
  });

  numberKeys.forEach((button) => {
    const key = button.dataset.key;
    const label = mode === "sms" ? smsLabels[key] ?? smsGroups[key].slice(0, -1) : button.dataset.original;
    button.querySelector("small").textContent = label;
    const directionsRu = { up: "вверх", left: "влево", right: "вправо", down: "вниз" };
    const hint = mode === "snake" && snakeNumbers[key] ? directionsRu[snakeNumbers[key]] : label;
    button.setAttribute("aria-label", `${key} ${hint}`);
  });
  rockers[0].setAttribute("aria-label", mode === "snake" ? "Вверх" : "Предыдущий режим");
  rockers[1].setAttribute("aria-label", mode === "snake" ? "Вниз" : "Следующий режим");

  updateActions();
  if (mode === "snake") drawSnake();
  else if (mode === "sms") refreshSms();
  else refreshTune();
}

function primaryAction() {
  if (mode === "snake") snakeAction();
  else if (mode === "sms") void copySms();
  else tuneAction();
}

function clearAction() {
  if (mode === "snake") {
    points = 0;
    feedback.textContent = "";
    setSnakeState("ready");
  } else if (mode === "sms") {
    eraseSms();
  } else {
    feedback.textContent = "";
    stopTune();
  }
}

function numberAction(key) {
  if (mode === "snake" && snakeNumbers[key]) steerSnake(snakeNumbers[key]);
  if (mode === "sms") smsKey(key);
}

modeButtons.forEach((button) => button.addEventListener("click", (event) => {
  setMode(button.dataset.mode);
  if (event.detail > 0) display.focus({ preventScroll: true });
}));

numberKeys.forEach((button) => {
  button.dataset.original = button.querySelector("small").textContent;
  button.addEventListener("click", () => numberAction(button.dataset.key));
});
rockers.forEach((button) => button.addEventListener("click", () => {
  const key = button.dataset.rocker;
  if (mode === "snake") steerSnake(key);
  else setMode(modes[(modes.indexOf(mode) + (key === "up" ? -1 : 1) + modes.length) % modes.length]);
}));

display.addEventListener("click", () => {
  if (mode === "sms") message.focus();
  else primaryAction();
});
select.addEventListener("click", primaryAction);
clear.addEventListener("click", clearAction);
get("game-action").addEventListener("click", snakeAction);
get("copy").addEventListener("click", copySms);
get("play").addEventListener("click", tuneAction);

sound.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  sound.setAttribute("aria-pressed", String(soundEnabled));
  paintSoundIcon();
  if (!soundEnabled) silenceTune();
  else if (tuneRun) void soundTune(tuneRun);
});

document.addEventListener("keydown", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.target === message) return;
  const key = event.key.toLowerCase();
  const movement = snakeKeys[event.key] ?? snakeKeys[key];
  if (mode === "snake" && movement) {
    event.preventDefault();
    steerSnake(movement);
  } else if (/^[0-9*#]$/.test(key) && mode !== "tune") {
    event.preventDefault();
    const button = numberKeys.find((item) => item.dataset.key === key);
    button.classList.add("pressed");
    if (!event.repeat) numberAction(key);
  } else if (key === "escape" || key === "backspace") {
    event.preventDefault();
    clearAction();
  } else if (key === "enter" && !event.target.closest?.("button")) {
    event.preventDefault();
    if (!event.repeat) primaryAction();
  }
});

document.addEventListener("keyup", (event) => {
  const button = numberKeys.find((item) => item.dataset.key === event.key);
  button?.classList.remove("pressed");
});

window.addEventListener("blur", () => {
  numberKeys.forEach((button) => button.classList.remove("pressed"));
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && snakeState === "playing") setSnakeState("paused");
});

paintSoundIcon();
updateActions();
refreshTune();
drawSnake();
