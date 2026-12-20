"use strict";

const byId = (id) => document.getElementById(id);
const app = byId("app");
const lcd = byId("lcd");
const pixels = lcd.getContext("2d");
const powerToggle = byId("power-toggle");
const phonePower = byId("phone-power");
const phoneSelect = byId("phone-select");
const phoneClear = byId("phone-clear");
const modeTabs = [...document.querySelectorAll(".mode-tab")];
const modes = modeTabs.map((tab) => tab.dataset.mode);
const deviceKeys = [...document.querySelectorAll(".device-key")];
const numberKeys = [...document.querySelectorAll(".number-key")];
const languageButtons = [...document.querySelectorAll(".language-button")];
const snakeAction = byId("snake-action");
const snakeActionLabel = byId("snake-action-label");
const snakeStatus = byId("snake-status");
const smsText = byId("sms-text");
const smsCount = byId("sms-count");
const smsClear = byId("sms-clear");
const ringAction = byId("ring-action");
const ringActionLabel = byId("ring-action-label");
const ringStatus = byId("ring-status");
const ringProgress = byId("ring-progress");
const ringNote = byId("ring-note");
const ringTime = byId("ring-time");

const ink = "#2c451f";
const lightInk = "#49643b";
const faintInk = "#42623260";
const lcdPaper = "#c5d994";

// Each number is the bit mask for a three-pixel row of the LCD font.
const font = {
  "0": [7, 5, 5, 5, 7], "1": [2, 6, 2, 2, 7], "2": [7, 1, 7, 4, 7],
  "3": [7, 1, 7, 1, 7], "4": [5, 5, 7, 1, 1], "5": [7, 4, 7, 1, 7],
  "6": [7, 4, 7, 5, 7], "7": [7, 1, 2, 2, 2], "8": [7, 5, 7, 5, 7],
  "9": [7, 5, 7, 1, 7],
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3],
  D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4],
  G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7],
  J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7],
  M: [5, 7, 7, 5, 5], N: [5, 7, 7, 7, 5], O: [2, 5, 5, 5, 2],
  P: [6, 5, 6, 4, 4], Q: [2, 5, 5, 7, 3], R: [6, 5, 6, 5, 5],
  S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7],
  V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5],
  Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
  "А": [2, 5, 7, 5, 5], "Б": [7, 4, 6, 5, 6], "В": [6, 5, 6, 5, 6],
  "Г": [7, 4, 4, 4, 4], "Д": [3, 3, 3, 7, 5], "Е": [7, 4, 6, 4, 7],
  "Ё": [5, 7, 4, 6, 7], "Ж": [5, 7, 2, 7, 5], "З": [6, 1, 2, 1, 6],
  "И": [5, 5, 7, 7, 5], "Й": [2, 0, 5, 7, 5], "К": [5, 5, 6, 5, 5],
  "Л": [3, 5, 5, 5, 5], "М": [5, 7, 7, 5, 5], "Н": [5, 5, 7, 5, 5],
  "О": [2, 5, 5, 5, 2], "П": [7, 5, 5, 5, 5], "Р": [6, 5, 6, 4, 4],
  "С": [3, 4, 4, 4, 3], "Т": [7, 2, 2, 2, 2], "У": [5, 5, 3, 1, 6],
  "Ф": [2, 7, 7, 7, 2], "Х": [5, 5, 2, 5, 5], "Ц": [5, 5, 5, 7, 1],
  "Ч": [5, 5, 3, 1, 1], "Ш": [5, 5, 7, 7, 7], "Щ": [5, 7, 7, 7, 1],
  "Ъ": [6, 2, 3, 3, 3], "Ы": [5, 5, 7, 7, 7], "Ь": [4, 4, 6, 5, 6],
  "Э": [6, 1, 3, 1, 6], "Ю": [5, 5, 7, 5, 5], "Я": [3, 5, 3, 3, 5],
  " ": [0, 0, 0, 0, 0], ".": [0, 0, 0, 0, 2], ",": [0, 0, 0, 2, 4],
  "!": [2, 2, 2, 0, 2], "?": [6, 1, 2, 0, 2], ":": [0, 2, 0, 2, 0],
  ";": [0, 2, 0, 2, 4], "-": [0, 0, 7, 0, 0], "_": [0, 0, 0, 0, 7],
  "+": [0, 2, 7, 2, 0], "=": [0, 7, 0, 7, 0], "/": [1, 1, 2, 4, 4],
  "(": [1, 2, 2, 2, 1], ")": [4, 2, 2, 2, 4], "'": [2, 2, 0, 0, 0],
  '"': [5, 5, 0, 0, 0], "*": [0, 5, 2, 5, 0], "#": [5, 7, 5, 7, 5],
  "@": [2, 5, 7, 4, 3],
};

