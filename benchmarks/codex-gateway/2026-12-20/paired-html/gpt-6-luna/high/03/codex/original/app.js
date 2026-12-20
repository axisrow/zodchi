(() => {
  const screen = document.querySelector('#screen');
  const leftKey = document.querySelector('#left-key');
  const rightKey = document.querySelector('#right-key');
  const selectKey = document.querySelector('#select-key');
  const softLeft = document.querySelector('#soft-left');
  const softRight = document.querySelector('#soft-right');
  const statusLabel = document.querySelector('#status-label');
  let view = 'home';
  let menuIndex = 0;
  let game = null;
  let gameTimer = null;
  let audioContext = null;
  let toneTimer = null;
  let toneFrame = null;
  let tonePlaying = false;
  let toneStep = 0;
  const melody = [
    [659, .16], [587, .16], [370, .32], [415, .32], [554, .16], [494, .16], [294, .32], [330, .32],
    [494, .16], [440, .16], [277, .32], [330, .32], [440, .16], [415, .16], [330, .32], [370, .32],
    [415, .16], [330, .16], [370, .16], [494, .16], [330, .16], [370, .32], [415, .16], [330, .16], [370, .32]
  ];

  const menuItems = [
    { icon: '▦', title: 'Змейка', open: openSnake },
    { icon: '✉', title: 'Сообщения', open: openSms },
    { icon: '♫', title: 'Рингтон', open: openTone }
  ];

  function setView(next) {
    view = next;
    screen.innerHTML = '';
    if (next === 'home') renderHome();
    if (next === 'menu') renderMenu();
    if (next === 'snake') renderSnake();
    if (next === 'sms') renderSms();
    if (next === 'tone') renderTone();
    statusLabel.textContent = next === 'home' ? 'NOKIA' : next.toUpperCase();
    if (next === 'home') { softLeft.textContent = 'Меню'; softRight.textContent = 'Выход'; }
    if (next === 'menu') { softLeft.textContent = 'Выбрать'; softRight.textContent = 'Назад'; }
    if (next === 'snake') { softLeft.textContent = 'Старт'; softRight.textContent = 'Назад'; }
    if (next === 'sms') { softLeft.textContent = 'Отправить'; softRight.textContent = 'Назад'; }
    if (next === 'tone') { softLeft.textContent = tonePlaying ? 'Стоп' : 'Play'; softRight.textContent = 'Назад'; }
  }

  function renderHome() {
    screen.innerHTML = `<div class="home-view"><div class="pixel-logo">▟▙</div><div class="home-title">Добро пожаловать</div><div class="home-hint">нажми «Меню» чтобы начать</div></div>`;
  }

  function renderMenu() {
    screen.innerHTML = `<div class="menu-view"><div class="menu-heading">Главное меню</div><div class="menu-list">${menuItems.map((item, index) => `<div class="menu-item ${index === menuIndex ? 'active' : ''}"><span>${item.icon}</span>${item.title}</div>`).join('')}</div></div>`;
  }

  function openSnake() {
    stopTone();
    setView('snake');
  }

  function renderSnake() {
    screen.innerHTML = '<canvas class="snake-screen" width="144" height="115" aria-label="Игровое поле Змейки"></canvas><div class="game-overlay"><div class="game-card"><strong>ЗМЕЙКА</strong><br>▲ ▼ ◀ ▶ управление<br>нажми «Старт»</div></div>';
    const canvas = screen.querySelector('canvas');
    const ctx = canvas.getContext('2d');
    game = { canvas, ctx, snake: [{x: 5, y: 5}, {x: 4, y: 5}, {x: 3, y: 5}], dir: {x: 1, y: 0}, next: {x: 1, y: 0}, food: {x: 10, y: 5}, score: 0, running: false };
    drawGame();
  }

  function startGame() {
    if (view !== 'snake' || !game) return;
    if (game.running) return;
    if (game.over) renderSnake();
    const overlay = screen.querySelector('.game-overlay');
    if (overlay) overlay.remove();
    game.running = true;
    gameTimer = setInterval(gameTick, 145);
  }

  function stopGame() {
    clearInterval(gameTimer);
    gameTimer = null;
    if (game) game.running = false;
  }

  function gameTick() {
    const { snake, next } = game;
    game.dir = next;
    const head = { x: snake[0].x + next.x, y: snake[0].y + next.y };
    const hit = head.x < 0 || head.x >= 18 || head.y < 0 || head.y >= 14 || snake.some(part => part.x === head.x && part.y === head.y);
    if (hit) {
      stopGame(); game.over = true;
      const overlay = document.createElement('div'); overlay.className = 'game-overlay';
      overlay.innerHTML = `<div class="game-card"><strong>ИГРА ОКОНЧЕНА</strong><br>счёт: ${game.score}<br>нажми «Старт» снова</div>`;
      screen.append(overlay); return;
    }
    snake.unshift(head);
    if (head.x === game.food.x && head.y === game.food.y) {
      game.score++;
      do { game.food = {x: Math.floor(Math.random() * 18), y: Math.floor(Math.random() * 14)}; } while (snake.some(part => part.x === game.food.x && part.y === game.food.y));
    } else snake.pop();
    drawGame();
  }

  function drawGame() {
    if (!game) return;
    const { ctx, snake, food } = game;
    ctx.fillStyle = '#aabf8a'; ctx.fillRect(0, 0, 144, 115);
    ctx.fillStyle = '#304729';
    snake.forEach((part, i) => ctx.fillRect(part.x * 8 + 1, part.y * 8 + 1, i ? 6 : 7, 6));
    ctx.fillRect(food.x * 8 + 2, food.y * 8 + 2, 4, 4);
    ctx.font = '8px monospace'; ctx.fillText(String(game.score).padStart(2, '0'), 127, 9);
  }

  function openSms() {
    stopTone(); stopGame(); setView('sms');
  }

  function renderSms() {
    screen.innerHTML = `<div class="sms-view"><div class="sms-heading">Новое сообщение</div><label class="sms-to">Кому: <input aria-label="Номер получателя" type="tel" placeholder="+7 900 000-00-00"></label><textarea class="sms-text" maxlength="160" placeholder="Введите сообщение…" aria-label="Текст SMS"></textarea><div class="sms-bottom"><span class="sms-count">0 / 160</span><span>SMS</span></div></div>`;
    const textarea = screen.querySelector('.sms-text');
    textarea.addEventListener('input', () => { screen.querySelector('.sms-count').textContent = `${textarea.value.length} / 160`; });
  }

  function sendSms() {
    if (view !== 'sms') return;
    const textarea = screen.querySelector('.sms-text');
    const recipient = screen.querySelector('.sms-to input');
    if (!textarea.value.trim()) { textarea.focus(); textarea.placeholder = 'Напиши что-нибудь сначала…'; return; }
    if (!recipient.value.trim()) { recipient.focus(); recipient.placeholder = 'Нужен номер'; return; }
    const toast = document.createElement('div'); toast.className = 'sent-note'; toast.textContent = 'Сообщение отправлено ✓'; screen.append(toast);
    setTimeout(() => toast.remove(), 1800);
  }

  function openTone() { stopGame(); setView('tone'); }

  function renderTone() {
    screen.innerHTML = `<div class="tone-view"><div class="tone-heading">Nokia Tune</div><canvas class="tone-canvas" width="144" height="83" aria-label="Визуализатор мелодии"></canvas><div class="tone-meta"><span>GRAN VALSE</span><span>1994</span></div><div class="tone-controls"><button class="tone-play" aria-label="Воспроизвести рингтон">${tonePlaying ? 'Ⅱ' : '▶'}</button><span>Оригинальный рингтон</span><i class="tone-led ${tonePlaying ? 'playing' : ''}"></i></div></div>`;
    drawTone();
    screen.querySelector('.tone-play').addEventListener('click', toggleTone);
    if (tonePlaying) animateTone();
  }

  function drawTone() {
    const canvas = screen.querySelector('.tone-canvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d'); const w = canvas.width, h = canvas.height;
    ctx.fillStyle = '#9fb57f'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#8ea36e'; ctx.lineWidth = 1;
    for (let x = 0; x <= w; x += 12) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 0; y <= h; y += 12) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    const bars = 24;
    for (let i = 0; i < bars; i++) {
      const note = melody[(i + (tonePlaying ? toneStep : 0)) % melody.length][0];
      const height = 8 + ((note * (i + 3)) % 42) + (tonePlaying && i === 4 ? 12 : 0);
      ctx.fillStyle = i === (toneStep % bars) && tonePlaying ? '#263c20' : '#395334';
      ctx.fillRect(3 + i * 5.7, h - height - 3, 3, height);
    }
    ctx.fillStyle = '#304729'; ctx.fillRect(0, h - 2, w * (toneStep % melody.length) / melody.length, 2);
  }

  function toggleTone() { tonePlaying ? stopTone() : playTone(); }

  function playTone() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioContext) audioContext = new AudioCtor();
    if (audioContext.state === 'suspended') audioContext.resume();
    tonePlaying = true; toneStep = 0; renderTone(); playNote();
  }

  function playNote() {
    if (!tonePlaying) return;
    const [frequency, duration] = melody[toneStep % melody.length];
    const oscillator = audioContext.createOscillator(); const gain = audioContext.createGain();
    oscillator.type = 'square'; oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.055, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration * .9);
    oscillator.connect(gain); gain.connect(audioContext.destination); oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
    toneStep++;
    toneTimer = setTimeout(() => { if (!tonePlaying) return; if (toneStep % 3 === 0) drawTone(); playNote(); }, duration * 1000);
  }

  function animateTone() {
    cancelAnimationFrame(toneFrame);
    const frame = () => { if (!tonePlaying || view !== 'tone') return; drawTone(); toneFrame = requestAnimationFrame(frame); };
    toneFrame = requestAnimationFrame(frame);
  }

  function stopTone() {
    tonePlaying = false; clearTimeout(toneTimer); cancelAnimationFrame(toneFrame);
    if (view === 'tone') renderTone();
  }

  function move(direction) {
    if (view === 'snake' && game && game.running) {
      const dirs = {up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
      const next = dirs[direction]; if (next && (next.x !== -game.dir.x || next.y !== -game.dir.y)) game.next = next;
      return;
    }
    if (view === 'menu') { menuIndex = (menuIndex + (direction === 'up' || direction === 'left' ? -1 : 1) + menuItems.length) % menuItems.length; renderMenu(); }
  }

  function select() {
    if (view === 'home') { menuIndex = 0; setView('menu'); return; }
    if (view === 'menu') { menuItems[menuIndex].open(); return; }
    if (view === 'snake') { startGame(); return; }
    if (view === 'sms') { sendSms(); return; }
    if (view === 'tone') { toggleTone(); }
  }

  function back() {
    if (view === 'home') return;
    if (view === 'tone') stopTone();
    if (view === 'snake') stopGame();
    setView(view === 'menu' ? 'home' : 'menu');
  }

  leftKey.addEventListener('click', select); selectKey.addEventListener('click', select); rightKey.addEventListener('click', back);
  softLeft.addEventListener('click', select); softRight.addEventListener('click', back);
  document.querySelectorAll('.nav[data-dir]').forEach(button => button.addEventListener('click', () => move(button.dataset.dir)));
  document.querySelectorAll('.keypad button').forEach(button => button.addEventListener('click', () => {
    if (view === 'sms') {
      const field = screen.querySelector('.sms-text');
      if (button.dataset.key === '0') { field.value += ' '; field.dispatchEvent(new Event('input')); }
      field.focus();
    }
  }));
  document.addEventListener('keydown', event => {
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)) { event.preventDefault(); move(event.key.slice(5).toLowerCase()); }
    if (event.key === 'Enter' && !['TEXTAREA','INPUT'].includes(document.activeElement.tagName)) select();
    if (event.key === 'Escape' || event.key === 'Backspace' && !['TEXTAREA','INPUT'].includes(document.activeElement.tagName)) back();
  });

  function updateClock() { document.querySelector('#clock').textContent = new Intl.DateTimeFormat('ru-RU', {hour:'2-digit', minute:'2-digit', hour12:false}).format(new Date()); }
  updateClock(); setInterval(updateClock, 30000); setView('home');
})();
