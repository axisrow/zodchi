(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('lcdCanvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const INK = '#2c3e24';
  const LCD = '#b4c58c';
  const modes = ['snake', 'sms', 'ringtone'];
  const tabs = Array.from(document.querySelectorAll('.mode-tab'));
  const phoneKeys = Array.from(document.querySelectorAll('.phone-key'));
  let currentMode = 'snake';
  let powered = true;
  let soundEnabled = false;
  let toastTimer;
  let bestScore = 0;
  try {
    const saved = Number(localStorage.getItem('nokia3310.best'));
    if (Number.isFinite(saved)) bestScore = Math.max(0, saved);
  } catch (_) {}
  let score = 0;
  let snake = [];
  let direction = {x: 1, y: 0};
  let nextDirection = {x: 1, y: 0};
  let turnQueued = false;
  let food = {x: 19, y: 3};
  let gameState = 'ready';
  let gameTimer;
  let gameDelay = 180;
  const COLS = 25;
  const ROWS = 11;
  const CELL = 6;
  let smsUpper = false;
  let smsScroll = 0;
  let smsSent = null;
  let tap = {key: null, index: 0, time: 0, pos: -1};
  let audioContext = null;
  let masterGain = null;
  let ringVolume = 45;
  let ringPlaying = false;
  let ringStarting = false;
  let ringCompleted = false;
  let ringLoop = false;
  let ringIndex = 0;
  let activeNote = -1;
  let ringStarted = 0;
  let ringTimer;
  let ringFrame;
  let lastVisualFrame = 0;
  const ringVoices = new Set();
  const ringBars = [];
  const MELODY = [
    ['E5',659.25,1],['D5',587.33,1],['F#4',369.99,2],['G#4',415.30,2],
    ['C#5',554.37,1],['B4',493.88,1],['D4',293.66,2],['E4',329.63,2],
    ['B4',493.88,1],['A4',440,1],['C#4',277.18,2],['E4',329.63,2],['A4',440,4]
  ];
  const RING_TOTAL = MELODY.reduce((sum, note) => sum + note[2] * 220, 0);
  const FONT = {
    A:'01110/10001/10001/11111/10001/10001/10001',B:'11110/10001/10001/11110/10001/10001/11110',C:'01111/10000/10000/10000/10000/10000/01111',
    D:'11110/10001/10001/10001/10001/10001/11110',E:'11111/10000/10000/11110/10000/10000/11111',F:'11111/10000/10000/11110/10000/10000/10000',
    G:'01111/10000/10000/10111/10001/10001/01111',H:'10001/10001/10001/11111/10001/10001/10001',I:'11111/00100/00100/00100/00100/00100/11111',
    J:'00111/00010/00010/00010/00010/10010/01100',K:'10001/10010/10100/11000/10100/10010/10001',L:'10000/10000/10000/10000/10000/10000/11111',
    M:'10001/11011/10101/10101/10001/10001/10001',N:'10001/11001/11001/10101/10011/10011/10001',O:'01110/10001/10001/10001/10001/10001/01110',
    P:'11110/10001/10001/11110/10000/10000/10000',Q:'01110/10001/10001/10001/10101/10010/01101',R:'11110/10001/10001/11110/10100/10010/10001',
    S:'01111/10000/10000/01110/00001/00001/11110',T:'11111/00100/00100/00100/00100/00100/00100',U:'10001/10001/10001/10001/10001/10001/01110',
    V:'10001/10001/10001/10001/10001/01010/00100',W:'10001/10001/10001/10101/10101/10101/01010',X:'10001/10001/01010/00100/01010/10001/10001',
    Y:'10001/10001/01010/00100/00100/00100/00100',Z:'11111/00001/00010/00100/01000/10000/11111',
    '0':'01110/10001/10011/10101/11001/10001/01110','1':'00100/01100/00100/00100/00100/00100/01110','2':'01110/10001/00001/00010/00100/01000/11111',
    '3':'11110/00001/00001/01110/00001/00001/11110','4':'00010/00110/01010/10010/11111/00010/00010','5':'11111/10000/10000/11110/00001/00001/11110',
    '6':'01110/10000/10000/11110/10001/10001/01110','7':'11111/00001/00010/00100/01000/01000/01000','8':'01110/10001/10001/01110/10001/10001/01110',
    '9':'01110/10001/10001/01111/00001/00001/01110','?':'01110/10001/00001/00010/00100/00000/00100','!':'00100/00100/00100/00100/00100/00000/00100',
    '.':'00000/00000/00000/00000/00000/00110/00110',',':'00000/00000/00000/00000/00110/00100/01000',':':'00000/00100/00100/00000/00100/00100/00000',
    '-':'00000/00000/00000/11111/00000/00000/00000','/':'00001/00001/00010/00100/01000/10000/10000','+':'00000/00100/00100/11111/00100/00100/00000',
    '#':'01010/11111/01010/01010/11111/01010/00000','(':'00010/00100/01000/01000/01000/00100/00010',')':'01000/00100/00010/00010/00010/00100/01000',
    'Б':'11111/10000/10000/11110/10001/10001/11110','Г':'11111/10000/10000/10000/10000/10000/10000','Д':'00110/01010/01010/01010/11111/10001/10001',
    'Ж':'10101/10101/01110/00100/01110/10101/10101','З':'11110/00001/00001/01110/00001/00001/11110','И':'10001/10011/10101/10101/11001/10001/10001',
    'Й':'01010/00100/10001/10011/10101/11001/10001','Л':'00111/01001/01001/01001/01001/10001/10001','П':'11111/10001/10001/10001/10001/10001/10001',
    'У':'10001/10001/10001/01111/00001/00001/11110','Ф':'00100/01110/10101/10101/01110/00100/00100','Ц':'10010/10010/10010/10010/10010/11111/00001',
    'Ч':'10001/10001/10001/01111/00001/00001/00001','Ш':'10101/10101/10101/10101/10101/10101/11111','Щ':'10101/10101/10101/10101/10101/11111/00001',
    'Ъ':'11000/01000/01000/01110/01001/01001/01110','Ы':'10001/10001/10001/11101/10101/10101/11101','Ь':'10000/10000/10000/11110/10001/10001/11110',
    'Э':'11110/00001/00001/01111/00001/00001/11110','Ю':'10111/10101/10101/11101/10101/10101/10111','Я':'01111/10001/10001/01111/00101/01001/10001'
  };
  const aliases = {'А':'A','В':'B','Е':'E','Ё':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X'};
  Object.keys(aliases).forEach(letter => { FONT[letter] = FONT[aliases[letter]]; });

  function pixelText(value, x, y, scale = 1, align = 'left') {
    const letters = Array.from(String(value).toUpperCase());
    const width = Math.max(0, letters.length * 6 * scale - scale);
    if (align === 'center') x -= Math.floor(width / 2);
    if (align === 'right') x -= width;
    ctx.fillStyle = INK;
    letters.forEach((letter, index) => {
      if (letter === ' ') return;
      const rows = (FONT[letter] || FONT['?']).split('/');
      rows.forEach((row, ry) => {
        Array.from(row).forEach((bit, rx) => {
          if (bit === '1') ctx.fillRect(Math.round(x + index * 6 * scale + rx * scale), y + ry * scale, scale, scale);
        });
      });
    });
  }
  function drawHeader(title) {
    ctx.fillStyle = INK;
    for (let i = 0; i < 4; i++) ctx.fillRect(6 + i * 3, 14 - (i + 1) * 2, 2, (i + 1) * 2);
    pixelText(title, 84, 6, 1, 'center');
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1;
    ctx.strokeRect(145.5, 6.5, 15, 7);
    ctx.fillRect(162, 9, 2, 3);
    for (let i = 0; i < 3; i++) ctx.fillRect(148 + i * 4, 8, 3, 4);
    ctx.fillRect(6, 17, 156, 1);
  }
  function drawSnake() {
    drawHeader('ЗМЕЙКА');
    ctx.strokeStyle = INK;
    ctx.strokeRect(6.5, 20.5, 155, 71);
    ctx.fillStyle = INK;
    ctx.globalAlpha = .12;
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) ctx.fillRect(9 + x * CELL + 5, 23 + y * CELL + 5, 1, 1);
    }
    ctx.globalAlpha = 1;
    snake.forEach(segment => ctx.fillRect(9 + segment.x * CELL, 23 + segment.y * CELL, 5, 5));
    const head = snake[0];
    if (head) {
      const x = 9 + head.x * CELL;
      const y = 23 + head.y * CELL;
      ctx.fillStyle = LCD;
      if (direction.x) {
        ctx.fillRect(x + (direction.x > 0 ? 3 : 1), y + 1, 1, 1);
        ctx.fillRect(x + (direction.x > 0 ? 3 : 1), y + 3, 1, 1);
      } else {
        ctx.fillRect(x + 1, y + (direction.y > 0 ? 3 : 1), 1, 1);
        ctx.fillRect(x + 3, y + (direction.y > 0 ? 3 : 1), 1, 1);
      }
    }
    if (food) {
      const x = 9 + food.x * CELL;
      const y = 23 + food.y * CELL;
      ctx.fillStyle = INK;
      ctx.fillRect(x + 1, y + 2, 4, 3);
      ctx.fillRect(x + 2, y + 1, 3, 1);
      ctx.fillRect(x + 3, y, 1, 2);
      ctx.fillStyle = LCD;
      ctx.fillRect(x + 2, y + 3, 1, 1);
    }
    pixelText(String(score).padStart(4, '0'), 7, 95);
    const captions = {ready:'СТАРТ',running:'ПАУЗА',paused:'ДАЛЬШЕ',over:'ЕЩЁ РАЗ',won:'ЕЩЁ РАЗ'};
    pixelText(captions[gameState], 105, 95, 1, 'center');
    if (gameState === 'paused') drawGameOverlay('ПАУЗА', '5 - ПРОДОЛЖИТЬ');
    if (gameState === 'over') drawGameOverlay('КОНЕЦ ИГРЫ', 'СЧЁТ: ' + score);
    if (gameState === 'won') drawGameOverlay('ВЫ ПОБЕДИЛИ!', 'СЧЁТ: ' + score);
  }
  function drawGameOverlay(title, subtitle) {
    ctx.fillStyle = LCD;
    ctx.fillRect(20, 39, 128, 33);
    ctx.strokeStyle = INK;
    ctx.strokeRect(21.5, 40.5, 125, 30);
    pixelText(title, 84, 46, 1, 'center');
    pixelText(subtitle, 84, 59, 1, 'center');
  }
  function wrapText(text, width = 25) {
    const lines = [];
    text.replace(/\r/g, '').split('\n').forEach(paragraph => {
      let rest = paragraph;
      while (rest.length > width) {
        const space = rest.lastIndexOf(' ', width);
        const cut = space > 0 ? space : width;
        lines.push(rest.slice(0, cut));
        rest = rest.slice(cut + (space > 0 ? 1 : 0));
      }
      lines.push(rest);
    });
    return lines;
  }
  function drawEnvelope(x, y) {
    ctx.strokeStyle = INK;
    ctx.strokeRect(x + .5, y + .5, 30, 20);
    ctx.fillStyle = INK;
    for (let i = 0; i < 15; i++) {
      ctx.fillRect(x + i + 1, y + Math.floor(i / 2) + 2, 1, 1);
      ctx.fillRect(x + 29 - i, y + Math.floor(i / 2) + 2, 1, 1);
    }
  }
  function drawSMS() {
    drawHeader('СООБЩЕНИЯ');
    const text = $('smsText').value;
    const recipient = $('recipient').value.trim();
    if (smsSent && !text) {
      drawEnvelope(69, 30);
      pixelText('В ИСХОДЯЩИХ', 84, 61, 1, 'center');
      pixelText(smsSent.to.slice(0, 24), 84, 75, 1, 'center');
      pixelText('НОВОЕ', 84, 95, 1, 'center');
      return;
    }
    if (!text) {
      drawEnvelope(69, 34);
      pixelText('НАПИШИ ПРИВЕТ', 84, 68, 1, 'center');
    } else {
      pixelText('КОМУ: ' + (recipient || '...').slice(0, 18), 8, 24);
      const lines = wrapText(text);
      smsScroll = Math.max(0, Math.min(smsScroll, lines.length - 5));
      lines.slice(smsScroll, smsScroll + 5).forEach((line, index) => pixelText(line, 8, 37 + index * 10));
      if (smsScroll > 0) pixelText('+', 157, 36);
      if (smsScroll + 5 < lines.length) pixelText('+', 157, 78);
    }
    pixelText('ГОТОВО', 9, 95);
    pixelText(text.length + '/160', 160, 95, 1, 'right');
  }
  function drawRingtone() {
    drawHeader('МЕЛОДИИ');
    pixelText('NOKIA TUNE', 84, 27, 1, 'center');
    const time = performance.now() / 130;
    ctx.fillStyle = INK;
    for (let i = 0; i < 18; i++) {
      const envelope = 1 - Math.abs(i - 8.5) / 11;
      const wave = ringPlaying ? Math.abs(Math.sin(time + i * .72)) : Math.abs(Math.sin(i * .83));
      const height = 4 + Math.round((ringPlaying ? 34 : 24) * envelope * wave / 2) * 2;
      ctx.fillRect(14 + i * 8, 83 - height, 5, height);
    }
    pixelText(ringPlaying ? 'СТОП' : 'ИГРАТЬ', 84, 95, 1, 'center');
  }
  function renderScreen() {
    ctx.globalAlpha = 1;
    ctx.fillStyle = powered ? LCD : '#98a87d';
    ctx.fillRect(0, 0, 168, 104);
    if (!powered) return;
    if (currentMode === 'snake') drawSnake();
    if (currentMode === 'sms') drawSMS();
    if (currentMode === 'ringtone') drawRingtone();
  }
  function notify(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').classList.add('is-visible');
    toastTimer = setTimeout(() => $('toast').classList.remove('is-visible'), 2800);
  }
  function updateGameUI() {
    $('score').textContent = String(score).padStart(3, '0');
    $('bestScore').textContent = String(bestScore).padStart(3, '0');
    const states = {
      ready:['ГОТОВЫ?', 'Начать игру', '#i-play'],
      running:['В ИГРЕ', 'Пауза', '#i-pause'],
      paused:['ПАУЗА', 'Продолжить', '#i-play'],
      over:['ЕЩЁ РАЗ?', 'Сыграть ещё', '#i-play'],
      won:['ПОБЕДА!', 'Сыграть ещё', '#i-play']
    };
    const state = states[gameState];
    $('gameBadge').textContent = state[0];
    $('gameBadge').classList.toggle('is-running', gameState === 'running');
    $('gameBadge').classList.toggle('is-over', gameState === 'over');
    $('gameButtonLabel').textContent = state[1];
    $('gameIcon').setAttribute('href', state[2]);
  }
  function resetGame() {
    clearInterval(gameTimer);
    score = 0;
    snake = [{x:12,y:4},{x:11,y:4},{x:10,y:4},{x:9,y:4},{x:8,y:4},{x:8,y:5},{x:8,y:6},{x:7,y:6},{x:6,y:6},{x:5,y:6},{x:5,y:7},{x:5,y:8}];
    direction = {x:1,y:0};
    nextDirection = {x:1,y:0};
    turnQueued = false;
    food = {x:19,y:3};
    gameState = 'ready';
    updateGameUI();
    renderScreen();
  }
  function runGameTimer() {
    clearInterval(gameTimer);
    if (gameState === 'running') gameTimer = setInterval(stepGame, gameDelay);
  }
  function resumeGame() {
    ensurePower();
    if (gameState === 'over' || gameState === 'won') resetGame();
    gameState = 'running';
    runGameTimer();
    updateGameUI();
    renderScreen();
  }
  function pauseGame() {
    if (gameState !== 'running') return;
    clearInterval(gameTimer);
    gameState = 'paused';
    updateGameUI();
    renderScreen();
  }
  function toggleGame() {
    ensurePower();
    if (gameState === 'running') pauseGame();
    else resumeGame();
  }
  function turnSnake(x, y) {
    if (!powered) return;
    if (gameState !== 'running') resumeGame();
    if (turnQueued || (x === -direction.x && y === -direction.y)) return;
    nextDirection = {x,y};
    turnQueued = true;
  }
  function finishGame(won = false) {
    clearInterval(gameTimer);
    gameState = won ? 'won' : 'over';
    updateGameUI();
    renderScreen();
    tone(won ? 1046.5 : 196, .2, .12);
    notify(won ? 'Все пиксели пойманы. Вот это рекорд!' : 'Конец игры. Ещё одну партию?');
  }
  function stepGame() {
    direction = {...nextDirection};
    turnQueued = false;
    const head = {x:snake[0].x + direction.x, y:snake[0].y + direction.y};
    const eating = food && head.x === food.x && head.y === food.y;
    const body = eating ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || body.some(p => p.x === head.x && p.y === head.y)) {
      finishGame();
      return;
    }
    snake.unshift(head);
    if (eating) {
      score += 10;
      if (score > bestScore) {
        bestScore = score;
        try { localStorage.setItem('nokia3310.best', String(bestScore)); } catch (_) {}
      }
      tone(880, .055, .1);
      const free = [];
      for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
          if (!snake.some(p => p.x === x && p.y === y)) free.push({x,y});
        }
      }
      if (!free.length) {
        food = null;
        finishGame(true);
        return;
      }
      food = free[Math.floor(Math.random() * free.length)];
      updateGameUI();
    } else snake.pop();
    renderScreen();
  }
  function updateSMS() {
    $('charCount').textContent = $('smsText').value.length;
    $('inputCase').textContent = (smsUpper ? 'ABC' : 'abc') + ' · мульти-тап';
    renderScreen();
  }
  function editSMS() {
    smsSent = null;
    $('sentReceipt').hidden = true;
    tap.key = null;
    smsScroll = Math.max(0, wrapText($('smsText').value).length - 5);
    updateSMS();
  }
  function newSMS() {
    smsSent = null;
    smsScroll = 0;
    tap.key = null;
    $('sentReceipt').hidden = true;
    $('smsText').value = '';
    updateSMS();
    $('smsText').focus();
  }
  function sendSMS() {
    ensurePower();
    const to = $('recipient').value.trim();
    const text = $('smsText').value.trim();
    if (!to) { notify('Кому передать привет? Укажите имя или номер.'); $('recipient').focus(); return; }
    if (!text) { notify('Добавьте пару слов в сообщение.'); $('smsText').focus(); return; }
    smsSent = {to, text};
    $('sentRecipient').textContent = to;
    $('sentReceipt').hidden = false;
    $('smsText').value = '';
    smsScroll = 0;
    tap.key = null;
    updateSMS();
    tone(880, .08, .1);
    setTimeout(() => tone(1174.66, .08, .1), 100);
    notify('Сообщение сохранено в локальных исходящих.');
  }
  function typeSMS(key) {
    if (key === '#') { smsUpper = !smsUpper; tap.key = null; updateSMS(); return; }
    const map = {'1':'. ,!?1','2':'abc2','3':'def3','4':'ghi4','5':'jkl5','6':'mno6','7':'pqrs7','8':'tuv8','9':'wxyz9','0':' ','*':'.,!?'};
    if (!map[key]) return;
    const characters = smsUpper ? map[key].toUpperCase() : map[key];
    const area = $('smsText');
    const now = performance.now();
    let start = area.selectionStart;
    let end = area.selectionEnd;
    const repeat = key !== '0' && tap.key === key && now - tap.time < 850 && start === end && start === tap.pos + 1;
    const index = repeat ? (tap.index + 1) % characters.length : 0;
    if (repeat) { start = tap.pos; end = start + 1; }
    if (area.value.length - (end - start) + 1 > 160) { notify('Все 160 символов заняты.'); return; }
    area.value = area.value.slice(0, start) + characters[index] + area.value.slice(end);
    area.setSelectionRange(start + 1, start + 1);
    tap = {key,index,time:now,pos:start};
    smsSent = null;
    $('sentReceipt').hidden = true;
    smsScroll = Math.max(0, wrapText(area.value).length - 5);
    updateSMS();
  }
  function deleteSMS() {
    const area = $('smsText');
    if (smsSent && !area.value) { newSMS(); return; }
    let start = area.selectionStart;
    const end = area.selectionEnd;
    if (start === end && start > 0) start--;
    area.value = area.value.slice(0, start) + area.value.slice(end);
    area.setSelectionRange(start, start);
    editSMS();
  }
  function getAudio() {
    if (!audioContext) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) throw new Error('Audio unavailable');
      audioContext = new Audio();
      masterGain = audioContext.createGain();
      masterGain.connect(audioContext.destination);
    }
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    syncGain();
    return audioContext;
  }
  function syncGain() {
    if (masterGain && audioContext) masterGain.gain.setTargetAtTime(soundEnabled ? ringVolume / 100 * .18 : 0, audioContext.currentTime, .015);
  }
  function setSound(enabled) {
    soundEnabled = enabled;
    $('soundButton').setAttribute('aria-pressed', String(enabled));
    $('soundButton').setAttribute('aria-label', enabled ? 'Выключить звук' : 'Включить звук');
    $('soundLabel').textContent = enabled ? 'Звук вкл.' : 'Звук выкл.';
    $('soundIcon').setAttribute('href', enabled ? '#i-volume' : '#i-volume-off');
    syncGain();
  }
  function tone(frequency, duration = .04, amplitude = .1, isRing = false) {
    if (!soundEnabled || !powered) return;
    try {
      const audio = getAudio();
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const time = audio.currentTime;
      oscillator.type = isRing ? 'square' : 'sine';
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(.0001, time);
      gain.gain.linearRampToValueAtTime(amplitude, time + .008);
      gain.gain.setValueAtTime(amplitude, time + Math.max(.009, duration - .018));
      gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
      oscillator.connect(gain);
      gain.connect(masterGain);
      if (isRing) ringVoices.add(oscillator);
      oscillator.onended = () => { ringVoices.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
      oscillator.start(time);
      oscillator.stop(time + duration + .01);
    } catch (_) {}
  }
  function formatTime(ms) { return '00:' + String(Math.floor(ms / 1000)).padStart(2, '0'); }
  function idleBarHeight(index) {
    return 7 + Math.round(30 * (1 - Math.abs(index - 17.5) / 21) * Math.abs(Math.sin(index * .79)));
  }
  function updateRingUI() {
    $('ringButtonLabel').textContent = ringPlaying ? 'Остановить' : ringCompleted ? 'Послушать ещё' : 'Включить мелодию';
    $('ringButtonIcon').setAttribute('href', ringPlaying ? '#i-stop' : '#i-play');
    $('visualizer').classList.toggle('is-playing', ringPlaying);
    $('loopButton').classList.toggle('is-active', ringLoop);
    $('loopButton').setAttribute('aria-pressed', String(ringLoop));
    $('noteBadge').textContent = activeNote >= 0 ? MELODY[activeNote][0] : '♪';
  }
  function playNextNote() {
    if (!ringPlaying) return;
    if (ringIndex >= MELODY.length) {
      if (ringLoop) { ringIndex = 0; ringStarted = performance.now(); }
      else { stopRingtone(true); return; }
    }
    activeNote = ringIndex;
    const note = MELODY[ringIndex++];
    tone(note[1], note[2] * .22 * .88, .25, true);
    $('noteBadge').textContent = note[0];
    ringTimer = setTimeout(playNextNote, note[2] * 220);
  }
  function animateRingtone(now) {
    if (!ringPlaying) return;
    if (now - lastVisualFrame > 40) {
      lastVisualFrame = now;
      const elapsed = Math.min(RING_TOTAL, now - ringStarted);
      $('ringProgress').value = elapsed / RING_TOTAL;
      $('ringTime').textContent = formatTime(elapsed);
      ringBars.forEach((bar, index) => {
        const envelope = 1 - Math.abs(index - 17.5) / 23;
        const height = 7 + Math.round(56 * envelope * Math.abs(Math.sin(now / 170 + index * .58 + activeNote * .4)));
        bar.style.height = height + 'px';
      });
      if (currentMode === 'ringtone') renderScreen();
    }
    ringFrame = requestAnimationFrame(animateRingtone);
  }
  async function toggleRingtone() {
    if (ringPlaying) { stopRingtone(); return; }
    if (ringStarting) return;
    ensurePower();
    ringStarting = true;
    try {
      const audio = getAudio();
      await audio.resume();
      if (!powered || currentMode !== 'ringtone' || document.hidden) return;
      setSound(true);
      ringPlaying = true;
      ringCompleted = false;
      ringIndex = 0;
      ringStarted = performance.now();
      lastVisualFrame = 0;
      playNextNote();
      updateRingUI();
      ringFrame = requestAnimationFrame(animateRingtone);
    } catch (_) { notify('Этот браузер не смог включить звук. Попробуйте другой браузер.'); }
    finally { ringStarting = false; }
  }
  function stopRingtone(completed = false) {
    ringPlaying = false;
    ringCompleted = completed;
    clearTimeout(ringTimer);
    cancelAnimationFrame(ringFrame);
    ringVoices.forEach(voice => { try { voice.stop(); } catch (_) {} });
    ringVoices.clear();
    activeNote = -1;
    $('ringProgress').value = completed ? 1 : 0;
    $('ringTime').textContent = completed ? formatTime(Math.ceil(RING_TOTAL / 1000) * 1000) : '00:00';
    ringBars.forEach((bar, index) => { bar.style.height = idleBarHeight(index) + 'px'; });
    updateRingUI();
    renderScreen();
  }
  function changeVolume(value) {
    ringVolume = Math.max(0, Math.min(100, Number(value)));
    $('volume').value = ringVolume;
    $('volume').style.setProperty('--volume', ringVolume + '%');
    $('volumeValue').textContent = ringVolume + '%';
    syncGain();
  }
  function setMode(mode) {
    if (!modes.includes(mode)) return;
    if (currentMode === 'snake' && mode !== 'snake') pauseGame();
    if (currentMode === 'ringtone' && mode !== 'ringtone') stopRingtone();
    currentMode = mode;
    tap.key = null;
    tabs.forEach(tab => {
      const selected = tab.dataset.mode === mode;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    modes.forEach(name => { $('pane-' + name).hidden = name !== mode; });
    const names = {snake:'Змейка',sms:'Составление SMS',ringtone:'Визуализатор рингтона'};
    canvas.setAttribute('aria-label', 'Пиксельный экран Nokia 3310: ' + names[mode]);
    $('selectKey').setAttribute('aria-label', mode === 'snake' ? 'Старт или пауза игры' : mode === 'sms' ? 'Сохранить сообщение в исходящих' : 'Включить или остановить рингтон');
    renderScreen();
  }
  function togglePower() {
    powered = !powered;
    $('phone').classList.toggle('is-off', !powered);
    $('powerButton').setAttribute('aria-pressed', String(powered));
    $('powerButton').setAttribute('aria-label', powered ? 'Выключить телефон' : 'Включить телефон');
    $('connectionLabel').textContent = powered ? 'В сети' : 'Не в сети';
    $('connectionDot').classList.toggle('is-off', !powered);
    if (!powered) { pauseGame(); stopRingtone(); }
    renderScreen();
    notify(powered ? 'Снова на связи.' : 'Телефон выключен. Нажмите кнопку питания.');
  }
  function ensurePower() { if (!powered) togglePower(); }
  function selectAction() {
    if (!powered) { togglePower(); return; }
    tone(1046.5, .025, .06);
    if (currentMode === 'snake') toggleGame();
    if (currentMode === 'sms') {
      if (smsSent && !$('smsText').value) newSMS();
      else sendSMS();
    }
    if (currentMode === 'ringtone') toggleRingtone();
  }
  function clearAction() {
    if (!powered) return;
    tone(784, .025, .06);
    if (currentMode === 'sms') deleteSMS();
    if (currentMode === 'ringtone') stopRingtone();
    if (currentMode === 'snake') {
      if (gameState === 'running') pauseGame();
      else resetGame();
    }
  }
  function rockerAction(up) {
    if (!powered) return;
    tone(1046.5, .025, .06);
    if (currentMode === 'snake') turnSnake(0, up ? -1 : 1);
    if (currentMode === 'sms') {
      smsScroll = Math.max(0, Math.min(Math.max(0, wrapText($('smsText').value).length - 5), smsScroll + (up ? -1 : 1)));
      renderScreen();
    }
    if (currentMode === 'ringtone') changeVolume(ringVolume + (up ? 10 : -10));
  }
  function phoneKey(key) {
    if (!powered) { notify('Сначала включите телефон кнопкой сверху.'); return; }
    tone(1046.5 + Number(key || 0) * 24 || 1046.5, .025, .06);
    if (currentMode === 'sms') { typeSMS(key); return; }
    if (key === '*' || key === '#') {
      const next = (modes.indexOf(currentMode) + (key === '#' ? 1 : 2)) % modes.length;
      setMode(modes[next]);
      return;
    }
    if (currentMode === 'snake') {
      const directions = {'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]};
      if (directions[key]) turnSnake(...directions[key]);
      if (key === '5') toggleGame();
    } else if (currentMode === 'ringtone') {
      if (key === '5') toggleRingtone();
      if (key === '2') changeVolume(ringVolume + 10);
      if (key === '8') changeVolume(ringVolume - 10);
    }
  }
  function flashKey(key) {
    const button = phoneKeys.find(item => item.dataset.key === key);
    if (!button) return;
    button.classList.add('pressed');
    setTimeout(() => button.classList.remove('pressed'), 120);
  }

  for (let i = 0; i < 36; i++) {
    const bar = document.createElement('span');
    bar.style.height = idleBarHeight(i) + 'px';
    $('ringBars').appendChild(bar);
    ringBars.push(bar);
  }
  tabs.forEach(tab => tab.addEventListener('click', () => setMode(tab.dataset.mode)));
  document.querySelector('.mode-tabs').addEventListener('keydown', event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    let index = modes.indexOf(currentMode);
    if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = 2;
    else index = (index + (event.key === 'ArrowRight' ? 1 : 2)) % 3;
    setMode(modes[index]);
    tabs[index].focus();
  });
  phoneKeys.forEach(button => button.addEventListener('click', () => phoneKey(button.dataset.key)));
  $('selectKey').addEventListener('click', selectAction);
  $('clearKey').addEventListener('click', clearAction);
  $('upKey').addEventListener('click', () => rockerAction(true));
  $('downKey').addEventListener('click', () => rockerAction(false));
  $('powerButton').addEventListener('click', togglePower);
  $('gameButton').addEventListener('click', toggleGame);
  $('resetButton').addEventListener('click', () => { ensurePower(); resetGame(); resumeGame(); });
  $('speedSelect').addEventListener('change', event => { gameDelay = Number(event.target.value); runGameTimer(); });
  $('smsText').addEventListener('input', editSMS);
  $('recipient').addEventListener('input', () => { smsSent = null; $('sentReceipt').hidden = true; renderScreen(); });
  $('sendButton').addEventListener('click', sendSMS);
  $('newMessage').addEventListener('click', newSMS);
  $('ringButton').addEventListener('click', toggleRingtone);
  $('loopButton').addEventListener('click', () => { ringLoop = !ringLoop; updateRingUI(); notify(ringLoop ? 'Мелодия будет повторяться.' : 'Повтор выключен.'); });
  $('volume').addEventListener('input', event => changeVolume(event.target.value));
  $('soundButton').addEventListener('click', () => {
    if (!soundEnabled) {
      try { getAudio(); } catch (_) { notify('Звук недоступен в этом браузере.'); return; }
      setSound(true);
      tone(1046.5, .06, .08);
    } else setSound(false);
  });
  document.querySelectorAll('.color-option').forEach(button => button.addEventListener('click', () => {
    $('phone').dataset.color = button.dataset.color;
    document.querySelectorAll('.color-option').forEach(option => {
      const selected = option === button;
      option.classList.toggle('is-active', selected);
      option.setAttribute('aria-pressed', String(selected));
    });
  }));
  const dialog = $('helpDialog');
  $('helpButton').addEventListener('click', () => { pauseGame(); if (ringPlaying) stopRingtone(); dialog.showModal(); });
  $('helpCloseIcon').addEventListener('click', () => dialog.close());
  $('helpCloseButton').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  document.addEventListener('keydown', event => {
    if (dialog.open || event.ctrlKey || event.metaKey || event.altKey) return;
    if (['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName) || event.target.isContentEditable) return;
    if (event.repeat && [' ','Enter','5'].includes(event.key)) return;
    const directions = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if (currentMode === 'snake' && directions[event.key]) {
      event.preventDefault();
      turnSnake(...directions[event.key]);
      const key = {ArrowUp:'2',ArrowDown:'8',ArrowLeft:'4',ArrowRight:'6'}[event.key];
      flashKey(key);
    } else if (currentMode !== 'snake' && ['ArrowUp','ArrowDown'].includes(event.key)) {
      event.preventDefault();
      rockerAction(event.key === 'ArrowUp');
    } else if ([' ','Enter'].includes(event.key) && event.target.tagName !== 'BUTTON') {
      event.preventDefault();
      selectAction();
    } else if (event.key.length === 1 && '0123456789*#'.includes(event.key)) {
      event.preventDefault();
      flashKey(event.key);
      phoneKey(event.key);
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      clearAction();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { pauseGame(); if (ringPlaying) stopRingtone(); }
  });
  $('ringDuration').textContent = formatTime(Math.ceil(RING_TOTAL / 1000) * 1000);
  setSound(false);
  updateRingUI();
  resetGame();
  updateSMS();
})();
