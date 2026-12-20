const $ = id => document.getElementById(id);
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const screen = { game: $('game-screen'), sms: $('sms-screen'), ring: $('ring-screen') };
const titles = { game: 'ЗМЕЙКА', sms: 'SMS', ring: 'РИНГТОН' };
const guides = { game: 'Клавиши 2, 4, 6 и 8 тоже работают.', sms: 'Наберите текст на клавиатуре или нажимайте цифры несколько раз. C удаляет символ, # меняет регистр.', ring: 'Нажмите OK, чтобы услышать мелодию и увидеть её ноты. C останавливает воспроизведение.' };
const sms = $('sms');
const read = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem(key, value); return true; } catch { return false; } };
const number = value => String(value).padStart(2, '0');
let mode = 'game';
let powered = true;
let high = Math.max(0, Number(read('n3310-best', 0)) || 0);
let count = 0;
let phase = 'ready';
let smsState = 'OK: СОХРАНИТЬ';
let caps = false;
let tap = null;
let ringState = 'OK: СЛУШАТЬ';
let playing = false;
sms.value = read('n3310-sms', '').slice(0, 160);

function render() {
  $('lcd-content').hidden = !powered;
  $('handset').classList.toggle('is-off', !powered);
  $('power').setAttribute('aria-pressed', String(powered));
  $('power-status').classList.toggle('off', !powered);
  $('power-status').lastElementChild.textContent = powered ? 'ЭМУЛЯТОР АКТИВЕН' : 'ТЕЛЕФОН ВЫКЛЮЧЕН';
  $('score').value = number(count);
  $('best').value = number(high);
  $('guide-game').hidden = mode !== 'game';
  $('guide-text').textContent = guides[mode];
  $('lcd-title').textContent = titles[mode];
  for (const [name, element] of Object.entries(screen)) element.hidden = name !== mode;
  for (const button of modeButtons) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  const gameHint = { ready: 'OK: СТАРТ', playing: 'OK: ПАУЗА', paused: 'OK: ДАЛЬШЕ', lost: 'ПРОИГРЫШ', won: 'ПОБЕДА!' };
  const gameAction = { ready: 'Начать игру', playing: 'Пауза', paused: 'Продолжить игру', lost: 'Играть снова', won: 'Играть снова' };
  $('lcd-detail').textContent = mode === 'game' ? `СЧЁТ ${number(count)}` : mode === 'sms' ? `${sms.value.length}/160 ${caps ? 'АБВ' : 'абв'}` : playing ? 'ЗВУЧИТ' : 'МЕЛОДИЯ';
  $('lcd-action').textContent = mode === 'game' ? gameHint[phase] : mode === 'sms' ? smsState : ringState;
  $('action-label').textContent = !powered ? 'Включить телефон' : mode === 'game' ? gameAction[phase] : mode === 'sms' ? 'Сохранить черновик' : playing ? 'Остановить мелодию' : 'Слушать мелодию';
}

// Змейка: каждая клетка занимает 4 × 4 пикселя LCD.
const canvas = $('board');
const pixel = canvas.getContext('2d');
const cell = 4;
const cols = canvas.width / cell;
const rows = canvas.height / cell;
const steps = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
const same = (a, b) => a.x === b.x && a.y === b.y;
let snake, food, direction, next, gameTimer;

function draw() {
  if (!pixel) return;
  pixel.clearRect(0, 0, canvas.width, canvas.height);
  pixel.fillStyle = '#34482533';
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) pixel.fillRect(x * cell + 1, y * cell + 1, 1, 1);
  pixel.fillStyle = '#344825';
  if (food) {
    const x = food.x * cell;
    const y = food.y * cell;
    pixel.fillRect(x + 1, y, 2, 4);
    pixel.fillRect(x, y + 1, 4, 2);
  }
  snake.forEach(({ x, y }, i) => {
    pixel.fillStyle = i === 0 ? '#25331a' : '#3f552b';
    pixel.fillRect(x * cell, y * cell, cell, cell);
    if (i === 0) {
      pixel.fillStyle = '#c9dc91';
      pixel.fillRect(x * cell + 1 + direction.x, y * cell + 1 + direction.y, 1, 1);
    }
  });
}

