const modes = [
  { id: 'snake', title: 'Змейка', hint: 'классика' },
  { id: 'sms', title: 'Сообщения', hint: 'SMS · 160 знаков' },
  { id: 'ringtone', title: 'Мелодия', hint: 'Nokia tune' }
];

const app = document.querySelector('#app');

app.innerHTML = `
  <div class="page">
    <header class="topbar">
      <div class="wordmark"><span class="wordmark-mark" aria-hidden="true">N</span><span>Связь из 2000-х</span></div>
      <div class="top-meta"><span class="edition">ПЕРЕИЗДАНИЕ · 01 / 3310</span><span><i class="live-dot"></i>СЕТЬ ДОСТУПНА</span></div>
    </header>

    <div class="layout">
      <section class="device-column" aria-label="Интерактивный телефон Nokia 3310">
        <div class="phone">
          <div class="speaker" aria-hidden="true"></div>
          <div class="brand-name" aria-label="Nokia">NOKIA</div>
          <div class="screen-bezel">
            <canvas id="phoneScreen" class="screen" width="240" height="120" role="img" aria-label="Пиксельный экран Nokia 3310"></canvas>
            <div class="screen-reflection" aria-hidden="true"></div>
          </div>
          <div class="soft-labels" aria-hidden="true"><span>меню</span><span>выбор</span></div>
          <div class="softkeys">
            <button class="hardware-key softkey" data-action="previous" aria-label="Предыдущий режим"></button>
            <button class="hardware-key select-key" data-action="primary" aria-label="Выбрать">OK</button>
            <button class="hardware-key softkey" data-action="primary" aria-label="Запустить выбранное действие"></button>
          </div>
          <div class="rocker" aria-label="Навигация телефона">
            <button class="hardware-key rocker-up" data-direction="up" aria-label="Вверх">▲</button>
            <button class="hardware-key rocker-left" data-direction="left" aria-label="Влево">◀</button>
            <button class="hardware-key rocker-center" data-action="primary" aria-label="Выбрать">OK</button>
            <button class="hardware-key rocker-right" data-direction="right" aria-label="Вправо">▶</button>
            <button class="hardware-key rocker-down" data-direction="down" aria-label="Вниз">▼</button>
          </div>
          <div class="keypad" aria-label="Цифровая клавиатура">
            <button class="hardware-key number-key" data-digit="1" aria-label="1">1<span>&nbsp;</span></button>
            <button class="hardware-key number-key" data-digit="2" aria-label="2">2<span>АБВГ</span></button>
            <button class="hardware-key number-key" data-digit="3" aria-label="3">3<span>ДЕЖЗ</span></button>
            <button class="hardware-key number-key" data-digit="4" aria-label="4">4<span>ИЙКЛ</span></button>
            <button class="hardware-key number-key" data-digit="5" aria-label="5">5<span>МНОП</span></button>
            <button class="hardware-key number-key" data-digit="6" aria-label="6">6<span>РСТУ</span></button>
            <button class="hardware-key number-key" data-digit="7" aria-label="7">7<span>ФХЦЧ</span></button>
            <button class="hardware-key number-key" data-digit="8" aria-label="8">8<span>ШЩЪЫ</span></button>
            <button class="hardware-key number-key" data-digit="9" aria-label="9">9<span>ЬЭЮЯ</span></button>
            <button class="hardware-key number-key" data-digit="*" aria-label="Звёздочка">*<span>+ − ×</span></button>
            <button class="hardware-key number-key" data-digit="0" aria-label="0">0<span>ПРОБЕЛ</span></button>
            <button class="hardware-key number-key" data-digit="#" aria-label="Решётка">#<span>ЗНАКИ</span></button>
          </div>
          <div class="call-row">
            <button class="hardware-key call-key answer" data-action="answer" aria-label="Ответить">↗</button>
            <button class="hardware-key call-key end" data-action="end" aria-label="Завершить">■</button>
          </div>
          <div class="model-mark">NOKIA 3310 · GSM</div>
        </div>
        <div class="device-caption"><span class="device-code">RM—3310</span><span class="device-line"></span><span class="caption-copy">маленький, но на связи</span></div>
      </section>

      <section class="console" aria-labelledby="pageTitle">
        <div class="hero-label">Карман времени · 2000</div>
        <h1 class="hero-title" id="pageTitle">Привет,<br><em>прошлое.</em></h1>
        <p class="hero-description">Тот самый телефон, который пережил всё. Выбери, что вспомнить: первый рекорд в «Змейке», короткое SMS или знакомый с первых нот звонок.</p>
        <nav class="mode-nav" aria-label="Режим телефона"></nav>
        <section class="feature-card" id="featurePanel" aria-live="polite"></section>
        <div class="footer-row"><span class="footer-note">NOKIA · CONNECTING PEOPLE</span><span class="footer-serial">3310 / 00—02</span></div>
      </section>
    </div>
  </div>
  <div class="toast" role="status" aria-live="polite"></div>
`;

