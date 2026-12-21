"use strict";

const lcd = document.querySelector("#lcd");
const pixels = lcd.getContext("2d");
const phone = document.querySelector("#phone");
const phoneKeys = [...phone.querySelectorAll("[data-key]")];
const modeButtons = [...document.querySelectorAll("[data-mode]")];
const panels = [...document.querySelectorAll("[data-panel]")];
const powerStatus = document.querySelector("#power-status");
const powerLabel = document.querySelector("#power-label");
const soundToggle = document.querySelector("#sound-toggle");
const announcement = document.querySelector("#announcement");
const record = document.querySelector("#record");
const snakeAction = document.querySelector("#snake-action");
const smsText = document.querySelector("#sms-text");
const smsCount = document.querySelector("#sms-count");
const smsAction = document.querySelector("#sms-action");
const ringtoneAction = document.querySelector("#ringtone-action");
const ringtoneClock = document.querySelector("#ringtone-clock");
const waveform = document.querySelector("#waveform");
const directionShortcut = document.querySelector("#direction-shortcut");
const directionLabel = document.querySelector("#direction-label");
const enterLabel = document.querySelector("#enter-label");
const hardwareShortcut = document.querySelector("#hardware-shortcut");

const ink = "#2d3d1a";
const dimInk = "#566938";
const modes = ["snake", "sms", "ringtone"];
const modeNames = ["Змейка", "SMS", "Рингтон"];
let mode = "snake";
let menuIndex = 0;
let powered = true;
let muted = false;

const letters = Object.fromEntries(Object.entries({
  " ": "00/00/00/00/00",
  "0": "111/101/101/101/111", "1": "010/110/010/010/111",
  "2": "110/001/010/100/111", "3": "110/001/010/001/110",
  "4": "101/101/111/001/001", "5": "111/100/110/001/110",
  "6": "011/100/111/101/111", "7": "111/001/010/010/010",
  "8": "111/101/111/101/111", "9": "111/101/111/001/110",
  A: "010/101/111/101/101", B: "110/101/110/101/110",
  C: "011/100/100/100/011", D: "110/101/101/101/110",
  E: "111/100/110/100/111", F: "111/100/110/100/100",
  G: "011/100/101/101/011", H: "101/101/111/101/101",
  I: "111/010/010/010/111", J: "001/001/001/101/010",
  K: "101/101/110/101/101", L: "100/100/100/100/111",
  M: "10001/11011/10101/10001/10001", N: "1001/1101/1011/1001/1001",
  O: "010/101/101/101/010", P: "110/101/110/100/100",
  Q: "0110/1001/1001/1011/0111", R: "110/101/110/101/101",
  S: "011/100/010/001/110", T: "111/010/010/010/010",
  U: "101/101/101/101/111", V: "101/101/101/101/010",
  W: "10001/10001/10101/11011/10001", X: "101/101/010/101/101",
  Y: "101/101/010/010/010", Z: "111/001/010/100/111",
  Б: "111/100/110/101/110", Г: "111/100/100/100/100",
  Д: "01110/01010/01010/11111/10001", Ж: "10101/10101/01110/10101/10101",
  З: "110/001/010/001/110", И: "1001/1011/1101/1001/1001",
  Й: "0110/0000/1001/1011/1101", Л: "0011/0101/0101/0101/1001",
  М: "1001/1111/1001/1001/1001", П: "111/101/101/101/101",
  У: "101/101/011/001/110", Ф: "00100/01110/10101/01110/00100",
  Ц: "1010/1010/1010/1111/0001", Ч: "101/101/011/001/001",
  Ш: "10101/10101/10101/10101/11111", Щ: "101010/101010/101010/111111/000001",
  Ъ: "1100/0100/0110/0101/0110", Ы: "1001/1001/1101/1011/1101",
  Ь: "100/100/110/101/110", Э: "110/001/011/001/110",
  Ю: "10010/10101/11101/10101/10010", Я: "011/101/011/101/101",
  Ё: "101/000/111/110/111",
  ".": "0/0/0/0/1", ",": "00/00/00/01/10", ":": "0/1/0/1/0",
  "!": "1/1/1/0/1", "?": "110/001/010/000/010", "-": "000/000/111/000/000",
  "/": "001/001/010/100/100", "+": "000/010/111/010/000", "#": "0101/1111/0101/1111/0101",
  "*": "000/101/010/101/000", "▶": "100/110/111/110/100",
  "–": "0000/0000/1111/0000/0000",
}).map(([character, rows]) => [character, rows.split("/")]));

