(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const canvas = $('#screen');
  const ctx = canvas.getContext('2d');
  const panel = $('#mode-panel');
  const ink = '#293b22';
  const screenGreen = '#a5b678';
  const read = (key, fallback = '') => {
    try { return localStorage.getItem('3310-' + key) ?? fallback; } catch { return fallback; }
  };
  const write = (key, value) => {
    try { localStorage.setItem('3310-' + key, String(value)); return true; } catch { return false; }
  };
  const icon = (name) => `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
  let mode = 'snake';
  let toastTimer;
  function toast(message) {
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3200);
  }

  // Original 5 × 7 bitmap alphabet. Every mark on the LCD is drawn on its pixel grid.
  const glyphs = {
    A:'01110/10001/10001/11111/10001/10001/10001', B:'11110/10001/10001/11110/10001/10001/11110',
    C:'01111/10000/10000/10000/10000/10000/01111', D:'11110/10001/10001/10001/10001/10001/11110',
    E:'11111/10000/10000/11110/10000/10000/11111', F:'11111/10000/10000/11110/10000/10000/10000',
    G:'01111/10000/10000/10111/10001/10001/01111', H:'10001/10001/10001/11111/10001/10001/10001',
    I:'11111/00100/00100/00100/00100/00100/11111', J:'00111/00010/00010/00010/10010/10010/01100',
    K:'10001/10010/10100/11000/10100/10010/10001', L:'10000/10000/10000/10000/10000/10000/11111',
    M:'10001/11011/10101/10101/10001/10001/10001', N:'10001/11001/10101/10011/10001/10001/10001',
    O:'01110/10001/10001/10001/10001/10001/01110', P:'11110/10001/10001/11110/10000/10000/10000',
    Q:'01110/10001/10001/10001/10101/10010/01101', R:'11110/10001/10001/11110/10100/10010/10001',
    S:'01111/10000/10000/01110/00001/00001/11110', T:'11111/00100/00100/00100/00100/00100/00100',
    U:'10001/10001/10001/10001/10001/10001/01110', V:'10001/10001/10001/10001/10001/01010/00100',
    W:'10001/10001/10001/10101/10101/10101/01010', X:'10001/10001/01010/00100/01010/10001/10001',
    Y:'10001/10001/01010/00100/00100/00100/00100', Z:'11111/00001/00010/00100/01000/10000/11111',
    '0':'01110/10001/10011/10101/11001/10001/01110', '1':'00100/01100/00100/00100/00100/00100/01110',
    '2':'01110/10001/00001/00010/00100/01000/11111', '3':'11110/00001/00001/01110/00001/00001/11110',
    '4':'00010/00110/01010/10010/11111/00010/00010', '5':'11111/10000/10000/11110/00001/00001/11110',
    '6':'01110/10000/10000/11110/10001/10001/01110', '7':'11111/00001/00010/00100/01000/01000/01000',
    '8':'01110/10001/10001/01110/10001/10001/01110', '9':'01110/10001/10001/01111/00001/00001/01110',
    'Б':'11111/10000/10000/11110/10001/10001/11110', 'Г':'11111/10000/10000/10000/10000/10000/10000',
    'Д':'00110/01010/01010/01010/01010/11111/10001', 'Ё':'01010/00000/11111/10000/11110/10000/11111',
    'Ж':'10101/10101/01110/00100/01110/10101/10101', 'З':'01110/10001/00001/00110/00001/10001/01110',
    'И':'10001/10001/10011/10101/11001/10001/10001', 'Й':'01010/00100/10001/10011/10101/11001/10001',
    'Л':'00111/01001/01001/01001/01001/01001/10001', 'П':'11111/10001/10001/10001/10001/10001/10001',
    'У':'10001/10001/10001/01111/00001/10001/01110', 'Ф':'00100/01110/10101/10101/01110/00100/00100',
    'Ц':'10010/10010/10010/10010/10010/11111/00001', 'Ч':'10001/10001/10001/01111/00001/00001/00001',
    'Ш':'10101/10101/10101/10101/10101/10101/11111', 'Щ':'10101/10101/10101/10101/10101/11111/00001',
    'Ъ':'11000/01000/01000/01110/01001/01001/01110', 'Ы':'10001/10001/10001/11101/10101/10101/11101',
    'Ь':'10000/10000/10000/11110/10001/10001/11110', 'Э':'01110/10001/00001/00111/00001/10001/01110',
    'Ю':'10010/10101/10101/11101/10101/10101/10010', 'Я':'01111/10001/10001/01111/00101/01001/10001',
    '?':'01110/10001/00001/00010/00100/00000/00100', '!':'00100/00100/00100/00100/00100/00000/00100',
    '.':'00000/00000/00000/00000/00000/00110/00110', ',':'00000/00000/00000/00000/00110/00110/00100',
    ':':'00000/00110/00110/00000/00110/00110/00000', '-':'00000/00000/00000/11111/00000/00000/00000',
    '/':'00001/00010/00010/00100/01000/01000/10000', '+':'00000/00100/00100/11111/00100/00100/00000',
    '(':'00010/00100/01000/01000/01000/00100/00010', ')':'01000/00100/00010/00010/00010/00100/01000',
    '#':'01010/01010/11111/01010/11111/01010/01010', '*':'00000/10101/01110/11111/01110/10101/00000',
    "'":'00100/00100/00000/00000/00000/00000/00000', '"':'01010/01010/00000/00000/00000/00000/00000',
    '=':'00000/00000/11111/00000/11111/00000/00000', '_':'00000/00000/00000/00000/00000/00000/11111',
    '♥':'00000/01010/11111/11111/01110/00100/00000', ' ':'00000/00000/00000/00000/00000/00000/00000'
  };
  for (const [c, alias] of Object.entries({А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X'})) glyphs[c] = glyphs[alias];
  for (const [character, value] of Object.entries(glyphs)) {
    if (!/^[A-ZА-ЯЁ]$/.test(character)) continue;
    const rows = value.split('/');
    glyphs[character.toLowerCase()] = ['00000','00000',...[0,1,3,5,6].map(index => rows[index])].join('/');
  }
  const pixels = Object.fromEntries(Object.entries(glyphs).map(([key, value]) => [key, value.split('/')]));
  function text(value, x, y, scale = 1, align = 'left', color = ink) {
    const characters = [...String(value)];
    const width = characters.length * 6 * scale - scale;
    if (align === 'center') x -= Math.floor(width / 2);
    if (align === 'right') x -= width;
    ctx.fillStyle = color;
    for (const char of characters) {
      const bitmap = pixels[char] || pixels['?'];
      bitmap.forEach((row, py) => [...row].forEach((on, px) => {
        if (on === '1') ctx.fillRect(x + px * scale, y + py * scale, scale, scale);
      }));
      x += 6 * scale;
    }
  }
  function line(x, y, width) { ctx.fillStyle = ink; ctx.fillRect(x, y, width, 1); }
  function statusBar() {
    ctx.fillStyle = ink;
    for (let i = 0; i < 4; i++) ctx.fillRect(6 + i * 4, 10 - i * 2, 3, 3 + i * 2);
    const now = new Date();
    text(`${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`, 84, 5, 1, 'center');
    ctx.strokeStyle = ink; ctx.lineWidth = 1;
    ctx.strokeRect(146.5, 5.5, 15, 7);
    ctx.fillRect(162, 7, 2, 4);
    ctx.fillRect(148, 7, 12, 4);
    line(5, 16, 158);
  }
  function softKeys(left, right = 'НАЗАД') {
    line(5, 103, 158);
    text(left, 9, 107);
    text(right, 159, 107, 1, 'right');
  }

  // Snake II: a wrapping board, a two-turn input queue, and persistent best score.
  const storedBest = Number(read('best', '0'));
  const game = { state:'idle', snake:[], direction:{x:1,y:0}, turns:[], food:{x:23,y:7}, score:0,
    best:Number.isFinite(storedBest) && storedBest > 0 ? Math.floor(storedBest) : 0, timer:null };
  const cols = 32, rows = 14;
  function resetSnake() {
    clearTimeout(game.timer);
    game.snake = Array.from({length:5}, (_, i) => ({x:8-i,y:7}));
    game.direction = {x:1,y:0}; game.turns = []; game.food = {x:23,y:7}; game.score = 0; game.state = 'idle';
  }
  function startGame() {
    resetSnake(); game.state = 'running'; scheduleTick(); updateGameControls(); renderScreen(); beep(700, .05);
  }
  function scheduleTick() { clearTimeout(game.timer); game.timer = setTimeout(tick, Math.max(75, 160 - game.score * 1.7)); }
  function tick() {
    if (game.state !== 'running' || mode !== 'snake') return;
    if (game.turns.length) game.direction = game.turns.shift();
    const head = {x:(game.snake[0].x + game.direction.x + cols) % cols, y:(game.snake[0].y + game.direction.y + rows) % rows};
    const eating = head.x === game.food.x && head.y === game.food.y;
    const body = eating ? game.snake : game.snake.slice(0, -1);
    if (body.some(p => p.x === head.x && p.y === head.y)) {
      game.state = 'over'; beep(120, .25, 'sawtooth'); updateGameControls(); renderScreen();
      canvas.setAttribute('aria-label', `Игра окончена. Счёт ${game.score}. Рекорд ${game.best}.`);
      return;
    }
    game.snake.unshift(head);
    if (eating) {
      game.score += 1;
      if (game.score > game.best) { game.best = game.score; write('best', game.best); }
      beep(1000, .07);
      const free = [];
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        if (!game.snake.some(p => p.x === x && p.y === y)) free.push({x,y});
      }
      if (!free.length) { game.state = 'won'; updateGameControls(); renderScreen(); return; }
      game.food = free[Math.floor(Math.random() * free.length)];
      updateGameControls();
    } else game.snake.pop();
    renderScreen(); scheduleTick();
  }
  function pauseGame() {
    if (game.state !== 'running') return;
    clearTimeout(game.timer); game.state = 'paused'; updateGameControls(); renderScreen();
  }
  function gameAction() {
    if (game.state === 'running') pauseGame();
    else if (game.state === 'paused') { game.state = 'running'; scheduleTick(); updateGameControls(); renderScreen(); }
    else startGame();
  }
  function steer(x, y) {
    if (['idle','over','won'].includes(game.state)) startGame();
    if (game.state !== 'running') return;
    const previous = game.turns.at(-1) || game.direction;
    if (previous.x === -x && previous.y === -y) return;
    if (previous.x === x && previous.y === y) return;
    if (game.turns.length < 2) game.turns.push({x,y});
  }
  function drawSnake() {
    if (game.state === 'idle') {
      text('SNAKE II', 84, 27, 2, 'center');
      const points = [[0,2],[0,1],[0,0],[1,0],[2,0],[3,0],[4,0],[4,1],[4,2],[5,2],[6,2],[7,2],[8,2],[8,1],[8,0],[9,0],[10,0]];
      ctx.fillStyle = ink;
      points.forEach(([x,y], i) => {
        ctx.fillRect(32 + x * 6, 55 + y * 6, 5, 5);
        if (i === points.length-1) { ctx.fillStyle = screenGreen; ctx.fillRect(94, 56, 1, 1); ctx.fillStyle = ink; }
      });
      ctx.fillRect(127, 60, 5, 5); ctx.clearRect(129, 62, 1, 1);
      text('ЕЩЁ ОДНУ ПАРТИЮ?', 84, 86, 1, 'center');
      softKeys('ИГРАТЬ', 'МЕНЮ');
      return;
    }
    text(`СЧЁТ ${String(game.score).padStart(3,'0')}`, 5, 20);
    text(`HI ${String(game.best).padStart(3,'0')}`, 162, 20, 1, 'right');
    ctx.fillStyle = '#293b2210'; ctx.fillRect(4,29,160,70);
    game.snake.forEach((p, i) => {
      ctx.fillStyle = ink; ctx.fillRect(4 + p.x * 5, 29 + p.y * 5, 4, 4);
      if (i === 0) {
        ctx.fillStyle = screenGreen;
        ctx.fillRect(5 + p.x * 5 + (game.direction.x > 0 ? 1 : 0), 30 + p.y * 5, 1, 1);
      }
    });
    ctx.fillStyle = ink; ctx.fillRect(4 + game.food.x * 5, 29 + game.food.y * 5, 4, 4);
    ctx.clearRect(5 + game.food.x * 5, 30 + game.food.y * 5, 2, 2);
    if (game.state !== 'running') {
      ctx.fillStyle = screenGreen; ctx.fillRect(17, 43, 134, 43);
      ctx.strokeStyle = ink; ctx.strokeRect(18.5, 44.5, 131, 40);
      text(game.state === 'paused' ? 'ПАУЗА' : game.state === 'won' ? 'ПОБЕДА!' : 'КОНЕЦ ИГРЫ', 84, 51, 1, 'center');
      text(game.state === 'paused' ? 'ПРОДОЛЖИМ?' : `ВАШ СЧЁТ: ${game.score}`, 84, 69, 1, 'center');
    }
    softKeys(game.state === 'running' ? 'ПАУЗА' : game.state === 'paused' ? 'ДАЛЬШЕ' : 'ЗАНОВО');
  }

  // Multi-tap SMS entry supports both the original keypad and an ordinary keyboard.
  const sms = {text:read('draft').slice(0,160), cursor:0, language:'ru', upper:true, pending:null, timer:null, scroll:0, saved:false};
  sms.cursor = sms.text.length;
  const alphabets = {
    ru:{1:'.,!?1',2:'АБВГ2',3:'ДЕЁЖЗ3',4:'ИЙКЛ4',5:'МНОП5',6:'РСТУ6',7:'ФХЦЧ7',8:'ШЩЪЫ8',9:'ЬЭЮЯ9'},
    en:{1:'.,!?1',2:'ABC2',3:'DEF3',4:'GHI4',5:'JKL5',6:'MNO6',7:'PQRS7',8:'TUV8',9:'WXYZ9'}
  };
  function commitCharacter() { clearTimeout(sms.timer); sms.pending = null; }
  function smsChanged() {
    sms.saved = false;
    write('draft', sms.text);
    const input = $('#sms-input');
    if (input && input.value !== sms.text) { input.value = sms.text; input.setSelectionRange(sms.cursor, sms.cursor); }
    const count = $('#sms-count'); if (count) count.textContent = sms.text.length;
    const button = $('#sms-save'); if (button) { button.innerHTML = `${icon('message')} Сохранить SMS`; button.disabled = !sms.text.trim(); }
    sms.scroll = Math.max(0, wrapMessage(sms.text).length - 7);
    renderScreen();
  }
  function insertSms(value) {
    commitCharacter();
    if (sms.text.length + value.length > 160) { toast('В одном SMS только 160 символов. Как в старые времена.'); return; }
    sms.text = sms.text.slice(0,sms.cursor) + value + sms.text.slice(sms.cursor);
    sms.cursor += value.length; smsChanged();
  }
  function tapDigit(key) {
    if (sms.saved) sms.saved = false;
    if (key === '0') { insertSms(' '); return; }
    const alphabet = alphabets[sms.language][key];
    if (!alphabet) return;
    const repeat = sms.pending && sms.pending.key === key && performance.now() - sms.pending.time < 900;
    const cycle = repeat ? (sms.pending.cycle + 1) % alphabet.length : 0;
    const index = repeat ? sms.pending.index : sms.cursor;
    let char = alphabet[cycle]; if (!sms.upper) char = char.toLowerCase();
    if (repeat) sms.text = sms.text.slice(0,index) + char + sms.text.slice(index+1);
    else {
      if (sms.text.length >= 160) { toast('SMS заполнено: 160 из 160 символов.'); return; }
      sms.text = sms.text.slice(0,index) + char + sms.text.slice(index);
    }
    sms.cursor = index + 1;
    clearTimeout(sms.timer); sms.pending = {key,cycle,index,time:performance.now()};
    sms.timer = setTimeout(() => { sms.pending = null; renderScreen(); },900);
    smsChanged();
  }
  function deleteSms() {
    commitCharacter();
    if (sms.saved) { sms.saved = false; updateSmsButton(); renderScreen(); return; }
    if (sms.cursor > 0) {
      const before = [...sms.text.slice(0,sms.cursor)];
      const removed = before.pop();
      sms.text = before.join('') + sms.text.slice(sms.cursor); sms.cursor -= removed.length; smsChanged();
    }
  }
  function updateSmsButton() {
    const button = $('#sms-save');
    if (button) { button.innerHTML = sms.saved ? `${icon('check')} Продолжить писать` : `${icon('message')} Сохранить SMS`; button.disabled = !sms.text.trim(); }
  }
  function saveSms() {
    commitCharacter();
    if (sms.saved) { sms.saved = false; updateSmsButton(); renderScreen(); return; }
    if (!sms.text.trim()) { toast('Сначала напишите пару слов.'); return; }
    if (!write('draft', sms.text) || !write('saved-message', sms.text)) {
      toast('Хранилище недоступно. Текст останется до закрытия страницы.'); return;
    }
    sms.saved = true;
    if ($('#sms-restore')) $('#sms-restore').hidden = false;
    updateSmsButton(); renderScreen(); beep(880,.12);
    toast('SMS сохранено в этом браузере ♥');
  }
  function setLanguage(language) {
    commitCharacter(); sms.language = language;
    document.querySelectorAll('[data-language]').forEach(button => button.classList.toggle('active', button.dataset.language === language));
    updateKeyLabels(); renderScreen();
  }
  function wrapMessage(value) {
    const lines = [''];
    for (const character of value) {
      if (character === '\n') { lines.push(''); continue; }
      if (lines.at(-1).length >= 26) lines.push('');
      lines[lines.length-1] += character;
    }
    return lines;
  }
  function drawEnvelope(x, y) {
    ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.strokeRect(x+.5,y+.5,32,22);
    for (let i = 0; i < 16; i++) { ctx.fillRect(x+i,y+Math.floor(i*.65),2,2); ctx.fillRect(x+31-i,y+Math.floor(i*.65),2,2); }
  }
  function drawSms() {
    text('СООБЩЕНИЕ', 6, 21);
    text(`${sms.text.length}/160`, 162, 21, 1, 'right');
    if (sms.saved) {
      drawEnvelope(68,39);
      text('SMS СОХРАНЕНО',84,73,1,'center');
      text('В ЭТОМ БРАУЗЕРЕ',84,87,1,'center');
      softKeys('ПИСАТЬ'); return;
    }
    if (!sms.text) {
      drawEnvelope(68,40);
      text('ДАВНО НЕ ПИСАЛИСЬ.',84,76,1,'center');
      text('МОЖЕТ, САМОЕ ВРЕМЯ?',84,88,1,'center');
    } else {
      const lines = wrapMessage(sms.text);
      sms.scroll = Math.max(0,Math.min(sms.scroll,lines.length-7));
      lines.slice(sms.scroll,sms.scroll+7).forEach((value,i) => text(value,6,32+i*10));
      const beforeCursor = wrapMessage(sms.text.slice(0,sms.cursor));
      const cursorRow = beforeCursor.length - 1 - sms.scroll;
      if (cursorRow >= 0 && cursorRow < 7) {
        const cursorColumn = Math.max(0,Math.min(25,beforeCursor.at(-1).length - (sms.pending ? 1 : 0)));
        line(6 + cursorColumn*6,40 + cursorRow*10,5);
      }
      if (sms.scroll > 0) text('+',160,31);
      if (sms.scroll+7 < lines.length) text('+',160,91);
    }
    softKeys('СОХР.',sms.language === 'ru' ? (sms.upper ? 'АБВ' : 'абв') : (sms.upper ? 'ABC' : 'abc'));
  }

  // Web Audio creates each monophonic note locally. No samples or media files.
  let audio = null, master = null, soundOn = false;
  const ring = {playing:false,tempo:1,volume:35,loop:true,start:0,duration:0,note:-1,voices:[],frame:null,run:0};
  const tune = [
    [76,1,'E5'],[74,1,'D5'],[66,2,'F#4'],[68,2,'G#4'],[73,1,'C#5'],[71,1,'B4'],
    [62,2,'D4'],[64,2,'E4'],[71,1,'B4'],[69,1,'A4'],[61,2,'C#4'],[64,2,'E4'],[69,4,'A4']
  ];
  async function ensureAudio() {
    try {
      if (!audio) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) throw new Error('Audio unavailable');
        audio = new AudioContext(); master = audio.createGain(); master.connect(audio.destination);
        master.gain.value = ring.volume / 100;
      }
      if (audio.state === 'suspended') await audio.resume();
      return true;
    } catch { toast('Браузер не смог включить звук. Попробуйте ещё раз.'); return false; }
  }
  function updateSoundButton() {
    const button = $('#sound-toggle');
    button.setAttribute('aria-pressed',String(soundOn));
    button.setAttribute('aria-label',soundOn ? 'Выключить звук' : 'Включить звук');
    button.title = soundOn ? 'Выключить звук' : 'Включить звук';
    button.innerHTML = `${icon(soundOn ? 'sound' : 'muted')}<span>Звук</span><span class="sound-state">${soundOn ? 'вкл.' : 'выкл.'}</span>`;
  }
  function beep(frequency = 600, duration = .04, type = 'square') {
    if (!soundOn || !audio || audio.state !== 'running') return;
    const oscillator = audio.createOscillator(), gain = audio.createGain();
    oscillator.type = type; oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.035,audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(.0001,audio.currentTime + duration);
    oscillator.connect(gain); gain.connect(master); oscillator.start(); oscillator.stop(audio.currentTime+duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  function stopVoices() {
    ring.voices.forEach(voice => { try { voice.stop(); } catch { /* An already ended note needs no action. */ } });
    ring.voices = [];
  }
  function scheduleTune() {
    stopVoices();
    ring.start = audio.currentTime+.04;
    const unit = 60/124/2/ring.tempo;
    let offset = 0;
    tune.forEach(([midi, length]) => {
      const oscillator = audio.createOscillator(), gain = audio.createGain();
      const start = ring.start + offset, duration = unit * length;
      oscillator.type = 'square'; oscillator.frequency.value = 440 * 2 ** ((midi-69)/12);
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(.13,start+.008);
      gain.gain.setValueAtTime(.1,start+duration*.7);
      gain.gain.exponentialRampToValueAtTime(.0001,start+duration*.88);
      oscillator.connect(gain); gain.connect(master); oscillator.start(start); oscillator.stop(start+duration*.9);
      oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
      ring.voices.push(oscillator); offset += duration;
    });
    ring.duration = offset; ring.note = -1;
  }
  async function startRingtone() {
    const run = ++ring.run;
    if (!await ensureAudio() || run !== ring.run || mode !== 'ringtone' || document.hidden) return;
    soundOn = true; updateSoundButton();
    master.gain.setValueAtTime(ring.volume/100,audio.currentTime);
    ring.playing = true; scheduleTune(); updateRingControls();
    cancelAnimationFrame(ring.frame); ring.frame = requestAnimationFrame(animateRing);
  }
  function stopRingtone() {
    ring.run++; ring.playing = false; ring.note = -1; stopVoices(); cancelAnimationFrame(ring.frame);
    if (mode === 'ringtone') { updateRingControls(); renderScreen(); }
  }
  function toggleRingtone() { if (ring.playing) stopRingtone(); else startRingtone(); }
  function animateRing() {
    if (!ring.playing || mode !== 'ringtone') return;
    const elapsed = Math.max(0,audio.currentTime-ring.start);
    const unit = 60/124/2/ring.tempo;
    let cursor = 0; ring.note = -1;
    tune.some(([,length], i) => { cursor += length*unit; if (elapsed < cursor) { ring.note = i; return true; } return false; });
    if (elapsed >= ring.duration+.4) {
      if (ring.loop) scheduleTune();
      else { stopRingtone(); return; }
    }
    renderScreen(); ring.frame = requestAnimationFrame(animateRing);
  }
  function setTempo(value) {
    ring.tempo = value;
    document.querySelectorAll('[data-tempo]').forEach(button => button.classList.toggle('active', Number(button.dataset.tempo) === value));
    if (ring.playing) scheduleTune(); renderScreen();
  }
  function setVolume(value) {
    ring.volume = Math.max(0,Math.min(100,Number(value)));
    if (master) master.gain.setTargetAtTime(ring.volume/100,audio.currentTime,.02);
    if ($('#volume')) $('#volume').value = ring.volume;
    if ($('#volume-value')) $('#volume-value').textContent = `${ring.volume}%`;
    renderScreen();
  }
  function updateRingControls() {
    const button = $('#ring-play');
    if (button) button.innerHTML = `${icon(ring.playing ? 'pause' : 'play')} ${ring.playing ? 'Остановить мелодию' : 'Включить мелодию'}`;
    const badge = $('#ring-badge'); if (badge) badge.textContent = ring.playing ? 'ИГРАЕТ' : 'МОНОФОНИЯ';
    canvas.setAttribute('aria-label',`Nokia Tune. ${ring.playing ? 'Воспроизводится' : 'Готов к воспроизведению'}. Темп ${ring.tempo}. Громкость ${ring.volume}%.`);
  }
  function drawRingtone() {
    text('NOKIA TUNE',84,24,1,'center');
    text('GRAN VALS / 1902',84,36,1,'center');
    const elapsed = ring.playing && audio ? Math.max(0,audio.currentTime-ring.start) : 0;
    for (let i = 0; i < 25; i++) {
      const height = ring.playing && ring.note >= 0
        ? 5 + Math.round((Math.sin(elapsed*13+i*.65)*.5+.5) * (12+Math.sin(i*.4)*9))
        : 3 + Math.round((Math.sin(i*.7)*.5+.5)*7);
      ctx.fillStyle = ink;
      for (let y = 0; y < height; y+=3) ctx.fillRect(10+i*6,78-y,4,2);
    }
    text(ring.playing && ring.note >= 0 ? tune[ring.note][2] : 'PRESS PLAY',84,87,1,'center');
    ctx.fillStyle = '#293b2233'; ctx.fillRect(10,98,148,2);
    ctx.fillStyle = ink; ctx.fillRect(10,98,ring.playing ? Math.min(148,Math.round(elapsed/ring.duration*148)) : 0,2);
    softKeys(ring.playing ? 'СТОП' : 'СЛУШАТЬ');
  }

  function renderScreen() {
    ctx.clearRect(0,0,168,116); statusBar();
    if (mode === 'snake') drawSnake();
    if (mode === 'sms') drawSms();
    if (mode === 'ringtone') drawRingtone();
  }
  function updateGameControls() {
    if (mode !== 'snake') return;
    const button = $('#game-action');
    const labels = {idle:'Начать игру',running:'Пауза',paused:'Продолжить игру',over:'Попробовать ещё',won:'Сыграть ещё раз'};
    if (button) button.innerHTML = `${icon(game.state === 'running' ? 'pause' : 'play')} ${labels[game.state]} <span class="button-key" aria-hidden="true">↵</span>`;
    if ($('#best-score')) $('#best-score').textContent = String(game.best).padStart(3,'0');
    const heading = $('#game-heading');
    if (heading) heading.textContent = game.state === 'over' ? 'Ещё одну партию?' : game.state === 'paused' ? 'Никуда не спешим.' : game.state === 'running' ? 'Главное — не в хвост.' : 'Ну что, сыграем?';
    canvas.setAttribute('aria-label',`Змейка II. ${game.state === 'running' ? 'Игра идёт' : game.state === 'paused' ? 'Пауза' : 'Нажмите Играть'}. Счёт ${game.score}. Рекорд ${game.best}.`);
  }
  function renderPanel() {
    if (mode === 'snake') {
      panel.innerHTML = `<h2 id="game-heading">Ну что, сыграем?</h2><p>Ловите пиксели. Растите. Постарайтесь<br>не встретиться со своим хвостом.</p><div class="game-info"><div class="arrow-cluster" aria-label="Управление стрелками"><kbd>←</kbd><span class="arrow-stack"><kbd>↑</kbd><kbd>↓</kbd></span><kbd>→</kbd></div><div class="game-record">ВАШ РЕКОРД<strong id="best-score">000</strong></div></div><button class="primary-button game-button" id="game-action"></button>`;
      $('#game-action').addEventListener('click',gameAction); updateGameControls();
    } else if (mode === 'sms') {
      panel.innerHTML = `<h2>Есть что сказать?</h2><p>Наберите по старинке. Или просто напишите.</p><div class="sms-compose"><textarea id="sms-input" maxlength="160" placeholder="Привет! Ты как?" aria-label="Текст SMS, не более 160 символов" spellcheck="false"></textarea><span class="sms-counter"><span id="sms-count">0</span> / 160</span></div><div class="sms-meta"><div class="sms-language"><button class="small-chip" data-language="ru" aria-label="Русская раскладка">АБВ</button><button class="small-chip" data-language="en" aria-label="Английская раскладка">ABC</button></div><button class="text-button" id="sms-clear">Очистить ×</button><span class="sms-saved">${icon('check')} Только у вас</span></div><button class="primary-button" id="sms-save"></button><button class="text-button sms-restore" id="sms-restore">Открыть последнее сохранённое ↗</button>`;
      const input = $('#sms-input'); input.value = sms.text;
      $('#sms-count').textContent = sms.text.length;
      input.addEventListener('input',() => { commitCharacter(); sms.text = input.value.slice(0,160); sms.cursor = input.selectionStart; smsChanged(); });
      for (const event of ['click','keyup','select']) input.addEventListener(event,() => { sms.cursor = input.selectionStart; commitCharacter(); });
      input.addEventListener('keydown',event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') { event.preventDefault(); saveSms(); } });
      $('#sms-clear').addEventListener('click',() => { commitCharacter(); sms.text = ''; sms.cursor = 0; smsChanged(); input.focus(); });
      $('#sms-save').addEventListener('click',saveSms);
      $('#sms-restore').hidden = !read('saved-message');
      $('#sms-restore').addEventListener('click',() => {
        commitCharacter(); sms.text = read('saved-message',sms.text).slice(0,160); sms.cursor = sms.text.length;
        smsChanged(); input.focus(); input.setSelectionRange(sms.cursor,sms.cursor);
        toast('Сохранённое SMS открыто.');
      });
      document.querySelectorAll('[data-language]').forEach(button => button.addEventListener('click',() => setLanguage(button.dataset.language)));
      setLanguage(sms.language); updateSmsButton();
      canvas.setAttribute('aria-label','Редактор SMS. Пишите в поле ввода или набирайте текст клавишами телефона.');
    } else {
      panel.innerHTML = `<h2>Знакомо с первой ноты.</h2><p>Та самая мелодия. И маленькая дискотека<br>на монохромном экране.</p><div class="ringtone-meta"><span>Nokia Tune · F. Tárrega</span><span class="tiny-badge" id="ring-badge">МОНОФОНИЯ</span></div><div class="range-row"><label>Темп</label><div class="tempo-options"><button data-tempo="0.75">0.75×</button><button data-tempo="1">1×</button><button data-tempo="1.25">1.25×</button><button data-tempo="1.5">1.5×</button></div></div><div class="range-row"><label for="volume">Громкость</label><input id="volume" type="range" min="0" max="100" value="${ring.volume}" aria-label="Громкость рингтона"><output id="volume-value" for="volume">${ring.volume}%</output></div><div class="ringtone-transport"><button class="primary-button" id="ring-play"></button><button class="repeat-button" id="ring-repeat" aria-pressed="${ring.loop}" aria-label="Повторять мелодию" title="Повторять мелодию">↻</button></div>`;
      $('#ring-play').addEventListener('click',toggleRingtone);
      $('#ring-repeat').addEventListener('click',() => { ring.loop = !ring.loop; $('#ring-repeat').setAttribute('aria-pressed',String(ring.loop)); });
      $('#volume').addEventListener('input',event => setVolume(event.target.value));
      document.querySelectorAll('[data-tempo]').forEach(button => button.addEventListener('click',() => setTempo(Number(button.dataset.tempo))));
      setTempo(ring.tempo); updateRingControls();
    }
  }
  function updateKeyLabels() {
    const labels = mode === 'sms' && sms.language === 'ru' ? ['◡','абвг','деёжз','ийкл','мноп','рсту','фхцч','шщъы','ьэюя'] : ['◡','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz'];
    for (let i = 1; i <= 9; i++) $(`[data-key="${i}"] .key-letters`).textContent = labels[i-1];
  }
  function setMode(nextMode) {
    if (!['snake','sms','ringtone'].includes(nextMode)) return;
    if (mode === 'snake') pauseGame();
    if (mode === 'ringtone') stopRingtone();
    commitCharacter(); mode = nextMode;
    document.querySelectorAll('[data-mode]').forEach(button => {
      const active = button.dataset.mode === mode;
      button.classList.toggle('active',active); button.setAttribute('aria-selected',String(active)); button.tabIndex = active ? 0 : -1;
    });
    panel.setAttribute('aria-labelledby',`tab-${mode}`);
    renderPanel(); updateKeyLabels(); renderScreen();
  }
  function phoneKey(key) {
    if (!(mode === 'ringtone' && key === 'select')) beep(480 + (Number(key) || 0)*35);
    if (mode === 'snake') {
      if (key === 'select' || key === '5') gameAction();
      else if (key === '2' || key === 'up') steer(0,-1);
      else if (key === '8' || key === 'down') steer(0,1);
      else if (key === '4') steer(-1,0);
      else if (key === '6') steer(1,0);
      else if (key === 'clear') {
        if (game.state === 'running') pauseGame();
        else { resetSnake(); updateGameControls(); renderScreen(); }
      }
    } else if (mode === 'sms') {
      if (/^[0-9]$/.test(key)) tapDigit(key);
      else if (key === 'select') saveSms();
      else if (key === 'clear') deleteSms();
      else if (key === '*') setLanguage(sms.language === 'ru' ? 'en' : 'ru');
      else if (key === '#') { commitCharacter(); sms.upper = !sms.upper; toast(sms.upper ? 'Заглавные буквы' : 'Строчные буквы'); renderScreen(); }
      else if (key === 'up' || key === 'down') { sms.scroll += key === 'up' ? -1 : 1; renderScreen(); }
    } else {
      if (key === 'select' || key === '5') toggleRingtone();
      else if (key === 'clear') stopRingtone();
      else if (key === '2' || key === 'up') setVolume(ring.volume+10);
      else if (key === '8' || key === 'down') setVolume(ring.volume-10);
      else if (key === '4' || key === '6') {
        const tempos = [.75,1,1.25,1.5];
        const index = Math.max(0,Math.min(3,tempos.indexOf(ring.tempo)+(key === '4' ? -1 : 1)));
        setTempo(tempos[index]);
      }
    }
  }
  document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click',() => phoneKey(button.dataset.key)));
  const tabs = [...document.querySelectorAll('[data-mode]')];
  tabs.forEach((button,index) => {
    button.addEventListener('click',() => setMode(button.dataset.mode));
    button.addEventListener('keydown',event => {
      let next;
      if (['ArrowDown','ArrowRight'].includes(event.key)) next = (index+1)%tabs.length;
      if (['ArrowUp','ArrowLeft'].includes(event.key)) next = (index+tabs.length-1)%tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length-1;
      if (next !== undefined) { event.preventDefault(); event.stopPropagation(); tabs[next].focus(); setMode(tabs[next].dataset.mode); }
    });
  });
  document.addEventListener('keydown',event => {
    if ($('#help-dialog').open || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (event.target.matches('textarea,input,select') || event.target.isContentEditable) return;
    if (event.target.closest('button,a') && ['Enter',' '].includes(event.key)) return;
    const directions = {ArrowUp:'2',ArrowLeft:'4',ArrowRight:'6',ArrowDown:'8',w:'2',a:'4',d:'6',s:'8',W:'2',A:'4',D:'6',S:'8'};
    let key = event.key;
    if (mode !== 'sms' && directions[key]) key = directions[key];
    else if (key === 'Enter' || (key === ' ' && mode !== 'sms')) key = 'select';
    else if (key === 'Backspace' || key === 'Escape') key = 'clear';
    else if (key === 'ArrowUp') key = 'up';
    else if (key === 'ArrowDown') key = 'down';
    else if (mode === 'sms' && key === ' ') { event.preventDefault(); insertSms(' '); return; }
    if (/^[0-9*#]$/.test(key) || ['select','clear','up','down'].includes(key)) {
      event.preventDefault();
      if (event.repeat && ['select','clear'].includes(key)) return;
      phoneKey(key);
      const button = $(`[data-key="${key}"]`);
      if (button) { button.classList.add('pressed'); setTimeout(() => button.classList.remove('pressed'),100); }
    } else if (mode === 'sms' && [...key].length === 1) { event.preventDefault(); insertSms(key); }
  });
  $('#sound-toggle').addEventListener('click',async () => {
    if (!soundOn) { if (!await ensureAudio()) return; soundOn = true; beep(800,.06); }
    else { soundOn = false; if (ring.playing) stopRingtone(); }
    updateSoundButton();
  });
  const dialog = $('#help-dialog');
  $('#help-button').addEventListener('click',() => { pauseGame(); stopRingtone(); dialog.showModal(); });
  $('#close-help').addEventListener('click',() => dialog.close());
  $('#got-it').addEventListener('click',() => dialog.close());
  dialog.addEventListener('click',event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close(); } });
  $('.brand').addEventListener('click',event => { event.preventDefault(); setMode('snake'); });
  document.addEventListener('visibilitychange',() => { if (document.hidden) { pauseGame(); if (ring.playing) stopRingtone(); } else renderScreen(); });
  window.addEventListener('pagehide',() => { pauseGame(); stopRingtone(); });
  setInterval(() => { if (game.state !== 'running' && !ring.playing) renderScreen(); },15000);
  resetSnake(); renderPanel(); renderScreen();
})();