const screen = document.querySelector('#phoneScreen');
const ctx = screen.getContext('2d');
const modeNav = document.querySelector('.mode-nav');
const featurePanel = document.querySelector('#featurePanel');
const toast = document.querySelector('.toast');

const game = {
  cols: 22,
  rows: 8,
  snake: [{ x: 5, y: 4 }, { x: 4, y: 4 }, { x: 3, y: 4 }],
  food: { x: 15, y: 3 },
  direction: { x: 1, y: 0 },
  nextDirection: { x: 1, y: 0 },
  score: 0,
  best: 0,
  running: false,
  started: false,
  over: false,
  timer: null
};

const sms = { recipient: 'Мама', message: '', lastRecipient: '', lastMessage: '' };
const tune = [
  { name: 'E5', midi: 76, ms: 240 }, { name: 'D5', midi: 74, ms: 240 },
  { name: 'F♯4', midi: 66, ms: 480 }, { name: 'G♯4', midi: 68, ms: 480 },
  { name: 'C♯5', midi: 73, ms: 240 }, { name: 'B4', midi: 71, ms: 240 },
  { name: 'D4', midi: 62, ms: 240 }, { name: 'E4', midi: 64, ms: 240 },
  { name: 'B4', midi: 71, ms: 480 }, { name: 'A4', midi: 69, ms: 480 },
  { name: 'C♯4', midi: 61, ms: 240 }, { name: 'E4', midi: 64, ms: 240 },
  { name: 'A4', midi: 69, ms: 720 }
];
let mode = 'snake';
let audioContext = null;
let tuneTimer = null;
let activeNote = -1;
let toastTimer = null;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2300);
}

function modeIndex(id = mode) { return modes.findIndex(item => item.id === id); }

function renderModeNav() {
  modeNav.innerHTML = modes.map((item, index) => `
    <button class="mode-button${item.id === mode ? ' active' : ''}" data-mode="${item.id}" aria-pressed="${item.id === mode}">
      <span class="mode-number">0${index + 1}</span>
      <span><span class="mode-name">${item.title}</span><span class="mode-hint">${item.hint}</span></span>
    </button>`).join('');
}

function setMode(nextMode) {
  if (!modes.some(item => item.id === nextMode)) return;
  if (mode === 'snake' && nextMode !== 'snake' && game.running) {
    clearInterval(game.timer);
    game.timer = null;
    game.running = false;
  }
  if (mode === 'ringtone' && nextMode !== 'ringtone') stopTune();
  mode = nextMode;
  renderModeNav();
  renderPanel();
  drawScreen();
}