for (const [cyrillic, latin] of Object.entries({
  А: "A", В: "B", Е: "E", К: "K", Н: "H", О: "O", Р: "P", С: "C", Т: "T", Х: "X",
})) {
  letters[cyrillic] = letters[latin];
}

function storageGet(key) {
  try {
    return localStorage.getItem(key) ?? "";
  } catch {
    return "";
  }
}

function storageSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function say(message) {
  announcement.textContent = message;
}

function changeAction(button, label, icon) {
  button.lastElementChild.textContent = label;
  button.firstElementChild.className = `action-icon icon-${icon}`;
}

function printWidth(text) {
  return [...text.toUpperCase()].reduce((width, character) => {
    const glyph = letters[character] ?? letters["?"];
    return width + glyph[0].length + 1;
  }, 0) - 1;
}

function print(text, x, y, { align = "left", color = ink } = {}) {
  const width = printWidth(text);
  if (align === "center") x -= Math.floor(width / 2);
  if (align === "right") x -= width;

  pixels.fillStyle = color;
  for (const character of text.toUpperCase()) {
    const glyph = letters[character] ?? letters["?"];
    for (let row = 0; row < glyph.length; row++) {
      for (let column = 0; column < glyph[row].length; column++) {
        if (glyph[row][column] === "1") pixels.fillRect(x + column, y + row, 1, 1);
      }
    }
    x += glyph[0].length + 1;
  }
}

function pixelBox(x, y, width, height, color = ink) {
  pixels.strokeStyle = color;
  pixels.strokeRect(x + .5, y + .5, width - 1, height - 1);
}

function drawHeader(title) {
  pixels.fillStyle = ink;
  for (let bar = 0; bar < 4; bar++) {
    pixels.fillRect(2 + bar * 2, 6 - bar, 1, 1 + bar);
  }
  pixelBox(72, 2, 9, 5);
  pixels.fillRect(81, 3, 1, 3);
  pixels.fillRect(74, 4, 5, 1);
  print(title, 42, 2, { align: "center" });
}

const board = { x: 2, y: 9, columns: 20, rows: 8, cell: 4 };
const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const digitDirections = { "2": "up", "4": "left", "6": "right", "8": "down" };
const snake = {
  phase: "ready",
  best: Math.max(0, Number.parseInt(storageGet("3310-snake-best"), 10) || 0),
  timer: 0,
};

function resetSnake() {
  snake.body = [[11, 3], [10, 3], [9, 3], [8, 3], [7, 3], [7, 4], [7, 5], [6, 5], [5, 5]];
  snake.food = [15, 3];
  snake.direction = directions.right;
  snake.turn = null;
  snake.score = 0;
}

function formatScore(score) {
  return String(score).padStart(2, "0");
}

function drawSnake() {
  drawHeader("ЗМЕЙКА");
  pixelBox(1, 8, 82, 34, "#6e8240");
  pixels.fillStyle = "#81975270";
  for (let x = 0; x < board.columns; x++) {
    for (let y = 0; y < board.rows; y++) {
      pixels.fillRect(board.x + x * board.cell + 1, board.y + y * board.cell + 1, 1, 1);
    }
  }

  pixels.fillStyle = ink;
  for (const [x, y] of snake.body) {
    pixels.fillRect(board.x + x * board.cell, board.y + y * board.cell, 3, 3);
  }
  const [headX, headY] = snake.body[0];
  pixels.fillStyle = "#bbd37b";
  pixels.fillRect(board.x + headX * board.cell + 1, board.y + headY * board.cell + 1, 1, 1);

  if (snake.food) {
    const [foodX, foodY] = snake.food;
    const x = board.x + foodX * board.cell;
    const y = board.y + foodY * board.cell;
    pixels.fillStyle = ink;
    pixels.fillRect(x + 1, y, 1, 3);
    pixels.fillRect(x, y + 1, 3, 1);
  }

  const overlay = { paused: "ПАУЗА", lost: "ИГРА ОКОНЧЕНА", won: "ПОБЕДА" }[snake.phase];
  if (overlay) {
    const width = printWidth(overlay) + 10;
    const left = Math.floor((84 - width) / 2);
    pixels.fillStyle = "#bccf82";
    pixels.fillRect(left, 17, width, 16);
    pixelBox(left, 17, width, 16);
    print(overlay, 42, 23, { align: "center" });
  }

  print(`СЧЁТ ${formatScore(snake.score)}`, 2, 43);
  print(snake.phase === "playing" ? "ПАУЗА" : "СТАРТ", 82, 43, { align: "right" });
}

