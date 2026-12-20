const $=id=>document.getElementById(id),screen=$('screen'),soft=$('soft');
const names=['Змейка','SMS','Рингтон'],icons=['▦','✉','♫'],letters=['','.,!?','абвг','деёжз','ийкл','мноп','рсту','фхцч','шщъы','ьэюя'];
let selected=0,mode='menu',timer,audio,osc,snake,dir,next,food,draft='',lastKey='',lastTime=0,cycle=0;
try{draft=localStorage.getItem('3310-sms')||''}catch{}
function save(){try{localStorage.setItem('3310-sms',draft)}catch{}}
function stop(){clearInterval(timer);if(osc){osc.stop();osc=null}}
function canvas(w,h,cls=''){screen.innerHTML='<canvas></canvas>';let c=screen.firstChild;c.width=w;c.height=h;c.className=cls;return c.getContext('2d')}
function menu(){stop();mode='menu';let ctx=canvas(48,24);ctx.fillStyle='#28371e';
if(selected===0){const path=[[2,17],[6,17],[10,17],[10,13],[10,9],[14,9],[18,9],[22,9],[22,13],[22,17],[26,17],[30,17],[34,17],[34,13],[34,9]];for(let [x,y] of path)ctx.fillRect(x,y,4,4);ctx.fillRect(33,5,7,5);ctx.clearRect(37,6,1,1);ctx.fillRect(43,4,2,2)}
else{ctx.font='bold 23px monospace';ctx.textAlign='center';ctx.fillText(icons[selected],24,20)}
screen.append(names[selected]);soft.textContent='Выбрать';[...$('apps').children].forEach((b,i)=>b.classList.toggle('active',i===selected));document.querySelector('aside small').textContent='0'+(selected+1)+' / 03'}
names.forEach((n,i)=>{let b=document.createElement('button');b.innerHTML='<b>'+icons[i]+'</b>'+n+'<span>↗</span>';b.onclick=()=>{selected=i;menu();openApp()};$('apps').append(b)});
function game(){mode='game';snake=[[6,5],[5,5],[4,5]];dir=next=[1,0];food=[15,5];let ctx=canvas(40,20,'game');
function draw(){ctx.clearRect(0,0,40,20);ctx.fillStyle='#29391f';for(let [x,y] of snake)ctx.fillRect(x*2,y*2,2,2);ctx.fillRect(food[0]*2,food[1]*2,1,2);soft.textContent='Счёт '+(snake.length-3)}
draw();timer=setInterval(()=>{dir=next;let p=[snake[0][0]+dir[0],snake[0][1]+dir[1]],eat=p+''===food+'';if(p[0]<0||p[0]>=20||p[1]<0||p[1]>=10||(eat?snake:snake.slice(0,-1)).some(s=>s+''===p+'')){clearInterval(timer);mode='end';screen.textContent='Счёт '+(snake.length-3);soft.textContent='Ещё раз';return}snake.unshift(p);if(!eat)snake.pop();else{let free=[];for(let y=0;y<10;y++)for(let x=0;x<20;x++)if(!snake.some(s=>s[0]===x&&s[1]===y))free.push([x,y]);if(!free.length){clearInterval(timer);mode='end';screen.textContent='Победа!';soft.textContent='Ещё раз';return}food=free[Math.floor(Math.random()*free.length)]}draw()},280)}
function sms(){mode='sms';lastKey='';screen.innerHTML='<textarea aria-label="Текст SMS" maxlength="160" placeholder="Текст SMS"></textarea>';let t=screen.firstChild;t.value=draft;t.oninput=()=>{draft=t.value;lastKey='';save();count()};count();t.focus()}
function count(){soft.textContent='Готово · '+draft.length+'/160'}
const tune=[76,74,66,68,73,71,62,64,71,69,61,64,69],beats=[1,1,2,2,1,1,2,2,1,1,2,2,4];
function ring(){stop();mode='ring';let ctx=canvas(56,24);audio ||=new AudioContext();audio.resume();let i=0,tick=0;function play(){if(!tick){if(osc)osc.stop();osc=audio.createOscillator();let gain=audio.createGain();osc.type='square';osc.frequency.value=440*2**((tune[i]-69)/12);gain.gain.setValueAtTime(.035,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+beats[i]*.14);osc.connect(gain);gain.connect(audio.destination);osc.start()}ctx.clearRect(0,0,56,24);ctx.fillStyle='#29391f';for(let j=0;j<14;j++){let h=3+Math.round(19*Math.abs(Math.sin(j*.52+i*.7))/(1+tick*.19));ctx.fillRect(j*4,24-h,3,h)}if(++tick>=beats[i]){tick=0;i=(i+1)%tune.length}}play();timer=setInterval(play,150);soft.textContent='Пауза'}
function openApp(){[game,sms,ring][selected]()}
function ok(){if(mode==='menu'||mode==='end')openApp();else if(mode==='sms')menu();else if(mode==='ring'){stop();mode='paused';soft.textContent='Играть'}else if(mode==='paused')ring()}
function move(x,y){if(mode==='menu'){selected=(selected+(y||x)+3)%3;menu()}else if(mode==='game'&&(x!==-dir[0]||y!==-dir[1]))next=[x,y]}
function key(k){if(mode==='sms'){let set=letters[k]||(k==='0'?' ':k),now=Date.now(),repeat=k===lastKey&&now-lastTime<900;if(!repeat&&draft.length>=160)return;cycle=repeat?(cycle+1)%set.length:0;draft=(repeat?draft.slice(0,-1):draft)+set[cycle];lastTime=now;lastKey=k;screen.firstChild.value=draft;count();save();return}let d={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]}[k];if(d)move(...d);if(k==='5')ok()}
;'123456789*0#'.split('').forEach((k,i)=>{let b=document.createElement('button');b.innerHTML=k+'<label>'+['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','','+',''][i]+'</label>';b.onclick=()=>key(k);$('keys').append(b)});
$('back').onclick=menu;$('ok').onclick=ok;$('up').onclick=()=>move(0,-1);$('down').onclick=()=>move(0,1);
document.onkeydown=e=>{if(e.key==='Escape'){menu();return}if(e.key==='Enter'){e.preventDefault();ok();return}if(mode==='sms')return;let d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();move(...d)}else if(/^\d$/.test(e.key))key(e.key)};
menu()
