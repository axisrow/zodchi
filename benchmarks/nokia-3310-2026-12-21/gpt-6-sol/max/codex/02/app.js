(() => {
  "use strict";

  const canvas = document.querySelector("#screen");
  const ctx = canvas.getContext("2d");
  const $ = (selector) => document.querySelector(selector);
  const modeButtons = [...document.querySelectorAll("[data-mode]")];
  const panelNames = ["home", "menu", "snake", "sms", "ringtone"];
  const modeInfo = {
    home: { number: "00 / 03", icon: "⌁", title: "На связи", description: "Выберите режим слева или откройте меню кнопкой на телефоне. Всё работает прямо здесь." },
    menu: { number: "00 / 03", icon: "≡", title: "Меню", description: "Три повода задержаться у экрана. Выберите пункт кнопками телефона или клавиатурой." },
    snake: { number: "01 / 03", icon: "▦", title: "Змейка", description: "Собирайте точки, растите и берегитесь стен и собственного хвоста." },
    sms: { number: "02 / 03", icon: "✉", title: "Сообщения", description: "Наберите послание. Черновик сохранится в этом браузере, как маленькая капсула времени." },
    ringtone: { number: "03 / 03", icon: "♫", title: "Рингтон", description: "Знакомая мелодия в её цифровом звучании. Нажмите воспроизведение — экран оживёт." }
  };
  const menuItems = ["ЗМЕЙКА", "СООБЩЕНИЯ", "РИНГТОН"];
  const modes = ["snake", "sms", "ringtone"];
  const color = { bg: "#b9cb9c", pale: "#c5d4ac", ink: "#253a2d", mid: "#587150", faint: "#8da47b" };
  const W = canvas.width;
  const H = canvas.height;
  ctx.imageSmoothingEnabled = false;

  function readLocal(key, fallback = "") {
    try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
  }
  function writeLocal(key, value) {
    try { localStorage.setItem(key, value); } catch { /* The app remains usable when storage is disabled. */ }
  }

  const state = {
    mode: "home",
    menuIndex: 0,
    snake: {
      body: [{ x: 7, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 4 }],
      dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 }, food: { x: 16, y: 4 },
      score: 0, best: Math.max(0, Number(readLocal("nokia3310-snake-best", "0")) || 0),
      status: "ready", lastStep: 0
    },
    sms: { text: readLocal("nokia3310-sms-draft").slice(0, 160), language: "RU", lastKey: "", lastTime: 0, lastIndex: 0 },
    ring: { playing: false, context: null, nodes: [], startMs: 0, token: 0 }
  };

  const letters = {
    RU: { "1": ".,?!1", "2": "АБВГ2", "3": "ДЕЖЗ3", "4": "ИЙКЛ4", "5": "МНОП5", "6": "РСТУ6", "7": "ФХЦЧ7", "8": "ШЩЪЫ8", "9": "ЬЭЮЯ9" },
    EN: { "1": ".,?!1", "2": "ABC2", "3": "DEF3", "4": "GHI4", "5": "JKL5", "6": "MNO6", "7": "PQRS7", "8": "TUV8", "9": "WXYZ9" }
  };
  const tune = [
    ["E5", 659.25, .26], ["D5", 587.33, .24], ["F#4", 369.99, .42], ["G#4", 415.30, .42],
    ["C#5", 554.37, .25], ["B4", 493.88, .24], ["D4", 293.66, .42], ["E4", 329.63, .42],
    ["B4", 493.88, .24], ["A4", 440.00, .24], ["C#4", 277.18, .42], ["E4", 329.63, .42], ["A4", 440.00, .65]
  ];
  let tuneOffset = 0;
  const tuneTimeline = tune.map(([name, frequency, duration]) => {
    const note = { name, frequency, duration, start: tuneOffset, end: tuneOffset + duration };
    tuneOffset += duration + .055;
    return note;
  });
  const tuneLength = tuneOffset + .2;

  function announce(message) { $("#live-status").textContent = message; }
  function updateGuide() {
    const info = modeInfo[state.mode];
    $("#guide-count").textContent = info.number;
    $("#guide-icon").textContent = info.icon;
    $("#guide-title").textContent = info.title;
    $("#guide-description").textContent = info.description;
    for (const name of panelNames) $("#panel-" + name).hidden = name !== state.mode;
    for (const button of modeButtons) button.setAttribute("aria-pressed", String(button.dataset.mode === state.mode));
    canvas.setAttribute("aria-label", `Экран Nokia 3310: ${info.title}`);
    updateSnakePanel();
    updateSmsPanel();
    updateRingPanel();
  }
  function setMode(mode) {
    if (!modeInfo[mode]) return;
    if (state.mode === "ringtone" && mode !== "ringtone") stopRingtone();
    if (state.mode === "snake" && mode !== "snake" && state.snake.status === "playing") state.snake.status = "paused";
    state.mode = mode;
    updateGuide();
    announce(`Режим: ${modeInfo[mode].title}`);
    drawScreen(performance.now());
  }
  function goBack() { setMode(state.mode === "home" || state.mode === "menu" ? "home" : "menu"); }

  function resetSnake() {
    Object.assign(state.snake, {
      body: [{ x: 7, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 4 }],
      dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 }, food: { x: 16, y: 4 },
      score: 0, status: "ready", lastStep: 0
    });
    updateSnakePanel();
  }
  function updateSnakePanel() {
    const snake = state.snake;
    $("#snake-score").textContent = String(snake.score).padStart(3, "0");
    $("#snake-best").textContent = String(snake.best).padStart(3, "0");
    $("#snake-action").innerHTML = snake.status === "playing" ? "Пауза <span>Ⅱ</span>" : snake.status === "paused" ? "Продолжить <span>↗</span>" : snake.status === "over" ? "Ещё раз <span>↗</span>" : "Начать игру <span>↗</span>";
  }
  function toggleSnake() {
    const snake = state.snake;
    if (snake.status === "over") resetSnake();
    if (snake.status === "playing") {
      snake.status = "paused";
      announce("Змейка на паузе");
    } else {
      snake.status = "playing";
      snake.lastStep = performance.now();
      announce("Игра началась");
    }
    updateSnakePanel();
  }
  function turnSnake(x, y) {
    const snake = state.snake;
    if (snake.status === "ready") toggleSnake();
    if (snake.status !== "playing") return;
    if (x === -snake.dir.x && y === -snake.dir.y) return;
    snake.nextDir = { x, y };
  }
  function placeFood() {
    const snake = state.snake;
    const empty = [];
    for (let y = 0; y < 9; y++) for (let x = 0; x < 22; x++) {
      if (!snake.body.some((segment) => segment.x === x && segment.y === y)) empty.push({ x, y });
    }
    snake.food = empty.length ? empty[Math.floor(Math.random() * empty.length)] : null;
    if (!empty.length) {
      snake.status = "over";
      announce("Поле заполнено! Вы победили.");
    }
  }
  function stepSnake() {
    const snake = state.snake;
    snake.dir = snake.nextDir;
    const head = { x: snake.body[0].x + snake.dir.x, y: snake.body[0].y + snake.dir.y };
    const eating = snake.food && head.x === snake.food.x && head.y === snake.food.y;
    const occupied = eating ? snake.body : snake.body.slice(0, -1);
    if (head.x < 0 || head.x >= 22 || head.y < 0 || head.y >= 9 || occupied.some((part) => part.x === head.x && part.y === head.y)) {
      snake.status = "over";
      updateSnakePanel();
      announce(`Игра окончена. Счёт: ${snake.score}`);
      return;
    }
    snake.body.unshift(head);
    if (eating) {
      snake.score += 10;
      if (snake.score > snake.best) {
        snake.best = snake.score;
        writeLocal("nokia3310-snake-best", String(snake.best));
      }
      placeFood();
      updateSnakePanel();
    } else snake.body.pop();
  }

  function updateSmsPanel() {
    const input = $("#sms-input");
    if (input.value !== state.sms.text) input.value = state.sms.text;
    $("#sms-count").textContent = `${state.sms.text.length} / 160`;
  }
  function setSmsText(text, resetMultiTap = true) {
    state.sms.text = text.slice(0, 160);
    if (resetMultiTap) state.sms.lastKey = "";
    writeLocal("nokia3310-sms-draft", state.sms.text);
    updateSmsPanel();
  }
  function appendSms(text) {
    if (state.sms.text.length >= 160) { announce("Достигнут предел в 160 символов"); return; }
    setSmsText(state.sms.text + text);
  }
  function backspaceSms() { setSmsText(state.sms.text.slice(0, -1)); }
  function tapSms(key) {
    if (key === "#") {
      state.sms.language = state.sms.language === "RU" ? "EN" : "RU";
      state.sms.lastKey = "";
      announce(`Язык ввода: ${state.sms.language}`);
      return;
    }
    if (key === "0") { appendSms(" "); return; }
    if (key === "*") { appendSms("."); return; }
    const options = letters[state.sms.language][key];
    if (!options) return;
    const now = performance.now();
    if (state.sms.lastKey === key && now - state.sms.lastTime < 950 && state.sms.text.length) {
      state.sms.lastIndex = (state.sms.lastIndex + 1) % options.length;
      setSmsText(state.sms.text.slice(0, -1) + options[state.sms.lastIndex], false);
    } else {
      if (state.sms.text.length >= 160) { announce("Достигнут предел в 160 символов"); return; }
      state.sms.lastIndex = 0;
      setSmsText(state.sms.text + options[0], false);
    }
    state.sms.lastKey = key;
    state.sms.lastTime = now;
  }
  function saveSms() {
    writeLocal("nokia3310-sms-draft", state.sms.text);
    state.sms.lastKey = "";
    announce(state.sms.text ? "Черновик SMS сохранён в браузере" : "Пустой черновик сохранён");
  }

  function updateRingPanel() {
    $("#ring-action").innerHTML = state.ring.playing ? "Остановить <span>■</span>" : "Воспроизвести <span>▶</span>";
  }
  async function startRingtone() {
    const ring = state.ring;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) { announce("Этот браузер не поддерживает воспроизведение звука"); return; }
    const token = ++ring.token;
    try {
      ring.context ||= new AudioContextClass();
      await ring.context.resume();
      if (token !== ring.token || state.mode !== "ringtone") return;
      const start = ring.context.currentTime + .04;
      ring.nodes = tuneTimeline.map((note) => {
        const oscillator = ring.context.createOscillator();
        const gain = ring.context.createGain();
        oscillator.type = "square";
        oscillator.frequency.setValueAtTime(note.frequency, start + note.start);
        gain.gain.setValueAtTime(0, start + note.start);
        gain.gain.linearRampToValueAtTime(.022, start + note.start + .009);
        gain.gain.setValueAtTime(.022, start + note.end - .025);
        gain.gain.linearRampToValueAtTime(0, start + note.end);
        oscillator.connect(gain).connect(ring.context.destination);
        oscillator.start(start + note.start);
        oscillator.stop(start + note.end + .01);
        return oscillator;
      });
      ring.startMs = performance.now() + 40;
      ring.playing = true;
      updateRingPanel();
      announce("Воспроизводится Nokia Tune");
    } catch {
      ring.playing = false;
      updateRingPanel();
      announce("Не удалось воспроизвести звук в этом браузере");
    }
  }
  function stopRingtone(finished = false) {
    const ring = state.ring;
    ring.token++;
    for (const node of ring.nodes) { try { node.stop(); } catch { /* The note has already ended. */ } }
    ring.nodes = [];
    ring.playing = false;
    $("#ring-progress").style.width = finished ? "100%" : "0%";
    updateRingPanel();
    if (state.mode === "ringtone") announce(finished ? "Мелодия завершилась" : "Мелодия остановлена");
  }
  function toggleRingtone() { state.ring.playing ? stopRingtone() : startRingtone(); }

  function handlePhoneKey(key) {
    if (key === "end") { setMode("home"); return; }
    const mode = state.mode;
    if (mode === "home") {
      if (["soft-left", "select", "call", "up", "down"].includes(key)) setMode("menu");
      else if (key === "soft-right") setMode("sms");
      else if (/^[123]$/.test(key)) setMode(modes[Number(key) - 1]);
    } else if (mode === "menu") {
      if (key === "up" || key === "2") state.menuIndex = (state.menuIndex + 2) % 3;
      else if (key === "down" || key === "8") state.menuIndex = (state.menuIndex + 1) % 3;
      else if (["soft-left", "select", "call"].includes(key)) setMode(modes[state.menuIndex]);
      else if (key === "soft-right") setMode("home");
      else if (/^[123]$/.test(key)) setMode(modes[Number(key) - 1]);
    } else if (mode === "snake") {
      if (["soft-left", "select", "call", "5"].includes(key)) toggleSnake();
      else if (key === "soft-right") goBack();
      else if (key === "up" || key === "2") turnSnake(0, -1);
      else if (key === "down" || key === "8") turnSnake(0, 1);
      else if (key === "left" || key === "4") turnSnake(-1, 0);
      else if (key === "right" || key === "6") turnSnake(1, 0);
    } else if (mode === "sms") {
      if (["soft-left", "select", "call"].includes(key)) saveSms();
      else if (key === "soft-right") backspaceSms();
      else tapSms(key);
    } else if (mode === "ringtone") {
      if (["soft-left", "select", "call", "5"].includes(key)) toggleRingtone();
      else if (key === "soft-right") goBack();
    }
    drawScreen(performance.now());
  }

  function rectangle(x, y, width, height, fill = color.ink) { ctx.fillStyle = fill; ctx.fillRect(x, y, width, height); }
  function text(value, x, y, size = 8, align = "left", fill = color.ink, weight = "bold") {
    ctx.fillStyle = fill;
    ctx.font = `${weight} ${size}px "Courier New", monospace`;
    ctx.textAlign = align;
    ctx.textBaseline = "top";
    ctx.fillText(value, x, y);
  }
  function screenBase() {
    rectangle(0, 0, W, H, color.bg);
    for (let y = 2; y < H; y += 6) for (let x = (y % 12) / 2; x < W; x += 8) rectangle(x, y, 1, 1, "#b1c294");
    for (let i = 0; i < 4; i++) rectangle(4 + i * 3, 10 - i * 2, 2, 2 + i * 2);
    rectangle(129, 3, 12, 7);
    rectangle(141, 5, 2, 3);
    rectangle(131, 5, 8, 3, color.bg);
    const now = new Date();
    text(`${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`, 72, 2, 8, "center");
    rectangle(0, 13, W, 1, color.mid);
  }
  function footer(left, right) {
    rectangle(0, 82, W, 1, color.mid);
    text(left, 4, 86, 8);
    text(right, 140, 86, 8, "right");
  }
  function drawHome() {
    text("NOKIA", 72, 30, 21, "center", color.ink, "900");
    rectangle(41, 54, 62, 1, color.mid);
    text("3310", 72, 59, 12, "center");
    text("НА СВЯЗИ", 72, 73, 7, "center", color.mid);
    footer("МЕНЮ", "SMS");
  }
  function drawMenu() {
    text("МЕНЮ", 72, 17, 10, "center");
    menuItems.forEach((item, index) => {
      const y = 30 + index * 17;
      if (state.menuIndex === index) {
        rectangle(5, y - 2, 134, 15);
        text(`${index + 1}. ${item}`, 11, y + 1, 9, "left", color.bg);
        text("›", 133, y - 1, 13, "right", color.bg);
      } else text(`${index + 1}. ${item}`, 11, y + 1, 9);
    });
    footer("ВЫБРАТЬ", "НАЗАД");
  }
  function drawSnake() {
    const snake = state.snake;
    text("ЗМЕЙКА", 4, 16, 8);
    text(String(snake.score).padStart(3, "0"), 140, 16, 8, "right");
    rectangle(4, 25, 136, 56, color.ink);
    rectangle(5, 26, 134, 54, color.pale);
    for (let y = 0; y < 9; y++) for (let x = 0; x < 22; x++) {
      if ((x + y) % 2 === 0) rectangle(6 + x * 6 + 2, 26 + y * 6 + 2, 1, 1, "#b9c9a0");
    }
    if (snake.food) {
      const fx = 6 + snake.food.x * 6;
      const fy = 26 + snake.food.y * 6;
      rectangle(fx + 2, fy, 2, 6);
      rectangle(fx, fy + 2, 6, 2);
    }
    snake.body.forEach((part, index) => {
      const x = 6 + part.x * 6;
      const y = 26 + part.y * 6;
      rectangle(x, y, 6, 6);
      if (index === 0) rectangle(x + 2, y + 2, 2, 2, color.pale);
      else rectangle(x + 2, y + 2, 1, 1, color.mid);
    });
    const overlay = { ready: ["ЗМЕЙКА", "НАЖМИТЕ 5"], paused: ["ПАУЗА", "НАЖМИТЕ 5"], over: ["ИГРА ОКОНЧЕНА", "ЕЩЁ РАЗ: 5"] }[snake.status];
    if (overlay) {
      rectangle(20, 40, 104, 27, color.ink);
      rectangle(22, 42, 100, 23, color.bg);
      text(overlay[0], 72, 44, 9, "center");
      text(overlay[1], 72, 55, 7, "center", color.mid);
    }
    footer(snake.status === "playing" ? "ПАУЗА" : "ИГРАТЬ", "НАЗАД");
  }
  function wrapSms(message) {
    ctx.font = 'bold 8px "Courier New", monospace';
    const lines = [""];
    for (const char of message) {
      if (char === "\n") { lines.push(""); continue; }
      const last = lines.length - 1;
      if (ctx.measureText(lines[last] + char).width > 130) lines.push(char);
      else lines[last] += char;
    }
    return lines.slice(-5);
  }
  function drawSms() {
    text("НОВОЕ SMS", 4, 17, 8);
    text(`${state.sms.language} ${state.sms.text.length}/160`, 140, 17, 7, "right", color.mid);
    rectangle(4, 27, 136, 1, color.mid);
    if (!state.sms.text) {
      text("НАПИШИТЕ СООБЩЕНИЕ...", 6, 34, 7, "left", color.mid);
      text("✳ КНОПКИ ИЛИ КЛАВИАТУРА", 6, 48, 7, "left", color.mid);
    } else wrapSms(state.sms.text).forEach((line, index) => text(line, 6, 32 + index * 9, 8));
    footer("СОХР.", "УДАЛ.");
  }
  function drawRingtone(now) {
    const ring = state.ring;
    const elapsed = ring.playing ? Math.max(0, (now - ring.startMs) / 1000) : 0;
    const current = tuneTimeline.find((note) => elapsed >= note.start && elapsed < note.end);
    text("NOKIA TUNE", 72, 17, 10, "center");
    text(ring.playing ? `♪ ${current?.name || "..."}` : "GRAN VALS / 1902", 72, 29, 7, "center", color.mid);
    for (let i = 0; i < 17; i++) {
      const wave = ring.playing ? Math.abs(Math.sin(now / 116 + i * .72) * Math.cos(now / 253 - i * .39)) : Math.abs(Math.sin(i * 1.31));
      const height = ring.playing ? 6 + Math.round(wave * (current ? 30 : 14)) : 5 + Math.round(wave * 13);
      rectangle(5 + i * 8, 73 - height, 5, height, i % 4 === 0 ? color.mid : color.ink);
    }
    rectangle(5, 77, 134, 2, color.faint);
    if (ring.playing) rectangle(5, 77, Math.max(1, Math.min(134, elapsed / tuneLength * 134)), 2, color.ink);
    footer(ring.playing ? "СТОП" : "ИГРАТЬ", "НАЗАД");
  }
  function drawScreen(now) {
    screenBase();
    if (state.mode === "home") drawHome();
    else if (state.mode === "menu") drawMenu();
    else if (state.mode === "snake") drawSnake();
    else if (state.mode === "sms") drawSms();
    else drawRingtone(now);
  }

  document.addEventListener("click", (event) => {
    const modeButton = event.target.closest("[data-mode]");
    if (modeButton) { setMode(modeButton.dataset.mode); return; }
    const homeButton = event.target.closest("[data-open=home]");
    if (homeButton) { setMode("home"); return; }
    const phoneButton = event.target.closest("[data-key]");
    if (phoneButton) handlePhoneKey(phoneButton.dataset.key);
  });
  $("#snake-action").addEventListener("click", toggleSnake);
  $("#sms-input").addEventListener("input", (event) => setSmsText(event.target.value));
  $("#sms-save").addEventListener("click", saveSms);
  $("#sms-clear").addEventListener("click", () => { setSmsText(""); announce("Черновик очищен"); });
  $("#ring-action").addEventListener("click", toggleRingtone);
  document.addEventListener("keydown", (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target === $("#sms-input")) {
      if (event.key === "Escape") { event.preventDefault(); event.target.blur(); goBack(); }
      return;
    }
    if (event.key === "Escape") { event.preventDefault(); goBack(); return; }
    if (state.mode === "sms" && event.key === "Backspace") { event.preventDefault(); backspaceSms(); return; }
    if (state.mode === "sms" && event.key.length === 1 && /[\p{L}\p{N} .,!?;:'"()-]/u.test(event.key)) {
      event.preventDefault(); appendSms(event.key); return;
    }
    if (event.target.closest("button") && (event.key === "Enter" || event.key === " ")) return;
    const mapped = {
      ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
      Enter: "select", " ": "select", Backspace: "soft-right", "#": "#", "*": "*"
    }[event.key] || (/^[0-9]$/.test(event.key) ? event.key : "");
    if (mapped) { event.preventDefault(); handlePhoneKey(mapped); }
  });

  function frame(now) {
    const snake = state.snake;
    if (state.mode === "snake" && snake.status === "playing" && now - snake.lastStep >= Math.max(88, 175 - snake.score * .7)) {
      stepSnake();
      snake.lastStep = now;
    }
    if (state.ring.playing) {
      const elapsed = (now - state.ring.startMs) / 1000;
      $("#ring-progress").style.width = `${Math.max(0, Math.min(100, elapsed / tuneLength * 100))}%`;
      if (elapsed >= tuneLength) stopRingtone(true);
    }
    drawScreen(now);
    requestAnimationFrame(frame);
  }

  updateGuide();
  requestAnimationFrame(frame);
})();
