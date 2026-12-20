"use strict";

const lcd = document.querySelector("#lcd");
const ctx = lcd.getContext("2d");
const hint = document.querySelector("#hint");
const editor = document.querySelector("#sms-editor");
const message = document.querySelector("#message");
const counter = document.querySelector("#counter");
const smsStatus = document.querySelector("#sms-status");
const announcement = document.querySelector("#announcement");
const stageIndex = document.querySelector(".stage-index");
const modeButtons = [...document.querySelectorAll("[data-mode]")];
const phoneButtons = [...document.querySelectorAll("[data-key]")];

const ink = "#30421d";
const lightInk = "#637936";
const font = {
  "0": "75557", "1": "26227", "2": "71747", "3": "71717", "4": "55711",
  "5": "74717", "6": "74757", "7": "71111", "8": "75757", "9": "75717",
  A: "25755", C: "34443", E: "74647", G: "34553", H: "55755", I: "72227",
  K: "55655", L: "44447", M: "57555", N: "57775", O: "25552", P: "65644",
  R: "65655", S: "34216", T: "72222", U: "55557", V: "55552", W: "55575",
  Y: "55222", ":": "02020", "-": "00700", " ": "00000"
};

function pixels(value, x, y, color = ink) {
  ctx.fillStyle = color;
  for (const letter of value) {
    const glyph = font[letter] || font[" "];
    for (let row = 0; row < 5; row++) {
      for (let col = 0; col < 3; col++) {
        if (Number(glyph[row]) & (4 >> col)) ctx.fillRect(x + col, y + row, 1, 1);
      }
    }
    x += 4;
  }
}

function centered(value, y, color = ink) {
  pixels(value, Math.floor((85 - value.length * 4) / 2), y, color);
}

function announce(text) {
  announcement.textContent = text;
}

let mode = "snake";
const columns = 20;
const rows = 7;
const directions = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
};
let snake;
let food;
let direction;
let nextDirection;
let score;
let gameState;
let gameTimer;
const sameCell = (a, b) => a.x === b.x && a.y === b.y;

function resetGame() {
  clearInterval(gameTimer);
  snake = [{ x: 11, y: 2 }, { x: 10, y: 2 }, { x: 9, y: 2 }, { x: 8, y: 2 },
    { x: 7, y: 2 }, { x: 7, y: 3 }, { x: 7, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 4 }];
  food = { x: 15, y: 3 };
  direction = nextDirection = directions.right;
  score = 0;
  gameState = "ready";
}

function renderSnake() {
  pixels("SNAKE", 2, 1);
  pixels("HI", 46, 1, lightInk);
  pixels(String(best).padStart(2, "0"), 56, 1, lightInk);
  const points = String(score).padStart(2, "0");
  pixels(points, 83 - points.length * 4, 1);
  ctx.strokeStyle = lightInk;
  ctx.strokeRect(1.5, 8.5, 81, 29);
  ctx.fillStyle = "#73864759";
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) ctx.fillRect(3 + 4 * x, 11 + 4 * y, 1, 1);
  }
  ctx.fillStyle = ink;
  snake.forEach(({ x, y }) => ctx.fillRect(2 + 4 * x, 9 + 4 * y, 4, 4));
  const head = snake[0];
  ctx.fillStyle = "#c1d581";
  ctx.fillRect(3 + 4 * head.x + Math.max(direction.x, 0), 10 + 4 * head.y + Math.max(direction.y, 0), 1, 1);
  if (food) {
    ctx.fillStyle = ink;
    ctx.fillRect(3 + 4 * food.x, 9 + 4 * food.y, 1, 3);
    ctx.fillRect(2 + 4 * food.x, 10 + 4 * food.y, 3, 1);
  }
  const captions = {
    ready: "OK  START", playing: "OK  PAUSE", paused: "OK  CONTINUE",
    lost: "GAME OVER  OK", won: "YOU WIN  OK"
  };
  centered(captions[gameState], 42);
}

function finishGame(state) {
  gameState = state;
  clearInterval(gameTimer);
  announce(state === "won" ? "Победа!" : `Игра окончена. Счёт ${score}.`);
  draw();
}

function stepGame() {
  direction = nextDirection;
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  const eating = sameCell(head, food);
  const body = eating ? snake : snake.slice(0, -1);
  if (head.x < 0 || head.x >= columns || head.y < 0 || head.y >= rows ||
      body.some(cell => sameCell(cell, head))) {
    finishGame("lost");
    return;
  }
  snake.unshift(head);
  if (eating) {
    score++;
    if (score > best) {
      best = score;
      writeStorage("snake-best", String(best));
    }
    const empty = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const cell = { x, y };
        if (!snake.some(part => sameCell(part, cell))) empty.push(cell);
      }
    }
    food = empty[Math.floor(Math.random() * empty.length)];
    if (!food) {
      finishGame("won");
      return;
    }
  } else {
    snake.pop();
  }
  draw();
}

