const lcd = document.querySelector('#lcd');
const ctx = lcd.getContext('2d');
const smsInput = document.querySelector('#sms-text');
const statusText = document.querySelector('#status-text');
const soundToggle = document.querySelector('#sound-toggle');
const modeButtons = [...document.querySelectorAll('.mode-button')];
const digits = [...document.querySelectorAll('.digit')];
const modes = ['snake', 'sms', 'tune'];
const lcdInk = '#2c3c21';
const lcdWash = '#c0d982';

// Each base-32 digit represents a five-pixel row.
const glyphs = {
  '0': 'ehjlphe', '1': '4c4444e', '2': 'eh1248v', '3': 'u11411u',
  '4': '26aiv22', '5': 'vgug11u', '6': 'e8guhhe', '7': 'v122488',
  '8': 'ehhehhe', '9': 'ehhf12c', A: 'ehhvhhh', B: 'uhhuhhu',
  C: 'fgggggf', D: 'shhhhhs', E: 'vgguggv', F: 'vgguggg',
  G: 'fggnhhf', H: 'hhhvhhh', I: 'e44444e', J: '7222iic',
  K: 'hikokih', L: 'ggggggv', M: 'hrrlhhh', N: 'hpljhhh',
  O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlid', R: 'uhhuikh', S: 'fgge11u',
  T: 'v444444', U: 'hhhhhhe', V: 'hhhhha4', W: 'hhhlrrh', X: 'hha4ahh',
  Y: 'hha4444', Z: 'v1248gv',
  Б: 'vgguhhu', Г: 'vgggggg', Д: '6aaaavh', Ж: 'llaeall', З: 'u11e11u',
  И: 'hhjlphh', Й: 'a4hjlph', Л: '7aaaaah',
  П: 'vhhhhhh', У: 'hhhf12s', Ф: '4ellle4', Ц: 'iiiiiv1', Ч: 'hhhf111',
  Ш: 'llllllv', Щ: 'lllllv1', Ъ: 's88e99e', Ы: 'hhhtllt', Ь: 'ggguhhu',
  Э: 'u11f11u', Ю: 'illtlli', Я: 'fhhf59h', Ё: 'avggugv',
  '-': '000v000', '.': '0000066', ',': '0000064', ':': '0660660', '/': '112488g',
  '!': '4444404', '?': 'eh12404', '+': '044v440', '*': '0laeal0', '#': 'aavavaa',
  ' ': '0000000',
};
const lookalikes = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X' };
const icons = {
  snake: [
    '...............', '...............', '.........##....', '.........##....', '...............',
    '...#########...', '...##########..', '...##.....###..', '...##..........', '...##.####.....',
    '...##.####.....', '...#####.......', '...#####.......', '...............', '...............',
  ],
  sms: [
    '...............', '...............', '...............', '.#############.', '.##.........##.',
    '.#.#.......#.#.', '.#..#.....#..#.', '.#...#...#...#.', '.#....###....#.', '.#...........#.',
    '.#...........#.', '.#############.', '...............', '...............', '...............',
  ],
  tune: [
    '...............', '...............', '.......#.......', '.......#.......', '.......#.......',
    '....#..#.......', '....#..#..#....', '.#..#..#..#..#.', '.#..#..#..#..#.', '....#..#..#....',
    '....#..#.......', '.......#.......', '.......#.......', '...............', '...............',
  ],
  sound: [
    '...............', '...............', '...............', '......#...#....', '.....##....#...',
    '..#####.#...#..', '..#####..#..#..', '..#####..#..#..', '..#####..#..#..', '..#####.#...#..',
    '.....##....#...', '......#...#....', '...............', '...............', '...............',
  ],
  mute: [
    '...............', '...............', '...............', '......#........', '.....##........',
    '..#####..#..#..', '..#####...##...', '..#####...##...', '..#####..#..#..', '..#####........',
    '.....##........', '......#........', '...............', '...............', '...............',
  ],
};

function paintIcon(canvas, name, color) {
  const iconCtx = canvas.getContext('2d');
  iconCtx.clearRect(0, 0, canvas.width, canvas.height);
  iconCtx.fillStyle = color;
  icons[name].forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (pixel === '#') iconCtx.fillRect(x, y, 1, 1);
    });
  });
}

