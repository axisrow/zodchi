"use strict";

const display = document.querySelector("#display");
const screen = display.getContext("2d");
const message = document.querySelector("#message");
const instructions = document.querySelector("#instructions");
const modeButtons = [...document.querySelectorAll("[data-mode]")];
const phoneKeys = new Map([...document.querySelectorAll("[data-key]")].map(button => [button.dataset.key, button]));
const ink = "#2b3b24";
const mutedInk = "#566744";
const faintInk = "#68774738";
const padScore = score => String(score).padStart(2, "0");

// Each character stores seven rows of five pixels, encoded in base 32.
const glyphs = {
  "0": "ehjlnhe", "1": "4c4444e", "2": "eh1248v", "3": "u11e11u",
  "4": "26aiv22", "5": "vgug11u", "6": "egguhhe", "7": "v124888",
  "8": "ehhehhe", "9": "ehhf11e", "A": "ehhvhhh", "B": "uhhuhhu", "C": "ehggghe",
  "D": "uihhhiu", "E": "vgguggv", "F": "vgguggg", "G": "ehgnhhe",
  "H": "hhhvhhh", "I": "e44444e", "J": "7111hhe", "K": "hikokih", "L": "ggggggv",
  "M": "hrllhhh", "N": "hppljhh", "O": "ehhhhhe", "P": "uhhuggg", "Q": "ehhhlid",
  "R": "uhhukih", "S": "ehge1he", "T": "v444444", "U": "hhhhhhe", "V": "hhhhha4",
  "W": "hhhllra", "X": "hha4ahh", "Y": "hha4444", "Z": "v1248gv",
  "Б": "vgguhhu", "Г": "vgggggg", "Д": "6aaiivh", "Ё": "a0vgugv", "Ж": "lllelll",
  "З": "u11e11u", "И": "hhjlphh", "Й": "a4hjlph", "Л": "799999h",
  "П": "vhhhhhh", "У": "hhhf11e", "Ф": "4ellle4", "Ц": "iiiijv1",
  "Ч": "hhhf111", "Ш": "llllllv", "Щ": "lllllv1", "Ъ": "ogguhhu",
  "Ы": "hhhtllt", "Ь": "ggguhhu", "Э": "eh1f1he", "Ю": "illtlll",
  "Я": "fhhf9hh", ".": "0000066", ",": "0000064", "!": "4444404",
  "?": "eh12404", ":": "0060060", "-": "000e000", "+": "004e400", "/": "112448g",
  "(": "2488842", ")": "8422248", "*": "0alela0", "#": "0avava0",
  "_": "000000v", "'": "4400000", '"': "aa00000", "@": "ehnlngf", "…": "000000l", ";": "0060064"
};
const aliases = { А: "A", В: "B", Е: "E", К: "K", М: "M", Н: "H", О: "O", Р: "P", С: "C", Т: "T", Х: "X" };
const lowercase = {
  a: "00e1fhf", b: "gguhhhu", c: "00fgggf", d: "11fhhhf", e: "00ehvgf", f: "6aguggg",
  g: "00fhhfu", h: "gguhhhh", i: "40c444e", j: "206222c",
  k: "gghikih", l: "c44444e", m: "00qllll", n: "00uhhhh", o: "00ehhhe", p: "00uhhug",
  q: "00fhhf1", r: "00bgggg", s: "00fge1u", t: "44e4446", u: "00hhhhf",
  v: "00hhha4", w: "00hllra", x: "00ha4ah", y: "00hhhfu", z: "00v248v",
  б: "7guhhhe", в: "00uhihu", г: "00vgggg", д: "006aivh", ё: "a0ehvgf",
  ж: "00llell", з: "00u161u", и: "00hjlph", й: "a4hjlph",
  к: "00hikih", л: "007999h", м: "00hrlhh", н: "00hhvhh", п: "00vhhhh",
  т: "00v4444", ф: "04elel4", ц: "00iijv1", ч: "00hhf11", ш: "00llllv", щ: "00lllv1",
  ъ: "00oouhu", ы: "00hhtlt", ь: "00gguhu", э: "00u1f1u", ю: "00iltll", я: "00fhf9h"
};
const lowercaseAliases = { а: "a", е: "e", о: "o", р: "p", с: "c", у: "y", х: "x" };

