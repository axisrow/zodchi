const lcd=document.querySelector('#lcd'),ctx=lcd.getContext('2d'),help=document.querySelector('#help');
const ink='#26371f',paper='#b5c88c';
const labels=['1 .,-','2 abc','3 def','4 ghi','5 jkl','6 mno','7 pqrs','8 tuv','9 wxyz','* +','0 ␣','# ⇧'];
const keys=document.querySelector('#keys');
labels.forEach(item=>{const [key,label]=item.split(' ');const b=document.createElement('button');b.dataset.key=key;b.innerHTML=key+'<small>'+label+'</small>';keys.append(b)});
let mode='snake',running=false,dead=false,snake,dir,next,food,score,timer;
let message='',upper=true,last='',lastTime=0,cycle=0,sent=false;
let audio,osc,playing=false,note=0,toneTimer;
const tune=[[659,1],[587,1],[370,2],[415,2],[554,1],[494,1],[294,2],[330,2],[494,1],[440,1],[277,2],[330,2],[440,4]];
function rect(x,y,w,h,color=ink){ctx.fillStyle=color;ctx.fillRect(x,y,w,h)}
function text(s,x,y,size=11,align='left'){ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.textBaseline='top';ctx.fillStyle=ink;ctx.fillText(s,x,y)}
function base(){rect(0,0,168,104,paper);for(let i=0;i<4;i++)rect(4+i*3,11-i*2,2,2+i*2);rect(148,5,14,8);rect(149,6,12,6,paper);rect(162,7,2,4);for(let i=0;i<3;i++)rect(150+i*4,7,3,4);rect(3,16,162,1);rect(3,86,162,1)}
function action(s){text(s,84,89,12,'center')}
function reset(){clearInterval(timer);running=dead=false;score=0;snake=[[15,7],[14,7],[13,7],[12,7],[11,7],[10,7],[10,6],[10,5],[10,4],[9,4],[8,4],[7,4],[6,4],[6,5],[6,6],[6,7],[6,8],[6,9],[7,9],[8,9]];food=[23,5];dir=next=[1,0]}
function draw(){base();if(mode==='snake'){
 text('ЗМЕЙКА',22,3,11);text(String(score).padStart(4,'0'),141,3,11,'right');
 for(let x=4;x<165;x+=4){rect(x,19,2,1);rect(x,83,2,1)}for(let y=19;y<84;y+=4){rect(4,y,1,2);rect(164,y,1,2)}
 snake.forEach(([x,y],i)=>{rect(7+x*5,22+y*5,5,5);if(i)rect(8+x*5,23+y*5,2,2,paper);else{rect(8+x*5,23+y*5,1,1,paper);rect(10+x*5,23+y*5,1,1,paper)}});
 let [x,y]=food;x=7+x*5;y=22+y*5;rect(x,y+1,5,3);rect(x+1,y,3,5);rect(x+3,y-2,2,2);
 if(dead){rect(30,40,108,23,ink);rect(31,41,106,21,paper);text('Игра окончена',84,45,12,'center')}
 action(dead?'Заново':running?'Пауза':score||snake[0][0]!==15?'Продолжить':'Играть');
 }else if(mode==='sms'){
 text(upper?'АБВ':'абв',22,3);text((160-message.length)+'/160',141,3,10,'right');
 if(sent){text('✓',84,25,23,'center');text('SMS отправлено',84,54,13,'center');action('Новое SMS');return}
 const lines=message.match(/.{1,24}/gu)||[''];if(message.length&&message.length%24===0)lines.push('');const visible=lines.slice(-5);visible.forEach((s,i)=>text(s,5,21+i*12,10));rect(5+visible.at(-1).length*6,21+(visible.length-1)*12,1,11);action(message?'Отправить':'Написать');
 }else{
 text('МЕЛОДИЯ',84,3,11,'center');text('Nokia Tune',84,21,13,'center');
 for(let i=0;i<25;i++){let h=playing?4+Math.floor(29*Math.abs(Math.sin(i*1.7+note)*Math.cos(i*.21+note*.6))):[5,9,14,9,6,16,23,12,8,19,27,17,31,20,12,24,16,9,21,12,8,15,11,7,4][i];rect(10+i*6,72-h,4,h)}rect(10,77,148,1);rect(10,76,Math.round(148*note/tune.length),3);action(playing?'Стоп':'Слушать')
 }}