const board = { columns: 19, rows: 8, cell: 4, x: 4, y: 9 };
const directions = {
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  down: { x: 0, y: 1 },
  right: { x: 1, y: 0 },
};
const keypadDirections = { "2": "up", "4": "left", "6": "right", "8": "down" };
const keyboardDirections = {
  arrowup: "up", arrowleft: "left", arrowdown: "down", arrowright: "right",
  w: "up", a: "left", s: "down", d: "right",
  ...keypadDirections,
};
const snakeLabels = {
  ready: "Начать игру",
  running: "Пауза",
  paused: "Продолжить",
  lost: "Играть снова",
  won: "Играть снова",
};

const keypadGroups = {
  ru: ["", ".,?!1", "абвг2", "деёжз3", "ийкл4", "мноп5", "рсту6", "фхцч7", "шщъы8", "ьэюя9"],
  en: ["", ".,?!1", "abc2", "def3", "ghi4", "jkl5", "mno6", "pqrs7", "tuv8", "wxyz9"],
};
const multiTapWindow = 850;

// Monophonic arrangement of the Gran Vals phrase by Francisco Tárrega.
const eighthNote = 60 / 225 / 2;
let totalDuration = 0;
const melody = [
  ["E6", 88, 1], ["D6", 86, 1], ["F♯5", 78, 2], ["G♯5", 80, 2],
  ["C♯6", 85, 1], ["B5", 83, 1], ["D5", 74, 2], ["E5", 76, 2],
  ["B5", 83, 1], ["A5", 81, 1], ["C♯5", 73, 2], ["E5", 76, 2], ["A5", 81, 4],
].map(([name, pitch, beats]) => {
  const duration = beats * eighthNote;
  const note = { name, pitch, beats, start: totalDuration, duration };
  totalDuration += duration;
  return note;
});

const noteBars = melody.map((note) => {
  const bar = document.createElement("span");
  bar.className = "note-bar";
  bar.style.setProperty("--note-height", `${23 + (note.pitch - 73) * 4.7}%`);
  bar.style.setProperty("--note-duration", note.beats);
  byId("note-bars").append(bar);
  return bar;
});

let powered = true;
let mode = "snake";
let snake = newSnake();
let snakeTimer = 0;
const savedRecord = Number(readStorage("retro3310-record"));
let record = Number.isSafeInteger(savedRecord) && savedRecord > 0 ? savedRecord : 0;
let language = "ru";
let pendingTap = null;
let audioContext;
let audioFilter;
let playback = null;

smsText.value = readStorage("retro3310-draft").slice(0, smsText.maxLength);
smsText.setSelectionRange(smsText.value.length, smsText.value.length);

function readStorage(key) {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The phone remains usable in browsers that block local storage.
  }
}

function box(x, y, width, height, color = ink) {
  pixels.fillStyle = color;
  pixels.fillRect(x, y, width, height);
}

function frame(x, y, width, height, color = ink) {
  pixels.strokeStyle = color;
  pixels.strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
}

function pixelText(text, x, y, color = ink) {
  pixels.fillStyle = color;
  for (const character of text) {
    const glyph = font[character.toUpperCase()] ?? font["?"];
    glyph.forEach((row, rowIndex) => {
      for (let column = 0; column < 3; column += 1) {
        if (row & (4 >> column)) pixels.fillRect(x + column, y + rowIndex, 1, 1);
      }
    });
    x += 4;
  }
}