function toggleGame() {
  if (gameState === "playing") {
    clearInterval(gameTimer);
    gameState = "paused";
    announce("Пауза");
  } else {
    if (gameState === "lost" || gameState === "won") resetGame();
    gameState = "playing";
    gameTimer = setInterval(stepGame, 165);
    announce("Змейка запущена");
  }
  draw();
}

function readStorage(key) {
  try {
    return localStorage.getItem(`nokia3310-${key}`) || "";
  } catch {
    return "";
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(`nokia3310-${key}`, value);
    return true;
  } catch {
    return false;
  }
}

let best = Math.min(columns * rows, Number(readStorage("snake-best")) || 0);
message.value = readStorage("draft").slice(0, 160);
const letterKeys = {
  1: ".,!?1", 2: "АБВГ2", 3: "ДЕЁЖЗ3", 4: "ИЙКЛ4", 5: "МНОП5",
  6: "РСТУ6", 7: "ФХЦЧ7", 8: "ШЩЪЫ8", 9: "ЬЭЮЯ9", 0: " 0", "*": "+-*/"
};
let tap;
let uppercase = true;

function updateSms(status = "OK: сохранить") {
  counter.textContent = `${message.value.length}/160`;
  smsStatus.textContent = status;
}

function smsKey(key) {
  const start = message.selectionStart;
  const end = message.selectionEnd;

  if (key === "ok") {
    tap = null;
    const saved = writeStorage("draft", message.value);
    const status = saved ? "Черновик сохранён" : "Хранилище недоступно";
    updateSms(status);
    announce(status);
    return;
  }
  if (key === "#") {
    uppercase = !uppercase;
    tap = null;
    updateSms(uppercase ? "Режим: АБВ" : "Режим: абв");
    return;
  }
  if (key === "clear") {
    tap = null;
    const previous = Array.from(message.value.slice(0, start)).pop();
    message.setRangeText("", start === end ? start - (previous?.length || 0) : start, end, "end");
    updateSms();
    return;
  }
  const letters = letterKeys[key];
  if (!letters) return;
  const now = performance.now();
  const repeat = tap?.key === key && tap.end === start && start === end && now - tap.time < 850;
  const index = repeat ? (tap.index + 1) % letters.length : 0;
  const from = repeat ? start - 1 : start;
  if (message.value.length - (end - from) >= message.maxLength) return;
  const letter = uppercase ? letters[index] : letters[index].toLowerCase();
  message.setRangeText(letter, from, end, "end");
  tap = { key, index, end: from + 1, time: now };
  updateSms();
}

message.addEventListener("input", () => {
  tap = null;
  updateSms();
});
message.addEventListener("pointerdown", () => { tap = null; });

// The ringtone phrase comes from Francisco Tárrega's Gran Vals.
const melody = [
  [76, 2], [74, 2], [66, 4], [68, 4], [73, 2], [71, 2], [62, 4],
  [64, 4], [71, 2], [69, 2], [61, 4], [64, 4], [69, 8]
];
const beat = .053;
let audioContext;
let tone = null;
let toneGeneration = 0;
let animationId;
let toneStatus = "OK  PLAY";

function renderTone() {
  pixels("NOKIA TUNE", 3, 1);
  ctx.strokeStyle = lightInk;
  ctx.strokeRect(1.5, 8.5, 81, 29);
  const elapsed = tone ? audioContext.currentTime - tone.start : 0;
  const active = tone?.notes.find(note => elapsed >= note.offset && elapsed < note.offset + note.duration);
  for (let x = 0; x < 19; x++) {
    const middle = Math.max(0, 1 - Math.abs(x - 9) / 10);
    const wave = active ? Math.abs(Math.sin(x * .74 - elapsed * 18)) * (8 + 16 * middle) : 0;
    const height = 1 + Math.round(wave);
    ctx.fillStyle = active ? ink : lightInk;
    ctx.fillRect(5 + x * 4, 23 - Math.floor(height / 2), 2, height);
  }
  if (tone) {
    ctx.fillStyle = ink;
    ctx.fillRect(2, 36, Math.min(80, Math.max(0, Math.floor(80 * elapsed / tone.duration))), 1);
  }
  centered(toneStatus, 42);
}

function stopTone() {
  toneGeneration++;
  cancelAnimationFrame(animationId);
  if (tone) tone.output.disconnect();
  tone = null;
  toneStatus = "OK  PLAY";
}

function animateTone() {
  if (!tone) return;
  if (audioContext.currentTime >= tone.start + tone.duration) {
    stopTone();
    announce("Рингтон завершён");
    draw();
    return;
  }
  draw();
  animationId = requestAnimationFrame(animateTone);
}

