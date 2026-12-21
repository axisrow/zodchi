(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const canvas = $('#lcd');
  const ctx = canvas.getContext('2d');
  const dark = '#2d3b20';
  const pale = '#a5b877';
  const storageKey = 'nokia3310.';
  function readStore(key, fallback) {
    try { return JSON.parse(localStorage.getItem(storageKey + key)) ?? fallback; }
    catch { return fallback; }
  }
  function saveStore(key, value) {
    try { localStorage.setItem(storageKey + key, JSON.stringify(value)); return true; }
    catch { return false; }
  }
  const storedBest = readStore('best', 0);
  const storedDraft = readStore('draft', '');
  const storedMessages = readStore('messages', []);
  const state = {
    mode: 'snake', sound: true, volume: .35,
    best: Number.isFinite(storedBest) && storedBest >= 0 ? Math.floor(storedBest) : 0,
    snake: { status: 'ready', body: [], direction: { x: 1, y: 0 }, queue: [], food: null, score: 0, timer: null },
    sms: {
      text: typeof storedDraft === 'string' ? storedDraft.slice(0, 160) : '',
      language: 'ru', tap: null, sentUntil: 0,
      messages: Array.isArray(storedMessages) ? storedMessages.filter(m => m && typeof m.text === 'string' && typeof m.date === 'string').slice(0, 20) : []
    },
    ring: { playing: false, starting: false, loop: false, start: 0, frame: null, voices: [], generation: 0 }
  };
  let audioContext, masterGain, analyser;
  let toastTimer, sentTimer;
  const grid = { x: 7, y: 33, cols: 22, rows: 10, cell: 7 };

  // Each glyph is drawn on the LCD's actual pixel grid; no fonts or images are loaded.
  const font = {
    'A':'010101111101101','B':'110101110101110','C':'011100100100011','D':'110101101101110',
    'E':'111100110100111','F':'111100110100100','G':'011100101101011','H':'101101111101101',
    'I':'111010010010111','J':'001001001101010','K':'101101110101101','L':'100100100100111',
    'M':'101111111101101','N':'101111111111101','O':'010101101101010','P':'110101110100100',
    'Q':'010101101111011','R':'110101110101101','S':'011100010001110','T':'111010010010010',
    'U':'101101101101111','V':'101101101101010','W':'101101111111101','X':'101101010101101',
    'Y':'101101010010010','Z':'111001010100111',
    '0':'111101101101111','1':'010110010010111','2':'110001010100111','3':'110001010001110',
    '4':'101101111001001','5':'111100110001110','6':'011100111101111','7':'111001010010010',
    '8':'111101111101111','9':'111101111001110',
    ' ':'000000000000000','.':'000000000000010',',':'000000000010100',':':'000010000010000',
    '!':'010010010000010','?':'110001010000010','-':'000000111000000','/':'001001010100100',
    '(':'001010010010001',')':'100010010010100','+':'000010111010000','#':'101111101111101',
    '*':'000101010101000','_':'000000000000111','=':'000111000111000','>':'100010001010100','☺':'101000101101010',
    '<':'001010100010001','♥':'101111111010000','@':'111101111100111',';':'000010000010100',
    'Б':'111100110101110','Г':'111100100100100','Д':'011101101111101','Ж':'101111010111101',
    'З':'110001010001110','И':'101101111111101','Й':'010101111111101','Л':'011101101101101',
    'П':'111101101101101','У':'101101011001110','Ф':'010111111111010','Ц':'101101101111001',
    'Ч':'101101111001001','Ш':'101101111111111','Щ':'101101111111001','Ъ':'110010011011011',
    'Ы':'101101111111111','Ь':'100100110101110','Э':'110001011001110','Ю':'101111111111101',
    'Я':'011101011101101','Ё':'101111100110111','"':'101101000000000',"'":'010010000000000'
  };
  const aliases = { А:'A', В:'B', Е:'E', К:'K', М:'M', Н:'H', О:'O', Р:'P', С:'C', Т:'T', Х:'X' };
  Object.entries(aliases).forEach(([c, equivalent]) => { font[c] = font[equivalent]; });
  function pixelText(text, x, y, scale = 1, color = dark) {
    ctx.fillStyle = color;
    for (const char of String(text).toUpperCase()) {
      const glyph = font[char] || '111101101101111';
      for (let i = 0; i < 15; i++) {
        if (glyph[i] === '1') ctx.fillRect(x + i % 3 * scale, y + Math.floor(i / 3) * scale, scale, scale);
      }
      x += 4 * scale;
    }
  }
  function centered(text, y, scale = 1, color = dark) {
    pixelText(text, Math.round((168 - (text.length * 4 - 1) * scale) / 2), y, scale, color);
  }
  function rect(x, y, w, h, color = dark) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
  function outline(x, y, w, h, color = dark) {
    rect(x, y, w, 1, color); rect(x, y + h - 1, w, 1, color);
    rect(x, y, 1, h, color); rect(x + w - 1, y, 1, h, color);
  }
  function baseScreen(title) {
    rect(0, 0, 168, 120, pale);
    for (let i = 0; i < 4; i++) rect(5 + i * 3, 12 - i * 2, 2, i * 2 + 2);
    centered(title, 7);
    outline(147, 6, 14, 8); rect(161, 8, 2, 4);
    for (let i = 0; i < 3; i++) rect(149 + i * 4, 8, 3, 4);
    rect(5, 17, 158, 1, '#73884d');
  }
  function footer(text) { rect(5, 108, 158, 1, '#73884d'); centered(text, 113); }
  function render() {
    if (state.mode === 'snake') renderSnake();
    else if (state.mode === 'sms') renderSMS();
    else renderRingtone();
  }
  function announce(message) { $('#live-status').textContent = message; }
  function toast(message) {
    $('#toast').textContent = message;
    $('#toast').classList.add('visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3200);
  }

  // All audio is synthesized locally, and starts only after a user gesture.
  async function ensureAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    try {
      if (!audioContext) {
        audioContext = new Audio();
        masterGain = audioContext.createGain();
        masterGain.gain.value = state.sound ? state.volume * .13 : 0;
        masterGain.connect(audioContext.destination);
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = .7;
        analyser.connect(masterGain);
      }
      if (audioContext.state === 'suspended') await audioContext.resume();
      return audioContext.state === 'running';
    } catch { return false; }
  }
  function synth(frequency, start, duration, type = 'square', destination = masterGain) {
    const oscillator = audioContext.createOscillator();
    const envelope = audioContext.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(.8, start + .008);
    envelope.gain.setValueAtTime(.8, start + Math.max(.009, duration - .025));
    envelope.gain.linearRampToValueAtTime(0, start + duration);
    oscillator.connect(envelope); envelope.connect(destination);
    oscillator.start(start); oscillator.stop(start + duration + .01);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    return oscillator;
  }
  async function beep(frequency = 700, duration = .045) {
    if (!state.sound || state.ring.playing || document.hidden) return;
    if (await ensureAudio()) synth(frequency, audioContext.currentTime, duration, 'sine');
  }
  function applyVolume() {
    if (masterGain) masterGain.gain.setTargetAtTime(state.sound ? state.volume * .13 : 0, audioContext.currentTime, .02);
  }

  function updateSnakeUI() {
    const status = state.snake.status;
    const labels = { ready: 'Начать игру', running: 'Пауза', paused: 'Продолжить', over: 'Сыграть ещё' };
    $('#snake-action span').textContent = labels[status];
    $('#snake-action use').setAttribute('href', status === 'running' ? '#i-pause' : '#i-play');
    $('#high-score').textContent = String(state.best).padStart(3, '0');
    canvas.setAttribute('aria-label', `Змейка. Счёт: ${state.snake.score}. ${labels[status]}.`);
  }
  function resetSnake() {
    clearTimeout(state.snake.timer);
    Object.assign(state.snake, {
      status: 'ready', body: [{x:10,y:5},{x:9,y:5},{x:8,y:5},{x:8,y:6},{x:8,y:7},{x:7,y:7},{x:6,y:7},{x:5,y:7}],
      direction: {x:1,y:0}, queue: [], food: {x:16,y:4}, score: 0, timer: null
    });
    updateSnakeUI();
    if (state.mode === 'snake') render();
  }
  function placeFood() {
    const available = [];
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < grid.cols; x++) {
        if (!state.snake.body.some(p => p.x === x && p.y === y)) available.push({x, y});
      }
    }
    return available.length ? available[Math.floor(Math.random() * available.length)] : null;
  }
  function scheduleTick() {
    clearTimeout(state.snake.timer);
    state.snake.timer = setTimeout(tickSnake, Math.max(85, 205 - state.snake.score * 1.2));
  }
  function toggleSnake() {
    const snake = state.snake;
    if (snake.status === 'running') {
      snake.status = 'paused'; clearTimeout(snake.timer); announce('Игра на паузе.');
    } else {
      if (snake.status === 'over') resetSnake();
      snake.status = 'running'; scheduleTick(); announce('Игра началась. Управляйте стрелками.');
    }
    updateSnakeUI(); render();
  }
  function endGame(won = false) {
    state.snake.status = 'over'; clearTimeout(state.snake.timer);
    updateSnakeUI(); render();
    announce(`${won ? 'Вы победили!' : 'Игра окончена.'} Счёт: ${state.snake.score}. Рекорд: ${state.best}.`);
    beep(won ? 1000 : 160, .2);
  }
  function tickSnake() {
    const snake = state.snake;
    if (snake.status !== 'running' || state.mode !== 'snake') return;
    if (snake.queue.length) snake.direction = snake.queue.shift();
    const head = { x: snake.body[0].x + snake.direction.x, y: snake.body[0].y + snake.direction.y };
    const eats = snake.food && head.x === snake.food.x && head.y === snake.food.y;
    const occupied = eats ? snake.body : snake.body.slice(0, -1);
    if (head.x < 0 || head.x >= grid.cols || head.y < 0 || head.y >= grid.rows || occupied.some(p => p.x === head.x && p.y === head.y)) {
      endGame(); return;
    }
    snake.body.unshift(head);
    if (eats) {
      snake.score += 10;
      if (snake.score > state.best) { state.best = snake.score; saveStore('best', state.best); }
      snake.food = placeFood(); beep(1060, .065); updateSnakeUI();
      if (!snake.food) { endGame(true); return; }
    } else snake.body.pop();
    render(); scheduleTick();
  }
  const directions = {up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
  function steer(direction) {
    if (state.mode !== 'snake') return;
    const snake = state.snake;
    if (snake.status !== 'running') toggleSnake();
    const next = directions[direction];
    const last = snake.queue.at(-1) || snake.direction;
    if (snake.queue.length < 2 && !(next.x === -last.x && next.y === -last.y) && !(next.x === last.x && next.y === last.y)) snake.queue.push(next);
  }
  function renderSnake() {
    const snake = state.snake;
    baseScreen('SNAKE II');
    pixelText(`СЧЕТ ${String(snake.score).padStart(3,'0')}`, 6, 23);
    pixelText(`РЕК ${String(state.best).padStart(3,'0')}`, 105, 23);
    outline(5, 31, 158, 74, '#7b9054');
    snake.body.forEach((p, index) => {
      const x = grid.x + p.x * grid.cell, y = grid.y + p.y * grid.cell;
      rect(x, y, 6, 6);
      if (index === 0) {
        const dx = snake.direction.x, dy = snake.direction.y;
        rect(x + (dx === -1 ? 1 : 4), y + (dy === 1 ? 4 : 1), 1, 1, pale);
        rect(x + (dy !== 0 ? 1 : dx === -1 ? 1 : 4), y + (dy !== 0 ? (dy === 1 ? 4 : 1) : 4), 1, 1, pale);
      } else rect(x + 2, y + 2, 2, 2, '#4d6031');
    });
    if (snake.food) {
      const x = grid.x + snake.food.x * grid.cell, y = grid.y + snake.food.y * grid.cell;
      rect(x + 1, y + 2, 4, 4); rect(x + 2, y, 1, 2); rect(x + 3, y, 2, 1); rect(x + 1, y + 2, 1, 1, pale);
    }
    if (snake.status === 'ready') {
      rect(16, 36, 136, 27, pale); centered('SNAKE II', 39, 2); centered('КЛАССИКА В КАРМАНЕ', 55);
    } else if (snake.status === 'paused' || snake.status === 'over') {
      rect(22, 49, 124, 37, pale); outline(24, 51, 120, 33);
      centered(snake.status === 'paused' ? 'ПАУЗА' : !snake.food ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА', 58, snake.status === 'paused' ? 2 : 1);
      centered(snake.status === 'paused' ? 'НЕ СПЕШИ. МЫ ПОДОЖДЕМ.' : `ТВОЙ СЧЕТ: ${snake.score}`, 73);
    }
    footer({ready:'ИГРАТЬ', running:'ПАУЗА', paused:'ПРОДОЛЖИТЬ', over:'ЕЩЕ РАЗ'}[snake.status]);
  }

  const letters = {
    ru: {'1':'. ,?!1','2':'абвг2','3':'деёжз3','4':'ийкл4','5':'мноп5','6':'рсту6','7':'фхцч7','8':'шщъы8','9':'ьэюя9','0':' 0','*':'.!?☺♥'},
    en: {'1':'. ,?!1','2':'abc2','3':'def3','4':'ghi4','5':'jkl5','6':'mno6','7':'pqrs7','8':'tuv8','9':'wxyz9','0':' 0','*':'.!?☺♥'}
  };
  function updateSMS() {
    state.sms.text = $('#sms-text').value.slice(0, 160);
    $('#sms-counter').textContent = `${state.sms.text.length} / 160`;
    $('#sms-send').disabled = !state.sms.text.trim();
    saveStore('draft', state.sms.text);
    if (state.mode === 'sms') {
      canvas.setAttribute('aria-label', `SMS. ${state.sms.text || 'Новое сообщение'}. ${state.sms.text.length} из 160 символов.`);
      render();
    }
  }
  function smsKey(key) {
    const sms = state.sms;
    sms.sentUntil = 0;
    if (key === '#') {
      sms.language = sms.language === 'ru' ? 'en' : 'ru'; sms.tap = null;
      toast(`Раскладка: ${sms.language === 'ru' ? 'АБВ — русский' : 'ABC — English'}`); render(); return;
    }
    const choices = letters[sms.language][key];
    if (!choices) return;
    const input = $('#sms-text');
    let start = input.selectionStart, end = input.selectionEnd, index = 0;
    if (sms.tap && sms.tap.key === key && Date.now() - sms.tap.time < 900 && start === sms.tap.start + 1 && start === end) {
      start = sms.tap.start; index = (sms.tap.index + 1) % choices.length;
    }
    const value = input.value.slice(0, start) + choices[index] + input.value.slice(end);
    if (value.length > 160) { toast('Все 160 символов уже заняты.'); return; }
    input.value = value; input.setSelectionRange(start + 1, start + 1);
    sms.tap = {key, index, start, time: Date.now()}; updateSMS();
  }
  function deleteSMS() {
    const input = $('#sms-text');
    let start = input.selectionStart, end = input.selectionEnd;
    if (start === end && start > 0) {
      start -= 1;
      if (start > 0 && /[\uDC00-\uDFFF]/.test(input.value[start])) start -= 1;
    }
    input.value = input.value.slice(0, start) + input.value.slice(end);
    input.setSelectionRange(start, start); state.sms.tap = null; state.sms.sentUntil = 0; updateSMS();
  }
  function sendSMS() {
    if (!state.sms.text.trim()) { toast('Сначала напишите пару слов.'); return; }
    state.sms.messages.unshift({text: state.sms.text, date: new Date().toISOString()});
    state.sms.messages = state.sms.messages.slice(0, 20);
    const persisted = saveStore('messages', state.sms.messages);
    $('#sms-text').value = ''; state.sms.tap = null; state.sms.sentUntil = Date.now() + 2600;
    updateSMS(); renderHistory(); beep(880, .12);
    toast(persisted ? 'SMS сохранено в «Отправленных». Привет, нулевые!' : 'SMS сохранено в «Отправленных» на время сеанса.');
    clearTimeout(sentTimer);
    sentTimer = setTimeout(() => { if (state.mode === 'sms') render(); }, 2700);
  }
  function renderHistory() {
    $('#sent-count').textContent = state.sms.messages.length;
    const list = $('#history-list'); list.replaceChildren();
    if (!state.sms.messages.length) {
      const empty = document.createElement('p'); empty.className = 'sms-hint'; empty.textContent = 'Здесь появятся ваши SMS.'; list.append(empty);
    }
    state.sms.messages.forEach(message => {
      const item = document.createElement('div'); item.className = 'history-message';
      item.textContent = message.text;
      const time = document.createElement('time'); const date = new Date(message.date);
      time.textContent = Number.isNaN(date.getTime()) ? '' : date.toLocaleString('ru-RU', {day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'});
      item.append(time); list.append(item);
    });
  }
  function renderSMS() {
    baseScreen('СООБЩЕНИЯ');
    if (Date.now() < state.sms.sentUntil) {
      outline(64, 34, 40, 27);
      for (let i = 0; i < 19; i++) { rect(65 + i, 35 + Math.floor(i / 2), 1, 1); rect(102 - i, 35 + Math.floor(i / 2), 1, 1); }
      centered('СОХРАНЕНО', 72, 2); centered('В ОТПРАВЛЕННЫХ', 91); footer('НОВОЕ SMS'); return;
    }
    pixelText(state.sms.language === 'ru' ? 'АБВ' : 'ABC', 7, 24);
    pixelText(`${state.sms.text.length}/160`, 132 - String(state.sms.text.length).length * 4, 24);
    const lines = [''];
    for (const char of state.sms.text) {
      if (char === '\n') lines.push('');
      else { if (lines.at(-1).length >= 37) lines.push(''); lines[lines.length - 1] += char; }
    }
    if (!state.sms.text) {
      pixelText('ПРИВЕТ! ТЫ ГДЕ? :)', 9, 44, 1, '#73884d');
      pixelText('НАПИШИ ПАРУ СЛОВ...', 9, 56, 1, '#73884d'); rect(9, 38, 2, 6);
    } else {
      lines.slice(-6).forEach((line, i) => pixelText(line, 9, 38 + i * 10));
      const visible = lines.slice(-6);
      rect(Math.min(157, 9 + visible.at(-1).length * 4), 38 + (visible.length - 1) * 10, 2, 6);
    }
    footer('ОТПРАВИТЬ');
  }

  const melody = [
    ['E5',659.25,1],['D5',587.33,1],['F#4',369.99,2],['G#4',415.30,2],
    ['C#5',554.37,1],['B4',493.88,1],['D4',293.66,2],['E4',329.63,2],
    ['B4',493.88,1],['A4',440,1],['C#4',277.18,2],['E4',329.63,2],['A4',440,4]
  ];
  const noteUnit = .2;
  const tuneDuration = melody.reduce((sum, note) => sum + note[2] * noteUnit, 0) + .4;
  const spectrum = new Uint8Array(128);
  function updateRingUI() {
    $('#ringtone-play span').textContent = state.ring.playing ? 'Остановить рингтон' : 'Тот самый рингтон';
    $('#ringtone-play use').setAttribute('href', state.ring.playing ? '#i-pause' : '#i-play');
    canvas.setAttribute('aria-label', state.ring.playing ? 'Nokia tune. Рингтон играет. Пиксельный визуализатор.' : 'Nokia tune. Нажмите, чтобы послушать рингтон.');
  }
  function stopRingtone() {
    state.ring.generation++;
    state.ring.starting = false; state.ring.playing = false;
    cancelAnimationFrame(state.ring.frame);
    state.ring.voices.forEach(voice => { try { voice.stop(); } catch { /* Already ended. */ } });
    state.ring.voices = [];
    if (state.mode === 'ringtone') { updateRingUI(); render(); }
  }
  function scheduleMelody() {
    state.ring.voices = [];
    state.ring.start = audioContext.currentTime + .04;
    let cursor = state.ring.start;
    melody.forEach(([, frequency, length]) => {
      const duration = length * noteUnit;
      state.ring.voices.push(synth(frequency, cursor, duration * .88, 'square', analyser));
      cursor += duration;
    });
  }
  function ringFrame() {
    if (!state.ring.playing) return;
    if (audioContext.currentTime - state.ring.start >= tuneDuration) {
      if (state.ring.loop) scheduleMelody();
      else { stopRingtone(); announce('Рингтон завершён.'); return; }
    }
    renderRingtone(); state.ring.frame = requestAnimationFrame(ringFrame);
  }
  async function toggleRingtone() {
    if (state.ring.playing || state.ring.starting) { stopRingtone(); return; }
    const generation = ++state.ring.generation;
    state.ring.starting = true;
    const available = await ensureAudio();
    if (generation !== state.ring.generation) return;
    state.ring.starting = false;
    if (!available) { toast('Браузер не смог включить аудио. Попробуйте ещё раз.'); return; }
    if (state.mode !== 'ringtone' || document.hidden) return;
    state.ring.playing = true; scheduleMelody(); updateRingUI(); ringFrame();
    announce('Играет Nokia tune.');
  }
  function renderRingtone() {
    baseScreen('МЕЛОДИИ');
    centered('NOKIA TUNE', 26, 2);
    const elapsed = state.ring.playing ? Math.max(0, audioContext.currentTime - state.ring.start) : 0;
    let currentNote = -1, cursor = 0;
    melody.forEach((note, i) => { if (elapsed >= cursor && elapsed < cursor + note[2] * noteUnit) currentNote = i; cursor += note[2] * noteUnit; });
    if (state.ring.playing) analyser.getByteFrequencyData(spectrum);
    for (let i = 0; i < 23; i++) {
      const value = state.ring.playing ? spectrum[Math.floor(1 + i * 1.7)] : 0;
      const height = state.ring.playing ? Math.max(2, Math.round(value / 255 * 34)) : [4,8,14,9,20,28,18,12,23,33,22,14,24,17,8,19,29,21,14,9,17,10,5][i];
      for (let y = 0; y < height; y += 3) rect(16 + i * 6, 79 - y, 4, 2, state.ring.playing ? dark : '#687e45');
    }
    rect(12, 88, 144, 1, '#73884d');
    rect(12, 87, Math.max(2, Math.round(Math.min(1, elapsed / tuneDuration) * 144)), 3);
    pixelText(`00:0${Math.floor(elapsed)}`, 12, 96);
    centered(state.ring.playing && currentNote >= 0 ? melody[currentNote][0] : 'MONO', 96);
    pixelText(`00:0${Math.floor(tuneDuration)}`, 137, 96);
    footer(state.ring.playing ? 'ОСТАНОВИТЬ' : 'СЛУШАТЬ');
  }

  function selectMode(mode) {
    if (!['snake','sms','ringtone'].includes(mode)) return;
    if (state.mode === mode) return;
    if (state.snake.status === 'running') { state.snake.status = 'paused'; clearTimeout(state.snake.timer); }
    if (state.mode === 'ringtone') stopRingtone();
    state.mode = mode;
    $$('.mode-card').forEach(button => {
      const selected = button.dataset.mode === mode;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-selected', String(selected));
      button.tabIndex = selected ? 0 : -1;
    });
    $$('.mode-workspace').forEach(panel => { panel.hidden = panel.id !== `panel-${mode}`; });
    if (mode === 'snake') updateSnakeUI();
    if (mode === 'sms') updateSMS();
    if (mode === 'ringtone') updateRingUI();
    announce({snake:'Змейка',sms:'SMS-сообщения. Набор на кнопках: повторное нажатие меняет букву. Решётка меняет язык.',ringtone:'Nokia tune. Визуализатор классического рингтона.'}[mode]);
    render();
  }
  function primaryAction() {
    if (state.mode === 'snake') toggleSnake();
    else if (state.mode === 'sms') sendSMS();
    else toggleRingtone();
  }
  function phoneKey(key) {
    if (state.mode === 'sms') { smsKey(key); beep(640 + (Number(key) || 0) * 35); }
    else if (state.mode === 'snake') {
      const direction = {'2':'up','4':'left','6':'right','8':'down'}[key];
      if (direction) steer(direction);
      else if (key === '5') toggleSnake();
    } else if (key === '5') toggleRingtone();
  }
  function clearAction() {
    if (state.mode === 'sms') deleteSMS();
    else if (state.mode === 'ringtone') stopRingtone();
    else if (state.snake.status === 'running') toggleSnake();
    else resetSnake();
  }
  $$('.mode-card').forEach(button => {
    button.addEventListener('click', () => selectMode(button.dataset.mode));
    button.addEventListener('keydown', event => {
      const tabs = $$('.mode-card'); let index = tabs.indexOf(button);
      if (['ArrowDown','ArrowRight'].includes(event.key)) index = (index + 1) % tabs.length;
      else if (['ArrowUp','ArrowLeft'].includes(event.key)) index = (index + tabs.length - 1) % tabs.length;
      else if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = tabs.length - 1;
      else return;
      event.preventDefault(); event.stopPropagation(); tabs[index].focus(); selectMode(tabs[index].dataset.mode);
    });
  });
  $$('.number-key').forEach(button => button.addEventListener('click', () => phoneKey(button.dataset.key)));
  $$('[data-direction]').forEach(button => button.addEventListener('click', () => {
    if (state.mode === 'snake') steer(button.dataset.direction);
    else if (state.mode === 'ringtone') {
      state.volume = Math.max(0, Math.min(1, state.volume + (button.dataset.direction === 'up' ? .1 : -.1)));
      $('#volume').value = Math.round(state.volume * 100); applyVolume();
    } else {
      const input = $('#sms-text'); const position = button.dataset.direction === 'up' ? 0 : input.value.length;
      input.setSelectionRange(position, position); state.sms.tap = null;
    }
  }));
  $('#select-key').addEventListener('click', primaryAction);
  $('#clear-key').addEventListener('click', clearAction);
  $('#snake-action').addEventListener('click', toggleSnake);
  $('#snake-reset').addEventListener('click', () => { resetSnake(); announce('Новая игра готова.'); });
  $('#sms-text').value = state.sms.text;
  $('#sms-text').addEventListener('input', () => { state.sms.tap = null; state.sms.sentUntil = 0; updateSMS(); });
  $('#sms-text').addEventListener('click', () => { state.sms.tap = null; });
  $('#sms-send').addEventListener('click', sendSMS);
  $('#sms-history').setAttribute('aria-expanded', 'false');
  $('#sms-history').setAttribute('aria-controls', 'history-list');
  $('#sms-history').addEventListener('click', () => {
    $('#history-list').hidden = !$('#history-list').hidden;
    $('#sms-history').setAttribute('aria-expanded', String(!$('#history-list').hidden));
  });
  $('#ringtone-play').addEventListener('click', toggleRingtone);
  $('#volume').addEventListener('input', event => { state.volume = Number(event.target.value) / 100; applyVolume(); });
  $('#loop-button').addEventListener('click', () => { state.ring.loop = !state.ring.loop; $('#loop-button').setAttribute('aria-pressed', String(state.ring.loop)); });
  $('#sound-toggle').addEventListener('click', () => {
    state.sound = !state.sound; applyVolume();
    $('#sound-toggle').setAttribute('aria-pressed', String(state.sound));
    $('#sound-toggle span').textContent = state.sound ? 'Звук включён' : 'Звук выключен';
    if (state.sound) beep();
  });
  $('.brand').addEventListener('click', event => { event.preventDefault(); selectMode('snake'); window.scrollTo({top:0, behavior:'smooth'}); });
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (event.target.closest('input, textarea, [contenteditable="true"]')) return;
    if (event.target.closest('button, a') && ['Enter',' '].includes(event.key)) return;
    const direction = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[event.key];
    if (state.mode === 'snake' && direction) { event.preventDefault(); steer(direction); }
    else if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) primaryAction(); }
    else if (event.key === 'Escape' || event.key === 'Backspace') { event.preventDefault(); clearAction(); }
    else if (/^[0-9*#]$/.test(event.key)) {
      event.preventDefault(); if (event.repeat) return;
      phoneKey(event.key);
      const button = $$('.number-key').find(b => b.dataset.key === event.key);
      if (button) { button.classList.add('pressed'); setTimeout(() => button.classList.remove('pressed'), 120); }
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state.snake.status === 'running') { state.snake.status = 'paused'; clearTimeout(state.snake.timer); if (state.mode === 'snake') { updateSnakeUI(); render(); } }
      stopRingtone();
    }
  });
  window.addEventListener('pagehide', () => {
    clearTimeout(state.snake.timer);
    if (state.snake.status === 'running') {
      state.snake.status = 'paused';
      if (state.mode === 'snake') { updateSnakeUI(); render(); }
    }
    stopRingtone();
  });
  resetSnake(); updateSMS(); renderHistory(); render();
})();
