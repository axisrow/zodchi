(() => {
  const app = document.getElementById("app");
  app.innerHTML =
    '<section class="phone" aria-label="Телефон Nokia 3310">' +
      '<div class="antenna" aria-hidden="true"><span></span></div>' +
      '<div class="brand-row">NOKIA <small>3310</small></div>' +
      '<div class="earpiece" aria-hidden="true"></div>' +
      '<div class="screen-bezel"><div class="screen">' +
        '<div class="screen-top"><span id="screen-time">12:00</span><span class="status-icons" aria-label="Сеть и заряд">▮▮▮ ▰</span></div>' +
        '<div id="screen-content" aria-live="polite"></div>' +
      '</div></div>' +
      '<div class="softkeys">' +
        '<button class="softkey" id="soft-left" type="button">Меню</button>' +
        '<div class="center-key" aria-hidden="true"></div>' +
        '<button class="softkey" id="soft-right" type="button">Назад</button>' +
      '</div>' +
      '<div class="controls-row">' +
        '<button class="call-key" type="button" aria-label="Вызов">●</button>' +
        '<div class="dpad" aria-label="Клавиши управления">' +
          '<button class="direction up" data-dir="up" type="button" aria-label="Вверх">▲</button>' +
          '<button class="direction left" data-dir="left" type="button" aria-label="Влево">◀</button>' +
          '<button class="direction ok" type="button" id="select-key" aria-label="Выбрать">OK</button>' +
          '<button class="direction right" data-dir="right" type="button" aria-label="Вправо">▶</button>' +
          '<button class="direction down" data-dir="down" type="button" aria-label="Вниз">▼</button>' +
        '</div>' +
        '<button class="call-key end" type="button" aria-label="Завершить">■</button>' +
      '</div>' +
      '<div class="digit-grid" aria-label="Цифровая клавиатура">' +
        '<button class="digit" type="button" data-key="1"><strong>1</strong><span> </span></button>' +
        '<button class="digit" type="button" data-key="2"><strong>2</strong><span>ABC</span></button>' +
        '<button class="digit" type="button" data-key="3"><strong>3</strong><span>DEF</span></button>' +
        '<button class="digit" type="button" data-key="4"><strong>4</strong><span>GHI</span></button>' +
        '<button class="digit" type="button" data-key="5"><strong>5</strong><span>JKL</span></button>' +
        '<button class="digit" type="button" data-key="6"><strong>6</strong><span>MNO</span></button>' +
        '<button class="digit" type="button" data-key="7"><strong>7</strong><span>PQRS</span></button>' +
        '<button class="digit" type="button" data-key="8"><strong>8</strong><span>TUV</span></button>' +
        '<button class="digit" type="button" data-key="9"><strong>9</strong><span>WXYZ</span></button>' +
        '<button class="digit" type="button" data-key="*"><strong>*</strong><span> </span></button>' +
        '<button class="digit" type="button" data-key="0"><strong>0</strong><span>+</span></button>' +
        '<button class="digit" type="button" data-key="#"><strong>#</strong><span> </span></button>' +
      '</div>' +
    '</section>' +
    '<nav class="mode-dock" aria-label="Функции телефона">' +
      '<button class="mode-button" type="button" data-mode="home" aria-pressed="true">⌂ Главная</button>' +
      '<button class="mode-button" type="button" data-mode="snake" aria-pressed="false">Змейка</button>' +
      '<button class="mode-button" type="button" data-mode="sms" aria-pressed="false">SMS</button>' +
      '<button class="mode-button" type="button" data-mode="ring" aria-pressed="false">Рингтон</button>' +
    '</nav>';

  const screenContent = document.getElementById("screen-content");
  const softLeft = document.getElementById("soft-left");
  const softRight = document.getElementById("soft-right");
  let mode = "home";
  let snakeTimer = null;
  let ringTimer = null;
  let ringPlaying = false;
  let ringIndex = 0;
  let audioContext = null;
  const melody = [659.25, 587.33, 740, 830.61, 554.37, 493.88, 587.33, 659.25, 493.88, 440, 554.37, 659.25, 440];

  function updateClock() {
    document.getElementById("screen-time").textContent =
      new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(new Date());
  }
  updateClock();
  setInterval(updateClock, 30000);

  function setMode(nextMode) {
    stopSnake();
    stopRingtone();
    mode = nextMode;
    renderMode();
  }

  function renderMode() {
    document.querySelectorAll(".mode-button").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    });
    if (mode === "snake") renderSnake();
    else if (mode === "sms") renderSms();
    else if (mode === "ring") renderRingtone();
    else renderHome();

    if (mode === "home") softLeft.textContent = "Меню";
    if (mode === "snake") softLeft.textContent = snake.running ? "Пауза" : "Старт";
    if (mode === "sms") softLeft.textContent = "Фокус";
    if (mode === "ring") softLeft.textContent = ringPlaying ? "Стоп" : "Играть";
    softRight.textContent = "Назад";
  }

  function renderHome() {
    screenContent.innerHTML =
      '<div class="home-screen">' +
        '<div class="pixel-badge" aria-hidden="true">3310</div>' +
        '<div class="home-caption">Привет, Nokia</div>' +
        '<div class="home-hint">Выберите функцию ниже</div>' +
      '</div>';
  }

  let snake = makeSnake();
  function makeSnake() {
    return {
      body: [{ x: 8, y: 5 }, { x: 7, y: 5 }, { x: 6, y: 5 }],
      dir: { x: 1, y: 0 },
      nextDir: { x: 1, y: 0 },
      food: { x: 15, y: 5 },
      score: 0,
      running: false,
      over: false
    };
  }

  function renderSnake() {
    screenContent.innerHTML =
      '<div class="mode-title">Змейка</div>' +
      '<div class="game-meta"><span id="snake-state">Готово</span><span>Счёт: <b id="snake-score">0</b></span></div>' +
      '<canvas class="pixel-canvas" id="snake-canvas" width="168" height="80" aria-label="Игровое поле Змейки"></canvas>' +
      '<div class="screen-actions">' +
        '<button class="screen-button" id="snake-toggle" type="button">Старт</button>' +
        '<button class="screen-button" id="snake-reset" type="button">Заново</button>' +
      '</div><p class="screen-note">Стрелки или крестовина</p>';
    document.getElementById("snake-toggle").addEventListener("click", toggleSnake);
    document.getElementById("snake-reset").addEventListener("click", resetSnake);
    paintSnake();
    updateSnakeLabels();
  }

  function paintSnake() {
    const canvas = document.getElementById("snake-canvas");
    if (!canvas) return;
    const context = canvas.getContext("2d");
    const cell = 8;
    context.fillStyle = "#b7ce98";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "#263b2d";
    snake.body.forEach((part, index) => {
      context.fillRect(part.x * cell + 1, part.y * cell + 1, cell - 2, cell - 2);
      if (index === 0) {
        context.fillStyle = "#b7ce98";
        context.fillRect(part.x * cell + 2, part.y * cell + 2, 1, 1);
        context.fillStyle = "#263b2d";
      }
    });
    context.fillStyle = "#304934";
    context.fillRect(snake.food.x * cell + 1, snake.food.y * cell + 1, cell - 2, cell - 2);
    context.fillRect(snake.food.x * cell + 3, snake.food.y * cell - 1, 2, 3);
    if (snake.over) {
      context.fillStyle = "rgba(195, 213, 166, .88)";
      context.fillRect(18, 30, 132, 20);
      context.fillStyle = "#263b2d";
      context.font = "bold 11px monospace";
      context.textAlign = "center";
      context.fillText("ИГРА ОКОНЧЕНА", 84, 43);
    }
  }

  function updateSnakeLabels() {
    const state = document.getElementById("snake-state");
    const score = document.getElementById("snake-score");
    const toggle = document.getElementById("snake-toggle");
    if (!state) return;
    state.textContent = snake.over ? "Конец игры" : snake.running ? "Игра идет" : "Готово";
    score.textContent = String(snake.score);
    toggle.textContent = snake.running ? "Пауза" : snake.over ? "Еще раз" : "Старт";
    softLeft.textContent = snake.running ? "Пауза" : "Старт";
  }

  function startSnake() {
    if (snake.over) snake = makeSnake();
    if (snake.running) return;
    snake.running = true;
    snakeTimer = setInterval(stepSnake, 155);
    updateSnakeLabels();
    paintSnake();
  }

  function stopSnake() {
    if (snakeTimer) clearInterval(snakeTimer);
    snakeTimer = null;
    snake.running = false;
  }

  function toggleSnake() {
    if (snake.running) {
      stopSnake();
      updateSnakeLabels();
    } else startSnake();
  }

  function resetSnake() {
    stopSnake();
    snake = makeSnake();
    paintSnake();
    updateSnakeLabels();
  }

  function setDirection(name) {
    if (mode !== "snake") return;
    const map = {
      up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
      left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
    };
    const next = map[name];
    if (!next || (next.x === -snake.dir.x && next.y === -snake.dir.y)) return;
    snake.nextDir = next;
  }

  function stepSnake() {
    snake.dir = snake.nextDir;
    const head = { x: snake.body[0].x + snake.dir.x, y: snake.body[0].y + snake.dir.y };
    const ate = head.x === snake.food.x && head.y === snake.food.y;
    const bodyToCheck = ate ? snake.body : snake.body.slice(0, -1);
    if (head.x < 0 || head.x >= 21 || head.y < 0 || head.y >= 10 ||
        bodyToCheck.some((part) => part.x === head.x && part.y === head.y)) {
      snake.over = true;
      stopSnake();
      updateSnakeLabels();
      paintSnake();
      return;
    }
    snake.body.unshift(head);
    if (ate) {
      snake.score += 10;
      let food;
      do {
        food = { x: Math.floor(Math.random() * 21), y: Math.floor(Math.random() * 10) };
      } while (snake.body.some((part) => part.x === food.x && part.y === food.y));
      snake.food = food;
    } else snake.body.pop();
    updateSnakeLabels();
    paintSnake();
  }

  function renderSms() {
    screenContent.innerHTML =
      '<div class="mode-title">Новое SMS</div>' +
      '<form class="sms-form" id="sms-form">' +
        '<label class="sms-label" for="sms-text">Текст сообщения</label>' +
        '<textarea class="sms-input" id="sms-text" maxlength="160" placeholder="Напишите сообщение..."></textarea>' +
        '<div class="sms-footer"><span id="sms-count">0 / 160</span><button class="screen-button" type="submit">Подготовить</button></div>' +
        '<p class="sms-status" id="sms-status" aria-live="polite">Черновик не отправляется.</p>' +
        '<div class="sms-preview" id="sms-preview" hidden></div>' +
      '</form>';
    const form = document.getElementById("sms-form");
    const input = document.getElementById("sms-text");
    const count = document.getElementById("sms-count");
    const status = document.getElementById("sms-status");
    const preview = document.getElementById("sms-preview");
    input.addEventListener("input", () => { count.textContent = input.value.length + " / 160"; });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!input.value.trim()) {
        status.textContent = "Сначала введите текст.";
        preview.hidden = true;
        return;
      }
      status.textContent = "Черновик SMS подготовлен";
      preview.textContent = input.value;
      preview.hidden = false;
    });
  }

  function insertKey(value) {
    const input = document.getElementById("sms-text");
    if (!input || mode !== "sms") return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    input.setRangeText(value, start, end, "end");
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.focus();
  }

  function renderRingtone() {
    screenContent.innerHTML =
      '<div class="mode-title">Классический рингтон</div>' +
      '<div class="game-meta"><span id="ring-state">Готов</span><span>♪ Nokia tune</span></div>' +
      '<canvas class="pixel-canvas" id="ring-canvas" width="168" height="80" aria-label="Визуализатор мелодии"></canvas>' +
      '<div class="screen-actions"><button class="screen-button" id="ring-toggle" type="button">Играть</button></div>' +
      '<p class="screen-note">Нажмите «Играть» для мелодии</p>';
    document.getElementById("ring-toggle").addEventListener("click", toggleRingtone);
    paintRingtone();
    updateRingLabels();
  }

  function paintRingtone() {
    const canvas = document.getElementById("ring-canvas");
    if (!canvas) return;
    const context = canvas.getContext("2d");
    context.fillStyle = "#b7ce98";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = "#91aa7d";
    context.lineWidth = 1;
    for (let y = 16; y < 72; y += 14) {
      context.beginPath();
      context.moveTo(5, y);
      context.lineTo(163, y);
      context.stroke();
    }
    const barWidth = 8;
    for (let i = 0; i < melody.length; i++) {
      const height = 12 + Math.round((melody[i] / 830.61) * 44);
      const x = 5 + i * 12;
      context.fillStyle = ringPlaying && i === ringIndex ? "#1f3a2a" : "#536f4d";
      context.fillRect(x, 72 - height, barWidth, height);
      if (ringPlaying && i === ringIndex) {
        context.fillStyle = "#203328";
        context.fillRect(x + 2, 8, 4, 3);
      }
    }
    context.fillStyle = "#293c2e";
    context.font = "8px monospace";
    context.fillText("E  D  F# G# C# B  D  E  B  A  C# E  A", 5, 78);
  }

  function updateRingLabels() {
    const state = document.getElementById("ring-state");
    const button = document.getElementById("ring-toggle");
    if (state) state.textContent = ringPlaying ? "Играет" : "Готов";
    if (button) button.textContent = ringPlaying ? "Стоп" : "Играть";
    if (mode === "ring") softLeft.textContent = ringPlaying ? "Стоп" : "Играть";
  }

  function playTone(frequency) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    try {
      if (!audioContext) audioContext = new Audio();
      if (audioContext.state === "suspended") audioContext.resume();
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const now = audioContext.currentTime;
      oscillator.type = "square";
      oscillator.frequency.setValueAtTime(frequency, now);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.19);
    } catch (error) {
      // Визуализация продолжает работать, если звук недоступен.
    }
  }

  function toggleRingtone() {
    if (ringPlaying) {
      stopRingtone();
      updateRingLabels();
      paintRingtone();
      return;
    }
    ringPlaying = true;
    playTone(melody[ringIndex]);
    ringTimer = setInterval(() => {
      ringIndex = (ringIndex + 1) % melody.length;
      playTone(melody[ringIndex]);
      paintRingtone();
    }, 210);
    updateRingLabels();
    paintRingtone();
  }

  function stopRingtone() {
    if (ringTimer) clearInterval(ringTimer);
    ringTimer = null;
    ringPlaying = false;
  }

  document.querySelectorAll(".mode-button").forEach((button) => {
    button.addEventListener("click", () => setMode(button.dataset.mode));
  });
  document.querySelectorAll("[data-dir]").forEach((button) => {
    button.addEventListener("click", () => setDirection(button.dataset.dir));
  });
  document.querySelectorAll("[data-key]").forEach((button) => {
    button.addEventListener("click", () => insertKey(button.dataset.key));
  });
  document.getElementById("select-key").addEventListener("click", () => {
    if (mode === "snake") toggleSnake();
    else if (mode === "ring") toggleRingtone();
    else if (mode === "sms") document.getElementById("sms-text").focus();
    else setMode("snake");
  });
  softLeft.addEventListener("click", () => {
    if (mode === "snake") toggleSnake();
    else if (mode === "ring") toggleRingtone();
    else if (mode === "sms") document.getElementById("sms-text").focus();
    else setMode("snake");
  });
  softRight.addEventListener("click", () => setMode("home"));
  document.querySelector(".call-key").addEventListener("click", () => {
    if (mode === "sms") document.getElementById("sms-text").focus();
    else if (mode === "home") setMode("sms");
    else if (mode === "ring") toggleRingtone();
    else toggleSnake();
  });
  document.querySelector(".call-key.end").addEventListener("click", () => setMode("home"));
  document.addEventListener("keydown", (event) => {
    if (mode !== "snake" || event.target.matches("textarea, input")) return;
    const directions = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
    if (directions[event.key]) {
      event.preventDefault();
      setDirection(directions[event.key]);
    } else if (event.code === "Space") {
      event.preventDefault();
      toggleSnake();
    }
  });

  renderMode();
})();