function pixels(value, x, y, { align = "left", color = ink, preserveCase = false } = {}) {
  const characters = [...(preserveCase ? value : value.toUpperCase())];
  const width = characters.length * 6 - 1;
  if (align === "center") x -= Math.floor(width / 2);
  if (align === "right") x -= width;
  screen.fillStyle = color;
  characters.forEach((character, column) => {
    if (character === " ") return;
    const glyph = lowercase[lowercaseAliases[character] || character] ||
      glyphs[aliases[character] || character] || glyphs["?"];
    [...glyph].forEach((row, rowIndex) => {
      const bits = parseInt(row, 32);
      for (let bit = 0; bit < 5; bit++) {
        if (bits & (16 >> bit)) screen.fillRect(x + column * 6 + bit, y + rowIndex, 1, 1);
      }
    });
  });
}

function block(x, y, width, height, color = ink) {
  screen.fillStyle = color;
  screen.fillRect(x, y, width, height);
}

const icons = {
  snake: ["............", "............", "..######....", "..#....#....", "..#....#..#.", "..#....#....", "..#..###....", "..#..#......", "..####......", "............", "............", "............"],
  sms: ["............", "............", ".##########.", ".##......##.", ".#.#....#.#.", ".#..#..#..#.", ".#...##...#.", ".#........#.", ".##########.", "............", "............", "............"],
  ring: ["............", "............", "......####..", "......#..#..", "......####..", "......#..#..", "......#..#..", "....###.##..", "....###.##..", "............", "............", "............"],
  record: ["............", "............", "..########..", "..##....##..", "..##....##..", "...######...", "....####....", ".....##.....", ".....##.....", "...######...", "............", "............"]
};

function drawIcon(id, name, light = false) {
  const context = document.querySelector("#icon-" + id).getContext("2d");
  context.clearRect(0, 0, 12, 12);
  context.fillStyle = light ? "#d8f698" : "#495540";
  icons[name].forEach((row, y) => [...row].forEach((pixel, x) => {
    if (pixel === "#") context.fillRect(x, y, 1, 1);
  }));
}

function readStored(key) {
  try { return localStorage.getItem("nokia3310." + key); }
  catch { return null; }
}

function writeStored(key, value) {
  try { localStorage.setItem("nokia3310." + key, value); }
  catch { return false; }
  return true;
}

const modes = ["snake", "sms", "ring"];
const modeNames = { snake: "Змейка", sms: "Сообщения", ring: "Рингтон" };
const inputGuide = {
  snake: [
    ["Направление", ["↑", "←", "↓", "→"]],
    ["На телефоне", ["2", "4", "6", "8"]],
    ["Старт / пауза", ["Enter"]],
    ["Меню", ["Esc"]]
  ],
  sms: [
    ["Набор на телефоне", ["2–9"]],
    ["Язык / цифры", ["#"]],
    ["Удалить символ", ["⌫"]],
    ["Сохранить", ["Enter"]]
  ],
  ring: [
    ["Пуск / стоп", ["Enter"]],
    ["Звук", ["M"]],
    ["Меню", ["Esc"]]
  ],
  menu: [
    ["Пункты меню", ["↑", "↓"]],
    ["Выбрать", ["Enter"]]
  ]
};

let mode = "snake";
let menuIndex = 0;
let soundEnabled = readStored("sound") !== "off";

const columns = 24;
const rows = 11;
const cell = 5;
const arrows = { up: [0, -1], left: [-1, 0], down: [0, 1], right: [1, 0] };
const numberArrows = { 2: "up", 4: "left", 6: "right", 8: "down" };
let highScore = Number(readStored("record")) || 0;
let game;
let gameTimer;
const preview = [
  [15, 3], [14, 3], [13, 3], [12, 3], [11, 3], [10, 3], [9, 3], [8, 3],
  [8, 4], [8, 5], [8, 6], [8, 7], [9, 7], [10, 7], [11, 7], [12, 7], [12, 8], [12, 9]
];

