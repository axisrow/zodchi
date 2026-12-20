const screenContent = document.querySelector('#screenContent');
const leftSoft = document.querySelector('#leftSoft');
const rightSoft = document.querySelector('#rightSoft');
const menu = [
  {name:'Сообщения', icon:'✉', action:'sms'},
  {name:'Змейка', icon:'〰', action:'snake'},
  {name:'Рингтон', icon:'♫', action:'ring'}
];
let mode = 'home';
let selected = 0;
let previousMode = 'menu';
let snakeTimer = null;
let audioContext = null;
let ringing = false;
let ringTimer = null;
let noteIndex = 0;

function renderHome(){
  mode='home';
  screenContent.innerHTML='<div class="home-screen"><div class="pixel-art">  ▄▄    ▄▄\n █  █  █  █\n █  ▀▀▀▀  █\n  ▀▄    ▄▀</div><strong>12:34</strong><p>ПОНЕДЕЛЬНИК · 20 МАЯ</p></div>';
  leftSoft.textContent='МЕНЮ';rightSoft.textContent='ИМЕНА';
}
function renderMenu(){
  mode='menu';
  screenContent.innerHTML='<div class="menu-screen"><div class="menu-title">ГЛАВНОЕ МЕНЮ</div>'+menu.map((item,i)=>`<div class="menu-item ${i===selected?'active':''}"><b>${item.icon} ${item.name}</b><span>${i===selected?'◀':''}</span></div>`).join('')+'</div>';
  leftSoft.textContent='ВЫБОР';rightSoft.textContent='НАЗАД';
}
function goBack(){
  stopSnake();stopRingtone();
  if(mode==='gameover'||mode==='playing'||mode==='sms'||mode==='ring'){renderMenu();return;}
  if(mode==='menu'){renderHome();return;}
  renderHome();
}
function openSelected(){
  const action=menu[selected].action;
  if(action==='sms')renderSms();
  if(action==='snake')startSnake();
  if(action==='ring')renderRingtone();
}

let snake={body:[],direction:{x:1,y:0},next:{x:1,y:0},food:{x:9,y:6},score:0,paused:false};
function startSnake(){
  clearInterval(snakeTimer);snake={body:[{x:5,y:5},{x:4,y:5},{x:3,y:5}],direction:{x:1,y:0},next:{x:1,y:0},food:{x:9,y:6},score:0,paused:false};mode='playing';
  screenContent.innerHTML='<div class="game-ui"><div class="game-head"><span>ЗМЕЙКА</span><span>СЧЁТ <b id="score">0</b></span></div><canvas class="game-canvas" width="120" height="88" aria-label="Поле игры Змейка"></canvas><p class="game-hint">СТРЕЛКИ · 5 ПАУЗА</p></div>';
  leftSoft.textContent='ПАУЗА';rightSoft.textContent='ВЫХОД';drawSnake();snakeTimer=setInterval(tickSnake,145);
}
function drawSnake(){
  const canvas=document.querySelector('.game-canvas');if(!canvas)return;
  const ctx=canvas.getContext('2d');ctx.clearRect(0,0,120,88);ctx.fillStyle='#283428';ctx.fillRect(snake.food.x*8+2,snake.food.y*8+2,4,4);
  snake.body.forEach((part,i)=>{ctx.fillStyle=i?'#3b4937':'#1f291f';ctx.fillRect(part.x*8+1,part.y*8+1,6,6)});
}
function tickSnake(){
  if(snake.paused)return;snake.direction=snake.next;
  const head={x:snake.body[0].x+snake.direction.x,y:snake.body[0].y+snake.direction.y};
  if(head.x<0||head.x>=15||head.y<0||head.y>=11||snake.body.some(p=>p.x===head.x&&p.y===head.y)){clearInterval(snakeTimer);mode='gameover';screenContent.innerHTML=`<div class="game-ui"><div class="pixel-heart">×</div><b>ИГРА ОКОНЧЕНА</b><p>СЧЁТ: ${snake.score}</p><button class="screen-action" id="again">ЕЩЁ РАЗ</button></div>`;document.querySelector('#again').onclick=startSnake;leftSoft.textContent='ПОВТОР';rightSoft.textContent='НАЗАД';return;}
  snake.body.unshift(head);
  if(head.x===snake.food.x&&head.y===snake.food.y){snake.score++;document.querySelector('#score').textContent=snake.score;do{snake.food={x:Math.floor(Math.random()*15),y:Math.floor(Math.random()*11)}}while(snake.body.some(p=>p.x===snake.food.x&&p.y===snake.food.y));}else snake.body.pop();drawSnake();
}
function setDirection(x,y){if(x===-snake.direction.x&&y===-snake.direction.y)return;snake.next={x,y};}

