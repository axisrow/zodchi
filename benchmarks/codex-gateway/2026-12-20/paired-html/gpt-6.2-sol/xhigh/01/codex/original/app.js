const screen = document.querySelector('#screen');
const lcd = screen.getContext('2d');
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const phoneKeys = [...document.querySelectorAll('[data-key]')];
const status = document.querySelector('#screen-status');
const soundButton = document.querySelector('#sound');
const soundLabel = document.querySelector('#sound-label');
const message = document.querySelector('#message');
const messageCount = document.querySelector('#message-count');
const playButton = document.querySelector('#play');
const playIcon = document.querySelector('#play-icon');
const playLabel = document.querySelector('#play-label');
const playStatus = document.querySelector('#play-status');

const modes = ['snake', 'sms', 'ring'];
const modeNames = { snake: 'Змейка', sms: 'Сообщения', ring: 'Рингтон' };
const lcdInk = '#283e25';
const lcdDim = '#526944';
const lcdGhost = '#536b3e40';
let mode = 'snake';
let menuIndex = 0;

// Each base-32 digit represents a row of five LCD pixels.
const font = {
  ' ': '0000000', A: 'ehhvhhh', B: 'uhhuhhu', C: 'fgggggf', D: 'uhhhhhu',
  E: 'vgguggv', F: 'vgguggg', G: 'fggnhhf', H: 'hhhvhhh', I: 'e44444e',
  J: '7222iic', K: 'hikokih', L: 'ggggggv', M: 'hrllhhh', N: 'hpljhhh',
  O: 'ehhhhhe', P: 'uhhuggg', Q: 'ehhhlie', R: 'uhhuikh', S: 'fgge11u',
  T: 'v444444', U: 'hhhhhhe', V: 'hhhhaa4', W: 'hhhllrh', X: 'hha4ahh',
  Y: 'hha4444', Z: 'v1248gv',
  '0': 'ehjlphe', '1': '4c4444e', '2': 'eh1248v', '3': 'u11611u',
  '4': '26aiv22', '5': 'vggu11u', '6': 'e8guhhe', '7': 'v124888',
  '8': 'ehhehhe', '9': 'ehhf12e',
  'Б': 'vgguhhu', 'Г': 'vgggggg', 'Д': 'eaaaahv', 'Ж': 'llaeall',
  'З': 'u11611u', 'И': 'hjlphhh', 'Й': 'ahjlphh', 'Л': '799999h',
  'П': 'vhhhhhh', 'У': 'hhhf12s', 'Ф': '4ellle4', 'Ц': 'hhhhhv1',
  'Ч': 'hhhf111', 'Ш': 'llllllv', 'Щ': 'lllllv1', 'Ъ': 'ogsiiis',
  'Ы': 'hhlrrrl', 'Ь': 'ggguhhu', 'Э': 'uh17hhu', 'Ю': 'illtlli',
  'Я': 'fhhf59h', 'Ё': 'avggugv',
  '.': '00000cc', ',': '00000c8', '!': '4444404', '?': 'eh12404',
  '-': '000v000', '+': '044v440', ':': '00c00c0', '/': '112488g',
  '*': '0lavea0', '#': '0avava0', '…': '000000l',
  '(': '2488842', ')': '8422248', '□': 'vhhhhhv',
};
const similarLetters = {
  А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O',
  Р: 'P', С: 'C', Т: 'T', Х: 'X',
};

function pixels(x, y, width, height, color = lcdInk) {
  lcd.fillStyle = color;
  lcd.fillRect(x, y, width, height);
}

function write(value, x, y, scale = 1, color = lcdInk) {
  let offset = x;
  for (const letter of String(value).toUpperCase()) {
    const glyph = font[similarLetters[letter] || letter] || font['□'];
    for (let row = 0; row < 7; row += 1) {
      const tiles = Number.parseInt(glyph[row], 32);
      for (let column = 0; column < 5; column += 1) {
        if (tiles & (16 >> column)) pixels(offset + column * scale, y + row * scale, scale, scale, color);
      }
    }
    offset += 6 * scale;
  }
}

