(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const canvas = $('#screen');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const INK = '#344630';
  const LCD = '#adbb87';
  const modes = ['snake', 'sms', 'ringtone'];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let mode = 'snake';
  let phoneView = 'app';
  let powerOn = true;
  let menuIndex = 0;
  let toastTimer;

  function toast(message) {
    $('#toast-text').textContent = message;
    $('#toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 2800);
  }

  const font = {
    A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,18,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
    '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[14,16,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,1,14],
    ' ':[0,0,0,0,0,0,0],'.':[0,0,0,0,0,12,12],',':[0,0,0,0,4,4,8],':':[0,4,4,0,4,4,0],';':[0,4,4,0,4,4,8],'-':[0,0,0,31,0,0,0],'+':[0,4,4,31,4,4,0],'/':[1,2,2,4,8,8,16],'!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],'(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],'#':[10,31,10,10,31,10,0],'*':[0,21,14,31,14,21,0],'@':[14,17,23,21,23,16,14],
    'Б':[31,16,16,30,17,17,30],'Г':[31,16,16,16,16,16,16],'Д':[6,10,10,10,10,31,17],'Ж':[21,21,21,14,21,21,21],'З':[30,1,1,14,1,1,30],'И':[17,19,19,21,25,25,17],'Й':[10,4,17,19,21,25,17],'Л':[7,9,9,9,9,17,17],'П':[31,17,17,17,17,17,17],'У':[17,17,10,4,4,8,16],'Ф':[4,14,21,21,14,4,4],'Ц':[18,18,18,18,18,31,1],'Ч':[17,17,17,15,1,1,1],'Ш':[21,21,21,21,21,21,31],'Щ':[21,21,21,21,21,31,1],'Ъ':[24,8,8,14,9,9,14],'Ы':[17,17,17,29,21,21,29],'Ь':[16,16,16,30,17,17,30],'Э':[14,17,1,7,1,17,14],'Ю':[18,21,21,29,21,21,18],'Я':[15,17,17,15,5,9,17]
  };
  const aliases = {'А':'A','В':'B','Е':'E','Ё':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X','…':'.','–':'-','—':'-'};
  Object.entries(aliases).forEach(([letter, alias]) => { font[letter] = font[alias]; });

  function pixelText(value, x, y, scale = 1, color = INK) {
    ctx.fillStyle = color;
    Array.from(String(value).toUpperCase()).forEach((letter, index) => {
      const glyph = font[letter] || font['?'];
      glyph.forEach((row, gy) => {
        for (let gx = 0; gx < 5; gx++) {
          if (row & (1 << (4 - gx))) ctx.fillRect(Math.round(x + index * 6 * scale + gx * scale), y + gy * scale, scale, scale);
        }
      });
    });
  }
  function centerText(text, y, scale = 1, color = INK) {
    pixelText(text, Math.floor((168 - (Array.from(text).length * 6 - 1) * scale) / 2), y, scale, color);
  }
  function rect(x, y, w, h, color = INK) { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }
  function outline(x, y, w, h, color = INK) {
    rect(x,y,w,1,color); rect(x,y+h-1,w,1,color); rect(x,y,1,h,color); rect(x+w-1,y,1,h,color);
  }
  function screenHeader(title) {
    for (let i = 0; i < 4; i++) rect(6 + i * 4, 12 - i * 2, 2, 2 + i * 2);
    centerText(title, 5);
    outline(146,5,15,8); rect(161,7,2,4);
    for (let i = 0; i < 3; i++) rect(148 + i * 4,7,3,4);
    rect(5,16,158,1);
  }
  const digits = (value) => String(value).padStart(3,'0');

  let best = 0;
  try { best = Math.max(0, Math.min(100000, parseInt(localStorage.getItem('nokia3310-best'), 10) || 0)); } catch (_) {}
  const previewSnake = [{x:17,y:5},{x:16,y:5},{x:15,y:5},{x:14,y:5},{x:13,y:5},{x:12,y:5},{x:11,y:5},{x:10,y:5},{x:10,y:6},{x:10,y:7},{x:9,y:7},{x:8,y:7},{x:7,y:7},{x:6,y:7}];
  const game = {state:'ready',score:0,best,snake:previewSnake.map(p=>({...p})),direction:{x:1,y:0},next:{x:1,y:0},food:{x:22,y:3},period:180,clock:0};
  const directions = {up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
  function updateGameUI() {
    $('#game-score').textContent = digits(game.score);
    $('#game-best').textContent = digits(game.best);
    const labels = {ready:'Начать игру',running:'Пауза',paused:'Продолжить',over:'Играть снова'};
    const statuses = {ready:'ГОТОВА, КОГДА ВЫ ГОТОВЫ',running:'ЕЩЁ ОДНО ЯБЛОКО!',paused:'НИКУДА НЕ СПЕШИМ',over:'ЕЩЁ ОДНУ ПОПЫТКУ?'};
    $('#game-button-label').textContent = labels[game.state];
    $('#game-status').textContent = statuses[game.state];
    $('#game-status-dot').classList.toggle('running',game.state === 'running');
    $('#game-button-icon').setAttribute('href',game.state === 'running' ? '#i-pause' : '#i-play');
    if (mode === 'snake') canvas.setAttribute('aria-label',`Змейка. Счёт ${game.score}. ${labels[game.state]}.`);
  }
  function placeFood() {
    const free = [];
    for (let y = 0; y < 12; y++) for (let x = 0; x < 26; x++) if (!game.snake.some(p => p.x === x && p.y === y)) free.push({x,y});
    if (!free.length) { game.state = 'over'; updateGameUI(); toast('Все пиксели ваши. Победа!'); return; }
    game.food = free[Math.floor(Math.random() * free.length)];
  }
  function startGame() {
    powerOn = true; phoneView = 'app'; updatePowerLabel();
    if (game.state !== 'paused') {
      game.snake = [{x:8,y:6},{x:7,y:6},{x:6,y:6},{x:5,y:6},{x:4,y:6}];
      game.direction = {x:1,y:0}; game.next = {x:1,y:0}; game.score = 0; placeFood();
    }
    game.state = 'running'; game.clock = 0; updateGameUI();
  }
  function pauseGame() { if (game.state === 'running') { game.state = 'paused'; game.clock = 0; updateGameUI(); } }
  function toggleGame() { if (game.state === 'running') pauseGame(); else startGame(); }
  function setDirection(name) {
    if (game.state === 'ready' || game.state === 'over') startGame();
    if (game.state !== 'running') return;
    const d = directions[name];
    if (d && !(d.x === -game.direction.x && d.y === -game.direction.y)) game.next = {...d};
  }
  function tickGame() {
    game.direction = {...game.next};
    const head = {x:game.snake[0].x + game.direction.x,y:game.snake[0].y + game.direction.y};
    const eating = head.x === game.food.x && head.y === game.food.y;
    const body = eating ? game.snake : game.snake.slice(0,-1);
    if (head.x < 0 || head.x >= 26 || head.y < 0 || head.y >= 12 || body.some(p => p.x === head.x && p.y === head.y)) {
      game.state = 'over'; tone(150,.22); updateGameUI(); return;
    }
    game.snake.unshift(head);
    if (eating) {
      game.score += 10;
      if (game.score > game.best) {
        game.best = game.score;
        try { localStorage.setItem('nokia3310-best',String(game.best)); } catch (_) {}
      }
      tone(940,.07); placeFood(); updateGameUI();
    } else game.snake.pop();
  }
  function drawGame(now) {
    screenHeader('SNAKE');
    pixelText('SCORE '+digits(game.score),6,21);
    pixelText('HI '+digits(game.best),120,21);
    outline(5,30,158,74);
    for (let y = 0; y < 12; y++) for (let x = 0; x < 26; x++) rect(9+x*6,34+y*6,1,1,'#a1b17e');
    game.snake.forEach((p,i) => {
      const x = 6+p.x*6, y = 31+p.y*6;
      rect(x+1,y+1,5,5,i === 0 ? INK : '#405438');
      if (i !== 0) rect(x+2,y+2,1,1,'#788d59');
      else if (game.direction.x !== 0) { const ex = game.direction.x > 0 ? x+4 : x+2; rect(ex,y+2,1,1,LCD); rect(ex,y+4,1,1,LCD); }
      else { const ey = game.direction.y > 0 ? y+4 : y+2; rect(x+2,ey,1,1,LCD); rect(x+4,ey,1,1,LCD); }
    });
    const fx = 6+game.food.x*6, fy = 31+game.food.y*6;
    rect(fx+1,fy+2,4,3); rect(fx+2,fy+1,2,5);
    if (reducedMotion || Math.floor(now/450)%2 === 0) rect(fx+4,fy,1,2);
    if (game.state === 'paused' || game.state === 'over') {
      rect(27,48,114,37,LCD); outline(29,50,110,33);
      centerText(game.state === 'paused' ? 'PAUSED' : 'GAME OVER',56);
      centerText(game.state === 'paused' ? 'TAKE YOUR TIME' : 'SCORE '+digits(game.score),70);
    }
    const footer = {ready:'PRESS START',running:'PAUSE',paused:'CONTINUE',over:'PLAY AGAIN'};
    centerText(footer[game.state],109);
  }

  let smsText = '';
  let lastTap = null;
  let uppercase = false;
  let smsScroll = 0;
  let sentUntil = 0;
  const tapMap = {'1':'. ,?!1'.replace(' ',''),'2':'abc2','3':'def3','4':'ghi4','5':'jkl5','6':'mno6','7':'pqrs7','8':'tuv8','9':'wxyz9','0':' 0','*':'. ,!?'.replace(' ','')};
  function wrapText(value, width = 25) {
    const lines = []; let line = '';
    for (const ch of Array.from(value)) {
      if (ch === '\n') { lines.push(line); line = ''; }
      else { line += ch; if (line.length >= width) { lines.push(line); line = ''; } }
    }
    lines.push(line); return lines;
  }
  function syncSMS(scrollToEnd = true) {
    $('#sms-text').value = smsText;
    $('#sms-counter').textContent = `${smsText.length} / 160`;
    $('#sms-send').disabled = !smsText.trim() || !$('#sms-recipient').value.trim();
    if (scrollToEnd) smsScroll = Math.max(0,wrapText(smsText).length-6);
    if (mode === 'sms') canvas.setAttribute('aria-label',`Сообщения. Набрано ${smsText.length} из 160 символов.`);
  }
  function typePhoneKey(key) {
    sentUntil = 0;
    if (key === '#') { uppercase = !uppercase; lastTap = null; toast(uppercase ? 'Заглавные буквы: ABC' : 'Строчные буквы: abc'); return; }
    const choices = tapMap[key]; if (!choices) return;
    const now = performance.now();
    const cycling = lastTap && lastTap.key === key && now-lastTap.time < 850 && smsText.length > 0;
    let index = 0;
    if (cycling) { index = (lastTap.index+1)%choices.length; smsText = smsText.slice(0,-1); }
    else if (smsText.length >= 160) { toast('Все 160 символов уже заняты.'); return; }
    const letter = choices[index];
    smsText += uppercase ? letter.toUpperCase() : letter;
    lastTap = {key,index,time:now}; syncSMS();
  }
  function deleteSMS() { smsText = smsText.slice(0,-1); lastTap = null; sentUntil = 0; syncSMS(); }
  function sendSMS(event) {
    if (event) event.preventDefault();
    const recipient = $('#sms-recipient').value.trim();
    if (!recipient) { $('#sms-recipient').focus(); toast('Кому передадим привет? Укажите имя или номер.'); return; }
    if (!smsText.trim()) { $('#sms-text').focus(); return; }
    $('#saved-recipient').textContent = `В памяти · ${recipient}`;
    $('#saved-text').textContent = smsText;
    $('#saved-message').hidden = false;
    smsText = ''; lastTap = null; syncSMS(); sentUntil = performance.now()+2500;
    phoneView = 'app'; powerOn = true; updatePowerLabel();
    tone(740,.12); toast('SMS сохранено в телефоне. Никуда не отправлено.');
  }
  function drawSMS(now) {
    screenHeader('MESSAGES');
    if (now < sentUntil) {
      outline(51,34,66,37);
      for (let i = 0; i < 16; i++) { rect(52+i*2,36+i,2,1); rect(114-i*2,36+i,2,1); }
      centerText('SMS SAVED',84); centerText('BACK',109); return;
    }
    const recipient = $('#sms-recipient').value.trim() || '...';
    pixelText('TO: '+recipient.slice(0,18),7,22);
    rect(7,33,154,1,'#8fa36f');
    const lines = smsText ? wrapText(smsText) : ['WRITE SOMETHING','NICE :)'];
    lines.slice(smsScroll,smsScroll+6).forEach((line,i) => pixelText(line,8,39+i*10,1,smsText ? INK : '#718659'));
    rect(5,103,158,1);
    pixelText(String(smsText.length)+'/160',7,109);
    centerText('SEND',109);
    pixelText(uppercase ? 'ABC' : 'abc',145,109);
  }

  let audioContext = null;
  let masterGain = null;
  let analyser = null;
  let frequencyData = null;
  let soundEnabled = false;
  let volume = 45;
  const ringNodes = new Set();
  function audioReady() {
    try {
      if (!audioContext) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        audioContext = new AudioContextClass();
        masterGain = audioContext.createGain();
        analyser = audioContext.createAnalyser(); analyser.fftSize = 256; analyser.smoothingTimeConstant = .68;
        frequencyData = new Uint8Array(analyser.frequencyBinCount);
        analyser.connect(masterGain); masterGain.connect(audioContext.destination);
        masterGain.gain.value = soundEnabled ? volume/100*.55 : 0;
      }
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      return audioContext;
    } catch (_) { return null; }
  }
  function setSound(enabled) {
    if (enabled && !audioReady()) { toast('Этот браузер не поддерживает воспроизведение звука.'); return false; }
    soundEnabled = enabled;
    if (masterGain) masterGain.gain.setTargetAtTime(enabled ? volume/100*.55 : 0,audioContext.currentTime,.015);
    $('#sound-toggle').setAttribute('aria-pressed',String(enabled));
    $('#sound-toggle').setAttribute('aria-label',enabled ? 'Выключить звук' : 'Включить звук');
    $('#sound-label').textContent = enabled ? 'Звук вкл.' : 'Звук выкл.';
    $('#sound-icon').setAttribute('href',enabled ? '#i-volume' : '#i-mute');
    return true;
  }
  function tone(frequency, duration = .055, ring = false) {
    if (!soundEnabled) return;
    const audio = audioReady(); if (!audio) return;
    duration = Math.max(.045,duration);
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    const now = audio.currentTime;
    const level = ring ? .22 : .09;
    oscillator.type = 'square'; oscillator.frequency.setValueAtTime(frequency,now);
    envelope.gain.setValueAtTime(0,now);
    envelope.gain.linearRampToValueAtTime(level,now+.006);
    envelope.gain.setValueAtTime(level,now+duration-.025);
    envelope.gain.linearRampToValueAtTime(0,now+duration);
    oscillator.connect(envelope); envelope.connect(analyser);
    if (ring) ringNodes.add(oscillator);
    oscillator.onended = () => { ringNodes.delete(oscillator); oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(now); oscillator.stop(now+duration+.01);
  }
  function setVolume(value) {
    volume = Math.max(0,Math.min(100,Number(value)));
    $('#volume').value = String(volume); $('#volume-value').textContent = volume+'%';
    if (masterGain) masterGain.gain.setTargetAtTime(soundEnabled ? volume/100*.55 : 0,audioContext.currentTime,.02);
  }
  const melody = [
    ['E5',659.25,1],['D5',587.33,1],['F#4',369.99,2],['G#4',415.30,2],
    ['C#5',554.37,1],['B4',493.88,1],['D4',293.66,2],['E4',329.63,2],
    ['B4',493.88,1],['A4',440,1],['C#4',277.18,2],['E4',329.63,2],['A4',440,4]
  ];
  let noteEnd = 0;
  const notes = melody.map(([name,frequency,beats]) => {
    const start = noteEnd; noteEnd += beats*.24;
    return {name,frequency,start,end:noteEnd};
  });
  const tuneDuration = noteEnd;
  let tunePlaying = false;
  let tuneStarted = 0;
  let tuneElapsed = 0;
  let currentNote = -1;
  const idlePattern = [7,11,8,17,24,15,9,20,29,18,12,23,33,21,13,26,18,10,19,27,16,10,14,7];
  const levels = idlePattern.map(value => value/70);
  const bars = levels.map((level) => {
    const bar = document.createElement('i'); bar.style.height = (4+level*52)+'px'; $('#equalizer').appendChild(bar); return bar;
  });
  const formatTime = seconds => '0:'+String(Math.floor(seconds)).padStart(2,'0');
  $('#track-duration').textContent = formatTime(tuneDuration);
  function updateTuneUI() {
    $('#ringtone-button-label').textContent = tunePlaying ? 'Остановить рингтон' : 'Послушать рингтон';
    $('#ringtone-button-icon').setAttribute('href',tunePlaying ? '#i-stop' : '#i-play');
    $('#equalizer').classList.toggle('playing',tunePlaying);
    if (!tunePlaying) $('#current-note').textContent = '—';
    if (mode === 'ringtone') canvas.setAttribute('aria-label',tunePlaying ? 'Nokia Tune. Играет классический рингтон, пиксельный визуализатор движется в ритме.' : 'Nokia Tune. Рингтон готов к воспроизведению.');
  }
  function stopTune(finished = false) {
    tunePlaying = false;
    for (const node of ringNodes) { try { node.stop(); } catch (_) {} }
    ringNodes.clear(); currentNote = -1;
    tuneElapsed = finished ? tuneDuration : 0;
    updateTuneUI();
  }
  function toggleTune() {
    if (tunePlaying) { stopTune(); return; }
    if (!setSound(true)) return;
    powerOn = true; phoneView = 'app'; updatePowerLabel();
    tuneElapsed = 0; currentNote = -1; tuneStarted = performance.now(); tunePlaying = true; updateTuneUI();
  }
  function updateMusic(now) {
    if (tunePlaying) {
      tuneElapsed = (now-tuneStarted)/1000;
      if (tuneElapsed >= tuneDuration) {
        if ($('#ringtone-loop').checked) { tuneStarted = now; tuneElapsed = 0; currentNote = -1; }
        else stopTune(true);
      }
      if (tunePlaying) {
        const index = notes.findIndex(note => tuneElapsed >= note.start && tuneElapsed < note.end);
        if (index >= 0 && index !== currentNote) {
          currentNote = index; const note = notes[index];
          $('#current-note').textContent = note.name;
          tone(note.frequency,note.end-tuneElapsed-.025,true);
        }
      }
    }
    if (mode !== 'ringtone') return;
    if (tunePlaying && analyser && soundEnabled) analyser.getByteFrequencyData(frequencyData);
    for (let i = 0; i < levels.length; i++) {
      let target = idlePattern[i]/70;
      if (tunePlaying) {
        if (soundEnabled && frequencyData) {
          const bin = Math.min(frequencyData.length-3,1+Math.floor(Math.pow(i/23,1.7)*(frequencyData.length-4)));
          target = Math.max(frequencyData[bin],frequencyData[bin+1],frequencyData[bin+2])/255;
        } else target = .12 + (Math.sin(i*.75+tuneElapsed*11)+1)*.23;
      }
      levels[i] += (target-levels[i])*.28;
      bars[i].style.height = (4+levels[i]*52)+'px';
    }
    const progress = Math.min(100,tuneElapsed/tuneDuration*100);
    $('#track-progress-fill').style.width = progress+'%';
    $('#track-progress').setAttribute('aria-valuenow',String(Math.round(progress)));
    $('#track-elapsed').textContent = formatTime(tuneElapsed);
  }
  function drawRingtone() {
    screenHeader('RINGTONE'); centerText('NOKIA TUNE',24);
    centerText(tunePlaying && currentNote >= 0 ? notes[currentNote].name : 'MONOPHONIC',37);
    for (let i = 0; i < 24; i++) {
      const height = Math.max(2,Math.floor((3+levels[i]*35)/2)*2);
      rect(12+i*6,89-height,4,height,tunePlaying ? INK : '#788e5b');
      if (tunePlaying) rect(12+i*6,85-height,4,1);
    }
    rect(12,91,144,1,'#879c67');
    outline(13,98,142,3); rect(14,99,Math.floor(140*tuneElapsed/tuneDuration),1);
    pixelText(formatTime(tuneElapsed),7,109); centerText(tunePlaying ? 'STOP' : 'PLAY',109); pixelText(formatTime(tuneDuration),137,109);
  }

  function updatePowerLabel() {
    $('#power-button').setAttribute('aria-label',powerOn ? 'Выключить телефон' : 'Включить телефон');
    if (!powerOn) canvas.setAttribute('aria-label','Телефон выключен. Нажмите кнопку сверху для включения.');
  }
  function setMode(nextMode) {
    if (!modes.includes(nextMode)) return;
    if (nextMode !== 'snake') pauseGame();
    if (nextMode !== 'ringtone' && tunePlaying) stopTune();
    mode = nextMode; menuIndex = modes.indexOf(mode); phoneView = 'app'; powerOn = true; updatePowerLabel();
    $$('.mode-tab').forEach(tab => {
      const selected = tab.dataset.mode === mode;
      tab.classList.toggle('active',selected); tab.setAttribute('aria-selected',String(selected)); tab.tabIndex = selected ? 0 : -1;
    });
    modes.forEach(name => { $('#panel-'+name).hidden = name !== mode; });
    if (mode === 'snake') updateGameUI();
    else if (mode === 'sms') syncSMS();
    else updateTuneUI();
  }
  function showMenu() {
    if (!powerOn) return;
    pauseGame(); if (tunePlaying) stopTune();
    phoneView = 'menu'; menuIndex = modes.indexOf(mode);
    canvas.setAttribute('aria-label','Меню телефона. Стрелки вверх и вниз — выбор, центральная кнопка — открыть.');
  }
  function drawMenu() {
    screenHeader('MENU');
    ['01 SNAKE','02 MESSAGES','03 RINGTONE'].forEach((label,i) => {
      const y = 28+i*23;
      if (menuIndex === i) { rect(6,y,156,19); pixelText(label,15,y+6,1,LCD); pixelText('>',149,y+6,1,LCD); }
      else pixelText(label,15,y+6);
    });
    centerText('SELECT',109);
  }
  font['>'] = [16,8,4,2,4,8,16];
  const keyButtons = {};
  $$('.phone-key').forEach(button => { keyButtons[button.dataset.key] = button; });
  function flashKey(key) {
    const button = keyButtons[key]; if (!button) return;
    button.classList.add('is-pressed'); setTimeout(() => button.classList.remove('is-pressed'),130);
  }
  function handleControl(control) {
    if (!powerOn) { toast('Кнопка включения — на верхнем торце телефона.'); return; }
    if (!tunePlaying) tone(450,.035);
    if (phoneView === 'menu') {
      if (control === 'up' || control === 'down') menuIndex = (menuIndex+(control === 'up' ? 2 : 1))%3;
      if (control === 'select') setMode(modes[menuIndex]);
      if (control === 'back') setMode(mode);
      return;
    }
    if (control === 'back') {
      if (mode === 'sms' && smsText.length) deleteSMS(); else showMenu();
      return;
    }
    if (mode === 'snake') {
      if (control === 'select') toggleGame(); else setDirection(control);
    } else if (mode === 'sms') {
      if (control === 'select') sendSMS();
      else smsScroll = Math.max(0,Math.min(Math.max(0,wrapText(smsText).length-6),smsScroll+(control === 'up' ? -1 : 1)));
    } else {
      if (control === 'select') toggleTune();
      else if (control === 'up' || control === 'down') setVolume(volume+(control === 'up' ? 5 : -5));
    }
  }
  function handleKey(key) {
    flashKey(key);
    if (!powerOn) { toast('Включите телефон маленькой кнопкой сверху.'); return; }
    if (phoneView === 'menu') {
      if (key === '2') handleControl('up');
      else if (key === '8') handleControl('down');
      else if (key === '5') handleControl('select');
      return;
    }
    if (!tunePlaying) tone(400+(parseInt(key,10)||0)*35,.035);
    if (mode === 'snake') {
      const direction = {'2':'up','4':'left','6':'right','8':'down'}[key];
      if (direction) setDirection(direction);
      if (key === '5' || key === '0') toggleGame();
    } else if (mode === 'sms') typePhoneKey(key);
    else {
      if (key === '5') toggleTune();
      if (key === '2') setVolume(volume+5);
      if (key === '8') setVolume(volume-5);
    }
  }

  $$('.mode-tab').forEach((tab,index) => {
    tab.addEventListener('click',() => setMode(tab.dataset.mode));
    tab.addEventListener('keydown',event => {
      let next = index;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index+1)%3;
      else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index+2)%3;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = 2;
      else return;
      event.preventDefault(); event.stopPropagation(); setMode(modes[next]); $('#tab-'+modes[next]).focus();
    });
  });
  $$('.phone-key').forEach(button => button.addEventListener('click',() => handleKey(button.dataset.key)));
  $$('[data-control]').forEach(button => button.addEventListener('click',() => handleControl(button.dataset.control)));
  $('#game-start').addEventListener('click',toggleGame);
  $('#game-reset').addEventListener('click',() => { game.state = 'ready'; startGame(); });
  $$('[data-speed]').forEach(button => button.addEventListener('click',() => {
    game.period = Number(button.dataset.speed);
    $$('[data-speed]').forEach(option => { const selected = option === button; option.classList.toggle('selected',selected); option.setAttribute('aria-pressed',String(selected)); });
  }));
  $('#sms-text').addEventListener('input',event => { smsText = event.target.value.slice(0,160); lastTap = null; sentUntil = 0; syncSMS(); });
  $('#sms-recipient').addEventListener('input',() => syncSMS(false));
  $('#sms-form').addEventListener('submit',sendSMS);
  $$('[data-message]').forEach(button => button.addEventListener('click',() => {
    const addition = (smsText ? ' ' : '')+button.dataset.message;
    if (smsText.length+addition.length > 160) { toast('Для этой фразы уже не хватает символов.'); return; }
    smsText += addition; lastTap = null; sentUntil = 0; syncSMS();
  }));
  $('#sound-toggle').addEventListener('click',() => { if (setSound(!soundEnabled) && soundEnabled) tone(600,.05); });
  $('#ringtone-play').addEventListener('click',toggleTune);
  $('#volume').addEventListener('input',event => setVolume(event.target.value));
  $('#power-button').addEventListener('click',() => {
    powerOn = !powerOn;
    if (!powerOn) { pauseGame(); if (tunePlaying) stopTune(); }
    else { phoneView = 'app'; tone(660,.1); setMode(mode); }
    updatePowerLabel();
  });
  $('#home-link').addEventListener('click',event => { event.preventDefault(); powerOn = true; updatePowerLabel(); showMenu(); });

  const helpDialog = $('#help-dialog');
  $('#help-open').addEventListener('click',() => { pauseGame(); if (tunePlaying) stopTune(); helpDialog.showModal(); });
  $('#help-close').addEventListener('click',() => helpDialog.close());
  $('#help-done').addEventListener('click',() => helpDialog.close());
  helpDialog.addEventListener('click',event => { if (event.target === helpDialog) helpDialog.close(); });
  document.addEventListener('keydown',event => {
    if (helpDialog.open) return;
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (phoneView === 'menu') setMode(mode); else showMenu();
      return;
    }
    if (event.target.closest('input,textarea,select,[contenteditable=true]')) return;
    if (event.target.closest('button,a') && (event.key === 'Enter' || event.key === ' ')) return;
    const direction = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',a:'left',s:'down',d:'right'}[event.key];
    if (direction && (mode === 'snake' || event.key.startsWith('Arrow'))) {
      event.preventDefault();
      if (!powerOn) return;
      if (phoneView === 'menu') { if (direction === 'up' || direction === 'down') handleControl(direction); }
      else if (mode === 'snake') { setDirection(direction); flashKey({up:'2',down:'8',left:'4',right:'6'}[direction]); }
      else if (direction === 'up' || direction === 'down') handleControl(direction);
      return;
    }
    if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) handleControl('select'); }
    else if (event.key === 'Backspace') { event.preventDefault(); handleControl('back'); }
    else if (Object.prototype.hasOwnProperty.call(keyButtons,event.key)) { event.preventDefault(); if (!event.repeat) handleKey(event.key); }
  });
  document.addEventListener('visibilitychange',() => { if (document.hidden) { pauseGame(); if (tunePlaying) stopTune(); } });
  window.addEventListener('blur',() => pauseGame());

  let lastFrame = performance.now();
  function frame(now) {
    const delta = Math.min(100,now-lastFrame); lastFrame = now;
    if (powerOn && phoneView === 'app' && mode === 'snake' && game.state === 'running') {
      game.clock += delta;
      while (game.clock >= game.period && game.state === 'running') { game.clock -= game.period; tickGame(); }
    }
    updateMusic(now);
    rect(0,0,168,120,powerOn ? LCD : '#8b9b77');
    if (powerOn) {
      if (phoneView === 'menu') drawMenu();
      else if (mode === 'snake') drawGame(now);
      else if (mode === 'sms') drawSMS(now);
      else drawRingtone();
    }
    requestAnimationFrame(frame);
  }
  updateGameUI(); syncSMS(); updateTuneUI();
  requestAnimationFrame(frame);
})();
