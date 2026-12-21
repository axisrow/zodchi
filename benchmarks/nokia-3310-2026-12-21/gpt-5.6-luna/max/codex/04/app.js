(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  const modes = ["home", "snake", "sms", "ringtone"];
  const modeLabels = {
    home: { screen: "HOME", description: "Главный экран Nokia 3310", left: "Меню", right: "Выбор" },
    snake: { screen: "SNAKE", description: "Змейка — поле 16×10", left: "Старт", right: "Пауза" },
    sms: { screen: "SMS", description: "Редактор коротких сообщений", left: "Назад", right: "Фокус" },
    ringtone: { screen: "TUNE", description: "Визуализатор классического рингтона", left: "Назад", right: "Play" }
  };

  const store = {
    get(key, fallback) {
      try {
        const value = window.localStorage.getItem(key);
        return value === null ? fallback : JSON.parse(value);
      } catch (error) {
        return fallback;
      }
    },
    set(key, value) {
      try {
        window.localStorage.setItem(key, JSON.stringify(value));
      } catch (error) {
        // The interface remains usable when storage is disabled.
      }
    }
  };

  const fallbackMessages = [
    { to: "+7 916 331-00-10", text: "Привет! Ты на связи?", time: "12:42" }
  ];

  const state = {
    activeMode: "home",
    phoneMenuIndex: 0,
    highScore: Number(store.get("nokia3310-high-score", 0)) || 0,
    messages: fallbackMessages,
    selectedTone: "nokia"
  };

  const storedMessages = store.get("nokia3310-messages", fallbackMessages);
  state.messages = Array.isArray(storedMessages) ? storedMessages : fallbackMessages;

  const els = {
    topClock: $("#top-clock"),
    screenTime: $("#phone-screen-time"),
    phoneCanvas: $("#phone-canvas"),
    screenDescription: $("#phone-screen-description"),
    softLeft: $("#phone-soft-left"),
    softRight: $("#phone-soft-right"),
    heroDate: $("#hero-date"),
    homeHighScore: $("#home-high-score"),
    homeQuickScore: $("#home-quick-score"),
    homeMessageCount: $("#home-message-count"),
    snakeCanvas: $("#snake-canvas"),
    snakeStatus: $("#snake-status"),
    snakeStatusDot: $("#snake-status-dot"),
    snakeScore: $("#snake-score"),
    snakeBest: $("#snake-best"),
    snakeBestInline: $("#snake-best-inline"),
    snakeLevel: $("#snake-level"),
    snakeStart: $("#snake-start"),
    messageForm: $("#sms-form"),
    messageTo: $("#sms-to"),
    messageBody: $("#sms-body"),
    charCount: $("#char-count"),
    messageList: $("#message-list"),
    messageCount: $("#message-count"),
    ringToggle: $("#ring-toggle"),
    ringTitle: $("#ring-title"),
    ringSubtitle: $("#ring-subtitle"),
    visualizer: $("#visualizer"),
    toast: $("#toast")
  };

  const pad = (number) => String(number).padStart(2, "0");
  const currentTime = () => {
    const now = new Date();
    return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  };

  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add("is-visible");
    clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => els.toast.classList.remove("is-visible"), 2800);
  }

  function updateClock() {
    const time = currentTime();
    if (els.topClock) els.topClock.textContent = time;
    if (els.screenTime) els.screenTime.textContent = time;
  }

  function updateDate() {
    if (!els.heroDate) return;
    const date = new Date();
    const months = ["ЯНВ", "ФЕВ", "МАР", "АПР", "МАЙ", "ИЮН", "ИЮЛ", "АВГ", "СЕН", "ОКТ", "НОЯ", "ДЕК"];
    els.heroDate.textContent = `${pad(date.getDate())} ${months[date.getMonth()]} ${date.getFullYear()}`;
  }

  function saveHighScore() {
    store.set("nokia3310-high-score", state.highScore);
  }

  function updateHighScore() {
    const score = pad(state.highScore);
    if (els.homeHighScore) els.homeHighScore.textContent = score;
    if (els.homeQuickScore) els.homeQuickScore.textContent = score;
    if (els.snakeBest) els.snakeBest.textContent = score;
    if (els.snakeBestInline) els.snakeBestInline.textContent = score;
  }

  function updateMessageCount() {
    const count = pad(state.messages.length);
    if (els.homeMessageCount) els.homeMessageCount.textContent = count;
    if (els.messageCount) els.messageCount.textContent = count;
  }

  function setMode(mode) {
    if (!modes.includes(mode)) return;
    const previousMode = state.activeMode;
    if (previousMode === "ringtone" && mode !== "ringtone" && playing) stopTone();
    if (previousMode === "snake" && mode !== "snake" && snake.running) {
      snake.running = false;
      window.clearInterval(snake.timer);
      updateSnakeUI();
      renderSnake();
    }
    state.activeMode = mode;
    state.phoneMenuIndex = modes.indexOf(mode);

    $$(".mode-tab").forEach((tab) => {
      const active = tab.dataset.mode === mode;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-current", active ? "page" : "false");
    });
    $$(".mode-view").forEach((view) => {
      view.classList.toggle("is-active", view.dataset.view === mode);
    });

    if (window.location.hash !== `#${mode}`) {
      window.history.replaceState(null, "", `#${mode}`);
    }
    renderPhoneScreen();
    if (mode === "snake") renderSnake();
  }

  function cycleMode(step) {
    const next = (state.phoneMenuIndex + step + modes.length) % modes.length;
    setMode(modes[next]);
  }

  function drawText(ctx, text, x, y, size = 7, color = "#2c4730", align = "left") {
    ctx.fillStyle = color;
    ctx.font = `${size}px "Courier New", monospace`;
    ctx.textAlign = align;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(text, x, y);
  }

  function drawPhoneBase(ctx) {
    ctx.clearRect(0, 0, 96, 64);
    ctx.fillStyle = "#a7bc4c";
    ctx.fillRect(0, 0, 96, 64);
    ctx.fillStyle = "rgba(54, 91, 48, .13)";
    for (let x = 2; x < 96; x += 4) ctx.fillRect(x, 12, 1, 44);
    for (let y = 16; y < 59; y += 4) ctx.fillRect(4, y, 88, 1);
  }

  function drawPhoneHome(ctx) {
    const dark = "#2b4530";
    const mid = "#52733b";
    ctx.fillStyle = dark;
    ctx.fillRect(45, 16, 8, 24);
    ctx.fillRect(42, 19, 14, 3);
    ctx.fillRect(42, 38, 14, 3);
    ctx.fillStyle = mid;
    ctx.fillRect(47, 18, 4, 17);
    ctx.fillRect(39, 43, 20, 2);
    drawText(ctx, "NOKIA", 48, 53, 7, dark, "center");
    ctx.fillStyle = dark;
    ctx.fillRect(17, 25, 3, 3);
    ctx.fillRect(22, 21, 3, 3);
    ctx.fillRect(75, 29, 3, 3);
    ctx.fillRect(79, 24, 2, 2);
  }

  function drawPhoneSnake(ctx) {
    const x0 = 7;
    const y0 = 15;
    const cell = 5;
    const dark = "#2d4b31";
    ctx.fillStyle = "rgba(39, 70, 43, .22)";
    ctx.fillRect(x0 - 1, y0 - 1, 82, 52);
    for (let x = 0; x <= 16; x += 1) ctx.fillRect(x0 + x * cell, y0, 1, 50);
    for (let y = 0; y <= 10; y += 1) ctx.fillRect(x0, y0 + y * cell, 80, 1);

    ctx.fillStyle = "#3e5e35";
    if (snake.food) ctx.fillRect(x0 + snake.food.x * cell + 1, y0 + snake.food.y * cell + 1, 4, 4);
    ctx.fillStyle = dark;
    snake.body.forEach((part, index) => {
      ctx.fillRect(x0 + part.x * cell + 1, y0 + part.y * cell + 1, 4, 4);
      if (index === 0) {
        ctx.fillStyle = "#203c2e";
        ctx.fillRect(x0 + part.x * cell + 1, y0 + part.y * cell + 1, 2, 2);
        ctx.fillStyle = dark;
      }
    });
    if (!snake.running && !snake.over) {
      ctx.fillStyle = "rgba(210, 230, 104, .75)";
      ctx.fillRect(19, 29, 58, 12);
      drawText(ctx, "START", 48, 37, 7, dark, "center");
    } else if (snake.over) {
      ctx.fillStyle = "rgba(182, 201, 87, .85)";
      ctx.fillRect(11, 28, 74, 14);
      drawText(ctx, "GAME OVER", 48, 37, 7, dark, "center");
    }
  }

  function drawPhoneSms(ctx) {
    const dark = "#2b4530";
    const mid = "#52733b";
    ctx.fillStyle = dark;
    ctx.fillRect(22, 20, 52, 29);
    ctx.fillStyle = "#a7bc4c";
    ctx.fillRect(25, 23, 46, 23);
    ctx.fillStyle = mid;
    ctx.fillRect(25, 23, 23, 2);
    ctx.fillRect(48, 23, 23, 2);
    ctx.fillRect(25, 44, 46, 2);
    ctx.fillRect(25, 23, 2, 23);
    ctx.fillRect(69, 23, 2, 23);
    ctx.fillStyle = dark;
    ctx.fillRect(27, 24, 21, 2);
    ctx.fillRect(48, 24, 21, 2);
    drawText(ctx, "SMS", 48, 55, 7, dark, "center");
  }

  function drawPhoneTone(ctx) {
    const dark = "#2b4530";
    const mid = "#52733b";
    ctx.fillStyle = mid;
    ctx.fillRect(17, 42, 4, 9);
    ctx.fillRect(24, 35, 4, 16);
    ctx.fillRect(31, 27, 4, 24);
    ctx.fillRect(38, 33, 4, 18);
    ctx.fillRect(45, 22, 4, 29);
    ctx.fillRect(52, 29, 4, 22);
    ctx.fillRect(59, 37, 4, 14);
    ctx.fillRect(66, 25, 4, 26);
    ctx.fillRect(73, 42, 4, 9);
    ctx.fillStyle = dark;
    ctx.fillRect(16, 52, 64, 2);
    drawText(ctx, "TUNE", 48, 18, 7, dark, "center");
  }

  function renderPhoneScreen() {
    if (!els.phoneCanvas) return;
    const ctx = els.phoneCanvas.getContext("2d");
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    drawPhoneBase(ctx);
    if (state.activeMode === "snake") drawPhoneSnake(ctx);
    if (state.activeMode === "sms") drawPhoneSms(ctx);
    if (state.activeMode === "ringtone") drawPhoneTone(ctx);
    if (state.activeMode === "home") drawPhoneHome(ctx);

    const copy = modeLabels[state.activeMode];
    if (els.screenDescription) els.screenDescription.textContent = copy.description;
    if (els.softLeft) els.softLeft.textContent = copy.left;
    if (els.softRight) els.softRight.textContent = copy.right;
  }

  const snake = {
    cols: 16,
    rows: 10,
    body: [],
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    food: { x: 12, y: 4 },
    score: 0,
    running: false,
    over: false,
    timer: null
  };

  function resetSnake() {
    window.clearInterval(snake.timer);
    snake.body = [{ x: 6, y: 5 }, { x: 5, y: 5 }, { x: 4, y: 5 }];
    snake.direction = { x: 1, y: 0 };
    snake.nextDirection = { x: 1, y: 0 };
    snake.food = { x: 12, y: 4 };
    snake.score = 0;
    snake.running = false;
    snake.over = false;
    updateSnakeUI();
    renderSnake();
    renderPhoneScreen();
  }

  function findFood() {
    const open = [];
    for (let y = 0; y < snake.rows; y += 1) {
      for (let x = 0; x < snake.cols; x += 1) {
        if (!snake.body.some((part) => part.x === x && part.y === y)) open.push({ x, y });
      }
    }
    if (!open.length) return null;
    return open[Math.floor(Math.random() * open.length)];
  }

  function setSnakeDirection(direction) {
    const vectors = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 }
    };
    const vector = vectors[direction];
    const reversesCurrent = vector && vector.x === -snake.direction.x && vector.y === -snake.direction.y;
    const reversesQueued = vector && vector.x === -snake.nextDirection.x && vector.y === -snake.nextDirection.y;
    if (!vector || reversesCurrent || reversesQueued) return;
    snake.nextDirection = vector;
    if (state.activeMode === "snake") renderPhoneScreen();
  }

  function getSnakeSpeed() {
    return Math.max(75, 155 - Math.floor(snake.score / 4) * 8);
  }

  function startSnake() {
    if (snake.over) resetSnake();
    snake.running = true;
    window.clearInterval(snake.timer);
    snake.timer = window.setInterval(stepSnake, getSnakeSpeed());
    updateSnakeUI();
    renderSnake();
    renderPhoneScreen();
  }

  function toggleSnake() {
    if (snake.running) {
      snake.running = false;
      window.clearInterval(snake.timer);
      updateSnakeUI();
      renderSnake();
      renderPhoneScreen();
    } else {
      startSnake();
    }
  }

  function finishSnake(message = "Игра окончена") {
    snake.running = false;
    snake.over = true;
    window.clearInterval(snake.timer);
    updateSnakeUI();
    renderSnake();
    renderPhoneScreen();
    showToast(message);
  }

  function stepSnake() {
    if (!snake.running) return;
    snake.direction = snake.nextDirection;
    const head = snake.body[0];
    const next = { x: head.x + snake.direction.x, y: head.y + snake.direction.y };
    const hitsWall = next.x < 0 || next.x >= snake.cols || next.y < 0 || next.y >= snake.rows;
    const eating = next.x === snake.food.x && next.y === snake.food.y;
    const bodyToCheck = eating ? snake.body : snake.body.slice(0, -1);
    const hitsBody = bodyToCheck.some((part) => part.x === next.x && part.y === next.y);

    if (hitsWall || hitsBody) {
      finishSnake("GAME OVER — попробуйте ещё раз");
      return;
    }

    snake.body.unshift(next);
    if (eating) {
      snake.score += 1;
      snake.food = findFood();
      if (!snake.food) {
        finishSnake("Поле заполнено — идеальная игра");
        return;
      }
      if (snake.score > state.highScore) {
        state.highScore = snake.score;
        saveHighScore();
        updateHighScore();
      }
      window.clearInterval(snake.timer);
      snake.timer = window.setInterval(stepSnake, getSnakeSpeed());
    } else {
      snake.body.pop();
    }
    updateSnakeUI();
    renderSnake();
    renderPhoneScreen();
  }

  function drawSnakeCanvas(ctx, width, height) {
    const cellWidth = width / snake.cols;
    const cellHeight = height / snake.rows;
    ctx.clearRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = "#a7bc4c";
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = "rgba(49, 83, 47, .12)";
    for (let x = 0; x <= snake.cols; x += 1) ctx.fillRect(Math.floor(x * cellWidth), 0, 1, height);
    for (let y = 0; y <= snake.rows; y += 1) ctx.fillRect(0, Math.floor(y * cellHeight), width, 1);

    ctx.fillStyle = "#47693a";
    if (snake.food) {
      const foodX = Math.floor(snake.food.x * cellWidth + cellWidth * .25);
      const foodY = Math.floor(snake.food.y * cellHeight + cellHeight * .25);
      ctx.fillRect(foodX, foodY, Math.max(5, Math.floor(cellWidth * .5)), Math.max(5, Math.floor(cellHeight * .5)));
    }
    ctx.fillStyle = "#334f34";
    snake.body.forEach((part, index) => {
      const insetX = Math.max(3, Math.floor(cellWidth * .15));
      const insetY = Math.max(3, Math.floor(cellHeight * .15));
      ctx.fillRect(Math.floor(part.x * cellWidth + insetX), Math.floor(part.y * cellHeight + insetY), Math.floor(cellWidth - insetX * 2), Math.floor(cellHeight - insetY * 2));
      if (index === 0) {
        ctx.fillStyle = "#213b2d";
        ctx.fillRect(Math.floor(part.x * cellWidth + cellWidth * .26), Math.floor(part.y * cellHeight + cellHeight * .27), Math.max(3, Math.floor(cellWidth * .11)), Math.max(3, Math.floor(cellHeight * .11)));
        ctx.fillRect(Math.floor(part.x * cellWidth + cellWidth * .63), Math.floor(part.y * cellHeight + cellHeight * .27), Math.max(3, Math.floor(cellWidth * .11)), Math.max(3, Math.floor(cellHeight * .11)));
        ctx.fillStyle = "#334f34";
      }
    });

    if (!snake.running && !snake.over) {
      ctx.fillStyle = "rgba(210, 230, 104, .8)";
      ctx.fillRect(width * .29, height * .38, width * .42, height * .24);
      ctx.fillStyle = "#294531";
      ctx.font = "700 18px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillText("PRESS START", width / 2, height * .53);
    } else if (snake.over) {
      ctx.fillStyle = "rgba(187, 207, 89, .86)";
      ctx.fillRect(width * .25, height * .37, width * .5, height * .26);
      ctx.fillStyle = "#294531";
      ctx.font = "700 18px Courier New, monospace";
      ctx.textAlign = "center";
      ctx.fillText("GAME OVER", width / 2, height * .53);
    }
  }

  function renderSnake() {
    if (!els.snakeCanvas) return;
    const ctx = els.snakeCanvas.getContext("2d");
    if (ctx) drawSnakeCanvas(ctx, els.snakeCanvas.width, els.snakeCanvas.height);
  }

  function updateSnakeUI() {
    const score = pad(snake.score);
    if (els.snakeScore) els.snakeScore.textContent = score;
    if (els.snakeLevel) els.snakeLevel.textContent = pad(1 + Math.floor(snake.score / 4));
    if (els.snakeStatus) els.snakeStatus.textContent = snake.over ? "ИГРА ОКОНЧЕНА" : snake.running ? "ИГРАЕТ" : snake.score ? "ПАУЗА" : "ГОТОВА";
    if (els.snakeStatusDot) {
      els.snakeStatusDot.parentElement.classList.toggle("is-paused", !snake.running && !snake.over && snake.score > 0);
      els.snakeStatusDot.parentElement.classList.toggle("is-over", snake.over);
    }
    if (els.snakeStart) {
      const label = snake.running ? "Пауза" : snake.over ? "Новая игра" : snake.score ? "Продолжить" : "Старт игры";
      els.snakeStart.innerHTML = `${label} <span>↗</span>`;
    }
  }

  function renderMessages() {
    if (!els.messageList) return;
    els.messageList.textContent = "";
    state.messages.slice(0, 4).forEach((message) => {
      const item = document.createElement("article");
      item.className = "message-item";
      const top = document.createElement("div");
      top.className = "message-item-top";
      const to = document.createElement("strong");
      to.textContent = message.to || "Без номера";
      const time = document.createElement("span");
      time.textContent = message.time || "--:--";
      top.append(to, time);
      const text = document.createElement("p");
      text.textContent = message.text;
      item.append(top, text);
      els.messageList.append(item);
    });
    updateMessageCount();
  }

  function updateCharacterCount() {
    if (!els.messageBody || !els.charCount) return;
    els.charCount.textContent = `${els.messageBody.value.length} / 160`;
  }

  const tones = {
    nokia: {
      title: "Nokia Tune",
      subtitle: "Grande Valse, знакомая с первого такта",
      notes: [[659, 160], [659, 160], [784, 320], [880, 320], [784, 320], [659, 160], [523, 160], [659, 520], [0, 180], [523, 160], [659, 160], [784, 320], [880, 320], [784, 320], [659, 160], [523, 160], [659, 520]]
    },
    message: {
      title: "Message alert",
      subtitle: "Три коротких пиксельных сигнала",
      notes: [[880, 150], [0, 80], [1175, 170], [0, 80], [880, 150], [0, 210]]
    },
    alarm: {
      title: "Morning alarm",
      subtitle: "Спокойный сигнал доброго утра",
      notes: [[523, 220], [659, 220], [784, 220], [1047, 420], [0, 140], [784, 220], [659, 220], [523, 420]]
    }
  };

  let audioContext = null;
  let playing = false;
  let toneTimers = [];
  let activeNodes = [];
  let visualFrame = null;

  function getAudioContext() {
    if (!audioContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) throw new Error("Web Audio API недоступен");
      audioContext = new AudioContext();
    }
    return audioContext;
  }

  function playNote(frequency, duration) {
    if (!frequency) return;
    const context = getAudioContext();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(frequency, now);
    gain.gain.setValueAtTime(.0001, now);
    gain.gain.exponentialRampToValueAtTime(.075, now + .012);
    gain.gain.setValueAtTime(.075, now + Math.max(.02, duration / 1000 - .055));
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration / 1000);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + duration / 1000 + .02);
    activeNodes.push(oscillator);
    oscillator.addEventListener("ended", () => {
      activeNodes = activeNodes.filter((node) => node !== oscillator);
    });
  }

  function animateVisualizer() {
    if (!playing || !els.visualizer) return;
    const bars = $$("i", els.visualizer);
    const time = performance.now() / 120;
    bars.forEach((bar, index) => {
      const wave = 22 + Math.abs(Math.sin(time + index * .74)) * 58 + Math.abs(Math.cos(time * .62 + index)) * 15;
      bar.style.height = `${Math.min(96, wave)}%`;
    });
    visualFrame = window.requestAnimationFrame(animateVisualizer);
  }

  function stopTone() {
    playing = false;
    toneTimers.forEach((timer) => window.clearTimeout(timer));
    toneTimers = [];
    activeNodes.forEach((node) => {
      try { node.stop(); } catch (error) { /* already stopped */ }
    });
    activeNodes = [];
    if (visualFrame) window.cancelAnimationFrame(visualFrame);
    visualFrame = null;
    if (els.ringToggle) {
      els.ringToggle.classList.remove("is-playing");
      els.ringToggle.setAttribute("aria-label", "Включить рингтон");
      els.ringToggle.innerHTML = "<span>▶</span>";
    }
    if (els.visualizer) {
      els.visualizer.classList.remove("is-playing");
      $$("i", els.visualizer).forEach((bar, index) => {
        bar.style.height = index % 5 === 0 ? "74%" : index % 3 === 0 ? "49%" : "24%";
      });
    }
  }

  async function startTone() {
    try {
      const context = getAudioContext();
      if (context.state === "suspended") await context.resume();
      const notes = tones[state.selectedTone].notes;
      playing = true;
      if (els.ringToggle) {
        els.ringToggle.classList.add("is-playing");
        els.ringToggle.setAttribute("aria-label", "Остановить рингтон");
        els.ringToggle.innerHTML = "<span>■</span>";
      }
      if (els.visualizer) els.visualizer.classList.add("is-playing");
      animateVisualizer();
      let offset = 0;
      notes.forEach(([frequency, duration]) => {
        const timer = window.setTimeout(() => {
          if (playing) playNote(frequency, duration);
        }, offset);
        toneTimers.push(timer);
        offset += duration + 24;
      });
      toneTimers.push(window.setTimeout(() => stopTone(), offset + 160));
    } catch (error) {
      stopTone();
      showToast("Звук недоступен в этом браузере");
    }
  }

  function toggleTone() {
    if (playing) stopTone();
    else startTone();
  }

  function selectTone(name) {
    if (!tones[name]) return;
    stopTone();
    state.selectedTone = name;
    $$(".tone-option").forEach((option) => option.classList.toggle("is-selected", option.dataset.tone === name));
    if (els.ringTitle) els.ringTitle.textContent = tones[name].title;
    if (els.ringSubtitle) els.ringSubtitle.textContent = tones[name].subtitle;
    renderPhoneScreen();
  }

  function focusMessage() {
    setMode("sms");
    if (els.messageBody) {
      els.messageBody.focus();
      els.messageBody.setSelectionRange(els.messageBody.value.length, els.messageBody.value.length);
    }
  }

  function handlePhoneKey(key) {
    const actions = { "2": "up", "4": "left", "6": "right", "8": "down" };
    if (state.activeMode === "snake" && actions[key]) {
      setSnakeDirection(actions[key]);
      return;
    }
    if (key === "5") {
      handlePhoneNav("center");
    } else if (key === "2" || key === "8") {
      cycleMode(key === "2" ? -1 : 1);
    } else if (key === "4" || key === "6") {
      cycleMode(key === "4" ? -1 : 1);
    } else if (key === "0") {
      setMode("home");
    } else if (key === "*") {
      cycleMode(-1);
    } else if (key === "#") {
      cycleMode(1);
    }
  }

  function handlePhoneNav(direction) {
    if (state.activeMode === "snake" && ["up", "down", "left", "right"].includes(direction)) {
      setSnakeDirection(direction);
      return;
    }
    if (direction === "up" || direction === "left") cycleMode(-1);
    if (direction === "down" || direction === "right") cycleMode(1);
    if (direction === "center") {
      if (state.activeMode === "snake") toggleSnake();
      else if (state.activeMode === "sms") focusMessage();
      else if (state.activeMode === "ringtone") toggleTone();
      else cycleMode(1);
    }
  }

  function pressVisual(button) {
    if (!button) return;
    button.classList.add("is-pressed");
    window.setTimeout(() => button.classList.remove("is-pressed"), 130);
  }

  function bindEvents() {
    $$("[data-mode]").forEach((tab) => tab.addEventListener("click", () => setMode(tab.dataset.mode)));
    $$('[data-go-mode]').forEach((button) => {
      button.addEventListener("click", (event) => {
        event.preventDefault();
        setMode(button.dataset.goMode);
      });
    });

    $$('[data-game-direction]').forEach((button) => {
      button.addEventListener("click", () => {
        setSnakeDirection(button.dataset.gameDirection);
        pressVisual(button);
      });
    });

    $$("[data-direction]").forEach((button) => {
      button.addEventListener("click", () => {
        handlePhoneNav(button.dataset.direction);
        pressVisual(button);
      });
    });

    $$("[data-key]").forEach((button) => {
      button.addEventListener("click", () => {
        handlePhoneKey(button.dataset.key);
        pressVisual(button);
      });
    });

    $("#phone-soft-left-button")?.addEventListener("click", () => {
      setMode("home");
      showToast("Главное меню");
    });
    $("#phone-soft-right-button")?.addEventListener("click", () => {
      if (state.activeMode === "snake") toggleSnake();
      else if (state.activeMode === "sms") focusMessage();
      else if (state.activeMode === "ringtone") toggleTone();
      else setMode("snake");
    });
    $("#phone-call-button")?.addEventListener("click", () => {
      showToast("Сеть доступна — это локальное демо");
      pressVisual($("#phone-call-button"));
    });
    $("#phone-end-button")?.addEventListener("click", () => {
      if (playing) stopTone();
      if (snake.running) toggleSnake();
      setMode("home");
      pressVisual($("#phone-end-button"));
    });

    els.snakeStart?.addEventListener("click", toggleSnake);
    $("#snake-reset")?.addEventListener("click", resetSnake);

    els.messageBody?.addEventListener("input", updateCharacterCount);
    els.messageForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = els.messageBody.value.trim();
      const to = els.messageTo.value.trim() || "Неизвестный номер";
      if (!text) {
        els.messageBody.focus();
        showToast("Напишите текст сообщения");
        return;
      }
      state.messages.unshift({ to, text, time: currentTime() });
      state.messages = state.messages.slice(0, 8);
      store.set("nokia3310-messages", state.messages);
      els.messageBody.value = "";
      updateCharacterCount();
      renderMessages();
      renderPhoneScreen();
      showToast("SMS сохранено в локальном архиве");
    });

    els.ringToggle?.addEventListener("click", toggleTone);
    $$("[data-tone]").forEach((button) => button.addEventListener("click", () => selectTone(button.dataset.tone)));

    document.addEventListener("keydown", (event) => {
      const tag = document.activeElement?.tagName;
      const editing = tag === "INPUT" || tag === "TEXTAREA";
      if (editing && event.key !== "Escape") return;
      const numericDirection = { "2": "up", "4": "left", "6": "right", "8": "down" }[event.key];
      if (state.activeMode === "snake" && numericDirection) {
        event.preventDefault();
        setSnakeDirection(numericDirection);
        return;
      }
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
        event.preventDefault();
        handlePhoneNav(event.key.replace("Arrow", "").toLowerCase());
      } else if (event.code === "Space") {
        event.preventDefault();
        if (state.activeMode === "snake") toggleSnake();
        if (state.activeMode === "ringtone") toggleTone();
      } else if (/^[1-4]$/.test(event.key)) {
        setMode(modes[Number(event.key) - 1]);
      } else if (event.key === "Escape") {
        setMode("home");
      }
    });

    window.addEventListener("hashchange", () => {
      const hashMode = window.location.hash.slice(1);
      if (modes.includes(hashMode)) setMode(hashMode);
    });
  }

  function init() {
    updateClock();
    updateDate();
    window.setInterval(updateClock, 10000);
    updateHighScore();
    updateMessageCount();
    renderMessages();
    updateCharacterCount();
    resetSnake();
    bindEvents();
    const initialHash = window.location.hash.slice(1);
    setMode(modes.includes(initialHash) ? initialHash : "home");
  }

  init();
})();
