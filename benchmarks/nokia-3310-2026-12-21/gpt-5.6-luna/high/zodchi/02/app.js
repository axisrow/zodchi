const app=document.querySelector('#app');
app.innerHTML=`<section class='phone' aria-label='Nokia 3310'>
  <div class='brand'>NOKIA</div>
  <div class='screen-frame'><canvas id='screen' width='168' height='96'></canvas></div>
  <div class='soft'><button data-action='left'>Выбрать</button><button data-action='right'>Назад</button></div>
  <div class='nav'><button data-dir='up'>▲</button><button class='center' data-action='left'>OK</button><button data-dir='down'>▼</button></div>
  <div class='keypad'>
    <button class='key' data-key='1'>1<small>.,?!</small></button><button class='key' data-key='2'>2<small>ABC</small></button><button class='key' data-key='3'>3<small>DEF</small></button>
    <button class='key' data-key='4'>4<small>GHI</small></button><button class='key' data-key='5'>5<small>JKL</small></button><button class='key' data-key='6'>6<small>MNO</small></button>
    <button class='key' data-key='7'>7<small>PQRS</small></button><button class='key' data-key='8'>8<small>TUV</small></button><button class='key' data-key='9'>9<small>WXYZ</small></button>
    <button class='key' data-key='*'>*</button><button class='key' data-key='0'>0<small>пробел</small></button><button class='key' data-key='#'>#</button>
  </div><div class='hint'>стрелки · OK · клавиатура</div>
</section>`;

const canvas=document.querySelector('#screen');
const ctx=canvas.getContext('2d');
const W=168,H=96;
const bg='#a8c58b', ink='#17251d', dark='#405f43', light='#c5dda2';
let mode='home', menuIndex=0, smsText='', tapDigit='', tapIndex=0, tapAt=0, tapTimer;
let snake=[], food={x:15,y:4}, direction={x:1,y:0}, nextDirection={x:1,y:0}, score=0, gameOver=false, snakeTimer;
let ringPlaying=false, ringTimer, ringStep=0, audioContext;
const menuItems=['Змейка','Новое SMS','Рингтон','Инфо'];
const letters={'1':'.,?!','2':'ABC','3':'DEF','4':'GHI','5':'JKL','6':'MNO','7':'PQRS','8':'TUV','9':'WXYZ','*':'.,!?-'};
const melody=[659,659,0,659,523,659,784,392,523,392,330,440,494,466,440];