function renderPanel() {
  if (mode === 'snake') {
    featurePanel.innerHTML = `
      <div class="panel-topline"><span class="panel-kicker">01 / АРКАДА</span><span class="panel-indicator"><i class="live-dot"></i>8-битный режим</span></div>
      <h2 class="feature-heading">Змейка</h2>
      <p class="feature-copy">Собирай точки, не задевай стенки и хвост. Стрелки на клавиатуре или крестовина телефона — как удобнее.</p>
      <div class="score-row"><div class="score-block"><span class="score-value" id="scoreValue">${String(game.score).padStart(2, '0')}</span><span class="score-label">очки</span></div><div><span class="high-label">рекорд&nbsp; </span><span class="high-score" id="bestValue">${String(game.best).padStart(2, '0')}</span></div></div>
      <div class="snake-controls"><div class="panel-actions"><button class="action-button" id="gameAction"><span class="button-arrow">${game.running ? 'Ⅱ' : '▶'}</span>${game.running ? 'Пауза' : game.over ? 'Ещё раз' : game.started ? 'Продолжить' : 'Играть'}</button><button class="action-button secondary" id="resetGame">Сначала</button></div><div class="snake-arrows" aria-label="Направление движения"><button class="mini-arrow" data-direction="up" aria-label="Вверх">↑</button><button class="mini-arrow" data-direction="left" aria-label="Влево">←</button><button class="mini-arrow" data-direction="down" aria-label="Вниз">↓</button><button class="mini-arrow" data-direction="right" aria-label="Вправо">→</button></div><span class="key-hint">↑ ↓ ← →</span></div>`;
    document.querySelector('#gameAction').addEventListener('click', toggleGame);
    document.querySelector('#resetGame').addEventListener('click', () => resetGame(true));
  }

  if (mode === 'sms') {
    featurePanel.innerHTML = `
      <div class="panel-topline"><span class="panel-kicker">02 / СООБЩЕНИЕ</span><span class="panel-indicator"><i class="live-dot"></i>SMS · 160 символов</span></div>
      <h2 class="feature-heading">Коротко и по делу</h2>
      <p class="feature-copy">Напиши кому-нибудь из прошлого. Сообщение появится на экране телефона.</p>
      <form class="message-form" id="smsForm">
        <div class="field-row"><label class="field"><span class="field-label">Кому</span><input class="text-input" id="recipientInput" maxlength="24" value="${escapeHtml(sms.recipient)}" autocomplete="off"></label>
          <label class="field"><span class="field-label">Текст сообщения</span><span class="message-wrap"><textarea class="message-input" id="messageInput" maxlength="160" placeholder="Привет! Ты ещё помнишь этот телефон?">${escapeHtml(sms.message)}</textarea><span class="message-meter" id="messageMeter">${Array.from(sms.message).length} / 160</span></span></label>
        </div>
        <div class="sms-actions"><span class="sms-status" id="smsStatus">${sms.lastMessage ? `Последнее SMS отправлено: ${escapeHtml(sms.lastRecipient)}` : ''}</span><div class="panel-actions" style="margin:0"><button type="button" class="action-button secondary" id="clearSms">Очистить</button><button type="submit" class="action-button"><span class="button-arrow">↗</span>Отправить</button></div></div>
      </form>`;
    const recipientInput = document.querySelector('#recipientInput');
    const messageInput = document.querySelector('#messageInput');
    recipientInput.addEventListener('input', () => { sms.recipient = recipientInput.value; drawScreen(); });
    messageInput.addEventListener('input', () => {
      sms.message = Array.from(messageInput.value).slice(0, 160).join('');
      messageInput.value = sms.message;
      const meter = document.querySelector('#messageMeter');
      meter.textContent = `${Array.from(sms.message).length} / 160`;
      meter.classList.toggle('near-limit', Array.from(sms.message).length >= 145);
      drawScreen();
    });
    document.querySelector('#clearSms').addEventListener('click', () => {
      sms.message = '';
      messageInput.value = '';
      document.querySelector('#messageMeter').textContent = '0 / 160';
      document.querySelector('#smsStatus').textContent = '';
      drawScreen();
      messageInput.focus();
    });
    document.querySelector('#smsForm').addEventListener('submit', event => {
      event.preventDefault();
      sms.recipient = recipientInput.value.trim() || 'Без имени';
      sms.lastRecipient = sms.recipient;
      sms.lastMessage = sms.message.trim() || 'Привет из 2000-х!';
      sms.message = sms.lastMessage;
      messageInput.value = sms.message;
      document.querySelector('#messageMeter').textContent = `${Array.from(sms.message).length} / 160`;
      document.querySelector('#smsStatus').textContent = `Доставлено · ${sms.lastRecipient}`;
      showToast(`SMS для «${sms.lastRecipient}» отправлено`);
      drawScreen();
    });
  }

  if (mode === 'ringtone') {
    featurePanel.innerHTML = `
      <div class="panel-topline"><span class="panel-kicker">03 / ЗВУКОВОЙ СИГНАЛ</span><span class="panel-indicator"><i class="live-dot"></i>моно · 13 нот</span></div>
      <h2 class="feature-heading">Узнаешь с первых нот</h2>
      <p class="feature-copy">Классическая мелодия Nokia — один синтезатор, один знакомый мотив. Включи звук и следи за нотами.</p>
      <div class="visualizer" id="visualizer" aria-label="Визуализатор мелодии">${Array.from({ length: 28 }, (_, index) => `<i class="visual-bar" style="--bar-height:${[17, 26, 34, 20, 45, 28, 57, 34, 22, 42, 63, 31, 48, 25, 55, 37, 19, 46, 28, 60, 35, 22, 49, 31, 58, 24, 39, 18][index]}%"></i>`).join('')}</div>
      <div class="note-line"><span>ТЕМА · 13 НОТ</span><span class="note-sequence" id="noteSequence">E5 D5 F♯4 G♯4 C♯5 B4 …</span></div>
      <div class="ringtone-controls"><button class="action-button" id="tuneAction"><span class="button-arrow">${activeNote >= 0 ? '■' : '▶'}</span>${activeNote >= 0 ? 'Остановить' : 'Слушать мелодию'}</button><span class="ringtone-caption">${activeNote >= 0 ? 'Звук включён · используй громкость устройства' : 'Звук воспроизводится прямо в браузере'}</span></div>`;
    document.querySelector('#tuneAction').addEventListener('click', () => activeNote >= 0 ? stopTune() : playTune());
    updateVisualizer();
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

function setDirection(name) {
  if (mode !== 'snake') {
    const index = modeIndex();
    if (name === 'left' || name === 'up') setMode(modes[(index + modes.length - 1) % modes.length].id);
    else if (name === 'right' || name === 'down') setMode(modes[(index + 1) % modes.length].id);
    return;
  }
  const directions = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };
  const requested = directions[name];
  if (!requested || (requested.x === -game.direction.x && requested.y === -game.direction.y)) return;
  game.nextDirection = requested;
  if (!game.started && !game.over) game.direction = requested;
  drawScreen();
}

function toggleGame() {
  if (game.running) {
    pauseGame();
    return;
  }
  if (game.over) resetGame(false);
  game.started = true;
  game.running = true;
  clearInterval(game.timer);
  game.timer = setInterval(moveSnake, 155);
  renderPanel();
  drawScreen();
}

function pauseGame() {
  game.running = false;
  clearInterval(game.timer);
  game.timer = null;
  renderPanel();
  drawScreen();
}

function resetGame(announce = false) {
  clearInterval(game.timer);
  game.timer = null;
  game.snake = [{ x: 5, y: 4 }, { x: 4, y: 4 }, { x: 3, y: 4 }];
  game.food = { x: 15, y: 3 };
  game.direction = { x: 1, y: 0 };
  game.nextDirection = { x: 1, y: 0 };
  game.score = 0;
  game.running = false;
  game.started = false;
  game.over = false;
  if (mode === 'snake') renderPanel();
  drawScreen();
  if (announce) showToast('Новая игра готова');
}

function moveSnake() {
  game.direction = game.nextDirection;
  const head = { x: game.snake[0].x + game.direction.x, y: game.snake[0].y + game.direction.y };
  const ateFood = head.x === game.food.x && head.y === game.food.y;
  const body = ateFood ? game.snake : game.snake.slice(0, -1);
  if (head.x < 0 || head.x >= game.cols || head.y < 0 || head.y >= game.rows || body.some(part => part.x === head.x && part.y === head.y)) {
    game.running = false;
    game.over = true;
    clearInterval(game.timer);
    game.timer = null;
    renderPanel();
    drawScreen();
    showToast(`Игра окончена · ${game.score} очков`);
    return;
  }
  game.snake.unshift(head);
  if (ateFood) {
    game.score += 1;
    game.best = Math.max(game.best, game.score);
    spawnFood();
    const score = document.querySelector('#scoreValue');
    const best = document.querySelector('#bestValue');
    if (score) score.textContent = String(game.score).padStart(2, '0');
    if (best) best.textContent = String(game.best).padStart(2, '0');
  } else {
    game.snake.pop();
  }
  drawScreen();
}

function spawnFood() {
  let candidate;
  do {
    candidate = { x: Math.floor(Math.random() * game.cols), y: Math.floor(Math.random() * game.rows) };
  } while (game.snake.some(part => part.x === candidate.x && part.y === candidate.y));
  game.food = candidate;
}

function primaryAction() {
  if (mode === 'snake') toggleGame();
  else if (mode === 'ringtone') activeNote >= 0 ? stopTune() : playTune();
  else document.querySelector('#messageInput')?.focus();
}

function pressHardware(button) {
  button.classList.add('pressed');
  setTimeout(() => button.classList.remove('pressed'), 110);
}

function drawScreen() {
  const width = screen.width;
  const height = screen.height;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#c9d69a';
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = 'rgba(63, 82, 43, .055)';
  for (let x = 0; x <= width; x += 8) ctx.fillRect(x, 0, 1, height);
  for (let y = 0; y <= height; y += 8) ctx.fillRect(0, y, width, 1);
  ctx.fillStyle = '#293c2d';
  ctx.fillRect(0, 0, width, 18);
  ctx.fillStyle = '#d7e3a9';
  ctx.font = 'bold 9px "Courier New", monospace';
  ctx.textBaseline = 'middle';
  ctx.fillText('NOKIA', 8, 9.5);
  ctx.font = 'bold 8px "Courier New", monospace';
  ctx.fillText('12:08', 187, 9.5);
  for (let bar = 0; bar < 3; bar++) {
    ctx.fillStyle = '#d7e3a9';
    ctx.fillRect(220 + bar * 4, 12 - bar * 3, 2, 3 + bar * 3);
  }

  if (mode === 'snake') drawSnakeScreen();
  if (mode === 'sms') drawSmsScreen();
  if (mode === 'ringtone') drawRingtoneScreen();
}

function drawSnakeScreen() {
  const x = 10;
  const y = 25;
  const cell = 10;
  const boardWidth = game.cols * cell;
  const boardHeight = game.rows * cell;
  ctx.fillStyle = '#293c2d';
  ctx.font = 'bold 9px "Courier New", monospace';
  ctx.fillText('SNAKE', 10, 21.5);
  ctx.textAlign = 'right';
  ctx.fillText(String(game.score).padStart(2, '0'), 230, 21.5);
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(41, 60, 45, .68)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x + .5, y + .5, boardWidth - 1, boardHeight - 1);
  ctx.strokeStyle = 'rgba(41, 60, 45, .10)';
  for (let col = 1; col < game.cols; col++) ctx.beginPath(), ctx.moveTo(x + col * cell + .5, y), ctx.lineTo(x + col * cell + .5, y + boardHeight), ctx.stroke();
  for (let row = 1; row < game.rows; row++) ctx.beginPath(), ctx.moveTo(x, y + row * cell + .5), ctx.lineTo(x + boardWidth, y + row * cell + .5), ctx.stroke();

  ctx.fillStyle = '#263d2d';
  ctx.fillRect(x + game.food.x * cell + 2, y + game.food.y * cell + 2, 6, 6);
  game.snake.forEach((part, index) => {
    ctx.fillStyle = index === 0 ? '#263d2d' : '#557147';
    ctx.fillRect(x + part.x * cell + 1, y + part.y * cell + 1, 8, 8);
    if (index === 0) {
      ctx.fillStyle = '#c9d69a';
      ctx.fillRect(x + part.x * cell + (game.direction.x < 0 ? 2 : 6), y + part.y * cell + (game.direction.y < 0 ? 2 : 6), 1, 1);
    }
  });

  if (!game.started) {
    screenShade();
    screenMessage('НАЖМИ «ИГРАТЬ»', 'Собери все точки', 2);
  } else if (game.over) {
    screenShade();
    screenMessage('ИГРА ОКОНЧЕНА', 'Ещё раз?  OK', 2);
  } else if (!game.running) {
    screenMessage('ПАУЗА', 'Нажми OK, чтобы продолжить', 0);
  }
  if (game.running) {
    ctx.fillStyle = '#293c2d';
    ctx.fillRect(12, 108, 6, 6);
    ctx.fillRect(22, 108, 6, 6);
    ctx.fillText('ИГРА ИДЁТ', 34, 111);
  }
}

