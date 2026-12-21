const screen = document.getElementById('screen');
const cards = [...document.querySelectorAll('.feature-card')];
const hintText = document.getElementById('hint-text');
const hintKeys = document.getElementById('hint-keys');
const modes = ['snake', 'sms', 'ringtone'];
const labels = { snake:'Змейка', sms:'Сообщения', ringtone:'Рингтон' };
const state = {
  mode:'home', selected:0, snake:null, snakeTimer:null,
  draft:load('nokia3310-draft',{to:'',text:''}), sent:false,
  smsLanguage:'ru', smsField:'text', multiTap:null, audio:null, ringTimer:null,
  ringPlaying:false, ringIndex:0, ringFrame:null
};
const alphabet = {
  ru:{'1':'.,?!','2':'абвг','3':'деёж','4':'зийк','5':'лмно','6':'прст','7':'уфхц','8':'чшщъ','9':'ыьэюя'},
  en:{'1':'.,?!','2':'abc','3':'def','4':'ghi','5':'jkl','6':'mno','7':'pqrs','8':'tuv','9':'wxyz'}
};
const tune = [['E5',1],['D5',1],['F#4',2],['G#4',2],['C#5',1],['B4',1],['D4',2],['E4',2],['B4',1],['A4',1],['C#4',2],['E4',2],['A4',4]];
const noteFreq = {E5:659.25,D5:587.33,'F#4':369.99,'G#4':415.30,'C#5':554.37,B4:493.88,D4:293.66,E4:329.63,A4:440,'C#4':277.18};

