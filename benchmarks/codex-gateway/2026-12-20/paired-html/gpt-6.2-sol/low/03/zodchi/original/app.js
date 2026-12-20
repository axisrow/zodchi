const $ = id => document.getElementById(id);
const canvas = $('pixels'), ctx = canvas.getContext('2d'), sms = $('message');
const modes = ['snake', 'sms', 'tone'];
const labels = {snake:'ЗМЕЙКА', sms:'НОВОЕ SMS', tone:'NOKIA TUNE'};
const hints = {snake:'Стрелки или 2 / 4 / 6 / 8 — движение.', sms:'Пишите на экране или нажимайте цифру несколько раз для выбора буквы.', tone:'Нажмите «Играть», чтобы услышать мелодию и увидеть её на экране.'};
let mode = 'snake', snake, direction, next, food, score, game, gameState;
let tap = null, audio, oscillator, frame, toneStart;
const tune = [[83,1],[81,1],[66,2],[68,2],[80,1],[78,1],[61,2],[64,2],[78,1],[76,1],[61,2],[64,2],[76,4]];
const step = .105;
const duration = tune.reduce((sum, note) => sum + note[1], 0) * step;
function rect(x,y,w,h,color='#2b3d1c'){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function blank(){rect(0,0,120,72,'#b4c77c');}
function caption(text){rect(9,28,102,16,'#b4c77c');ctx.fillStyle='#2b3d1c';ctx.font='bold 8px monospace';ctx.textAlign='center';ctx.fillText(text,60,39);}
function drawSnake(){
  blank();
  for(let y=0;y<12;y++) for(let x=0;x<20;x++) rect(x*6,y*6,1,1,'#93a663');
  snake.forEach(([x,y])=>rect(x*6,y*6,5,5));
  if(food) rect(food[0]*6+1,food[1]*6+1,3,3);
  if(gameState==='ready') caption('НАЖМИТЕ СТАРТ');
  if(gameState==='lost') caption('КОНЕЦ ИГРЫ');
  if(gameState==='won') caption('ПОБЕДА!');
  $('readout').textContent='Счёт: '+score;
}
function stopGame(){clearInterval(game);game=null;}
function resetSnake(){stopGame();snake=[[8,6],[7,6],[6,6]]; direction=next=[1,0];food=[13,6];score=0;gameState='ready';}
function tick(){
  direction=next;
  const x=snake[0][0]+direction[0], y=snake[0][1]+direction[1];
  const eat=x===food[0]&&y===food[1];
  if(x<0||x>=20||y<0||y>=12||(eat?snake:snake.slice(0,-1)).some(([a,b])=>a===x&&b===y)){
    stopGame();gameState='lost';$('action').textContent='Снова';drawSnake();return;
  }
  snake.unshift([x,y]);
  if(!eat) snake.pop();
  else {
    score++;
    const free=[];
    for(let b=0;b<12;b++) for(let a=0;a<20;a++) if(!snake.some(([sx,sy])=>sx===a&&sy===b)) free.push([a,b]);
    food=free[Math.floor(Math.random()*free.length)];
    if(!food){stopGame();gameState='won';$('action').textContent='Снова';}
  }
  drawSnake();
}
const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
function steer(vector){if(game&&vector&&vector[0]*direction[0]+vector[1]*direction[1]===0) next=vector;}
function count(){ $('readout').textContent=`${sms.value.length} / 160 · черновик`; }
const letters={'1':'1.,?!','2':'ABC2','3':'DEF3','4':'GHI4','5':'JKL5','6':'MNO6','7':'PQRS7','8':'TUV8','9':'WXYZ9','0':' 0','*':'*+-','#':'#'};
function typeKey(key){
  const now=performance.now();
  let start=sms.selectionStart, end=sms.selectionEnd, index=0;
  if(tap&&tap.key===key&&now-tap.time<750&&start===end&&start===tap.position){start--;index=(tap.index+1)%letters[key].length;}
  if(sms.value.length-(end-start)>=sms.maxLength)return;
  sms.setRangeText(letters[key][index],start,end,'end');
  tap={key,time:now,index,position:start+1};count();
}
function drawTone(elapsed=-1){
  blank();let time=0;
  tune.forEach(([pitch,length])=>{
    const x=Math.floor(time*115/duration)+2,w=Math.floor(length*step*115/duration)-1;
    rect(x,56-(pitch-61)*2,w,5,elapsed>=time&&elapsed<time+length*step?'#263719':'#718650');time+=length*step;
  });
  rect(0,67,120,2,'#93a663');if(elapsed>=0)rect(0,67,Math.min(120,elapsed/duration*120),2);
}
function stopTone(){
  cancelAnimationFrame(frame);
  if(oscillator){try{oscillator.stop();}catch{} oscillator.disconnect();oscillator=null;}
}
function playTone(){
  try{
    const Audio=window.AudioContext||window.webkitAudioContext;
    audio ||= new Audio();audio.resume().catch(()=>{});
    oscillator=audio.createOscillator();const gain=audio.createGain();
    oscillator.type='square';oscillator.connect(gain);gain.connect(audio.destination);
    let t=audio.currentTime+.03;
    oscillator.start(t);
    for(const [pitch,length] of tune){
      oscillator.frequency.setValueAtTime(440*2**((pitch-69)/12),t);
      gain.gain.setValueAtTime(.055,t);gain.gain.setValueAtTime(0,t+length*step-.015);t+=length*step;
    }
    oscillator.stop(t);
  }catch{stopTone();$('readout').textContent='Звук недоступен';return;}
  toneStart=performance.now()+30;$('action').textContent='Стоп';$('readout').textContent='Воспроизведение';
  function animate(now){const elapsed=(now-toneStart)/1000;if(elapsed>=duration){show('tone');return;}drawTone(elapsed);frame=requestAnimationFrame(animate);}
  frame=requestAnimationFrame(animate);
}
function show(value){
  stopGame();stopTone();mode=value;tap=null;
  for(const button of document.querySelectorAll('[data-mode]'))button.setAttribute('aria-pressed',String(button.dataset.mode===mode));
  $('mode-name').textContent=labels[mode];$('hint').textContent=hints[mode];
  sms.hidden=mode!=='sms';canvas.hidden=mode==='sms';
  if(mode==='snake'){resetSnake();drawSnake();$('action').textContent='Старт';}
  if(mode==='sms'){count();$('action').textContent='Готово';}
  if(mode==='tone'){drawTone();$('readout').textContent='Классическая мелодия';$('action').textContent='Играть';}
}
document.querySelectorAll('[data-mode]').forEach(button=>button.onclick=()=>show(button.dataset.mode));
$('menu').onclick=()=>show(modes[(modes.indexOf(mode)+1)%modes.length]);
$('action').onclick=()=>{
  if(mode==='snake'){
    if(game){stopGame();$('action').textContent='Дальше';$('readout').textContent='Пауза · счёт: '+score;return;}
    if(gameState==='lost'||gameState==='won') resetSnake();
    gameState='playing';drawSnake();game=setInterval(tick,140);$('action').textContent='Пауза';
  }else if(mode==='sms'){tap=null;$('readout').textContent=sms.value.trim()?'Черновик готов · '+sms.value.length+'/160':'Введите текст SMS';}
  else if(oscillator)show('tone');else playTone();
};
$('clear').onclick=()=>{
  if(mode!=='sms'){show(mode);return;}
  const start=sms.selectionStart,end=sms.selectionEnd;
  sms.setRangeText('',start===end?Math.max(0,start-1):start,end,'end');tap=null;count();
};
sms.oninput=()=>{tap=null;count();};
document.querySelectorAll('[data-key]').forEach(button=>{
  button.addEventListener('pointerdown',event=>{if(mode==='sms'&&document.activeElement===sms)event.preventDefault();});
  button.onclick=()=>{
    const key=button.dataset.key;
    if(mode==='sms')typeKey(key);
    if(mode==='snake')steer(arrows[{'2':'ArrowUp','4':'ArrowLeft','6':'ArrowRight','8':'ArrowDown'}[key]]);
  };
});
window.addEventListener('keydown',event=>{if(mode==='snake'&&arrows[event.key]&&game){event.preventDefault();steer(arrows[event.key]);}});
show('snake');
