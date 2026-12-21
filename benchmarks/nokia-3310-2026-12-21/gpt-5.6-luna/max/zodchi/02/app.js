(() => {
  'use strict';

  const app = document.getElementById('app');
  const menuViews = ['snake', 'sms', 'ringtone'];
  const melody = [
    { frequency: 659.25, duration: 0.16 },
    { frequency: 783.99, duration: 0.16 },
    { frequency: 987.77, duration: 0.2 },
    { frequency: 783.99, duration: 0.16 },
    { frequency: 659.25, duration: 0.16 },
    { frequency: 523.25, duration: 0.2 },
    { frequency: 659.25, duration: 0.16 },
    { frequency: 783.99, duration: 0.16 },
    { frequency: 659.25, duration: 0.24 }
  ];

  const state = {
    view: 'home',
    menuIndex: 0,
    smsTo: '',
    smsText: '',
    smsStatus: 'ГОТОВО К ВВОДУ',
    snake: createSnake(),
    ringtonePlaying: false,
    ringtoneStarted: 0
  };

  let snakeTimer = null;
  let toneFrame = null;
  let toneEndTimer = null;
  let audioContext = null;
  let oscillators = [];

  app.innerHTML = `
    <div class='stage'>
      <section class='phone' aria-label='Nokia 3310 с пиксельным экраном'>
        <div class='phone-top'>
          <div class='speaker' aria-hidden='true'><span></span><span></span><span></span></div>
          <div class='brand'>NOKIA <span>3310</span></div>
        </div>

        <div class='screen-bezel'>
          <div id='screen' class='screen' role='application' aria-label='Пиксельный экран'></div>
        </div>
        <div class='screen-footer'>ПИКСЕЛЬНЫЙ ЭКРАН</div>

        <div class='nav-area'>
          <div class='soft-key-row'>
            <button class='soft-key' type='button' data-action='menu'>МЕНЮ</button>
            <button class='soft-key' type='button' data-action='back'>НАЗАД</button>
          </div>
          <div class='nav-pad' aria-label='Навигация'>
            <button class='nav-button nav-up' type='button' data-action='up' aria-label='Вверх'>▲</button>
            <button class='nav-button nav-left' type='button' data-action='left' aria-label='Влево'>◀</button>
            <button class='nav-button nav-ok' type='button' data-action='ok'>OK</button>
            <button class='nav-button nav-right' type='button' data-action='right' aria-label='Вправо'>▶</button>
            <button class='nav-button nav-down' type='button' data-action='down' aria-label='Вниз'>▼</button>
          </div>
          <div class='key-grid' aria-label='Клавиатура'>
            <button class='key-button' type='button' data-key='1'>1</button>
            <button class='key-button' type='button' data-key='2'>2<span class='key-letter'>ABC</span></button>
            <button class='key-button' type='button' data-key='3'>3<span class='key-letter'>DEF</span></button>
            <button class='key-button' type='button' data-key='4'>4<span class='key-letter'>GHI</span></button>
            <button class='key-button' type='button' data-key='5'>5<span class='key-letter'>JKL</span></button>
            <button class='key-button' type='button' data-key='6'>6<span class='key-letter'>MNO</span></button>
            <button class='key-button' type='button' data-key='7'>7<span class='key-letter'>PQRS</span></button>
            <button class='key-button' type='button' data-key='8'>8<span class='key-letter'>TUV</span></button>
            <button class='key-button' type='button' data-key='9'>9<span class='key-letter'>WXYZ</span></button>
            <button class='key-button' type='button' data-key='*'>*</button>
            <button class='key-button' type='button' data-key='0'>0<span class='key-letter'>+</span></button>
            <button class='key-button' type='button' data-key='#'>#</button>
          </div>
        </div>
        <div class='phone-badge'>ЗМЕЙКА · SMS · РИНГТОН</div>
      </section>

      <aside class='legend'>
        <div class='legend-title'>ВНУТРИ ЭКРАНА</div>
        <div class='legend-list'>
          <div class='legend-card'>
            <span class='legend-mark'>01</span>
            <div><strong>ЗМЕЙКА</strong><small>Пиксельное поле и управление стрелками.</small></div>
          </div>
          <div class='legend-card'>
            <span class='legend-mark'>02</span>
            <div><strong>SMS</strong><small>Кому, текст сообщения и счётчик символов.</small></div>
          </div>
          <div class='legend-card'>
            <span class='legend-mark'>03</span>
            <div><strong>РИНГТОН</strong><small>Кнопка воспроизведения и движущийся визуализатор.</small></div>
          </div>
        </div>
      </aside>
    </div>`;

  function createSnake() {
    return {
      width: 21,
      height: 12,
      body: [{ x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }],
      dir: { x: 1, y: 0 },
      next: { x: 1, y: 0 },
      food: { x: 15, y: 6 },
      score: 0,
      running: false,
      over: false
    };
  }

  function escapeHtml(value) {
    return String(value)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll(String.fromCharCode(39), '&#39;')
      .replaceAll(String.fromCharCode(34), '&quot;');
  }

  function clockText() {
    return new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function homeMarkup() {
    const choices = [
      { view: 'snake', icon: '▦', title: 'ЗМЕЙКА', caption: 'ИГРАТЬ' },
      { view: 'sms', icon: '✉', title: 'SMS', caption: 'СОСТАВИТЬ' },
      { view: 'ringtone', icon: '≋', title: 'РИНГТОН', caption: 'ВИЗУАЛИЗАТОР' }
    ];

    return `
      <div class='screen-topline'><span>ГОТОВО</span><span id='home-clock'>${clockText()}</span><span>3310</span></div>
      <div class='home-view screen-view'>
        <div class='signal-row'><span class='signal-bars'>▮▮▮</span><span>ПИКСЕЛИ</span><span>МОНО</span></div>
        <div class='pixel-logo'>NOKIA</div>
        <div class='home-model'>3310 / ПИКСЕЛЬНЫЙ ЭКРАН</div>
        <div class='home-prompt'>ВЫБЕРИТЕ РЕЖИМ</div>
        <div class='app-list'>
          ${choices.map((item, index) => `
            <button class='app-tile${index === state.menuIndex ? ' selected' : ''}' type='button' data-view='${item.view}' aria-pressed='${index === state.menuIndex}'>
              <span class='app-icon'>${item.icon}</span>
              <span class='app-copy'><span class='app-title'>${item.title}</span><span class='app-caption'>${item.caption}</span></span>
              <span class='app-arrow'>›</span>
            </button>`).join('')}
        </div>
        <div class='home-footer'>▲▼ ИЛИ НАЖМИТЕ OK</div>
      </div>`;
  }

  function smsMarkup() {
    return `
      <div class='screen-topline'><span>SMS / СОСТАВИТЬ</span><span id='sms-count'>${state.smsText.length}/160</span></div>
      <div class='sms-view screen-view'>
        <label class='screen-field'>КОМУ
          <input id='sms-to' class='screen-input' type='text' maxlength='24' value='${escapeHtml(state.smsTo)}' placeholder='НОМЕР'>
        </label>
        <label class='screen-field'>ТЕКСТ
          <textarea id='sms-text' class='screen-textarea' maxlength='160' placeholder='НАПИШИТЕ СООБЩЕНИЕ'>${escapeHtml(state.smsText)}</textarea>
        </label>
        <div id='sms-status' class='sms-status'>${escapeHtml(state.smsStatus)}</div>
        <div class='screen-actions'>
          <button class='screen-button' type='button' data-action='send-sms'>СОХРАНИТЬ</button>
          <button class='screen-button' type='button' data-action='clear-sms'>ОЧИСТИТЬ</button>
        </div>
      </div>`;
  }

  function snakeStatus() {
    if (state.snake.over) return 'ИГРА ОКОНЧЕНА — OK ДЛЯ НОВОЙ';
    if (state.snake.running) return 'ДВИЖЕНИЕ — СТРЕЛКИ';
    return 'НАЖМИТЕ СТАРТ';
  }

  function snakeMarkup() {
    const label = state.snake.running ? 'ПАУЗА' : (state.snake.over ? 'ЗАНОВО' : 'СТАРТ');
    return `
      <div class='screen-topline'><span>ИГРА / ЗМЕЙКА</span><span>СЧЁТ <b id='snake-score'>${state.snake.score}</b></span></div>
      <div class='snake-view screen-view'>
        <div class='game-caption'><span>ПОЛЕ</span><span>21 × 12</span></div>
        <canvas id='snake-canvas' class='snake-canvas' width='84' height='48' aria-label='Пиксельное поле игры Змейка'></canvas>
        <div id='snake-status' class='status-line'>${snakeStatus()}</div>
        <div class='screen-actions'>
          <button class='screen-button' type='button' data-action='snake-toggle'>${label}</button>
          <button class='screen-button' type='button' data-action='back'>МЕНЮ</button>
        </div>
        <div class='game-tip'>СТРЕЛКИ — ДВИЖЕНИЕ · СЪЕШЬТЕ ПИКСЕЛЬ</div>
      </div>`;
  }

  function ringtoneMarkup() {
    return `
      <div class='screen-topline'><span>МЕЛОДИЯ</span><span id='tone-status'>${state.ringtonePlaying ? 'ИГРАЕТ' : 'ГОТОВО'}</span></div>
      <div class='ringtone-view screen-view'>
        <div class='ringtone-name'>КЛАССИЧЕСКИЙ<br>РИНГТОН</div>
        <div class='ringtone-subtitle'>ПИКСЕЛЬНЫЙ ВИЗУАЛИЗАТОР</div>
        <canvas id='ringtone-canvas' class='ringtone-canvas' width='168' height='48' aria-label='Визуализатор классического рингтона'></canvas>
        <div class='visualizer-caption'>ВОЛНА · ТОН · РИТМ</div>
        <div class='screen-actions'>
          <button id='ringtone-toggle' class='screen-button${state.ringtonePlaying ? ' is-playing' : ''}' type='button' data-action='ringtone-toggle'>${state.ringtonePlaying ? 'СТОП' : 'ИГРАТЬ'}</button>
          <button class='screen-button' type='button' data-action='back'>МЕНЮ</button>
        </div>
      </div>`;
  }

  function renderScreen() {
    const target = document.getElementById('screen');
    if (!target) return;

    if (state.view === 'home') target.innerHTML = homeMarkup();
    if (state.view === 'sms') target.innerHTML = smsMarkup();
    if (state.view === 'snake') target.innerHTML = snakeMarkup();
    if (state.view === 'ringtone') target.innerHTML = ringtoneMarkup();

    if (state.view === 'snake') drawSnake();
    if (state.view === 'ringtone') drawRingtone();
  }

  function openView(view) {
    if (view === 'home') {
      stopSnake();
      stopRingtone();
    } else {
      if (view !== 'snake') stopSnake();
      if (view !== 'ringtone') stopRingtone();
    }

    state.view = view;
    if (view === 'snake') state.snake = createSnake();
    renderScreen();
  }

  function moveMenu(delta) {
    state.menuIndex = (state.menuIndex + delta + menuViews.length) % menuViews.length;
    app.querySelectorAll('.app-tile').forEach((tile, index) => {
      const selected = index === state.menuIndex;
      tile.classList.toggle('selected', selected);
      tile.setAttribute('aria-pressed', String(selected));
    });
  }

  function startSnakeTimer() {
    clearInterval(snakeTimer);
    snakeTimer = window.setInterval(tickSnake, 145);
  }

  function stopSnakeTimer() {
    if (snakeTimer !== null) {
      window.clearInterval(snakeTimer);
      snakeTimer = null;
    }
  }

  function stopSnake() {
    stopSnakeTimer();
    state.snake.running = false;
  }

  function setSnakeDirection(x, y) {
    if (state.view !== 'snake' || state.snake.over) return;
    const current = state.snake.next;
    if (x === -current.x && y === -current.y) return;
    state.snake.next = { x, y };
  }

  function placeFood() {
    const snake = state.snake;
    const open = [];
    for (let y = 0; y < snake.height; y += 1) {
      for (let x = 0; x < snake.width; x += 1) {
        if (!snake.body.some(segment => segment.x === x && segment.y === y)) open.push({ x, y });
      }
    }
    snake.food = open.length ? open[Math.floor(Math.random() * open.length)] : { x: 0, y: 0 };
  }

  function tickSnake() {
    const snake = state.snake;
    if (state.view !== 'snake' || !snake.running) return;

    const head = snake.body[0];
    const next = { x: head.x + snake.next.x, y: head.y + snake.next.y };
    const hitWall = next.x < 0 || next.y < 0 || next.x >= snake.width || next.y >= snake.height;
    const hitBody = snake.body.some(segment => segment.x === next.x && segment.y === next.y);

    if (hitWall || hitBody) {
      snake.over = true;
      snake.running = false;
      stopSnakeTimer();
      renderSnakeMeta();
      drawSnake();
      return;
    }

    snake.dir = { ...snake.next };
    snake.body.unshift(next);
    if (next.x === snake.food.x && next.y === snake.food.y) {
      snake.score += 1;
      placeFood();
    } else {
      snake.body.pop();
    }

    renderSnakeMeta();
    drawSnake();
  }

  function drawSnake() {
    const canvas = document.getElementById('snake-canvas');
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const snake = state.snake;
    const cell = 4;

    context.imageSmoothingEnabled = false;
    context.fillStyle = '#b8cd8c';
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = 'rgba(35, 61, 39, 0.13)';
    for (let x = 0; x <= snake.width; x += 1) context.fillRect(x * cell, 0, 1, canvas.height);
    for (let y = 0; y <= snake.height; y += 1) context.fillRect(0, y * cell, canvas.width, 1);

    context.fillStyle = '#233d27';
    context.fillRect(snake.food.x * cell + 1, snake.food.y * cell + 1, cell - 2, cell - 2);

    snake.body.slice().reverse().forEach((segment, reversedIndex) => {
      const isHead = reversedIndex === snake.body.length - 1;
      context.fillStyle = isHead ? '#142518' : '#385b35';
      context.fillRect(segment.x * cell, segment.y * cell, cell - 1, cell - 1);
    });

    const head = snake.body[0];
    context.fillStyle = '#d4e5a5';
    const eyeX = head.x * cell + (snake.dir.x < 0 ? 1 : snake.dir.x > 0 ? 2 : 1);
    const eyeY = head.y * cell + (snake.dir.y < 0 ? 1 : snake.dir.y > 0 ? 2 : 1);
    context.fillRect(eyeX, eyeY, 1, 1);
    context.strokeStyle = '#233d27';
    context.strokeRect(0.5, 0.5, canvas.width - 1, canvas.height - 1);
  }

  function renderSnakeMeta() {
    const score = document.getElementById('snake-score');
    const status = document.getElementById('snake-status');
    const toggle = document.querySelector('[data-action=snake-toggle]');
    if (score) score.textContent = String(state.snake.score);
    if (status) status.textContent = snakeStatus();
    if (toggle) toggle.textContent = state.snake.running ? 'ПАУЗА' : (state.snake.over ? 'ЗАНОВО' : 'СТАРТ');
  }

  function updateSmsUi() {
    const count = document.getElementById('sms-count');
    const text = document.getElementById('sms-text');
    const status = document.getElementById('sms-status');
    if (count) count.textContent = `${state.smsText.length}/160`;
    if (text && text.value !== state.smsText) text.value = state.smsText;
    if (status) status.textContent = state.smsStatus;
  }

  function appendSmsKey(key) {
    if (state.view !== 'sms') return;
    const input = document.getElementById('sms-text');
    if (!input) return;
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    const value = `${input.value.slice(0, start)}${key}${input.value.slice(end)}`.slice(0, 160);
    state.smsText = value;
    input.value = value;
    const caret = Math.min(start + key.length, value.length);
    input.focus();
    input.setSelectionRange(caret, caret);
    state.smsStatus = 'ГОТОВО К ВВОДУ';
    updateSmsUi();
  }

  function toggleSnake() {
    if (state.view !== 'snake') return;
    if (state.snake.over) state.snake = createSnake();
    state.snake.running = !state.snake.running;
    renderScreen();
    if (state.snake.running) startSnakeTimer();
    else stopSnakeTimer();
  }

  function ringtoneDuration() {
    return melody.reduce((total, note) => total + note.duration, 0);
  }

  function syncRingtoneUi() {
    const button = document.getElementById('ringtone-toggle');
    const status = document.getElementById('tone-status');
    if (button) {
      button.textContent = state.ringtonePlaying ? 'СТОП' : 'ИГРАТЬ';
      button.classList.toggle('is-playing', state.ringtonePlaying);
    }
    if (status) status.textContent = state.ringtonePlaying ? 'ИГРАЕТ' : 'ГОТОВО';
  }

  function drawRingtone() {
    const canvas = document.getElementById('ringtone-canvas');
    if (!canvas) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const now = Date.now();
    const elapsed = state.ringtonePlaying ? now - state.ringtoneStarted : 0;
    const total = ringtoneDuration() * 1000;

    context.imageSmoothingEnabled = false;
    context.fillStyle = '#d4e5a5';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = 'rgba(35, 61, 39, 0.3)';
    context.beginPath();
    context.moveTo(0, 24.5);
    context.lineTo(canvas.width, 24.5);
    context.stroke();

    for (let index = 0; index < 24; index += 1) {
      const wave = Math.abs(Math.sin(index * 0.81 + elapsed / 105));
      const envelope = state.ringtonePlaying ? 0.45 + Math.abs(Math.sin(elapsed / 170 + index / 2.8)) * 0.5 : 0.35;
      const height = Math.max(4, Math.floor((wave * 0.58 + envelope * 0.42) * 34));
      const x = index * 7;
      context.fillStyle = index % 4 === 0 ? '#233d27' : '#547548';
      context.fillRect(x, Math.floor((canvas.height - height) / 2), 4, height);
    }

    if (state.ringtonePlaying) {
      const marker = Math.min(canvas.width - 2, Math.floor((elapsed % total) / total * canvas.width));
      context.fillStyle = '#142518';
      context.fillRect(marker, 3, 2, canvas.height - 6);
    }

    context.strokeStyle = '#233d27';
    context.strokeRect(0.5, 0.5, canvas.width - 1, canvas.height - 1);
  }

  function animateRingtone() {
    drawRingtone();
    if (state.view === 'ringtone' && state.ringtonePlaying) toneFrame = window.requestAnimationFrame(animateRingtone);
    else toneFrame = null;
  }

  function startRingtone() {
    if (state.ringtonePlaying) return;
    state.ringtonePlaying = true;
    state.ringtoneStarted = Date.now();
    oscillators = [];

    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) {
      try {
        if (!audioContext || audioContext.state === 'closed') audioContext = new AudioCtor();
        if (audioContext.resume) audioContext.resume().catch(() => {});
        let when = audioContext.currentTime + 0.04;
        melody.forEach(note => {
          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();
          const end = when + note.duration;
          oscillator.type = 'square';
          oscillator.frequency.setValueAtTime(note.frequency, when);
          gain.gain.setValueAtTime(0.0001, when);
          gain.gain.exponentialRampToValueAtTime(0.12, when + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, end - 0.01);
          oscillator.connect(gain);
          gain.connect(audioContext.destination);
          oscillator.start(when);
          oscillator.stop(end);
          oscillators.push(oscillator);
          when = end;
        });
      } catch (error) {
        oscillators = [];
      }
    }

    if (toneEndTimer) window.clearTimeout(toneEndTimer);
    toneEndTimer = window.setTimeout(stopRingtone, ringtoneDuration() * 1000 + 120);
    syncRingtoneUi();
    if (toneFrame) window.cancelAnimationFrame(toneFrame);
    animateRingtone();
  }

  function stopRingtone() {
    if (toneEndTimer) {
      window.clearTimeout(toneEndTimer);
      toneEndTimer = null;
    }
    if (toneFrame) {
      window.cancelAnimationFrame(toneFrame);
      toneFrame = null;
    }
    oscillators.forEach(oscillator => {
      try {
        oscillator.stop();
        oscillator.disconnect();
      } catch (error) {
      }
    });
    oscillators = [];
    state.ringtonePlaying = false;
    syncRingtoneUi();
    if (state.view === 'ringtone') drawRingtone();
  }

  function toggleRingtone() {
    if (state.ringtonePlaying) stopRingtone();
    else startRingtone();
  }

  function handleAction(action) {
    if (action === 'up') {
      if (state.view === 'home') moveMenu(-1);
      if (state.view === 'snake') setSnakeDirection(0, -1);
      return;
    }
    if (action === 'down') {
      if (state.view === 'home') moveMenu(1);
      if (state.view === 'snake') setSnakeDirection(0, 1);
      return;
    }
    if (action === 'left') {
      if (state.view === 'home') moveMenu(-1);
      if (state.view === 'snake') setSnakeDirection(-1, 0);
      return;
    }
    if (action === 'right') {
      if (state.view === 'home') moveMenu(1);
      if (state.view === 'snake') setSnakeDirection(1, 0);
      return;
    }
    if (action === 'ok' || action === 'select') {
      if (state.view === 'home') openView(menuViews[state.menuIndex]);
      else if (state.view === 'snake') toggleSnake();
      else if (state.view === 'ringtone') toggleRingtone();
      return;
    }
    if (action === 'menu') {
      if (state.view === 'home') openView(menuViews[state.menuIndex]);
      else openView('home');
      return;
    }
    if (action === 'back') {
      openView('home');
      return;
    }
    if (action === 'snake-toggle') {
      toggleSnake();
      return;
    }
    if (action === 'ringtone-toggle') {
      toggleRingtone();
      return;
    }
    if (action === 'send-sms') {
      state.smsStatus = state.smsText.trim() ? 'SMS СОХРАНЕНО' : 'НАПИШИТЕ ТЕКСТ';
      updateSmsUi();
      return;
    }
    if (action === 'clear-sms') {
      state.smsText = '';
      state.smsStatus = 'ПОЛЕ ОЧИЩЕНО';
      updateSmsUi();
    }
  }

  app.addEventListener('click', event => {
    const button = event.target.closest ? event.target.closest('button') : null;
    if (!button || !app.contains(button)) return;
    if (button.dataset.key !== undefined) {
      appendSmsKey(button.dataset.key);
      return;
    }
    if (button.dataset.view) {
      openView(button.dataset.view);
      return;
    }
    if (button.dataset.action) handleAction(button.dataset.action);
  });

  app.addEventListener('input', event => {
    const target = event.target;
    if (target.id === 'sms-to') state.smsTo = target.value;
    if (target.id === 'sms-text') {
      state.smsText = target.value.slice(0, 160);
      if (target.value !== state.smsText) target.value = state.smsText;
      state.smsStatus = 'ГОТОВО К ВВОДУ';
      updateSmsUi();
    }
  });

  document.addEventListener('keydown', event => {
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA') {
      if (event.key !== 'Escape') return;
    }
    const actions = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right'
    };
    if (actions[event.key]) {
      event.preventDefault();
      handleAction(actions[event.key]);
    } else if (event.key === 'Enter' && tag !== 'BUTTON') {
      event.preventDefault();
      handleAction('ok');
    } else if (event.key === 'Escape') {
      event.preventDefault();
      handleAction('back');
    }
  });

  window.setInterval(() => {
    const clock = document.getElementById('home-clock');
    if (clock && state.view === 'home') clock.textContent = clockText();
  }, 1000);

  renderScreen();
})();