function center(value, y, scale = 1, color = lcdInk) {
  const width = (Array.from(value.toUpperCase()).length * 6 - 1) * scale;
  write(value, Math.floor((screen.width - width) / 2), y, scale, color);
}

function topLine(title) {
  pixels(4, 9, 2, 2);
  pixels(7, 7, 2, 4);
  pixels(10, 5, 2, 6);
  pixels(13, 3, 2, 8);
  pixels(94, 4, 13, 7);
  pixels(107, 6, 2, 3);
  lcd.clearRect(95, 5, 11, 5);
  pixels(96, 6, 8, 3);
  center(title, 4);
  pixels(4, 14, 104, 1, lcdGhost);
}

function readLocal(key, fallback) {
  try {
    return localStorage.getItem('nokia3310-' + key) ?? fallback;
  } catch {
    return fallback;
  }
}

function saveLocal(key, value) {
  try {
    localStorage.setItem('nokia3310-' + key, value);
  } catch {
    // The app still works when storage is disabled.
  }
}

let best = Math.max(0, Number(readLocal('best', 0)) || 0);
let soundOn = readLocal('sound', 'on') === 'on';

function updateSound() {
  soundButton.setAttribute('aria-pressed', String(soundOn));
  soundLabel.textContent = soundOn ? 'Звук включён' : 'Звук выключен';
  if (audioOutput) audioOutput.gain.setValueAtTime(soundOn ? 1 : 0, audioContext.currentTime);
}

const board = { columns: 24, rows: 11, x: 8, y: 17, tile: 4 };
const directions = {
  up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
  left: { x: -1, y: 0 }, right: { x: 1, y: 0 },
};
const directionKeys = {
  up: 'up', down: 'down', left: 'left', right: 'right',
  2: 'up', 4: 'left', 6: 'right', 8: 'down',
};
let gameState = 'ready';
let snake = [];
let direction = directions.right;
let nextDirection = null;
let food = null;
let score = 0;
let snakeTimer = null;

function drawSnake() {
  if (gameState === 'ready') {
    topLine('СЧЁТ 00');
    center('ЗМЕЙКА', 22, 2);
    pixels(28, 48, 12, 4);
    pixels(36, 44, 4, 4);
    pixels(36, 41, 16, 4);
    pixels(48, 45, 4, 8);
    pixels(52, 50, 16, 4);
    pixels(66, 46, 8, 8);
    lcd.clearRect(71, 48, 1, 1);
    pixels(82, 46, 3, 7);
    pixels(80, 48, 7, 3);
    center('OK - СТАРТ', 62);
    return;
  }

  topLine('СЧЁТ ' + String(score).padStart(2, '0'));
  pixels(board.x - 1, board.y - 1, board.columns * board.tile + 2, board.rows * board.tile + 2, lcdGhost);
  lcd.clearRect(board.x, board.y, board.columns * board.tile, board.rows * board.tile);
  snake.forEach((part, index) => {
    const x = board.x + part.x * board.tile;
    const y = board.y + part.y * board.tile;
    pixels(x, y, 4, 4, index ? lcdDim : lcdInk);
    if (!index) lcd.clearRect(x + 2, y + 1, 1, 1);
  });

  if (food) {
    const x = board.x + food.x * board.tile;
    const y = board.y + food.y * board.tile;
    pixels(x + 1, y, 2, 4);
    pixels(x, y + 1, 4, 2);
  }

  if (gameState === 'running') {
    center('РЕКОРД ' + best, 64, 1, lcdDim);
    return;
  }

  const title = { paused: 'ПАУЗА', lost: 'КОНЕЦ ИГРЫ', won: 'ПОБЕДА' }[gameState];
  lcd.clearRect(11, 28, 90, 23);
  pixels(11, 28, 90, 1, lcdDim);
  pixels(11, 50, 90, 1, lcdDim);
  center(title, 32);
  center(gameState === 'paused' ? 'OK - ДАЛЕЕ' : 'OK - ЗАНОВО', 42);
  center('РЕКОРД ' + best, 64, 1, lcdDim);
}