function displayHeader(title) {
  for (let bar = 0; bar < 4; bar += 1) box(2 + bar * 2, 6 - bar, 1, bar + 1);
  pixelText(title, Math.floor((lcd.width - title.length * 4) / 2), 1);
  frame(72, 1, 9, 5);
  box(81, 2, 1, 3);
  box(74, 3, 5, 1);
}

function drawLcd() {
  pixels.clearRect(0, 0, lcd.width, lcd.height);
  if (!powered) {
    lcd.setAttribute("aria-label", "Пиксельный экран выключен");
    return;
  }
  if (mode === "snake") drawSnake();
  if (mode === "sms") drawSms();
  if (mode === "ringtone") drawRingtone();
}

function newSnake() {
  return {
    body: [
      { x: 8, y: 2 }, { x: 7, y: 2 }, { x: 6, y: 2 }, { x: 5, y: 2 },
      { x: 5, y: 3 }, { x: 5, y: 4 }, { x: 4, y: 4 }, { x: 3, y: 4 },
    ],
    food: { x: 13, y: 2 },
    direction: directions.right,
    turns: [],
    score: 0,
    phase: "ready",
  };
}

function drawSnake() {
  displayHeader("ЗМЕЙКА");
  frame(board.x - 1, board.y - 1, board.columns * board.cell + 2, board.rows * board.cell + 2, lightInk);
  pixels.fillStyle = faintInk;
  for (let row = 0; row < board.rows; row += 1) {
    for (let column = 0; column < board.columns; column += 1) {
      pixels.fillRect(board.x + column * board.cell + 1, board.y + row * board.cell + 1, 1, 1);
    }
  }
  snake.body.forEach(({ x, y }) => {
    box(board.x + x * board.cell, board.y + y * board.cell, board.cell, board.cell);
  });
  const head = snake.body[0];
  const eyeX = snake.direction.x === -1 ? 0 : 2;
  const eyeY = snake.direction.y === 1 ? 2 : 1;
  box(board.x + head.x * board.cell + eyeX, board.y + head.y * board.cell + eyeY, 1, 1, lcdPaper);
  if (snake.food) {
    const x = board.x + snake.food.x * board.cell;
    const y = board.y + snake.food.y * board.cell;
    box(x + 1, y, 2, 4);
    box(x, y + 1, 4, 2);
  }

  const messages = { paused: "ПАУЗА", lost: "КОНЕЦ", won: "ПОБЕДА" };
  const message = messages[snake.phase];
  if (message) {
    box(20, 19, 44, 13, lcdPaper);
    frame(20, 19, 44, 13);
    pixelText(message, Math.floor((lcd.width - message.length * 4) / 2), 23);
  }
  const commands = { ready: "СТАРТ", running: "ПАУЗА", paused: "ДАЛЕЕ", lost: "СНОВА", won: "СНОВА" };
  pixelText(`СЧЁТ ${String(snake.score).padStart(2, "0")}`, 3, 43);
  pixelText(commands[snake.phase], 61, 43);
}

function renderSnakeControls() {
  byId("score").textContent = String(snake.score).padStart(2, "0");
  byId("record").textContent = String(record).padStart(2, "0");
  snakeActionLabel.textContent = snakeLabels[snake.phase];
  snakeAction.querySelector(".action-icon").className =
    snake.phase === "running" ? "action-icon pause-icon" : "action-icon play-icon";
  snakeStatus.textContent = { lost: "Игра окончена", won: "Всё поле заполнено!" }[snake.phase] ?? "";
  snakeStatus.hidden = !snakeStatus.textContent;
  snakeAction.disabled = !powered;
  if (mode === "snake") {
    phoneSelect.setAttribute("aria-label", snakeLabels[snake.phase]);
    lcd.setAttribute("aria-label", powered
      ? `Пиксельный экран. Змейка. Счёт ${snake.score}. ${snakeLabels[snake.phase]}.`
      : "Пиксельный экран выключен");
    drawLcd();
  }
}