function screenShade() {
  ctx.fillStyle = 'rgba(201, 214, 154, .86)';
  ctx.fillRect(20, 43, 200, 39);
  ctx.strokeStyle = 'rgba(41, 60, 45, .6)';
  ctx.strokeRect(20.5, 43.5, 199, 38);
}

function screenMessage(title, subtitle, padding) {
  ctx.fillStyle = '#293c2d';
  ctx.textAlign = 'center';
  ctx.font = 'bold 10px "Courier New", monospace';
  ctx.fillText(title, 120, 56 + padding);
  ctx.font = '7px "Courier New", monospace';
  ctx.fillText(subtitle, 120, 69 + padding);
  ctx.textAlign = 'left';
}

function wrapText(value, maxLength) {
  const words = String(value).split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxLength && current) {
      lines.push(current);
      current = word;
    } else current = next;
  }
  if (current) lines.push(current);
  return lines;
}

function drawSmsScreen() {
  ctx.fillStyle = '#293c2d';
  ctx.font = 'bold 9px "Courier New", monospace';
  ctx.fillText('СООБЩЕНИЕ', 10, 29);
  ctx.font = '7px "Courier New", monospace';
  ctx.fillText(`КОМУ: ${sms.recipient || '...'}`.slice(0, 31), 10, 42);
  ctx.strokeStyle = 'rgba(41, 60, 45, .55)';
  ctx.strokeRect(9.5, 49.5, 221, 49);
  const message = sms.message || sms.lastMessage;
  const lines = message ? wrapText(message, 33).slice(0, 4) : ['Напиши первое', 'сообщение…'];
  ctx.font = '8px "Courier New", monospace';
  lines.forEach((line, index) => ctx.fillText(line.slice(0, 34), 16, 62 + index * 10));
  ctx.font = '7px "Courier New", monospace';
  ctx.fillText(sms.lastMessage ? 'ДОСТАВЛЕНО ✓' : `${Array.from(sms.message).length} / 160`, 10, 111);
}

