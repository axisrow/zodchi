(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const state = { mode: 'snake' };
  const phoneBody = $('#screenBody');
  const screenTemplates = {
    home: () => '<div class="home-screen"><div class="home-logo">NOKIA</div><div class="home-sub">Выберите режим ниже</div><div class="home-line"></div></div>',
    snake: () => '<div class="screen-game"><div class="game-title">ЗМЕЙКА <span id="screenGameScore">000</span></div><canvas id="snakeCanvas" width="168" height="84" aria-label="Игра Змейка"></canvas><div class="game-message" id="screenGameMessage">НАЖМИ СТАРТ</div></div>',
    sms: () => '<div class="screen-sms"><div class="screen-heading"><span>НОВОЕ SMS</span><span>✉</span></div><div class="recipient">Кому: <span id="screenRecipient">—</span></div><div class="sms-copy" id="screenSmsCopy">Текст сообщения...</div></div>',
    ringtone: () => '<div class="screen-ringtone"><div class="ring-title">ВХОДЯЩИЙ ЗВОНОК</div><div class="screen-bars"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div><div class="ring-note" id="screenRingNote">NOKIA TUNE</div></div>'
  };

  function renderScreen(mode = state.mode) {
    state.mode = mode;
    phoneBody.innerHTML = screenTemplates[mode]();
    $('#screenLeftKey').textContent = mode === 'snake' ? 'Пауза' : mode === 'sms' ? 'Опции' : mode === 'ringtone' ? 'Стоп' : 'Меню';
    $('#screenRightKey').textContent = mode === 'home' ? 'Выбор' : 'Выход';
    if (mode === 'snake') snake.draw();
    if (mode === 'sms') updateSmsScreen();
    if (mode === 'ringtone') updateRingScreen('READY');
  }
  function selectMode(mode) { $$('.mode-tab').forEach(tab => tab.classList.toggle('active', tab.dataset.mode === mode)); $$('.control-panel').forEach(panel => panel.classList.toggle('active', panel.dataset.panel === mode)); renderScreen(mode); if (mode !== 'ringtone') ringtone.stop(); }
  $$('.mode-tab').forEach(tab => tab.addEventListener('click', () => selectMode(tab.dataset.mode)));

  function updateClock() {
    const now = new Date();
    $('#screenTime').textContent = now.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    $('#dateStamp').textContent = now.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' }).replace('.', '').toUpperCase();
  }
  updateClock(); window.setInterval(updateClock, 1000);
  function pressKey(button) { if (!button) return; button.classList.add('pressed'); window.setTimeout(() => button.classList.remove('pressed'), 120); }
  function phoneAction(action) {
    if (action === 'back' || action === 'end') selectMode('home');
    if (action === 'answer') selectMode('ringtone');
    if (action === 'select') { if (state.mode === 'snake') snake.toggle(); if (state.mode === 'ringtone') ringtone.toggle(); }
    if (['up', 'down', 'left', 'right'].includes(action) && state.mode === 'snake') snake.setDirection(action);
  }
  $$('.phone-key,.nav-key').forEach(button => button.addEventListener('click', () => { pressKey(button); if (button.dataset.action) phoneAction(button.dataset.action); if (button.dataset.digit && state.mode === 'sms') appendSmsDigit(button.dataset.digit); }));
  document.addEventListener('keydown', event => {
    const keyMap = { ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right', Enter:'select', Escape:'back' };
    if (keyMap[event.key] && document.activeElement.tagName !== 'TEXTAREA' && document.activeElement.tagName !== 'INPUT') { event.preventDefault(); phoneAction(keyMap[event.key]); pressKey($(`[data-action="${keyMap[event.key]}"]`)); }
    if (state.mode === 'snake' && [' ', 'w', 'a', 's', 'd'].includes(event.key.toLowerCase()) && document.activeElement.tagName !== 'TEXTAREA' && document.activeElement.tagName !== 'INPUT') { event.preventDefault(); if (event.key === ' ') snake.toggle(); else snake.setDirection({ w:'up', a:'left', s:'down', d:'right' }[event.key.toLowerCase()]); }
  });

  const snake = {
    canvas:null, ctx:null, cols:21, rows:10, body:[], food:{ x:14, y:5 }, direction:{ x:1, y:0 }, nextDirection:{ x:1, y:0 }, timer:null, running:false, score:0, high:Number(localStorage.getItem('nokia3310-highscore') || 0), speed:1,
    init() { $('#highScoreValue').textContent = String(this.high).padStart(3, '0'); this.reset(); },
    reset() { this.stop(); this.body=[{x:5,y:5},{x:4,y:5},{x:3,y:5}]; this.food={x:15,y:5}; this.direction={x:1,y:0}; this.nextDirection={x:1,y:0}; this.score=0; this.speed=1; this.updateStats(); this.draw(); },
    start() { if (this.running) return; this.running=true; this.schedule(); $('#startSnake').innerHTML='<span class="button-icon">Ⅱ</span> Пауза'; this.setMessage(''); this.draw(); },
    stop() { this.running=false; if (this.timer) window.clearTimeout(this.timer); this.timer=null; $('#startSnake').innerHTML='<span class="button-icon">▶</span> Начать игру'; },
    toggle() { this.running ? this.stop() : this.start(); this.draw(); },
    schedule() { if (this.running) this.timer=window.setTimeout(() => { this.tick(); this.schedule(); }, Math.max(100,220-(this.speed-1)*18)); },
    setDirection(dir) { const opposites={up:'down',down:'up',left:'right',right:'left'}; const currentDir=this.direction.y ? (this.direction.y>0?'down':'up') : (this.direction.x>0?'right':'left'); if (dir && dir !== opposites[currentDir]) this.nextDirection=({up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}})[dir]; },
    tick() { this.direction=this.nextDirection; const head=this.body[0]; const next={x:head.x+this.direction.x,y:head.y+this.direction.y}; if (next.x<0||next.x>=this.cols||next.y<0||next.y>=this.rows||this.body.some(part=>part.x===next.x&&part.y===next.y)){this.gameOver();return;} this.body.unshift(next); if(next.x===this.food.x&&next.y===this.food.y){this.score+=10;this.speed=Math.min(7,1+Math.floor(this.score/40));this.placeFood();this.updateStats();}else this.body.pop(); this.draw(); },
    placeFood() { const open=[]; for(let y=0;y<this.rows;y++) for(let x=0;x<this.cols;x++) if(!this.body.some(part=>part.x===x&&part.y===y)) open.push({x,y}); this.food=open[Math.floor(Math.random()*open.length)]||{x:15,y:5}; },
    gameOver() { this.stop(); if(this.score>this.high){this.high=this.score;localStorage.setItem('nokia3310-highscore',this.high);} this.updateStats(); this.setMessage('ИГРА ОКОНЧЕНА · СТАРТ'); this.draw(); },
    setMessage(message) { const msg=$('#screenGameMessage'); if(msg) msg.textContent=message||(this.running?'':'НАЖМИ СТАРТ'); },
    updateStats() { $('#scoreValue').textContent=String(this.score).padStart(3,'0'); $('#highScoreValue').textContent=String(this.high).padStart(3,'0'); $('#speedValue').textContent=String(this.speed).padStart(2,'0'); const screenScore=$('#screenGameScore'); if(screenScore) screenScore.textContent=String(this.score).padStart(3,'0'); },
    draw() { this.canvas=$('#snakeCanvas'); if(!this.canvas)return; this.ctx=this.canvas.getContext('2d'); const {width,height}=this.canvas; const cellW=width/this.cols,cellH=height/this.rows,ctx=this.ctx; ctx.fillStyle='#9db59c';ctx.fillRect(0,0,width,height);ctx.strokeStyle='rgba(48,67,50,.18)';ctx.lineWidth=1; for(let x=0;x<=this.cols;x++){ctx.beginPath();ctx.moveTo(x*cellW,0);ctx.lineTo(x*cellW,height);ctx.stroke();} for(let y=0;y<=this.rows;y++){ctx.beginPath();ctx.moveTo(0,y*cellH);ctx.lineTo(width,y*cellH);ctx.stroke();} ctx.fillStyle='#304332';ctx.fillRect(this.food.x*cellW+2,this.food.y*cellH+2,cellW-4,cellH-4);ctx.fillRect(this.food.x*cellW+4,this.food.y*cellH+1,cellW-8,2); this.body.forEach((part,index)=>{ctx.fillStyle=index===0?'#203222':'#304332';ctx.fillRect(part.x*cellW+1,part.y*cellH+1,cellW-2,cellH-2);if(index===0){ctx.fillStyle='#9db59c';const eyeX=part.x*cellW+(this.direction.x<0?2:cellW-4);ctx.fillRect(eyeX,part.y*cellH+3,2,2);ctx.fillRect(eyeX,part.y*cellH+cellH-5,2,2);}}); }
  };
  $('#startSnake').addEventListener('click', () => snake.toggle()); $('#resetSnake').addEventListener('click', () => snake.reset()); $$('.direction-pad button').forEach(button => button.addEventListener('click', () => snake.setDirection(button.dataset.direction))); snake.init();

  const smsRecipient=$('#smsRecipient'), smsText=$('#smsText');
  function updateSmsScreen(){const recipient=$('#screenRecipient'),copy=$('#screenSmsCopy');if(recipient)recipient.textContent=smsRecipient.value||'—';if(copy)copy.textContent=smsText.value||'Текст сообщения...';}
  function appendSmsDigit(digit){if(smsText.value.length<160){smsText.value+=digit==='0'?' ':digit;updateSmsForm();}}
  function updateSmsForm(){$('#charCount').textContent=smsText.value.length;updateSmsScreen();$('#smsStatus').textContent='ГОТОВ К ОТПРАВКЕ';$('#smsStatus').classList.remove('sent');}
  smsRecipient.addEventListener('input',updateSmsScreen); smsText.addEventListener('input',updateSmsForm);
  $('#sendSms').addEventListener('click',()=>{$('#smsStatus').textContent='✓ ОТПРАВЛЕНО В 2000-Е';$('#smsStatus').classList.add('sent');if(state.mode==='sms'){const copy=$('#screenSmsCopy');if(copy)copy.textContent='СООБЩЕНИЕ ОТПРАВЛЕНО ✓';}});

  const melody=[['E5',1],['D#5',1],['F#5',2],['G#5',2],['C#5',1],['B4',1],['D5',2],['E5',2],['B4',1],['A4',1],['C#5',2],['E5',2],['A4',4]];
  const frequencies={A4:440,'A#4':466.16,B4:493.88,C5:523.25,'C#5':554.37,D5:587.33,'D#5':622.25,E5:659.25,'F#5':739.99,'G#5':830.61};
  const ringtone={audio:null,timer:null,index:0,playing:false,toggle(){this.playing?this.stop():this.play();},play(){if(this.playing)return;const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx){updateRingScreen('AUDIO N/A');return;}this.audio=this.audio||new AudioCtx();if(this.audio.state==='suspended')this.audio.resume();this.playing=true;this.index=0;$('#playRingtone').innerHTML='<span class="button-icon">Ⅱ</span> Остановить';$('#visualizer').classList.add('active');this.nextNote();},nextNote(){if(!this.playing)return;const[note,beats]=melody[this.index],osc=this.audio.createOscillator(),gain=this.audio.createGain();osc.type='square';osc.frequency.value=frequencies[note];gain.gain.setValueAtTime(.0001,this.audio.currentTime);gain.gain.exponentialRampToValueAtTime(.055,this.audio.currentTime+.015);gain.gain.exponentialRampToValueAtTime(.0001,this.audio.currentTime+beats*.25-.02);osc.connect(gain);gain.connect(this.audio.destination);osc.start();osc.stop(this.audio.currentTime+beats*.25);updateRingScreen(note);this.timer=window.setTimeout(()=>{this.index=(this.index+1)%melody.length;this.nextNote();},beats*250);},stop(){this.playing=false;if(this.timer)window.clearTimeout(this.timer);this.timer=null;$('#visualizer')?.classList.remove('active');$('#playRingtone').innerHTML='<span class="button-icon">▶</span> Слушать рингтон';updateRingScreen('READY');}};
  function updateRingScreen(note){$('#currentNote').textContent=note;const screenNote=$('#screenRingNote');if(screenNote)screenNote.textContent=note==='READY'?'NOKIA TUNE':note+'  ♪';}
  $('#playRingtone').addEventListener('click',()=>ringtone.toggle()); $('#stopRingtone').addEventListener('click',()=>ringtone.stop()); renderScreen('snake');
})();