function matchesCell(a, b) {
  return a.x === b.x && a.y === b.y;
}

function placeFood() {
  const available = [];
  for (let y = 0; y < board.rows; y += 1) {
    for (let x = 0; x < board.columns; x += 1) {
      const cell = { x, y };
      if (!snake.body.some((segment) => matchesCell(segment, cell))) available.push(cell);
    }
  }
  return available[Math.floor(Math.random() * available.length)] ?? null;
}

function scheduleSnakeStep() {
  snakeTimer = window.setTimeout(advanceSnake, Math.max(90, 215 - snake.score * 8));
}

function advanceSnake() {
  if (snake.phase !== "running") return;
  snake.direction = snake.turns.shift() ?? snake.direction;
  const head = {
    x: snake.body[0].x + snake.direction.x,
    y: snake.body[0].y + snake.direction.y,
  };
  const eating = matchesCell(head, snake.food);
  const occupied = eating ? snake.body : snake.body.slice(0, -1);
  if (head.x < 0 || head.x >= board.columns || head.y < 0 || head.y >= board.rows ||
      occupied.some((segment) => matchesCell(segment, head))) {
    snake.phase = "lost";
    renderSnakeControls();
    return;
  }

  snake.body.unshift(head);
  if (eating) {
    snake.score += 1;
    if (snake.score > record) {
      record = snake.score;
      writeStorage("retro3310-record", record);
    }
    snake.food = placeFood();
    if (!snake.food) snake.phase = "won";
    renderSnakeControls();
  } else {
    snake.body.pop();
    drawLcd();
  }
  if (snake.phase === "running") scheduleSnakeStep();
}

function pauseSnake() {
  if (snake.phase !== "running") return;
  window.clearTimeout(snakeTimer);
  snake.turns.length = 0;
  snake.phase = "paused";
  renderSnakeControls();
}

function toggleSnake() {
  if (!powered) return;
  if (snake.phase === "running") {
    pauseSnake();
    return;
  }
  if (snake.phase !== "paused") snake = newSnake();
  snake.phase = "running";
  renderSnakeControls();
  scheduleSnakeStep();
}

function turnSnake(name) {
  if (snake.phase === "ready") toggleSnake();
  if (snake.phase !== "running" || snake.turns.length >= 2) return;
  const previous = snake.turns.at(-1) ?? snake.direction;
  const next = directions[name];
  if (previous.x * next.x + previous.y * next.y === 0) snake.turns.push(next);
}

function smsLines() {
  const lines = [[]];
  let cursorRow = 0;
  let cursorColumn = 0;
  let offset = 0;
  for (const character of smsText.value) {
    if (character !== "\n" && lines.at(-1).length === 20) lines.push([]);
    if (offset === smsText.selectionEnd) {
      cursorRow = lines.length - 1;
      cursorColumn = lines.at(-1).length;
    }
    if (character === "\n") {
      lines.push([]);
    } else {
      lines.at(-1).push(character);
    }
    offset += character.length;
  }
  if (offset === smsText.selectionEnd) {
    cursorRow = lines.length - 1;
    cursorColumn = lines.at(-1).length;
  }
  return { lines, cursorRow, cursorColumn };
}

function drawSms() {
  pixelText("SMS", 2, 1);
  const count = `${String(smsText.value.length).padStart(3, "0")}/${smsText.maxLength}`;
  pixelText(count, 54, 1);
  box(2, 8, 80, 1, lightInk);
  box(2, 41, 80, 1, lightInk);
  const { lines, cursorRow, cursorColumn } = smsLines();
  const firstLine = Math.max(0, cursorRow - 4);
  lines.slice(firstLine, firstLine + 5).forEach((line, index) => {
    pixelText(line.join(""), 2, 10 + index * 6);
  });
  if (!smsText.value) pixelText("ВАШЕ СООБЩЕНИЕ", 7, 10, faintInk);
  box(2 + cursorColumn * 4, 15 + (cursorRow - firstLine) * 6, 3, 1);
  pixelText(language === "ru" ? "РУС" : "ABC", 2, 43);
  pixelText("ПРОБЕЛ", 58, 43);
  lcd.setAttribute("aria-label", `Пиксельный экран. SMS, ${smsText.value.length} символов.`);
}

