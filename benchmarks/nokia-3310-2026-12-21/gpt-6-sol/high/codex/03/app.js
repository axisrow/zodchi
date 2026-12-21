const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const modes = ['home', 'snake', 'sms', 'ringtone'];
const numbers = {home:'01', snake:'02', sms:'03', ringtone:'04'};
const labels = {home:['МЕНЮ','ИМЕНА'], snake:['СТАРТ','НАЗАД'], sms:['ОТПР.','НАЗАД'], ringtone:['ИГРАТЬ','НАЗАД']};
let mode = 'home';
function setMode(next) {
  if (!modes.includes(next)) return;
  if (mode === 'snake' && next !== 'snake' && gameState === 'running') pauseGame();
  if (mode === 'ringtone' && next !== 'ringtone') stopRingtone();
  mode = next;
  $$('.mode-item').forEach(button => {
    const active = button.dataset.mode === mode;
    button.classList.toggle('active', active);
    if (active) button.setAttribute('aria-current','page');
    else button.removeAttribute('aria-current');
  });
  $$('.lcd-view').forEach(view => view.hidden = view.dataset.screen !== mode);
  $$('.feature-view').forEach(view => view.hidden = view.dataset.panel !== mode);
  $('#panel-index').textContent = `${numbers[mode]} / 04`;
  $('#soft-left').textContent = labels[mode][0];
  $('#soft-right').textContent = labels[mode][1];
  if (mode === 'snake') drawSnake();
}
$$('[data-mode]').forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
$$('[data-go]').forEach(button => button.addEventListener('click', () => setMode(button.dataset.go)));
$('.brand').addEventListener('click', event => {event.preventDefault(); setMode('home');});
function updateClock() {
  const now = new Date();
  $('#lcd-time').textContent = `${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`;
}
updateClock();
setInterval(updateClock, 30000);

