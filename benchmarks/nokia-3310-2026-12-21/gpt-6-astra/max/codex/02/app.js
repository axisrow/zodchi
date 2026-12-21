"use strict";

(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const modes = ["snake", "sms", "ring"];
  const screen = $("#phone-screen");
  const lcd = screen.getContext("2d");
  const visualizer = $("#visualizer");
  const visual = visualizer.getContext("2d");
  const ink = "#293a22";
  const lcdColor = "#a8bb7e";
  const COLS = 22;
  const ROWS = 11;
  const speeds = { easy: 205, classic: 145, fast: 95 };
  const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const colorNames = { blue: "Классический синий", sage: "Лесной зелёный", silver: "Лунный серебристый" };

  function readStorage(key, fallback) {
    try { return JSON.parse(localStorage.getItem(`classic3310.${key}`)) ?? fallback; }
    catch { return fallback; }
  }

  function writeStorage(key, value) {
    try { localStorage.setItem(`classic3310.${key}`, JSON.stringify(value)); return true; }
    catch { return false; }
  }

  const savedBest = readStorage("best", 0);
  const savedCompose = readStorage("compose", {});
  const savedDrafts = readStorage("drafts", []);
  const savedColor = readStorage("color", "blue");
  const state = {
    mode: "snake",
    powered: true,
    sound: readStorage("sound", true) !== false,
    color: Object.hasOwn(colorNames, savedColor) ? savedColor : "blue",
    snake: {
      body: [], direction: directions.right, queue: [], food: null, score: 0,
      best: Number.isInteger(savedBest) && savedBest >= 0 && savedBest <= COLS * ROWS * 10 ? savedBest : 0,
      startingBest: 0, status: "ready", difficulty: "classic", timer: null
    },
    sms: {
      recipient: typeof savedCompose?.recipient === "string" ? savedCompose.recipient.slice(0, 32) : "",
      text: typeof savedCompose?.text === "string" ? [...savedCompose.text].slice(0, 160).join("") : "",
      caps: false,
      drafts: Array.isArray(savedDrafts) ? savedDrafts.filter((draft) => draft && typeof draft.text === "string").slice(0, 8).map((draft, index) => ({
        id: typeof draft.id === "string" ? draft.id : `restored-${index}`,
        recipient: typeof draft.recipient === "string" ? draft.recipient.slice(0, 32) : "",
        text: [...draft.text].slice(0, 160).join("")
      })) : []
    },
    ring: { playing: false, offset: 0, startedAt: 0, note: -1, loop: true, volume: .45, frame: 0 }
  };
  const audio = { context: null, master: null, analyser: null, bins: null, ringVoice: null, unavailableNotified: false };
  const multiTap = { key: "", index: 0, time: 0, uppercase: false };
  let toastTimer;

  // A small original bitmap alphabet keeps the LCD crisp at its native resolution.
  const font = {
    "A":"01110/10001/10001/11111/10001/10001/10001", "B":"11110/10001/10001/11110/10001/10001/11110",
    "C":"01111/10000/10000/10000/10000/10000/01111", "D":"11110/10001/10001/10001/10001/10001/11110",
    "E":"11111/10000/10000/11110/10000/10000/11111", "F":"11111/10000/10000/11110/10000/10000/10000",
    "G":"01111/10000/10000/10111/10001/10001/01111", "H":"10001/10001/10001/11111/10001/10001/10001",
    "I":"11111/00100/00100/00100/00100/00100/11111", "J":"00111/00010/00010/00010/00010/10010/01100",
    "K":"10001/10010/10100/11000/10100/10010/10001", "L":"10000/10000/10000/10000/10000/10000/11111",
    "M":"10001/11011/10101/10101/10001/10001/10001", "N":"10001/11001/11001/10101/10011/10011/10001",
    "O":"01110/10001/10001/10001/10001/10001/01110", "P":"11110/10001/10001/11110/10000/10000/10000",
    "Q":"01110/10001/10001/10001/10101/10010/01101", "R":"11110/10001/10001/11110/10100/10010/10001",
    "S":"01111/10000/10000/01110/00001/00001/11110", "T":"11111/00100/00100/00100/00100/00100/00100",
    "U":"10001/10001/10001/10001/10001/10001/01110", "V":"10001/10001/10001/10001/10001/01010/00100",
    "W":"10001/10001/10001/10101/10101/11011/10001", "X":"10001/10001/01010/00100/01010/10001/10001",
    "Y":"10001/10001/01010/00100/00100/00100/00100", "Z":"11111/00001/00010/00100/01000/10000/11111",
    "0":"01110/10001/10011/10101/11001/10001/01110", "1":"00100/01100/00100/00100/00100/00100/01110",
    "2":"01110/10001/00001/00010/00100/01000/11111", "3":"11110/00001/00001/01110/00001/00001/11110",
    "4":"00010/00110/01010/10010/11111/00010/00010", "5":"11111/10000/10000/11110/00001/00001/11110",
    "6":"01110/10000/10000/11110/10001/10001/01110", "7":"11111/00001/00010/00100/01000/01000/01000",
    "8":"01110/10001/10001/01110/10001/10001/01110", "9":"01110/10001/10001/01111/00001/00001/01110",
    "Б":"11111/10000/10000/11110/10001/10001/11110", "Г":"11111/10000/10000/10000/10000/10000/10000",
    "Д":"00110/01010/01010/01010/01010/11111/10001", "Ё":"01010/00000/11111/10000/11110/10000/11111",
    "Ж":"10101/10101/01110/00100/01110/10101/10101", "З":"11110/00001/00001/01110/00001/00001/11110",
    "И":"10001/10001/10011/10101/11001/10001/10001", "Й":"01010/00100/10001/10011/10101/11001/10001",
    "Л":"00111/01001/01001/01001/01001/01001/10001", "П":"11111/10001/10001/10001/10001/10001/10001",
    "У":"10001/10001/10001/01111/00001/00001/11110", "Ф":"00100/01110/10101/10101/01110/00100/00100",
    "Ц":"10010/10010/10010/10010/10010/11111/00001", "Ч":"10001/10001/10001/01111/00001/00001/00001",
    "Ш":"10101/10101/10101/10101/10101/10101/11111", "Щ":"10101/10101/10101/10101/10101/11111/00001",
    "Ъ":"11000/01000/01000/01110/01001/01001/01110", "Ы":"10001/10001/10001/11101/10101/10101/11101",
    "Ь":"10000/10000/10000/11110/10001/10001/11110", "Э":"01110/10001/00001/00111/00001/10001/01110",
    "Ю":"10010/10101/10101/11101/10101/10101/10010", "Я":"01111/10001/10001/01111/00101/01001/10001",
    ".":"00000/00000/00000/00000/00000/00110/00110", ",":"00000/00000/00000/00000/00100/00100/01000",
    ":":"00000/00100/00100/00000/00100/00100/00000", "!":"00100/00100/00100/00100/00100/00000/00100",
    "?":"01110/10001/00001/00010/00100/00000/00100", "-":"00000/00000/00000/11111/00000/00000/00000",
    "+":"00000/00100/00100/11111/00100/00100/00000", "/":"00001/00001/00010/00100/01000/10000/10000",
    "(":"00010/00100/01000/01000/01000/00100/00010", ")":"01000/00100/00010/00010/00010/00100/01000",
    "#":"01010/01010/11111/01010/11111/01010/01010", "*":"00000/10101/01110/11111/01110/10101/00000",
    "=":"00000/00000/11111/00000/11111/00000/00000", "♥":"00000/01010/11111/11111/01110/00100/00000",
    "'":"00100/00100/00000/00000/00000/00000/00000", " ":"00000/00000/00000/00000/00000/00000/00000"
  };
  Object.entries({ А:"A", В:"B", Е:"E", К:"K", М:"M", Н:"H", О:"O", Р:"P", С:"C", Т:"T", Х:"X" }).forEach(([cyrillic, latin]) => { font[cyrillic] = font[latin]; });
  const glyphs = Object.fromEntries(Object.entries(font).map(([key, rows]) => [key, rows.split("/")]));

  function pixelText(text, x, y, color = ink) {
    lcd.fillStyle = color;
    [...String(text).toUpperCase()].forEach((character, index) => {
      const rows = glyphs[character] || glyphs["?"];
      rows.forEach((row, rowIndex) => {
        for (let column = 0; column < 5; column++) {
          if (row[column] === "1") lcd.fillRect(Math.round(x) + index * 6 + column, Math.round(y) + rowIndex, 1, 1);
        }
      });
    });
  }

  function centeredText(text, y, color = ink) { pixelText(text, Math.floor((96 - ([...text].length * 6 - 1)) / 2), y, color); }

  function drawStatus(title) {
    lcd.fillStyle = ink;
    for (let i = 0; i < 4; i++) lcd.fillRect(2 + i * 2, 8 - i * 2, 1, 2 + i * 2);
    lcd.strokeStyle = ink;
    lcd.lineWidth = 1;
    lcd.strokeRect(84.5, 2.5, 8, 6);
    lcd.fillRect(93, 4, 1, 3);
    lcd.fillRect(86, 4, 5, 3);
    centeredText(title.slice(0, 12), 2);
    lcd.fillStyle = "#293a2240";
    lcd.fillRect(2, 11, 92, 1);
  }

  function drawSnake() {
    const snake = state.snake;
    drawStatus(snake.status === "running" ? `SNAKE ${String(snake.score).padStart(3, "0")}` : "SNAKE II");
    lcd.strokeStyle = "#293a2240";
    lcd.strokeRect(2.5, 12.5, 90, 47);
    lcd.fillStyle = "#293a2210";
    for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) lcd.fillRect(5 + x * 4, 15 + y * 4, 1, 1);
    if (snake.food) {
      const { x, y } = snake.food;
      lcd.fillStyle = ink;
      lcd.fillRect(4 + x * 4, 15 + y * 4, 3, 1);
      lcd.fillRect(5 + x * 4, 14 + y * 4, 1, 3);
    }
    snake.body.forEach((part, index) => {
      lcd.fillStyle = ink;
      lcd.fillRect(4 + part.x * 4, 14 + part.y * 4, index ? 3 : 4, index ? 3 : 4);
      if (!index) {
        lcd.fillStyle = lcdColor;
        lcd.fillRect(5 + part.x * 4 + snake.direction.x, 15 + part.y * 4 + snake.direction.y, 1, 1);
      }
    });
    if (snake.status === "ready") {
      lcd.fillStyle = lcdColor; lcd.fillRect(25, 47, 46, 11);
      centeredText("ИГРАТЬ", 49);
    } else if (snake.status === "paused") {
      lcd.fillStyle = ink; lcd.fillRect(25, 28, 46, 13);
      centeredText("ПАУЗА", 31, lcdColor);
    } else if (snake.status === "over" || snake.status === "won") {
      lcd.fillStyle = ink; lcd.fillRect(12, 23, 72, 27);
      centeredText(snake.status === "won" ? "ПОБЕДА!" : "КОНЕЦ ИГРЫ", 27, lcdColor);
      centeredText(`СЧЁТ ${snake.score}`, 39, lcdColor);
    }
  }

  function drawSMS() {
    const sms = state.sms;
    drawStatus(sms.recipient.trim().slice(0, 11) || "НОВОЕ SMS");
    if (!sms.text) {
      lcd.strokeStyle = ink;
      lcd.strokeRect(37.5, 19.5, 21, 14);
      for (let i = 0; i < 10; i++) {
        lcd.fillStyle = ink; lcd.fillRect(38 + i, 20 + Math.floor(i / 2), 1, 1); lcd.fillRect(57 - i, 20 + Math.floor(i / 2), 1, 1);
      }
      centeredText("НАПИШИ МНЕ", 40);
    } else {
      const lines = [""];
      for (const char of sms.text) {
        if (char === "\n") { lines.push(""); continue; }
        if ([...lines[lines.length - 1]].length >= 15) lines.push("");
        lines[lines.length - 1] += char;
      }
      lines.slice(-4).forEach((line, index) => pixelText(line, 3, 15 + index * 9));
    }
    lcd.fillStyle = "#293a2230"; lcd.fillRect(2, 52, 92, 1);
    centeredText(`АБВ ${[...sms.text].length}/160`, 55);
  }

  function drawRing() {
    drawStatus("NOKIA TUNE");
    const playing = state.ring.playing;
    const now = performance.now() / 170;
    for (let i = 0; i < 10; i++) {
      const height = playing ? 5 + Math.floor(Math.abs(Math.sin(now + i * .8) * Math.cos(i * .6 + now / 3)) * 23) : [6, 12, 20, 14, 25, 18, 11, 22, 14, 6][i];
      lcd.fillStyle = ink;
      for (let j = 0; j < height; j += 3) lcd.fillRect(10 + i * 8, 43 - j, 5, 2);
    }
    lcd.fillStyle = "#293a2240"; lcd.fillRect(6, 48, 84, 2);
    lcd.fillStyle = ink; lcd.fillRect(6, 48, Math.floor(84 * state.ring.offset / tuneDuration), 2);
    centeredText(playing ? "ИГРАЕТ" : state.ring.offset > 0 && state.ring.offset < tuneDuration ? "ПАУЗА" : "СЛУШАТЬ", 55);
  }

  function renderPhone() {
    lcd.fillStyle = lcdColor;
    lcd.fillRect(0, 0, 96, 64);
    if (!state.powered) return;
    if (state.mode === "snake") drawSnake();
    if (state.mode === "sms") drawSMS();
    if (state.mode === "ring") drawRing();
  }

  function notify(message) {
    clearTimeout(toastTimer);
    $("#toast").textContent = message;
    $("#toast").classList.add("visible");
    toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 3000);
  }

  function ensureAudio() {
    if (!audio.context) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      try {
        audio.context = new AudioContext();
        audio.master = audio.context.createGain();
        audio.master.gain.value = state.sound ? 1 : 0;
        audio.analyser = audio.context.createAnalyser();
        audio.analyser.fftSize = 128;
        audio.analyser.smoothingTimeConstant = .72;
        audio.bins = new Uint8Array(audio.analyser.frequencyBinCount);
        audio.master.connect(audio.analyser);
        audio.analyser.connect(audio.context.destination);
      } catch { audio.context = null; return null; }
    }
    if (audio.context.state === "suspended") audio.context.resume().catch(() => {});
    return audio.context;
  }

  function playTone(frequency, duration = .045, volume = .018) {
    const context = ensureAudio();
    if (!context) return null;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = "square";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(volume, now + .005);
    gain.gain.setValueAtTime(volume, now + Math.max(.006, duration - .015));
    gain.gain.linearRampToValueAtTime(0, now + duration);
    oscillator.connect(gain); gain.connect(audio.master);
    oscillator.start(now); oscillator.stop(now + duration + .01);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    return { oscillator, gain };
  }

  function clickSound() { if (state.sound && state.powered && !state.ring.playing) playTone(1046, .025, .009); }

  function stopRingVoice() {
    if (!audio.ringVoice || !audio.context) return;
    const now = audio.context.currentTime;
    const { oscillator, gain } = audio.ringVoice;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(0, now);
    try { oscillator.stop(now); } catch { /* The note may have already finished. */ }
    audio.ringVoice = null;
  }

  function updateSoundUI() {
    $("#sound-toggle").setAttribute("aria-pressed", String(state.sound));
    $("#sound-toggle").setAttribute("aria-label", state.sound ? "Выключить звук" : "Включить звук");
    $("#sound-toggle use").setAttribute("href", state.sound ? "#i-sound" : "#i-muted");
    $("#sound-label").textContent = state.sound ? "Звук включён" : "Звук выключен";
  }

  function setPowered(powered) {
    if (!powered) { pauseSnake(); pauseRing(); multiTap.key = ""; }
    state.powered = powered;
    $("#lcd").classList.toggle("powered-off", !powered);
    $("#connection").classList.toggle("offline", !powered);
    $("#connection span").textContent = powered ? "НА СВЯЗИ" : "НЕ В СЕТИ";
    $("#phone-power").setAttribute("aria-label", powered ? "Выключить телефон" : "Включить телефон");
    screen.setAttribute("aria-label", powered ? `Экран Nokia 3310: ${$(".mode-tab.active").textContent}` : "Телефон выключен");
    renderPhone();
  }

  function wakePhone() { if (!state.powered) setPowered(true); }

  function switchMode(mode) {
    if (!modes.includes(mode) || mode === state.mode) return;
    pauseSnake(); pauseRing(); multiTap.key = "";
    state.mode = mode;
    $$(".mode-tab").forEach((tab) => {
      const active = tab.dataset.mode === mode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      $(`#panel-${tab.dataset.mode}`).hidden = !active;
    });
    const labels = { snake: "Начать или приостановить игру", sms: "Сохранить SMS", ring: "Включить или приостановить рингтон" };
    $('[data-phone="select"]').setAttribute("aria-label", labels[mode]);
    screen.setAttribute("aria-label", state.powered ? `Экран Nokia 3310: ${$(".mode-tab.active").textContent}` : "Телефон выключен");
    renderPhone();
    if (mode === "ring") renderVisualizer();
  }

  // Snake uses a two-turn input queue, including collision checks against the moving tail.
  function resetSnake(start = false) {
    clearInterval(state.snake.timer);
    Object.assign(state.snake, {
      body: [{ x: 10, y: 4 }, { x: 9, y: 4 }, { x: 8, y: 4 }, { x: 7, y: 4 }, { x: 7, y: 5 }, { x: 7, y: 6 }, { x: 6, y: 6 }, { x: 5, y: 6 }],
      direction: directions.right, queue: [], food: { x: 16, y: 4 }, score: 0,
      startingBest: state.snake.best, status: "ready", timer: null
    });
    if (start) startSnake();
    else { updateSnakeUI(); renderPhone(); }
  }

  function startSnake() {
    wakePhone();
    const snake = state.snake;
    snake.status = "running";
    clearInterval(snake.timer);
    snake.timer = setInterval(tickSnake, speeds[snake.difficulty]);
    updateSnakeUI(); renderPhone();
  }

  function pauseSnake() {
    const snake = state.snake;
    if (snake.status !== "running") return;
    snake.status = "paused";
    clearInterval(snake.timer); snake.timer = null;
    updateSnakeUI(); renderPhone();
  }

  function toggleSnake() {
    wakePhone();
    const status = state.snake.status;
    if (status === "running") pauseSnake();
    else if (status === "over" || status === "won") resetSnake(true);
    else startSnake();
  }

  function turnSnake(name) {
    if (state.mode !== "snake" || !directions[name]) return;
    wakePhone();
    const snake = state.snake;
    if (snake.status === "over" || snake.status === "won") resetSnake();
    if (snake.status !== "running") startSnake();
    const next = directions[name];
    const previous = snake.queue.length ? snake.queue[snake.queue.length - 1] : snake.direction;
    if (next.x === -previous.x && next.y === -previous.y) return;
    if (next.x === previous.x && next.y === previous.y) return;
    if (snake.queue.length < 2) snake.queue.push(next);
  }

  function placeFood() {
    const free = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!state.snake.body.some((part) => part.x === x && part.y === y)) free.push({ x, y });
    }
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  function endSnake(won = false) {
    const snake = state.snake;
    clearInterval(snake.timer); snake.timer = null;
    snake.status = won ? "won" : "over";
    if (state.sound) playTone(won ? 1046 : 196, .16, .025);
    updateSnakeUI(); renderPhone();
  }

  function tickSnake() {
    const snake = state.snake;
    if (snake.status !== "running" || !state.powered) return;
    if (snake.queue.length) snake.direction = snake.queue.shift();
    const head = { x: snake.body[0].x + snake.direction.x, y: snake.body[0].y + snake.direction.y };
    const eats = snake.food && head.x === snake.food.x && head.y === snake.food.y;
    const bodyToCheck = eats ? snake.body : snake.body.slice(0, -1);
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || bodyToCheck.some((part) => part.x === head.x && part.y === head.y)) {
      endSnake(); return;
    }
    snake.body.unshift(head);
    if (eats) {
      snake.score += 10;
      if (snake.score > snake.best) { snake.best = snake.score; writeStorage("best", snake.best); }
      if (state.sound) playTone(1397, .055, .013);
      snake.food = placeFood();
      if (!snake.food) { endSnake(true); return; }
      updateSnakeUI();
    } else snake.body.pop();
    renderPhone();
  }

  function updateSnakeUI() {
    const snake = state.snake;
    $("#score").textContent = String(snake.score).padStart(3, "0");
    $("#best-score").textContent = String(snake.best).padStart(3, "0");
    const titles = { ready: "Начать игру", running: "Поставить на паузу", paused: "Продолжить игру", over: "Ещё одну партию", won: "Сыграть снова" };
    $("#snake-action span").textContent = titles[snake.status];
    $("#snake-action use").setAttribute("href", snake.status === "running" ? "#i-pause" : "#i-play");
    const messages = {
      ready: "Твой следующий рекорд начинается здесь.", running: "Ещё один пиксель. Ты справишься.",
      paused: "Пауза. Рекорды могут немного подождать.",
      over: snake.score > snake.startingBest ? `Новый рекорд — ${snake.score}! Есть чем гордиться.` : `Счёт — ${snake.score}. Ещё одна попытка?`,
      won: "Весь экран твой. Это настоящая победа!"
    };
    $("#game-status").textContent = messages[snake.status];
    $("#game-status").classList.toggle("is-over", snake.status === "over");
    if (state.mode === "snake" && state.powered) screen.setAttribute("aria-label", `Змейка. Счёт ${snake.score}. ${messages[snake.status]}`);
  }

  function syncSMS(persist = true) {
    const sms = state.sms;
    if ($("#sms-message").value !== sms.text) $("#sms-message").value = sms.text;
    if ($("#sms-recipient").value !== sms.recipient) $("#sms-recipient").value = sms.recipient;
    const count = [...sms.text].length;
    $("#sms-count").textContent = `${count} / 160`;
    $("#sms-count").classList.toggle("full", count === 160);
    $("#sms-save").disabled = !sms.text.trim();
    if (persist) writeStorage("compose", { recipient: sms.recipient, text: sms.text });
    if (state.mode === "sms") renderPhone();
  }

  function typeSMS(key) {
    const sms = state.sms;
    if (key === "#") { sms.caps = !sms.caps; multiTap.key = ""; notify(sms.caps ? "Заглавные буквы" : "Строчные буквы"); return; }
    const letters = { "1": ".,!?1", "2": "абвг2", "3": "дежз3", "4": "ийкл4", "5": "мноп5", "6": "рсту6", "7": "фхцч7", "8": "шщъы8", "9": "ьэюя9", "0": " 0", "*": "*" };
    if (!letters[key]) return;
    const now = performance.now();
    const chars = [...sms.text];
    const cycling = key !== "*" && multiTap.key === key && now - multiTap.time < 900 && chars.length > 0;
    if (cycling) {
      multiTap.index = (multiTap.index + 1) % letters[key].length;
      chars.pop();
    } else {
      if (chars.length >= 160) { notify("Все 160 символов заняты. Краткость — талант."); return; }
      multiTap.index = 0;
      multiTap.uppercase = sms.caps || chars.length === 0;
    }
    const character = letters[key][multiTap.index];
    chars.push(multiTap.uppercase ? character.toUpperCase() : character);
    sms.text = chars.join("");
    multiTap.key = key; multiTap.time = now;
    syncSMS();
  }

  function saveSMS() {
    if (!state.sms.text.trim()) { notify("Сначала напиши пару слов."); return; }
    wakePhone(); multiTap.key = "";
    const sms = state.sms;
    sms.drafts = sms.drafts.filter((draft) => draft.text !== sms.text || draft.recipient !== sms.recipient);
    sms.drafts.unshift({ id: `${Date.now()}-${Math.floor(Math.random() * 100000)}`, recipient: sms.recipient, text: sms.text });
    sms.drafts = sms.drafts.slice(0, 8);
    const persisted = writeStorage("drafts", sms.drafts);
    renderDrafts();
    notify(persisted ? "SMS в черновиках. Самое важное сохранено." : "SMS сохранено на время этого сеанса.");
    if (state.sound) playTone(1318, .075, .015);
  }

  function renderDrafts() {
    const list = $("#draft-list");
    list.replaceChildren();
    $("#draft-count").textContent = state.sms.drafts.length;
    if (!state.sms.drafts.length) {
      const empty = document.createElement("p"); empty.className = "draft-empty";
      empty.textContent = "Здесь будут твои сообщения. Начни с простого «привет».";
      list.append(empty); return;
    }
    state.sms.drafts.forEach((draft) => {
      const row = document.createElement("div"); row.className = "draft-row";
      const load = document.createElement("button"); load.className = "draft-load";
      const recipient = document.createElement("strong"); recipient.textContent = draft.recipient || "Без адресата";
      const preview = document.createElement("span"); preview.textContent = draft.text;
      load.append(recipient, preview);
      load.addEventListener("click", () => {
        state.sms.recipient = draft.recipient; state.sms.text = draft.text;
        multiTap.key = ""; wakePhone(); syncSMS();
        $("#drafts").open = false; notify("Черновик открыт.");
      });
      const remove = document.createElement("button"); remove.className = "draft-delete";
      remove.setAttribute("aria-label", `Удалить черновик: ${draft.recipient || "Без адресата"}`);
      remove.textContent = "×";
      remove.addEventListener("click", () => {
        state.sms.drafts = state.sms.drafts.filter((item) => item.id !== draft.id);
        writeStorage("drafts", state.sms.drafts); renderDrafts(); notify("Черновик удалён.");
      });
      row.append(load, remove); list.append(row);
    });
  }

  // Nokia Tune, played as thirteen monophonic notes. No recording or external file is needed.
  const noteValues = [[76,.5],[74,.5],[66,1],[68,1],[73,.5],[71,.5],[62,1],[64,1],[71,.5],[69,.5],[61,1],[64,1],[69,2]];
  let tuneDuration = 0;
  const notes = noteValues.map(([midi, beats]) => {
    const note = { frequency: 440 * 2 ** ((midi - 69) / 12), start: tuneDuration, duration: beats * 60 / 108 };
    tuneDuration += note.duration; return note;
  });
  function formatTime(seconds) { return `0:${String(Math.floor(seconds)).padStart(2, "0")}`; }
  $("#ring-duration").textContent = formatTime(tuneDuration);

  function renderVisualizer() {
    visual.clearRect(0, 0, 640, 160);
    const ring = state.ring;
    const phase = ring.playing ? performance.now() / 180 : 0;
    if (audio.analyser) audio.analyser.getByteFrequencyData(audio.bins);
    for (let i = 0; i < 42; i++) {
      const envelope = Math.sin((i + 1) / 43 * Math.PI) * .75 + .25;
      const motion = Math.abs(Math.sin(i * 1.71 + phase) * Math.cos(i * .31 + phase * .4));
      const level = audio.bins && ring.playing ? audio.bins[Math.floor(i * audio.bins.length / 42)] / 255 : 0;
      const height = Math.floor((12 + (motion * 80 + level * 35) * envelope) / 6) * 6;
      visual.fillStyle = ring.playing ? (i / 42 < ring.offset / tuneDuration ? "#536d39" : "#8fa76a") : "#9aad7d";
      for (let y = 0; y < height; y += 6) visual.fillRect(8 + i * 15, 80 - height / 2 + y, 9, 4);
    }
  }

  function updateRingProgress() {
    const progress = Math.min(100, state.ring.offset / tuneDuration * 100);
    $("#ring-progress").style.width = `${progress}%`;
    $(".track-progress").setAttribute("aria-valuenow", String(Math.round(progress)));
    $("#ring-time").textContent = formatTime(state.ring.offset);
  }

  function updateRingUI() {
    const ring = state.ring;
    $("#ring-action .action-icon use").setAttribute("href", ring.playing ? "#i-pause" : "#i-play");
    $("#ring-action>span").textContent = ring.playing ? "Поставить на паузу" : ring.offset >= tuneDuration ? "Послушать ещё раз" : ring.offset > 0 ? "Продолжить мелодию" : "Слушать классику";
    if (state.mode === "ring" && state.powered) screen.setAttribute("aria-label", `Nokia Tune. ${ring.playing ? "Рингтон играет" : "Воспроизведение остановлено"}`);
    updateRingProgress();
  }

  function animateRing(now) {
    const ring = state.ring;
    if (!ring.playing) return;
    ring.offset = Math.max(0, (now - ring.startedAt) / 1000);
    if (ring.offset >= tuneDuration) {
      stopRingVoice(); ring.note = -1;
      if (ring.loop) {
        ring.offset %= tuneDuration; ring.startedAt = now - ring.offset * 1000;
      } else {
        ring.offset = tuneDuration; ring.playing = false; ring.frame = 0;
        updateRingUI(); renderVisualizer(); renderPhone(); return;
      }
    }
    const index = notes.findIndex((note) => ring.offset >= note.start && ring.offset < note.start + note.duration);
    if (index >= 0 && index !== ring.note) {
      stopRingVoice(); ring.note = index;
      const note = notes[index];
      const remaining = note.start + note.duration * .88 - ring.offset;
      if (remaining > .02) audio.ringVoice = playTone(note.frequency, remaining, ring.volume * .09);
    }
    updateRingProgress(); renderVisualizer();
    if (state.mode === "ring") renderPhone();
    ring.frame = requestAnimationFrame(animateRing);
  }

  function playRing() {
    wakePhone();
    const context = ensureAudio();
    if (!context && !audio.unavailableNotified) { notify("Звук недоступен в этом браузере. Визуализатор работает."); audio.unavailableNotified = true; }
    if (!state.sound) notify("Звук выключен. Его можно включить вверху.");
    const ring = state.ring;
    if (ring.offset >= tuneDuration) ring.offset = 0;
    ring.startedAt = performance.now() - ring.offset * 1000;
    ring.note = -1; ring.playing = true;
    cancelAnimationFrame(ring.frame);
    updateRingUI(); animateRing(performance.now());
  }

  function pauseRing() {
    const ring = state.ring;
    if (!ring.playing) return;
    ring.offset = Math.min(tuneDuration, Math.max(0, (performance.now() - ring.startedAt) / 1000));
    ring.playing = false; ring.note = -1;
    cancelAnimationFrame(ring.frame); ring.frame = 0; stopRingVoice();
    updateRingUI(); renderVisualizer(); renderPhone();
  }

  function toggleRing() { if (state.ring.playing) pauseRing(); else playRing(); }

  function resetRing(keepPlaying = true) {
    const wasPlaying = state.ring.playing;
    pauseRing(); state.ring.offset = 0; state.ring.note = -1;
    updateRingUI(); renderVisualizer(); renderPhone();
    if (wasPlaying && keepPlaying) playRing();
  }

  function setVolume(value) {
    state.ring.volume = Math.max(0, Math.min(100, value)) / 100;
    $("#ring-volume").value = Math.round(state.ring.volume * 100);
    $("#volume-value").textContent = `${Math.round(state.ring.volume * 100)}%`;
    if (state.ring.playing) { stopRingVoice(); state.ring.note = -1; }
  }

  function mainAction() {
    if (state.mode === "snake") toggleSnake();
    if (state.mode === "sms") saveSMS();
    if (state.mode === "ring") toggleRing();
  }

  function phoneKey(key) {
    if (!state.powered) { notify("Включи телефон маленькой кнопкой сверху."); return; }
    clickSound();
    if (state.mode === "sms") { typeSMS(key); return; }
    if (state.mode === "snake") {
      const movement = { "2": "up", "4": "left", "6": "right", "8": "down" };
      if (movement[key]) turnSnake(movement[key]);
      if (key === "5") toggleSnake();
    } else {
      if (key === "5") toggleRing();
      if (key === "0") resetRing(false);
      if (key === "2") setVolume(state.ring.volume * 100 + 10);
      if (key === "8") setVolume(state.ring.volume * 100 - 10);
    }
  }

  function phoneAction(action) {
    if (!state.powered) { setPowered(true); clickSound(); return; }
    clickSound();
    if (action === "select") { mainAction(); return; }
    if (action === "clear") {
      if (state.mode === "sms") { state.sms.text = [...state.sms.text].slice(0, -1).join(""); multiTap.key = ""; syncSMS(); }
      if (state.mode === "snake") { if (state.snake.status === "running") pauseSnake(); else resetSnake(); }
      if (state.mode === "ring") resetRing(false);
    } else if (state.mode === "snake") turnSnake(action);
    else switchMode(modes[(modes.indexOf(state.mode) + (action === "up" ? 2 : 1)) % 3]);
  }

  $$(".mode-tab").forEach((tab) => {
    tab.addEventListener("click", () => { clickSound(); switchMode(tab.dataset.mode); });
    tab.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault(); event.stopPropagation();
      const index = modes.indexOf(state.mode);
      const next = event.key === "Home" ? 0 : event.key === "End" ? 2 : (index + (event.key === "ArrowLeft" ? 2 : 1)) % 3;
      switchMode(modes[next]); $(`#tab-${modes[next]}`).focus();
    });
  });
  $("#snake-action").addEventListener("click", () => { clickSound(); toggleSnake(); });
  $("#snake-reset").addEventListener("click", () => { clickSound(); resetSnake(state.snake.status === "running"); });
  $$("[data-direction]").forEach((button) => button.addEventListener("click", () => turnSnake(button.dataset.direction)));
  $$("[data-difficulty]").forEach((button) => button.addEventListener("click", () => {
    state.snake.difficulty = button.dataset.difficulty;
    $$("[data-difficulty]").forEach((option) => {
      const selected = option === button; option.classList.toggle("selected", selected); option.setAttribute("aria-pressed", String(selected));
    });
    if (state.snake.status === "running") { clearInterval(state.snake.timer); state.snake.timer = setInterval(tickSnake, speeds[state.snake.difficulty]); }
    clickSound();
  }));
  $$("[data-key]").forEach((button) => button.addEventListener("click", () => phoneKey(button.dataset.key)));
  $$("[data-phone]").forEach((button) => button.addEventListener("click", () => phoneAction(button.dataset.phone)));
  $$(".color-swatch").forEach((button) => button.addEventListener("click", () => setColor(button.dataset.color)));

  function setColor(color) {
    state.color = color;
    $("#phone").dataset.color = color;
    $("#color-name").textContent = colorNames[color];
    $$(".color-swatch").forEach((button) => {
      const selected = button.dataset.color === color;
      button.classList.toggle("selected", selected); button.setAttribute("aria-pressed", String(selected));
    });
    writeStorage("color", color);
  }

  $("#phone-power").addEventListener("click", () => { setPowered(!state.powered); clickSound(); });
  $("#sound-toggle").addEventListener("click", () => {
    state.sound = !state.sound;
    const context = ensureAudio();
    if (context) audio.master.gain.setTargetAtTime(state.sound ? 1 : 0, context.currentTime, .015);
    updateSoundUI(); writeStorage("sound", state.sound);
    if (state.sound) clickSound();
  });
  $("#sms-message").addEventListener("input", (event) => {
    state.sms.text = [...event.target.value].slice(0, 160).join(""); multiTap.key = ""; syncSMS();
  });
  $("#sms-recipient").addEventListener("input", (event) => { state.sms.recipient = event.target.value.slice(0, 32); syncSMS(); });
  $("#sms-save").addEventListener("click", saveSMS);
  $("#ring-action").addEventListener("click", toggleRing);
  $("#ring-reset").addEventListener("click", () => resetRing());
  $("#ring-volume").addEventListener("input", (event) => setVolume(Number(event.target.value)));
  $("#ring-loop").addEventListener("click", () => {
    state.ring.loop = !state.ring.loop;
    $("#ring-loop").classList.toggle("selected", state.ring.loop);
    $("#ring-loop").setAttribute("aria-pressed", String(state.ring.loop));
  });

  const help = $("#help-dialog");
  $("#help-button").addEventListener("click", () => { pauseSnake(); pauseRing(); help.showModal(); });
  $("#help-close").addEventListener("click", () => help.close());
  help.addEventListener("click", (event) => {
    if (event.target !== help) return;
    const rect = help.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) help.close();
  });
  $(".brand").addEventListener("click", (event) => { event.preventDefault(); switchMode("snake"); window.scrollTo({ top: 0, behavior: "auto" }); });

  document.addEventListener("keydown", (event) => {
    if (help.open || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable='true']")) return;
    const arrow = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" }[event.key];
    if (arrow && state.mode === "snake") { event.preventDefault(); turnSnake(arrow); return; }
    if (event.code === "Space" && state.mode !== "sms") {
      // Preserve the native Space-key action of focused buttons and links.
      if (event.target instanceof Element && event.target.closest("button, a, summary")) return;
      event.preventDefault(); if (!event.repeat) mainAction(); return;
    }
    if (/^[0-9*#]$/.test(event.key)) {
      event.preventDefault();
      if (event.repeat) return;
      phoneKey(event.key);
      const key = $(`[data-key="${event.key}"]`);
      if (key) { key.classList.add("key-pressed"); setTimeout(() => key.classList.remove("key-pressed"), 110); }
    }
    if (event.key === "Escape") { pauseSnake(); pauseRing(); }
  });
  document.addEventListener("visibilitychange", () => { if (document.hidden) { pauseSnake(); pauseRing(); } });
  window.addEventListener("pagehide", () => { pauseSnake(); pauseRing(); });

  setColor(state.color);
  updateSoundUI();
  syncSMS(false);
  renderDrafts();
  resetSnake();
  renderVisualizer();
})();
