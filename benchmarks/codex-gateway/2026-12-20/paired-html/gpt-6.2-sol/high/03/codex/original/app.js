'use strict';

const lcd = document.querySelector('#lcd');
const pixels = lcd.getContext('2d');
const ink = '#25391d';
const light = '#d1df8d';
const announcement = document.querySelector('#announcement');
const soundToggle = document.querySelector('#sound-toggle');
const shortcuts = document.querySelector('#shortcuts');
const snakeControls = document.querySelector('#snake-controls');
const smsControls = document.querySelector('#sms-controls');
const ringControls = document.querySelector('#ring-controls');
const snakeAction = document.querySelector('#snake-action');
const ringAction = document.querySelector('#ring-action');
const smsText = document.querySelector('#sms-text');
const smsCount = document.querySelector('#sms-count');
const featureButtons = [...document.querySelectorAll('.feature')];
const phoneKeys = new Map([...document.querySelectorAll('.key')].map(button => [button.dataset.key, button]));
const features = [
  { view: 'snake', title: 'Змейка' },
  { view: 'sms', title: 'Сообщения' },
  { view: 'ring', title: 'Nokia Tune' },
];

const glyphs = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644',
  G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447',
  M: 'hlhhh', N: '9db99', O: '25552', P: '65644', Q: '69bd7', R: '65655',
  S: '34216', T: '72222', U: '55557', V: '55552', W: 'hhlva', X: '55255',
  Y: '55222', Z: '71247', '0': '25552', '1': '26227', '2': '61247', '3': '61216',
  '4': '55711', '5': '74616', '6': '34652', '7': '71122', '8': '25252', '9': '25316',
  Б: '74656', Г: '74444', Д: '6447d', Ж: 'lblbl', З: '61216', И: '9bd99',
  Й: '292d9', Л: '35555', П: '75555', У: '55316', Ф: '4ehe4', Ц: 'aaaf1',
  Ч: '55311', Ш: 'lllv0', Щ: 'llllv', Ъ: 'c4676', Ы: 'hhhhv', Ь: '44656',
  Э: '61516', Ю: 'jlllj', Я: '35355', Ё: '50767',
  ' ': '00000', '.': '00002', ',': '00024', '!': '22202', '?': '61202',
  ':': '02020', ';': '02024', '-': '00700', '+': '02720', '/': '11244',
  '#': 'afafa', '*': '02520', '=': '07070', '(': '24442', ')': '21112',
};
const equivalent = {
  А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P',
  С: 'C', Т: 'T', Х: 'X', '—': '-', '–': '-', '’': ',', '«': '(', '»': ')',
};

const icons = {
  phone: [[4, 0, 7, 15], [6, 2, 3, 5, true], [6, 9], [8, 9], [6, 11], [8, 11], [6, 13], [8, 13]],
  sound: [[2, 5, 2, 5], [4, 4, 1, 7], [5, 3, 2, 9], [8, 6, 1, 3], [9, 5, 1, 1], [9, 9, 1, 1], [11, 3, 1, 2], [12, 5, 1, 5], [11, 10, 1, 2]],
  muted: [[2, 5, 2, 5], [4, 4, 1, 7], [5, 3, 2, 9], [8, 5], [9, 6], [10, 7], [11, 8], [12, 9], [12, 5], [11, 6], [9, 8], [8, 9]],
  snake: [[2, 2, 8, 2], [2, 4, 2, 5], [4, 7, 8, 2], [10, 9, 2, 4], [5, 11, 5, 2], [11, 2, 2, 2]],
  sms: [[1, 3, 13, 1], [1, 4, 1, 7], [13, 4, 1, 7], [1, 11, 13, 1], [2, 4], [3, 5], [4, 6], [5, 7], [6, 8, 3, 1], [9, 7], [10, 6], [11, 5], [12, 4]],
  ring: [[6, 3, 2, 9], [8, 3, 5, 2], [11, 5, 2, 2], [3, 10, 4, 3], [2, 11, 1, 2]],
};