function placeFood() {
  const empty = [];
  for (let y = 0; y < board.rows; y += 1) {
    for (let x = 0; x < board.columns; x += 1) {
      if (!snake.some(part => part.x === x && part.y === y)) empty.push({ x, y });
    }
  }
  return empty[Math.floor(Math.random() * empty.length)] ?? null;
}

function stopSnakeTimer() {
  window.clearInterval(snakeTimer);
  snakeTimer = null;
}

function runSnake() {
  gameState = 'running';
  status.textContent = 'Игра началась. Управляйте стрелками или клавишами 2, 4, 6 и 8.';
  snakeTimer = window.setInterval(stepSnake, 155);
}

function startSnake() {
  stopSnakeTimer();
  snake = [{ x: 9, y: 5 }, { x: 8, y: 5 }, { x: 7, y: 5 }, { x: 6, y: 5 }];
  score = 0;
  direction = directions.right;
  nextDirection = null;
  food = placeFood();
  runSnake();
}

function finishSnake(result) {
  stopSnakeTimer();
  gameState = result;
  status.textContent = (result === 'won' ? 'Победа.' : 'Игра окончена.') + ' Счёт ' + score + '. Рекорд ' + best + '.';
  drawScreen();
}

function stepSnake() {
  if (nextDirection) direction = nextDirection;
  nextDirection = null;
  const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  const eating = head.x === food.x && head.y === food.y;
  const body = eating ? snake : snake.slice(0, -1);

  if (head.x < 0 || head.x >= board.columns || head.y < 0 || head.y >= board.rows ||
      body.some(part => part.x === head.x && part.y === head.y)) {
    finishSnake('lost');
    return;
  }

  snake.unshift(head);
  if (eating) {
    score += 1;
    if (score > best) {
      best = score;
      saveLocal('best', best);
    }
    food = placeFood();
    if (!food) {
      finishSnake('won');
      return;
    }
  } else {
    snake.pop();
  }
  drawScreen();
}

function turnSnake(key) {
  const turn = directions[key];
  if (gameState === 'running' && !nextDirection &&
      turn.x !== -direction.x && turn.y !== -direction.y) {
    nextDirection = turn;
  }
}