function resetGame() {
  game = {
    body: [[7, 5], [6, 5], [5, 5], [4, 5]],
    food: [16, 5], direction: arrows.right, nextDirection: null, score: 0, status: "ready"
  };
}

function drawSnake() {
  pixels("ЗМЕЙКА", 5, 4);
  pixels("СЧЁТ " + padScore(game.score), 127, 4, { align: "right" });
  block(5, 14, 122, 1, mutedInk);
  block(5, 70, 122, 1, mutedInk);
  block(5, 15, 1, 55, mutedInk);
  block(126, 15, 1, 55, mutedInk);
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) block(8 + x * cell, 17 + y * cell, 1, 1, faintInk);
  }

  const ready = game.status === "ready";
  const body = ready ? preview : game.body;
  const food = ready ? [19, 6] : game.food;
  body.forEach(([x, y], index) => {
    const left = 6 + x * cell;
    const top = 15 + y * cell;
    block(left, top, 5, 5);
    block(left + 1, top + 1, index ? 2 : 1, 1, "#93a773");
    if (index === 0) block(left + 3, top + 1, 1, 1, "#c3d398");
  });
  if (food) {
    const [x, y] = food;
    block(7 + x * cell, 15 + y * cell, 3, 5);
    block(6 + x * cell, 16 + y * cell, 5, 3);
    block(8 + x * cell, 17 + y * cell, 1, 1, "#c3d398");
  }
  const action = {
    ready: "НАЧАТЬ", running: "ПАУЗА", paused: "ПРОДОЛЖИТЬ", lost: "ЕЩЁ РАЗ", won: "ПОБЕДА!"
  }[game.status];
  pixels(action, 66, 77, { align: "center" });
  display.setAttribute("aria-label", "Змейка. Счёт " + game.score + ". " + action);
}

function stopGame(status) {
  clearTimeout(gameTimer);
  game.status = status;
}

function scheduleGame() {
  gameTimer = setTimeout(tickGame, Math.max(75, 181 - game.score * 6));
}

function toggleGame() {
  if (game.status === "running") {
    stopGame("paused");
  } else {
    if (game.status !== "paused") resetGame();
    game.status = "running";
    scheduleGame();
  }
}

function tickGame() {
  if (game.status !== "running") return;
  if (game.nextDirection) {
    game.direction = game.nextDirection;
    game.nextDirection = null;
  }
  const [x, y] = game.body[0];
  const [dx, dy] = game.direction;
  const head = [x + dx, y + dy];
  const [nextX, nextY] = head;
  const eating = nextX === game.food[0] && nextY === game.food[1];
  const occupied = eating ? game.body : game.body.slice(0, -1);
  if (nextX < 0 || nextX >= columns || nextY < 0 || nextY >= rows ||
      occupied.some(([bodyX, bodyY]) => bodyX === nextX && bodyY === nextY)) {
    stopGame("lost");
    render();
    return;
  }

  game.body.unshift(head);
  if (eating) {
    game.score++;
    if (game.score > highScore) {
      highScore = game.score;
      document.querySelector("#record").textContent = padScore(highScore);
      writeStored("record", highScore);
    }

    const free = [];
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        if (!game.body.some(([bodyX, bodyY]) => bodyX === column && bodyY === row)) free.push([column, row]);
      }
    }
    game.food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
    if (!game.food) stopGame("won");
  } else {
    game.body.pop();
  }
  if (game.status === "running") scheduleGame();
  render();
}

function steer(direction) {
  if (game.status !== "running" || game.nextDirection) return;
  const [dx, dy] = arrows[direction];
  if (dx * game.direction[0] + dy * game.direction[1] === 0) game.nextDirection = [dx, dy];
}

