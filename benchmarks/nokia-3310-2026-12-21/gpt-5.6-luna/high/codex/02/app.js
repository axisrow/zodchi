(() => {
  'use strict';
  const content = document.querySelector('#screen-content');
  const softLeft = document.querySelector('#soft-left');
  const softRight = document.querySelector('#soft-right');
  const clock = document.querySelector('#clock');
  const battery = document.querySelector('#battery-level');
  const state = {
    screen: 'home', menuIndex: 0, sms: '', tonePlaying: false,
    snake: { body: [{ x: 4, y: 5 }, { x: 3, y: 5 }, { x: 2, y: 5 }], direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 }, food: { x: 11, y: 4 }, score: 0, running: false, over: false }
  };
  const menu = [
    { label: 'Змейка', icon: '01', screen: 'snake' },
    { label: 'Сообщения', icon: '02', screen: 'sms' },
    { label: 'Рингтон', icon: '03', screen: 'ringtone' },
    { label: 'Контакты', icon: '04', screen: 'contacts' }
  ];
  const logoPattern = ['00000100000', '00001110000', '00101010010', '01001010010', '01001010010', '01001011110', '00101010010', '00001110000', '00000100000'];

  function render() {
    if (state.screen === 'home') renderHome();
    if (state.screen === 'menu') renderMenu();
    if (state.screen === 'snake') renderSnake();
    if (state.screen === 'sms') renderSms();
    if (state.screen === 'ringtone') renderRingtone();
    if (state.screen === 'contacts') renderContacts();
    updateSoftKeys();
  }
  function renderHome() {
    const now = new Date();
    const date = now.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', year: 'numeric' });
    const pixels = logoPattern.join('').split('').map(cell => '<i class="' + (cell === '1' ? 'on' : '') + '"></i>').join('');
    content.innerHTML = '<div class="home-screen"><div class="nokia-mark">NOKIA</div><div class="pixel-logo" aria-hidden="true">' + pixels + '</div><div><div class="home-time">' + pad(now.getHours()) + ':' + pad(now.getMinutes()) + '</div><div class="home-date">' + date + '</div></div><div class="home-label">Готово</div></div>';
  }
  function renderMenu() {
    const items = menu.map((item, index) => '<li class="menu-item ' + (index === state.menuIndex ? 'active' : '') + '" data-menu-index="' + index + '"><span class="menu-number">' + item.icon + '</span>' + item.label + '</li>').join('');
    content.innerHTML = '<div class="menu-screen"><div class="screen-title">Меню <small>' + (state.menuIndex + 1) + ' / ' + menu.length + '</small></div><ul class="menu-list">' + items + '</ul><div class="screen-footer">↑ ↓ листать · OK открыть</div></div>';
  }
  function renderSnake() {
    const s = state.snake;
    const occupied = new Set(s.body.map(part => part.x + ',' + part.y));
    const cells = [];
    for (let y = 0; y < 10; y += 1) for (let x = 0; x < 16; x += 1) {
      const key = x + ',' + y;
      const isHead = s.body[0] && s.body[0].x === x && s.body[0].y === y;
      cells.push('<i class="snake-cell ' + (occupied.has(key) ? 'snake' : '') + ' ' + (isHead ? 'head' : '') + ' ' + (s.food.x === x && s.food.y === y ? 'food' : '') + '"></i>');
    }
    const message = s.over ? 'Игра окончена · ' + s.score + ' очков' : 'Нажмите OK, чтобы начать';
    content.innerHTML = '<div class="snake-screen"><div class="game-head"><span>ЗМЕЙКА</span><span>СЧЁТ ' + String(s.score).padStart(3, '0') + '</span></div><div class="snake-board" aria-label="Поле игры">' + cells.join('') + '</div><div class="game-controls"><span>✦ еда</span><span>стрелки — ход</span></div><div class="game-message ' + (s.running || s.over ? '' : 'visible') + '">' + message + '</div></div>';
    if (s.running) window.clearTimeout(s.timer);
  }
  function renderSms() {
    content.innerHTML = '<div class="sub-screen"><div class="screen-title">Новое SMS <small>' + state.sms.length + '/160</small></div><textarea class="sms-box" id="sms-box" maxlength="160" placeholder="Введите сообщение...">' + escapeHtml(state.sms) + '</textarea><p class="sms-meta"><span>T9 выключен</span><span id="sms-count">' + state.sms.length + ' знаков</span></p><button class="sms-send" id="send-sms" type="button">Отправить ▶</button><div id="sms-sent" class="sms-sent">✓ Сообщение отправлено</div><p class="back-hint">← назад · # сменить режим</p></div>';
    const field = document.querySelector('#sms-box');
    field.addEventListener('input', () => {
      state.sms = field.value;
      document.querySelector('#sms-count').textContent = state.sms.length + ' знаков';
      content.querySelector('.screen-title small').textContent = state.sms.length + '/160';
    });
    field.focus();
    document.querySelector('#send-sms').addEventListener('click', () => document.querySelector('#sms-sent').classList.add('visible'));
  }
  function renderRingtone() {
    const bars = Array.from({ length: 16 }, (_, i) => '<i class="bar" style="height:' + (18 + (i % 5) * 9) + '%"></i>').join('');
    content.innerHTML = '<div class="sub-screen ringtone-screen"><div class="screen-title">Рингтон <small>♫</small></div><p class="tune-name">Nokia Tune · Grande Valse</p><div class="visualizer ' + (state.tonePlaying ? 'playing' : '') + '" aria-label="Визуализатор рингтона">' + bars + '</div><div class="tune-controls"><button class="tune-btn ' + (state.tonePlaying ? 'is-playing' : '') + '" id="tone-toggle" type="button">' + (state.tonePlaying ? 'Ⅱ Пауза' : '▶ Слушать') + '</button><button class="tune-btn" id="tone-stop" type="button">■ Стоп</button></div><p class="notes">E5 · D5 · F#5 · G#5 · C#5 · B4</p><p class="back-hint">OK — воспроизвести · ← назад</p></div>';
    document.querySelector('#tone-toggle').addEventListener('click', toggleTone);
    document.querySelector('#tone-stop').addEventListener('click', stopTone);
  }
  function renderContacts() {
    content.innerHTML = '<div class="sub-screen"><div class="screen-title">Контакты <small>0</small></div><p>Память пуста.</p><p>Но это хороший повод позвонить кому-то лично.</p><p class="back-hint">← назад в меню</p></div>';
  }
  function updateSoftKeys() {
    const labels = { home: ['Меню', 'Имена'], menu: ['Назад', 'Выбор'], snake: ['Выход', 'Старт'], sms: ['Назад', 'Отпр.'], ringtone: ['Назад', 'Пуск'], contacts: ['Назад', 'Опции'] }[state.screen];
    softLeft.textContent = labels[0];
    softRight.textContent = labels[1];
  }
  function handleKey(key) {
    if (state.screen === 'home') { if (key === 'select' || key === 'right') go('menu'); return; }
    if (state.screen === 'menu') {
      if (key === 'up') { state.menuIndex = (state.menuIndex + menu.length - 1) % menu.length; render(); }
      else if (key === 'down') { state.menuIndex = (state.menuIndex + 1) % menu.length; render(); }
      else if (key === 'select' || key === 'right') go(menu[state.menuIndex].screen);
      else if (key === 'back' || key === 'left' || key === 'home') go('home');
      return;
    }
    if (state.screen === 'snake') {
      if (['up', 'down', 'left', 'right'].includes(key)) setSnakeDirection(key);
      if (key === 'select') { if (state.snake.over) resetSnake(); startSnake(); }
      if (key === 'back' || key === 'home') { stopSnake(); go('menu'); }
      return;
    }
    if (state.screen === 'ringtone') {
      if (key === 'select') toggleTone();
      if (key === 'back' || key === 'left' || key === 'home') { stopTone(); go('menu'); }
      return;
    }
    if (state.screen === 'sms' || state.screen === 'contacts') {
      if (key === 'back' || key === 'left' || key === 'home') go('menu');
      if (key === 'select' && state.screen === 'sms') document.querySelector('#send-sms')?.click();
    }
  }
  function go(screen) { if (screen !== 'snake') stopSnake(); state.screen = screen; render(); }
  function pad(number) { return String(number).padStart(2, '0'); }
  function escapeHtml(value) { return value.replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char])); }
  function setSnakeDirection(direction) {
    const vectors = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const next = vectors[direction]; const current = state.snake.direction;
    if (next.x + current.x !== 0 || next.y + current.y !== 0) state.snake.nextDirection = next;
    if (!state.snake.running && !state.snake.over) startSnake();
  }
  function resetSnake() {
    Object.assign(state.snake, { body: [{ x: 4, y: 5 }, { x: 3, y: 5 }, { x: 2, y: 5 }], direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 }, food: { x: 11, y: 4 }, score: 0, over: false });
  }
  function startSnake() { if (state.snake.running) return; state.snake.running = true; tickSnake(); }
  function stopSnake() { state.snake.running = false; window.clearTimeout(state.snake.timer); }
  function tickSnake() {
    if (!state.snake.running) return;
    const s = state.snake; s.direction = s.nextDirection;
    const head = { x: s.body[0].x + s.direction.x, y: s.body[0].y + s.direction.y };
    if (head.x < 0 || head.x >= 16 || head.y < 0 || head.y >= 10 || s.body.some(part => part.x === head.x && part.y === head.y)) { s.running = false; s.over = true; render(); return; }
    s.body.unshift(head);
    if (head.x === s.food.x && head.y === s.food.y) { s.score += 10; placeFood(); } else s.body.pop();
    render(); s.timer = window.setTimeout(tickSnake, Math.max(100, 235 - s.score * 2));
  }
  function placeFood() {
    const s = state.snake; const open = [];
    for (let y = 0; y < 10; y += 1) for (let x = 0; x < 16; x += 1) if (!s.body.some(part => part.x === x && part.y === y)) open.push({ x, y });
    s.food = open[Math.floor(Math.random() * open.length)] || { x: 11, y: 4 };
  }
  const tune = [659.25, 587.33, 698.46, 783.99, 523.25, 493.88, 440, 349.23, 440, 493.88, 523.25];
  let audioContext; let toneTimer;
  function toggleTone() {
    if (state.tonePlaying) { stopTone(); return; }
    state.tonePlaying = true; render();
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    audioContext = audioContext || new AudioCtx();
    let index = 0;
    const playNote = () => {
      if (!state.tonePlaying) return;
      const osc = audioContext.createOscillator(); const gain = audioContext.createGain();
      osc.type = 'square'; osc.frequency.value = tune[index % tune.length];
      gain.gain.setValueAtTime(.035, audioContext.currentTime); gain.gain.exponentialRampToValueAtTime(.001, audioContext.currentTime + .19);
      osc.connect(gain); gain.connect(audioContext.destination); osc.start(); osc.stop(audioContext.currentTime + .2);
      index += 1; toneTimer = window.setTimeout(playNote, 215);
    };
    playNote();
  }
  function stopTone() { state.tonePlaying = false; window.clearTimeout(toneTimer); if (state.screen === 'ringtone') render(); }
  document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => handleKey(button.dataset.key)));
  document.querySelectorAll('[data-number]').forEach(button => button.addEventListener('click', () => {
    if (state.screen !== 'sms') return;
    const field = document.querySelector('#sms-box');
    if (!field) return;
    const addition = button.dataset.number === '0' ? ' ' : button.dataset.number;
    const position = field.selectionStart;
    state.sms = state.sms.slice(0, position) + addition + state.sms.slice(position);
    renderSms();
    const nextField = document.querySelector('#sms-box');
    nextField.focus();
    nextField.setSelectionRange(position + addition.length, position + addition.length);
  }));
  softLeft.addEventListener('click', () => handleKey(state.screen === 'home' ? 'select' : 'back'));
  softRight.addEventListener('click', () => handleKey(state.screen === 'home' ? 'select' : 'select'));
  document.addEventListener('keydown', event => {
    if (event.target instanceof HTMLTextAreaElement && event.key !== 'Escape') return;
    const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'select', Escape: 'back' };
    if (map[event.key]) { event.preventDefault(); handleKey(map[event.key]); }
  });
  window.setInterval(() => {
    const now = new Date();
    clock.textContent = pad(now.getHours()) + ':' + pad(now.getMinutes());
    battery.style.width = 60 + Math.round((now.getSeconds() % 30) / 3) + '%';
    if (state.screen === 'home') renderHome();
  }, 1000);
  render();
})();