const letterSets = {
  ABC: { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ' },
  АБВ: { 2: 'АБВГ', 3: 'ДЕЁЖЗ', 4: 'ИЙКЛ', 5: 'МНОП', 6: 'РСТУ', 7: 'ФХЦЧ', 8: 'ШЩЪЫ', 9: 'ЬЭЮЯ' },
};
const punctuation = { 1: '.,!?-1', '*': '+()/:*', 0: ' ' };
let language = 'ABC';
let recentTap = null;
let smsSaved = false;
message.value = readLocal('sms', '').slice(0, message.maxLength);
messageCount.value = message.value.length + ' / ' + message.maxLength;

function drawSms() {
  topLine('SMS ' + language);
  if (smsSaved) {
    center('СОХРАНЕНО', 29, 1);
    center('OK - ПРАВКА', 48, 1);
    return;
  }

  const columns = 17;
  const rows = 4;
  const caret = message.selectionStart;
  let caretRow = 0;
  let caretColumn = 0;
  let offset = 0;
  const lines = [''];

  for (const char of message.value) {
    if (char === '\n') {
      lines.push('');
      offset += char.length;
    } else {
      if (Array.from(lines.at(-1)).length >= columns) lines.push('');
      lines[lines.length - 1] += char.toUpperCase().length > 1 ? '□' : char;
      offset += char.length;
    }
    if (offset <= caret) {
      caretRow = lines.length - 1;
      caretColumn = Array.from(lines.at(-1)).length;
    }
  }

  const firstRow = Math.max(0, caretRow - rows + 1);
  if (message.value) {
    lines.slice(firstRow, firstRow + rows).forEach((line, index) => write(line, 5, 19 + index * 9));
  } else {
    write('ТЕКСТ SMS', 5, 19, 1, lcdDim);
  }
  pixels(5 + caretColumn * 6, 19 + (caretRow - firstRow) * 9, 1, 7);
  pixels(4, 57, 104, 1, lcdGhost);
  write('ГОТОВО', 5, 62);
  const count = String(message.value.length) + '/160';
  write(count, 108 - count.length * 6, 62, 1, lcdDim);
}

function updateMessage() {
  smsSaved = false;
  messageCount.value = message.value.length + ' / ' + message.maxLength;
  saveLocal('sms', message.value);
  if (mode === 'sms') drawScreen();
}

function editWithKey(key) {
  const letters = letterSets[language][key] || punctuation[key];
  if (!letters) return;
  const now = performance.now();
  const end = message.selectionEnd;
  const cycling = letters.length > 1 && recentTap?.key === key && recentTap.end === end &&
    message.selectionStart === end && now - recentTap.time < 900;
  const start = cycling ? end - 1 : message.selectionStart;
  if (message.value.length - (end - start) >= message.maxLength) return;

  const index = cycling ? (recentTap.index + 1) % letters.length : 0;
  message.setRangeText(letters[index], start, end, 'end');
  recentTap = { key, index, end: start + 1, time: now };
  updateMessage();
}

function clearCharacter() {
  const end = message.selectionEnd;
  let start = message.selectionStart;
  if (start === end && start > 0) {
    const previous = Array.from(message.value.slice(0, start)).at(-1);
    start -= previous.length;
  }
  recentTap = null;
  message.setRangeText('', start, end, 'end');
  updateMessage();
}

const tune = [
  [659.25, 1], [587.33, 1], [369.99, 2], [415.3, 2],
  [554.37, 1], [493.88, 1], [293.66, 2], [329.63, 2],
  [493.88, 1], [440, 1], [277.18, 2], [329.63, 2], [440, 4],
];
const beat = .137;
const tuneLength = tune.reduce((length, note) => length + note[1] * beat, 0);
let audioContext = null;
let audioOutput = null;
let playing = false;
let ringStart = 0;
let ringElapsed = 0;
let frame = null;

function drawRing() {
  topLine('МЕЛОДИЯ');
  center('NOKIA TUNE', 19);

  let noteStart = 0;
  tune.forEach(([frequency, length], index) => {
    const duration = length * beat;
    const active = playing && ringElapsed >= noteStart && ringElapsed < noteStart + duration;
    const pulse = active ? 4 * (1 - (ringElapsed - noteStart) / duration) : 0;
    const height = Math.round(5 + (frequency - 270) / 30 + pulse);
    const color = active ? lcdInk : noteStart < ringElapsed ? lcdDim : lcdGhost;
    const x = 6 + index * 8;
    pixels(x, 47 - height, 5, height, color);
    if (active) pixels(x - 1, 49, 7, 2, lcdInk);
    noteStart += duration;
  });

  pixels(5, 54, 102, 2, lcdGhost);
  pixels(5, 54, Math.floor(102 * ringElapsed / tuneLength), 2);
  center(playing ? 'OK - СТОП' : 'OK - ПУСК', 62);
}

function playTuneAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;

  try {
    audioContext ??= new Audio();
    audioContext.resume().catch(() => {});
    audioOutput = audioContext.createGain();
    audioOutput.connect(audioContext.destination);
    updateSound();

    let noteTime = audioContext.currentTime + .025;
    for (const [frequency, length] of tune) {
      const oscillator = audioContext.createOscillator();
      const envelope = audioContext.createGain();
      const duration = length * beat;
      oscillator.type = 'triangle';
      oscillator.frequency.value = frequency;
      envelope.gain.setValueAtTime(0, noteTime);
      envelope.gain.linearRampToValueAtTime(.17, noteTime + .009);
      envelope.gain.setValueAtTime(.14, noteTime + duration * .7);
      envelope.gain.linearRampToValueAtTime(0, noteTime + duration * .94);
      oscillator.connect(envelope);
      envelope.connect(audioOutput);
      oscillator.start(noteTime);
      oscillator.stop(noteTime + duration);
      noteTime += duration;
    }
  } catch {
    // Keep the visualizer available if the audio device fails.
  }
}