function resetGame() {
  clearInterval(gameTimer);
  phase = 'ready';
  count = 0;
  direction = next = steps.right;
  snake = [{ x: 11, y: 4 }, { x: 10, y: 4 }, { x: 9, y: 4 }, { x: 9, y: 5 }, { x: 9, y: 6 }, { x: 9, y: 7 }, { x: 8, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 7 }];
  food = { x: 16, y: 5 };
  draw();
}

function dropFood() {
  const free = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const point = { x, y };
    if (!snake.some(part => same(point, part))) free.push(point);
  }
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}

function advance() {
  direction = next;
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  const eats = food && same(head, food);
  const body = eats ? snake : snake.slice(0, -1);
  if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || body.some(part => same(head, part))) {
    clearInterval(gameTimer);
    phase = 'lost';
    render();
    return;
  }
  snake.unshift(head);
  if (eats) {
    count++;
    if (count > high) { high = count; save('n3310-best', high); }
    food = dropFood();
    if (!food) { clearInterval(gameTimer); phase = 'won'; }
    render();
  } else snake.pop();
  draw();
}

function pauseGame() {
  if (phase === 'playing') { clearInterval(gameTimer); phase = 'paused'; }
}

function startGame() {
  if (phase === 'lost' || phase === 'won') resetGame();
  clearInterval(gameTimer);
  phase = 'playing';
  gameTimer = setInterval(advance, 180);
  render();
}

function turn(name) {
  if (phase === 'ready') startGame();
  if (phase !== 'playing' || next !== direction) return;
  const step = steps[name];
  if (step.x + direction.x !== 0 || step.y + direction.y !== 0) next = step;
}

// SMS: повторное нажатие перебирает буквы на выбранной клавише.
const letters = { '1': '.,!?1', '2': 'абвг2', '3': 'деёжз3', '4': 'ийкл4', '5': 'мноп5', '6': 'рсту6', '7': 'фхцч7', '8': 'шщъы8', '9': 'ьэюя9', '0': ' 0', '*': '+-:;()*/' };
function smsKey(key) {
  if (key === '#') { caps = !caps; tap = null; render(); return; }
  const chars = letters[key];
  if (!chars) return;
  const now = performance.now();
  let start = sms.selectionStart;
  const end = sms.selectionEnd;
  let index = 0;
  if (tap && tap.key === key && now - tap.time < 850 && start === end && end === tap.end) {
    start--;
    index = (tap.index + 1) % chars.length;
  }
  if (sms.value.length - (end - start) >= 160) return;
  sms.setRangeText(caps ? chars[index].toUpperCase() : chars[index], start, end, 'end');
  tap = { key, time: now, end: start + 1, index };
  smsState = 'OK: СОХРАНИТЬ';
  render();
}

sms.addEventListener('input', () => { tap = null; smsState = 'OK: СОХРАНИТЬ'; render(); });
sms.addEventListener('pointerdown', () => { tap = null; });

// Nokia Tune: полосы представляют ноты и подсвечиваются в такт.
const tune = [[76,2],[74,2],[66,4],[68,4],[73,2],[71,2],[62,4],[64,4],[71,2],[69,2],[61,4],[64,4],[69,8]];
const beat = .084;
let elapsed = 0;
const notes = tune.map(([pitch, length]) => {
  const note = { pitch, at: elapsed, duration: length * beat };
  elapsed += note.duration;
  return note;
});
const bars = notes.map(({ pitch }) => {
  const bar = document.createElement('i');
  bar.style.setProperty('--h', `${25 + (pitch - 61) * 4}%`);
  $('bars').append(bar);
  return bar;
});
let audio, voice, frame;
let playback = 0;
function stopRing() {
  playback++;
  playing = false;
  cancelAnimationFrame(frame);
  if (voice) { voice.oscillator.disconnect(); voice.gain.disconnect(); voice = null; }
  for (const bar of bars) bar.className = '';
  ringState = 'OK: СЛУШАТЬ';
}

