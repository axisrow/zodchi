// app
const root = document.querySelector('#app');
root.innerHTML = '<section class="phone" aria-label="Ретро-телефон Nokia 3310">' +
  '<div class="antenna" aria-hidden="true"></div>' +
  '<div class="brand">NOKIA</div>' +
  '<div class="screen-frame"><div class="lcd" id="lcd" aria-live="polite"></div></div>' +
  '<div class="soft-row">' +
    '<button class="soft-key" id="softLeft" data-action="soft-left">МЕНЮ</button>' +
    '<span class="soft-caption">SELECT</span>' +
    '<button class="soft-key" id="softRight" data-action="soft-right">НАЗАД</button>' +
  '</div>' +
  '<div class="nav-pad" aria-label="Навигация">' +
    '<button class="nav-key nav-up" data-dir="up" aria-label="Вверх">▲</button>' +
    '<button class="nav-key nav-left" data-dir="left" aria-label="Влево">◀</button>' +
    '<button class="nav-key nav-center" data-action="select" aria-label="Выбрать">OK</button>' +
    '<button class="nav-key nav-right" data-dir="right" aria-label="Вправо">▶</button>' +
    '<button class="nav-key nav-down" data-dir="down" aria-label="Вниз">▼</button>' +
  '</div>' +
  '<div class="keypad" aria-label="Цифровая клавиатура">' +
    '<button data-digit="1">1<small>&nbsp;</small></button><button data-digit="2">2<small>ABC</small></button><button data-digit="3">3<small>DEF</small></button>' +
    '<button data-digit="4">4<small>GHI</small></button><button data-digit="5">5<small>JKL</small></button><button data-digit="6">6<small>MNO</small></button>' +
    '<button data-digit="7">7<small>PQRS</small></button><button data-digit="8">8<small>TUV</small></button><button data-digit="9">9<small>WXYZ</small></button>' +
    '<button data-digit="*">*</button><button data-digit="0">0<small>+</small></button><button data-digit="#">#</button>' +
  '</div>' +
  '<div class="phone-mark">3310 · MADE FOR PLAY</div>' +
  '</section>';

