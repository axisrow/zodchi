const $=s=>document.querySelector(s), canvas=$('canvas'),ctx=canvas.getContext('2d');
const ink='#23351e',lcd='#b4c992';
const labels=['','.,?!','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'];
for(const k of ['1','2','3','4','5','6','7','8','9','*','0','#']){const b=document.createElement('button');b.dataset.key=k;b.innerHTML=k+'<small>'+(k==='0'?'+':k==='*'?'':k==='#'?'↑':labels[k])+'</small>';$('.keys').append(b)}
let mode='home',menu=0,on=true,msg='',upper=true,lastKey='',lastTime=0,letter=0,sent=false;
let snake,food,dir,next,score,running=false,dead=false,gameTimer,toneTimer,playing=false,note=0,audio,osc;
const modes=['snake','sms','tone'],names=['Змейка','Сообщения','Рингтон'];
const letters={'1':'.,?!1','2':'АБВГ2','3':'ДЕЁЖЗ3','4':'ИЙКЛ4','5':'МНОП5','6':'РСТУ6','7':'ФХЦЧ7','8':'ШЩЪЫ8','9':'ЬЭЮЯ9','0':' 0','*':'-:()+'};
const melody=[[659,1],[587,1],[370,2],[415,2],[554,1],[494,1],[294,2],[330,2],[494,1],[440,1],[277,2],[330,2],[440,4],[0,2]];
function rect(x,y,w,h,c=ink){ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
function text(s,x,y,size=12,align='left'){ctx.fillStyle=ink;ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(s,x,y)}
function soft(s){rect(35,78,98,1);text(s,84,81,13,'center')}
function draw(){rect(0,0,168,96,on?lcd:'#929f80');if(!on)return;
if(mode==='home'){
for(let i=0;i<5;i++){rect(3+i*4,17-i*3,3,3+i*3);rect(146+i*3,6,2,9)}rect(143,3,20,2);rect(143,16,20,2);rect(143,3,2,15);rect(161,3,2,15);rect(163,8,2,5);
text('NOKIA',84,6,13,'center');const d=new Date();text(d.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}),84,30,29,'center');text(d.toLocaleDateString('ru-RU'),84,60,11,'center');soft('Меню');
}else if(mode==='menu'){text('Меню',84,3,13,'center');names.forEach((s,i)=>{if(i===menu){rect(4,20+i*18,160,17);ctx.save();ctx.globalCompositeOperation='destination-out';ctx.restore()}text((i+1)+' '+s,10,22+i*18,12);if(i===menu){ctx.fillStyle=lcd;ctx.fillText((i+1)+' '+s,10,22+i*18)}});soft('Выбрать');
}else if(mode==='snake'){
text('ЗМЕЙКА',3,2,11);text('Счёт: '+score,165,2,11,'right');rect(3,15,162,62);rect(4,16,160,60,lcd);
snake.forEach(([x,y],i)=>{rect(4+x*4,16+y*4,4,4);if(!i)rect(5+x*4,17+y*4,1,1,lcd)});rect(4+food[0]*4,16+food[1]*4,3,3);
if(!running){rect(27,32,114,28);rect(29,34,110,24,lcd);text(dead?'Игра окончена':score?'Пауза':'Змейка',84,40,13,'center')}soft(running?'Пауза':dead?'Заново':score?'Дальше':'Играть');
}else if(mode==='sms'){
text(upper?'АБВ':'абв',4,3,11);text((160-msg.length)+'/160',164,3,11,'right');rect(3,16,162,1);
if(sent){text('SMS сохранено',84,38,14,'center');soft('Назад')}else{const visible=(msg+'|').slice(-80);for(let i=0;i<4;i++)text(visible.slice(i*20,i*20+20),5,20+i*14,13);soft('Сохранить')}
}else if(mode==='tone'){
text('Nokia Tune',84,4,15,'center');for(let i=0;i<22;i++){let h=playing?4+Math.round(34*Math.abs(Math.sin(i*.72+note*1.6))*melody[note][0]/660):3;for(let j=0;j<h;j+=4)rect(8+i*7,60-j,5,3)}rect(7,69,154,2);rect(7,67,Math.round(154*(note+1)/melody.length),5);soft(playing?'Стоп':'Слушать')}
for(let y=1;y<96;y+=2)rect(0,y,168,1,'rgba(40,60,20,.035)');
}
function hint(){const hints={home:'Центральная кнопка — меню. ▲ ▼ — выбор.',menu:'▲ ▼ — листать, синяя кнопка — выбрать, C — назад.',snake:'2 4 6 8 или стрелки — движение. Синяя кнопка — старт и пауза. C — выход.',sms:'Нажимайте 2–9 несколько раз или печатайте с клавиатуры. 0 — пробел, # — регистр, C — удалить. Сохранение локальное.',tone:'Синяя кнопка — воспроизведение и остановка. C — выход.'};$('#hint').textContent=on?hints[mode]:'Нажмите верхнюю кнопку для включения.';document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.mode===mode))}
function stopTone(){clearTimeout(toneTimer);playing=false;if(osc){try{osc.stop()}catch{}osc=null}}
function play(){if(playing){stopTone();draw();return}const AC=window.AudioContext||window.webkitAudioContext;if(AC){audio=audio||new AC();audio.resume()}playing=true;note=0;beat()}
function beat(){if(!playing)return;const [freq,duration]=melody[note],ms=duration*145;if(audio&&freq){osc=audio.createOscillator();const gain=audio.createGain();osc.type='square';osc.frequency.value=freq;osc.connect(gain);gain.connect(audio.destination);const t=audio.currentTime;gain.gain.setValueAtTime(.055,t);gain.gain.setValueAtTime(.055,t+ms/1000*.8);gain.gain.linearRampToValueAtTime(0,t+ms/1000*.95);osc.start();osc.stop(t+ms/1000)}draw();toneTimer=setTimeout(()=>{note=(note+1)%melody.length;beat()},ms)}
function reset(){snake=[[18,7],[17,7],[16,7],[15,7]];food=[27,7];dir=next=[1,0];score=0;dead=running=false}
function tick(){dir=next;const x=snake[0][0]+dir[0],y=snake[0][1]+dir[1],eat=x===food[0]&&y===food[1];if(x<0||x>=40||y<0||y>=15||snake.slice(0,eat?snake.length:-1).some(p=>p[0]===x&&p[1]===y)){dead=true;running=false;clearInterval(gameTimer);draw();return}snake.unshift([x,y]);if(!eat)snake.pop();else{score++;if(snake.length===600){dead=true;running=false;clearInterval(gameTimer)}else do{food=[Math.floor(Math.random()*40),Math.floor(Math.random()*15)]}while(snake.some(p=>p[0]===food[0]&&p[1]===food[1]))}draw()}
function openMode(m){clearInterval(gameTimer);running=false;stopTone();on=true;mode=m;sent=false;lastKey='';note=0;if(m==='snake')reset();hint();draw()}
function press(k){if(k==='power'){if(on){openMode('home');on=false}else on=true;hint();draw();return}if(!on)return;
if(k==='C'){if(mode==='sms'&&msg&&!sent){msg=msg.slice(0,-1);lastKey='';draw()}else openMode('home');return}
if(mode==='home'){if(k==='ok'||k==='up'||k==='down')openMode('menu');else if(letters[k]){openMode('sms');press(k)}return}
if(mode==='menu'){if(k==='up'||k==='2')menu=(menu+2)%3;else if(k==='down'||k==='8')menu=(menu+1)%3;else if(k==='ok')openMode(modes[menu]);else if(['1','3'].includes(k))openMode(modes[Number(k)-1]);}
else if(mode==='snake'){if(k==='ok'||k==='5'){if(dead)reset();running=!running;clearInterval(gameTimer);if(running)gameTimer=setInterval(tick,160)}else{const d=({'2':[0,-1],up:[0,-1],'8':[0,1],down:[0,1],'4':[-1,0],'6':[1,0]})[k];if(d&&d[0]!==-dir[0]||d&&d[1]!==-dir[1])next=d}}
else if(mode==='sms'){if(sent){openMode('home');return}if(k==='ok'){if(msg){try{localStorage.setItem('nokia-sms',msg)}catch{}sent=true}}else if(k==='#'){upper=!upper;lastKey=''}else if(letters[k]){const now=Date.now(),set=letters[k],repeat=k===lastKey&&now-lastTime<900;if(repeat){msg=msg.slice(0,-1);letter=(letter+1)%set.length}else letter=0;if(msg.length<160){msg+=upper?set[letter]:set[letter].toLowerCase();lastKey=k;lastTime=now}}}
else if(mode==='tone'&&(k==='ok'||k==='5'))play();draw()}
document.querySelectorAll('[data-key]').forEach(b=>b.addEventListener('click',()=>press(b.dataset.key)));document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>openMode(b.dataset.mode)));
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey)return;if(e.key==='Enter'&&document.activeElement.matches('button:focus-visible'))return;let k=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'4',ArrowRight:'6',Enter:'ok',Escape:'C',Backspace:'C',' ':'ok'})[e.key];if(mode==='sms'&&on&&!sent&&e.key.length===1&&!/[0-9*#]/.test(e.key)){e.preventDefault();if(msg.length<160)msg+=e.key;lastKey='';draw();return}if(e.key==='Escape'){openMode('home');return}if(/^[0-9*#]$/.test(e.key))k=e.key;if(k){e.preventDefault();press(k);const b=document.querySelector('[data-key="'+k+'"]');if(b){b.classList.add('pressed');setTimeout(()=>b.classList.remove('pressed'),100)}}});
setInterval(()=>{if(mode==='home'&&on)draw()},1000);hint();draw();
