(() => {
  'use strict';

  const screen = document.querySelector('#screen');
  const hint = document.querySelector('#mode-hint');
  const hintKeys = document.querySelector('.hint-keys');
  const modeButtons = [...document.querySelectorAll('.mode-link')];
  const modes = ['snake', 'sms', 'ringtone'];
  const labels = {snake: 'ЗМЕЙКА', sms: 'СООБЩЕНИЕ', ringtone: 'РИНГТОН'};
  const hints = {
    home: ['Выберите режим кнопками ↑ ↓ и нажмите OK. Или откройте его слева.', ['↑', '↓', 'ENTER']],
    snake: ['Собирайте точки и не касайтесь стен или хвоста. Управление: стрелки, WASD или 2 / 4 / 6 / 8.', ['↑', '←', '↓', '→']],
    sms: ['Печатайте на клавиатуре или нажимайте цифры несколько раз для выбора буквы. * меняет регистр.', ['2 АБВГ', '0 ПРОБЕЛ', '* Аа']],
    ringtone: ['Нажмите OK, чтобы услышать классическую мелодию. Повторное нажатие остановит её.', ['ENTER', 'PLAY']]
  };
  const tapMap = {1: '.,?!', 2: 'АБВГ', 3: 'ДЕЖЗ', 4: 'ИЙКЛ', 5: 'МНОП', 6: 'РСТУ', 7: 'ФХЦЧ', 8: 'ШЩЪЫ', 9: 'ЬЭЮЯ', '#': '.,!?'};
  const tune = [
    ['E6', 1318.51, 260], ['D6', 1174.66, 260], ['F#5', 739.99, 310], ['G#5', 830.61, 310],
    ['C#6', 1108.73, 260], ['B5', 987.77, 260], ['D5', 587.33, 310], ['E5', 659.25, 310],
    ['B4', 493.88, 260], ['A4', 440, 260], ['C#5', 554.37, 310], ['E5', 659.25, 310], ['A4', 440, 520]
  ];
  let best = 0;
  try { best = Number(localStorage.getItem('n3310-snake-best')) || 0; } catch (_) {}
  const state = {
    mode: 'home', selected: 0,
    snake: null, snakeTimer: null,
    smsDraft: '', smsTo: 'ДРУГУ', smsUpper: true, smsView: 'compose', smsNotice: '', lastTap: null, sent: null,
    ring: {playing: false, index: -1, timer: null, frame: null, osc: null, context: null}
  };

  const statusHTML = () => `<div class="lcd-status"><span class="status-left"><span class="signal" aria-label="Сигнал"><i></i><i></i><i></i><i></i></span> NOKIA</span><span class="status-right"><span class="clock"></span><span class="battery" aria-label="Батарея"><i></i><i></i><i></i></span></span></div>`;
  const footerHTML = (left, right = 'НАЗАД') => `<div class="lcd-footer"><button type="button" class="screen-soft" data-action="primary">${left}</button><button type="button" class="screen-soft" data-action="back">${right}</button></div>`;
  const shellHTML = (content, footer) => `<div class="lcd-inner">${statusHTML()}<div class="lcd-content">${content}</div>${footer}</div>`;
  const updateClock = () => {
    const clock = screen.querySelector('.clock');
    if (clock) clock.textContent = new Date().toLocaleTimeString('ru-RU', {hour: '2-digit', minute: '2-digit'});
  };

  function renderHome() {
    const items = modes.map((mode, index) => `<button type="button" class="home-item ${state.selected === index ? 'selected' : ''}" data-mode="${mode}" aria-current="${state.selected === index ? 'true' : 'false'}"><span class="home-num">0${index + 1}</span><span>${labels[mode]}</span><span class="home-glyph">${['▣', '✉', '♫'][index]}</span></button>`).join('');
    screen.innerHTML = shellHTML(`<div class="home-hero"><div><strong>ПРИВЕТ!</strong><small>ВОЗВРАЩАЕМСЯ В 2000</small></div><div class="pixel-snake" aria-hidden="true">▪▪▪<br>　▪▪</div></div><div class="home-menu">${items}</div>`, footerHTML('ВЫБРАТЬ', 'МЕНЮ'));
  }

  function renderSnake() {
    const snake = state.snake;
    const primary = snake.over ? 'ЗАНОВО' : snake.paused ? 'ИГРАТЬ' : 'ПАУЗА';
    screen.innerHTML = shellHTML(`<div class="screen-title"><span>ЗМЕЙКА</span><span id="snake-scoreline">СЧЁТ ${snake.score} / ${best}</span></div><div class="snake-board-wrap"><canvas class="snake-canvas" id="snake-canvas" width="236" height="152" aria-label="Игровое поле змейки"></canvas><div class="snake-overlay" id="snake-overlay" hidden></div></div><p class="snake-tip">СТРЕЛКИ ИЛИ КЛАВИШИ 2 · 4 · 6 · 8</p>`, footerHTML(primary));
    drawSnake();
  }

  function renderSms() {
    if (state.smsView === 'sent') {
      screen.innerHTML = shellHTML(`<div class="screen-title"><span>СООБЩЕНИЯ</span><span>1/1</span></div><div class="sent-view"><div class="sent-icon" aria-hidden="true">✉</div><strong>SMS ОТПРАВЛЕНО!</strong><p id="sent-to"></p><p id="sent-preview"></p></div>`, footerHTML('НОВОЕ SMS'));
      screen.querySelector('#sent-to').textContent = `КОМУ: ${state.sent.to}`;
      screen.querySelector('#sent-preview').textContent = state.sent.text;
      return;
    }
    screen.innerHTML = shellHTML(`<div class="screen-title"><span>НОВОЕ SMS</span><span>ТЕКСТ</span></div><label class="sms-to">КОМУ: <input id="sms-to" type="text" maxlength="18" autocomplete="off" aria-label="Получатель"></label><textarea class="sms-text" id="sms-text" maxlength="160" placeholder="Введите сообщение..." aria-label="Текст SMS"></textarea><div class="sms-meta"><span id="sms-case"></span><span id="sms-count"></span></div><div class="sms-notice" id="sms-notice" aria-live="polite"></div>`, footerHTML('ОТПРАВИТЬ'));
    const to = screen.querySelector('#sms-to');
    const area = screen.querySelector('#sms-text');
    to.value = state.smsTo;
    area.value = state.smsDraft;
    to.addEventListener('input', () => { state.smsTo = to.value; });
    area.addEventListener('input', () => {
      state.smsDraft = area.value;
      state.lastTap = null;
      state.smsNotice = '';
      updateSmsMeta();
    });
    updateSmsMeta();
  }

  function updateSmsMeta() {
    const count = screen.querySelector('#sms-count');
    const type = screen.querySelector('#sms-case');
    const notice = screen.querySelector('#sms-notice');
    if (count) count.textContent = `${state.smsDraft.length}/160`;
    if (type) type.textContent = state.smsUpper ? 'АБВ / * → абв' : 'абв / * → АБВ';
    if (notice) notice.textContent = state.smsNotice;
  }

  function renderRingtone() {
    const ring = state.ring;
    screen.innerHTML = shellHTML(`<div class="screen-title"><span>МЕЛОДИИ</span><span>01/01</span></div><div class="ring-content"><p class="ring-heading">КЛАССИЧЕСКИЙ РИНГТОН</p><p class="ring-track">NOKIA TUNE ♫</p><canvas id="ring-canvas" class="ring-canvas" width="248" height="81" aria-label="Визуализатор мелодии"></canvas><p class="ring-status" id="ring-status">${ring.playing ? 'ИГРАЕТ · ' + tune[ring.index]?.[0] : 'НАЖМИТЕ OK ДЛЯ ПРОСЛУШИВАНИЯ'}</p><div class="ring-progress" id="ring-progress">${tune.map((_, i) => `<i class="${ring.playing && i <= ring.index ? 'played' : ''}"></i>`).join('')}</div></div>`, footerHTML(ring.playing ? 'СТОП' : 'ИГРАТЬ'));
    drawRingtone(performance.now());
  }

  function render() {
    if (state.mode === 'home') renderHome();
    else if (state.mode === 'snake') renderSnake();
    else if (state.mode === 'sms') renderSms();
    else renderRingtone();
    updateClock();
    modeButtons.forEach(button => button.classList.toggle('active', button.dataset.mode === state.mode));
    const [message, keys] = hints[state.mode];
    hint.textContent = message;
    hintKeys.replaceChildren(...keys.map(value => {
      const key = document.createElement('kbd'); key.textContent = value; return key;
    }));
  }

  function enterMode(mode) {
    if (!modes.includes(mode) && mode !== 'home') return;
    if (state.snakeTimer) { clearInterval(state.snakeTimer); state.snakeTimer = null; }
    stopTune(false);
    state.mode = mode;
    if (mode === 'snake') resetSnake();
    if (mode === 'sms') { state.smsView = 'compose'; state.smsNotice = ''; state.lastTap = null; }
    render();
  }

  function resetSnake() {
    state.snake = {body: [{x: 8, y: 6}, {x: 7, y: 6}, {x: 6, y: 6}], direction: 'right', next: 'right', food: null, score: 0, paused: false, over: false};
    placeFood();
    if (state.snakeTimer) clearInterval(state.snakeTimer);
    state.snakeTimer = setInterval(tickSnake, 155);
  }

  function placeFood() {
    const snake = state.snake;
    const free = [];
    for (let y = 0; y < 12; y++) for (let x = 0; x < 19; x++) {
      if (!snake.body.some(part => part.x === x && part.y === y)) free.push({x, y});
    }
    snake.food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
    if (!snake.food) endSnake();
  }

  function tickSnake() {
    if (state.mode !== 'snake' || !state.snake || state.snake.paused || state.snake.over) return;
    const snake = state.snake;
    snake.direction = snake.next;
    const steps = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]};
    const [dx, dy] = steps[snake.direction];
    const head = {x: snake.body[0].x + dx, y: snake.body[0].y + dy};
    const eating = snake.food && head.x === snake.food.x && head.y === snake.food.y;
    const bodyToCheck = eating ? snake.body : snake.body.slice(0, -1);
    if (head.x < 0 || head.x >= 19 || head.y < 0 || head.y >= 12 || bodyToCheck.some(part => part.x === head.x && part.y === head.y)) { endSnake(); return; }
    snake.body.unshift(head);
    if (eating) {
      snake.score++;
      if (snake.score > best) {
        best = snake.score;
        try { localStorage.setItem('n3310-snake-best', String(best)); } catch (_) {}
      }
      placeFood();
      const score = screen.querySelector('#snake-scoreline');
      if (score) score.textContent = `СЧЁТ ${snake.score} / ${best}`;
    } else snake.body.pop();
    drawSnake();
  }

  function endSnake() {
    if (!state.snake) return;
    state.snake.over = true;
    if (state.snakeTimer) { clearInterval(state.snakeTimer); state.snakeTimer = null; }
    if (state.mode === 'snake') renderSnake();
    const overlay = screen.querySelector('#snake-overlay');
    if (overlay) { overlay.hidden = false; overlay.innerHTML = `ИГРА ОКОНЧЕНА<br>СЧЁТ: ${state.snake.score}<br>OK — ЗАНОВО`; }
  }

  function drawSnake() {
    const canvas = screen.querySelector('#snake-canvas');
    if (!canvas || !state.snake) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#b1c497'; ctx.fillRect(0, 0, 236, 152);
    ctx.fillStyle = 'rgba(58,82,56,.12)';
    for (let x = 0; x < 19; x++) for (let y = 0; y < 12; y++) ctx.fillRect(5 + x * 12, 5 + y * 12, 1, 1);
    const square = (part, color, size = 10, inset = 0) => {ctx.fillStyle = color; ctx.fillRect(4 + part.x * 12 + inset, 4 + part.y * 12 + inset, size, size);};
    if (state.snake.food) { square(state.snake.food, '#314932'); square(state.snake.food, '#b1c497', 4, 3); }
    state.snake.body.forEach((part, i) => square(part, i === 0 ? '#263c2d' : '#3a543a'));
    const head = state.snake.body[0];
    if (head) { ctx.fillStyle = '#b1c497'; ctx.fillRect(7 + head.x * 12, 7 + head.y * 12, 2, 2); }
  }

  function setSnakeDirection(direction) {
    if (!state.snake || state.snake.over) return;
    const opposite = {up: 'down', down: 'up', left: 'right', right: 'left'};
    if (direction !== opposite[state.snake.direction]) state.snake.next = direction;
  }

  function toggleSnake() {
    if (state.snake.over) { resetSnake(); renderSnake(); return; }
    state.snake.paused = !state.snake.paused;
    renderSnake();
    if (state.snake.paused) {
      const overlay = screen.querySelector('#snake-overlay');
      overlay.hidden = false; overlay.textContent = 'ПАУЗА · OK — ПРОДОЛЖИТЬ';
    }
  }

  function pressSmsKey(key) {
    if (state.smsView !== 'compose') return;
    const area = screen.querySelector('#sms-text');
    if (!area) return;
    if (key === '*') {
      state.smsUpper = !state.smsUpper;
      state.lastTap = null;
      state.smsNotice = state.smsUpper ? 'ЗАГЛАВНЫЕ БУКВЫ' : 'СТРОЧНЫЕ БУКВЫ';
      updateSmsMeta(); area.focus(); return;
    }
    const chars = key === '0' ? ' ' : (state.smsUpper ? tapMap[key] : tapMap[key]?.toLowerCase());
    if (!chars) return;
    area.focus();
    const start = area.selectionStart;
    const end = area.selectionEnd;
    const now = Date.now();
    const last = state.lastTap;
    if (key !== '0' && last && last.key === key && now - last.at < 950 && start === end && start === last.position + 1) {
      const next = (last.index + 1) % chars.length;
      area.setRangeText(chars[next], last.position, last.position + 1, 'end');
      state.lastTap = {key, index: next, position: last.position, at: now};
    } else {
      if (area.value.length - (end - start) >= 160) { state.smsNotice = 'ЛИМИТ: 160 СИМВОЛОВ'; updateSmsMeta(); return; }
      area.setRangeText(chars[0], start, end, 'end');
      state.lastTap = key === '0' ? null : {key, index: 0, position: start, at: now};
    }
    state.smsDraft = area.value;
    state.smsNotice = '';
    updateSmsMeta();
  }

  function sendSms() {
    if (state.smsView === 'sent') { state.smsView = 'compose'; state.smsDraft = ''; renderSms(); return; }
    const area = screen.querySelector('#sms-text');
    const to = screen.querySelector('#sms-to');
    state.smsDraft = area?.value || state.smsDraft;
    state.smsTo = to?.value || state.smsTo;
    if (!state.smsDraft.trim()) {
      state.smsNotice = 'СНАЧАЛА НАПИШИТЕ СООБЩЕНИЕ'; updateSmsMeta(); area?.focus(); return;
    }
    state.sent = {to: state.smsTo.trim() || 'ДРУГУ', text: state.smsDraft};
    state.smsView = 'sent';
    state.lastTap = null;
    renderSms();
  }

  function drawRingtone(time) {
    const canvas = screen.querySelector('#ring-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#b1c497'; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#6e8666'; ctx.fillRect(0, 40, canvas.width, 1);
    const active = state.ring.playing;
    const intensity = active ? .6 + (state.ring.index % 4) * .16 : .22;
    for (let i = 0; i < 31; i++) {
      const wave = Math.abs(Math.sin(i * .48 + time * (active ? .011 : 0)) * Math.cos(i * .19 - time * (active ? .006 : 0)));
      const height = Math.max(3, Math.round((5 + wave * 30) * intensity));
      ctx.fillStyle = i % 4 === 0 ? '#243b2b' : '#3c573d';
      ctx.fillRect(2 + i * 8, 40 - height, 5, height * 2);
    }
  }

  function ringFrame(time) {
    if (!state.ring.playing || state.mode !== 'ringtone') return;
    drawRingtone(time);
    state.ring.frame = requestAnimationFrame(ringFrame);
  }

  function updateRingText() {
    const status = screen.querySelector('#ring-status');
    if (status) status.textContent = state.ring.playing ? `ИГРАЕТ · ${tune[state.ring.index][0]}` : 'НАЖМИТЕ OK ДЛЯ ПРОСЛУШИВАНИЯ';
    const bars = screen.querySelectorAll('#ring-progress i');
    bars.forEach((bar, i) => bar.classList.toggle('played', state.ring.playing && i <= state.ring.index));
  }

  function playNote() {
    const ring = state.ring;
    if (!ring.playing || state.mode !== 'ringtone') return;
    if (ring.index >= tune.length) { stopTune(true); return; }
    const [, frequency, duration] = tune[ring.index];
    if (ring.context) {
      const now = ring.context.currentTime;
      const osc = ring.context.createOscillator();
      const gain = ring.context.createGain();
      osc.type = 'square'; osc.frequency.value = frequency;
      gain.gain.setValueAtTime(.001, now);
      gain.gain.linearRampToValueAtTime(.045, now + .025);
      gain.gain.exponentialRampToValueAtTime(.001, now + duration / 1000 * .85);
      osc.connect(gain); gain.connect(ring.context.destination);
      osc.start(now); osc.stop(now + duration / 1000 * .88);
      ring.osc = osc;
    }
    updateRingText();
    ring.timer = setTimeout(() => { ring.index++; playNote(); }, duration);
  }

  async function startTune() {
    const ring = state.ring;
    if (ring.playing) { stopTune(true); return; }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      const status = screen.querySelector('#ring-status');
      if (status) status.textContent = 'ЗВУК НЕДОСТУПЕН В ЭТОМ БРАУЗЕРЕ';
      return;
    }
    try {
      ring.context ||= new AudioContextClass();
      await ring.context.resume();
      if (state.mode !== 'ringtone') return;
      ring.playing = true; ring.index = 0;
      renderRingtone();
      ring.frame = requestAnimationFrame(ringFrame);
      playNote();
    } catch (_) {
      const status = screen.querySelector('#ring-status');
      if (status) status.textContent = 'НЕ УДАЛОСЬ ВКЛЮЧИТЬ ЗВУК';
    }
  }

  function stopTune(shouldRender = true) {
    const ring = state.ring;
    if (ring.timer) clearTimeout(ring.timer);
    if (ring.frame) cancelAnimationFrame(ring.frame);
    if (ring.osc) { try { ring.osc.stop(); } catch (_) {} }
    ring.timer = null; ring.frame = null; ring.osc = null;
    ring.playing = false; ring.index = -1;
    if (shouldRender && state.mode === 'ringtone') renderRingtone();
  }

  function handleAction(action) {
    if (action === 'back') { if (state.mode !== 'home') enterMode('home'); return; }
    if (state.mode === 'home') {
      if (action === 'primary') enterMode(modes[state.selected]);
      else if (action === 'up' || action === 'left') { state.selected = (state.selected + 2) % 3; renderHome(); updateClock(); }
      else if (action === 'down' || action === 'right') { state.selected = (state.selected + 1) % 3; renderHome(); updateClock(); }
    } else if (state.mode === 'snake') {
      if (action === 'primary') toggleSnake();
      else if (['up', 'down', 'left', 'right'].includes(action)) setSnakeDirection(action);
    } else if (state.mode === 'sms') {
      if (action === 'primary') sendSms();
      else if (action === 'up') screen.querySelector('#sms-to')?.focus();
      else if (action === 'down') screen.querySelector('#sms-text')?.focus();
    } else if (state.mode === 'ringtone' && action === 'primary') startTune();
  }

  function handleNumber(key) {
    if (state.mode === 'home' && ['1', '2', '3'].includes(key)) { state.selected = Number(key) - 1; enterMode(modes[state.selected]); }
    else if (state.mode === 'snake') {
      const directions = {2: 'up', 4: 'left', 6: 'right', 8: 'down'};
      if (directions[key]) setSnakeDirection(directions[key]);
      if (key === '5' || key === '0') toggleSnake();
    } else if (state.mode === 'sms') pressSmsKey(key);
    else if (state.mode === 'ringtone' && (key === '5' || key === '0')) startTune();
  }

  document.addEventListener('click', event => {
    const mode = event.target.closest('[data-mode]');
    if (mode) { state.selected = modes.indexOf(mode.dataset.mode); enterMode(mode.dataset.mode); return; }
    const action = event.target.closest('[data-action]');
    if (action) { handleAction(action.dataset.action); return; }
    const number = event.target.closest('[data-key]');
    if (number) handleNumber(number.dataset.key);
  });

  document.addEventListener('keydown', event => {
    const editing = event.target.matches('input, textarea');
    if (event.key === 'Escape') { event.preventDefault(); handleAction('back'); return; }
    if (editing) {
      if (state.mode === 'sms' && event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); sendSms(); }
      return;
    }
    if (event.target.closest('button') && (event.key === 'Enter' || event.key === ' ')) return;
    const arrows = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right'};
    if (arrows[event.key]) { event.preventDefault(); handleAction(arrows[event.key]); return; }
    if (state.mode === 'snake') {
      const wasd = {w: 'up', a: 'left', s: 'down', d: 'right', W: 'up', A: 'left', S: 'down', D: 'right'};
      if (wasd[event.key]) { event.preventDefault(); handleAction(wasd[event.key]); return; }
    }
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); handleAction('primary'); return; }
    if (event.key === 'Backspace') { event.preventDefault(); handleAction('back'); return; }
    if (/^[0-9*#]$/.test(event.key)) { event.preventDefault(); handleNumber(event.key); }
  });

  render();
  setInterval(updateClock, 30000);
})();