function updateSnakeControls() {
  const labels = {
    ready: "Начать игру",
    playing: "Пауза",
    paused: "Продолжить игру",
    lost: "Играть снова",
    won: "Играть снова",
  };
  changeAction(snakeAction, labels[snake.phase], snake.phase === "playing" ? "pause" : "play");
  record.value = formatScore(snake.best);
}

function pauseSnake() {
  if (snake.phase !== "playing") return;
  clearTimeout(snake.timer);
  snake.phase = "paused";
  updateSnakeControls();
  drawScreen();
}

function scheduleSnakeStep() {
  snake.timer = setTimeout(moveSnake, Math.max(88, 215 - snake.score * 7));
}

function placeFood() {
  const free = [];
  for (let y = 0; y < board.rows; y++) {
    for (let x = 0; x < board.columns; x++) {
      if (!snake.body.some(([partX, partY]) => partX === x && partY === y)) {
        free.push([x, y]);
      }
    }
  }
  return free[Math.floor(Math.random() * free.length)] ?? null;
}

function moveSnake() {
  if (snake.phase !== "playing") return;
  snake.direction = snake.turn ?? snake.direction;
  snake.turn = null;
  const [headX, headY] = snake.body[0];
  const x = headX + snake.direction[0];
  const y = headY + snake.direction[1];
  const grows = snake.food && x === snake.food[0] && y === snake.food[1];
  const occupied = grows ? snake.body : snake.body.slice(0, -1);
  const hitsWall = x < 0 || x >= board.columns || y < 0 || y >= board.rows;

  if (hitsWall || occupied.some(([partX, partY]) => x === partX && y === partY)) {
    snake.phase = "lost";
    say(`Игра окончена. Счёт ${snake.score}.`);
  } else {
    snake.body.unshift([x, y]);
    if (grows) {
      snake.score++;
      if (snake.score > snake.best) {
        snake.best = snake.score;
        storageSet("3310-snake-best", String(snake.best));
      }
      snake.food = placeFood();
      if (!snake.food) {
        snake.phase = "won";
        say(`Победа. Счёт ${snake.score}.`);
      }
    } else {
      snake.body.pop();
    }
  }

  updateSnakeControls();
  drawScreen();
  if (snake.phase === "playing") scheduleSnakeStep();
}

function toggleSnake() {
  if (snake.phase === "playing") {
    pauseSnake();
    say("Игра приостановлена.");
    return;
  }
  if (snake.phase !== "paused") resetSnake();
  snake.phase = "playing";
  updateSnakeControls();
  drawScreen();
  scheduleSnakeStep();
  say("Игра идёт.");
}

function steer(direction) {
  if (snake.phase === "ready") toggleSnake();
  if (snake.phase !== "playing" || snake.turn) return;
  const next = directions[direction];
  const [dx, dy] = snake.direction;
  if (next[0] * dx + next[1] * dy === 0) snake.turn = next;
}

const smsLimit = 160;
const smsAlphabets = {
  RU: { "2": "АБВГ", "3": "ДЕЁЖЗ", "4": "ИЙКЛ", "5": "МНОП", "6": "РСТУ", "7": "ФХЦЧ", "8": "ШЩЪЫ", "9": "ЬЭЮЯ" },
  EN: { "2": "ABC", "3": "DEF", "4": "GHI", "5": "JKL", "6": "MNO", "7": "PQRS", "8": "TUV", "9": "WXYZ" },
};
const sms = {
  language: "RU",
  saved: storageGet("3310-sms-draft").slice(0, smsLimit),
  feedback: "",
  pending: null,
  timer: 0,
};