function updateSmsControls() {
  smsCount.textContent = `${smsText.value.length} / ${smsText.maxLength}`;
  smsClear.disabled = !powered || !smsText.value;
}

function saveDraft() {
  writeStorage("retro3310-draft", smsText.value);
  updateSmsControls();
  if (mode === "sms") drawLcd();
}

function replaceSmsSelection(text, start = smsText.selectionStart, end = smsText.selectionEnd) {
  if (smsText.value.length - (end - start) + text.length > smsText.maxLength) return false;
  smsText.setRangeText(text, start, end, "end");
  saveDraft();
  return true;
}

function deleteSmsCharacter() {
  pendingTap = null;
  const start = smsText.selectionStart;
  const end = smsText.selectionEnd;
  if (start !== end) {
    replaceSmsSelection("", start, end);
  } else if (start > 0) {
    const lastCharacter = Array.from(smsText.value.slice(0, start)).at(-1);
    replaceSmsSelection("", start - lastCharacter.length, end);
  }
}

function setLanguage(next) {
  language = next;
  pendingTap = null;
  for (const button of languageButtons) {
    button.setAttribute("aria-pressed", String(button.dataset.language === language));
  }
  updateKeyLabels();
  if (mode === "sms") drawLcd();
}

function updateKeyLabels() {
  const groups = keypadGroups[mode === "sms" ? language : "en"];
  for (const button of numberKeys) {
    const number = Number(button.dataset.key);
    if (number < 2 || number > 9 || Number.isNaN(number)) continue;
    const letters = groups[number].slice(0, -1).toUpperCase();
    button.querySelector("small").textContent = letters;
    button.setAttribute("aria-label", `${number} ${letters}`);
  }
}

function useSmsKey(key) {
  if (key === "#") {
    setLanguage(language === "ru" ? "en" : "ru");
    return;
  }
  if (key === "0") {
    pendingTap = null;
    replaceSmsSelection(" ");
    return;
  }
  const characters = key === "*" ? "*+-=:/()@" : keypadGroups[language][Number(key)];
  if (!characters) return;

  const now = performance.now();
  const repeat = pendingTap?.key === key && now < pendingTap.expires &&
    smsText.selectionStart === smsText.selectionEnd && smsText.selectionStart === pendingTap.start + 1;
  const start = repeat ? pendingTap.start : smsText.selectionStart;
  const index = repeat ? (pendingTap.index + 1) % characters.length : 0;
  if (replaceSmsSelection(characters[index], start, smsText.selectionEnd)) {
    pendingTap = { key, start, index, expires: now + multiTapWindow };
  }
}

function drawRingtone() {
  displayHeader("МЕЛОДИЯ");
  const index = playback?.note ?? -1;
  box(3, 38, 78, 1, lightInk);
  melody.forEach((note, noteIndex) => {
    const height = 6 + Math.round((note.pitch - 73) * 1.3);
    box(4 + noteIndex * 6, 38 - height, 4, height, noteIndex === index ? ink : faintInk);
    if (noteIndex !== index) box(4 + noteIndex * 6, 38 - height, 4, 1, lightInk);
  });
  pixelText("NOKIA TUNE", 3, 43);
  pixelText(playback ? "СТОП" : "ПУСК", 65, 43);
  lcd.setAttribute("aria-label", `Пиксельный экран. Визуализатор Nokia Tune${playback ? " играет" : ""}.`);
}

function renderRingControls() {
  ringActionLabel.textContent = playback ? "Остановить" : "Воспроизвести";
  ringAction.querySelector(".action-icon").className = playback ? "action-icon stop-icon" : "action-icon play-icon";
  ringAction.disabled = !powered;
  if (mode === "ringtone") {
    phoneSelect.setAttribute("aria-label", ringActionLabel.textContent);
    drawLcd();
  }
}

