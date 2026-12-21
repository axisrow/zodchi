(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));

  const storageKeys = {
    sms: 'nokia3310-sms-draft',
    highScore: 'nokia3310-snake-high-score'
  };

  const modes = ['home', 'snake', 'sms', 'ringtone'];
  const featureModes = ['snake', 'sms', 'ringtone'];
  const modeLabels = {
    home: 'ГОТОВ',
    snake: 'ЗМЕЙКА',
    sms: 'SMS',
    ringtone: 'РИНГТОН'
  };

  const refs = {
    phoneScreen: $('#phoneScreen'),
    screenTitle: $('#screenTitle'),
    screenTime: $('#screenTime'),
    screenSoftLeft: $('#screenSoftLeft'),
    screenSoftRight: $('#screenSoftRight'),
    homeItems: $$('.home-menu-item'),
    screenViews: $$('.screen-view'),
    modeTabs: $$('.mode-tab'),
    panels: $$('.mode-panel'),
    softLeft: $('#softLeft'),
    softRight: $('#softRight'),
    navButtons: $$('.nav-button'),
    phoneKeys: $$('.phone-key'),
    callButton: $('#callButton'),
    endButton: $('#endButton'),
    toast: $('#toast'),

    snakeCanvas: $('#snakeCanvas'),
    snakeOverlay: $('#snakeOverlay'),
    snakeOverlayTitle: $('#snakeOverlayTitle'),
    snakeOverlaySub: $('#snakeOverlaySub'),
    screenSnakeScore: $('#screenSnakeScore'),
    screenSnakeStatus: $('#screenSnakeStatus'),
    snakeScore: $('#snakeScore'),
    snakeHigh: $('#snakeHigh'),
    snakeLevel: $('#snakeLevel'),
    snakeStatusPill: $('#snakeStatusPill'),
    snakeStart: $('#snakeStart'),
    snakePause: $('#snakePause'),
    snakeReset: $('#snakeReset'),

    smsRecipient: $('#smsRecipient'),
    screenRecipient: $('#screenRecipient'),
    smsComposer: $('#smsComposer'),
    smsScreenInput: $('#smsScreenInput'),
    smsCount: $('#smsCount'),
    screenSmsCount: $('#screenSmsCount'),
    saveDraft: $('#saveDraft'),
    clearDraft: $('#clearDraft'),
    smsNotice: $('#smsNotice'),
    quickTextButtons: $$('.quick-text'),

    ringtoneCanvas: $('#ringtoneCanvas'),
    ringtonePanelCanvas: $('#ringtonePanelCanvas'),
    ringtoneToggle: $('#ringtoneToggle'),
    ringtoneReplay: $('#ringtoneReplay'),
    toneNote: $('#toneNote'),
    toneStep: $('#toneStep'),
    toneStatusPill: $('#toneStatusPill'),
    screenToneNote: $('#screenToneNote'),
    screenToneStatus: $('#screenToneStatus')
  };

  const safeStorageGet = (key) => {
    try {
      return window.localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  };

  const safeStorageSet = (key, value) => {
    try {
      window.localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  };

  const storedDraft = (() => {
    const raw = safeStorageGet(storageKeys.sms);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  })();

  const state = {
    mode: 'home',
    homeIndex: 0,
    sms: {
      recipient: storedDraft && typeof storedDraft.recipient === 'string' ? storedDraft.recipient : '+7 900 331-10-10',
      text: storedDraft && typeof storedDraft.text === 'string' ? storedDraft.text.slice(0, 160) : '',
      activeInput: refs.smsScreenInput,
      lastKey: null,
      lastTapAt: 0,
      lastCursor: 0
    },
    snake: {
      cols: 24,
      rows: 14,
      body: [],
      direction: { x: 1, y: 0 },
      nextDirection: { x: 1, y: 0 },
      food: { x: 16, y: 7 },
      score: 0,
      highScore: Number(safeStorageGet(storageKeys.highScore)) || 0,
      speed: 145,
      timer: null,
      running: false,
      paused: false,
      gameOver: false
    },
    tone: {
      playing: false,
      starting: false,
      index: 0,
      timer: null,
      context: null,
      oscillator: null
    }
  };

  const ringtoneSequence = [
    { note: 'E5', frequency: 659.25, duration: .16 },
    { note: 'D5', frequency: 587.33, duration: .16 },
    { note: 'F#5', frequency: 739.99, duration: .16 },
    { note: 'G#5', frequency: 830.61, duration: .16 },
    { note: 'C#6', frequency: 1108.73, duration: .36 },
    { note: 'B5', frequency: 987.77, duration: .32 },
    { note: 'D5', frequency: 587.33, duration: .16 },
    { note: 'E5', frequency: 659.25, duration: .16 },
    { note: 'F#5', frequency: 739.99, duration: .16 },
    { note: 'B5', frequency: 987.77, duration: .32 },
    { note: 'A5', frequency: 880.00, duration: .32 },
    { note: 'C#6', frequency: 1108.73, duration: .16 },
    { note: 'E5', frequency: 659.25, duration: .16 },
    { note: 'A5', frequency: 880.00, duration: .32 },
    { note: 'E5', frequency: 659.25, duration: .16 },
    { note: 'D5', frequency: 587.33, duration: .16 },
    { note: 'F#5', frequency: 739.99, duration: .16 },
    { note: 'G#5', frequency: 830.61, duration: .16 },
    { note: 'B5', frequency: 987.77, duration: .32 },
    { note: 'A5', frequency: 880.00, duration: .32 },
    { note: 'C#6', frequency: 1108.73, duration: .16 },
    { note: 'E5', frequency: 659.25, duration: .16 },
    { note: 'A5', frequency: 880.00, duration: .32 },
    { note: 'E5', frequency: 659.25, duration: .16 },
    { note: 'D5', frequency: 587.33, duration: .16 },
    { note: 'F#5', frequency: 739.99, duration: .16 },
    { note: 'G#5', frequency: 830.61, duration: .16 },
    { note: 'C#6', frequency: 1108.73, duration: .55 }
  ];

  function showToast(message) {
    refs.toast.textContent = message;
    refs.toast.classList.add('is-visible');
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => refs.toast.classList.remove('is-visible'), 2600);
  }

  function updateClock() {
    const now = new Date();
    refs.screenTime.textContent = now.toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function setMode(mode) {
    if (!modes.includes(mode)) return;

    const previousMode = state.mode;
    if (previousMode === 'snake' && mode !== 'snake' && state.snake.running) {
      pauseSnake();
    }

    state.mode = mode;
    refs.phoneScreen.className = `phone-screen mode-${mode}`;
    refs.screenTitle.textContent = modeLabels[mode];

    refs.screenViews.forEach((view) => {
      view.classList.toggle('is-active', view.id === `${mode}View`);
    });

    refs.panels.forEach((panel) => {
      panel.classList.toggle('is-active', panel.dataset.panel === mode);
    });

    refs.modeTabs.forEach((tab) => {
      const active = tab.dataset.mode === mode;
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-current', active ? 'page' : 'false');
    });

    const softLabels = {
      home: ['МЕНЮ', 'ВЫБРАТЬ'],
      snake: ['СТАРТ', 'НАЗАД'],
      sms: ['ОПЦИИ', 'НАЗАД'],
      ringtone: ['ИГРАТЬ', 'НАЗАД']
    }[mode];
    refs.softLeft.textContent = softLabels[0];
    refs.softRight.textContent = softLabels[1];
    refs.screenSoftLeft.textContent = softLabels[0];
    refs.screenSoftRight.textContent = softLabels[1];

    if (mode === 'home') updateHomeSelection();
    if (mode === 'snake') {
      drawSnake();
      updateSnakeUI();
    }
    if (mode === 'sms') updateSmsUI();
    if (mode === 'ringtone') updateToneUI();
  }

  function updateHomeSelection() {
    refs.homeItems.forEach((item, index) => {
      item.classList.toggle('is-selected', index === state.homeIndex);
    });
  }

  function openSelectedHomeMode() {
    setMode(featureModes[state.homeIndex]);
  }

  function cycleHomeSelection(delta) {
    state.homeIndex = (state.homeIndex + delta + featureModes.length) % featureModes.length;
    updateHomeSelection();
  }

  function cycleFeatureMode(delta) {
    const currentIndex = Math.max(0, featureModes.indexOf(state.mode));
    setMode(featureModes[(currentIndex + delta + featureModes.length) % featureModes.length]);
  }

  function handleNavigation(action) {
    if (state.mode === 'home') {
      if (action === 'up' || action === 'left') cycleHomeSelection(-1);
      if (action === 'down' || action === 'right') cycleHomeSelection(1);
      if (action === 'select') openSelectedHomeMode();
      return;
    }

    if (state.mode === 'snake') {
      if (action === 'up') setSnakeDirection(0, -1);
      if (action === 'down') setSnakeDirection(0, 1);
      if (action === 'left') setSnakeDirection(-1, 0);
      if (action === 'right') setSnakeDirection(1, 0);
      if (action === 'select') toggleSnake();
      return;
    }

    if (action === 'left') cycleFeatureMode(-1);
    if (action === 'right') cycleFeatureMode(1);
    if (action === 'select') {
      if (state.mode === 'sms') {
        refs.smsScreenInput.focus();
        state.sms.activeInput = refs.smsScreenInput;
      } else if (state.mode === 'ringtone') {
        toggleRingtone();
      }
    }
  }

  function handleSoftLeft() {
    if (state.mode === 'home') {
      openSelectedHomeMode();
    } else if (state.mode === 'snake') {
      toggleSnake();
    } else if (state.mode === 'sms') {
      refs.smsScreenInput.focus();
      state.sms.activeInput = refs.smsScreenInput;
      showToast('Пишите на экране или используйте T9');
    } else {
      toggleRingtone();
    }
  }

  function handleSoftRight() {
    if (state.mode !== 'home') setMode('home');
  }

  function resetSnake() {
    window.clearTimeout(state.snake.timer);
    state.snake.timer = null;
    state.snake.body = [
      { x: 8, y: 7 },
      { x: 7, y: 7 },
      { x: 6, y: 7 }
    ];
    state.snake.direction = { x: 1, y: 0 };
    state.snake.nextDirection = { x: 1, y: 0 };
    state.snake.food = { x: 17, y: 7 };
    state.snake.score = 0;
    state.snake.speed = 145;
    state.snake.running = false;
    state.snake.paused = false;
    state.snake.gameOver = false;
    updateSnakeUI();
    drawSnake();
  }

  function placeSnakeFood() {
    let candidate;
    do {
      candidate = {
        x: Math.floor(Math.random() * state.snake.cols),
        y: Math.floor(Math.random() * state.snake.rows)
      };
    } while (state.snake.body.some((segment) => segment.x === candidate.x && segment.y === candidate.y));
    state.snake.food = candidate;
  }

  function startSnake() {
    if (state.snake.gameOver) resetSnake();
    if (state.snake.running && !state.snake.paused) return;
    state.snake.running = true;
    state.snake.paused = false;
    state.snake.gameOver = false;
    refs.snakeOverlay.classList.add('is-hidden');
    updateSnakeUI();
    scheduleSnakeTick();
  }

  function pauseSnake() {
    if (!state.snake.running) return;
    window.clearTimeout(state.snake.timer);
    state.snake.timer = null;
    state.snake.running = false;
    state.snake.paused = true;
    refs.snakeOverlayTitle.textContent = 'ПАУЗА';
    refs.snakeOverlaySub.textContent = 'OK или старт — продолжить';
    refs.snakeOverlay.classList.remove('is-hidden');
    updateSnakeUI();
  }

  function toggleSnake() {
    if (state.snake.running && !state.snake.paused) pauseSnake();
    else startSnake();
  }

  function scheduleSnakeTick() {
    window.clearTimeout(state.snake.timer);
    if (!state.snake.running || state.snake.paused) return;
    state.snake.timer = window.setTimeout(() => {
      tickSnake();
      scheduleSnakeTick();
    }, state.snake.speed);
  }

  function tickSnake() {
    const next = {
      x: state.snake.body[0].x + state.snake.nextDirection.x,
      y: state.snake.body[0].y + state.snake.nextDirection.y
    };
    const isEating = next.x === state.snake.food.x && next.y === state.snake.food.y;
    const bodyToCheck = isEating ? state.snake.body : state.snake.body.slice(0, -1);
    const hitWall = next.x < 0 || next.x >= state.snake.cols || next.y < 0 || next.y >= state.snake.rows;
    const hitBody = bodyToCheck.some((segment) => segment.x === next.x && segment.y === next.y);

    if (hitWall || hitBody) {
      finishSnake();
      return;
    }

    state.snake.direction = { ...state.snake.nextDirection };
    state.snake.body.unshift(next);

    if (isEating) {
      state.snake.score += 10;
      state.snake.speed = Math.max(78, 145 - Math.floor(state.snake.score / 40) * 7);
      if (state.snake.score > state.snake.highScore) {
        state.snake.highScore = state.snake.score;
        safeStorageSet(storageKeys.highScore, String(state.snake.highScore));
      }
      placeSnakeFood();
    } else {
      state.snake.body.pop();
    }

    updateSnakeUI();
    drawSnake();
  }

  function finishSnake() {
    window.clearTimeout(state.snake.timer);
    state.snake.timer = null;
    state.snake.running = false;
    state.snake.paused = false;
    state.snake.gameOver = true;
    refs.snakeOverlayTitle.textContent = 'ИГРА ОКОНЧЕНА';
    refs.snakeOverlaySub.textContent = `${String(state.snake.score).padStart(3, '0')} очков · OK повторить`;
    refs.snakeOverlay.classList.remove('is-hidden');
    updateSnakeUI();
    drawSnake();
  }

  function setSnakeDirection(x, y) {
    if (x === -state.snake.nextDirection.x && y === -state.snake.nextDirection.y) return;
    state.snake.nextDirection = { x, y };
    if (!state.snake.running && !state.snake.gameOver) startSnake();
  }

  function updateSnakeUI() {
    const score = String(state.snake.score).padStart(3, '0');
    const high = String(state.snake.highScore).padStart(3, '0');
    const level = String(Math.min(9, 1 + Math.floor(state.snake.score / 50))).padStart(2, '0');
    refs.screenSnakeScore.textContent = score;
    refs.screenSnakeStatus.textContent = state.snake.gameOver ? 'КОНЕЦ' : state.snake.running ? 'ИГРАЕТ' : state.snake.paused ? 'ПАУЗА' : 'ГОТОВ';
    refs.snakeScore.textContent = score;
    refs.snakeHigh.textContent = high;
    refs.snakeLevel.textContent = level;

    let status = 'ГОТОВА';
    let startText = 'Начать игру';
    if (state.snake.running) {
      status = 'ИГРАЕТ';
      startText = 'Игра идёт';
    } else if (state.snake.paused) {
      status = 'ПАУЗА';
      startText = 'Продолжить';
    } else if (state.snake.gameOver) {
      status = 'GAME OVER';
      startText = 'Заново';
    }
    refs.snakeStatusPill.textContent = status;
    refs.snakeStart.innerHTML = `<span>▶</span> ${startText}`;
    refs.snakePause.textContent = state.snake.paused ? 'Продолжить' : 'Пауза';
  }

  function drawSnake() {
    const canvas = refs.snakeCanvas;
    if (!canvas) return;
    const context = canvas.getContext('2d');
    const cellWidth = canvas.width / state.snake.cols;
    const cellHeight = canvas.height / state.snake.rows;

    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#b7cca2';
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.strokeStyle = 'rgba(33, 56, 46, .10)';
    context.lineWidth = 1;
    for (let x = 1; x < state.snake.cols; x += 1) {
      context.beginPath();
      context.moveTo(x * cellWidth + .5, 0);
      context.lineTo(x * cellWidth + .5, canvas.height);
      context.stroke();
    }
    for (let y = 1; y < state.snake.rows; y += 1) {
      context.beginPath();
      context.moveTo(0, y * cellHeight + .5);
      context.lineTo(canvas.width, y * cellHeight + .5);
      context.stroke();
    }

    const foodX = state.snake.food.x * cellWidth;
    const foodY = state.snake.food.y * cellHeight;
    context.fillStyle = '#21382e';
    context.fillRect(foodX + 3, foodY + 2, Math.max(4, cellWidth - 6), Math.max(5, cellHeight - 4));
    context.fillStyle = '#5d8667';
    context.fillRect(foodX + 4, foodY + 1, 2, 2);

    state.snake.body.slice().reverse().forEach((segment, reverseIndex) => {
      const isHead = reverseIndex === state.snake.body.length - 1;
      const x = segment.x * cellWidth;
      const y = segment.y * cellHeight;
      context.fillStyle = isHead ? '#21382e' : '#40684d';
      context.fillRect(x + 1, y + 1, cellWidth - 2, cellHeight - 2);
      if (isHead) {
        context.fillStyle = '#b7cca2';
        const eyeX = state.snake.direction.x < 0 ? x + 3 : x + cellWidth - 4;
        const eyeY = state.snake.direction.y < 0 ? y + 3 : y + 3;
        context.fillRect(eyeX, eyeY, 1.5, 1.5);
        if (state.snake.direction.y === 0) context.fillRect(eyeX, y + cellHeight - 5, 1.5, 1.5);
      }
    });
  }

  function setSmsValue(source, fromT9 = false) {
    const value = source.value.slice(0, 160);
    if (source.value !== value) source.value = value;
    state.sms.text = value;
    state.sms.activeInput = source;
    if (source !== refs.smsComposer && refs.smsComposer.value !== value) refs.smsComposer.value = value;
    if (source !== refs.smsScreenInput && refs.smsScreenInput.value !== value) refs.smsScreenInput.value = value;
    refs.smsCount.textContent = `${value.length} / 160`;
    refs.screenSmsCount.textContent = `${value.length}/160`;
    if (!fromT9) {
      state.sms.lastKey = null;
      state.sms.lastTapAt = 0;
    }
    if (refs.smsNotice.classList.contains('is-saved')) {
      refs.smsNotice.classList.remove('is-saved');
      refs.smsNotice.textContent = 'Есть несохранённые изменения.';
    }
  }

  function updateSmsUI() {
    refs.screenRecipient.textContent = state.sms.recipient || '—';
    setSmsValue(refs.smsComposer, true);
  }

  function insertT9(key, letters) {
    const target = state.sms.activeInput === refs.smsComposer ? refs.smsComposer : refs.smsScreenInput;
    target.focus();
    const current = target.value;
    const selectionStart = target.selectionStart ?? current.length;
    const selectionEnd = target.selectionEnd ?? selectionStart;
    const now = Date.now();
    const sameTap = state.sms.lastKey === key && now - state.sms.lastTapAt < 900 && selectionStart === state.sms.lastCursor;
    let nextValue = current;
    let nextCursor = selectionStart;

    if (sameTap && selectionStart > 0) {
      const replaceAt = selectionStart - 1;
      const currentCharacter = current.charAt(replaceAt).toUpperCase();
      const currentIndex = Math.max(0, letters.indexOf(currentCharacter));
      const nextCharacter = letters.charAt((currentIndex + 1) % letters.length);
      nextValue = `${current.slice(0, replaceAt)}${nextCharacter}${current.slice(selectionEnd)}`;
      nextCursor = replaceAt + 1;
    } else {
      nextValue = `${current.slice(0, selectionStart)}${letters.charAt(0)}${current.slice(selectionEnd)}`;
      nextCursor = selectionStart + 1;
    }

    target.value = nextValue.slice(0, 160);
    target.setSelectionRange(nextCursor, nextCursor);
    state.sms.lastKey = key;
    state.sms.lastTapAt = now;
    state.sms.lastCursor = nextCursor;
    setSmsValue(target, true);
    state.sms.lastKey = key;
    state.sms.lastTapAt = now;
    state.sms.lastCursor = nextCursor;
  }

  function saveSmsDraft() {
    const saved = safeStorageSet(storageKeys.sms, JSON.stringify({
      recipient: state.sms.recipient,
      text: state.sms.text
    }));
    refs.smsNotice.textContent = saved ? 'Черновик сохранён локально.' : 'Браузер не разрешил локальное сохранение.';
    refs.smsNotice.classList.toggle('is-saved', saved);
    showToast(saved ? 'SMS сохранено в черновики' : 'Не удалось сохранить черновик');
  }

  function clearSmsDraft() {
    refs.smsComposer.value = '';
    refs.smsScreenInput.value = '';
    setSmsValue(refs.smsComposer);
    safeStorageSet(storageKeys.sms, JSON.stringify({
      recipient: state.sms.recipient,
      text: ''
    }));
    refs.smsNotice.textContent = 'Текст очищен. Можно набрать новый SMS.';
    refs.smsNotice.classList.remove('is-saved');
    showToast('Текст SMS очищен');
  }

  function fillQuickText(text) {
    refs.smsComposer.value = text.slice(0, 160);
    setSmsValue(refs.smsComposer);
    refs.smsComposer.focus();
  }

  function updateRecipient() {
    state.sms.recipient = refs.smsRecipient.value.slice(0, 24);
    refs.screenRecipient.textContent = state.sms.recipient || '—';
    if (refs.smsNotice.classList.contains('is-saved')) {
      refs.smsNotice.classList.remove('is-saved');
      refs.smsNotice.textContent = 'Есть несохранённые изменения.';
    }
  }

  function getAudioContext() {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) throw new Error('Web Audio API недоступен');
    if (!state.tone.context) state.tone.context = new AudioContext();
    return state.tone.context;
  }

  async function startRingtone(restart = false) {
    if (state.tone.playing || state.tone.starting) return;
    state.tone.starting = true;
    if (restart) state.tone.index = 0;
    try {
      const context = getAudioContext();
      await context.resume();
      state.tone.playing = true;
      state.tone.starting = false;
      scheduleToneStep();
      updateToneUI();
    } catch (error) {
      state.tone.starting = false;
      showToast('Звук недоступен в этом браузере');
    }
  }

  function stopRingtone() {
    window.clearTimeout(state.tone.timer);
    state.tone.timer = null;
    state.tone.playing = false;
    state.tone.starting = false;
    if (state.tone.oscillator) {
      try { state.tone.oscillator.stop(); } catch (error) { /* уже остановлен */ }
      state.tone.oscillator = null;
    }
    updateToneUI();
  }

  function toggleRingtone() {
    if (state.tone.playing) stopRingtone();
    else startRingtone();
  }

  function scheduleToneStep() {
    window.clearTimeout(state.tone.timer);
    if (!state.tone.playing) return;
    const note = ringtoneSequence[state.tone.index];
    playToneNote(note);
    updateToneUI();
    state.tone.timer = window.setTimeout(() => {
      state.tone.index = (state.tone.index + 1) % ringtoneSequence.length;
      scheduleToneStep();
    }, note.duration * 1000);
  }

  function playToneNote(note) {
    const context = state.tone.context;
    if (!context) return;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const start = context.currentTime + .015;
    const stop = start + note.duration * .88;
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(note.frequency, start);
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(.105, start + .012);
    gain.gain.setValueAtTime(.105, Math.max(start + .014, stop - .045));
    gain.gain.exponentialRampToValueAtTime(.0001, stop);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(stop);
    state.tone.oscillator = oscillator;
  }

  function updateToneUI() {
    const note = ringtoneSequence[state.tone.index];
    const status = state.tone.playing ? 'ИГРАЕТ' : 'ГОТОВ';
    refs.toneNote.textContent = note.note;
    refs.toneStep.textContent = `${String(state.tone.index + 1).padStart(2, '0')} / ${ringtoneSequence.length}`;
    refs.screenToneNote.textContent = note.note;
    refs.screenToneStatus.textContent = status;
    refs.toneStatusPill.textContent = status;
    refs.toneStatusPill.classList.toggle('is-playing', state.tone.playing);
    refs.ringtoneToggle.innerHTML = state.tone.playing ? '<span>■</span> Остановить' : '<span>▶</span> Включить рингтон';
  }

  function drawRingtoneCanvas(canvas, timestamp) {
    if (!canvas) return;
    const context = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const isScreen = canvas === refs.ringtoneCanvas;
    const t = timestamp / 1000;
    const activeNote = ringtoneSequence[state.tone.index];
    const energy = state.tone.playing ? 1 : .22;

    context.clearRect(0, 0, width, height);
    context.fillStyle = isScreen ? '#b7cca2' : '#21382e';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = isScreen ? 'rgba(33, 56, 46, .16)' : 'rgba(183, 204, 162, .14)';
    context.lineWidth = 1;
    for (let y = 16; y < height; y += isScreen ? 17 : 25) {
      context.beginPath();
      context.moveTo(0, y + .5);
      context.lineTo(width, y + .5);
      context.stroke();
    }

    const bars = isScreen ? 24 : 38;
    const gap = isScreen ? 2 : 4;
    const barWidth = Math.max(2, (width - gap * (bars - 1)) / bars);
    const notePulse = activeNote.frequency / 180;
    context.fillStyle = isScreen ? '#21382e' : '#d7ed79';
    for (let index = 0; index < bars; index += 1) {
      const wave = Math.abs(Math.sin(t * (state.tone.playing ? 8 : 2) + index * .63));
      const echo = Math.abs(Math.cos(t * 3.2 + index * .21));
      const barHeight = Math.max(2, (height * (.15 + wave * .42 + echo * .12 * energy)) * energy * (isScreen ? .85 : 1));
      const x = index * (barWidth + gap);
      const y = (height - barHeight) / 2 + Math.sin(index * .5 + t * notePulse) * (state.tone.playing ? 2 : 0);
      context.fillRect(Math.floor(x), Math.floor(y), Math.ceil(barWidth), Math.ceil(barHeight));
    }

    context.strokeStyle = isScreen ? 'rgba(33, 56, 46, .72)' : 'rgba(215, 237, 121, .65)';
    context.beginPath();
    for (let x = 0; x < width; x += 2) {
      const normalized = x / width;
      const wave = Math.sin(normalized * Math.PI * 2 * (state.tone.playing ? 3 : 1) + t * (state.tone.playing ? 14 : 2));
      const y = height / 2 + wave * height * .18 * energy;
      if (x === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.stroke();
  }

  function renderVisualizer(timestamp) {
    drawRingtoneCanvas(refs.ringtoneCanvas, timestamp);
    drawRingtoneCanvas(refs.ringtonePanelCanvas, timestamp);
    window.requestAnimationFrame(renderVisualizer);
  }

  function flashKey(button) {
    button.classList.add('is-pressed');
    window.setTimeout(() => button.classList.remove('is-pressed'), 120);
  }

  function handlePhoneKey(button) {
    const key = button.dataset.key;
    flashKey(button);

    if (state.mode === 'sms') {
      insertT9(key, button.dataset.letters || key);
      return;
    }

    if (state.mode === 'snake') {
      const directionByKey = {
        2: [0, -1],
        4: [-1, 0],
        6: [1, 0],
        8: [0, 1]
      };
      if (directionByKey[key]) setSnakeDirection(...directionByKey[key]);
      if (key === '5') toggleSnake();
      return;
    }

    if (state.mode === 'home' && ['1', '2', '3'].includes(key)) {
      state.homeIndex = Number(key) - 1;
      updateHomeSelection();
      openSelectedHomeMode();
      return;
    }

    if (state.mode === 'ringtone' && key === '5') toggleRingtone();
  }

  function onKeydown(event) {
    const target = event.target;
    const isTyping = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA');

    if (event.key === 'Escape') {
      event.preventDefault();
      setMode('home');
      return;
    }

    if (!isTyping && ['1', '2', '3'].includes(event.key)) {
      state.homeIndex = Number(event.key) - 1;
      updateHomeSelection();
      openSelectedHomeMode();
      return;
    }

    if (state.mode !== 'snake' || isTyping) return;

    const directionKeys = {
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

    if (directionKeys[event.key]) {
      event.preventDefault();
      setSnakeDirection(...directionKeys[event.key]);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      toggleSnake();
    }
  }

  function bindEvents() {
    refs.modeTabs.forEach((tab) => tab.addEventListener('click', () => setMode(tab.dataset.mode)));
    $$('.quick-grid [data-mode]').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));

    refs.homeItems.forEach((item) => item.addEventListener('click', () => {
      state.homeIndex = Number(item.dataset.homeIndex);
      updateHomeSelection();
      openSelectedHomeMode();
    }));

    refs.navButtons.forEach((button) => button.addEventListener('click', () => handleNavigation(button.dataset.nav)));
    refs.softLeft.addEventListener('click', handleSoftLeft);
    refs.softRight.addEventListener('click', handleSoftRight);
    refs.screenSoftLeft.addEventListener('click', handleSoftLeft);
    refs.screenSoftRight.addEventListener('click', handleSoftRight);
    refs.phoneKeys.forEach((button) => button.addEventListener('click', () => handlePhoneKey(button)));

    refs.callButton.addEventListener('click', () => {
      if (state.mode === 'home') openSelectedHomeMode();
      else if (state.mode === 'snake') startSnake();
      else if (state.mode === 'sms') saveSmsDraft();
      else toggleRingtone();
    });

    refs.endButton.addEventListener('click', () => {
      if (state.tone.playing) stopRingtone();
      if (state.snake.running) pauseSnake();
      setMode('home');
    });

    refs.snakeStart.addEventListener('click', startSnake);
    refs.snakePause.addEventListener('click', toggleSnake);
    refs.snakeReset.addEventListener('click', resetSnake);

    refs.smsRecipient.addEventListener('input', updateRecipient);
    refs.smsComposer.addEventListener('focus', () => { state.sms.activeInput = refs.smsComposer; });
    refs.smsScreenInput.addEventListener('focus', () => { state.sms.activeInput = refs.smsScreenInput; });
    refs.smsComposer.addEventListener('input', () => setSmsValue(refs.smsComposer));
    refs.smsScreenInput.addEventListener('input', () => setSmsValue(refs.smsScreenInput));
    refs.saveDraft.addEventListener('click', saveSmsDraft);
    refs.clearDraft.addEventListener('click', clearSmsDraft);
    refs.quickTextButtons.forEach((button) => button.addEventListener('click', () => fillQuickText(button.dataset.fill)));

    refs.ringtoneToggle.addEventListener('click', toggleRingtone);
    refs.ringtoneReplay.addEventListener('click', () => {
      stopRingtone();
      state.tone.index = 0;
      updateToneUI();
      startRingtone(true);
    });

    window.addEventListener('keydown', onKeydown);
  }

  function init() {
    refs.smsRecipient.value = state.sms.recipient;
    refs.smsComposer.value = state.sms.text;
    refs.smsScreenInput.value = state.sms.text;
    updateClock();
    window.setInterval(updateClock, 1000);
    resetSnake();
    updateSmsUI();
    updateToneUI();
    bindEvents();
    requestAnimationFrame(renderVisualizer);
  }

  init();
})();
