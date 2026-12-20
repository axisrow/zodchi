"use strict";

const lcd = document.getElementById("lcd");
const pixels = lcd.getContext("2d");
const lcdWindow = document.getElementById("lcd-window");
const stage = document.querySelector(".device-stage");
const powerLabel = document.getElementById("power-label");
const announcement = document.getElementById("announcement");
const soundToggle = document.getElementById("sound-toggle");
const soundLabel = document.getElementById("sound-label");
const tabs = Array.from(document.querySelectorAll(".mode-tab"));
const keys = new Map(
  Array.from(stage.querySelectorAll("[data-key]"), (key) => [key.dataset.key, key])
);

let mode = "snake";
let powered = true;
let soundEnabled = true;

const ink = "#2b3c23";
const dimInk = "#35492b53";
const glyphs = {
  " ": [0, 0, 0, 0, 0],
  "0": [7, 5, 5, 5, 7], "1": [2, 6, 2, 2, 7], "2": [7, 1, 7, 4, 7],
  "3": [7, 1, 7, 1, 7], "4": [5, 5, 7, 1, 1], "5": [7, 4, 7, 1, 7],
  "6": [7, 4, 7, 5, 7], "7": [7, 1, 2, 2, 2], "8": [7, 5, 7, 5, 7],
  "9": [7, 5, 7, 1, 7], ".": [0, 0, 0, 0, 2], ",": [0, 0, 0, 2, 4],
  "!": [2, 2, 2, 0, 2], "?": [7, 1, 3, 0, 2], ":": [0, 2, 0, 2, 0],
  ";": [0, 2, 0, 2, 4], "-": [0, 0, 7, 0, 0], "+": [0, 2, 7, 2, 0],
  "/": [1, 1, 2, 4, 4], "*": [0, 5, 2, 5, 0], "#": [5, 7, 5, 7, 5],
  "(": [1, 2, 2, 2, 1], ")": [4, 2, 2, 2, 4], "@": [7, 5, 7, 4, 7],
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [7, 4, 4, 4, 7],
  D: [6, 5, 5, 5, 6], E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4],
  G: [7, 4, 5, 5, 7], H: [5, 5, 7, 5, 5], I: [7, 2, 2, 2, 7],
  J: [1, 1, 1, 5, 7], K: [5, 6, 4, 6, 5], L: [4, 4, 4, 4, 7],
  M: [5, 7, 7, 5, 5], N: [5, 7, 7, 7, 5], O: [7, 5, 5, 5, 7],
  P: [7, 5, 7, 4, 4], Q: [7, 5, 5, 7, 1], R: [6, 5, 6, 5, 5],
  S: [7, 4, 7, 1, 7], T: [7, 2, 2, 2, 2], U: [5, 5, 5, 5, 7],
  V: [5, 5, 5, 5, 2], W: [5, 5, 7, 7, 5], X: [5, 5, 2, 5, 5],
  Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
  Б: [7, 4, 7, 5, 7], Г: [7, 4, 4, 4, 4], Д: [3, 5, 5, 7, 5],
  Ё: [5, 0, 7, 6, 7], Ж: [5, 7, 2, 7, 5], И: [5, 5, 7, 7, 5],
  Й: [2, 0, 5, 7, 5], Л: [3, 5, 5, 5, 5], П: [7, 5, 5, 5, 5],
  У: [5, 5, 7, 1, 6], Ф: [2, 7, 7, 7, 2], Ц: [5, 5, 5, 7, 1],
  Ч: [5, 5, 7, 1, 1], Ш: [5, 5, 5, 5, 7], Щ: [5, 5, 5, 7, 1],
  Ъ: [6, 2, 3, 3, 3], Ы: [5, 5, 7, 7, 7], Ь: [4, 4, 6, 5, 6],
  Э: [7, 1, 3, 1, 7], Ю: [5, 5, 7, 5, 5], Я: [7, 5, 7, 3, 5]
};
const matchingLetters = {
  А: "A", В: "B", Е: "E", З: "3", К: "K", М: "M", Н: "H",
  О: "O", Р: "P", С: "C", Т: "T", Х: "X"
};

