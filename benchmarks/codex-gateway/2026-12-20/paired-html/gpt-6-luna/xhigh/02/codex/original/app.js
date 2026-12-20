(() => {
  "use strict";

  const screenContent = document.getElementById("screen-content");
  const lcd = document.getElementById("lcd");
  const panelContent = document.getElementById("panel-content");
  const panelKicker = document.getElementById("panel-kicker");
  const panelIndex = document.getElementById("panel-index");
  const leftSoft = document.getElementById("left-soft");
  const rightSoft = document.getElementById("right-soft");
  const modes = ["snake", "sms", "ringtone"];
  const modeNames = { snake: "Змейка", sms: "Сообщения", ringtone: "Рингтон" };
  const menuNames = ["Змейка", "Сообщения", "Рингтон"];

  let screen = "home";
  let menuIndex = 0;
  let smsText = "";
  let smsSent = false;
  let volume = 0.55;
  let audioContext = null;
  let toneRunning = false;
  let toneIndex = 0;
  let toneTimer = null;
  let toneNodes = [];
  let toneStartedAt = 0;
  let toneProgress = 0;
  let snake = [];
  let snakeDirection = { x: 1, y: 0 };
  let nextDirection = { x: 1, y: 0 };
  let food = { x: 14, y: 5 };
  let score = 0;
  let bestScore = 0;
  let snakePaused = false;
  let snakeOver = false;
  let snakeTimer = null;
  let lastMultiKey = "";
  let lastMultiAt = 0;
  let lastMultiIndex = 0;

  const tune = [
    { note: "E5", hz: 659.25, dur: 0.18 }, { note: "D5", hz: 587.33, dur: 0.18 },
    { note: "F#4", hz: 370.00, dur: 0.34 }, { note: "G#4", hz: 415.30, dur: 0.34 },
    { note: "C#5", hz: 554.37, dur: 0.18 }, { note: "B4", hz: 493.88, dur: 0.18 },
    { note: "D4", hz: 293.66, dur: 0.34 }, { note: "E4", hz: 329.63, dur: 0.34 },
    { note: "B4", hz: 493.88, dur: 0.18 }, { note: "A4", hz: 440.00, dur: 0.18 },
    { note: "C#4", hz: 277.18, dur: 0.34 }, { note: "E4", hz: 329.63, dur: 0.34 },
    { note: "A4", hz: 440.00, dur: 0.55 }
  ];
  const russianKeys = {
    "1": [".", ",", "?", "!", "1"],
    "2": ["А", "Б", "В", "Г", "2"],
    "3": ["Д", "Е", "Ё", "Ж", "З", "3"],
    "4": ["И", "Й", "К", "Л", "4"],
    "5": ["М", "Н", "О", "П", "5"],
    "6": ["Р", "С", "Т", "У", "6"],
    "7": ["Ф", "Х", "Ц", "Ч", "7"],
    "8": ["Ш", "Щ", "Ъ", "Ы", "8"],
    "9": ["Ь", "Э", "Ю", "Я", "9"],
    "0": [" "]
  };

  function getClock() {
    return new Intl.DateTimeFormat("ru-RU", { hour: "2-digit", minute: "2-digit" }).format(new Date());
  }

  function getDate() {
    return new Intl.DateTimeFormat("ru-RU", { weekday: "short", day: "numeric", month: "short" }).format(new Date()).replace(".", "");
  }

  function statusMarkup() {
    return '<div class="screen-status"><span class="status-left"><span class="battery"><i></i></span><span>3310</span></span><span class="screen-clock">' + getClock() + '</span></div>';
  }

  function renderScreen() {
    leftSoft.textContent = screen === "home" ? "МЕНЮ" : screen === "menu" ? "ВЫБРАТЬ" : screen === "sms" ? "КУРСОР" : screen === "snake" ? (snakePaused || snakeOver ? "СТАРТ" : "ПАУЗА") : (toneRunning ? "СТОП" : "ИГРАТЬ");
    rightSoft.textContent = screen === "home" ? "ИМЕНА" : "НАЗАД";

    if (screen === "home") {
      screenContent.innerHTML = '<div class="screen-shell standby">' + statusMarkup() +
        '<div class="standby-main"><div class="pixel-logo">NOKIA</div><div class="pixel-divider"></div><div class="standby-time">' + getClock() + '</div><div class="standby-date">' + getDate() + '</div></div>' +
        '<div class="standby-bottom"><span>Нажмите меню</span><span class="signal"><i></i><i></i><i></i><i></i></span></div></div>';
      return;
    }

    if (screen === "menu") {
      const items = menuNames.map((name, index) =>
        '<li class="' + (index === menuIndex ? "selected" : "") + '"><span class="menu-no">' + (index + 1) + '</span><span>' + name + '</span></li>'
      ).join("");
      screenContent.innerHTML = '<div class="screen-shell menu-screen">' + statusMarkup() +
        '<div class="menu-title">Главное меню</div><ul class="menu-list">' + items + '</ul><div class="screen-softrow"><span>ВЫБРАТЬ</span><span>ВЫХОД</span></div></div>';
      return;
    }

    if (screen === "snake") {
      screenContent.innerHTML = '<div class="screen-shell game-screen">' + statusMarkup() +
        '<div class="game-meta"><span>ЗМЕЙКА</span><strong>СЧЁТ <span id="screen-score">' + score + '</span></strong></div>' +
        '<canvas class="game-canvas" id="snake-canvas" width="240" height="120" aria-label="Игровое поле Змейки"></canvas>' +
        '<div class="game-help" id="game-help">' + (snakeOver ? "ИГРА ОКОНЧЕНА · НАЗАД" : snakePaused ? "НАЖМИТЕ ВЫБРАТЬ · СТАРТ" : "СТРЕЛКИ · ВЫБРАТЬ — ПАУЗА") + '</div></div>';
      drawSnake();
      return;
    }

    if (screen === "sms") {
      screenContent.innerHTML = '<div class="screen-shell sms-screen">' + statusMarkup() +
        '<div class="sms-heading"><span>НОВОЕ СООБЩЕНИЕ</span><span>✉</span></div><div class="sms-to"><span>КОМУ</span><strong>МАША</strong></div>' +
        '<textarea class="sms-editor" id="sms-editor" maxlength="160" aria-label="Текст сообщения" placeholder="Напишите сообщение..."></textarea>' +
        '<div class="sms-foot"><span id="screen-count">0 / 160</span><span class="sent-label" id="screen-sent">' + (smsSent ? "ОТПРАВЛЕНО ✓" : "ВЫБРАТЬ · ОТПР.") + '</span></div></div>';
      const editor = document.getElementById("sms-editor");
      editor.value = smsText;
      editor.addEventListener("input", onSmsInput);
      updateSmsCount();
      return;
    }

    if (screen === "ringtone") {
      screenContent.innerHTML = '<div class="screen-shell tone-screen">' + statusMarkup() +
        '<div class="tone-title"><span>МЕЛОДИИ</span><span>01 / 01</span></div><div class="tone-name">Nokia Tune</div>' +
        '<div class="tone-note" id="tone-note">' + (toneRunning ? tune[toneIndex].note : "♪ КЛАССИЧЕСКАЯ") + '</div>' +
        '<canvas class="tone-canvas" id="tone-canvas" width="240" height="54" aria-label="Визуализация мелодии"></canvas>' +
        '<div class="tone-progress"><i id="tone-progress"></i></div><div class="tone-bottom"><span id="tone-label">' + (toneRunning ? "ЗВУЧИТ" : "ГОТОВА К ПРОСЛУШИВАНИЮ") + '</span><span>' + Math.round(volume * 100) + '%</span></div></div>';
      drawTune();
    }
  }

  function renderPanel() {
    if (screen === "home" || screen === "menu") {
      panelKicker.textContent = "НЕМНОГО НОСТАЛЬГИИ";
      panelIndex.textContent = "00";
      panelContent.innerHTML = '<div class="mode-panel"><h2 class="panel-title">Просто связь.<br><em>Никакой суеты.</em></h2>' +
        '<p class="panel-copy">Карманный телефон с характером. Откройте меню и выберите, чем заняться: сыграть партию, отправить сообщение или включить знакомый мотив.</p>' +
        '<div class="panel-rule"></div><div class="panel-statline"><span>01</span> ТРИ ПОВОДА УЛЫБНУТЬСЯ</div>' +
        '<button class="panel-action" id="panel-open" type="button">Открыть меню <span>↗</span></button></div>';
      document.getElementById("panel-open").addEventListener("click", openMenu);
      return;
    }

    if (screen === "snake") {
      panelKicker.textContent = "ИГРА НА ПАРУ МИНУТ";
      panelIndex.textContent = "01";
      panelContent.innerHTML = '<div class="mode-panel"><h2 class="panel-title">Только не<br>врежься в <em>себя.</em></h2>' +
        '<p class="panel-copy">Собирайте точки, растите и постарайтесь не зажать себя в угол. Управляйте стрелками или крестовиной телефона.</p>' +
        '<div class="side-score"><div><strong id="panel-score">' + score + '</strong><small>очки</small></div><div><strong id="panel-best">' + bestScore + '</strong><small>рекорд</small></div></div>' +
        '<button class="panel-action" id="panel-newgame" type="button">' + (snakePaused && !snakeOver ? "Продолжить игру" : "Новая игра") + ' <span>↗</span></button>' +
        '<div class="panel-note">Клавиши ← ↑ → ↓ · пробел — пауза</div></div>';
      document.getElementById("panel-newgame").addEventListener("click", () => {
        if (snakePaused && !snakeOver) {
          snakePaused = false;
          startSnakeLoop();
          renderScreen();
          renderPanel();
        } else {
          resetSnake();
          renderScreen();
          renderPanel();
        }
      });
      return;
    }

    if (screen === "sms") {
      panelKicker.textContent = "СООБЩЕНИЕ ДЛЯ МАШИ";
      panelIndex.textContent = "02";
      panelContent.innerHTML = '<div class="mode-panel"><h2 class="panel-title">Коротко.<br><em>И по делу.</em></h2>' +
        '<p class="panel-copy">Текст можно набрать здесь или на старой доброй клавиатуре. До 160 символов — целая мысль помещается.</p>' +
        '<div class="panel-rule"></div><div class="panel-preview" id="panel-preview"></div>' +
        '<button class="panel-action" id="panel-send" type="button">Отправить SMS <span>↗</span></button>' +
        '<div class="panel-note"><span id="panel-count">0</span> / 160 символов <span class="sent-note" id="panel-sent">' + (smsSent ? " · ОТПРАВЛЕНО ✓" : "") + '</span></div></div>';
      document.getElementById("panel-send").addEventListener("click", sendSms);
      updateSmsPanel();
      return;
    }

    panelKicker.textContent = "ЗВУК ЦЕЛОГО ПОКОЛЕНИЯ";
    panelIndex.textContent = "03";
    panelContent.innerHTML = '<div class="mode-panel"><h2 class="panel-title">Узнали<br>с первых <em>нот?</em></h2>' +
      '<p class="panel-copy">Знаменитая мелодия Nokia, сыгранная электронными импульсами. Нажмите play и чуть прибавьте звук.</p>' +
      '<div class="panel-meter"><i id="panel-meter"></i></div><div class="panel-controls">' +
      '<button class="round-play" id="panel-play" type="button" aria-label="' + (toneRunning ? "Остановить мелодию" : "Включить мелодию") + '">' + (toneRunning ? "■" : "▶") + '</button>' +
      '<label class="volume-control"><span>ТИШЕ</span><input id="volume-slider" type="range" min="0" max="100" value="' + Math.round(volume * 100) + '" aria-label="Громкость рингтона"><span>ГРОМЧЕ</span></label></div>' +
      '<div class="panel-note" id="panel-tone-label">' + (toneRunning ? "Сейчас звучит Nokia Tune" : "Включите мелодию, чтобы услышать её") + '</div></div>';
    document.getElementById("panel-play").addEventListener("click", toggleTone);
    document.getElementById("volume-slider").addEventListener("input", event => {
      volume = Number(event.target.value) / 100;
      renderScreen();
    });
    updateToneProgress();
  }

  function enterMode(mode) {
    stopTone();
    screen = mode;
    menuIndex = Math.max(0, modes.indexOf(mode));
    if (mode === "snake") resetSnake();
    renderScreen();
    renderPanel();
  }

  function openMenu() {
    if (screen === "snake") {
      snakePaused = true;
      stopSnakeLoop();
    }
    if (screen === "ringtone") stopTone();
    menuIndex = Math.max(0, modes.indexOf(screen));
    screen = "menu";
    renderScreen();
    renderPanel();
  }

  function goHome() {
    if (screen === "snake") {
      snakePaused = true;
      stopSnakeLoop();
    }
    if (screen === "ringtone") stopTone();
    screen = "home";
    renderScreen();
    renderPanel();
  }

  function chooseMenu() {
    if (screen !== "menu") return;
    enterMode(modes[menuIndex]);
  }

  function moveMenu(amount) {
    menuIndex = (menuIndex + amount + modes.length) % modes.length;
    renderScreen();
  }

  function onSmsInput(event) {
    smsText = event.target.value.slice(0, 160);
    smsSent = false;
    updateSmsCount();
    updateSmsPanel();
  }

  function updateSmsCount() {
    const count = document.getElementById("screen-count");
    if (count) count.textContent = smsText.length + " / 160";
    const sent = document.getElementById("screen-sent");
    if (sent) sent.textContent = smsSent ? "ОТПРАВЛЕНО ✓" : "ВЫБРАТЬ · ОТПР.";
  }

  function updateSmsPanel() {
    const preview = document.getElementById("panel-preview");
    if (preview) preview.textContent = smsText || "Ваше сообщение появится здесь…";
    const count = document.getElementById("panel-count");
    if (count) count.textContent = String(smsText.length);
    const sent = document.getElementById("panel-sent");
    if (sent) sent.textContent = smsSent ? " · ОТПРАВЛЕНО ✓" : "";
  }

  function sendSms() {
    if (!smsText.trim()) {
      const editor = document.getElementById("sms-editor");
      if (editor) editor.focus();
      return;
    }
    smsSent = true;
    updateSmsCount();
    updateSmsPanel();
  }

  function insertKey(key) {
    const editor = document.getElementById("sms-editor");
    if (!editor) return;
    editor.focus();
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    if (key === "*" || key === "#") {
      if (key === "#") {
        smsText = smsText.toLowerCase() === smsText ? smsText.toUpperCase() : smsText.toLowerCase();
        editor.value = smsText;
      } else {
        smsText = smsText.slice(0, start) + "+" + smsText.slice(end);
        editor.value = smsText;
        editor.setSelectionRange(start + 1, start + 1);
      }
      smsSent = false;
      updateSmsCount();
      updateSmsPanel();
      return;
    }
    const letters = russianKeys[key];
    if (!letters) return;
    const now = Date.now();
    const repeated = key === lastMultiKey && now - lastMultiAt < 850 && start === end && start === lastMultiIndex + 1;
    if (repeated && start > 0) {
      const next = (lastMultiIndexInSet + 1) % letters.length;
      smsText = smsText.slice(0, start - 1) + letters[next] + smsText.slice(end);
      editor.value = smsText;
      editor.setSelectionRange(start, start);
      lastMultiIndexInSet = next;
    } else {
      const char = letters[0];
      smsText = smsText.slice(0, start) + char + smsText.slice(end);
      editor.value = smsText;
      editor.setSelectionRange(start + char.length, start + char.length);
      lastMultiIndexInSet = 0;
    }
    lastMultiKey = key;
    lastMultiAt = now;
    lastMultiIndex = editor.selectionStart - 1;
    smsSent = false;
    updateSmsCount();
    updateSmsPanel();
  }
  let lastMultiIndexInSet = 0;

  function resetSnake() {
    stopSnakeLoop();
    snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
    snakeDirection = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    snakePaused = false;
    snakeOver = false;
    placeFood();
    if (screen === "snake") startSnakeLoop();
  }

  function placeFood() {
    let candidate;
    do {
      candidate = { x: Math.floor(Math.random() * 24), y: Math.floor(Math.random() * 12) };
    } while (snake.some(part => part.x === candidate.x && part.y === candidate.y));
    food = candidate;
  }

  function startSnakeLoop() {
    stopSnakeLoop();
    if (screen === "snake" && !snakePaused && !snakeOver) snakeTimer = window.setInterval(stepSnake, 155);
  }

  function stopSnakeLoop() {
    if (snakeTimer) window.clearInterval(snakeTimer);
    snakeTimer = null;
  }

  function pauseSnake() {
    if (screen !== "snake" || snakeOver) return;
    snakePaused = !snakePaused;
    if (snakePaused) stopSnakeLoop(); else startSnakeLoop();
    renderScreen();
    renderPanel();
  }

  function setDirection(direction) {
    if (screen !== "snake" || snakeOver) return;
    const map = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const target = map[direction];
    if (!target || (target.x === -snakeDirection.x && target.y === -snakeDirection.y)) return;
    nextDirection = target;
    if (snakePaused) {
      snakePaused = false;
      startSnakeLoop();
      renderScreen();
      renderPanel();
    }
  }

  function stepSnake() {
    if (snakePaused || snakeOver || screen !== "snake") return;
    snakeDirection = nextDirection;
    const head = { x: snake[0].x + snakeDirection.x, y: snake[0].y + snakeDirection.y };
    const eats = head.x === food.x && head.y === food.y;
    const body = eats ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.x > 23 || head.y < 0 || head.y > 11 || body.some(part => part.x === head.x && part.y === head.y)) {
      snakeOver = true;
      stopSnakeLoop();
      renderScreen();
      renderPanel();
      return;
    }
    snake.unshift(head);
    if (eats) {
      score += 10;
      bestScore = Math.max(bestScore, score);
      placeFood();
    } else {
      snake.pop();
    }
    drawSnake();
    const screenScore = document.getElementById("screen-score");
    const panelScore = document.getElementById("panel-score");
    const panelBest = document.getElementById("panel-best");
    if (screenScore) screenScore.textContent = String(score);
    if (panelScore) panelScore.textContent = String(score);
    if (panelBest) panelBest.textContent = String(bestScore);
  }

  function drawSnake() {
    const canvas = document.getElementById("snake-canvas");
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "rgba(41,61,35,.12)";
    for (let x = 0; x <= 240; x += 10) {
      context.fillRect(x, 0, 1, 120);
    }
    for (let y = 0; y <= 120; y += 10) {
      context.fillRect(0, y, 240, 1);
    }
    context.fillStyle = "#293d23";
    context.fillRect(food.x * 10 + 2, food.y * 10 + 2, 6, 6);
    snake.forEach((part, index) => {
      context.fillStyle = index === 0 ? "#1d3219" : "#405936";
      context.fillRect(part.x * 10 + 1, part.y * 10 + 1, 8, 8);
      if (index === 0) {
        context.fillStyle = "#b4c77c";
        context.fillRect(part.x * 10 + (snakeDirection.x === 0 ? 2 : 5), part.y * 10 + (snakeDirection.y === 0 ? 2 : 5), 2, 2);
      }
    });
    if (snakePaused || snakeOver) {
      context.fillStyle = "rgba(180,199,124,.82)";
      context.fillRect(55, 42, 130, 36);
      context.fillStyle = "#293d23";
      context.font = "bold 12px monospace";
      context.textAlign = "center";
      context.fillText(snakeOver ? "GAME OVER" : "ПАУЗА", 120, 65);
    }
  }

  function stopTone() {
    toneRunning = false;
    if (toneTimer) window.clearTimeout(toneTimer);
    toneTimer = null;
    toneNodes.forEach(node => {
      try { node.stop(); } catch (_) {}
    });
    toneNodes = [];
    toneProgress = 0;
    if (screen === "ringtone") {
      renderScreen();
      renderPanel();
    }
  }

  function toggleTone() {
    if (toneRunning) {
      stopTone();
      return;
    }
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audioContext) audioContext = new Audio();
    if (audioContext.state === "suspended") audioContext.resume();
    toneRunning = true;
    toneIndex = 0;
    toneProgress = 0;
    toneStartedAt = Date.now();
    renderScreen();
    renderPanel();
    playToneNote();
  }

  function playToneNote() {
    if (!toneRunning || screen !== "ringtone") return;
    const current = tune[toneIndex];
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = "square";
    oscillator.frequency.value = current.hz;
    gain.gain.setValueAtTime(Math.max(.0001, volume * .075), audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + current.dur * .88);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + current.dur);
    toneNodes = [oscillator];
    toneProgress = toneIndex / tune.length;
    updateToneProgress();
    const note = document.getElementById("tone-note");
    if (note) note.textContent = current.note;
    const delay = Math.round(current.dur * 1000);
    toneTimer = window.setTimeout(() => {
      if (!toneRunning) return;
      toneIndex += 1;
      if (toneIndex >= tune.length) {
        toneRunning = false;
        toneProgress = 1;
        renderScreen();
        renderPanel();
        return;
      }
      playToneNote();
    }, delay);
  }

  function updateToneProgress() {
    const progress = document.getElementById("tone-progress");
    if (progress) progress.style.width = Math.round(toneProgress * 100) + "%";
    const meter = document.getElementById("panel-meter");
    if (meter) meter.style.width = Math.round(toneProgress * 100) + "%";
    const label = document.getElementById("tone-label");
    if (label) label.textContent = toneRunning ? "ЗВУЧИТ" : toneProgress === 1 ? "МЕЛОДИЯ ГОТОВА" : "ГОТОВА К ПРОСЛУШИВАНИЮ";
    drawTune();
  }

  function drawTune() {
    const canvas = document.getElementById("tone-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const unit = canvas.width / tune.length;
    tune.forEach((item, index) => {
      const height = 8 + ((item.hz - 250) / 420) * 35;
      const active = toneRunning && index === toneIndex;
      ctx.fillStyle = active ? "#1d3219" : index < toneProgress * tune.length ? "#647c4c" : "rgba(41,61,35,.55)";
      ctx.fillRect(Math.floor(index * unit + 3), Math.floor(canvas.height - height), Math.max(3, Math.floor(unit - 5)), Math.floor(height));
    });
    if (toneRunning) {
      ctx.fillStyle = "#293d23";
      const x = Math.min(canvas.width - 1, Math.floor(toneProgress * canvas.width));
      ctx.fillRect(x, 0, 2, canvas.height);
    }
  }

  function handleNav(direction) {
    if (screen === "menu") {
      if (direction === "up") moveMenu(-1);
      if (direction === "down") moveMenu(1);
      if (direction === "center") chooseMenu();
      return;
    }
    if (screen === "home") {
      if (direction === "up") { openMenu(); moveMenu(-1); }
      else if (direction === "down" || direction === "center") openMenu();
      return;
    }
    if (screen === "snake") {
      if (direction === "center") pauseSnake();
      else setDirection(direction);
      return;
    }
    if (screen === "sms") {
      const editor = document.getElementById("sms-editor");
      if (direction === "center") sendSms();
      else if (editor && direction === "left") editor.setSelectionRange(Math.max(0, editor.selectionStart - 1), Math.max(0, editor.selectionStart - 1));
      else if (editor && direction === "right") editor.setSelectionRange(Math.min(editor.value.length, editor.selectionStart + 1), Math.min(editor.value.length, editor.selectionStart + 1));
      else if (editor && direction === "up") editor.focus();
      return;
    }
    if (screen === "ringtone") {
      if (direction === "center") toggleTone();
      else if (direction === "up" || direction === "down") {
        volume = Math.max(0, Math.min(1, volume + (direction === "up" ? .1 : -.1)));
        renderScreen();
        renderPanel();
      }
    }
  }

  leftSoft.addEventListener("click", () => {
    if (screen === "home") openMenu();
    else if (screen === "menu") chooseMenu();
    else if (screen === "snake") pauseSnake();
    else if (screen === "sms") {
      const editor = document.getElementById("sms-editor");
      if (editor) editor.focus();
    } else toggleTone();
  });
  rightSoft.addEventListener("click", () => {
    if (screen === "menu" || screen !== "home") goHome();
    else openMenu();
  });

  document.querySelectorAll(".nav-key").forEach(button => {
    button.addEventListener("click", () => handleNav(button.dataset.nav));
  });
  document.querySelectorAll(".feature-link").forEach(button => {
    button.addEventListener("click", () => enterMode(button.dataset.mode));
  });
  document.querySelectorAll(".number-key").forEach(button => {
    button.addEventListener("click", () => {
      if (screen === "sms") insertKey(button.dataset.key);
      else if (screen === "home" && button.dataset.key === "1") openMenu();
    });
  });

  window.addEventListener("keydown", event => {
    if (screen === "snake" && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
      event.preventDefault();
      setDirection(event.key.slice(5).toLowerCase());
      return;
    }
    if (event.key === "Escape" || event.key === "Backspace" && screen !== "sms") {
      if (screen !== "home") {
        event.preventDefault();
        goHome();
      }
      return;
    }
    if ((event.key === "Enter" || event.key === " ") && !(event.target instanceof HTMLTextAreaElement) && !(event.target instanceof HTMLInputElement)) {
      event.preventDefault();
      handleNav("center");
    }
  });

  window.setInterval(() => {
    if (screen === "home" || screen === "menu") renderScreen();
  }, 15000);

  renderScreen();
  renderPanel();
})();