const letterGroups = {
  RU: { 1: ".,!?-:1", 2: "АБВГ2", 3: "ДЕЁЖЗ3", 4: "ИЙКЛ4", 5: "МНОП5", 6: "РСТУ6", 7: "ФХЦЧ7", 8: "ШЩЪЫ8", 9: "ЬЭЮЯ9" },
  EN: { 1: ".,!?-:1", 2: "ABC2", 3: "DEF3", 4: "GHI4", 5: "JKL5", 6: "MNO6", 7: "PQRS7", 8: "TUV8", 9: "WXYZ9" }
};
const alphabets = ["RU", "EN", "123"];
let alphabetIndex = 0;
let uppercase = true;
let draft = (readStored("draft") || "").slice(0, 160);
let insertion = draft.length;
let multiTap;
let tapTimer;

function updateKeyLabels() {
  const alphabet = mode === "sms" ? alphabets[alphabetIndex] : "EN";
  for (let digit = 2; digit <= 9; digit++) {
    phoneKeys.get(String(digit)).querySelector("small").textContent =
      letterGroups[alphabet]?.[digit].slice(0, -1) || "";
  }
}

function endMultiTap() {
  clearTimeout(tapTimer);
  multiTap = null;
}

function updateDraft(value, caret) {
  draft = value.slice(0, 160);
  insertion = Math.min(caret, draft.length);
  message.value = draft;
  message.setSelectionRange(insertion, insertion);
  document.querySelector("#draft-status").textContent = "";
  document.querySelector("#length").textContent = draft.length + " / 160";
}

function replaceDraft(text, start = message.selectionStart, end = message.selectionEnd) {
  if (draft.length - (end - start) + text.length > 160) return false;
  updateDraft(draft.slice(0, start) + text + draft.slice(end), start + text.length);
  return true;
}

function smsKey(key) {
  const alphabet = alphabets[alphabetIndex];
  if (key === "#") {
    endMultiTap();
    alphabetIndex = (alphabetIndex + 1) % alphabets.length;
    updateKeyLabels();
  } else if (key === "*") {
    endMultiTap();
    uppercase = !uppercase;
  } else if (key === "clear") {
    endMultiTap();
    const start = message.selectionStart;
    const end = message.selectionEnd;
    if (start !== end) replaceDraft("");
    else if (start > 0) {
      const lastCharacter = [...draft.slice(0, start)].at(-1);
      replaceDraft("", start - lastCharacter.length, start);
    } else if (!draft) {
      showMenu();
    }
  } else if (key === "select") {
    endMultiTap();
    const saved = writeStored("draft", draft);
    document.querySelector("#draft-status").textContent = saved ? "Черновик сохранён" : "Хранилище недоступно";
  } else if (key === "0" || (alphabet === "123" && /^\d$/.test(key))) {
    endMultiTap();
    replaceDraft(alphabet === "123" ? key : " ");
  } else if (letterGroups[alphabet]?.[key]) {
    const group = letterGroups[alphabet][key];
    const repeating = multiTap?.key === key && message.selectionStart === multiTap.end &&
      message.selectionEnd === multiTap.end;
    const index = repeating ? (multiTap.index + 1) % group.length : 0;
    const start = repeating ? multiTap.end - 1 : message.selectionStart;
    const end = repeating ? multiTap.end : message.selectionEnd;
    endMultiTap();
    const letter = uppercase ? group[index] : group[index].toLowerCase();
    if (replaceDraft(letter, start, end)) {
      multiTap = { key, index, end: insertion };
      tapTimer = setTimeout(() => {
        multiTap = null;
        if (mode === "sms") render();
      }, 750);
    }
  }
}