const lcd = document.querySelector('#lcd');
const menuItems = [
  { title: 'Змейка', icon: '▰', view: 'snake' },
  { title: 'Сообщения', icon: '✉', view: 'sms' },
  { title: 'Рингтон', icon: '♫', view: 'ring' }
];
const tune = [
  { name: 'E5', freq: 659, duration: 180 }, { name: 'D5', freq: 587, duration: 180 },
  { name: 'F♯4', freq: 370, duration: 360 }, { name: 'G♯4', freq: 415, duration: 360 },
  { name: 'C♯5', freq: 554, duration: 180 }, { name: 'B4', freq: 494, duration: 180 },
  { name: 'D4', freq: 294, duration: 360 }, { name: 'E4', freq: 330, duration: 360 },
  { name: 'B4', freq: 494, duration: 180 }, { name: 'A4', freq: 440, duration: 180 },
  { name: 'C♯4', freq: 277, duration: 360 }, { name: 'E4', freq: 330, duration: 360 },
  { name: 'A4', freq: 440, duration: 720 }
];
let view = 'home';
let menuIndex = 0;
let smsTo = '';
let smsBody = '';
let smsFocus = null;
let game = null;
let snakeTimer = null;
let tuneTimer = null;
let noteIndex = 0;
let tunePlaying = false;
let audioContext = null;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, function (char) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
  });
}
function setSoftKeys(left, right) {
  document.querySelector('#softLeft').textContent = left;
  document.querySelector('#softRight').textContent = right;
}
function stopSnake() {
  if (snakeTimer) clearInterval(snakeTimer);
  snakeTimer = null;
  if (game) game.running = false;
}
function stopTune() {
  if (tuneTimer) clearTimeout(tuneTimer);
  tuneTimer = null;
  tunePlaying = false;
}
function changeView(next) {
  if (view === 'snake' && next !== 'snake') stopSnake();
  if (view === 'ring' && next !== 'ring') stopTune();
  view = next;
  render();
}
function render() {
  if (view === 'home') renderHome();
  else if (view === 'menu') renderMenu();
  else if (view === 'snake') renderSnake();
  else if (view === 'sms') renderSms();
  else if (view === 'preview') renderPreview();
  else renderRing();
}
function renderHome() {
  setSoftKeys('МЕНЮ', 'ВЫХОД');
  lcd.innerHTML = '<div class="lcd-top"><span>3310</span><span class="battery"><i></i><i></i><i></i><b></b></span></div>' +
    '<div class="home-display"><div class="pixel-mark" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>' +
    '<div class="home-nokia">NOKIA</div><div class="home-model">3310</div></div>' +
    '<div class="lcd-foot">НАЖМИТЕ «МЕНЮ»</div>';
}
function renderMenu() {
  setSoftKeys('ОТКРЫТЬ', 'НАЗАД');
  lcd.innerHTML = '<div class="lcd-top"><span>ГЛАВНОЕ МЕНЮ</span><span class="signal">▂▅▇</span></div>' +
    '<div class="menu-list">' + menuItems.map(function (item, index) {
      return '<button class="menu-item ' + (index === menuIndex ? 'selected' : '') + '" data-menu="' + index + '">' +
        '<span class="menu-icon">' + item.icon + '</span><span>' + item.title + '</span><span class="menu-arrow">›</span></button>';
    }).join('') + '</div><div class="lcd-foot">▲ ▼ ВЫБОР · OK ОТКРЫТЬ</div>';
}
function resetGame() {
  game = {
    body: [{ x: 7, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 4 }],
    direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 },
    food: { x: 11, y: 4 }, score: 0, running: false, over: false
  };
}
function renderSnake() {
  if (!game) resetGame();
  setSoftKeys(game.running ? 'ПАУЗА' : 'СТАРТ', 'НАЗАД');
  lcd.innerHTML = '<div class="lcd-top"><span>ЗМЕЙКА</span><span>СЧЁТ <b id="score">0</b></span></div>' +
    '<canvas id="snakeCanvas" width="320" height="160" aria-label="Игровое поле Змейки"></canvas>' +
    '<div class="game-bottom"><span id="gameMessage">▲ ▼ ◀ ▶ — ХОД</span><button class="lcd-button" data-action="game-toggle">' +
    (game.running ? 'ПАУЗА' : 'СТАРТ') + '</button></div>';
  document.querySelector('#score').textContent = game.score;
  updateGameMessage();
  drawSnake();
}
function updateGameMessage() {
  const message = document.querySelector('#gameMessage');
  if (!message) return;
  message.textContent = game.over ? 'ИГРА ОКОНЧЕНА' : game.running ? 'ИГРА ИДЁТ' : 'НАЖМИТЕ СТАРТ';
}
function drawSnake() {
  const canvas = document.querySelector('#snakeCanvas');
  if (!canvas || !game) return;
  const ctx = canvas.getContext('2d');
  const cell = 16;
  ctx.fillStyle = '#c9dc9b';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = 'rgba(32,65,33,.12)';
  for (let x = 0; x <= 20; x++) {
    ctx.beginPath(); ctx.moveTo(x * cell, 0); ctx.lineTo(x * cell, canvas.height); ctx.stroke();
  }
  for (let y = 0; y <= 10; y++) {
    ctx.beginPath(); ctx.moveTo(0, y * cell); ctx.lineTo(canvas.width, y * cell); ctx.stroke();
  }
  ctx.fillStyle = '#263d20';
  ctx.fillRect(game.food.x * cell + 3, game.food.y * cell + 3, 10, 10);
  game.body.forEach(function (part, index) {
    ctx.fillStyle = index === 0 ? '#132d1b' : '#355334';
    ctx.fillRect(part.x * cell + 1, part.y * cell + 1, 14, 14);
  });
  if (game.over) {
    ctx.fillStyle = 'rgba(201,220,155,.84)';
    ctx.fillRect(38, 58, 244, 44);
    ctx.fillStyle = '#172d1b';
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('ИГРА ОКОНЧЕНА', 160, 86);
  }
}
function placeFood() {
  let spot;
  do { spot = { x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 10) }; }
  while (game.body.some(function (part) { return part.x === spot.x && part.y === spot.y; }));
  game.food = spot;
}
function moveSnake() {
  game.direction = game.nextDirection;
  const head = game.body[0];
  const next = { x: head.x + game.direction.x, y: head.y + game.direction.y };
  const eating = next.x === game.food.x && next.y === game.food.y;
  const collisionBody = eating ? game.body : game.body.slice(0, -1);
  if (next.x < 0 || next.x >= 20 || next.y < 0 || next.y >= 10 ||
      collisionBody.some(function (part) { return part.x === next.x && part.y === next.y; })) {
    game.over = true;
    game.running = false;
    clearInterval(snakeTimer);
    snakeTimer = null;
    updateGameMessage();
    setSoftKeys('ЗАНОВО', 'НАЗАД');
    drawSnake();
    return;
  }
  game.body.unshift(next);
  if (eating) {
    game.score += 1;
    placeFood();
    document.querySelector('#score').textContent = game.score;
  } else game.body.pop();
  drawSnake();
}
function toggleGame() {
  if (game.running) {
    stopSnake();
  } else {
    if (game.over) resetGame();
    game.running = true;
    game.over = false;
    snakeTimer = setInterval(moveSnake, 180);
  }
  renderSnake();
}
function setDirection(direction) {
  const directions = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };
  if (!game || !directions[direction]) return;
  const next = directions[direction];
  if (next.x === -game.direction.x && next.y === -game.direction.y) return;
  game.nextDirection = next;
}
function renderSms() {
  setSoftKeys('ПРЕДПРОСМОТР', 'НАЗАД');
  lcd.innerHTML = '<div class="lcd-top"><span>НОВОЕ SMS</span><span>160</span></div>' +
    '<label class="field-label" for="smsTo">КОМУ</label><input id="smsTo" class="lcd-input" type="text" maxlength="20" placeholder="Номер получателя" value="' + escapeHtml(smsTo) + '">' +
    '<label class="field-label" for="smsBody">СООБЩЕНИЕ</label><textarea id="smsBody" class="lcd-input sms-text" maxlength="160" placeholder="Введите текст…">' + escapeHtml(smsBody) + '</textarea>' +
    '<div class="sms-footer"><span class="lcd-foot">ЧЕРНОВИК</span><span class="counter"><b id="charCount">' + smsBody.length + '</b>/160</span></div>' +
    '<button class="lcd-button preview-button" data-action="sms-preview">ПРЕДПРОСМОТР</button>';
}
function renderPreview() {
  setSoftKeys('ИЗМЕНИТЬ', 'НАЗАД');
  lcd.innerHTML = '<div class="lcd-top"><span>ПРОВЕРКА SMS</span><span>ЧЕРНОВИК</span></div>' +
    '<div class="preview-card"><div class="preview-line"><b>КОМУ</b><span>' + (smsTo ? escapeHtml(smsTo) : 'Не указан') + '</span></div>' +
    '<div class="preview-message"><b>ТЕКСТ</b><p>' + (smsBody ? escapeHtml(smsBody) : 'Пустое сообщение') + '</p></div></div>' +
    '<div class="preview-note">Отправка не подключена</div><button class="lcd-button preview-button" data-action="edit-sms">ИЗМЕНИТЬ</button>';
}
function renderRing() {
  setSoftKeys(tunePlaying ? 'СТОП' : 'СТАРТ', 'НАЗАД');
  const bars = tune.map(function (note, index) {
    const height = Math.round(20 + note.freq / 700 * 70);
    return '<span class="note-bar" data-note="' + index + '" aria-label="' + note.name + '">' +
      '<i style="height:' + height + '%"></i><small>' + note.name + '</small></span>';
  }).join('');
  lcd.innerHTML = '<div class="lcd-top"><span>КЛАССИЧЕСКИЙ РИНГТОН</span><span>♫</span></div>' +
    '<div class="ring-name">NOKIA TUNE</div><div class="visualizer" aria-label="Визуализация нот">' + bars + '</div>' +
    '<div class="ring-status" id="ringStatus">' + (tunePlaying ? 'ЗВУЧИТ' : 'ГОТОВ К ВОСПРОИЗВЕДЕНИЮ') + '</div>' +
    '<button class="lcd-button preview-button" data-action="ring-toggle">' + (tunePlaying ? 'СТОП' : 'СЛУШАТЬ') + '</button>';
}
function playTone(note) {
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!audioContext) audioContext = new AudioCtor();
    if (audioContext.state === 'suspended') audioContext.resume();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = 'square';
    oscillator.frequency.value = note.freq;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + note.duration / 1000);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + note.duration / 1000 + 0.02);
  } catch (error) {}
}
function stepTune() {
  if (!tunePlaying || view !== 'ring') return;
  document.querySelectorAll('.note-bar').forEach(function (bar) { bar.classList.remove('active'); });
  const active = document.querySelector('[data-note="' + noteIndex + '"]');
  if (active) active.classList.add('active');
  const note = tune[noteIndex];
  playTone(note);
  noteIndex = (noteIndex + 1) % tune.length;
  tuneTimer = setTimeout(stepTune, note.duration);
}
function toggleTune() {
  if (tunePlaying) {
    stopTune();
    renderRing();
    return;
  }
  tunePlaying = true;
  noteIndex = 0;
  renderRing();
  stepTune();
}
function openMenuItem(index) {
  menuIndex = index;
  const item = menuItems[index];
  if (!item) return;
  if (item.view === 'snake') resetGame();
  changeView(item.view);
}
function back() {
  if (view === 'home') return;
  if (view === 'menu') changeView('home');
  else if (view === 'preview') changeView('sms');
  else changeView('menu');
}
function navigate(direction) {
  if (view === 'menu') {
    if (direction === 'up') menuIndex = (menuIndex + menuItems.length - 1) % menuItems.length;
    if (direction === 'down') menuIndex = (menuIndex + 1) % menuItems.length;
    renderMenu();
  } else if (view === 'snake') setDirection(direction);
  else if (view === 'home' && (direction === 'up' || direction === 'down')) changeView('menu');
}
function action(name) {
  if (name === 'soft-right') { back(); return; }
  if (name === 'soft-left') {
    if (view === 'home') changeView('menu');
    else if (view === 'menu') openMenuItem(menuIndex);
    else if (view === 'snake') toggleGame();
    else if (view === 'sms') changeView('preview');
    else if (view === 'preview') changeView('sms');
    else toggleTune();
    return;
  }
  if (name === 'select') {
    if (view === 'home') changeView('menu');
    else if (view === 'menu') openMenuItem(menuIndex);
    else if (view === 'snake') toggleGame();
    else if (view === 'sms') changeView('preview');
    else if (view === 'preview') changeView('sms');
    else toggleTune();
    return;
  }
  if (name === 'game-toggle') toggleGame();
  if (name === 'sms-preview') changeView('preview');
  if (name === 'edit-sms') changeView('sms');
  if (name === 'ring-toggle') toggleTune();
}
root.addEventListener('click', function (event) {
  const menuButton = event.target.closest('[data-menu]');
  if (menuButton) { openMenuItem(Number(menuButton.getAttribute('data-menu'))); return; }
  const directionButton = event.target.closest('[data-dir]');
  if (directionButton) { navigate(directionButton.getAttribute('data-dir')); return; }
  const digitButton = event.target.closest('[data-digit]');
  if (digitButton) {
    const field = document.activeElement && (document.activeElement.id === 'smsTo' || document.activeElement.id === 'smsBody')
      ? document.activeElement : smsFocus;
    if (view === 'sms' && field) {
      const limit = field.id === 'smsTo' ? 20 : 160;
      field.value = (field.value + digitButton.getAttribute('data-digit')).slice(0, limit);
      field.dispatchEvent(new Event('input', { bubbles: true }));
    }
    return;
  }
  const button = event.target.closest('[data-action]');
  if (button) action(button.getAttribute('data-action'));
});
root.addEventListener('focusin', function (event) {
  if (event.target.id === 'smsTo' || event.target.id === 'smsBody') smsFocus = event.target;
});
root.addEventListener('input', function (event) {
  if (event.target.id === 'smsTo') smsTo = event.target.value;
  if (event.target.id === 'smsBody') {
    smsBody = event.target.value;
    const count = document.querySelector('#charCount');
    if (count) count.textContent = smsBody.length;
  }
});
document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape') { back(); return; }
  const target = event.target;
  const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
  if (typing) return;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
    event.preventDefault();
    navigate(event.key.replace('Arrow', '').toLowerCase());
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    action('select');
  }
});
render();