function updatePlayback(label) {
  playIcon.textContent = playing ? '■' : '▶';
  playLabel.textContent = playing ? 'Остановить' : 'Воспроизвести';
  playStatus.textContent = label;
}

function stopTune(completed = false) {
  window.cancelAnimationFrame(frame);
  frame = null;
  audioOutput?.disconnect();
  audioOutput = null;
  playing = false;
  ringElapsed = completed ? tuneLength : 0;
  updatePlayback('Nokia Tune');
  if (mode === 'ring') drawScreen();
}

function animateTune(now) {
  ringElapsed = Math.max(0, Math.min(tuneLength, (now - ringStart) / 1000));
  if (ringElapsed >= tuneLength) {
    stopTune(true);
  } else {
    drawScreen();
    frame = window.requestAnimationFrame(animateTune);
  }
}

function startTune() {
  ringElapsed = 0;
  ringStart = performance.now();
  playing = true;
  updatePlayback('Играет Nokia Tune');
  playTuneAudio();
  drawScreen();
  frame = window.requestAnimationFrame(animateTune);
}

function drawMenu() {
  topLine('МЕНЮ');
  const options = ['ЗМЕЙКА', 'СООБЩЕНИЯ', 'РИНГТОН'];
  options.forEach((option, index) => {
    const y = 19 + index * 12;
    if (index === menuIndex) pixels(4, y - 1, 104, 9, lcdGhost);
    write(option, 12, y);
  });
  center('OK - ВЫБОР', 62);
}

function drawScreen() {
  lcd.clearRect(0, 0, screen.width, screen.height);
  if (mode === 'snake') drawSnake();
  if (mode === 'sms') drawSms();
  if (mode === 'ring') drawRing();
  if (mode === 'menu') drawMenu();
}

function showMode(nextMode) {
  if (mode === nextMode) return;
  if (mode === 'snake') {
    stopSnakeTimer();
    gameState = 'ready';
  }
  if (mode === 'ring') stopTune();
  if (mode === 'sms') {
    recentTap = null;
    smsSaved = false;
  }

  mode = nextMode;
  if (mode !== 'menu') menuIndex = modes.indexOf(mode);
  for (const button of modeButtons) {
    const selected = button.dataset.mode === mode;
    button.setAttribute('aria-pressed', String(selected));
    document.querySelector('#' + button.dataset.mode + '-tools').hidden = !selected;
  }
  screen.classList.toggle('is-snake', mode === 'snake');
  status.textContent = modeNames[mode] || 'Меню телефона. Выберите режим стрелками.';
  drawScreen();
}

function handlePhoneKey(key) {
  if (mode === 'menu') {
    if (key === 'ok') showMode(modes[menuIndex]);
    if (key === '1' || key === '2' || key === '3') showMode(modes[Number(key) - 1]);
    if (key === 'up' || key === 'down') {
      menuIndex = (menuIndex + (key === 'up' ? -1 : 1) + modes.length) % modes.length;
      status.textContent = modeNames[modes[menuIndex]];
      drawScreen();
    }
    return;
  }

  if (mode === 'snake') {
    if (key === 'ok') {
      if (gameState === 'running') {
        stopSnakeTimer();
        gameState = 'paused';
        status.textContent = 'Пауза.';
      } else if (gameState === 'paused') {
        runSnake();
      } else {
        startSnake();
      }
    } else if (key === 'clear') {
      if (gameState === 'ready') {
        showMode('menu');
      } else {
        stopSnakeTimer();
        gameState = 'ready';
        status.textContent = 'Змейка. Нажмите OK для новой игры.';
      }
    } else if (directionKeys[key]) {
      turnSnake(directionKeys[key]);
    }
  }

  if (mode === 'sms') {
    if (key === 'ok') {
      smsSaved = !smsSaved;
      recentTap = null;
      status.textContent = smsSaved ? 'Черновик сохранён.' : 'Редактирование сообщения.';
    } else if (key === 'clear') {
      if (smsSaved || !message.value) showMode('menu');
      else clearCharacter();
    } else if (key === '#') {
      language = language === 'ABC' ? 'АБВ' : 'ABC';
      recentTap = null;
      smsSaved = false;
    } else if (key === 'up' || key === 'down') {
      const position = Math.max(0, Math.min(message.value.length, message.selectionStart + (key === 'up' ? -17 : 17)));
      message.setSelectionRange(position, position);
      recentTap = null;
    } else {
      editWithKey(key);
    }
  }

  if (mode === 'ring') {
    if (key === 'ok') {
      if (playing) stopTune();
      else startTune();
    } else if (key === 'clear') {
      if (playing) stopTune();
      else showMode('menu');
    }
  }

  drawScreen();
}