// Змейка на сетке монохромного экрана.
const canvas = $('#snake-canvas');
const ctx = canvas.getContext('2d');
const cell = 12, cols = canvas.width/cell, rows = canvas.height/cell;
let snake = [{x:7,y:6},{x:6,y:6},{x:5,y:6}];
let food = {x:13,y:6};
let direction = {x:1,y:0}, nextDirection = {x:1,y:0};
let gameTimer = null, gameState = 'ready', score = 0, best = 0;
try {best = Number(localStorage.getItem('nokia3310-snake-best')) || 0;} catch (_) {}
const formatScore = value => String(value).padStart(3,'0');
function syncScore() {
  $('#screen-score').textContent = formatScore(score);
  $('#panel-score').textContent = formatScore(score);
  $('#panel-best').textContent = formatScore(best);
}
function placeFood() {
  const empty = [];
  for (let y=0;y<rows;y++) for (let x=0;x<cols;x++) {
    if (!snake.some(part => part.x===x && part.y===y)) empty.push({x,y});
  }
  if (!empty.length) {endGame(true); return;}
  food = empty[Math.floor(Math.random()*empty.length)];
}
function drawSnake() {
  ctx.fillStyle = '#a7b895'; ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle = 'rgba(42,65,48,.1)';
  for (let y=0;y<rows;y++) for (let x=0;x<cols;x++) ctx.fillRect(x*cell+5,y*cell+5,2,2);
  ctx.fillStyle = '#283e32'; ctx.fillRect(food.x*cell+2,food.y*cell+2,cell-4,cell-4);
  snake.forEach((part,index) => {
    ctx.fillStyle = index===0 ? '#253c31' : '#385641';
    ctx.fillRect(part.x*cell+1,part.y*cell+1,cell-2,cell-2);
    if (index===0) {ctx.fillStyle='#a7b895';ctx.fillRect(part.x*cell+7,part.y*cell+3,2,2);}
  });
}
function showGameOverlay(title,subtitle) {
  $('#game-overlay').replaceChildren();
  const strong = document.createElement('strong'), span = document.createElement('span');
  strong.textContent=title; span.textContent=subtitle;
  $('#game-overlay').append(strong,span);
  $('#game-overlay').hidden=false;
}
function resetGame() {
  snake=[{x:7,y:6},{x:6,y:6},{x:5,y:6}];
  direction={x:1,y:0}; nextDirection={x:1,y:0}; score=0;
  placeFood(); syncScore(); drawSnake();
}
function startGame() {
  if (gameState==='running') {pauseGame();return;}
  if (gameState!=='paused') resetGame();
  gameState='running'; $('#game-overlay').hidden=true;
  $('#game-button').innerHTML='ПАУЗА <span>Ⅱ</span>';
  clearInterval(gameTimer); gameTimer=setInterval(tickGame,145);
}
function pauseGame() {
  if (gameState!=='running') return;
  clearInterval(gameTimer); gameTimer=null; gameState='paused';
  showGameOverlay('ПАУЗА','НАЖМИТЕ СТАРТ');
  $('#game-button').innerHTML='ПРОДОЛЖИТЬ <span>▶</span>';
}
function endGame(won=false) {
  clearInterval(gameTimer); gameTimer=null; gameState='over';
  showGameOverlay(won?'ПОБЕДА!':'ИГРА ОКОНЧЕНА',`СЧЁТ ${formatScore(score)} · ЕЩЁ РАЗ?`);
  $('#game-button').innerHTML='ИГРАТЬ СНОВА <span>↻</span>';
}
function tickGame() {
  direction=nextDirection;
  const head={x:snake[0].x+direction.x,y:snake[0].y+direction.y};
  const eating=head.x===food.x && head.y===food.y;
  const body=eating?snake:snake.slice(0,-1);
  if (head.x<0||head.x>=cols||head.y<0||head.y>=rows||body.some(part=>part.x===head.x&&part.y===head.y)) {endGame();return;}
  snake.unshift(head);
  if (eating) {
    score+=10;
    if (score>best) {best=score;try {localStorage.setItem('nokia3310-snake-best',String(best));} catch (_) {}}
    syncScore(); placeFood();
  } else snake.pop();
  drawSnake();
}
function steer(name) {
  if (mode!=='snake') return;
  const vectors={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
  const vector=vectors[name]; if (!vector) return;
  if (gameState==='ready'||gameState==='over') startGame();
  if (vector.x===-direction.x&&vector.y===-direction.y) return;
  nextDirection=vector;
}
$('#game-button').addEventListener('click',startGame);
$$('[data-direction]').forEach(button=>button.addEventListener('click',()=>steer(button.dataset.direction)));
syncScore(); drawSnake();

// Черновик синхронизирован с экраном. Клавиши телефона используют многократное нажатие.
const smsTo=$('#sms-to'), smsText=$('#sms-text');
const smsGroups={'1':'.,?!','2':'АБВГ','3':'ДЕЖЗ','4':'ИЙКЛ','5':'МНОП','6':'РСТУ','7':'ФХЦЧ','8':'ШЩЪЫ','9':'ЬЭЮЯ','0':' '};
let lastTap={key:'',time:0,index:0};
function syncSms() {
  const value=smsText.value;
  $('#screen-recipient').textContent=smsTo.value.trim()||'НЕ УКАЗАН';
  $('#screen-message').textContent=value||'Ваше сообщение появится здесь';
  $('#screen-count').textContent=`${value.length}/160`;
  $('#sms-limit').textContent=`${value.length} / 160`;
  $('#screen-sms-status').textContent=value?'ЧЕРНОВИК':'ПУСТО';
}
function tapSms(key) {
  if (key==='*') {smsText.value=smsText.value.slice(0,-1);lastTap.key='';}
  else if (key==='#') {if (smsText.value.length<160) smsText.value+='#';lastTap.key='';}
  else {
    const group=smsGroups[key]; if (!group) return;
    const now=Date.now();
    const repeating=key!=='0'&&key===lastTap.key&&now-lastTap.time<900&&smsText.value.length>0;
    if (repeating) {
      lastTap.index=(lastTap.index+1)%group.length;
      smsText.value=smsText.value.slice(0,-1)+group[lastTap.index];
    } else if (smsText.value.length<160) {lastTap.index=0;smsText.value+=group[0];}
    lastTap.key=key;lastTap.time=now;
  }
  syncSms(); smsText.focus(); smsText.setSelectionRange(smsText.value.length,smsText.value.length);
}
smsTo.addEventListener('input',syncSms);
smsText.addEventListener('input',()=>{lastTap.key='';syncSms();});
$('#sms-form').addEventListener('submit',event=>{
  event.preventDefault();
  const to=smsTo.value.trim(), message=smsText.value.trim();
  if (!to||!message) {$('#sms-feedback').textContent='Укажите получателя и напишите сообщение.';(!to?smsTo:smsText).focus();return;}
  $('#outbox').hidden=false;
  $('#outbox-text').textContent=`Кому: ${to} — ${message}`;
  $('#sms-feedback').textContent='Сообщение добавлено в отправленные.';
  smsText.value='';syncSms();
  $('#screen-sms-status').textContent='ОТПРАВЛЕНО ✓';
  $('#screen-message').textContent='Сообщение отправлено!';
  lastTap.key='';
});
syncSms();

// Фраза из Gran Vals звучит через Web Audio; индекс ноты управляет визуализацией.
const melody=[['E5',.26],['D5',.26],['F#4',.49],['G#4',.49],['C#5',.26],['B4',.26],['D4',.49],['E4',.49],['B4',.26],['A4',.26],['C#4',.49],['E4',.49],['A4',.68]];
const frequencies={E5:659.25,D5:587.33,'F#4':369.99,'G#4':415.30,'C#5':554.37,B4:493.88,D4:293.66,E4:329.63,A4:440,'C#4':277.18};
const totalDuration=melody.reduce((sum,item)=>sum+item[1],0);
let audioContext=null,ringTimer=null,activeOscillator=null,ringIndex=0,elapsed=0,playing=false,ringRequest=0;
const visualBars=Array.from({length:31},(_,i)=>{const bar=document.createElement('i');bar.style.height=`${10+Math.abs(Math.sin(i*1.77)*Math.cos(i*.49))*55}px`;$('#wave-bars').append(bar);return bar;});
const screenBars=Array.from({length:22},(_,i)=>{const bar=document.createElement('i');bar.style.height=`${6+Math.abs(Math.sin(i*1.45))*16}px`;$('#screen-visualizer').append(bar);return bar;});
$('#volume').addEventListener('input',()=>$('#volume-value').textContent=`${$('#volume').value}%`);
function stopNote() {
  if (activeOscillator) {try {activeOscillator.stop();} catch (_) {} activeOscillator.disconnect();activeOscillator=null;}
}
function animateWave(noteIndex) {
  visualBars.forEach((bar,i)=>{
    bar.style.height=`${11+Math.abs(Math.sin(i*.9+noteIndex*1.8)*Math.cos(i*.37-noteIndex))*58}px`;
    bar.style.background=i<=(elapsed/totalDuration)*visualBars.length?'#e8754f':'#527b62';
  });
  screenBars.forEach((bar,i)=>bar.style.height=`${5+Math.abs(Math.sin(i*1.1+noteIndex*1.5))*31}px`);
  $('#wave-progress').style.width=`${Math.min(100,elapsed/totalDuration*100)}%`;
  $('#wave-time').textContent=`00:${String(Math.floor(elapsed)).padStart(2,'0')}`;
}
function playNextNote() {
  if (!playing) return;
  if (ringIndex>=melody.length) {stopRingtone(true);return;}
  const [name,duration]=melody[ringIndex];stopNote();
  if (audioContext&&Number($('#volume').value)>0) {
    const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
    oscillator.type='square';oscillator.frequency.value=frequencies[name];
    const level=Number($('#volume').value)/100*.09;
    gain.gain.setValueAtTime(.001,audioContext.currentTime);
    gain.gain.linearRampToValueAtTime(level,audioContext.currentTime+.012);
    gain.gain.setValueAtTime(level,audioContext.currentTime+duration*.75);
    gain.gain.linearRampToValueAtTime(.001,audioContext.currentTime+duration*.92);
    oscillator.connect(gain).connect(audioContext.destination);oscillator.start();activeOscillator=oscillator;
  }
  elapsed=melody.slice(0,ringIndex).reduce((sum,item)=>sum+item[1],0);
  animateWave(ringIndex);
  $('#ring-note').textContent=`${name.toUpperCase()} · ${ringIndex+1}/${melody.length}`;
  ringIndex++;ringTimer=setTimeout(playNextNote,duration*1000);
}
async function startRingtone() {
  if (playing) {stopRingtone();return;}
  const request=++ringRequest;
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  if (AudioContextClass) {try {audioContext ||= new AudioContextClass();if (audioContext.state==='suspended') await audioContext.resume();} catch (_) {audioContext=null;}}
  if (request!==ringRequest || mode!=='ringtone') return;
  playing=true;ringIndex=0;elapsed=0;
  $('#ring-button').innerHTML='ОСТАНОВИТЬ <span>■</span>';
  playNextNote();
}
function stopRingtone(finished=false) {
  ringRequest++;
  playing=false;clearTimeout(ringTimer);ringTimer=null;stopNote();
  $('#ring-button').innerHTML='ВОСПРОИЗВЕСТИ <span>▶</span>';
  $('#ring-note').textContent=finished?'ВОСПРОИЗВЕДЕНИЕ ЗАВЕРШЕНО':'ГОТОВ К ВОСПРОИЗВЕДЕНИЮ';
  if (finished) {elapsed=totalDuration;animateWave(melody.length);}
}
$('#ring-button').addEventListener('click',startRingtone);

// Физические кнопки управляют текущим режимом.
$('#left-soft').addEventListener('click',()=>{
  if (mode==='home') setMode('snake');
  else if (mode==='snake') startGame();
  else if (mode==='sms') $('#sms-form').requestSubmit();
  else startRingtone();
});
$('#center-key').addEventListener('click',()=>{
  if (mode==='home') setMode('snake');
  else if (mode==='snake') startGame();
  else if (mode==='ringtone') startRingtone();
  else smsText.focus();
});
$('#right-soft').addEventListener('click',()=>setMode('home'));
$('#end-key').addEventListener('click',()=>{if (mode==='snake') pauseGame();setMode('home');});
$('#call-key').addEventListener('click',()=>{
  if (mode==='sms') $('#sms-form').requestSubmit();
  else if (mode==='ringtone') startRingtone();
  else if (mode==='snake') startGame();
  else setMode('sms');
});
$$('[data-key]').forEach(button=>button.addEventListener('click',()=>{
  const key=button.dataset.key;
  if (mode==='snake') {const directions={'2':'up','4':'left','6':'right','8':'down'};if (directions[key]) steer(directions[key]);}
  else if (mode==='sms') tapSms(key);
  else if (key==='#') {setMode('ringtone');startRingtone();}
  else if (mode==='home') setMode(key==='2'?'snake':'sms');
}));
document.addEventListener('keydown',event=>{
  if (event.target instanceof HTMLInputElement||event.target instanceof HTMLTextAreaElement) return;
  if (mode==='snake') {
    const directions={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right','2':'up','4':'left','6':'right','8':'down'};
    if (directions[event.key]) {event.preventDefault();steer(directions[event.key]);}
    if (event.code==='Space') {event.preventDefault();startGame();}
  }
});
