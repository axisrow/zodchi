(() => {
  "use strict";

  const screen = document.querySelector("#screen");
  const phone = document.querySelector("#phone");
  const panelContent = document.querySelector("#panelContent");
  const panelStatus = document.querySelector("#panelStatus");
  const topClock = document.querySelector("#topClock");
  const softLeft = document.querySelector("#softLeft");
  const softRight = document.querySelector("#softRight");
  const bestScoreEl = document.querySelector("#bestScore");
  const modeCards = [...document.querySelectorAll(".mode-card")];

  function readBestScore() {
    try { return Number(localStorage.getItem("nokia3310-best") || 0); } catch (_) { return 0; }
  }

  function saveBestScore(score) {
    try { localStorage.setItem("nokia3310-best", String(score)); } catch (_) { /* storage can be disabled */ }
  }

  const state = {
    view: "home",
    homeIndex: 0,
    smsText: "",
    smsSent: false,
    bestScore: readBestScore(),
    snake: null,
    snakeTimer: null,
    tone: { playing: false, note: 0, timer: null, context: null, oscillator: null, animationId: null },
  };

  const menuItems = [
    { title: "ЗМЕЙКА", sub: "ИГРАТЬ", view: "snake" },
    { title: "СООБЩЕНИЯ", sub: "СОЗДАТЬ SMS", view: "sms" },
    { title: "РИНГТОН", sub: "NOKIA TUNE", view: "ringtone" },
  ];

  const pad = (value) => String(value).padStart(2, "0");
  const clock = () => {
    const now = new Date();
    return `${pad(now.getHours())}:${pad(now.getMinutes())}`;
  };
  const escapeHtml = (value) => value.replace(/[&<>'"]/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;",
  }[char]));

  function statusMarkup(label = "12:42") {
    return `<div class="screen-status"><span>${label}</span><span class="status-right"><span class="signal">▂▄▆</span><span class="battery"><i></i></span></span></div>`;
  }

  function render() {
    modeCards.forEach((card) => card.classList.toggle("active", card.dataset.view === state.view));
    bestScoreEl.textContent = String(state.bestScore).padStart(3, "0");
    if (state.view === "home") renderHome();
    if (state.view === "snake") renderSnake();
    if (state.view === "sms") renderSms();
    if (state.view === "ringtone") renderRingtone();
    renderPanel();
  }

  function renderHome() {
    const item = menuItems[state.homeIndex];
    screen.innerHTML = `<div class="screen-body">${statusMarkup(clock())}
      <div class="home-screen">
        <div class="home-logo">NOKIA<small>CONNECTING PEOPLE</small></div>
        <div class="home-menu"><span class="cursor"></span><span>${item.title}</span><span>›</span></div>
      </div>
      <div class="screen-foot"><span>ВЫБОР</span><span>МЕНЮ</span></div>
    </div>`;
    softLeft.textContent = "ВЫБОР";
    softRight.textContent = "МЕНЮ";
    panelStatus.textContent = "READY / HOME SCREEN";
  }

  function renderSnake() {
    const game = state.snake;
    screen.innerHTML = `<div class="screen-body">
      ${statusMarkup("SNAKE  /  01")}
      <div class="snake-meta"><span>SCORE <b id="screenScore">${String(game.score).padStart(3, "0")}</b></span><span>BEST ${String(state.bestScore).padStart(3, "0")}</span></div>
      <canvas class="screen-canvas" id="snakeCanvas" width="160" height="112" aria-label="Игровое поле Змейки"></canvas>
      ${game.running ? "" : `<div class="game-message"><strong>${game.over ? "GAME OVER" : "ЗМЕЙКА"}</strong><span>${game.over ? "OK — ЕЩЁ РАЗ" : "OK — НАЧАТЬ"}</span></div>`}
      <div class="screen-foot"><span>${game.running ? "ПАУЗА" : "ВЫБОР"}</span><span>НАЗАД</span></div>
    </div>`;
    softLeft.textContent = game.running ? "ПАУЗА" : "СТАРТ";
    softRight.textContent = "НАЗАД";
    panelStatus.textContent = game.running ? "LIVE / SNAKE IN PLAY" : game.over ? "GAME OVER / TRY AGAIN" : "STANDBY / SNAKE";
    drawSnake();
  }

  function renderSms() {
    screen.innerHTML = `<div class="screen-body sms-screen">
      ${statusMarkup(state.smsSent ? "SENT  /  SMS" : "NEW MESSAGE")}
      <textarea id="smsInput" maxlength="70" placeholder="Введите сообщение..." aria-label="Текст SMS">${escapeHtml(state.smsText)}</textarea>
      <span class="sms-count"><b id="smsCount">${state.smsText.length}</b>/70</span>
      <div class="screen-foot"><span>${state.smsSent ? "ОТПРАВЛЕНО" : "ОПЦИИ"}</span><span>НАЗАД</span></div>
    </div>`;
    const input = document.querySelector("#smsInput");
    input.addEventListener("input", () => {
      state.smsText = input.value;
      state.smsSent = false;
      const count = document.querySelector("#smsCount");
      if (count) count.textContent = state.smsText.length;
      renderPanel();
    });
    softLeft.textContent = state.smsSent ? "ГОТОВО" : "ОТПРАВИТЬ";
    softRight.textContent = "НАЗАД";
    panelStatus.textContent = state.smsSent ? "SENT / MESSAGE STORED" : "COMPOSE / NEW SMS";
    if (state.smsText.length > 0) {
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }

  function renderRingtone() {
    screen.innerHTML = `<div class="screen-body">
      ${statusMarkup("PROFILE  /  TUNE")}
      <div class="tone-title">NOKIA TUNE <span>♫</span></div>
      <canvas class="tone-canvas" id="toneCanvas" width="160" height="76" aria-label="Визуализатор рингтона"></canvas>
      <div class="tone-state" id="toneState">${state.tone.playing ? "♪  PLAYING  ♪" : "OK — ПРОСЛУШАТЬ"}</div>
      <div class="screen-foot"><span>${state.tone.playing ? "СТОП" : "ИГРАТЬ"}</span><span>НАЗАД</span></div>
    </div>`;
    softLeft.textContent = state.tone.playing ? "СТОП" : "ИГРАТЬ";
    softRight.textContent = "НАЗАД";
    panelStatus.textContent = state.tone.playing ? "AUDIO / NOKIA TUNE PLAYING" : "AUDIO / NOKIA TUNE READY";
    drawTone();
  }

  function renderPanel() {
    if (state.view === "home") {
      panelContent.innerHTML = `<div class="panel-home">
        <div><div class="panel-heading">Добро пожаловать.</div><div class="panel-copy">Три культовых сценария<br>одного легендарного телефона.<br>Выберите пункт меню — экран<br>и кнопки уже готовы.</div></div>
        <div class="panel-list"><div><span>СЕТЬ</span><b>GSM-900</b></div><div><span>БАТАРЕЯ</span><b>████ 82%</b></div><div><span>ПАМЯТЬ</span><b>∞ KB</b></div></div>
      </div>`;
    } else if (state.view === "snake") {
      const game = state.snake;
      panelContent.innerHTML = `<div class="panel-split"><div><div class="panel-heading">Собери всё поле.</div><p>Управление: стрелки или 2 / 4 / 6 / 8.<br>Не врежься в стену или собственный хвост.</p></div><button class="panel-action" data-panel-action="snake">${game.running ? "ПАУЗА" : "ИГРАТЬ"}</button></div><div class="mini-meter">${Array.from({ length: 12 }, () => "<i></i>").join("")}</div>`;
    } else if (state.view === "sms") {
      panelContent.innerHTML = `<div class="panel-split"><div><div class="panel-heading">Сообщение для друга.</div><p>Печатайте прямо на экране<br>или используйте multi-tap.</p></div><button class="panel-action" data-panel-action="send">ОТПРАВИТЬ</button></div><div class="panel-sms-preview">${escapeHtml(state.smsText)}</div>`;
    } else {
      panelContent.innerHTML = `<div class="panel-split"><div><div class="panel-heading">Nokia Tune / sequence 01</div><p>Классический полифонический<br>сигнал. Громкость — у устройства.</p></div><button class="panel-action" data-panel-action="tone">${state.tone.playing ? "СТОП" : "ПРОСЛУШАТЬ"}</button></div><div class="mini-meter tone-meter">${Array.from({ length: 12 }, () => "<i></i>").join("")}</div>`;
    }
    panelContent.querySelectorAll("[data-panel-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.dataset.panelAction;
        if (action === "snake") toggleSnake();
        if (action === "send") sendSms();
        if (action === "tone") toggleTone();
      });
    });
  }

  function enterView(view) {
    stopSnake();
    if (view !== "ringtone") stopTone();
    state.view = view;
    if (view === "snake") newSnake();
    render();
    if (view === "sms") setTimeout(() => document.querySelector("#smsInput")?.focus(), 0);
  }

  function newSnake() {
    state.snake = { body: [{ x: 9, y: 7 }, { x: 8, y: 7 }, { x: 7, y: 7 }], food: { x: 15, y: 6 }, dir: { x: 1, y: 0 }, nextDir: { x: 1, y: 0 }, score: 0, running: false, over: false };
  }

  function startSnake() {
    const game = state.snake;
    if (!game || game.running) return;
    if (game.over) newSnake();
    state.snake.running = true;
    state.snakeTimer = setInterval(tickSnake, 155);
    render();
  }

  function stopSnake() {
    if (state.snakeTimer) clearInterval(state.snakeTimer);
    state.snakeTimer = null;
    if (state.snake) state.snake.running = false;
  }

  function toggleSnake() {
    if (state.snake.running) { stopSnake(); render(); }
    else startSnake();
  }

  function tickSnake() {
    const game = state.snake;
    if (!game || !game.running) return;
    game.dir = game.nextDir;
    const head = { x: game.body[0].x + game.dir.x, y: game.body[0].y + game.dir.y };
    const hitWall = head.x < 0 || head.x >= 20 || head.y < 0 || head.y >= 14;
    const hitSelf = game.body.some((part) => part.x === head.x && part.y === head.y);
    if (hitWall || hitSelf) {
      stopSnake();
      game.over = true;
      if (game.score > state.bestScore) {
        state.bestScore = game.score;
        saveBestScore(state.bestScore);
      }
      render();
      return;
    }
    game.body.unshift(head);
    if (head.x === game.food.x && head.y === game.food.y) {
      game.score += 10;
      game.food = foodSpot(game.body);
      if (game.score > state.bestScore) {
        state.bestScore = game.score;
        saveBestScore(state.bestScore);
      }
    } else game.body.pop();
    drawSnake();
    const scoreEl = document.querySelector("#screenScore");
    if (scoreEl) scoreEl.textContent = String(game.score).padStart(3, "0");
    renderPanel();
  }

  function foodSpot(body) {
    const open = [];
    for (let y = 0; y < 14; y += 1) for (let x = 0; x < 20; x += 1) {
      if (!body.some((part) => part.x === x && part.y === y)) open.push({ x, y });
    }
    return open[Math.floor(Math.random() * open.length)] || { x: 2, y: 2 };
  }

  function drawSnake() {
    const canvas = document.querySelector("#snakeCanvas");
    if (!canvas || !state.snake) return;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#8fa36a";
    ctx.fillRect(0, 0, 160, 112);
    ctx.strokeStyle = "rgba(54,69,43,.3)";
    for (let x = 0; x <= 160; x += 8) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 112); ctx.stroke(); }
    for (let y = 0; y <= 112; y += 8) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(160, y); ctx.stroke(); }
    ctx.fillStyle = "#36452b";
    ctx.fillRect(state.snake.food.x * 8 + 2, state.snake.food.y * 8 + 2, 5, 5);
    state.snake.body.forEach((part, index) => {
      ctx.fillStyle = index === 0 ? "#25351f" : "#4a5b38";
      ctx.fillRect(part.x * 8 + 1, part.y * 8 + 1, 6, 6);
      if (index === 0) {
        ctx.fillStyle = "#a7b67e";
        const eyeX = state.snake.dir.x < 0 ? 2 : state.snake.dir.x > 0 ? 5 : 2;
        const eyeY = state.snake.dir.y < 0 ? 2 : state.snake.dir.y > 0 ? 5 : 2;
        ctx.fillRect(part.x * 8 + eyeX, part.y * 8 + eyeY, 1, 1);
      }
    });
  }

  function setSnakeDirection(x, y) {
    if (state.view !== "snake" || !state.snake) return;
    if (x + state.snake.dir.x !== 0 || y + state.snake.dir.y !== 0) state.snake.nextDir = { x, y };
  }

  const toneNotes = [
    [659, 180], [659, 180], [659, 180], [523, 180], [659, 180], [784, 360], [392, 360],
    [523, 260], [392, 260], [330, 260], [440, 220], [494, 220], [466, 180], [440, 220],
    [392, 180], [659, 180], [784, 180], [880, 220], [698, 180], [784, 180], [659, 220],
    [523, 180], [587, 180], [494, 360],
  ];

  function toggleTone() {
    if (state.tone.playing) stopTone();
    else startTone();
    render();
  }

  function startTone() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    state.tone.context = state.tone.context || new AudioContext();
    state.tone.playing = true;
    state.tone.note = 0;
    playToneNote();
  }

  function playToneNote() {
    if (!state.tone.playing || !state.tone.context) return;
    const [frequency, duration] = toneNotes[state.tone.note];
    const oscillator = state.tone.context.createOscillator();
    const gain = state.tone.context.createGain();
    oscillator.type = "square";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.035, state.tone.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(.001, state.tone.context.currentTime + duration / 1000 - .02);
    oscillator.connect(gain).connect(state.tone.context.destination);
    oscillator.start();
    oscillator.stop(state.tone.context.currentTime + duration / 1000);
    state.tone.oscillator = oscillator;
    state.tone.timer = setTimeout(() => {
      state.tone.note = (state.tone.note + 1) % toneNotes.length;
      if (state.tone.note === 0) { state.tone.playing = false; render(); }
      else playToneNote();
    }, duration);
  }

  function stopTone() {
    if (state.tone.timer) clearTimeout(state.tone.timer);
    state.tone.timer = null;
    if (state.tone.animationId) cancelAnimationFrame(state.tone.animationId);
    state.tone.animationId = null;
    state.tone.playing = false;
    if (state.tone.oscillator) {
      try { state.tone.oscillator.stop(); } catch (_) { /* already stopped */ }
    }
    state.tone.oscillator = null;
  }

  function drawTone() {
    const canvas = document.querySelector("#toneCanvas");
    if (!canvas) return;
    if (state.tone.animationId) cancelAnimationFrame(state.tone.animationId);
    const ctx = canvas.getContext("2d");
    const draw = (time = 0) => {
      if (!document.querySelector("#toneCanvas")) return;
      ctx.fillStyle = "#8fa36a";
      ctx.fillRect(0, 0, 160, 76);
      ctx.strokeStyle = "rgba(54,69,43,.26)";
      for (let x = 0; x < 160; x += 8) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 76); ctx.stroke(); }
      ctx.strokeStyle = "#36452b";
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < 160; x += 2) {
        const note = toneNotes[Math.floor(x / 8) % toneNotes.length][0];
        const amplitude = 5 + (note % 70) / 8;
        const y = 38 + Math.sin(x * .22 + time * .004) * amplitude * (state.tone.playing ? 1 : .35);
        if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
      for (let i = 0; i < toneNotes.length && i < 16; i += 1) {
        const bar = 8 + (toneNotes[i][0] % 42);
        ctx.fillStyle = i === state.tone.note && state.tone.playing ? "#25351f" : "#4a5b38";
        ctx.fillRect(i * 10 + 2, 70 - bar / 2, 5, bar / 2);
      }
      if (state.view === "ringtone") state.tone.animationId = requestAnimationFrame(draw);
    };
    state.tone.animationId = requestAnimationFrame(draw);
  }

  function sendSms() {
    if (!state.smsText.trim()) return;
    state.smsSent = true;
    render();
  }

  function multiTap(digit) {
    if (state.view !== "sms") return;
    state.smsSent = false;
    const chars = { 2: "ABC", 3: "DEF", 4: "GHI", 5: "JKL", 6: "MNO", 7: "PQRS", 8: "TUV", 9: "WXYZ" }[digit];
    if (digit === 0) { state.smsText += " "; renderSms(); renderPanel(); return; }
    if (!chars) { state.smsText += String(digit); renderSms(); renderPanel(); return; }
    const now = Date.now();
    if (state.lastTap?.digit === digit && now - state.lastTap.time < 900 && state.smsText.length) {
      const current = state.smsText.slice(-1).toUpperCase();
      const next = chars[(chars.indexOf(current) + 1) % chars.length];
      state.smsText = state.smsText.slice(0, -1) + next;
    } else state.smsText += chars[0];
    state.lastTap = { digit, time: now };
    renderSms();
    renderPanel();
  }

  function handleNav(key) {
    if (state.view === "home") {
      if (key === "up") state.homeIndex = (state.homeIndex + menuItems.length - 1) % menuItems.length;
      if (key === "down") state.homeIndex = (state.homeIndex + 1) % menuItems.length;
      if (key === "ok" || key === "right") enterView(menuItems[state.homeIndex].view);
      render();
      return;
    }
    if (state.view === "snake") {
      if (key === "up") setSnakeDirection(0, -1);
      if (key === "down") setSnakeDirection(0, 1);
      if (key === "left") setSnakeDirection(-1, 0);
      if (key === "right") setSnakeDirection(1, 0);
      if (key === "ok") toggleSnake();
      return;
    }
    if (state.view === "ringtone" && key === "ok") toggleTone();
  }

  function back() {
    if (state.view !== "home") enterView("home");
  }

  document.querySelectorAll("[data-view]").forEach((button) => button.addEventListener("click", () => enterView(button.dataset.view)));
  document.querySelectorAll("[data-key]").forEach((button) => button.addEventListener("click", () => {
    button.classList.add("active");
    setTimeout(() => button.classList.remove("active"), 120);
    handleNav(button.dataset.key);
  }));
  document.querySelectorAll("[data-digit]").forEach((button) => button.addEventListener("click", () => {
    button.classList.add("active");
    setTimeout(() => button.classList.remove("active"), 120);
    multiTap(Number(button.dataset.digit));
  }));
  document.querySelector("[data-action='soft-left']").addEventListener("click", () => {
    if (state.view === "home") enterView(menuItems[state.homeIndex].view);
    else if (state.view === "snake") toggleSnake();
    else if (state.view === "sms") sendSms();
    else toggleTone();
  });
  document.querySelector("[data-action='soft-right']").addEventListener("click", back);
  document.querySelector("[data-action='star']").addEventListener("click", () => { if (state.view === "sms") { state.smsText += "*"; renderSms(); renderPanel(); } });
  document.querySelector("[data-action='hash']").addEventListener("click", () => { if (state.view === "sms") { state.smsText += "#"; renderSms(); renderPanel(); } });

  document.addEventListener("keydown", (event) => {
    const keyMap = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", Enter: "ok" };
    const typingSms = state.view === "sms" && document.activeElement?.id === "smsInput";
    if (keyMap[event.key] && !typingSms) {
      event.preventDefault();
      handleNav(keyMap[event.key]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      back();
    } else if (state.view === "snake" && ["w", "a", "s", "d"].includes(event.key.toLowerCase())) {
      const direction = { w: [0, -1], a: [-1, 0], s: [0, 1], d: [1, 0] }[event.key.toLowerCase()];
      setSnakeDirection(...direction);
    } else if (state.view === "sms" && /^[0-9]$/.test(event.key) && document.activeElement?.id !== "smsInput") {
      multiTap(Number(event.key));
    }
  });

  setInterval(() => { topClock.textContent = clock(); if (state.view === "home") renderHome(); }, 1000);
  newSnake();
  render();
})();
