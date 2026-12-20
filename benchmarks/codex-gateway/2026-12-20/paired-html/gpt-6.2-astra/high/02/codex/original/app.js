'use strict';
const $ = s => document.querySelector(s);
const canvas = $('#screen'), ctx = canvas.getContext('2d'), input = $('textarea');
const points = [[13,5],[12,5],[11,5],[10,5],[10,6],[10,7],[9,7],[8,7],[7,7],[6,7],[6,6],[6,5],[6,4],[5,4],[4,4]];
const moves = { ArrowLeft:[-1,0], ArrowRight:[1,0], ArrowUp:[0,-1], ArrowDown:[0,1] };
let mode = 'snake', state, body, dir, next, food, score, timer;
let audio, tone, ringTimer, playing = false, beat = 0, saved = false;
let lastKey = '', lastTime = 0, tapIndex = 0;
const noteNames = [76,74,66,68,73,71,62,64,71,69,61,64,69];
const lengths = [1,1,2,2,1,1,2,2,1,1,2,2,4];
const mapping = {'1':'.,!?1','2':'абвг2','3':'деёжз3','4':'ийкл4','5':'мноп5','6':'рсту6','7':'фхцч7','8':'шщъы8','9':'ьэюя9','0':' 0','*':'*','#':'#'};
const keyLabels = ['•','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','','+',''];
'123456789*0#'.split('').forEach((value,i) => {
  const b = document.createElement('button');
  b.className = 'key'; b.innerHTML = '<b>'+value+'</b><small>'+keyLabels[i]+'</small>';
  b.onclick = () => press(value); $('.keys').append(b);
});
function reset(){
  clearInterval(timer); state='ready'; body=points.map(p=>p.slice()); dir=[1,0]; next=dir; food=[22,4]; score=0;
}
function draw(){
  $('#screenTitle').textContent={snake:'ЗМЕЙКА',sms:'SMS',ring:'МЕЛОДИЯ'}[mode];
  $('#score').textContent=mode==='snake'?String(score).padStart(3,'0'):mode==='sms'?input.value.length+'/160':'♪';
  canvas.hidden=mode==='sms'; $('#smsBox').hidden=mode!=='sms';
  ctx.clearRect(0,0,144,49);ctx.fillStyle='#34432b';
  if(mode==='snake'){
    body.forEach(([x,y])=>ctx.fillRect(x*5+2,y*5+2,4,4));
    let [x,y]=food;ctx.fillRect(x*5+3,y*5+1,2,6);ctx.fillRect(x*5+1,y*5+3,6,2);
    if(state==='over'||state==='win'){ctx.fillStyle='#adbd8c';ctx.fillRect(12,13,120,21);ctx.fillStyle='#34432b';ctx.font='bold 14px monospace';ctx.textAlign='center';ctx.fillText(state==='win'?'ПОБЕДА':'ИГРА ОКОНЧЕНА',72,28)}
    $('#actionText').textContent={ready:'▶ СТАРТ',running:'Ⅱ ПАУЗА',paused:'▶ ПРОДОЛЖИТЬ',over:'↻ ЕЩЁ РАЗ',win:'↻ ЕЩЁ РАЗ'}[state];
  } else if(mode==='ring'){
    for(let i=0;i<24;i++){
      const n=Math.floor(2+7*Math.abs(Math.sin(i*.48+beat*.88)*Math.cos(i*.22-beat*.17)));
      for(let j=0;j<n;j++)ctx.fillRect(2+i*6,42-j*4,4,3);
    }
    $('#actionText').textContent=playing?'■ СТОП':'▶ СЛУШАТЬ';
  } else $('#actionText').textContent=saved?'✓ СОХРАНЕНО':'СОХРАНИТЬ';
}
function tick(){
  dir=next;const p=[body[0][0]+dir[0],body[0][1]+dir[1]], eating=p[0]===food[0]&&p[1]===food[1];
  if(p[0]<0||p[0]>=28||p[1]<0||p[1]>=9||(eating?body:body.slice(0,-1)).some(([x,y])=>x===p[0]&&y===p[1])){
    clearInterval(timer);state='over';
  } else {
    body.unshift(p);
    if(eating){
      score+=10;const free=[];
      for(let x=0;x<28;x++)for(let y=0;y<9;y++)if(!body.some(q=>q[0]===x&&q[1]===y))free.push([x,y]);
      if(free.length)food=free[Math.floor(Math.random()*free.length)];else{state='win';clearInterval(timer)}
    }else body.pop();
  }
  draw();
}
function direct(key){
  const vector=moves[key];
  if(!vector||state!=='running')return;
  if(dir[0]+vector[0]||dir[1]+vector[1])next=vector;
}
function stopRing(){
  playing=false;clearTimeout(ringTimer);if(tone){try{tone.stop()}catch{}tone=null}beat=0;
}
function note(){
  if(!playing)return;
  if(beat===noteNames.length){stopRing();draw();return}
  const now=audio.currentTime, duration=lengths[beat]*.13, gain=audio.createGain();
  tone=audio.createOscillator();tone.type='square';tone.frequency.value=440*2**((noteNames[beat]-69)/12);
  gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.045,now+.009);
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration*.92);
  tone.connect(gain);gain.connect(audio.destination);tone.start();tone.stop(now+duration);
  beat++;draw();ringTimer=setTimeout(note,duration*1000);
}
async function action(){
  if(mode==='snake'){
    if(state==='running'){state='paused';clearInterval(timer)}
    else{if(state==='over'||state==='win')reset();state='running';timer=setInterval(tick,230)}
  }else if(mode==='sms'){
    try{localStorage.setItem('retro3310.sms',input.value);saved=true}catch{$('#actionText').textContent='НЕТ ДОСТУПА';return}
    lastKey='';
  }else if(playing)stopRing();else{
    try{audio ||= new (window.AudioContext||window.webkitAudioContext)();playing=true;await audio.resume();if(playing&&mode==='ring')note()}catch{stopRing();$('#actionText').textContent='ЗВУК НЕДОСТУПЕН';return}
  }
  draw();
}
function press(key){
  if(mode==='snake'){if(key==='5')action();else direct({'2':'ArrowUp','4':'ArrowLeft','6':'ArrowRight','8':'ArrowDown'}[key]);return}
  if(mode==='ring'){action();return}
  const chars=mapping[key],now=Date.now(),repeat=key===lastKey&&now-lastTime<900&&input.selectionStart===input.selectionEnd&&input.selectionStart>0;
  let start=input.selectionStart-(repeat?1:0);
  if(input.value.length-(input.selectionEnd-start)>=160)return;
  tapIndex=repeat?(tapIndex+1)%chars.length:0;
  input.setRangeText(chars[tapIndex],start,input.selectionEnd,'end');
  lastKey=key;lastTime=now;saved=false;draw();
}
function clearKey(){
  if(mode==='snake')reset();else if(mode==='ring')stopRing();else{
    let start=input.selectionStart,end=input.selectionEnd;
    input.setRangeText('',start===end?Math.max(0,start-1):start,end,'end');saved=false;lastKey='';
  }
  draw();
}
const help={snake:'<kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd><span>Ход</span><kbd>Enter</kbd> Старт / пауза',sms:'<span>Ввод с клавиатуры или кнопок телефона</span><kbd>Enter</kbd> Сохранить',ring:'<kbd>Enter</kbd> Воспроизвести / остановить'};
function select(value){
  if(mode==='snake'&&state==='running'){state='paused';clearInterval(timer)}
  stopRing();lastKey='';mode=value;
  document.querySelectorAll('.mode').forEach(b=>{const on=b.dataset.mode===mode;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
  $('#help').innerHTML=help[mode];draw();if(mode==='sms')input.focus({preventScroll:true});
}
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{select(b.dataset.mode);b.blur()});
$('.soft').onclick=action;$('#actionText').onclick=action;$('.clear').onclick=clearKey;
document.querySelectorAll('.rock button').forEach((b,i)=>b.onclick=()=>{
  if(mode==='snake')direct(i?'ArrowDown':'ArrowUp');
  else if(mode==='sms'){let pos=Math.max(0,Math.min(input.value.length,input.selectionStart+(i?1:-1)));input.setSelectionRange(pos,pos);lastKey='';input.focus()}
  else action();
});
input.oninput=()=>{saved=false;lastKey='';draw()};input.onclick=()=>lastKey='';
try{input.value=(localStorage.getItem('retro3310.sms')||'').slice(0,160)}catch{}
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='Enter'&&!(e.target.closest('button')&&e.target.matches(':focus-visible'))){e.preventDefault();if(!e.repeat)action();return}
  if(mode==='sms'&&e.target===input)return;
  if(mode==='snake'&&moves[e.key]){e.preventDefault();direct(e.key)}
  else if(mode==='sms'&&e.key.length===1){input.focus()}
  else if(mode==='snake'&&'24568'.includes(e.key))press(e.key);
});
reset();select('snake');
