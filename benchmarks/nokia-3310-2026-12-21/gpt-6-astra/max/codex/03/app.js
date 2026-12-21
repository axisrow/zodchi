(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const canvas = $('#screen');
  const ctx = canvas.getContext('2d');
  const ink = '#293a23';
  const glass = '#a5b576';
  const modes = ['snake', 'sms', 'tone'];
  let mode = 'snake';
  let powered = true;
  let soundEnabled = false;
  let toastTimer;
  let renderTime = 0;

  const storage = {
    read(key, fallback) {
      try {
        const value = localStorage.getItem('nokia3310.' + key);
        return value === null ? fallback : JSON.parse(value);
      } catch (_) { return fallback; }
    },
    write(key, value) {
      try { localStorage.setItem('nokia3310.' + key, JSON.stringify(value)); return true; }
      catch (_) { return false; }
    }
  };

  function announce(message) { $('#announcer').textContent = message; }
  function toast(message) {
    clearTimeout(toastTimer);
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3200);
  }
  function setIcon(element, name) { element.querySelector('use').setAttribute('href', '#i-' + name); }
  function scoreText(value) { return String(value).padStart(3, '0'); }

  // A hand-drawn 3 × 5 alphabet: every display element uses the original 84 × 48 grid.
  const font = {
    'А':'010101111101101','Б':'111100110101110','В':'110101110101110',
    'Г':'111100100100100','Д':'011101101111101','Е':'111100110100111',
    'Ё':'101111110100111','Ж':'101111010111101','З':'110001010001110',
    'И':'101101111101101','Й':'010101111101101','К':'101101110101101',
    'Л':'011101101101101','М':'101111111101101','Н':'101101111101101',
    'О':'010101101101010','П':'111101101101101','Р':'110101110100100',
    'С':'011100100100011','Т':'111010010010010','У':'101101011001110',
    'Ф':'010111111111010','Х':'101101010101101','Ц':'101101101111001',
    'Ч':'101101111001001','Ш':'101101101101111','Щ':'101101101111001',
    'Ъ':'110010011011011','Ы':'101101111111111','Ь':'100100110101110',
    'Э':'110001011001110','Ю':'101111111111101','Я':'011101011101101',
    'A':'010101111101101','B':'110101110101110','C':'011100100100011',
    'D':'110101101101110','E':'111100110100111','F':'111100110100100',
    'G':'011100101101011','H':'101101111101101','I':'111010010010111',
    'J':'001001001101010','K':'101101110101101','L':'100100100100111',
    'M':'101111111101101','N':'101111111111101','O':'010101101101010',
    'P':'110101110100100','Q':'010101101111011','R':'110101110101101',
    'S':'011100010001110','T':'111010010010010','U':'101101101101111',
    'V':'101101101101010','W':'101101111111101','X':'101101010101101',
    'Y':'101101010010010','Z':'111001010100111',
    '0':'111101101101111','1':'010110010010111','2':'110001010100111',
    '3':'110001010001110','4':'101101111001001','5':'111100110001110',
    '6':'011100111101111','7':'111001010010010','8':'111101111101111',
    '9':'111101111001110',' ':'000000000000000','.':'000000000000010',
    ',':'000000000010100',':':'000010000010000',';':'000010000010100',
    '!':'010010010000010','?':'110001010000010','-':'000000111000000',
    '+':'000010111010000','/':'001001010100100','(':'001010010010001',
    ')':'100010010010100','<':'001010100010001','>':'100010001010100',
    '=':'000111000111000','_':'000000000000111','"':'101101000000000',
    "'":'010010000000000','*':'000101010101000','#':'101111101111101',
    '@':'111101111100111','%':'101001010100101','[':'011010010010011',
    ']':'110010010010110','♥':'000101111111010'
  };

  function pixels(text, x, y, scale = 1, align = 'left') {
    const letters = [...String(text).toUpperCase()];
    const width = (letters.length * 4 - 1) * scale;
    if (align === 'center') x -= Math.floor(width / 2);
    if (align === 'right') x -= width;
    ctx.fillStyle = ink;
    letters.forEach((letter, index) => {
      const glyph = font[letter] || font['?'];
      for (let p = 0; p < 15; p++) {
        if (glyph[p] === '1') ctx.fillRect(x + index * 4 * scale + (p % 3) * scale, y + Math.floor(p / 3) * scale, scale, scale);
      }
    });
  }

  function statusBar(label) {
    ctx.fillStyle = ink;
    for (let i = 0; i < 4; i++) ctx.fillRect(2 + i * 2, 5 - i, 1, i + 1);
    ctx.fillRect(74, 1, 8, 5);
    ctx.clearRect(75, 2, 6, 3);
    ctx.fillRect(76, 2, 2, 3);
    ctx.fillRect(79, 2, 2, 3);
    ctx.fillRect(82, 2, 1, 3);
    pixels(label, 42, 1, 1, 'center');
  }

  function softKey(label, left = '') {
    pixels(label, 42, 43, 1, 'center');
    if (left) pixels(left, 2, 43);
  }

  // Snake uses 26 × 11 cells, with one queued turn per simulation step.
  const savedBest = Number(storage.read('best', 0));
  const game = {
    state: 'idle', score: 0,
    best: Number.isFinite(savedBest) ? Math.max(0, Math.floor(savedBest)) : 0,
    snake: [], direction: { x: 1, y: 0 }, queue: [], food: null,
    timer: null, difficulty: 'classic', won: false
  };
  const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const speeds = { easy: 245, classic: 165, fast: 105 };

  function placeFood() {
    const empty = [];
    const occupied = new Set(game.snake.map(p => p.x + ',' + p.y));
    for (let y = 0; y < 11; y++) {
      for (let x = 0; x < 26; x++) if (!occupied.has(x + ',' + y)) empty.push({ x, y });
    }
    if (!empty.length) { finishGame(true); return; }
    game.food = empty[Math.floor(Math.random() * empty.length)];
  }
  function runGameTimer() {
    clearInterval(game.timer);
    game.timer = setInterval(tickGame, speeds[game.difficulty]);
  }
  function startGame() {
    ensurePower();
    game.snake = [{ x: 8, y: 5 }, { x: 7, y: 5 }, { x: 6, y: 5 }, { x: 5, y: 5 }];
    game.direction = { x: 1, y: 0 };
    game.queue = [];
    game.score = 0;
    game.won = false;
    game.state = 'running';
    placeFood();
    runGameTimer();
    updateGameUI();
    render();
    announce('Игра началась. Управляйте стрелками. Пробел — пауза.');
  }
  function pauseGame() {
    if (game.state !== 'running') return;
    clearInterval(game.timer);
    game.timer = null;
    game.state = 'paused';
    updateGameUI();
    render();
    announce('Змейка на паузе.');
  }
  function gameAction() {
    ensurePower();
    if (game.state === 'running') pauseGame();
    else if (game.state === 'paused') {
      game.state = 'running';
      runGameTimer();
      updateGameUI();
      render();
      announce('Игра продолжается.');
    } else startGame();
  }
  function turn(name) {
    if (!powered || mode !== 'snake') return;
    if (game.state === 'idle' || game.state === 'over') startGame();
    if (game.state !== 'running' || game.queue.length >= 2) return;
    const next = directions[name];
    const last = game.queue.length ? game.queue[game.queue.length - 1] : game.direction;
    if (!next || (next.x === -last.x && next.y === -last.y) || (next.x === last.x && next.y === last.y)) return;
    game.queue.push(next);
  }
  function tickGame() {
    if (game.state !== 'running') return;
    if (game.queue.length) game.direction = game.queue.shift();
    const head = { x: game.snake[0].x + game.direction.x, y: game.snake[0].y + game.direction.y };
    const eating = head.x === game.food.x && head.y === game.food.y;
    const collisionBody = eating ? game.snake : game.snake.slice(0, -1);
    if (head.x < 0 || head.x >= 26 || head.y < 0 || head.y >= 11 || collisionBody.some(p => p.x === head.x && p.y === head.y)) {
      finishGame(false);
      return;
    }
    game.snake.unshift(head);
    if (eating) {
      game.score += 10;
      if (game.score > game.best) {
        game.best = game.score;
        storage.write('best', game.best);
      }
      beep(1250, .055);
      placeFood();
      updateGameUI();
      announce('Счёт: ' + game.score + '. Рекорд: ' + game.best + '.');
    } else game.snake.pop();
    render();
  }
  function finishGame(won) {
    clearInterval(game.timer);
    game.timer = null;
    game.state = 'over';
    game.won = won;
    beep(won ? 1400 : 210, .2);
    updateGameUI();
    render();
    announce((won ? 'Победа!' : 'Игра окончена.') + ' Счёт: ' + game.score + '. Можно сыграть ещё.');
  }
  function updateGameUI() {
    $('#best-score').textContent = scoreText(game.best);
    $('#current-score').textContent = scoreText(game.score);
    const labels = { idle: 'Начать игру', running: 'Пауза', paused: 'Продолжить', over: 'Сыграть ещё' };
    $('#game-action-label').textContent = labels[game.state];
    setIcon($('#game-action-icon'), game.state === 'running' ? 'pause' : game.state === 'idle' ? 'arrow' : 'play');
    $('#game-hint').textContent = game.state === 'over'
      ? (game.won ? 'Всё поле твоё. Вот это выдержка!' : game.score > 0 && game.score === game.best ? 'Новый рекорд. Легенда одобряет.' : 'Ещё одна попытка? Конечно, ещё одна.')
      : game.state === 'running' ? 'Пробел или кнопка 5 — сделать паузу.'
        : game.state === 'paused' ? 'Рекорд подождёт. Выдохни.' : 'Не кусай хвост. Береги нервы.';
    $('#game-hint').classList.toggle('attention', game.state === 'over');
    updateScreenLabel();
  }
  function drawSnake() {
    if (game.state === 'idle') {
      statusBar('SNAKE II');
      pixels('ЗМЕЙКА', 42, 13, 2, 'center');
      ctx.fillStyle = ink;
      const demo = [[25, 30], [28, 30], [31, 30], [31, 33], [34, 33], [37, 33], [40, 33], [43, 33], [43, 30], [43, 27], [46, 27], [49, 27]];
      demo.forEach(([x, y]) => ctx.fillRect(x, y, 3, 3));
      ctx.fillStyle = glass;
      ctx.fillRect(50, 27, 1, 1);
      ctx.fillStyle = ink;
      ctx.fillRect(59, 30, 3, 3);
      ctx.clearRect(60, 31, 1, 1);
      softKey('ИГРАТЬ');
      return;
    }
    statusBar('СЧЕТ ' + scoreText(game.score));
    ctx.fillStyle = ink;
    ctx.fillRect(1, 7, 82, 1);
    ctx.fillRect(1, 41, 82, 1);
    ctx.fillRect(1, 7, 1, 35);
    ctx.fillRect(82, 7, 1, 35);
    if (game.food) {
      const x = 3 + game.food.x * 3, y = 8 + game.food.y * 3;
      ctx.fillRect(x, y, 3, 3);
      ctx.clearRect(x + 1, y + 1, 1, 1);
    }
    game.snake.forEach((p, index) => {
      const x = 3 + p.x * 3, y = 8 + p.y * 3;
      ctx.fillStyle = ink;
      ctx.fillRect(x, y, 3, 3);
      if (index === 0) {
        ctx.fillStyle = glass;
        ctx.fillRect(x + (game.direction.x === -1 ? 0 : 2), y + (game.direction.y === 1 ? 2 : 0), 1, 1);
      }
    });
    if (game.state === 'paused' || game.state === 'over') {
      ctx.fillStyle = glass;
      ctx.fillRect(8, 16, 68, 20);
      ctx.fillStyle = ink;
      ctx.fillRect(10, 17, 64, 1);
      ctx.fillRect(10, 34, 64, 1);
      if (game.state === 'paused') pixels('ПАУЗА', 42, 21, 2, 'center');
      else {
        pixels(game.won ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА', 42, 20, 1, 'center');
        pixels('СЧЕТ ' + scoreText(game.score), 42, 28, 1, 'center');
      }
    }
    softKey(game.state === 'running' ? 'ПАУЗА' : game.state === 'paused' ? 'ДАЛЬШЕ' : 'ЕЩЕ РАЗ');
  }

  // SMS messages stay on this device. The physical keypad supports multi-tap input.
  const storedDraft = storage.read('draft', '');
  const storedRecipient = storage.read('recipient', 'Другу');
  const sms = {
    text: typeof storedDraft === 'string' ? storedDraft.slice(0, 160) : '',
    recipient: typeof storedRecipient === 'string' ? storedRecipient.slice(0, 32) : 'Другу',
    language: 'ru', uppercase: false, tap: null, tapTimer: null,
    sentUntil: 0, sentTimer: null, saved: true
  };
  const alphabets = {
    ru: { 1: '.,?!1', 2: 'абвг2', 3: 'дежзё3', 4: 'ийкл4', 5: 'мноп5', 6: 'рсту6', 7: 'фхцч7', 8: 'шщъы8', 9: 'ьэюя9', 0: ' 0' },
    en: { 1: '.,?!1', 2: 'abc2', 3: 'def3', 4: 'ghi4', 5: 'jkl5', 6: 'mno6', 7: 'pqrs7', 8: 'tuv8', 9: 'wxyz9', 0: ' 0' }
  };
  function commitTap() { clearTimeout(sms.tapTimer); sms.tap = null; }
  function saveDraft() {
    sms.saved = storage.write('draft', sms.text);
    storage.write('recipient', sms.recipient);
  }
  function updateSMS() {
    if ($('#sms-text').value !== sms.text) $('#sms-text').value = sms.text;
    if ($('#sms-recipient').value !== sms.recipient) $('#sms-recipient').value = sms.recipient;
    $('#sms-count').textContent = sms.text.length;
    $('#draft-status').textContent = sms.text ? (sms.saved ? 'Черновик сохранён' : 'Черновик в этой вкладке') : 'Каждое слово на счету';
    $('.message-meta').classList.toggle('limit', sms.text.length >= 150);
    const sent = sms.sentUntil > performance.now();
    $('#send-sms').disabled = !sms.text.trim() || !sms.recipient.trim() || sent;
    $('#send-sms span').textContent = sent ? 'Сохранено в отправленных' : 'Отправить SMS';
    setIcon($('#send-sms'), sent ? 'check' : 'arrow');
    let languageLabel = sms.language === 'ru' ? 'абв' : 'abc';
    if (sms.uppercase) languageLabel = languageLabel.toUpperCase();
    $('#sms-language').replaceChildren(document.createTextNode(languageLabel + ' '));
    const arrow = document.createElement('span');
    arrow.textContent = '↔';
    $('#sms-language').append(arrow);
    $('#sms-language').setAttribute('aria-label', 'Язык: ' + (sms.language === 'ru' ? 'русский' : 'английский') + '. Нажмите, чтобы сменить.');
    updateScreenLabel();
    render();
  }
  function resetSentState() {
    sms.sentUntil = 0;
    clearTimeout(sms.sentTimer);
    $('#sms-status').textContent = 'Демо: сообщения остаются только у тебя.';
  }
  function inputSMS(key) {
    if (key === '*') { switchLanguage(); return; }
    if (key === '#') {
      commitTap();
      sms.uppercase = !sms.uppercase;
      toast(sms.uppercase ? 'Заглавные буквы' : 'Строчные буквы');
      updateSMS();
      return;
    }
    const alphabet = alphabets[sms.language][key];
    if (!alphabet) return;
    resetSentState();
    const cycling = sms.tap && sms.tap.key === key && performance.now() - sms.tap.at < 850;
    if (!cycling && sms.text.length >= 160) { toast('Все 160 символов на месте. Сотри что-нибудь кнопкой C.'); return; }
    const index = cycling ? (sms.tap.index + 1) % alphabet.length : 0;
    let character = alphabet[index];
    if (sms.uppercase) character = character.toUpperCase();
    sms.text = (cycling ? sms.text.slice(0, -1) : sms.text) + character;
    sms.tap = { key, index, at: performance.now() };
    clearTimeout(sms.tapTimer);
    sms.tapTimer = setTimeout(() => { sms.tap = null; render(); }, 850);
    saveDraft();
    updateSMS();
  }
  function deleteSMSCharacter() {
    commitTap();
    resetSentState();
    sms.text = [...sms.text].slice(0, -1).join('');
    saveDraft();
    updateSMS();
  }
  function switchLanguage() {
    commitTap();
    sms.language = sms.language === 'ru' ? 'en' : 'ru';
    updateSMS();
    toast(sms.language === 'ru' ? 'Клавиатура телефона: русский' : 'Клавиатура телефона: English');
  }
  function sendSMS() {
    ensurePower();
    commitTap();
    if (!sms.text.trim()) { toast('Сначала напиши пару слов.'); return; }
    if (!sms.recipient.trim()) { toast('Укажи имя или номер получателя.'); $('#sms-recipient').focus(); return; }
    if (sms.sentUntil > performance.now()) return;
    const previous = storage.read('sent', []);
    const messages = Array.isArray(previous) ? previous.slice(-9) : [];
    messages.push({ to: sms.recipient.trim(), text: sms.text, date: new Date().toISOString() });
    const saved = storage.write('sent', messages);
    sms.sentUntil = performance.now() + 2300;
    $('#sms-status').textContent = saved ? 'SMS в отправленных этого браузера. В сеть не отправлялось.' : 'SMS принято в деморежиме. Хранилище браузера недоступно.';
    toast(saved ? 'SMS для «' + sms.recipient.trim() + '» сохранено на этом устройстве.' : 'Демо-SMS принято. Постоянное хранилище недоступно.');
    beep(1100, .09);
    updateSMS();
    announce('Сообщение принято в деморежиме. Настоящая SMS не отправлялась.');
    sms.sentTimer = setTimeout(() => { sms.sentUntil = 0; updateSMS(); }, 2300);
  }
  function smsLines() {
    const lines = [''];
    for (const char of sms.text) {
      if (char === '\n') { lines.push(''); continue; }
      if ([...lines[lines.length - 1]].length >= 19) lines.push('');
      lines[lines.length - 1] += char;
    }
    if ([...lines[lines.length - 1]].length === 19) lines.push('');
    return lines.slice(-4);
  }
  function drawSMS() {
    statusBar(sms.text.length + '/160');
    if (sms.sentUntil > performance.now()) {
      ctx.fillStyle = ink;
      [[31, 16], [34, 19], [37, 22], [40, 19], [43, 16], [46, 13], [49, 10]].forEach(([x, y]) => ctx.fillRect(x, y, 3, 3));
      pixels('СОХРАНЕНО', 42, 30, 1, 'center');
      softKey('ДЕМО SMS');
      return;
    }
    if (!sms.text) {
      ctx.fillStyle = ink;
      ctx.fillRect(31, 12, 23, 14);
      ctx.clearRect(32, 13, 21, 12);
      for (let i = 0; i < 10; i++) {
        ctx.fillRect(32 + i, 13 + Math.floor(i / 2), 1, 1);
        ctx.fillRect(52 - i, 13 + Math.floor(i / 2), 1, 1);
      }
      pixels('НАПИШИ МНЕ :)', 42, 32, 1, 'center');
    } else {
      const lines = smsLines();
      lines.forEach((line, i) => pixels(line, 4, 10 + i * 7));
      if (Math.floor(performance.now() / 500) % 2 === 0) {
        ctx.fillStyle = ink;
        const last = lines[lines.length - 1];
        ctx.fillRect(4 + [...last].length * 4, 10 + (lines.length - 1) * 7, 1, 5);
      }
    }
    softKey('ОТПР.');
    pixels(sms.language === 'ru' ? 'АБВ' : 'ABC', 2, 43);
  }

  // All sound is synthesized locally. Audio starts only after a user gesture.
  let audioContext = null;
  let masterGain = null;
  let volume = 45;
  let audioUnavailable = false;
  async function ensureAudio() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw new Error('Web Audio unavailable');
      if (!audioContext) {
        audioContext = new Audio();
        masterGain = audioContext.createGain();
        masterGain.gain.value = soundEnabled ? volume / 100 * .16 : 0;
        masterGain.connect(audioContext.destination);
      }
      if (audioContext.state === 'suspended') await audioContext.resume();
      return audioContext.state === 'running';
    } catch (_) {
      if (!audioUnavailable) toast('Этот браузер не воспроизводит звук. Визуализатор всё равно работает.');
      audioUnavailable = true;
      return false;
    }
  }
  function updateAudioGain() {
    if (masterGain && audioContext) masterGain.gain.setTargetAtTime(soundEnabled ? volume / 100 * .16 : 0, audioContext.currentTime, .02);
  }
  function updateSoundUI() {
    $('#sound-label').textContent = soundEnabled ? 'Звук вкл.' : 'Звук выкл.';
    $('#sound-toggle').setAttribute('aria-pressed', String(soundEnabled));
    $('#sound-toggle').setAttribute('aria-label', soundEnabled ? 'Выключить звук' : 'Включить звук');
    setIcon($('#sound-toggle'), soundEnabled ? 'sound' : 'muted');
    updateAudioGain();
  }
  async function beep(frequency = 900, duration = .04) {
    if (!soundEnabled || !(await ensureAudio()) || !soundEnabled) return;
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    osc.type = 'sine';
    osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(.32, now + .004);
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    osc.connect(gain); gain.connect(masterGain);
    osc.start(now); osc.stop(now + duration + .01);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  }

  const melody = [
    [88, .5], [86, .5], [78, 1], [80, 1], [85, .5], [83, .5],
    [74, 1], [76, 1], [83, .5], [81, .5], [73, 1], [76, 1], [81, 2]
  ];
  let noteOffset = 0;
  const notes = melody.map(([pitch, beats]) => {
    const duration = beats * 60 / 225;
    const note = { pitch, start: noteOffset, duration, frequency: 440 * Math.pow(2, (pitch - 69) / 12) };
    noteOffset += duration;
    return note;
  });
  const tone = { playing: false, repeat: true, started: 0, generation: 0, sources: new Set(), duration: 4 };
  const visualBars = Array.from({ length: 28 }, () => {
    const bar = document.createElement('i');
    $('#tone-visualizer').append(bar);
    return bar;
  });
  function stopToneSources() {
    for (const osc of tone.sources) {
      try { osc.stop(); } catch (_) { /* A completed note is already stopped. */ }
    }
    tone.sources.clear();
  }
  function scheduleMelody() {
    if (!audioContext || audioContext.state !== 'running') return;
    const baseTime = audioContext.currentTime + .025;
    for (const note of notes) {
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const filter = audioContext.createBiquadFilter();
      const start = baseTime + note.start;
      const length = note.duration * .88;
      osc.type = 'square';
      osc.frequency.value = note.frequency;
      filter.type = 'lowpass';
      filter.frequency.value = 3400;
      filter.Q.value = .45;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.55, start + .006);
      gain.gain.setValueAtTime(.43, start + Math.max(.008, length - .025));
      gain.gain.linearRampToValueAtTime(0, start + length);
      osc.connect(filter); filter.connect(gain); gain.connect(masterGain);
      tone.sources.add(osc);
      osc.onended = () => { tone.sources.delete(osc); osc.disconnect(); filter.disconnect(); gain.disconnect(); };
      osc.start(start);
      osc.stop(start + length + .01);
    }
  }
  async function startTone() {
    ensurePower();
    const generation = ++tone.generation;
    tone.playing = true;
    tone.started = performance.now();
    soundEnabled = true;
    updateSoundUI();
    updateToneUI();
    render();
    const ready = await ensureAudio();
    if (!tone.playing || tone.generation !== generation || mode !== 'tone' || !powered) return;
    tone.started = performance.now();
    if (ready) scheduleMelody();
    announce('Играет Nokia Tune.');
  }
  function stopTone() {
    tone.playing = false;
    tone.generation++;
    stopToneSources();
    updateToneUI();
    drawVisualizer(0);
    $('#tone-progress').style.width = '0%';
    $('#tone-time').textContent = '0:00';
    render();
  }
  function toneAction() { if (tone.playing) stopTone(); else void startTone(); }
  function updateToneUI() {
    $('#tone-action-label').textContent = tone.playing ? 'Остановить мелодию' : 'Слушать классику';
    setIcon($('#tone-action'), tone.playing ? 'pause' : 'play');
    $('#tone-visualizer').classList.toggle('playing', tone.playing);
    $('#repeat-toggle').classList.toggle('active', tone.repeat);
    $('#repeat-toggle').setAttribute('aria-pressed', String(tone.repeat));
    updateScreenLabel();
  }
  function activeNote(elapsed) { return notes.findIndex(n => elapsed >= n.start && elapsed < n.start + n.duration * .9); }
  function barHeight(index, elapsed) {
    if (!tone.playing) return 5 + Math.round((Math.sin(index * .72) + 1) * 2) * 3;
    const note = activeNote(elapsed);
    if (note === -1) return 3 + (index % 3) * 2;
    const wave = Math.abs(Math.sin(index * .38 + note * .8) * Math.cos(index * .17 - elapsed * 5));
    const envelope = Math.sin(Math.PI * (index + 1) / 29);
    return 5 + Math.round((wave * .7 + .3) * envelope * 8) * 6;
  }
  function drawVisualizer(elapsed) {
    visualBars.forEach((bar, index) => { bar.style.height = barHeight(index, elapsed) + 'px'; });
  }
  function drawTone() {
    const elapsed = tone.playing ? Math.max(0, (performance.now() - tone.started) / 1000) : 0;
    statusBar('МЕЛОДИИ');
    pixels('NOKIA TUNE', 42, 11, 1, 'center');
    ctx.fillStyle = ink;
    for (let i = 0; i < 20; i++) {
      const height = Math.max(2, Math.floor(barHeight(i + 4, elapsed) / 3));
      for (let j = 0; j < height; j += 3) ctx.fillRect(3 + i * 4, 37 - j, 2, 2);
    }
    softKey(tone.playing ? 'СТОП' : 'СЛУШАТЬ');
  }

  function updateScreenLabel() {
    let label = 'Телефон выключен.';
    if (powered) {
      if (mode === 'snake') {
        const state = { idle: 'Готова к игре', running: 'Идёт игра', paused: 'Пауза', over: 'Игра окончена' }[game.state];
        label = 'Змейка. ' + state + '. Счёт ' + game.score + '. Рекорд ' + game.best + '.';
      } else if (mode === 'sms') label = 'SMS. ' + sms.text.length + ' из 160 символов. ' + (sms.text || 'Сообщение пока пустое.');
      else label = 'Nokia Tune. ' + (tone.playing ? 'Воспроизведение и визуализация.' : 'Нажмите «Слушать классику».');
    }
    canvas.setAttribute('aria-label', label);
  }
  function render() {
    ctx.clearRect(0, 0, 84, 48);
    if (!powered) return;
    if (mode === 'snake') drawSnake();
    else if (mode === 'sms') drawSMS();
    else drawTone();
  }
  function setMode(next) {
    if (!modes.includes(next) || mode === next) return;
    if (mode === 'snake') pauseGame();
    if (mode === 'tone') stopTone();
    commitTap();
    mode = next;
    $$('.mode-tab').forEach(tab => {
      const active = tab.dataset.mode === mode;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    $$('.mode-panel').forEach(panel => { panel.hidden = panel.id !== 'panel-' + mode; });
    updateScreenLabel();
    render();
  }
  function updatePower() {
    $('#phone').classList.toggle('is-off', !powered);
    $('#connection-label').textContent = powered ? 'НА СВЯЗИ' : 'НЕ В СЕТИ';
    $('#connection-dot').style.background = powered ? '' : '#a1a696';
    $('#power-button').setAttribute('aria-label', powered ? 'Выключить телефон' : 'Включить телефон');
    updateScreenLabel();
    render();
  }
  function ensurePower() { if (!powered) { powered = true; updatePower(); } }
  function checkPower() {
    if (powered) return true;
    toast('Телефон выключен. Кнопка питания — на верхнем торце.');
    return false;
  }
  function selectKey() {
    if (!checkPower()) return;
    if (mode === 'snake') gameAction();
    else if (mode === 'sms') sendSMS();
    else toneAction();
  }
  function clearKey() {
    if (!checkPower()) return;
    if (mode === 'sms') deleteSMSCharacter();
    else if (mode === 'tone') stopTone();
    else if (game.state === 'running') pauseGame();
    else if (game.state !== 'idle') {
      game.state = 'idle'; game.score = 0; game.queue = [];
      updateGameUI(); render();
    }
    beep(700);
  }
  function changeVolume(delta) {
    volume = Math.min(100, Math.max(0, volume + delta));
    $('#volume').value = volume;
    updateAudioGain();
    toast('Громкость: ' + volume + '%');
  }
  function pressKey(key) {
    if (!checkPower()) return;
    if (mode !== 'tone') beep(800 + (Number(key) || 0) * 35);
    if (mode === 'sms') inputSMS(key);
    else if (mode === 'snake') {
      const name = { 2: 'up', 4: 'left', 6: 'right', 8: 'down' }[key];
      if (name) turn(name);
      else if (key === '5') gameAction();
    } else if (key === '5') toneAction();
    else if (key === '2') changeVolume(10);
    else if (key === '8') changeVolume(-10);
  }

  $$('.mode-tab').forEach(tab => {
    tab.addEventListener('click', () => setMode(tab.dataset.mode));
    tab.addEventListener('keydown', event => {
      let index = modes.indexOf(tab.dataset.mode);
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') index = (index + 1) % modes.length;
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') index = (index + modes.length - 1) % modes.length;
      else if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = modes.length - 1;
      else return;
      event.preventDefault(); event.stopPropagation();
      setMode(modes[index]);
      $('#tab-' + modes[index]).focus();
    });
  });
  $('#game-action').addEventListener('click', gameAction);
  $('#difficulty').addEventListener('change', event => {
    game.difficulty = event.target.value;
    if (game.state === 'running') runGameTimer();
  });
  $$('[data-direction]').forEach(button => button.addEventListener('click', () => { ensurePower(); turn(button.dataset.direction); }));
  $$('.phone-key').forEach(button => button.addEventListener('click', () => pressKey(button.dataset.key)));
  $('#select-key').addEventListener('click', selectKey);
  $('#clear-key').addEventListener('click', clearKey);
  $('#scroll-up').addEventListener('click', () => {
    if (!checkPower()) return;
    if (mode === 'snake') turn('up');
    else if (mode === 'tone') changeVolume(10);
    else { sms.uppercase = !sms.uppercase; commitTap(); updateSMS(); }
  });
  $('#scroll-down').addEventListener('click', () => {
    if (!checkPower()) return;
    if (mode === 'snake') turn('down');
    else if (mode === 'tone') changeVolume(-10);
    else switchLanguage();
  });
  $('#power-button').addEventListener('click', () => {
    if (powered) { pauseGame(); stopTone(); commitTap(); }
    powered = !powered;
    updatePower();
    announce(powered ? 'Nokia снова на связи.' : 'Телефон выключен.');
    if (powered) beep(1000, .12);
  });
  $('#sms-text').addEventListener('input', event => {
    commitTap(); resetSentState();
    sms.text = event.target.value.slice(0, 160);
    saveDraft(); updateSMS();
  });
  $('#sms-recipient').addEventListener('input', event => {
    resetSentState(); sms.recipient = event.target.value.slice(0, 32);
    saveDraft(); updateSMS();
  });
  $('#sms-language').addEventListener('click', switchLanguage);
  $('#send-sms').addEventListener('click', sendSMS);
  $('#tone-action').addEventListener('click', toneAction);
  $('#repeat-toggle').addEventListener('click', () => { tone.repeat = !tone.repeat; updateToneUI(); });
  $('#volume').addEventListener('input', event => { volume = Number(event.target.value); updateAudioGain(); });
  $('#sound-toggle').addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    updateSoundUI();
    if (soundEnabled) void beep(950, .07);
  });

  document.addEventListener('keydown', event => {
    if ($('#about-dialog').open || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    const target = event.target;
    if (target.closest('input,textarea,select,[role="tablist"]')) return;
    if (!powered) return;
    if (event.key === 'Escape') { event.preventDefault(); clearKey(); return; }
    if (((event.code === 'Space' && mode !== 'sms') || event.key === 'Enter') && !target.closest('button')) {
      event.preventDefault();
      if (!event.repeat) selectKey();
      return;
    }
    if (mode === 'snake') {
      const name = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right', W: 'up', S: 'down', A: 'left', D: 'right', ц: 'up', ы: 'down', ф: 'left', в: 'right' }[event.key];
      if (name) { event.preventDefault(); if (!event.repeat) turn(name); return; }
    }
    if (/^[0-9*#]$/.test(event.key)) {
      event.preventDefault();
      if (event.repeat) return;
      pressKey(event.key);
      const key = $$('.phone-key').find(button => button.dataset.key === event.key);
      if (key) { key.classList.add('pressed'); setTimeout(() => key.classList.remove('pressed'), 130); }
    } else if (mode === 'sms' && event.key === 'Backspace') {
      event.preventDefault(); deleteSMSCharacter();
    } else if (mode === 'sms' && event.key.length === 1 && !target.closest('button') && sms.text.length < 160) {
      event.preventDefault(); commitTap(); resetSentState();
      sms.text += event.key;
      saveDraft(); updateSMS();
    }
  });

  let touchStart = null;
  canvas.addEventListener('pointerdown', event => {
    if (mode !== 'snake' || !powered) return;
    touchStart = { x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', event => {
    if (!touchStart) return;
    const dx = event.clientX - touchStart.x, dy = event.clientY - touchStart.y;
    touchStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) gameAction();
    else turn(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
  });
  canvas.addEventListener('pointercancel', () => { touchStart = null; });

  const dialog = $('#about-dialog');
  $('#about-button').addEventListener('click', () => { pauseGame(); if (tone.playing) stopTone(); dialog.showModal(); });
  $('#close-dialog').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pauseGame(); if (tone.playing) stopTone(); }
  });
  window.addEventListener('pagehide', () => { pauseGame(); stopTone(); });

  function animate(now) {
    if (tone.playing && !document.hidden && now - renderTime > 65) {
      let elapsed = (now - tone.started) / 1000;
      if (elapsed >= tone.duration) {
        if (tone.repeat) {
          stopToneSources();
          tone.started = now;
          elapsed = 0;
          scheduleMelody();
        } else { stopTone(); elapsed = 0; announce('Мелодия завершена.'); }
      }
      drawVisualizer(elapsed);
      $('#tone-progress').style.width = Math.min(100, elapsed / tone.duration * 100) + '%';
      $('#tone-time').textContent = '0:0' + Math.floor(elapsed);
      render(); renderTime = now;
    } else if (mode === 'sms' && !document.hidden && now - renderTime > 250) {
      render(); renderTime = now;
    }
    requestAnimationFrame(animate);
  }

  updateGameUI();
  updateSMS();
  updateToneUI();
  updateSoundUI();
  drawVisualizer(0);
  render();
  requestAnimationFrame(animate);
})();
