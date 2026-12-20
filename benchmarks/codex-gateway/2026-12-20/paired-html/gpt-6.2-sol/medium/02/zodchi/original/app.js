'use strict';
const $ = id => document.getElementById(id);
const field = $('snake');
const ctx = field.getContext('2d');
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const message = $('message');
const visualizer = $('visualizer');
const bars = Array.from({length: 17}, () => visualizer.appendChild(document.createElement('i')));
const modes = {
  snake: ['01 / ИГРА', 'Змейка', 'Собирайте точки и растите. Не врезайтесь в стены и собственный хвост.', 'ЗМЕЙКА', '<span><kbd>↑</kbd> <kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd></span><span>Стрелки или кнопки 2 / 4 / 8 / 6</span>'],
  sms: ['02 / СООБЩЕНИЕ', 'Составьте SMS', 'Пишите в поле или нажимайте одну кнопку несколько раз, чтобы выбрать букву.', 'SMS', '<span><kbd>0</kbd> пробел</span><span><kbd>C</kbd> стереть</span><span>До 160 символов</span>'],
  ring: ['03 / МЕЛОДИЯ', 'Nokia Tune', 'Послушайте классический рингтон и посмотрите, как дисплей реагирует на ноты.', 'РИГТОН', '<span>Включите звук, чтобы услышать мелодию.</span>']
};
modes.ring[3] = 'РИНГТОН';
let mode = 'snake';
let body, food, direction, nextDirection, score, running = false, gameTimer, turned;
let best = 0;
try { best = Math.max(0, Number(localStorage.getItem('retro-snake-best')) || 0); } catch {}
const pad = n => String(n).padStart(2, '0');
const feedback = text => { $('feedback').textContent = text; };
function action(text) {
  const arrow = document.createElement('span');
  arrow.setAttribute('aria-hidden', 'true');
  arrow.textContent = '→';
  $('action').replaceChildren(text, arrow);
}
function display(left, right) {
  $('lcd-left').textContent = left;
  $('lcd-right').textContent = right;
}
function drawSnake() {
  ctx.fillStyle = '#b2c078';
  ctx.fillRect(0, 0, 168, 84);
  ctx.fillStyle = '#98aa62';
  for (let y = 0; y < 12; y++) for (let x = 0; x < 24; x++) ctx.fillRect(x * 7 + 3, y * 7 + 3, 1, 1);
  ctx.fillStyle = '#344720';
  body.forEach(([x, y], i) => {
    ctx.fillRect(x * 7, y * 7, 7, 7);
    if (i === 0) {
      ctx.fillStyle = '#b2c078';
      ctx.fillRect(x * 7 + 4, y * 7 + 2, 1, 1);
      ctx.fillStyle = '#344720';
    }
  });
  if (food) {
    const [x, y] = food.map(n => n * 7);
    ctx.fillRect(x + 1, y + 2, 5, 3);
    ctx.fillRect(x + 2, y + 1, 3, 5);
  }
  display('СЧЁТ ' + pad(score), 'РЕКОРД ' + pad(best));
}
function resetSnake() {
  body = [[9, 6], [8, 6], [7, 6], [6, 6], [5, 6], [5, 7], [5, 8]];
  direction = nextDirection = [1, 0];
  food = [16, 5];
  score = 0;
  turned = false;
  drawSnake();
}
function stopSnake() { clearInterval(gameTimer); running = false; }
function finish(text) { stopSnake(); feedback(text); action('Играть снова'); }
function tick() {
  direction = nextDirection;
  turned = false;
  const [x, y] = body[0].map((n, i) => n + direction[i]);
  const eats = food && x === food[0] && y === food[1];
  if (x < 0 || x >= 24 || y < 0 || y >= 12 || body.slice(0, eats ? body.length : -1).some(([a,b]) => a === x && b === y)) return finish('Игра окончена');
  body.unshift([x, y]);
  if (eats) {
    score++;
    if (score > best) {
      best = score;
      try { localStorage.setItem('retro-snake-best', String(best)); } catch {}
    }
    const empty = [];
    for (let b = 0; b < 12; b++) for (let a = 0; a < 24; a++) if (!body.some(([u,v]) => u === a && v === b)) empty.push([a,b]);
    food = empty.length ? empty[Math.floor(Math.random() * empty.length)] : null;
  } else body.pop();
  drawSnake();
  if (!food) finish('Поле заполнено!');
}
function turn(dx, dy) {
  if (running && !turned && (dx !== direction[0] || dy !== direction[1]) && (dx !== -direction[0] || dy !== -direction[1])) {
    nextDirection = [dx, dy];
    turned = true;
  }
}
const letters = {'1': '.,!?', '2': 'АБВГ', '3': 'ДЕЁЖЗ', '4': 'ИЙКЛ', '5': 'МНОП', '6': 'РСТУ', '7': 'ФХЦЧ', '8': 'ШЩЪЫ', '9': 'ЬЭЮЯ', '0': ' ', '*': '*', '#': '#'};
let lastPress = null;
function syncSMS() {
  $('lcd-text').textContent = message.value || 'НОВОЕ СООБЩЕНИЕ';
  if (message.selectionEnd === message.value.length) $('lcd-text').scrollTop = $('lcd-text').scrollHeight;
  display('ЧЕРНОВИК', message.value.length + '/160');
  feedback('');
}
function typeKey(key) {
  let start = message.selectionStart;
  const end = message.selectionEnd;
  const now = performance.now();
  if (key === 'clear') {
    message.setRangeText('', start === end ? Math.max(0, start - 1) : start, end, 'end');
    lastPress = null;
  } else if (letters[key]) {
    const chars = letters[key];
    const repeat = chars.length > 1 && lastPress && lastPress.key === key && now - lastPress.time < 850 && lastPress.end === end && start === end;
    const index = repeat ? (lastPress.index + 1) % chars.length : 0;
    if (repeat) start--;
    if (message.value.length - (end - start) >= 160) return;
    message.setRangeText(chars[index], start, end, 'end');
    lastPress = {key, index, time: now, end: start + 1};
  }
  syncSMS();
}
message.addEventListener('input', () => { lastPress = null; syncSMS(); });
let audioContext, voice, ringTimer, ringing = false, playback = 0;
const tune = [[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
function stopRing() {
  playback++;
  ringing = false;
  clearTimeout(ringTimer);
  if (voice) { try { voice.stop(); } catch {} voice = null; }
  bars.forEach((bar, i) => bar.style.setProperty('--level', (7 + i % 4 * 3) + '%'));
  if (mode === 'ring') { display('NOKIA TUNE', 'ГОТОВО'); action('Воспроизвести'); }
}
async function playRing() {
  ringing = true;
  const token = ++playback;
  feedback('');
  action('Остановить');
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Audio unavailable');
    audioContext = audioContext || new Audio();
    await audioContext.resume();
  } catch {
    if (token === playback) { stopRing(); feedback('Звук недоступен'); }
    return;
  }
  function note(index) {
    if (token !== playback) return;
    if (index >= tune.length) { stopRing(); return; }
    const [pitch, beats] = tune[index];
    const duration = beats * .115;
    const time = audioContext.currentTime;
    const gain = audioContext.createGain();
    const osc = audioContext.createOscillator();
    voice = osc;
    osc.type = 'square';
    osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
    gain.gain.setValueAtTime(.001, time);
    gain.gain.linearRampToValueAtTime(.055, time + .009);
    gain.gain.exponentialRampToValueAtTime(.001, time + duration * .88);
    osc.connect(gain); gain.connect(audioContext.destination);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    osc.start(time); osc.stop(time + duration);
    bars.forEach((bar, i) => bar.style.setProperty('--level', (13 + Math.round(82 * Math.abs(Math.sin(i * .49 + pitch * .21 + index * .63)))) + '%'));
    display('NOKIA TUNE', pad(index + 1) + '/' + tune.length);
    ringTimer = setTimeout(() => note(index + 1), duration * 1000);
  }
  note(0);
}
function setMode(value) {
  stopSnake();
  stopRing();
  lastPress = null;
  mode = value;
  const [index, title, description, label, hint] = modes[value];
  $('mode-index').textContent = index;
  $('mode-title').textContent = title;
  $('mode-description').textContent = description;
  $('lcd-label').textContent = label;
  $('hint').innerHTML = hint;
  modeButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode === mode)));
  field.hidden = mode !== 'snake';
  $('lcd-text').hidden = $('sms-editor').hidden = mode !== 'sms';
  visualizer.hidden = mode !== 'ring';
  feedback('');
  if (mode === 'snake') { resetSnake(); action('Начать игру'); }
  if (mode === 'sms') { syncSMS(); action('Сохранить черновик'); }
  if (mode === 'ring') { display('NOKIA TUNE', 'ГОТОВО'); action('Воспроизвести'); }
}
try { message.value = (localStorage.getItem('retro-sms-draft') || '').slice(0, 160); } catch {}
function primary() {
  if (mode === 'snake') {
    if (running) { finish('Игра остановлена'); return; }
    resetSnake(); feedback(''); action('Остановить'); running = true; gameTimer = setInterval(tick, 145);
  } else if (mode === 'sms') {
    try { localStorage.setItem('retro-sms-draft', message.value); feedback('Черновик сохранён'); }
    catch { feedback('Не удалось сохранить черновик'); }
  } else if (ringing) stopRing(); else playRing();
}
const arrows = {ArrowUp: [0,-1], ArrowLeft: [-1,0], ArrowDown: [0,1], ArrowRight: [1,0], '2': [0,-1], '4': [-1,0], '8': [0,1], '6': [1,0]};
function press(key) {
  if (key === 'mode') { const names = Object.keys(modes); setMode(names[(names.indexOf(mode) + 1) % names.length]); }
  else if (key === 'ok') primary();
  else if (mode === 'snake' && arrows[key]) turn(...arrows[key]);
  else if (mode === 'snake' && key === 'clear' && running) finish('Игра остановлена');
  else if (mode === 'sms') typeKey(key);
  else if (mode === 'ring' && key === 'clear') stopRing();
}
modeButtons.forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => press(button.dataset.key)));
$('action').addEventListener('click', primary);
document.addEventListener('keydown', event => {
  if (mode !== 'snake' || event.altKey || event.ctrlKey || event.metaKey || !Object.hasOwn(arrows, event.key)) return;
  event.preventDefault();
  press(event.key);
});
setMode('snake');