function updateNote(index) {
  noteBars.forEach((bar, barIndex) => {
    bar.classList.toggle("current", index === barIndex);
    bar.classList.toggle("played", index > barIndex);
  });
  ringNote.textContent = melody[index]?.name ?? "Монофония";
  if (mode === "ringtone") drawLcd();
}

function animateRingtone(session, now) {
  const elapsed = Math.max(0, (now - session.startedAt) / 1000);
  if (elapsed >= totalDuration) {
    stopRingtone();
    return;
  }
  const index = melody.findIndex((note) => elapsed < note.start + note.duration);
  if (session.note !== index) {
    session.note = index;
    updateNote(index);
    ringTime.textContent = `0:0${Math.floor(elapsed)} / 0:03`;
  }
  ringProgress.style.transform = `scaleX(${elapsed / totalDuration})`;
  session.frame = requestAnimationFrame((next) => animateRingtone(session, next));
}

function scheduleTones(session) {
  const start = audioContext.currentTime + 0.025;
  for (const note of melody) {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    const begin = start + note.start;
    const end = begin + note.duration * 0.9;
    oscillator.type = "square";
    oscillator.frequency.value = 440 * 2 ** ((note.pitch - 69) / 12);
    envelope.gain.setValueAtTime(0.0001, begin);
    envelope.gain.exponentialRampToValueAtTime(0.057, begin + 0.008);
    envelope.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(envelope);
    envelope.connect(audioFilter);
    session.voices.add(oscillator);
    oscillator.onended = () => {
      oscillator.disconnect();
      envelope.disconnect();
      session.voices.delete(oscillator);
    };
    oscillator.start(begin);
    oscillator.stop(end);
  }
}

async function toggleRingtone() {
  if (!powered) return;
  if (playback) {
    stopRingtone();
    return;
  }
  const session = { startedAt: 0, frame: 0, note: -1, voices: new Set() };
  playback = session;
  ringStatus.hidden = true;
  renderRingControls();
  try {
    if (!audioContext) {
      const Audio = window.AudioContext ?? window.webkitAudioContext;
      audioContext = new Audio();
      audioFilter = audioContext.createBiquadFilter();
      audioFilter.type = "lowpass";
      audioFilter.frequency.value = 3000;
      audioFilter.connect(audioContext.destination);
    }
    if (audioContext.state !== "running") await audioContext.resume();
    if (playback !== session) return;
    scheduleTones(session);
  } catch {
    if (playback !== session) return;
    ringStatus.textContent = "Звук недоступен. Визуализация продолжается.";
    ringStatus.hidden = false;
  }
  session.startedAt = performance.now() + 25;
  session.frame = requestAnimationFrame((now) => animateRingtone(session, now));
}

function stopRingtone() {
  if (!playback) return;
  cancelAnimationFrame(playback.frame);
  for (const oscillator of playback.voices) oscillator.stop();
  playback = null;
  updateNote(-1);
  ringProgress.style.transform = "scaleX(0)";
  ringTime.textContent = "0:00 / 0:03";
  renderRingControls();
}

function selectMode(next, focus = false) {
  if (next !== mode) {
    pauseSnake();
    stopRingtone();
    pendingTap = null;
    mode = next;
    for (const tab of modeTabs) {
      const selected = tab.dataset.mode === mode;
      tab.tabIndex = selected ? 0 : -1;
      tab.setAttribute("aria-selected", String(selected));
      byId(tab.getAttribute("aria-controls")).hidden = !selected;
    }
    updateKeyLabels();
    phoneClear.setAttribute("aria-label", {
      snake: "Сбросить игру",
      sms: "Стереть символ",
      ringtone: "Остановить рингтон",
    }[mode]);
    if (mode === "sms") phoneSelect.setAttribute("aria-label", "Вставить пробел");
    if (mode === "snake") renderSnakeControls();
    if (mode === "ringtone") renderRingControls();
    drawLcd();
  }
  if (focus) modeTabs[modes.indexOf(mode)].focus();
}

