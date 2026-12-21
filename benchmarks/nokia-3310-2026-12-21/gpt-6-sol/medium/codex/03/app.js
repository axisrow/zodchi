const content = document.getElementById('screen-content');
const leftLabel = document.getElementById('soft-left');
const rightLabel = document.getElementById('soft-right');
const note = document.getElementById('context-note');
const toast = document.getElementById('toast');
const features = [...document.querySelectorAll('.feature')];
const views = ['snake', 'sms', 'ringtone'];
const captions = { home: 'Три повода<br>нажать «Меню».', menu: 'Выбери свою<br>ностальгию.', snake: 'Собирай точки.<br>Не кусай хвост.', sms: '160 символов.<br>Целая история.', ringtone: 'Мелодия, которую<br>узнают все.' };
let view = 'snake';
let menuIndex = 0;
let smsText = '';
let smsLatin = false;
let lastTap = { key: '', time: 0, index: 0 };
let toastTimer;
let audioContext, ringTimer, ringPulse;
let ringPlaying = false, ringStep = 0;
const tapGroups = { 1: '.,?!', 2: 'АБВГ', 3: 'ДЕЁЖЗ', 4: 'ИЙКЛ', 5: 'МНОП', 6: 'РСТУ', 7: 'ФХЦЧ', 8: 'ШЩЪЫ', 9: 'ЬЭЮЯ' };
const latinGroups = { 1: '.,?!', 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' };
const game = { cols: 24, rows: 11, snake: [], food: null, direction: { x: 1, y: 0 }, next: { x: 1, y: 0 }, score: 0, best: 0, running: false, over: false, timer: null };
try { game.best = Number(localStorage.getItem('nokia-snake-best') || 0); } catch (_) { /* private browsing */ }

function showToast(message) {
  toast.textContent = message; toast.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}
function render() {
  features.forEach(button => button.classList.toggle('active', button.dataset.open === view));
  note.innerHTML = captions[view];
  rightLabel.textContent = view === 'home' ? 'МЕНЮ' : 'НАЗАД';
  if (view === 'home') {
    leftLabel.textContent = 'МЕНЮ';
    content.innerHTML = `<div class="lcd-home"><div class="lcd-home-title">NOKIA</div><svg class="lcd-snake-icon" viewBox="0 0 104 60" aria-hidden="true"><path fill="#30472c" d="M4 35h8v8H4zm8 0h8v8h-8zm8 0h8v8h-8zm8-8h8v8h-8zm0-8h8v8h-8zm8 0h8v8h-8zm8 0h8v8h-8zm8 8h8v8h-8zm8 0h8v8h-8zm8 0h8v8h-8zm8-8h8v8h-8zm8 0h8v8h-8zM15 5h8v8h-8zm65 42h8v8h-8z"/></svg><div class="lcd-home-sub">НАЖМИ «МЕНЮ»</div></div>`;
  } else if (view === 'menu') {
    leftLabel.textContent = 'ВЫБРАТЬ';
    content.innerHTML = `<div class="lcd-menu"><div class="lcd-heading">МЕНЮ</div>${['Змейка', 'Сообщения', 'Рингтон'].map((name, i) => `<div class="menu-item ${menuIndex === i ? 'selected' : ''}"><span>${i + 1}.</span><span>${name}</span></div>`).join('')}</div>`;
  } else if (view === 'snake') {
    leftLabel.textContent = game.running ? 'ПАУЗА' : game.over ? 'ЗАНОВО' : 'ИГРАТЬ';
    content.innerHTML = `<div class="lcd-game"><div class="game-meta"><span>СЧЁТ ${String(game.score).padStart(3, '0')}</span><span>РЕКОРД ${String(game.best).padStart(3, '0')}</span></div><div class="game-board-wrap"><canvas class="game-board" id="game-board" width="240" height="110" aria-label="Поле игры Змейка"></canvas>${game.running ? '' : `<div class="game-overlay"><strong>${game.over ? 'ИГРА ОКОНЧЕНА' : 'ЗМЕЙКА'}</strong><small>${game.over ? 'НАЖМИ OK, ЧТОБЫ СЫГРАТЬ ЕЩЁ' : 'НАЖМИ OK, ЧТОБЫ НАЧАТЬ'}</small></div>`}</div></div>`;
    drawGame();
  } else if (view === 'sms') {
    leftLabel.textContent = 'ОТПРАВИТЬ';
    content.innerHTML = `<div class="lcd-sms"><div class="sms-head">КОМУ: ДРУГУ ✉</div><textarea class="sms-text" id="sms-text" maxlength="160" placeholder="Напиши сообщение..." aria-label="Текст SMS"></textarea><div class="sms-foot"><span id="sms-mode">${smsLatin ? 'ABC' : 'АБВ'}</span><span id="sms-count">${smsText.length}/160</span></div></div>`;
    const field = document.getElementById('sms-text'); field.value = smsText;
    field.addEventListener('input', () => { smsText = field.value; updateSmsCount(); });
  } else {
    leftLabel.textContent = ringPlaying ? 'ПАУЗА' : 'ИГРАТЬ';
    content.innerHTML = `<div class="lcd-ringtone"><div class="lcd-heading">МЕЛОДИИ</div><div class="ring-name">Nokia Tune ♪</div><div class="ring-sub">КЛАССИЧЕСКИЙ РИНГТОН</div><div class="visualizer" id="visualizer">${Array.from({ length: 19 }, (_, i) => `<span style="height:${6 + i * 13 % 25}px"></span>`).join('')}</div><div class="ring-control"><span>01 / 01</span><b>${ringPlaying ? 'Ⅱ' : '▶'}</b><span>${ringPlaying ? 'ИГРАЕТ' : 'ГОТОВО'}</span></div></div>`;
  }
}
function navigate(next) {
  if (view === 'snake') stopGame();
  if (view === 'ringtone') stopRingtone();
  view = next; render();
}
function back() { if (view === 'home') navigate('menu'); else navigate(view === 'menu' ? 'home' : 'menu'); }
function updateSmsCount() { const counter = document.getElementById('sms-count'); if (counter) counter.textContent = `${smsText.length}/160`; }

function placeFood() {
  const free = [];
  for (let y = 0; y < game.rows; y++) for (let x = 0; x < game.cols; x++) if (!game.snake.some(cell => cell.x === x && cell.y === y)) free.push({ x, y });
  game.food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
}
function resetGame() {
  game.snake = [{ x: 6, y: 5 }, { x: 5, y: 5 }, { x: 4, y: 5 }];
  game.direction = { x: 1, y: 0 }; game.next = { x: 1, y: 0 };
  game.score = 0; game.over = false; placeFood();
}
function stopGame() { game.running = false; clearInterval(game.timer); }
function toggleGame() {
  if (game.running) stopGame();
  else { if (game.over) resetGame(); game.running = true; game.timer = setInterval(tickGame, 145); }
  render();
}
function turnGame(x, y) {
  if (!game.running || (x === -game.direction.x && y === -game.direction.y)) return;
  game.next = { x, y };
}
function tickGame() {
  game.direction = game.next;
  const head = { x: game.snake[0].x + game.direction.x, y: game.snake[0].y + game.direction.y };
  const eating = game.food && head.x === game.food.x && head.y === game.food.y;
  const body = eating ? game.snake : game.snake.slice(0, -1);
  if (head.x < 0 || head.x >= game.cols || head.y < 0 || head.y >= game.rows || body.some(cell => cell.x === head.x && cell.y === head.y)) { stopGame(); game.over = true; render(); return; }
  game.snake.unshift(head);
  if (eating) {
    game.score += 10;
    if (game.score > game.best) { game.best = game.score; try { localStorage.setItem('nokia-snake-best', game.best); } catch (_) {} }
    placeFood();
    if (!game.food) { stopGame(); game.over = true; showToast('Поле пройдено!'); }
    render();
  } else { game.snake.pop(); drawGame(); }
}
function drawGame() {
  const canvas = document.getElementById('game-board'); if (!canvas) return;
  const ctx = canvas.getContext('2d'); ctx.fillStyle = '#a9b887'; ctx.fillRect(0, 0, 240, 110);
  ctx.fillStyle = '#30472c'; game.snake.forEach(cell => ctx.fillRect(cell.x * 10 + 1, cell.y * 10 + 1, 8, 8));
  if (game.food) { const x = game.food.x * 10, y = game.food.y * 10; ctx.fillRect(x + 3, y + 1, 4, 8); ctx.fillRect(x + 1, y + 3, 8, 4); }
}
function tapSms(key) {
  const field = document.getElementById('sms-text'); if (!field) return;
  if (key === 'hash') { smsLatin = !smsLatin; document.getElementById('sms-mode').textContent = smsLatin ? 'ABC' : 'АБВ'; return; }
  if (key === '0' || key === 'star') { smsText = (smsText + (key === '0' ? ' ' : '.')).slice(0, 160); lastTap.key = ''; }
  else {
    const group = (smsLatin ? latinGroups : tapGroups)[key]; if (!group) return;
    const now = Date.now();
    if (lastTap.key === key && now - lastTap.time < 900 && smsText.length) { lastTap.index = (lastTap.index + 1) % group.length; smsText = smsText.slice(0, -1) + group[lastTap.index]; }
    else { lastTap.index = 0; smsText = (smsText + group[0]).slice(0, 160); }
    lastTap.key = key; lastTap.time = now;
  }
  field.value = smsText; field.focus(); field.setSelectionRange(smsText.length, smsText.length); updateSmsCount();
}
function sendSms() {
  if (!smsText.trim()) { showToast('Сначала напиши сообщение'); return; }
  try { const saved = JSON.parse(localStorage.getItem('nokia-sms') || '[]'); saved.unshift({ text: smsText, date: new Date().toISOString() }); localStorage.setItem('nokia-sms', JSON.stringify(saved.slice(0, 20))); } catch (_) {}
  smsText = ''; lastTap.key = ''; showToast('SMS отправлено ✓'); render();
}

const melody = [[659,.24],[587,.24],[370,.48],[415,.48],[554,.24],[494,.24],[294,.48],[330,.48],[494,.24],[440,.24],[277,.48],[330,.48],[440,.72],[0,.24]];
function playTone(frequency, duration) {
  if (!frequency || !audioContext) return;
  const oscillator = audioContext.createOscillator(), gain = audioContext.createGain();
  oscillator.type = 'square'; oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(.0001, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(.045, audioContext.currentTime + .015);
  gain.gain.exponentialRampToValueAtTime(.0001, audioContext.currentTime + duration * .85);
  oscillator.connect(gain); gain.connect(audioContext.destination);
  oscillator.start(); oscillator.stop(audioContext.currentTime + duration);
}
function animateVisualizer() { document.querySelectorAll('#visualizer span').forEach((bar, i) => { bar.style.height = `${5 + Math.floor(Math.abs(Math.sin(ringStep * .83 + i * .72)) * 52)}px`; }); }
function scheduleNote() { if (!ringPlaying) return; const [frequency, duration] = melody[ringStep % melody.length]; playTone(frequency, duration); ringStep++; ringTimer = setTimeout(scheduleNote, duration * 1000); }
function stopRingtone() { ringPlaying = false; clearTimeout(ringTimer); clearInterval(ringPulse); }
function toggleRingtone() {
  if (ringPlaying) stopRingtone();
  else { try { audioContext ||= new (window.AudioContext || window.webkitAudioContext)(); audioContext.resume(); } catch (_) { showToast('Аудио недоступно'); return; } ringPlaying = true; ringStep = 0; scheduleNote(); ringPulse = setInterval(animateVisualizer, 130); }
  render();
}
function handleKey(key) {
  const directions = { up: [0,-1], down: [0,1], navleft: [-1,0], navright: [1,0], 2: [0,-1], 8: [0,1], 4: [-1,0], 6: [1,0] };
  if (key === 'end') { navigate('home'); return; }
  if (key === 'right') { back(); return; }
  if (key === 'call') { navigate('sms'); return; }
  if (view === 'home') {
    if (key === 'left' || key === 'select') navigate('menu');
    else if (['1','2','3'].includes(key)) navigate(views[Number(key) - 1]);
  } else if (view === 'menu') {
    if (key === 'up' || key === 'navleft') { menuIndex = (menuIndex + 2) % 3; render(); }
    else if (key === 'down' || key === 'navright') { menuIndex = (menuIndex + 1) % 3; render(); }
    else if (key === 'left' || key === 'select') navigate(views[menuIndex]);
    else if (['1','2','3'].includes(key)) navigate(views[Number(key) - 1]);
  } else if (view === 'snake') {
    if (key in directions) turnGame(...directions[key]);
    else if (key === 'left' || key === 'select') toggleGame();
  } else if (view === 'sms') {
    if (key === 'left' || key === 'select') sendSms();
    else if (key === 'navleft') { smsText = smsText.slice(0, -1); document.getElementById('sms-text').value = smsText; updateSmsCount(); }
    else if (/^[0-9]$/.test(key) || key === 'star' || key === 'hash') tapSms(key);
  } else if (view === 'ringtone' && (key === 'left' || key === 'select')) toggleRingtone();
}
document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => { button.classList.add('pressed'); setTimeout(() => button.classList.remove('pressed'), 120); handleKey(button.dataset.key); }));
features.forEach(button => button.addEventListener('click', () => navigate(button.dataset.open)));
document.addEventListener('keydown', event => {
  if (event.target instanceof HTMLTextAreaElement) {
    if (event.key === 'Escape') { event.preventDefault(); event.target.blur(); back(); }
    if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); sendSms(); }
    return;
  }
  const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'navleft', ArrowRight: 'navright', Enter: 'select', Escape: 'right', Backspace: view === 'sms' ? 'navleft' : 'right', ' ': 'select', '*': 'star', '#': 'hash' };
  const key = map[event.key] || (/^[0-9]$/.test(event.key) ? event.key : null);
  if (key) { event.preventDefault(); handleKey(key); }
  else if (view === 'sms' && event.key.length === 1 && !event.ctrlKey && !event.metaKey) { const field = document.getElementById('sms-text'); smsText = (smsText + event.key).slice(0, 160); field.value = smsText; updateSmsCount(); field.focus(); }
});
document.getElementById('screen-time').textContent = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
resetGame(); render();
