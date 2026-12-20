'use strict';
const $ = id => document.getElementById(id);
const modes = document.querySelectorAll('[data-mode]');
let mode = 'snake';

// Змейка: каждая клетка занимает 5 × 5 пикселей.
const board = $('board').getContext('2d');
const cols = 24, rows = 14;
let body, food, direction, next, score, gameTimer, turned;
const vectors = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
const same = (a, b) => a[0] === b[0] && a[1] === b[1];
function drawBoard() {
  board.clearRect(0, 0, 120, 70);
  board.fillStyle = '#27391b';
  for (const [x, y] of body) board.fillRect(x * 5, y * 5, 5, 5);
  if (food) board.fillRect(food[0] * 5 + 1, food[1] * 5 + 1, 3, 3);
}
function placeFood() {
  const free = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!body.some(p => same(p, [x, y]))) free.push([x, y]);
  }
  food = free[Math.floor(Math.random() * free.length)];
}
function stopGame(label) {
  clearInterval(gameTimer);
  gameTimer = null;
  $('start').textContent = label;
}
function resetBoard() {
  body = [[9, 7], [8, 7], [7, 7]];
  direction = next = vectors.ArrowRight;
  turned = false;
  score = 0;
  $('score').textContent = score;
  placeFood();
  drawBoard();
}
function tick() {
  direction = next;
  turned = false;
  const head = body[0].map((v, i) => v + direction[i]);
  const [x, y] = head;
  const grows = food && same(head, food);
  if (x < 0 || x >= cols || y < 0 || y >= rows || (grows ? body : body.slice(0, -1)).some(p => same(p, head))) {
    stopGame('Проигрыш — заново');
    return;
  }
  body.unshift(head);
  if (grows) {
    $('score').textContent = ++score;
    placeFood();
    if (!food) stopGame('Победа — заново');
  } else body.pop();
  drawBoard();
}
function steer(key) {
  const v = vectors[key];
  if (!v || !gameTimer || turned || same(v, direction) || (v[0] === -direction[0] && v[1] === -direction[1])) return;
  next = v;
  turned = true;
}
$('start').onclick = () => {
  if (gameTimer) { stopGame('Начать заново'); return; }
  resetBoard();
  $('start').textContent = 'Остановить';
  gameTimer = setInterval(tick, 145);
};
resetBoard();

// Повторное нажатие в течение 750 мс перебирает буквы клавиши.
const draft = $('draft');
const letters = { '1': '.,!?1', '2': 'АБВГ2', '3': 'ДЕЁЖЗ3', '4': 'ИЙКЛ4', '5': 'МНОП5', '6': 'РСТУ6', '7': 'ФХЦЧ7', '8': 'ШЩЪЫ8', '9': 'ЬЭЮЯ9', '0': ' 0', '*': '*', '#': '#' };
let tap = null;
function count() { $('count').textContent = `${draft.value.length} / 160`; }
draft.addEventListener('input', () => { tap = null; count(); });
function typeKey(key) {
  const chars = letters[key];
  let a = draft.selectionStart, b = draft.selectionEnd, i = 0;
  const now = performance.now();
  if (tap && tap.key === key && tap.end === a && a === b && now - tap.time < 750) {
    a--;
    i = (tap.i + 1) % chars.length;
  }
  if (draft.value.length - (b - a) >= draft.maxLength) return;
  draft.setRangeText(chars[i], a, b, 'end');
  tap = { key, end: a + 1, time: now, i };
  count();
}
$('erase').onclick = () => {
  const a = draft.selectionStart, b = draft.selectionEnd;
  draft.setRangeText('', a === b ? Math.max(0, a - 1) : a, b, 'end');
  tap = null;
  count();
};

// Монофоническая мелодия и осциллограмма звукового сигнала.
const wave = $('wave').getContext('2d');
const tune = [[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
let audioContext, analyser, oscillator, frame, playing = false;
const samples = new Uint8Array(1024);
function drawWave(active = false) {
  if (active) analyser.getByteTimeDomainData(samples);
  wave.clearRect(0, 0, 120, 70);
  wave.strokeStyle = '#27391b';
  wave.beginPath();
  for (let x = 0; x < 120; x++) {
    const y = active ? 35 + (samples[x * 4] - 128) / 4 : 35;
    if (x === 0) wave.moveTo(x, y); else wave.lineTo(x, y);
  }
  wave.stroke();
}
function setPlaying(value) {
  playing = value;
  $('play').setAttribute('aria-pressed', String(value));
  $('play').textContent = value ? 'Стоп' : 'Играть';
}
function stopTune() {
  if (oscillator) { oscillator.stop(); oscillator = null; }
  cancelAnimationFrame(frame);
  setPlaying(false);
  drawWave();
}
function animate() {
  drawWave(true);
  frame = requestAnimationFrame(animate);
}
$('play').onclick = async () => {
  if (playing) { stopTune(); return; }
  try {
    audioContext ??= new AudioContext();
    await audioContext.resume();
    if (mode !== 'ring' || playing) return;
    analyser ??= audioContext.createAnalyser();
    analyser.fftSize = samples.length;
    const voice = audioContext.createOscillator();
    const volume = audioContext.createGain();
    voice.type = 'triangle';
    voice.connect(volume).connect(analyser);
    volume.connect(audioContext.destination);
    let t = audioContext.currentTime + 0.02;
    volume.gain.value = 0;
    for (const [note, beats] of tune) {
      const duration = beats * 0.12;
      voice.frequency.setValueAtTime(440 * 2 ** ((note - 69) / 12), t);
      volume.gain.setValueAtTime(0, t);
      volume.gain.linearRampToValueAtTime(0.25, t + 0.008);
      volume.gain.setValueAtTime(0.25, t + duration - 0.03);
      volume.gain.linearRampToValueAtTime(0, t + duration - 0.012);
      t += duration;
    }
    voice.onended = () => {
      voice.disconnect();
      volume.disconnect();
      if (oscillator === voice) { oscillator = null; stopTune(); }
    };
    oscillator = voice;
    voice.start();
    voice.stop(t);
    setPlaying(true);
    animate();
  } catch {
    $('play').textContent = 'Звук недоступен';
  }
};
drawWave();

for (const button of modes) button.onclick = () => {
  if (button.dataset.mode === mode) return;
  if (mode === 'snake' && gameTimer) stopGame('Начать заново');
  if (mode === 'ring') stopTune();
  tap = null;
  mode = button.dataset.mode;
  for (const item of modes) {
    const active = item.dataset.mode === mode;
    $(item.dataset.mode).hidden = !active;
    item.setAttribute('aria-pressed', String(active));
  }
};
const arrows = { '2': 'ArrowUp', '4': 'ArrowLeft', '6': 'ArrowRight', '8': 'ArrowDown' };
for (const button of document.querySelectorAll('[data-key]')) button.onclick = () => {
  if (mode === 'snake') steer(arrows[button.dataset.key]);
  if (mode === 'sms') typeKey(button.dataset.key);
};
document.addEventListener('keydown', event => {
  if (mode === 'snake' && gameTimer && vectors[event.key]) {
    event.preventDefault();
    steer(event.key);
  }
});
