(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const canvas = $('screen');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const BG = '#aabb7e', INK = '#2c4029', FAINT = '#97ac70';
  const modes = ['snake', 'sms', 'ringtone'];
  const modeButtons = [...document.querySelectorAll('.mode-button')];
  const keys = [...document.querySelectorAll('.key')];
  let mode = 'snake', powered = true, muted = true, volume = 0.35;
  let best = 0;
  try { const n = Number(localStorage.getItem('nokia3310.best')); if (Number.isFinite(n) && n >= 0 && n < 1000000) best = Math.floor(n); } catch (_) {}
  const pad = n => String(n).padStart(3, '0');
  let toastTimer;
  function notify(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    $('toast').classList.add('show');
    toastTimer = setTimeout(() => { $('toast').classList.remove('show'); }, 3300);
  }

  const fontData = {
    ' ':'00000/00000/00000/00000/00000/00000/00000',
    '0':'01110/10001/10011/10101/11001/10001/01110','1':'00100/01100/00100/00100/00100/00100/01110','2':'01110/10001/00001/00010/00100/01000/11111','3':'11110/00001/00001/01110/00001/00001/11110','4':'00010/00110/01010/10010/11111/00010/00010','5':'11111/10000/10000/11110/00001/00001/11110','6':'01110/10000/10000/11110/10001/10001/01110','7':'11111/00001/00010/00100/01000/01000/01000','8':'01110/10001/10001/01110/10001/10001/01110','9':'01110/10001/10001/01111/00001/00001/01110',
    'A':'01110/10001/10001/11111/10001/10001/10001','B':'11110/10001/10001/11110/10001/10001/11110','C':'01111/10000/10000/10000/10000/10000/01111','D':'11110/10001/10001/10001/10001/10001/11110','E':'11111/10000/10000/11110/10000/10000/11111','F':'11111/10000/10000/11110/10000/10000/10000','G':'01110/10001/10000/10111/10001/10001/01110','H':'10001/10001/10001/11111/10001/10001/10001','I':'01110/00100/00100/00100/00100/00100/01110','J':'00111/00010/00010/00010/10010/10010/01100','K':'10001/10010/10100/11000/10100/10010/10001','L':'10000/10000/10000/10000/10000/10000/11111','M':'10001/11011/10101/10101/10001/10001/10001','N':'10001/11001/11001/10101/10011/10011/10001','O':'01110/10001/10001/10001/10001/10001/01110','P':'11110/10001/10001/11110/10000/10000/10000','Q':'01110/10001/10001/10001/10101/10010/01101','R':'11110/10001/10001/11110/10100/10010/10001','S':'01111/10000/10000/01110/00001/00001/11110','T':'11111/00100/00100/00100/00100/00100/00100','U':'10001/10001/10001/10001/10001/10001/01110','V':'10001/10001/10001/10001/10001/01010/00100','W':'10001/10001/10001/10101/10101/10101/01010','X':'10001/10001/01010/00100/01010/10001/10001','Y':'10001/10001/01010/00100/00100/00100/00100','Z':'11111/00001/00010/00100/01000/10000/11111',
    'Б':'11111/10000/10000/11110/10001/10001/11110','Г':'11111/10000/10000/10000/10000/10000/10000','Д':'00110/01010/01010/01010/01010/11111/10001','Ё':'01010/00000/11111/10000/11110/10000/11111','Ж':'10101/10101/01110/00100/01110/10101/10101','З':'01110/10001/00001/00110/00001/10001/01110','И':'10001/10001/10011/10101/11001/10001/10001','Й':'01010/00100/10001/10011/10101/11001/10001','Л':'00111/01001/01001/01001/01001/01001/10001','П':'11111/10001/10001/10001/10001/10001/10001','У':'10001/10001/10001/01111/00001/10001/01110','Ф':'00100/01110/10101/10101/10101/01110/00100','Ц':'10010/10010/10010/10010/10010/11111/00001','Ч':'10001/10001/10001/01111/00001/00001/00001','Ш':'10101/10101/10101/10101/10101/10101/11111','Щ':'10101/10101/10101/10101/10101/11111/00001','Ъ':'11000/01000/01000/01110/01001/01001/01110','Ы':'10001/10001/10001/11101/10101/10101/11101','Ь':'10000/10000/10000/11110/10001/10001/11110','Э':'01110/10001/00001/00111/00001/10001/01110','Ю':'10010/10101/10101/11101/10101/10101/10010','Я':'01111/10001/10001/01111/00101/01001/10001',
    '.':'00000/00000/00000/00000/00000/00110/00110',',':'00000/00000/00000/00000/00110/00100/01000',':':'00000/00110/00110/00000/00110/00110/00000','!':'00100/00100/00100/00100/00100/00000/00100','?':'01110/10001/00001/00010/00100/00000/00100','-':'00000/00000/00000/11111/00000/00000/00000','/':'00001/00001/00010/00100/01000/10000/10000','+':'00000/00100/00100/11111/00100/00100/00000','#':'01010/11111/01010/01010/11111/01010/00000','(':'00010/00100/01000/01000/01000/00100/00010',')':'01000/00100/00010/00010/00010/00100/01000','>':'10000/01000/00100/00010/00100/01000/10000'
  };
  const aliases = {'А':'A','В':'B','С':'C','Е':'E','Н':'H','К':'K','М':'M','О':'O','Р':'P','Т':'T','Х':'X'};
  Object.entries(aliases).forEach(([a,b]) => { fontData[a] = fontData[b]; });
  const font = Object.fromEntries(Object.entries(fontData).map(([key, rows]) => [key, rows.split('/')]));
  function pixelText(value, x, y, color = INK, scale = 1) {
    ctx.fillStyle = color;
    for (const char of String(value).toUpperCase()) {
      const rows = font[char] || font['?'];
      rows.forEach((row, ry) => { for (let rx = 0; rx < 5; rx++) if (row[rx] === '1') ctx.fillRect(Math.round(x) + rx * scale, y + ry * scale, scale, scale); });
      x += 6 * scale;
    }
  }
  function centered(text, y, color = INK) { pixelText(text, Math.floor((140 - (Array.from(text).length * 6 - 1)) / 2), y, color); }
  function rect(x,y,w,h,color = INK) { ctx.fillStyle = color; ctx.fillRect(x,y,w,h); }
  function dottedLine(y) { for (let x = 4; x < 137; x += 2) rect(x,y,1,1,FAINT); }
  function screenHeader(title) {
    for (let i = 0; i < 4; i++) rect(4 + i * 3, 12 - (i + 1) * 2, 2, (i + 1) * 2);
    centered(title, 4);
    rect(121,4,14,1); rect(121,11,14,1); rect(121,4,1,8); rect(134,4,1,8); rect(135,6,2,4); rect(123,6,9,4);
    dottedLine(15);
  }
  function softLabel(label) { dottedLine(87); centered(label,90); }

  let audioContext, masterGain, analyser, spectrum;
  const voices = new Set();
  function ensureAudio() {
    try {
      if (!audioContext) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return false;
        audioContext = new Audio();
        analyser = audioContext.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = 0.6;
        spectrum = new Uint8Array(analyser.frequencyBinCount);
        masterGain = audioContext.createGain();
        analyser.connect(masterGain); masterGain.connect(audioContext.destination);
        masterGain.gain.value = muted ? 0 : volume;
      }
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => notify('Браузер не разрешил звук. Визуализатор продолжает работать.'));
      return true;
    } catch (_) { return false; }
  }
  function updateAudio() {
    const audible = !muted && volume > 0;
    $('soundLabel').textContent = audible ? 'Звук вкл.' : 'Звук выкл.';
    $('soundToggle').setAttribute('aria-pressed', String(audible));
    $('soundToggle').setAttribute('aria-label', audible ? 'Выключить звук' : 'Включить звук');
    $('soundIcon').setAttribute('href', audible ? '#icon-sound' : '#icon-sound-off');
    $('volume').value = Math.round(volume * 100);
    $('volumeValue').textContent = Math.round(volume * 100) + '%';
    if (masterGain) masterGain.gain.setTargetAtTime(audible ? volume : 0, audioContext.currentTime, 0.02);
  }
  function tone(frequency, duration, type = 'triangle', kind = 'key') {
    if ((muted && kind !== 'ring') || !audioContext) return;
    const oscillator = audioContext.createOscillator(), gain = audioContext.createGain();
    const t = audioContext.currentTime;
    oscillator.type = type; oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(kind === 'ring' ? 0.16 : 0.085, t + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    oscillator.connect(gain); gain.connect(analyser);
    const voice = { oscillator, gain, kind }; voices.add(voice);
    oscillator.onended = () => { voices.delete(voice); oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(t); oscillator.stop(t + duration + 0.015);
  }
  function stopVoices(kind) {
    for (const voice of voices) if (!kind || voice.kind === kind) {
      try { voice.gain.gain.cancelScheduledValues(audioContext.currentTime); voice.gain.gain.setTargetAtTime(0.0001, audioContext.currentTime, 0.008); voice.oscillator.stop(audioContext.currentTime + 0.04); } catch (_) {}
    }
  }
  function keyBeep(key = '5') { if (!muted && powered && ensureAudio()) tone(620 + (Number(key) || 4) * 47, 0.065); }
  function setVolume(value) {
    volume = Math.max(0,Math.min(1,value));
    if (volume > 0 && ensureAudio()) muted = false;
    updateAudio();
  }

  const COLS = 26, ROWS = 10, CELL = 5, BX = 5, BY = 32;
  const attractSnake = [[15,4],[14,4],[13,4],[12,4],[11,4],[11,5],[11,6],[10,6],[9,6],[8,6],[8,5],[8,4],[8,3],[7,3],[6,3]].map(([x,y]) => ({x,y}));
  const game = { status:'ready', snake:attractSnake.map(p => ({...p})), food:{x:21,y:4}, direction:{x:1,y:0}, queue:[], score:0, won:false, newBest:false };
  let snakeTimer;
  function updateSnakeUI() {
    const labels = {ready:'Начать игру',playing:'Пауза',paused:'Продолжить',over:'Ещё один раунд'};
    const label = powered ? labels[game.status] : 'Включить телефон';
    $('snakeActionLabel').textContent = label;
    $('snakeActionIcon').setAttribute('href', game.status === 'playing' && powered ? '#icon-pause' : '#icon-play');
    $('bestScore').textContent = pad(best);
    if (mode === 'snake') {
      $('navKey').setAttribute('aria-label', label);
      $('clearKey').setAttribute('aria-label', 'Пауза или сброс игры');
      canvas.setAttribute('aria-label', 'Змейка. Счёт: ' + game.score + '. Рекорд: ' + best + '. ' + label + '. Управление стрелками или кнопками 2, 4, 6, 8.');
    }
  }
  function placeFood() {
    const available = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (!game.snake.some(p => p.x === x && p.y === y)) available.push({x,y});
    return available.length ? available[Math.floor(Math.random() * available.length)] : null;
  }
  function startSnakeTimer() { clearInterval(snakeTimer); snakeTimer = setInterval(stepSnake, Math.max(95, 220 - game.score * 0.7)); }
  function newGame() {
    if (!powered) { setPower(true); return; }
    game.snake = [{x:7,y:5},{x:6,y:5},{x:5,y:5},{x:4,y:5}];
    game.direction = {x:1,y:0}; game.queue = []; game.score = 0; game.won = false; game.newBest = false;
    game.food = placeFood(); game.status = 'playing'; startSnakeTimer(); updateSnakeUI(); updateStatus();
  }
  function resetToReady() {
    clearInterval(snakeTimer); game.status = 'ready'; game.score = 0; game.queue = [];
    game.snake = attractSnake.map(p => ({...p})); game.food = {x:21,y:4}; game.direction = {x:1,y:0}; game.won = false;
    updateSnakeUI(); updateStatus();
  }
  function pauseSnake() {
    if (game.status !== 'playing') return;
    clearInterval(snakeTimer); game.status = 'paused'; updateSnakeUI(); updateStatus();
  }
  function snakeAction() {
    if (!powered) { setPower(true); return; }
    if (game.status === 'playing') pauseSnake();
    else if (game.status === 'paused') { game.status = 'playing'; startSnakeTimer(); updateSnakeUI(); updateStatus(); }
    else newGame();
  }
  function endGame(won = false) {
    clearInterval(snakeTimer); game.status = 'over'; game.won = won;
    updateSnakeUI(); updateStatus();
    $('phone').classList.add('bump'); setTimeout(() => $('phone').classList.remove('bump'), 240);
    if (!muted && ensureAudio()) tone(won ? 880 : 145, 0.28);
    notify(won ? 'Всё поле твоё. Идеальная игра!' : game.newBest ? 'Новый рекорд: ' + game.score + '! Ещё один раунд?' : 'Игра окончена. Попробуем ещё раз?');
  }
  function stepSnake() {
    if (!powered || mode !== 'snake' || game.status !== 'playing') return;
    if (game.queue.length) game.direction = game.queue.shift();
    const head = {x:game.snake[0].x + game.direction.x,y:game.snake[0].y + game.direction.y};
    const eating = game.food && head.x === game.food.x && head.y === game.food.y;
    const body = eating ? game.snake : game.snake.slice(0,-1);
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || body.some(p => p.x === head.x && p.y === head.y)) { endGame(); return; }
    game.snake.unshift(head);
    if (eating) {
      game.score += 10;
      if (game.score > best) { best = game.score; game.newBest = true; try { localStorage.setItem('nokia3310.best',String(best)); } catch (_) {} }
      if (!muted && ensureAudio()) tone(1050,0.1);
      game.food = placeFood(); updateSnakeUI();
      if (!game.food) { endGame(true); return; }
      startSnakeTimer();
    } else game.snake.pop();
  }
  const directions = {'2':{x:0,y:-1},'4':{x:-1,y:0},'6':{x:1,y:0},'8':{x:0,y:1}};
  function steer(key) {
    if (!powered) return;
    if (game.status === 'ready' || game.status === 'over') newGame();
    if (game.status === 'paused') snakeAction();
    const next = directions[key];
    const previous = game.queue.length ? game.queue[game.queue.length-1] : game.direction;
    if (!next || game.queue.length >= 2 || (next.x === -previous.x && next.y === -previous.y) || (next.x === previous.x && next.y === previous.y)) return;
    game.queue.push({...next});
  }
  function drawSnake(now) {
    screenHeader('ЗМЕЙКА');
    pixelText('СЧ ' + pad(game.score),5,20);
    const record = 'РЕК ' + pad(best); pixelText(record,135 - (record.length * 6 - 1),20);
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) rect(BX + x * CELL + 2, BY + y * CELL + 2, 1, 1, FAINT);
    if (game.food) {
      const x = BX + game.food.x * CELL, y = BY + game.food.y * CELL;
      const color = Math.floor(now / 500) % 2 ? INK : '#506638';
      rect(x+1,y,3,1,color); rect(x,y+1,5,3,color); rect(x+1,y+4,3,1,color);
    }
    game.snake.forEach((p,i) => {
      const x = BX + p.x * CELL, y = BY + p.y * CELL;
      rect(x,y,5,5);
      if (i) rect(x+2,y+2,1,1,BG);
      else if (game.direction.x !== 0) { const ex = game.direction.x > 0 ? x+3 : x+1; rect(ex,y+1,1,1,BG); rect(ex,y+3,1,1,BG); }
      else { const ey = game.direction.y > 0 ? y+3 : y+1; rect(x+1,ey,1,1,BG); rect(x+3,ey,1,1,BG); }
    });
    if (game.status === 'paused' || game.status === 'over') {
      rect(18,42,104,30); rect(20,44,100,26,BG);
      if (game.status === 'paused') centered('ПАУЗА',53);
      else { centered(game.won ? 'ПОЛЕ ПРОЙДЕНО' : 'ИГРА ОКОНЧЕНА',47); centered('СЧЕТ ' + pad(game.score),59); }
    }
    softLabel({ready:'ИГРАТЬ',playing:'ПАУЗА',paused:'ДАЛЬШЕ',over:'ЕЩЕ РАЗ'}[game.status]);
  }

  const recipient = $('smsRecipient'), message = $('smsBody');
  let smsSentUntil = 0, smsSentTimer, smsScroll = null, alphabet = 'ru';
  let tap = {key:'',index:-1,count:0,time:0};
  const ru = {'1':'. ,!?1','2':'абвг2','3':'дежзё3','4':'ийкл4','5':'мноп5','6':'рсту6','7':'фхцч7','8':'шщъы8','9':'ьэюя9','0':' 0','*':'.!?-+'};
  const en = {'1':'. ,!?1','2':'abc2','3':'def3','4':'ghi4','5':'jkl5','6':'mno6','7':'pqrs7','8':'tuv8','9':'wxyz9','0':' 0','*':'.!?-+'};
  function resetTap() { tap = {key:'',index:-1,count:0,time:0}; }
  function updateMessage() {
    const sent = performance.now() < smsSentUntil;
    $('smsCounter').textContent = message.value.length + ' / 160';
    $('smsClear').disabled = message.value.length === 0;
    $('smsSend').disabled = powered && (!message.value.trim() || sent);
    $('smsSend').textContent = !powered ? 'Включить телефон' : sent ? 'Готово ✓' : 'Отправить SMS';
    if (mode === 'sms') {
      $('navKey').setAttribute('aria-label', powered ? 'Отправить SMS в демо-режиме' : 'Включить телефон');
      $('clearKey').setAttribute('aria-label','Удалить предыдущий символ');
      canvas.setAttribute('aria-label', sent ? 'SMS отправлено в демо-режиме.' : 'SMS. ' + message.value.length + ' из 160 символов. Язык клавиатуры: ' + (alphabet === 'ru' ? 'русский' : 'английский') + '.');
    }
  }
  function messageChanged() { smsSentUntil = 0; smsScroll = null; updateMessage(); updateStatus(); }
  function insertText(text) {
    const start = message.selectionStart, end = message.selectionEnd;
    const available = 160 - (message.value.length - (end-start));
    if (available <= 0) { notify('Все 160 символов уже на месте.'); return; }
    text = text.slice(0,available);
    message.value = message.value.slice(0,start) + text + message.value.slice(end);
    message.setSelectionRange(start+text.length,start+text.length); resetTap(); messageChanged();
  }
  function multiTap(key) {
    if (key === '#') { alphabet = alphabet === 'ru' ? 'en' : 'ru'; resetTap(); updateMessage(); notify(alphabet === 'ru' ? 'Клавиатура: русский. Нажимай кнопку несколько раз для выбора буквы.' : 'Клавиатура: English.'); return; }
    const letters = (alphabet === 'ru' ? ru : en)[key];
    if (!letters) return;
    const now = performance.now(), start = message.selectionStart, end = message.selectionEnd;
    const cycling = key === tap.key && now-tap.time < 850 && start === tap.index+1 && end === start;
    const index = cycling ? tap.index : start, count = cycling ? (tap.count+1) % letters.length : 0;
    const removeEnd = cycling ? index+1 : end;
    if (message.value.length-(removeEnd-index) >= 160) { notify('В SMS помещается 160 символов.'); return; }
    message.value = message.value.slice(0,index) + letters[count] + message.value.slice(removeEnd);
    message.setSelectionRange(index+1,index+1); tap = {key,index,count,time:now}; messageChanged();
  }
  function backspaceMessage() {
    const start = message.selectionStart, end = message.selectionEnd;
    if (!start && !end) return;
    const from = start === end ? Math.max(0,start-1) : start;
    message.value = message.value.slice(0,from) + message.value.slice(end);
    message.setSelectionRange(from,from); resetTap(); messageChanged();
  }
  function clearMessage() { message.value = ''; message.setSelectionRange(0,0); resetTap(); messageChanged(); }
  function sendMessage() {
    if (!powered) { setPower(true); return; }
    if (performance.now() < smsSentUntil) return;
    if (!message.value.trim()) { notify('Сначала напиши пару слов.'); message.focus(); return; }
    const digits = [...recipient.value].filter(c => c >= '0' && c <= '9').length;
    if (digits < 3 || !/^[+0-9 ()-]{3,24}$/.test(recipient.value.trim())) { notify('Укажи номер получателя. Это только симуляция.'); recipient.focus(); return; }
    resetTap(); smsSentUntil = performance.now()+2400; clearTimeout(smsSentTimer);
    updateMessage(); updateStatus();
    if (!muted && ensureAudio()) { tone(880,0.13); setTimeout(() => { if (powered) tone(1175,0.18); },145); }
    notify('SMS отправлено в демо-режиме. Реальных сообщений не отправлено.');
    smsSentTimer = setTimeout(() => { smsSentUntil = 0; updateMessage(); updateStatus(); },2400);
  }
  function wrapMessage(text) {
    const lines = [];
    for (const paragraph of text.split(String.fromCharCode(10))) {
      const chars = Array.from(paragraph);
      if (!chars.length) lines.push('');
      while (chars.length) lines.push(chars.splice(0,21).join(''));
    }
    return lines;
  }
  function scrollMessage(delta) {
    const max = Math.max(0,wrapMessage(message.value).length-4);
    smsScroll = Math.max(0,Math.min(max,(smsScroll === null ? max : smsScroll)+delta));
  }
  function drawEnvelope(x,y) {
    rect(x,y,40,25); rect(x+2,y+2,36,21,BG);
    for (let i=0;i<20;i++) { rect(x+i,y+Math.floor(i/2),2,2); rect(x+38-i,y+Math.floor(i/2),2,2); }
  }
  function drawSMS(now) {
    screenHeader('СООБЩЕНИЯ');
    if (now < smsSentUntil) { drawEnvelope(50,27); centered('ОТПРАВЛЕНО',62); centered('ДЕМО-РЕЖИМ',74); softLabel('ГОТОВО'); return; }
    const number = recipient.value.trim();
    pixelText(number ? '> '+number.slice(-19) : 'КОМУ: ...',5,21);
    if (!message.value) { centered('НАПИШИ',43); centered('ПАРУ СЛОВ...',55); }
    else {
      const lines = wrapMessage(message.value), max = Math.max(0,lines.length-4);
      const start = smsScroll === null ? max : Math.min(smsScroll,max);
      const visible = lines.slice(start,start+4);
      visible.forEach((line,i) => pixelText(line,5,34+i*10));
      if (start+4 >= lines.length && Math.floor(now/500)%2 === 0) rect(5+Array.from(visible[visible.length-1]).length*6,34+(visible.length-1)*10+6,4,1);
      if (start > 0) rect(136,35,2,3); if (start < max) rect(136,66,2,3);
    }
    pixelText(message.value.length+'/160',5,77); pixelText(alphabet === 'ru' ? 'РУ' : 'EN',123,77);
    softLabel('ОТПРАВИТЬ');
  }

  const tune = [[659.25,.5],[587.33,.5],[369.99,1],[415.30,1],[554.37,.5],[493.88,.5],[293.66,1],[329.63,1],[493.88,.5],[440,.5],[277.18,1],[329.63,1],[440,2]];
  const music = {playing:false,index:-1,timer:null,started:0,duration:1};
  function updateMusicUI() {
    const label = !powered ? 'Включить телефон' : music.playing ? 'Остановить' : 'Слушать рингтон';
    $('musicActionLabel').textContent = label;
    $('musicActionIcon').setAttribute('href', music.playing ? '#icon-stop' : '#icon-play');
    if (mode === 'ringtone') { $('navKey').setAttribute('aria-label',label); $('clearKey').setAttribute('aria-label','Остановить рингтон'); canvas.setAttribute('aria-label',music.playing ? 'Nokia Tune. Пиксельный визуализатор играет в ритм мелодии.' : 'Nokia Tune. Нажмите Слушать рингтон.'); }
  }
  function playNote(index) {
    if (!music.playing || !powered || mode !== 'ringtone') return;
    if (index >= tune.length) {
      if ($('musicLoop').checked) { music.index = -1; music.timer = setTimeout(() => playNote(0),450); }
      else stopMusic();
      return;
    }
    music.index = index; music.started = performance.now(); music.duration = tune[index][1]*300;
    tone(tune[index][0],music.duration/1000*.9,'square','ring');
    music.timer = setTimeout(() => playNote(index+1),music.duration);
  }
  function stopMusic() {
    clearTimeout(music.timer); music.playing = false; music.index = -1; stopVoices('ring'); updateMusicUI(); updateStatus();
  }
  function musicAction() {
    if (!powered) { setPower(true); return; }
    if (music.playing) { stopMusic(); return; }
    if (ensureAudio()) { muted = false; if (volume === 0) volume = .35; updateAudio(); }
    else notify('Звук недоступен в этом браузере. Визуализатор всё равно работает.');
    music.playing = true; updateMusicUI(); updateStatus(); playNote(0);
  }
  function drawMusic(now) {
    screenHeader('МЕЛОДИИ'); centered('NOKIA TUNE',22);
    if (analyser && music.playing) analyser.getByteFrequencyData(spectrum);
    const noteActive = music.playing && music.index >= 0;
    const progress = noteActive ? Math.min(1,(now-music.started)/music.duration) : 1;
    for (let i=0;i<18;i++) {
      let height;
      if (noteActive) {
        const bin = Math.min(spectrum ? spectrum.length-1 : 0,Math.floor(Math.pow(1.3,i)));
        const audioLevel = spectrum ? spectrum[bin]/255 : 0;
        const shape = Math.abs(Math.sin(i*1.72+music.index*.85));
        height = 3+Math.round((audioLevel*.62+shape*(1-progress)*.5)*35);
      } else height = music.playing ? 2 : 3+Math.round(Math.abs(Math.sin(i*.68))*8);
      for (let y=0;y<height;y+=3) rect(8+i*7,74-y,4,2,noteActive ? INK : '#6a8150');
    }
    rect(7,81,126,1,FAINT);
    if (music.playing && music.index >= 0) rect(7,80,Math.round(((music.index+progress)/tune.length)*126),2);
    softLabel(music.playing ? 'СТОП' : 'СЛУШАТЬ');
  }

  function updateStatus() {
    let label;
    if (!powered) label = 'Небольшая пауза. Телефон выключен.';
    else if (mode === 'snake') label = {ready:'Готов к новому рекорду.',playing:'Только ты, змейка и ещё одно яблоко.',paused:'Не торопись. Рекорд подождёт.',over:game.newBest ? 'Новый личный рекорд. Красиво!' : 'Ещё один раунд?'}[game.status];
    else if (mode === 'sms') label = performance.now() < smsSentUntil ? 'Сообщение отправлено. Только понарошку.' : 'Для важного хватит и 160 символов.';
    else label = music.playing ? 'Знакомая мелодия. Новый повод улыбнуться.' : 'Ностальгия начинается с одной ноты.';
    $('statusLabel').textContent = label;
  }
  function updateAll() { updateSnakeUI(); updateMessage(); updateMusicUI(); updateAudio(); updateStatus(); }
  function setMode(next) {
    if (!modes.includes(next) || next === mode) return;
    pauseSnake(); if (music.playing) stopMusic(); resetTap(); mode = next;
    $('workspace').dataset.mode = mode; $('phone').dataset.mode = mode;
    modeButtons.forEach(button => { const active = button.dataset.mode === mode; button.classList.toggle('active',active); button.setAttribute('aria-pressed',String(active)); });
    modes.forEach(name => { $('panel-'+name).hidden = name !== mode; $('legend-'+name).hidden = name !== mode; });
    updateAll(); drawScreen(performance.now());
  }
  function setPower(value) {
    if (!value) { pauseSnake(); stopMusic(); stopVoices(); }
    powered = value; $('phone').classList.toggle('is-off',!powered);
    $('powerButton').setAttribute('aria-pressed',String(powered));
    $('powerButton').setAttribute('aria-label',powered ? 'Выключить телефон' : 'Включить телефон');
    $('connectionDot').classList.toggle('off',!powered);
    $('connectionLabel').textContent = powered ? 'Сигнал из прошлого' : 'Телефон выключен';
    updateAll(); drawScreen(performance.now()); notify(powered ? 'Снова на связи.' : 'Телефон выключен. Кнопка сверху вернёт его к жизни.');
  }
  function flashKey(key) {
    const button = keys.find(b => b.dataset.key === key);
    if (button) { button.classList.add('is-pressed'); setTimeout(() => button.classList.remove('is-pressed'),130); }
  }
  function phoneKey(key) {
    flashKey(key);
    if (!powered) { notify('Сначала включи телефон кнопкой сверху.'); return; }
    keyBeep(key);
    if (mode === 'sms') multiTap(key);
    else if (mode === 'snake') { if (directions[key]) steer(key); else if (key === '5') snakeAction(); }
    else { if (key === '5') musicAction(); if (key === '2') setVolume(volume+.1); if (key === '8') setVolume(volume-.1); }
  }
  function softAction() {
    if (!powered) { setPower(true); return; }
    if (mode === 'snake') snakeAction(); else if (mode === 'sms') sendMessage(); else musicAction();
  }
  function rocker(delta) {
    if (!powered) return;
    keyBeep();
    if (mode === 'snake') steer(delta < 0 ? '2' : '8');
    else if (mode === 'sms') scrollMessage(delta);
    else setVolume(volume-delta*.1);
  }
  function drawScreen(now) {
    rect(0,0,140,100,powered ? BG : '#8c9c74');
    if (!powered) return;
    if (mode === 'snake') drawSnake(now); else if (mode === 'sms') drawSMS(now); else drawMusic(now);
  }

  modeButtons.forEach(button => button.addEventListener('click',() => setMode(button.dataset.mode)));
  keys.forEach(button => button.addEventListener('click',() => phoneKey(button.dataset.key)));
  $('snakeAction').addEventListener('click',snakeAction);
  $('snakeReset').addEventListener('click',newGame);
  $('musicAction').addEventListener('click',musicAction);
  $('navKey').addEventListener('click',() => { keyBeep(); softAction(); });
  $('clearKey').addEventListener('click',() => {
    if (!powered) return; keyBeep();
    if (mode === 'sms') backspaceMessage(); else if (mode === 'ringtone') stopMusic(); else if (game.status === 'playing') pauseSnake(); else resetToReady();
  });
  $('upKey').addEventListener('click',() => rocker(-1));
  $('downKey').addEventListener('click',() => rocker(1));
  $('powerButton').addEventListener('click',() => setPower(!powered));
  $('soundToggle').addEventListener('click',() => {
    if (!muted && volume > 0) muted = true;
    else if (ensureAudio()) { muted = false; if (volume === 0) volume = .35; }
    else notify('В этом браузере звук недоступен.');
    updateAudio(); if (!muted) keyBeep();
  });
  $('volume').addEventListener('input',event => setVolume(Number(event.target.value)/100));
  $('smsSend').addEventListener('click',sendMessage);
  $('smsClear').addEventListener('click',clearMessage);
  message.addEventListener('input',() => { resetTap(); messageChanged(); });
  message.addEventListener('click',resetTap);
  recipient.addEventListener('input',() => { smsSentUntil = 0; updateMessage(); });

  document.addEventListener('keydown',event => {
    if (event.ctrlKey || event.metaKey || event.altKey || !powered) return;
    const target = event.target;
    if (target.closest('input, textarea, select, [contenteditable]')) return;
    if (target.closest('button') && (event.key === 'Enter' || event.key === ' ')) return;
    const arrow = {ArrowUp:'2',ArrowLeft:'4',ArrowRight:'6',ArrowDown:'8'}[event.key];
    if (mode === 'snake') {
      if (arrow) { event.preventDefault(); phoneKey(arrow); }
      else if (directions[event.key] || event.key === '5') { event.preventDefault(); phoneKey(event.key); }
      else if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); snakeAction(); }
      else if (event.key === 'Escape') pauseSnake();
      else if (event.key.toLowerCase() === 'r') newGame();
    } else if (mode === 'ringtone') {
      if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); musicAction(); }
      else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); rocker(event.key === 'ArrowUp' ? -1 : 1); }
      else if (event.key === 'Escape') stopMusic();
    } else {
      if (event.key === 'Backspace') { event.preventDefault(); backspaceMessage(); }
      else if (event.key === 'Enter') { event.preventDefault(); sendMessage(); }
      else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); scrollMessage(event.key === 'ArrowUp' ? -1 : 1); }
      else if (event.key.length === 1) { event.preventDefault(); if ('0123456789*#'.includes(event.key)) phoneKey(event.key); else insertText(event.key); }
    }
  });
  let pointerStart;
  canvas.addEventListener('pointerdown',event => { pointerStart = {x:event.clientX,y:event.clientY,id:event.pointerId}; try { canvas.setPointerCapture(event.pointerId); } catch (_) {} });
  canvas.addEventListener('pointerup',event => {
    if (!pointerStart || pointerStart.id !== event.pointerId) return;
    const dx = event.clientX-pointerStart.x, dy = event.clientY-pointerStart.y; pointerStart = null;
    if (!powered) { setPower(true); return; }
    if (mode === 'snake' && Math.max(Math.abs(dx),Math.abs(dy)) > 15) phoneKey(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '6' : '4') : (dy > 0 ? '8' : '2'));
    else if (Math.max(Math.abs(dx),Math.abs(dy)) <= 15) { if (mode === 'sms') message.focus(); else softAction(); }
  });
  canvas.addEventListener('pointercancel',() => { pointerStart = null; });
  document.addEventListener('visibilitychange',() => { if (document.hidden) { pauseSnake(); if (music.playing) stopMusic(); } });
  window.addEventListener('blur',pauseSnake);
  updateAll(); drawScreen(performance.now());
  let lastFrame = 0;
  function animate(now) { if (now-lastFrame >= 50) { drawScreen(now); lastFrame = now; } requestAnimationFrame(animate); }
  requestAnimationFrame(animate);
})();