function drawSms() {
  pixels("НОВОЕ SMS", 5, 4);
  const alphabet = alphabets[alphabetIndex];
  pixels(alphabet, 127, 4, { align: "right" });
  block(5, 14, 122, 1, mutedInk);
  block(5, 70, 122, 1, mutedInk);

  const lines = [""];
  let caretRow = 0;
  let caretColumn = 0;
  let offset = 0;
  const characters = [...draft];
  for (let index = 0; index <= characters.length; index++) {
    const character = characters[index];
    if (lines.at(-1).length === 20 && character !== "\n") lines.push("");
    if (offset === insertion) {
      caretRow = lines.length - 1;
      caretColumn = lines.at(-1).length;
    }
    if (!character) break;
    if (character === "\n") lines.push("");
    else lines[lines.length - 1] += character.length === 1 ? character : "?";
    offset += character.length;
  }
  const firstLine = Math.max(0, caretRow - 5);
  lines.slice(firstLine, firstLine + 6).forEach((line, index) => {
    pixels(line, 6, 17 + index * 8, { preserveCase: true });
  });
  block(Math.min(125, 6 + caretColumn * 6), 17 + (caretRow - firstLine) * 8, 1, 7, mutedInk);
  pixels(String(draft.length) + "/160", 5, 77);
  pixels("СОХР.", 127, 77, { align: "right" });
  display.setAttribute("aria-label", "Новое SMS. " + draft.length + " из 160 символов. " + (draft || "Пустое сообщение."));
}

message.addEventListener("input", () => {
  endMultiTap();
  draft = message.value;
  insertion = message.selectionStart;
  document.querySelector("#draft-status").textContent = "";
  document.querySelector("#length").textContent = draft.length + " / 160";
  render();
});

function syncCaret() {
  if (mode !== "sms" || insertion === message.selectionStart) return;
  insertion = message.selectionStart;
  endMultiTap();
  render();
}

message.addEventListener("click", syncCaret);
message.addEventListener("keyup", syncCaret);
message.addEventListener("select", syncCaret);

const tune = [
  [76, 1], [74, 1], [66, 2], [68, 2], [73, 1], [71, 1], [62, 2],
  [64, 2], [71, 1], [69, 1], [61, 2], [64, 2], [69, 4]
];
const beat = 0.145;
let duration = 0;
const notes = tune.map(([pitch, length]) => {
  const note = { pitch, start: duration, length: length * beat };
  duration += note.length;
  return note;
});

let audio;
let volume;
let oscillators = [];
let animation;
let playing = false;
let ringStart = 0;
let elapsed = 0;

function applyVolume() {
  if (volume) volume.gain.setTargetAtTime(soundEnabled ? 0.22 : 0, audio.currentTime, 0.012);
}

function playTune() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (Audio) {
      if (!audio) {
        audio = new Audio();
        volume = audio.createGain();
        volume.gain.value = soundEnabled ? 0.22 : 0;
        volume.connect(audio.destination);
      }
      audio.resume().catch(() => {});
      const start = audio.currentTime + 0.035;
      oscillators = notes.map(note => {
        const oscillator = audio.createOscillator();
        const envelope = audio.createGain();
        const noteStart = start + note.start;
        const noteEnd = noteStart + note.length * 0.88;
        oscillator.type = "square";
        oscillator.frequency.value = 440 * 2 ** ((note.pitch - 69) / 12);
        envelope.gain.setValueAtTime(0, noteStart);
        envelope.gain.linearRampToValueAtTime(0.35, noteStart + 0.006);
        envelope.gain.setValueAtTime(0.35, noteEnd - 0.02);
        envelope.gain.linearRampToValueAtTime(0, noteEnd);
        oscillator.connect(envelope);
        envelope.connect(volume);
        oscillator.start(noteStart);
        oscillator.stop(noteEnd);
        oscillator.addEventListener("ended", () => {
          oscillator.disconnect();
          envelope.disconnect();
        });
        return oscillator;
      });
    }
  } catch {
    // The animation can still play when an audio device is unavailable.
  }
  elapsed = 0;
  ringStart = performance.now() + 35;
  playing = true;
  animateRing();
}

function stopTune(finished = false) {
  cancelAnimationFrame(animation);
  oscillators.forEach(oscillator => {
    try { oscillator.stop(); }
    catch { /* The note has already ended. */ }
  });
  oscillators = [];
  playing = false;
  elapsed = finished ? duration : 0;
}