function drawRingtoneScreen() {
  ctx.fillStyle = '#293c2d';
  ctx.font = 'bold 9px "Courier New", monospace';
  ctx.fillText('NOKIA TUNE', 10, 29);
  ctx.font = '7px "Courier New", monospace';
  ctx.fillText(activeNote >= 0 ? `ИГРАЕТ · ${tune[activeNote].name}` : 'КЛАССИЧЕСКИЙ ЗВОНОК', 10, 41);
  const left = 14;
  const barWidth = 11;
  const gap = 5;
  const baseline = 96;
  for (let i = 0; i < 15; i++) {
    let height = 8 + ((i * 13 + 19) % 25);
    if (activeNote >= 0) height = 8 + Math.round((Math.sin((i + activeNote) * 1.7) + 1) * 13);
    const x = left + i * (barWidth + gap);
    ctx.fillStyle = activeNote >= 0 && i === activeNote % 15 ? '#263d2d' : '#658053';
    ctx.fillRect(x, baseline - height, barWidth, height);
    ctx.fillRect(x + 2, baseline - height - 3, barWidth - 4, 2);
  }
  ctx.fillStyle = 'rgba(41, 60, 45, .42)';
  ctx.fillRect(10, 101, 220, 1);
  ctx.font = '7px "Courier New", monospace';
  ctx.fillText(activeNote >= 0 ? '♫  ЗВУК ВКЛЮЧЁН' : '▶  НАЖМИ, ЧТОБЫ СЛУШАТЬ', 10, 112);
}