function tick(){dir=next;const head=[snake[0][0]+dir[0],snake[0][1]+dir[1]],eat=head[0]===food[0]&&head[1]===food[1];if(head[0]<0||head[0]>=31||head[1]<0||head[1]>=12||snake.slice(0,eat?snake.length:-1).some(p=>p[0]===head[0]&&p[1]===head[1])){running=false;dead=true;clearInterval(timer);draw();return}snake.unshift(head);if(!eat)snake.pop();else{score+=10;const free=[];for(let x=0;x<31;x++)for(let y=0;y<12;y++)if(!snake.some(p=>p[0]===x&&p[1]===y))free.push([x,y]);if(!free.length){dead=true;running=false;clearInterval(timer)}else food=free[Math.floor(Math.random()*free.length)]}draw()}
function toggle(){if(dead)reset();running=!running;clearInterval(timer);if(running)timer=setInterval(tick,230);draw()}
function stop(){playing=false;clearTimeout(toneTimer);if(osc){try{osc.stop()}catch{}osc=null}note=0}
function playNote(){if(!playing)return;if(note>=tune.length){stop();draw();return}const [hz,len]=tune[note++],duration=len*.145;osc=audio.createOscillator();const gain=audio.createGain();osc.type='square';osc.frequency.value=hz;osc.connect(gain);gain.connect(audio.destination);gain.gain.setValueAtTime(.055,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration*.96);osc.start();osc.stop(audio.currentTime+duration);draw();toneTimer=setTimeout(playNote,duration*1000)}
const alphabet={'1':'.,!?1','2':'абвг2','3':'деёжз3','4':'ийкл4','5':'мноп5','6':'рсту6','7':'фхцч7','8':'шщъы8','9':'ьэюя9','0':' ','*':'+-:)' };
function sms(k){if(sent){sent=false;message='';last='';if(k==='ok'||k==='clear')return}if(k==='clear'){message=message.slice(0,-1);last='';return}if(k==='ok'){if(message)sent=true;last='';return}if(k==='#'){upper=!upper;last='';return}if(!alphabet[k])return;const now=Date.now(),a=alphabet[k];if(k===last&&now-lastTime<900&&k!=='0'){message=message.slice(0,-1);cycle=(cycle+1)%a.length}else cycle=0;if(message.length<160){let c=a[cycle];message+=upper?c.toUpperCase():c;last=k;lastTime=now}}
function press(k){const b=[...document.querySelectorAll('[data-key]')].find(el=>el.dataset.key===k);if(b){b.classList.add('pressed');setTimeout(()=>b.classList.remove('pressed'),110)}if(mode==='snake'){const moves={'2':[0,-1],up:[0,-1],'8':[0,1],down:[0,1],'4':[-1,0],'6':[1,0]};if(k==='ok'||k==='5')toggle();else if(k==='clear')reset();else if(moves[k]&&!dead){const d=moves[k];if(d[0]!==-dir[0]||d[1]!==-dir[1])next=d;if(!running)toggle()}}else if(mode==='sms')sms(k);else if(k==='clear'||playing)stop();else if(k==='ok'||k==='5'){audio??=new AudioContext();audio.resume();playing=true;playNote()}draw()}
const hints={snake:'<kbd>2</kbd> <kbd>4</kbd> <kbd>6</kbd> <kbd>8</kbd> или стрелки — движение<br><kbd>Enter</kbd> — старт / пауза · <kbd>C</kbd> — сброс',sms:'Нажимайте цифру несколько раз для выбора буквы или печатайте с клавиатуры.<br><kbd>#</kbd> — регистр · <kbd>0</kbd> — пробел · <kbd>C</kbd> — удалить',tone:'<kbd>Enter</kbd> или синяя кнопка — слушать / стоп<br>Включите звук на устройстве.'};
function switchMode(m){clearInterval(timer);running=false;stop();mode=m;last='';document.querySelectorAll('[data-mode]').forEach(b=>{b.classList.toggle('active',b.dataset.mode===mode);b.setAttribute('aria-pressed',b.dataset.mode===mode)});help.innerHTML=hints[m];draw()}
document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>switchMode(b.dataset.mode));document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>press(b.dataset.key));
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;let k=e.key;if(k==='Enter'&&e.target.matches('button')&&e.target.matches(':focus-visible'))return;const map={ArrowLeft:'4',ArrowRight:'6',ArrowUp:'2',ArrowDown:'8',Enter:'ok',Backspace:'clear',Escape:'clear'};if(mode==='sms'&&k.length===1&&!/[0-9*#]/.test(k)){e.preventDefault();if(sent){sent=false;message=''}if(message.length<160)message+=k;last='';draw();return}k=map[k]||(['c','C','с','С'].includes(k)?'clear':k===' '?'ok':k);if(['ok','clear','*','#'].includes(k)||/^\d$/.test(k)){e.preventDefault();if(!e.repeat||k==='clear')press(k)}});
reset();switchMode('snake');