function animateRing(now = performance.now()) {
  elapsed = Math.min(duration, Math.max(0, (now - ringStart) / 1000));
  if (elapsed === duration) stopTune(true);
  render();
  if (playing) animation = requestAnimationFrame(animateRing);
}

function drawRing() {
  pixels("NOKIA TUNE", 5, 4);
  pixels(soundEnabled ? "ЗВУК" : "ТИХО", 127, 4, { align: "right" });
  block(5, 14, 122, 1, mutedInk);
  block(5, 49, 122, 1, faintInk);

  const current = playing ? notes.findIndex(note => elapsed >= note.start && elapsed < note.start + note.length) : -1;
  for (let column = 0; column < 29; column++) {
    const noteIndex = Math.min(notes.length - 1, Math.floor(column * notes.length / 29));
    const note = notes[noteIndex];
    const pattern = 0.43 + 0.57 * Math.abs(Math.sin(column * 1.31 + 0.3));
    const active = noteIndex === current;
    const pulse = active ? 1 + 0.28 * Math.sin((elapsed - note.start) * 30 + column) : 1;
    const height = Math.round((9 + (note.pitch - 60) * 1.4) * pattern * pulse);
    block(9 + column * 4, 43 - Math.floor(height / 2), 3, height, active ? ink : mutedInk);
    if (active) block(9 + column * 4, 54, 3, 2);
  }

  block(5, 65, 122, 3, mutedInk);
  block(6, 66, 120, 1, "#b0c28a");
  if (elapsed > 0) block(6, 66, Math.round(120 * elapsed / duration), 1);
  pixels(playing ? "СТОП" : "ИГРАТЬ", 66, 77, { align: "center" });
  const state = playing ? "Воспроизведение" : elapsed === duration ? "Мелодия завершилась" : "Готов к запуску";
  const track = document.querySelector("#track-state");
  if (track.textContent !== state) track.textContent = state;
  display.setAttribute("aria-label", "Рингтон Nokia Tune. " + state);
}

function drawMenu() {
  pixels("МЕНЮ", 5, 4);
  block(5, 14, 122, 1, mutedInk);
  modes.forEach((item, index) => {
    const y = 19 + index * 16;
    if (index === menuIndex) block(5, y, 122, 13);
    pixels(modeNames[item], 10, y + 3, { color: index === menuIndex ? "#c3d398" : ink });
  });
  pixels("ВЫБРАТЬ", 66, 77, { align: "center" });
  display.setAttribute("aria-label", "Меню. Выбрано: " + modeNames[modes[menuIndex]]);
}

function render() {
  screen.clearRect(0, 0, display.width, display.height);
  if (mode === "snake") drawSnake();
  if (mode === "sms") drawSms();
  if (mode === "ring") drawRing();
  if (mode === "menu") drawMenu();
}

function setMode(next) {
  if (mode !== next) {
    if (mode === "snake" && game.status === "running") stopGame("paused");
    if (mode === "sms") endMultiTap();
    if (mode === "ring") stopTune();
    mode = next;
  }

  modeButtons.forEach(button => {
    const active = button.dataset.mode === mode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-pressed", String(active));
    drawIcon(button.dataset.mode, button.dataset.mode, active);
  });
  instructions.replaceChildren(...inputGuide[mode].map(([label, keys]) => {
    const row = document.createElement("div");
    const definition = document.createElement("dt");
    const shortcuts = document.createElement("dd");
    definition.textContent = label;
    shortcuts.append(...keys.map(key => {
      const shortcut = document.createElement("kbd");
      shortcut.textContent = key;
      return shortcut;
    }));
    row.append(definition, shortcuts);
    return row;
  }));
  document.querySelector("#snake-detail").hidden = mode !== "snake";
  document.querySelector("#sms-detail").hidden = mode !== "sms";
  document.querySelector("#ring-detail").hidden = mode !== "ring";
  updateKeyLabels();
  render();
}