function smsLines(text) {
  const lines = [""];
  for (const character of text) {
    const last = lines.length - 1;
    if (character === "\n") {
      lines.push("");
    } else if (printWidth(lines[last] + character) > 79) {
      lines.push(character);
    } else {
      lines[last] += character;
    }
  }
  return lines;
}

function drawSms() {
  drawHeader("SMS");
  pixels.fillStyle = "#718748";
  pixels.fillRect(2, 9, 80, 1);

  if (smsText.value) {
    const lines = smsLines(smsText.value);
    const cursorLine = smsLines(smsText.value.slice(0, smsText.selectionEnd)).length - 1;
    const firstLine = Math.max(0, Math.min(cursorLine - 3, lines.length - 4));
    lines.slice(firstLine, firstLine + 4).forEach((line, index) => print(line, 2, 12 + index * 7));
    if (sms.pending) {
      const beforeKey = smsLines(smsText.value.slice(0, sms.pending.index));
      const lineBeforeKey = beforeKey[beforeKey.length - 1];
      const selectedLetter = smsText.value[sms.pending.index];
      const wrapped = printWidth(lineBeforeKey + selectedLetter) > 79;
      const row = beforeKey.length - 1 + Number(wrapped) - firstLine;
      const x = wrapped ? 2 : 3 + printWidth(lineBeforeKey);
      pixels.fillStyle = ink;
      pixels.fillRect(x, 17 + row * 7, printWidth(selectedLetter), 1);
    }
  } else {
    print("ВВЕДИТЕ ТЕКСТ", 42, 22, { align: "center", color: dimInk });
  }

  print(sms.feedback ? sms.feedback.screen : sms.language, 2, 42);
  print(`${smsText.value.length}/160`, 82, 42, { align: "right" });
}

function updateSmsControls() {
  smsCount.value = `${smsText.value.length} / ${smsLimit}`;
  smsAction.disabled = !smsText.value && !sms.saved;
  const label = smsText.value || !sms.saved ? "Сохранить черновик" : "Удалить черновик";
  changeAction(smsAction, sms.feedback ? sms.feedback.label : label, sms.feedback ? "check" : "save");
}

function commitSmsKey() {
  clearTimeout(sms.timer);
  sms.pending = null;
}

function smsChanged() {
  sms.feedback = "";
  updateSmsControls();
  drawScreen();
}

function replaceSms(text, start = smsText.selectionStart, end = smsText.selectionEnd) {
  const room = smsLimit - smsText.value.length + end - start;
  const replacement = text.slice(0, room);
  if (text && !replacement) return false;
  smsText.setRangeText(replacement, start, end, "end");
  return true;
}

function eraseSms() {
  commitSmsKey();
  const end = smsText.selectionEnd;
  let start = smsText.selectionStart;
  if (start === end && start > 0) {
    start -= [...smsText.value.slice(0, start)].at(-1).length;
  }
  replaceSms("", start, end);
  smsChanged();
}

function pressSmsKey(key) {
  if (key === "#") {
    commitSmsKey();
    sms.language = sms.language === "RU" ? "EN" : "RU";
    updateKeyLabels();
    drawScreen();
    say(sms.language === "RU" ? "Русская раскладка." : "Английская раскладка.");
    return;
  }

  const special = { "0": " 0", "1": ".,?!1", "*": "*+-/" };
  const alphabet = smsAlphabets[sms.language][key];
  const options = special[key] ?? (alphabet ? alphabet + key : "");
  if (!options) return;
  const pending = sms.pending;
  const cycle = pending?.key === key && smsText.selectionStart === pending.index + 1
    && smsText.selectionStart === smsText.selectionEnd;
  const index = cycle ? pending.index : smsText.selectionStart;
  const end = cycle ? index + 1 : smsText.selectionEnd;
  const choice = cycle ? (pending.choice + 1) % options.length : 0;
  commitSmsKey();
  if (!replaceSms(options[choice], index, end)) {
    drawScreen();
    return;
  }
  sms.pending = { key, index, choice };
  sms.timer = setTimeout(() => {
    commitSmsKey();
    drawScreen();
  }, 850);
  smsChanged();
}

