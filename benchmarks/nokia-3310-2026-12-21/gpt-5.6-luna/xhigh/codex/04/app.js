(() => {
  "use strict";

  const screenContent = document.getElementById("screen-content");
  const screenTime = document.getElementById("screen-time");
  const telemetryTime = document.getElementById("telemetry-time");
  const telemetryMode = document.getElementById("telemetry-mode");
  const softLeft = document.getElementById("soft-left");
  const softRight = document.getElementById("soft-right");

  const menuItems = [
    { label: "ЗМЕЙКА", icon: "▦", screen: "snake" },
    { label: "СООБЩЕНИЯ", icon: "✉", screen: "sms" },
    { label: "РИНГТОН", icon: "◒", screen: "ringtone" },
    { label: "О ТЕЛЕФОНЕ", icon: "i", screen: "about" }
  ];

  const ringtonePattern = [
    { freq: 659, length: 0.18, note: "E6" }, { freq: 587, length: 0.18, note: "D6" },
    { freq: 494, length: 0.18, note: "B5" }, { freq: 523, length: 0.18, note: "C6" },
    { freq: 587, length: 0.18, note: "D6" }, { freq: 659, length: 0.34, note: "E6" },
    { freq: 659, length: 0.18, note: "E6" }, { freq: 587, length: 0.18, note: "D6" },
    { freq: 494, length: 0.18, note: "B5" }, { freq: 523, length: 0.18, note: "C6" },
    { freq: 587, length: 0.18, note: "D6" }, { freq: 659, length: 0.34, note: "E6" },
    { freq: 784, length: 0.28, note: "G6" }, { freq: 659, length: 0.28, note: "E6" },
    { freq: 587, length: 0.42, note: "D6" }
  ];

  const state = {
    screen: "home",
    menuIndex: 0,
    toast: "",
    smsTo: "Алексей · +7 900 331-10-10",
    smsDraft: "Привет! Встретимся у старого клуба в 19:00?",
    snake: {
      body: [],
      direction: { x: 1, y: 0 },
      nextDirection: { x: 1, y: 0 },
      food: { x: 14, y: 5 },
      score: 0,
      running: false,
      gameOver: false
    },
    ringtone: {
      playing: false,
      startedAt: 0,
      step: 0
    }
  };

  let snakeTimer = null;
  let visualizerTimer = null;
  let toastTimer = null;
  let audioContext = null;
  let ringtoneEndTimer = null;

  const screenNames = {
    home: "Главный экран",
    menu: "Главное меню",
    snake: "Игра «Змейка»",
    sms: "Новое SMS",
    ringtone: "Рингтон",
    about: "О телефоне",
    contacts: "Имена"
  };

  function pad(number) {
    return String(number).padStart(2, "0");
  }

  function currentTime() {
    const now = new Date();
    return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  }

  function currentDate() {
    return new Intl.DateTimeFormat("ru-RU", {
      weekday: "long",
      day: "2-digit",
      month: "long"
    }).format(new Date()).toUpperCase();
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function toastMarkup() {
    return state.toast ? `<div class="screen-toast">${escapeHtml(state.toast)}</div>` : "";
  }

  function homeTemplate() {
    return `<div class="home-view">
      <div id="home-clock" class="home-time">${currentTime()}</div>
      <div class="home-date">${currentDate()}</div>
      <div class="home-logo">NOKIA</div>
      <div class="home-signal-line"></div>
      <button class="home-action home-hint" data-action="open-menu" type="button">НАЖМИТЕ MENU</button>
    </div>${toastMarkup()}`;
  }

  function menuTemplate() {
    const items = menuItems.map((item, index) => `<button class="screen-option ${index === state.menuIndex ? "is-selected" : ""}" data-menu-index="${index}" type="button">
      <span class="option-icon">${item.icon}</span><span>${item.label}</span><span class="option-arrow">›</span>
    </button>`).join("");
    return `<div class="screen-title-row"><span>ГЛАВНОЕ МЕНЮ</span><span>${state.menuIndex + 1} / ${menuItems.length}</span></div>
      <div class="screen-list">${items}</div>
      <div class="screen-help">▲▼ выбрать · OK открыть</div>${toastMarkup()}`;
  }

  function snakeTemplate() {
    const snake = state.snake;
    const prompt = snake.gameOver ? "ИГРА ОКОНЧЕНА" : snake.running ? "▲▼◀▶  УПРАВЛЕНИЕ" : "НАЖМИТЕ OK, ЧТОБЫ НАЧАТЬ";
    return `<div class="snake-view">
      <div class="game-topline"><span>ЗМЕЙКА <em id="snake-score">${pad(snake.score)}</em></span><span>${snake.running ? "ИГРА" : "READY"}</span></div>
      <canvas id="snake-canvas" class="snake-board" width="200" height="112" aria-label="Игровое поле Змейки"></canvas>
      <div class="game-prompt ${snake.gameOver ? "game-over" : ""}"><strong>${prompt}</strong><span>СЧЁТ ${snake.score} · РЕКОРД 24</span></div>
    </div>${toastMarkup()}`;
  }

  function smsTemplate() {
    const count = state.smsDraft.length;
    return `<div class="sms-view">
      <div class="sms-header"><strong>НОВОЕ SMS</strong><span class="char-count" id="char-count">${count}/160</span></div>
      <div class="sms-field"><label for="sms-to">КОМУ</label><input id="sms-to" class="sms-to" maxlength="42" value="${escapeHtml(state.smsTo)}" autocomplete="off"></div>
      <div class="sms-field"><label for="sms-body">ТЕКСТ</label><textarea id="sms-body" class="sms-body" maxlength="160" placeholder="Введите сообщение...">${escapeHtml(state.smsDraft)}</textarea></div>
      <div class="sms-status"><span>ABC · T9</span><span>160 символов</span></div>
    </div>${toastMarkup()}`;
  }

  function ringtoneTemplate() {
    const timeline = ringtonePattern.map((_, index) => `<i class="${index === state.ringtone.step ? "active" : ""}"></i>`).join("");
    return `<div class="ringtone-view">
      <div class="ringtone-heading"><strong>GRANDE VALSE</strong><span>${state.ringtone.playing ? "● ИГРАЕТ" : "■ ГОТОВО"}</span></div>
      <canvas id="ringtone-canvas" class="ringtone-canvas" width="240" height="75" aria-label="Визуализатор рингтона"></canvas>
      <div class="ringtone-notes"><span>E6</span><span>D6</span><span>B5</span><span>C6</span><span>E6</span><span>G6</span></div>
      <div class="ringtone-timeline">${timeline}</div>
      <div class="ringtone-meta"><span>ПОЛИФОНИЯ 1CH</span><strong>661 Hz</strong></div>
    </div>${toastMarkup()}`;
  }

  function aboutTemplate() {
    return `<div class="about-view">
      <div class="about-logo">NOKIA 3310</div>
      <div class="about-copy">Надёжный. Простой.<br>Легендарный с 2000 года.</div>
      <div class="about-specs"><div><span>ЭКРАН</span>84 × 48 PX</div><div><span>ВЕС</span>133 G</div><div><span>БАТАРЕЯ</span>1260 MAH</div><div><span>РЕЖИМ</span>GSM 900</div></div>
    </div>${toastMarkup()}`;
  }

  function contactsTemplate() {
    return `<div class="contacts-view">
      <div class="screen-title-row"><span>ИМЕНА</span><span>2 ЗАПИСИ</span></div>
      <div class="contact-row"><span>Алексей</span><small>мобильный</small></div>
      <div class="contact-row"><span>Мария</span><small>мобильный</small></div>
    </div>${toastMarkup()}`;
  }

  function screenTemplate() {
    switch (state.screen) {
      case "menu": return menuTemplate();
      case "snake": return snakeTemplate();
      case "sms": return smsTemplate();
      case "ringtone": return ringtoneTemplate();
      case "about": return aboutTemplate();
      case "contacts": return contactsTemplate();
      default: return homeTemplate();
    }
  }

  function softLabels() {
    const labels = {
      home: ["МЕНЮ", "ИМЕНА"],
      menu: ["ВЫБОР", "ВЫХОД"],
      snake: ["НАЗАД", state.snake.running ? "ПАУЗА" : "СТАРТ"],
      sms: ["НАЗАД", "ОТПР."],
      ringtone: ["НАЗАД", state.ringtone.playing ? "СТОП" : "ИГРАТЬ"],
      about: ["НАЗАД", "OK"],
      contacts: ["НАЗАД", "ВЫБОР"]
    };
    const pair = labels[state.screen] || labels.home;
    softLeft.textContent = pair[0];
    softRight.textContent = pair[1];
  }

  function updateTelemetry() {
    telemetryMode.textContent = screenNames[state.screen] || "Главный экран";
    telemetryTime.textContent = currentTime();
    document.querySelectorAll(".module-button").forEach((button) => {
      button.classList.toggle("is-active", button.dataset.module === state.screen || (state.screen === "menu" && button.dataset.module === "home"));
    });
  }

  function render() {
    screenContent.innerHTML = screenTemplate();
    softLabels();
    updateTelemetry();
    if (state.screen === "snake") drawSnake();
    if (state.screen === "ringtone") drawRingtone();
  }

  function showToast(message) {
    state.toast = message;
    clearTimeout(toastTimer);
    render();
    toastTimer = setTimeout(() => {
      state.toast = "";
      render();
    }, 2100);
  }

  function stopSnake() {
    state.snake.running = false;
    if (snakeTimer) {
      clearInterval(snakeTimer);
      snakeTimer = null;
    }
  }

  function resetSnake() {
    state.snake.body = [{ x: 7, y: 5 }, { x: 6, y: 5 }, { x: 5, y: 5 }];
    state.snake.direction = { x: 1, y: 0 };
    state.snake.nextDirection = { x: 1, y: 0 };
    state.snake.food = { x: 15, y: 5 };
    state.snake.score = 0;
    state.snake.gameOver = false;
  }

  function randomFood() {
    const occupied = new Set(state.snake.body.map((part) => `${part.x},${part.y}`));
    let food;
    do {
      food = { x: Math.floor(Math.random() * 24), y: Math.floor(Math.random() * 12) };
    } while (occupied.has(`${food.x},${food.y}`));
    return food;
  }

  function drawSnake() {
    const canvas = document.getElementById("snake-canvas");
    if (!canvas) return;
    const context = canvas.getContext("2d");
    const cell = 8;
    context.imageSmoothingEnabled = false;
    context.fillStyle = "#b7cba1";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "rgba(25,59,43,.15)";
    context.lineWidth = 1;
    for (let x = 0; x <= 25; x += 1) {
      context.beginPath(); context.moveTo(x * cell + .5, 0); context.lineTo(x * cell + .5, canvas.height); context.stroke();
    }
    for (let y = 0; y <= 14; y += 1) {
      context.beginPath(); context.moveTo(0, y * cell + .5); context.lineTo(canvas.width, y * cell + .5); context.stroke();
    }
    const food = state.snake.food;
    context.fillStyle = "#193b2b";
    context.fillRect(food.x * cell + 2, food.y * cell + 2, 5, 5);
    context.fillStyle = "#193b2b";
    state.snake.body.forEach((part, index) => {
      context.fillRect(part.x * cell + 1, part.y * cell + 1, 7, 7);
      if (index === 0) {
        context.fillStyle = "#b7cba1";
        context.fillRect(part.x * cell + 3, part.y * cell + 2, 1, 1);
        context.fillRect(part.x * cell + 5, part.y * cell + 2, 1, 1);
        context.fillStyle = "#193b2b";
      }
    });
  }

  function stepSnake() {
    if (!state.snake.running) return;
    const snake = state.snake;
    snake.direction = snake.nextDirection;
    const head = snake.body[0];
    const next = { x: head.x + snake.direction.x, y: head.y + snake.direction.y };
    const hitWall = next.x < 0 || next.x >= 25 || next.y < 0 || next.y >= 14;
    const hitBody = snake.body.some((part) => part.x === next.x && part.y === next.y);
    if (hitWall || hitBody) {
      stopSnake();
      snake.gameOver = true;
      render();
      return;
    }
    snake.body.unshift(next);
    if (next.x === snake.food.x && next.y === snake.food.y) {
      snake.score += 1;
      snake.food = randomFood();
    } else {
      snake.body.pop();
    }
    drawSnake();
    const score = document.getElementById("snake-score");
    if (score) score.textContent = pad(snake.score);
  }

  function toggleSnake() {
    if (state.screen !== "snake") return;
    if (state.snake.running) {
      stopSnake();
      render();
      return;
    }
    if (state.snake.gameOver || !state.snake.body.length) resetSnake();
    state.snake.running = true;
    clearInterval(snakeTimer);
    snakeTimer = setInterval(stepSnake, 145);
    render();
  }

  function setSnakeDirection(x, y) {
    if (!state.snake.running) return;
    const current = state.snake.direction;
    if (x + current.x === 0 && y + current.y === 0) return;
    state.snake.nextDirection = { x, y };
  }

  function stopRingtone() {
    state.ringtone.playing = false;
    clearTimeout(ringtoneEndTimer);
    clearInterval(visualizerTimer);
    visualizerTimer = null;
    if (audioContext) {
      audioContext.close().catch(() => {});
      audioContext = null;
    }
    if (state.screen === "ringtone") render();
  }

  function drawRingtone() {
    const canvas = document.getElementById("ringtone-canvas");
    if (!canvas) return;
    const context = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    const phase = state.ringtone.phase;
    context.imageSmoothingEnabled = false;
    context.fillStyle = "#b7cba1";
    context.fillRect(0, 0, width, height);
    context.strokeStyle = "rgba(25,59,43,.17)";
    context.lineWidth = 1;
    for (let y = 12; y < height; y += 16) {
      context.beginPath(); context.moveTo(0, y + .5); context.lineTo(width, y + .5); context.stroke();
    }
    const stepWidth = width / ringtonePattern.length;
    ringtonePattern.forEach((tone, index) => {
      const active = state.ringtone.playing && index === state.ringtone.step;
      const barHeight = 12 + ((tone.freq - 460) / 340) * 42;
      context.fillStyle = active ? "#e99b54" : "#193b2b";
      context.fillRect(index * stepWidth + 3, height - 8 - barHeight, Math.max(4, stepWidth - 6), barHeight);
      if (active) context.fillRect(index * stepWidth + 3, 6, Math.max(4, stepWidth - 6), 2);
    });
    context.strokeStyle = "#193b2b";
    context.beginPath();
    for (let x = 0; x < width; x += 2) {
      const wave = Math.sin((x + phase * 4) * .17) * (state.ringtone.playing ? 6 : 2);
      const y = height / 2 + wave;
      if (x === 0) context.moveTo(x, y); else context.lineTo(x, y);
    }
    context.stroke();
  }

  function playRingtone() {
    if (state.ringtone.playing) {
      stopRingtone();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      showToast("AUDIO API НЕ ДОСТУПЕН");
      return;
    }
    try {
      audioContext = new AudioContextClass();
      const startAt = audioContext.currentTime + 0.04;
      let cursor = startAt;
      ringtonePattern.forEach((tone) => {
        const oscillator = audioContext.createOscillator();
        const gain = audioContext.createGain();
        oscillator.type = "square";
        oscillator.frequency.setValueAtTime(tone.freq, cursor);
        gain.gain.setValueAtTime(0.0001, cursor);
        gain.gain.exponentialRampToValueAtTime(0.045, cursor + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, cursor + tone.length - 0.02);
        oscillator.connect(gain); gain.connect(audioContext.destination);
        oscillator.start(cursor); oscillator.stop(cursor + tone.length);
        cursor += tone.length;
      });
      state.ringtone.playing = true;
      state.ringtone.startedAt = performance.now();
      state.ringtone.step = 0;
      clearInterval(visualizerTimer);
      visualizerTimer = setInterval(() => {
        const elapsed = (performance.now() - state.ringtone.startedAt) / 1000;
        let passed = 0;
        state.ringtone.step = ringtonePattern.findIndex((tone) => {
          passed += tone.length;
          return elapsed < passed;
        });
        if (state.ringtone.step < 0) state.ringtone.step = ringtonePattern.length - 1;
        if (state.screen === "ringtone") {
          drawRingtone();
          const timeline = document.querySelectorAll(".ringtone-timeline i");
          timeline.forEach((item, index) => item.classList.toggle("active", index === state.ringtone.step));
          const heading = document.querySelector(".ringtone-heading span");
          if (heading) heading.textContent = `● ${ringtonePattern[state.ringtone.step].note}`;
        }
      }, 55);
      ringtoneEndTimer = setTimeout(stopRingtone, (ringtonePattern.reduce((sum, tone) => sum + tone.length, 0) + .25) * 1000);
      render();
    } catch (error) {
      showToast("AUDIO НЕ ЗАПУЩЕН");
    }
  }

  function openScreen(screen) {
    stopSnake();
    if (screen !== "ringtone") stopRingtone();
    state.screen = screen;
    if (screen === "snake" && !state.snake.body.length) resetSnake();
    if (screen === "sms") state.smsDraft = state.smsDraft || "";
    render();
    if (screen === "sms") {
      const body = document.getElementById("sms-body");
      if (body) body.focus();
    }
  }

  function goHome() {
    openScreen("home");
  }

  function openMenu() {
    stopSnake();
    stopRingtone();
    state.screen = "menu";
    render();
  }

  function selectMenu() {
    const selected = menuItems[state.menuIndex];
    if (selected) openScreen(selected.screen);
  }

  function sendSms() {
    const body = document.getElementById("sms-body");
    const recipient = document.getElementById("sms-to");
    if (body) state.smsDraft = body.value;
    if (recipient) state.smsTo = recipient.value;
    showToast("СООБЩЕНИЕ СОХРАНЕНО");
  }

  function handleSoft(side) {
    if (side === "left") {
      if (state.screen === "home") openMenu();
      else if (state.screen === "menu") selectMenu();
      else goHome();
      return;
    }
    if (state.screen === "home") openScreen("contacts");
    else if (state.screen === "menu") goHome();
    else if (state.screen === "snake") toggleSnake();
    else if (state.screen === "sms") sendSms();
    else if (state.screen === "ringtone") playRingtone();
    else if (state.screen === "contacts") showToast("ВЫБЕРИТЕ ИМЯ");
    else goHome();
  }

  function handleControl(control) {
    if (control === "left") { handleSoft("left"); return; }
    if (control === "right") { handleSoft("right"); return; }
    if (control === "center") {
      if (state.screen === "home") openMenu();
      else if (state.screen === "menu") selectMenu();
      else if (state.screen === "snake") toggleSnake();
      else if (state.screen === "ringtone") playRingtone();
      else if (state.screen === "sms") sendSms();
      return;
    }
    if (control === "up") {
      if (state.screen === "menu") { state.menuIndex = (state.menuIndex + menuItems.length - 1) % menuItems.length; render(); }
      else if (state.screen === "snake") setSnakeDirection(0, -1);
      return;
    }
    if (control === "down") {
      if (state.screen === "menu") { state.menuIndex = (state.menuIndex + 1) % menuItems.length; render(); }
      else if (state.screen === "snake") setSnakeDirection(0, 1);
      return;
    }
    if (control === "left-direction" && state.screen === "snake") setSnakeDirection(-1, 0);
    if (control === "right-direction" && state.screen === "snake") setSnakeDirection(1, 0);
  }

  function handleKeypad(key) {
    if (state.screen === "home") {
      if (key === "1") openScreen("snake");
      if (key === "2") openScreen("sms");
      if (key === "3") openScreen("ringtone");
      return;
    }
    if (state.screen === "sms" && /^[0-9]$/.test(key)) {
      const body = document.getElementById("sms-body");
      if (!body) return;
      const start = body.selectionStart;
      const end = body.selectionEnd;
      body.value = `${body.value.slice(0, start)}${key}${body.value.slice(end)}`.slice(0, 160);
      body.selectionStart = body.selectionEnd = Math.min(start + 1, 160);
      state.smsDraft = body.value;
      const count = document.getElementById("char-count");
      if (count) count.textContent = `${body.value.length}/160`;
      body.focus();
    }
  }

  document.querySelectorAll("[data-control]").forEach((button) => {
    button.addEventListener("click", () => handleControl(button.dataset.control));
  });

  document.querySelectorAll("[data-key]").forEach((button) => {
    button.addEventListener("click", () => handleKeypad(button.dataset.key));
  });

  document.querySelectorAll("[data-module]").forEach((button) => {
    button.addEventListener("click", () => {
      const module = button.dataset.module;
      if (module === "home") goHome(); else openScreen(module);
    });
  });

  screenContent.addEventListener("click", (event) => {
    const menuButton = event.target.closest("[data-menu-index]");
    if (menuButton) {
      state.menuIndex = Number(menuButton.dataset.menuIndex);
      selectMenu();
      return;
    }
    const action = event.target.closest("[data-action]");
    if (action?.dataset.action === "open-menu") openMenu();
  });

  screenContent.addEventListener("input", (event) => {
    if (event.target.id === "sms-body") {
      state.smsDraft = event.target.value;
      const count = document.getElementById("char-count");
      if (count) count.textContent = `${event.target.value.length}/160`;
    }
    if (event.target.id === "sms-to") state.smsTo = event.target.value;
  });

  document.addEventListener("keydown", (event) => {
    const fieldFocused = ["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName);
    if (fieldFocused && !["Escape"].includes(event.key)) return;
    const keys = {
      ArrowUp: "up", ArrowDown: "down", Enter: "center",
      Escape: "left", ArrowLeft: "left-direction", ArrowRight: "right-direction"
    };
    if (keys[event.key]) {
      event.preventDefault();
      if (event.key === "Escape") goHome(); else handleControl(keys[event.key]);
      return;
    }
    if (/^[123]$/.test(event.key) && state.screen === "home") handleKeypad(event.key);
  });

  setInterval(() => {
    const time = currentTime();
    screenTime.textContent = time;
    telemetryTime.textContent = time;
    const homeClock = document.getElementById("home-clock");
    if (homeClock) homeClock.textContent = time;
  }, 1000);

  resetSnake();
  render();
})();
