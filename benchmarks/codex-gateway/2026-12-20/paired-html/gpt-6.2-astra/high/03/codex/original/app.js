'use strict';
const $ = s => document.querySelector(s);
const pixelSnake = '<path fill="currentColor" d="M1 15h5v5h13V8h17v9h9v-6h10v10H32V12h-9v12H2v-5H1z"/><path fill="#a9bd7a" d="M49 13h2v2h-2z"/>';
const icons = [
  '<path fill="currentColor" d="M2 5h10v4H6v5h13v-4h5v8H2zM16 3h7v5h-7z"/>',
  '<path fill="none" stroke="currentColor" stroke-width="2" d="M2 5h21v15H2zM3 6l9.5 8L22 6"/>',
  '<path fill="currentColor" d="M1 10h3v6H1zm5-5h3v16H6zm6 3h3v10h-3zm6-6h3v22h-3zm5 8h2v5h-2z"/>'
];
const modes = [['Змейка','Классическая игра'],['SMS','Редактор сообщений'],['Рингтон','Визуализатор мелодии']];
let mode=0;
const display=$('#display'), label=$('#softlabel');
$('#modes').innerHTML=modes.map(([title,desc],i)=>'<button class="mode" data-mode="'+i+'"><span class="tile"><svg aria-hidden="true" viewBox="0 0 26 26">'+icons[i]+'</svg></span><span><strong>'+title+'</strong><small>'+desc+'</small></span><span class="arrow">↗</span></button>').join('');
const keypad=['1','2','3','4','5','6','7','8','9','*','0','#'];
const letters=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','','␣',''];
$('#keys').innerHTML=keypad.map((k,i)=>'<button data-key="'+k+'">'+k+'<small>'+letters[i]+'</small></button>').join('');
function clock(){ $('#time').textContent=new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}); }
clock();setInterval(clock,10000);

