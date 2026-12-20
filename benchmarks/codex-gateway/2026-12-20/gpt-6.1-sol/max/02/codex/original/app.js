(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const canvas = $('#screen');
  const ctx = canvas.getContext('2d');
  const smsInput = $('#sms-input');
  const phone = $('#phone');
  const ink = '#293a25';
  const lcd = '#a9b97d';
  ctx.imageSmoothingEnabled = false;

  const memory = {
    get(key, fallback) {
      try {
        const value = localStorage.getItem('3310.' + key);
        return value === null ? fallback : JSON.parse(value);
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem('3310.' + key, JSON.stringify(value)); return true; }
      catch { return false; }
    }
  };

  let mode = 'snake';
  let powered = true;
  let sound = memory.get('sound', true) !== false;
  let audio;
  let toastTimer;
  let smsSaved = false;
  let smsLanguage = 'ru';
  let smsUppercase = false;
  let tap = null;
  let smsText = memory.get('draft', '');
  if (typeof smsText !== 'string') smsText = '';
  smsText = smsText.slice(0, 160);
  smsInput.value = smsText;

  // An original 5 × 7 bitmap alphabet keeps every screen genuinely pixel based.
  const glyphSource = {
    'A':'01110/10001/10001/11111/10001/10001/10001',
    'B':'11110/10001/10001/11110/10001/10001/11110',
    'C':'01111/10000/10000/10000/10000/10000/01111',
    'D':'11110/10001/10001/10001/10001/10001/11110',
    'E':'11111/10000/10000/11110/10000/10000/11111',
    'F':'11111/10000/10000/11110/10000/10000/10000',
    'G':'01111/10000/10000/10111/10001/10001/01111',
    'H':'10001/10001/10001/11111/10001/10001/10001',
    'I':'11111/00100/00100/00100/00100/00100/11111',
    'J':'00111/00010/00010/00010/10010/10010/01100',
    'K':'10001/10010/10100/11000/10100/10010/10001',
    'L':'10000/10000/10000/10000/10000/10000/11111',
    'M':'10001/11011/10101/10101/10001/10001/10001',
    'N':'10001/11001/11001/10101/10011/10011/10001',
    'O':'01110/10001/10001/10001/10001/10001/01110',
    'P':'11110/10001/10001/11110/10000/10000/10000',
    'Q':'01110/10001/10001/10001/10101/10010/01101',
    'R':'11110/10001/10001/11110/10100/10010/10001',
    'S':'01111/10000/10000/01110/00001/00001/11110',
    'T':'11111/00100/00100/00100/00100/00100/00100',
    'U':'10001/10001/10001/10001/10001/10001/01110',
    'V':'10001/10001/10001/10001/10001/01010/00100',
    'W':'10001/10001/10001/10101/10101/10101/01010',
    'X':'10001/10001/01010/00100/01010/10001/10001',
    'Y':'10001/10001/01010/00100/00100/00100/00100',
    'Z':'11111/00001/00010/00100/01000/10000/11111',
    'Б':'11111/10000/10000/11110/10001/10001/11110',
    'Г':'11111/10000/10000/10000/10000/10000/10000',
    'Д':'00110/01010/01010/01010/01010/11111/10001',
    'Ж':'10101/10101/01110/00100/01110/10101/10101',
    'З':'11110/00001/00001/01110/00001/00001/11110',
    'И':'10001/10001/10011/10101/11001/10001/10001',
    'Й':'01010/00100/10001/10011/10101/11001/10001',
    'Л':'00111/01001/01001/01001/01001/01001/10001',
    'П':'11111/10001/10001/10001/10001/10001/10001',
    'У':'10001/10001/10001/01111/00001/00001/11110',
    'Ф':'00100/01110/10101/10101/10101/01110/00100',
    'Ц':'10010/10010/10010/10010/10010/11111/00001',
    'Ч':'10001/10001/10001/01111/00001/00001/00001',
    'Ш':'10101/10101/10101/10101/10101/10101/11111',
    'Щ':'10101/10101/10101/10101/10101/11111/00001',
    'Ъ':'11000/01000/01000/01110/01001/01001/01110',
    'Ы':'10001/10001/10001/11101/10101/10101/11101',
    'Ь':'10000/10000/10000/11110/10001/10001/11110',
    'Э':'01110/10001/00001/00111/00001/10001/01110',
    'Ю':'10110/11001/11001/11001/11001/11001/10110',
    'Я':'01111/10001/10001/01111/00101/01001/10001',
    'Ё':'01010/00000/11111/10000/11110/10000/11111',
    '0':'01110/10001/10011/10101/11001/10001/01110',
    '1':'00100/01100/00100/00100/00100/00100/01110',
    '2':'01110/10001/00001/00010/00100/01000/11111',
    '3':'11110/00001/00001/01110/00001/00001/11110',
    '4':'00010/00110/01010/10010/11111/00010/00010',
    '5':'11111/10000/10000/11110/00001/00001/11110',
    '6':'01110/10000/10000/11110/10001/10001/01110',
    '7':'11111/00001/00010/00100/01000/01000/01000',
    '8':'01110/10001/10001/01110/10001/10001/01110',
    '9':'01110/10001/10001/01111/00001/00001/01110',
    '.':'00000/00000/00000/00000/00000/00110/00110',
    ',':'00000/00000/00000/00000/00110/00100/01000',
    ':':'00000/00110/00110/00000/00110/00110/00000',
    ';':'00000/00110/00110/00000/00110/00100/01000',
    '!':'00100/00100/00100/00100/00100/00000/00100',
    '?':'01110/10001/00001/00010/00100/00000/00100',
    '-':'00000/00000/00000/11111/00000/00000/00000',
    '_':'00000/00000/00000/00000/00000/00000/11111',
    '/':'00001/00010/00010/00100/01000/01000/10000',
    '+':'00000/00100/00100/11111/00100/00100/00000',
    '=':'00000/00000/11111/00000/11111/00000/00000',
    '(':'00010/00100/01000/01000/01000/00100/00010',
    ')':'01000/00100/00010/00010/00010/00100/01000',
    '"':'01010/01010/01010/00000/00000/00000/00000',
    "'":'00100/00100/01000/00000/00000/00000/00000',
    '#':'01010/01010/11111/01010/11111/01010/01010',
    '*':'00000/10101/01110/11111/01110/10101/00000',
    '@':'01110/10001/10111/10101/10111/10000/01110',
    '♥':'00000/01010/11111/11111/01110/00100/00000'
  };
  const aliases = { 'А':'A', 'В':'B', 'Е':'E', 'К':'K', 'М':'M', 'Н':'H', 'О':'O', 'Р':'P', 'С':'C', 'Т':'T', 'Х':'X', '—':'-', '–':'-', '«':'"', '»':'"' };
  Object.entries(aliases).forEach(([key, value]) => { glyphSource[key] = glyphSource[value]; });
  const glyphs = Object.fromEntries(Object.entries(glyphSource).map(([key, value]) => [key, value.split('/')]));

  function text(value, x, y, scale = 1, align = 'left') {
    const characters = Array.from(String(value).toUpperCase());
    const width = Math.max(0, characters.length * 6 - 1) * scale;
    if (align === 'center') x -= Math.floor(width / 2);
    if (align === 'right') x -= width;
    ctx.fillStyle = ink;
    characters.forEach((character, index) => {
      if (character === ' ') return;
      const glyph = glyphs[character] || glyphs['?'];
      glyph.forEach((row, gy) => {
        for (let gx = 0; gx < 5; gx++) {
          if (row[gx] === '1') ctx.fillRect(Math.round(x + index * 6 * scale + gx * scale), y + gy * scale, scale, scale);
        }
      });
    });
  }

  function rect(x, y, width, height, color = ink) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, width, height);
  }

  function outline(x, y, width, height) {
    rect(x, y, width, 1); rect(x, y + height - 1, width, 1);
    rect(x, y, 1, height); rect(x + width - 1, y, 1, height);
  }

  function header(score) {
    if (score !== undefined) text('СЧЕТ ' + String(score).padStart(3, '0'), 4, 4);
    else {
      for (let i = 0; i < 4; i++) rect(4 + i * 3, 11 - i * 2, 2, 2 + i * 2);
      const now = new Date();
      text(String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'), 64, 4, 1, 'center');
    }
    outline(105, 4, 17, 8);
    rect(122, 6, 2, 4);
    for (let i = 0; i < 4; i++) rect(107 + i * 3, 6, 2, 4);
    rect(3, 15, 122, 1);
  }

  function footer(label) {
    rect(3, 76, 122, 1);
    text(label, 64, 79, 1, 'center');
  }

  const storedBest = Number(memory.get('record', 0));
  const snake = {
    phase: 'ready', body: [], direction: { x: 1, y: 0 }, pending: { x: 1, y: 0 },
    queued: false, food: { x: 22, y: 6 }, score: 0,
    best: Number.isFinite(storedBest) ? Math.max(0, Math.floor(storedBest)) : 0,
    lastStep: 0, won: false
  };
  const columns = 30;
  const rows = 13;

  function drawSnake() {
    if (snake.phase === 'ready') {
      header();
      text('ЗМЕЙКА', 64, 22, 2, 'center');
      const segments = [[0,0],[1,0],[2,0],[3,0],[3,1],[3,2],[2,2],[1,2],[0,2],[0,3],[0,4],[1,4],[2,4],[3,4],[4,4],[5,4],[5,3]];
      segments.forEach(([x, y]) => rect(43 + x * 4, 40 + y * 4, 4, 4));
      rect(44, 41, 1, 1, lcd);
      rect(84, 45, 4, 4); rect(85, 43, 2, 1); rect(83, 46, 1, 2);
      text('РЕКОРД ' + String(snake.best).padStart(3, '0'), 64, 65, 1, 'center');
      footer('ИГРАТЬ');
      return;
    }
    header(snake.score);
    if (snake.phase === 'over') {
      text(snake.won ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА', 64, 25, 1, 'center');
      text(String(snake.score).padStart(3, '0'), 64, 39, 2, 'center');
      text('РЕКОРД ' + String(snake.best).padStart(3, '0'), 64, 63, 1, 'center');
      footer('ЕЩЕ РАЗ');
      return;
    }
    outline(2, 18, 124, 56);
    snake.body.forEach((segment, index) => {
      rect(4 + segment.x * 4, 20 + segment.y * 4, 3, 3);
      if (index === 0) {
        const eyeX = snake.direction.x > 0 ? 2 : 0;
        const eyeY = snake.direction.y > 0 ? 2 : 0;
        rect(4 + segment.x * 4 + eyeX, 20 + segment.y * 4 + eyeY, 1, 1, lcd);
      }
    });
    rect(4 + snake.food.x * 4, 20 + snake.food.y * 4, 3, 3);
    if (snake.phase === 'paused') {
      rect(25, 34, 78, 28, lcd); outline(25, 34, 78, 28);
      text('ПАУЗА', 64, 39, 1, 'center');
      text('ПРОДОЛЖИТЬ', 64, 51, 1, 'center');
    }
    footer(snake.phase === 'paused' ? 'ПРОДОЛЖИТЬ' : 'ПАУЗА');
  }

  function startSnake() {
    if (!powered) setPower(true);
    snake.body = Array.from({ length: 5 }, (_, i) => ({ x: 14 - i, y: 6 }));
    snake.direction = { x: 1, y: 0 };
    snake.pending = { x: 1, y: 0 };
    snake.queued = false;
    snake.food = { x: 22, y: 6 };
    snake.score = 0;
    snake.won = false;
    snake.lastStep = performance.now();
    snake.phase = 'running';
    announce('Игра началась. Управляйте стрелками или кнопками 2, 4, 6, 8.');
    render();
  }

  function turn(x, y) {
    if (snake.phase === 'ready' || snake.phase === 'over') startSnake();
    if (snake.phase !== 'running' || snake.queued) return;
    if (x === -snake.direction.x && y === -snake.direction.y) return;
    if (x === snake.direction.x && y === snake.direction.y) return;
    snake.pending = { x, y };
    snake.queued = true;
  }

  function finishGame(won = false) {
    snake.phase = 'over';
    snake.won = won;
    if (snake.score > snake.best) {
      snake.best = snake.score;
      memory.set('record', snake.best);
    }
    beep(won ? 1100 : 160, won ? .18 : .2, .03);
    announce((won ? 'Вы победили!' : 'Игра окончена.') + ' Счёт: ' + snake.score + '. Рекорд: ' + snake.best + '.');
    render();
  }

  function stepSnake() {
    snake.direction = { ...snake.pending };
    snake.queued = false;
    const head = { x: snake.body[0].x + snake.direction.x, y: snake.body[0].y + snake.direction.y };
    const eating = head.x === snake.food.x && head.y === snake.food.y;
    const obstacle = snake.body.slice(0, eating ? snake.body.length : -1);
    if (head.x < 0 || head.x >= columns || head.y < 0 || head.y >= rows || obstacle.some((part) => part.x === head.x && part.y === head.y)) {
      finishGame(); return;
    }
    snake.body.unshift(head);
    if (eating) {
      snake.score++;
      if (snake.score > snake.best) { snake.best = snake.score; memory.set('record', snake.best); }
      beep(980, .07, .025);
      const free = [];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < columns; x++) {
          if (!snake.body.some((part) => part.x === x && part.y === y)) free.push({ x, y });
        }
      }
      if (!free.length) { finishGame(true); return; }
      snake.food = free[Math.floor(Math.random() * free.length)];
      announce('Счёт: ' + snake.score + '. Рекорд: ' + snake.best + '.');
    } else snake.body.pop();
    render();
  }

  function wrapSms() {
    const lines = [];
    let line = '';
    let start = 0;
    for (let i = 0; i < smsText.length; i++) {
      if (smsText[i] === '\n') {
        lines.push({ text: line, start }); line = ''; start = i + 1;
      } else {
        if (line.length === 20) { lines.push({ text: line, start }); line = ''; start = i; }
        line += smsText[i];
      }
    }
    lines.push({ text: line, start });
    return lines;
  }

  function drawSms() {
    header();
    if (smsSaved) {
      outline(51, 25, 26, 18);
      for (let i = 0; i < 12; i++) { rect(52 + i, 27 + Math.floor(i / 2), 1, 1); rect(75 - i, 27 + Math.floor(i / 2), 1, 1); }
      text('SMS СОХРАНЕНО', 64, 53, 1, 'center');
      text('В ПАМЯТИ ТЕЛЕФОНА', 64, 65, 1, 'center');
      footer('ИЗМЕНИТЬ');
      return;
    }
    text('SMS', 4, 20);
    text(smsLanguage === 'ru' ? 'РУС' : 'ABC', 29, 20);
    text(smsText.length + '/160', 124, 20, 1, 'right');
    const lines = wrapSms();
    const caret = smsInput.selectionStart ?? smsText.length;
    let caretLine = 0;
    lines.forEach((line, i) => { if (caret >= line.start) caretLine = i; });
    const offset = Math.max(0, caretLine - 3);
    if (!smsText) {
      ctx.globalAlpha = .42;
      text('НАПИШИТЕ ЧТО-НИБУДЬ', 4, 34);
      text('ХОРОШЕЕ :)', 4, 45);
      ctx.globalAlpha = 1;
    } else lines.slice(offset, offset + 4).forEach((line, i) => text(line.text, 4, 33 + i * 10));
    if (Math.floor(performance.now() / 500) % 2 === 0) {
      const column = Math.min(20, caret - lines[caretLine].start);
      rect(Math.min(124, 4 + column * 6), 32 + (caretLine - offset) * 10, 1, 9);
    }
    if (offset > 0) { rect(125, 35, 1, 22); rect(124, 34, 3, 1); }
    footer('СОХРАНИТЬ');
  }

  function persistDraft() {
    smsInput.value = smsText;
    memory.set('draft', smsText);
  }

  function insertSms(value) {
    smsSaved = false;
    const start = smsInput.selectionStart ?? smsText.length;
    const end = smsInput.selectionEnd ?? start;
    const available = 160 - (smsText.length - (end - start));
    if (available <= 0) { notify('Все 160 символов заняты. Каждое слово на счету.'); return false; }
    const addition = value.slice(0, available);
    smsText = smsText.slice(0, start) + addition + smsText.slice(end);
    persistDraft();
    smsInput.setSelectionRange(start + addition.length, start + addition.length);
    render();
    return true;
  }

  const alphabets = {
    ru: { '1': '.,!?1', '2': 'абвг2', '3': 'деёжз3', '4': 'ийкл4', '5': 'мноп5', '6': 'рсту6', '7': 'фхцч7', '8': 'шщъы8', '9': 'ьэюя9' },
    en: { '1': '.,!?1', '2': 'abc2', '3': 'def3', '4': 'ghi4', '5': 'jkl5', '6': 'mno6', '7': 'pqrs7', '8': 'tuv8', '9': 'wxyz9' }
  };

  function typeOnPhone(key) {
    if (smsSaved) smsSaved = false;
    if (key === '*') {
      smsLanguage = smsLanguage === 'ru' ? 'en' : 'ru'; tap = null;
      notify(smsLanguage === 'ru' ? 'Набор: русский. # — сменить регистр.' : 'Набор: English. # — сменить регистр.');
    } else if (key === '#') {
      smsUppercase = !smsUppercase; tap = null;
      notify(smsUppercase ? 'Заглавные буквы · АБВ' : 'Строчные буквы · абв');
    } else if (key === '0') {
      tap = null; insertSms(' ');
    } else {
      let letters = alphabets[smsLanguage][key];
      if (!letters) return;
      if (smsUppercase) letters = letters.toUpperCase();
      const now = performance.now();
      if (tap && tap.key === key && now - tap.time < 850 && smsInput.selectionStart === tap.start + 1 && smsInput.selectionEnd === tap.start + 1) {
        tap.index = (tap.index + 1) % letters.length;
        smsText = smsText.slice(0, tap.start) + letters[tap.index] + smsText.slice(tap.start + 1);
        persistDraft();
        smsInput.setSelectionRange(tap.start + 1, tap.start + 1);
        tap.time = now;
      } else {
        const start = smsInput.selectionStart ?? smsText.length;
        if (insertSms(letters[0])) tap = { key, index: 0, start, time: now };
      }
    }
    render();
  }

  function saveSms() {
    tap = null;
    if (smsSaved) { smsSaved = false; focusSms(); render(); return; }
    if (!smsText.trim()) { notify('Сначала напишите пару тёплых слов.'); focusSms(); return; }
    const saved = memory.set('savedSms', smsText);
    smsSaved = true;
    smsInput.blur();
    notify(saved ? 'SMS сохранено в памяти телефона.' : 'SMS сохранено до закрытия страницы.');
    announce('SMS сохранено. ' + smsText.length + ' из 160 символов.');
    beep(800, .09, .025);
    render();
  }

  function focusSms() {
    if (mode !== 'sms' || !powered || smsSaved) return;
    smsInput.hidden = false;
    smsInput.tabIndex = 0;
    smsInput.focus({ preventScroll: true });
    render();
  }

  // Gran Vals: the familiar thirteen-note Nokia phrase, synthesized locally.
  const score = [
    [659.255,1], [587.330,1], [369.994,2], [415.305,2],
    [554.365,1], [493.883,1], [293.665,2], [329.628,2],
    [493.883,1], [440.000,1], [277.183,2], [329.628,2], [440.000,4]
  ];
  let noteTime = 0;
  const notes = score.map(([frequency, length]) => {
    const note = { frequency, start: noteTime, duration: length * .21 };
    noteTime += note.duration;
    return note;
  });
  const tune = { playing: false, elapsed: 0, startedAt: 0, duration: noteTime, volume: .65, voices: [] };

  function getAudio() {
    try {
      if (!audio) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return null;
        audio = new Audio();
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      return audio;
    } catch { return null; }
  }

  function beep(frequency = 650, duration = .035, volume = .012) {
    if (!sound || !powered || tune.playing) return;
    const ac = getAudio();
    if (!ac) return;
    const oscillator = ac.createOscillator();
    const envelope = ac.createGain();
    const now = ac.currentTime;
    oscillator.type = 'square';
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(volume, now);
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(envelope); envelope.connect(ac.destination);
    oscillator.start(now); oscillator.stop(now + duration + .01);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
  }

  function stopVoices() {
    tune.voices.forEach((voice) => {
      try { voice.oscillator.stop(); } catch { /* Already ended. */ }
      voice.oscillator.disconnect(); voice.gain.disconnect(); voice.filter.disconnect();
    });
    tune.voices = [];
  }

  function scheduleTune() {
    stopVoices();
    if (!sound) return;
    const ac = getAudio();
    if (!ac) { notify('В этом браузере доступна визуализация без звука.'); return; }
    const now = ac.currentTime + .025;
    const offset = tune.elapsed;
    notes.forEach((note) => {
      const end = note.start + note.duration * .88;
      if (end <= offset) return;
      const delay = Math.max(0, note.start - offset);
      const duration = Math.max(.02, end - Math.max(offset, note.start));
      const oscillator = ac.createOscillator();
      const gain = ac.createGain();
      const filter = ac.createBiquadFilter();
      oscillator.type = 'square';
      oscillator.frequency.value = note.frequency;
      filter.type = 'lowpass'; filter.frequency.value = 3200; filter.Q.value = .5;
      gain.gain.setValueAtTime(.0001, now + delay);
      gain.gain.exponentialRampToValueAtTime(Math.max(.0002, .075 * tune.volume), now + delay + .008);
      gain.gain.setValueAtTime(Math.max(.0002, .055 * tune.volume), now + delay + Math.max(.009, duration - .025));
      gain.gain.exponentialRampToValueAtTime(.0001, now + delay + duration);
      oscillator.connect(filter); filter.connect(gain); gain.connect(ac.destination);
      oscillator.start(now + delay); oscillator.stop(now + delay + duration + .01);
      tune.voices.push({ oscillator, gain, filter });
    });
  }

  function playTune() {
    if (tune.playing) return;
    if (tune.elapsed >= tune.duration - .02) tune.elapsed = 0;
    tune.startedAt = performance.now() - tune.elapsed * 1000;
    tune.playing = true;
    scheduleTune();
    announce('Nokia Tune. Воспроизведение. Центральная кнопка — пауза.');
    render();
  }

  function pauseTune(reset = false) {
    if (tune.playing) tune.elapsed = Math.min(tune.duration, (performance.now() - tune.startedAt) / 1000);
    tune.playing = false;
    stopVoices();
    if (reset) tune.elapsed = 0;
  }

  function changeVolume(delta) {
    tune.volume = Math.max(.1, Math.min(1, tune.volume + delta));
    if (tune.playing) {
      tune.elapsed = Math.min(tune.duration, (performance.now() - tune.startedAt) / 1000);
      scheduleTune();
    }
    notify('Громкость мелодии: ' + Math.round(tune.volume * 100) + '%');
    render();
  }

  function drawTune(now) {
    header();
    text('NOKIA TUNE', 64, 23, 1, 'center');
    const active = notes.findIndex((note) => tune.elapsed >= note.start && tune.elapsed < note.start + note.duration);
    const playing = tune.playing;
    const note = notes[active];
    const pitch = note ? Math.log2(note.frequency / 277.183) / Math.log2(659.255 / 277.183) * 12 : 6;
    const envelope = note ? Math.max(.16, Math.sin(Math.PI * (tune.elapsed - note.start) / note.duration)) : .2;
    for (let i = 0; i < 13; i++) {
      const wave = playing ? .12 + Math.exp(-Math.pow((i - pitch) / 4, 2)) * .7 * envelope + Math.sin(now / 90 + i * 1.7) * .09 : .16 + Math.sin(i * 1.8) * .06;
      const height = Math.max(3, Math.round(wave * 28));
      rect(15 + i * 8, 63 - height, 5, height);
      rect(15 + i * 8, 61 - height, 5, 1);
    }
    rect(15, 70, 101, 1);
    rect(15, 69, Math.round(101 * tune.elapsed / tune.duration), 3);
    footer(playing ? 'ПАУЗА' : tune.elapsed > 0 && tune.elapsed < tune.duration ? 'ПРОДОЛЖИТЬ' : 'СЛУШАТЬ');
  }

  function announce(message) { $('#screen-status').textContent = message; }

  function notify(message) {
    const toast = $('#toast');
    clearTimeout(toastTimer);
    toast.textContent = message;
    toast.classList.add('visible');
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 3200);
  }

  const help = {
    snake: '<div class="help-row"><span class="keycaps"><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></span><span>движение</span></div><div class="help-row"><kbd class="wide-key">Enter</kbd><span>играть / пауза</span></div><p>Или нажимайте кнопки телефона:<br><b>2</b>, <b>4</b>, <b>6</b>, <b>8</b> — вы ведь помните.</p>',
    sms: '<div class="sms-help">Пишите с клавиатуры или кнопками телефона. Повторное нажатие меняет букву.<p><b>0</b> — пробел · <b>C</b> — удалить<br><b>*</b> — язык · <b>#</b> — регистр<br><b>Ctrl + Enter</b> — сохранить SMS</p></div>',
    tune: '<div class="tune-help"><div class="help-row"><kbd class="wide-key">Space</kbd><span>слушать / пауза</span></div><div class="help-row"><span class="keycaps"><kbd>↑</kbd><kbd>↓</kbd></span><span>громкость</span></div><p><span class="tune-title">Gran Vals, Francisco Tárrega, 1902.</span><br>Тринадцать нот, которые помнит весь мир.</p></div>'
  };

  function render(now = performance.now()) {
    ctx.clearRect(0, 0, 128, 88);
    canvas.dataset.mode = mode;
    canvas.dataset.power = powered ? 'on' : 'off';
    canvas.dataset.state = !powered ? 'off' : mode === 'snake' ? snake.phase : mode === 'sms' ? smsSaved ? 'saved' : 'editing' : tune.playing ? 'playing' : 'paused';
    canvas.dataset.score = String(snake.score);
    canvas.dataset.record = String(snake.best);
    smsInput.hidden = !powered || mode !== 'sms' || smsSaved;
    smsInput.tabIndex = smsInput.hidden ? -1 : 0;
    if (!powered) {
      canvas.setAttribute('aria-label', 'Телефон выключен. Нажмите кнопку питания сверху.');
      $('#navi-key').setAttribute('aria-label', 'Включить телефон');
      return;
    }
    let naviLabel;
    if (mode === 'snake') {
      drawSnake();
      naviLabel = snake.phase === 'running' ? 'Пауза' : snake.phase === 'paused' ? 'Продолжить игру' : snake.phase === 'over' ? 'Играть снова' : 'Начать игру';
      canvas.setAttribute('aria-label', 'Змейка. ' + naviLabel + '. Счёт: ' + snake.score + '. Рекорд: ' + snake.best + '.');
    } else if (mode === 'sms') {
      drawSms();
      naviLabel = smsSaved ? 'Изменить SMS' : 'Сохранить SMS';
      canvas.setAttribute('aria-label', smsSaved ? 'SMS сохранено в памяти телефона.' : 'Редактор SMS. ' + smsText.length + ' из 160 символов.');
    } else {
      drawTune(now);
      naviLabel = tune.playing ? 'Приостановить мелодию' : 'Воспроизвести мелодию';
      canvas.setAttribute('aria-label', 'Nokia Tune. ' + (tune.playing ? 'Воспроизводится.' : 'Нажмите центральную кнопку, чтобы слушать.'));
    }
    $('#navi-key').setAttribute('aria-label', naviLabel);
  }

  function setMode(nextMode, autoPlay = true) {
    if (!['snake', 'sms', 'tune'].includes(nextMode)) return;
    if (mode === 'snake' && snake.phase === 'running' && nextMode !== 'snake') snake.phase = 'paused';
    if (mode === 'tune' && nextMode !== 'tune') pauseTune();
    if (!powered) setPower(true);
    mode = nextMode;
    tap = null;
    document.querySelectorAll('button[data-mode]').forEach((button) => {
      const selected = button.dataset.mode === mode;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    $('#mode-help').innerHTML = help[mode];
    render();
    if (mode === 'sms' && !smsSaved) {
      smsInput.setSelectionRange(smsText.length, smsText.length);
      focusSms();
      announce('Редактор SMS. Можно печатать с клавиатуры или кнопками телефона.');
    } else if (mode === 'tune') {
      if (autoPlay) playTune();
      $('#navi-key').focus({ preventScroll: true });
    } else if (mode === 'snake') {
      announce('Змейка. Центральная кнопка — играть или продолжить.');
      $('#navi-key').focus({ preventScroll: true });
    }
  }

  function naviAction() {
    if (!powered) { setPower(true); return; }
    beep();
    if (mode === 'snake') {
      if (snake.phase === 'running') { snake.phase = 'paused'; announce('Игра на паузе.'); }
      else if (snake.phase === 'paused') { snake.phase = 'running'; snake.lastStep = performance.now(); announce('Игра продолжается.'); }
      else startSnake();
    } else if (mode === 'sms') saveSms();
    else if (tune.playing) { pauseTune(); announce('Мелодия на паузе.'); }
    else playTune();
    render();
  }

  function clearAction() {
    if (!powered) return;
    beep(550);
    tap = null;
    if (mode === 'sms') {
      if (smsSaved) { smsSaved = false; focusSms(); }
      else {
        const start = smsInput.selectionStart ?? smsText.length;
        const end = smsInput.selectionEnd ?? start;
        const from = start === end ? Math.max(0, start - 1) : start;
        smsText = smsText.slice(0, from) + smsText.slice(end);
        persistDraft();
        smsInput.setSelectionRange(from, from);
      }
    } else if (mode === 'snake') {
      snake.phase = 'ready';
      announce('Змейка готова к новой игре.');
    } else { pauseTune(true); announce('Мелодия остановлена.'); }
    render();
  }

  function setPower(value) {
    powered = value;
    phone.classList.toggle('is-off', !value);
    $('#power-button').setAttribute('aria-label', value ? 'Выключить телефон' : 'Включить телефон');
    if (!value) {
      if (snake.phase === 'running') snake.phase = 'paused';
      pauseTune();
      smsInput.blur();
    } else beep(820, .12, .02);
    announce(value ? 'Nokia снова на связи.' : 'Телефон выключен.');
    render();
  }

  function digitAction(key) {
    if (!powered) return;
    beep(610 + (Number(key) || 0) * 35);
    if (mode === 'sms') typeOnPhone(key);
    else if (mode === 'snake') {
      const directions = { '2': [0, -1], '4': [-1, 0], '6': [1, 0], '8': [0, 1] };
      if (directions[key]) turn(...directions[key]);
      else if (key === '5') naviAction();
    } else if (key === '2') changeVolume(.1);
    else if (key === '8') changeVolume(-.1);
    else if (key === '5') naviAction();
  }

  function updateSoundControl() {
    $('#sound-toggle').setAttribute('aria-checked', String(sound));
    $('#sound-value').textContent = sound ? 'ВКЛ.' : 'ВЫКЛ.';
  }

  function revealPhone() {
    if (matchMedia('(max-width: 620px)').matches) {
      $('#screen-frame').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    }
  }

  document.querySelectorAll('button[data-mode]').forEach((button) => button.addEventListener('click', () => {
    setMode(button.dataset.mode);
    revealPhone();
  }));
  $('#quick-play').addEventListener('click', () => {
    setMode('snake', false); startSnake(); beep(820, .06);
    revealPhone();
  });
  $('.brand').addEventListener('click', (event) => {
    event.preventDefault();
    setMode('snake', false); snake.phase = 'ready'; render();
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  $('#power-button').addEventListener('click', () => setPower(!powered));
  $('#navi-key').addEventListener('click', naviAction);
  $('#clear-key').addEventListener('click', clearAction);
  $('#nav-up').addEventListener('click', () => {
    if (!powered) return;
    beep();
    if (mode === 'snake') turn(0, -1);
    else if (mode === 'tune') changeVolume(.1);
    else { smsInput.setSelectionRange(Math.max(0, smsInput.selectionStart - 20), Math.max(0, smsInput.selectionStart - 20)); render(); }
  });
  $('#nav-down').addEventListener('click', () => {
    if (!powered) return;
    beep();
    if (mode === 'snake') turn(0, 1);
    else if (mode === 'tune') changeVolume(-.1);
    else { const position = Math.min(smsText.length, smsInput.selectionStart + 20); smsInput.setSelectionRange(position, position); render(); }
  });
  document.querySelectorAll('[data-key]').forEach((button) => {
    button.addEventListener('click', () => digitAction(button.dataset.key));
    button.addEventListener('pointerdown', (event) => { if (mode === 'sms' && document.activeElement === smsInput) event.preventDefault(); });
  });
  $('#lcd').addEventListener('click', () => {
    if (!powered) return;
    if (mode === 'sms') { if (smsSaved) { smsSaved = false; render(); } focusSms(); }
    else naviAction();
  });
  $('#sound-toggle').addEventListener('click', () => {
    sound = !sound; memory.set('sound', sound); updateSoundControl();
    if (tune.playing) {
      tune.elapsed = Math.min(tune.duration, (performance.now() - tune.startedAt) / 1000);
      scheduleTune();
    } else if (sound) beep(780, .05);
    announce(sound ? 'Звук включён.' : 'Звук выключен.');
  });
  smsInput.addEventListener('input', () => {
    smsText = smsInput.value.slice(0, 160);
    if (smsInput.value.length > 160) smsInput.value = smsText;
    smsSaved = false; tap = null;
    memory.set('draft', smsText);
    render();
  });
  smsInput.addEventListener('select', () => render());
  smsInput.addEventListener('keyup', () => render());
  smsInput.addEventListener('focus', () => render());

  document.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    if (event.target === smsInput) {
      tap = null;
      if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) { event.preventDefault(); saveSms(); }
      else if (event.key === 'Escape') { event.preventDefault(); smsInput.blur(); }
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey || !powered) return;
    const key = event.key;
    if ((key === 'Enter' || key === ' ') && event.target.closest('button, a')) return;
    if (key === 'Escape' || key === 'Backspace') { event.preventDefault(); clearAction(); return; }
    if (key === 'Enter' || (key === ' ' && mode !== 'sms')) { event.preventDefault(); if (!event.repeat) naviAction(); return; }
    if (mode === 'snake') {
      const directions = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0], w: [0,-1], s: [0,1], a: [-1,0], d: [1,0], '2': [0,-1], '4': [-1,0], '6': [1,0], '8': [0,1] };
      if (directions[key]) { event.preventDefault(); turn(...directions[key]); }
      else if (key === '5' && !event.repeat) { event.preventDefault(); naviAction(); }
    } else if (mode === 'tune') {
      if (['ArrowUp', 'ArrowDown', '2', '8'].includes(key)) { event.preventDefault(); changeVolume(key === 'ArrowUp' || key === '2' ? .1 : -.1); }
    } else if (key.length === 1) {
      event.preventDefault();
      if (smsSaved) { smsSaved = false; render(); }
      focusSms(); tap = null; insertSms(key);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (snake.phase === 'running') snake.phase = 'paused';
      pauseTune(); render();
    }
  });

  let blink = -1;
  let clockMinute = -1;
  function frame(now) {
    if (powered) {
      if (mode === 'snake' && snake.phase === 'running' && now - snake.lastStep >= Math.max(95, 205 - snake.score * 5)) {
        snake.lastStep = now; stepSnake();
      } else if (mode === 'tune' && tune.playing) {
        tune.elapsed = Math.min(tune.duration, (now - tune.startedAt) / 1000);
        if (tune.elapsed >= tune.duration) {
          pauseTune(); tune.elapsed = tune.duration;
          announce('Nokia Tune завершена. Нажмите центральную кнопку, чтобы послушать снова.');
        }
        render(now);
      } else if (mode === 'sms' && !smsSaved && Math.floor(now / 500) !== blink) {
        blink = Math.floor(now / 500); render(now);
      } else if (Math.floor(Date.now() / 60000) !== clockMinute) {
        clockMinute = Math.floor(Date.now() / 60000); render(now);
      }
    }
    requestAnimationFrame(frame);
  }

  updateSoundControl();
  render();
  requestAnimationFrame(frame);
})();
