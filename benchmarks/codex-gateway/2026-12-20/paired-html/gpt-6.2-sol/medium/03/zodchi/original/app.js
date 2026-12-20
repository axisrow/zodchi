'use strict';
const $ = id => document.getElementById(id);
const modes = [...document.querySelectorAll('.mode')];
const canvas = $('snake');
const ctx = canvas.getContext('2d');
const sms = $('sms');
const labels = ['АБВГ','ДЕЁЖЗ','ИЙКЛ','МНОП','РСТУ','ФХЦЧ','ШЩЪЫ','ЬЭЮЯ'];
const keyNames = ['1','2','3','4','5','6','7','8','9','*','0','#'];
const letters = {'1':'.,!?1','0':' 0','*':'*+-','#':'#'};
for (let n=2;n<=9;n++) letters[n]=labels[n-2]+n;
for (const key of keyNames) {
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'key'; button.dataset.key = key;
  const number = document.createElement('strong'); number.textContent = key;
  const caption = document.createElement('small'); caption.textContent = key === '0' ? 'ПРОБЕЛ' : labels[Number(key)-2] || (key === '1' ? '.,!?' : '');
  button.append(number,caption); $('keys').append(button);
}
const barHeights = [18,31,53,32,70,44,91,65,41,74,45,24,52,30,17];
const bars = barHeights.map(height => {
  const bar = document.createElement('i'); bar.style.height = height + '%'; $('bars').append(bar); return bar;
});
let mode = 'snake', game = 'ready', score = 0, timer, snake, food, dir, queued;
let tap = null, audio, oscillator, toneTimer, toneRun = 0, playing = false;
const cols = 21, rows = 9;
const directions = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
const digitDir = {'2':'up','4':'left','6':'right','8':'down'};
function report(message='') { $('status').textContent = message; }
function draw() {
  ctx.clearRect(0,0,84,36);
  ctx.fillStyle = '#9eb473';
  for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) ctx.fillRect(x*4+1,y*4+1,1,1);
  if(food){ctx.fillStyle='#3d5730'; ctx.fillRect(food[0]*4,food[1]*4,3,3);}
  snake.forEach(([x,y],i) => {ctx.fillStyle=i ? '#4d6637' : '#233b24';ctx.fillRect(x*4,y*4,4,4);});
}
function resetSnake() {
  clearInterval(timer); game='ready'; score=0;
  snake=[[10,4],[9,4],[8,4],[7,4],[7,5],[7,6],[6,6]];
  food=[15,3]; dir=directions.right; queued=null; draw();
}
function tick() {
  dir=queued || dir; queued=null;
  const head=[snake[0][0]+dir[0],snake[0][1]+dir[1]];
  const [x,y]=head;
  const eats=food && x===food[0] && y===food[1];
  if(x<0 || y<0 || x>=cols || y>=rows || snake.slice(0,eats ? snake.length : -1).some(([a,b])=>a===x && b===y)) {
    clearInterval(timer); game='over'; report('Игра окончена. Счёт: '+score+'.'); sync(); return;
  }
  snake.unshift(head);
  if(eats) {
    score++;
    const free=[];
    for(let b=0;b<rows;b++) for(let a=0;a<cols;a++) if(!snake.some(([sx,sy])=>a===sx && b===sy)) free.push([a,b]);
    food=free.length ? free[Math.floor(Math.random()*free.length)] : null;
    if(!food){clearInterval(timer); game='over'; report('Поле заполнено! Счёт: '+score+'.');}
  } else snake.pop();
  draw(); sync();
}
function startSnake() {
  if(game==='running'){clearInterval(timer);game='paused';report('Игра на паузе.');}
  else {if(game!=='paused') resetSnake();game='running';timer=setInterval(tick,160);report();}
  sync();
}
function steer(name) {
  if(mode!=='snake') return;
  if(game==='ready') startSnake();
  if(game!=='running' || queued) return;
  const next=directions[name];
  if(next[0]+dir[0]!==0 || next[1]+dir[1]!==0) queued=next;
}
function sync() {
  const state = mode==='snake' ? [
    'ЗМЕЙКА','СЧЁТ '+String(score).padStart(2,'0'),game==='running' ? 'ПАУЗА' : 'СТАРТ',
    {running:'Пауза',paused:'Продолжить',over:'Играть снова',ready:'Начать игру'}[game]
  ] : mode==='sms' ? ['НОВОЕ SMS',sms.value.length+'/160','ВВОД','Редактировать SMS'] : [
    'МЕЛОДИЯ','NOKIA TUNE',playing ? 'СТОП' : 'ПУСК',playing ? 'Остановить рингтон' : 'Воспроизвести рингтон'
  ];
  ['lcd-title','lcd-left','lcd-right','action-label'].forEach((id,i)=>{$(id).textContent=state[i];});
}
function selectMode(next) {
  if(next===mode) return;
  if(mode==='snake' && game==='running'){clearInterval(timer);game='paused';}
  if(mode==='tone') stopTone();
  tap=null; mode=next; report();
  modes.forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
  for(const name of ['snake','sms','tone']) $(name+'-screen').hidden=name!==mode;
  if(mode==='snake') $('hint').innerHTML='Стрелки или кнопки <kbd>2</kbd> <kbd>4</kbd> <kbd>6</kbd> <kbd>8</kbd> на телефоне.';
  else $('hint').textContent=mode==='sms' ? 'Нажимайте цифру несколько раз для выбора буквы или печатайте прямо на экране. C удаляет символ.' : 'Запустите мелодию: столбики на экране меняются в такт нотам.';
  sync();
}
function smsKey(key) {
  const chars=letters[key]; const now=performance.now();
  let start=sms.selectionStart, end=sms.selectionEnd, index=0;
  if(tap && tap.key===key && now-tap.time<900 && start===end && end===tap.end){start--;index=(tap.index+1)%chars.length;}
  if(sms.value.length-(end-start)>=sms.maxLength){report('Достигнут предел: 160 символов.');return;}
  sms.setRangeText(chars[index],start,end,'end');
  tap={key,index,time:now,end:sms.selectionEnd}; report(); sync();
}
function setBars(note) {
  bars.forEach((bar,i)=>{bar.style.height=(note===undefined ? barHeights[i] : 12+Math.round(86*Math.abs(Math.sin((i+1)*.52+note*.31))*(1-Math.abs(i-7)/19)))+'%';});
}
const melody=[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
function stopTone() {
  toneRun++; clearTimeout(toneTimer); playing=false;
  if(oscillator){try{oscillator.stop();}catch{} oscillator=null;}
  setBars();
}
async function playTone() {
  if(playing){stopTone();report();sync();return;}
  const run=++toneRun;playing=true;sync();
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if(!Audio) throw new Error();
    audio ||= new Audio(); await audio.resume();
  } catch {
    if(run===toneRun){stopTone();report('Звук недоступен в этом браузере.');sync();} return;
  }
  if(run!==toneRun) return;
  report('Воспроизводится Nokia Tune.');
  let step=0;
  function next() {
    if(run!==toneRun) return;
    if(step===melody.length){stopTone();report('Мелодия завершилась.');sync();return;}
    const [note,beats]=melody[step++], length=beats*.15, t=audio.currentTime;
    const osc=audio.createOscillator(), gain=audio.createGain();
    osc.type='triangle';osc.frequency.value=440*2**((note-69)/12);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.17,t+.008);
    gain.gain.setValueAtTime(.17,t+length-.035);gain.gain.linearRampToValueAtTime(0,t+length-.012);
    osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+length);
    osc.onended=()=>{osc.disconnect();gain.disconnect();if(oscillator===osc) oscillator=null;};
    oscillator=osc;setBars(note);toneTimer=setTimeout(next,length*1000);
  }
  next();
}
function action() {
  if(mode==='snake') startSnake();
  else if(mode==='sms') {tap=null;sms.focus();}
  else playTone();
}
modes.forEach(button=>button.addEventListener('click',()=>selectMode(button.dataset.mode)));
$('nav').addEventListener('click',action); $('action').addEventListener('click',action);
$('back').addEventListener('click',()=>{
  if(mode==='snake'){resetSnake();report();sync();}
  else if(mode==='tone'){stopTone();report();sync();}
  else {
    const start=sms.selectionStart,end=sms.selectionEnd;
    if(end>0) sms.setRangeText('',start===end ? start-1 : start,end,'end');
    tap=null;report();sync();
  }
});
$('keys').addEventListener('click',event=>{
  const button=event.target.closest('[data-key]'); if(!button) return;
  const key=button.dataset.key;
  if(mode==='sms') smsKey(key);
  else if(mode==='snake' && digitDir[key]) steer(digitDir[key]);
});
document.querySelectorAll('[data-dir]').forEach(button=>button.addEventListener('click',()=>steer(button.dataset.dir)));
sms.addEventListener('input',()=>{tap=null;report();sync();});
sms.addEventListener('pointerdown',()=>{tap=null;});
document.addEventListener('keydown',event=>{
  if(mode!=='snake' || event.altKey || event.ctrlKey || event.metaKey) return;
  const arrow={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[event.key];
  const dir=arrow || digitDir[event.key];
  if(dir){event.preventDefault();steer(dir);}
});
resetSnake();sync();