function togglePower() {
  powered = !powered;
  if (!powered) {
    pauseSnake();
    stopRingtone();
    pendingTap = null;
  }
  app.dataset.power = powered ? "on" : "off";
  byId("power-label").textContent = powered ? "Телефон включён" : "Телефон выключен";
  powerToggle.setAttribute("aria-pressed", String(powered));
  phonePower.setAttribute("aria-pressed", String(powered));
  for (const control of [...deviceKeys, ...languageButtons, smsText]) control.disabled = !powered;
  renderSnakeControls();
  updateSmsControls();
  renderRingControls();
  drawLcd();
}

function useDeviceKey(key) {
  if (!powered) return;
  if (mode === "sms") {
    useSmsKey(key);
  } else if (mode === "snake") {
    if (keypadDirections[key]) turnSnake(keypadDirections[key]);
    if (key === "5") toggleSnake();
  } else if (key === "5") {
    toggleRingtone();
  }
}

function useDeviceAction() {
  if (!powered) return;
  if (mode === "snake") toggleSnake();
  if (mode === "sms") useSmsKey("0");
  if (mode === "ringtone") toggleRingtone();
}

for (const tab of modeTabs) {
  tab.addEventListener("click", () => selectMode(tab.dataset.mode));
  tab.addEventListener("keydown", (event) => {
    const current = modes.indexOf(mode);
    let next;
    if (event.key === "ArrowRight") next = (current + 1) % modes.length;
    if (event.key === "ArrowLeft") next = (current + modes.length - 1) % modes.length;
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = modes.length - 1;
    if (next === undefined) return;
    event.preventDefault();
    selectMode(modes[next], true);
  });
}

for (const button of numberKeys) {
  button.addEventListener("click", () => useDeviceKey(button.dataset.key));
}

for (const button of document.querySelectorAll(".rocker-key")) {
  button.addEventListener("click", () => {
    const step = Number(button.dataset.rocker);
    if (mode === "snake" && snake.phase === "running") {
      turnSnake(step < 0 ? "up" : "down");
    } else {
      selectMode(modes[(modes.indexOf(mode) + step + modes.length) % modes.length]);
    }
  });
}

for (const button of languageButtons) {
  button.addEventListener("click", () => setLanguage(button.dataset.language));
}

powerToggle.addEventListener("click", togglePower);
phonePower.addEventListener("click", togglePower);
phoneSelect.addEventListener("click", useDeviceAction);
phoneClear.addEventListener("click", () => {
  if (mode === "sms") deleteSmsCharacter();
  if (mode === "ringtone") stopRingtone();
  if (mode === "snake") {
    window.clearTimeout(snakeTimer);
    snake = newSnake();
    renderSnakeControls();
  }
});
snakeAction.addEventListener("click", toggleSnake);
ringAction.addEventListener("click", toggleRingtone);
smsText.addEventListener("input", () => {
  pendingTap = null;
  saveDraft();
});
smsText.addEventListener("pointerdown", () => { pendingTap = null; });
for (const event of ["select", "keyup", "click"]) {
  smsText.addEventListener(event, drawLcd);
}
smsClear.addEventListener("click", () => {
  pendingTap = null;
  smsText.value = "";
  saveDraft();
});

document.addEventListener("keydown", (event) => {
  if (!powered || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if (event.target.closest?.("textarea, input, select, [contenteditable='true']")) return;
  const key = event.key.toLowerCase();
  if (mode === "snake" && keyboardDirections[key]) {
    event.preventDefault();
    turnSnake(keyboardDirections[key]);
  } else if (mode === "snake" && key === "escape") {
    pauseSnake();
  } else if (mode === "sms" && key === "backspace") {
    event.preventDefault();
    deleteSmsCharacter();
  } else if (/^[0-9*#]$/.test(key) && !event.repeat) {
    useDeviceKey(key);
  } else if ((key === " " || key === "enter") && !event.repeat && !event.target.closest?.("button")) {
    event.preventDefault();
    useDeviceAction();
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pauseSnake();
    stopRingtone();
  }
});

renderSnakeControls();
updateSmsControls();
