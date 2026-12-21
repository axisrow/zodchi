const screen = document.querySelector('#phone-screen');
const featureButtons = [...document.querySelectorAll('.feature')];
const phoneButtons = [...document.querySelectorAll('.phone-key')];
const menuModes = ['snake', 'sms', 'ringtone'];
const state = {
  mode: 'home', menuIndex: 0, sms: '', smsSent: false, caps: true,
  tapKey: '', tapTime: 0, tapIndex: 0,
  snake: [], food: null, direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 },
  score: 0, best: Number(localStorage.getItem('nokia3310-best') || 0),
  snakeStatus: 'ready', snakeTimer: null,
  audio: null, audioTimer: null, playing: false, ringStart: 0
};
const W = 18, H = 11;
const keyLetters = { '1': '.,?!', '2': 'ABC', '3': 'DEF', '4': 'GHI', '5': 'JKL', '6': 'MNO', '7': 'PQRS', '8': 'TUV', '9': 'WXYZ' };
const melody = [
  ['E5', .32], ['D5', .32], ['F#4', .58], ['G#4', .58],
  ['C#5', .32], ['B4', .32], ['D4', .58], ['E4', .58],
  ['B4', .32], ['A4', .32], ['C#4', .58], ['E4', .58],
  ['A4', .78], [null, .25]
];
const noteFreq = { E5: 659.25, D5: 587.33, 'F#4': 369.99, 'G#4': 415.30, 'C#5': 554.37, B4: 493.88, D4: 293.66, E4: 329.63, A4: 440, 'C#4': 277.18 };
const melodyDuration = melody.reduce((sum, item) => sum + item[1], 0);

function escapeHTML(value) {
  return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}
