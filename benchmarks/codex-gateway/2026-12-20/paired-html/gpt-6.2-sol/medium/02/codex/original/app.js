'use strict';

const screen = document.querySelector('#screen');
const ctx = screen.getContext('2d');
const panel = document.querySelector('#panel');
const tabs = [...document.querySelectorAll('.mode')];
const keypad = document.querySelector('.keypad');
const ink = '#293f25';
const softInk = '#698449';
const keyLabels = ['.,?!', 'АБВГ', 'ДЕЁЖЗ', 'ИЙКЛ', 'МНОП', 'РСТУ', 'ФХЦЧ', 'ШЩЪЫ', 'ЬЭЮЯ', '', '+', 'Аа'];
const digitKeys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];

digitKeys.forEach((key, index) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'phone-key';
  button.dataset.key = key;
  button.setAttribute('aria-label', [key, keyLabels[index]].filter(Boolean).join(' '));
  button.innerHTML = '<span class="digit"></span><span class="letters"></span>';
  button.children[0].textContent = key;
  button.children[1].textContent = keyLabels[index];
  keypad.append(button);
});

let mode = 'snake';
let best = 0;
try { best = Math.max(0, Number(localStorage.getItem('retro-lab-snake-best')) || 0); } catch {}
const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const numericDirections = { '2': 'up', '4': 'left', '6': 'right', '8': 'down' };
const cols = 23;
const rows = 11;
let snake, food, direction, nextDirection, gameState, score, gameTimer;

function resetGame() {
  clearInterval(gameTimer);
  snake = [[9, 6], [8, 6], [7, 6], [6, 6], [5, 6], [5, 7], [5, 8], [4, 8], [3, 8]];
  food = [16, 3];
  direction = nextDirection = directions.right;
  score = 0;
  gameState = 'ready';
}

function gameAction() {
  if (gameState === 'running') {
    pauseGame();
  } else {
    if (gameState === 'lost' || gameState === 'won') resetGame();
    gameState = 'running';
    gameTimer = setInterval(tick, 155);
  }
  updateGame();
}

function pauseGame() {
  if (gameState !== 'running') return;
  clearInterval(gameTimer);
  gameState = 'paused';
}

function steer(key) {
  const turn = directions[key];
  if (gameState === 'running' && (turn[0] !== -direction[0] || turn[1] !== -direction[1])) {
    nextDirection = turn;
  }
}

function tick() {
  direction = nextDirection;
  const [x, y] = snake[0];
  const head = [x + direction[0], y + direction[1]];
  const matchesHead = ([a, b]) => a === head[0] && b === head[1];
  const eating = matchesHead(food);
  const body = eating ? snake : snake.slice(0, -1);

  if (head[0] < 0 || head[0] >= cols || head[1] < 0 || head[1] >= rows || body.some(matchesHead)) {
    finishGame('lost');
    return;
  }
  snake.unshift(head);
  if (eating) {
    score += 10;
    if (score > best) {
      best = score;
      try { localStorage.setItem('retro-lab-snake-best', String(best)); } catch {}
    }
    const empty = [];
    for (let b = 0; b < rows; b++) {
      for (let a = 0; a < cols; a++) {
        if (!snake.some(([sx, sy]) => sx === a && sy === b)) empty.push([a, b]);
      }
    }
    if (!empty.length) {
      finishGame('won');
      return;
    }
    food = empty[Math.floor(Math.random() * empty.length)];
  } else {
    snake.pop();
  }
  updateGame();
}

function finishGame(state) {
  clearInterval(gameTimer);
  gameState = state;
  updateGame();
}

function pixelText(text, x, y, size = 8, align = 'left', color = ink) {
  ctx.fillStyle = color;
  ctx.font = 'bold ' + size + 'px monospace';
  ctx.textAlign = align;
  ctx.textBaseline = 'top';
  ctx.fillText(text, x, y);
}

function line(y) {
  ctx.fillStyle = softInk;
  ctx.fillRect(4, y, 136, 1);
}

