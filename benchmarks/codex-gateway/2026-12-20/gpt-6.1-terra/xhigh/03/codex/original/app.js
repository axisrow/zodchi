(() => {
  const display = document.getElementById('display');
  const title = document.getElementById('screen-title');
  const left = document.getElementById('soft-left');
  const right = document.getElementById('soft-right');
  const items = [
    { id: 'snake', name: 'Змейка II', icon: '⌁' },
    { id: 'sms', name: 'Сообщения', icon: '✉' },
    { id: 'ringtone', name: 'Nokia tune', icon: '♫' }
  ];
  let page = 'menu', selected = 0, message = '', lastKey = '', lastTime = 0, tapIndex = 0;
  let snake = [], food = {}, direction = {}, nextDirection = {}, gameTimer = null, score = 0, gameState = 'ready';
  let audio = null, ringTimers = [], playing = false;
  const keyChars = { '1': '.,?!1', '2': 'ABC2', '3': 'DEF3', '4': 'GHI4', '5': 'JKL5', '6': 'MNO6', '7': 'PQRS7', '8': 'TUV8', '9': 'WXYZ9', '0': ' 0', '*': '*', '#': '#' };
  function stopGame() { clearInterval(gameTimer); gameTimer = null; }
  function stopRing() {
    ringTimers.forEach(clearTimeout); ringTimers = []; playing = false;
    if (audio) { audio.close().catch(() => {}); audio = null; }
  }
  function setPage(next) {
    stopGame(); stopRing(); page = next; lastKey = '';
    if (next === 'snake') gameState = 'ready';
    document.querySelectorAll('.feature').forEach(el => el.classList.toggle('active', el.dataset.open === next));
    render();
  }
  function render() {
    title.textContent = page === 'menu' ? 'NOKIA' : page === 'snake' ? 'ЗМЕЙКА II' : page === 'sms' ? 'СООБЩЕНИЕ' : 'NOKIA TUNE';
    left.textContent = page === 'menu' ? 'Выбрать' : page === 'snake' ? (gameState === 'playing' ? 'Пауза' : 'Старт') : page === 'sms' ? 'Готово' : playing ? 'Стоп' : 'Играть';
    right.textContent = page === 'sms' && message ? 'Стереть' : 'Назад';
    if (page === 'menu') {
      const item = items[selected];
      display.innerHTML = `<div class="menu"><div class="menu-icon">${item.icon}</div><div class="menu-title">${item.name}</div><div class="menu-count">${selected + 1} / 3 &nbsp; ▲ ▼</div></div>`;
    } else if (page === 'snake') {
      if (gameState === 'ready') display.innerHTML = '<div><div class="menu-icon">⌁</div>ЗМЕЙКА II<br><span class="sms-status">Нажмите Старт</span></div>';
      else if (gameState === 'over') display.innerHTML = `<div>ИГРА ОКОНЧЕНА<br><br>СЧЁТ: ${score}<br><span class="sms-status">Старт — ещё раз</span></div>`;
      else { display.innerHTML = '<canvas class="game-canvas" width="140" height="100" aria-label="Игровое поле змейки"></canvas>'; drawGame(); }
    } else if (page === 'sms') {
      display.innerHTML = '<div class="sms-text"></div>';
      const field = display.firstElementChild;
      field.textContent = message || 'Напишите SMS...';
      field.classList.toggle('sms-placeholder', !message);
    } else {
      display.innerHTML = `<div class="ring"><div class="ring-note">♫</div><div class="bars ${playing ? 'playing' : ''}"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><span class="sms-status">${playing ? 'ВОСПРОИЗВЕДЕНИЕ' : 'Классическая мелодия'}</span></div>`;
    }
  }
  function placeFood() {
    const free = [];
    for (let y = 0; y < 10; y++) for (let x = 0; x < 14; x++) if (!snake.some(p => p.x === x && p.y === y)) free.push({x,y});
    if (!free.length) { stopGame(); gameState = 'over'; render(); return; }
    food = free[Math.floor(Math.random() * free.length)];
  }
  function startGame() {
    stopGame(); snake = [{x:6,y:5},{x:5,y:5},{x:4,y:5}]; direction = {x:1,y:0}; nextDirection = {...direction}; score = 0; gameState = 'playing'; placeFood(); render(); gameTimer = setInterval(tick, 180);
  }
  function tick() {
    direction = {...nextDirection};
    const head = {x:snake[0].x + direction.x, y:snake[0].y + direction.y};
    const eating = head.x === food.x && head.y === food.y;
    if (head.x < 0 || head.x >= 14 || head.y < 0 || head.y >= 10 || snake.slice(0, eating ? undefined : -1).some(p => p.x === head.x && p.y === head.y)) { stopGame(); gameState = 'over'; render(); return; }
    snake.unshift(head);
    if (eating) { score++; placeFood(); } else snake.pop();
    drawGame();
  }
  function drawGame() {
    const canvas = display.querySelector('canvas'); if (!canvas) return;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#a8b99a'; ctx.fillRect(0,0,140,100); ctx.fillStyle = '#273b30';
    snake.forEach(p => ctx.fillRect(p.x*10+1,p.y*10+1,8,8)); ctx.fillRect(food.x*10+2,food.y*10+2,6,6);
  }
  function turn(action) {
    const dirs = {up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
    const d = dirs[action]; if (d && (d.x !== -direction.x || d.y !== -direction.y)) nextDirection = d;
  }
  function playRing() {
    if (playing) { stopRing(); render(); return; }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) { display.textContent = 'Звук не поддерживается'; return; }
    audio = new AudioContext(); playing = true; render();
    // The familiar opening of the Nokia tune, played with simple telephone tones.
    const notes = [[659,.16],[587,.16],[370,.32],[415,.32],[554,.16],[494,.16],[294,.32],[330,.32],[494,.16],[440,.16],[277,.32],[330,.32],[440,.64]];
    let at = audio.currentTime + .05;
    notes.forEach(([frequency, duration]) => {
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      oscillator.type = 'square'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.055, at); gain.gain.setValueAtTime(.055, at + duration * .8); gain.gain.linearRampToValueAtTime(0, at + duration * .95);
      oscillator.connect(gain); gain.connect(audio.destination); oscillator.start(at); oscillator.stop(at + duration); at += duration;
    });
    ringTimers.push(setTimeout(() => { stopRing(); if (page === 'ringtone') render(); }, (at - audio.currentTime) * 1000 + 100));
  }
  function action(name) {
    if (name === 'back') {
      if (page === 'sms' && message) { message = message.slice(0,-1); lastKey = ''; render(); }
      else if (page !== 'menu') setPage('menu');
      return;
    }
    if (name === 'select') {
      if (page === 'menu') setPage(items[selected].id);
      else if (page === 'snake') {
        if (gameState === 'playing') { stopGame(); gameState = 'paused'; render(); }
        else if (gameState === 'paused') { gameState = 'playing'; render(); gameTimer = setInterval(tick,180); }
        else startGame();
      } else if (page === 'sms') setPage('menu');
      else playRing();
    } else if (page === 'menu' && ['up','down','left','right'].includes(name)) { selected = (selected + (name === 'up' || name === 'left' ? -1 : 1) + items.length) % items.length; render(); }
    else if (page === 'snake' && gameState === 'playing') turn(name);
  }
  function typeKey(key) {
    if (page !== 'sms' || !keyChars[key]) return;
    const now = Date.now(), chars = keyChars[key];
    if (key === lastKey && now - lastTime < 900 && message.length) { tapIndex = (tapIndex + 1) % chars.length; message = message.slice(0,-1) + chars[tapIndex]; }
    else if (message.length < 160) { tapIndex = 0; message += chars[0]; }
    lastKey = key; lastTime = now; render();
  }
  document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click', () => action(button.dataset.action)));
  document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => typeKey(button.dataset.key)));
  document.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => { selected = items.findIndex(item => item.id === button.dataset.open); setPage(button.dataset.open); }));
  document.addEventListener('keydown', event => {
    const map = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'select',Escape:'back',Backspace:'back'};
    if (map[event.key]) { event.preventDefault(); action(map[event.key]); }
    else if (keyChars[event.key]) { event.preventDefault(); typeKey(event.key); }
  });
  render();
})();