function paint(x, y, width, height, color = ink) {
  pixels.fillStyle = color;
  pixels.fillRect(x, y, width, height);
}

function pixelText(text, x, y) {
  for (const character of text) {
    const upper = character.toUpperCase();
    const glyph = glyphs[matchingLetters[upper] ?? upper] ?? glyphs["?"];
    glyph.forEach((row, line) => {
      for (let column = 0; column < 3; column++) {
        if (row & (4 >> column)) paint(x + column, y + line, 1, 1);
      }
    });
    x += 4;
  }
}

function centeredText(text, y) {
  pixelText(text, Math.floor((lcd.width - (text.length * 4 - 1)) / 2), y);
}

function screenHeader(label) {
  for (let bar = 0; bar < 4; bar++) {
    paint(3 + 3 * bar, 5 - bar, 2, bar + 1);
  }
  paint(71, 2, 9, 5);
  pixels.clearRect(72, 3, 7, 3);
  paint(73, 3, 5, 3);
  paint(80, 3, 1, 3);
  centeredText(label, 1);
  paint(3, 8, 78, 1, dimInk);
}

function readStorage(key) {
  try {
    return localStorage.getItem("nokia3310." + key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem("nokia3310." + key, value);
    return true;
  } catch {
    return false;
  }
}

const board = { columns: 26, rows: 11, x: 3, y: 9, cell: 3 };
const directions = {
  2: { x: 0, y: -1 }, 4: { x: -1, y: 0 },
  6: { x: 1, y: 0 }, 8: { x: 0, y: 1 }
};
const arrowKeys = { ArrowUp: "2", ArrowLeft: "4", ArrowRight: "6", ArrowDown: "8" };
const previewSnake = [
  [17, 4], [16, 4], [15, 4], [14, 4], [13, 4], [12, 4], [12, 5],
  [12, 6], [12, 7], [11, 7], [10, 7], [9, 7], [8, 7], [7, 7],
  [6, 7], [6, 6], [6, 5], [6, 4], [6, 3], [5, 3], [4, 3], [3, 3]
].map(([x, y]) => ({ x, y }));
const previewFood = { x: 21, y: 4 };

const score = document.getElementById("score");
const record = document.getElementById("record");
const snakeAction = document.getElementById("snake-action");
const snakeCaption = document.getElementById("snake-caption");
const gameInstructions = "Собирайте точки, обходите стены и свой хвост.";
const snakeViews = {
  ready: { action: "Играть", softKey: "СТАРТ", caption: gameInstructions, label: "Змейка готова к игре." },
  running: { action: "Пауза", softKey: "ПАУЗА", caption: gameInstructions, label: "Змейка в игре." },
  paused: { action: "Продолжить", softKey: "ДАЛЕЕ", caption: "Игра на паузе.", label: "Игра на паузе.", notice: "ПАУЗА" },
  lost: { action: "Играть снова", softKey: "ПОВТОР", caption: "Игра окончена.", label: "Игра окончена.", notice: "КОНЕЦ ИГРЫ" },
  won: { action: "Играть снова", softKey: "ПОВТОР", caption: "Победа! Вы заполнили всё поле.", label: "Победа!", notice: "ПОБЕДА" }
};
const game = {
  phase: "ready",
  points: 0,
  best: Math.max(0, parseInt(readStorage("record"), 10) || 0),
  body: [],
  food: null,
  direction: directions[6],
  turns: [],
  timer: 0
};

function setAction(button, label, icon) {
  button.querySelector(".action-label").textContent = label;
  button.querySelector(".action-icon").className = "action-icon action-" + icon;
}

function updateScore() {
  score.textContent = String(game.points).padStart(2, "0");
  record.textContent = String(game.best).padStart(2, "0");
}

function updateSnakeControls() {
  const view = snakeViews[game.phase];
  setAction(snakeAction, view.action, game.phase === "running" ? "pause" : "play");
  snakeCaption.textContent = view.caption;
  snakeAction.disabled = !powered;
  updateScore();
}

function drawSnake() {
  screenHeader("ЗМЕЙКА");
  for (let y = 0; y < board.rows; y += 2) {
    for (let x = 0; x < board.columns; x += 2) {
      paint(board.x + x * board.cell + 1, board.y + y * board.cell + 1, 1, 1, dimInk);
    }
  }

  const isPreview = game.phase === "ready";
  const body = isPreview ? previewSnake : game.body;
  const food = isPreview ? previewFood : game.food;
  body.forEach(({ x, y }) => {
    paint(board.x + x * board.cell, board.y + y * board.cell, board.cell, board.cell);
  });

  if (body.length) {
    const head = body[0];
    const direction = isPreview ? directions[6] : game.direction;
    pixels.clearRect(
      board.x + head.x * board.cell + 1 + direction.x,
      board.y + head.y * board.cell + 1 + direction.y, 1, 1
    );
  }
  if (food) {
    const x = board.x + food.x * board.cell;
    const y = board.y + food.y * board.cell;
    paint(x + 1, y, 1, 3);
    paint(x, y + 1, 3, 1);
  }

  const view = snakeViews[game.phase];
  if (view.notice) {
    const width = view.notice.length * 4 + 10;
    const left = Math.floor((lcd.width - width) / 2);
    pixels.clearRect(left, 18, width, 15);
    paint(left, 18, width, 1);
    paint(left, 32, width, 1);
    paint(left, 19, 1, 13);
    paint(left + width - 1, 19, 1, 13);
    centeredText(view.notice, 23);
  }
  centeredText(view.softKey, 43);
  const points = String(game.points).padStart(2, "0");
  pixelText(points, 82 - points.length * 4, 43);
}

function sameCell(first, second) {
  return first.x === second.x && first.y === second.y;
}

function nextFood() {
  const empty = [];
  for (let y = 0; y < board.rows; y++) {
    for (let x = 0; x < board.columns; x++) {
      const cell = { x, y };
      if (!game.body.some((segment) => sameCell(segment, cell))) empty.push(cell);
    }
  }
  return empty.length ? empty[Math.floor(Math.random() * empty.length)] : null;
}

function changeGamePhase(phase) {
  clearTimeout(game.timer);
  game.phase = phase;
  updateSnakeControls();
  renderScreen();
}

function scheduleMove() {
  game.timer = setTimeout(moveSnake, Math.max(85, 180 - game.points * 4));
}

function moveSnake() {
  if (game.phase !== "running") return;

  game.direction = game.turns.shift() ?? game.direction;
  const head = { x: game.body[0].x + game.direction.x, y: game.body[0].y + game.direction.y };
  const grows = game.food && sameCell(head, game.food);
  const hitsWall = head.x < 0 || head.x >= board.columns || head.y < 0 || head.y >= board.rows;
  const hitsBody = game.body.some((segment, index) =>
    (grows || index < game.body.length - 1) && sameCell(segment, head)
  );
  if (hitsWall || hitsBody) {
    changeGamePhase("lost");
    announcement.textContent = "Игра окончена. Счёт " + game.points + ".";
    return;
  }

  game.body.unshift(head);
  if (grows) {
    game.points++;
    if (game.points > game.best) {
      game.best = game.points;
      writeStorage("record", String(game.best));
    }
    game.food = nextFood();
    if (!game.food) {
      changeGamePhase("won");
      announcement.textContent = "Победа! Вы заполнили всё поле.";
      return;
    }
    updateScore();
  } else {
    game.body.pop();
  }
  renderScreen();
  scheduleMove();
}

function turnSnake(key) {
  if (game.phase !== "running" || game.turns.length === 2) return;
  const direction = directions[key];
  const previous = game.turns.at(-1) ?? game.direction;
  if (sameCell(direction, previous) || (direction.x === -previous.x && direction.y === -previous.y)) return;
  game.turns.push(direction);
}

function toggleGame() {
  if (game.phase === "running") {
    game.turns.length = 0;
    changeGamePhase("paused");
    return;
  }
  if (game.phase !== "paused") {
    game.points = 0;
    game.body = [7, 6, 5, 4].map((x) => ({ x, y: 5 }));
    game.food = { x: 15, y: 5 };
    game.direction = directions[6];
    game.turns.length = 0;
  }
  changeGamePhase("running");
  scheduleMove();
}

const smsText = document.getElementById("sms-text");
const smsCounter = document.getElementById("sms-counter");
const smsLayout = document.getElementById("sms-layout");
const smsSave = document.getElementById("sms-save");
const draftStatus = document.getElementById("draft-status");
const textLayouts = [
  { name: "АБВ", groups: [" ", ".,?!-:;", "АБВГ", "ДЕЁЖЗ", "ИЙКЛ", "МНОП", "РСТУ", "ФХЦЧ", "ШЩЪЫ", "ЬЭЮЯ"] },
  { name: "ABC", groups: [" ", ".,?!-:;", "ABC", "DEF", "GHI", "JKL", "MNO", "PQRS", "TUV", "WXYZ"] },
  { name: "123", groups: null }
];
let layoutIndex = 0;
let lastTap = null;
let savedDraft = (readStorage("draft") ?? "").slice(0, smsText.maxLength);
smsText.value = savedDraft;
smsText.setSelectionRange(savedDraft.length, savedDraft.length);

function updateSmsControls() {
  const length = smsText.value.length;
  smsCounter.textContent = length + " / " + smsText.maxLength;
  smsSave.disabled = !powered || (!length && !savedDraft);
  smsText.disabled = !powered;
  smsLayout.disabled = !powered;
  draftStatus.textContent = savedDraft && smsText.value === savedDraft ? "Черновик сохранён" : "Черновик";
}

function updateLegends() {
  const { groups } = textLayouts[mode === "sms" ? layoutIndex : 1];
  stage.querySelectorAll("[data-legend]").forEach((legend) => {
    const key = legend.parentElement;
    const digit = key.dataset.key;
    const symbols = groups?.[digit].slice(0, digit === "1" ? 4 : 5) ?? "";
    legend.textContent = symbols;
    key.setAttribute("aria-label", symbols ? digit + " " + symbols : digit);
  });
}

function changeLayout() {
  lastTap = null;
  layoutIndex = (layoutIndex + 1) % textLayouts.length;
  const { name } = textLayouts[layoutIndex];
  smsLayout.textContent = name;
  smsLayout.setAttribute("aria-label", "Раскладка " + name + ". Сменить раскладку");
  updateLegends();
  renderScreen();
}

function replaceText(text, start, end) {
  if (smsText.value.length - (end - start) + text.length > smsText.maxLength) return false;
  smsText.setRangeText(text, start, end, "end");
  updateSmsControls();
  renderScreen();
  return true;
}

function typeWithKey(key) {
  if (key === "#") {
    changeLayout();
    return;
  }
  const layout = textLayouts[layoutIndex];
  const symbols = key === "*" ? "*+@/()" : layout.groups?.[key] ?? key;
  const now = performance.now();
  let start = smsText.selectionStart;
  const end = smsText.selectionEnd;
  let symbolIndex = 0;

  if (lastTap?.key === key && symbols.length > 1 && now - lastTap.time < 900 &&
      start === end && end === lastTap.start + 1) {
    start = lastTap.start;
    symbolIndex = (lastTap.symbolIndex + 1) % symbols.length;
  }
  if (replaceText(symbols[symbolIndex], start, end)) {
    lastTap = { key, time: now, start, symbolIndex };
  }
}

function eraseText() {
  lastTap = null;
  let start = smsText.selectionStart;
  const end = smsText.selectionEnd;
  if (start === end && start > 0) {
    start -= Array.from(smsText.value.slice(0, start)).at(-1).length;
  }
  replaceText("", start, end);
}

function saveDraft() {
  if (smsSave.disabled) return;
  lastTap = null;
  if (writeStorage("draft", smsText.value)) {
    savedDraft = smsText.value;
    updateSmsControls();
    if (!savedDraft) draftStatus.textContent = "Черновик очищен";
  } else {
    draftStatus.textContent = "Сохранение недоступно";
  }
}

function drawSms() {
  screenHeader("SMS");
  const value = smsText.value;
  if (!value) {
    paint(30, 14, 24, 1);
    paint(30, 28, 24, 1);
    paint(30, 15, 1, 13);
    paint(53, 15, 1, 13);
    for (let step = 0; step < 11; step++) {
      paint(31 + step, 15 + step, 1, 1);
      paint(52 - step, 15 + step, 1, 1);
    }
    centeredText("НОВОЕ SMS", 32);
  } else {
    const lines = [{ text: "", start: 0 }];
    let offset = 0;
    let column = 0;
    for (const character of value) {
      if (character === "\n") {
        lines.push({ text: "", start: offset + 1 });
        column = 0;
      } else {
        if (column === 19) {
          lines.push({ text: "", start: offset });
          column = 0;
        }
        lines.at(-1).text += character;
        column++;
      }
      offset += character.length;
    }

    const cursor = smsText.selectionEnd;
    const cursorRow = lines.findLastIndex(({ start }) => start <= cursor);
    const top = Math.max(0, cursorRow - 3);
    lines.slice(top, top + 4).forEach(({ text }, row) => pixelText(text, 4, 12 + row * 7));
    const cursorColumn = Array.from(value.slice(lines[cursorRow].start, cursor)).length;
    paint(4 + cursorColumn * 4, 17 + (cursorRow - top) * 7, 3, 1);
  }
  const layoutName = textLayouts[layoutIndex].name;
  pixelText(layoutName, 4, 43);
  centeredText("СОХР.", 43);
}

const ringtoneAction = document.getElementById("ringtone-action");
const waveform = document.getElementById("waveform");
const elapsedTime = document.getElementById("elapsed-time");
const trackDuration = document.getElementById("track-duration");
const beat = 0.136;
const leadIn = 0.045;
const melody = [];
let tuneLength = 0;

// The monophonic phrase from Francisco Tárrega's Gran Vals.
for (const [pitch, beats] of [
  [76, 1], [74, 1], [66, 2], [68, 2], [73, 1], [71, 1], [62, 2],
  [64, 2], [71, 1], [69, 1], [61, 2], [64, 2], [69, 4]
]) {
  const duration = beats * beat;
  melody.push({ pitch, at: tuneLength, duration });
  tuneLength += duration;
}

const tune = { playing: false, elapsed: 0, frame: 0, start: 0, audio: null };
let audioContext;

const waveHeights = Array.from({ length: 44 }, (_, index) => {
  const time = (index + 0.5) * tuneLength / 44;
  const note = melody.findLast(({ at }) => at <= time);
  const envelope = Math.sin(Math.PI * (time - note.at) / note.duration);
  return 16 + Math.round(67 * envelope * (0.53 + (note.pitch - 61) / 38) + (index % 3) * 4);
});
const waveBars = waveHeights.map((height) => {
  const bar = document.createElement("span");
  bar.className = "wave-bar";
  bar.style.setProperty("--bar-height", height + "%");
  waveform.append(bar);
  return bar;
});

function formatTime(seconds) {
  return "0:" + String(seconds).padStart(2, "0");
}

trackDuration.textContent = formatTime(Math.ceil(tuneLength));

function updateRingtoneControls() {
  setAction(ringtoneAction, tune.playing ? "Остановить" : "Воспроизвести", tune.playing ? "stop" : "play");
  ringtoneAction.disabled = !powered;
}

function paintWaveform() {
  const progress = Math.floor(tune.elapsed * waveBars.length / tuneLength);
  waveBars.forEach((bar, index) => {
    bar.classList.toggle("is-played", index < progress);
    bar.classList.toggle("is-current", index === progress && tune.playing);
  });
  const seconds = tune.elapsed >= tuneLength ? Math.ceil(tuneLength) : Math.floor(tune.elapsed);
  elapsedTime.textContent = formatTime(seconds);
}

function drawRingtone() {
  screenHeader("РИНГТОН");
  centeredText("NOKIA TUNE", 12);
  const note = melody.findLast(({ at }) => at <= tune.elapsed);
  for (let index = 0; index < 15; index++) {
    const x = 5 + index * 5;
    const profile = waveHeights[Math.floor(index * waveHeights.length / 15)] / 100;
    let height = Math.round(3 + 10 * profile);
    if (tune.playing) {
      const pulse = (Math.sin(tune.elapsed * (23 + note.pitch / 9) + index * 0.79) + 1) / 2;
      height = Math.round(2 + 17 * pulse * (0.48 + profile / 1.65));
    }
    for (let level = 0; level < height; level += 2) {
      paint(x, 38 - level, 3, 1);
    }
  }
  centeredText(tune.playing ? "СТОП" : "ИГРАТЬ", 43);
}

function playTuneAudio() {
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return null;

  try {
    audioContext ??= new AudioContext();
    if (audioContext.state !== "running") audioContext.resume().catch(() => {});
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    const volume = audioContext.createGain();
    oscillator.type = "square";
    envelope.gain.value = 0;
    volume.gain.value = soundEnabled ? 0.055 : 0;
    oscillator.connect(envelope).connect(volume).connect(audioContext.destination);

    const start = audioContext.currentTime + leadIn;
    for (const note of melody) {
      const at = start + note.at;
      const off = at + note.duration * 0.89;
      oscillator.frequency.setValueAtTime(440 * 2 ** ((note.pitch - 69) / 12), at);
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(0.95, at + 0.008);
      envelope.gain.linearRampToValueAtTime(0.72, off - 0.024);
      envelope.gain.linearRampToValueAtTime(0, off);
    }
    oscillator.addEventListener("ended", () => {
      oscillator.disconnect();
      envelope.disconnect();
      volume.disconnect();
    }, { once: true });
    oscillator.start(start);
    oscillator.stop(start + tuneLength);
    return { oscillator, volume, start };
  } catch {
    return null;
  }
}

function animateTune(now) {
  const elapsed = tune.audio && audioContext.state === "running"
    ? audioContext.currentTime - tune.audio.start
    : (now - tune.start) / 1000;
  tune.elapsed = Math.max(tune.elapsed, Math.min(tuneLength, elapsed));
  if (tune.elapsed >= tuneLength) {
    stopTune(false);
    return;
  }
  paintWaveform();
  renderScreen();
  tune.frame = requestAnimationFrame(animateTune);
}

function stopTune(resetProgress = true) {
  cancelAnimationFrame(tune.frame);
  if (tune.audio) {
    const now = audioContext.currentTime;
    tune.audio.volume.gain.setTargetAtTime(0, now, 0.006);
    tune.audio.oscillator.stop(Math.min(now + 0.02, tune.audio.start + tuneLength));
    tune.audio = null;
  }
  tune.playing = false;
  if (resetProgress) tune.elapsed = 0;
  updateRingtoneControls();
  paintWaveform();
  renderScreen();
}

function toggleTune() {
  if (tune.playing) {
    stopTune();
    return;
  }
  tune.playing = true;
  tune.elapsed = 0;
  tune.start = performance.now() + leadIn * 1000;
  tune.audio = playTuneAudio();
  updateRingtoneControls();
  paintWaveform();
  renderScreen();
  tune.frame = requestAnimationFrame(animateTune);
}

function renderScreen() {
  pixels.clearRect(0, 0, lcd.width, lcd.height);
  let description = "Пиксельный экран выключен.";
  if (powered) {
    if (mode === "snake") {
      drawSnake();
      description = "Пиксельный экран. " + snakeViews[game.phase].label;
    } else if (mode === "sms") {
      drawSms();
      description = "Пиксельный экран. Редактор SMS.";
    } else {
      drawRingtone();
      description = tune.playing ? "Пиксельный визуализатор мелодии Nokia Tune." : "Пиксельный экран. Nokia Tune.";
    }
  }
  if (lcd.getAttribute("aria-label") !== description) lcd.setAttribute("aria-label", description);
}

function selectMode(next) {
  if (mode === next) return;
  if (mode === "snake" && game.phase === "running") toggleGame();
  if (mode === "ringtone") stopTune();
  lastTap = null;
  mode = next;
  tabs.forEach((tab) => {
    const selected = tab.dataset.mode === mode;
    tab.setAttribute("aria-selected", String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute("aria-controls")).hidden = !selected;
  });
  updateLegends();
  renderScreen();
}

function handlePower() {
  powered = !powered;
  keys.get("power").setAttribute("aria-pressed", String(powered));
  powerLabel.textContent = powered ? "Включён" : "Выключен";
  stage.classList.toggle("is-off", !powered);
  lcdWindow.classList.toggle("is-off", !powered);
  if (!powered) {
    if (game.phase === "running") toggleGame();
    if (tune.playing) stopTune();
    lastTap = null;
  }
  updateSnakeControls();
  updateSmsControls();
  updateRingtoneControls();
  renderScreen();
}

function runAction() {
  if (mode === "snake") toggleGame();
  else if (mode === "sms") saveDraft();
  else toggleTune();
}

function handleClear() {
  if (mode === "sms") {
    eraseText();
  } else if (mode === "ringtone") {
    stopTune();
  } else if (game.phase === "running") {
    toggleGame();
  } else {
    game.points = 0;
    changeGamePhase("ready");
  }
}

function usePhoneKey(key) {
  if (key === "power") {
    handlePower();
    return;
  }
  if (!powered) return;

  if (key === "select") {
    runAction();
  } else if (key === "clear") {
    handleClear();
  } else if (key === "up" || key === "down") {
    if (mode === "snake" && game.phase === "running") {
      turnSnake(key === "up" ? "2" : "8");
    } else {
      const current = tabs.findIndex((tab) => tab.dataset.mode === mode);
      const step = key === "up" ? -1 : 1;
      selectMode(tabs[(current + step + tabs.length) % tabs.length].dataset.mode);
    }
  } else if (mode === "snake" && Object.hasOwn(directions, key)) {
    turnSnake(key);
  } else if (mode === "sms") {
    typeWithKey(key);
  }
}

for (const [key, button] of keys) {
  button.addEventListener("click", () => usePhoneKey(key));
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectMode(tab.dataset.mode));
  tab.addEventListener("keydown", (event) => {
    const positions = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    };
    if (!Object.hasOwn(positions, event.key)) return;
    event.preventDefault();
    const next = tabs[positions[event.key]];
    selectMode(next.dataset.mode);
    next.focus();
  });
});