function updateVisualizer() {
  const visualizer = document.querySelector('#visualizer');
  if (!visualizer) return;
  visualizer.classList.toggle('playing', activeNote >= 0);
  const bars = visualizer.querySelectorAll('.visual-bar');
  bars.forEach((bar, index) => {
    if (activeNote >= 0) {
      const pulse = Math.abs(Math.sin((index * .72) + activeNote * .8));
      const base = [18, 30, 43, 25, 51, 35, 60][index % 7];
      bar.style.height = `${Math.max(10, base * (.35 + pulse * .85))}%`;
    } else {
      bar.style.height = '';
    }
  });
  const notes = document.querySelector('#noteSequence');
  if (notes) notes.textContent = activeNote >= 0 ? `${tune[activeNote].name} · ${String(activeNote + 1).padStart(2, '0')} / 13` : 'E5 D5 F♯4 G♯4 C♯5 B4 …';
}

function playTune() {
  stopTune(false);
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    showToast('Браузер не поддерживает воспроизведение звука');
    return;
  }
  try {
    audioContext = audioContext || new AudioContextClass();
    audioContext.resume();
  } catch (error) {
    showToast('Не удалось включить звук в браузере');
    return;
  }
  activeNote = 0;
  renderPanel();
  playTuneNote(0);
}