function showMenu() {
  if (mode !== "menu") menuIndex = Math.max(0, modes.indexOf(mode));
  setMode("menu");
}

function press(key) {
  if (key === "menu") {
    showMenu();
    return;
  }
  if (mode === "menu") {
    if (key === "select") setMode(modes[menuIndex]);
    else if (key === "up" || key === "2") menuIndex = (menuIndex + modes.length - 1) % modes.length;
    else if (key === "down" || key === "8") menuIndex = (menuIndex + 1) % modes.length;
    else if (key === "clear") setMode(modes[menuIndex]);
  } else if (mode === "snake") {
    if (key === "select") toggleGame();
    else if (key === "clear") showMenu();
    else {
      const direction = numberArrows[key] || key;
      if (arrows[direction]) steer(direction);
    }
  } else if (mode === "sms") {
    smsKey(key);
  } else if (mode === "ring") {
    if (key === "select") {
      if (playing) stopTune();
      else playTune();
    } else if (key === "clear") showMenu();
  }
  render();
}

const soundButton = document.querySelector("#sound");
function updateSound() {
  soundButton.setAttribute("aria-pressed", String(soundEnabled));
  document.querySelector("#sound-label").textContent = soundEnabled ? "Звук включён" : "Звук выключен";
  applyVolume();
  if (mode === "ring") render();
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  writeStored("sound", soundEnabled ? "on" : "off");
  updateSound();
}

display.tabIndex = -1;
soundButton.addEventListener("click", event => {
  toggleSound();
  if (event.detail) display.focus({ preventScroll: true });
});

modeButtons.forEach(button => button.addEventListener("click", event => {
  setMode(button.dataset.mode);
  if (event.detail) display.focus({ preventScroll: true });
}));

phoneKeys.forEach((button, key) => {
  button.addEventListener("pointerdown", event => {
    if (document.activeElement === message) event.preventDefault();
  });
  button.addEventListener("click", event => {
    press(key);
    if (event.detail) display.focus({ preventScroll: true });
  });
});

const keyboard = {
  ArrowUp: "up", ArrowLeft: "left", ArrowDown: "down", ArrowRight: "right",
  Enter: "select", " ": "select", Escape: "menu", Backspace: "clear", Delete: "clear"
};
const gameCodes = { KeyW: "up", KeyA: "left", KeyS: "down", KeyD: "right" };
const keyTimers = new Map();

function flashKey(key) {
  const button = phoneKeys.get(key === "menu" ? "clear" : key);
  if (!button) return;
  clearTimeout(keyTimers.get(button));
  button.classList.add("pressed");
  keyTimers.set(button, setTimeout(() => {
    button.classList.remove("pressed");
    keyTimers.delete(button);
  }, 110));
}

document.addEventListener("keydown", event => {
  if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target === message && event.key !== "Escape") {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      press("select");
    }
    return;
  }
  if (event.target instanceof HTMLButtonElement && (event.key === "Enter" || event.key === " ")) return;
  if (event.code === "KeyM" && mode !== "sms") {
    if (!event.repeat) toggleSound();
    return;
  }
  if (mode === "sms" && event.key === " ") {
    event.preventDefault();
    endMultiTap();
    replaceDraft(" ");
    render();
    return;
  }
  const key = keyboard[event.key] || (mode === "snake" ? gameCodes[event.code] : null) ||
    (/^[0-9*#]$/.test(event.key) ? event.key : null);
  if (key) {
    event.preventDefault();
    if (event.repeat && (key === "select" || key === "menu")) return;
    flashKey(key);
    press(key);
  } else if (mode === "sms" && /^[\p{L}.,!?;:'"@()/+-]$/u.test(event.key)) {
    event.preventDefault();
    endMultiTap();
    replaceDraft(event.key);
    render();
  }
});

resetGame();
updateDraft(draft, insertion);
document.querySelector("#record").textContent = padScore(highScore);
drawIcon("record", "record", true);
drawIcon("track", "ring");
updateSound();
setMode("snake");