const keyHighlights = new WeakMap();
function flashKey(key) {
  const button = keys.get(key);
  if (!button) return;
  clearTimeout(keyHighlights.get(button));
  button.classList.add("is-pressed");
  keyHighlights.set(button, setTimeout(() => button.classList.remove("is-pressed"), 120));
}

document.addEventListener("keydown", (event) => {
  if (!powered || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("textarea, input, [contenteditable]")) return;
  const key = arrowKeys[event.key] ?? event.key;
  if (mode === "snake" && game.phase === "running" && Object.hasOwn(directions, key)) {
    event.preventDefault();
    flashKey(key);
    turnSnake(key);
  } else if (mode === "sms" && /^[0-9*#]$/.test(event.key)) {
    event.preventDefault();
    if (!event.repeat) {
      flashKey(key);
      typeWithKey(key);
    }
  } else if (event.key === "Escape") {
    handleClear();
  } else if ((event.key === " " || event.key === "Enter") && !target?.closest("button")) {
    event.preventDefault();
    if (!event.repeat) runAction();
  }
});

soundToggle.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  soundToggle.setAttribute("aria-pressed", String(soundEnabled));
  soundLabel.textContent = soundEnabled ? "Звук включён" : "Звук выключен";
  if (tune.audio) {
    tune.audio.volume.gain.setTargetAtTime(soundEnabled ? 0.055 : 0, audioContext.currentTime, 0.012);
  }
});

smsText.addEventListener("input", () => {
  lastTap = null;
  updateSmsControls();
  renderScreen();
});
smsText.addEventListener("pointerdown", () => { lastTap = null; });
smsText.addEventListener("keydown", () => { lastTap = null; });
smsText.addEventListener("select", renderScreen);
smsText.addEventListener("keyup", renderScreen);
smsLayout.addEventListener("click", changeLayout);
smsSave.addEventListener("click", saveDraft);
snakeAction.addEventListener("click", toggleGame);
ringtoneAction.addEventListener("click", toggleTune);
document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.phase === "running") toggleGame();
});

updateSnakeControls();
updateSmsControls();
updateRingtoneControls();
updateLegends();
renderScreen();