function drawIcon(canvas, icon) {
  const context = canvas.getContext('2d');
  context.clearRect(0, 0, 15, 15);
  context.fillStyle = '#39452a';
  for (const [x, y, width = 1, height = 1, cutout] of icons[icon]) {
    if (cutout || (icon === 'phone' && width === 1)) context.clearRect(x, y, width, height);
    else context.fillRect(x, y, width, height);
  }
}

for (const canvas of document.querySelectorAll('[data-icon]')) drawIcon(canvas, canvas.dataset.icon);

function readStorage(key) {
  try {
    return localStorage.getItem('retro3310-' + key);
  } catch {
    return null;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem('retro3310-' + key, value);
  } catch {
    // The phone also works for the current session when storage is unavailable.
  }
}

let view = 'home';
let menuIndex = 0;
let muted = readStorage('mute') === 'true';
let draft = (readStorage('draft') ?? '').slice(0, 160);
let smsLanguage = 'RU';
let smsSaved = false;
let lastTap = null;

function rect(x, y, width, height, color = ink) {
  pixels.fillStyle = color;
  pixels.fillRect(x, y, width, height);
}

function glyph(character) {
  const upper = character.toUpperCase();
  const rows = [...(glyphs[equivalent[upper] ?? upper] ?? glyphs['?'])].map(row => parseInt(row, 32));
  const width = Math.max(3, Math.floor(Math.log2(Math.max(1, ...rows))) + 1);
  return { rows, width };
}

function measure(text, scale = 1) {
  return Math.max(0, [...text].reduce((length, character) => length + glyph(character).width + 1, -1)) * scale;
}

function lettering(text, x, y, { scale = 1, color = ink, align = 'left' } = {}) {
  if (align === 'center') x -= Math.floor(measure(text, scale) / 2);
  if (align === 'right') x -= measure(text, scale);
  for (const character of text) {
    const { rows, width } = glyph(character);
    rows.forEach((row, line) => {
      for (let column = 0; column < width; column++) {
        if (row & (1 << (width - column - 1))) rect(x + column * scale, y + line * scale, scale, scale, color);
      }
    });
    x += (width + 1) * scale;
  }
}

function outline(x, y, width, height) {
  rect(x, y, width, 1);
  rect(x, y + height - 1, width, 1);
  rect(x, y + 1, 1, height - 2);
  rect(x + width - 1, y + 1, 1, height - 2);
}

function softkey(label) {
  lettering(label, 42, 42, { align: 'center' });
}

function drawHome() {
  const time = new Intl.DateTimeFormat('ru', { hour: '2-digit', minute: '2-digit' }).format(new Date());
  [2, 4, 6, 8].forEach((height, index) => rect(1 + index * 3, 9 - height, 2, height));
  outline(70, 2, 12, 7);
  rect(82, 4, 2, 3);
  rect(72, 4, 8, 3);
  lettering(time, 42, 3, { align: 'center' });
  lettering('NOKIA', 42, 17, { align: 'center', scale: 3 });
  softkey('Меню');
}

function drawMenu() {
  lettering('Меню', 2, 1);
  rect(1, 8, 82, 1);
  features.forEach(({ title }, index) => {
    const y = 11 + index * 10;
    if (menuIndex === index) rect(1, y, 77, 9);
    lettering(title, 4, y + 2, { color: menuIndex === index ? light : ink });
  });
  rect(81, 11, 1, 29);
  rect(80, 11 + menuIndex * 10, 3, 9);
  softkey('Выбрать');
}

const game = {
  columns: 26,
  rows: 12,
  body: [],
  direction: 'right',
  queue: [],
  food: null,
  score: 0,
  record: Number(readStorage('record')) || 0,
  status: 'ready',
  timer: null,
};
const directions = {
  up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0],
};
const directionKeys = {
  up: 'up', down: 'down', left: 'left', right: 'right',
  2: 'up', 4: 'left', 6: 'right', 8: 'down',
};