function drawScreen() {
  ctx.clearRect(0, 0, 144, 96);
  ctx.fillStyle = ink;
  for (let bar = 0; bar < 4; bar++) ctx.fillRect(5 + bar * 3, 10 - (bar + 1) * 2, 2, (bar + 1) * 2);
  ctx.fillRect(125, 3, 13, 7);
  ctx.fillRect(138, 5, 2, 3);
  ctx.clearRect(126, 4, 11, 5);
  ctx.fillRect(127, 5, 8, 3);
  pixelText({snake: 'ЗМЕЙКА', sms: 'НОВОЕ SMS', tone: 'РИНГТОН'}[mode], 72, 2, 9, 'center');
  line(14);

  if (mode === 'snake') drawGame();
  if (mode === 'sms') drawSms();
  if (mode === 'tone') drawTone();

  line(81);
  const labels = {
    snake: ['C', gameState === 'running' ? 'ПАУЗА' : 'СТАРТ', String(score).padStart(3, '0')],
    sms: ['УДАЛ.', 'ГОТОВО', String(draft.length)],
    tone: ['C', playing ? 'СТОП' : 'ПУСК', '♪']
  }[mode];
  pixelText(labels[0], 5, 85);
  pixelText(labels[1], 72, 85, 8, 'center');
  pixelText(labels[2], 139, 85, 8, 'right');
}

function drawGame() {
  ctx.fillStyle = '#688247';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) ctx.fillRect(5 + x * 6, 17 + y * 6 - Math.floor(y / 5), 1, 1);
  }
  const position = ([x, y]) => [4 + 6 * x, 16 + 6 * y - Math.floor(y / 5)];
  ctx.fillStyle = ink;
  if (gameState !== 'won') {
    const [fx, fy] = position(food);
    ctx.fillRect(fx + 2, fy, 1, 5);
    ctx.fillRect(fx, fy + 2, 5, 1);
  }
  snake.forEach((segment, index) => {
    const [x, y] = position(segment);
    ctx.fillRect(x, y, 6, 6);
    if (index === 0) ctx.clearRect(x + 3 + direction[0], y + 2 + direction[1], 1, 1);
  });
  const overlay = { paused: 'ПАУЗА', lost: 'ИГРА ОКОНЧЕНА', won: 'ПОБЕДА' }[gameState];
  if (overlay) {
    ctx.fillStyle = ink;
    ctx.fillRect(28, 38, 88, 20);
    pixelText(overlay, 72, 43, 9, 'center', '#c4db8b');
  }
}

function updateGame() {
  if (mode !== 'snake') return;
  const labels = { ready: 'Начать игру', running: 'Пауза', paused: 'Продолжить', lost: 'Играть снова', won: 'Играть снова' };
  const button = panel.querySelector('[data-action="game"]');
  button.innerHTML = '<span class="play-icon" aria-hidden="true">' + (gameState === 'running' ? 'Ⅱ' : '▶') + '</span> ' + labels[gameState];
  panel.querySelector('.panel-badge').textContent = 'РЕКОРД ' + String(best).padStart(3, '0');
  panel.querySelector('.game-status').textContent = gameState === 'lost' || gameState === 'won'
    ? (gameState === 'won' ? 'Поле заполнено! Счёт ' : 'Игра окончена. Счёт ') + score + '.'
    : 'Собирайте точки и обходите края поля и хвост.';
  drawScreen();
}

let draft = '';
let lowerCase = false;
let lastTap;
let selection = [0, 0];
let smsStatus = '';

function getEditor() { return panel.querySelector('textarea'); }

function drawSms() {
  if (!draft) {
    pixelText('Напишите SMS', 72, 33, 11, 'center');
    pixelText('Кнопки 2–9', 72, 51, 8, 'center', '#455b34');
    return;
  }
  const lines = draft.split('\n').flatMap(part => part.match(/.{1,24}/gu) || ['']);
  const visible = lines.slice(-5);
  visible.forEach((part, index) => pixelText(part, 5, 19 + 11 * index, 9));
  if (draft.length < 160) {
    const tail = visible.at(-1);
    const cursorX = 5 + Math.min(ctx.measureText(tail).width + 1, 131);
    ctx.fillRect(cursorX, 26 + 11 * (visible.length - 1), 4, 1);
  }
}

function updateSms(caret) {
  const editor = getEditor();
  if (editor.value !== draft) editor.value = draft;
  if (caret !== undefined) {
    editor.setSelectionRange(caret, caret);
    selection = [caret, caret];
  }
  panel.querySelector('.panel-badge').textContent = draft.length + ' / 160';
  panel.querySelector('#sms-status').textContent = smsStatus || 'Наберите текст на кнопках телефона или в поле ниже.';
  panel.querySelector('[data-action="save"]').disabled = !draft.trim();
  drawScreen();
}

