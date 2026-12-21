const $ = selector => document.querySelector(selector);
const body = $('#screen-body');
const leftLabel = $('#soft-left-label');
const rightLabel = $('#soft-right-label');
const detail = $('#details-dynamic');
const storage = {
  get(key, fallback) { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* Storage may be disabled. */ } }
};
const modes = ['snake', 'sms', 'ringtone'];
const state = {
  mode: 'home', menuIndex: 0,
  highScore: Number(storage.get('nokia3310-high-score', '0')) || 0,
  smsText: storage.get('nokia3310-sms-text', ''),
  smsTo: storage.get('nokia3310-sms-to', ''),
  upper: true, lastTapKey: '', lastTapTime: 0, lastTapIndex: 0,
  volume: Number(storage.get('nokia3310-volume', '0.35')),
  ringtonePlaying: false
};
const game = { cellsX: 28, cellsY: 14, snake: [], food: null, direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 }, score: 0, status: 'ready', timer: null };
const letters = { '1': '.,!?1', '2': 'АБВГ2', '3': 'ДЕЁЖЗ3', '4': 'ИЙКЛ4', '5': 'МНОП5', '6': 'РСТУ6', '7': 'ФХЦЧ7', '8': 'ШЩЪЫ8', '9': 'ЬЭЮЯ9' };
const tune = [
  ['E5', 659, .20], ['D5', 587, .20], ['F#4', 370, .34], ['G#4', 415, .34],
  ['C#5', 554, .20], ['B4', 494, .20], ['D4', 294, .34], ['E4', 330, .34],
  ['B4', 494, .20], ['A4', 440, .20], ['C#4', 277, .34], ['E4', 330, .34],
  ['A4', 440, .48]
];
let audioContext = null;
let scheduledNotes = [];
let tuneTimer = null;
let toastTimer = null;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function showToast(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2600);
}
function updateTime() {
  $('#screen-time').textContent = new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' }).format(new Date());
}
function setMode(mode) {
  if (!['home', 'menu', ...modes].includes(mode)) return;
  if (state.mode === 'snake' && mode !== 'snake') stopGame();
  if (state.mode === 'ringtone' && mode !== 'ringtone') stopRingtone();
  state.mode = mode;
  if (mode === 'snake') resetGame();
  if (mode === 'menu') state.menuIndex = 0;
  document.querySelectorAll('.mode-button').forEach(button => button.classList.toggle('active', button.dataset.mode === mode));
  render();
}
function render() { renderScreen(); renderDetails(); }
function renderScreen() {
  const mode = state.mode;
  if (mode === 'home') {
    body.innerHTML = '<div class="home-view"><div class="home-title">NOKIA</div><div class="home-rule"></div><div class="home-sub">CONNECTING PEOPLE</div><div class="home-snake" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>';
    leftLabel.textContent = 'Меню'; rightLabel.textContent = 'Выход';
  } else if (mode === 'menu') {
    body.innerHTML = '<div class="menu-view"><div class="menu-title">МЕНЮ / ВЫБЕРИТЕ</div>' +
      ['Змейка', 'Сообщения', 'Рингтон'].map((name, index) => '<div class="menu-item ' + (index === state.menuIndex ? 'selected' : '') + '"><span>0' + (index + 1) + '</span>' + name + '</div>').join('') +
      '<div class="menu-tip">▲ ▼ ВЫБОР · OK ОТКРЫТЬ</div></div>';
    leftLabel.textContent = 'Выбрать'; rightLabel.textContent = 'Назад';
  } else if (mode === 'snake') {
    body.innerHTML = '<div class="game-view"><div class="game-meta"><span>ЗМЕЙКА</span><span>ОЧКИ: <b id="game-score">' + game.score + '</b></span></div><div class="snake-area"><canvas id="snake-canvas" width="224" height="112" aria-label="Игровое поле Змейки"></canvas><div class="game-overlay" id="game-overlay"></div></div></div>';
    leftLabel.textContent = game.status === 'playing' ? 'Пауза' : 'Играть'; rightLabel.textContent = 'Назад';
    drawGame(); updateGameOverlay();
  } else if (mode === 'sms') {
    const text = escapeHtml(state.smsText);
    body.innerHTML = '<div class="sms-view"><div class="sms-to"><span>КОМУ:</span><span>' + escapeHtml(state.smsTo || 'НОВЫЙ НОМЕР') + '</span></div><div class="sms-message">' +
      (text || '<span class="sms-placeholder">Введите сообщение...</span>') + '<span class="sms-cursor"></span></div><div class="sms-count">' + state.smsText.length + '/160 · ' + (state.upper ? 'АБВ' : 'абв') + '</div></div>';
    leftLabel.textContent = 'Сохранить'; rightLabel.textContent = 'Назад';
    const box = $('.sms-message'); box.scrollTop = box.scrollHeight;
  } else if (mode === 'ringtone') {
    body.innerHTML = '<div class="ring-view"><div class="ring-heading"><span>NOKIA TUNE</span><span id="ring-note">♪</span></div><div class="ring-bars">' +
      tune.map((note, i) => '<span class="ring-bar" data-note-index="' + i + '" style="height:' + (25 + ((note[1] - 277) / 382) * 70) + '%"></span>').join('') +
      '</div><div class="ring-wave"><span>GRANDE VALSE</span><span>1994</span></div><div class="ring-play">' + (state.ringtonePlaying ? '▶ ИГРАЕТ' : '▶ НАЖМИТЕ OK') + '</div></div>';
    leftLabel.textContent = state.ringtonePlaying ? 'Стоп' : 'Играть'; rightLabel.textContent = 'Назад';
  }
}
function renderDetails() {
  const info = {
    home: ['00 — ГЛАВНАЯ', '✳', 'Ваш 3310', 'Телефон ждёт. Нажмите «Меню» или выберите режим слева.'],
    menu: ['00 — МЕНЮ', '☷', 'Выберите режим', 'Перемещайтесь стрелками и нажмите OK, чтобы открыть приложение.'],
    snake: ['01 — ИГРА', '▦', 'Змейка', 'Собирайте точки и не дайте змейке врезаться в себя. Ещё один раунд всегда кажется хорошей идеей.'],
    sms: ['02 — СООБЩЕНИЯ', '✉', 'Ваше SMS', 'Наберите сообщение кнопками телефона или на клавиатуре. Черновик останется в этом браузере.'],
    ringtone: ['03 — ЗВУК', '♫', 'Nokia Tune', 'Та самая мелодия в новом исполнении. Включите звук и посмотрите, как оживают ноты.']
  }[state.mode];
  $('#details-index').textContent = info[0];
  $('#details-icon').textContent = info[1];
  $('#details-title').textContent = info[2];
  $('#details-description').textContent = info[3];
  if (state.mode === 'snake') {
    detail.innerHTML = '<div class="stat-row"><div class="stat"><strong id="detail-score">' + game.score + '</strong><small>СЧЁТ</small></div><div class="stat"><strong>' + state.highScore + '</strong><small>РЕКОРД</small></div></div><div class="hint">Стрелки — движение<br>OK или пробел — старт / пауза</div>';
  } else if (state.mode === 'sms') {
    detail.innerHTML = '<div class="sms-fields"><label for="sms-recipient">НОМЕР ПОЛУЧАТЕЛЯ</label><input id="sms-recipient" type="tel" inputmode="tel" placeholder="+7 999 123-45-67" value="' + escapeHtml(state.smsTo) + '" maxlength="24"><label for="sms-editor">СООБЩЕНИЕ</label><textarea id="sms-editor" maxlength="160" placeholder="Привет! Как дела?">' + escapeHtml(state.smsText) + '</textarea><button type="button" class="detail-button" id="save-sms">СОХРАНИТЬ ЧЕРНОВИК ↗</button></div><div class="sms-help">Кнопки 2–9: повторные нажатия выбирают букву · * регистр · # удалить.</div>';
    $('#sms-recipient').addEventListener('input', event => { state.smsTo = event.target.value; persistSms(); renderScreen(); });
    $('#sms-editor').addEventListener('input', event => { state.smsText = event.target.value; clearMultiTap(); persistSms(); renderScreen(); });
    $('#save-sms').addEventListener('click', saveSms);
  } else if (state.mode === 'ringtone') {
    detail.innerHTML = '<button type="button" class="detail-button" id="play-ringtone">' + (state.ringtonePlaying ? '■ ОСТАНОВИТЬ' : '▶ СЛУШАТЬ РИНГТОН') + '</button><div class="volume-row"><label for="volume">ГРОМКОСТЬ</label><input id="volume" type="range" min="0" max="1" step="0.01" value="' + state.volume + '"></div><div class="hint">OK или пробел — воспроизвести / остановить</div>';
    $('#play-ringtone').addEventListener('click', toggleRingtone);
    $('#volume').addEventListener('input', event => { state.volume = Number(event.target.value); storage.set('nokia3310-volume', String(state.volume)); });
  } else detail.innerHTML = '<div class="hint">Нажмите левую кнопку телефона или OK.</div>';
}
function stopGame() { clearInterval(game.timer); game.timer = null; }
function resetGame() {
  stopGame();
  game.snake = [{ x: 5, y: 7 }, { x: 4, y: 7 }, { x: 3, y: 7 }];
  game.direction = { x: 1, y: 0 }; game.nextDirection = { x: 1, y: 0 };
  game.food = { x: 13, y: 7 }; game.score = 0; game.status = 'ready';
}
function startGame() {
  if (game.status === 'over') resetGame();
  if (game.status === 'playing') return;
  game.status = 'playing'; stopGame();
  game.timer = setInterval(tickGame, 145);
  renderScreen(); renderDetails();
}
function toggleGame() {
  if (game.status === 'playing') { stopGame(); game.status = 'paused'; renderScreen(); }
  else startGame();
}
function placeFood() {
  const free = [];
  for (let y = 0; y < game.cellsY; y++) for (let x = 0; x < game.cellsX; x++)
    if (!game.snake.some(part => part.x === x && part.y === y)) free.push({ x, y });
  game.food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
}
function tickGame() {
  game.direction = game.nextDirection;
  const head = { x: game.snake[0].x + game.direction.x, y: game.snake[0].y + game.direction.y };
  const eating = game.food && head.x === game.food.x && head.y === game.food.y;
  const bodyParts = eating ? game.snake : game.snake.slice(0, -1);
  if (head.x < 0 || head.x >= game.cellsX || head.y < 0 || head.y >= game.cellsY || bodyParts.some(part => part.x === head.x && part.y === head.y)) {
    stopGame(); game.status = 'over'; updateGameOverlay(); leftLabel.textContent = 'Заново'; showToast('Игра окончена · ' + game.score + ' очков'); return;
  }
  game.snake.unshift(head);
  if (eating) {
    game.score += 10;
    $('#game-score').textContent = game.score;
    const score = $('#detail-score'); if (score) score.textContent = game.score;
    if (game.score > state.highScore) { state.highScore = game.score; storage.set('nokia3310-high-score', String(state.highScore)); renderDetails(); }
    placeFood();
    if (!game.food) { stopGame(); game.status = 'over'; updateGameOverlay(); return; }
  } else game.snake.pop();
  drawGame();
}
function drawGame() {
  const canvas = $('#snake-canvas'); if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#bfd0a7'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#a8bd98';
  for (let y = 0; y < game.cellsY; y++) for (let x = 0; x < game.cellsX; x++) if ((x + y) % 2 === 0) ctx.fillRect(x * 8, y * 8, 8, 8);
  if (game.food) { ctx.fillStyle = '#253b2d'; ctx.fillRect(game.food.x * 8 + 1, game.food.y * 8 + 1, 6, 6); ctx.fillStyle = '#c9d8b5'; ctx.fillRect(game.food.x * 8 + 3, game.food.y * 8 + 3, 2, 2); }
  game.snake.forEach((part, index) => {
    ctx.fillStyle = '#273d2e'; ctx.fillRect(part.x * 8, part.y * 8, 8, 8);
    ctx.fillStyle = '#60765d'; ctx.fillRect(part.x * 8 + 1, part.y * 8 + 1, 6, 6);
    if (index === 0) { ctx.fillStyle = '#243b2c'; ctx.fillRect(part.x * 8 + 5, part.y * 8 + 2, 2, 2); }
  });
}
function updateGameOverlay() {
  const overlay = $('#game-overlay'); if (!overlay) return;
  overlay.classList.toggle('hidden', game.status === 'playing');
  if (game.status === 'ready') overlay.innerHTML = 'ЗМЕЙКА<small>НАЖМИТЕ OK ИЛИ ПРОБЕЛ</small>';
  else if (game.status === 'paused') overlay.innerHTML = 'ПАУЗА<small>OK — ПРОДОЛЖИТЬ</small>';
  else if (game.status === 'over') overlay.innerHTML = 'ИГРА ОКОНЧЕНА<small>' + game.score + ' ОЧКОВ · OK — ЗАНОВО</small>';
}
function turnSnake(key) {
  const direction = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[key];
  if (!direction || (direction.x === -game.direction.x && direction.y === -game.direction.y)) return;
  game.nextDirection = direction;
  if (game.status === 'ready') startGame();
}
function clearMultiTap() { state.lastTapKey = ''; state.lastTapTime = 0; state.lastTapIndex = 0; }
function persistSms() { storage.set('nokia3310-sms-text', state.smsText); storage.set('nokia3310-sms-to', state.smsTo); }
function syncSms() { persistSms(); renderScreen(); const editor = $('#sms-editor'); if (editor) editor.value = state.smsText; }
function tapSms(key) {
  if (key === 'star') { state.upper = !state.upper; clearMultiTap(); renderScreen(); return; }
  if (key === 'hash') { state.smsText = state.smsText.slice(0, -1); clearMultiTap(); syncSms(); return; }
  if (key === '0') { clearMultiTap(); if (state.smsText.length < 160) { state.smsText += ' '; syncSms(); } return; }
  const group = letters[key]; if (!group) return;
  const now = Date.now();
  const repeat = state.lastTapKey === key && now - state.lastTapTime < 850 && state.smsText.length > 0;
  const nextIndex = repeat ? (state.lastTapIndex + 1) % group.length : 0;
  const raw = group[nextIndex];
  if (state.smsText.length < 160 || repeat) {
    state.smsText = (repeat ? state.smsText.slice(0, -1) : state.smsText) + (state.upper ? raw : raw.toLowerCase());
    syncSms();
  }
  state.lastTapKey = key; state.lastTapTime = now; state.lastTapIndex = nextIndex;
}
function saveSms() { persistSms(); clearMultiTap(); showToast('SMS сохранено в черновиках'); }
function stopRingtone() {
  clearTimeout(tuneTimer); tuneTimer = null;
  scheduledNotes.forEach(note => { try { note.stop(); } catch { /* Already stopped. */ } });
  scheduledNotes = [];
  state.ringtonePlaying = false;
  if (state.mode === 'ringtone') { renderScreen(); renderDetails(); }
}
function toggleRingtone() {
  if (state.ringtonePlaying) { stopRingtone(); return; }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) { showToast('В этом браузере нет поддержки звука'); return; }
  try {
    if (!audioContext) audioContext = new AudioContextClass();
    audioContext.resume();
    state.ringtonePlaying = true; renderScreen(); renderDetails();
    let time = audioContext.currentTime + .06;
    const start = time;
    tune.forEach(([label, frequency, duration]) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'square'; oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(Math.max(0.0001, state.volume * .085), time + .01);
      gain.gain.setValueAtTime(Math.max(0.0001, state.volume * .085), time + duration * .7);
      gain.gain.exponentialRampToValueAtTime(0.0001, time + duration * .92);
      oscillator.connect(gain); gain.connect(audioContext.destination);
      oscillator.start(time); oscillator.stop(time + duration);
      scheduledNotes.push(oscillator);
      time += duration;
    });
    const animate = () => {
      if (!state.ringtonePlaying) return;
      const elapsed = audioContext.currentTime - start;
      let total = 0, current = -1;
      for (let i = 0; i < tune.length; i++) { total += tune[i][2]; if (elapsed < total) { current = i; break; } }
      document.querySelectorAll('.ring-bar').forEach((bar, i) => bar.classList.toggle('active', i === current));
      const note = $('#ring-note'); if (note) note.textContent = current >= 0 ? tune[current][0] : '♪';
      if (current >= 0) requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
    tuneTimer = setTimeout(stopRingtone, (time - start + .15) * 1000);
  } catch { state.ringtonePlaying = false; showToast('Не удалось включить звук'); render(); }
}
function handleKey(key) {
  const mode = state.mode;
  if (key === 'end') { setMode('home'); return; }
  if (key === 'softright') { if (mode === 'menu') setMode('home'); else if (mode !== 'home') setMode('menu'); return; }
  if (mode === 'home') { if (['softleft', 'ok', 'call'].includes(key)) setMode('menu'); return; }
  if (mode === 'menu') {
    if (key === 'up' || key === 'left') { state.menuIndex = (state.menuIndex + 2) % 3; renderScreen(); }
    else if (key === 'down' || key === 'right') { state.menuIndex = (state.menuIndex + 1) % 3; renderScreen(); }
    else if (['ok', 'softleft', 'call'].includes(key)) setMode(modes[state.menuIndex]);
    else if (['1', '2', '3'].includes(key)) setMode(modes[Number(key) - 1]);
    return;
  }
  if (mode === 'snake') { if (['up', 'down', 'left', 'right'].includes(key)) turnSnake(key); else if (['ok', 'softleft', 'call'].includes(key)) toggleGame(); return; }
  if (mode === 'sms') { if (['softleft', 'call', 'ok'].includes(key)) saveSms(); else tapSms(key); return; }
  if (mode === 'ringtone' && ['ok', 'softleft', 'call'].includes(key)) toggleRingtone();
}
document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => {
  button.classList.add('pressed'); setTimeout(() => button.classList.remove('pressed'), 120);
  handleKey(button.dataset.key);
}));
document.querySelectorAll('.mode-button').forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
$('.site-brand').addEventListener('click', event => { event.preventDefault(); setMode('home'); });
document.addEventListener('keydown', event => {
  const target = event.target;
  if (target instanceof HTMLElement && (target.matches('input, textarea') || target.isContentEditable)) return;
  const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', Escape: 'softright', Backspace: 'hash', '*': 'star', '#': 'hash' };
  let key = map[event.key];
  if (event.code === 'Space') key = state.mode === 'sms' ? '0' : 'ok';
  if (/^[0-9]$/.test(event.key)) key = event.key;
  if (key) { event.preventDefault(); handleKey(key); return; }
  if (state.mode === 'sms' && event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault(); clearMultiTap();
    if (state.smsText.length < 160) { state.smsText += event.key; syncSms(); }
  }
});
updateTime(); setInterval(updateTime, 30000); resetGame(); setMode('home');