function txt(value,x,y,size=8,color=ink){ctx.fillStyle=color;ctx.font='bold '+size+'px monospace';ctx.textBaseline='top';ctx.fillText(String(value),x,y)}
function clear(){ctx.fillStyle=bg;ctx.fillRect(0,0,W,H)}
function drawStatus(title){txt('▮▮▮',2,2,7,dark);txt('NOKIA',66,2,7,dark);txt(title,2,11,8,ink)}
function drawHome(){clear();txt('▮▮▮',3,4,8,dark);txt('▰',145,3,10,dark);txt(new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}),2,18,14,ink);txt('NOKIA 3310',31,43,12,ink);txt('Классический телефон',22,59,8,dark);txt(new Date().toLocaleDateString('ru-RU',{day:'2-digit',month:'2-digit'}),68,79,8,dark);txt('Меню',5,87,7,ink);txt('OK',145,87,7,ink)}
function drawMenu(){clear();drawStatus('МЕНЮ');menuItems.forEach((item,i)=>{const y=26+i*15;if(i===menuIndex){ctx.fillStyle=ink;ctx.fillRect(2,y-1,164,13);txt((i+1)+'. '+item,6,y,8,light)}else txt((i+1)+'. '+item,6,y,8,ink)});txt('▲▼  выбрать',3,87,7,dark)}
function drawAbout(){clear();drawStatus('ИНФО');txt('NOKIA 3310',38,28,12,ink);txt('Пиксельный телефон',22,47,8,dark);txt('Змейка · SMS · рингтон',10,60,8,dark);txt('Назад — в меню',44,87,7,ink)}
function drawSnake(){clear();drawStatus('ЗМЕЙКА  '+score);const top=18,size=8;ctx.strokeStyle=dark;ctx.strokeRect(0,top,W-1,72);snake.forEach((part,i)=>{ctx.fillStyle=i===0?ink:dark;ctx.fillRect(part.x*size+1,top+part.y*size+1,6,6)});ctx.fillStyle=ink;ctx.fillRect(food.x*size+2,top+food.y*size+2,4,4);if(gameOver){ctx.fillStyle='rgba(197,221,162,.92)';ctx.fillRect(25,39,118,25);txt('ИГРА ОКОНЧЕНА',35,44,8,ink);txt('OK — заново',50,54,8,ink)}}
function smsLines(){const result=[];smsText.split('\\n').forEach(part=>{if(!part){result.push('');return}for(let i=0;i<part.length;i+=20)result.push(part.slice(i,i+20))});return result}
function drawSMS(){clear();drawStatus('SMS  '+smsText.length+'/160');const lines=smsLines();const visible=lines.slice(-5);visible.forEach((line,i)=>txt(line,3,25+i*11,8,ink));if(lines.length<5)txt('▌',3+Math.min(19,(visible[visible.length-1]||'').length)*8,25+(visible.length-1)*11,8,ink);txt('2abc 0 пробел',3,87,7,dark)}
function drawRingtone(){clear();drawStatus(ringPlaying?'РИНГТОН  ▶':'РИНГТОН  ■');const time=performance.now()/170;for(let i=0;i<21;i++){const wave=Math.abs(Math.sin(time+i*.65));const height=8+wave*38;ctx.fillStyle=i%3===0?ink:dark;ctx.fillRect(i*8,78-height,5,height)};txt('Nokia Tune',50,28,10,ink);txt(ringPlaying?'ИГРАЕТ':'OK — прослушать',38,87,7,ink)}
function render(){if(mode==='home')drawHome();else if(mode==='menu')drawMenu();else if(mode==='snake')drawSnake();else if(mode==='sms')drawSMS();else if(mode==='ringtone')drawRingtone();else drawAbout()}
function startSnake(){clearInterval(snakeTimer);snake=[{x:10,y:4},{x:9,y:4},{x:8,y:4}];direction={x:1,y:0};nextDirection={x:1,y:0};score=0;gameOver=false;placeFood();snakeTimer=setInterval(snakeStep,180)}
function placeFood(){do{food={x:Math.floor(Math.random()*21),y:Math.floor(Math.random()*9)}}while(snake.some(p=>p.x===food.x&&p.y===food.y))}
function snakeStep(){if(gameOver)return;direction=nextDirection;const head={x:snake[0].x+direction.x,y:snake[0].y+direction.y};if(head.x<0||head.x>20||head.y<0||head.y>8||snake.some(p=>p.x===head.x&&p.y===head.y)){gameOver=true;render();return}snake.unshift(head);if(head.x===food.x&&head.y===food.y){score++;placeFood()}else snake.pop();render()}
function setDirection(x,y){if(mode!=='snake'||gameOver)return;if(x+direction.x===0&&y+direction.y===0)return;nextDirection={x,y}}
function moveMenu(delta){if(mode!=='menu')return;menuIndex=(menuIndex+delta+menuItems.length)%menuItems.length;render()}
function setMode(next){if(mode==='ringtone'&&next!=='ringtone')stopRing();mode=next;if(next==='snake')startSnake();render()}
function activateMenu(){if(menuIndex===0)setMode('snake');else if(menuIndex===1)setMode('sms');else if(menuIndex===2)setMode('ringtone');else setMode('about')}
function resetTap(){tapDigit='';tapIndex=0;clearTimeout(tapTimer)}
function addSMS(value){if(smsText.length<160){smsText+=value;resetTap();render()}}
function multiTap(key){if(key==='0'){addSMS(' ');return}if(key==='#'){addSMS('\\n');return}const chars=letters[key];if(!chars)return;const now=Date.now();if(tapDigit===key&&now-tapAt<900&&smsText.length){tapIndex=(tapIndex+1)%chars.length;smsText=smsText.slice(0,-1)+chars[tapIndex]}else{tapDigit=key;tapIndex=0;if(smsText.length<160)smsText+=chars[0]}tapAt=now;clearTimeout(tapTimer);tapTimer=setTimeout(resetTap,950);render()}
function toggleRing(){if(ringPlaying){stopRing();return}ringPlaying=true;ringStep=0;if(!audioContext){const AC=window.AudioContext||window.webkitAudioContext;if(AC)audioContext=new AC()}playTone();render()}
function playTone(){if(!ringPlaying)return;const frequency=melody[ringStep%melody.length];if(audioContext&&frequency){const oscillator=audioContext.createOscillator();const gain=audioContext.createGain();oscillator.type='square';oscillator.frequency.value=frequency;gain.gain.setValueAtTime(.035,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+.18);oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start();oscillator.stop(audioContext.currentTime+.19)}ringStep++;ringTimer=setTimeout(playTone,220)}
function stopRing(){ringPlaying=false;clearTimeout(ringTimer);render()}
function action(name){if(name==='right'){if(mode==='home')return;setMode(mode==='menu'?'home':'menu');return}if(name!=='left')return;if(mode==='home')setMode('menu');else if(mode==='menu')activateMenu();else if(mode==='snake'){if(gameOver){startSnake();render()}}else if(mode==='sms'){smsText=smsText.slice(0,-1);resetTap();render()}else if(mode==='ringtone')toggleRing();else setMode('menu')}
function handleKey(key){if(mode==='menu'){if(key==='2')moveMenu(-1);else if(key==='8')moveMenu(1);else if(key==='5')activateMenu();return}if(mode==='snake'){if(key==='2')setDirection(0,-1);else if(key==='4')setDirection(-1,0);else if(key==='6')setDirection(1,0);else if(key==='8')setDirection(0,1);else if(key==='5'&&gameOver){startSnake();render()}return}if(mode==='sms'){multiTap(key)}}