async function playRing() {
  const run = ++playback;
  playing = true;
  ringState = 'OK: СТОП';
  render();
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Audio unavailable');
    audio ||= new Audio();
    await audio.resume();
    if (run !== playback) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    voice = { oscillator, gain };
    oscillator.type = 'triangle';
    oscillator.connect(gain);
    gain.connect(audio.destination);
    const start = audio.currentTime + .025;
    gain.gain.value = 0;
    for (const note of notes) {
      const at = start + note.at;
      oscillator.frequency.setValueAtTime(440 * 2 ** ((note.pitch - 69) / 12), at);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(.17, at + .009);
      gain.gain.setValueAtTime(.12, at + note.duration * .64);
      gain.gain.linearRampToValueAtTime(0, at + note.duration * .92);
    }
    oscillator.start(start);
    oscillator.stop(start + elapsed + .02);
    oscillator.onended = () => { if (run === playback) { stopRing(); render(); } };
    function animate() {
      if (run !== playback) return;
      const now = audio.currentTime - start;
      bars.forEach((bar, i) => {
        const end = notes[i].at + notes[i].duration;
        bar.classList.toggle('current', now >= notes[i].at && now < end);
        bar.classList.toggle('played', now >= end);
      });
      frame = requestAnimationFrame(animate);
    }
    animate();
  } catch {
    if (run !== playback) return;
    stopRing();
    ringState = 'НЕТ ЗВУКА';
    render();
  }
}

function selectMode(name) {
  if (mode !== name) {
    pauseGame();
    stopRing();
    tap = null;
    mode = name;
  }
  powered = true;
  render();
}

function okay() {
  if (!powered) { powered = true; render(); return; }
  if (mode === 'game') {
    if (phase === 'playing') { pauseGame(); render(); } else startGame();
  } else if (mode === 'sms') {
    tap = null;
    smsState = save('n3310-sms', sms.value) ? 'СОХРАНЕНО' : 'НЕ СОХРАНЕНО';
    render();
  } else if (playing) { stopRing(); render(); }
  else playRing();
}

function clear() {
  if (!powered) return;
  if (mode === 'game') resetGame();
  else if (mode === 'ring') stopRing();
  else {
    const start = sms.selectionStart;
    const end = sms.selectionEnd;
    sms.setRangeText('', start === end ? Math.max(0, start - 1) : start, end, 'end');
    tap = null;
    smsState = 'OK: СОХРАНИТЬ';
  }
  render();
}

const numericDirections = { '2': 'up', '4': 'left', '6': 'right', '8': 'down' };
function keyPress(key) {
  if (!powered) return;
  if (mode === 'sms') smsKey(key);
  else if (mode === 'game' && numericDirections[key]) turn(numericDirections[key]);
}
function arrow(name) {
  if (!powered) return;
  if (mode === 'game') turn(name);
  else {
    const names = Object.keys(screen);
    const offset = name === 'up' || name === 'left' ? -1 : 1;
    selectMode(names[(names.indexOf(mode) + offset + names.length) % names.length]);
  }
}

modeButtons.forEach(button => button.addEventListener('click', () => selectMode(button.dataset.mode)));
document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => keyPress(button.dataset.key)));
document.querySelectorAll('[data-arrow]').forEach(button => button.addEventListener('click', () => arrow(button.dataset.arrow)));
$('okay').addEventListener('click', okay);
$('action').addEventListener('click', okay);
$('clear').addEventListener('click', clear);
$('power').addEventListener('click', () => {
  powered = !powered;
  if (!powered) { pauseGame(); stopRing(); tap = null; }
  render();
});
const arrowKeys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
document.addEventListener('keydown', event => {
  if (event.target === sms) {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); okay(); }
    return;
  }
  if (event.ctrlKey || event.metaKey || event.altKey) return;
  const key = event.key;
  if (key === 'Enter' || key === ' ') {
    if (event.target instanceof HTMLButtonElement) return;
    event.preventDefault();
    if (!event.repeat) okay();
  } else if (arrowKeys[key]) {
    event.preventDefault();
    if (!event.repeat) arrow(arrowKeys[key]);
  } else if (key === 'Escape' || key === 'Backspace') {
    if (powered) { event.preventDefault(); clear(); }
  } else if (powered && Object.hasOwn(letters, key) || powered && key === '#') {
    event.preventDefault();
    if (!event.repeat) keyPress(key);
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && phase === 'playing') { pauseGame(); render(); }
});
resetGame();
render();