function saveSms() {
  commitSmsKey();
  if (!smsText.value && !sms.saved) return;
  sms.saved = smsText.value;
  const persisted = storageSet("3310-sms-draft", sms.saved);
  if (!sms.saved) {
    sms.feedback = { screen: "УДАЛЕНО", label: "Черновик удалён" };
  } else if (persisted) {
    sms.feedback = { screen: "СОХРАНЕНО", label: "Черновик сохранён" };
  } else {
    sms.feedback = { screen: "В СЕАНСЕ", label: "Сохранено в сеансе" };
  }
  updateSmsControls();
  drawScreen();
  say(sms.feedback.label);
}

function updateKeyLabels() {
  const language = mode === "sms" ? sms.language : "EN";
  for (const button of phoneKeys) {
    const letters = smsAlphabets[language][button.dataset.key];
    if (letters) button.querySelector("small").textContent = letters;
    if (button.dataset.key === "#") button.querySelector("small").textContent = mode === "sms" ? language : "⇧";
  }
}

// Monophonic excerpt from Francisco Tárrega's Gran Vals.
const eighthNote = .17;
let melodyLength = 0;
const melody = [
  [76, 1], [74, 1], [66, 2], [68, 2], [73, 1], [71, 1], [62, 2],
  [64, 2], [71, 1], [69, 1], [61, 2], [64, 2], [69, 4],
].map(([pitch, beats], index) => {
  const start = melodyLength;
  melodyLength += beats * eighthNote;
  return { index, pitch, start, end: melodyLength };
});
const ringtoneLength = 4;
const ringtone = { playing: false, position: 0, startedAt: 0, frame: 0, note: null };
let audio;

const waveBars = Array.from({ length: 40 }, (_, index) => {
  const bar = document.createElement("span");
  const time = index * ringtoneLength / 40;
  const note = melody.find(({ start, end }) => time >= start && time < end);
  const height = note ? 25 + ((note.pitch * 7 + index * 13) % 46) : 11;
  bar.style.setProperty("--bar", String(height));
  waveform.append(bar);
  return bar;
});

function startVoice() {
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return;

  try {
    if (!audio) {
      const context = new AudioContext();
      const filter = context.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 2400;
      const volume = context.createGain();
      filter.connect(volume);
      volume.connect(context.destination);
      audio = { context, filter, volume, voice: null };
    }
    const { context, filter, volume } = audio;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = "square";
    envelope.gain.value = 0;
    volume.gain.value = muted ? 0 : 1;
    oscillator.connect(envelope);
    envelope.connect(filter);
    audio.voice = { oscillator, envelope };
    oscillator.start();
    context.resume().catch(() => {});
  } catch {
    // The animation can run on browsers where audio output is unavailable.
  }
}

function stopVoice() {
  if (!audio?.voice) return;
  const { oscillator, envelope } = audio.voice;
  const now = audio.context.currentTime;
  envelope.gain.cancelScheduledValues(now);
  envelope.gain.setTargetAtTime(0, now, .008);
  oscillator.stop(now + .035);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
  audio.voice = null;
}

function soundNote(note, position) {
  if (!audio?.voice) return;
  const { oscillator, envelope } = audio.voice;
  const now = audio.context.currentTime;
  const gain = envelope.gain;
  gain.cancelScheduledValues(now);
  gain.setValueAtTime(0, now);
  if (!note) return;
  oscillator.frequency.setValueAtTime(440 * 2 ** ((note.pitch - 69) / 12), now);
  gain.linearRampToValueAtTime(.075, now + .011);
  gain.setTargetAtTime(0, now + Math.max(.02, note.end - position - .035), .014);
}