function editWithKey(key) {
  const [start, end] = selection;
  if (key === 'select') {
    saveSms();
    return;
  }
  if (key === '#') {
    lowerCase = !lowerCase;
    lastTap = null;
    smsStatus = lowerCase ? 'Строчные буквы включены.' : 'Заглавные буквы включены.';
    updateSms();
    return;
  }
  if (key === 'back') {
    const previous = start === end ? Math.max(0, start - ([...draft.slice(0, start)].at(-1)?.length || 1)) : start;
    draft = draft.slice(0, previous) + draft.slice(end);
    lastTap = null;
    smsStatus = '';
    updateSms(previous);
    return;
  }
  if (!digitKeys.includes(key)) return;
  const group = key === '0' ? ' 0' : key === '*' ? '+-*()' : keyLabels[digitKeys.indexOf(key)] + key;
  const now = performance.now();
  const repeat = lastTap?.key === key && now - lastTap.time < 850 && start === end && start === lastTap.position + 1;
  const position = repeat ? start - 1 : start;
  if (draft.length >= 160 && !repeat && start === end) return;
  const index = repeat ? (lastTap.index + 1) % group.length : 0;
  const char = lowerCase ? group[index].toLowerCase() : group[index];
  draft = draft.slice(0, position) + char + draft.slice(end);
  lastTap = { key, time: now, position, index };
  smsStatus = '';
  updateSms(position + 1);
}

function saveSms() {
  if (!draft.trim()) return;
  try { localStorage.setItem('retro-lab-sms', draft); } catch {
    smsStatus = 'Браузер заблокировал сохранение черновика.';
    updateSms();
    return;
  }
  lastTap = null;
  smsStatus = 'Черновик сохранён на этом устройстве.';
  updateSms();
}

try { draft = (localStorage.getItem('retro-lab-sms') || '').slice(0, 160); } catch {}
selection = [draft.length, draft.length];

const notes = [
  [76, .13], [74, .13], [66, .26], [68, .26],
  [73, .13], [71, .13], [62, .26], [64, .26],
  [71, .13], [69, .13], [61, .26], [64, .26], [69, .53]
];
const waveHeights = [18, 30, 48, 73, 52, 87, 100, 58, 34, 54, 74, 91, 63, 53, 26, 42, 63, 84, 98, 69, 45, 59, 38, 74, 54, 67, 83, 55, 33, 47, 26, 14];
const noteStarts = [];
const duration = notes.reduce((time, [, length]) => {
  noteStarts.push(time);
  return time + length;
}, 0);
let audioContext;
let audioNodes = [];
let playing = false;
let frame;
let toneStart = 0;
let toneProgress = 0;
let toneStatus = '';
let playbackId = 0;

async function toneAction() {
  if (playing) {
    stopTone();
    return;
  }
  const request = ++playbackId;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Audio unavailable');
    audioContext ??= new Audio();
    await audioContext.resume();
    if (request !== playbackId || mode !== 'tone') return;
    toneStart = audioContext.currentTime + 0.045;
    playing = true;
    toneProgress = 0;
    toneStatus = '';
    notes.forEach(([pitch, length], index) => {
      const start = toneStart + noteStarts[index];
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'square';
      oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.065, start + .008);
      gain.gain.setValueAtTime(.052, start + length * .73);
      gain.gain.linearRampToValueAtTime(0, start + length * .94);
      oscillator.connect(gain).connect(audioContext.destination);
      audioNodes.push(oscillator);
      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
      oscillator.start(start);
      oscillator.stop(start + length);
    });
    updateTone();
    animateTone();
  } catch {
    if (request !== playbackId || mode !== 'tone') return;
    stopTone();
    toneStatus = 'Браузер не смог воспроизвести звук.';
    updateTone();
  }
}

function animateTone() {
  toneProgress = Math.max(0, (audioContext.currentTime - toneStart) / duration);
  if (toneProgress >= 1) {
    stopTone();
    return;
  }
  updateWave();
  drawScreen();
  frame = requestAnimationFrame(animateTone);
}

function stopTone() {
  playbackId++;
  cancelAnimationFrame(frame);
  playing = false;
  toneProgress = 0;
  audioNodes.forEach(node => { try { node.stop(); } catch {} });
  audioNodes = [];
  if (mode === 'tone') updateTone();
}

function drawTone() {
  pixelText('NOKIA TUNE', 72, 20, 10, 'center');
  waveHeights.forEach((height, index) => {
    const bar = Math.round(height * .30);
    ctx.fillStyle = index < toneProgress * waveHeights.length ? ink : softInk;
    ctx.fillRect(9 + index * 4, 53 - Math.round(bar / 2), 2, bar);
  });
  pixelText(playing ? 'ИГРАЕТ' : 'МОНО', 72, 70, 8, 'center');
}

function updateWave() {
  panel.querySelectorAll('.wave i').forEach((bar, index) => bar.classList.toggle('lit', index < toneProgress * waveHeights.length));
}

