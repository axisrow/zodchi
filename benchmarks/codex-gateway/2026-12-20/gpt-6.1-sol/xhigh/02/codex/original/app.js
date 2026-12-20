(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const screen = $('#phone-screen');
  const ctx = screen.getContext('2d');
  const LCD = '#a5b480';
  const INK = '#293b28';
  const modes = ['snake', 'sms', 'ringtone'];
  let mode = 'snake';
  let toastTimer;

  // Every letter is drawn by hand on the same tiny LCD pixel grid.
  const glyphs = {
    ' ': '000000000000000', '0': '111101101101111', '1': '010110010010111',
    '2': '110001111100111', '3': '110001110001110', '4': '101101111001001',
    '5': '111100110001110', '6': '011100111101111', '7': '111001010010010',
    '8': '111101111101111', '9': '111101111001110',
    A: '010101111101101', B: '110101110101110', C: '011100100100011',
    D: '110101101101110', E: '111100110100111', F: '111100110100100',
    G: '011100101101011', H: '101101111101101', I: '111010010010111',
    J: '001001001101010', K: '101101110101101', L: '100100100100111',
    M: '101111111101101', N: '101111111111101', O: '010101101101010',
    P: '110101110100100', Q: '010101101111011', R: '110101110101101',
    S: '011100010001110', T: '111010010010010', U: '101101101101111',
    V: '101101101101010', W: '101101111111101', X: '101101010101101',
    Y: '101101010010010', Z: '111001010100111',
    А: '010101111101101', Б: '111100110101110', В: '110101110101110',
    Г: '111100100100100', Д: '011101101111101', Е: '111100110100111',
    Ё: '101000111110111', Ж: '101111010111101', З: '110001010001110',
    И: '101101111101101', Й: '010101111101101', К: '101101110101101',
    Л: '011101101101101', М: '101111111101101', Н: '101101111101101',
    О: '010101101101010', П: '111101101101101', Р: '110101110100100',
    С: '011100100100011', Т: '111010010010010', У: '101101011001110',
    Ф: '010111111111010', Х: '101101010101101', Ц: '101101101111001',
    Ч: '101101111001001', Ш: '101101111111111', Щ: '101101111111001',
    Ъ: '110010011011011', Ы: '101101111111111', Ь: '100100110101110',
    Э: '110001011001110', Ю: '101111111111101', Я: '011101011101101',
    '.': '000000000000010', ',': '000000000010100', ':': '000010000010000',
    '!': '010010010000010', '?': '110001010000010', '-': '000000111000000',
    '+': '000010111010000', '/': '001001010100100', '>': '100010001010100',
    '<': '001010100010001', '(': '001010010010001', ')': '100010010010100',
    '#': '101111101111101', '_': '000000000000111', '♥': '101111111010000',
    '*': '000101010101000', '=': '000111000111000', '♪': '011010010110110',
  };

  function pixels(text, x, y, scale = 1, color = INK) {
    ctx.fillStyle = color;
    [...text.toUpperCase()].forEach((letter, index) => {
      const bits = glyphs[letter] || glyphs['?'];
      for (let i = 0; i < 15; i++) {
        if (bits[i] === '1') ctx.fillRect(x + (index * 4 + i % 3) * scale, y + Math.floor(i / 3) * scale, scale, scale);
      }
    });
  }

  function centered(text, y, scale = 1) {
    pixels(text, Math.floor((84 - (text.length * 4 - 1) * scale) / 2), y, scale);
  }

  function clearScreen() {
    ctx.fillStyle = LCD;
    ctx.fillRect(0, 0, 84, 48);
    ctx.fillStyle = INK;
  }

  function lcdHeader(title) {
    for (let i = 0; i < 4; i++) ctx.fillRect(2 + i * 2, 6 - i, 1, i + 1);
    centered(title, 2);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.strokeRect(74.5, 2.5, 7, 4);
    ctx.fillRect(82, 4, 1, 2);
    ctx.fillRect(76, 4, 5, 2);
    ctx.globalAlpha = .4;
    ctx.fillRect(1, 9, 82, 1);
    ctx.globalAlpha = 1;
  }

  function notify(message) {
    clearTimeout(toastTimer);
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 2600);
  }

  // Sound is created locally: no recordings, downloads, or network requests.
  let audio;
  let masterGain;
  let soundEnabled = false;
  let audioWarningShown = false;

  function getAudio() {
    try {
      if (!audio) {
        const AudioEngine = window.AudioContext || window.webkitAudioContext;
        if (!AudioEngine) return null;
        audio = new AudioEngine();
        masterGain = audio.createGain();
        masterGain.gain.value = soundEnabled ? .7 : 0;
        masterGain.connect(audio.destination);
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {
        if (!audioWarningShown) {
          audioWarningShown = true;
          notify('Браузер приостановил звук. Нажмите кнопку звука ещё раз.');
        }
      });
      return audio;
    } catch {
      return null;
    }
  }

  function setSound(enabled) {
    soundEnabled = enabled;
    const toggle = $('#sound-toggle');
    toggle.setAttribute('aria-pressed', String(enabled));
    toggle.querySelector('span').textContent = enabled ? 'Звук включён' : 'Звук выключен';
    toggle.querySelector('svg').innerHTML = enabled
      ? '<path d="M9 4 5 7H2v6h3l4 3zM13 7a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>'
      : '<path d="M9 4 5 7H2v6h3l4 3zM13 7l5 6m0-6-5 6"/>';
    if (enabled) getAudio();
    if (masterGain) masterGain.gain.setTargetAtTime(enabled ? .7 : 0, audio.currentTime, .02);
  }

  function tone(frequency, duration = .065, volume = .035, at) {
    if (!soundEnabled) return null;
    const engine = getAudio();
    if (!engine) return null;
    const start = at ?? engine.currentTime;
    const oscillator = engine.createOscillator();
    const gain = engine.createGain();
    oscillator.type = 'square';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0, start);
    const attack = Math.min(.004, duration / 3);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    gain.gain.setValueAtTime(volume, start + Math.max(attack, duration - .018));
    gain.gain.linearRampToValueAtTime(0, start + duration);
    oscillator.connect(gain);
    gain.connect(masterGain);
    oscillator.start(start);
    oscillator.stop(start + duration + .01);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
    return oscillator;
  }

  function keyTone(key) {
    const order = '123456789*0#';
    const position = order.indexOf(key);
    if (position < 0) { tone(880, .04, .018); return; }
    tone([697, 770, 852, 941][Math.floor(position / 3)], .06, .012);
    tone([1209, 1336, 1477][position % 3], .06, .012);
  }

  $('#sound-toggle').addEventListener('click', () => {
    setSound(!soundEnabled);
    if (soundEnabled) keyTone('5');
  });

  // Snake II keeps its original wraparound edges. Only your own tail is fatal.
  let best = 0;
  try { best = Math.max(0, parseInt(localStorage.getItem('nokia3310-best'), 10) || 0); } catch { /* Storage can be unavailable in private browsers. */ }
  let snake = [];
  let direction = {x: 1, y: 0};
  let queuedDirection = direction;
  let turnQueued = false;
  let food = {x: 20, y: 5};
  let score = 0;
  let gameState = 'ready';
  let gameTimer;
  const columns = 28;
  const rows = 11;

  function updateBest() {
    $('#best-score').textContent = String(best).padStart(3, '0');
  }

  function updateGameButton() {
    const labels = {ready: 'Начать игру', running: 'Пауза', paused: 'Продолжить игру', over: 'Сыграть ещё раз', won: 'Сыграть ещё раз'};
    $('#snake-action span').textContent = labels[gameState];
    $('#snake-help').textContent = gameState === 'running'
      ? 'Пробел — пауза. Края экрана не помеха: проходите насквозь.'
      : gameState === 'over' ? `Ваш счёт: ${score}. Ещё одна попытка?`
      : gameState === 'won' ? 'Невероятно! Весь экран ваш. Это победа.'
      : 'Без скачиваний. Без сохранений. Кроме рекорда.';
  }

  function resetGame() {
    clearInterval(gameTimer);
    snake = [{x: 10, y: 5}, {x: 9, y: 5}, {x: 8, y: 5}, {x: 7, y: 5}, {x: 6, y: 5}];
    direction = {x: 1, y: 0};
    queuedDirection = direction;
    turnQueued = false;
    food = {x: 20, y: 5};
    score = 0;
    gameState = 'ready';
    updateGameButton();
  }

  function armGameTimer() {
    clearInterval(gameTimer);
    gameTimer = setInterval(stepGame, Math.max(75, 160 - Math.floor(score / 50) * 10));
  }

  function gameAction() {
    if (gameState === 'running') {
      gameState = 'paused';
      clearInterval(gameTimer);
    } else {
      if (['ready', 'over', 'won'].includes(gameState)) resetGame();
      gameState = 'running';
      armGameTimer();
    }
    updateGameButton();
    drawScreen();
  }

  function moveSnake(name) {
    if (gameState === 'over' || gameState === 'won' || gameState === 'paused') return;
    if (gameState === 'ready') gameAction();
    const next = {up: {x: 0, y: -1}, down: {x: 0, y: 1}, left: {x: -1, y: 0}, right: {x: 1, y: 0}}[name];
    if (!next || turnQueued || (next.x === -direction.x && next.y === -direction.y)) return;
    queuedDirection = next;
    turnQueued = true;
  }

  function finishGame(won = false) {
    gameState = won ? 'won' : 'over';
    clearInterval(gameTimer);
    tone(won ? 1320 : 160, .22, .025);
    updateGameButton();
    drawScreen();
  }

  function stepGame() {
    if (gameState !== 'running' || mode !== 'snake') return;
    direction = queuedDirection;
    turnQueued = false;
    const head = {x: (snake[0].x + direction.x + columns) % columns, y: (snake[0].y + direction.y + rows) % rows};
    const eating = head.x === food.x && head.y === food.y;
    const occupied = eating ? snake : snake.slice(0, -1);
    if (occupied.some((part) => part.x === head.x && part.y === head.y)) { finishGame(); return; }
    snake.unshift(head);
    if (eating) {
      score += 10;
      tone(1047, .07, .025);
      if (score > best) {
        best = score;
        try { localStorage.setItem('nokia3310-best', String(best)); } catch { /* The game also works without storage. */ }
        updateBest();
      }
      const freeCells = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
        if (!snake.some((part) => part.x === x && part.y === y)) freeCells.push({x, y});
      }
      if (!freeCells.length) { finishGame(true); return; }
      food = freeCells[Math.floor(Math.random() * freeCells.length)];
      armGameTimer();
    } else snake.pop();
    drawScreen();
  }

  function drawSnake() {
    if (gameState === 'ready') {
      lcdHeader('SNAKE II');
      centered('SNAKE', 14, 2);
      const preview = [[19, 31], [22, 31], [25, 31], [28, 31], [31, 31], [31, 28], [31, 25], [34, 25], [37, 25], [40, 25], [43, 25], [46, 25]];
      preview.forEach(([x, y], i) => {ctx.fillRect(x, y, 3, 3); if (i < preview.length - 1) {ctx.fillStyle = LCD; ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillStyle = INK;}});
      ctx.fillRect(61, 28, 3, 3); ctx.fillRect(62, 26, 1, 1); ctx.fillRect(64, 25, 1, 1);
      pixels(`HI ${String(best).padStart(3, '0')}`, 3, 41);
      pixels('ИГРАТЬ >', 50, 41);
      screen.setAttribute('aria-label', `Змейка готова к игре. Рекорд: ${best}.`);
      return;
    }
    pixels(String(score).padStart(3, '0'), 2, 2);
    pixels(`HI ${String(best).padStart(3, '0')}`, 57, 2);
    ctx.globalAlpha = .35;
    ctx.fillRect(0, 8, 84, 1);
    ctx.globalAlpha = 1;
    snake.forEach((part, i) => {
      const x = part.x * 3, y = 10 + part.y * 3;
      ctx.fillRect(x, y, 3, 3);
      if (i > 0) {ctx.fillStyle = LCD; ctx.fillRect(x + 1, y + 1, 1, 1); ctx.fillStyle = INK;}
    });
    ctx.fillRect(food.x * 3 + 1, 10 + food.y * 3, 1, 3);
    ctx.fillRect(food.x * 3, 11 + food.y * 3, 3, 1);
    if (gameState === 'paused' || gameState === 'over' || gameState === 'won') {
      ctx.fillStyle = LCD;
      ctx.fillRect(9, 19, 66, 17);
      ctx.strokeStyle = INK;
      ctx.strokeRect(9.5, 19.5, 65, 16);
      centered(gameState === 'paused' ? 'ПАУЗА' : gameState === 'won' ? 'ПОБЕДА!' : 'КОНЕЦ ИГРЫ', 22);
      centered(gameState === 'paused' ? '5: ПРОДОЛЖИТЬ' : `СЧЁТ ${score}`, 29);
    }
    centered(gameState === 'running' ? '5: ПАУЗА' : 'NOKIA 3310', 43);
    screen.setAttribute('aria-label', `Змейка. Счёт: ${score}. ${gameState === 'running' ? 'Игра идёт' : gameState === 'paused' ? 'Пауза' : 'Игра завершена'}.`);
  }

  $('#snake-action').addEventListener('click', () => { keyTone('5'); gameAction(); });

  // Multi-tap SMS entry: press a number repeatedly to cycle through its letters.
  const smsInput = $('#sms-message');
  const smsTo = $('#sms-to');
  const russianKeys = {'1': '.,!?1', '2': 'абвг2', '3': 'деёжз3', '4': 'ийкл4', '5': 'мноп5', '6': 'рсту6', '7': 'фхцч7', '8': 'шщъы8', '9': 'ьэюя9'};
  const latinKeys = {'1': '.,!?1', '2': 'abc2', '3': 'def3', '4': 'ghi4', '5': 'jkl5', '6': 'mno6', '7': 'pqrs7', '8': 'tuv8', '9': 'wxyz9'};
  let isRussian = true;
  let uppercase = false;
  let pendingTap = null;
  let smsConfirmation = false;
  let smsConfirmTimer;

  function updateSms(clearConfirmation = true) {
    if (smsInput.value.length > 160) smsInput.value = smsInput.value.slice(0, 160);
    $('#sms-counter').textContent = `${smsInput.value.length} / 160`;
    if (clearConfirmation) {
      smsConfirmation = false;
      $('#sms-send span').textContent = 'Отправить SMS';
      $('#sms-status').textContent = 'Маленькая симуляция. Большие воспоминания.';
    }
    if (mode === 'sms') drawScreen();
  }

  function addSmsText(text) {
    const start = smsInput.selectionStart ?? smsInput.value.length;
    const end = smsInput.selectionEnd ?? start;
    if (smsInput.value.length - (end - start) + text.length > 160) { notify('Все 160 символов заняты. Каждое слово на счету.'); return false; }
    smsInput.setRangeText(text, start, end, 'end');
    updateSms();
    return true;
  }

  function smsKey(key) {
    if (key === '#') { uppercase = !uppercase; pendingTap = null; notify(uppercase ? 'Прописные буквы' : 'Строчные буквы'); drawScreen(); return; }
    if (key === '0') { pendingTap = null; addSmsText(' '); return; }
    let letters = (isRussian ? russianKeys : latinKeys)[key];
    if (!letters) return;
    if (uppercase) letters = letters.toUpperCase();
    const now = performance.now();
    const caret = smsInput.selectionStart;
    if (pendingTap && pendingTap.key === key && now - pendingTap.time < 900 && caret === pendingTap.position + 1 && smsInput.selectionEnd === caret) {
      pendingTap.index = (pendingTap.index + 1) % letters.length;
      smsInput.setRangeText(letters[pendingTap.index], pendingTap.position, pendingTap.position + 1, 'end');
      pendingTap.time = now;
      updateSms();
    } else {
      const position = smsInput.selectionStart;
      if (addSmsText(letters[0])) pendingTap = {key, index: 0, time: now, position};
    }
  }

  function deleteSms() {
    pendingTap = null;
    const start = smsInput.selectionStart;
    const end = smsInput.selectionEnd;
    if (start !== end) smsInput.setRangeText('', start, end, 'end');
    else if (start > 0) smsInput.setRangeText('', start - 1, start, 'end');
    updateSms();
  }

  function sendSms() {
    pendingTap = null;
    if (!/^\+?[\d\s()\-]+$/.test(smsTo.value.trim()) || smsTo.value.replace(/\D/g, '').length < 6) {
      $('#sms-status').textContent = 'Укажите номер получателя: не менее 6 цифр.';
      smsTo.focus();
      return;
    }
    if (!smsInput.value.trim()) {
      $('#sms-status').textContent = 'Добавьте пару слов — сообщение пока пустое.';
      smsInput.focus();
      return;
    }
    smsConfirmation = true;
    $('#sms-send span').textContent = 'SMS отправлено ✓';
    $('#sms-status').textContent = 'Демо-SMS доставлено на экран телефона.';
    tone(880, .1, .02);
    if (audio && soundEnabled) tone(1320, .15, .02, audio.currentTime + .13);
    drawScreen();
    clearTimeout(smsConfirmTimer);
    smsConfirmTimer = setTimeout(() => { smsConfirmation = false; if (mode === 'sms') drawScreen(); }, 3200);
  }

  function smsLines(text) {
    const result = [];
    for (const paragraph of text.split('\n')) {
      let remaining = paragraph;
      while (remaining.length > 20) {
        let split = remaining.lastIndexOf(' ', 20);
        if (split < 9) split = 20;
        result.push(remaining.slice(0, split));
        remaining = remaining.slice(split).replace(/^ /, '');
      }
      result.push(remaining);
    }
    return result;
  }

  function drawSms() {
    lcdHeader('SMS');
    if (smsConfirmation) {
      ctx.strokeStyle = INK;
      ctx.strokeRect(31.5, 14.5, 21, 12);
      ctx.beginPath(); ctx.moveTo(32, 15); ctx.lineTo(42, 22); ctx.lineTo(52, 15); ctx.stroke();
      centered('ОТПРАВЛЕНО!', 32);
      centered('ДЕМО SMS', 41);
      screen.setAttribute('aria-label', 'Демо-SMS отправлено.');
      return;
    }
    const text = smsInput.value;
    if (!text) {
      centered('НОВОЕ СООБЩЕНИЕ', 18);
      centered('НАПИШИ МНЕ :)', 28);
    } else {
      const lines = smsLines(text).slice(-4);
      lines.forEach((line, i) => pixels(line, 2, 12 + i * 7));
      const last = lines[lines.length - 1];
      if (last.length < 20) ctx.fillRect(2 + last.length * 4, 17 + (lines.length - 1) * 7, 3, 1);
    }
    pixels(String(160 - text.length), 2, 43);
    pixels((isRussian ? 'АБВ' : 'ABC') + (uppercase ? '+' : ''), 65, 43);
    screen.setAttribute('aria-label', `SMS: ${text || 'Новое сообщение'}. Осталось ${160 - text.length} символов.`);
  }

  smsInput.addEventListener('input', () => { pendingTap = null; updateSms(); });
  smsInput.addEventListener('click', () => { pendingTap = null; });
  smsTo.addEventListener('input', () => updateSms());
  $('#sms-send').addEventListener('click', sendSms);
  $('#sms-language').addEventListener('click', () => {
    isRussian = !isRussian;
    pendingTap = null;
    $('#sms-language').textContent = isRussian ? 'АБВ → ABC' : 'ABC → АБВ';
    notify(isRussian ? 'Клавиатура телефона: кириллица' : 'Клавиатура телефона: латиница');
    drawScreen();
  });

  // The familiar thirteen-note phrase from Gran Vals, played monophonically.
  const notes = [[76, 1], [74, 1], [66, 2], [68, 2], [73, 1], [71, 1], [62, 2], [64, 2], [71, 1], [69, 1], [61, 2], [64, 2], [69, 4]];
  let noteCursor = 0;
  const melody = notes.map(([midi, length]) => {
    const note = {frequency: 440 * 2 ** ((midi - 69) / 12), start: noteCursor, duration: length * .2, midi};
    noteCursor += note.duration;
    return note;
  });
  const tuneDuration = noteCursor + .3;
  let isPlaying = false;
  let elapsed = 0;
  let playbackStart = 0;
  let melodyNodes = [];
  let animationId;
  let previousVisualFrame = 0;
  const visualBars = [];
  for (let i = 0; i < 47; i++) {
    const bar = document.createElement('i');
    bar.style.height = `${4 + Math.abs(Math.sin(i * 1.13) * Math.sin(i * .21)) * 27}px`;
    $('#visualizer-bars').appendChild(bar);
    visualBars.push(bar);
  }

  function playbackTime() {
    return isPlaying ? Math.min(tuneDuration, (performance.now() - playbackStart) / 1000) : elapsed;
  }

  function activeNote(time) {
    return melody.find((note) => time >= note.start && time < note.start + note.duration);
  }

  function stopMelodyNodes() {
    for (const oscillator of melodyNodes) { try { oscillator.stop(); } catch { /* A completed note is already stopped. */ } }
    melodyNodes = [];
  }

  function updateRingtoneUi() {
    $('#ringtone-play span').textContent = isPlaying ? 'Приостановить' : elapsed > 0 ? 'Продолжить мелодию' : 'Послушать рингтон';
    $('#ringtone-play svg').innerHTML = isPlaying ? '<path d="M8 5v14M16 5v14"/>' : '<path d="m9 5 10 7-10 7z"/>';
    $('#visualizer').classList.toggle('playing', isPlaying);
    $('#ringtone-status').textContent = isPlaying ? 'Тот самый. Узнаётся с первой ноты.' : elapsed > 0 ? 'Пауза. Ностальгия подождёт.' : '13 нот. Миллион воспоминаний.';
    $('#ringtone-time').textContent = `0:0${Math.floor(playbackTime())} / 0:0${Math.ceil(tuneDuration)}`;
  }

  function playRingtone() {
    if (isPlaying) { pauseRingtone(); return; }
    if (elapsed >= tuneDuration) elapsed = 0;
    setSound(true);
    const engine = getAudio();
    if (!engine) notify('Звук недоступен в этом браузере. Визуализатор продолжит работать.');
    playbackStart = performance.now() - elapsed * 1000;
    isPlaying = true;
    if (engine) {
      const audioStart = engine.currentTime + .025;
      melody.forEach((note) => {
        const end = note.start + note.duration * .88;
        if (end <= elapsed) return;
        const start = Math.max(note.start, elapsed);
        const node = tone(note.frequency, end - start, .045, audioStart + start - elapsed);
        if (node) melodyNodes.push(node);
      });
    }
    updateRingtoneUi();
    animateRingtone();
  }

  function pauseRingtone(reset = false) {
    elapsed = reset ? 0 : playbackTime();
    isPlaying = false;
    stopMelodyNodes();
    cancelAnimationFrame(animationId);
    updateRingtoneUi();
    if (mode === 'ringtone') drawScreen();
  }

  function animateRingtone(timestamp = 0) {
    if (!isPlaying) return;
    const time = playbackTime();
    if (time >= tuneDuration) {
      pauseRingtone(true);
      $('#ringtone-status').textContent = 'И снова в 2000-м. Сыграем ещё раз?';
      $('#ringtone-play span').textContent = 'Послушать ещё раз';
      return;
    }
    if (timestamp - previousVisualFrame > 65 || timestamp === 0) {
      previousVisualFrame = timestamp;
      const note = activeNote(time);
      visualBars.forEach((bar, i) => {
        const envelope = note ? Math.sin(Math.min(1, (time - note.start) / note.duration) * Math.PI) : 0;
        const wave = Math.abs(Math.sin(i * .81 + time * 10) * Math.cos(i * .2 - time * 4));
        bar.style.height = `${4 + wave * (15 + envelope * 37)}px`;
      });
      updateRingtoneUi();
      if (mode === 'ringtone') drawScreen();
    }
    animationId = requestAnimationFrame(animateRingtone);
  }

  function drawRingtone() {
    lcdHeader('NOKIA TUNE');
    const time = playbackTime();
    for (let i = 0; i < 20; i++) {
      const height = isPlaying ? 2 + Math.floor(Math.abs(Math.sin(i * .8 + time * 10) * Math.cos(i * .3 - time * 3)) * 17) : 2 + Math.floor(Math.abs(Math.sin(i * 1.1) * Math.sin(i * .4)) * 10);
      ctx.fillRect(3 + i * 4, 23 - Math.floor(height / 2), 2, height);
    }
    ctx.globalAlpha = .4;
    ctx.fillRect(4, 37, 76, 1);
    ctx.globalAlpha = 1;
    ctx.fillRect(4, 36, Math.floor(76 * time / tuneDuration), 3);
    centered(isPlaying ? '5: ПАУЗА' : elapsed > 0 ? '5: ПРОДОЛЖИТЬ' : '♪ ИГРАТЬ ♪', 42);
    screen.setAttribute('aria-label', `Nokia Tune. ${isPlaying ? 'Мелодия играет, на экране звуковая волна.' : 'Нажмите 5, чтобы послушать.'}`);
  }

  $('#ringtone-play').addEventListener('click', playRingtone);

  function drawScreen() {
    clearScreen();
    if (mode === 'snake') drawSnake();
    if (mode === 'sms') drawSms();
    if (mode === 'ringtone') drawRingtone();
  }

  function switchMode(nextMode) {
    if (!modes.includes(nextMode) || nextMode === mode) return;
    if (gameState === 'running') { gameState = 'paused'; clearInterval(gameTimer); updateGameButton(); }
    if (isPlaying) pauseRingtone();
    pendingTap = null;
    mode = nextMode;
    $$('.mode-tab').forEach((tab) => {
      const selected = tab.dataset.mode === mode;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    modes.forEach((name) => { $(`#panel-${name}`).hidden = name !== mode; });
    drawScreen();
  }

  $$('.mode-tab').forEach((tab) => {
    tab.addEventListener('click', () => { keyTone('5'); switchMode(tab.dataset.mode); });
    tab.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      event.stopPropagation();
      const position = modes.indexOf(tab.dataset.mode);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (position + (event.key === 'ArrowRight' ? 1 : 2)) % 3;
      switchMode(modes[next]);
      $(`#tab-${modes[next]}`).focus();
    });
  });

  function primaryAction() {
    if (mode === 'snake') gameAction();
    if (mode === 'sms') sendSms();
    if (mode === 'ringtone') playRingtone();
  }

  function handlePhoneKey(key) {
    keyTone(key);
    if (key === '*') { switchMode(modes[(modes.indexOf(mode) + 1) % modes.length]); return; }
    if (mode === 'snake') {
      const directions = {'2': 'up', '4': 'left', '6': 'right', '8': 'down'};
      if (directions[key]) moveSnake(directions[key]);
      if (key === '5' || key === '0') gameAction();
    } else if (mode === 'sms') smsKey(key);
    else if (key === '5' || key === '0') playRingtone();
    else if (key === '#') setSound(!soundEnabled);
    else if (key === '4') { pauseRingtone(true); notify('Мелодия начнётся сначала'); }
  }

  function flashKey(key) {
    const element = $(`.number-key[data-key="${key}"]`);
    if (!element) return;
    element.classList.add('pressed');
    setTimeout(() => element.classList.remove('pressed'), 110);
  }

  $$('.number-key').forEach((key) => key.addEventListener('click', () => handlePhoneKey(key.dataset.key)));
  $$('[data-direction]').forEach((key) => key.addEventListener('click', () => {
    keyTone('5');
    if (mode === 'snake') moveSnake(key.dataset.direction);
    else if (mode === 'sms') {
      const position = Math.max(0, Math.min(smsInput.value.length, smsInput.selectionStart + (key.dataset.direction === 'up' ? -20 : 20)));
      smsInput.setSelectionRange(position, position);
      pendingTap = null;
      notify(key.dataset.direction === 'up' ? 'Курсор на строку выше' : 'Курсор на строку ниже');
    } else if (key.dataset.direction === 'up') playRingtone();
    else pauseRingtone();
  }));
  $('#call-key').addEventListener('click', () => { keyTone('5'); primaryAction(); });
  $('#select-key').addEventListener('click', () => {
    keyTone('5');
    if (mode === 'snake' && ['running', 'paused'].includes(gameState)) gameAction();
    else switchMode(modes[(modes.indexOf(mode) + 1) % modes.length]);
  });
  $('#end-key').addEventListener('click', () => {
    keyTone('1');
    if (mode === 'sms') deleteSms();
    if (mode === 'ringtone') pauseRingtone(true);
    if (mode === 'snake') { resetGame(); drawScreen(); }
  });

  document.addEventListener('keydown', (event) => {
    const editing = /^(INPUT|TEXTAREA)$/.test(event.target.tagName) || event.target.isContentEditable;
    if (editing) {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && mode === 'sms') { event.preventDefault(); sendSms(); }
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (mode === 'snake' && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.key)) {
      event.preventDefault();
      const keyMap = {ArrowUp: '2', ArrowDown: '8', ArrowLeft: '4', ArrowRight: '6'};
      flashKey(keyMap[event.key]);
      if (!event.repeat) handlePhoneKey(keyMap[event.key]);
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') {
      if (event.target.closest('button, a')) return;
      event.preventDefault();
      if (!event.repeat) primaryAction();
    } else if ('0123456789*#'.includes(event.key) && event.key.length === 1) {
      event.preventDefault();
      if (!event.repeat) { flashKey(event.key); handlePhoneKey(event.key); }
    } else if (event.key === 'Escape') {
      if (gameState === 'running') gameAction();
      if (isPlaying) pauseRingtone();
    } else if (event.key === 'Backspace' && mode === 'sms') {
      event.preventDefault(); deleteSms();
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (gameState === 'running') gameAction();
    if (isPlaying) pauseRingtone();
  });
  window.addEventListener('pagehide', () => { clearInterval(gameTimer); stopMelodyNodes(); });

  resetGame();
  updateBest();
  updateSms();
  updateRingtoneUi();
  drawScreen();
})();