async function toggleTone() {
  if (tone || toneStatus === "WAIT") {
    stopTone();
    draw();
    return;
  }
  const generation = ++toneGeneration;
  toneStatus = "WAIT";
  draw();
  try {
    audioContext ??= new AudioContext();
    await audioContext.resume();
    if (generation !== toneGeneration || mode !== "tone") return;

    const start = audioContext.currentTime + .025;
    const output = audioContext.createGain();
    output.gain.value = .2;
    output.connect(audioContext.destination);
    let offset = 0;
    const notes = melody.map(([pitch, length]) => {
      const duration = length * beat;
      const at = start + offset;
      const oscillator = audioContext.createOscillator();
      const envelope = audioContext.createGain();
      oscillator.type = "square";
      oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(.32, at + .006);
      envelope.gain.setValueAtTime(.22, at + duration * .7);
      envelope.gain.linearRampToValueAtTime(0, at + duration * .94);
      oscillator.connect(envelope);
      envelope.connect(output);
      oscillator.start(at);
      oscillator.stop(at + duration);
      const note = { offset, duration };
      offset += duration;
      return note;
    });
    tone = { start, output, notes, duration: offset };
    toneStatus = "OK  STOP";
    announce("Воспроизводится Nokia Tune");
    animateTone();
  } catch {
    if (generation !== toneGeneration) return;
    toneStatus = "NO AUDIO";
    announce("Звук недоступен");
    draw();
  }
}

function draw() {
  ctx.clearRect(0, 0, lcd.width, lcd.height);
  if (mode === "snake") renderSnake();
  if (mode === "tone") renderTone();
}

const hints = {
  snake: "<kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd><span>или клавиши 2 · 4 · 6 · 8</span>",
  sms: "<kbd>2–9</kbd><span>буквы ·</span><kbd>#</kbd><span>регистр ·</span><kbd>OK</kbd><span>сохранить</span>",
  tone: "<kbd>OK</kbd><span>воспроизвести / остановить</span>"
};

function selectMode(next) {
  if (next !== mode) {
    if (gameState === "playing") {
      clearInterval(gameTimer);
      gameState = "paused";
    }
    stopTone();
    tap = null;
    mode = next;
    editor.hidden = mode !== "sms";
    modeButtons.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.mode === mode)));
    const index = modeButtons.findIndex(button => button.dataset.mode === mode);
    stageIndex.textContent = `0${index + 1} / 03`;
    hint.innerHTML = hints[mode];
    announce(modeButtons[index].querySelector("strong").textContent);
    draw();
  }
  const phone = document.querySelector(".phone");
  if (phone.getBoundingClientRect().top < 0) {
    phone.scrollIntoView({ block: "center" });
  }
}

const arrows = { "2": "up", "4": "left", "6": "right", "8": "down" };

function useKey(key) {
  if (mode === "sms") {
    smsKey(key);
    return;
  }
  if (mode === "tone") {
    if (key === "ok" || key === "5") toggleTone();
    if (key === "clear") {
      stopTone();
      draw();
    }
    return;
  }
  if (key === "ok" || key === "5") {
    toggleGame();
  } else if (key === "clear") {
    resetGame();
    draw();
  } else {
    const next = directions[arrows[key] || key];
    if (!next) return;
    if (gameState === "ready") toggleGame();
    if (gameState === "playing" && next.x !== -direction.x && next.y !== -direction.y) {
      nextDirection = next;
    }
  }
}

modeButtons.forEach(button => button.addEventListener("click", () => selectMode(button.dataset.mode)));
phoneButtons.forEach(button => {
  // Retain the text selection while pressing virtual number keys.
  button.addEventListener("pointerdown", event => {
    if (mode === "sms" && document.activeElement === message) event.preventDefault();
  });
  button.addEventListener("click", () => useKey(button.dataset.key));
});

const keyboardKeys = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  Enter: "ok", " ": "ok", Escape: "clear", Backspace: "clear"
};

document.addEventListener("keydown", event => {
  const typing = event.target === message;
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing ||
      (typing && event.key !== "Escape")) return;
  if (event.target.closest?.("button, a") && (event.key === "Enter" || event.key === " ")) return;
  const key = keyboardKeys[event.key] || (/^[0-9*#]$/.test(event.key) ? event.key : "");
  if (!key || (mode === "sms" && key in directions)) return;
  event.preventDefault();
  if (typing && event.key === "Escape") {
    message.blur();
    return;
  }
  if (event.repeat && key === "ok") return;
  useKey(key);
  const button = phoneButtons.find(item => item.dataset.key === key);
  if (button) {
    button.classList.add("is-pressed");
    setTimeout(() => button.classList.remove("is-pressed"), 120);
  }
});

resetGame();
updateSms();
draw();