function pixelText(message, x, y, color = lcdInk) {
  ctx.fillStyle = color;
  [...message.toUpperCase()].forEach((letter, column) => {
    const bitmap = glyphs[lookalikes[letter] || letter] || glyphs['?'];
    [...bitmap].forEach((row, dy) => {
      const bits = parseInt(row, 32);
      for (let dx = 0; dx < 5; dx++) {
        if (bits & (16 >> dx)) ctx.fillRect(x + column * 6 + dx, y + dy, 1, 1);
      }
    });
  });
}

function centeredText(message, y, color) {
  pixelText(message, Math.floor((85 - message.length * 6) / 2), y, color);
}

function pixelBox(x, y, width, height) {
  ctx.fillStyle = lcdInk;
  ctx.fillRect(x, y, width, 1);
  ctx.fillRect(x, y + height - 1, width, 1);
  ctx.fillRect(x, y + 1, 1, height - 2);
  ctx.fillRect(x + width - 1, y + 1, 1, height - 2);
}

function load(key, fallback) {
  try {
    return localStorage.getItem('nokia3310.' + key) ?? fallback;
  } catch {
    return fallback;
  }
}

function store(key, value) {
  try {
    localStorage.setItem('nokia3310.' + key, value);
    return true;
  } catch {
    return false;
  }
}

let mode = 'snake';
let menuIndex = 0;
const labels = { snake: 'Змейка', sms: 'SMS', tune: 'Nokia Tune' };
const lcdLabels = { snake: 'ЗМЕЙКА', sms: 'SMS', tune: 'NOKIA TUNE' };
const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const numberDirections = { '2': 'up', '4': 'left', '6': 'right', '8': 'down' };
const columns = 20;
const rows = 7;
let snake;
let food;
let heading;
let nextHeading;
let score;
let best = Math.max(0, Number(load('best', 0)) || 0);
let gameStatus = 'ready';
let gameTimer;

function resetSnake() {
  snake = [[9, 3], [8, 3], [7, 3], [6, 3], [5, 3], [5, 4], [5, 5], [4, 5]];
  food = [14, 2];
  heading = directions.right;
  nextHeading = heading;
  score = 0;
}

function drawSnake() {
  pixelText('ЗМЕЙКА', 3, 1);
  pixelText(String(score).padStart(2, '0'), score >= 100 ? 64 : 70, 1);
  pixelBox(1, 9, 82, 30);
  ctx.fillStyle = '#35462a36';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) ctx.fillRect(x * 4 + 3, y * 4 + 11, 1, 1);
  }
  ctx.fillStyle = lcdInk;
  snake.forEach(([x, y]) => ctx.fillRect(x * 4 + 2, y * 4 + 10, 4, 4));
  ctx.fillStyle = lcdWash;
  const [headX, headY] = snake[0];
  ctx.fillRect(headX * 4 + 3 + heading[0], headY * 4 + 11 + heading[1], 1, 1);
  if (food) {
    const [foodX, foodY] = food;
    ctx.fillStyle = lcdInk;
    ctx.fillRect(foodX * 4 + 3, foodY * 4 + 10, 2, 4);
    ctx.fillRect(foodX * 4 + 2, foodY * 4 + 11, 4, 2);
  }
  const banner = { paused: 'ПАУЗА', over: 'КОНЕЦ', won: 'ПОБЕДА' }[gameStatus];
  if (banner) {
    ctx.fillStyle = lcdWash;
    ctx.fillRect(19, 17, 46, 14);
    pixelBox(19, 17, 46, 14);
    centeredText(banner, 21);
  }
  const action = { ready: 'СТАРТ', running: 'ПАУЗА', paused: 'ДАЛЕЕ', over: 'ЗАНОВО', won: 'ЗАНОВО' };
  centeredText(action[gameStatus], 40);
  lcd.setAttribute('aria-label', 'Змейка. Счёт ' + score + '. ' + (banner || action[gameStatus]));
}

const sameCell = (first, second) => first[0] === second[0] && first[1] === second[1];