function updateTone() {
  const button = panel.querySelector('[data-action="tone"]');
  button.innerHTML = '<span class="play-icon" aria-hidden="true">' + (playing ? '■' : '▶') + '</span> ' + (playing ? 'Остановить' : 'Воспроизвести');
  panel.querySelector('#tone-status').textContent = toneStatus || 'Монофоническая мелодия на основе Gran Vals.';
  updateWave();
  drawScreen();
}

function renderPanel() {
  panel.setAttribute('aria-labelledby', 'tab-' + mode);
  if (mode === 'snake') {
    panel.innerHTML = `
      <div class="panel-head"><h2>Змейка</h2><span class="panel-badge"></span></div>
      <p class="game-status" aria-live="polite"></p>
      <button class="action" type="button" data-action="game"></button>
      <div class="help"><kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd><span>или 2 / 4 / 6 / 8</span><kbd>Пробел</kbd><span>пауза</span></div>`;
    updateGame();
  } else if (mode === 'sms') {
    panel.innerHTML = `
      <div class="panel-head"><h2>Новое SMS</h2><span class="panel-badge"></span></div>
      <p id="sms-status" aria-live="polite"></p>
      <textarea maxlength="160" placeholder="Текст сообщения" aria-label="Текст сообщения" aria-describedby="sms-status"></textarea>
      <div class="action-row"><button class="action" type="button" data-action="save">Сохранить черновик</button></div>
      <div class="help"><kbd>2–9</kbd><span>буквы</span><kbd>0</kbd><span>пробел</span><kbd>#</kbd><span>регистр</span><kbd>C</kbd><span>удалить</span></div>`;
    const editor = getEditor();
    updateSms();
    editor.setSelectionRange(...selection);
    const syncSelection = () => { selection = [editor.selectionStart, editor.selectionEnd]; };
    editor.addEventListener('input', () => {
      draft = editor.value;
      lastTap = null;
      smsStatus = '';
      syncSelection();
      updateSms();
    });
    ['select', 'click', 'keyup', 'blur'].forEach(event => editor.addEventListener(event, syncSelection));
  } else {
    panel.innerHTML = `
      <div class="panel-head"><h2>Nokia Tune</h2><span class="panel-badge">МОНО</span></div>
      <p id="tone-status" aria-live="polite"></p>
      <div class="wave" aria-hidden="true">${waveHeights.map(height => '<i style="--height:' + height + '%"></i>').join('')}</div>
      <button class="action" type="button" data-action="tone"></button>`;
    updateTone();
  }
}

function changeMode(next) {
  if (next === mode) return;
  if (mode === 'snake') pauseGame();
  if (mode === 'tone') stopTone();
  lastTap = null;
  mode = next;
  tabs.forEach(tab => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle('active', active);
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
  });
  renderPanel();
}

function handlePhoneKey(key) {
  if (mode === 'snake') {
    if (key === 'select') gameAction();
    else if (key === 'back') {
      resetGame();
      updateGame();
    } else {
      const turn = numericDirections[key] || key;
      if (directions[turn]) steer(turn);
    }
  } else if (mode === 'sms') editWithKey(key);
  else if (key === 'select') toneAction();
  else if (key === 'back') stopTone();
}

tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => changeMode(tab.dataset.mode));
  tab.addEventListener('keydown', event => {
    const target = { ArrowLeft: (index + 2) % 3, ArrowRight: (index + 1) % 3, Home: 0, End: 2 }[event.key];
    if (target === undefined) return;
    event.preventDefault();
    event.stopPropagation();
    changeMode(tabs[target].dataset.mode);
    tabs[target].focus();
  });
});

document.querySelector('.phone').addEventListener('click', event => {
  const key = event.target.closest('[data-key]');
  if (key) handlePhoneKey(key.dataset.key);
});
panel.addEventListener('click', event => {
  const action = event.target.closest('[data-action]')?.dataset.action;
  if (action === 'game') gameAction();
  if (action === 'save') saveSms();
  if (action === 'tone') toneAction();
});

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.target.closest('textarea')) return;
  if (event.target.closest('button') && ['Enter', ' '].includes(event.key)) return;
  let key = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'select', Escape: 'back', Backspace: 'back' }[event.key];
  if (event.key === ' ' && mode !== 'sms') key = 'select';
  if (!key && digitKeys.includes(event.key)) key = event.key;
  if (!key) return;
  event.preventDefault();
  if (event.repeat && key === 'select') return;
  handlePhoneKey(key);
  const button = [...document.querySelectorAll('.phone-key')].find(item => item.dataset.key === key);
  if (button) {
    button.classList.add('pressed');
    setTimeout(() => button.classList.remove('pressed'), 110);
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden && gameState === 'running') {
    pauseGame();
    updateGame();
  }
});

resetGame();
renderPanel();
