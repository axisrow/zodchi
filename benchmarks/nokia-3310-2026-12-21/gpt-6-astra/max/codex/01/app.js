(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const canvas = $('#phone-screen');
  const ctx = canvas.getContext('2d');
  const LCD_INK = '#34432b';
  const LCD_BG = '#a5b88a';
  const modeNames = ['snake', 'sms', 'ring'];
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function readStorage(key, fallback) {
    try { return JSON.parse(localStorage.getItem('nokia3310.' + key)) ?? fallback; }
    catch { return fallback; }
  }

  function writeStorage(key, value) {
    try { localStorage.setItem('nokia3310.' + key, JSON.stringify(value)); return true; }
    catch { return false; }
  }

  const storedBest = readStorage('best', 0);
  const storedMessages = readStorage('messages', []);
  const state = {
    mode: 'snake', powered: true, sound: readStorage('sound', true) !== false,
    best: Number.isInteger(storedBest) && storedBest >= 0 && storedBest <= 4200 ? storedBest : 0,
    messages: Array.isArray(storedMessages) ? storedMessages.filter((item) => item && typeof item.text === 'string' && typeof item.date === 'string' && Number.isFinite(Date.parse(item.date))).slice(0, 20).map((item) => ({ text: item.text.slice(0, 160), date: item.date })) : [],
    sms: '', smsScroll: 0, smsSavedUntil: 0, language: 'ru',
    ringPlaying: false, loop: true, tempo: 120, noteIndex: 0, noteStarted: 0, noteDuration: 0,
  };

  // A small original bitmap alphabet. Every LCD mark is drawn on the pixel grid.
  const fontData = {
    ' ': '00000000000000', 'A': '0E11111F111111', 'B': '1E11111E11111E',
    'C': '0E11101010110E', 'D': '1E11111111111E', 'E': '1F10101E10101F',
    'F': '1F10101E101010', 'G': '0E11101711110F', 'H': '1111111F111111',
    'I': '0E04040404040E', 'J': '0702020202120C', 'K': '11121418141211',
    'L': '1010101010101F', 'M': '111B1515111111', 'N': '11191513111111',
    'O': '0E11111111110E', 'P': '1E11111E101010', 'Q': '0E11111115120D',
    'R': '1E11111E141211', 'S': '0F10100E01011E', 'T': '1F040404040404',
    'U': '1111111111110E', 'V': '11111111110A04', 'W': '1111111515150A',
    'X': '11110A040A1111', 'Y': '11110A04040404', 'Z': '1F01020408101F',
    '0': '0E11131519110E', '1': '040C040404040E', '2': '0E11010204081F',
    '3': '1E01010601110E', '4': '02060A121F0202', '5': '1F10101E01011E',
    '6': '0E10101E11110E', '7': '1F010204080808', '8': '0E11110E11110E',
    '9': '0E11110F01010E', '.': '00000000000606', ',': '00000000000604',
    ':': '00060600060600', ';': '00060600060408', '!': '04040404040004',
    '?': '0E110102040004', '-': '0000001F000000', '/': '01010204081010',
    '+': '0004041F040400', '=': '00001F001F0000', '_': '0000000000001F',
    '(': '02040808080402', ')': '08040202020408', '#': '0A1F0A0A1F0A00',
    '*': '00150E1F0E1500', '>': '10080402040810', '<': '01020408040201',
    '♥': '000A1F1F0E0400', "'": '04040800000000', '"': '0A0A0000000000',
    'Б': '1F10101E11111E', 'Г': '1F101010101010', 'Д': '0E0A0A0A0A1F11',
    'Ё': '0A001F101E101F', 'Ж': '15150E040E1515', 'З': '0E11010601110E',
    'И': '11111315191111', 'Й': '0A041113151911', 'Л': '07090909111111',
    'П': '1F111111111111', 'Ф': '040E1515150E04', 'Ц': '12121212121F01',
    'Ч': '1111110F010101', 'Ш': '1515151515151F', 'Щ': '15151515151F01',
    'Ъ': '1810080E09090E', 'Ы': '11111119151519', 'Ь': '1010101E11111E',
    'Э': '0E11010701110E', 'Ю': '1215151D151512', 'Я': '0F11110F050911',
  };
  const aliases = { 'А': 'A', 'В': 'B', 'Е': 'E', 'К': 'K', 'М': 'M', 'Н': 'H', 'О': 'O', 'Р': 'P', 'С': 'C', 'Т': 'T', 'У': 'Y', 'Х': 'X', '—': '-', '–': '-', '…': '.', '«': '<', '»': '>' };
  const font = Object.fromEntries(Object.entries(fontData).map(([char, data]) => [char, data.match(/../g).map((row) => parseInt(row, 16))]));

  function rect(x, y, width, height, color = LCD_INK) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(width), Math.round(height));
  }

  function outline(x, y, width, height, color = LCD_INK) {
    rect(x, y, width, 1, color); rect(x, y + height - 1, width, 1, color);
    rect(x, y, 1, height, color); rect(x + width - 1, y, 1, height, color);
  }

  function textWidth(text, scale = 1) { return Math.max(0, Array.from(String(text)).length * 6 - 1) * scale; }

  function pixelText(text, x, y, scale = 1, color = LCD_INK) {
    for (const char of String(text).toUpperCase()) {
      const glyph = font[char] || font[aliases[char]] || font['?'];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (glyph[row] & (1 << (4 - col))) rect(x + col * scale, y + row * scale, scale, scale, color);
        }
      }
      x += 6 * scale;
    }
  }

  function centeredText(text, y, scale = 1, color = LCD_INK) {
    pixelText(text, Math.floor((132 - textWidth(text, scale)) / 2), y, scale, color);
  }

  function drawStatus(label) {
    rect(4, 3, 1, 8); rect(2, 3, 5, 1); rect(3, 4, 3, 1);
    for (let i = 0; i < 4; i++) rect(8 + i * 3, 10 - i * 2, 2, i * 2 + 1);
    centeredText(label, 4);
    outline(112, 3, 15, 8); rect(127, 5, 2, 4);
    for (let i = 0; i < 3; i++) rect(114 + i * 4, 5, 3, 4);
    rect(3, 14, 126, 1, '#879b6f');
  }

  function drawEnvelope(x, y, size = 1) {
    outline(x, y, 28 * size, 19 * size);
    for (let i = 0; i < 13; i++) {
      rect(x + (i + 1) * size, y + (i * .65 + 1) * size, size, size);
      rect(x + (26 - i) * size, y + (i * .65 + 1) * size, size, size);
      if (i < 9) {
        rect(x + (i + 1) * size, y + (17 - i * .7) * size, size, size);
        rect(x + (26 - i) * size, y + (17 - i * .7) * size, size, size);
      }
    }
  }

  let toastTimer;
  function toast(message) {
    const element = $('#toast');
    element.textContent = message;
    element.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove('is-visible'), 2900);
  }

  // Sound is synthesized locally, and an AudioContext is only opened by a gesture.
  let audioContext;
  let masterGain;
  let audioErrorShown = false;
  const voices = new Set();

  function audio() {
    if (!state.sound) return null;
    try {
      if (!audioContext) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) throw new Error('Audio unavailable');
        audioContext = new AudioContext();
        masterGain = audioContext.createGain();
        masterGain.gain.value = .19;
        masterGain.connect(audioContext.destination);
      }
      if (audioContext.state === 'suspended') audioContext.resume().catch(reportAudioError);
      return audioContext;
    } catch { reportAudioError(); return null; }
  }

  function reportAudioError() {
    if (!audioErrorShown) toast('Звук недоступен в этом браузере. Визуализация работает.');
    audioErrorShown = true;
  }

  function tone(frequency, duration = .065, volume = .15, type = 'square') {
    const ac = audio();
    if (!ac) return;
    const oscillator = ac.createOscillator();
    const gain = ac.createGain();
    const start = ac.currentTime;
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + .008);
    gain.gain.setValueAtTime(volume, start + Math.max(.009, duration - .035));
    gain.gain.exponentialRampToValueAtTime(.0001, start + duration);
    oscillator.connect(gain); gain.connect(masterGain);
    voices.add(oscillator);
    oscillator.onended = () => { voices.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(start); oscillator.stop(start + duration + .01);
  }

  function stopTones() {
    for (const voice of voices) { try { voice.stop(); } catch { /* Already ended. */ } }
    voices.clear();
  }

  function updateSound() {
    $('#sound-toggle').setAttribute('aria-pressed', String(state.sound));
    $('#sound-toggle').setAttribute('aria-label', state.sound ? 'Выключить звук' : 'Включить звук');
    $('#sound-label').textContent = state.sound ? 'Звук включён' : 'Без звука';
    if (masterGain) masterGain.gain.value = state.sound ? .19 : 0;
  }

  $('#sound-toggle').addEventListener('click', () => {
    state.sound = !state.sound;
    updateSound(); writeStorage('sound', state.sound);
    if (state.sound) tone(880, .07, .12, 'sine');
  });

  // Snake uses a direction queue so quick turns cannot reverse into the body.
  const game = { status: 'ready', snake: [], direction: { x: 1, y: 0 }, queue: [], food: { x: 22, y: 7 }, score: 0, lastStep: 0, won: false };
  const COLS = 30;
  const ROWS = 14;

  function resetSnake() {
    game.snake = [{ x: 8, y: 7 }, { x: 7, y: 7 }, { x: 6, y: 7 }, { x: 5, y: 7 }];
    game.direction = { x: 1, y: 0 }; game.queue = []; game.food = { x: 22, y: 7 };
    game.score = 0; game.status = 'ready'; game.won = false;
    updateSnakeUI();
  }

  function updateSnakeUI() {
    const labels = { ready: 'Начать игру', running: 'Пауза', paused: 'Продолжить', over: 'Ещё одну игру' };
    $('#snake-action-label').textContent = labels[game.status];
    $('#snake-action-icon').textContent = game.status === 'running' ? 'Ⅱ' : '↗';
    $('#high-score').textContent = String(state.best).padStart(3, '0');
    const descriptions = {
      ready: 'Змейка готова к запуску. Управление стрелками или кнопками 2, 4, 6, 8.',
      running: 'Змейка: игра идёт. Счёт ' + game.score + '.',
      paused: 'Змейка на паузе. Счёт ' + game.score + '.',
      over: (game.won ? 'Победа!' : 'Игра окончена.') + ' Счёт ' + game.score + '. Рекорд ' + state.best + '.',
    };
    $('#game-status').textContent = descriptions[game.status];
    if (state.mode === 'snake') canvas.setAttribute('aria-label', descriptions[game.status]);
  }

  function startSnake() {
    ensurePowered();
    if (game.status !== 'paused') resetSnake();
    game.status = 'running'; game.lastStep = performance.now();
    tone(523.25, .085, .15); updateSnakeUI();
  }

  function pauseSnake() {
    if (game.status !== 'running') return;
    game.status = 'paused'; updateSnakeUI();
  }

  function toggleSnake() { if (game.status === 'running') pauseSnake(); else startSnake(); }

  function turnSnake(x, y) {
    if (!state.powered) return;
    if (game.status !== 'running') startSnake();
    const previous = game.queue.length ? game.queue[game.queue.length - 1] : game.direction;
    if ((x === previous.x && y === previous.y) || (x === -previous.x && y === -previous.y) || game.queue.length >= 2) return;
    game.queue.push({ x, y });
  }

  function placeFood() {
    const empty = [];
    const occupied = new Set(game.snake.map((part) => part.y * COLS + part.x));
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!occupied.has(y * COLS + x)) empty.push({ x, y });
    if (!empty.length) { finishSnake(true); return; }
    game.food = empty[Math.floor(Math.random() * empty.length)];
  }

  function finishSnake(won = false) {
    game.status = 'over'; game.won = won;
    tone(won ? 1046.5 : 164.81, .3, .17, 'triangle'); updateSnakeUI();
  }

  function stepSnake() {
    if (game.queue.length) game.direction = game.queue.shift();
    const head = { x: game.snake[0].x + game.direction.x, y: game.snake[0].y + game.direction.y };
    const eating = head.x === game.food.x && head.y === game.food.y;
    const body = eating ? game.snake : game.snake.slice(0, -1);
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || body.some((part) => part.x === head.x && part.y === head.y)) {
      finishSnake(); return;
    }
    game.snake.unshift(head);
    if (eating) {
      game.score += 10;
      if (game.score > state.best) { state.best = game.score; writeStorage('best', state.best); }
      tone(880, .07, .15); placeFood(); updateSnakeUI();
    } else game.snake.pop();
  }

  function drawSnake(now) {
    drawStatus(game.status === 'ready' ? 'NOKIA' : 'СЧЕТ ' + String(game.score).padStart(3, '0'));
    if (game.status === 'ready') {
      centeredText('SNAKE II', 23, 2);
      const preview = [[7, 11], [8, 11], [9, 11], [10, 11], [10, 10], [10, 9], [11, 9], [12, 9], [13, 9], [14, 9], [14, 10], [14, 11], [15, 11], [16, 11], [17, 11], [18, 11], [18, 10], [18, 9], [19, 9], [20, 9]];
      preview.forEach(([x, y], i) => { rect(x * 4 + 6, y * 4 + 12, 4, 4); if (i === preview.length - 1) rect(x * 4 + 8, y * 4 + 13, 1, 1, LCD_BG); });
      const blink = prefersReducedMotion || Math.floor(now / 650) % 2 === 0;
      if (blink) { rect(107, 47, 3, 3); rect(108, 45, 1, 2); }
      centeredText('ИГРАТЬ', 78);
      return;
    }
    outline(4, 16, 124, 60, '#73865e');
    game.snake.forEach((part, index) => {
      rect(6 + part.x * 4, 18 + part.y * 4, index === 0 ? 4 : 3, index === 0 ? 4 : 3);
      if (index === 0) rect(7 + part.x * 4 + Math.max(0, game.direction.x), 19 + part.y * 4 + Math.max(0, game.direction.y), 1, 1, LCD_BG);
    });
    rect(6 + game.food.x * 4, 18 + game.food.y * 4, 3, 3);
    rect(7 + game.food.x * 4, 19 + game.food.y * 4, 1, 1, LCD_BG);
    if (game.status === 'paused' || game.status === 'over') {
      rect(15, 30, 102, 31, LCD_BG); outline(15, 30, 102, 31);
      centeredText(game.status === 'paused' ? 'ПАУЗА' : game.won ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА', 37);
      centeredText(game.status === 'paused' ? 'ВЫДОХНИТЕ :)' : 'СЧЕТ: ' + game.score, 49);
    }
    centeredText(game.status === 'running' ? 'ПАУЗА' : game.status === 'paused' ? 'ДАЛЕЕ' : 'ЕЩЕ РАЗ', 79);
  }

  $('#snake-action').addEventListener('click', toggleSnake);

  // The keypad reproduces multi-tap input, while the editor supports direct typing.
  const alphabets = {
    ru: { 1: '.,!?1', 2: 'абвг2', 3: 'деёжз3', 4: 'ийкл4', 5: 'мноп5', 6: 'рсту6', 7: 'фхцч7', 8: 'шщъы8', 9: 'ьэюя9', 0: ' 0', '*': '.,!?♥' },
    en: { 1: '.,!?1', 2: 'abc2', 3: 'def3', 4: 'ghi4', 5: 'jkl5', 6: 'mno6', 7: 'pqrs7', 8: 'tuv8', 9: 'wxyz9', 0: ' 0', '*': '.,!?♥' },
  };
  const defaultLetters = ['• •', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz', '+', '␣', '⇧'];
  const defaultKeyLabels = $$('.number-key').map((button) => button.getAttribute('aria-label'));
  const input = $('#sms-input');
  let pendingTap = null;
  let tapTimer;

  function commitTap() { pendingTap = null; clearTimeout(tapTimer); }

  function messageLines(value) {
    const lines = [''];
    for (const char of Array.from(value)) {
      if (char === '\n') { lines.push(''); continue; }
      if (Array.from(lines[lines.length - 1]).length >= 20) lines.push('');
      lines[lines.length - 1] += char;
    }
    return lines;
  }

  function updateSms(scrollToCursor = true) {
    state.sms = input.value.slice(0, 160);
    if (input.value !== state.sms) input.value = state.sms;
    $('#sms-count').textContent = state.sms.length;
    $('#sms-save').disabled = !state.sms.trim();
    state.smsSavedUntil = 0;
    if (scrollToCursor) {
      const cursorLines = messageLines(state.sms.slice(0, input.selectionStart));
      state.smsScroll = Math.max(0, cursorLines.length - 5);
    }
    if (state.mode === 'sms') canvas.setAttribute('aria-label', 'SMS: ' + (state.sms || 'Новое сообщение') + '. ' + state.sms.length + ' из 160 символов.');
  }

  function updateKeyLabels() {
    $$('.number-key').forEach((button, index) => {
      const key = button.dataset.key;
      const label = state.mode === 'sms' && state.language === 'ru' && Number(key) >= 2 ? alphabets.ru[key].slice(0, -1) : defaultLetters[index];
      button.querySelector('.key-letters').textContent = label;
      let accessibleLabel = defaultKeyLabels[index];
      if (state.mode === 'sms') {
        accessibleLabel = { '#': 'Сменить раскладку', '*': 'Знаки препинания', '0': '0, пробел' }[key]
          || (state.language === 'num' ? key : key + ', ' + alphabets[state.language][key].slice(0, -1));
      } else if (state.mode === 'ring') {
        accessibleLabel = { '4': 'Уменьшить темп', '*': 'Уменьшить темп', '6': 'Увеличить темп', '#': 'Увеличить темп', '5': 'Включить / остановить рингтон', '0': 'Включить / выключить повтор' }[key] || key;
      }
      button.setAttribute('aria-label', accessibleLabel);
    });
  }

  function cycleLanguage() {
    commitTap();
    state.language = ['ru', 'en', 'num'][(['ru', 'en', 'num'].indexOf(state.language) + 1) % 3];
    $('#input-language').textContent = { ru: 'АБВ', en: 'ABC', num: '123' }[state.language];
    updateKeyLabels();
  }

  function typeSmsKey(key) {
    if (key === '#') { cycleLanguage(); return; }
    const characters = state.language === 'num' ? key : alphabets[state.language][key];
    if (!characters) return;
    const now = performance.now();
    let start = input.selectionStart;
    let end = input.selectionEnd;
    let charIndex = 0;
    const canCycle = characters.length > 1 && pendingTap && pendingTap.key === key && now - pendingTap.time < 900 && start === pendingTap.position + 1 && end === start;
    if (canCycle) { start = pendingTap.position; charIndex = (pendingTap.index + 1) % characters.length; }
    if (!canCycle && state.sms.length - (end - start) >= 160) { toast('Все 160 символов заняты. Краткость — талант.'); return; }
    input.value = state.sms.slice(0, start) + characters[charIndex] + state.sms.slice(end);
    input.setSelectionRange(start + 1, start + 1);
    updateSms();
    pendingTap = { key, index: charIndex, position: start, time: now };
    clearTimeout(tapTimer); tapTimer = setTimeout(commitTap, 900);
  }

  function deleteSmsCharacter() {
    commitTap();
    let start = input.selectionStart;
    const end = input.selectionEnd;
    if (start === end && start > 0) start -= Array.from(state.sms.slice(0, start)).pop().length;
    input.value = state.sms.slice(0, start) + state.sms.slice(end);
    input.setSelectionRange(start, start); updateSms();
  }

  function renderHistory() {
    $('#sms-saved-count').textContent = state.messages.length;
    const container = $('#sms-history');
    container.replaceChildren();
    if (!state.messages.length) {
      const paragraph = document.createElement('p'); paragraph.textContent = 'Здесь появятся ваши сообщения.'; container.append(paragraph);
    }
    state.messages.forEach((message) => {
      const article = document.createElement('article'); article.className = 'saved-message';
      const date = document.createElement('time'); date.dateTime = message.date;
      date.textContent = new Date(message.date).toLocaleString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
      const paragraph = document.createElement('p'); paragraph.textContent = message.text;
      article.append(date, paragraph); container.append(article);
    });
  }

  function saveSms() {
    ensurePowered(); commitTap();
    if (!state.sms.trim()) { toast('Сначала напишите что-нибудь хорошее.'); return; }
    state.messages.unshift({ text: state.sms, date: new Date().toISOString() });
    state.messages = state.messages.slice(0, 20);
    const persisted = writeStorage('messages', state.messages);
    input.value = ''; updateSms(); renderHistory();
    state.smsSavedUntil = performance.now() + 2300;
    tone(1046.5, .15, .12, 'triangle');
    const message = persisted ? 'SMS сохранено в памяти телефона.' : 'SMS сохранено до закрытия страницы.';
    $('#sms-status').textContent = message;
    canvas.setAttribute('aria-label', message);
    toast(message);
  }

  function drawSms(now) {
    drawStatus('СООБЩЕНИЕ');
    if (now < state.smsSavedUntil) {
      drawEnvelope(52, 26);
      rect(87, 30, 2, 7); rect(89, 35, 2, 4); rect(91, 33, 2, 4); rect(93, 30, 2, 5); rect(95, 27, 2, 5);
      centeredText('СОХРАНЕНО', 56);
    } else if (!state.sms) {
      drawEnvelope(52, 28);
      centeredText('НАПИШЕМ?', 58);
    } else {
      const lines = messageLines(state.sms);
      lines.slice(state.smsScroll, state.smsScroll + 5).forEach((line, index) => pixelText(line, 6, 21 + index * 10));
      if (lines.length > 5) {
        rect(128, 20, 1, 48, '#879b6f');
        rect(128, 20 + state.smsScroll / lines.length * 48, 1, Math.max(5, 5 / lines.length * 48));
      }
      const beforeCursor = messageLines(state.sms.slice(0, input.selectionStart));
      const cursorRow = beforeCursor.length - 1 - state.smsScroll;
      if (cursorRow >= 0 && cursorRow < 5 && (prefersReducedMotion || Math.floor(now / 500) % 2 === 0)) {
        const cursorCol = Array.from(beforeCursor[beforeCursor.length - 1]).length;
        rect(Math.min(125, 6 + cursorCol * 6), 28 + cursorRow * 10, 4, 1);
      }
    }
    rect(3, 74, 126, 1, '#879b6f');
    pixelText(String(state.sms.length), 4, 79);
    centeredText('СОХР.', 79);
    pixelText({ ru: 'АБВ', en: 'ABC', num: '123' }[state.language], 110, 79);
  }

  input.addEventListener('input', () => { commitTap(); updateSms(); });
  input.addEventListener('select', () => { if (document.activeElement === input) { commitTap(); updateSms(); } });
  input.addEventListener('click', () => { commitTap(); updateSms(); });
  $('#input-language').addEventListener('click', cycleLanguage);
  $('#sms-save').addEventListener('click', saveSms);
  $('#sms-memory').addEventListener('click', () => {
    const history = $('#sms-history'); history.hidden = !history.hidden;
    $('#sms-memory').setAttribute('aria-expanded', String(!history.hidden));
  });

  // The familiar thirteen-note phrase from Gran Vals, synthesized as a monophonic ring.
  const melody = [
    ['E5', 659.25, .5], ['D5', 587.33, .5], ['F#4', 369.99, 1], ['G#4', 415.30, 1],
    ['C#5', 554.37, .5], ['B4', 493.88, .5], ['D4', 293.66, 1], ['E4', 329.63, 1],
    ['B4', 493.88, .5], ['A4', 440, .5], ['C#4', 277.18, 1], ['E4', 329.63, 1], ['A4', 440, 2],
  ];
  let ringTimer;

  function updateRingUI() {
    $('#ring-action-label').textContent = state.ringPlaying ? 'Остановить' : 'Послушать';
    $('#ring-action-icon').textContent = state.ringPlaying ? '■' : '▶';
    $('#ring-loop').classList.toggle('is-active', state.loop);
    $('#ring-loop').setAttribute('aria-pressed', String(state.loop));
    $('#ring-loop').setAttribute('aria-label', state.loop ? 'Выключить повтор' : 'Включить повтор');
    $('#tempo-value').textContent = state.tempo + ' BPM';
    $('#ring-tempo').value = state.tempo;
    const duration = Math.round(melody.reduce((total, note) => total + note[2], 0) * 60 / state.tempo);
    $('.ring-duration').firstChild.textContent = '00:' + String(duration).padStart(2, '0') + ' ';
    if (state.mode === 'ring') canvas.setAttribute('aria-label', 'Nokia Tune. ' + (state.ringPlaying ? 'Играет, ' : 'Остановлен, ') + state.tempo + ' ударов в минуту.');
  }

  function playNote() {
    if (!state.ringPlaying || !state.powered) return;
    const note = melody[state.noteIndex];
    state.noteStarted = performance.now();
    state.noteDuration = note[2] * 60000 / state.tempo;
    tone(note[1], state.noteDuration / 1000 * .85, .22);
    ringTimer = setTimeout(() => {
      if (!state.ringPlaying) return;
      state.noteIndex++;
      if (state.noteIndex >= melody.length) {
        if (!state.loop) { stopRing(); return; }
        state.noteIndex = 0;
      }
      playNote();
    }, state.noteDuration);
  }

  function startRing() {
    ensurePowered(); stopTones(); clearTimeout(ringTimer);
    state.ringPlaying = true; state.noteIndex = 0; audio(); playNote(); updateRingUI();
  }

  function stopRing() {
    clearTimeout(ringTimer); state.ringPlaying = false; stopTones(); updateRingUI();
  }

  function toggleRing() { if (state.ringPlaying) stopRing(); else startRing(); }

  function setTempo(value) {
    state.tempo = Math.max(80, Math.min(180, Number(value)));
    if (state.ringPlaying) {
      clearTimeout(ringTimer); stopTones(); playNote();
    }
    updateRingUI();
  }

  function drawRing(now) {
    drawStatus('NOKIA');
    centeredText('NOKIA TUNE', 21);
    const note = melody[state.noteIndex];
    const elapsed = state.ringPlaying ? Math.min(1, (now - state.noteStarted) / state.noteDuration) : 1;
    const envelope = state.ringPlaying ? Math.max(.08, Math.sin(Math.PI * Math.min(1, elapsed * 1.1))) : .12;
    for (let i = 0; i < 25; i++) {
      const peak = state.ringPlaying ? 4 + (note[1] - 277) / 382 * 16 : 12;
      const shape = Math.max(.12, 1 - Math.abs(i - peak) / 14);
      const wave = prefersReducedMotion ? .8 : .65 + .35 * Math.sin(i * 1.7 + now / 125);
      const height = Math.max(1, Math.round((shape * envelope * wave * 28 + (i % 3)) / 3));
      for (let level = 0; level < height; level++) rect(5 + i * 5, 61 - level * 3, 3, 2);
    }
    for (let i = 0; i < melody.length; i++) {
      const active = state.ringPlaying && i === state.noteIndex;
      rect(9 + i * 9, 68, 6, 3, active ? LCD_INK : '#879b6f');
    }
    pixelText(state.ringPlaying ? note[0] : '13', 4, 79);
    centeredText(state.ringPlaying ? 'СТОП' : 'СЛУШАТЬ', 79);
    pixelText(String(state.tempo), 110, 79);
  }

  $('#ring-action').addEventListener('click', toggleRing);
  $('#ring-loop').addEventListener('click', () => { state.loop = !state.loop; updateRingUI(); });
  $('#ring-tempo').addEventListener('input', (event) => setTempo(event.target.value));

  function setMode(mode) {
    if (!modeNames.includes(mode)) return;
    ensurePowered(); commitTap();
    if (state.mode !== mode) { pauseSnake(); if (state.ringPlaying) stopRing(); }
    state.mode = mode;
    $$('.mode-card').forEach((button) => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-selected', String(active));
      button.tabIndex = active ? 0 : -1;
    });
    modeNames.forEach((name) => { $('#panel-' + name).hidden = name !== mode; });
    const captions = { snake: 'Да, все кнопки работают.', sms: 'Два раза на «2». Вы всё ещё помните.', ring: 'Уже напеваете? Мы тоже.' };
    $('#phone-footnote-text').textContent = captions[mode];
    $('#phone-select').setAttribute('aria-label', { snake: 'Начать игру / пауза', sms: 'Сохранить SMS', ring: 'Включить / остановить рингтон' }[mode]);
    updateKeyLabels();
    if (mode === 'snake') updateSnakeUI();
    if (mode === 'sms') updateSms();
    if (mode === 'ring') updateRingUI();
    drawScreen(performance.now());
  }

  $$('.mode-card').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));

  function ensurePowered() { if (!state.powered) setPower(true); }

  function setPower(powered) {
    state.powered = powered;
    $('#phone').classList.toggle('is-off', !powered);
    $('#power-button').setAttribute('aria-label', powered ? 'Выключить телефон' : 'Включить телефон');
    if (!powered) {
      pauseSnake(); stopRing(); commitTap();
      $('#phone-footnote-text').textContent = 'До связи. Кнопка питания — сверху.';
      canvas.setAttribute('aria-label', 'Телефон выключен. Нажмите кнопку питания сверху.');
    } else {
      tone(659.25, .12, .13, 'triangle'); setMode(state.mode);
    }
    drawScreen(performance.now());
  }

  $('#power-button').addEventListener('click', () => setPower(!state.powered));

  function selectAction() {
    if (!state.powered) return;
    if (state.mode === 'snake') toggleSnake();
    else if (state.mode === 'sms') saveSms();
    else toggleRing();
  }

  function clearAction() {
    if (!state.powered) return;
    if (state.mode === 'snake') {
      if (game.status === 'running') pauseSnake(); else resetSnake();
    } else if (state.mode === 'sms') deleteSmsCharacter();
    else stopRing();
  }

  function rockerAction(direction) {
    if (!state.powered) return;
    if (state.mode === 'snake') turnSnake(0, direction);
    else if (state.mode === 'sms') state.smsScroll = Math.max(0, Math.min(Math.max(0, messageLines(state.sms).length - 5), state.smsScroll + direction));
    else setTempo(state.tempo - direction * 5);
  }

  function keypadAction(key) {
    if (!state.powered) return;
    if (!(state.mode === 'ring' && state.ringPlaying)) tone(640 + (Number(key) || 0) * 34, .045, .075, 'sine');
    if (state.mode === 'sms') typeSmsKey(key);
    else if (state.mode === 'snake') {
      const directions = { 2: [0, -1], 4: [-1, 0], 6: [1, 0], 8: [0, 1] };
      if (directions[key]) turnSnake(...directions[key]);
      if (key === '5') toggleSnake();
    } else {
      if (key === '5') toggleRing();
      if (key === '*' || key === '4') setTempo(state.tempo - 5);
      if (key === '#' || key === '6') setTempo(state.tempo + 5);
      if (key === '0') { state.loop = !state.loop; updateRingUI(); }
    }
  }

  $('#phone-select').addEventListener('click', selectAction);
  $('#phone-clear').addEventListener('click', clearAction);
  $('#phone-up').addEventListener('click', () => rockerAction(-1));
  $('#phone-down').addEventListener('click', () => rockerAction(1));
  $$('.number-key').forEach((button) => button.addEventListener('click', () => keypadAction(button.dataset.key)));

  const mobileQuery = window.matchMedia('(max-width: 760px)');
  function updateTabOrientation() { $('.mode-list').setAttribute('aria-orientation', mobileQuery.matches ? 'horizontal' : 'vertical'); }
  if (mobileQuery.addEventListener) mobileQuery.addEventListener('change', updateTabOrientation);
  updateTabOrientation();

  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
    const target = event.target;
    if (target.matches('input, textarea, select') || target.isContentEditable) return;
    if (target.closest('.mode-list') && ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      let index = modeNames.indexOf(state.mode);
      if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = 2;
      else index = (index + (['ArrowDown', 'ArrowRight'].includes(event.key) ? 1 : 2)) % 3;
      setMode(modeNames[index]); $('#tab-' + modeNames[index]).focus(); return;
    }
    if (!state.powered) return;
    if (target.closest('.phone') && event.key === ' ') {
      event.preventDefault(); if (!event.repeat) selectAction(); return;
    }
    if (target.closest('button, a') && (event.key === ' ' || event.key === 'Enter')) return;
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) selectAction(); return; }
    if (event.key === 'Escape' || event.key === 'Backspace') { event.preventDefault(); clearAction(); return; }
    const directions = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };
    if (directions[event.key]) {
      event.preventDefault();
      if (state.mode === 'snake') turnSnake(...directions[event.key]);
      else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') rockerAction(event.key === 'ArrowUp' ? -1 : 1);
      else if (state.mode === 'ring') setTempo(state.tempo + (event.key === 'ArrowRight' ? 5 : -5));
      return;
    }
    if (/^[0-9*#]$/.test(event.key)) {
      event.preventDefault();
      if (event.repeat && state.mode !== 'sms') return;
      keypadAction(event.key);
      const button = $('.number-key[data-key="' + event.key + '"]');
      if (button) { button.classList.add('is-pressed'); setTimeout(() => button.classList.remove('is-pressed'), 110); }
    }
  });

  let touchStart;
  canvas.addEventListener('pointerdown', (event) => {
    if (state.mode !== 'snake' || !state.powered) return;
    touchStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', (event) => {
    if (!touchStart || event.pointerId !== touchStart.id) return;
    const dx = event.clientX - touchStart.x;
    const dy = event.clientY - touchStart.y;
    touchStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) { if (game.status !== 'running') toggleSnake(); return; }
    if (Math.abs(dx) > Math.abs(dy)) turnSnake(Math.sign(dx), 0); else turnSnake(0, Math.sign(dy));
  });
  canvas.addEventListener('pointercancel', () => { touchStart = null; });

  $('.brand').addEventListener('click', (event) => { event.preventDefault(); setMode('snake'); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pauseSnake(); if (state.ringPlaying) stopRing(); }
  });
  window.addEventListener('pagehide', () => { pauseSnake(); stopRing(); });

  function drawScreen(now) {
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, 132, 88);
    if (!state.powered) return;
    if (state.mode === 'snake') drawSnake(now);
    else if (state.mode === 'sms') drawSms(now);
    else drawRing(now);
  }

  let lastFrame = 0;
  function frame(now) {
    if (now - lastFrame >= 40) {
      if (state.powered && state.mode === 'snake' && game.status === 'running' && now - game.lastStep >= Math.max(75, 170 - game.score * .55)) {
        stepSnake(); game.lastStep = now;
      }
      drawScreen(now); lastFrame = now;
    }
    requestAnimationFrame(frame);
  }

  resetSnake(); updateSound(); renderHistory(); updateRingUI(); setMode('snake');
  requestAnimationFrame(frame);
})();