let state='ready',body=[],direction=[1,0],turn=direction,food=[],timer;
function placeFood(){
  const free=[];
  for(let y=0;y<12;y++)for(let x=0;x<32;x++)if(!body.some(p=>p[0]===x&&p[1]===y))free.push([x,y]);
  food=free[Math.floor(Math.random()*free.length)];
}
function drawSnake(){
  const ctx=$('canvas').getContext('2d');
  ctx.clearRect(0,0,160,60);ctx.fillStyle='#324927';
  body.forEach(([x,y])=>ctx.fillRect(x*5,y*5,4,4));
  if(food){ctx.fillRect(food[0]*5+1,food[1]*5,2,4);ctx.fillRect(food[0]*5,food[1]*5+1,4,2);}
  label.textContent='Ⅱ Пауза · '+(body.length-4);
}
function tick(){
  direction=turn;
  const x=body[0][0]+direction[0],y=body[0][1]+direction[1],eat=x===food[0]&&y===food[1];
  if(x<0||y<0||x>=32||y>=12||body.slice(0,eat?body.length:-1).some(p=>p[0]===x&&p[1]===y)){
    state='over';clearInterval(timer);snakeView();return;
  }
  body.unshift([x,y]);if(eat)placeFood();else body.pop();
  if(!food){state='won';clearInterval(timer);snakeView();}else drawSnake();
}
function snakeView(){
  if(state==='running'){display.innerHTML='<canvas aria-label="Игровое поле" width="160" height="60"></canvas>';drawSnake();return;}
  if(state==='ready'){display.innerHTML='<svg class="snake-icon" viewBox="0 0 58 26">'+pixelSnake+'</svg><strong>Змейка</strong>';label.textContent='▶ Играть';}
  else {display.innerHTML='<strong>'+({paused:'Пауза',over:'Игра окончена',won:'Победа!'})[state]+'</strong><span class="mini">Счёт: '+(body.length-4)+'</span>';label.textContent=state==='paused'?'▶ Продолжить':'▶ Ещё раз';}
}
function toggleSnake(){
  clearInterval(timer);
  if(state==='running')state='paused';
  else {if(state!=='paused'){body=[[8,6],[7,6],[6,6],[5,6]];direction=turn=[1,0];placeFood();}state='running';timer=setInterval(tick,230);}
  snakeView();
}
let draft='';
try{draft=(localStorage.getItem('pocket-sms')||'').slice(0,160);}catch{}
let previous='',tapTime=0,tapIndex=0,afterTap=-1,notice=false,latin=false;
function save(){try{localStorage.setItem('pocket-sms',draft);}catch{}}
function smsLabel(){label.textContent='Сохранить · '+draft.length+'/160';}
function smsView(){
  display.innerHTML='<span class="mini">SMS · '+(latin?'ABC':'АБВ')+'</span><textarea aria-label="Текст SMS" maxlength="160" placeholder="Введите текст…"></textarea>';
  const field=$('textarea');field.value=draft;
  field.oninput=()=>{draft=field.value;previous='';save();smsLabel();};
  field.onclick=()=>previous='';smsLabel();notice=false;
}
const groups=[' ','.,!?1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'];
function smsKey(k){
  if(notice)smsView();
  const field=$('textarea');
  if(k==='ok'){save();display.innerHTML='<strong>Сохранено</strong><span class="mini">Черновик SMS</span>';label.textContent='Редактировать';notice=true;previous='';return;}
  if(k==='#'){latin=!latin;smsView();previous='';return;}
  let start=field.selectionStart,end=field.selectionEnd,value='';
  if(k==='clear'){if(start===end)start=Math.max(0,start-1);previous='';}
  else if(k==='up'||k==='down'){field.focus();field.setSelectionRange(k==='up'?0:draft.length,k==='up'?0:draft.length);previous='';return;}
  else{
    const chars=k==='*'?'+-:;*':latin&&Number(k)>1?letters[Number(k)-1]+k:groups[Number(k)];
    if(!chars)return;
    const now=Date.now(),cycle=k===previous&&now-tapTime<1000&&start===end&&end===afterTap;
    if(cycle){start--;tapIndex=(tapIndex+1)%chars.length;}else tapIndex=0;
    value=chars[tapIndex];if(draft.length-(end-start)>=160)return;
    previous=k;tapTime=now;afterTap=start+1;
  }
  field.setRangeText(value,start,end,'end');draft=field.value;save();smsLabel();
}
// The opening phrase from Tárrega's Gran Vals.
const melody=[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
let audio,osc,ringTimer,note=0,playing=false,tempo=145;
function ringView(){
  display.innerHTML='<span class="mini">Gran Vals</span><canvas class="wave" width="150" height="30" aria-label="Визуализатор мелодии"></canvas>';
  const ctx=$('canvas').getContext('2d');ctx.fillStyle='#344a27';
  for(let i=0;i<30;i++){const h=playing?3+Math.round(24*Math.abs(Math.sin(i*.32+note*.8)*Math.cos(i*.12-note*.6))):2+(i%4)*2;ctx.fillRect(i*5,(30-h)/2,3,h);}
  label.textContent=playing?'■ Стоп':'▶ Слушать';
}
function stopRing(){clearTimeout(ringTimer);if(osc){try{osc.stop();}catch{}osc=null;}playing=false;}
function playNote(){
  if(note===melody.length){stopRing();ringView();return;}
  const [pitch,beats]=melody[note],duration=beats*tempo/1000;
  if(audio){osc=audio.createOscillator();const gain=audio.createGain(),now=audio.currentTime;
    osc.type='square';osc.frequency.value=440*2**((pitch-69)/12);gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.045,now+.008);gain.gain.exponentialRampToValueAtTime(.0001,now+duration*.93);
    osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(now+duration);}
  ringView();note++;ringTimer=setTimeout(playNote,duration*1000);
}
function select(i){
  if(state==='running'){clearInterval(timer);state='paused';}
  stopRing();mode=i;previous='';
  document.querySelectorAll('.mode').forEach((el,j)=>{el.classList.toggle('selected',j===i);el.setAttribute('aria-pressed',j===i);});
  $('.hint p').innerHTML=[
    'Enter — игра или пауза. Стрелки — движение.<br>На телефоне используйте клавиши 2, 4, 6 и 8.',
    'Пишите с клавиатуры или повторно нажимайте цифры.<br># — смена языка, C — удалить символ.',
    'Enter — воспроизвести или остановить.<br>Клавиши ▲ и ▼ меняют темп мелодии.'
  ][i];
  [snakeView,smsView,ringView][i]();
}
function key(k){
  if(mode===1){if(notice&&k==='ok'){smsView();return;}smsKey(k);return;}
  if(mode===0){
    if(k==='ok'||k==='5'){toggleSnake();return;}
    if(k==='clear'){clearInterval(timer);state=state==='running'?'paused':'ready';snakeView();return;}
    const next={up:[0,-1],down:[0,1],2:[0,-1],8:[0,1],4:[-1,0],6:[1,0]}[k];
    if(next&&state==='running'&&next[0]*direction[0]+next[1]*direction[1]!==-1)turn=next;
  }else if(k==='ok'||k==='5'){
    if(playing){stopRing();ringView();}else{
      try{audio=audio||new AudioContext();audio.resume().catch(()=>{});}catch{}
      playing=true;note=0;playNote();}
  }else if(k==='clear'){stopRing();ringView();}else if(k==='up'||k==='down'){tempo=Math.max(75,Math.min(260,tempo+(k==='up'?-15:15)));label.textContent='Темп: '+Math.round(15000/tempo)+' BPM';}
}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.mode!==undefined){select(+b.dataset.mode);if(mode===1)$('textarea').focus({preventScroll:true});else $('.ok').focus({preventScroll:true});}else key(b.dataset.key);});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  if(mode===1&&e.target.tagName==='TEXTAREA'&&e.key!=='Escape')return;
  if(e.target.closest('button')&&(e.key==='Enter'||e.key===' ')&&e.target.matches(':focus-visible'))return;
  const mapped={Enter:'ok',' ':'ok',Escape:'clear',Backspace:'clear',ArrowLeft:'4',ArrowRight:'6',ArrowUp:'up',ArrowDown:'down'}[e.key]||(keypad.includes(e.key)?e.key:null);
  if(mapped){e.preventDefault();key(mapped);}else if(mode===1&&e.key.length===1){if(notice)smsView();const f=$('textarea');f.focus();f.setSelectionRange(f.value.length,f.value.length);}
});
select(0);