function drawRingtone() {
  drawHeader("РИНГТОН");
  print("GRAN VALS", 42, 11, { align: "center" });

  const note = ringtone.note;
  for (let column = 0; column < 12; column++) {
    const level = note
      ? Math.max(1, Math.round(3 + 2.6 * Math.sin(column * .62 + note.pitch * .34 + ringtone.position * 12)))
      : [1, 2, 1, 3, 2, 4, 3, 2, 3, 1, 2, 1][column];
    pixels.fillStyle = note ? ink : "#788e49";
    for (let block = 0; block < level; block++) {
      pixels.fillRect(7 + column * 6, 35 - block * 3, 4, 2);
    }
  }

  pixels.fillStyle = "#718748";
  pixels.fillRect(4, 39, 76, 1);
  print(ringtone.playing ? "ПАУЗА" : "▶ СТАРТ", 2, 42);
  print(`0:0${Math.floor(ringtone.position)}`, 82, 42, { align: "right" });
}

function updateRingtoneProgress() {
  ringtoneClock.value = `0:0${Math.floor(ringtone.position)} / 0:04`;
  const current = Math.floor(ringtone.position / ringtoneLength * waveBars.length);
  waveBars.forEach((bar, index) => {
    bar.classList.toggle("heard", index < current);
    bar.classList.toggle("current", index === current && ringtone.playing);
  });
}

function animateRingtone(now) {
  const position = ((now - ringtone.startedAt) / 1000) % ringtoneLength;
  const note = melody.find(({ start, end }) => position >= start && position < end) ?? null;
  if (note !== ringtone.note) soundNote(note, position);
  ringtone.position = position;
  ringtone.note = note;
  updateRingtoneProgress();
  drawScreen();
  ringtone.frame = requestAnimationFrame(animateRingtone);
}

function pauseRingtone() {
  if (!ringtone.playing) return;
  ringtone.playing = false;
  ringtone.note = null;
  cancelAnimationFrame(ringtone.frame);
  stopVoice();
  updateRingtoneProgress();
  changeAction(ringtoneAction, "Продолжить", "play");
  drawScreen();
}

function toggleRingtone() {
  if (ringtone.playing) {
    pauseRingtone();
    say("Рингтон приостановлен.");
    return;
  }
  ringtone.playing = true;
  startVoice();
  const now = performance.now();
  ringtone.startedAt = now - ringtone.position * 1000;
  changeAction(ringtoneAction, "Пауза", "pause");
  animateRingtone(now);
  say("Рингтон воспроизводится.");
}

function drawMenu() {
  drawHeader("МЕНЮ");
  modeNames.forEach((name, index) => {
    const y = 12 + index * 9;
    if (index === menuIndex) {
      pixels.fillStyle = ink;
      pixels.fillRect(2, y - 2, 80, 9);
    }
    const color = index === menuIndex ? "#c4d98c" : ink;
    print(`${index + 1}. ${name}`, 7, y, { color });
  });
  print("ВЫБРАТЬ", 42, 42, { align: "center" });
}

function drawScreen() {
  pixels.clearRect(0, 0, lcd.width, lcd.height);
  if (!powered) return;
  if (mode === "snake") drawSnake();
  if (mode === "sms") drawSms();
  if (mode === "ringtone") drawRingtone();
  if (mode === "menu") drawMenu();
}

function updateInterface() {
  phone.classList.toggle("is-off", !powered);
  powerStatus.setAttribute("aria-pressed", String(powered));
  phone.querySelector(".phone-power").setAttribute("aria-pressed", String(powered));
  powerLabel.textContent = powered ? "Телефон включён" : "Телефон выключен";
  lcd.setAttribute("aria-label", powered
    ? `Пиксельный экран. ${modeNames[modes.indexOf(mode)] ?? "Меню"}`
    : "Пиксельный экран выключен");

  for (const button of modeButtons) {
    button.setAttribute("aria-pressed", String(powered && button.dataset.mode === mode));
  }
  for (const panel of panels) panel.hidden = !powered || panel.dataset.panel !== mode;

  directionShortcut.hidden = !powered || (mode !== "snake" && mode !== "menu");
  directionLabel.textContent = mode === "menu" ? "Навигация" : "Движение";
  enterLabel.textContent = { snake: "Старт / пауза", sms: "Сохранить", ringtone: "Старт / пауза", menu: "Выбрать" }[mode];
  enterLabel.parentElement.hidden = !powered;
  hardwareShortcut.hidden = !powered || mode !== "snake";
  updateKeyLabels();
  drawScreen();
}

