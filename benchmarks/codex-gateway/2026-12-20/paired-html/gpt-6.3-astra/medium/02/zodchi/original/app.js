const $=s=>document.querySelector(s), lcd=$('#lcd'), canvas=$('#screen'), ctx=canvas.getContext('2d'), display=$('#display'), soft=$('#soft');
const ink='#283824', modes=['snake','sms','music'], titles=['Змейка','Сообщения','Рингтон'];
let mode='home', choice=0, timer, running=false, body, food, dir, next, lost=false, score=0, draft='', lastKey='', lastTime=0, audio, note=0, playing=false, voice;
const letters={'1':'.,!?1','2':'абвг2','3':'дежз3','4':'ийкл4','5':'мноп5','6':'рсту6','7':'фхцч7','8':'шщъы8','9':'ьэюя9','0':' 0','*':'*-+','#':'#'};
const labels=['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','+','',''];
'123456789*0#'.split('').forEach((key,i)=>{const b=document.createElement('button');b.dataset.key=key;b.innerHTML=key+'<small>'+labels[i]+'</small>';$('#keys').append(b)});
function clock(){ $('#clock').textContent=new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}) }clock();setInterval(clock,1000);
function rect(x,y,w,h){ctx.fillStyle=ink;ctx.fillRect(x,y,w,h)}
function clear(){ctx.clearRect(0,0,120,80);display.textContent='';soft.textContent=''}
function landscape(){
  const sprite=(x,y,rows)=>rows.forEach((r,j)=>[...r].forEach((v,i)=>{if(v==='1')rect(x+i,y+j,1,1)}));
  const tree=['0001000','0011100','0011100','0111110','0011100','0111110','1111111','0001000','0001000'];
  sprite(80,19,['00111100','01111110','11111111','11111111','11111111','11111111','01111110','00111100']);
  for(const [x,y] of [[15,22],[57,27],[93,34]])sprite(x,y,['00001111000','00110000110','01000000001','11111111111']);
  for(let x=3;x<117;x++){let y=Math.min(56,Math.round(28+Math.abs(x-37)*.75),Math.round(35+Math.abs(x-72)*.66),Math.round(41+Math.abs(x-101)*.73));rect(x,y,1,2);if(x>37&&x<55&&x%3===0)rect(x,y+3,1,Math.min(5,56-y));let ground=Math.round(57+2*Math.sin(x/12));rect(x,ground,1,2);if(x%5===0)rect(x,ground+3,2,1)}
  for(const x of [7,13,22,82,91,101,108])sprite(x,Math.round(49+2*Math.sin(x/12)),tree);
  sprite(33,34,['000010000','000111000','001111100','011001110','110000011']);
}
function show(m){clearTimeout(timer);running=false;stopSound();mode=m;lcd.className='lcd '+m;clear();lastKey='';document.querySelectorAll('.card').forEach(b=>b.classList.toggle('active',b.dataset.mode===m));
  $('#hint').innerHTML=({home:'Нажимайте кнопки телефона<br>или используйте клавиатуру',menu:'↑ ↓ — выбор, Enter — открыть<br>C — вернуться назад',snake:'Стрелки или 2, 4, 6, 8 — движение<br>Enter — старт / пауза, C — выход',sms:'Печатайте с клавиатуры или кнопками<br>2–9 — буквы, 0 — пробел, C — стереть',music:'Enter — воспроизведение / пауза<br>C — вернуться назад'})[m];
  if(m==='home'){landscape();soft.textContent='Меню'}
  if(m==='menu')menu();
  if(m==='snake')resetGame();
  if(m==='sms')sms();
  if(m==='music'){note=0;visualize();play()}
}
function menu(){display.innerHTML=titles.map((t,i)=>'<div class="item '+(choice===i?'chosen':'')+'">'+t+'</div>').join('');soft.textContent='Выбрать'}
function resetGame(){body=[[9,7],[8,7],[7,7],[6,7]];dir=next=[1,0];food=[15,5];score=0;lost=false;running=false;drawGame()}
function drawGame(){clear();lcd.className='lcd game';display.textContent='Счёт: '+score;rect(5,13,110,1);rect(5,74,110,1);rect(5,13,1,61);rect(114,13,1,61);body.forEach(([x,y],i)=>{rect(6+x*6,14+y*5,5,4);if(!i)ctx.clearRect(8+x*6,15+y*5,1,1)});if(food){rect(7+food[0]*6,15+food[1]*5,3,3);rect(8+food[0]*6,14+food[1]*5,1,5)}if(!running){ctx.clearRect(9,29,102,25);display.textContent='Счёт: '+score+'\n\n\n'+(lost?(food?'Игра окончена':'Победа!'):score||body[0][0]!==9?'Пауза':'Змейка')+'\n'+(lost?'↵ Ещё раз':'↵ Играть')}}
function tick(){if(!running)return;dir=next;let p=[body[0][0]+dir[0],body[0][1]+dir[1]],eat=p[0]===food[0]&&p[1]===food[1];if(p[0]<0||p[0]>=18||p[1]<0||p[1]>=12||body.slice(0,eat?body.length:-1).some(q=>q[0]===p[0]&&q[1]===p[1])){running=false;lost=true;drawGame();return}body.unshift(p);if(!eat)body.pop();else{score++;let empty=[];for(let x=0;x<18;x++)for(let y=0;y<12;y++)if(!body.some(q=>q[0]===x&&q[1]===y))empty.push([x,y]);food=empty[Math.floor(Math.random()*empty.length)];if(!food){lost=true;running=false}}drawGame();if(running)timer=setTimeout(tick,Math.max(85,240-score*7))}
function gameKey(k){if(k==='ok'){if(lost)resetGame();running=!running;clearTimeout(timer);drawGame();if(running)timer=setTimeout(tick,240);return}let d=({up:[0,-1],down:[0,1],left:[-1,0],right:[1,0],2:[0,-1],8:[0,1],4:[-1,0],6:[1,0]})[k];if(d&&!lost&&(d[0]!==-dir[0]||d[1]!==-dir[1])){next=d;if(!running)gameKey('ok')}}
function sms(){display.textContent='SMS      '+draft.length+'/160\n'+draft.slice(-67)+'▌';soft.textContent='Готово'}
function typeKey(k){const abc=letters[k],now=Date.now();if(!abc)return;if(k===lastKey&&now-lastTime<900){let i=abc.indexOf(draft.slice(-1));draft=draft.slice(0,-1)+abc[(i+1)%abc.length]}else if(draft.length<160)draft+=abc[0];else return;lastTime=now;lastKey=k;sms()}
const tune=[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
function stopSound(){playing=false;if(voice){try{voice.stop()}catch{}voice=null}clearTimeout(timer)}
function visualize(){clear();display.textContent='Nokia Tune';soft.textContent=playing?'Пауза':'Играть';for(let i=0;i<19;i++){let height=playing?3+Math.floor(19*Math.abs(Math.sin(i*.62+note*.85)*Math.cos(i*.19-note*.42))):3+Math.floor(6*Math.abs(Math.sin(i*.6)));for(let y=0;y<height;y+=3)rect(5+i*6,53-y,4,2)}rect(5,59,110,1);rect(5,58,Math.round(110*note/tune.length),3)}
function play(){if(playing){stopSound();visualize();return}try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume()}catch{display.textContent='Звук недоступен';return}playing=true;if(note>=tune.length)note=0;beat()}
function beat(){if(!playing)return;if(note>=tune.length){playing=false;visualize();return}let [pitch,len]=tune[note++],duration=len*.145,t=audio.currentTime;voice=audio.createOscillator();let gain=audio.createGain();voice.type='square';voice.frequency.value=440*2**((pitch-69)/12);gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.055,t+.006);gain.gain.exponentialRampToValueAtTime(.0001,t+duration*.96);voice.connect(gain);gain.connect(audio.destination);voice.start(t);voice.stop(t+duration);visualize();timer=setTimeout(beat,duration*1000)}
function key(k){if(k==='back'){if(mode==='sms'&&draft){draft=draft.slice(0,-1);lastKey='';sms()}else show('home');return}if(mode==='home'){if(k==='ok'||k==='up'||k==='down')show('menu');else if(letters[k]){show('sms');typeKey(k)}return}if(mode==='menu'){if(k==='ok')show(modes[choice]);else if(k==='up'||k==='down'){choice=(choice+(k==='up'?2:1))%3;menu()}else if(+k>=1&&+k<=3)show(modes[+k-1]);return}if(mode==='snake')gameKey(k);if(mode==='music'&&k==='ok')play();if(mode==='sms'){if(k==='ok')show('home');else typeKey(k)}}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>{choice=modes.indexOf(b.dataset.mode);show(b.dataset.mode);b.blur()});document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{key(b.dataset.key);b.blur()});
window.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey)return;if(e.key==='Escape'){show('home');return}if(e.key==='Enter'&&document.activeElement.matches('button'))return;if(mode==='sms'&&e.key.length===1){e.preventDefault();if(draft.length<160)draft+=e.key;lastKey='';sms();return}let k=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'ok',' ':'ok',Backspace:'back',c:'back',C:'back'})[e.key]||e.key;if(!['up','down','left','right','ok','back'].includes(k)&&!letters[k])return;e.preventDefault();if(e.repeat&&k==='ok')return;let b=document.querySelector('[data-key="'+k+'"]');if(b){b.classList.add('pressed');setTimeout(()=>b.classList.remove('pressed'),130)}key(k)});
show('home');