function stepSnake() {
  heading = nextHeading;
  const head = [snake[0][0] + heading[0], snake[0][1] + heading[1]];
  const eating = sameCell(head, food);
  const body = eating ? snake : snake.slice(0, -1);
  if (head[0] < 0 || head[0] >= columns || head[1] < 0 || head[1] >= rows ||
      body.some(segment => sameCell(segment, head))) {
    gameStatus = 'over';
    setStatus('Игра окончена · счёт ' + score);
    render();
    return;
  }
  snake.unshift(head);
  if (eating) {
    score++;
    if (score > best) {
      best = score;
      store('best', best);
      showBest();
    }
    const free = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const cell = [x, y];
        if (!snake.some(segment => sameCell(segment, cell))) free.push(cell);
      }
    }
    food = free[Math.floor(Math.random() * free.length)];
    if (!food) {
      gameStatus = 'won';
      setStatus('Поле заполнено · счёт ' + score);
      render();
      return;
    }
  } else {
    snake.pop();
  }
  render();
  gameTimer = setTimeout(stepSnake, Math.max(98, 255 - score * 8));
}

function toggleSnake() {
  if (gameStatus === 'running') {
    clearTimeout(gameTimer);
    gameStatus = 'paused';
    setStatus('Игра на паузе');
  } else {
    if (gameStatus !== 'paused') resetSnake();
    gameStatus = 'running';
    setStatus('Змейка · игра идёт');
    gameTimer = setTimeout(stepSnake, 255);
  }
  render();
}

function showBest() {
  document.querySelector('#best-score').textContent = 'Рекорд ' + String(best).padStart(2, '0');
}

