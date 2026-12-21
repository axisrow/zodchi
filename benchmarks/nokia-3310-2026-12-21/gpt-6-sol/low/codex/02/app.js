const screen = document.querySelector('#screen');
const statusLeft = document.querySelector('#status-left');
const softLeft = document.querySelector('#soft-left');
const softRight = document.querySelector('#soft-right');
const features = [...document.querySelectorAll('.feature')];
let mode = 'home';
let menuIndex = 0;
let smsText = '';
let smsSent = false;
let lastTap = { key: '', time: 0, index: 0 };
let snake = [{ x: 7, y: 5 }, { x: 6, y: 5 }, { x: 5, y: 5 }];
let food = { x: 11, y: 5 };
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let score = 0;
let gameState = 'ready';
let gameTimer;
let audioContext;
let ringTimer;
let ringPlaying = false;
let ringStep = 0;
const modes = ['snake', 'sms', 'ringtone'];
const multiTap = { '1': '.,?!1', '2': 'АБВГ2', '3': 'ДЕЁЖ3', '4': 'ЗИЙК4', '5': 'ЛМНО5', '6': 'ПРСТ6', '7': 'УФХЦ7', '8': 'ЧШЩЪ8', '9': 'ЫЬЭЮ9', '0': ' 0' };
const melody = [659, 587, 370, 415, 554, 494, 294, 330, 494, 440, 277, 330, 440, 392, 247, 330, 392, 440, 330, 370, 494, 440, 370, 330, 294, 330, 370, 392, 440, 494, 554, 587];
function escapeHtml(value) { return value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function setMode(value) {
  if (mode === 'ringtone' && value !== 'ringtone') stopRingtone();
  if (mode === 'snake' && value !== 'snake') clearInterval(gameTimer);
  mode = value;
  features.forEach(button => button.classList.toggle('active', button.dataset.mode === value));
  render();
}
function render() {
  statusLeft.textContent = mode === 'home' ? 'NOKIA' : { menu:'МЕНЮ', snake:'SNAKE II', sms:'СООБЩЕНИЕ', ringtone:'МЕЛОДИЯ' }[mode];
  softLeft.textContent = {home:'МЕНЮ', menu:'ВЫБРАТЬ', snake: gameState === 'playing' ? 'ПАУЗА' : 'ИГРАТЬ', sms:'ОТПРАВ.', ringtone:ringPlaying?'СТОП':'ПУСК'}[mode];
  softRight.textContent = mode === 'home' ? '3310' : 'НАЗАД';
  if (mode === 'home') {
    const now = new Date();
    screen.innerHTML = `<div class="home-screen"><div class="big-time">${now.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}</div><div class="date">${now.toLocaleDateString('ru-RU',{day:'numeric',month:'long'})}</div><div class="prompt">Нажмите МЕНЮ</div></div>`;
  } else if (mode === 'menu') {
    screen.innerHTML = `<div class="lcd-title">МЕНЮ</div><div class="lcd-menu">${['▦  Змейка','✉  Сообщения','♫  Мелодия'].map((item,i)=>`<div class="${i===menuIndex?'selected':''}">${item}</div>`).join('')}</div>`;
  } else if (mode === 'snake') {
    screen.innerHTML = `<div class="game-line"><span>ЗМЕЙКА</span><span>СЧЁТ ${String(score).padStart(3,'0')}</span></div><canvas class="game-canvas" width="168" height="96" aria-label="Игровое поле"></canvas>${gameState==='playing'?'':`<div class="game-overlay">${gameState==='over'?'ИГРА ОКОНЧЕНА':gameState==='paused'?'ПАУЗА':'SNAKE II'}<small>${gameState==='over'?'ENTER — ЕЩЁ РАЗ':'ENTER — НАЧАТЬ'}</small></div>`}`;
    drawSnake();
  } else if (mode === 'sms') {
    screen.innerHTML = `<div class="sms-label">Кому: другу ☺</div>${smsSent?'<div class="sms-sent">✓ СООБЩЕНИЕ<br>ОТПРАВЛЕНО</div>':`<textarea class="sms-input" maxlength="160" placeholder="Ваше сообщение..." aria-label="Текст SMS">${escapeHtml(smsText)}</textarea><div class="sms-counter">${smsText.length}/160</div>`}`;
    const field = screen.querySelector('textarea');
    if (field) field.addEventListener('input', () => { smsText = field.value.slice(0,160); screen.querySelector('.sms-counter').textContent = `${smsText.length}/160`; smsSent=false; });
  } else {
    screen.innerHTML = `<div class="lcd-title">NOKIA TUNE</div><div class="ring-visual ${ringPlaying?'playing':''}">${Array.from({length:25},(_,i)=>`<span style="--h:${9+(i*17%38)}px;--d:-${(i%7)*.09}s"></span>`).join('')}</div><div class="ring-note">♪ GRAN VALS ♪</div><div class="ring-action">${ringPlaying?'♫ ИГРАЕТ':'ENTER — СЛУШАТЬ'}</div>`;
  }
}
function resetSnake() { snake=[{x:7,y:5},{x:6,y:5},{x:5,y:5}]; food={x:11,y:5}; direction={x:1,y:0}; nextDirection={x:1,y:0}; score=0; gameState='ready'; clearInterval(gameTimer); render(); }
function drawSnake() {
  const canvas=screen.querySelector('canvas'); if(!canvas)return;
  const ctx=canvas.getContext('2d'); ctx.fillStyle='#a9bc88';ctx.fillRect(0,0,168,96);
  ctx.fillStyle='#334a31';ctx.fillRect(food.x*8+1,food.y*8+1,6,6);
  snake.forEach((part,i)=>{ctx.fillStyle=i===0?'#263c2d':'#3a5235';ctx.fillRect(part.x*8+1,part.y*8+1,7,7);});
  ctx.fillStyle='#a9bc88';ctx.fillRect(snake[0].x*8+5,snake[0].y*8+2,1,1);
}
function stepSnake() {
  direction=nextDirection;
  const head={x:snake[0].x+direction.x,y:snake[0].y+direction.y};
  const eating=head.x===food.x&&head.y===food.y;
  if(head.x<0||head.x>=21||head.y<0||head.y>=12||snake.slice(0,eating?undefined:-1).some(p=>p.x===head.x&&p.y===head.y)){gameState='over';clearInterval(gameTimer);render();return;}
  snake.unshift(head);if(eating){score+=10;const free=[];for(let y=0;y<12;y++)for(let x=0;x<21;x++)if(!snake.some(p=>p.x===x&&p.y===y))free.push({x,y});food=free[Math.floor(Math.random()*free.length)]||{x:-1,y:-1};}else snake.pop();
  const label=screen.querySelector('.game-line span:last-child');if(label)label.textContent=`СЧЁТ ${String(score).padStart(3,'0')}`;drawSnake();
}
function toggleSnake() { if(gameState==='playing'){gameState='paused';clearInterval(gameTimer);render();return;} if(gameState==='over')resetSnake();gameState='playing';render();clearInterval(gameTimer);gameTimer=setInterval(stepSnake,145); }
function changeDirection(key){const dirs={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};const wanted=dirs[key];if(wanted&&!(wanted.x===-direction.x&&wanted.y===-direction.y))nextDirection=wanted;}
function tapSms(key){if(smsSent){smsSent=false;smsText='';}if(key==='hash'){smsText=smsText.slice(0,-1);lastTap.key='';}else if(key==='star'){smsText=(smsText+' ').slice(0,160);lastTap.key='';}else {const chars=multiTap[key];if(!chars)return;const now=Date.now();if(lastTap.key===key&&now-lastTap.time<850&&smsText.length){lastTap.index=(lastTap.index+1)%chars.length;smsText=smsText.slice(0,-1)+chars[lastTap.index];}else{lastTap.index=0;smsText=(smsText+chars[0]).slice(0,160);}lastTap.key=key;lastTap.time=now;}render();}
function playTone(freq,duration){if(!audioContext)return;const oscillator=audioContext.createOscillator();const gain=audioContext.createGain();oscillator.type='sine';oscillator.frequency.value=freq;gain.gain.setValueAtTime(.0001,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.09,audioContext.currentTime+.015);gain.gain.exponentialRampToValueAtTime(.0001,audioContext.currentTime+duration);oscillator.connect(gain);gain.connect(audioContext.destination);oscillator.start();oscillator.stop(audioContext.currentTime+duration+.01);}
function stopRingtone(){clearInterval(ringTimer);ringPlaying=false;render();}
function toggleRingtone(){if(ringPlaying){stopRingtone();return;}try{audioContext=audioContext||new (window.AudioContext||window.webkitAudioContext)();audioContext.resume();}catch(e){return;}ringPlaying=true;ringStep=0;render();playTone(melody[ringStep++],.16);ringTimer=setInterval(()=>{if(ringStep>=melody.length){stopRingtone();return;}playTone(melody[ringStep++],.16);},190);}
function handleKey(key){if(key==='home'){setMode('home');return;}if(key==='back'){if(mode==='menu')setMode('home');else if(mode!=='home')setMode('menu');return;}if(mode==='home'){if(key==='select'||key==='call')setMode('menu');return;}if(mode==='menu'){if(key==='up')menuIndex=(menuIndex+2)%3;else if(key==='down')menuIndex=(menuIndex+1)%3;else if(key==='select'||key==='call'){setMode(modes[menuIndex]);return;}else if(['1','2','3'].includes(key)){menuIndex=Number(key)-1;setMode(modes[menuIndex]);return;}render();return;}if(mode==='snake'){if(['up','down','left','right'].includes(key))changeDirection(key);else if(key==='select'||key==='call')toggleSnake();return;}if(mode==='sms'){if(key==='select'||key==='call'){if(smsText.trim()){smsSent=true;render();}}else tapSms(key);return;}if(mode==='ringtone'&&(key==='select'||key==='call'))toggleRingtone();}
document.querySelectorAll('[data-key]').forEach(button=>button.addEventListener('click',()=>handleKey(button.dataset.key)));
features.forEach(button=>button.addEventListener('click',()=>{if(button.dataset.mode==='snake')resetSnake();setMode(button.dataset.mode);}));
document.addEventListener('keydown',event=>{const field=document.activeElement;if(field&&field.matches('textarea')){if(event.key==='Escape'){field.blur();handleKey('back');event.preventDefault();}return;}const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'select',Escape:'back',Backspace:'hash','*':'star','#':'hash',' ':'select'};const key=map[event.key]||(/^[0-9]$/.test(event.key)?event.key:null);if(key){event.preventDefault();handleKey(key);}});
render();