function updateSnakeButton() {
  const labels = { ready: 'Играть', playing: 'Пауза', paused: 'Продолжить', over: 'Сыграть снова', won: 'Сыграть снова' };
  snakeAction.textContent = labels[game.status];
}

function setFood() {
  const open = [];
  const occupied = new Set(game.body.map(cell => cell.y * game.columns + cell.x));
  for (let index = 0; index < game.columns * game.rows; index++) {
    if (!occupied.has(index)) open.push(index);
  }
  if (!open.length) {
    game.food = null;
    return;
  }
  const cell = open[Math.floor(Math.random() * open.length)];
  game.food = { x: cell % game.columns, y: Math.floor(cell / game.columns) };
}

function stopSnakeTimer() {
  clearTimeout(game.timer);
  game.timer = null;
}

function resetSnake() {
  stopSnakeTimer();
  game.body = [{ x: 7, y: 6 }, { x: 6, y: 6 }, { x: 5, y: 6 }, { x: 4, y: 6 }];
  game.direction = 'right';
  game.queue = [];
  game.score = 0;
  game.status = 'ready';
  game.food = { x: 18, y: 6 };
  updateSnakeButton();
}

function scheduleSnake() {
  game.timer = setTimeout(tickSnake, Math.max(68, 172 - game.score * 6));
}

function finishSnake(status) {
  stopSnakeTimer();
  game.status = status;
  updateSnakeButton();
  announcement.textContent = status === 'won' ? 'Победа!' : 'Игра окончена. Счёт: ' + game.score;
  render();
}

function tickSnake() {
  if (game.queue.length) game.direction = game.queue.shift();
  const [dx, dy] = directions[game.direction];
  const head = { x: game.body[0].x + dx, y: game.body[0].y + dy };
  const eating = head.x === game.food?.x && head.y === game.food?.y;
  const occupied = eating ? game.body : game.body.slice(0, -1);
  const hitsWall = head.x < 0 || head.x >= game.columns || head.y < 0 || head.y >= game.rows;
  if (hitsWall || occupied.some(cell => cell.x === head.x && cell.y === head.y)) {
    finishSnake('over');
    return;
  }
  game.body.unshift(head);
  if (eating) {
    game.score++;
    if (game.score > game.record) {
      game.record = game.score;
      writeStorage('record', game.record);
    }
    setFood();
    if (!game.food) {
      finishSnake('won');
      return;
    }
  } else {
    game.body.pop();
  }
  render();
  scheduleSnake();
}

function toggleSnake() {
  if (game.status === 'playing') {
    stopSnakeTimer();
    game.status = 'paused';
  } else {
    if (game.status !== 'paused') resetSnake();
    game.status = 'playing';
    scheduleSnake();
  }
  updateSnakeButton();
  render();
}

function steerSnake(direction) {
  const previous = game.queue.at(-1) ?? game.direction;
  const [dx, dy] = directions[direction];
  const [lastX, lastY] = directions[previous];
  if (game.queue.length < 2 && dx * lastX + dy * lastY === 0) game.queue.push(direction);
}

function drawSnake() {
  lettering('СЧ ' + game.score, 1, 0);
  lettering('РЕК ' + game.record, 82, 0, { align: 'right' });
  outline(2, 7, 80, 40);
  game.body.forEach(({ x, y }, index) => {
    const left = 3 + x * 3;
    const top = 9 + y * 3;
    rect(left, top, 3, 3);
    if (index === 0) rect(left + 1, top + 1, 1, 1, light);
  });
  if (game.food) {
    const left = 3 + game.food.x * 3;
    const top = 9 + game.food.y * 3;
    rect(left + 1, top, 1, 3);
    rect(left, top + 1, 3, 1);
  }
  const overlays = {
    ready: ['Змейка', 'Старт'], paused: ['Пауза', 'Продолжить'],
    over: ['Игра окончена', 'Снова'], won: ['Победа!', 'Снова'],
  };
  if (game.status !== 'playing') {
    const [heading, action] = overlays[game.status];
    rect(10, 16, 64, 21, light);
    outline(10, 16, 64, 21);
    lettering(heading, 42, 19, { align: 'center' });
    lettering(action, 42, 28, { align: 'center' });
  }
}