const letters = {
  ru: [' ', '.,?!', 'АБВГ', 'ДЕЁЖЗ', 'ИЙКЛ', 'МНОП', 'РСТУ', 'ФХЦЧ', 'ШЩЪЫ', 'ЬЭЮЯ'],
  en: [' ', '.,?!', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ'],
};
let language = 'ru';
let lastTap;
let savedNoticeUntil = 0;
let savedNotice = '';
let smsNoticeTimer;
smsInput.value = load('draft', '').slice(0, 160);
smsInput.setSelectionRange(smsInput.value.length, smsInput.value.length);

function drawSms() {
  const draft = smsInput.value;
  const cursor = smsInput.selectionStart;
  pixelText('SMS', 3, 1);
  const counter = (language === 'ru' ? 'РУ ' : 'EN ') + draft.length;
  pixelText(counter, 82 - counter.length * 6, 1);
  ctx.fillRect(1, 9, 82, 1);
  const lines = [''];
  let cursorLine = 0;
  let cursorColumn = 0;
  for (let i = 0; i <= draft.length; i++) {
    if (lines.at(-1).length === 13 && i < draft.length && draft[i] !== '\n') lines.push('');
    if (i === cursor) {
      cursorLine = lines.length - 1;
      cursorColumn = lines.at(-1).length;
    }
    if (i === draft.length) break;
    if (draft[i] === '\n') lines.push('');
    else lines[lines.length - 1] += draft[i];
  }
  const start = Math.max(0, cursorLine - 2);
  lines.slice(start, start + 3).forEach((line, index) => pixelText(line, 3, 12 + index * 9));
  ctx.fillStyle = lcdInk;
  ctx.fillRect(3 + cursorColumn * 6, 19 + (cursorLine - start) * 9, cursorColumn === 13 ? 1 : 5, 1);
  centeredText(savedNoticeUntil > performance.now() ? savedNotice : 'OK', 40);
  lcd.setAttribute('aria-label', 'Редактор SMS. ' + draft.length + ' из 160 символов');
}

function updateDraft() {
  savedNoticeUntil = 0;
  document.querySelector('#sms-count').textContent = smsInput.value.length + ' / 160';
  store('draft', smsInput.value);
  render();
}

function insertSms(text, start = smsInput.selectionStart, end = smsInput.selectionEnd) {
  if (smsInput.value.length + text.length - (end - start) > smsInput.maxLength) return false;
  smsInput.setRangeText(text, start, end, 'end');
  updateDraft();
  return true;
}

function eraseSms() {
  lastTap = null;
  const { selectionStart, selectionEnd, value } = smsInput;
  if (selectionStart !== selectionEnd) insertSms('');
  else if (selectionStart > 0) {
    const previous = Array.from(value.slice(0, selectionStart)).at(-1);
    insertSms('', selectionStart - previous.length, selectionEnd);
  }
}

function updateLegends() {
  digits.forEach(button => {
    const key = button.dataset.key;
    if (key >= '2' && key <= '9') {
      button.querySelector('small').textContent = letters[mode === 'sms' ? language : 'en'][Number(key)];
    }
  });
}

function phoneDigit(key) {
  if (mode === 'snake') {
    if (numberDirections[key]) move(numberDirections[key]);
    else if (key === '5') toggleSnake();
    return;
  }
  if (mode === 'menu') {
    if (key >= '1' && key <= '3') setMode(modes[Number(key) - 1]);
    return;
  }
  if (mode === 'tune') {
    if (key === '5') toggleTune();
    return;
  }
  if (key === '#' || key === '0' || key === '*') {
    lastTap = null;
    if (key === '#') {
      language = language === 'ru' ? 'en' : 'ru';
      updateLegends();
      setStatus(language === 'ru' ? 'SMS · русский язык' : 'SMS · английский язык');
      render();
    } else {
      insertSms(key === '0' ? ' ' : '+');
    }
    return;
  }
  const at = performance.now();
  const end = smsInput.selectionEnd;
  const cycle = lastTap?.key === key && at - lastTap.at < 950 &&
    smsInput.selectionStart === end && end === lastTap.end;
  const options = letters[language][Number(key)];
  const index = cycle ? (lastTap.index + 1) % options.length : 0;
  if (insertSms(options[index], cycle ? end - 1 : smsInput.selectionStart, end)) {
    lastTap = { key, index, at, end: smsInput.selectionEnd };
  }
}

function saveSms() {
  const saved = store('draft', smsInput.value);
  lastTap = null;
  savedNotice = saved ? 'СОХРАНЕНО' : 'НЕТ ПАМЯТИ';
  savedNoticeUntil = performance.now() + 1400;
  clearTimeout(smsNoticeTimer);
  smsNoticeTimer = setTimeout(render, 1420);
  setStatus(saved ? 'Черновик SMS сохранён' : 'Хранилище браузера недоступно');
  render();
}

// A monophonic rendition of the Gran Vals phrase by Francisco Tárrega.
const melody = [
  [76, 1], [74, 1], [66, 2], [68, 2], [73, 1], [71, 1], [62, 2],
  [64, 2], [71, 1], [69, 1], [61, 2], [64, 2], [69, 4],
];
const beat = .145;
let tuneLength = 0;
const notes = melody.map(([pitch, beats]) => {
  const length = beats * beat;
  const start = tuneLength;
  tuneLength += length;
  return { pitch, start, length };
});
const tuneProgress = document.querySelector('#tune-progress');
const tuneTime = document.querySelector('#tune-time');
const tuneActionLabel = document.querySelector('#tune-action-label');
const levels = [4, 8, 5, 12, 9, 15, 11, 18, 12, 16, 8, 12, 6, 9, 4];
let sound = load('sound', 'on') === 'on';
let audio;
let volume;
let tone;
let tuneStarted = null;
let tuneFrame;
let tuneElapsed = 0;

function applySound() {
  if (volume) volume.gain.setTargetAtTime(sound ? .16 : 0, audio.currentTime, .02);
  soundToggle.setAttribute('aria-pressed', String(sound));
  document.querySelector('#sound-label').textContent = sound ? 'Звук включён' : 'Звук выключен';
  paintIcon(soundToggle.querySelector('canvas'), sound ? 'sound' : 'mute', sound ? '#c9f479' : '#a7afa1');
}

function playTone() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!audio) {
      audio = new Audio();
      volume = audio.createGain();
      volume.gain.value = sound ? .16 : 0;
      volume.connect(audio.destination);
    }
    audio.resume().catch(() => {});
    tone = audio.createOscillator();
    const envelope = audio.createGain();
    tone.type = 'triangle';
    tone.connect(envelope);
    envelope.connect(volume);
    const start = audio.currentTime + .025;
    envelope.gain.setValueAtTime(0, start);
    notes.forEach(({ pitch, start: offset, length }) => {
      const time = start + offset;
      tone.frequency.setValueAtTime(440 * 2 ** ((pitch - 69) / 12), time);
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(.9, time + .009);
      envelope.gain.exponentialRampToValueAtTime(.01, time + length * .82);
      envelope.gain.linearRampToValueAtTime(0, time + length * .91);
    });
    tone.start(start);
    tone.stop(start + tuneLength + .02);
  } catch {
    // The visualizer can run without an audio device.
  }
}