function openMode(next) {
  if (mode === next && powered) return;
  pauseSnake();
  pauseRingtone();
  commitSmsKey();
  if (next !== "menu") menuIndex = modes.indexOf(next);
  mode = next;
  powered = true;
  updateInterface();
}

function togglePower() {
  if (powered) {
    pauseSnake();
    pauseRingtone();
    commitSmsKey();
  }
  powered = !powered;
  updateInterface();
}

function toggleSound() {
  muted = !muted;
  soundToggle.setAttribute("aria-pressed", String(!muted));
  soundToggle.title = muted ? "Включить звук" : "Выключить звук";
  if (audio) audio.volume.gain.setTargetAtTime(muted ? 0 : 1, audio.context.currentTime, .02);
}

function pressKey(key) {
  if (key === "power") {
    togglePower();
    return;
  }
  if (!powered) return;
  if (key === "clear") {
    if (mode === "sms" && smsText.value) eraseSms();
    else openMode("menu");
    return;
  }
  if (key === "select") {
    if (mode === "menu") openMode(modes[menuIndex]);
    else if (mode === "snake") toggleSnake();
    else if (mode === "sms") saveSms();
    else if (mode === "ringtone") toggleRingtone();
    return;
  }
  if (mode === "snake") {
    const direction = digitDirections[key] ?? key;
    if (directions[direction]) steer(direction);
  } else if (mode === "sms") {
    pressSmsKey(key);
  } else if (mode === "menu") {
    if (directions[key]) {
      const step = key === "up" || key === "left" ? -1 : 1;
      menuIndex = (menuIndex + step + modes.length) % modes.length;
      drawScreen();
    } else if (/^[123]$/.test(key)) {
      openMode(modes[Number(key) - 1]);
    }
  }
}

for (const button of phoneKeys) {
  button.addEventListener("click", () => pressKey(button.dataset.key));
}
for (const button of modeButtons) {
  button.addEventListener("click", () => openMode(button.dataset.mode));
}
powerStatus.addEventListener("click", togglePower);
soundToggle.addEventListener("click", toggleSound);
snakeAction.addEventListener("click", toggleSnake);
smsAction.addEventListener("click", saveSms);
ringtoneAction.addEventListener("click", toggleRingtone);
smsText.addEventListener("input", () => {
  commitSmsKey();
  smsChanged();
});
smsText.addEventListener("select", drawScreen);
smsText.addEventListener("click", () => {
  commitSmsKey();
  drawScreen();
});

document.addEventListener("keydown", (event) => {
  if (!powered || event.defaultPrevented || event.isComposing) return;
  const { key, code, target } = event;
  if (key === "Escape") {
    event.preventDefault();
    openMode("menu");
    return;
  }
  if (target === smsText || event.ctrlKey || event.metaKey || event.altKey) return;
  if ((key === "Enter" || key === " ") && target instanceof HTMLButtonElement
    && target.matches(":focus-visible")) return;

  const arrows = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
  const wasd = { KeyW: "up", KeyS: "down", KeyA: "left", KeyD: "right" };
  if (arrows[key] && (mode === "snake" || mode === "menu")) {
    event.preventDefault();
    pressKey(arrows[key]);
  } else if (wasd[code] && mode === "snake") {
    event.preventDefault();
    pressKey(wasd[code]);
  } else if (key === "Enter" || (key === " " && mode !== "sms")) {
    event.preventDefault();
    if (!event.repeat) pressKey("select");
  } else if (mode === "sms" && key === "Backspace") {
    event.preventDefault();
    eraseSms();
  } else if (mode === "sms" && key.length === 1) {
    event.preventDefault();
    commitSmsKey();
    if (replaceSms(key)) smsChanged();
  } else if (/^[0-9]$/.test(key)) {
    pressKey(key);
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pauseSnake();
    pauseRingtone();
  }
});

smsText.value = sms.saved;
smsText.setSelectionRange(smsText.value.length, smsText.value.length);
resetSnake();
updateSmsControls();
updateSnakeControls();
updateInterface();