const letterGroups = {
  RU: [' ', '.,!?-1', 'АБВГ2', 'ДЕЁЖЗ3', 'ИЙКЛ4', 'МНОП5', 'РСТУ6', 'ФХЦЧ7', 'ШЩЪЫ8', 'ЬЭЮЯ9'],
  EN: [' ', '.,!?-1', 'ABC2', 'DEF3', 'GHI4', 'JKL5', 'MNO6', 'PQRS7', 'TUV8', 'WXYZ9'],
};

function updateDraft(value) {
  draft = value.slice(0, 160);
  if (smsText.value !== draft) smsText.value = draft;
  smsCount.textContent = draft.length + ' / 160';
  writeStorage('draft', draft);
  render();
}

function keypadSms(key) {
  if (key === 'select') {
    smsSaved = !smsSaved;
    lastTap = null;
    announcement.textContent = smsSaved ? 'Черновик сохранён' : 'Редактирование сообщения';
    render();
    return;
  }
  if (smsSaved && key === 'clear') {
    changeView('menu');
    return;
  }
  if (key === '#') {
    smsLanguage = smsLanguage === 'RU' ? 'EN' : 'RU';
    lastTap = null;
    render();
    return;
  }
  if (key === 'clear') {
    lastTap = null;
    updateDraft([...draft].slice(0, -1).join(''));
    return;
  }
  const group = key === '*' ? '+*/=()' : letterGroups[smsLanguage][key];
  if (!group) return;
  smsSaved = false;
  const now = performance.now();
  const cycling = group.length > 1 && lastTap?.key === key && now - lastTap.time < 900;
  if (draft.length === 160 && !cycling) return;
  const index = cycling ? (lastTap.index + 1) % group.length : 0;
  lastTap = { key, index, time: now };
  updateDraft((cycling ? draft.slice(0, -1) : draft) + group[index]);
}

function drawSms() {
  lettering(smsSaved ? 'Черновик' : 'SMS ' + smsLanguage, 1, 1);
  lettering(String(draft.length) + '/160', 83, 1, { align: 'right' });
  rect(0, 8, 84, 1);

  const lines = [''];
  const text = draft + (smsSaved ? '' : '_');
  for (const character of text) {
    const line = lines.at(-1);
    const cursorWidth = character === '_' ? 2 : 0;
    if (character === '\n') {
      lines.push('');
    } else if (measure(line + character) + cursorWidth > 81) {
      lines.push(character);
    } else {
      lines[lines.length - 1] += character;
    }
  }
  for (const [index, line] of lines.slice(-4).entries()) {
    const y = 12 + index * 7;
    const hasCursor = !smsSaved && index === Math.min(3, lines.length - 1);
    const content = hasCursor ? line.slice(0, -1) : line;
    lettering(content, 1, y);
    if (hasCursor) rect(2 + measure(content), y + 5, 3, 1);
  }
  softkey(smsSaved ? 'Правка' : 'Готово');
}

const tune = [
  [76, 2], [74, 2], [66, 4], [68, 4], [73, 2], [71, 2], [62, 4],
  [64, 4], [71, 2], [69, 2], [61, 4], [64, 4], [69, 8],
];
const beat = .112;
let audioContext;
let audioOutput;
let ringOutput;
let ringStart = null;
let ringFrame = null;
const tuneLength = tune.reduce((duration, [, beats]) => duration + beat * beats, 0);

function syncSoundButton() {
  soundToggle.setAttribute('aria-pressed', String(!muted));
  soundToggle.querySelector('span').textContent = muted ? 'Звук выключен' : 'Звук включён';
  drawIcon(soundToggle.querySelector('canvas'), muted ? 'muted' : 'sound');
  if (audioOutput) audioOutput.gain.setTargetAtTime(muted ? 0 : .3, audioContext.currentTime, .02);
}

