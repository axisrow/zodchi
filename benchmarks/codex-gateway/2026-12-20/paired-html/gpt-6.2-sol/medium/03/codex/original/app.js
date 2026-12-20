"use strict";

const view = document.querySelector("#lcd-view");
const modeLabel = document.querySelector("#lcd-mode");
const actionLabel = document.querySelector("#lcd-action");
const metaLabel = document.querySelector("#lcd-meta");
const help = document.querySelector("#controls-help");
const modeButtons = [...document.querySelectorAll("[data-mode]")];
const phoneButtons = [...document.querySelectorAll("[data-key]")];
const selectButton = document.querySelector('[data-key="select"]');
const ink = "#263822";
const settings = {
  snake: { label: "ИГРЫ", help: [["↑ ↓ ← →", "движение"], ["Enter", "старт / пауза"], ["Esc", "выход"]] },
  sms: { label: "СООБЩЕНИЯ", help: [["2–9", "набор на телефоне"], ["Enter", "сохранить"], ["Esc", "выход"]] },
  ring: { label: "МЕЛОДИИ", help: [["Enter", "играть / стоп"], ["Esc", "выход"]] }
};

function icon(canvas, name, color) {
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 16, 16);
  ctx.fillStyle = color;
  const shapes = {
    snake: [[2, 3, 10, 3], [2, 5, 3, 4], [2, 8, 11, 3], [10, 10, 3, 4], [5, 12, 6, 2], [13, 1, 2, 2]],
    sms: [[1, 3, 14, 2], [1, 11, 14, 2], [1, 5, 2, 6], [13, 5, 2, 6], [3, 5, 2, 2], [5, 6, 2, 2], [7, 7, 2, 2], [9, 6, 2, 2], [11, 5, 2, 2]],
    ring: [[1, 7, 2, 3], [4, 5, 2, 7], [7, 2, 2, 13], [10, 5, 2, 7], [13, 6, 2, 5]]
  };
  shapes[name].forEach(rect => ctx.fillRect(...rect));
  if (name === "snake") ctx.clearRect(10, 4, 1, 1);
}

function storageRead(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; }
  catch { return fallback; }
}

function storageWrite(key, value) {
  try { localStorage.setItem(key, value); return true; }
  catch { return false; }
}

function displayCanvas(className, width, height, label) {
  const canvas = document.createElement("canvas");
  canvas.className = className;
  canvas.width = width;
  canvas.height = height;
  canvas.setAttribute("role", "img");
  canvas.setAttribute("aria-label", label);
  return canvas;
}

let mode;
let game;
let gameTimer;
let best = Number(storageRead("3310-snake-best", 0)) || 0;
const columns = 21;
const rows = 12;
const directions = { "2": [0, -1], "4": [-1, 0], "6": [1, 0], "8": [0, 1] };

let draft = storageRead("3310-sms-draft", "").slice(0, 160);
let editor;
let tap;
let uppercase = true;
const letters = { "1": ".,!?1", "2": "abc2", "3": "def3", "4": "ghi4", "5": "jkl5", "6": "mno6", "7": "pqrs7", "8": "tuv8", "9": "wxyz9", "*": "+-*/" };

const tune = [
  [76, 2], [72, 1], [74, 1], [67, 2], [69, 2], [72, 3], [0, 1],
  [74, 2], [71, 1], [72, 1], [65, 2], [67, 2], [64, 3], [0, 1],
  [67, 1], [69, 1], [72, 2], [76, 2], [74, 2], [72, 4]
];
const beat = .12;
const tuneLength = tune.reduce((sum, [, length]) => sum + length * beat, 0);
let soundContext;
let playback;
let animation;
let waveCanvas;