document.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>action(button.dataset.action)));
document.querySelectorAll('[data-dir]').forEach(button=>button.addEventListener('click',()=>{if(mode==='menu')moveMenu(button.dataset.dir==='up'?-1:1);else setDirection(0,button.dataset.dir==='up'?-1:1)}));
document.querySelectorAll('[data-key]').forEach(button=>button.addEventListener('click',()=>handleKey(button.dataset.key)));
document.addEventListener('keydown',event=>{if(event.key==='ArrowUp'){event.preventDefault();if(mode==='menu')moveMenu(-1);else setDirection(0,-1)}else if(event.key==='ArrowDown'){event.preventDefault();if(mode==='menu')moveMenu(1);else setDirection(0,1)}else if(event.key==='ArrowLeft'){event.preventDefault();setDirection(-1,0)}else if(event.key==='ArrowRight'){event.preventDefault();setDirection(1,0)}else if(event.key==='Enter'||event.key===' '){event.preventDefault();action('left')}else if(event.key==='Escape'){event.preventDefault();action('right')}else if(event.key==='Backspace'&&mode==='sms'){event.preventDefault();smsText=smsText.slice(0,-1);resetTap();render()}else if(mode==='sms'&&event.key.length===1&&/[\\p{L}\\p{N} ]/u.test(event.key)){event.preventDefault();addSMS(event.key.toUpperCase())}else if(/^[0-9*#]$/.test(event.key))handleKey(event.key)});
function animate(){if(mode==='ringtone')drawRingtone();requestAnimationFrame(animate)}
render();requestAnimationFrame(animate);