function clockText() {
  return new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' }).format(new Date());
}
function dateText() {
  return new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'long' }).format(new Date());
}
function shell(body, left, right, className = '') {
  screen.className = 'phone-screen ' + className;
  screen.innerHTML = '<div class="lcd-status"><span class="signal" aria-label="Сеть"><i></i><i></i><i></i><i></i></span><span>' + clockText() + '</span><span class="lcd-battery" aria-label="Батарея"><b></b></span></div><div class="lcd-body ' + className + '">' + body + '</div><div class="lcd-softbar"><span>' + left + '</span><span>' + right + '</span></div>';
}
function render() {
  featureButtons.forEach(button => button.classList.toggle('active', button.dataset.mode === state.mode || (state.mode === 'menu' && button.dataset.mode === 'home')));
  if (state.mode === 'home') {
    shell('<div class="lcd-home-welcome">Ваша сеть приветствует вас</div><div class="lcd-home-logo">NOKIA</div><div class="lcd-home-time">' + clockText() + '</div><div class="lcd-home-date">' + dateText() + '</div>', 'Меню', 'Имена', 'home-body');
  } else if (state.mode === 'menu') {
    const items = ['1  Змейка', '2  Сообщения', '3  Рингтон'];
    shell('<div class="menu-title">МЕНЮ</div>' + items.map((item, index) => '<div class="menu-item ' + (index === state.menuIndex ? 'current' : '') + '"><span>' + item + '</span><span>' + (index === state.menuIndex ? '◀' : '') + '</span></div>').join(''), 'Выбрать', 'Назад', 'menu-body');
  } else if (state.mode === 'snake') {
    renderSnake();
  } else if (state.mode === 'sms') {
    renderSMS();
  } else if (state.mode === 'ringtone') {
    renderRingtone();
  }
}
function setMode(mode) {
  if (state.mode === 'snake' && mode !== 'snake') clearInterval(state.snakeTimer);
  if (state.mode === 'ringtone' && mode !== 'ringtone') stopRingtone();
  state.mode = mode;
  if (mode === 'snake') resetSnake();
  if (mode === 'sms') state.smsSent = false;
  render();
}
function resetSnake() {
  clearInterval(state.snakeTimer);
  state.snake = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
  state.direction = { x: 1, y: 0 };
  state.nextDirection = { x: 1, y: 0 };
  state.score = 0;
  state.snakeStatus = 'ready';
  placeFood();
}
function placeFood() {
  const open = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (!state.snake.some(cell => cell.x === x && cell.y === y)) open.push({ x, y });
  }
  state.food = open.length ? open[Math.floor(Math.random() * open.length)] : null;
}
function renderSnake() {
  const cells = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let cls = 'snake-cell';
    const index = state.snake.findIndex(cell => cell.x === x && cell.y === y);
    if (index >= 0) cls += index === 0 ? ' head' : ' snake';
    else if (state.food && state.food.x === x && state.food.y === y) cls += ' food';
    cells.push('<span class="' + cls + '"></span>');
  }
  const overlay = state.snakeStatus === 'ready' ? '<div class="snake-overlay"><div><strong>ЗМЕЙКА</strong><br>● Начать<br>2 4 6 8 / стрелки</div></div>' :
    state.snakeStatus === 'over' ? '<div class="snake-overlay"><div><strong>ИГРА ОКОНЧЕНА</strong><br>Счёт: ' + state.score + '<br>● Ещё раз</div></div>' :
    state.snakeStatus === 'won' ? '<div class="snake-overlay"><div><strong>ПОБЕДА!</strong><br>Счёт: ' + state.score + '<br>● Ещё раз</div></div>' :
    state.snakeStatus === 'paused' ? '<div class="snake-overlay"><div><strong>ПАУЗА</strong><br>● Продолжить</div></div>' : '';
  shell('<div class="snake-meta"><span>СЧЁТ ' + String(state.score).padStart(3, '0') + '</span><span>РЕКОРД ' + String(state.best).padStart(3, '0') + '</span></div><div class="snake-board">' + cells.join('') + '</div>' + overlay, state.snakeStatus === 'running' ? 'Пауза' : 'Играть', 'Выход', 'snake-body');
}
function startSnake() {
  if (state.snakeStatus === 'over' || state.snakeStatus === 'won') resetSnake();
  state.snakeStatus = 'running';
  clearInterval(state.snakeTimer);
  state.snakeTimer = setInterval(stepSnake, 155);
  renderSnake();
}
function pauseSnake() {
  if (state.snakeStatus !== 'running') return;
  clearInterval(state.snakeTimer);
  state.snakeStatus = 'paused';
  renderSnake();
}
function turnSnake(x, y) {
  if (state.snakeStatus === 'ready') startSnake();
  if (state.snakeStatus !== 'running') return;
  if (x === -state.direction.x && y === -state.direction.y) return;
  state.nextDirection = { x, y };
}
function stepSnake() {
  state.direction = state.nextDirection;
  const head = { x: state.snake[0].x + state.direction.x, y: state.snake[0].y + state.direction.y };
  const eating = state.food && head.x === state.food.x && head.y === state.food.y;
  const body = eating ? state.snake : state.snake.slice(0, -1);
  if (head.x < 0 || head.x >= W || head.y < 0 || head.y >= H || body.some(cell => cell.x === head.x && cell.y === head.y)) {
    clearInterval(state.snakeTimer);
    state.snakeStatus = 'over';
    renderSnake();
    return;
  }
  state.snake.unshift(head);
  if (eating) {
    state.score += 10;
    if (state.score > state.best) {
      state.best = state.score;
      localStorage.setItem('nokia3310-best', state.best);
    }
    placeFood();
    if (!state.food) {
      clearInterval(state.snakeTimer);
      state.snakeStatus = 'won';
    }
  } else state.snake.pop();
  renderSnake();
}
function renderSMS() {
  if (state.smsSent) {
    shell('<div class="sms-sent"><span class="sms-envelope">✉</span><strong>SMS готово!</strong><span>Сообщение сохранено<br>в этом браузере.</span></div>', 'Новое', 'Назад', 'sms-body');
    return;
  }
  shell('<label class="sms-heading" for="sms-input">НОВОЕ СООБЩЕНИЕ</label><textarea id="sms-input" class="sms-textarea" maxlength="140" spellcheck="false" aria-label="Текст SMS" placeholder="Напишите что-нибудь...">' + escapeHTML(state.sms) + '</textarea><div class="sms-counter">' + state.sms.length + ' / 140</div><div class="sms-hint">Кнопки: 2–9 буквы · 0 пробел · # регистр</div>', 'Готово', 'Стереть', 'sms-body');
  const input = document.querySelector('#sms-input');
  input.addEventListener('input', () => {
    state.sms = input.value.slice(0, 140);
    screen.querySelector('.sms-counter').textContent = state.sms.length + ' / 140';
    state.tapKey = '';
  });
}
function smsKey(key) {
  if (state.smsSent) return;
  const input = document.querySelector('#sms-input');
  if (!input) return;
  const now = Date.now();
  let text = '';
  if (key === '0') text = ' ';
  else if (key === '*') text = '+';
  else if (key === '#') {
    state.caps = !state.caps;
    state.tapKey = '';
    input.focus();
    return;
  } else {
    const letters = keyLetters[key];
    if (!letters) return;
    const cycling = state.tapKey === key && now - state.tapTime < 900 && input.selectionStart === input.selectionEnd && input.selectionStart > 0;
    if (cycling) {
      state.tapIndex = (state.tapIndex + 1) % letters.length;
      const position = input.selectionStart;
      input.setRangeText(state.caps ? letters[state.tapIndex] : letters[state.tapIndex].toLowerCase(), position - 1, position, 'end');
      state.sms = input.value;
      state.tapTime = now;
      screen.querySelector('.sms-counter').textContent = state.sms.length + ' / 140';
      input.focus();
      return;
    }
    state.tapIndex = 0;
    text = state.caps ? letters[0] : letters[0].toLowerCase();
    state.tapKey = key;
    state.tapTime = now;
  }
  if (state.sms.length >= 140) return;
  input.setRangeText(text, input.selectionStart, input.selectionEnd, 'end');
  state.sms = input.value;
  screen.querySelector('.sms-counter').textContent = state.sms.length + ' / 140';
  input.focus();
}
function deleteSMSChar() {
  const input = document.querySelector('#sms-input');
  if (!input) return;
  const end = input.selectionEnd;
  const start = input.selectionStart === end ? Math.max(0, end - 1) : input.selectionStart;
  input.setRangeText('', start, end, 'end');
  state.sms = input.value;
  state.tapKey = '';
  screen.querySelector('.sms-counter').textContent = state.sms.length + ' / 140';
  input.focus();
}
function completeSMS() {
  if (!state.sms.trim()) {
    document.querySelector('#sms-input')?.focus();
    return;
  }
  localStorage.setItem('nokia3310-last-sms', state.sms);
  state.smsSent = true;
  renderSMS();
}
function renderRingtone() {
  const heights = [22, 38, 63, 42, 75, 35, 57, 91, 48, 72, 39, 81, 52, 33, 69, 46, 26, 55, 36, 22];
  const bars = heights.map((height, index) => '<i class="bar" style="height:' + height + '%;--i:' + index + '"></i>').join('');
  const progress = state.playing ? Math.min(100, (performance.now() - state.ringStart) / (melodyDuration * 10)) : 0;
  shell('<div class="ringtone-name">♪ NOKIA TUNE</div><div class="ringtone-sub">Классический рингтон</div><div class="visualizer" aria-hidden="true">' + bars + '</div><div class="ringtone-progress"><span style="width:' + progress + '%"></span></div><div class="ringtone-time"><span>' + (state.playing ? 'ИГРАЕТ' : 'ГОТОВ К ВОСПРОИЗВЕДЕНИЮ') + '</span><span>' + Math.floor(melodyDuration) + ' сек</span></div>', state.playing ? 'Пауза' : 'Играть', 'Назад', 'ringtone-body' + (state.playing ? ' ringtone-playing' : ''));
}
function stopRingtone() {
  clearInterval(state.audioTimer);
  state.audioTimer = null;
  if (state.audio) {
    state.audio.close().catch(() => {});
    state.audio = null;
  }
  state.playing = false;
}
function toggleRingtone() {
  if (state.playing) {
    stopRingtone();
    renderRingtone();
    return;
  }
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  state.audio = new AudioContext();
  state.audio.resume();
  state.playing = true;
  state.ringStart = performance.now();
  let at = state.audio.currentTime + .04;
  for (const [note, duration] of melody) {
    if (note) {
      const oscillator = state.audio.createOscillator();
      const gain = state.audio.createGain();
      oscillator.type = 'square';
      oscillator.frequency.value = noteFreq[note];
      gain.gain.setValueAtTime(.0001, at);
      gain.gain.exponentialRampToValueAtTime(.055, at + .015);
      gain.gain.setValueAtTime(.055, at + duration - .04);
      gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
      oscillator.connect(gain).connect(state.audio.destination);
      oscillator.start(at);
      oscillator.stop(at + duration);
    }
    at += duration;
  }
  renderRingtone();
  state.audioTimer = setInterval(() => {
    if (performance.now() - state.ringStart >= melodyDuration * 1000) {
      stopRingtone();
      renderRingtone();
    } else {
      const bar = screen.querySelector('.ringtone-progress span');
      if (bar) bar.style.width = Math.min(100, (performance.now() - state.ringStart) / (melodyDuration * 10)) + '%';
    }
  }, 80);
}
function press(key) {
  if (key === 'end') { setMode('home'); return; }
  if (state.mode === 'home') {
    if (['soft-left', 'select', 'up', 'down'].includes(key)) setMode('menu');
    else if (key === '1') setMode('snake');
    else if (key === '2') setMode('sms');
    else if (key === '3') setMode('ringtone');
  } else if (state.mode === 'menu') {
    if (key === 'up') { state.menuIndex = (state.menuIndex + 2) % 3; render(); }
    else if (key === 'down') { state.menuIndex = (state.menuIndex + 1) % 3; render(); }
    else if (['select', 'soft-left', 'call'].includes(key)) setMode(menuModes[state.menuIndex]);
    else if (key === 'soft-right') setMode('home');
    else if (['1', '2', '3'].includes(key)) setMode(menuModes[Number(key) - 1]);
  } else if (state.mode === 'snake') {
    const directions = { up: [0, -1], down: [0, 1], '2': [0, -1], '8': [0, 1], '4': [-1, 0], '6': [1, 0] };
    if (directions[key]) turnSnake(...directions[key]);
    else if (['select', 'soft-left', 'call'].includes(key)) state.snakeStatus === 'running' ? pauseSnake() : startSnake();
    else if (key === 'soft-right') setMode('menu');
  } else if (state.mode === 'sms') {
    if (key === 'soft-right') state.smsSent ? setMode('menu') : deleteSMSChar();
    else if (['soft-left', 'select', 'call'].includes(key)) state.smsSent ? (state.sms = '', state.smsSent = false, renderSMS()) : completeSMS();
    else if (key in keyLetters || ['0', '*', '#'].includes(key)) smsKey(key);
  } else if (state.mode === 'ringtone') {
    if (['select', 'soft-left', 'call'].includes(key)) toggleRingtone();
    else if (key === 'soft-right') setMode('menu');
  }
}
featureButtons.forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
phoneButtons.forEach(button => button.addEventListener('click', () => press(button.dataset.key)));
document.querySelector('.wordmark').addEventListener('click', event => { event.preventDefault(); setMode('home'); });
document.addEventListener('keydown', event => {
  const isInput = event.target?.matches('textarea, input');
  if (isInput) {
    if (event.key === 'Escape') { event.preventDefault(); setMode('menu'); }
    return;
  }
  const map = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: '4', ArrowRight: '6', Enter: 'select', Escape: 'soft-right', Backspace: 'soft-right', ' ': 'select' };
  const key = map[event.key] || (/^[0-9*#]$/.test(event.key) ? event.key : null);
  if (key) { event.preventDefault(); press(key); }
});
setInterval(() => {
  if (state.mode === 'home') render();
  else {
    const time = screen.querySelector('.lcd-status span:nth-child(2)');
    if (time) time.textContent = clockText();
  }
}, 30000);
render();