function showMode(nextMode) {
  clearInterval(gameTimer);
  game = null;
  stopRingtone();
  tap = null;
  mode = nextMode;
  modeLabel.textContent = settings[mode].label;
  modeButtons.forEach(button => {
    const active = button.dataset.mode === mode;
    button.setAttribute("aria-pressed", active);
    icon(button.querySelector("canvas"), button.dataset.mode, active ? ink : "#b6c69a");
  });

  help.replaceChildren(...settings[mode].help.map(([key, description]) => {
    const hint = document.createElement("span");
    const keyboardKey = document.createElement("kbd");
    keyboardKey.textContent = key;
    hint.append(keyboardKey, description);
    return hint;
  }));

  if (mode === "snake") showGameMenu();
  if (mode === "sms") showEditor();
  if (mode === "ring") {
    waveCanvas = displayCanvas("lcd-wave", 84, 40, "Визуализатор мелодии");
    view.replaceChildren(waveCanvas);
    renderWave(0);
  }
}

function showGameMenu() {
  clearInterval(gameTimer);
  game = null;
  const title = document.createElement("div");
  title.className = "lcd-title";
  const picture = document.createElement("canvas");
  picture.width = picture.height = 16;
  icon(picture, "snake", ink);
  const name = document.createElement("strong");
  name.textContent = "ЗМЕЙКА";
  title.append(picture, name);
  view.replaceChildren(title);
  actionLabel.textContent = "Старт";
  metaLabel.textContent = "Рекорд " + best;
}

function placeFood() {
  const occupied = new Set(game.body.map(([x, y]) => y * columns + x));
  const spaces = [];
  for (let cell = 0; cell < columns * rows; cell++) {
    if (!occupied.has(cell)) spaces.push(cell);
  }
  if (!spaces.length) return null;
  const cell = spaces[Math.floor(Math.random() * spaces.length)];
  return [cell % columns, Math.floor(cell / columns)];
}

function startGame() {
  clearInterval(gameTimer);
  const canvas = displayCanvas("lcd-game", 84, 48, "Игровое поле «Змейки»");
  game = {
    body: [[7, 5], [6, 5], [5, 5]],
    direction: directions["6"],
    nextDirection: null,
    score: 0,
    state: "playing",
    ctx: canvas.getContext("2d")
  };
  game.food = placeFood();
  view.replaceChildren(canvas);
  drawGame();
  gameTimer = setInterval(tick, 155);
}

function drawGame() {
  const { ctx, body, food, score } = game;
  ctx.clearRect(0, 0, 84, 48);
  ctx.fillStyle = ink;
  for (const [x, y] of body) ctx.fillRect(x * 4, y * 4, 3, 3);
  if (food) {
    ctx.fillRect(food[0] * 4 + 1, food[1] * 4, 2, 4);
    ctx.fillRect(food[0] * 4, food[1] * 4 + 1, 4, 2);
  }
  actionLabel.textContent = "Пауза";
  metaLabel.textContent = "Счёт " + score;
}

function tick() {
  game.direction = game.nextDirection ?? game.direction;
  game.nextDirection = null;
  const [dx, dy] = game.direction;
  const [x, y] = game.body[0];
  const next = [x + dx, y + dy];
  const [nx, ny] = next;
  const eating = nx === game.food[0] && ny === game.food[1];
  const segments = eating ? game.body : game.body.slice(0, -1);
  if (nx < 0 || nx >= columns || ny < 0 || ny >= rows || segments.some(([sx, sy]) => sx === nx && sy === ny)) {
    finishGame("Игра окончена");
    return;
  }
  game.body.unshift(next);
  if (eating) {
    game.score += 1;
    if (game.score > best) {
      best = game.score;
      storageWrite("3310-snake-best", best);
    }
    game.food = placeFood();
  } else {
    game.body.pop();
  }
  drawGame();
  if (!game.food) finishGame("Победа!");
}

function gameMessage(text) {
  const overlay = document.createElement("div");
  overlay.className = "lcd-message";
  overlay.textContent = text;
  view.append(overlay);
}