function load(key,fallback){try{return JSON.parse(localStorage.getItem(key)) || fallback}catch{return fallback}}
function saveDraft(){try{localStorage.setItem('nokia3310-draft',JSON.stringify(state.draft))}catch{}}
function escapeHtml(value){return String(value).replace(/[&"'<>]/g,c=>({'&':'&amp;','"':'&quot;',"'":'&#39;','<':'&lt;','>':'&gt;'}[c]))}
function statusBar(){
  const time=new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit'}).format(new Date());
  return `<div class="screen-status"><span class="status-left"><span class="signal">▂▄▆</span> NOKIA</span><span class="status-right">${time} <span class="battery"></span></span></div>`;
}
function footer(left,right,center=''){return `<div class="screen-footer"><span>${left}</span><span>${center}</span><span>${right}</span></div>`}
function render(){
  let content='';
  if(state.mode==='home'){
    const time=new Intl.DateTimeFormat('ru-RU',{hour:'2-digit',minute:'2-digit'}).format(new Date());
    const date=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long'}).format(new Date());
    content=`<div class="screen-content"><div class="home-screen"><div class="home-time">${time}</div><div class="home-date">${date.toUpperCase()}</div><div class="home-menu"><div class="home-menu-icon">${['▦','✉','♫'][state.selected]}</div></div><div class="home-menu-label">${labels[modes[state.selected]].toUpperCase()}</div></div></div>${footer('МЕНЮ','ВЫХОД','◀ ▶')}`;
  }else if(state.mode==='snake'){
    const game=state.snake;
    const overlay=game.status==='playing'?'':`<div class="snake-overlay"><strong>${game.status==='over'?'ИГРА ОКОНЧЕНА':game.status==='paused'?'ПАУЗА':'ЗМЕЙКА II'}</strong><small>${game.status==='over'?`СЧЁТ ${game.score} · РЕКОРД ${bestScore()}`:'НАЖМИТЕ OK'}</small></div>`;
    content=`<div class="screen-content"><div class="screen-title"><span>ЗМЕЙКА II</span><small>СЧЁТ ${String(game.score).padStart(3,'0')}</small></div><div class="snake-wrap"><canvas class="snake-board" id="snake-board" width="240" height="120" aria-label="Игровое поле Змейки"></canvas>${overlay}</div></div>${footer('СТАРТ','НАЗАД','← ↑ ↓ →')}`;
  }else if(state.mode==='sms'){
    content=state.sent
      ? `<div class="screen-content"><div class="sms-feedback"><div class="check">✓</div><strong>СООБЩЕНИЕ<br>ОТПРАВЛЕНО</strong><small>ДОСТАВЛЕНО В 2000-Й</small></div></div>${footer('НОВОЕ','НАЗАД')}`
      : `<div class="screen-content"><div class="sms-screen"><div class="sms-to"><label for="sms-to">КОМУ:</label><input id="sms-to" type="tel" inputmode="tel" autocomplete="off" placeholder="Номер" maxlength="20" value="${escapeHtml(state.draft.to)}"></div><textarea id="sms-text" maxlength="160" placeholder="Ваше сообщение..."></textarea><div class="sms-info"><span id="sms-lang">${state.smsLanguage.toUpperCase()} · ${state.smsLanguage==='ru'?'АБВ':'ABC'}</span><span id="sms-count">${state.draft.text.length}/160</span></div></div></div>${footer('ОТПР.','НАЗАД','# УДАЛ.')}`;
  }else{
    content=`<div class="screen-content"><div class="ring-screen"><div class="ring-heading"><span>♪ NOKIA TUNE</span><span id="ring-note">${state.ringPlaying?'♫':'♪'}</span></div><canvas id="ring-canvas" class="ring-canvas" width="240" height="94" aria-label="Визуализатор мелодии"></canvas><div class="ring-progress"><i id="ring-progress-fill"></i></div><div class="ring-caption"><span>GRANDE VALSE</span><span id="ring-state">${state.ringPlaying?'ИГРАЕТ':'ГОТОВО'}</span></div></div></div>${footer(state.ringPlaying?'СТОП':'ИГРАТЬ','НАЗАД','♫')}`;
  }
  screen.innerHTML=statusBar()+content;
  if(state.mode==='snake')drawSnake();
  if(state.mode==='sms'&&!state.sent)document.getElementById('sms-text').value=state.draft.text;
  if(state.mode==='ringtone')drawRing();
  updateCards();
}
function updateCards(){
  cards.forEach(card=>{const active=card.dataset.mode===state.mode||(state.mode==='home'&&card.dataset.mode===modes[state.selected]);card.classList.toggle('active',active);card.setAttribute('aria-pressed',String(active))});
  const info={
    home:['ВЫБЕРИТЕ РЕЖИМ','Выберите режим справа или стрелками телефона, затем нажмите центральную кнопку.','<kbd>←</kbd><kbd>→</kbd><kbd>ENTER</kbd><span>ВЫБОР</span>'],
    snake:['КАК ИГРАТЬ','Нажмите центральную кнопку, чтобы начать. Управляйте стрелками на клавиатуре или кнопками телефона.','<kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd><span>ДВИЖЕНИЕ</span>'],
    sms:['КАК ПИСАТЬ','Введите номер и текст с клавиатуры. Цифровые кнопки телефона работают как старый набор: нажимайте повторно для выбора буквы.','<kbd>*</kbd><span>ЯЗЫК</span><kbd>#</kbd><span>УДАЛИТЬ</span>'],
    ringtone:['КАК СЛУШАТЬ','Нажмите центральную кнопку телефона, чтобы включить классическую мелодию. Нажмите ещё раз, чтобы остановить.','<kbd>ENTER</kbd><span>ИГРАТЬ / СТОП</span>']
  }[state.mode];
  document.querySelector('.hint-top span:first-child').textContent=info[0];hintText.textContent=info[1];hintKeys.innerHTML=info[2];
}
function setMode(mode){
  if(!['home',...modes].includes(mode))return;
  if(state.mode==='ringtone'&&mode!=='ringtone')stopRing();
  if(state.mode==='snake')stopSnake();
  state.mode=mode;state.sent=false;state.multiTap=null;
  if(mode==='sms')state.smsField='text';
  if(mode==='snake')initSnake();
  if(mode!=='home')state.selected=modes.indexOf(mode);
  render();
}
function bestScore(){return Number(load('nokia3310-best',0))||0}
function initSnake(){state.snake={body:[{x:6,y:5},{x:5,y:5},{x:4,y:5}],dir:{x:1,y:0},next:{x:1,y:0},food:{x:14,y:5},score:0,status:'ready'}}
function stopSnake(){clearInterval(state.snakeTimer);state.snakeTimer=null}
function startSnake(){
  if(!state.snake||state.snake.status==='over')initSnake();
  if(state.snake.status==='playing'){state.snake.status='paused';stopSnake();render();return}
  state.snake.status='playing';render();stopSnake();state.snakeTimer=setInterval(tickSnake,145);
}
function steer(x,y){if(state.mode!=='snake')return;const g=state.snake;if(!g||g.status!=='playing')return;if(g.dir.x===-x&&g.dir.y===-y)return;g.next={x,y}}
function tickSnake(){
  const g=state.snake;if(!g||g.status!=='playing')return;g.dir=g.next;
  const head={x:g.body[0].x+g.dir.x,y:g.body[0].y+g.dir.y},ate=head.x===g.food.x&&head.y===g.food.y;
  if(head.x<0||head.x>=20||head.y<0||head.y>=10||g.body.slice(0,ate?undefined:-1).some(p=>p.x===head.x&&p.y===head.y)){
    g.status='over';stopSnake();if(g.score>bestScore())try{localStorage.setItem('nokia3310-best',String(g.score))}catch{}render();return;
  }
  g.body.unshift(head);if(!ate)g.body.pop();
  else{g.score+=10;const free=[];for(let y=0;y<10;y++)for(let x=0;x<20;x++)if(!g.body.some(p=>p.x===x&&p.y===y))free.push({x,y});if(!free.length){g.status='over';stopSnake()}else g.food=free[Math.floor(Math.random()*free.length)];document.querySelector('.screen-title small').textContent=`СЧЁТ ${String(g.score).padStart(3,'0')}`}
  drawSnake();
}
function drawSnake(){
  const canvas=document.getElementById('snake-board');if(!canvas||!state.snake)return;
  const ctx=canvas.getContext('2d'),g=state.snake;ctx.fillStyle='#a5b88a';ctx.fillRect(0,0,240,120);
  ctx.fillStyle='#9aac81';for(let x=0;x<20;x++)for(let y=0;y<10;y++)ctx.fillRect(x*12+5,y*12+5,1,1);
  ctx.fillStyle='#2d452d';g.body.forEach((p,i)=>{ctx.fillRect(p.x*12+1,p.y*12+1,10,10);if(i===0){ctx.fillStyle='#a5b88a';ctx.fillRect(p.x*12+7,p.y*12+3,2,2);ctx.fillStyle='#2d452d'}});
  ctx.fillStyle='#263c27';ctx.fillRect(g.food.x*12+3,g.food.y*12+3,6,6);ctx.fillRect(g.food.x*12+5,g.food.y*12+1,2,10);ctx.fillRect(g.food.x*12+1,g.food.y*12+5,10,2);
}
function updateSms(){
  const to=document.getElementById('sms-to'),msg=document.getElementById('sms-text');if(!to||!msg)return;
  state.draft={to:to.value,text:msg.value};saveDraft();document.getElementById('sms-count').textContent=`${msg.value.length}/160`;
}
function smsKey(key){
  if(state.sent){state.sent=false;render();return}
  const to=document.getElementById('sms-to'),msg=document.getElementById('sms-text');if(!msg)return;
  const target=state.smsField==='to'?to:msg;
  if(key==='#'){if(target.selectionStart===target.selectionEnd&&target.selectionStart>0)target.setSelectionRange(target.selectionStart-1,target.selectionEnd);target.setRangeText('',target.selectionStart,target.selectionEnd,'end');state.multiTap=null}
  else if(key==='*'){state.smsLanguage=state.smsLanguage==='ru'?'en':'ru';document.getElementById('sms-lang').textContent=`${state.smsLanguage.toUpperCase()} · ${state.smsLanguage==='ru'?'АБВ':'ABC'}`;state.multiTap=null}
  else if(target===to){target.setRangeText(key,target.selectionStart,target.selectionEnd,'end');state.multiTap=null}
  else if(key==='0'){target.setRangeText(' ',target.selectionStart,target.selectionEnd,'end');state.multiTap=null}
  else{const letters=alphabet[state.smsLanguage][key],now=Date.now(),previous=state.multiTap;if(previous&&previous.key===key&&now-previous.at<950&&target.selectionStart===previous.pos){const index=(previous.index+1)%letters.length;target.setRangeText(letters[index],target.selectionStart-1,target.selectionStart,'end');state.multiTap={key,at:now,index,pos:target.selectionStart}}else{target.setRangeText(letters[0],target.selectionStart,target.selectionEnd,'end');state.multiTap={key,at:now,index:0,pos:target.selectionStart}}}
  target.focus();updateSms();
}
function sendSms(){
  updateSms();const to=document.getElementById('sms-to'),msg=document.getElementById('sms-text');
  if(!state.draft.to.trim()){to.focus();to.placeholder='Введите номер';return}
  if(!state.draft.text.trim()){msg.focus();msg.placeholder='Введите сообщение';return}
  state.sent=true;try{const sent=load('nokia3310-sent',[]);sent.unshift({...state.draft,date:new Date().toISOString()});localStorage.setItem('nokia3310-sent',JSON.stringify(sent.slice(0,20)))}catch{}
  state.draft={to:'',text:''};saveDraft();render();
}
function playTone(freq,duration){
  if(!state.audio)return;const ctx=state.audio,osc=ctx.createOscillator(),gain=ctx.createGain();
  osc.type='sine';osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.12,ctx.currentTime+.012);gain.gain.exponentialRampToValueAtTime(.0001,ctx.currentTime+duration-.025);
  osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+duration);
}
function startRing(){
  if(state.ringPlaying){stopRing();render();return}
  try{state.audio ||= new (window.AudioContext||window.webkitAudioContext)();state.audio.resume()}catch{return}
  state.ringPlaying=true;state.ringIndex=0;render();nextNote();animateRing();
}
function nextNote(){
  if(!state.ringPlaying)return;if(state.ringIndex>=tune.length){stopRing();render();return}
  const [name,beats]=tune[state.ringIndex++],duration=beats*.18;playTone(noteFreq[name],duration*.9);
  const note=document.getElementById('ring-note');if(note)note.textContent=name;
  const fill=document.getElementById('ring-progress-fill');if(fill)fill.style.width=`${state.ringIndex/tune.length*100}%`;
  drawRing();state.ringTimer=setTimeout(nextNote,duration*1000);
}
function stopRing(){clearTimeout(state.ringTimer);cancelAnimationFrame(state.ringFrame);state.ringTimer=null;state.ringFrame=null;state.ringPlaying=false;state.ringIndex=0}
function animateRing(){if(!state.ringPlaying)return;drawRing();state.ringFrame=requestAnimationFrame(animateRing)}
function drawRing(){
  const canvas=document.getElementById('ring-canvas');if(!canvas)return;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#a5b88a';ctx.fillRect(0,0,240,94);ctx.fillStyle='#8fa681';for(let y=10;y<94;y+=20)ctx.fillRect(0,y,240,1);
  for(let i=0;i<28;i++){const wave=state.ringPlaying?Math.abs(Math.sin(i*.72+performance.now()*.012+state.ringIndex*.9))*33+8:Math.abs(Math.sin(i*.48))*13+4,h=Math.round(wave/4)*4;ctx.fillStyle=i<state.ringIndex*2.15&&state.ringPlaying?'#243c27':'#466044';ctx.fillRect(6+i*8,47-h/2,5,h)}
}
function action(name){
  if(name==='home'){setMode('home');return}
  if(name==='back'){if(state.mode!=='home')setMode('home');return}
  if(name==='call'){if(state.mode==='sms'){state.sent?(state.sent=false,render()):sendSms();return}if(state.mode==='home'){setMode(modes[state.selected]);return}if(state.mode==='ringtone'){startRing();return}if(state.mode==='snake'){startSnake();return}}
  if(name==='select'||name==='left'){if(state.mode==='home')setMode(modes[state.selected]);else if(state.mode==='snake')startSnake();else if(state.mode==='sms')state.sent?(state.sent=false,render()):sendSms();else if(state.mode==='ringtone')startRing();return}
  if(state.mode==='home'){if(['up','left-arrow'].includes(name))state.selected=(state.selected+2)%3;else if(['down','right-arrow'].includes(name))state.selected=(state.selected+1)%3;render();return}
  if(state.mode==='snake'){const dirs={up:[0,-1],down:[0,1],'left-arrow':[-1,0],'right-arrow':[1,0]};if(dirs[name])steer(...dirs[name])}
}
document.addEventListener('click',e=>{
  const card=e.target.closest('[data-mode]');if(card){setMode(card.dataset.mode);return}
  const key=e.target.closest('[data-key]');if(key){key.classList.add('pressed');setTimeout(()=>key.classList.remove('pressed'),130);if(state.mode==='sms')smsKey(key.dataset.key);else if(state.mode==='home'&&['1','2','3'].includes(key.dataset.key))setMode(modes[Number(key.dataset.key)-1]);return}
  const button=e.target.closest('[data-action]');if(button)action(button.dataset.action);
});
document.querySelector('.brand').addEventListener('click',()=>setMode('home'));
screen.addEventListener('input',e=>{if(e.target.matches('#sms-to,#sms-text')){state.multiTap=null;updateSms()}});
screen.addEventListener('focusin',e=>{if(e.target.id==='sms-to')state.smsField='to';if(e.target.id==='sms-text')state.smsField='text'});
document.addEventListener('keydown',e=>{
  const typing=e.target.matches('input,textarea');
  if(e.key==='Escape'){e.preventDefault();action('back');return}
  if(e.target.closest('button')&&['Enter',' '].includes(e.key))return;
  if(state.mode==='sms'){
    if(e.key==='Enter'&&e.ctrlKey){e.preventDefault();sendSms();return}
    if(!typing&&/^[0-9*#]$/.test(e.key)){e.preventDefault();smsKey(e.key);return}
    if(typing)return;
  }
  const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left-arrow',ArrowRight:'right-arrow',Enter:'select',' ':'select',Backspace:'back'};
  if(map[e.key]){e.preventDefault();action(map[e.key])}
  if(state.mode==='home'&&/^[1-3]$/.test(e.key)){e.preventDefault();setMode(modes[Number(e.key)-1])}
});
setInterval(()=>{if(state.mode==='home')render()},30000);
render();
