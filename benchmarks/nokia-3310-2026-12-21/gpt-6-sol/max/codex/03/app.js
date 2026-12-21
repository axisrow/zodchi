(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const screenBody = $("#screen-body");
  const screenToast = $("#screen-toast");
  const leftLabel = $("#left-label");
  const rightLabel = $("#right-label");
  const featureButtons = [...document.querySelectorAll(".feature")];
  const modes = ["snake", "sms", "ringtone"];

  function readBestScore() {
    try { return Math.max(0, Number(localStorage.getItem("recall3310-best")) || 0); }
    catch { return 0; }
  }
  function saveBestScore(value) {
    try { localStorage.setItem("recall3310-best", String(value)); }
    catch { /* The game still works when storage is disabled. */ }
  }

  const snake = {
    cells: [], direction: "right", pending: "right", turned: false,
    food: { x: 20, y: 8 }, score: 0, best: readBestScore(),
    status: "ready", timer: 0
  };
  const grid = { columns: 30, rows: 16, cell: 8 };
  const vectors = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
  const opposite = { up: "down", right: "left", down: "up", left: "right" };

  const sms = { to: "", draft: "", language: "RU", focus: "message", outbox: [], lastTap: null };
  const letters = {
    RU: { "1": ".,?!", "2": "АБВГ", "3": "ДЕЁЖЗ", "4": "ИЙКЛ", "5": "МНОП", "6": "РСТУ", "7": "ФХЦЧ", "8": "ШЩЪЫ", "9": "ЬЭЮЯ" },
    EN: { "1": ".,?!", "2": "ABC", "3": "DEF", "4": "GHI", "5": "JKL", "6": "MNO", "7": "PQRS", "8": "TUV", "9": "WXYZ" }
  };

  const tune = [
    ["E5", 659.25, 180], ["D5", 587.33, 180], ["F#4", 369.99, 360], ["G#4", 415.30, 360],
    ["C#5", 554.37, 180], ["B4", 493.88, 180], ["D4", 293.66, 360], ["E4", 329.63, 360],
    ["B4", 493.88, 180], ["A4", 440.00, 180], ["C#4", 277.18, 360], ["E4", 329.63, 360],
    ["A4", 440.00, 520]
  ];
  const ring = { context: null, oscillator: null, gain: null, timer: 0, frame: 0, playing: false, starting: false, index: 0, note: "—", volume: 60 };

  let mode = "snake";
  let menuOpen = false;
  let menuIndex = 0;
  let toastTimer = 0;

  function showToast(message) {
    clearTimeout(toastTimer);
    screenToast.textContent = message;
    screenToast.classList.add("visible");
    toastTimer = setTimeout(() => screenToast.classList.remove("visible"), 1700);
  }

  function updateClock() {
    $(".lcd-clock").textContent = new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
  }

  function resetSnake() {
    clearTimeout(snake.timer);
    snake.cells = [{ x: 8, y: 8 }, { x: 7, y: 8 }, { x: 6, y: 8 }, { x: 5, y: 8 }];
    snake.direction = "right";
    snake.pending = "right";
    snake.turned = false;
    snake.food = { x: 20, y: 8 };
    snake.score = 0;
    snake.status = "ready";
  }

  function chooseFood() {
    const available = [];
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.columns; x++) {
        if (!snake.cells.some((part) => part.x === x && part.y === y)) available.push({ x, y });
      }
    }
    return available.length ? available[Math.floor(Math.random() * available.length)] : null;
  }

  function drawSnake() {
    const canvas = $("#snake-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#b3c998";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(46,70,49,.16)";
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.columns; x++) ctx.fillRect(x * 8 + 4, y * 8 + 4, 1, 1);
    }
    if (snake.food) {
      ctx.fillStyle = "#253e2c";
      ctx.fillRect(snake.food.x * 8 + 1, snake.food.y * 8 + 1, 6, 6);
      ctx.fillStyle = "#d8e8b6";
      ctx.fillRect(snake.food.x * 8 + 2, snake.food.y * 8 + 2, 2, 2);
    }
    snake.cells.forEach((part, index) => {
      const x = part.x * 8;
      const y = part.y * 8;
      ctx.fillStyle = index === 0 ? "#1c3629" : "#31503a";
      ctx.fillRect(x, y, 8, 8);
      ctx.fillStyle = index === 0 ? "#718e65" : "#6e8d60";
      ctx.fillRect(x + 1, y + 1, 6, 2);
      if (index === 0) {
        ctx.fillStyle = "#d2e3b1";
        if (snake.direction === "up" || snake.direction === "down") {
          ctx.fillRect(x + 2, y + 4, 1, 1);
          ctx.fillRect(x + 5, y + 4, 1, 1);
        } else {
          ctx.fillRect(x + 4, y + 2, 1, 1);
          ctx.fillRect(x + 4, y + 5, 1, 1);
        }
      }
    });
  }

  function updateSnakeScreen() {
    const score = $("#snake-score");
    const overlay = $("#game-overlay");
    if (score) score.textContent = String(snake.score).padStart(3, "0");
    if (overlay) {
      const words = {
        ready: "ЗМЕЙКА II\n5 — НАЧАТЬ",
        paused: "ПАУЗА\n5 — ПРОДОЛЖИТЬ",
        gameover: "ИГРА ОКОНЧЕНА\n5 — ЕЩЁ РАЗ",
        won: "ПОБЕДА!\n5 — ЕЩЁ РАЗ"
      };
      overlay.classList.toggle("hidden", snake.status === "running");
      overlay.firstElementChild.textContent = words[snake.status] || "";
    }
    rightLabel.textContent = snake.status === "running" ? "Пауза" : ["gameover", "won"].includes(snake.status) ? "Снова" : "Играть";
    $("#soft-right").setAttribute("aria-label", rightLabel.textContent);
    drawSnake();
    if (mode === "snake") updateStat();
  }

  function scheduleSnake() {
    clearTimeout(snake.timer);
    if (snake.status === "running") snake.timer = setTimeout(stepSnake, Math.max(88, 178 - snake.score * 4));
  }

  function stepSnake() {
    if (snake.status !== "running" || menuOpen || mode !== "snake") return;
    snake.direction = snake.pending;
    snake.turned = false;
    const [dx, dy] = vectors[snake.direction];
    const head = { x: snake.cells[0].x + dx, y: snake.cells[0].y + dy };
    const eating = snake.food && head.x === snake.food.x && head.y === snake.food.y;
    const body = eating ? snake.cells : snake.cells.slice(0, -1);
    const wall = head.x < 0 || head.x >= grid.columns || head.y < 0 || head.y >= grid.rows;
    const self = body.some((part) => part.x === head.x && part.y === head.y);
    if (wall || self) {
      snake.status = "gameover";
      updateSnakeScreen();
      return;
    }
    snake.cells.unshift(head);
    if (eating) {
      snake.score += 10;
      if (snake.score > snake.best) {
        snake.best = snake.score;
        saveBestScore(snake.best);
      }
      snake.food = chooseFood();
      if (!snake.food) snake.status = "won";
    } else snake.cells.pop();
    updateSnakeScreen();
    scheduleSnake();
  }

  function toggleSnake() {
    if (["gameover", "won"].includes(snake.status)) resetSnake();
    if (snake.status === "running") {
      snake.status = "paused";
      clearTimeout(snake.timer);
    } else {
      snake.status = "running";
      scheduleSnake();
    }
    updateSnakeScreen();
  }

  function queueSnakeDirection(direction) {
    if (direction === opposite[snake.direction] || snake.turned) return;
    snake.pending = direction;
    snake.turned = true;
    if (snake.status === "ready") {
      snake.status = "running";
      updateSnakeScreen();
      scheduleSnake();
    }
  }

  function renderSnake() {
    screenBody.innerHTML = `<div class="snake-screen">
      <div class="snake-hud"><span>ЗМЕЙКА II</span><strong>СЧЁТ <span id="snake-score">000</span></strong></div>
      <div class="game-frame" id="game-frame"><canvas id="snake-canvas" width="240" height="128" aria-label="Игровое поле Змейки"></canvas><div class="game-overlay" id="game-overlay"><span></span></div></div>
    </div>`;
    const frame = $("#game-frame");
    let startPoint = null;
    frame.addEventListener("pointerdown", (event) => { startPoint = { x: event.clientX, y: event.clientY }; });
    frame.addEventListener("pointerup", (event) => {
      if (!startPoint) return;
      const dx = event.clientX - startPoint.x;
      const dy = event.clientY - startPoint.y;
      startPoint = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) {
        if (snake.status !== "running") toggleSnake();
      } else queueSnakeDirection(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    });
    updateSnakeScreen();
  }

  function updateSmsCounter() {
    const counter = $("#sms-counter");
    const language = $("#sms-language");
    if (counter) counter.textContent = `${sms.draft.length}/140`;
    if (language) language.textContent = sms.language;
  }

  function renderSms() {
    screenBody.innerHTML = `<div class="sms-screen">
      <div class="sms-heading"><strong>НОВОЕ SMS</strong><span><span id="sms-language">RU</span> · <span id="sms-counter">0/140</span></span></div>
      <div class="recipient-row"><label for="sms-to">КОМУ:</label><input id="sms-to" type="text" inputmode="tel" autocomplete="off" maxlength="18" placeholder="номер или имя"></div>
      <textarea class="sms-textarea" id="sms-text" maxlength="140" spellcheck="false" placeholder="Ваше сообщение..."></textarea>
    </div>`;
    const to = $("#sms-to");
    const text = $("#sms-text");
    to.value = sms.to;
    text.value = sms.draft;
    to.addEventListener("focus", () => { sms.focus = "to"; sms.lastTap = null; });
    text.addEventListener("focus", () => { sms.focus = "message"; });
    to.addEventListener("input", () => { sms.to = to.value; sms.lastTap = null; });
    text.addEventListener("input", () => { sms.draft = text.value; sms.lastTap = null; updateSmsCounter(); });
    updateSmsCounter();
  }

  function insertText(field, value) {
    const start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    if (field.id === "sms-text" && field.value.length - (end - start) + value.length > 140) {
      showToast("ЛИМИТ 140 СИМВОЛОВ");
      return null;
    }
    field.value = field.value.slice(0, start) + value + field.value.slice(end);
    field.focus();
    field.setSelectionRange(start + value.length, start + value.length);
    if (field.id === "sms-text") sms.draft = field.value;
    else sms.to = field.value;
    updateSmsCounter();
    return start;
  }

  function eraseText(field) {
    let start = field.selectionStart ?? field.value.length;
    const end = field.selectionEnd ?? start;
    if (start === end && start > 0) start--;
    if (start === end) return;
    field.value = field.value.slice(0, start) + field.value.slice(end);
    field.focus();
    field.setSelectionRange(start, start);
    if (field.id === "sms-text") sms.draft = field.value;
    else sms.to = field.value;
    sms.lastTap = null;
    updateSmsCounter();
  }

  function pressSmsKey(key) {
    if (key === "#") {
      sms.language = sms.language === "RU" ? "EN" : "RU";
      sms.lastTap = null;
      updateSmsCounter();
      showToast(`ЯЗЫК: ${sms.language}`);
      return;
    }
    const field = sms.focus === "to" ? $("#sms-to") : $("#sms-text");
    if (!field) return;
    if (key === "*") { eraseText(field); return; }
    if (sms.focus === "to") {
      insertText(field, key);
      sms.lastTap = null;
      return;
    }
    if (key === "0") {
      insertText(field, " ");
      sms.lastTap = null;
      return;
    }
    const options = [...letters[sms.language][key]];
    const now = Date.now();
    const previous = sms.lastTap;
    if (previous && previous.key === key && now - previous.time < 900 && field.selectionStart === previous.position + 1 && field.selectionEnd === previous.position + 1) {
      const next = (previous.index + 1) % options.length;
      field.value = field.value.slice(0, previous.position) + options[next] + field.value.slice(previous.position + 1);
      field.focus();
      field.setSelectionRange(previous.position + 1, previous.position + 1);
      sms.draft = field.value;
      sms.lastTap = { key, time: now, position: previous.position, index: next };
    } else {
      const position = insertText(field, options[0]);
      if (position !== null) sms.lastTap = { key, time: now, position, index: 0 };
    }
    updateSmsCounter();
  }

  function sendSms() {
    sms.to = $("#sms-to")?.value || sms.to;
    sms.draft = $("#sms-text")?.value || sms.draft;
    if (!sms.to.trim()) { showToast("УКАЖИТЕ АДРЕСАТА"); $("#sms-to")?.focus(); return; }
    if (!sms.draft.trim()) { showToast("НАПИШИТЕ SMS"); $("#sms-text")?.focus(); return; }
    sms.outbox.unshift({ to: sms.to.trim(), text: sms.draft.trim() });
    sms.draft = "";
    sms.lastTap = null;
    $("#sms-text").value = "";
    updateSmsCounter();
    updateSide();
    showToast("SMS В ИСХОДЯЩИХ");
  }

  function drawRing(time = 0) {
    const canvas = $("#ring-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#b7cca0";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "rgba(38,61,44,.18)";
    ctx.fillRect(0, 47, canvas.width, 1);
    const noteHeight = tune[(ring.index + tune.length - 1) % tune.length][1] / 28;
    for (let i = 0; i < 21; i++) {
      const wave = Math.abs(Math.sin(i * .65 + time * .006) * Math.cos(i * .21 - time * .004));
      const height = ring.playing ? Math.round(9 + wave * (24 + noteHeight)) : Math.round(8 + Math.abs(Math.sin(i * .49)) * 17);
      const x = 5 + i * 11;
      const y = Math.round((94 - height) / 2);
      ctx.fillStyle = i % 4 === 0 ? "#20382a" : "#36543a";
      ctx.fillRect(x, y, 6, height);
      ctx.fillStyle = "#6c8c65";
      ctx.fillRect(x, y, 6, 2);
    }
    if (ring.playing) ring.frame = requestAnimationFrame(drawRing);
  }

  function updateRingScreen() {
    const state = $("#ring-state");
    const note = $("#ring-note");
    const progress = $("#ring-progress-fill");
    if (state) state.textContent = ring.playing ? "ИГРАЕТ" : "ПАУЗА";
    if (note) note.textContent = ring.note;
    if (progress) progress.style.width = `${ring.index / tune.length * 100}%`;
    rightLabel.textContent = ring.playing ? "Пауза" : "Слушать";
    $("#soft-right").setAttribute("aria-label", rightLabel.textContent);
    if (!ring.playing) drawRing();
  }

  function playNextNote() {
    if (!ring.playing || mode !== "ringtone" || menuOpen || !ring.context) return;
    if (ring.index >= tune.length) ring.index = 0;
    const [name, frequency, duration] = tune[ring.index++];
    ring.note = name;
    const now = ring.context.currentTime;
    const oscillator = ring.context.createOscillator();
    const gain = ring.context.createGain();
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.linearRampToValueAtTime(ring.volume / 100 * .09, now + .012);
    gain.gain.setValueAtTime(ring.volume / 100 * .09, now + duration / 1000 * .7);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration / 1000 * .92);
    oscillator.connect(gain);
    gain.connect(ring.context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration / 1000 * .94);
    ring.oscillator = oscillator;
    ring.gain = gain;
    updateRingScreen();
    ring.timer = setTimeout(playNextNote, duration);
  }

  function stopRing() {
    ring.playing = false;
    clearTimeout(ring.timer);
    cancelAnimationFrame(ring.frame);
    if (ring.oscillator) {
      try { ring.oscillator.stop(); } catch { /* It may already have stopped. */ }
      ring.oscillator = null;
    }
    ring.note = "—";
    updateRingScreen();
  }

  async function toggleRing() {
    if (ring.playing) { stopRing(); return; }
    if (ring.starting) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) { showToast("ЗВУК НЕДОСТУПЕН"); return; }
    ring.starting = true;
    try {
      ring.context ||= new AudioContextClass();
      await ring.context.resume();
      if (mode !== "ringtone" || menuOpen) return;
      ring.playing = true;
      cancelAnimationFrame(ring.frame);
      ring.frame = requestAnimationFrame(drawRing);
      playNextNote();
    } catch { showToast("ЗВУК НЕДОСТУПЕН"); }
    finally { ring.starting = false; }
  }

  function adjustVolume(change) {
    ring.volume = Math.max(0, Math.min(100, ring.volume + change));
    const slider = $("#volume-range");
    if (slider) slider.value = String(ring.volume);
    const output = $("#volume-output");
    if (output) output.textContent = `${ring.volume}%`;
    if (ring.gain && ring.context && ring.playing) ring.gain.gain.setTargetAtTime(ring.volume / 100 * .09, ring.context.currentTime, .02);
  }

  function renderRingtone() {
    screenBody.innerHTML = `<div class="ring-screen">
      <div class="ring-heading"><strong>NOKIA TUNE</strong><span id="ring-state">ПАУЗА</span></div>
      <div class="ring-subtitle">GRANDE VALSE · 13 НОТ</div>
      <div class="ring-wave" id="ring-wave"><canvas id="ring-canvas" width="240" height="94" aria-label="Визуализатор рингтона"></canvas></div>
      <div class="ring-progress"><span>♪</span><div class="ring-progress-track"><i id="ring-progress-fill"></i></div><span id="ring-note">—</span></div>
    </div>`;
    $("#ring-wave").addEventListener("click", toggleRing);
    updateRingScreen();
  }

  function renderMenu() {
    screenBody.innerHTML = `<div class="menu-screen">
      <div class="menu-title">МЕНЮ</div>
      <div class="menu-items">
        <button type="button" class="menu-item" data-menu="0"><span>01</span> ЗМЕЙКА <b>›</b></button>
        <button type="button" class="menu-item" data-menu="1"><span>02</span> SMS <b>›</b></button>
        <button type="button" class="menu-item" data-menu="2"><span>03</span> РИНГТОН <b>›</b></button>
      </div>
    </div>`;
    document.querySelectorAll(".menu-item").forEach((item) => item.addEventListener("click", () => setMode(modes[Number(item.dataset.menu)])));
    updateMenuSelection();
  }

  function updateMenuSelection() {
    document.querySelectorAll(".menu-item").forEach((item, index) => item.classList.toggle("active", index === menuIndex));
  }

  function renderScreen() {
    screenToast.classList.remove("visible");
    if (menuOpen) {
      renderMenu();
      leftLabel.textContent = "Выход";
      rightLabel.textContent = "Выбрать";
    } else {
      leftLabel.textContent = "Меню";
      if (mode === "snake") renderSnake();
      if (mode === "sms") { renderSms(); rightLabel.textContent = "Отправить"; }
      if (mode === "ringtone") renderRingtone();
    }
    $("#soft-left").setAttribute("aria-label", leftLabel.textContent);
    $("#soft-right").setAttribute("aria-label", rightLabel.textContent);
  }

  function updateStat() {
    const label = $("#stat-label");
    const value = $("#stat-value");
    const unit = $("#stat-unit");
    if (mode === "snake") {
      label.textContent = "ЛУЧШИЙ РЕЗУЛЬТАТ";
      value.textContent = String(snake.best).padStart(3, "0");
      unit.textContent = "ОЧКОВ";
    } else if (mode === "sms") {
      label.textContent = "ЛОКАЛЬНЫЕ ИСХОДЯЩИЕ";
      value.textContent = String(sms.outbox.length).padStart(3, "0");
      unit.textContent = "SMS";
    } else {
      label.textContent = "ТОТ САМЫЙ МОТИВ";
      value.textContent = "013";
      unit.textContent = "НОТ";
    }
  }

  function updateSide() {
    const content = $("#howto-content");
    const definitions = {
      snake: {
        index: "01 / ИГРА", symbol: "▦", title: "Снова<br>змейка.",
        description: "Собирайте точки, растите и не кусайте себя за хвост. Всё как раньше — только рекорд теперь всегда под рукой.",
        controls: `<div class="control-line"><kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd><span>направление</span></div><div class="control-line"><kbd>5</kbd><kbd>ПРОБЕЛ</kbd><span>играть / пауза</span></div>`
      },
      sms: {
        index: "02 / СООБЩЕНИЯ", symbol: "✉", title: "Пара<br>слов другу.",
        description: "Составьте SMS на кнопках или обычной клавиатуре. «Отправить» добавит его в локальные исходящие на этой странице.",
        controls: `<div class="control-line"><kbd>2–9</kbd><span>нажимайте для выбора буквы</span></div><div class="control-line"><kbd>0</kbd><span>пробел</span><kbd>✱</kbd><span>удалить</span></div><div class="control-line"><kbd>#</kbd><span>сменить RU / EN</span></div>`
      },
      ringtone: {
        index: "03 / МЕЛОДИЯ", symbol: "♫", title: "Звучит<br>знакомо.",
        description: "Классическая Nokia Tune оживает через динамик браузера. Каждая нота рисует свой ритм на пиксельном экране.",
        controls: `<div class="control-line"><kbd>5</kbd><kbd>ПРОБЕЛ</kbd><span>слушать / пауза</span></div><div class="control-line"><kbd>✱</kbd><kbd>#</kbd><span>громкость − / +</span></div><label class="volume-control" for="volume-range"><span>ГРОМКОСТЬ</span><input id="volume-range" type="range" min="0" max="100" value="${ring.volume}"><output id="volume-output">${ring.volume}%</output></label>`
      }
    };
    const definition = definitions[mode];
    $("#detail-index").textContent = definition.index;
    $("#detail-symbol").textContent = definition.symbol;
    $("#detail-title").innerHTML = definition.title;
    $("#detail-description").textContent = definition.description;
    content.innerHTML = definition.controls;
    if (mode === "sms" && sms.outbox.length) {
      const last = document.createElement("div");
      last.className = "last-sms";
      last.textContent = `ПОСЛЕДНЕЕ ДЛЯ ${sms.outbox[0].to}: ${sms.outbox[0].text}`;
      content.append(last);
    }
    if (mode === "ringtone") {
      $("#volume-range").addEventListener("input", (event) => adjustVolume(Number(event.target.value) - ring.volume));
    }
    updateStat();
  }

  function setMode(next) {
    if (!modes.includes(next)) return;
    if (mode === next && !menuOpen) return;
    if (snake.status === "running") { snake.status = "paused"; clearTimeout(snake.timer); }
    if (ring.playing) stopRing();
    mode = next;
    menuOpen = false;
    featureButtons.forEach((button) => {
      const active = button.dataset.mode === mode;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    updateSide();
    renderScreen();
  }

  function toggleMenu() {
    if (menuOpen) { menuOpen = false; renderScreen(); return; }
    if (snake.status === "running") { snake.status = "paused"; clearTimeout(snake.timer); }
    if (ring.playing) stopRing();
    menuIndex = modes.indexOf(mode);
    menuOpen = true;
    renderScreen();
  }

  function primaryAction() {
    if (menuOpen) { setMode(modes[menuIndex]); return; }
    if (mode === "snake") toggleSnake();
    else if (mode === "sms") sendSms();
    else toggleRing();
  }

  function navigate(direction) {
    if (menuOpen) {
      if (direction === "up" || direction === "left") menuIndex = (menuIndex + 2) % modes.length;
      else if (direction === "down" || direction === "right") menuIndex = (menuIndex + 1) % modes.length;
      else primaryAction();
      updateMenuSelection();
      return;
    }
    if (mode === "snake") {
      if (direction === "center") toggleSnake();
      else queueSnakeDirection(direction);
    } else if (mode === "sms") {
      if (direction === "up") $("#sms-to")?.focus();
      else if (direction === "down" || direction === "center") $("#sms-text")?.focus();
      else {
        const field = sms.focus === "to" ? $("#sms-to") : $("#sms-text");
        if (field) {
          const position = (field.selectionStart ?? field.value.length) + (direction === "left" ? -1 : 1);
          field.focus();
          field.setSelectionRange(Math.max(0, Math.min(field.value.length, position)), Math.max(0, Math.min(field.value.length, position)));
          sms.lastTap = null;
        }
      }
    } else {
      if (direction === "center") toggleRing();
      if (direction === "left" || direction === "down") adjustVolume(-10);
      if (direction === "right" || direction === "up") adjustVolume(10);
    }
  }

  function pressNumber(key) {
    if (menuOpen) {
      if (["1", "2", "3"].includes(key)) setMode(modes[Number(key) - 1]);
      return;
    }
    if (mode === "sms") { pressSmsKey(key); return; }
    if (mode === "snake") {
      const directions = { "2": "up", "4": "left", "6": "right", "8": "down" };
      if (directions[key]) queueSnakeDirection(directions[key]);
      if (key === "5") toggleSnake();
    } else {
      if (key === "5") toggleRing();
      if (key === "*") adjustVolume(-10);
      if (key === "#") adjustVolume(10);
    }
  }

  featureButtons.forEach((button) => button.addEventListener("click", () => setMode(button.dataset.mode)));
  $("#soft-left").addEventListener("click", toggleMenu);
  $("#soft-right").addEventListener("click", primaryAction);
  document.querySelectorAll("[data-nav]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.nav)));
  document.querySelectorAll("[data-key]").forEach((button) => button.addEventListener("click", () => pressNumber(button.dataset.key)));

  document.addEventListener("keydown", (event) => {
    if (event.altKey && ["1", "2", "3"].includes(event.key)) {
      event.preventDefault();
      setMode(modes[Number(event.key) - 1]);
      return;
    }
    const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
    if (typing) {
      if (event.key === "Escape") { event.target.blur(); event.preventDefault(); }
      return;
    }
    if (event.key === "Escape" && menuOpen) { toggleMenu(); event.preventDefault(); return; }
    if (menuOpen) {
      if (event.key === "ArrowUp" || event.key === "ArrowDown") { navigate(event.key === "ArrowUp" ? "up" : "down"); event.preventDefault(); }
      else if (event.key === "Enter" || event.key === " ") { primaryAction(); event.preventDefault(); }
      else if (["1", "2", "3"].includes(event.key)) { pressNumber(event.key); event.preventDefault(); }
      return;
    }
    if (mode === "snake") {
      const directions = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", "2": "up", "8": "down", "4": "left", "6": "right" };
      if (directions[event.key]) { queueSnakeDirection(directions[event.key]); event.preventDefault(); }
      else if ([" ", "Enter", "5"].includes(event.key)) { toggleSnake(); event.preventDefault(); }
    } else if (mode === "ringtone") {
      if ([" ", "Enter", "5"].includes(event.key)) { toggleRing(); event.preventDefault(); }
      else if (event.key === "ArrowLeft" || event.key === "-") { adjustVolume(-10); event.preventDefault(); }
      else if (event.key === "ArrowRight" || event.key === "+") { adjustVolume(10); event.preventDefault(); }
    } else if (mode === "sms") {
      if (/^[0-9*#]$/.test(event.key)) { pressSmsKey(event.key); event.preventDefault(); }
      else if (event.key === "Backspace") { pressSmsKey("*"); event.preventDefault(); }
      else if (event.key === "Enter") { $("#sms-text")?.focus(); event.preventDefault(); }
      else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const field = sms.focus === "to" ? $("#sms-to") : $("#sms-text");
        if (field) { insertText(field, event.key); sms.lastTap = null; event.preventDefault(); }
      }
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      if (snake.status === "running") { snake.status = "paused"; clearTimeout(snake.timer); updateSnakeScreen(); }
      if (ring.playing) stopRing();
    }
  });

  resetSnake();
  updateClock();
  setInterval(updateClock, 30_000);
  updateSide();
  renderScreen();
})();
