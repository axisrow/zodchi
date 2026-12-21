(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('lcd');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const BG = '#afbb86';
  const INK = '#2c4026';
  const storage = {
    get(key, fallback) { try { const raw = localStorage.getItem('3310.' + key); return raw === null ? fallback : JSON.parse(raw); } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem('3310.' + key, JSON.stringify(value)); return true; } catch { return false; } }
  };
  let mode = 'snake';
  let toastTimer;
  function toast(message) { $('toast').textContent = message; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2800); }

  const font = {
    'A':'01110/10001/10001/11111/10001/10001/10001','B':'11110/10001/10001/11110/10001/10001/11110','C':'01111/10000/10000/10000/10000/10000/01111','D':'11110/10001/10001/10001/10001/10001/11110','E':'11111/10000/10000/11110/10000/10000/11111','F':'11111/10000/10000/11110/10000/10000/10000','G':'01111/10000/10000/10111/10001/10001/01111','H':'10001/10001/10001/11111/10001/10001/10001','I':'11111/00100/00100/00100/00100/00100/11111','J':'00111/00010/00010/00010/00010/10010/01100','K':'10001/10010/10100/11000/10100/10010/10001','L':'10000/10000/10000/10000/10000/10000/11111','M':'10001/11011/10101/10101/10001/10001/10001','N':'10001/11001/11001/10101/10011/10011/10001','O':'01110/10001/10001/10001/10001/10001/01110','P':'11110/10001/10001/11110/10000/10000/10000','Q':'01110/10001/10001/10001/10101/10010/01101','R':'11110/10001/10001/11110/10100/10010/10001','S':'01111/10000/10000/01110/00001/00001/11110','T':'11111/00100/00100/00100/00100/00100/00100','U':'10001/10001/10001/10001/10001/10001/01110','V':'10001/10001/10001/10001/10001/01010/00100','W':'10001/10001/10001/10101/10101/10101/01010','X':'10001/10001/01010/00100/01010/10001/10001','Y':'10001/10001/01010/00100/00100/00100/00100','Z':'11111/00001/00010/00100/01000/10000/11111',
    '0':'01110/10001/10011/10101/11001/10001/01110','1':'00100/01100/00100/00100/00100/00100/01110','2':'01110/10001/00001/00010/00100/01000/11111','3':'11110/00001/00001/01110/00001/00001/11110','4':'00010/00110/01010/10010/11111/00010/00010','5':'11111/10000/10000/11110/00001/00001/11110','6':'01110/10000/10000/11110/10001/10001/01110','7':'11111/00001/00010/00100/01000/01000/01000','8':'01110/10001/10001/01110/10001/10001/01110','9':'01110/10001/10001/01111/00001/00001/01110',
    ':':'00000/00100/00100/00000/00100/00100/00000','.':'00000/00000/00000/00000/00000/00110/00110',',':'00000/00000/00000/00000/00110/00110/00100','!':'00100/00100/00100/00100/00100/00000/00100','?':'01110/10001/00001/00010/00100/00000/00100','-':'00000/00000/00000/11111/00000/00000/00000','/':'00001/00001/00010/00100/01000/10000/10000','+':'00000/00100/00100/11111/00100/00100/00000','#':'01010/11111/01010/01010/11111/01010/00000','(':'00010/00100/01000/01000/01000/00100/00010',')':'01000/00100/00010/00010/00010/00100/01000',
    'Б':'11111/10000/10000/11110/10001/10001/11110','Г':'11111/10000/10000/10000/10000/10000/10000','Д':'00110/01010/01010/01010/01010/11111/10001','Ж':'10101/10101/01110/00100/01110/10101/10101','З':'11110/00001/00001/01110/00001/00001/11110','И':'10001/10011/10011/10101/11001/11001/10001','Й':'01010/10101/10011/10101/11001/10001/10001','Л':'00111/01001/01001/01001/01001/01001/10001','П':'11111/10001/10001/10001/10001/10001/10001','Ф':'00100/01110/10101/10101/10101/01110/00100','Ц':'10010/10010/10010/10010/10010/11111/00001','Ч':'10001/10001/10001/01111/00001/00001/00001','Ш':'10101/10101/10101/10101/10101/10101/11111','Щ':'10101/10101/10101/10101/10101/11111/00001','Ъ':'11000/01000/01000/01110/01001/01001/01110','Ы':'10001/10001/10001/11101/10101/10101/11101','Ь':'10000/10000/10000/11110/10001/10001/11110','Э':'01110/10001/00001/00111/00001/10001/01110','Ю':'10010/10101/10101/11101/10101/10101/10010','Я':'01111/10001/10001/01111/00101/01001/10001','Ё':'01010/00000/11111/10000/11110/10000/11111'
  };
  Object.entries({'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','У':'Y','Х':'X'}).forEach(([a,b]) => { font[a] = font[b]; });
  Object.keys(font).forEach(key => { font[key] = font[key].split('/'); });
  function pixelText(text, x, y, scale = 1) {
    ctx.fillStyle = INK;
    for (const character of String(text).toUpperCase()) {
      if (character !== ' ') {
        const glyph = font[character] || font['?'];
        glyph.forEach((row, yy) => { for (let xx = 0; xx < row.length; xx++) if (row[xx] === '1') ctx.fillRect(x + xx * scale, y + yy * scale, scale, scale); });
      }
      x += 6 * scale;
    }
  }
  function centered(text, y, scale = 1) { pixelText(text, Math.round((192 - Array.from(text).length * 6 * scale + scale) / 2), y, scale); }
  function drawStatus() {
    ctx.fillStyle = BG; ctx.fillRect(0, 0, 192, 128); ctx.fillStyle = INK;
    for (let i = 0; i < 4; i++) ctx.fillRect(7 + i * 4, 13 - i * 3, 3, 3 + i * 3);
    const now = new Date();
    pixelText(String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0'), 81, 5);
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(167.5, 5.5, 17, 8); ctx.fillRect(185, 8, 2, 4);
    for (let i = 0; i < 3; i++) ctx.fillRect(170 + i * 4, 8, 3, 4);
    ctx.globalAlpha = .4; ctx.fillRect(6, 18, 180, 1); ctx.globalAlpha = 1;
  }
  function softkey(text) { ctx.fillStyle = INK; ctx.globalAlpha = .35; ctx.fillRect(6, 112, 180, 1); ctx.globalAlpha = 1; centered(text, 118); }

  let muted = false;
  let volume = .35;
  let audioContext = null;
  let masterGain = null;
  const voices = new Set();
  function ensureAudio() {
    try {
      if (!audioContext) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return null;
        audioContext = new Audio(); masterGain = audioContext.createGain(); masterGain.connect(audioContext.destination); applyVolume();
      }
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      return audioContext;
    } catch { return null; }
  }
  function applyVolume() { if (masterGain) masterGain.gain.setTargetAtTime(muted ? 0 : volume * .12, audioContext.currentTime, .02); }
  function sound(freq, duration, strength = .6) {
    if (!audioContext || audioContext.state === 'closed') return;
    const t = audioContext.currentTime;
    const osc = audioContext.createOscillator(); const gain = audioContext.createGain();
    osc.type = 'square'; osc.frequency.value = freq; osc.connect(gain); gain.connect(masterGain);
    gain.gain.setValueAtTime(.001, t); gain.gain.linearRampToValueAtTime(strength, t + .008); gain.gain.exponentialRampToValueAtTime(.001, t + Math.max(.02, duration));
    osc.start(t); osc.stop(t + Math.max(.03, duration) + .015); voices.add(osc);
    osc.onended = () => { voices.delete(osc); osc.disconnect(); gain.disconnect(); };
  }
  function stopVoices() { voices.forEach(osc => { try { osc.stop(); } catch {} }); voices.clear(); }
  function toggleSound() {
    muted = !muted; ensureAudio(); applyVolume();
    $('sound-toggle').setAttribute('aria-pressed', String(!muted)); $('sound-label').textContent = muted ? 'Звук выключен' : 'Звук включен'; $('sound-icon').setAttribute('href', muted ? '#i-muted' : '#i-volume');
    updateMusicControls();
  }
  $('sound-toggle').addEventListener('click', toggleSound);

  const COLS = 22, ROWS = 9, CELL = 8;
  const speeds = [270, 180, 110];
  const speedNames = ['Спокойно', 'Обычно', 'Быстро'];
  let speed = 1;
  let gameState = 'ready';
  let score = 0;
  let best = Math.max(0, Math.floor(Number(storage.get('best', 0)) || 0));
  if (!Number.isFinite(best)) best = 0;
  let snake = [], food, direction, nextDirection, turnQueued = false, gameTimer;
  function updateGameUI(message) {
    $('score').textContent = String(score).padStart(3, '0'); $('best').textContent = String(best).padStart(3, '0');
    const labels = {ready:'Начать игру',running:'Пауза',paused:'Продолжить',over:'Еще раз',won:'Сыграть снова'};
    const notes = {ready:'Начните с маленького рекорда.',running:'Еще один пиксель. Еще один поворот.',paused:'Никуда не спешим. Игра на паузе.',over:'Игра окончена. Попробуем еще раз?',won:'Всё поле ваше. Это победа!'};
    $('game-action-text').textContent = labels[gameState]; $('game-action-icon').setAttribute('href', gameState === 'running' ? '#i-pause' : '#i-play');
    $('game-status').textContent = message || notes[gameState];
    if (mode === 'snake') canvas.setAttribute('aria-label', 'Змейка. ' + notes[gameState] + ' Счет: ' + score + '. Рекорд: ' + best + '.');
  }
  function resetGame() {
    clearInterval(gameTimer); gameState = 'ready'; score = 0;
    snake = [{x:13,y:3},{x:12,y:3},{x:11,y:3},{x:10,y:3},{x:10,y:4},{x:10,y:5},{x:9,y:5},{x:8,y:5},{x:7,y:5}];
    food = {x:5,y:2}; direction = {x:1,y:0}; nextDirection = {...direction}; turnQueued = false;
    updateGameUI(); render();
  }
  function pauseGame() { if (gameState !== 'running') return; clearInterval(gameTimer); gameState = 'paused'; updateGameUI(); render(); }
  function gameAction() {
    if (gameState === 'running') { pauseGame(); return; }
    if (gameState === 'over' || gameState === 'won') resetGame();
    ensureAudio(); gameState = 'running'; clearInterval(gameTimer); gameTimer = setInterval(tick, speeds[speed]); updateGameUI(); render();
  }
  function spawnFood() {
    const free = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!snake.some(p => p.x === x && p.y === y)) free.push({x,y});
    food = free[Math.floor(Math.random() * free.length)] || null;
  }
  function tick() {
    if (gameState !== 'running') return;
    direction = {...nextDirection}; turnQueued = false;
    const head = {x:snake[0].x + direction.x, y:snake[0].y + direction.y};
    const eating = food && head.x === food.x && head.y === food.y;
    const body = eating ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || body.some(p => p.x === head.x && p.y === head.y)) {
      clearInterval(gameTimer); gameState = 'over'; sound(135, .23, .3); updateGameUI('Игра окончена. Ваш счет: ' + score + '.'); render(); return;
    }
    snake.unshift(head);
    if (eating) {
      score += 10; sound(880, .07, .3);
      if (score > best) { best = score; storage.set('best', best); }
      spawnFood();
      if (!food) { clearInterval(gameTimer); gameState = 'won'; }
      updateGameUI();
    } else snake.pop();
    render();
  }
  function steer(x, y) {
    if (gameState === 'over' || gameState === 'won') return;
    if (gameState === 'ready') gameAction();
    if (gameState !== 'running' || turnQueued || (x === -direction.x && y === -direction.y)) return;
    nextDirection = {x,y}; turnQueued = true;
  }
  function setSpeed(value) {
    speed = Math.max(0, Math.min(2, value));
    document.querySelectorAll('[data-speed]').forEach(button => { const active = Number(button.dataset.speed) === speed; button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active)); });
    if (gameState === 'running') { clearInterval(gameTimer); gameTimer = setInterval(tick, speeds[speed]); }
    updateGameUI('Скорость: ' + speedNames[speed].toLowerCase() + '.');
  }
  function drawSnake() {
    pixelText('SNAKE', 7, 23); pixelText(String(score).padStart(3, '0'), 163 - Math.max(0, String(score).length - 3) * 6, 23);
    ctx.strokeStyle = INK; ctx.globalAlpha = .55; ctx.strokeRect(6.5, 33.5, 179, 75); ctx.globalAlpha = 1;
    if (food) { const x = 8 + food.x * CELL, y = 35 + food.y * CELL; ctx.fillStyle = INK; ctx.fillRect(x + 2, y + 1, 3, 6); ctx.fillRect(x + 1, y + 2, 5, 4); ctx.fillStyle = BG; ctx.fillRect(x + 3, y + 2, 1, 1); }
    snake.forEach((p, index) => {
      const x = 8 + p.x * CELL, y = 35 + p.y * CELL; ctx.fillStyle = INK; ctx.fillRect(x, y, 7, 7);
      if (index === 0) {
        ctx.fillStyle = BG;
        if (direction.x) { const xx = x + (direction.x > 0 ? 5 : 1); ctx.fillRect(xx, y + 1, 1, 1); ctx.fillRect(xx, y + 5, 1, 1); }
        else { const yy = y + (direction.y > 0 ? 5 : 1); ctx.fillRect(x + 1, yy, 1, 1); ctx.fillRect(x + 5, yy, 1, 1); }
      }
    });
    if (gameState === 'ready') { ctx.fillStyle = BG; ctx.fillRect(63, 94, 68, 11); centered('PRESS 5', 96); }
    if (gameState === 'paused' || gameState === 'over' || gameState === 'won') {
      ctx.fillStyle = BG; ctx.fillRect(35, 54, 122, 34); ctx.strokeStyle = INK; ctx.strokeRect(35.5, 54.5, 121, 33);
      centered(gameState === 'paused' ? 'PAUSED' : gameState === 'won' ? 'YOU WIN!' : 'GAME OVER', 61); centered('SCORE ' + score, 75);
    }
    softkey(gameState === 'running' ? 'PAUSE' : gameState === 'paused' ? 'RESUME' : gameState === 'ready' ? 'PLAY' : 'RETRY');
  }
  $('start-game').addEventListener('click', () => { gameAction(); canvas.focus({preventScroll:true}); });
  $('reset-game').addEventListener('click', resetGame);
  document.querySelectorAll('[data-speed]').forEach(button => button.addEventListener('click', () => setSpeed(Number(button.dataset.speed))));

  const recipient = $('recipient');
  const message = $('message');
  const savedDraft = storage.get('draft', {});
  recipient.value = typeof savedDraft?.recipient === 'string' ? savedDraft.recipient.slice(0,32) : '';
  message.value = typeof savedDraft?.text === 'string' ? savedDraft.text.slice(0,160) : '';
  const storedOutbox = storage.get('outbox', []);
  let outbox = Array.isArray(storedOutbox) ? storedOutbox.filter(item => item && typeof item.to === 'string' && typeof item.text === 'string').slice(0,20) : [];
  let smsTarget = 'message', digitsOnly = false, tap = null, smsSavedUntil = 0, smsScroll = Infinity;
  const keypadLetters = {'1':'. ,!?1','2':'abc2','3':'def3','4':'ghi4','5':'jkl5','6':'mno6','7':'pqrs7','8':'tuv8','9':'wxyz9','0':' 0'};
  function smsLines() {
    const lines = [];
    for (let line of message.value.toUpperCase().split(String.fromCharCode(10))) {
      while (line.length > 29) { let cut = line.lastIndexOf(' ', 29); if (cut < 10) cut = 29; lines.push(line.slice(0,cut)); line = line.slice(cut); if (line.startsWith(' ')) line = line.slice(1); }
      lines.push(line);
    }
    return lines;
  }
  function updateSms(clearStatus = true) {
    $('char-count').textContent = message.value.length + ' / 160';
    storage.set('draft', {recipient:recipient.value, text:message.value});
    if (clearStatus) { $('sms-status').textContent = ''; $('sms-status').className = 'form-status'; smsSavedUntil = 0; smsScroll = Infinity; }
    render();
  }
  function renderOutbox() {
    $('outbox-count').textContent = String(outbox.length).padStart(2,'0'); $('outbox-list').replaceChildren();
    if (!outbox.length) { const li = document.createElement('li'); li.textContent = 'Пока ни одного сообщения.'; $('outbox-list').append(li); return; }
    outbox.forEach(item => { const li = document.createElement('li'); const title = document.createElement('b'); const text = document.createElement('p'); title.textContent = item.to; text.textContent = item.text; li.append(title,text); $('outbox-list').append(li); });
  }
  function eraseCharacter() {
    tap = null;
    if (smsSavedUntil > Date.now()) { smsSavedUntil = 0; render(); return; }
    const target = smsTarget === 'recipient' ? recipient : message;
    target.value = Array.from(target.value).slice(0,-1).join(''); updateSms();
  }
  function typePhone(key) {
    if (key === '*') { eraseCharacter(); return; }
    if (key === '#') { digitsOnly = !digitsOnly; tap = null; toast(digitsOnly ? 'Режим ввода: 123' : 'Режим ввода: abc'); return; }
    if (smsTarget === 'recipient') { if (recipient.value.length < 32) recipient.value += key; updateSms(); return; }
    if (digitsOnly) { if (message.value.length < 160) message.value += key; tap = null; updateSms(); return; }
    const chars = keypadLetters[key]; if (!chars) return;
    const now = Date.now();
    if (tap && tap.key === key && now - tap.time < 900 && message.value.length === tap.length) {
      tap.index = (tap.index + 1) % chars.length; message.value = message.value.slice(0,-1) + chars[tap.index]; tap.time = now;
    } else if (message.value.length < 160) { message.value += chars[0]; tap = {key,index:0,time:now,length:message.value.length}; }
    updateSms();
  }
  recipient.addEventListener('focus', () => { smsTarget = 'recipient'; tap = null; });
  message.addEventListener('focus', () => { smsTarget = 'message'; tap = null; });
  [recipient,message].forEach(input => input.addEventListener('input', () => { tap = null; updateSms(); }));
  $('sms-form').addEventListener('submit', event => {
    event.preventDefault(); tap = null;
    if (!recipient.value.trim() || !message.value.trim()) {
      $('sms-status').className = 'form-status error'; $('sms-status').textContent = !recipient.value.trim() ? 'Укажите имя или номер получателя.' : 'Добавьте текст сообщения.';
      (!recipient.value.trim() ? recipient : message).focus(); return;
    }
    outbox.unshift({to:recipient.value.trim(),text:message.value}); outbox = outbox.slice(0,20);
    const persisted = storage.set('outbox', outbox); renderOutbox(); smsSavedUntil = Date.now() + 2300;
    $('sms-status').className = 'form-status success'; $('sms-status').textContent = persisted ? 'Готово! SMS сохранено в исходящих.' : 'SMS в исходящих до закрытия страницы.';
    ensureAudio(); sound(1046, .08, .3); render(); setTimeout(render, 2350);
  });
  function drawSms() {
    pixelText('MESSAGES', 7, 23); pixelText(String(message.value.length) + '/160', 144 - (String(message.value.length).length - 1) * 6, 23);
    if (smsSavedUntil > Date.now()) {
      ctx.fillStyle = INK; [[79,60],[84,65],[89,60],[94,55],[99,50],[104,45]].forEach(([x,y]) => ctx.fillRect(x,y,5,5)); centered('SAVED', 82); softkey('BACK'); return;
    }
    pixelText((recipient.value ? 'TO: ' + recipient.value : 'NEW MESSAGE').slice(0,29), 7, 38);
    if (!message.value) {
      ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.strokeRect(76, 57, 40, 25); ctx.beginPath(); ctx.moveTo(76,58); ctx.lineTo(96,72); ctx.lineTo(116,58); ctx.stroke(); ctx.lineWidth = 1;
      centered('WRITE A MESSAGE', 96);
    } else {
      const lines = smsLines(); const maxScroll = Math.max(0, lines.length - 4); const start = Math.min(smsScroll, maxScroll);
      lines.slice(start,start+4).forEach((line,i) => pixelText(line, 7, 53 + i * 13));
      if (start > 0) { ctx.fillStyle = INK; ctx.fillRect(184,52,2,3); }
      if (start < maxScroll) { ctx.fillStyle = INK; ctx.fillRect(184,100,2,3); }
    }
    softkey('SAVE');
  }

  const sequence = [[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
  let totalDuration = 0;
  const melody = sequence.map(([midi,beats], index) => { const note = {midi,index,start:totalDuration,duration:beats*230,freq:440*Math.pow(2,(midi-69)/12)}; totalDuration += note.duration; return note; });
  const music = {playing:false,loop:false,elapsed:0,started:0,index:-1,raf:0};
  const bars = Array.from({length:24}, () => { const bar = document.createElement('span'); $('tone-bars').append(bar); return bar; });
  function timeLabel(ms) { const seconds = Math.floor(ms/1000); return Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2,'0'); }
  $('tone-duration').textContent = timeLabel(totalDuration); $('tone-progress').max = totalDuration;
  function currentNote() { return melody.find(note => music.elapsed >= note.start && music.elapsed < note.start + note.duration) || melody[melody.length-1]; }
  function barHeight(i) {
    if (music.elapsed === 0 && !music.playing) return 7 + Math.round((Math.sin(i*.65)+1)*9 + (Math.cos(i*.32)+1)*5);
    const note = currentNote(); const position = (note.midi - 60) / 20 * 23; const phase = Math.max(0, Math.min(1,(music.elapsed-note.start)/note.duration));
    const envelope = .3 + .7 * Math.sin(Math.PI * phase);
    return Math.max(3, Math.round((5 + 38 * Math.exp(-Math.pow(i-position,2)/35) + 10 * Math.abs(Math.sin(i*.85+music.elapsed*.004))) * envelope));
  }
  function updateVisualizer() {
    bars.forEach((bar,i) => { bar.style.height = Math.min(70,barHeight(i)*1.35) + 'px'; });
    $('tone-current').textContent = timeLabel(music.elapsed); $('tone-progress').value = music.elapsed;
  }
  function updateMusicControls() {
    $('music-action-text').textContent = music.playing ? 'Пауза' : music.elapsed >= totalDuration ? 'Еще раз' : music.elapsed > 0 ? 'Продолжить' : 'Слушать';
    $('music-action-icon').setAttribute('href', music.playing ? '#i-pause' : '#i-play'); $('play-tone').setAttribute('aria-pressed', String(music.playing));
    $('tone-bars').parentElement.classList.toggle('is-playing', music.playing);
    $('tone-state').textContent = muted ? 'Визуализация без звука. Звук — сверху.' : music.playing ? 'Играет Nokia Tune. Узнали?' : music.elapsed >= totalDuration ? 'Можно еще раз. Мы никому не скажем.' : music.elapsed > 0 ? 'Мелодия на паузе.' : 'Знакомо, правда?';
  }
  function pauseMusic(reset = false) {
    music.playing = false; cancelAnimationFrame(music.raf); stopVoices();
    if (reset) { music.elapsed = 0; music.index = -1; }
    updateMusicControls(); updateVisualizer(); render();
  }
  function musicFrame(now) {
    if (!music.playing) return;
    music.elapsed = now - music.started;
    if (music.elapsed >= totalDuration) {
      if (music.loop) { music.started = now; music.elapsed = 0; music.index = -1; }
      else { music.elapsed = totalDuration; pauseMusic(); return; }
    }
    const note = currentNote();
    if (music.index !== note.index) { music.index = note.index; sound(note.freq, Math.max(.025,(note.start+note.duration-music.elapsed)/1000*.88)); }
    updateVisualizer(); render(); music.raf = requestAnimationFrame(musicFrame);
  }
  function toggleMusic() {
    if (music.playing) { pauseMusic(); return; }
    const audio = ensureAudio();
    if (music.elapsed >= totalDuration) music.elapsed = 0;
    music.index = -1; music.playing = true; music.started = performance.now() - music.elapsed; updateMusicControls();
    if (!audio) toast('Этот браузер поддерживает только визуализацию, без звука.');
    musicFrame(performance.now());
  }
  function setVolume(value) { volume = Math.max(0,Math.min(100,value))/100; $('volume').value = String(Math.round(volume*100)); $('volume-value').textContent = Math.round(volume*100) + '%'; applyVolume(); }
  function seekMusic(next) {
    stopVoices(); music.elapsed = next ? Math.min(totalDuration, currentNote().start + currentNote().duration) : 0; music.index = -1; music.started = performance.now() - music.elapsed;
    updateMusicControls(); updateVisualizer(); render();
  }
  function toggleLoop() { music.loop = !music.loop; $('loop-tone').classList.toggle('active',music.loop); $('loop-tone').setAttribute('aria-pressed',String(music.loop)); }
  function drawRingtone() {
    pixelText('NOKIA TUNE', 7, 23);
    if (music.playing) { const note = currentNote(); const names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']; const label = names[note.midi%12] + (Math.floor(note.midi/12)-1); pixelText(label, 185-label.length*6, 23); }
    else pixelText('MONO', 162, 23);
    ctx.fillStyle = INK;
    for (let i = 0; i < 24; i++) { const height = Math.min(55,barHeight(i)); for (let y = 0; y < height; y += 4) ctx.fillRect(13+i*7, 96-y, 4, 3); }
    ctx.globalAlpha = .3; ctx.fillRect(8,105,176,2); ctx.globalAlpha = 1; ctx.fillRect(8,105,Math.round(176*music.elapsed/totalDuration),2);
    softkey(music.playing ? 'PAUSE' : 'PLAY');
  }
  $('play-tone').addEventListener('click', toggleMusic); $('loop-tone').addEventListener('click', toggleLoop); $('volume').addEventListener('input', event => setVolume(Number(event.target.value)));

  function render() { drawStatus(); if (mode === 'snake') drawSnake(); else if (mode === 'sms') drawSms(); else drawRingtone(); }
  const tabs = Array.from(document.querySelectorAll('[data-mode]'));
  function selectMode(next) {
    if (mode === next) return;
    pauseGame(); if (music.playing) pauseMusic(); tap = null; mode = next;
    tabs.forEach((tab,index) => { const active = tab.dataset.mode === mode; tab.classList.toggle('active',active); tab.setAttribute('aria-selected',String(active)); tab.tabIndex = active ? 0 : -1; $('panel-'+tab.dataset.mode).hidden = !active; if (active) $('panel-number').textContent = '0'+(index+1)+' / 03'; });
    canvas.setAttribute('aria-label', mode === 'sms' ? 'Пиксельный экран: предпросмотр SMS.' : mode === 'tone' ? 'Пиксельный визуализатор Nokia Tune.' : 'Пиксельный экран: Змейка.');
    if (mode === 'snake') updateGameUI(); render();
  }
  tabs.forEach((tab,index) => {
    tab.addEventListener('click', () => selectMode(tab.dataset.mode));
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index+1)%tabs.length;
      if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index+tabs.length-1)%tabs.length;
      if (event.key === 'Home') next = 0; if (event.key === 'End') next = tabs.length-1;
      if (next !== undefined) { event.preventDefault(); event.stopPropagation(); selectMode(tabs[next].dataset.mode); tabs[next].focus(); }
    });
  });
  function handleDirection(dir) {
    if (mode === 'snake') { const directions = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}; steer(...directions[dir]); }
    else if (mode === 'sms') { const max = Math.max(0,smsLines().length-4); if (!Number.isFinite(smsScroll)) smsScroll = max; smsScroll = Math.max(0,Math.min(max,smsScroll+(dir === 'up' || dir === 'left' ? -1 : 1))); render(); }
    else if (dir === 'up' || dir === 'down') setVolume(Math.round(volume*100)+(dir === 'up' ? 5 : -5));
    else seekMusic(dir === 'right');
  }
  document.querySelectorAll('[data-dir]').forEach(button => button.addEventListener('click', () => handleDirection(button.dataset.dir)));
  function phoneKey(key) {
    ensureAudio(); if (mode !== 'tone') sound(500+(Number(key)||0)*48,.035,.15);
    if (mode === 'sms') { typePhone(key); return; }
    if (mode === 'snake') {
      const keys = {'2':'up','4':'left','6':'right','8':'down'};
      if (keys[key]) handleDirection(keys[key]); else if (key === '5') gameAction(); else if (key === '*') resetGame(); else if (key === '#') setSpeed((speed+1)%3); else if (key === '0') toggleSound(); else toast('2, 4, 6, 8 — движение. 5 — играть / пауза.');
    } else {
      if (key === '5') toggleMusic(); else if (key === '2') setVolume(Math.round(volume*100)+5); else if (key === '8') setVolume(Math.round(volume*100)-5); else if (key === '4') seekMusic(false); else if (key === '6') seekMusic(true); else if (key === '*') pauseMusic(true); else if (key === '#') toggleLoop(); else if (key === '0') toggleSound(); else toast('5 — слушать. 2 и 8 — громкость. # — повтор.');
    }
  }
  document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => phoneKey(button.dataset.key)));
  $('phone-select').addEventListener('click', () => { if (mode === 'snake') gameAction(); else if (mode === 'sms') $('sms-form').requestSubmit(); else toggleMusic(); });
  $('phone-clear').addEventListener('click', () => { if (mode === 'snake') resetGame(); else if (mode === 'sms') eraseCharacter(); else pauseMusic(true); });
  document.addEventListener('keydown', event => {
    if ($('help-dialog').open || event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input,textarea,select,summary')) return;
    if (event.target.closest('button') && (event.key === ' ' || event.key === 'Enter')) return;
    const arrows = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
    if (arrows[event.key]) { event.preventDefault(); handleDirection(arrows[event.key]); }
    else if (event.key === ' ' && mode !== 'sms') { event.preventDefault(); if (!event.repeat) { if (mode === 'snake') gameAction(); else toggleMusic(); } }
    else if ('0123456789*#'.includes(event.key) && event.key.length === 1) { event.preventDefault(); if (!event.repeat) phoneKey(event.key); }
    else if (event.key === 'Escape') { pauseGame(); if (music.playing) pauseMusic(); }
  });
  let pointerStart = null;
  canvas.addEventListener('pointerdown', event => { pointerStart = {x:event.clientX,y:event.clientY}; });
  canvas.addEventListener('pointerup', event => { if (!pointerStart) return; const dx = event.clientX-pointerStart.x, dy = event.clientY-pointerStart.y; pointerStart = null; if (Math.max(Math.abs(dx),Math.abs(dy)) < 12) return; handleDirection(Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up')); });
  canvas.addEventListener('pointercancel', () => { pointerStart = null; });
  const dialog = $('help-dialog');
  $('help-open').addEventListener('click', () => { pauseGame(); if (music.playing) pauseMusic(); dialog.showModal(); });
  ['help-close','help-x'].forEach(id => $(id).addEventListener('click', () => dialog.close()));
  dialog.addEventListener('click', event => { if (event.target === dialog) { const r = dialog.getBoundingClientRect(); if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseGame(); if (music.playing) pauseMusic(); } });
  window.addEventListener('blur', pauseGame);
  renderOutbox(); $('char-count').textContent = message.value.length + ' / 160'; updateVisualizer(); updateMusicControls(); resetGame();
  setInterval(() => { if (!music.playing) render(); }, 15000);
})();
