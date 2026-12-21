(() => {
  const app = document.querySelector('#app');

  app.innerHTML = `
    <section class='phone-shell' aria-label='Nokia 3310'>
      <div class='speaker'></div>
      <div class='branding'><strong>NOKIA</strong><small>3310</small></div>
      <div class='screen-frame'>
        <div class='screen'>
          <div class='topline'>
            <span class='signal' aria-label='сигнал'><i></i><i></i><i></i><i></i></span>
            <span>СЕТЬ</span>
            <span id='clock'>00:00</span>
          </div>
          <section class='panel active' data-panel='snake'>
            <div class='panel-title'><span>ЗМЕЙКА</span><span>СЧЁТ <b id='score'>000</b></span></div>
            <canvas id='snake-canvas' width='192' height='96' aria-label='Игра Змейка'></canvas>
            <p class='screen-note' id='snake-note'>СТРЕЛКИ — ДВИЖЕНИЕ<br>OK — НОВАЯ ИГРА</p>
          </section>
          <section class='panel' data-panel='sms'>
            <div class='panel-title'><span>НОВОЕ SMS</span><span id='sms-counter'>0/160</span></div>
            <textarea id='sms-text' maxlength='160' placeholder='НАПИШИТЕ СООБЩЕНИЕ' aria-label='Текст SMS'></textarea>
            <div class='sms-actions'>
              <button class='lcd-button' data-action='clear-sms'>ОЧИСТИТЬ</button>
              <button class='lcd-button' data-action='save-sms'>СОХРАНИТЬ</button>
            </div>
            <p class='screen-note'>СОСТАВЬТЕ SMS И СОХРАНИТЕ ЕГО</p>
          </section>
          <section class='panel' data-panel='ring'>
            <div class='panel-title'><span>РИНГТОН</span><span>MONO</span></div>
            <canvas id='ring-canvas' width='320' height='110' aria-label='Визуализатор рингтона'></canvas>
            <p class='visualizer-caption'>КЛАССИЧЕСКИЙ РИНГТОН</p>
            <div class='sms-actions'>
              <button class='lcd-button' data-action='toggle-ring'>СТАРТ</button>
              <button class='lcd-button' data-action='reset-ring'>СБРОС</button>
            </div>
          </section>
        </div>
      </div>
      <nav class='tab-row' aria-label='Меню телефона'>
        <button class='tab active' data-view='snake'>ЗМЕЙКА</button>
        <button class='tab' data-view='sms'>SMS</button>
        <button class='tab' data-view='ring'>ЗВУК</button>
      </nav>
      <div class='controls-label'><span>ВЫБОР</span><span>МЕНЮ</span></div>
      <div class='keypad'>
        <button class='key blank' tabindex='-1'>.</button>
        <button class='key' data-key='up'>▲</button>
        <button class='key blank' tabindex='-1'>.</button>
        <button class='key' data-key='left'>◀</button>
        <button class='center-key' data-key='ok'>OK</button>
        <button class='key' data-key='right'>▶</button>
        <button class='key blank' tabindex='-1'>.</button>
        <button class='key' data-key='down'>▼</button>
        <button class='key blank' tabindex='-1'>.</button>
      </div>
      <div class='status' id='status' role='status'>ГОТОВО</div>
    </section>
  `;

  const state = {
    view: 'snake',
    snake: [{ x: 5, y: 4 }, { x: 4, y: 4 }, { x: 3, y: 4 }],
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    food: { x: 12, y: 4 },
    score: 0,
    snakeTimer: null,
    ringTimer: null,
    ringPlaying: false,
    ringPhase: 0
  };

  const $ = (selector) => document.querySelector(selector);
  const panels = [...document.querySelectorAll('[data-panel]')];
  const tabs = [...document.querySelectorAll('[data-view]')];
  const snakeCanvas = $('#snake-canvas');
  const snakeContext = snakeCanvas.getContext('2d');
  const ringCanvas = $('#ring-canvas');
  const ringContext = ringCanvas.getContext('2d');

  function setStatus(message) {
    $('#status').textContent = message;
  }

  function updateClock() {
    $('#clock').textContent = new Date().toLocaleTimeString('ru-RU', {
      hour: '2-digit',
      minute: '2-digit'
    });
  }

  function drawSnake() {
    const cell = 12;
    snakeContext.fillStyle = '#8eae0d';
    snakeContext.fillRect(0, 0, snakeCanvas.width, snakeCanvas.height);
    snakeContext.strokeStyle = '#84a20c';
    snakeContext.lineWidth = 1;
    for (let x = 0; x <= 16; x += 1) {
      snakeContext.beginPath();
      snakeContext.moveTo(x * cell, 0);
      snakeContext.lineTo(x * cell, 96);
      snakeContext.stroke();
    }
    for (let y = 0; y <= 8; y += 1) {
      snakeContext.beginPath();
      snakeContext.moveTo(0, y * cell);
      snakeContext.lineTo(192, y * cell);
      snakeContext.stroke();
    }
    snakeContext.fillStyle = '#0f380f';
    snakeContext.fillRect(state.food.x * cell + 2, state.food.y * cell + 2, 8, 8);
    state.snake.forEach((part, index) => {
      snakeContext.fillStyle = index === 0 ? '#173f12' : '#285914';
      snakeContext.fillRect(part.x * cell + 1, part.y * cell + 1, 10, 10);
      if (index === 0) {
        snakeContext.fillStyle = '#9bbc0f';
        snakeContext.fillRect(part.x * cell + 4, part.y * cell + 3, 2, 2);
      }
    });
    $('#score').textContent = String(state.score).padStart(3, '0');
  }

  function randomFood() {
    let candidate;
    do {
      candidate = { x: Math.floor(Math.random() * 16), y: Math.floor(Math.random() * 8) };
    } while (state.snake.some((part) => part.x === candidate.x && part.y === candidate.y));
    return candidate;
  }

  function snakeTick() {
    state.direction = state.nextDirection;
    const head = state.snake[0];
    const next = { x: head.x + state.direction.x, y: head.y + state.direction.y };
    const hitWall = next.x < 0 || next.x >= 16 || next.y < 0 || next.y >= 8;
    const hitSelf = state.snake.some((part) => part.x === next.x && part.y === next.y);
    if (hitWall || hitSelf) {
      clearInterval(state.snakeTimer);
      state.snakeTimer = null;
      setStatus('ИГРА ОКОНЧЕНА — OK ДЛЯ СБРОСА');
      $('#snake-note').innerHTML = 'ИГРА ОКОНЧЕНА<br>OK — НОВАЯ ИГРА';
      return;
    }
    state.snake.unshift(next);
    if (next.x === state.food.x && next.y === state.food.y) {
      state.score += 1;
      state.food = randomFood();
    } else {
      state.snake.pop();
    }
    drawSnake();
  }

  function resetSnake() {
    clearInterval(state.snakeTimer);
    state.snake = [{ x: 5, y: 4 }, { x: 4, y: 4 }, { x: 3, y: 4 }];
    state.direction = { x: 1, y: 0 };
    state.nextDirection = { x: 1, y: 0 };
    state.food = { x: 12, y: 4 };
    state.score = 0;
    $('#snake-note').innerHTML = 'СТРЕЛКИ — ДВИЖЕНИЕ<br>OK — НОВАЯ ИГРА';
    drawSnake();
    state.snakeTimer = setInterval(snakeTick, 220);
    setStatus('ИГРА ИДЁТ');
  }

  function setDirection(x, y) {
    if (state.direction.x + x === 0 && state.direction.y + y === 0) return;
    state.nextDirection = { x, y };
  }

  function drawRing() {
    const width = ringCanvas.width;
    const height = ringCanvas.height;
    ringContext.fillStyle = '#8eae0d';
    ringContext.fillRect(0, 0, width, height);
    ringContext.strokeStyle = '#527311';
    ringContext.lineWidth = 2;
    ringContext.beginPath();
    ringContext.moveTo(0, height / 2);
    for (let x = 0; x <= width; x += 4) {
      const wave = Math.sin(x * .11 + state.ringPhase) * (state.ringPlaying ? 22 : 8);
      ringContext.lineTo(x, height / 2 + wave);
    }
    ringContext.stroke();
    const bars = 24;
    const barWidth = width / bars - 4;
    for (let index = 0; index < bars; index += 1) {
      const amplitude = state.ringPlaying
        ? 12 + Math.abs(Math.sin(state.ringPhase * 1.7 + index * .55)) * 38
        : 10 + Math.abs(Math.sin(index * .7)) * 13;
      const x = index * (width / bars) + 2;
      ringContext.fillStyle = '#0f380f';
      ringContext.fillRect(x, height / 2 - amplitude, barWidth, amplitude * 2);
    }
    ringContext.fillStyle = '#9bbc0f';
    ringContext.fillRect(0, height / 2 - 1, width, 2);
  }

  function toggleRing() {
    state.ringPlaying = !state.ringPlaying;
    const button = document.querySelector('[data-action=toggle-ring]');
    button.textContent = state.ringPlaying ? 'ПАУЗА' : 'СТАРТ';
    clearInterval(state.ringTimer);
    if (state.ringPlaying) {
      state.ringTimer = setInterval(() => {
        state.ringPhase += .16;
        drawRing();
      }, 45);
      setStatus('РИНГТОН ИГРАЕТ');
    } else {
      setStatus('РИНГТОН НА ПАУЗЕ');
    }
    drawRing();
  }

  function resetRing() {
    state.ringPlaying = false;
    state.ringPhase = 0;
    clearInterval(state.ringTimer);
    document.querySelector('[data-action=toggle-ring]').textContent = 'СТАРТ';
    drawRing();
    setStatus('РИНГТОН СБРОШЕН');
  }

  function setView(view) {
    state.view = view;
    panels.forEach((panel) => panel.classList.toggle('active', panel.dataset.panel === view));
    tabs.forEach((tab) => tab.classList.toggle('active', tab.dataset.view === view));
    if (view === 'snake' && !state.snakeTimer) resetSnake();
    setStatus(view === 'snake' ? 'ИГРА ИДЁТ' : view === 'sms' ? 'ГОТОВО К SMS' : 'ВЫБЕРИТЕ СТАРТ');
  }

  document.querySelectorAll('[data-view]').forEach((tab) => {
    tab.addEventListener('click', () => setView(tab.dataset.view));
  });

  document.querySelectorAll('[data-key]').forEach((button) => {
    button.addEventListener('click', () => {
      const key = button.dataset.key;
      if (key === 'up') setDirection(0, -1);
      if (key === 'down') setDirection(0, 1);
      if (key === 'left') setDirection(-1, 0);
      if (key === 'right') setDirection(1, 0);
      if (key === 'ok' && state.view === 'snake') resetSnake();
    });
  });

  document.addEventListener('keydown', (event) => {
    const directions = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0]
    };
    if (directions[event.key] && state.view === 'snake') {
      event.preventDefault();
      setDirection(...directions[event.key]);
    }
    if (event.key === 'Enter' && state.view === 'snake') resetSnake();
  });

  $('#sms-text').addEventListener('input', (event) => {
    $('#sms-counter').textContent = event.target.value.length + '/160';
    setStatus(event.target.value.length ? 'SMS НАБИРАЕТСЯ' : 'ГОТОВО К SMS');
  });

  document.querySelector('[data-action=clear-sms]').addEventListener('click', () => {
    $('#sms-text').value = '';
    $('#sms-counter').textContent = '0/160';
    setStatus('SMS ОЧИЩЕНО');
  });

  document.querySelector('[data-action=save-sms]').addEventListener('click', () => {
    setStatus($('#sms-text').value.trim() ? 'SMS СОХРАНЕНО' : 'СНАЧАЛА НАПИШИТЕ SMS');
  });

  document.querySelector('[data-action=toggle-ring]').addEventListener('click', toggleRing);
  document.querySelector('[data-action=reset-ring]').addEventListener('click', resetRing);

  updateClock();
  setInterval(updateClock, 30000);
  drawSnake();
  drawRing();
  resetSnake();
})();
