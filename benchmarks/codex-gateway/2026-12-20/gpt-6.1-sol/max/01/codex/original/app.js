(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const dom = {
    canvas: $('#lcd'), primary: $('#primary-action'), primaryLabel: $('#primary-label'),
    caption: $('#action-caption'), sound: $('#sound-toggle'), soundLabel: $('#sound-label'),
    navi: $('#navi-key'), clear: $('#clear-key'), power: $('#power-button'),
    best: $('#best-score'), sms: $('#sms-input'), counter: $('#sms-counter'),
    send: $('#send-sms'), smsStatus: $('#sms-status'), play: $('#play-track'),
    repeat: $('#repeat-track'), volume: $('#volume'), volumeValue: $('#volume-value'),
    progress: $('#track-progress'), elapsed: $('#track-elapsed'), duration: $('#track-duration'),
    toast: $('#toast'), status: $('#screen-status')
  };
  const ctx = dom.canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const INK = '#293d29';
  const LCD = '#a9bd7d';
  const GRID = { width: 26, height: 10, cell: 3, x: 3, y: 10 };
  const SPEEDS = { 1: 220, 2: 155, 3: 105 };
  const DIRECTIONS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  const PHONE_DIRECTIONS = { 2: 'up', 4: 'left', 6: 'right', 8: 'down' };
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function readMemory(key, fallback) {
    try { const value = localStorage.getItem(key); return value === null ? fallback : JSON.parse(value); }
    catch { return fallback; }
  }
  function writeMemory(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* The phone also works without storage. */ }
  }

  const savedBest = readMemory('nokia3310-best', 0);
  const savedDraft = readMemory('nokia3310-draft', '');
  const savedMessages = readMemory('nokia3310-messages', []);
  const state = {
    mode: 'snake', powered: true, sound: false, volume: .45, speed: 2,
    best: Number.isFinite(savedBest) ? Math.max(0, Math.floor(savedBest)) : 0,
    snake: { status: 'ready', body: [], direction: DIRECTIONS.right, queued: null, food: null, score: 0, elapsed: 0 },
    sms: {
      draft: typeof savedDraft === 'string' ? savedDraft.slice(0, 160) : '',
      language: 'ru', pending: null, status: 'compose',
      messages: Array.isArray(savedMessages) ? savedMessages.slice(-20) : []
    },
    ring: { playing: false, elapsed: 0, startedAt: 0, repeat: false }
  };

  // An original bitmap alphabet. Every mark on the LCD is a real display pixel.
  const FONT = {
    ' ': ['0','0','0','0','0'],
    A: ['010','101','111','101','101'], B: ['110','101','110','101','110'],
    C: ['011','100','100','100','011'], D: ['110','101','101','101','110'],
    E: ['111','100','110','100','111'], F: ['111','100','110','100','100'],
    G: ['011','100','101','101','011'], H: ['101','101','111','101','101'],
    I: ['111','010','010','010','111'], J: ['001','001','001','101','010'],
    K: ['101','101','110','101','101'], L: ['100','100','100','100','111'],
    M: ['10001','11011','10101','10001','10001'], N: ['1001','1101','1011','1001','1001'],
    O: ['010','101','101','101','010'], P: ['110','101','110','100','100'],
    Q: ['010','101','101','111','011'], R: ['110','101','110','101','101'],
    S: ['011','100','010','001','110'], T: ['111','010','010','010','010'],
    U: ['101','101','101','101','111'], V: ['101','101','101','101','010'],
    W: ['10001','10001','10101','11011','10001'], X: ['101','101','010','101','101'],
    Y: ['101','101','010','010','010'], Z: ['111','001','010','100','111'],
    0: ['111','101','101','101','111'], 1: ['010','110','010','010','111'],
    2: ['110','001','010','100','111'], 3: ['110','001','010','001','110'],
    4: ['101','101','111','001','001'], 5: ['111','100','110','001','110'],
    6: ['011','100','111','101','111'], 7: ['111','001','010','010','010'],
    8: ['111','101','111','101','111'], 9: ['111','101','111','001','110'],
    '.': ['0','0','0','0','1'], ',': ['00','00','00','01','10'],
    ':': ['0','1','0','1','0'], ';': ['00','01','00','01','10'],
    '!': ['1','1','1','0','1'], '?': ['110','001','010','000','010'],
    '-': ['000','000','111','000','000'], '+': ['000','010','111','010','000'],
    '/': ['001','001','010','100','100'], '(': ['01','10','10','10','01'],
    ')': ['10','01','01','01','10'], '*': ['000','101','010','101','000'],
    '#': ['01010','11111','01010','11111','01010'], '=': ['000','111','000','111','000'],
    '<': ['001','010','100','010','001'], '>': ['100','010','001','010','100'],
    '♥': ['01010','11111','11111','01110','00100'],
    'Б': ['111','100','110','101','110'], 'Г': ['111','100','100','100','100'],
    'Д': ['0110','0110','1010','1111','1001'], 'Ж': ['10101','10101','01110','10101','10101'],
    'З': ['110','001','010','001','110'], 'И': ['101','101','111','101','101'],
    'Й': ['010','101','111','101','101'], 'Л': ['011','101','101','101','101'],
    'П': ['111','101','101','101','101'], 'У': ['101','101','011','001','110'],
    'Ф': ['010','111','111','111','010'], 'Ц': ['1010','1010','1010','1111','0001'],
    'Ч': ['101','101','111','001','001'], 'Ш': ['10101','10101','10101','10101','11111'],
    'Щ': ['101010','101010','101010','111110','000001'], 'Ъ': ['1100','0100','0110','0101','0110'],
    'Ы': ['1001','1001','1101','1011','1101'], 'Ь': ['100','100','110','101','110'],
    'Э': ['110','001','111','001','110'], 'Ю': ['1010','1101','1101','1101','1010'],
    'Я': ['011','101','011','101','101']
  };
  Object.entries({ А: 'A', В: 'B', Е: 'E', Ё: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X' })
    .forEach(([letter, equivalent]) => { FONT[letter] = FONT[equivalent]; });
  const UNKNOWN = ['111','101','101','101','111'];
  const glyph = (char) => FONT[char.toUpperCase()] || UNKNOWN;

  function textWidth(text, scale = 1) {
    return Math.max(0, [...String(text)].reduce((width, char) => width + glyph(char)[0].length + 1, 0) - 1) * scale;
  }
  function text(textValue, x, y, scale = 1, align = 'left') {
    const value = String(textValue);
    if (align === 'center') x -= Math.floor(textWidth(value, scale) / 2);
    if (align === 'right') x -= textWidth(value, scale);
    ctx.fillStyle = INK;
    for (const char of value) {
      const pixels = glyph(char);
      pixels.forEach((row, py) => {
        [...row].forEach((pixel, px) => {
          if (pixel === '1') ctx.fillRect(x + px * scale, y + py * scale, scale, scale);
        });
      });
      x += (pixels[0].length + 1) * scale;
    }
    return x;
  }
  function line(x, y, width, opacity = 1) {
    ctx.globalAlpha = opacity;
    ctx.fillStyle = INK;
    ctx.fillRect(x, y, width, 1);
    ctx.globalAlpha = 1;
  }
  function statusBar(label = '') {
    ctx.fillStyle = INK;
    ctx.fillRect(2, 1, 1, 6);
    ctx.fillRect(1, 1, 3, 1);
    for (let i = 0; i < 4; i++) ctx.fillRect(5 + i * 2, 6 - i, 1, i + 1);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.strokeRect(71.5, 1.5, 9, 5);
    ctx.fillRect(81, 3, 1, 2);
    ctx.fillRect(73, 3, 6, 2);
    if (label) text(label, 43, 2, 1, 'center');
  }
  function softKey(label, right = '') {
    line(3, 40, 78, .35);
    text(label, right ? 3 : 42, 42, 1, right ? 'left' : 'center');
    if (right) text(right, 81, 42, 1, 'right');
  }
  function envelope(x, y, width = 22, height = 13) {
    ctx.strokeStyle = INK;
    ctx.strokeRect(x + .5, y + .5, width - 1, height - 1);
    for (let i = 1; i < Math.floor(width / 2); i++) {
      const py = Math.floor(i * (height / 2) / (width / 2));
      ctx.fillRect(x + i, y + py, 1, 1);
      ctx.fillRect(x + width - 1 - i, y + py, 1, 1);
    }
  }

  function announce(message) {
    dom.status.textContent = message;
    dom.canvas.setAttribute('aria-label', message);
  }
  let toastTimer;
  function toast(message) {
    clearTimeout(toastTimer);
    dom.toast.textContent = message;
    dom.toast.classList.add('visible');
    toastTimer = setTimeout(() => dom.toast.classList.remove('visible'), 3000);
  }

  // Audio is synthesized locally, and is only initialized after a user gesture.
  let audio = null;
  let master = null;
  const ringVoices = new Set();
  function ensureAudio() {
    if (!audio) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      try {
        audio = new Audio();
        master = audio.createGain();
        const filter = audio.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 3500;
        master.connect(filter);
        filter.connect(audio.destination);
        master.gain.value = state.sound ? state.volume * .28 : 0;
      } catch { audio = null; master = null; return false; }
    }
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    return true;
  }
  function setSound(enabled) {
    state.sound = enabled;
    if (enabled && !ensureAudio()) {
      state.sound = false;
      toast('Звук недоступен. Пиксели продолжают танцевать.');
    }
    if (master) master.gain.setTargetAtTime(state.sound ? state.volume * .28 : 0, audio.currentTime, .02);
    if (state.sound && state.ring.playing) scheduleTune(state.ring.elapsed);
    renderSound();
  }
  function tone(frequency, duration, delay = 0, type = 'square', level = .3, isRingtone = false) {
    if (!audio || !master || !state.sound) return;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime + delay + .01;
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + .005);
    gain.gain.setValueAtTime(level, start + Math.max(.006, duration - .025));
    gain.gain.exponentialRampToValueAtTime(.0001, start + Math.max(.012, duration));
    oscillator.connect(gain);
    gain.connect(master);
    if (isRingtone) ringVoices.add(oscillator);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); ringVoices.delete(oscillator); };
    oscillator.start(start);
    oscillator.stop(start + duration + .02);
  }
  function keyTone(key) {
    if (!state.sound || !ensureAudio()) return;
    const layout = ['123', '456', '789', '*0#'];
    const row = layout.findIndex((keys) => keys.includes(String(key)));
    if (row < 0) { tone(880, .045, 0, 'sine', .13); return; }
    const column = layout[row].indexOf(String(key));
    tone([697, 770, 852, 941][row], .065, 0, 'sine', .13);
    tone([1209, 1336, 1477][column], .065, 0, 'sine', .1);
  }
  function stopRingVoices() {
    for (const voice of ringVoices) { try { voice.stop(); } catch { /* Already ended. */ } }
    ringVoices.clear();
  }
  function frequency(note) {
    const match = /^([A-G])(#?)(\d)$/.exec(note);
    const semitone = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }[match[1]];
    const midi = (Number(match[3]) + 1) * 12 + semitone + (match[2] ? 1 : 0);
    return 440 * 2 ** ((midi - 69) / 12);
  }
  let tuneTime = 0;
  const TUNE = [
    ['E5', 1], ['D5', 1], ['F#4', 2], ['G#4', 2], ['C#5', 1], ['B4', 1],
    ['D4', 2], ['E4', 2], ['B4', 1], ['A4', 1], ['C#4', 2], ['E4', 2], ['A4', 4]
  ].map(([note, length]) => {
    const item = { note, frequency: frequency(note), start: tuneTime, duration: length * .25 };
    tuneTime += item.duration;
    return item;
  });
  const TUNE_DURATION = tuneTime + .45;
  const clock = (seconds) => `0:${String(Math.floor(seconds)).padStart(2, '0')}`;

  function scheduleTune(offset) {
    stopRingVoices();
    for (const note of TUNE) {
      const remaining = note.start + note.duration - offset;
      if (remaining > .025) {
        tone(note.frequency, Math.min(note.duration, remaining) * .88, Math.max(0, note.start - offset), 'square', .28, true);
      }
    }
  }
  function playRingtone() {
    if (!state.powered) powerOn();
    if (state.ring.playing) { pauseRingtone(); return; }
    setSound(true);
    if (state.ring.elapsed >= TUNE_DURATION) state.ring.elapsed = 0;
    state.ring.playing = true;
    state.ring.startedAt = performance.now() - state.ring.elapsed * 1000;
    scheduleTune(state.ring.elapsed);
    announce('Nokia Tune. Воспроизведение классического рингтона.');
    updateUI();
  }
  function pauseRingtone(reset = false) {
    if (state.ring.playing) state.ring.elapsed = Math.min(TUNE_DURATION, (performance.now() - state.ring.startedAt) / 1000);
    state.ring.playing = false;
    if (reset) state.ring.elapsed = 0;
    stopRingVoices();
    updateUI();
  }
  function setVolume(value) {
    state.volume = Math.max(0, Math.min(1, value));
    dom.volume.value = Math.round(state.volume * 100);
    dom.volumeValue.textContent = `${Math.round(state.volume * 100)}%`;
    if (master) master.gain.setTargetAtTime(state.sound ? state.volume * .28 : 0, audio.currentTime, .02);
  }

  function newSnake() {
    Object.assign(state.snake, {
      status: 'ready', body: Array.from({ length: 5 }, (_, i) => ({ x: 12 - i, y: 5 })),
      direction: DIRECTIONS.right, queued: null, score: 0, elapsed: 0
    });
    placeFood();
  }
  function placeFood() {
    const free = [];
    for (let y = 0; y < GRID.height; y++) {
      for (let x = 0; x < GRID.width; x++) {
        if (!state.snake.body.some((part) => part.x === x && part.y === y)) free.push({ x, y });
      }
    }
    state.snake.food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
  }
  function startSnake() {
    if (!state.powered) powerOn();
    const snake = state.snake;
    if (snake.status === 'running') { pauseSnake(); return; }
    if (snake.status === 'over' || snake.status === 'won') newSnake();
    snake.status = 'running';
    snake.elapsed = 0;
    announce(`Змейка. Игра идёт. Счёт ${snake.score}. Управление стрелками или 2, 4, 6, 8. Пробел — пауза.`);
    updateUI();
  }
  function pauseSnake() {
    if (state.snake.status !== 'running') return;
    state.snake.status = 'paused';
    state.snake.elapsed = 0;
    announce(`Змейка на паузе. Счёт ${state.snake.score}. Нажмите центральную кнопку, чтобы продолжить.`);
    updateUI();
  }
  function steer(direction) {
    if (!state.powered) return;
    if (state.mode === 'ringtone') {
      setVolume(state.volume + (direction === 'up' || direction === 'right' ? .05 : -.05));
      return;
    }
    if (state.mode !== 'snake') return;
    if (['ready', 'over', 'won'].includes(state.snake.status)) startSnake();
    if (state.snake.status !== 'running' || state.snake.queued) return;
    const next = DIRECTIONS[direction];
    const current = state.snake.direction;
    if ((next.x !== -current.x || next.y !== -current.y) && (next.x !== current.x || next.y !== current.y)) {
      state.snake.queued = next;
    }
  }
  function stepSnake() {
    const snake = state.snake;
    if (snake.queued) { snake.direction = snake.queued; snake.queued = null; }
    const head = { x: snake.body[0].x + snake.direction.x, y: snake.body[0].y + snake.direction.y };
    const eating = snake.food && head.x === snake.food.x && head.y === snake.food.y;
    const collisionBody = eating ? snake.body : snake.body.slice(0, -1);
    if (head.x < 0 || head.x >= GRID.width || head.y < 0 || head.y >= GRID.height || collisionBody.some((part) => part.x === head.x && part.y === head.y)) {
      snake.status = 'over';
      tone(180, .2, 0, 'square', .15);
      announce(`Игра окончена. Счёт ${snake.score}. Рекорд ${state.best}. Можно сыграть ещё раз.`);
      updateUI();
      return;
    }
    snake.body.unshift(head);
    if (eating) {
      snake.score += 10;
      tone(1047, .07, 0, 'square', .18);
      if (snake.score > state.best) {
        state.best = snake.score;
        writeMemory('nokia3310-best', state.best);
      }
      placeFood();
      if (!snake.food) {
        snake.status = 'won';
        announce(`Победа! Все пиксели ваши. Счёт ${snake.score}.`);
      } else {
        announce(`Змейка. Счёт ${snake.score}.`);
      }
      updateUI();
    } else snake.body.pop();
  }

  const LETTERS = {
    ru: { 1: '.,!?1', 2: 'АБВГ2', 3: 'ДЕЖЗ3', 4: 'ИЙКЛ4', 5: 'МНОП5', 6: 'РСТУ6', 7: 'ФХЦЧ7', 8: 'ШЩЪЫ8', 9: 'ЬЭЮЯ9', '*': '.,!?:;♥' },
    en: { 1: '.,!?1', 2: 'ABC2', 3: 'DEF3', 4: 'GHI4', 5: 'JKL5', 6: 'MNO6', 7: 'PQRS7', 8: 'TUV8', 9: 'WXYZ9', '*': '.,!?:;♥' }
  };
  function commitCharacter() { state.sms.pending = null; }
  function setDraft(value, caret = value.length) {
    state.sms.draft = value.slice(0, 160);
    state.sms.status = 'compose';
    dom.sms.value = state.sms.draft;
    const position = Math.min(caret, state.sms.draft.length);
    dom.sms.setSelectionRange(position, position);
    writeMemory('nokia3310-draft', state.sms.draft);
    updateSMSControls();
    updatePrimary();
  }
  function insertSMS(value) {
    if (state.sms.status === 'sending') return;
    commitCharacter();
    const start = dom.sms.selectionStart;
    const end = dom.sms.selectionEnd;
    if (state.sms.draft.length - (end - start) + value.length > 160) { toast('Все 160 символов заняты. Краткость — талант.'); return; }
    setDraft(state.sms.draft.slice(0, start) + value + state.sms.draft.slice(end), start + value.length);
  }
  function phoneType(key) {
    const sms = state.sms;
    if (sms.status === 'sending') return;
    if (key === '#') {
      commitCharacter();
      sms.language = sms.language === 'ru' ? 'en' : 'ru';
      toast(`Клавиатура: ${sms.language === 'ru' ? 'АБВ — русский' : 'ABC — English'}`);
      return;
    }
    if (key === '0') { insertSMS(' '); return; }
    const letters = [...LETTERS[sms.language][key]];
    const now = performance.now();
    const previous = sms.pending;
    if (previous && previous.key === key && now < previous.expires && dom.sms.selectionStart === previous.position + 1 && dom.sms.selectionStart === dom.sms.selectionEnd) {
      previous.index = (previous.index + 1) % letters.length;
      previous.expires = now + 850;
      setDraft(sms.draft.slice(0, previous.position) + letters[previous.index] + sms.draft.slice(previous.position + 1), previous.position + 1);
      sms.pending = previous;
    } else {
      const position = dom.sms.selectionStart;
      const originalLength = sms.draft.length;
      const selectionLength = dom.sms.selectionEnd - position;
      insertSMS(letters[0]);
      if (originalLength - selectionLength < 160) sms.pending = { key, index: 0, position, expires: now + 850 };
    }
  }
  function deleteSMS() {
    if (state.sms.status === 'sending') return;
    commitCharacter();
    if (state.sms.status === 'sent') { setDraft(''); return; }
    const start = dom.sms.selectionStart;
    const end = dom.sms.selectionEnd;
    const from = start === end ? Math.max(0, start - 1) : start;
    // Keep an emoji intact when the preceding symbol is a UTF-16 surrogate pair.
    const adjusted = from > 0 && /[\uDC00-\uDFFF]/.test(state.sms.draft[from]) && /[\uD800-\uDBFF]/.test(state.sms.draft[from - 1]) ? from - 1 : from;
    setDraft(state.sms.draft.slice(0, adjusted) + state.sms.draft.slice(end), adjusted);
  }
  function sendSMS() {
    if (state.sms.status === 'sending') return;
    if (state.sms.status === 'sent') { setDraft(''); dom.sms.focus({ preventScroll: true }); return; }
    if (!state.sms.draft.trim()) {
      toast('Наберите сообщение. Кому-то будет приятно :)');
      dom.sms.focus({ preventScroll: true });
      return;
    }
    commitCharacter();
    const body = state.sms.draft;
    state.sms.status = 'sending';
    dom.sms.blur();
    announce('Сохраняем SMS в памяти телефона.');
    updateUI();
    setTimeout(() => {
      state.sms.messages.push({ body, date: new Date().toISOString() });
      state.sms.messages = state.sms.messages.slice(-20);
      writeMemory('nokia3310-messages', state.sms.messages);
      state.sms.draft = '';
      state.sms.status = 'sent';
      dom.sms.value = '';
      writeMemory('nokia3310-draft', '');
      tone(988, .08, 0, 'sine', .2);
      tone(1319, .14, .12, 'sine', .2);
      announce('SMS сохранено на этом устройстве.');
      toast('Привет из настоящего сохранён в памяти телефона.');
      updateUI();
    }, 850);
  }
  function updateSMSControls() {
    dom.counter.textContent = `${state.sms.draft.length} / 160`;
    dom.send.disabled = !state.sms.draft.trim() || state.sms.status === 'sending';
    dom.sms.disabled = state.sms.status === 'sending';
    dom.send.querySelector('span').textContent = state.sms.status === 'sending' ? 'Отправляем…' : 'Отправить в прошлое';
    dom.smsStatus.textContent = state.sms.status === 'sent'
      ? `Сохранено в памяти · SMS №${state.sms.messages.length}`
      : 'SMS сохранится только у вас.';
  }

  function powerOn() {
    state.powered = true;
    updateUI();
    announce('Nokia 3310 включена. Снова на связи.');
  }
  function togglePower() {
    if (!state.powered) { powerOn(); keyTone('power'); toast('Снова на связи.'); return; }
    pauseSnake();
    if (state.ring.playing) pauseRingtone();
    state.powered = false;
    commitCharacter();
    announce('Телефон выключен. Нажмите кнопку питания, чтобы включить.');
    updateUI();
  }
  function setMode(mode) {
    if (!['snake', 'sms', 'ringtone'].includes(mode)) return;
    if (!state.powered) powerOn();
    if (state.mode !== mode) {
      if (state.mode === 'snake') pauseSnake();
      if (state.mode === 'ringtone' && state.ring.playing) pauseRingtone();
      commitCharacter();
      state.mode = mode;
    }
    updateUI();
    announce({ snake: 'Змейка. Нажмите центральную кнопку, чтобы играть.', sms: 'Редактор SMS. Пишите с клавиатуры или кнопками телефона. Решётка переключает русский и английский.', ringtone: 'Nokia Tune. Нажмите центральную кнопку, чтобы послушать.' }[mode]);
  }
  function primaryAction() {
    if (!state.powered) { powerOn(); return; }
    if (state.mode === 'snake') startSnake();
    if (state.mode === 'sms') sendSMS();
    if (state.mode === 'ringtone') playRingtone();
  }
  function clearAction() {
    if (!state.powered) return;
    keyTone('clear');
    if (state.mode === 'sms') { deleteSMS(); return; }
    if (state.mode === 'ringtone') { pauseRingtone(true); return; }
    if (state.snake.status === 'running') pauseSnake();
    else { newSnake(); updateUI(); announce('Змейка готова к новой игре.'); }
  }
  function numberAction(key) {
    if (!state.powered) return;
    keyTone(key);
    if (state.mode === 'sms') phoneType(key);
    else if (PHONE_DIRECTIONS[key]) steer(PHONE_DIRECTIONS[key]);
    else if (key === '5') primaryAction();
    else if (key === '0' && state.mode === 'ringtone') pauseRingtone(true);
  }
  function renderSound() {
    dom.sound.setAttribute('aria-pressed', String(state.sound));
    dom.sound.setAttribute('aria-label', state.sound ? 'Выключить звук' : 'Включить звук');
    dom.sound.querySelector('use').setAttribute('href', state.sound ? '#icon-sound' : '#icon-mute');
    dom.soundLabel.textContent = state.sound ? 'Звук вкл.' : 'Звук выкл.';
  }
  function updatePrimary() {
    let label;
    let caption;
    if (!state.powered) {
      label = 'Включить телефон';
      caption = 'и снова быть на связи';
    } else if (state.mode === 'snake') {
      label = { ready: 'Сыграть в змейку', running: 'Поставить на паузу', paused: 'Продолжить игру', over: 'Ещё одну партию', won: 'Сыграть ещё раз' }[state.snake.status];
      caption = state.snake.status === 'running' ? 'Пробел — пауза. Стрелки — поворот.' : 'или нажмите центральную кнопку';
    } else if (state.mode === 'sms') {
      label = state.sms.status === 'sent' ? 'Написать ещё' : state.sms.status === 'sending' ? 'Летим в прошлое…' : state.sms.draft.trim() ? 'Отправить SMS' : 'Написать SMS';
      caption = '160 символов, чтобы сказать главное';
    } else {
      label = state.ring.playing ? 'Пауза. Вспоминаем.' : state.ring.elapsed >= TUNE_DURATION ? 'Послушать ещё раз' : 'Та самая мелодия';
      caption = 'рекомендуем включить звук';
    }
    dom.primaryLabel.textContent = label;
    dom.primary.disabled = state.mode === 'sms' && state.sms.status === 'sending' && state.powered;
    dom.caption.replaceChildren();
    const key = document.createElement('span');
    key.className = 'tiny-key';
    key.textContent = '↵';
    dom.caption.append(key, document.createTextNode(` ${caption}`));
    dom.navi.setAttribute('aria-label', `Центральная кнопка — ${label.toLowerCase()}`);
  }
  function updateUI() {
    $$('.feature-button').forEach((button) => {
      const selected = button.dataset.mode === state.mode;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    $$('.tool-pane').forEach((pane) => { pane.hidden = pane.id !== `${state.mode}-tools`; });
    $$('.speed-options button').forEach((button) => {
      const selected = Number(button.dataset.speed) === state.speed;
      button.classList.toggle('selected', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    dom.best.textContent = String(state.best).padStart(3, '0');
    dom.power.setAttribute('aria-label', state.powered ? 'Выключить телефон' : 'Включить телефон');
    dom.play.querySelector('span').textContent = state.ring.playing ? 'Пауза' : state.ring.elapsed >= TUNE_DURATION ? 'Ещё раз' : 'Слушать';
    dom.play.querySelector('use').setAttribute('href', state.ring.playing ? '#icon-pause' : '#icon-play');
    dom.repeat.setAttribute('aria-pressed', String(state.ring.repeat));
    updatePrimary();
    updateSMSControls();
    renderSound();
  }

  function drawSnake(now) {
    const snake = state.snake;
    if (snake.status === 'ready') {
      const date = new Date();
      statusBar(`${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`);
      text('SNAKE', 42, 12, 2, 'center');
      const shape = [[22,29],[25,29],[28,29],[28,32],[28,35],[31,35],[34,35],[37,35],[40,35],[43,35],[43,32],[43,29],[46,29],[49,29],[52,29]];
      shape.forEach(([x, y]) => ctx.fillRect(x, y, 3, 3));
      ctx.fillStyle = LCD;
      ctx.fillRect(53, 29, 1, 1);
      ctx.fillStyle = INK;
      const bob = reducedMotion ? 0 : Math.floor(now / 650) % 2;
      ctx.fillRect(62, 30 + bob, 3, 3);
      ctx.fillRect(63, 29 + bob, 1, 5);
      softKey('Играть');
      return;
    }
    text(String(snake.score).padStart(3, '0'), 3, 1);
    text('HI', 48, 1);
    text(String(state.best).padStart(3, '0'), 81, 1, 1, 'right');
    ctx.strokeStyle = INK;
    ctx.strokeRect(1.5, 8.5, 81, 32);
    snake.body.forEach((part, i) => {
      const x = GRID.x + part.x * GRID.cell;
      const y = GRID.y + part.y * GRID.cell;
      ctx.fillStyle = INK;
      ctx.fillRect(x, y, 3, 3);
      ctx.fillStyle = LCD;
      if (i === 0) ctx.fillRect(x + (snake.direction.x < 0 ? 0 : 2), y + (snake.direction.y < 0 ? 0 : 1), 1, 1);
      else ctx.fillRect(x + 2, y + 2, 1, 1);
    });
    if (snake.food) {
      const x = GRID.x + snake.food.x * GRID.cell;
      const y = GRID.y + snake.food.y * GRID.cell;
      ctx.fillStyle = INK;
      ctx.fillRect(x + 1, y, 1, 3);
      ctx.fillRect(x, y + 1, 3, 1);
    }
    if (snake.status !== 'running') {
      ctx.fillStyle = LCD;
      ctx.fillRect(9, 15, 66, 21);
      ctx.strokeStyle = INK;
      ctx.strokeRect(9.5, 15.5, 65, 20);
      text(snake.status === 'paused' ? 'ПАУЗА' : snake.status === 'won' ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА', 42, 19, 1, 'center');
      text(snake.status === 'paused' ? 'НЕ СПЕШИ :)' : `СЧЁТ ${snake.score}`, 42, 28, 1, 'center');
    }
    softKey(snake.status === 'running' ? 'Пауза' : snake.status === 'paused' ? 'Продолжить' : 'Ещё раз');
  }
  function wrapText(value, width) {
    const lines = [''];
    for (const char of value) {
      if (char === '\n') { lines.push(''); continue; }
      if (textWidth(lines[lines.length - 1] + char) > width) lines.push('');
      lines[lines.length - 1] += char;
    }
    return lines;
  }
  function drawSMS(now) {
    const sms = state.sms;
    if (sms.status === 'sending' || sms.status === 'sent') {
      statusBar('SMS');
      const moving = sms.status === 'sending' && !reducedMotion ? Math.floor(now / 150) % 4 : 0;
      envelope(30 + moving, 12);
      text(sms.status === 'sending' ? 'В ПРОШЛОЕ' : 'СОХРАНЕНО', 42, 30, 1, 'center');
      softKey(sms.status === 'sending' ? 'Ждите...' : 'Новое SMS');
      return;
    }
    text('SMS', 3, 1);
    text(`${sms.draft.length}/160`, 81, 1, 1, 'right');
    line(3, 8, 78, .4);
    if (!sms.draft) {
      envelope(31, 12);
      text('НАПИШИ МНЕ :)', 42, 31, 1, 'center');
    } else {
      const lines = wrapText(sms.draft, 74);
      const visible = lines.slice(-4);
      visible.forEach((value, i) => text(value, 4, 11 + i * 7));
      if (Math.floor(now / 500) % 2 === 0) {
        const x = Math.min(79, 4 + textWidth(visible[visible.length - 1]) + 1);
        ctx.fillRect(x, 11 + (visible.length - 1) * 7, 1, 5);
      }
      if (lines.length > 4) ctx.fillRect(81, 31, 1, 5);
    }
    softKey('Отправ.', sms.language === 'ru' ? 'АБВ' : 'ABC');
  }
  function drawRingtone(now) {
    statusBar('МЕЛОДИИ');
    text('NOKIA TUNE', 42, 11, 1, 'center');
    const ring = state.ring;
    const current = TUNE.find((note) => ring.elapsed >= note.start && ring.elapsed < note.start + note.duration);
    const phase = reducedMotion ? 0 : now / 125;
    const energy = ring.playing && current ? .6 + .4 * Math.sin(Math.PI * (ring.elapsed - current.start) / current.duration) : .15;
    for (let i = 0; i < 18; i++) {
      const wave = Math.abs(Math.sin(i * .83 + phase) * Math.cos(i * .27 - phase * .6));
      const height = Math.round(2 + wave * 16 * energy);
      ctx.fillStyle = INK;
      ctx.fillRect(7 + i * 4, 35 - height, 2, height);
      if (ring.playing) ctx.fillRect(7 + i * 4, 32 - height, 2, 1);
    }
    line(7, 37, 70, .25);
    line(7, 37, Math.round(70 * ring.elapsed / TUNE_DURATION));
    softKey(ring.playing ? 'Пауза' : 'Слушать');
  }
  function drawScreen(now) {
    ctx.globalAlpha = 1;
    ctx.fillStyle = state.powered ? LCD : '#929f76';
    ctx.fillRect(0, 0, 84, 48);
    if (!state.powered) return;
    ctx.fillStyle = INK;
    if (state.mode === 'snake') drawSnake(now);
    else if (state.mode === 'sms') drawSMS(now);
    else drawRingtone(now);
  }

  dom.primary.addEventListener('click', primaryAction);
  dom.navi.addEventListener('click', () => { if (state.powered) keyTone('navi'); primaryAction(); });
  dom.clear.addEventListener('click', clearAction);
  dom.power.addEventListener('click', togglePower);
  dom.sound.addEventListener('click', () => { setSound(!state.sound); if (state.sound) keyTone('5'); });
  $$('.feature-button').forEach((button) => button.addEventListener('click', () => setMode(button.dataset.mode)));
  $$('.number-key').forEach((button) => button.addEventListener('click', () => numberAction(button.dataset.key)));
  $$('[data-direction]').forEach((button) => button.addEventListener('click', () => { keyTone('direction'); steer(button.dataset.direction); }));
  $$('.speed-options button').forEach((button) => button.addEventListener('click', () => {
    state.speed = Number(button.dataset.speed);
    state.snake.elapsed = 0;
    updateUI();
  }));
  $('.brand').addEventListener('click', (event) => { event.preventDefault(); setMode('snake'); });
  dom.sms.addEventListener('input', () => {
    commitCharacter();
    state.sms.draft = dom.sms.value.slice(0, 160);
    state.sms.status = 'compose';
    writeMemory('nokia3310-draft', state.sms.draft);
    updateSMSControls();
    updatePrimary();
  });
  dom.sms.addEventListener('pointerdown', commitCharacter);
  dom.send.addEventListener('click', () => { if (!state.powered) powerOn(); sendSMS(); });
  dom.play.addEventListener('click', playRingtone);
  dom.repeat.addEventListener('click', () => { state.ring.repeat = !state.ring.repeat; updateUI(); });
  dom.volume.addEventListener('input', () => setVolume(Number(dom.volume.value) / 100));

  function flashKey(selector) {
    const button = $(selector);
    if (!button) return;
    button.classList.add('pressed');
    setTimeout(() => button.classList.remove('pressed'), 120);
  }
  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    const target = event.target;
    const isEditing = target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target.isContentEditable;
    if (isEditing) {
      commitCharacter();
      if (event.key === 'Escape') { event.preventDefault(); target.blur(); }
      return;
    }
    // Preserve native keyboard activation for the page's ordinary controls.
    if (target instanceof HTMLButtonElement && !target.classList.contains('physical-key') && (event.key === 'Enter' || event.key === ' ')) return;
    const arrow = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[event.key];
    if (arrow) { event.preventDefault(); steer(arrow); return; }
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat) { flashKey('#navi-key'); primaryAction(); }
      return;
    }
    if (event.key === 'Escape' || event.key === 'Backspace') {
      event.preventDefault(); flashKey('#clear-key'); clearAction(); return;
    }
    if (/^[0-9*#]$/.test(event.key)) {
      event.preventDefault();
      if (event.repeat && state.mode === 'sms') return;
      flashKey(`[data-key="${event.key}"]`);
      numberAction(event.key);
      return;
    }
    if (state.powered && state.mode === 'sms' && event.key.length === 1) { event.preventDefault(); insertSMS(event.key); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseSnake();
      if (state.ring.playing) pauseRingtone();
      commitCharacter();
    }
  });

  let lastFrame = performance.now();
  let lastProgressUpdate = 0;
  function frame(now) {
    const delta = Math.min(now - lastFrame, 250);
    lastFrame = now;
    if (state.powered && state.mode === 'snake' && state.snake.status === 'running') {
      state.snake.elapsed += delta;
      if (state.snake.elapsed >= SPEEDS[state.speed]) {
        state.snake.elapsed %= SPEEDS[state.speed];
        stepSnake();
      }
    }
    if (state.ring.playing) {
      state.ring.elapsed = (now - state.ring.startedAt) / 1000;
      if (state.ring.elapsed >= TUNE_DURATION) {
        if (state.ring.repeat) {
          state.ring.elapsed = 0;
          state.ring.startedAt = now;
          scheduleTune(0);
        } else {
          state.ring.elapsed = TUNE_DURATION;
          state.ring.playing = false;
          stopRingVoices();
          updateUI();
          announce('Nokia Tune завершена. Можно послушать ещё раз.');
        }
      }
    }
    if (state.mode === 'ringtone' && now - lastProgressUpdate > 100) {
      const percent = state.ring.elapsed / TUNE_DURATION * 100;
      dom.progress.firstElementChild.style.width = `${percent}%`;
      dom.progress.setAttribute('aria-valuenow', String(Math.round(percent)));
      dom.elapsed.textContent = clock(state.ring.elapsed);
      lastProgressUpdate = now;
    }
    drawScreen(now);
    requestAnimationFrame(frame);
  }

  dom.sms.value = state.sms.draft;
  dom.sms.setSelectionRange(state.sms.draft.length, state.sms.draft.length);
  dom.duration.textContent = clock(Math.ceil(TUNE_DURATION));
  newSnake();
  updateUI();
  drawScreen(performance.now());
  requestAnimationFrame(frame);
})();