function drawTune() {
  centeredText('NOKIA TUNE', 1);
  ctx.fillStyle = '#35462a80';
  ctx.fillRect(3, 10, 78, 1);
  ctx.fillRect(3, 37, 78, 1);
  const note = tuneStarted === null ? null : notes.findLast(({ start }) => start <= tuneElapsed);
  const peak = note ? (note.pitch - 61) * (levels.length - 1) / 15 : 0;
  const amplitude = note ? 1 - (tuneElapsed - note.start) / note.length : 0;
  levels.forEach((base, index) => {
    const height = note
      ? Math.round(3 + base / 4 + 16 * amplitude / (1 + Math.abs(index - peak) * .34))
      : base;
    ctx.fillStyle = index % 3 === 0 ? '#637742' : lcdInk;
    ctx.fillRect(5 + index * 5, 36 - height, 3, height);
  });
  centeredText(tuneStarted === null ? 'ПУСК' : 'СТОП', 40);
  lcd.setAttribute('aria-label', tuneStarted === null ? 'Визуализатор Nokia Tune' : 'Воспроизводится Nokia Tune');
}

function updateTune() {
  tuneProgress.value = Math.min(1, tuneElapsed / tuneLength);
  tuneTime.textContent = '0:0' + Math.floor(tuneElapsed) + ' / 0:0' + Math.floor(tuneLength);
  tuneActionLabel.textContent = tuneStarted === null ? 'Воспроизвести' : 'Остановить';
  render();
}

function stopTune(finished = false) {
  cancelAnimationFrame(tuneFrame);
  if (tone) {
    try { tone.stop(); } catch { /* The oscillator has already stopped. */ }
    tone = null;
  }
  tuneStarted = null;
  tuneElapsed = finished ? tuneLength : 0;
  updateTune();
}

function animateTune(now) {
  tuneElapsed = Math.max(0, (now - tuneStarted) / 1000);
  if (tuneElapsed >= tuneLength) {
    stopTune(true);
    setStatus('Nokia Tune · завершено');
  } else {
    updateTune();
    tuneFrame = requestAnimationFrame(animateTune);
  }
}

function toggleTune() {
  if (tuneStarted !== null) {
    stopTune();
    setStatus('Nokia Tune · остановлено');
  } else {
    tuneStarted = performance.now() + 25;
    tuneElapsed = 0;
    playTone();
    setStatus('Nokia Tune · воспроизведение');
    updateTune();
    tuneFrame = requestAnimationFrame(animateTune);
  }
}

function drawMenu() {
  pixelText('МЕНЮ', 3, 1);
  modes.forEach((item, index) => {
    const y = 10 + index * 10;
    const active = index === menuIndex;
    if (active) {
      ctx.fillStyle = lcdInk;
      ctx.fillRect(1, y, 82, 9);
    }
    pixelText((index + 1) + ' ' + lcdLabels[item], 4, y + 1, active ? lcdWash : lcdInk);
  });
  centeredText('ВЫБОР', 41);
  lcd.setAttribute('aria-label', 'Меню телефона. Выбрано ' + labels[modes[menuIndex]]);
}

function render() {
  ctx.clearRect(0, 0, 84, 48);
  if (mode === 'snake') drawSnake();
  else if (mode === 'sms') drawSms();
  else if (mode === 'tune') drawTune();
  else drawMenu();
}

function setStatus(message) {
  statusText.textContent = message;
}

