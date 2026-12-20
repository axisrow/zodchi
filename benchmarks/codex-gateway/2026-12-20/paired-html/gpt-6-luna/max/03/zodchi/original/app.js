(() => {
  const app = document.querySelector('#app');
  if (!app) return;

  app.innerHTML = `
    <header class='intro'>
      <p class='eyebrow'>КАРМАННЫЙ РЕТРО-ОПЫТ</p>
      <h1>Nokia <span>3310</span></h1>
      <p>Пиксельный экран, знакомые кнопки и три функции: Змейка, SMS и визуализация рингтона.</p>
    </header>
    <section class='phone' aria-label='Интерактивный телефон Nokia 3310'>
      <div class='speaker' aria-hidden='true'><i></i><i></i><i></i><i></i><i></i></div>
      <div class='brand'>NOKIA<small>3310</small></div>
      <div class='screen-frame'>
        <div class='screen-glass'>
          <div class='screen-status'><span>3310</span><span class='signal' aria-label='Индикатор сигнала'>▂▄▆ ▰</span></div>
          <div id='display' class='display' role='region' aria-live='polite' aria-label='Пиксельный экран телефона'></div>
          <div class='screen-footer'><span id='screen-label'>ГЛАВНОЕ МЕНЮ</span><span aria-hidden='true'>●</span></div>
        </div>
      </div>
      <div class='softkeys'>
        <button type='button' class='softkey' data-view='home' aria-label='Главное меню'>Меню</button>
        <button type='button' class='softkey' data-action='back'>Назад</button>
      </div>
      <nav class='app-nav' aria-label='Функции телефона'>
        <button type='button' data-view='home' aria-pressed='false'><span aria-hidden='true'>⌂</span><small>Меню</small></button>
        <button type='button' data-view='snake' aria-pressed='false'><span aria-hidden='true'>▦</span><small>Змейка</small></button>
        <button type='button' data-view='sms' aria-pressed='false'><span aria-hidden='true'>✉</span><small>SMS</small></button>
        <button type='button' data-view='ringtone' aria-pressed='false'><span aria-hidden='true'>♫</span><small>Рингтон</small></button>
      </nav>
      <div class='keypad' aria-label='Цифровая клавиатура'>
        <button type='button' class='key' data-key='1'><span>1</span><small>.,?!</small></button>
        <button type='button' class='key' data-key='2'><span>2</span><small>ABC</small></button>
        <button type='button' class='key' data-key='3'><span>3</span><small>DEF</small></button>
        <button type='button' class='key' data-key='4'><span>4</span><small>GHI</small></button>
        <button type='button' class='key' data-key='5'><span>5</span><small>JKL</small></button>
        <button type='button' class='key' data-key='6'><span>6</span><small>MNO</small></button>
        <button type='button' class='key' data-key='7'><span>7</span><small>PQRS</small></button>
        <button type='button' class='key' data-key='8'><span>8</span><small>TUV</small></button>
        <button type='button' class='key' data-key='9'><span>9</span><small>WXYZ</small></button>
        <button type='button' class='key' data-key='*'><span>*</span><small></small></button>
        <button type='button' class='key' data-key='0'><span>0</span><small>+</small></button>
        <button type='button' class='key' data-key='#'><span>#</span><small></small></button>
      </div>
      <div class='phone-foot' aria-hidden='true'><span></span><span>3310</span><span></span></div>
    </section>
    <aside class='help-card' aria-label='Подсказки по управлению'>
      <h2>Управление</h2>
      <p><strong>Змейка:</strong> стрелки клавиатуры или кнопки телефона 2, 4, 6 и 8.</p>
      <p><strong>SMS:</strong> печатайте текст или добавляйте цифры клавишами телефона.</p>
    </aside>`;

  const display = document.querySelector('#display');
  const screenLabel = document.querySelector('#screen-label');
  const labels = { home: 'ГЛАВНОЕ МЕНЮ', snake: 'ИГРА', sms: 'СООБЩЕНИЕ', ringtone: 'МЕЛОДИЯ' };
  const grid = { columns: 20, rows: 12, cell: 10 };
  let view = 'home';
  let draftSms = '';
  let savedSms = '';
  let smsStatus = '';
  let game = {
    snake: [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }],
    food: { x: 14, y: 6 },
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    score: 0,
    running: false,
    over: false,
    won: false
  };
  let toneRunning = false;
  let toneIndex = 0;
  let toneTimer = null;
  let audioContext = null;
  let activeOscillator = null;
  const melody = [
    { hz: 659.25, ms: 180 }, { hz: 587.33, ms: 180 }, { hz: 369.99, ms: 340 },
    { hz: 415.30, ms: 340 }, { hz: 554.37, ms: 340 }, { hz: 493.88, ms: 340 },
    { hz: 293.66, ms: 340 }, { hz: 329.63, ms: 500 }, { hz: 493.88, ms: 180 },
    { hz: 440.00, ms: 180 }, { hz: 277.18, ms: 340 }, { hz: 329.63, ms: 340 },
    { hz: 440.00, ms: 520 }
  ];

  function escapeHtml(value) {
    return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  function homeMarkup() {
    return `<p class='lcd-kicker'>ГОТОВ К РАБОТЕ</p>
      <h2>Чем займёмся?</h2>
      <div class='menu-list'>
        <button type='button' class='menu-item' data-view='snake'><span class='menu-icon' aria-hidden='true'>▦</span><span><b>Змейка</b><small>Пиксельная аркада</small></span><span class='arrow' aria-hidden='true'>›</span></button>
        <button type='button' class='menu-item' data-view='sms'><span class='menu-icon' aria-hidden='true'>✉</span><span><b>Новое SMS</b><small>Составить сообщение</small></span><span class='arrow' aria-hidden='true'>›</span></button>
        <button type='button' class='menu-item' data-view='ringtone'><span class='menu-icon' aria-hidden='true'>♫</span><span><b>Рингтон</b><small>Пиксельный визуализатор</small></span><span class='arrow' aria-hidden='true'>›</span></button>
      </div>`;
  }

  function snakeMarkup() {
    const status = game.won ? 'Поле заполнено!' : game.over ? 'Игра окончена' : game.running ? 'Игра идёт' : 'Нажмите старт или стрелку';
    const buttonText = game.running ? 'Пауза' : game.over ? 'Заново' : 'Старт';
    return `<div class='screen-heading'><span>ЗМЕЙКА</span><span class='score-chip'>СЧЁТ <b>${game.score}</b></span></div>
      <canvas id='snake-canvas' class='snake-canvas' width='200' height='120' role='img' aria-label='Пиксельное поле игры Змейка'></canvas>
      <p class='game-status'>${status}</p>
      <div class='game-toolbar'><button type='button' data-action='game-toggle'>${buttonText}</button><span class='game-help'>Стрелки · 2/4/6/8</span></div>
      <div class='dpad' aria-label='Направление движения'>
        <span></span><button type='button' data-direction='up' aria-label='Вверх'>▲</button><span></span>
        <button type='button' data-direction='left' aria-label='Влево'>◀</button><span class='dpad-center' aria-hidden='true'>●</span><button type='button' data-direction='right' aria-label='Вправо'>▶</button>
        <span></span><button type='button' data-direction='down' aria-label='Вниз'>▼</button><span></span>
      </div>`;
  }

  function smsMarkup() {
    const note = smsStatus ? `<div class='sms-note' role='status'><b>${escapeHtml(smsStatus)}</b>${savedSms ? `<p>${escapeHtml(savedSms)}</p>` : ''}</div>` : '';
    return `<div class='screen-heading'><span>НОВОЕ SMS</span><span>160</span></div>
      <label class='sms-label' for='sms-text'>Текст сообщения</label>
      <textarea id='sms-text' maxlength='160' placeholder='Напишите сообщение…'>${escapeHtml(draftSms)}</textarea>
      <div class='sms-meta'><span>Максимум 160 символов</span><output id='sms-count'>${draftSms.length} / 160</output></div>
      <div class='sms-actions'><button type='button' data-action='sms-finish'>Готово</button><button type='button' data-action='sms-clear'>Очистить</button></div>
      ${note}`;
  }

  function ringtoneMarkup() {
    return `<div class='screen-heading'><span>КЛАССИЧЕСКИЙ РИНГТОН</span></div>
      <canvas id='tone-canvas' class='tone-canvas' width='240' height='76' role='img' aria-label='Пиксельная визуализация мелодии'></canvas>
      <p class='tone-copy'>Визуализация классической мелодии Nokia. Нажмите, чтобы включить или остановить.</p>
      <button type='button' class='tone-button' data-action='tone-toggle'>${toneRunning ? '■ Остановить' : '▶ Включить рингтон'}</button>
      <p class='tone-status' role='status'>${toneRunning ? 'Рингтон звучит' : 'Ожидание запуска'}</p>`;
  }

  function render() {
    screenLabel.textContent = labels[view];
    document.querySelectorAll('[data-view]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.view === view));
    });
    if (view === 'home') display.innerHTML = homeMarkup();
    if (view === 'snake') display.innerHTML = snakeMarkup();
    if (view === 'sms') display.innerHTML = smsMarkup();
    if (view === 'ringtone') display.innerHTML = ringtoneMarkup();
    if (view === 'snake') drawSnake();
    if (view === 'ringtone') drawTone();
  }

  function setView(nextView) {
    if (!labels[nextView]) return;
    if (view === 'snake' && nextView !== 'snake') game.running = false;
    if (view === 'ringtone' && nextView !== 'ringtone') stopTone();
    view = nextView;
    render();
  }

  function resetGame(startNow) {
    game = {
      snake: [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }],
      food: { x: 14, y: 6 },
      direction: { x: 1, y: 0 },
      nextDirection: { x: 1, y: 0 },
      score: 0,
      running: Boolean(startNow),
      over: false,
      won: false
    };
  }

  function randomFood() {
    for (let attempt = 0; attempt < grid.columns * grid.rows; attempt += 1) {
      const point = { x: Math.floor(Math.random() * grid.columns), y: Math.floor(Math.random() * grid.rows) };
      if (!game.snake.some(part => part.x === point.x && part.y === point.y)) return point;
    }
    return null;
  }

  function drawSnake() {
    const canvas = document.querySelector('#snake-canvas');
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.fillStyle = '#b9cf86';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = '#77945a55';
    context.lineWidth = 1;
    for (let x = 0; x <= grid.columns; x += 1) {
      context.beginPath(); context.moveTo(x * grid.cell + .5, 0); context.lineTo(x * grid.cell + .5, canvas.height); context.stroke();
    }
    for (let y = 0; y <= grid.rows; y += 1) {
      context.beginPath(); context.moveTo(0, y * grid.cell + .5); context.lineTo(canvas.width, y * grid.cell + .5); context.stroke();
    }
    context.fillStyle = '#244c31';
    game.snake.forEach((part, index) => {
      context.fillRect(part.x * grid.cell + 1, part.y * grid.cell + 1, grid.cell - 2, grid.cell - 2);
      if (index === 0) {
        context.fillStyle = '#d4eaa4';
        context.fillRect(part.x * grid.cell + 6, part.y * grid.cell + 3, 2, 2);
        context.fillStyle = '#244c31';
      }
    });
    if (game.food) {
      context.fillStyle = '#466d37';
      context.fillRect(game.food.x * grid.cell + 2, game.food.y * grid.cell + 2, 6, 6);
    }
  }

  function turn(dx, dy) {
    if (game.over) resetGame(false);
    const current = game.nextDirection;
    if (dx === -current.x && dy === -current.y) return;
    game.nextDirection = { x: dx, y: dy };
    game.running = true;
    render();
  }

  function stepGame() {
    game.direction = game.nextDirection;
    const head = game.snake[0];
    const next = { x: head.x + game.direction.x, y: head.y + game.direction.y };
    const eating = game.food && next.x === game.food.x && next.y === game.food.y;
    const hitsBody = game.snake.some((part, index) => part.x === next.x && part.y === next.y && (eating || index < game.snake.length - 1));
    if (next.x < 0 || next.y < 0 || next.x >= grid.columns || next.y >= grid.rows || hitsBody) {
      game.running = false;
      game.over = true;
      render();
      return;
    }
    game.snake.unshift(next);
    if (eating) {
      game.score += 10;
      game.food = randomFood();
      if (!game.food) { game.running = false; game.over = true; game.won = true; }
      render();
      return;
    }
    game.snake.pop();
    drawSnake();
  }

  function updateSmsCount() {
    const count = document.querySelector('#sms-count');
    if (count) count.textContent = `${draftSms.length} / 160`;
  }

  function drawTone() {
    const canvas = document.querySelector('#tone-canvas');
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.fillStyle = '#a9c477';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#73905255';
    for (let y = 18; y < canvas.height; y += 18) context.fillRect(0, y, canvas.width, 1);
    const time = toneRunning ? Date.now() / 120 : 0;
    for (let index = 0; index < 24; index += 1) {
      const wave = toneRunning ? (Math.sin(time + index * .72) + 1) / 2 : (Math.sin(index * .65) + 1) / 4;
      const height = Math.max(5, Math.round(7 + wave * 43));
      context.fillStyle = index % 4 === 0 ? '#214b30' : '#37663c';
      context.fillRect(7 + index * 9, canvas.height - height - 4, 5, height);
    }
  }

  function playToneNote() {
    if (!toneRunning) return;
    const note = melody[toneIndex % melody.length];
    toneIndex += 1;
    if (audioContext) {
      try {
        const oscillator = audioContext.createOscillator();
        const volume = audioContext.createGain();
        const now = audioContext.currentTime;
        oscillator.type = 'sine';
        oscillator.frequency.setValueAtTime(note.hz, now);
        volume.gain.setValueAtTime(.0001, now);
        volume.gain.exponentialRampToValueAtTime(.045, now + .025);
        volume.gain.exponentialRampToValueAtTime(.0001, now + note.ms / 1000);
        oscillator.connect(volume);
        volume.connect(audioContext.destination);
        activeOscillator = oscillator;
        oscillator.onended = () => { if (activeOscillator === oscillator) activeOscillator = null; };
        oscillator.start(now);
        oscillator.stop(now + note.ms / 1000);
      } catch (error) { activeOscillator = null; }
    }
    toneTimer = window.setTimeout(playToneNote, note.ms);
  }

  function stopTone() {
    toneRunning = false;
    if (toneTimer) window.clearTimeout(toneTimer);
    toneTimer = null;
    if (activeOscillator) {
      try { activeOscillator.stop(); } catch (error) { /* Уже остановлен */ }
      activeOscillator = null;
    }
  }

  function toggleTone() {
    if (toneRunning) {
      stopTone();
      render();
      return;
    }
    toneRunning = true;
    toneIndex = 0;
    const AudioContextType = window.AudioContext || window.webkitAudioContext;
    if (!audioContext && AudioContextType) {
      try { audioContext = new AudioContextType(); } catch (error) { audioContext = null; }
    }
    if (audioContext && audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    playToneNote();
    render();
  }

  function toggleGame() {
    if (game.running) game.running = false;
    else {
      if (game.over) resetGame(false);
      game.running = true;
    }
    render();
  }

  document.addEventListener('click', event => {
    const viewButton = event.target.closest('[data-view]');
    if (viewButton) { setView(viewButton.dataset.view); return; }

    const directionButton = event.target.closest('[data-direction]');
    if (directionButton && view === 'snake') {
      const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
      const [dx, dy] = directions[directionButton.dataset.direction];
      turn(dx, dy);
      return;
    }

    const keyButton = event.target.closest('[data-key]');
    if (keyButton) {
      const key = keyButton.dataset.key;
      if (view === 'sms') {
        const field = document.querySelector('#sms-text');
        if (!field) return;
        const start = field.selectionStart;
        const end = field.selectionEnd;
        const nextValue = field.value.slice(0, start) + key + field.value.slice(end);
        if (nextValue.length <= 160) {
          field.value = nextValue;
          field.setSelectionRange(start + key.length, start + key.length);
          draftSms = nextValue;
          savedSms = '';
          smsStatus = '';
          const note = document.querySelector('.sms-note');
          if (note) note.remove();
          updateSmsCount();
        }
        field.focus();
      } else if (view === 'snake') {
        const directions = { '2': [0, -1], '4': [-1, 0], '6': [1, 0], '8': [0, 1] };
        if (directions[key]) turn(directions[key][0], directions[key][1]);
      }
      return;
    }

    const actionButton = event.target.closest('[data-action]');
    if (!actionButton) return;
    const action = actionButton.dataset.action;
    if (action === 'back') setView('home');
    if (action === 'game-toggle') toggleGame();
    if (action === 'game-reset') { resetGame(false); render(); }
    if (action === 'sms-clear') {
      draftSms = ''; savedSms = ''; smsStatus = '';
      render();
      document.querySelector('#sms-text').focus();
    }
    if (action === 'sms-finish') {
      if (!draftSms.trim()) { savedSms = ''; smsStatus = 'Сначала наберите текст.'; }
      else { savedSms = draftSms.trim(); smsStatus = 'Сообщение составлено'; }
      render();
    }
    if (action === 'tone-toggle') toggleTone();
  });

  document.addEventListener('input', event => {
    if (event.target.id !== 'sms-text') return;
    draftSms = event.target.value.slice(0, 160);
    savedSms = '';
    smsStatus = '';
    const note = document.querySelector('.sms-note');
    if (note) note.remove();
    updateSmsCount();
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { setView('home'); return; }
    if (view !== 'snake' || event.target.matches('textarea, input, [contenteditable=true]')) return;
    if (event.key === ' ' || event.code === 'Space') {
      event.preventDefault();
      toggleGame();
      return;
    }
    const directions = {
      ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
      w: [0, -1], W: [0, -1], s: [0, 1], S: [0, 1], a: [-1, 0], A: [-1, 0], d: [1, 0], D: [1, 0],
      '2': [0, -1], '8': [0, 1], '4': [-1, 0], '6': [1, 0]
    };
    const direction = directions[event.key];
    if (direction) { event.preventDefault(); turn(direction[0], direction[1]); }
  });

  window.setInterval(() => {
    if (view === 'snake' && game.running) stepGame();
    if (view === 'ringtone' && toneRunning) drawTone();
  }, 150);

  render();
})();
