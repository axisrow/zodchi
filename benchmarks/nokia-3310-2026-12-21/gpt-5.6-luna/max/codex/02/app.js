(() => {
  "use strict";

  const app = document.querySelector("#app");
  if (!app) return;

  app.innerHTML = `
    <div class="app-shell">
      <header class="masthead">
        <div class="masthead-label"><span class="status-dot"></span><span>Digital heritage / pocket edition</span></div>
        <div class="masthead-clock"><span>Local device</span><strong id="topClock">00:00</strong></div>
      </header>

      <main class="layout">
        <section class="phone-column" aria-label="Интерактивный телефон Nokia 3310">
          <div class="phone-label"><span>Model no. 3310</span><span class="model-number">RM-050 / 01</span></div>
          <div class="phone">
            <div class="speaker" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>
            <div class="brand">NOKIA</div>

            <div class="screen-frame">
              <div class="screen-glass">
                <div class="phone-screen" id="phoneScreen">
                  <div class="screen-status">
                    <div class="screen-status-left"><span class="signal" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span id="screenModeLabel">MENU</span></div>
                    <div class="screen-status-left"><span id="screenClock">00:00</span><span class="battery" aria-label="Батарея полная"></span></div>
                  </div>
                  <div class="screen-content" id="screenContent"></div>
                  <div class="screen-softkeys"><span id="screenSoftLeft">MENU</span><span id="screenSoftRight">BACK</span></div>
                </div>
              </div>
            </div>

            <div class="phone-controls">
              <button class="soft-key" id="softLeft" type="button">MENU</button>
              <div class="nav-pad" aria-label="Навигация">
                <button class="nav-key up" type="button" data-nav="up" aria-label="Вверх">▲</button>
                <button class="nav-key left" type="button" data-nav="left" aria-label="Влево">◀</button>
                <button class="nav-key select" type="button" data-nav="select" aria-label="Выбрать">●</button>
                <button class="nav-key right" type="button" data-nav="right" aria-label="Вправо">▶</button>
                <button class="nav-key down" type="button" data-nav="down" aria-label="Вниз">▼</button>
              </div>
              <button class="soft-key" id="softRight" type="button">BACK</button>
            </div>

            <div class="keypad" aria-label="Клавиатура телефона">
              <button class="key" type="button" data-key="1"><span>1</span><small>.,?!</small></button>
              <button class="key" type="button" data-key="2"><span>2</span><small>ABC</small></button>
              <button class="key" type="button" data-key="3"><span>3</span><small>DEF</small></button>
              <button class="key" type="button" data-key="4"><span>4</span><small>GHI</small></button>
              <button class="key" type="button" data-key="5"><span>5</span><small>JKL</small></button>
              <button class="key" type="button" data-key="6"><span>6</span><small>MNO</small></button>
              <button class="key" type="button" data-key="7"><span>7</span><small>PQRS</small></button>
              <button class="key" type="button" data-key="8"><span>8</span><small>TUV</small></button>
              <button class="key" type="button" data-key="9"><span>9</span><small>WXYZ</small></button>
              <button class="key" type="button" data-key="star"><span>*</span><small>SYM</small></button>
              <button class="key" type="button" data-key="0"><span>0</span><small>SPACE</small></button>
              <button class="key" type="button" data-key="hash"><span>#</span><small>ENTER</small></button>
            </div>

            <div class="phone-foot"><span>3310</span><span>Made for messages</span></div>
          </div>
          <div class="phone-caption">Built for the long way home</div>
        </section>

        <section class="console" aria-label="Панель режимов Nokia 3310">
          <div class="console-topline"><span><span class="code">NOKIA</span> // 3310 CONTROL DECK</span><span class="live-pill"><span class="status-dot"></span> ready</span></div>
          <h1>Память,<br><em>которая</em> звенит.</h1>
          <p class="console-intro">Три маленьких режима из эпохи, когда телефон помещался в ладонь, а одно SMS уже было событием. Выберите модуль — экран телефона переключится вместе с ним.</p>

          <div class="mode-tabs" role="tablist" aria-label="Режимы телефона">
            <button class="mode-tab is-active" type="button" data-mode="snake" role="tab" aria-selected="true"><span class="tab-index">01</span><span class="tab-name">Змейка</span></button>
            <button class="mode-tab" type="button" data-mode="sms" role="tab" aria-selected="false"><span class="tab-index">02</span><span class="tab-name">SMS</span></button>
            <button class="mode-tab" type="button" data-mode="ringtone" role="tab" aria-selected="false"><span class="tab-index">03</span><span class="tab-name">Рингтон</span></button>
          </div>

          <article class="module-card">
            <div class="module-top">
              <div><span class="module-code" id="moduleCode">MODE 01 / GAME</span><h2 id="moduleTitle">Змейка</h2></div>
              <div class="module-index" id="moduleIndex">01</div>
            </div>
            <p class="module-description" id="moduleDescription">Собирайте пиксельные яблоки, не врезаясь в стену. Классическая механика, локальный рекорд и управление стрелками или клавишами 2 / 4 / 6 / 8.</p>
            <div class="module-actions" id="moduleActions">
              <button class="primary-action" type="button" data-action="start-snake">Запустить игру</button>
              <button class="secondary-action" type="button" data-action="open-snake">Открыть экран</button>
            </div>
            <div class="module-meta" id="moduleMeta">
              <div class="meta-item"><small>Screen</small><strong>Pixel LCD</strong></div>
              <div class="meta-item"><small>High score</small><strong id="panelScore">000</strong></div>
              <div class="meta-item"><small>Controls</small><strong>2 · 4 · 6 · 8</strong></div>
            </div>
          </article>

          <div class="feature-rail" aria-label="Функции телефона">
            <div class="feature-note"><small>01 / arcade</small><strong>Snake<br>без сети</strong></div>
            <div class="feature-note"><small>02 / compose</small><strong>SMS<br>с T9</strong></div>
            <div class="feature-note"><small>03 / audio</small><strong>Classic<br>ringtone</strong></div>
          </div>
          <div class="help-line">← → меняют режимы · Select запускает · звук генерируется прямо в браузере</div>
        </section>
      </main>

      <footer class="app-footer"><span>RETRO UI / 2000 → <strong>NOW</strong></span><span>NO CLOUD · NO SIM · JUST PIXELS</span></footer>
    </div>
    <div class="toast" id="toast" role="status" aria-live="polite"></div>
  `;

  const screenContent = document.querySelector("#screenContent");
  const screenModeLabel = document.querySelector("#screenModeLabel");
  const screenSoftLeft = document.querySelector("#screenSoftLeft");
  const screenSoftRight = document.querySelector("#screenSoftRight");
  const topClock = document.querySelector("#topClock");
  const screenClock = document.querySelector("#screenClock");
  const moduleCode = document.querySelector("#moduleCode");
  const moduleTitle = document.querySelector("#moduleTitle");
  const moduleIndex = document.querySelector("#moduleIndex");
  const moduleDescription = document.querySelector("#moduleDescription");
  const moduleActions = document.querySelector("#moduleActions");
  const moduleMeta = document.querySelector("#moduleMeta");
  const panelScore = document.querySelector("#panelScore");
  const toast = document.querySelector("#toast");

  const T9 = {
    1: ".,?!1",
    2: "ABC2",
    3: "DEF3",
    4: "GHI4",
    5: "JKL5",
    6: "MNO6",
    7: "PQRS7",
    8: "TUV8",
    9: "WXYZ9"
  };

  const MODES = {
    snake: {
      index: "01",
      code: "MODE 01 / GAME",
      label: "SNAKE",
      title: "Змейка",
      description: "Собирайте пиксельные яблоки, не врезаясь в стену. Классическая механика, локальный рекорд и управление стрелками или клавишами 2 / 4 / 6 / 8.",
      left: "MENU",
      right: "BACK"
    },
    sms: {
      index: "02",
      code: "MODE 02 / MESSAGE",
      label: "SMS",
      title: "Новое SMS",
      description: "Составьте короткое сообщение в духе 2000-х. Нажимайте цифровые клавиши несколько раз для перебора букв T9 или просто печатайте с клавиатуры.",
      left: "DELETE",
      right: "BACK"
    },
    ringtone: {
      index: "03",
      code: "MODE 03 / AUDIO",
      label: "RINGTONE",
      title: "Рингтон",
      description: "Классическая мелодия Nokia оживает как маленький синтезатор: квадратная волна, пиксельный спектр и звук, созданный локально без аудиофайлов.",
      left: "PLAY",
      right: "BACK"
    }
  };

  let currentMode = "snake";
  let toastTimer;
  let clockTimer;
  let smsDraft = "";
  let smsSent = false;
  let t9State = { key: null, index: 0, timer: null, time: 0 };
  let highScore = readHighScore();
  let snake = [];
  let snakeDirection = { x: 1, y: 0 };
  let snakeNextDirection = { x: 1, y: 0 };
  let snakeFood = { x: 13, y: 4 };
  let snakeScore = 0;
  let snakeStatus = "ready";
  let snakeFrame;
  let snakeLastStep = 0;
  let snakeStepRate = 135;
  let ringContext;
  let ringMaster;
  let ringOscillators = [];
  let ringFrame;
  let ringPlaying = false;
  let ringStartedAt = 0;
  let ringTotalDuration = 0;
  let ringEndTimer;
  let ringCurrentNote = -1;

  const ringNotes = [
    { frequency: 659.25, duration: 0.19 },
    { frequency: 587.33, duration: 0.19 },
    { frequency: 739.99, duration: 0.38 },
    { frequency: 659.25, duration: 0.19 },
    { frequency: 587.33, duration: 0.19 },
    { frequency: 493.88, duration: 0.38 },
    { frequency: 659.25, duration: 0.19 },
    { frequency: 739.99, duration: 0.19 },
    { frequency: 830.61, duration: 0.38 },
    { frequency: 739.99, duration: 0.19 },
    { frequency: 659.25, duration: 0.19 },
    { frequency: 587.33, duration: 0.38 }
  ];

  function readHighScore() {
    try {
      return Number.parseInt(localStorage.getItem("nokia3310-high-score"), 10) || 0;
    } catch (error) {
      return 0;
    }
  }

  function saveHighScore() {
    try {
      localStorage.setItem("nokia3310-high-score", String(highScore));
    } catch (error) {
      // Private browsing can disable storage; the in-memory score still works.
    }
  }

  function nowTime() {
    return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(new Date());
  }

  function updateClock() {
    const time = nowTime();
    topClock.textContent = time;
    screenClock.textContent = time;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2400);
  }

  function updateModeTabs() {
    document.querySelectorAll(".mode-tab").forEach((tab) => {
      const active = tab.dataset.mode === currentMode;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", String(active));
    });
  }

  function renderModulePanel() {
    const mode = MODES[currentMode];
    moduleCode.textContent = mode.code;
    moduleTitle.textContent = mode.title;
    moduleIndex.textContent = mode.index;
    moduleDescription.textContent = mode.description;

    if (currentMode === "snake") {
      moduleActions.innerHTML = `
        <button class="primary-action" type="button" data-action="start-snake">${snakeStatus === "running" ? "Пауза" : "Запустить игру"}</button>
        <button class="secondary-action" type="button" data-action="open-snake">Открыть экран</button>
      `;
      moduleMeta.innerHTML = `
        <div class="meta-item"><small>Screen</small><strong>Pixel LCD</strong></div>
        <div class="meta-item"><small>High score</small><strong id="panelScore">${String(highScore).padStart(3, "0")}</strong></div>
        <div class="meta-item"><small>Controls</small><strong>2 · 4 · 6 · 8</strong></div>
      `;
    } else if (currentMode === "sms") {
      moduleActions.innerHTML = `
        <button class="primary-action" type="button" data-action="focus-sms">${smsSent ? "Новое сообщение" : "Печатать SMS"}</button>
        <button class="secondary-action" type="button" data-action="send-sms">Отправить</button>
      `;
      moduleMeta.innerHTML = `
        <div class="meta-item"><small>Input</small><strong>T9 / keyboard</strong></div>
        <div class="meta-item"><small>Characters</small><strong id="panelSmsCount">${smsDraft.length} / 160</strong></div>
        <div class="meta-item"><small>Status</small><strong id="panelSmsState">${smsSent ? "Sent demo" : "Drafting"}</strong></div>
      `;
    } else {
      moduleActions.innerHTML = `
        <button class="primary-action" type="button" data-action="play-ring">${ringPlaying ? "Остановить" : "Проиграть tune"}</button>
        <button class="secondary-action" type="button" data-action="open-ring">Открыть экран</button>
      `;
      moduleMeta.innerHTML = `
        <div class="meta-item"><small>Wave</small><strong>Square 8-bit</strong></div>
        <div class="meta-item"><small>Notes</small><strong>12 / mono</strong></div>
        <div class="meta-item"><small>Engine</small><strong>Web Audio</strong></div>
      `;
    }
  }

  function homeMarkup() {
    return `
      <div class="home-view">
        <div class="home-logo">3310</div>
        <div class="home-subtitle">POCKET CLASSIC / ONLINE</div>
        <div class="home-menu">
          <button class="screen-menu-item is-active" type="button" data-mode="snake"><b>01</b><span>SNAKE</span><small>PLAY</small></button>
          <button class="screen-menu-item" type="button" data-mode="sms"><b>02</b><span>NEW MESSAGE</span><small>WRITE</small></button>
          <button class="screen-menu-item" type="button" data-mode="ringtone"><b>03</b><span>RINGTONE</span><small>LISTEN</small></button>
        </div>
        <div class="screen-hint">SELECT A MODE</div>
      </div>
    `;
  }

  function snakeMarkup() {
    return `
      <div class="mode-screen">
        <div class="mode-title-row"><span>SNAKE</span><span>SCORE <b id="snakeScore">${String(snakeScore).padStart(3, "0")}</b></span></div>
        <canvas id="snakeCanvas" width="252" height="112" aria-label="Пиксельное поле игры Змейка"></canvas>
        <div class="snake-prompt" id="snakePrompt">${snakePromptText()}</div>
      </div>
    `;
  }

  function smsMarkup() {
    return `
      <div class="sms-view">
        <div class="mode-title-row"><span>NEW MESSAGE</span><span>SMS</span></div>
        <textarea id="smsInput" class="sms-textarea" maxlength="160" placeholder="TYPE MESSAGE..." aria-label="Текст SMS">${escapeHtml(smsDraft)}</textarea>
        <div class="sms-meta"><span id="smsCount">${smsDraft.length} / 160</span><span id="smsStatus">${smsSent ? "SENT" : "T9 READY"}</span></div>
        <div class="screen-prompt">TAP KEYS FOR MULTI-TAP</div>
      </div>
    `;
  }

  function ringtoneMarkup() {
    return `
      <div class="ring-view">
        <div class="mode-title-row"><span>RINGTONE</span><span id="ringNoteLabel">12 NOTES</span></div>
        <div class="ring-canvas-wrap"><canvas id="ringCanvas" width="252" height="96" aria-label="Визуализатор рингтона"></canvas></div>
        <div class="ring-status" id="ringStatus">${ringPlaying ? "PLAYING NOKIA TUNE" : "PRESS PLAY / SELECT"}</div>
      </div>
    `;
  }

  function escapeHtml(value) {
    return value.replace(/[&<>'"]/g, (character) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      "'": "&#39;",
      '"': "&quot;"
    }[character]));
  }

  function renderMode(nextMode) {
    if (!MODES[nextMode]) return;
    if (currentMode === "snake" && nextMode !== "snake") stopSnake();
    if (currentMode === "ringtone" && nextMode !== "ringtone") stopRingtone();
    currentMode = nextMode;
    screenModeLabel.textContent = MODES[nextMode].label;
    screenSoftLeft.textContent = MODES[nextMode].left;
    screenSoftRight.textContent = MODES[nextMode].right;
    screenContent.innerHTML = nextMode === "snake" ? snakeMarkup() : nextMode === "sms" ? smsMarkup() : ringtoneMarkup();
    updateModeTabs();
    renderModulePanel();

    if (nextMode === "snake") {
      if (!snake.length) resetSnake();
      drawSnake();
    } else if (nextMode === "ringtone") {
      drawRingtone(performance.now());
    } else {
      bindSmsInput();
    }
  }

  function renderHome() {
    stopSnake();
    stopRingtone();
    currentMode = "home";
    screenModeLabel.textContent = "MENU";
    screenSoftLeft.textContent = "SELECT";
    screenSoftRight.textContent = "EXIT";
    screenContent.innerHTML = homeMarkup();
    document.querySelectorAll(".mode-tab").forEach((tab) => {
      tab.classList.remove("is-active");
      tab.setAttribute("aria-selected", "false");
    });
  }

  function snakePromptText() {
    if (snakeStatus === "running") return "ARROWS / 2 4 6 8 TO MOVE";
    if (snakeStatus === "gameover") return "GAME OVER · SELECT TO RETRY";
    return "PRESS SELECT OR TAP START";
  }

  function resetSnake() {
    snake = [
      { x: 6, y: 4 },
      { x: 5, y: 4 },
      { x: 4, y: 4 },
      { x: 3, y: 4 }
    ];
    snakeDirection = { x: 1, y: 0 };
    snakeNextDirection = { x: 1, y: 0 };
    snakeFood = { x: 13, y: 4 };
    snakeScore = 0;
    snakeStatus = "ready";
    snakeStepRate = 135;
    updateSnakeStats();
  }

  function updateSnakeStats() {
    const scoreText = String(snakeScore).padStart(3, "0");
    const score = document.querySelector("#snakeScore");
    const prompt = document.querySelector("#snakePrompt");
    if (score) score.textContent = scoreText;
    if (prompt) prompt.textContent = snakePromptText();
    const scorePanel = document.querySelector("#panelScore");
    if (scorePanel) scorePanel.textContent = String(highScore).padStart(3, "0");
    if (currentMode === "snake") {
      const startButton = document.querySelector('[data-action="start-snake"]');
      if (startButton) startButton.textContent = snakeStatus === "running" ? "Пауза" : "Запустить игру";
    }
  }

  function startSnake() {
    if (snakeStatus === "running") {
      snakeStatus = "paused";
      cancelAnimationFrame(snakeFrame);
      const prompt = document.querySelector("#snakePrompt");
      if (prompt) prompt.textContent = "PAUSED · SELECT TO CONTINUE";
      updateSnakeStats();
      return;
    }
    if (snakeStatus === "gameover" || !snake.length) resetSnake();
    snakeStatus = "running";
    snakeLastStep = performance.now();
    cancelAnimationFrame(snakeFrame);
    snakeFrame = requestAnimationFrame(snakeLoop);
    updateSnakeStats();
  }

  function snakeLoop(time) {
    if (snakeStatus !== "running") return;
    if (time - snakeLastStep >= snakeStepRate) {
      snakeLastStep = time;
      stepSnake();
      drawSnake();
    }
    snakeFrame = requestAnimationFrame(snakeLoop);
  }

  function stepSnake() {
    snakeDirection = snakeNextDirection;
    const head = snake[0];
    const next = { x: head.x + snakeDirection.x, y: head.y + snakeDirection.y };
    const hitWall = next.x < 0 || next.x >= 18 || next.y < 0 || next.y >= 8;
    const hitSelf = snake.some((part) => part.x === next.x && part.y === next.y);

    if (hitWall || hitSelf) {
      snakeStatus = "gameover";
      if (snakeScore > highScore) {
        highScore = snakeScore;
        saveHighScore();
      }
      updateSnakeStats();
      drawSnake();
      return;
    }

    snake.unshift(next);
    if (next.x === snakeFood.x && next.y === snakeFood.y) {
      snakeScore += 10;
      snakeStepRate = Math.max(75, snakeStepRate - 4);
      placeFood();
      if (snakeScore > highScore) {
        highScore = snakeScore;
        saveHighScore();
      }
    } else {
      snake.pop();
    }
    updateSnakeStats();
  }

  function placeFood() {
    const options = [];
    for (let y = 0; y < 8; y += 1) {
      for (let x = 0; x < 18; x += 1) {
        if (!snake.some((part) => part.x === x && part.y === y)) options.push({ x, y });
      }
    }
    snakeFood = options[Math.floor(Math.random() * options.length)] || { x: 13, y: 4 };
  }

  function setSnakeDirection(x, y) {
    if (snakeStatus === "gameover") return;
    if (snakeStatus === "ready") {
      snakeDirection = { x, y };
      snakeNextDirection = { x, y };
      return;
    }
    if (snakeStatus === "paused") {
      snakeNextDirection = { x, y };
      return;
    }
    if (x + snakeDirection.x === 0 && y + snakeDirection.y === 0) return;
    snakeNextDirection = { x, y };
  }

  function drawSnake() {
    const canvas = document.querySelector("#snakeCanvas");
    if (!canvas) return;
    const context = canvas.getContext("2d");
    const cell = 14;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#c9dfa9";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.strokeStyle = "rgba(25, 55, 43, 0.13)";
    context.lineWidth = 1;
    for (let x = 0; x <= 18; x += 1) {
      context.beginPath();
      context.moveTo(x * cell + 0.5, 0);
      context.lineTo(x * cell + 0.5, 112);
      context.stroke();
    }
    for (let y = 0; y <= 8; y += 1) {
      context.beginPath();
      context.moveTo(0, y * cell + 0.5);
      context.lineTo(252, y * cell + 0.5);
      context.stroke();
    }

    context.fillStyle = "#19372b";
    context.fillRect(snakeFood.x * cell + 3, snakeFood.y * cell + 3, 8, 8);
    context.fillStyle = "#64885d";
    context.fillRect(snakeFood.x * cell + 5, snakeFood.y * cell + 5, 4, 4);

    snake.forEach((part, index) => {
      context.fillStyle = index === 0 ? "#19372b" : "#315945";
      context.fillRect(part.x * cell + 1, part.y * cell + 1, 12, 12);
      if (index === 0) {
        context.fillStyle = "#c9dfa9";
        const eyeX = snakeDirection.x < 0 ? 3 : snakeDirection.x > 0 ? 9 : 4;
        const eyeY = snakeDirection.y < 0 ? 3 : snakeDirection.y > 0 ? 9 : 4;
        context.fillRect(part.x * cell + eyeX, part.y * cell + eyeY, 2, 2);
        if (snakeDirection.x === 0) context.fillRect(part.x * cell + 8, part.y * cell + eyeY, 2, 2);
        if (snakeDirection.y === 0) context.fillRect(part.x * cell + eyeX, part.y * cell + 8, 2, 2);
      }
    });

    if (snakeStatus === "ready" || snakeStatus === "paused" || snakeStatus === "gameover") {
      context.fillStyle = "rgba(201, 223, 169, 0.68)";
      context.fillRect(44, 37, 164, 37);
      context.strokeStyle = "#19372b";
      context.strokeRect(44.5, 37.5, 163, 36);
      context.fillStyle = "#19372b";
      context.font = "bold 11px monospace";
      context.textAlign = "center";
      context.fillText(snakeStatus === "gameover" ? "GAME OVER" : snakeStatus === "paused" ? "PAUSED" : "SNAKE", 126, 53);
      context.font = "bold 7px monospace";
      context.fillText(snakeStatus === "gameover" ? "SELECT TO RETRY" : "SELECT TO START", 126, 65);
    }
  }

  function stopSnake() {
    cancelAnimationFrame(snakeFrame);
    if (snakeStatus === "running" || snakeStatus === "paused") snakeStatus = "ready";
  }

  function bindSmsInput() {
    const input = document.querySelector("#smsInput");
    if (!input) return;
    input.addEventListener("input", () => {
      commitT9();
      smsDraft = input.value;
      smsSent = false;
      updateSmsStats();
    });
  }

  function updateSmsStats() {
    const count = `${smsDraft.length} / 160`;
    const screenCount = document.querySelector("#smsCount");
    const panelCount = document.querySelector("#panelSmsCount");
    const screenStatus = document.querySelector("#smsStatus");
    const panelStatus = document.querySelector("#panelSmsState");
    if (screenCount) screenCount.textContent = count;
    if (panelCount) panelCount.textContent = count;
    if (screenStatus) screenStatus.textContent = smsSent ? "SENT" : "T9 READY";
    if (panelStatus) panelStatus.textContent = smsSent ? "Sent demo" : "Drafting";
    const action = document.querySelector('[data-action="focus-sms"]');
    if (action) action.textContent = smsSent ? "Новое сообщение" : "Печатать SMS";
  }

  function commitT9() {
    clearTimeout(t9State.timer);
    t9State.key = null;
    t9State.index = 0;
    t9State.timer = null;
  }

  function focusSms() {
    const input = document.querySelector("#smsInput");
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }

  function insertT9(key) {
    const input = document.querySelector("#smsInput");
    if (!input) return;
    const letters = T9[key];
    if (!letters) return;
    const time = Date.now();
    if (t9State.key === key && time - t9State.time < 900 && smsDraft.length) {
      t9State.index = (t9State.index + 1) % letters.length;
      smsDraft = smsDraft.slice(0, -1) + letters[t9State.index];
    } else {
      commitT9();
      smsDraft += letters[0];
      t9State.key = key;
      t9State.index = 0;
    }
    t9State.time = time;
    clearTimeout(t9State.timer);
    t9State.timer = setTimeout(commitT9, 900);
    input.value = smsDraft;
    smsSent = false;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    updateSmsStats();
  }

  function insertSmsSymbol(symbol) {
    const input = document.querySelector("#smsInput");
    if (!input) return;
    commitT9();
    smsDraft += symbol;
    smsSent = false;
    input.value = smsDraft;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    updateSmsStats();
  }

  function deleteSmsCharacter() {
    const input = document.querySelector("#smsInput");
    if (!input) return;
    commitT9();
    smsDraft = smsDraft.slice(0, -1);
    smsSent = false;
    input.value = smsDraft;
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
    updateSmsStats();
  }

  function sendSms() {
    commitT9();
    if (!smsDraft.trim()) {
      showToast("Сначала напишите сообщение");
      focusSms();
      return;
    }
    smsSent = true;
    updateSmsStats();
    showToast("SMS отправлено · демо-режим");
  }

  function ensureAudio() {
    if (!ringContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      ringContext = new AudioContext();
      ringMaster = ringContext.createGain();
      ringMaster.gain.value = 0.075;
      ringMaster.connect(ringContext.destination);
    }
    if (ringContext.state === "suspended") ringContext.resume();
    return true;
  }

  function playRingtone() {
    if (ringPlaying) {
      stopRingtone();
      return;
    }
    if (!ensureAudio()) showToast("Аудио недоступно — визуализатор всё равно работает");
    stopRingtone(false);
    ringPlaying = true;
    ringStartedAt = performance.now();
    ringCurrentNote = -1;
    ringTotalDuration = ringNotes.reduce((total, note) => total + note.duration + 0.035, 0);

    if (ringContext && ringMaster) {
      let startAt = ringContext.currentTime + 0.04;
      ringNotes.forEach((note) => {
        const oscillator = ringContext.createOscillator();
        const gain = ringContext.createGain();
        oscillator.type = "square";
        oscillator.frequency.setValueAtTime(note.frequency, startAt);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(1, startAt + 0.012);
        gain.gain.setValueAtTime(0.72, startAt + Math.max(0.02, note.duration - 0.045));
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + note.duration);
        oscillator.connect(gain);
        gain.connect(ringMaster);
        oscillator.start(startAt);
        oscillator.stop(startAt + note.duration + 0.01);
        ringOscillators.push(oscillator);
        startAt += note.duration + 0.035;
      });
    }

    ringEndTimer = setTimeout(() => stopRingtone(), (ringTotalDuration + 0.12) * 1000);
    ringFrame = requestAnimationFrame(ringLoop);
    updateRingUi();
  }

  function stopRingtone(updateUi = true) {
    ringPlaying = false;
    clearTimeout(ringEndTimer);
    cancelAnimationFrame(ringFrame);
    ringOscillators.forEach((oscillator) => {
      try { oscillator.stop(); } catch (error) { /* already stopped */ }
    });
    ringOscillators = [];
    ringCurrentNote = -1;
    if (updateUi) updateRingUi();
  }

  function updateRingUi() {
    const status = document.querySelector("#ringStatus");
    if (status) status.textContent = ringPlaying ? "PLAYING NOKIA TUNE" : "PRESS PLAY / SELECT";
    if (currentMode === "ringtone") {
      const action = document.querySelector('[data-action="play-ring"]');
      if (action) action.textContent = ringPlaying ? "Остановить" : "Проиграть tune";
      drawRingtone(performance.now());
    }
  }

  function ringLoop(time) {
    if (!ringPlaying) return;
    drawRingtone(time);
    ringFrame = requestAnimationFrame(ringLoop);
  }

  function drawRingtone(time) {
    const canvas = document.querySelector("#ringCanvas");
    if (!canvas) return;
    const context = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    context.clearRect(0, 0, width, height);
    context.fillStyle = "#c9dfa9";
    context.fillRect(0, 0, width, height);
    context.strokeStyle = "rgba(25, 55, 43, 0.18)";
    for (let x = 0; x < width; x += 18) {
      context.beginPath();
      context.moveTo(x + 0.5, 0);
      context.lineTo(x + 0.5, height);
      context.stroke();
    }
    for (let y = 0; y < height; y += 16) {
      context.beginPath();
      context.moveTo(0, y + 0.5);
      context.lineTo(width, y + 0.5);
      context.stroke();
    }

    const elapsed = ringPlaying ? (time - ringStartedAt) / 1000 : 0;
    let cursor = 0;
    ringNotes.forEach((note, index) => {
      const noteStart = cursor;
      const noteEnd = cursor + note.duration;
      const active = ringPlaying && elapsed >= noteStart && elapsed < noteEnd;
      if (active) ringCurrentNote = index;
      const barHeight = active ? 65 + Math.sin(time / 95) * 11 : 15 + ((index * 13) % 25);
      const barWidth = 13;
      const x = 5 + index * 20;
      context.fillStyle = active ? "#19372b" : "#64885d";
      context.fillRect(x, height - 11 - barHeight, barWidth, barHeight);
      context.fillStyle = "#c9dfa9";
      context.fillRect(x + 3, height - 8 - barHeight, 3, 3);
      cursor += note.duration + 0.035;
    });

    context.strokeStyle = "#19372b";
    context.lineWidth = 2;
    context.beginPath();
    for (let x = 0; x < width; x += 3) {
      const wave = Math.sin((x + time / 4) * 0.08) * (ringPlaying ? 7 : 2);
      const y = 15 + wave;
      if (x === 0) context.moveTo(x, y); else context.lineTo(x, y);
    }
    context.stroke();

    context.fillStyle = "#19372b";
    context.font = "bold 7px monospace";
    context.textAlign = "left";
    context.fillText(ringPlaying && ringCurrentNote >= 0 ? `NOTE ${String(ringCurrentNote + 1).padStart(2, "0")}` : "READY", 6, 90);
  }

  function handleNavigation(direction) {
    if (currentMode === "snake") {
      const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      if (directions[direction]) {
        setSnakeDirection(...directions[direction]);
        if (snakeStatus === "ready" || snakeStatus === "gameover" || snakeStatus === "paused") startSnake();
      }
      if (direction === "select") startSnake();
    } else if (currentMode === "sms") {
      if (direction === "select") focusSms();
      if (direction === "left") deleteSmsCharacter();
    } else if (currentMode === "ringtone") {
      if (direction === "select") playRingtone();
    } else if (currentMode === "home") {
      const modeNames = ["snake", "sms", "ringtone"];
      const currentIndex = modeNames.indexOf(currentMode);
      const nextIndex = direction === "down" || direction === "right" ? Math.min(modeNames.length - 1, currentIndex + 1) : Math.max(0, currentIndex - 1);
      if (direction === "select") renderMode("snake");
      else if (direction === "down" || direction === "up" || direction === "left" || direction === "right") renderMode(modeNames[nextIndex]);
    }
  }

  app.addEventListener("click", (event) => {
    const modeTarget = event.target.closest("[data-mode]");
    if (modeTarget) {
      renderMode(modeTarget.dataset.mode);
      return;
    }

    const actionTarget = event.target.closest("[data-action]");
    if (actionTarget) {
      const action = actionTarget.dataset.action;
      if (action === "start-snake") {
        if (currentMode !== "snake") renderMode("snake");
        startSnake();
      }
      if (action === "open-snake") renderMode("snake");
      if (action === "focus-sms") {
        if (smsSent) {
          smsDraft = "";
          smsSent = false;
          renderMode("sms");
        }
        focusSms();
      }
      if (action === "send-sms") sendSms();
      if (action === "play-ring") {
        if (currentMode !== "ringtone") renderMode("ringtone");
        playRingtone();
      }
      if (action === "open-ring") renderMode("ringtone");
      return;
    }

    const keyTarget = event.target.closest("[data-key]");
    if (keyTarget) {
      const key = keyTarget.dataset.key;
      if (currentMode === "sms") {
        if (key === "0") insertSmsSymbol(" ");
        else if (key === "star") insertSmsSymbol("*");
        else if (key === "hash") insertSmsSymbol("\n");
        else insertT9(key);
      } else if (currentMode === "snake") {
        const keyDirections = { "2": [0, -1], "4": [-1, 0], "6": [1, 0], "8": [0, 1] };
        if (keyDirections[key]) {
          setSnakeDirection(...keyDirections[key]);
          if (snakeStatus !== "running") startSnake();
        }
      }
      return;
    }

    const navTarget = event.target.closest("[data-nav]");
    if (navTarget) {
      handleNavigation(navTarget.dataset.nav);
      return;
    }

    if (event.target.closest("#softLeft")) {
      if (currentMode === "sms") deleteSmsCharacter(); else if (currentMode === "ringtone") playRingtone(); else renderHome();
    }
    if (event.target.closest("#softRight")) renderHome();
  });

  window.addEventListener("keydown", (event) => {
    const typing = event.target && (event.target.tagName === "TEXTAREA" || event.target.tagName === "INPUT");
    if (event.key === "Escape") {
      renderHome();
      return;
    }
    if (currentMode === "snake") {
      const keyDirections = {
        ArrowUp: [0, -1],
        w: [0, -1],
        W: [0, -1],
        ArrowDown: [0, 1],
        s: [0, 1],
        S: [0, 1],
        ArrowLeft: [-1, 0],
        a: [-1, 0],
        A: [-1, 0],
        ArrowRight: [1, 0],
        d: [1, 0],
        D: [1, 0]
      };
      if (keyDirections[event.key]) {
        event.preventDefault();
        setSnakeDirection(...keyDirections[event.key]);
        if (snakeStatus !== "running") startSnake();
      }
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        startSnake();
      }
    } else if (currentMode === "sms" && !typing) {
      if (T9[event.key]) insertT9(event.key);
      else if (event.key === "0") insertSmsSymbol(" ");
      else if (event.key === "Backspace") deleteSmsCharacter();
      else if (event.key === "*") insertSmsSymbol("*");
      else if (event.key === "#") insertSmsSymbol("\n");
    } else if (currentMode === "ringtone" && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      playRingtone();
    }
  });

  updateClock();
  clockTimer = setInterval(updateClock, 1000);
  resetSnake();
  renderMode("snake");
})();