function setMode(nextMode) {
  if (nextMode === mode) return;
  if (mode === 'snake' && gameStatus === 'running') {
    clearTimeout(gameTimer);
    gameStatus = 'paused';
  }
  if (mode === 'tune' && tuneStarted !== null) stopTune();
  if (mode === 'sms') lastTap = null;
  mode = nextMode;
  if (mode !== 'menu') menuIndex = modes.indexOf(mode);
  modeButtons.forEach(button => {
    const active = button.dataset.mode === mode;
    button.setAttribute('aria-pressed', String(active));
    paintIcon(button.querySelector('canvas'), button.dataset.mode, active ? '#c9f479' : '#b0bfa5');
  });
  modes.forEach(item => { document.querySelector('#' + item + '-details').hidden = item !== mode; });
  updateLegends();
  setStatus(labels[mode] || 'Меню телефона');
  render();
}

function move(direction) {
  if (mode === 'snake' && gameStatus === 'running') {
    const vector = directions[direction];
    if (heading[0] + vector[0] !== 0 || heading[1] + vector[1] !== 0) nextHeading = vector;
  } else if (mode === 'menu') {
    const offset = direction === 'up' || direction === 'left' ? -1 : 1;
    menuIndex = (menuIndex + offset + modes.length) % modes.length;
    render();
  } else if (mode === 'sms') {
    lastTap = null;
    const offset = direction === 'up' || direction === 'left' ? -1 : 1;
    const cursor = Math.max(0, Math.min(smsInput.value.length, smsInput.selectionStart + offset));
    smsInput.setSelectionRange(cursor, cursor);
    render();
  }
}

function select() {
  if (mode === 'snake') toggleSnake();
  else if (mode === 'sms') saveSms();
  else if (mode === 'tune') toggleTune();
  else setMode(modes[menuIndex]);
}

modeButtons.forEach(button => {
  paintIcon(button.querySelector('canvas'), button.dataset.mode, button.dataset.mode === mode ? '#c9f479' : '#b0bfa5');
  button.addEventListener('click', event => {
    setMode(button.dataset.mode);
    if (event.detail) lcd.focus({ preventScroll: true });
  });
});
digits.forEach(button => button.addEventListener('click', () => phoneDigit(button.dataset.key)));
document.querySelectorAll('[data-direction]').forEach(button => {
  button.addEventListener('click', () => move(button.dataset.direction));
});
document.querySelector('#phone-select').addEventListener('click', select);
document.querySelector('#snake-action').addEventListener('click', toggleSnake);
document.querySelector('#tune-action').addEventListener('click', toggleTune);
document.querySelector('#phone-clear').addEventListener('click', () => {
  if (mode === 'sms' && smsInput.value) eraseSms();
  else setMode('menu');
});
document.querySelector('#menu-shortcut').addEventListener('click', () => {
  setMode('menu');
  lcd.focus({ preventScroll: true });
});
soundToggle.addEventListener('click', () => {
  sound = !sound;
  store('sound', sound ? 'on' : 'off');
  applySound();
});
smsInput.addEventListener('input', () => {
  lastTap = null;
  updateDraft();
});
smsInput.addEventListener('click', () => {
  lastTap = null;
  render();
});
document.addEventListener('selectionchange', () => {
  if (document.activeElement === smsInput) render();
});
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const { key } = event;
  if (key === 'Escape') {
    event.preventDefault();
    setMode('menu');
    lcd.focus({ preventScroll: true });
    return;
  }
  if (event.target === smsInput) return;
  if (key === 'Enter' && !event.target.closest('button')) {
    event.preventDefault();
    if (!event.repeat) select();
  } else if (key.startsWith('Arrow')) {
    event.preventDefault();
    move(key.slice(5).toLowerCase());
  } else if (/^[0-9*#]$/.test(key)) {
    event.preventDefault();
    if (!event.repeat) phoneDigit(key);
  } else if (mode === 'sms' && key === 'Backspace') {
    event.preventDefault();
    eraseSms();
  } else if (mode === 'sms' && key.length === 1 && (key !== ' ' || !event.target.closest('button'))) {
    event.preventDefault();
    lastTap = null;
    insertSms(key);
  }
});

resetSnake();
showBest();
applySound();
updateDraft();