function prepareAudio() {
  const Audio = window.AudioContext ?? window.webkitAudioContext;
  if (!Audio) return false;
  if (!audioContext) {
    audioContext = new Audio();
    audioOutput = audioContext.createGain();
    audioOutput.gain.value = muted ? 0 : .3;
    audioOutput.connect(audioContext.destination);
  }
  return true;
}

function playTune() {
  stopTune();
  try {
    if (prepareAudio()) {
      audioContext.resume().catch(() => {});
      ringOutput = audioContext.createGain();
      ringOutput.connect(audioOutput);
      let start = audioContext.currentTime + .03;
      for (const [note, beats] of tune) {
        const duration = beat * beats;
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();
        oscillator.type = 'triangle';
        oscillator.frequency.value = 440 * 2 ** ((note - 69) / 12);
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(.62, start + .012);
        envelope.gain.exponentialRampToValueAtTime(.008, start + duration * .88);
        oscillator.connect(envelope);
        envelope.connect(ringOutput);
        oscillator.start(start);
        oscillator.stop(start + duration);
        start += duration;
      }
    }
  } catch {
    ringOutput?.disconnect();
    ringOutput = null;
  }
  ringStart = performance.now() / 1000;
  ringAction.textContent = '■ Остановить';
  ringFrame = requestAnimationFrame(animateTune);
  render();
}

function stopTune() {
  if (ringFrame !== null) cancelAnimationFrame(ringFrame);
  ringFrame = null;
  ringOutput?.disconnect();
  ringOutput = null;
  ringStart = null;
  ringAction.textContent = '▶ Воспроизвести';
}

function tuneElapsed() {
  if (ringStart === null) return 0;
  return Math.max(0, performance.now() / 1000 - ringStart);
}

function animateTune() {
  if (tuneElapsed() >= tuneLength) {
    stopTune();
    render();
    return;
  }
  render();
  ringFrame = requestAnimationFrame(animateTune);
}

function toggleTune() {
  if (ringStart === null) playTune();
  else {
    stopTune();
    render();
  }
}

function drawTune() {
  lettering('Nokia Tune', 42, 2, { align: 'center' });
  const elapsed = tuneElapsed();
  let time = 0;
  let index = 0;
  while (index < tune.length - 1 && time + tune[index][1] * beat < elapsed) {
    time += tune[index][1] * beat;
    index++;
  }
  for (let bar = 0; bar < 15; bar++) {
    const idle = ringStart === null;
    const note = tune[index][0];
    const wave = Math.abs(Math.sin(bar * .7 + elapsed * 16));
    const falloff = Math.max(.19, 1 - (elapsed - time) / (tune[index][1] * beat));
    const height = idle ? 3 + Math.round(7 * Math.sin((bar + 1) * Math.PI / 16) ** 2)
      : 3 + Math.round((3 + (note - 61) * .8) * (wave * .7 + .3) * falloff);
    rect(5 + bar * 5, 31 - height, 3, height);
  }
  rect(5, 36, 73, 1, '#839653');
  if (ringStart !== null) rect(5, 36, Math.floor(73 * elapsed / tuneLength), 1);
  softkey(ringStart === null ? 'Пуск' : 'Стоп');
}

function render() {
  pixels.clearRect(0, 0, lcd.width, lcd.height);
  if (view === 'home') drawHome();
  if (view === 'menu') drawMenu();
  if (view === 'snake') drawSnake();
  if (view === 'sms') drawSms();
  if (view === 'ring') drawTune();
}

