(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const canvas = $('#lcd');
  const ctx = canvas.getContext('2d');
  const INK = '#2c3d25';
  const LCD = '#a4b778';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const storage = {
    get(key, fallback = '') { try { return localStorage.getItem('3310-' + key) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem('3310-' + key, String(value)); } catch { /* The phone also works without storage. */ } }
  };

  // Each letter is drawn by hand on the original 84 × 48 pixel grid.
  const glyphs = {
    ' ': '000/000/000/000/000', A:'010/101/111/101/101', B:'110/101/110/101/110', C:'011/100/100/100/011', D:'110/101/101/101/110', E:'111/100/110/100/111', F:'111/100/110/100/100', G:'011/100/101/101/011', H:'101/101/111/101/101', I:'111/010/010/010/111', J:'001/001/001/101/010', K:'101/101/110/101/101', L:'100/100/100/100/111', M:'10001/11011/10101/10001/10001', N:'1001/1101/1011/1001/1001', O:'010/101/101/101/010', P:'110/101/110/100/100', Q:'010/101/101/011/001', R:'110/101/110/101/101', S:'011/100/010/001/110', T:'111/010/010/010/010', U:'101/101/101/101/111', V:'101/101/101/101/010', W:'10001/10001/10101/11011/10001', X:'101/101/010/101/101', Y:'101/101/010/010/010', Z:'111/001/010/100/111',
    '0':'111/101/101/101/111','1':'010/110/010/010/111','2':'110/001/010/100/111','3':'110/001/010/001/110','4':'101/101/111/001/001','5':'111/100/110/001/110','6':'011/100/110/101/010','7':'111/001/010/010/010','8':'010/101/010/101/010','9':'010/101/011/001/110',
    '.':'000/000/000/000/010',',':'000/000/000/010/100','!':'010/010/010/000/010','?':'110/001/010/000/010',':':'000/010/000/010/000',';':'000/010/000/010/100','-':'000/000/111/000/000','/':'001/001/010/100/100',"'":'010/010/000/000/000','"':'101/101/000/000/000','(':'001/010/010/010/001',')':'100/010/010/010/100','+':'000/010/111/010/000','=':'000/111/000/111/000','<':'001/010/100/010/001','>':'100/010/001/010/100','#':'01010/11111/01010/11111/01010','*':'000/101/010/101/000','_':'000/000/000/000/111','@':'01110/10001/10111/10101/01110','♥':'00000/11011/11111/01110/00100',
    'А':'010/101/111/101/101','Б':'111/100/110/101/110','В':'110/101/110/101/110','Г':'111/100/100/100/100','Д':'0110/0110/1010/1111/1001','Е':'111/100/110/100/111','Ё':'101/000/111/110/111','Ж':'10101/10101/01110/10101/10101','З':'110/001/010/001/110','И':'101/101/111/101/101','Й':'010/101/111/101/101','К':'101/101/110/101/101','Л':'011/101/101/101/101','М':'10001/11011/10101/10001/10001','Н':'101/101/111/101/101','О':'010/101/101/101/010','П':'111/101/101/101/101','Р':'110/101/110/100/100','С':'011/100/100/100/011','Т':'111/010/010/010/010','У':'101/101/011/001/110','Ф':'01110/10101/10101/01110/00100','Х':'101/101/010/101/101','Ц':'1010/1010/1010/1110/0001','Ч':'101/101/111/001/001','Ш':'10101/10101/10101/10101/11111','Щ':'101010/101010/101010/111110/000001','Ъ':'1100/0100/0110/0101/0110','Ы':'1001/1001/1101/1101/1101','Ь':'100/100/110/101/110','Э':'110/001/011/001/110','Ю':'10010/10101/11101/10101/10010','Я':'011/101/011/101/101'
  };
  const font = Object.fromEntries(Object.entries(glyphs).map(([key, value]) => [key, value.split('/')]));
  function textWidth(text, scale = 1) {
    return Math.max(0, Array.from(String(text).toUpperCase()).reduce((width, char) => width + ((font[char] || font['?'])[0].length + 1) * scale, 0) - scale);
  }
  function pixelText(text, x, y, { align = 'left', scale = 1, color = INK } = {}) {
    text = String(text).toUpperCase();
    if (align === 'center') x -= Math.floor(textWidth(text, scale) / 2);
    if (align === 'right') x -= textWidth(text, scale);
    ctx.fillStyle = color;
    for (const char of text) {
      const rows = font[char] || font['?'];
      rows.forEach((row, yy) => [...row].forEach((value, xx) => {
        if (value === '1') ctx.fillRect(x + xx * scale, y + yy * scale, scale, scale);
      }));
      x += (rows[0].length + 1) * scale;
    }
  }
  function rect(x, y, w, h, color = INK) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
  function statusBar(label) {
    for (let i = 0; i < 4; i++) rect(2 + i * 2, 5 - i, 1, i + 1);
    pixelText(label, 43, 1, { align: 'center' });
    rect(73, 1, 9, 5); rect(74, 2, 7, 3, LCD); rect(75, 2, 5, 3); rect(82, 2, 1, 3);
    rect(1, 8, 82, 1);
  }

  let mode = 'snake';
  let soundEnabled = storage.get('sound', 'true') === 'true';
  let volume = Math.min(1, Math.max(0, Number(storage.get('volume', '.45')) || 0));
  let audioContext = null;
  let masterGain = null;
  let analyser = null;
  let toastTimer;
  function toast(message) {
    clearTimeout(toastTimer);
    $('#toast').textContent = message;
    $('#toast').classList.add('is-visible');
    toastTimer = setTimeout(() => $('#toast').classList.remove('is-visible'), 3000);
  }
  function ensureAudio() {
    try {
      if (!audioContext) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return false;
        audioContext = new Audio();
        masterGain = audioContext.createGain();
        masterGain.gain.value = soundEnabled ? volume : 0;
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 128;
        masterGain.connect(analyser);
        analyser.connect(audioContext.destination);
      }
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      return true;
    } catch { return false; }
  }
  function tone(frequency, duration = .065, type = 'sine', level = .15, when = null) {
    if (!ensureAudio()) return null;
    const time = when ?? audioContext.currentTime;
    const osc = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, time);
    envelope.gain.linearRampToValueAtTime(level, time + .009);
    envelope.gain.setValueAtTime(level, time + duration * .7);
    envelope.gain.exponentialRampToValueAtTime(.001, time + duration);
    osc.connect(envelope); envelope.connect(masterGain);
    osc.start(time); osc.stop(time + duration + .01);
    osc.onended = () => { osc.disconnect(); envelope.disconnect(); };
    return osc;
  }
  function keyBeep(key = '5') {
    if (!soundEnabled || ringtone.playing) return;
    const frequencies = { '1':697,'2':770,'3':852,'4':770,'5':852,'6':941,'7':852,'8':941,'9':1040,'0':941,'*':697,'#':1040 };
    tone(frequencies[key] || 880, .045, 'sine', .085);
  }
  function updateSound() {
    $('#sound-button').classList.toggle('is-muted', !soundEnabled);
    $('#sound-button').setAttribute('aria-pressed', String(soundEnabled));
    $('#sound-button').setAttribute('aria-label', soundEnabled ? 'Выключить звук' : 'Включить звук');
    $('#sound-label').textContent = soundEnabled ? 'Звук вкл.' : 'Без звука';
    if (masterGain) masterGain.gain.setTargetAtTime(soundEnabled ? volume : 0, audioContext.currentTime, .02);
  }
  $('#sound-button').addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    storage.set('sound', soundEnabled);
    ensureAudio(); updateSound();
    if (soundEnabled) keyBeep();
  });

  const game = {
    state: 'ready', width: 40, height: 15, snake: [], direction: { x: 1, y: 0 }, queue: [], food: { x: 29, y: 6 },
    score: 0, high: Math.max(0, parseInt(storage.get('record', '0'), 10) || 0), lastStep: 0
  };
  function resetGame() {
    game.snake = Array.from({ length: 5 }, (_, i) => ({ x: 16 - i, y: 7 }));
    game.direction = { x: 1, y: 0 }; game.queue = []; game.score = 0;
    game.food = { x: 29, y: 6 }; game.lastStep = performance.now();
  }
  function updateGameControls() {
    const labels = { ready: 'Начать игру', playing: 'Пауза', paused: 'Продолжить', over: 'Ещё раз', won: 'Сыграть ещё' };
    $('#snake-action').firstElementChild.textContent = labels[game.state];
    $('#snake-action').lastElementChild.textContent = game.state === 'playing' ? 'Ⅱ' : '↗';
    $('#high-score').textContent = String(game.high).padStart(3, '0');
    const messages = { ready: 'Съешьте пиксель. Не кусайте себя.', playing: `Счёт: ${String(game.score).padStart(3, '0')} · Отличное время для рекорда.`, paused: 'Никуда не спешим. Игра на паузе.', over: `Счёт: ${game.score}. Ещё одну — и точно всё?`, won: 'Всё поле ваше. Вот это рекорд!' };
    $('#snake-status').textContent = messages[game.state];
    if (mode === 'snake') {
      $('#navi-key').setAttribute('aria-label', `Navi — ${labels[game.state].toLowerCase()}`);
      canvas.setAttribute('aria-label', `Змейка. ${messages[game.state]}`);
    }
  }
  function startPauseGame() {
    if (game.state === 'playing') game.state = 'paused';
    else {
      if (['ready', 'over', 'won'].includes(game.state)) resetGame();
      game.state = 'playing'; game.lastStep = performance.now();
    }
    updateGameControls();
    canvas.focus({ preventScroll: true });
  }
  function restartGame() {
    resetGame(); game.state = 'playing'; updateGameControls(); canvas.focus({ preventScroll: true });
  }
  function changeDirection(direction) {
    const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    if (['ready', 'over', 'won'].includes(game.state)) { resetGame(); game.state = 'playing'; updateGameControls(); }
    if (game.state === 'paused') return;
    const next = directions[direction];
    const previous = game.queue.at(-1) || game.direction;
    if (next && (next.x !== -previous.x || next.y !== -previous.y) && (next.x !== previous.x || next.y !== previous.y) && game.queue.length < 2) game.queue.push(next);
  }
  function placeFood() {
    const free = [];
    for (let y = 0; y < game.height; y++) for (let x = 0; x < game.width; x++) {
      if (!game.snake.some(part => part.x === x && part.y === y)) free.push({ x, y });
    }
    if (!free.length) { game.state = 'won'; updateGameControls(); return; }
    game.food = free[Math.floor(Math.random() * free.length)];
  }
  function stepGame(now) {
    const interval = Math.max(70, 155 - Math.floor(game.score / 20) * 5);
    if (game.state !== 'playing' || now - game.lastStep < interval) return;
    game.lastStep = now;
    if (game.queue.length) game.direction = game.queue.shift();
    const head = { x: game.snake[0].x + game.direction.x, y: game.snake[0].y + game.direction.y };
    const eating = head.x === game.food.x && head.y === game.food.y;
    const body = eating ? game.snake : game.snake.slice(0, -1);
    if (head.x < 0 || head.x >= game.width || head.y < 0 || head.y >= game.height || body.some(part => part.x === head.x && part.y === head.y)) {
      game.state = 'over'; updateGameControls();
      if (soundEnabled) tone(150, .23, 'triangle', .12);
      return;
    }
    game.snake.unshift(head);
    if (eating) {
      game.score += 10;
      if (game.score > game.high) { game.high = game.score; storage.set('record', game.high); }
      placeFood(); updateGameControls();
      if (soundEnabled) tone(1100, .07, 'square', .06);
    } else game.snake.pop();
  }
  function gameOverlay(title, subtitle) {
    const width = Math.min(80, Math.max(textWidth(title), textWidth(subtitle)) + 10);
    const left = Math.floor((84 - width) / 2);
    rect(left, 17, width, 19, LCD);
    rect(left, 17, width, 1); rect(left, 35, width, 1); rect(left, 17, 1, 19); rect(left + width - 1, 17, 1, 19);
    pixelText(title, 42, 21, { align: 'center' }); pixelText(subtitle, 42, 28, { align: 'center' });
  }
  function drawGame(now) {
    statusBar(game.state === 'ready' ? 'NOKIA' : `${String(game.score).padStart(3, '0')}`);
    if (game.state === 'ready') {
      pixelText('SNAKE II', 42, 13, { align: 'center' });
      const path = [[22,28],[25,28],[28,28],[31,28],[34,28],[34,25],[34,22],[37,22],[40,22],[43,22],[46,22],[49,22],[49,25],[49,28],[49,31],[52,31],[55,31],[58,31]];
      path.forEach(([x, y], i) => { rect(x, y, 3, 3); if (i % 2 === 0) rect(x + 1, y + 1, 1, 1, LCD); });
      rect(58, 31, 4, 3); rect(60, 31, 1, 1, LCD);
      rect(65, 24, 2, 2); rect(64, 25, 4, 1);
      if (reducedMotion || Math.floor(now / 750) % 2 === 0) pixelText('PRESS START', 42, 41, { align: 'center' });
      return;
    }
    rect(1, 9, 82, 1); rect(1, 40, 82, 1); rect(1, 9, 1, 32); rect(82, 9, 1, 32);
    game.snake.forEach((part, i) => {
      rect(2 + part.x * 2, 10 + part.y * 2, 2, 2);
      if (i === 0) rect(2 + part.x * 2 + (game.direction.x < 0 ? 0 : 1), 10 + part.y * 2, 1, 1, LCD);
    });
    rect(2 + game.food.x * 2, 10 + game.food.y * 2, 2, 2);
    pixelText(game.state === 'playing' ? 'PAUSE' : 'START', 3, 43);
    pixelText(`HI ${game.high}`, 81, 43, { align: 'right' });
    if (game.state === 'paused') gameOverlay('PAUSED', 'TAKE IT EASY');
    if (game.state === 'over') gameOverlay('GAME OVER', `SCORE ${game.score}`);
    if (game.state === 'won') gameOverlay('YOU WIN!', `SCORE ${game.score}`);
  }
  $('#snake-action').addEventListener('click', () => { keyBeep(); startPauseGame(); });
  $('#snake-restart').addEventListener('click', () => { keyBeep(); restartGame(); });
  $('#hero-play').addEventListener('click', () => {
    setMode('snake');
    if (game.state !== 'playing') startPauseGame();
    keyBeep();
    if (window.innerWidth <= 580) $('#phone').scrollIntoView({ behavior: reducedMotion ? 'instant' : 'smooth', block: 'start' });
  });

  const smsInput = $('#sms-input');
  let smsText = storage.get('draft').slice(0, 160);
  let smsLanguage = storage.get('language', 'ru') === 'en' ? 'en' : 'ru';
  let smsSavedUntil = 0;
  let multiTap = null;
  smsInput.value = smsText;
  function smsHint() {
    $('#sms-note').textContent = smsLanguage === 'ru' ? 'Русский: 2 → а, б, в, г. # → язык.' : 'English: 2 → a, b, c. # → язык.';
  }
  const smsKeys = {
    ru: { '1': '.,!?1', '2': 'абвг2', '3': 'деёжз3', '4': 'ийкл4', '5': 'мноп5', '6': 'рсту6', '7': 'фхцч7', '8': 'шщъы8', '9': 'ьэюя9', '0': ' 0', '*': '.,!?-:)' },
    en: { '1': '.,!?1', '2': 'abc2', '3': 'def3', '4': 'ghi4', '5': 'jkl5', '6': 'mno6', '7': 'pqrs7', '8': 'tuv8', '9': 'wxyz9', '0': ' 0', '*': '.,!?-:)' }
  };
  function updateSms() {
    smsText = smsInput.value.slice(0, 160);
    if (smsInput.value !== smsText) smsInput.value = smsText;
    $('#sms-count').textContent = `${smsText.length} / 160`;
    $('#sms-save').disabled = smsText.trim().length === 0;
    storage.set('draft', smsText);
    if (mode === 'sms') canvas.setAttribute('aria-label', `SMS, ${smsText.length} из 160 символов. ${smsText || 'Новое сообщение.'}`);
  }
  smsInput.addEventListener('input', () => { multiTap = null; smsSavedUntil = 0; smsHint(); updateSms(); });
  smsInput.addEventListener('click', () => { multiTap = null; });
  function typeSms(key) {
    smsSavedUntil = 0;
    if (key === '#') {
      smsLanguage = smsLanguage === 'ru' ? 'en' : 'ru';
      storage.set('language', smsLanguage); multiTap = null;
      smsHint();
      return;
    }
    const letters = smsKeys[smsLanguage][key];
    if (!letters) return;
    smsHint();
    const now = performance.now();
    let start = smsInput.selectionStart;
    let end = smsInput.selectionEnd;
    if (multiTap && multiTap.key === key && now - multiTap.time < 900 && start === multiTap.start + 1 && start === end) {
      start = multiTap.start; end = start + 1; multiTap.index = (multiTap.index + 1) % letters.length;
    } else multiTap = { key, index: 0, start, time: now };
    multiTap.time = now;
    if (smsText.length - (end - start) >= 160) { toast('Все 160 символов на месте. Как в 2000-м.'); return; }
    const value = smsText.slice(0, start) + letters[multiTap.index] + smsText.slice(end);
    smsInput.value = value;
    smsInput.setSelectionRange(start + 1, start + 1);
    updateSms();
  }
  function deleteSms() {
    let start = smsInput.selectionStart;
    const end = smsInput.selectionEnd;
    if (start === end && start > 0) start--;
    smsInput.value = smsText.slice(0, start) + smsText.slice(end);
    smsInput.setSelectionRange(start, start);
    multiTap = null; smsSavedUntil = 0; smsHint(); updateSms();
  }
  function saveSms() {
    if (!smsText.trim()) { toast('Сначала напишите пару слов.'); return; }
    const timestamp = new Date().toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    storage.set('saved-sms', JSON.stringify({ text: smsText, date: new Date().toISOString() }));
    smsSavedUntil = performance.now() + 2200;
    $('#sms-note').textContent = `Сохранено в памяти телефона · ${timestamp}`;
    toast('SMS сохранено. Маленькое сообщение — большое чувство.');
    if (soundEnabled) { tone(880, .08, 'sine', .1); tone(1320, .12, 'sine', .1, audioContext ? audioContext.currentTime + .09 : null); }
  }
  function wrapPixelText(text, maxWidth) {
    const lines = [''];
    for (const char of text) {
      if (char === '\n') { lines.push(''); continue; }
      if (textWidth(lines.at(-1) + char) > maxWidth) lines.push('');
      lines[lines.length - 1] += char;
    }
    return lines;
  }
  function drawSms(now) {
    statusBar(`${smsText.length}/160`);
    if (smsSavedUntil > now) {
      rect(31, 14, 23, 16); rect(32, 15, 21, 14, LCD);
      for (let i = 0; i < 10; i++) { rect(32 + i, 15 + Math.floor(i / 2), 1, 1); rect(52 - i, 15 + Math.floor(i / 2), 1, 1); }
      pixelText('СОХРАНЕНО', 42, 36, { align: 'center' }); return;
    }
    if (!smsText) {
      pixelText('НОВОЕ', 3, 13); pixelText('СООБЩЕНИЕ', 3, 20);
      if (reducedMotion || Math.floor(now / 550) % 2 === 0) rect(3, 29, 3, 1);
    } else {
      const beforeCursor = smsText.slice(0, smsInput.selectionStart);
      const cursorLines = wrapPixelText(beforeCursor, 77);
      const cursorRow = cursorLines.length - 1;
      const lines = wrapPixelText(smsText, 77);
      const firstLine = Math.max(0, cursorRow - 3);
      lines.slice(firstLine, firstLine + 4).forEach((line, i) => pixelText(line, 3, 12 + i * 7));
      if (reducedMotion || Math.floor(now / 550) % 2 === 0) {
        rect(Math.min(80, 3 + textWidth(cursorLines.at(-1)) + (cursorLines.at(-1).length ? 1 : 0)), 12 + (cursorRow - firstLine) * 7, 1, 5);
      }
    }
    rect(1, 40, 82, 1); pixelText('СОХР.', 3, 43); pixelText(smsLanguage === 'ru' ? 'РУС' : 'ABC', 81, 43, { align: 'right' });
  }
  $('#sms-save').addEventListener('click', saveSms);

  // Gran Vals: the thirteen notes of the classic monophonic Nokia tune.
  const melody = [
    [659.255, .17], [587.330, .17], [369.994, .34], [415.305, .34],
    [554.365, .17], [493.883, .17], [293.665, .34], [329.628, .34],
    [493.883, .17], [440, .17], [277.183, .34], [329.628, .34], [440, .68]
  ];
  const tuneDuration = melody.reduce((sum, note) => sum + note[1], 0) + .25;
  const ringtone = { playing: false, loop: false, startedAt: 0, voices: [], timer: null };
  function updateRingtone() {
    $('#ringtone-play').firstElementChild.textContent = ringtone.playing ? 'Остановить' : 'Слушать рингтон';
    $('#ringtone-play').lastElementChild.textContent = ringtone.playing ? '□' : '▷';
    if (mode === 'ringtone') {
      $('#navi-key').setAttribute('aria-label', ringtone.playing ? 'Navi — остановить рингтон' : 'Navi — слушать рингтон');
      canvas.setAttribute('aria-label', ringtone.playing ? 'Nokia Tune играет. Пиксельный визуализатор звука.' : 'Nokia Tune. Нажмите Navi, чтобы послушать рингтон.');
    }
  }
  function stopRingtone() {
    clearTimeout(ringtone.timer); ringtone.timer = null;
    ringtone.voices.forEach(voice => { try { voice.stop(); } catch { /* Already ended. */ } });
    ringtone.voices = []; ringtone.playing = false; updateRingtone();
  }
  function playRingtone() {
    if (ringtone.playing) { stopRingtone(); return; }
    if (!ensureAudio()) { toast('Этот браузер не поддерживает воспроизведение звука.'); return; }
    if (!soundEnabled) { soundEnabled = true; storage.set('sound', true); updateSound(); }
    ringtone.playing = true; ringtone.startedAt = audioContext.currentTime + .04;
    let time = ringtone.startedAt;
    ringtone.voices = melody.map(([frequency, duration]) => {
      const voice = tone(frequency, duration * .88, 'square', .12, time);
      time += duration; return voice;
    }).filter(Boolean);
    updateRingtone();
    ringtone.timer = setTimeout(() => {
      ringtone.playing = false; ringtone.voices = [];
      if (ringtone.loop && mode === 'ringtone' && !document.hidden) playRingtone();
      else updateRingtone();
    }, (tuneDuration + .04) * 1000);
  }
  function drawRingtone(now) {
    statusBar('TUNE 01');
    pixelText('NOKIA TUNE', 42, 12, { align: 'center' });
    const elapsed = ringtone.playing && audioContext ? Math.max(0, audioContext.currentTime - ringtone.startedAt) : 0;
    let currentNote = -1;
    let duration = 0;
    if (ringtone.playing) {
      for (let i = 0; i < melody.length; i++) { duration += melody[i][1]; if (elapsed < duration) { currentNote = i; break; } }
    }
    for (let i = 0; i < 19; i++) {
      let height = 2 + Math.floor((Math.sin(i * 1.7) + 1) * 2);
      if (currentNote >= 0) {
        const focus = (melody[currentNote][0] - 270) / 26;
        const energy = Math.max(0, 1 - Math.abs(i - focus) / 10);
        const movement = reducedMotion ? .65 : .55 + .45 * Math.abs(Math.sin(now / 90 + i * .72));
        height = 2 + Math.floor(energy * movement * 15);
      }
      for (let y = 0; y < height; y += 2) rect(5 + i * 4, 36 - y, 3, 1);
    }
    rect(3, 39, 78, 1, '#7c915c');
    if (ringtone.playing) rect(3, 39, Math.min(78, Math.round(78 * elapsed / tuneDuration)), 1);
    pixelText(ringtone.playing ? 'STOP' : 'PLAY', 3, 43);
    pixelText(ringtone.playing ? `0:0${Math.min(4, Math.floor(elapsed))}` : '0:04', 81, 43, { align: 'right' });
  }
  $('#ringtone-play').addEventListener('click', playRingtone);
  $('#loop-button').addEventListener('click', () => {
    ringtone.loop = !ringtone.loop;
    $('#loop-button').setAttribute('aria-pressed', String(ringtone.loop));
  });
  $('#volume').value = Math.round(volume * 100);
  $('#volume').addEventListener('input', event => {
    volume = Number(event.target.value) / 100;
    storage.set('volume', volume); updateSound();
  });

  const tips = {
    snake: '<div class="arrow-keys" aria-hidden="true"><kbd>↑</kbd><div><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd></div></div><p>Управляйте стрелками<br><span>Пробел — начать / пауза</span></p>',
    sms: '<div class="sms-tip-icon" aria-hidden="true">Aa</div><p>Пишите с клавиатуры или кнопками<br><span>C — стереть · # — сменить язык</span></p>',
    ringtone: '<div class="sms-tip-icon" aria-hidden="true">♪</div><p>Та самая мелодия. Без звонка.<br><span>Пробел — слушать / остановить</span></p>'
  };
  function setMode(nextMode) {
    if (!['snake', 'sms', 'ringtone'].includes(nextMode)) return;
    if (mode !== nextMode) {
      if (game.state === 'playing') { game.state = 'paused'; updateGameControls(); }
      if (ringtone.playing) stopRingtone();
    }
    mode = nextMode;
    document.querySelectorAll('.mode-card').forEach(card => {
      const active = card.dataset.card === mode;
      card.classList.toggle('is-active', active);
      card.querySelector('.mode-heading').setAttribute('aria-expanded', String(active));
      card.querySelector('.mode-body').hidden = !active;
    });
    $('#keyboard-tip').innerHTML = tips[mode];
    if (mode === 'snake') updateGameControls();
    else if (mode === 'sms') { $('#navi-key').setAttribute('aria-label', 'Navi — сохранить SMS'); updateSms(); }
    else updateRingtone();
  }
  document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click', event => {
    setMode(button.dataset.mode); keyBeep();
    if (event.detail > 0) canvas.focus({ preventScroll: true });
  }));
  function naviAction() {
    if (mode === 'snake') startPauseGame();
    else if (mode === 'sms') saveSms();
    else playRingtone();
  }
  $('#navi-key').addEventListener('click', () => { keyBeep(); naviAction(); });
  $('#clear-key').addEventListener('click', () => {
    keyBeep();
    if (mode === 'sms') deleteSms();
    else if (mode === 'snake') { resetGame(); game.state = 'ready'; updateGameControls(); }
    else stopRingtone();
  });
  function rockerAction(direction) {
    if (mode === 'snake') changeDirection(direction);
    else if (mode === 'ringtone') {
      volume = Math.max(0, Math.min(1, volume + (direction === 'up' ? .1 : -.1)));
      $('#volume').value = Math.round(volume * 100); storage.set('volume', volume); updateSound();
    } else {
      const position = Math.max(0, Math.min(smsText.length, smsInput.selectionStart + (direction === 'up' ? -19 : 19)));
      smsInput.setSelectionRange(position, position); multiTap = null;
    }
  }
  document.querySelectorAll('[data-direction]').forEach(button => button.addEventListener('click', () => { keyBeep(); rockerAction(button.dataset.direction); }));
  const numberDirections = { '2': 'up', '4': 'left', '6': 'right', '8': 'down' };
  document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => {
    const key = button.dataset.key; keyBeep(key);
    if (mode === 'sms') typeSms(key);
    else if (mode === 'snake') {
      if (numberDirections[key]) changeDirection(numberDirections[key]);
      else if (key === '5') startPauseGame();
    } else {
      if (key === '5') playRingtone();
      else if (key === '2' || key === '8') rockerAction(key === '2' ? 'up' : 'down');
    }
    canvas.focus({ preventScroll: true });
  }));
  function flashKey(selector) {
    const key = $(selector);
    if (!key) return;
    key.classList.add('is-pressed'); setTimeout(() => key.classList.remove('is-pressed'), 110);
  }
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || $('#history-dialog').open) return;
    if (event.target.matches('textarea,input,[contenteditable="true"]') && event.key !== 'Escape') return;
    const directions = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (mode === 'snake' && (directions[event.key] || numberDirections[event.key])) {
      event.preventDefault(); const direction = directions[event.key] || numberDirections[event.key];
      changeDirection(direction);
      flashKey(`[data-key="${{ up: '2', left: '4', right: '6', down: '8' }[direction]}"]`);
    } else if (event.code === 'Space' && mode !== 'sms') {
      if (event.target.closest('button')) return;
      event.preventDefault(); if (!event.repeat) { naviAction(); flashKey('#navi-key'); }
    } else if (event.key === 'Escape' && game.state === 'playing') {
      game.state = 'paused'; updateGameControls();
    } else if (mode === 'sms' && event.key === 'Backspace') {
      event.preventDefault(); deleteSms(); flashKey('#clear-key');
    } else if (mode === 'sms' && event.key.length === 1 && !event.repeat) {
      if (event.target.closest('button') && event.code === 'Space') return;
      event.preventDefault(); multiTap = null; smsSavedUntil = 0; smsHint();
      const start = smsInput.selectionStart; const end = smsInput.selectionEnd;
      if (smsText.length - (end - start) < 160) {
        smsInput.value = smsText.slice(0, start) + event.key + smsText.slice(end);
        smsInput.setSelectionRange(start + 1, start + 1); updateSms();
      }
    }
  });

  const historyDialog = $('#history-dialog');
  $('#history-button').addEventListener('click', () => {
    if (game.state === 'playing') { game.state = 'paused'; updateGameControls(); }
    if (ringtone.playing) stopRingtone();
    historyDialog.showModal();
  });
  $('#history-close').addEventListener('click', () => historyDialog.close());
  $('#history-return').addEventListener('click', () => historyDialog.close());
  historyDialog.addEventListener('click', event => { if (event.target === historyDialog) {
    const bounds = historyDialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) historyDialog.close();
  } });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (game.state === 'playing') { game.state = 'paused'; updateGameControls(); }
    if (ringtone.playing) stopRingtone();
  });

  let lastFrame = 0;
  function frame(now) {
    if (now - lastFrame >= 1000 / 30) {
      lastFrame = now;
      ctx.fillStyle = LCD; ctx.fillRect(0, 0, 84, 48);
      if (mode === 'snake') { stepGame(now); drawGame(now); }
      else if (mode === 'sms') drawSms(now);
      else drawRingtone(now);
    }
    requestAnimationFrame(frame);
  }
  resetGame(); updateGameControls(); updateSms(); smsHint(); updateSound();
  requestAnimationFrame(frame);
})();
