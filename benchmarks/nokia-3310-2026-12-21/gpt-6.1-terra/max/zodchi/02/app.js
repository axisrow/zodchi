'use strict';

  const screenBody = document.getElementById('screen-body');
  const softLabel = document.getElementById('soft-label');
  const screenHint = document.getElementById('screen-hint');
  const detail = document.getElementById('detail-panel');
  const options = [
    { id: 'snake', label: 'ЗМЕЙКА' },
    { id: 'sms', label: 'СООБЩЕНИЯ' },
    { id: 'ring', label: 'РИНГТОН' }
  ];
  const state = { view: 'home', selection: 0, sms: '', game: null };
  let gameTimer = null;
  let lastTap = { key: '', time: 0, index: 0 };
  let audioContext = null;
  let playback = null;
  let soundPending = false;
  let soundVersion = 0;
  let soundError = '';

  function updateClock() {
    const now = new Date();
    document.getElementById('clock').textContent =
      String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  }
  updateClock();
  setInterval(updateClock, 30000);

  function bars(count) {
    const heights = [22, 38, 64, 42, 78, 55, 96, 66, 42, 80, 52, 30, 67, 45, 24];
    return Array.from({ length: count }, (_, i) =>
      `<i style='height:${heights[i % heights.length]}%'></i>`).join('');
  }

  function show(view) {
    if (gameTimer) clearInterval(gameTimer);
    gameTimer = null;
    stopSound();
    state.view = view;
    const index = options.findIndex(item => item.id === view);
    if (index !== -1) state.selection = index;
    lastTap.key = '';
    if (view === 'snake') resetGame();
    render();
  }

  function render() {
    document.querySelectorAll('[data-feature]').forEach(button => {
      const active = button.dataset.feature === state.view;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });

    if (state.view === 'home') {
      screenBody.innerHTML = `<div class='lcd-home'>
        <svg viewBox='0 0 52 28' aria-hidden='true' shape-rendering='crispEdges'><path d='M3 19h8v-8h9v8h8v-8h8V4h10v9h-5v7H30v5H11v-5H3z'/><path class='pixel-eye' d='M41 6h2v2h-2z'/></svg>
        <strong>ПРИВЕТ!</strong><span>NOKIA 3310</span>
      </div>`;
      softLabel.textContent = 'МЕНЮ';
      screenHint.textContent = '● ВЫБОР';
      renderWelcome();
      return;
    }

    if (state.view === 'menu') {
      screenBody.innerHTML = `<div class='lcd-menu'><span class='lcd-title'>МЕНЮ</span>${options.map((item, index) =>
        `<div class='lcd-menu-item ${index === state.selection ? 'current' : ''}'>${index === state.selection ? '▶' : '&nbsp;'} ${index + 1} ${item.label}</div>`).join('')}</div>`;
      softLabel.textContent = 'ВЫБРАТЬ';
      screenHint.textContent = '▲ ▼';
      renderWelcome();
      return;
    }

    if (state.view === 'snake') {
      screenBody.innerHTML = `<div class='lcd-game'>
        <div class='lcd-game-top'><span>ЗМЕЙКА</span><span>СЧЁТ <b id='game-score'>0</b></span></div>
        <canvas id='game-canvas' width='160' height='80' aria-label='Поле игры Змейка'></canvas>
        <div class='lcd-game-hint' id='game-hint'>НАЖМИ ●</div>
      </div>`;
      detail.innerHTML = `<div class='detail-top'><span>01 / ЗМЕЙКА</span><span>↗</span></div>
        <p>Собирай точки и не врезайся в стены или собственный хвост.</p>
        <button class='detail-button' type='button' data-action='snake-toggle'><span id='game-action'>НАЧАТЬ ИГРУ</span><b>↗</b></button>
        <div class='detail-tip'>Управление: стрелки или кнопки 2, 4, 6, 8 на телефоне.</div>`;
      screenHint.textContent = 'C НАЗАД';
      updateGame();
      return;
    }

    if (state.view === 'sms') {
      screenBody.innerHTML = `<div class='lcd-sms'><span class='lcd-title'>НОВОЕ SMS</span><div class='lcd-sms-text' id='sms-preview'></div></div>`;
      softLabel.textContent = 'ПИСАТЬ';
      screenHint.textContent = 'C НАЗАД';
      detail.innerHTML = `<div class='detail-top'><span>02 / НОВОЕ СООБЩЕНИЕ</span><span id='sms-count'>0 / 160</span></div>
        <label for='sms-input' class='detail-tip'>Текст сообщения</label>
        <textarea id='sms-input' maxlength='160' placeholder='Привет! Как дела?'></textarea>
        <div class='sms-footer'><span>Только черновик, без отправки.</span><button type='button' class='text-button' data-action='clear-sms'>ОЧИСТИТЬ</button></div>
        <div class='detail-tip'>Или набирай на телефоне: нажимай цифру несколько раз, чтобы выбрать букву.</div>`;
      updateSms();
      return;
    }

    if (state.view === 'ring') {
      screenBody.innerHTML = `<div class='lcd-ring'>
        <span class='lcd-title'>РИНГТОН</span>
        <div class='visualizer lcd-wave' aria-hidden='true'>${bars(15)}</div>
        <strong>РИНГТОН 3310</strong><small id='lcd-sound-state'>НАЖМИ ●</small>
      </div>`;
      screenHint.textContent = 'C НАЗАД';
      detail.innerHTML = `<div class='detail-top'><span>03 / КЛАССИЧЕСКИЙ РИНГТОН</span><span>♪</span></div>
        <div class='visualizer side-wave' aria-hidden='true'>${bars(25)}</div>
        <button class='detail-button' type='button' data-action='sound-toggle'><span id='sound-action'>СЛУШАТЬ</span><b>▶</b></button>
        <div class='detail-tip' id='sound-feedback'>Нажми «слушать», чтобы включить звук.</div>`;
      soundError = '';
      updateSoundUI();
    }
  }

  function renderWelcome() {
    detail.innerHTML = `<div class='detail-top'><span>ПРОСТО ПОПРОБУЙ</span><span>↘</span></div>
      <p>Выбери функцию или нажми центральную кнопку телефона.</p>
      <div class='detail-foot'><span class='mini-dot'></span> ВСЁ ГОТОВО К ИГРЕ</div>`;
  }

  function back() {
    if (state.view === 'home') return;
    show(state.view === 'menu' ? 'home' : 'menu');
  }

  function confirm() {
    if (state.view === 'home') show('menu');
    else if (state.view === 'menu') show(options[state.selection].id);
    else if (state.view === 'snake') toggleGame();
    else if (state.view === 'sms') document.getElementById('sms-input').focus();
    else if (state.view === 'ring') toggleSound();
  }

  function moveMenu(direction) {
    if (state.view === 'home') {
      state.selection = direction > 0 ? 0 : options.length - 1;
      show('menu');
    } else if (state.view === 'menu') {
      state.selection = (state.selection + direction + options.length) % options.length;
      render();
    } else if (state.view === 'snake') {
      setDirection(0, direction);
    }
  }

  function freeFood(body) {
    const free = [];
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 16; x++) {
        if (!body.some(part => part.x === x && part.y === y)) free.push({ x, y });
      }
    }
    return free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }

  function resetGame() {
    const body = [{ x: 5, y: 4 }, { x: 4, y: 4 }, { x: 3, y: 4 }];
    state.game = { body, direction: { x: 1, y: 0 }, next: { x: 1, y: 0 }, locked: false, food: freeFood(body), score: 0, status: 'ready' };
  }

  function setDirection(x, y) {
    const game = state.game;
    if (!game || game.status !== 'running' || game.locked) return;
    if ((x === game.direction.x && y === game.direction.y) ||
        (x === -game.direction.x && y === -game.direction.y)) return;
    game.next = { x, y };
    game.locked = true;
  }

  function toggleGame() {
    const game = state.game;
    if (!game) return;
    if (game.status === 'running') {
      clearInterval(gameTimer);
      gameTimer = null;
      game.status = 'paused';
    } else {
      if (game.status === 'over' || game.status === 'won') resetGame();
      state.game.status = 'running';
      gameTimer = setInterval(gameStep, 210);
    }
    updateGame();
  }

  function gameStep() {
    const game = state.game;
    if (!game || game.status !== 'running') return;
    game.direction = game.next;
    game.locked = false;
    const head = { x: game.body[0].x + game.direction.x, y: game.body[0].y + game.direction.y };
    const eating = game.food && head.x === game.food.x && head.y === game.food.y;
    const occupied = game.body.slice(0, eating ? game.body.length : -1);
    if (head.x < 0 || head.x >= 16 || head.y < 0 || head.y >= 8 ||
        occupied.some(part => part.x === head.x && part.y === head.y)) {
      clearInterval(gameTimer);
      gameTimer = null;
      game.status = 'over';
      updateGame();
      return;
    }
    game.body.unshift(head);
    if (eating) {
      game.score++;
      game.food = freeFood(game.body);
      if (!game.food) {
        clearInterval(gameTimer);
        gameTimer = null;
        game.status = 'won';
      }
    } else {
      game.body.pop();
    }
    updateGame();
  }

  function updateGame() {
    if (state.view !== 'snake' || !state.game) return;
    const game = state.game;
    const canvas = document.getElementById('game-canvas');
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#a7b98a';
      ctx.fillRect(0, 0, 160, 80);
      ctx.strokeStyle = '#667e59';
      ctx.strokeRect(.5, .5, 159, 79);
      ctx.fillStyle = '#293d2a';
      game.body.forEach(part => ctx.fillRect(part.x * 10 + 1, part.y * 10 + 1, 8, 8));
      if (game.food) {
        ctx.fillRect(game.food.x * 10 + 3, game.food.y * 10 + 1, 4, 8);
        ctx.fillRect(game.food.x * 10 + 1, game.food.y * 10 + 3, 8, 4);
      }
    }
    document.getElementById('game-score').textContent = String(game.score);
    const labels = {
      ready: ['НАЖМИ ●', 'СТАРТ', 'НАЧАТЬ ИГРУ'],
      running: ['2 4 6 8 / СТРЕЛКИ', 'ПАУЗА', 'ПАУЗА'],
      paused: ['ПАУЗА', 'ДАЛЬШЕ', 'ПРОДОЛЖИТЬ'],
      over: ['ИГРА ОКОНЧЕНА', 'ЕЩЁ РАЗ', 'ИГРАТЬ ЕЩЁ'],
      won: ['ПОБЕДА!', 'ЕЩЁ РАЗ', 'ИГРАТЬ ЕЩЁ']
    }[game.status];
    document.getElementById('game-hint').textContent = labels[0];
    softLabel.textContent = labels[1];
    document.getElementById('game-action').textContent = labels[2];
  }

  function updateSms(fromInput) {
    const input = document.getElementById('sms-input');
    const preview = document.getElementById('sms-preview');
    if (!input || !preview) return;
    if (!fromInput) input.value = state.sms;
    preview.textContent = state.sms || 'Напиши сообщение...';
    preview.classList.toggle('placeholder', !state.sms);
    document.getElementById('sms-count').textContent = state.sms.length + ' / 160';
  }

  function typePhoneKey(key) {
    const characters = {
      '1': '.,!?1', '2': 'абвг2', '3': 'деёжз3', '4': 'ийкл4',
      '5': 'мноп5', '6': 'рсту6', '7': 'фхцч7', '8': 'шщъы8',
      '9': 'ьэюя9', '0': ' 0', '*': '*+', '#': '#'
    }[key];
    if (!characters) return;
    const now = Date.now();
    const repeat = lastTap.key === key && now - lastTap.time < 1000 && state.sms.length > 0;
    if (repeat) {
      lastTap.index = (lastTap.index + 1) % characters.length;
      state.sms = state.sms.slice(0, -1) + characters[lastTap.index];
    } else if (state.sms.length < 160) {
      lastTap.index = 0;
      state.sms += characters[0];
    } else {
      return;
    }
    lastTap.key = key;
    lastTap.time = now;
    updateSms();
  }

  function pressKey(key) {
    if (state.view === 'sms') {
      typePhoneKey(key);
    } else if (state.view === 'snake') {
      const directions = { '2': [0, -1], '4': [-1, 0], '6': [1, 0], '8': [0, 1] };
      if (directions[key]) setDirection(...directions[key]);
      else if (key === '5') toggleGame();
    } else if ((state.view === 'home' || state.view === 'menu') && ['1', '2', '3'].includes(key)) {
      show(options[Number(key) - 1].id);
    } else if (state.view === 'ring' && key === '5') {
      toggleSound();
    }
  }

  const notes = [
    [659.25, .43], [587.33, .43], [369.99, .215], [415.3, .215],
    [554.37, .215], [493.88, .215], [293.66, .215], [329.63, .215],
    [493.88, .215], [440, .215], [554.37, .215], [659.25, .215], [440, .86]
  ];

  function updateSoundUI() {
    if (state.view !== 'ring') return;
    const active = Boolean(playback || soundPending);
    softLabel.textContent = active ? 'СТОП' : 'СЛУШАТЬ';
    const action = document.getElementById('sound-action');
    const lcdState = document.getElementById('lcd-sound-state');
    const feedback = document.getElementById('sound-feedback');
    if (action) action.textContent = active ? 'ОСТАНОВИТЬ' : 'СЛУШАТЬ';
    if (lcdState) lcdState.textContent = soundPending ? 'ПОДОЖДИ...' : playback ? 'ИГРАЕТ' : 'НАЖМИ ●';
    if (feedback) feedback.textContent = soundError || (active ? 'Мелодия воспроизводится в браузере.' : 'Нажми «слушать», чтобы включить звук.');
  }

  function resetBars() {
    const heights = [22, 38, 64, 42, 78, 55, 96, 66, 42, 80, 52, 30, 67, 45, 24];
    document.querySelectorAll('.visualizer').forEach(visualizer => {
      visualizer.querySelectorAll('i').forEach((bar, i) => {
        bar.style.height = heights[i % heights.length] + '%';
      });
    });
  }

  function stopSound() {
    soundVersion++;
    soundPending = false;
    if (playback) {
      clearTimeout(playback.timer);
      cancelAnimationFrame(playback.frame);
      try { playback.master.disconnect(); } catch (error) {}
      try { playback.analyser.disconnect(); } catch (error) {}
      playback.oscillators.forEach(oscillator => {
        try { oscillator.stop(); } catch (error) {}
      });
      playback = null;
    }
    resetBars();
    updateSoundUI();
  }

  async function startSound() {
    const AudioEngine = window.AudioContext || window.webkitAudioContext;
    soundError = '';
    if (!AudioEngine) {
      soundError = 'Звук недоступен в этом браузере.';
      updateSoundUI();
      return;
    }
    const version = ++soundVersion;
    soundPending = true;
    updateSoundUI();
    let master = null;
    const oscillators = [];
    try {
      if (!audioContext) audioContext = new AudioEngine();
      await audioContext.resume();
      if (version !== soundVersion || state.view !== 'ring') return;
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = .7;
      master = audioContext.createGain();
      master.gain.value = .16;
      master.connect(analyser);
      analyser.connect(audioContext.destination);
      let at = audioContext.currentTime + .04;
      notes.forEach(([frequency, duration]) => {
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(frequency, at);
        envelope.gain.setValueAtTime(.0001, at);
        envelope.gain.exponentialRampToValueAtTime(.7, at + .015);
        envelope.gain.exponentialRampToValueAtTime(.0001, at + duration * .9);
        oscillator.connect(envelope);
        envelope.connect(master);
        oscillator.start(at);
        oscillator.stop(at + duration);
        oscillators.push(oscillator);
        at += duration;
      });
      const current = { master, analyser, oscillators, frame: 0, timer: 0 };
      playback = current;
      soundPending = false;
      updateSoundUI();
      const frequencies = new Uint8Array(analyser.frequencyBinCount);
      function animateSound() {
        if (playback !== current) return;
        analyser.getByteFrequencyData(frequencies);
        document.querySelectorAll('.visualizer').forEach(visualizer => {
          const columns = visualizer.querySelectorAll('i');
          columns.forEach((bar, index) => {
            const bin = 4 + Math.floor(index * 30 / columns.length);
            const value = Math.max(frequencies[bin], frequencies[bin + 1]);
            bar.style.height = Math.max(8, Math.round(value / 255 * 100)) + '%';
          });
        });
        current.frame = requestAnimationFrame(animateSound);
      }
      animateSound();
      current.timer = setTimeout(() => {
        if (playback === current) stopSound();
      }, Math.ceil((at - audioContext.currentTime) * 1000) + 60);
    } catch (error) {
      if (master) {
        try { master.disconnect(); } catch (ignored) {}
        oscillators.forEach(oscillator => {
          try { oscillator.stop(); } catch (ignored) {}
        });
      }
      if (version === soundVersion) {
        soundPending = false;
        soundError = 'Не удалось воспроизвести звук.';
        updateSoundUI();
      }
    }
  }

  function toggleSound() {
    if (playback || soundPending) stopSound();
    else startSound();
  }

  document.getElementById('open-menu').addEventListener('click', () => {
    show('menu');
    if (window.matchMedia('(max-width: 700px)').matches) {
      document.getElementById('phone').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });
  document.getElementById('nav-ok').addEventListener('click', confirm);
  document.getElementById('nav-back').addEventListener('click', back);
  document.querySelector('[data-nav=up]').addEventListener('click', () => moveMenu(-1));
  document.querySelector('[data-nav=down]').addEventListener('click', () => moveMenu(1));
  document.querySelectorAll('[data-key]').forEach(button => {
    button.addEventListener('click', () => pressKey(button.dataset.key));
  });
  document.querySelectorAll('[data-feature]').forEach(button => {
    button.addEventListener('click', () => show(button.dataset.feature));
  });

  detail.addEventListener('input', event => {
    if (event.target.id === 'sms-input') {
      state.sms = event.target.value;
      lastTap.key = '';
      updateSms(true);
    }
  });
  detail.addEventListener('click', event => {
    const button = event.target.closest('[data-action]');
    if (!button) return;
    if (button.dataset.action === 'snake-toggle') {
      toggleGame();
      if (window.matchMedia('(max-width: 700px)').matches) {
        document.getElementById('phone').scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else if (button.dataset.action === 'clear-sms') {
      state.sms = '';
      lastTap.key = '';
      updateSms();
      document.getElementById('sms-input').focus();
    } else if (button.dataset.action === 'sound-toggle') {
      toggleSound();
    }
  });

  document.addEventListener('keydown', event => {
    const target = event.target;
    if (target.matches('textarea, input, select') || target.isContentEditable) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    const directions = {
      ArrowUp: [0, -1], w: [0, -1], ц: [0, -1],
      ArrowLeft: [-1, 0], a: [-1, 0], ф: [-1, 0],
      ArrowDown: [0, 1], s: [0, 1], ы: [0, 1],
      ArrowRight: [1, 0], d: [1, 0], в: [1, 0]
    };
    if (state.view === 'snake' && directions[key]) {
      event.preventDefault();
      setDirection(...directions[key]);
    } else if ((state.view === 'home' || state.view === 'menu') && (key === 'ArrowUp' || key === 'ArrowDown')) {
      event.preventDefault();
      moveMenu(key === 'ArrowUp' ? -1 : 1);
    } else if (key === 'Escape') {
      event.preventDefault();
      back();
    } else if (key === 'Enter' && target.tagName !== 'BUTTON') {
      event.preventDefault();
      confirm();
    } else if (/^[0-9*#]$/.test(key)) {
      event.preventDefault();
      pressKey(key);
    }
  });

  render();