function playTuneNote(index) {
  if (mode !== 'ringtone' || activeNote < 0) return;
  const note = tune[index];
  activeNote = index;
  const now = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = 'square';
  oscillator.frequency.value = 440 * Math.pow(2, (note.midi - 69) / 12);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(.055, now + .018);
  gain.gain.setValueAtTime(.055, now + note.ms / 1000 - .035);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + note.ms / 1000);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(now);
  oscillator.stop(now + note.ms / 1000);
  drawScreen();
  updateVisualizer();
  tuneTimer = setTimeout(() => {
    if (index + 1 < tune.length) playTuneNote(index + 1);
    else {
      activeNote = -1;
      tuneTimer = null;
      renderPanel();
      drawScreen();
    }
  }, note.ms);
}

function stopTune(shouldRender = true) {
  clearTimeout(tuneTimer);
  tuneTimer = null;
  activeNote = -1;
  if (shouldRender && mode === 'ringtone') {
    renderPanel();
    drawScreen();
  }
}

modeNav.addEventListener('click', event => {
  const button = event.target.closest('[data-mode]');
  if (button) setMode(button.dataset.mode);
});

document.querySelector('.phone').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  pressHardware(button);
  if (button.dataset.direction) {
    setDirection(button.dataset.direction);
    return;
  }
  if (button.dataset.digit) {
    if (mode === 'sms') {
      const recipientInput = document.querySelector('#recipientInput');
      if (recipientInput) {
        recipientInput.value += button.dataset.digit;
        recipientInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
    return;
  }
  const action = button.dataset.action;
  if (action === 'primary' || action === 'answer') primaryAction();
  if (action === 'previous') {
    const index = modeIndex();
    setMode(modes[(index + modes.length - 1) % modes.length].id);
  }
  if (action === 'end') {
    if (mode === 'ringtone') stopTune();
    if (mode === 'snake' && game.running) pauseGame();
    if (mode === 'sms') {
      sms.message = '';
      const input = document.querySelector('#messageInput');
      if (input) {
        input.value = '';
        input.dispatchEvent(new Event('input', { bubbles: true }));
      }
    }
  }
});

document.addEventListener('keydown', event => {
  const activeElement = document.activeElement;
  const typing = activeElement && (activeElement.tagName === 'TEXTAREA' || activeElement.tagName === 'INPUT');
  const keyMap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
  const direction = keyMap[event.key] || keyMap[event.key.toLowerCase()];
  if (direction && mode === 'snake' && !typing) {
    event.preventDefault();
    setDirection(direction);
    if (!game.started && !game.over) toggleGame();
    return;
  }
  if ((event.key === 'Enter' || event.key === ' ') && !typing && activeElement?.tagName !== 'BUTTON') {
    event.preventDefault();
    primaryAction();
  }
});

renderModeNav();
renderPanel();
drawScreen();