function finishGame(message) {
  clearInterval(gameTimer);
  game.state = "ended";
  gameMessage(message);
  actionLabel.textContent = "Заново";
}

function selectGame() {
  if (!game || game.state === "ended") {
    startGame();
  } else if (game.state === "playing") {
    clearInterval(gameTimer);
    game.state = "paused";
    gameMessage("Пауза");
    actionLabel.textContent = "Далее";
  } else {
    game.state = "playing";
    view.querySelector(".lcd-message").remove();
    drawGame();
    gameTimer = setInterval(tick, 155);
  }
}

function updateDraft() {
  draft = editor.value;
  metaLabel.textContent = draft.length + "/160";
  actionLabel.textContent = "Сохранить";
}

function showEditor() {
  editor = document.createElement("textarea");
  editor.className = "lcd-editor";
  editor.maxLength = 160;
  editor.value = draft;
  editor.placeholder = "Введите сообщение…";
  editor.setAttribute("aria-label", "Текст SMS");
  editor.addEventListener("input", () => {
    tap = null;
    updateDraft();
  });
  editor.addEventListener("pointerdown", () => { tap = null; });
  view.replaceChildren(editor);
  updateDraft();
}

function smsKey(key) {
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  if (key === "select") {
    tap = null;
    actionLabel.textContent = storageWrite("3310-sms-draft", draft) ? "Сохранено" : "Нет доступа";
  } else if (key === "clear") {
    tap = null;
    editor.setRangeText("", start === end ? Math.max(0, start - 1) : start, end, "end");
    updateDraft();
  } else if (key === "#") {
    tap = null;
    uppercase = !uppercase;
    actionLabel.textContent = uppercase ? "Регистр ABC" : "Регистр abc";
  } else {
    const now = performance.now();
    const repeat = tap?.key === key && now - tap.time < 850 && start === tap.end && start === end;
    const options = key === "0" ? " " : letters[key];
    if (!options) return;
    if (!repeat && draft.length - (end - start) >= 160) return;
    const index = repeat ? (tap.index + 1) % options.length : 0;
    const char = uppercase ? options[index].toUpperCase() : options[index];
    editor.setRangeText(char, repeat ? start - 1 : start, end, "end");
    tap = key === "0" ? null : { key, index, time: now, end: editor.selectionEnd };
    updateDraft();
  }
}

function stopRingtone() {
  cancelAnimationFrame(animation);
  if (!playback) return;
  for (const oscillator of playback.oscillators) {
    try { oscillator.stop(); } catch { /* The note has already ended. */ }
  }
  playback = null;
}

function renderWave(elapsed, active = false) {
  const ctx = waveCanvas.getContext("2d");
  ctx.clearRect(0, 0, 84, 40);
  ctx.fillStyle = ink;
  ctx.font = "bold 7px monospace";
  ctx.textAlign = "center";
  ctx.fillText("МОНОФОНИЯ", 42, 8);
  let noteStart = 0;
  let playingNote = 0;
  let noteProgress = 0;
  for (const [note, length] of tune) {
    if (elapsed < noteStart + length * beat) {
      playingNote = note;
      noteProgress = (elapsed - noteStart) / (length * beat);
      break;
    }
    noteStart += length * beat;
  }
  for (let i = 0; i < 21; i++) {
    const shape = Math.sin(i * .82 + elapsed * 18) * Math.sin(i * .21 + elapsed * 9);
    const amplitude = active ? (playingNote ? 3 + Math.abs(shape) * 22 * (1 - noteProgress * .55) : 1) : 3 + Math.abs(shape) * 13;
    const height = Math.round(amplitude);
    ctx.fillRect(i * 4 + 1, 21 - Math.floor(height / 2), 2, height);
  }
  ctx.globalAlpha = .45;
  ctx.fillRect(1, 37, 82, 1);
  ctx.globalAlpha = 1;
  ctx.fillRect(1, 36, Math.round(82 * Math.min(elapsed / tuneLength, 1)), 3);
  actionLabel.textContent = active ? "Стоп" : "Играть";
  metaLabel.textContent = active ? "♫" : "01 / 01";
}