for (const button of modeButtons) {
  button.addEventListener('click', event => {
    showMode(button.dataset.mode);
    if (mode === 'sms' && !window.matchMedia('(pointer: coarse)').matches) {
      message.focus({ preventScroll: true });
    } else if (event.detail === 0) {
      document.querySelector('[data-key="ok"]').focus({ preventScroll: true });
    }
  });
}

for (const button of phoneKeys) {
  button.addEventListener('click', () => handlePhoneKey(button.dataset.key));
}

message.addEventListener('input', () => {
  recentTap = null;
  updateMessage();
});

message.addEventListener('select', () => {
  if (mode === 'sms') drawScreen();
});

message.addEventListener('keyup', () => {
  if (mode === 'sms') drawScreen();
});

message.addEventListener('click', drawScreen);

soundButton.addEventListener('click', () => {
  soundOn = !soundOn;
  saveLocal('sound', soundOn ? 'on' : 'off');
  updateSound();
});

playButton.addEventListener('click', () => handlePhoneKey('ok'));

const keyboardKeys = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right', Enter: 'ok', ' ': 'ok',
  Backspace: 'clear', 0: '0', 1: '1', 2: '2', 3: '3', 4: '4', 5: '5',
  6: '6', 7: '7', 8: '8', 9: '9', '*': '*', '#': '#',
};

document.addEventListener('keydown', event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  if (event.key === 'Escape') {
    if (mode !== 'menu') {
      event.preventDefault();
      showMode('menu');
      document.querySelector('[data-key="ok"]').focus({ preventScroll: true });
    }
    return;
  }
  if (event.target === message) return;
  const key = keyboardKeys[event.key] || keyboardKeys[event.key.toLowerCase()];
  if (!key || (mode !== 'snake' && ['w', 'a', 's', 'd'].includes(event.key.toLowerCase()))) return;
  if (key === 'ok' && event.target instanceof HTMLButtonElement && event.target.matches(':focus-visible')) return;
  event.preventDefault();
  if (event.repeat && (key === 'ok' || mode === 'sms' && key !== 'clear')) return;
  handlePhoneKey(key);
  const phoneKey = phoneKeys.find(button => button.dataset.key === key);
  if (phoneKey) {
    phoneKey.classList.add('is-pressed');
    window.setTimeout(() => phoneKey.classList.remove('is-pressed'), 110);
  }
});

let touchStart = null;
screen.addEventListener('pointerdown', event => {
  if (mode !== 'snake' || event.pointerType === 'mouse') return;
  touchStart = { x: event.clientX, y: event.clientY };
  screen.setPointerCapture(event.pointerId);
});

screen.addEventListener('pointerup', event => {
  if (!touchStart) return;
  const x = event.clientX - touchStart.x;
  const y = event.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(x), Math.abs(y)) < 10) return;
  turnSnake(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'));
});

screen.addEventListener('pointercancel', () => { touchStart = null; });

document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'snake' && gameState === 'running') handlePhoneKey('ok');
});

screen.classList.toggle('is-snake', mode === 'snake');
updateSound();
drawScreen();
