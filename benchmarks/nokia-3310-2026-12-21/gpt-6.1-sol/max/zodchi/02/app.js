(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const lcd = $('lcd');
  const ctx = lcd.getContext('2d');
  const visual = $('ring-visual');
  const vctx = visual.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const BG = '#b5c78b', INK = '#2c4029', FAINT = '#95aa6e';
  const MODES = ['snake', 'sms', 'ring'];
  let mode = 'snake', menuOpen = false, menuIndex = 0;
  let soundEnabled = false, audio = null, master = null, toastTimer;
  let best = 0;
  try { const saved = Number(localStorage.getItem('3310-snake-best')); if (Number.isFinite(saved)) best = Math.max(0, saved); } catch (_) {}
  const game = { status: 'ready', score: 0, snake: [], dir: {x: 1, y: 0}, next: {x: 1, y: 0}, food: null, timer: null, won: false };
  const COLS = 22, ROWS = 10, CELL = 7;
  const sms = { upper: false, lastKey: '', lastAt: 0, tap: 0, scroll: 0, sentUntil: 0 };
  const keyMap = { '1': '.,!?1', '2': 'абвг2', '3': 'дежз3', '4': 'ийкл4', '5': 'мноп5', '6': 'рсту6', '7': 'фхцч7', '8': 'шщъы8', '9': 'ьэюя9', '0': ' ', '*': '.,!?' };
  const tune = [['E5',1],['D5',1],['F#4',2],['G#4',2],['C#5',1],['B4',1],['D4',2],['E4',2],['B4',1],['A4',1],['C#4',2],['E4',2],['A4',4]];
  const UNIT = .21;
  const DURATION = tune.reduce((sum, note) => sum + note[1] * UNIT, 0) + .3;
  const ring = { playing: false, started: 0, progress: 0, loop: false, nodes: [] };
  const glyphs = {
    ' ': [0,0,0,0,0,0,0], 'А': [14,17,17,31,17,17,17], 'Б': [31,16,16,30,17,17,30], 'В': [30,17,17,30,17,17,30], 'Г': [31,16,16,16,16,16,16], 'Д': [6,10,10,10,10,31,17], 'Е': [31,16,16,30,16,16,31], 'Ё': [10,0,31,16,30,16,31], 'Ж': [21,21,21,14,21,21,21], 'З': [14,17,1,6,1,17,14], 'И': [17,17,19,21,25,17,17], 'Й': [10,4,17,19,21,25,17], 'К': [17,18,20,24,20,18,17], 'Л': [7,9,9,9,17,17,17], 'М': [17,27,21,21,17,17,17], 'Н': [17,17,17,31,17,17,17], 'О': [14,17,17,17,17,17,14], 'П': [31,17,17,17,17,17,17], 'Р': [30,17,17,30,16,16,16], 'С': [14,17,16,16,16,17,14], 'Т': [31,4,4,4,4,4,4], 'У': [17,17,17,15,1,17,14], 'Ф': [4,14,21,21,21,14,4], 'Х': [17,17,10,4,10,17,17], 'Ц': [17,17,17,17,17,31,1], 'Ч': [17,17,17,15,1,1,1], 'Ш': [21,21,21,21,21,21,31], 'Щ': [21,21,21,21,21,31,1], 'Ъ': [24,8,8,14,9,9,14], 'Ы': [17,17,17,25,21,21,25], 'Ь': [16,16,16,30,17,17,30], 'Э': [14,17,1,7,1,17,14], 'Ю': [18,21,21,29,21,21,18], 'Я': [15,17,17,15,5,9,17],
    'D': [30,17,17,17,17,17,30], 'F': [31,16,16,30,16,16,16], 'G': [14,17,16,23,17,17,15], 'I': [14,4,4,4,4,4,14], 'J': [7,2,2,2,18,18,12], 'L': [16,16,16,16,16,16,31], 'N': [17,25,25,21,19,19,17], 'Q': [14,17,17,17,21,18,13], 'R': [30,17,17,30,20,18,17], 'S': [15,16,16,14,1,1,30], 'U': [17,17,17,17,17,17,14], 'V': [17,17,17,17,17,10,4], 'W': [17,17,17,21,21,27,17], 'Z': [31,1,2,4,8,16,31],
    '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14], '2': [14,17,1,2,4,8,31], '3': [30,1,1,14,1,1,30], '4': [2,6,10,18,31,2,2], '5': [31,16,16,30,1,1,30], '6': [14,16,16,30,17,17,14], '7': [31,1,2,4,8,8,8], '8': [14,17,17,14,17,17,14], '9': [14,17,17,15,1,1,14], '.': [0,0,0,0,0,6,6], ',': [0,0,0,0,6,4,8], ':': [0,4,4,0,4,4,0], '-': [0,0,0,31,0,0,0], '!': [4,4,4,4,4,0,4], '?': [14,17,1,2,4,0,4], '/': [1,1,2,4,8,16,16], '+': [0,4,4,31,4,4,0], '#': [10,31,10,10,31,10,0], '*': [0,21,14,31,14,21,0]
  };
  const aliases = { A:'А', B:'В', C:'С', E:'Е', H:'Н', K:'К', M:'М', O:'О', P:'Р', T:'Т', X:'Х', Y:'У' };
  Object.entries(aliases).forEach(([a,b]) => { glyphs[a] = glyphs[b]; });
  const pad = n => String(n).padStart(3, '0');
  function text(value, x, y, scale = 1, color = INK) {
    ctx.fillStyle = color; x = Math.round(x); y = Math.round(y);
    for (const char of String(value).toUpperCase()) {
      const rows = glyphs[char] || glyphs['?'];
      rows.forEach((bits, row) => { for (let col = 0; col < 5; col++) if (bits & (1 << (4 - col))) ctx.fillRect(x + col * scale, y + row * scale, scale, scale); });
      x += 6 * scale;
    }
  }
  function centered(value, y, scale = 1, color = INK) { text(value, Math.floor((168 - (String(value).length * 6 - 1) * scale) / 2), y, scale, color); }
  function statusBar() {
    ctx.fillStyle = INK;
    [2,4,6,8].forEach((h,i) => ctx.fillRect(5+i*3, 13-h, 2, h));
    centered('NOKIA', 5);
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(146.5, 4.5, 16, 8);
    ctx.fillRect(164, 7, 2, 3); ctx.fillRect(149, 7, 11, 3); ctx.fillRect(5, 17, 158, 1);
  }
  function softkeys(left, right) { ctx.fillStyle = FAINT; ctx.fillRect(5, 111, 158, 1); text(left, 6, 117); text(right, 163 - right.length * 6, 117); }
  function drawFood(x, y) { ctx.fillStyle = INK; ctx.fillRect(x+2,y+1,3,5); ctx.fillRect(x+1,y+2,5,3); ctx.fillRect(x+4,y-1,2,1); }
  function drawReady() {
    centered('ЗМЕЙКА', 26, 2);
    const path = [[0,3],[1,3],[2,3],[2,2],[2,1],[3,1],[4,1],[5,1],[5,2],[5,3],[6,3],[7,3],[8,3],[8,2],[8,1],[9,1]];
    ctx.fillStyle = INK; path.forEach(([x,y]) => ctx.fillRect(38+x*8, 44+y*8, 7, 7));
    ctx.fillStyle = BG; ctx.fillRect(114,53,2,2); ctx.fillStyle = INK; ctx.fillRect(117,56,5,1); drawFood(134,71);
    centered('РЕКОРД ' + pad(best), 94); softkeys('МЕНЮ', 'ИГРАТЬ');
  }
  function drawGame() {
    if (game.status === 'ready') { drawReady(); return; }
    text('ЗМЕЙКА', 7, 23); const scoreText = pad(game.score); text(scoreText, 163-scoreText.length*6, 23);
    ctx.strokeStyle = INK; ctx.strokeRect(5.5,33.5,157,72);
    ctx.fillStyle = '#a5b97c';
    for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++) ctx.fillRect(10+x*CELL,38+y*CELL,1,1);
    if (game.food) drawFood(7+game.food.x*CELL,35+game.food.y*CELL);
    game.snake.forEach((part,i) => { ctx.fillStyle = INK; ctx.fillRect(8+part.x*CELL,36+part.y*CELL,i ? 5 : 6,i ? 5 : 6); });
    const head = game.snake[0];
    if (head) { ctx.fillStyle = BG; const hx=8+head.x*CELL, hy=36+head.y*CELL; if(game.dir.x){const ex=game.dir.x>0?hx+4:hx+1;ctx.fillRect(ex,hy+1,1,1);ctx.fillRect(ex,hy+4,1,1);}else{const ey=game.dir.y>0?hy+4:hy+1;ctx.fillRect(hx+1,ey,1,1);ctx.fillRect(hx+4,ey,1,1);} }
    if (game.status === 'paused' || game.status === 'over') {
      ctx.fillStyle = BG; ctx.fillRect(13,56,142,32); ctx.strokeStyle = INK; ctx.strokeRect(13.5,56.5,141,31);
      centered(game.status === 'paused' ? 'ПАУЗА' : game.won ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА', 62);
      centered(game.status === 'paused' ? '5 - ПРОДОЛЖИТЬ' : 'СЧЁТ ' + pad(game.score), 77);
    }
    softkeys('МЕНЮ', game.status === 'playing' ? 'ПАУЗА' : game.status === 'paused' ? 'ДАЛЕЕ' : 'ЕЩЁ РАЗ');
  }
  function wrap(value, width) {
    const lines = [''];
    for (const char of String(value)) { if (char.charCodeAt(0) === 10) { lines.push(''); continue; } if (lines[lines.length-1].length >= width) lines.push(''); lines[lines.length-1] += char; }
    return lines;
  }
  function drawSMS(now) {
    centered('СООБЩЕНИЕ', 24);
    if (now < sms.sentUntil) {
      ctx.strokeStyle=INK; ctx.lineWidth=2; ctx.strokeRect(53,45,62,34);
      ctx.fillStyle=INK; for(let i=0;i<15;i++){ctx.fillRect(54+i*2,47+i,2,2);ctx.fillRect(112-i*2,47+i,2,2);}
      centered('ОТПРАВЛЕНО',94); softkeys('МЕНЮ','ЕЩЁ'); return;
    }
    text(('КОМУ: ' + ($('sms-to').value || '...')).slice(0,26),7,37);
    const body = $('sms-text').value;
    const lines = wrap(body || 'ВАШЕ СООБЩЕНИЕ...',25);
    const start = Math.max(0,lines.length-6-Math.min(sms.scroll,Math.max(0,lines.length-6)));
    lines.slice(start,start+6).forEach((line,i) => text(line,8,49+i*9,1,body?INK:FAINT));
    const count = String(body.length) + '/160'; text(count,163-count.length*6,103,1,FAINT); softkeys('СТЕРЕТЬ','ОТПР.');
  }
  function drawRing(now) {
    centered('МЕЛОДИЯ',24);
    ctx.fillStyle = INK;
    for(let i=0;i<18;i++) { const motion = ring.playing ? now*.011 : 0; const height=Math.round(7+Math.abs(Math.sin(i*.72+motion)*Math.cos(i*.3+motion*.35))*39); ctx.fillRect(16+i*8,89-height,5,height); }
    centered('NOKIA TUNE',98); softkeys('МЕНЮ',ring.playing?'СТОП':'ИГРАТЬ');
  }
  function drawMenu() {
    centered('МЕНЮ',25,2);
    ['ЗМЕЙКА','СООБЩЕНИЯ','МЕЛОДИЯ'].forEach((label,i) => { if(i===menuIndex){ctx.fillStyle=INK;ctx.fillRect(8,46+i*19,152,16);} text(label,15,51+i*19,1,i===menuIndex?BG:INK);text(i+1,146,51+i*19,1,i===menuIndex?BG:INK); });
    softkeys('НАЗАД','ВЫБРАТЬ');
  }
  function renderLCD(now = performance.now()) {
    ctx.fillStyle=BG;ctx.fillRect(0,0,168,128);statusBar();
    if(menuOpen)drawMenu();else if(mode==='snake')drawGame();else if(mode==='sms')drawSMS(now);else drawRing(now);
  }
  function announce(message) { $('screen-announcement').textContent = message; }
  function toast(message) { clearTimeout(toastTimer); $('toast').textContent=message;$('toast').classList.add('visible');toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2800); }
  function flash(element) { if(!element)return;element.classList.add('is-pressed');setTimeout(()=>element.classList.remove('is-pressed'),140); }
  function updateGameUI() {
    $('score').textContent=pad(game.score);$('best').textContent=pad(best);
    const labels={ready:'Начать игру',playing:'Пауза',paused:'Продолжить',over:'Ещё раз'};
    const messages={ready:'Готовы побить свой рекорд?',playing:'Пробел или 5 — сделать передышку.',paused:'Не спешите. Змейка подождёт.',over:game.won?'Весь экран ваш. Вот это партия!':'Ещё одна попытка? Вы уже близко.'};
    $('snake-play-label').textContent=labels[game.status];$('snake-play-icon').setAttribute('href',game.status==='playing'?'#i-pause':'#i-play');$('game-status').textContent=messages[game.status];
    if(mode==='snake'){lcd.setAttribute('aria-label','Змейка. '+messages[game.status]+' Счёт '+game.score);announce(messages[game.status]+' Счёт '+game.score);}
  }
  function newFood() {
    const free=[];for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(!game.snake.some(p=>p.x===x&&p.y===y))free.push({x,y});
    return free.length?free[Math.floor(Math.random()*free.length)]:null;
  }
  function startSnake() {
    menuOpen=false;clearInterval(game.timer);
    if(game.status!=='paused'){game.score=0;game.won=false;game.snake=[{x:8,y:4},{x:7,y:4},{x:6,y:4},{x:5,y:4}];game.dir={x:1,y:0};game.next={x:1,y:0};game.food=newFood();}
    game.status='playing';game.timer=setInterval(tick,165);updateGameUI();renderLCD();
  }
  function pauseSnake() { if(game.status!=='playing')return;clearInterval(game.timer);game.timer=null;game.status='paused';updateGameUI();renderLCD(); }
  function toggleSnake() { menuOpen=false;if(game.status==='playing')pauseSnake();else startSnake(); }
  function finishGame(won=false) {
    clearInterval(game.timer);game.timer=null;game.status='over';game.won=won;updateGameUI();beep(won?880:140,.18);
    $('phone-device').classList.add('bump');setTimeout(()=>$('phone-device').classList.remove('bump'),260);renderLCD();
  }
  function tick() {
    game.dir={...game.next};const head={x:game.snake[0].x+game.dir.x,y:game.snake[0].y+game.dir.y};
    const eating=game.food&&head.x===game.food.x&&head.y===game.food.y;const body=eating?game.snake:game.snake.slice(0,-1);
    if(head.x<0||head.x>=COLS||head.y<0||head.y>=ROWS||body.some(p=>p.x===head.x&&p.y===head.y)){finishGame();return;}
    game.snake.unshift(head);
    if(eating){game.score+=10;beep(740,.055);if(game.score>best){best=game.score;try{localStorage.setItem('3310-snake-best',String(best));}catch(_){}}game.food=newFood();if(!game.food){finishGame(true);return;}updateGameUI();}else game.snake.pop();
    renderLCD();
  }
  function turn(direction) {
    const dirs={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};const next=dirs[direction];
    if(game.status!=='playing')startSnake();if(next.x===-game.dir.x&&next.y===-game.dir.y)return;game.next=next;
  }
  function resetTap() { sms.lastKey='';sms.tap=0;sms.lastAt=0; }
  function updateSMS() { $('sms-count').textContent=$('sms-text').value.length+' / 160';renderLCD(); }
  function multiTap(key) {
    const input=$('sms-text'), chars=keyMap[key];if(!chars)return;
    const now=performance.now(),repeat=key!=='0'&&sms.lastKey===key&&now-sms.lastAt<850&&input.value.length>0;
    if(repeat){sms.tap=(sms.tap+1)%chars.length;const char=sms.upper?chars[sms.tap].toUpperCase():chars[sms.tap];input.value=input.value.slice(0,-1)+char;}
    else{if(input.value.length>=160){toast('В одном сообщении — до 160 символов.');return;}sms.tap=0;input.value+=sms.upper?chars[0].toUpperCase():chars[0];}
    sms.lastKey=key;sms.lastAt=now;sms.scroll=0;sms.sentUntil=0;updateSMS();
  }
  function sendSMS(event) {
    if(event)event.preventDefault();const to=$('sms-to').value.trim(),body=$('sms-text').value.trim();
    if(!to){toast('Кому передадим привет?');$('sms-to').focus();return;}
    if(!body){toast('Добавьте пару слов в сообщение.');$('sms-text').focus();return;}
    try{let sent=JSON.parse(localStorage.getItem('3310-messages')||'[]');if(!Array.isArray(sent))sent=[];sent.push({to,text:body});localStorage.setItem('3310-messages',JSON.stringify(sent.slice(-10)));}catch(_){}
    sms.sentUntil=performance.now()+2400;resetTap();$('sms-status').textContent='Демо: сообщение для «'+to+'» сохранено.';toast('Сообщение сохранено. Настоящая SMS не отправлялась.');announce('Демонстрационное сообщение сохранено.');beep(880,.1);renderLCD();
  }
  function getAudio() {
    if(audio){if(audio.state==='suspended')audio.resume().catch(()=>{});return audio;}
    const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return null;
    try{audio=new Audio();master=audio.createGain();master.gain.value=soundEnabled?Number($('volume').value)/100:0;master.connect(audio.destination);if(audio.state==='suspended')audio.resume().catch(()=>{});return audio;}catch(_){audio=null;return null;}
  }
  function setSound(enabled) {
    if(enabled&&!getAudio()){toast('Этот браузер не поддерживает синтез звука.');enabled=false;}
    soundEnabled=enabled;if(master)master.gain.setTargetAtTime(enabled?Number($('volume').value)/100:0,audio.currentTime,.025);
    $('sound-toggle').setAttribute('aria-pressed',String(enabled));$('sound-icon').setAttribute('href',enabled?'#i-sound':'#i-muted');$('sound-label').textContent=enabled?'Звук включён':'Без звука';
  }
  function voice(hz,duration,when,level=.12) {
    if(!audio||!master)return null;const osc=audio.createOscillator(),gain=audio.createGain();osc.type='square';osc.frequency.value=hz;
    gain.gain.setValueAtTime(.0001,when);gain.gain.exponentialRampToValueAtTime(level,when+.008);gain.gain.setValueAtTime(level,when+Math.max(.009,duration-.025));gain.gain.exponentialRampToValueAtTime(.0001,when+duration);
    osc.connect(gain);gain.connect(master);osc.start(when);osc.stop(when+duration+.01);osc.onended=()=>{osc.disconnect();gain.disconnect();};return osc;
  }
  function beep(hz,duration) { if(!soundEnabled)return;const ac=getAudio();if(ac)voice(hz,duration,ac.currentTime,.06); }
  function frequency(note) { const names=['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'];return 440*Math.pow(2,((Number(note.slice(-1))+1)*12+names.indexOf(note.slice(0,-1))-69)/12); }
  function timeLabel(seconds) { const value=Math.floor(seconds);return Math.floor(value/60)+':'+String(value%60).padStart(2,'0'); }
  function updateRingUI() {
    $('ring-play-label').textContent=ring.playing?'Остановить':'Слушать рингтон';$('ring-play-icon').setAttribute('href',ring.playing?'#i-stop':'#i-play');
    const percent=Math.round(ring.progress*100);$('ring-progress').style.width=percent+'%';$('ring-progress-track').setAttribute('aria-valuenow',String(percent));$('ring-time').textContent=timeLabel(ring.progress>=1?Math.ceil(DURATION):ring.progress*DURATION);
  }
  function stopRing(finished=false) { ring.playing=false;ring.nodes.forEach(node=>{try{node.stop();}catch(_){}});ring.nodes=[];ring.progress=finished?1:0;updateRingUI(); }
  function startRing() {
    stopRing();menuOpen=false;setSound(true);const ac=getAudio();ring.playing=true;ring.started=performance.now();ring.progress=0;
    if(ac){let cursor=ac.currentTime+.03;tune.forEach(([note,beats])=>{const duration=beats*UNIT;const node=voice(frequency(note),duration*.87,cursor);if(node)ring.nodes.push(node);cursor+=duration;});}
    updateRingUI();announce('Воспроизводится классический рингтон.');renderLCD();
  }
  function toggleRing() { if(ring.playing)stopRing();else startRing(); }
  function adjustVolume(change) { $('volume').value=Math.min(100,Math.max(0,Number($('volume').value)+change));$('volume').dispatchEvent(new Event('input')); }
  function drawVisualizer(now) {
    vctx.fillStyle='#edf2e2';vctx.fillRect(0,0,560,136);
    const phase=ring.playing?now*.009:0;
    for(let i=0;i<36;i++){const envelope=.3+.7*Math.sin(Math.PI*(i+1)/37);const wave=Math.abs(Math.sin(i*1.61+phase)*Math.cos(i*.29+phase*.45));const height=Math.round(10+wave*(ring.playing?106:73)*envelope);vctx.fillStyle=ring.playing?'#718b51':'#a7ba88';vctx.fillRect(11+i*15,Math.round((136-height)/2),8,height);}
  }
  function setMode(next) {
    if(mode==='snake'&&game.status==='playing')pauseSnake();if(mode==='ring'&&next!=='ring')stopRing();mode=next;menuOpen=false;menuIndex=MODES.indexOf(next);
    document.querySelectorAll('[data-mode]').forEach(tab=>{const active=tab.dataset.mode===next;tab.classList.toggle('is-active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;});
    MODES.forEach(name=>{$('panel-'+name).hidden=name!==next;});$('mode-number').textContent='0'+(menuIndex+1)+' / 03';
    lcd.setAttribute('aria-label','Пиксельный экран. '+({snake:'Змейка',sms:'Составление SMS',ring:'Визуализатор рингтона'}[next]));
    resetTap();updateGameUI();renderLCD();if(next==='ring'){drawVisualizer(performance.now());updateRingUI();}
  }
  function openMenu() { if(game.status==='playing')pauseSnake();if(ring.playing)stopRing();menuIndex=MODES.indexOf(mode);menuOpen=true;renderLCD();announce('Меню: 1 — Змейка, 2 — сообщения, 3 — мелодия.'); }
  function phoneConfirm() {
    if(menuOpen){setMode(MODES[menuIndex]);return;}if(mode==='snake')toggleSnake();else if(mode==='sms'){if(performance.now()<sms.sentUntil){sms.sentUntil=0;$('sms-text').value='';updateSMS();}else sendSMS();}else toggleRing();
  }
  function phoneBack() {
    if(menuOpen){menuOpen=false;renderLCD();return;}
    if(mode==='sms'&&$('sms-text').value.length){$('sms-text').value=$('sms-text').value.slice(0,-1);sms.sentUntil=0;resetTap();updateSMS();}else openMenu();
  }
  function navigate(direction) {
    if(menuOpen){menuIndex=(menuIndex+(['up','left'].includes(direction)?2:1))%3;renderLCD();return;}
    if(mode==='snake')turn(direction);else if(mode==='sms'){sms.scroll=Math.max(0,Math.min(Math.max(0,wrap($('sms-text').value,25).length-6),sms.scroll+(['up','left'].includes(direction)?1:-1)));renderLCD();}else adjustVolume(['up','right'].includes(direction)?10:-10);
  }
  function handleNumber(key) {
    beep(440+(Number(key)||0)*35,.035);
    if(menuOpen){if(['1','2','3'].includes(key))setMode(MODES[Number(key)-1]);return;}
    if(mode==='sms'){if(key==='#'){sms.upper=!sms.upper;resetTap();toast(sms.upper?'Заглавные буквы':'Строчные буквы');}else multiTap(key);return;}
    if(key==='#'){openMenu();return;}if(key==='*'){setSound(!soundEnabled);return;}
    if(mode==='snake'){const dirs={'2':'up','4':'left','6':'right','8':'down'};if(dirs[key])turn(dirs[key]);else if(key==='5')toggleSnake();}
    else{if(key==='5')toggleRing();else if(key==='2')adjustVolume(10);else if(key==='8')adjustVolume(-10);else if(key==='0')$('ring-loop').click();}
  }
  const numberButtons={};
  document.querySelectorAll('.number-key').forEach(button=>{numberButtons[button.dataset.key]=button;button.addEventListener('click',()=>{flash(button);handleNumber(button.dataset.key);});});
  document.querySelectorAll('[data-mode]').forEach(tab=>tab.addEventListener('click',()=>setMode(tab.dataset.mode)));
  document.querySelector('.mode-tabs').addEventListener('keydown',event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();event.stopPropagation();let index=MODES.indexOf(mode);index=event.key==='Home'?0:event.key==='End'?2:(index+(event.key==='ArrowRight'?1:2))%3;setMode(MODES[index]);$('tab-'+MODES[index]).focus();});
  document.querySelectorAll('[data-dir]').forEach(button=>button.addEventListener('click',()=>navigate(button.dataset.dir)));
  $('phone-select').addEventListener('click',()=>{flash($('phone-select'));beep(620,.035);phoneConfirm();});
  $('phone-back').addEventListener('click',()=>{flash($('phone-back'));beep(400,.035);phoneBack();});
  $('phone-up').addEventListener('click',()=>navigate('up'));$('phone-down').addEventListener('click',()=>navigate('down'));
  lcd.addEventListener('click',phoneConfirm);$('snake-play').addEventListener('click',toggleSnake);
  $('hero-start').addEventListener('click',()=>{setMode('snake');if(game.status!=='playing')startSnake();if(window.innerWidth<650)$('phone-device').scrollIntoView({block:'center',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});});
  $('sms-to').addEventListener('input',()=>{sms.sentUntil=0;renderLCD();});$('sms-text').addEventListener('input',()=>{resetTap();sms.scroll=0;sms.sentUntil=0;updateSMS();});$('panel-sms').addEventListener('submit',sendSMS);
  $('sound-toggle').addEventListener('click',()=>{setSound(!soundEnabled);if(soundEnabled)beep(660,.055);});
  $('ring-play').addEventListener('click',toggleRing);$('ring-loop').addEventListener('click',()=>{ring.loop=!ring.loop;$('ring-loop').setAttribute('aria-pressed',String(ring.loop));$('ring-loop').classList.toggle('is-on',ring.loop);});
  $('volume').addEventListener('input',()=>{$('volume-value').textContent=$('volume').value+'%';if(master)master.gain.setTargetAtTime(soundEnabled?Number($('volume').value)/100:0,audio.currentTime,.02);});
  const help=$('help-dialog');
  $('help-open').addEventListener('click',()=>{pauseSnake();if(ring.playing)stopRing();help.showModal();});$('help-close').addEventListener('click',()=>help.close());$('help-done').addEventListener('click',()=>help.close());help.addEventListener('click',event=>{if(event.target===help){const rect=help.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)help.close();}});
  document.addEventListener('keydown',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||help.open)return;const target=event.target;if(['INPUT','TEXTAREA','SELECT'].includes(target.tagName)||target.isContentEditable)return;
    const key=event.key;if(target.closest('button,a')&&(key==='Enter'||key===' '))return;if(event.repeat&&(key===' '||key==='Enter'||mode==='sms'))return;
    let handled=true;const arrows={ArrowUp:['up','2'],ArrowDown:['down','8'],ArrowLeft:['left','4'],ArrowRight:['right','6']};
    if(arrows[key]){navigate(arrows[key][0]);flash(numberButtons[arrows[key][1]]);}
    else if(key===' '||key==='Enter'){phoneConfirm();flash($('phone-select'));}
    else if(key==='Escape'||key==='Backspace'||key.toLowerCase()==='c'){phoneBack();flash($('phone-back'));}
    else if(key.length===1&&'0123456789*#'.includes(key)){handleNumber(key);flash(numberButtons[key]);}else handled=false;
    if(handled)event.preventDefault();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseSnake();if(ring.playing)stopRing();}});
  $('ring-duration').textContent=timeLabel(Math.ceil(DURATION));$('ring-end').textContent=timeLabel(Math.ceil(DURATION));
  setMode('snake');updateSMS();updateRingUI();drawVisualizer(0);
  let lastDraw=0;
  function frame(now) {
    if(ring.playing){ring.progress=Math.min(1,(now-ring.started)/(DURATION*1000));if(ring.progress>=1){if(ring.loop)startRing();else stopRing(true);}}
    if(now-lastDraw>65){renderLCD(now);if(mode==='ring'){drawVisualizer(now);updateRingUI();}lastDraw=now;}
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