async function toggleRingtone() {
  if (playback) {
    stopRingtone();
    renderWave(0);
    return;
  }
  const session = { oscillators: [] };
  playback = session;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    soundContext ??= new Audio();
    await soundContext.resume();
    if (playback !== session) return;
    const starts = soundContext.currentTime + .025;
    let offset = 0;
    for (const [note, length] of tune) {
      const duration = length * beat;
      if (note) {
        const oscillator = soundContext.createOscillator();
        const volume = soundContext.createGain();
        const start = starts + offset;
        oscillator.type = "square";
        oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
        volume.gain.setValueAtTime(0, start);
        volume.gain.linearRampToValueAtTime(.055, start + .008);
        volume.gain.setValueAtTime(.055, start + duration - .035);
        volume.gain.linearRampToValueAtTime(0, start + duration - .01);
        oscillator.connect(volume).connect(soundContext.destination);
        oscillator.start(start);
        oscillator.stop(start + duration);
        session.oscillators.push(oscillator);
      }
      offset += duration;
    }
    const animate = () => {
      if (playback !== session) return;
      const elapsed = Math.max(0, soundContext.currentTime - starts);
      if (elapsed >= tuneLength) {
        playback = null;
        renderWave(0);
        return;
      }
      renderWave(elapsed, true);
      animation = requestAnimationFrame(animate);
    };
    animate();
  } catch {
    if (playback !== session) return;
    stopRingtone();
    renderWave(0);
    metaLabel.textContent = "Звук недоступен";
  }
}

function handleKey(key) {
  if (key === "next") {
    const modes = Object.keys(settings);
    showMode(modes[(modes.indexOf(mode) + 1) % modes.length]);
    return;
  }
  if (mode === "snake") {
    if (key === "select") selectGame();
    if (key === "clear") showGameMenu();
    if (game?.state !== "playing" || !directions[key] || game.nextDirection) return;
    const [dx, dy] = directions[key];
    if (dx !== -game.direction[0] || dy !== -game.direction[1]) game.nextDirection = directions[key];
  } else if (mode === "sms") {
    smsKey(key);
  } else if (key === "select") {
    toggleRingtone();
  } else if (key === "clear") {
    stopRingtone();
    renderWave(0);
  }
}

modeButtons.forEach(button => button.addEventListener("click", () => {
  if (mode !== button.dataset.mode) showMode(button.dataset.mode);
  if (mode === "sms") editor.focus();
  else selectButton.focus({ preventScroll: true });
}));
phoneButtons.forEach(button => {
  button.addEventListener("pointerdown", event => {
    if (event.button === 0) event.preventDefault();
  });
  button.addEventListener("click", () => handleKey(button.dataset.key));
});

document.addEventListener("keydown", event => {
  if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === "Escape" && mode === "sms") {
    showMode("snake");
    return;
  }
  if (event.target === editor && event.key !== "Enter") return;
  if (event.target.closest("button, a") && (event.key === "Enter" || event.key === " ")) return;
  const keys = { ArrowUp: "2", ArrowDown: "8", ArrowLeft: "4", ArrowRight: "6", Enter: "select", " ": "select", Escape: "clear", Backspace: "clear" };
  const key = keys[event.key] ?? (/^[0-9*#]$/.test(event.key) ? event.key : null);
  if (!key || (mode !== "snake" && event.key.startsWith("Arrow"))) return;
  event.preventDefault();
  if (event.repeat && key === "select") return;
  const button = phoneButtons.find(item => item.dataset.key === key);
  button?.classList.add("is-pressed");
  setTimeout(() => button?.classList.remove("is-pressed"), 120);
  handleKey(key);
});

showMode("snake");
