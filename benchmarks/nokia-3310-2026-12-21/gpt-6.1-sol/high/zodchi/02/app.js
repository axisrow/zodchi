const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
let mode = 'snake', soundOn = false, audioContext, musicTimer, musicPlaying = false, musicGeneration = 0;
let volume = .4, best = 0;
try { best = Number(localStorage.getItem('replay-best')) || 0; } catch (_) {}
let snake, food, direction, nextDirection, score, gameState = 'ready', speed = 145, gameTimer;
let message = '', sent = false, lastKey = '', lastKeyTime = 0, cycle = 0;
const gridW = 26, gridH = 12;
const textMap = {'1':'. ,!?1','2':'абвг2','3':'дежз3','4':'ийкл4','5':'мноп5','6':'рсту6','7':'фхцч7','8':'шщъы8','9':'ьэюя9','0':'0+'};
function audio() {
  if (!audioContext) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; audioContext = new C(); }
  if (audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}
function tone(freq, duration = .065, gain = .035) {
  if (!soundOn) return;
  const ctx = audio(); if (!ctx) return;
  const osc = ctx.createOscillator(), amp = ctx.createGain();
  osc.type = 'square'; osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain * volume, ctx.currentTime);
  amp.gain.exponentialRampToValueAtTime(.0001, ctx.currentTime + duration);
  osc.connect(amp); amp.connect(ctx.destination); osc.start(); osc.stop(ctx.currentTime + duration);
}
function setSound(value) {
  soundOn = value; $('#sound-button').setAttribute('aria-pressed', String(value));
  $('#sound-button span').textContent = value ? 'Звук включён' : 'Звук выключен';
  $('#sound-button').title = value ? 'Выключить звук' : 'Включить звук';
  if (value) audio(); else stopMusic();
}
$('#sound-button').addEventListener('click', () => { setSound(!soundOn); tone(740); });
function spawnFood() {
  const empty = [];
  for (let y=0;y<gridH;y++) for(let x=0;x<gridW;x++) if(!snake.some(p=>p.x===x && p.y===y)) empty.push({x,y});
  food = empty.length ? empty[Math.floor(Math.random()*empty.length)] : null;
}
function resetGame() {
  clearInterval(gameTimer); snake = [{x:11,y:6},{x:10,y:6},{x:9,y:6},{x:8,y:6},{x:8,y:7},{x:7,y:7},{x:6,y:7}];
  direction = {x:1,y:0}; nextDirection = {...direction}; score = 0; gameState = 'ready'; food = {x:19,y:4}; updateScore();
}
function updateScore() {
  $('#score').textContent = String(score).padStart(3,'0'); $('#best').textContent = String(best).padStart(3,'0');
}
function drawGame() {
  if(mode !== 'snake') return;
  const canvas = $('#snake-canvas'); if(!canvas) return;
  const ctx = canvas.getContext('2d'); ctx.clearRect(0,0,156,72);
  ctx.fillStyle = '#344327';
  snake.forEach((p,i)=>{ ctx.fillRect(p.x*6+1,p.y*6+1,5,5); if(i===0){ctx.clearRect(p.x*6+3,p.y*6+2,1,1);} });
  if(food){ctx.fillRect(food.x*6+2,food.y*6+1,3,5);ctx.fillRect(food.x*6+1,food.y*6+2,5,3);}
  $('#lcd-score').textContent = String(score).padStart(3,'0');
  let overlay = $('#game-overlay');
  if(gameState==='running'){if(overlay)overlay.remove();}
  else {
    if(!overlay){overlay=document.createElement('div');overlay.id='game-overlay';overlay.className='lcd-overlay';$('#lcd-content').append(overlay);}
    overlay.innerHTML = gameState==='ready' ? 'SNAKE II<small>Нажми «Играть»</small>' : gameState==='paused' ? 'ПАУЗА<small>5 — продолжить</small>' : gameState==='won' ? 'ПОБЕДА!<small>Весь экран твой</small>' : 'ИГРА ОКОНЧЕНА<small>Счёт: '+score+' · Ещё раз?</small>';
  }
  $('#soft-label').textContent = gameState==='running' ? 'Пауза' : gameState==='paused' ? 'Далее' : 'Играть';
  $('#play-button').innerHTML = '<span>'+(gameState==='running'?'Поставить на паузу':gameState==='paused'?'Продолжить игру':gameState==='over'||gameState==='won'?'Попробовать ещё раз':'Начать игру')+'</span><span>'+(gameState==='running'?'Ⅱ':'↗')+'</span>';
}
function endGame(won=false){
  gameState=won?'won':'over'; clearInterval(gameTimer); tone(won?1047:180,.3); drawGame();
}
function tick(){
  direction={...nextDirection}; const head={x:snake[0].x+direction.x,y:snake[0].y+direction.y};
  const eating=food && head.x===food.x && head.y===food.y;
  const body=eating?snake:snake.slice(0,-1);
  if(head.x<0||head.x>=gridW||head.y<0||head.y>=gridH||body.some(p=>p.x===head.x&&p.y===head.y)){endGame();return;}
  snake.unshift(head);
  if(eating){ score+=10; if(score>best){best=score;try{localStorage.setItem('replay-best',String(best));}catch(_){}} updateScore(); tone(880,.09); spawnFood(); if(!food){endGame(true);return;} }
  else snake.pop();
  drawGame();
}
function toggleGame(){
  if(mode!=='snake') return;
  if(gameState==='running'){gameState='paused';clearInterval(gameTimer);}
  else {if(gameState==='over'||gameState==='won')resetGame();gameState='running';clearInterval(gameTimer);gameTimer=setInterval(tick,speed);}
  drawGame();
}
function turn(name){
  if(mode!=='snake')return;
  const dirs={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}}; const d=dirs[name]; if(!d)return;
  if(gameState!=='running')toggleGame();
  if(d.x!==-direction.x||d.y!==-direction.y)nextDirection=d;
}
function renderScreen(){
  const content=$('#lcd-content'); $('#lcd-bottom-right').textContent='Назад';
  if(mode==='snake'){
    content.innerHTML='<div class="snake-title"><b>SNAKE II</b><span id="lcd-score">000</span></div><canvas id="snake-canvas" width="156" height="72" aria-label="Игровое поле Змейки"></canvas>';
    drawGame();
  } else if(mode==='sms'){
    $('#soft-label').textContent='Отправить';
    if(sent){content.innerHTML='<div class="sent-screen"><b>✓</b>Сообщение<br>в прошлом!</div>';return;}
    content.innerHTML='<div class="lcd-heading"></div><div class="lcd-message"></div>';
    $('.lcd-heading').textContent='Кому: '+($('#recipient').value||'Другу');
    $('.lcd-message').textContent=message||'Написать сообщение…';
    if(!message)$('.lcd-message').classList.add('lcd-empty');
  }else{
    $('#soft-label').textContent=musicPlaying?'Стоп':'Играть';
    content.innerHTML='<div class="lcd-heading">♫ Nokia tune</div><div class="lcd-bars '+(musicPlaying?'playing':'')+'">'+Array.from({length:16},(_,i)=>'<i style="--height:'+(15+((i*17+9)%43))+'px;--delay:-'+(i*.11)+'s"></i>').join('')+'</div><div style="font-size:8px;text-align:center">'+(musicPlaying?'Воспроизведение…':'Классический рингтон')+'</div>';
  }
}
function switchMode(next){
  if(next===mode)return;
  if(gameState==='running'){gameState='paused';clearInterval(gameTimer);}
  stopMusic(); mode=next;
  $$('.tab').forEach(t=>{const active=t.dataset.mode===mode;t.classList.toggle('active',active);t.setAttribute('aria-selected',String(active));});
  ['snake','sms','ringtone'].forEach(m=>$('#'+m+'-panel').hidden=m!==mode);
  renderScreen();tone(620);
}
$$('.tab').forEach(t=>t.addEventListener('click',()=>switchMode(t.dataset.mode)));
$$('.tab').forEach((t,i)=>t.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();const tabs=$$('.tab');const next=tabs[(i+(e.key==='ArrowRight'?1:2))%3];next.focus();switchMode(next.dataset.mode);}}));
$('#play-button').addEventListener('click',toggleGame);
$$('[data-direction]').forEach(b=>b.addEventListener('click',()=>turn(b.dataset.direction)));
$$('[data-speed]').forEach(b=>b.addEventListener('click',()=>{speed=Number(b.dataset.speed);$$('[data-speed]').forEach(x=>x.classList.toggle('selected',x===b));if(gameState==='running'){clearInterval(gameTimer);gameTimer=setInterval(tick,speed);}tone(550);}));
function updateMessage(value){
  message=value.slice(0,160);sent=false;$('#message').value=message;$('#character-count').textContent=message.length+' / 160';
  $('#sms-feedback').textContent='Это маленькая машина времени. SMS никуда не отправляется.';
  if(mode==='sms')renderScreen();
}
$('#message').addEventListener('input',e=>{lastKey='';updateMessage(e.target.value);});
$('#recipient').addEventListener('input',()=>{sent=false;if(mode==='sms')renderScreen();});
function sendMessage(){
  if(!message.trim()){$('#sms-feedback').textContent='Сначала напиши пару слов.';$('#message').focus();return;}
  if(!$('#recipient').value.trim()){$('#sms-feedback').textContent='А кому отправим воспоминание?';$('#recipient').focus();return;}
  sent=true;$('#sms-feedback').textContent='Доставлено в воспоминания. Настоящее SMS не отправлялось.';renderScreen();tone(784,.15);setTimeout(()=>tone(1047,.2),160);
}
$('#send-button').addEventListener('click',sendMessage);
function typeKey(key){
  const now=Date.now();
  if(key==='#'||key==='back'){lastKey='';updateMessage(message.slice(0,-1));return;}
  if(key==='*'){lastKey='';updateMessage(message+' ');return;}
  const letters=textMap[key];if(!letters)return;
  const repeated=lastKey===key&&now-lastKeyTime<900&&message.length>0;
  cycle=repeated?(cycle+1)%letters.length:0;
  if(repeated)updateMessage(message.slice(0,-1)+letters[cycle]);else updateMessage(message+letters[cycle]);
  lastKey=key;lastKeyTime=now;
}
function phoneKey(key){
  tone(480+((Number(key)||0)*35));
  if(mode==='snake'){
    const directions={'2':'up','4':'left','6':'right','8':'down',up:'up',down:'down'};
    if(directions[key])turn(directions[key]);
    else if(key==='5'||key==='call')toggleGame();
    else if(key==='back'){resetGame();drawGame();}
  }else if(mode==='sms'){
    if(key==='call')sendMessage();else typeKey(key);
  }else if(key==='call'||key==='5'){toggleMusic();}
  else if(key==='back')stopMusic();
}
$$('[data-key]').forEach(b=>b.addEventListener('click',()=>phoneKey(b.dataset.key)));
window.addEventListener('keydown',e=>{
  if(e.target.matches('input,textarea,button')||$('#help-dialog').open)return;
  const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
  if(mode==='snake'&&map[e.key]){e.preventDefault();turn(map[e.key]);}
  else if(mode==='snake'&&e.code==='Space'){e.preventDefault();toggleGame();}
  else if(/^[0-9*#]$/.test(e.key)){e.preventDefault();phoneKey(e.key);}
});
$$('.swatch').forEach(b=>b.addEventListener('click',()=>{$('#phone').dataset.color=b.dataset.color;$$('.swatch').forEach(s=>{s.classList.toggle('active',s===b);s.setAttribute('aria-pressed',String(s===b));});}));
const melody=[[1318.51,.14],[1174.66,.14],[739.99,.28],[830.61,.28],[1108.73,.14],[987.77,.14],[587.33,.28],[659.25,.28],[987.77,.14],[880,.14],[554.37,.28],[659.25,.28],[880,.56],[0,.25]];
function musicUI(){
  $('#visualizer').classList.toggle('playing',musicPlaying);
  $('#ringtone-button').innerHTML='<span>'+(musicPlaying?'Остановить рингтон':'Послушать рингтон')+'</span><span>'+(musicPlaying?'■':'▷')+'</span>';
  $('#track-status').textContent=musicPlaying?'СЕЙЧАС ИГРАЕТ':'ГОТОВ К ПРОСЛУШИВАНИЮ';
  if(mode==='ringtone')renderScreen();
}
function stopMusic(){
  musicPlaying=false;musicGeneration++;clearTimeout(musicTimer);musicUI();
}
function toggleMusic(){
  if(musicPlaying){stopMusic();return;}
  setSound(true);if(!audio()){ $('#track-status').textContent='АУДИО НЕДОСТУПНО';return; }
  musicPlaying=true;const generation=++musicGeneration;musicUI();let index=0;
  function playNote(){
    if(!musicPlaying||generation!==musicGeneration)return;
    if(index>=melody.length){stopMusic();return;}
    const [freq,duration]=melody[index++];if(freq)tone(freq,duration*.92,.17);
    musicTimer=setTimeout(playNote,duration*1000);
  }playNote();
}
$('#visualizer').innerHTML=Array.from({length:35},(_,i)=>'<i style="--height:'+(20+((i*31+17)%62))+'px;--delay:-'+(i*.087)+'s"></i>').join('');
$('#ringtone-button').addEventListener('click',toggleMusic);
$('#volume').addEventListener('input',e=>{volume=Number(e.target.value)/100;$('#volume-value').textContent=e.target.value+'%';});
$('#help-button').addEventListener('click',()=>{if(gameState==='running'){gameState='paused';clearInterval(gameTimer);drawGame();}stopMusic();$('#help-dialog').showModal();});
$('#close-help').addEventListener('click',()=>$('#help-dialog').close());
$('#help-dialog').addEventListener('click',e=>{if(e.target===$('#help-dialog')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(gameState==='running'){gameState='paused';clearInterval(gameTimer);drawGame();}stopMusic();}});
resetGame();renderScreen();

