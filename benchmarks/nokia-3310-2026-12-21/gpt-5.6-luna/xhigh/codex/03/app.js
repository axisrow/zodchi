(() => {
  'use strict';

  const screenContent = document.querySelector('#screenContent');
  const screenStatus = document.querySelector('#screenStatus');
  const panelMode = document.querySelector('#panelMode');
  const panelClock = document.querySelector('#panelClock');
  const panelViews = {
    home: document.querySelector('#panelHome'),
    snake: document.querySelector('#panelSnake'),
    messages: document.querySelector('#panelMessages'),
    ringtone: document.querySelector('#panelRingtone')
  };

  const state = {
    view: 'home',
    selectedApp: 0,
    message: { recipient: '', body: '', sent: false },
    snake: {
      body: [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }],
      direction: { x: 1, y: 0 },
      nextDirection: { x: 1, y: 0 },
      food: { x: 16, y: 4 },
      score: 0,
      running: false,
      gameOver: false,
      timer: null
    },
    tone: { playing: false, noteIndex: -1, audioContext: null }
  };

  const snakeGrid = { width: 22, height: 12, cell: 8 };
  const ringtoneNotes = [
    { frequency: 1319, duration: .16 }, { frequency: 1175, duration: .16 },
    { frequency: 932, duration: .16 }, { frequency: 1047, duration: .16 },
    { frequency: 1397, duration: .16 }, { frequency: 1319, duration: .16 },
    { frequency: 1047, duration: .16 }, { frequency: 1175, duration: .16 },
    { frequency: 1047, duration: .16 }, { frequency: 1319, duration: .16 },
    { frequency: 988, duration: .16 }, { frequency: 784, duration: .16 },
    { frequency: 659, duration: .32 }
  ];
  const appNames = ['snake', 'messages', 'ringtone'];
  const dayNames = ['ВОСКРЕСЕНЬЕ', 'ПОНЕДЕЛЬНИК', 'ВТОРНИК', 'СРЕДА', 'ЧЕТВЕРГ', 'ПЯТНИЦА', 'СУББОТА'];
  let toneFrame;
  let toastTimer;

  function currentTime(withSeconds = false) {
    const now = new Date();
    return now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit', ...(withSeconds ? { second: '2-digit' } : {}) });
  }

  function currentDate() {
    const now = new Date();
    return `${dayNames[now.getDay()]} · ${String(now.getDate()).padStart(2, '0')}.${String(now.getMonth() + 1).padStart(2, '0')}.${now.getFullYear()}`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>'"]/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;'
    }[character]));
  }

  function setView(view) {
    if (!panelViews[view]) return;
    if (state.view === 'snake' && view !== 'snake') stopSnake();
    state.view = view;
    screenContent.innerHTML = screenTemplate(view);
    Object.entries(panelViews).forEach(([name, panel]) => panel.classList.toggle('is-visible', name === view));
    document.querySelectorAll('.feature-tab').forEach((tab) => tab.classList.toggle('is-active', tab.dataset.view === view));
    const modeNames = { home: 'MODE 00 / HOME', snake: 'MODE 01 / SNAKE', messages: 'MODE 02 / SMS', ringtone: 'MODE 03 / RINGTONE' };
    panelMode.textContent = modeNames[view];
    updateSoftKeys();
    updatePanelData();
    if (view === 'snake') drawSnake();
    if (view === 'ringtone') drawToneCanvases();
  }

  function screenTemplate(view) {
    if (view === 'home') {
      return `
        <div class="home-screen">
          <div class="home-clock">${currentTime()}</div>
          <div class="home-date">${currentDate()}</div>
          <div class="home-divider"></div>
          <div class="screen-menu-label">ГЛАВНОЕ МЕНЮ</div>
          <div class="screen-menu">
            <button class="screen-app-button ${state.selectedApp === 0 ? 'is-selected' : ''}" data-view="snake" type="button"><span class="app-icon">⌁</span><span>ЗМЕЙКА</span></button>
            <button class="screen-app-button ${state.selectedApp === 1 ? 'is-selected' : ''}" data-view="messages" type="button"><span class="app-icon">✉</span><span>SMS</span></button>
            <button class="screen-app-button ${state.selectedApp === 2 ? 'is-selected' : ''}" data-view="ringtone" type="button"><span class="app-icon">)))</span><span>РИНГТОН</span></button>
          </div>
          <div class="screen-tip">◀ ▶ ВЫБОР &nbsp;·&nbsp; SELECT ОТКРЫТЬ</div>
        </div>`;
    }

    if (view === 'snake') {
      const { score, running, gameOver } = state.snake;
      const message = gameOver ? 'GAME OVER · Нажмите СБРОС' : running ? 'СОБЕРИ ЯБЛОКО' : 'Нажмите START или SELECT';
      return `
        <div class="snake-screen">
          <div class="screen-view-heading"><span>ЗМЕЙКА</span><span>SCORE <b id="snakeScore">${String(score).padStart(3, '0')}</b></span></div>
          <canvas id="snakeCanvas" width="176" height="96" aria-label="Поле игры Змейка"></canvas>
          <div id="snakeMessage" class="snake-message">${message}</div>
          ${!running && !gameOver ? '<button class="screen-action" data-action="snake-start" type="button">▶ НАЧАТЬ ИГРУ</button>' : ''}
          ${gameOver ? '<button class="screen-action" data-action="snake-reset" type="button">↻ НОВАЯ ИГРА</button>' : ''}
        </div>`;
    }

    if (view === 'messages') {
      const count = state.message.body.length;
      return `
        <div class="sms-screen">
          <div class="screen-view-heading"><span>НОВОЕ SMS</span><span><b id="smsCount">${count}</b>/160</span></div>
          <label class="sms-field-label"><span>КОМУ</span><input id="smsRecipient" type="text" inputmode="tel" maxlength="15" value="${escapeHtml(state.message.recipient)}" placeholder="+7 ..." aria-label="Номер получателя"></label>
          <label class="sms-field-label sms-compose-label"><span>ТЕКСТ</span><textarea id="smsBody" maxlength="160" placeholder="Напишите сообщение..." aria-label="Текст сообщения">${escapeHtml(state.message.body)}</textarea></label>
          ${state.message.sent ? '<div class="sms-sent">✓ СОХРАНЕНО В ЧЕРНОВИКАХ</div>' : '<div class="screen-hint">Текст хранится только в этом окне</div>'}
        </div>`;
    }

    return `
      <div class="ringtone-screen">
        <div class="screen-view-heading"><span>РИНГТОН</span><span>13 НОТ</span></div>
        <canvas id="phoneRingtoneCanvas" width="176" height="77" aria-label="Визуализация рингтона"></canvas>
        <button class="screen-action" data-action="ringtone-play" type="button">${state.tone.playing ? '■ ИГРАЕТ...' : '▶ PLAY TUNE'}</button>
        <div class="screen-hint">КЛАССИКА / 2000</div>
      </div>`;
  }

  function updateSoftKeys() {
    const labels = {
      home: ['МЕНЮ', 'ВЫБОР'],
      snake: ['НАЗАД', state.snake.running ? 'ПАУЗА' : 'СТАРТ'],
      messages: ['НАЗАД', 'СОХРАНИТЬ'],
      ringtone: ['НАЗАД', 'ИГРАТЬ']
    };
    document.querySelector('#softLeft').textContent = labels[state.view][0];
    document.querySelector('#softRight').textContent = labels[state.view][1];
  }

  function updatePanelData() {
    const panelScore = document.querySelector('#panelSnakeScore');
    if (panelScore) panelScore.textContent = String(state.snake.score).padStart(3, '0');
    const panelCount = document.querySelector('#panelSmsCount');
    const preview = document.querySelector('#messagePreview');
    if (panelCount) panelCount.textContent = state.message.body.length;
    if (preview) {
      preview.textContent = state.message.body || 'Текст появится здесь, пока вы печатаете на экране телефона.';
      preview.classList.toggle('is-empty', !state.message.body);
    }
    const toneStatus = document.querySelector('#toneStatus');
    if (toneStatus) toneStatus.textContent = state.tone.playing ? `PLAYING / NOTE ${state.tone.noteIndex + 1} OF 13` : 'READY / 13 NOTES';
  }

  function drawSnake() {
    const canvas = document.querySelector('#snakeCanvas');
    if (!canvas) return;
    const context = canvas.getContext('2d');
    const { width, height, cell } = snakeGrid;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#d1dfae';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = 'rgba(54, 71, 44, .12)';
    for (let x = 0; x <= width; x += 1) context.fillRect(x * cell, 0, 1, height * cell);
    for (let y = 0; y <= height; y += 1) context.fillRect(0, y * cell, width * cell, 1);
    const { food, body } = state.snake;
    context.fillStyle = '#36472c';
    context.fillRect(food.x * cell + 2, food.y * cell + 2, cell - 3, cell - 3);
    context.fillStyle = '#263822';
    body.forEach((segment, index) => {
      const inset = index === 0 ? 1 : 2;
      context.fillRect(segment.x * cell + inset, segment.y * cell + inset, cell - inset - 1, cell - inset - 1);
    });
    const score = document.querySelector('#snakeScore');
    if (score) score.textContent = String(state.snake.score).padStart(3, '0');
    const panelScore = document.querySelector('#panelSnakeScore');
    if (panelScore) panelScore.textContent = String(state.snake.score).padStart(3, '0');
  }

  function randomFood() {
    let food;
    do {
      food = { x: Math.floor(Math.random() * snakeGrid.width), y: Math.floor(Math.random() * snakeGrid.height) };
    } while (state.snake.body.some((segment) => segment.x === food.x && segment.y === food.y));
    return food;
  }

  function resetSnake() {
    stopSnake();
    state.snake.body = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
    state.snake.direction = { x: 1, y: 0 };
    state.snake.nextDirection = { x: 1, y: 0 };
    state.snake.food = { x: 16, y: 4 };
    state.snake.score = 0;
    state.snake.gameOver = false;
    if (state.view === 'snake') {
      screenContent.innerHTML = screenTemplate('snake');
      drawSnake();
      updateSoftKeys();
    }
    updatePanelData();
  }

  function startSnake() {
    if (state.snake.running) return;
    if (state.snake.gameOver) resetSnake();
    state.snake.running = true;
    state.snake.timer = window.setInterval(stepSnake, 170);
    if (state.view === 'snake') {
      screenContent.innerHTML = screenTemplate('snake');
      drawSnake();
      updateSoftKeys();
    }
  }

  function stopSnake() {
    if (state.snake.timer) window.clearInterval(state.snake.timer);
    state.snake.timer = null;
    state.snake.running = false;
  }

  function stepSnake() {
    const game = state.snake;
    game.direction = game.nextDirection;
    const head = game.body[0];
    const next = { x: head.x + game.direction.x, y: head.y + game.direction.y };
    const hitsWall = next.x < 0 || next.x >= snakeGrid.width || next.y < 0 || next.y >= snakeGrid.height;
    const hitsSelf = game.body.some((segment) => segment.x === next.x && segment.y === next.y);
    if (hitsWall || hitsSelf) {
      stopSnake();
      game.gameOver = true;
      if (state.view === 'snake') {
        screenContent.innerHTML = screenTemplate('snake');
        drawSnake();
        updateSoftKeys();
      }
      showToast(`GAME OVER · SCORE ${String(game.score).padStart(3, '0')}`);
      return;
    }
    game.body.unshift(next);
    if (next.x === game.food.x && next.y === game.food.y) {
      game.score += 1;
      game.food = randomFood();
    } else {
      game.body.pop();
    }
    drawSnake();
  }

  function changeDirection(x, y) {
    const current = state.snake.nextDirection;
    if (current.x + x === 0 && current.y + y === 0) return;
    state.snake.nextDirection = { x, y };
  }

  function sendMessage() {
    if (!state.message.body.trim()) {
      showToast('НАПИШИТЕ ТЕКСТ СООБЩЕНИЯ');
      setView('messages');
      document.querySelector('#smsBody')?.focus();
      return;
    }
    state.message.sent = true;
    updatePanelData();
    if (state.view === 'messages') screenContent.innerHTML = screenTemplate('messages');
    showToast('SMS СОХРАНЕНО В ЧЕРНОВИКАХ');
  }

  function clearMessage() {
    state.message = { recipient: '', body: '', sent: false };
    if (state.view === 'messages') screenContent.innerHTML = screenTemplate('messages');
    updatePanelData();
    showToast('ЧЕРНОВИК ОЧИЩЕН');
  }

  function getAudioContext() {
    if (!state.tone.audioContext) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return null;
      state.tone.audioContext = new Context();
    }
    return state.tone.audioContext;
  }

  function playRingtone() {
    if (state.tone.playing) return;
    const audioContext = getAudioContext();
    if (!audioContext) {
      showToast('WEB AUDIO НЕДОСТУПЕН В ЭТОМ БРАУЗЕРЕ');
      return;
    }
    if (audioContext.state === 'suspended') audioContext.resume();
    const startTime = audioContext.currentTime + .03;
    let offset = 0;
    ringtoneNotes.forEach((note) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'square';
      oscillator.frequency.value = note.frequency;
      gain.gain.setValueAtTime(.0001, startTime + offset);
      gain.gain.exponentialRampToValueAtTime(.075, startTime + offset + .015);
      gain.gain.setValueAtTime(.075, startTime + offset + note.duration - .035);
      gain.gain.exponentialRampToValueAtTime(.0001, startTime + offset + note.duration);
      oscillator.connect(gain).connect(audioContext.destination);
      oscillator.start(startTime + offset);
      oscillator.stop(startTime + offset + note.duration + .01);
      offset += note.duration;
    });
    state.tone.playing = true;
    state.tone.noteIndex = 0;
    updateToneUi();
    const startedAt = performance.now();
    const animate = (now) => {
      if (!state.tone.playing) return;
      const elapsed = (now - startedAt) / 1000;
      state.tone.noteIndex = Math.min(ringtoneNotes.length - 1, Math.floor(elapsed / .16));
      drawToneCanvases();
      updatePanelData();
      toneFrame = window.requestAnimationFrame(animate);
    };
    toneFrame = window.requestAnimationFrame(animate);
    window.setTimeout(() => {
      state.tone.playing = false;
      state.tone.noteIndex = -1;
      if (toneFrame) window.cancelAnimationFrame(toneFrame);
      updateToneUi();
      drawToneCanvases();
    }, offset * 1000 + 100);
  }

  function updateToneUi() {
    const toneButton = document.querySelector('#playRingtone');
    const toneStatus = document.querySelector('#toneStatus');
    if (toneButton) toneButton.innerHTML = state.tone.playing ? '<span>■</span> PLAYING' : '<span>▶</span> PLAY TUNE';
    if (toneStatus) toneStatus.textContent = state.tone.playing ? `PLAYING / NOTE ${state.tone.noteIndex + 1} OF 13` : 'READY / 13 NOTES';
    if (state.view === 'ringtone') screenContent.innerHTML = screenTemplate('ringtone');
  }

  function drawToneCanvases() {
    drawToneCanvas(document.querySelector('#ringtoneCanvas'), 520, 106);
    drawToneCanvas(document.querySelector('#phoneRingtoneCanvas'), 176, 77);
  }

  function drawToneCanvas(canvas, width, height) {
    if (!canvas) return;
    const context = canvas.getContext('2d');
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#edf3d0';
    context.fillRect(0, 0, width, height);
    const bars = width > 200 ? 26 : 18;
    const gap = width / bars;
    for (let i = 0; i < bars; i += 1) {
      const noteIndex = Math.floor(i / bars * ringtoneNotes.length);
      const note = ringtoneNotes[noteIndex];
      const ratio = (note.frequency - 600) / 800;
      const barHeight = Math.max(12, 15 + ratio * (height * .64));
      const active = state.tone.playing && noteIndex === state.tone.noteIndex;
      context.fillStyle = active ? '#263822' : '#71855e';
      context.fillRect(Math.floor(i * gap + gap * .22), Math.floor(height - barHeight - 14), Math.max(2, Math.floor(gap * .48)), Math.floor(barHeight));
      context.fillStyle = 'rgba(54,71,44,.25)';
      context.fillRect(Math.floor(i * gap + gap * .22), height - 11, Math.max(2, Math.floor(gap * .48)), 1);
    }
    context.strokeStyle = 'rgba(54,71,44,.3)';
    context.beginPath();
    context.moveTo(0, height - 13.5);
    context.lineTo(width, height - 13.5);
    context.stroke();
  }

  function moveHomeSelection(direction) {
    if (state.view !== 'home') return;
    const delta = direction === 'left' || direction === 'up' ? -1 : 1;
    state.selectedApp = (state.selectedApp + delta + appNames.length) % appNames.length;
    screenContent.innerHTML = screenTemplate('home');
  }

  function selectHomeApp() {
    if (state.view === 'home') setView(appNames[state.selectedApp]);
  }

  function handleNav(direction) {
    if (state.view === 'home') {
      if (direction === 'select') selectHomeApp();
      else if (['left', 'right', 'up', 'down'].includes(direction)) moveHomeSelection(direction);
      return;
    }
    if (state.view === 'snake') {
      const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      if (directions[direction]) changeDirection(...directions[direction]);
      if (direction === 'select' && !state.snake.running) startSnake();
    }
  }

  function handleKeypad(key) {
    if (state.view === 'home') {
      const index = { '1': 0, '2': 0, '3': 1, '4': 1, '5': 1, '6': 2 }[key];
      if (index !== undefined) {
        state.selectedApp = index;
        setView(appNames[index]);
      }
      return;
    }
    if (state.view === 'snake') {
      const directions = { '2': [0, -1], '4': [-1, 0], '6': [1, 0], '8': [0, 1] };
      if (directions[key]) changeDirection(...directions[key]);
      if (key === '5' || key === '0') startSnake();
      return;
    }
    if (state.view === 'messages' && /^[0-9]$/.test(key)) {
      if (state.message.body.length < 160) state.message.body += key;
      state.message.sent = false;
      screenContent.innerHTML = screenTemplate('messages');
      updatePanelData();
      document.querySelector('#smsBody')?.focus();
      const body = document.querySelector('#smsBody');
      if (body) body.selectionStart = body.selectionEnd = body.value.length;
      return;
    }
    if (state.view === 'ringtone' && (key === '5' || key === '0')) playRingtone();
  }

  function showToast(message) {
    let toast = document.querySelector('#toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'toast';
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2300);
  }

  document.addEventListener('click', (event) => {
    const viewButton = event.target.closest('[data-view]');
    if (viewButton) {
      event.preventDefault();
      setView(viewButton.dataset.view);
      return;
    }
    const navButton = event.target.closest('[data-nav]');
    if (navButton) {
      handleNav(navButton.dataset.nav);
      return;
    }
    const keypadButton = event.target.closest('[data-key]');
    if (keypadButton) {
      handleKeypad(keypadButton.dataset.key);
      return;
    }
    const action = event.target.closest('[data-action]')?.dataset.action;
    if (action === 'snake-start') startSnake();
    if (action === 'snake-reset') resetSnake();
    if (action === 'ringtone-play') playRingtone();
    if (event.target.closest('#panelSnakeStart')) startSnake();
    if (event.target.closest('#panelSnakeReset')) resetSnake();
    if (event.target.closest('#panelSendSms')) sendMessage();
    if (event.target.closest('#panelClearSms')) clearMessage();
    if (event.target.closest('#playRingtone')) playRingtone();
    if (event.target.closest('#softLeft, #hardwareLeft')) {
      if (state.view === 'home') showToast('ВЫБЕРИТЕ РЕЖИМ');
      else setView('home');
    }
    if (event.target.closest('#softRight, #hardwareRight')) {
      if (state.view === 'home') selectHomeApp();
      if (state.view === 'snake') startSnake();
      if (state.view === 'messages') sendMessage();
      if (state.view === 'ringtone') playRingtone();
    }
  });

  document.addEventListener('input', (event) => {
    if (event.target.id === 'smsRecipient') state.message.recipient = event.target.value;
    if (event.target.id === 'smsBody') {
      state.message.body = event.target.value.slice(0, 160);
      state.message.sent = false;
      const count = document.querySelector('#smsCount');
      if (count) count.textContent = state.message.body.length;
      updatePanelData();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) {
      if (event.key === 'Escape') document.activeElement.blur();
      return;
    }
    const directionKeys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (directionKeys[event.key]) {
      event.preventDefault();
      handleNav(directionKeys[event.key]);
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (state.view === 'home') selectHomeApp();
      else if (state.view === 'snake') startSnake();
      else if (state.view === 'ringtone') playRingtone();
    }
    if (event.key >= '0' && event.key <= '9') handleKeypad(event.key);
    if (event.key === 'Escape' && state.view !== 'home') setView('home');
  });

  document.querySelector('.wordmark').addEventListener('click', (event) => {
    event.preventDefault();
    setView('home');
  });

  window.setInterval(() => {
    screenStatus.textContent = currentTime();
    panelClock.textContent = currentTime(true);
    if (state.view === 'home') {
      const clock = document.querySelector('.home-clock');
      const date = document.querySelector('.home-date');
      if (clock) clock.textContent = currentTime();
      if (date) date.textContent = currentDate();
    }
  }, 1000);

  setView('home');
})();
