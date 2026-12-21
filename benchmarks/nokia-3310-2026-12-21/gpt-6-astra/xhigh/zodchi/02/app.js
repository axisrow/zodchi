'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const canvas = $('screen');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const INK = '#344529', LCD = '#b7c787';
  const read = (key, fallback = '') => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, String(value)); return true; } catch { return false; } };
  let mode = 'snake', powered = true, soundEnabled = false, audioContext, masterGain;
  let volume = .6, toastTimer, gameState = 'idle', speed = 185, score = 0;
  let best = Math.max(0, Number(read('nokia3310-best', '0')) || 0);
  let snake, food, direction, nextDirection, lastStep = 0, won = false;
  let ringPlaying = false, ringTimer, ringStarted = 0, noteIndex = -1;
  let smsSavedUntil = 0, uppercase = false;
  let multi = { key: '', time: 0, index: 0, pos: -1 };
  const voices = new Set();
  const equalizerBars = [...$('equalizer').children];
  const glyphs = {
    'A':'010/101/111/101/101','B':'110/101/110/101/110','C':'011/100/100/100/011','D':'110/101/101/101/110','E':'111/100/110/100/111','F':'111/100/110/100/100','G':'011/100/101/101/011','H':'101/101/111/101/101','I':'111/010/010/010/111','J':'001/001/001/101/010','K':'101/101/110/101/101','L':'100/100/100/100/111','M':'101/111/111/101/101','N':'101/111/111/111/101','O':'010/101/101/101/010','P':'110/101/110/100/100','Q':'010/101/101/111/011','R':'110/101/110/101/101','S':'011/100/010/001/110','T':'111/010/010/010/010','U':'101/101/101/101/111','V':'101/101/101/101/010','W':'101/101/111/111/101','X':'101/101/010/101/101','Y':'101/101/010/010/010','Z':'111/001/010/100/111',
    '0':'111/101/101/101/111','1':'010/110/010/010/111','2':'110/001/010/100/111','3':'110/001/010/001/110','4':'101/101/111/001/001','5':'111/100/110/001/110','6':'011/100/111/101/111','7':'111/001/010/010/010','8':'111/101/111/101/111','9':'111/101/111/001/110',
    ' ':'000/000/000/000/000','.':'000/000/000/000/010',',':'000/000/000/010/100',':':'000/010/000/010/000','!':'010/010/010/000/010','?':'110/001/010/000/010','-':'000/000/111/000/000','/':'001/001/010/100/100','+':'000/010/111/010/000','#':'101/111/101/111/101','(':'001/010/010/010/001',')':'100/010/010/010/100','@':'111/101/111/100/111',"'":'010/010/000/000/000',
    'Б':'111/100/110/101/110','Г':'111/100/100/100/100','Д':'011/101/101/111/101','Ё':'101/000/111/110/111','Ж':'101/111/010/111/101','З':'110/001/010/001/110','И':'101/101/111/111/101','Й':'010/101/111/111/101','Л':'011/101/101/101/101','П':'111/101/101/101/101','У':'101/101/011/001/110','Ф':'010/111/111/111/010','Ц':'101/101/101/111/001','Ч':'101/101/111/001/001','Ш':'101/101/111/111/111','Щ':'101/101/111/111/001','Ъ':'110/010/011/011/011','Ы':'101/101/111/111/111','Ь':'100/100/110/101/110','Э':'110/001/011/001/110','Ю':'101/111/111/101/101','Я':'011/101/011/101/101'
  };
  Object.entries({'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X'}).forEach(([a,b]) => glyphs[a] = glyphs[b]);
  function text(str, x, y, scale = 1, color = INK) {
    ctx.fillStyle = color;
    for (const char of String(str).toUpperCase()) {
      const rows = (glyphs[char] || glyphs['?']).split('/');
      rows.forEach((row, ry) => [...row].forEach((pixel, rx) => { if (pixel === '1') ctx.fillRect(x + rx * scale, y + ry * scale, scale, scale); }));
      x += 4 * scale;
    }
  }
  function centered(str, y, scale = 1) { text(str, Math.floor((128 - (Array.from(str).length * 4 - 1) * scale) / 2), y, scale); }
  function rect(x,y,w,h,color = INK) { ctx.fillStyle = color; ctx.fillRect(x,y,w,h); }
  function outline(x,y,w,h) { ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(x+.5,y+.5,w-1,h-1); }
  function toast(message) { $('toast').textContent = message; $('toast').classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').classList.remove('visible'), 2600); }
  function wake() { if (!powered) { powered = true; $('powerKey').setAttribute('aria-label', 'Выключить телефон'); } }
  function ensureAudio() {
    if (!audioContext) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return false;
      try { audioContext = new Audio(); masterGain = audioContext.createGain(); masterGain.gain.value = soundEnabled ? volume * .11 : 0; masterGain.connect(audioContext.destination); } catch { return false; }
    }
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => toast('Разрешите звук в настройках браузера.'));
    return true;
  }
  function setSound(enabled) {
    soundEnabled = enabled;
    if (enabled && !ensureAudio()) { soundEnabled = false; toast('Этот браузер не поддерживает воспроизведение звука.'); }
    if (masterGain) masterGain.gain.setTargetAtTime(soundEnabled ? volume * .11 : 0, audioContext.currentTime, .02);
    $('soundToggle').classList.toggle('is-muted', !soundEnabled);
    $('soundToggle').setAttribute('aria-pressed', String(soundEnabled));
    $('soundToggle').setAttribute('aria-label', soundEnabled ? 'Выключить звук' : 'Включить звук');
    $('soundLabel').textContent = soundEnabled ? 'Звук вкл.' : 'Звук выкл.';
  }
  function tone(frequency, duration = .08, type = 'sine', amplitude = .5) {
    if (!soundEnabled || !ensureAudio()) return;
    const oscillator = audioContext.createOscillator(), envelope = audioContext.createGain(), now = audioContext.currentTime;
    oscillator.type = type; oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(.0001, now);
    envelope.gain.exponentialRampToValueAtTime(amplitude, now + .008);
    envelope.gain.setValueAtTime(amplitude, now + Math.max(.01, duration - .035));
    envelope.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(envelope); envelope.connect(masterGain); voices.add(oscillator);
    oscillator.onended = () => { voices.delete(oscillator); oscillator.disconnect(); envelope.disconnect(); };
    oscillator.start(now); oscillator.stop(now + duration + .01);
  }
  function silence() { voices.forEach(voice => { try { voice.stop(); } catch {} }); voices.clear(); }
  function keyTone(key) { const i = '123456789*0#'.indexOf(key); if (i >= 0) { tone([697,770,852,941][Math.floor(i/3)], .065, 'sine', .3); tone([1209,1336,1477][i%3], .065, 'sine', .2); } }
  function updateGameUI() {
    $('score').textContent = String(score).padStart(3,'0');
    $('bestScore').textContent = String(best).padStart(3,'0');
    $('gameState').textContent = ({idle:'Готовы?',running:'В игре',paused:'Пауза',over:won?'Победа!':'Ещё раз?'}[gameState]);
    $('gamePlayLabel').textContent = ({idle:'Начать игру',running:'Пауза',paused:'Продолжить',over:'Ещё раз'}[gameState]);
    $('gamePlayIcon').textContent = gameState === 'running' ? 'Ⅱ' : '▶';
    if (mode === 'snake') canvas.setAttribute('aria-label', `Змейка. Счёт ${score}. ${$('gameState').textContent}. Стрелки — движение, пробел — начать или пауза.`);
  }
  function resetGame() {
    snake = [{x:10,y:8},{x:9,y:8},{x:8,y:8},{x:7,y:8},{x:6,y:8},{x:6,y:9},{x:6,y:10},{x:5,y:10},{x:4,y:10}];
    direction = {x:1,y:0}; nextDirection = null; food = {x:18,y:5}; score = 0; gameState = 'idle'; won = false; lastStep = performance.now(); updateGameUI();
  }
  function toggleGame() {
    wake();
    if (gameState === 'running') gameState = 'paused';
    else { if (gameState === 'over') resetGame(); gameState = 'running'; lastStep = performance.now(); }
    updateGameUI();
  }
  function turn(x,y) {
    if (!powered || mode !== 'snake') return;
    if (gameState === 'over') resetGame();
    if (gameState === 'idle') { gameState = 'running'; lastStep = performance.now(); updateGameUI(); }
    if (nextDirection || (x === -direction.x && y === -direction.y)) return;
    nextDirection = {x,y};
  }
  function newFood() {
    const free = [];
    for (let y=0;y<12;y++) for (let x=0;x<24;x++) if (!snake.some(s => s.x===x && s.y===y)) free.push({x,y});
    food = free[Math.floor(Math.random()*free.length)] || null;
    if (!food) { won = true; gameState = 'over'; updateGameUI(); }
  }
  function step() {
    if (nextDirection) { direction = nextDirection; nextDirection = null; }
    const head = {x:snake[0].x+direction.x,y:snake[0].y+direction.y};
    const eating = food && head.x===food.x && head.y===food.y;
    const body = eating ? snake : snake.slice(0,-1);
    if (head.x<0 || head.x>=24 || head.y<0 || head.y>=12 || body.some(s => s.x===head.x && s.y===head.y)) {
      gameState = 'over'; tone(150,.25,'square',.18); updateGameUI(); return;
    }
    snake.unshift(head);
    if (eating) {
      score += 10;
      if (score > best) { best = score; write('nokia3310-best',best); }
      tone(880,.07,'square',.18); newFood(); updateGameUI();
    } else snake.pop();
  }
  function statusBar() {
    for(let i=0;i<4;i++) rect(5+i*3,11-(i+1)*2,2,(i+1)*2);
    text('NOKIA',22,5);
    const now = new Date();
    text(String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'),66,5);
    outline(108,5,13,6); rect(121,7,2,2); for(let i=0;i<3;i++) rect(110+i*3,7,2,2);
    rect(4,14,120,1); rect(4,87,120,1);
  }
  function drawSnake(now) {
    text('SNAKE',5,17); text(String(score).padStart(3,'0'),111,17);
    outline(3,23,122,62);
    ctx.globalAlpha=.12;
    for(let y=0;y<12;y++) for(let x=0;x<24;x++) rect(6+x*5,26+y*5,1,1);
    ctx.globalAlpha=1;
    snake.forEach((s,i) => { rect(4+s.x*5,24+s.y*5,4,4); if(i===0) rect(5+s.x*5,25+s.y*5,1,1,LCD); });
    if(food) { const x=5+food.x*5,y=25+food.y*5; rect(x,y,3,3); rect(x+1,y-1,1,1); if(Math.floor(now/500)%2===0) rect(x+3,y-1,1,1); }
    if(gameState==='idle') { rect(24,30,80,27,LCD); centered('SNAKE',32,2); centered('PRESS START',49); }
    if(gameState==='paused' || gameState==='over') { rect(17,38,94,29,LCD); outline(17,38,94,29); centered(gameState==='paused'?'PAUSED':won?'YOU WIN!':'GAME OVER',44); centered(gameState==='paused'?'PRESS TO RESUME':'TRY AGAIN',56); }
    text(gameState==='running'?'PAUSE':gameState==='paused'?'RESUME':'START',5,92); text('2 4 6 8',96,92);
  }
  function wrapMessage(value, width = 28) {
    const lines = [];
    value.split('\n').forEach(part => {
      const chars = Array.from(part);
      if (!chars.length) { lines.push(''); return; }
      while(chars.length) { let count=Math.min(width,chars.length); if(chars.length>width) { const space=chars.slice(0,width+1).lastIndexOf(' '); if(space>10) count=space+1; } lines.push(chars.splice(0,count).join('').trimEnd()); }
    });
    return lines;
  }
  function drawSMS(now) {
    text('SMS',5,18); text(String($('message').value.length).padStart(3,'0')+'/160',95,18);
    text('TO: '+($('recipient').value || '...').slice(0,25),5,28);
    if (now < smsSavedUntil) {
      outline(45,42,38,23); ctx.beginPath(); ctx.moveTo(46,43); ctx.lineTo(64,55); ctx.lineTo(81,43); ctx.strokeStyle=INK; ctx.stroke(); centered('SAVED',73);
    } else if ($('message').value) {
      const lines = wrapMessage($('message').value).slice(-6);
      lines.forEach((line,i) => text(line,7,39+i*8));
    } else { text('TYPE YOUR',8,44); text('MESSAGE...',8,54); if(Math.floor(now/600)%2) rect(8,65,3,5); }
    text('SAVE',5,92); text(uppercase?'ABC':'abc',111,92);
  }
  const notes = [
    [659.25,1,'E5'],[587.33,1,'D5'],[369.99,2,'F#4'],[415.30,2,'G#4'],[554.37,1,'C#5'],[493.88,1,'B4'],[293.66,2,'D4'],[329.63,2,'E4'],[493.88,1,'B4'],[440,1,'A4'],[277.18,2,'C#4'],[329.63,2,'E4'],[440,4,'A4']
  ];
  const beat = 190, ringDuration = notes.reduce((sum,n) => sum+n[1]*beat,0);
  const timeLabel = ms => '0:'+String(Math.floor(ms/1000)).padStart(2,'0');
  function ringUI() { $('ringPlayLabel').textContent=ringPlaying?'Остановить':'Слушать рингтон'; $('ringPlayIcon').textContent=ringPlaying?'■':'▶'; $('equalizer').classList.toggle('playing',ringPlaying); }
  function stopRing(reset = true) {
    ringPlaying=false; clearTimeout(ringTimer); silence(); noteIndex=-1; ringUI();
    $('ringStatus').textContent=reset?'Готов к воспроизведению':'Рингтон завершён';
    if(reset) { $('ringProgress').style.width='0%'; $('ringTime').textContent='0:00 / '+timeLabel(ringDuration); }
    equalizerBars.forEach(bar => bar.style.removeProperty('height'));
  }
  function playNote(index) {
    if(!ringPlaying) return;
    if(index>=notes.length) {
      noteIndex=-1;
      if($('loop').checked) ringTimer=setTimeout(() => { if(!ringPlaying) return; ringStarted=performance.now(); playNote(0); },350);
      else stopRing(false);
      return;
    }
    noteIndex=index;
    const [frequency,units]=notes[index];
    tone(frequency, units*beat/1000*.86,'square',.33);
    ringTimer=setTimeout(() => playNote(index+1),units*beat);
  }
  function startRing() {
    wake(); stopRing(); setSound(true);
    ringPlaying=true; ringStarted=performance.now(); ringUI(); $('ringStatus').textContent='Сейчас играет'; playNote(0);
  }
  function drawRingtone(now) {
    text('RINGTONE',5,18); text('MONO',108,18);
    centered(ringPlaying && noteIndex>=0 ? notes[noteIndex][2] : 'NOKIA TUNE',30);
    for(let i=0;i<13;i++) { const h=ringPlaying && noteIndex>=0 ? 7+Math.floor((Math.sin(now/125+i*.7+noteIndex)*.5+.5)*30) : 5+Math.floor((Math.sin(i*1.7)*.5+.5)*12); rect(7+i*9,77-h,6,h); }
    if(ringPlaying) { const progress=Math.min(1,(now-ringStarted)/ringDuration); rect(5,82,Math.floor(118*progress),1); }
    text(ringPlaying?'STOP':'PLAY',5,92); text(soundEnabled?'SOUND ON':'SILENT',92,92);
  }
  function draw(now) {
    rect(0,0,128,100,LCD);
    if(!powered) return;
    statusBar();
    if(mode==='snake') drawSnake(now);
    else if(mode==='sms') drawSMS(now);
    else drawRingtone(now);
  }
  function changeMode(value) {
    if(value===mode) { wake(); return; }
    if(gameState==='running') { gameState='paused'; updateGameUI(); }
    stopRing(); mode=value; wake(); multi.key='';
    document.querySelectorAll('[data-mode]').forEach(button => { const selected=button.dataset.mode===mode; button.classList.toggle('active',selected); button.setAttribute('aria-pressed',String(selected)); });
    ['snake','sms','ringtone'].forEach(name => $('panel-'+name).hidden=name!==mode);
    canvas.setAttribute('aria-label',({snake:'Пиксельный экран. Змейка. Стрелки — движение, пробел — начать или пауза.',sms:'Пиксельный экран с предпросмотром SMS. Текст можно вводить в поле Сообщение или кнопками телефона.',ringtone:'Пиксельный визуализатор классического рингтона.'})[mode]);
  }
  function syncDraft() {
    const message=$('message');
    if(message.value.length>160) message.value=message.value.slice(0,160);
    $('messageCount').textContent=message.value.length+' / 160';
    write('nokia3310-draft',message.value); write('nokia3310-recipient',$('recipient').value);
    smsSavedUntil=0; $('smsStatus').textContent='Только в этом браузере. Без отправки.';
  }
  function saveSMS(event) {
    if(event) event.preventDefault();
    wake();
    if(!$('recipient').value.trim()) { $('smsStatus').textContent='Укажите имя или номер получателя.'; $('recipient').focus(); return; }
    if(!$('message').value.trim()) { $('smsStatus').textContent='Сначала напишите пару слов.'; $('message').focus(); return; }
    const saved=write('nokia3310-saved-sms',JSON.stringify({to:$('recipient').value,text:$('message').value}));
    if(saved) { smsSavedUntil=performance.now()+2200; $('smsStatus').textContent='SMS сохранено в этом браузере. Не отправлено.'; toast('Сообщение сохранено. Всё важное — в нескольких словах.'); tone(740,.12,'sine',.4); }
    else { $('smsStatus').textContent='Хранилище недоступно. Текст останется до закрытия страницы.'; toast('Браузер не разрешил сохранить сообщение.'); }
  }
  function typeSMS(key) {
    const field=$('message'), groups={'1':'. ,?!1','2':'abc2','3':'def3','4':'ghi4','5':'jkl5','6':'mno6','7':'pqrs7','8':'tuv8','9':'wxyz9','0':' 0','*':'.?!,'};
    if(key==='#') { uppercase=!uppercase; multi.key=''; toast(uppercase?'Заглавные буквы':'Строчные буквы'); return; }
    const group=groups[key]; if(!group) return;
    const now=performance.now();
    const cycling=multi.key===key && now-multi.time<900 && field.selectionStart===multi.pos+1 && field.selectionEnd===multi.pos+1;
    const start=cycling?multi.pos:field.selectionStart, end=cycling?multi.pos+1:field.selectionEnd;
    if(!cycling && field.value.length-(end-start)>=160) { toast('Все 160 символов уже на месте.'); return; }
    const index=cycling?(multi.index+1)%group.length:0;
    const letter=uppercase?group[index].toUpperCase():group[index];
    field.setRangeText(letter,start,end,'end'); syncDraft(); multi={key,time:now,index,pos:start};
  }
  function deleteSMS() {
    const field=$('message'), start=field.selectionStart, end=field.selectionEnd;
    if(start!==end) field.setRangeText('',start,end,'end');
    else if(start>0) { const previous=Array.from(field.value.slice(0,start)).pop(); field.setRangeText('',start-previous.length,start,'end'); }
    multi.key=''; syncDraft();
  }
  function setVolume(value) {
    volume=Math.max(0,Math.min(1,value)); $('volume').value=Math.round(volume*100); $('volumeValue').textContent=Math.round(volume*100)+'%';
    if(masterGain) masterGain.gain.setTargetAtTime(soundEnabled?volume*.11:0,audioContext.currentTime,.02);
  }
  function phoneKey(key) {
    const button=[...document.querySelectorAll('[data-key]')].find(item => item.dataset.key===key);
    if(button) { button.classList.add('pressed'); setTimeout(() => button.classList.remove('pressed'),130); }
    if(!powered) { toast('Включите телефон кнопкой на верхнем торце.'); return; }
    keyTone(key);
    if(mode==='snake') { const directions={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]}; if(directions[key]) turn(...directions[key]); else if(key==='5') toggleGame(); else if(key==='0') resetGame(); }
    else if(mode==='sms') typeSMS(key);
    else { if(key==='5') ringPlaying?stopRing():startRing(); if(key==='2') setVolume(volume+.1); if(key==='8') setVolume(volume-.1); }
  }
  function select() { if(!powered) { wake(); return; } if(mode==='snake') toggleGame(); else if(mode==='sms') saveSMS(); else ringPlaying?stopRing():startRing(); }
  function clear() { if(!powered) return; if(mode==='snake') { if(gameState==='running') { gameState='paused'; updateGameUI(); } else resetGame(); } else if(mode==='sms') deleteSMS(); else stopRing(); }
  function rocker(up) {
    if(!powered) return;
    if(mode==='snake') turn(0,up?-1:1);
    else if(mode==='ringtone') setVolume(volume+(up?.1:-.1));
    else { const field=$('message'), position=Math.max(0,Math.min(field.value.length,field.selectionStart+(up?-28:28))); field.focus({preventScroll:true}); field.setSelectionRange(position,position); multi.key=''; }
  }
  document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click',() => changeMode(button.dataset.mode)));
  document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click',() => phoneKey(button.dataset.key)));
  document.querySelectorAll('[data-speed]').forEach(button => button.addEventListener('click',() => {
    speed=Number(button.dataset.speed);
    document.querySelectorAll('[data-speed]').forEach(item => { const selected=item===button; item.classList.toggle('selected',selected); item.setAttribute('aria-pressed',String(selected)); });
  }));
  document.querySelectorAll('[data-message]').forEach(button => button.addEventListener('click',() => {
    const field=$('message'), insert=(field.value && !/\s$/.test(field.value)?' ':'')+button.dataset.message;
    if(field.value.length+insert.length>160) { toast('Не хватает места: максимум 160 символов.'); return; }
    field.value+=insert; field.focus({preventScroll:true}); field.setSelectionRange(field.value.length,field.value.length); multi.key=''; syncDraft();
  }));
  $('soundToggle').addEventListener('click',() => setSound(!soundEnabled));
  $('gamePlay').addEventListener('click',toggleGame);
  $('gameReset').addEventListener('click',() => { wake(); resetGame(); });
  $('selectKey').addEventListener('click',select);
  $('clearKey').addEventListener('click',clear);
  $('rockerUp').addEventListener('click',() => rocker(true));
  $('rockerDown').addEventListener('click',() => rocker(false));
  $('powerKey').addEventListener('click',() => {
    powered=!powered;
    if(!powered) { if(gameState==='running') { gameState='paused'; updateGameUI(); } stopRing(); silence(); }
    $('powerKey').setAttribute('aria-label',powered?'Выключить телефон':'Включить телефон'); toast(powered?'Снова на связи.':'Телефон выключен. Нажмите верхнюю кнопку, чтобы включить.');
  });
  $('smsForm').addEventListener('submit',saveSMS);
  $('message').addEventListener('input',() => { multi.key=''; wake(); syncDraft(); });
  $('recipient').addEventListener('input',syncDraft);
  $('ringPlay').addEventListener('click',() => ringPlaying?stopRing():startRing());
  $('volume').addEventListener('input',event => setVolume(Number(event.target.value)/100));
  document.addEventListener('keydown',event => {
    if(event.ctrlKey || event.metaKey || event.altKey || event.target.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
    if(!powered) return;
    const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if(mode==='snake' && arrows[event.key]) { event.preventDefault(); turn(...arrows[event.key]); return; }
    if(event.key===' ' && event.target.tagName!=='BUTTON' && event.target.tagName!=='A') { event.preventDefault(); if(!event.repeat) select(); return; }
    if(mode==='snake' && event.key.toLowerCase()==='r') { event.preventDefault(); resetGame(); return; }
    if(event.key==='Escape') { clear(); return; }
    if(/^[0-9*#]$/.test(event.key)) { event.preventDefault(); if(!event.repeat) phoneKey(event.key); }
  });
  document.addEventListener('visibilitychange',() => { if(document.hidden) { if(gameState==='running') { gameState='paused'; updateGameUI(); } if(ringPlaying) stopRing(); } });
  $('message').value=read('nokia3310-draft').slice(0,160);
  $('recipient').value=read('nokia3310-recipient').slice(0,24);
  $('messageCount').textContent=$('message').value.length+' / 160';
  resetGame();
  let lastPaint=0;
  function frame(now) {
    if(powered && mode==='snake' && gameState==='running' && now-lastStep>=speed) { step(); lastStep=now; }
    if(now-lastPaint>32) {
      draw(now); lastPaint=now;
      if(ringPlaying) {
        const elapsed=Math.min(ringDuration,now-ringStarted);
        $('ringProgress').style.width=(elapsed/ringDuration*100)+'%';
        $('ringTime').textContent=timeLabel(elapsed)+' / '+timeLabel(ringDuration);
        equalizerBars.forEach((bar,i) => { const height=noteIndex<0?5:7+(Math.sin(now/130+i*.8+noteIndex)*.5+.5)*43; bar.style.height=height+'px'; });
      }
    }
    requestAnimationFrame(frame);
  }
  draw(performance.now()); requestAnimationFrame(frame);
})();
