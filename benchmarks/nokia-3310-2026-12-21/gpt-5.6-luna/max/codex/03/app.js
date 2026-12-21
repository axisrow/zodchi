(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const phoneScreen = $("#phone-screen");
  const phoneCtx = phoneScreen.getContext("2d");
  const snakeCanvas = $("#snake-canvas");
  const snakeCtx = snakeCanvas.getContext("2d");
  const ringtoneCanvas = $("#ringtone-canvas");
  const ringtoneCtx = ringtoneCanvas.getContext("2d");

  phoneCtx.imageSmoothingEnabled = false;
  snakeCtx.imageSmoothingEnabled = false;
  ringtoneCtx.imageSmoothingEnabled = false;

  const palette = {
    lcd: "#b7c978",
    lcdLight: "#d2df91",
    lcdInk: "#17281f",
    lcdMid: "#66804e",
    snakeBg: "#102019",
    snakeGrid: "#27463a",
    snakeBody: "#8fb759",
    snakeHead: "#d3e985",
    snakeFood: "#e4a15b",
    canvasBg: "#0c171a",
    canvasGrid: "#1c3231",
    lime: "#c9ef65",
    cyan: "#6ad8c4",
    note: "#6a9c87"
  };

  const pixelFont = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    "0": ["01110", "10011", "10101", "10101", "10101", "11001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
    "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
    ":": ["00000", "00100", "00100", "00000", "00100", "00100", "00000"],
    ".": ["00000", "00000", "00000", "00000", "00000", "00110", "00110"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
    "?": ["01110", "10001", "00001", "00010", "00100", "00000", "00100"],
    "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
    "#": ["01010", "11111", "01010", "01010", "11111", "01010", "01010"],
    "*": ["00000", "10101", "01110", "11111", "01110", "10101", "00000"],
    " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"]
  };

  function drawPixelText(ctx, text, x, y, scale, color, maxWidth) {
    const upperText = String(text).toUpperCase();
    let cursor = x;
    const spacing = scale;
    for (const character of upperText) {
      const glyph = pixelFont[character] || pixelFont["?"];
      const glyphWidth = 5 * scale;
      if (maxWidth && cursor + glyphWidth > x + maxWidth) break;
      ctx.fillStyle = color;
      glyph.forEach((row, rowIndex) => {
        [...row].forEach((pixel, columnIndex) => {
          if (pixel === "1") {
            ctx.fillRect(cursor + columnIndex * scale, y + rowIndex * scale, scale, scale);
          }
        });
      });
      cursor += glyphWidth + spacing;
    }
  }

  function drawPixelFrame(ctx, width, height) {
    ctx.fillStyle = palette.lcd;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "rgba(54, 83, 52, .08)";
    for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, width, 1);
    ctx.strokeStyle = palette.lcdMid;
    ctx.lineWidth = 2;
    ctx.strokeRect(4, 4, width - 8, height - 8);
    ctx.fillStyle = "rgba(215, 227, 149, .36)";
    ctx.fillRect(7, 7, width - 14, 1);
  }

  function drawSignalAndBattery(ctx, timeText) {
    ctx.fillStyle = palette.lcdInk;
    for (let i = 0; i < 4; i += 1) {
      ctx.fillRect(11 + i * 5, 9 + (3 - i) * 2, 3, 3 + i * 2);
    }
    ctx.strokeStyle = palette.lcdInk;
    ctx.lineWidth = 1;
    ctx.strokeRect(211, 8, 17, 8);
    ctx.fillStyle = palette.lcdInk;
    ctx.fillRect(213, 10, 12, 4);
    ctx.fillRect(228, 10, 2, 4);
    drawPixelText(ctx, timeText, 163, 8, 1, palette.lcdInk);
  }

  function drawScreenStatus(ctx) {
    const now = new Date();
    const time = now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
    drawSignalAndBattery(ctx, time);
  }

  let screenMode = "home";
  let menuIndex = 0;
  const menuItems = ["snake", "sms", "ringtone"];

  function drawMiniSnake(ctx) {
    const originX = 12;
    const originY = 62;
    const miniCellWidth = 216 / SNAKE_COLS;
    const miniCellHeight = 48 / SNAKE_ROWS;
    ctx.strokeStyle = palette.lcdMid;
    ctx.lineWidth = 1;
    ctx.strokeRect(originX, originY, 216, 48);
    const drawCell = (part, color) => {
      ctx.fillStyle = color;
      ctx.fillRect(originX + part.x * miniCellWidth + 1, originY + part.y * miniCellHeight + 1, Math.max(2, miniCellWidth - 2), Math.max(2, miniCellHeight - 2));
    };
    snake.forEach((part, index) => drawCell(part, index === 0 ? palette.lcdInk : palette.lcdMid));
    const foodX = Math.floor(originX + food.x * miniCellWidth + 3);
    const foodY = Math.floor(originY + food.y * miniCellHeight + 2);
    ctx.fillStyle = palette.lcdInk;
    ctx.fillRect(foodX, foodY, Math.max(2, miniCellWidth - 5), Math.max(2, miniCellHeight - 4));
  }

  function drawPhoneScreen() {
    const ctx = phoneCtx;
    drawPixelFrame(ctx, phoneScreen.width, phoneScreen.height);
    drawScreenStatus(ctx);

    if (screenMode === "home") {
      drawPixelText(ctx, "NOKIA", 85, 32, 2, palette.lcdInk);
      drawPixelText(ctx, "3310", 88, 52, 2, palette.lcdInk);
      const now = new Date();
      const time = now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
      drawPixelText(ctx, time, 76, 80, 3, palette.lcdInk);
      drawPixelText(ctx, "READY", 91, 112, 1, palette.lcdMid);
      drawPixelText(ctx, "MENU", 11, 127, 1, palette.lcdInk);
      drawPixelText(ctx, "NAMES", 193, 127, 1, palette.lcdInk);
      return;
    }

    if (screenMode === "menu") {
      drawPixelText(ctx, "MAIN MENU", 10, 25, 2, palette.lcdInk);
      menuItems.forEach((item, index) => {
        const rowY = 51 + index * 23;
        if (menuIndex === index) {
          ctx.fillStyle = palette.lcdInk;
          ctx.fillRect(8, rowY - 3, 224, 18);
          drawPixelText(ctx, `${index + 1}`, 14, rowY + 1, 1, palette.lcdLight);
          drawPixelText(ctx, item === "snake" ? "SNAKE" : item === "sms" ? "SMS" : "RINGTONE", 30, rowY + 1, 1, palette.lcdLight);
        } else {
          drawPixelText(ctx, `${index + 1}`, 14, rowY + 1, 1, palette.lcdInk);
          drawPixelText(ctx, item === "snake" ? "SNAKE" : item === "sms" ? "SMS" : "RINGTONE", 30, rowY + 1, 1, palette.lcdInk);
        }
      });
      drawPixelText(ctx, "OPEN", 10, 127, 1, palette.lcdInk);
      drawPixelText(ctx, "BACK", 194, 127, 1, palette.lcdInk);
      return;
    }

    if (screenMode === "snake") {
      drawPixelText(ctx, "SNAKE", 10, 25, 2, palette.lcdInk);
      drawPixelText(ctx, `SCORE ${String(snakeScore).padStart(3, "0")}`, 10, 45, 1, palette.lcdInk);
      drawMiniSnake(ctx);
      drawPixelText(ctx, snakeState === "playing" ? "RUNNING" : snakeState === "gameover" ? "GAME OVER" : "READY", 10, 122, 1, palette.lcdInk);
      drawPixelText(ctx, "BACK", 194, 127, 1, palette.lcdInk);
      return;
    }

    if (screenMode === "sms") {
      drawPixelText(ctx, "MESSAGES", 10, 25, 2, palette.lcdInk);
      drawPixelText(ctx, "NEW SMS", 10, 54, 1, palette.lcdInk);
      drawPixelText(ctx, `${String(smsInput.value.length).padStart(3, "0")}/160`, 10, 70, 1, palette.lcdMid);
      ctx.strokeStyle = palette.lcdMid;
      ctx.strokeRect(10, 83, 220, 25);
      if (smsInput.value) drawPixelText(ctx, smsInput.value.slice(0, 27), 14, 92, 1, palette.lcdInk, 210);
      else drawPixelText(ctx, "TYPE A MESSAGE", 14, 92, 1, palette.lcdMid);
      drawPixelText(ctx, "EDIT", 10, 127, 1, palette.lcdInk);
      drawPixelText(ctx, "BACK", 194, 127, 1, palette.lcdInk);
      return;
    }

    drawPixelText(ctx, "RINGTONE", 10, 25, 2, palette.lcdInk);
    drawPixelText(ctx, ringtonePlaying ? "PLAYING" : "CLASSIC TUNE", 10, 51, 1, palette.lcdInk);
    ctx.strokeStyle = palette.lcdMid;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 12; x < 228; x += 8) {
      const y = 79 + Math.sin(x * .2) * (ringtonePlaying ? 14 : 7);
      if (x === 12) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.stroke();
    drawPixelText(ctx, "GRAN VALS", 10, 111, 1, palette.lcdMid);
    drawPixelText(ctx, "PLAY", 10, 127, 1, palette.lcdInk);
    drawPixelText(ctx, "BACK", 194, 127, 1, palette.lcdInk);
  }

  // Snake game -------------------------------------------------------------
  const SNAKE_COLS = 20;
  const SNAKE_ROWS = 15;
  const SNAKE_CELL = snakeCanvas.width / SNAKE_COLS;
  let snake = [];
  let direction = { x: 1, y: 0 };
  let queuedDirection = { x: 1, y: 0 };
  let food = { x: 15, y: 7 };
  let snakeScore = 0;
  let snakeState = "ready";
  let snakeBest = 0;
  try {
    snakeBest = Number(localStorage.getItem("nokia3310-snake-best")) || 0;
  } catch (error) {
    snakeBest = 0;
  }

  function resetSnake() {
    snake = [
      { x: 8, y: 7 },
      { x: 7, y: 7 },
      { x: 6, y: 7 },
      { x: 5, y: 7 }
    ];
    direction = { x: 1, y: 0 };
    queuedDirection = { x: 1, y: 0 };
    food = { x: 14, y: 7 };
    snakeScore = 0;
    snakeState = "ready";
    updateSnakeStats();
    drawSnake();
    drawPhoneScreen();
  }

  function updateSnakeStats() {
    $("#snake-score").textContent = String(snakeScore).padStart(3, "0");
    $("#snake-best").textContent = String(snakeBest).padStart(3, "0");
    $("#snake-status").textContent = snakeState === "playing" ? "PLAYING" : snakeState === "paused" ? "PAUSED" : snakeState === "gameover" ? "GAME OVER" : "READY";
    $("#snake-start").textContent = snakeState === "playing" ? "PAUSE" : "START";
  }

  function drawSnake() {
    const ctx = snakeCtx;
    const width = snakeCanvas.width;
    const height = snakeCanvas.height;
    ctx.fillStyle = palette.snakeBg;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = palette.snakeGrid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= SNAKE_COLS; x += 1) {
      ctx.beginPath();
      ctx.moveTo(x * SNAKE_CELL + .5, 0);
      ctx.lineTo(x * SNAKE_CELL + .5, height);
      ctx.stroke();
    }
    for (let y = 0; y <= SNAKE_ROWS; y += 1) {
      ctx.beginPath();
      ctx.moveTo(0, y * SNAKE_CELL + .5);
      ctx.lineTo(width, y * SNAKE_CELL + .5);
      ctx.stroke();
    }

    ctx.fillStyle = palette.snakeFood;
    ctx.fillRect(food.x * SNAKE_CELL + 5, food.y * SNAKE_CELL + 5, SNAKE_CELL - 9, SNAKE_CELL - 9);
    ctx.fillStyle = "#ffc376";
    ctx.fillRect(food.x * SNAKE_CELL + 6, food.y * SNAKE_CELL + 5, 3, 3);

    snake.forEach((part, index) => {
      const pad = index === 0 ? 2 : 3;
      ctx.fillStyle = index === 0 ? palette.snakeHead : palette.snakeBody;
      ctx.fillRect(part.x * SNAKE_CELL + pad, part.y * SNAKE_CELL + pad, SNAKE_CELL - pad * 2, SNAKE_CELL - pad * 2);
      if (index === 0) {
        ctx.fillStyle = palette.snakeBg;
        const eyeX = direction.x < 0 ? part.x * SNAKE_CELL + 5 : direction.x > 0 ? part.x * SNAKE_CELL + 10 : part.x * SNAKE_CELL + 5;
        const eyeY = direction.y < 0 ? part.y * SNAKE_CELL + 5 : direction.y > 0 ? part.y * SNAKE_CELL + 10 : part.y * SNAKE_CELL + 5;
        ctx.fillRect(eyeX, eyeY, 2, 2);
        if (direction.y === 0) ctx.fillRect(eyeX, eyeY + 5, 2, 2);
        else ctx.fillRect(eyeX + 5, eyeY, 2, 2);
      }
    });

    if (snakeState !== "playing") {
      ctx.fillStyle = "rgba(8, 19, 16, .64)";
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(201, 239, 101, .5)";
      ctx.strokeRect(25, 80, width - 50, 54);
      ctx.fillStyle = palette.lime;
      ctx.font = "bold 15px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const message = snakeState === "gameover" ? "GAME OVER" : snakeState === "paused" ? "PAUSED" : "PRESS START";
      ctx.fillText(message, width / 2, 99);
      ctx.fillStyle = "#88a493";
      ctx.font = "10px monospace";
      ctx.fillText(snakeState === "gameover" ? "NEW GAME TO RETRY" : "ARROWS / D-PAD", width / 2, 119);
      ctx.textAlign = "start";
      ctx.textBaseline = "alphabetic";
    }
  }

  function placeFood() {
    const freeCells = [];
    for (let y = 0; y < SNAKE_ROWS; y += 1) {
      for (let x = 0; x < SNAKE_COLS; x += 1) {
        if (!snake.some((part) => part.x === x && part.y === y)) freeCells.push({ x, y });
      }
    }
    food = freeCells[Math.floor(Math.random() * freeCells.length)] || { x: 15, y: 7 };
  }

  function tickSnake() {
    if (snakeState !== "playing") return;
    direction = queuedDirection;
    const nextHead = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    const hitsWall = nextHead.x < 0 || nextHead.y < 0 || nextHead.x >= SNAKE_COLS || nextHead.y >= SNAKE_ROWS;
    const eatsFood = nextHead.x === food.x && nextHead.y === food.y;
    const bodyToCheck = eatsFood ? snake : snake.slice(0, -1);
    const hitsBody = bodyToCheck.some((part) => part.x === nextHead.x && part.y === nextHead.y);
    if (hitsWall || hitsBody) {
      snakeState = "gameover";
      if (snakeScore > snakeBest) {
        snakeBest = snakeScore;
        try { localStorage.setItem("nokia3310-snake-best", String(snakeBest)); } catch (error) { /* local storage can be unavailable */ }
      }
      updateSnakeStats();
      drawSnake();
      drawPhoneScreen();
      showPhoneToast("SNAKE / GAME OVER");
      return;
    }
    snake.unshift(nextHead);
    if (eatsFood) {
      snakeScore += 10;
      placeFood();
    } else {
      snake.pop();
    }
    updateSnakeStats();
    drawSnake();
    if (screenMode === "snake") drawPhoneScreen();
  }

  function setSnakeDirection(x, y) {
    if (snakeState === "gameover") return;
    if (x === -direction.x && y === -direction.y) return;
    if (x === -queuedDirection.x && y === -queuedDirection.y) return;
    queuedDirection = { x, y };
    if (screenMode !== "snake") setPhoneMode("snake");
  }

  function toggleSnake() {
    if (snakeState === "gameover") resetSnake();
    snakeState = snakeState === "playing" ? "paused" : "playing";
    updateSnakeStats();
    drawSnake();
    drawPhoneScreen();
    showPhoneToast(snakeState === "playing" ? "SNAKE / PLAYING" : "SNAKE / PAUSED");
  }

  function startNewSnake() {
    resetSnake();
    snakeState = "playing";
    updateSnakeStats();
    drawSnake();
    drawPhoneScreen();
    showPhoneToast("SNAKE / NEW GAME");
  }

  $("#snake-start").addEventListener("click", toggleSnake);
  $("#snake-reset").addEventListener("click", startNewSnake);
  snakeCanvas.addEventListener("click", () => {
    snakeCanvas.focus();
    toggleSnake();
  });
  setInterval(tickSnake, 145);

  // SMS composer -----------------------------------------------------------
  const smsInput = $("#sms-input");
  const t9Map = {
    "1": ".,!?1",
    "2": "ABC2",
    "3": "DEF3",
    "4": "GHI4",
    "5": "JKL5",
    "6": "MNO6",
    "7": "PQRS7",
    "8": "TUV8",
    "9": "WXYZ9",
    "0": " ",
    "*": "*",
    "#": "#"
  };
  let lastT9Digit = "";
  let lastT9Time = 0;

  function updateSms() {
    const length = smsInput.value.length;
    $("#sms-count").textContent = String(length);
    const preview = $("#sms-preview-text");
    preview.textContent = smsInput.value || "Текст сообщения появится здесь";
    preview.classList.toggle("is-empty", !smsInput.value);
    if (screenMode === "sms") drawPhoneScreen();
  }

  function appendAtCursor(value) {
    const start = smsInput.selectionStart;
    const end = smsInput.selectionEnd;
    smsInput.setRangeText(value, start, end, "end");
    smsInput.dispatchEvent(new Event("input", { bubbles: true }));
  }

  function t9Input(digit) {
    const chars = t9Map[digit] || digit;
    const now = Date.now();
    const canCycle = digit === lastT9Digit && now - lastT9Time < 850 && smsInput.selectionStart === smsInput.value.length && smsInput.selectionEnd === smsInput.value.length && smsInput.value.length > 0;
    if (canCycle && chars.length > 1) {
      const current = smsInput.value.slice(-1);
      const currentIndex = chars.indexOf(current);
      if (currentIndex >= 0) {
        smsInput.setRangeText(chars[(currentIndex + 1) % chars.length], smsInput.value.length - 1, smsInput.value.length, "end");
      } else {
        appendAtCursor(chars[0]);
      }
    } else {
      appendAtCursor(chars[0]);
    }
    lastT9Digit = digit;
    lastT9Time = now;
    smsInput.focus();
  }

  function clearSms() {
    smsInput.value = "";
    lastT9Digit = "";
    lastT9Time = 0;
    updateSms();
    showPhoneToast("SMS / CLEARED");
  }

  $$("[data-t9]").forEach((button) => {
    button.addEventListener("click", () => t9Input(button.dataset.t9));
  });
  smsInput.addEventListener("input", () => {
    lastT9Digit = "";
    lastT9Time = 0;
    updateSms();
  });
  $("#clear-sms").addEventListener("click", clearSms);
  $("#send-sms").addEventListener("click", () => {
    if (!smsInput.value.trim()) {
      showPhoneToast("SMS / NOTHING TO SAVE");
      smsInput.focus();
      return;
    }
    showPhoneToast("SMS / SAVED LOCALLY");
    $("#send-sms").textContent = "SAVED ✓";
    setTimeout(() => { $("#send-sms").textContent = "SAVE SMS"; }, 1800);
  });

  // Ringtone and visualizer -----------------------------------------------
  const ringtoneNotes = [
    { name: "E6", freq: 1318.51, duration: .18 },
    { name: "D6", freq: 1174.66, duration: .18 },
    { name: "F#5", freq: 739.99, duration: .36 },
    { name: "G#5", freq: 830.61, duration: .36 },
    { name: "C#6", freq: 1108.73, duration: .18 },
    { name: "B5", freq: 987.77, duration: .18 },
    { name: "D5", freq: 587.33, duration: .36 },
    { name: "E5", freq: 659.25, duration: .36 },
    { name: "B5", freq: 987.77, duration: .18 },
    { name: "A5", freq: 880, duration: .18 },
    { name: "C#5", freq: 554.37, duration: .36 },
    { name: "E5", freq: 659.25, duration: .36 },
    { name: "A5", freq: 880, duration: .68 }
  ];
  let ringtoneTimeline = [];
  let ringtoneTotal = 0;
  let ringtonePlaying = false;
  let audioContext = null;
  let masterGain = null;
  let ringtoneStartAt = 0;
  let activeOscillators = [];

  function buildRingtoneTimeline() {
    let offset = 0;
    ringtoneTimeline = ringtoneNotes.map((note) => {
      const item = { ...note, offset };
      offset += note.duration;
      return item;
    });
    ringtoneTotal = offset;
  }

  function renderNoteStrip() {
    const strip = $("#note-strip");
    strip.innerHTML = "";
    ringtoneNotes.forEach((note, index) => {
      const chip = document.createElement("span");
      chip.className = "note-chip";
      chip.dataset.noteIndex = String(index);
      chip.textContent = note.name;
      strip.appendChild(chip);
    });
  }

  function getCurrentRingtoneProgress() {
    if (!ringtonePlaying || !audioContext) return -1;
    return audioContext.currentTime - ringtoneStartAt;
  }

  function drawRingtone() {
    const ctx = ringtoneCtx;
    const width = ringtoneCanvas.width;
    const height = ringtoneCanvas.height;
    ctx.fillStyle = palette.canvasBg;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = palette.canvasGrid;
    ctx.lineWidth = 1;
    for (let x = 0; x <= width; x += 34) {
      ctx.beginPath();
      ctx.moveTo(x + .5, 14);
      ctx.lineTo(x + .5, height - 23);
      ctx.stroke();
    }
    for (let y = 25; y < height - 15; y += 22) {
      ctx.beginPath();
      ctx.moveTo(0, y + .5);
      ctx.lineTo(width, y + .5);
      ctx.stroke();
    }
    ctx.strokeStyle = "#31524b";
    ctx.beginPath();
    ctx.moveTo(14, height - 34.5);
    ctx.lineTo(width - 14, height - 34.5);
    ctx.stroke();

    const minFreq = 520;
    const maxFreq = 1380;
    const progress = getCurrentRingtoneProgress();
    let currentIndex = -1;
    if (progress >= 0) {
      currentIndex = ringtoneTimeline.findIndex((note) => progress >= note.offset && progress < note.offset + note.duration);
    }
    ringtoneTimeline.forEach((note, index) => {
      const x = 15 + (note.offset / ringtoneTotal) * (width - 30);
      const noteWidth = Math.max(12, (note.duration / ringtoneTotal) * (width - 30) - 4);
      const normalized = (note.freq - minFreq) / (maxFreq - minFreq);
      const y = 118 - Math.max(0, Math.min(1, normalized)) * 83;
      const isCurrent = index === currentIndex;
      ctx.fillStyle = isCurrent ? palette.lime : palette.note;
      ctx.fillRect(Math.floor(x), Math.floor(y), Math.floor(noteWidth), 5);
      ctx.fillStyle = isCurrent ? "#e6f7a2" : "#7cb49a";
      ctx.fillRect(Math.floor(x), Math.floor(y), 3, 5);
      if (noteWidth > 22) {
        ctx.fillStyle = isCurrent ? palette.lime : "#628c79";
        ctx.font = "9px monospace";
        ctx.fillText(note.name, x + 3, y - 5);
      }
    });
    if (progress >= 0 && progress <= ringtoneTotal) {
      const cursorX = 15 + (progress / ringtoneTotal) * (width - 30);
      ctx.fillStyle = palette.lime;
      ctx.fillRect(cursorX, 15, 1, height - 49);
      $$(".note-chip").forEach((chip, index) => chip.classList.toggle("is-playing", index === currentIndex));
    } else {
      $$(".note-chip").forEach((chip) => chip.classList.remove("is-playing"));
    }
  }

  function ensureAudioContext() {
    if (!audioContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      audioContext = new AudioContext();
    }
    if (audioContext.state === "suspended") audioContext.resume();
    return true;
  }

  function stopRingtone() {
    activeOscillators.forEach((oscillator) => {
      try { oscillator.stop(); } catch (error) { /* already stopped */ }
    });
    activeOscillators = [];
    ringtonePlaying = false;
    $("#ringtone-state").textContent = "STANDBY";
    $("#ringtone-play").querySelector("span:last-child").textContent = "PLAY RINGTONE";
    drawRingtone();
    drawPhoneScreen();
  }

  function playRingtone() {
    if (ringtonePlaying) {
      stopRingtone();
      showPhoneToast("RINGTONE / PAUSED");
      return;
    }
    if (!ensureAudioContext()) {
      showPhoneToast("AUDIO / NOT SUPPORTED");
      return;
    }
    const now = audioContext.currentTime;
    const startAt = now + .06;
    const gain = audioContext.createGain();
    gain.gain.setValueAtTime(Number($("#ringtone-volume").value) / 100 * .28, startAt);
    gain.connect(audioContext.destination);
    masterGain = gain;
    ringtoneStartAt = startAt;
    activeOscillators = [];
    ringtoneTimeline.forEach((note) => {
      const oscillator = audioContext.createOscillator();
      const noteGain = audioContext.createGain();
      const noteStart = startAt + note.offset;
      const noteEnd = noteStart + note.duration;
      oscillator.type = "square";
      oscillator.frequency.setValueAtTime(note.freq, noteStart);
      noteGain.gain.setValueAtTime(.0001, noteStart);
      noteGain.gain.exponentialRampToValueAtTime(1, noteStart + .012);
      noteGain.gain.setValueAtTime(1, Math.max(noteStart + .013, noteEnd - .045));
      noteGain.gain.exponentialRampToValueAtTime(.0001, noteEnd);
      oscillator.connect(noteGain);
      noteGain.connect(gain);
      oscillator.start(noteStart);
      oscillator.stop(noteEnd + .01);
      activeOscillators.push(oscillator);
    });
    ringtonePlaying = true;
    $("#ringtone-state").textContent = "PLAYING";
    $("#ringtone-play").querySelector("span:last-child").textContent = "PAUSE RINGTONE";
    setPhoneMode("ringtone");
    showPhoneToast("RINGTONE / PLAYING");
  }

  $("#ringtone-play").addEventListener("click", playRingtone);
  $("#ringtone-stop").addEventListener("click", () => {
    stopRingtone();
    showPhoneToast("RINGTONE / STOPPED");
  });
  $("#ringtone-volume").addEventListener("input", (event) => {
    const value = event.target.value;
    $("#volume-value").textContent = value;
    if (masterGain && audioContext) masterGain.gain.setTargetAtTime(Number(value) / 100 * .28, audioContext.currentTime, .02);
  });

  // Phone navigation -------------------------------------------------------
  let toastTimer = null;

  function showPhoneToast(message) {
    const toast = $("#phone-toast");
    toast.textContent = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.textContent = "READY / SELECT A MODULE"; }, 2600);
  }

  function setPhoneMode(mode) {
    screenMode = mode;
    $$(".module-card").forEach((card) => card.classList.remove("is-active"));
    const card = mode === "snake" ? $("#snake-module") : mode === "sms" ? $("#sms-module") : mode === "ringtone" ? $("#ringtone-module") : null;
    if (card) card.classList.add("is-active");
    drawPhoneScreen();
  }

  function openMenu() {
    screenMode = "menu";
    drawPhoneScreen();
    showPhoneToast("MENU / SELECT WITH D-PAD");
  }

  function openSelectedMenuItem() {
    const selected = menuItems[menuIndex];
    setPhoneMode(selected);
    const card = selected === "snake" ? $("#snake-module") : selected === "sms" ? $("#sms-module") : $("#ringtone-module");
    card.scrollIntoView({ behavior: "smooth", block: "nearest" });
    showPhoneToast(`${selected.toUpperCase()} / OPENED`);
  }

  function phoneAction(action) {
    if (action === "soft-left") {
      if (screenMode === "home") openMenu();
      else if (screenMode === "menu") openSelectedMenuItem();
      else if (screenMode === "snake") toggleSnake();
      else if (screenMode === "sms") {
        smsInput.focus();
        showPhoneToast("SMS / EDIT MODE");
      } else if (screenMode === "ringtone") playRingtone();
      return;
    }
    if (action === "soft-right") {
      if (screenMode === "home") {
        openMenu();
      } else {
        setPhoneMode("home");
        showPhoneToast("HOME / READY");
      }
      return;
    }
    if (action === "center") {
      if (screenMode === "menu") openSelectedMenuItem();
      else if (screenMode === "home") openMenu();
      else if (screenMode === "snake") toggleSnake();
      else if (screenMode === "sms") smsInput.focus();
      else playRingtone();
      return;
    }
    if (action === "power") {
      setPhoneMode("home");
      showPhoneToast("HOME / READY");
    }
  }

  function phoneKey(key) {
    if (["up", "down", "left", "right"].includes(key)) {
      if (screenMode === "menu") {
        if (key === "up") menuIndex = (menuIndex + menuItems.length - 1) % menuItems.length;
        if (key === "down") menuIndex = (menuIndex + 1) % menuItems.length;
        drawPhoneScreen();
      } else if (screenMode === "snake") {
        const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
        setSnakeDirection(...directions[key]);
      }
      return;
    }
    if (screenMode === "sms") {
      t9Input(key);
      return;
    }
    if (key === "1") setPhoneMode("snake");
    if (key === "2") setPhoneMode("sms");
    if (key === "3") setPhoneMode("ringtone");
    if (["1", "2", "3"].includes(key)) showPhoneToast(`${key} / MODULE OPENED`);
  }

  $$("[data-phone-action]").forEach((button) => {
    button.addEventListener("click", () => phoneAction(button.dataset.phoneAction));
  });
  $$("[data-phone-key]").forEach((button) => {
    button.addEventListener("click", () => phoneKey(button.dataset.phoneKey));
  });

  document.addEventListener("keydown", (event) => {
    const tagName = document.activeElement?.tagName;
    const typing = tagName === "TEXTAREA" || tagName === "INPUT" || tagName === "SELECT";
    if (typing) {
      if (event.key === "Escape") {
        event.preventDefault();
        phoneAction("soft-right");
      }
      return;
    }

    const arrows = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
    if (arrows[event.key]) {
      event.preventDefault();
      phoneKey(arrows[event.key]);
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      phoneAction("center");
      return;
    }
    if (event.key === "Escape") {
      event.preventDefault();
      phoneAction("soft-right");
      return;
    }
    if (/^[1234567890*#]$/.test(event.key) && !typing) {
      phoneKey(event.key);
    }
  });

  // Initial render ---------------------------------------------------------
  buildRingtoneTimeline();
  renderNoteStrip();
  resetSnake();
  updateSms();
  drawRingtone();

  function animationLoop() {
    if (ringtonePlaying && audioContext) {
      const progress = getCurrentRingtoneProgress();
      if (progress >= ringtoneTotal + .04) {
        ringtonePlaying = false;
        activeOscillators = [];
        $("#ringtone-state").textContent = "STANDBY";
        $("#ringtone-play").querySelector("span:last-child").textContent = "PLAY RINGTONE";
        showPhoneToast("RINGTONE / COMPLETE");
      }
      drawPhoneScreen();
    }
    drawRingtone();
    requestAnimationFrame(animationLoop);
  }

  setInterval(drawPhoneScreen, 1000);
  setInterval(() => {
    const now = new Date();
    $("#topbar-time").textContent = now.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  }, 1000);
  drawPhoneScreen();
  requestAnimationFrame(animationLoop);
})();