function changeView(next) {
  if (next === view) return;
  if (view === 'snake') stopSnakeTimer();
  if (view === 'ring') stopTune();
  if (next === 'snake') resetSnake();
  if (next === 'sms') {
    lastTap = null;
    smsSaved = false;
  }
  view = next;
  shortcuts.hidden = !['home', 'menu'].includes(view);
  snakeControls.hidden = view !== 'snake';
  smsControls.hidden = view !== 'sms';
  ringControls.hidden = view !== 'ring';
  for (const button of featureButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  }
  const title = features.find(feature => feature.view === view)?.title ?? (view === 'menu' ? 'Меню' : 'Главный экран');
  lcd.setAttribute('aria-label', 'Экран телефона. ' + title);
  announcement.textContent = title;
  render();
}

function press(key) {
  if (key === 'back' || (key === 'clear' && view !== 'sms')) {
    changeView(['home', 'menu'].includes(view) ? 'home' : 'menu');
    return;
  }
  if (view === 'home' && ['select', 'up', 'down'].includes(key)) {
    changeView('menu');
  } else if (view === 'menu') {
    if (key === 'select') changeView(features[menuIndex].view);
    else if (['up', 'left', '2', 'down', 'right', '8'].includes(key)) {
      const step = ['up', 'left', '2'].includes(key) ? -1 : 1;
      menuIndex = (menuIndex + step + features.length) % features.length;
      announcement.textContent = features[menuIndex].title;
      render();
    }
  } else if (view === 'snake') {
    if (key === 'select') toggleSnake();
    else if (directionKeys[key] && game.status === 'playing') steerSnake(directionKeys[key]);
  } else if (view === 'sms') {
    keypadSms(key);
  } else if (view === 'ring' && key === 'select') {
    toggleTune();
  }
}

for (const [key, button] of phoneKeys) {
  button.addEventListener('click', event => {
    if (event.detail) button.blur();
    press(key);
  });
}

for (const button of featureButtons) {
  button.addEventListener('click', event => {
    if (event.detail) button.blur();
    menuIndex = features.findIndex(feature => feature.view === button.dataset.view);
    changeView(button.dataset.view);
  });
}

snakeAction.addEventListener('click', event => {
  if (event.detail) snakeAction.blur();
  toggleSnake();
});
ringAction.addEventListener('click', event => {
  if (event.detail) ringAction.blur();
  toggleTune();
});
soundToggle.addEventListener('click', event => {
  if (event.detail) soundToggle.blur();
  muted = !muted;
  writeStorage('mute', muted);
  syncSoundButton();
});

smsText.value = draft;
smsCount.textContent = draft.length + ' / 160';
smsText.addEventListener('input', () => {
  lastTap = null;
  smsSaved = false;
  updateDraft(smsText.value);
});

const keyboard = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  Enter: 'select', Escape: 'back', Backspace: 'clear', Delete: 'clear',
};

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if (event.target === smsText && event.key !== 'Escape') return;
  if (event.target.closest?.('button') && ['Enter', ' '].includes(event.key)) return;

  const key = keyboard[event.key] ?? (/^[0-9*#]$/.test(event.key) ? event.key : null);
  if (view === 'sms' && !key && [...event.key].length === 1) {
    event.preventDefault();
    lastTap = null;
    smsSaved = false;
    if (draft.length + event.key.length <= 160) updateDraft(draft + event.key);
    return;
  }
  if (!key) return;
  event.preventDefault();
  if (event.repeat && ['select', 'back'].includes(key)) return;
  const physical = phoneKeys.get(key === 'back' ? 'clear' : key)
    ?? (view === 'snake' ? phoneKeys.get(key === 'left' ? '4' : key === 'right' ? '6' : '') : null);
  physical?.classList.add('is-pressed');
  press(key);
});

document.addEventListener('keyup', () => {
  for (const button of phoneKeys.values()) button.classList.remove('is-pressed');
});
window.addEventListener('blur', () => {
  for (const button of phoneKeys.values()) button.classList.remove('is-pressed');
  if (view === 'snake' && game.status === 'playing') toggleSnake();
});

syncSoundButton();
render();
setInterval(() => {
  if (view === 'home') render();
}, 10000);