function renderSms(){
  previousMode='menu';mode='sms';screenContent.innerHTML='<div class="sms-ui"><div class="sms-title">НОВОЕ СООБЩЕНИЕ</div><textarea class="sms-area" id="smsText" maxlength="160" placeholder="Введите текст…"></textarea><div class="sms-foot"><span>Кому: +7 900 000-00-00</span><span><b id="smsCount">0</b>/160</span></div><div class="sms-actions"><button id="sendSms">ОТПРАВИТЬ</button><button id="clearSms">ОЧИСТИТЬ</button></div></div>';
  leftSoft.textContent='ОТПРАВИТЬ';rightSoft.textContent='НАЗАД';
  const area=document.querySelector('#smsText');area.addEventListener('input',()=>document.querySelector('#smsCount').textContent=area.value.length);
  document.querySelector('#sendSms').onclick=sendSms;document.querySelector('#clearSms').onclick=()=>{area.value='';area.dispatchEvent(new Event('input'))};
}
function sendSms(){
  const area=document.querySelector('#smsText');if(!area)return;
  if(!area.value.trim()){area.focus();return;}
  const sent=area.value;screenContent.innerHTML=`<div class="sms-ui"><div class="sms-title">СООБЩЕНИЕ ОТПРАВЛЕНО</div><p style="font-size:8px;line-height:1.5">${escapeHtml(sent)}</p><p style="font-size:7px">ДОСТАВЛЕНО ✓</p></div>`;leftSoft.textContent='ОК';rightSoft.textContent='НАЗАД';
}
function escapeHtml(text){return text.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
const ringtone=[659,523,587,392,440,349,392,330,392,523,659,523,587,392,440,349,392,330,392,523];
function renderRingtone(){
  mode='ring';screenContent.innerHTML='<div class="ring-ui"><div class="ring-notes">♫ ♪ ♫</div><b>NOKIA TUNE</b><p>GRAND VALS · FRANCISCO TÁRREGA</p><small>Полифония? Нет. Зато душевно.</small><button id="ringButton">▶ СЛУШАТЬ</button></div>';
  leftSoft.textContent='СЛУШАТЬ';rightSoft.textContent='НАЗАД';document.querySelector('#ringButton').onclick=toggleRingtone;
}
function toggleRingtone(){
  if(ringing){stopRingtone();return;}
  try{audioContext=audioContext||new(window.AudioContext||window.webkitAudioContext)();audioContext.resume();}catch(e){return;}
  ringing=true;noteIndex=0;document.querySelector('#ringButton').textContent='■ СТОП';ringTimer=setInterval(playNote,220);playNote();
}
function playNote(){
  if(!ringing)return;const frequency=ringtone[noteIndex%ringtone.length];noteIndex++;
  const osc=audioContext.createOscillator(),gain=audioContext.createGain();osc.type='square';osc.frequency.value=frequency;gain.gain.setValueAtTime(.035,audioContext.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audioContext.currentTime+.19);osc.connect(gain);gain.connect(audioContext.destination);osc.start();osc.stop(audioContext.currentTime+.2);
}
function stopRingtone(){if(!ringing)return;ringing=false;clearInterval(ringTimer);const button=document.querySelector('#ringButton');if(button)button.textContent='▶ СЛУШАТЬ';}
function stopSnake(){clearInterval(snakeTimer);}

function handleKey(key){
  if(mode==='home'){if(key==='enter'||key==='ArrowDown')renderMenu();return;}
  if(mode==='menu'){
    if(key==='ArrowDown'){selected=(selected+1)%menu.length;renderMenu();}
    else if(key==='ArrowUp'){selected=(selected+menu.length-1)%menu.length;renderMenu();}
    else if(key==='enter')openSelected();else if(key==='Escape'||key==='Backspace')goBack();return;
  }
  if(mode==='playing'){
    if(key==='ArrowUp')setDirection(0,-1);if(key==='ArrowDown')setDirection(0,1);if(key==='ArrowLeft')setDirection(-1,0);if(key==='ArrowRight')setDirection(1,0);
    if(key==='5'||key===' '){snake.paused=!snake.paused;const hint=document.querySelector('.game-hint');if(hint)hint.textContent=snake.paused?'ПАУЗА · 5 ПРОДОЛЖИТЬ':'СТРЕЛКИ · 5 ПАУЗА';}if(key==='Escape'||key==='Backspace')goBack();return;
  }
  if(mode==='sms'){
    if(key==='Escape'||key==='Backspace'&&document.activeElement!==document.querySelector('#smsText'))goBack();else if(key==='enter'&&document.activeElement!==document.querySelector('#smsText'))sendSms();return;
  }
  if(mode==='ring'&&(key==='Escape'||key==='Backspace'))goBack();
}
document.querySelector('#selectKey').addEventListener('click',()=>handleKey('enter'));
document.querySelector('#leftKey').addEventListener('click',()=>mode==='home'?renderMenu():mode==='menu'?openSelected():mode==='playing'?(snake.paused=!snake.paused):mode==='sms'?sendSms():toggleRingtone());
document.querySelector('#rightKey').addEventListener('click',goBack);
document.querySelectorAll('.phone-key').forEach(button=>button.addEventListener('click',()=>{
  const value=button.dataset.key;
  if(mode==='home'&&value==='0')renderMenu();
  else if(mode==='sms'){
    const area=document.querySelector('#smsText');if(value==='0')area.value+=' ';else if(value==='#')area.value+='';else if(value==='*')area.value+='+';else area.value+=value;area.dispatchEvent(new Event('input'));area.focus();
  }else if(mode==='playing'&&value==='5')handleKey('5');
}));
document.addEventListener('keydown',event=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(event.key))event.preventDefault();handleKey(event.key==='Enter'?'enter':event.key)});
renderHome();
