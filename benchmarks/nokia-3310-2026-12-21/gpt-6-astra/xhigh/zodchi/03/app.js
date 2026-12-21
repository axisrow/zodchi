'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const canvas = $('#screen');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
const LCD = '#a3b580';
const INK = '#2d4327';
const font = {
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[31,4,4,4,4,4,31],J:[7,2,2,2,18,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
  '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[14,16,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,1,14],':':[0,4,4,0,4,4,0],'/':[1,1,2,4,8,16,16],'-':[0,0,0,31,0,0,0],'.':[0,0,0,0,0,12,12],'!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],'>':[16,8,4,2,4,8,16],'<':[1,2,4,8,4,2,1]
};
function pixelText(text,x,y,scale=1){
  ctx.fillStyle=INK;
  Array.from(String(text).toUpperCase()).forEach((character,index)=>{
    const rows=font[character];
    if(!rows)return;
    rows.forEach((bits,row)=>{for(let col=0;col<5;col++)if(bits & (1<<(4-col)))ctx.fillRect(Math.round(x+(index*6+col)*scale),Math.round(y+row*scale),scale,scale);});
  });
}
function centered(text,y,scale=1){pixelText(text,Math.round((224-(text.length*6-1)*scale)/2),y,scale);}
function readSaved(key,fallback){try{const result=localStorage.getItem(key);return result===null?fallback:JSON.parse(result);}catch{return fallback;}}
function saveLocal(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true;}catch{return false;}}
const savedBest=readSaved('nokia3310-best',0);
const state={mode:'snake',power:true,sound:false,volume:.4,best:Number.isFinite(savedBest)?Math.max(0,savedBest):0};
let toastTimer;
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),2700);}
let audioContext=null,master=null,analyser=null;
let voices=[];
function initAudio(){
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  if(!AudioEngine)return false;
  try{
    if(!audioContext){audioContext=new AudioEngine();master=audioContext.createGain();analyser=audioContext.createAnalyser();analyser.fftSize=256;analyser.connect(master);master.connect(audioContext.destination);}
    if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
    updateGain();return true;
  }catch{return false;}
}
function updateGain(){if(master)master.gain.setTargetAtTime(state.sound?state.volume*.16:0,audioContext.currentTime,.025);}
function setSound(value){state.sound=value;$('#sound-toggle').setAttribute('aria-pressed',String(value));$('#sound-toggle span').textContent=value?'Звук вкл.':'Звук выкл.';if(value&&!initAudio())toast('Звук недоступен. Визуализатор продолжает работать.');updateGain();}
function beep(frequency=440,length=.045){
  if(!state.sound||!state.power||!initAudio())return;
  const oscillator=audioContext.createOscillator(),gain=audioContext.createGain(),now=audioContext.currentTime;
  oscillator.type='square';oscillator.frequency.value=frequency;gain.gain.setValueAtTime(.22,now);gain.gain.exponentialRampToValueAtTime(.001,now+length);oscillator.connect(gain);gain.connect(master);oscillator.start(now);oscillator.stop(now+length);oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
}
$('#sound-toggle').addEventListener('click',()=>setSound(!state.sound));
function screenBase(label){
  ctx.fillStyle=LCD;ctx.fillRect(0,0,224,160);
  if(!state.power)return false;
  ctx.fillStyle=INK;
  for(let i=0;i<4;i++)ctx.fillRect(8+i*4,17-i*3,3,3+i*3);
  pixelText(label,34,10);
  ctx.strokeStyle=INK;ctx.lineWidth=1;ctx.strokeRect(194.5,8.5,20,10);ctx.fillRect(215,11,2,5);
  for(let i=0;i<4;i++)ctx.fillRect(197+i*4,11,3,5);
  ctx.fillRect(7,24,210,1);
  return true;
}
const game={snake:[],food:{x:19,y:5},direction:{x:1,y:0},next:{x:1,y:0},status:'ready',score:0,last:0,turnQueued:false};
const COLS=26,ROWS=13,CELL=8,BOARD_X=8,BOARD_Y=30;
function resetGame(){game.snake=[{x:9,y:6},{x:8,y:6},{x:7,y:6},{x:6,y:6}];game.direction={x:1,y:0};game.next={x:1,y:0};game.status='ready';game.score=0;game.turnQueued=false;game.food={x:19,y:5};updateGameUI();}
function updateGameUI(){
  $('#score').textContent=String(game.score).padStart(3,'0');$('#best-score').textContent=String(state.best).padStart(3,'0');
  const labels={ready:'Начать игру',running:'Пауза',paused:'Продолжить',over:'Ещё одну партию',won:'Сыграть снова'};
  $('#game-action-label').textContent=labels[game.status];
  if(state.mode==='snake')$('#soft-key').setAttribute('aria-label',labels[game.status]);
  const descriptions={ready:'Тот самый случай, когда ещё пять минут.',running:'Не спешите. Следующий поворот — ваш.',paused:'Пауза. Змейка никуда не торопится.',over:'Ничего страшного. Попробуем ещё раз?',won:'Всё поле ваше. Вот это змейка!'};
  $('#game-status').textContent=descriptions[game.status];
  if(state.mode==='snake')canvas.setAttribute('aria-label',`Змейка. Счёт ${game.score}. ${descriptions[game.status]}`);
}
function ensurePower(){if(!state.power){state.power=true;updatePower();}}
function toggleGame(){
  ensurePower();
  if(game.status==='running'){game.status='paused';}
  else{if(game.status!=='paused'){resetGame();placeFood();}game.status='running';game.last=performance.now();}
  updateGameUI();drawScreen();
}
function placeFood(){
  const empty=[];
  for(let y=0;y<ROWS;y++)for(let x=0;x<COLS;x++)if(!game.snake.some(p=>p.x===x&&p.y===y))empty.push({x,y});
  if(!empty.length){game.status='won';return;}
  game.food=empty[Math.floor(Math.random()*empty.length)];
}
function changeDirection(name){
  if(!state.power||state.mode!=='snake')return;
  if(game.status!=='running')toggleGame();
  const direction={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}}[name];
  if(!direction||game.turnQueued)return;
  if(direction.x===-game.direction.x&&direction.y===-game.direction.y)return;
  if(direction.x===game.direction.x&&direction.y===game.direction.y)return;
  game.next=direction;game.turnQueued=true;
}
function stepGame(){
  game.direction=game.next;game.turnQueued=false;
  const head={x:game.snake[0].x+game.direction.x,y:game.snake[0].y+game.direction.y};
  const eating=head.x===game.food.x&&head.y===game.food.y;
  const body=eating?game.snake:game.snake.slice(0,-1);
  if(head.x<0||head.x>=COLS||head.y<0||head.y>=ROWS||body.some(p=>p.x===head.x&&p.y===head.y)){
    game.status='over';beep(120,.23);updateGameUI();drawScreen();return;
  }
  game.snake.unshift(head);
  if(eating){game.score+=10;beep(880,.065);if(game.score>state.best){state.best=game.score;saveLocal('nokia3310-best',state.best);}placeFood();updateGameUI();}else game.snake.pop();
  drawScreen();
}
function drawSegment(x,y,index){
  ctx.fillStyle=INK;ctx.fillRect(x,y,7,7);
  if(index>0){ctx.fillStyle=LCD;ctx.fillRect(x+2,y+2,3,3);}
  else{ctx.fillStyle=LCD;ctx.fillRect(x+4,y+1,1,1);ctx.fillRect(x+4,y+5,1,1);}
}
function drawFood(x,y){ctx.fillStyle=INK;ctx.fillRect(x+1,y+2,5,4);ctx.fillRect(x+2,y+1,3,6);ctx.fillRect(x+4,y-1,2,2);ctx.fillStyle=LCD;ctx.fillRect(x+2,y+2,1,1);}
function drawGame(){
  if(!screenBase('SNAKE'))return;
  if(game.status==='ready'){
    centered('SNAKE',39,3);
    const preview=[[5,6],[5,7],[5,8],[6,8],[7,8],[8,8],[9,8],[10,8],[10,7],[10,6],[11,6],[12,6],[13,6],[14,6],[15,6]];
    preview.forEach(([x,y],i)=>drawSegment(BOARD_X+x*8,BOARD_Y+y*8,preview.length-i-1));
    drawFood(BOARD_X+19*8,BOARD_Y+6*8);centered('PRESS START',119);
  }else{
    ctx.strokeStyle=INK;ctx.strokeRect(6.5,28.5,211,107);
    game.snake.forEach((p,i)=>drawSegment(BOARD_X+p.x*CELL,BOARD_Y+p.y*CELL,i));drawFood(BOARD_X+game.food.x*CELL,BOARD_Y+game.food.y*CELL);
    if(game.status!=='running'){
      ctx.fillStyle=LCD;ctx.fillRect(31,59,162,43);ctx.strokeStyle=INK;ctx.strokeRect(32.5,60.5,159,40);
      centered(game.status==='paused'?'PAUSED':game.status==='won'?'YOU WIN!':'GAME OVER',69,2);centered('PRESS 5',91);
    }
  }
  pixelText('SCORE '+String(game.score).padStart(3,'0'),8,145);pixelText('HI '+String(state.best).padStart(3,'0'),154,145);
}
$('#game-action').addEventListener('click',toggleGame);
$('#game-speed').addEventListener('change',()=>{game.last=performance.now();});
$$('[data-direction]').forEach(button=>button.addEventListener('click',()=>changeDirection(button.dataset.direction)));
let smsScroll=0,smsSavedUntil=0,uppercase=false,lastTap=null;
const smsInput=$('#sms-message'),recipient=$('#sms-recipient');
const keyLetters={'1':'. ,!?1','2':'abc2','3':'def3','4':'ghi4','5':'jkl5','6':'mno6','7':'pqrs7','8':'tuv8','9':'wxyz9','0':' 0'};
function updateSMS(){
  $('#sms-count').textContent=smsInput.value.length+' / 160';
  smsSavedUntil=0;
  if(state.mode==='sms'){canvas.setAttribute('aria-label',`SMS. ${smsInput.value.length} из 160 символов. Текст доступен в поле сообщения.`);drawScreen();}
}
function smsLines(){
  ctx.font='10px monospace';const lines=[''];
  for(const char of smsInput.value){
    if(char===String.fromCharCode(10)){lines.push('');continue;}
    if(ctx.measureText(lines[lines.length-1]+char).width>198)lines.push('');
    lines[lines.length-1]+=char;
  }
  return lines;
}
function drawSMS(){
  if(!screenBase('MESSAGES'))return;
  if(performance.now()<smsSavedUntil){
    ctx.strokeStyle=INK;ctx.lineWidth=2;ctx.strokeRect(84,46,54,34);ctx.beginPath();ctx.moveTo(84,46);ctx.lineTo(111,65);ctx.lineTo(138,46);ctx.stroke();centered('SMS SAVED',100,2);centered('IN THIS BROWSER',126);return;
  }
  ctx.fillStyle=INK;ctx.font='10px monospace';ctx.textBaseline='top';ctx.fillText('TO: '+(recipient.value||'...').slice(0,24),9,32);
  ctx.fillRect(8,47,208,1);
  if(smsInput.value){
    const lines=smsLines();smsScroll=Math.max(0,Math.min(smsScroll,Math.max(0,lines.length-6)));
    lines.slice(smsScroll,smsScroll+6).forEach((line,i)=>ctx.fillText(line,10,55+i*12));
    if(lines.length>6){ctx.fillRect(215,55,1,68);ctx.fillRect(213,55+Math.round(smsScroll/Math.max(1,lines.length-6)*55),3,13);}
  }else{centered('NEW MESSAGE',75);centered('SAY SOMETHING NICE',95);}
  ctx.fillStyle=INK;ctx.fillRect(8,137,208,1);pixelText(uppercase?'ABC':'abc',9,146);pixelText(smsInput.value.length+'/160',170,146);
}
function phoneType(key){
  if(key==='*'){uppercase=!uppercase;lastTap=null;drawScreen();toast(uppercase?'Заглавные буквы':'Строчные буквы');return;}
  const now=performance.now();let letters=key==='#'?String.fromCharCode(10):keyLetters[key];if(!letters)return;
  if(uppercase)letters=letters.toUpperCase();
  if(lastTap&&lastTap.key===key&&now-lastTap.time<800&&lastTap.index===smsInput.value.length-1&&key!=='#'){
    lastTap.letter=(lastTap.letter+1)%letters.length;lastTap.time=now;smsInput.value=smsInput.value.slice(0,-1)+letters[lastTap.letter];
  }else if(smsInput.value.length<160){
    smsInput.value+=letters[0];lastTap={key,time:now,index:smsInput.value.length-1,letter:0};
  }else{toast('Все 160 символов уже на месте.');return;}
  smsScroll=Math.max(0,smsLines().length-6);updateSMS();
}
smsInput.addEventListener('input',()=>{lastTap=null;smsScroll=Math.max(0,smsLines().length-6);updateSMS();});
recipient.addEventListener('input',updateSMS);
function saveSMS(){
  ensurePower();
  if(!$('#sms-form').reportValidity())return;
  if(!smsInput.value.trim()){toast('Добавьте пару слов в сообщение.');smsInput.focus();return;}
  const saved=saveLocal('nokia3310-last-sms',{to:recipient.value,text:smsInput.value});
  $('#sms-status').textContent=saved?'SMS сохранено в памяти этого браузера. Никуда не отправлено.':'Хранилище недоступно. Ваш текст останется на экране до закрытия страницы.';
  if(saved){smsSavedUntil=performance.now()+2200;beep(660,.1);toast('SMS сохранено. Все важные слова на месте.');setTimeout(drawScreen,2250);}else toast('Браузер не разрешил сохранить SMS.');
  drawScreen();
}
$('#sms-form').addEventListener('submit',event=>{event.preventDefault();saveSMS();});
const savedSMS=readSaved('nokia3310-last-sms',null);
if(savedSMS&&typeof savedSMS.text==='string'&&typeof savedSMS.to==='string'){smsInput.value=savedSMS.text.slice(0,160);recipient.value=savedSMS.to.slice(0,24);$('#sms-status').textContent='Ваше последнее SMS. Сохранено только в этом браузере.';}
const tuneNotes=[[659.25,.5],[587.33,.5],[369.99,1],[415.30,1],[554.37,.5],[493.88,.5],[293.66,1],[329.63,1],[493.88,.5],[440,.5],[277.18,1],[329.63,1],[440,2]];
const tune={playing:false,start:0,duration:5,elapsed:0,lastDraw:0};
const bars=[];
for(let i=0;i<32;i++){const bar=document.createElement('i');bar.style.height=(7+Math.sin(i*.72)**2*27)+'px';$('#wave-bars').appendChild(bar);bars.push(bar);}
function timeLabel(seconds){return Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');}
function calculateDuration(){tune.duration=tuneNotes.reduce((sum,n)=>sum+n[1],0)*60/Number($('#tempo').value);$('#track-duration').textContent=timeLabel(tune.duration);}
function stopVoices(){voices.forEach(({oscillator,gain})=>{try{oscillator.stop();}catch{}oscillator.disconnect();gain.disconnect();});voices=[];}
function updateTuneUI(){
  $('#tune-action-label').textContent=tune.playing?'Остановить':'Слушать мелодию';$('#track-light').classList.toggle('playing',tune.playing);
  $('#track-progress').style.width=(tune.elapsed/tune.duration*100)+'%';$('#track-elapsed').textContent=timeLabel(tune.elapsed);
  if(state.mode==='tune'){$('#soft-key').setAttribute('aria-label',tune.playing?'Остановить мелодию':'Слушать мелодию');canvas.setAttribute('aria-label','Nokia tune. '+(tune.playing?'Воспроизведение и пиксельный визуализатор.':'Нажмите 5 для воспроизведения.'));}
}
function startTune(){
  ensurePower();stopVoices();calculateDuration();setSound(true);
  tune.playing=true;tune.start=performance.now();tune.elapsed=0;
  if(audioContext&&analyser){
    let offset=0;const now=audioContext.currentTime+.03,beat=60/Number($('#tempo').value);
    for(const [frequency,beats] of tuneNotes){
      const duration=beats*beat,oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
      oscillator.type='square';oscillator.frequency.value=frequency;
      gain.gain.setValueAtTime(0,now+offset);gain.gain.linearRampToValueAtTime(.65,now+offset+.008);gain.gain.setValueAtTime(.65,now+offset+duration*.75);gain.gain.exponentialRampToValueAtTime(.001,now+offset+duration*.96);
      oscillator.connect(gain);gain.connect(analyser);oscillator.start(now+offset);oscillator.stop(now+offset+duration);
      oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};voices.push({oscillator,gain});offset+=duration;
    }
  }
  updateTuneUI();drawScreen();
}
function stopTune(reset=true){stopVoices();tune.playing=false;if(reset)tune.elapsed=0;updateTuneUI();bars.forEach((bar,i)=>bar.style.height=(7+Math.sin(i*.72)**2*27)+'px');if(state.mode==='tune')drawScreen();}
function toggleTune(){if(tune.playing)stopTune();else startTune();}
function noteAt(seconds){let elapsed=0;for(let i=0;i<tuneNotes.length;i++){elapsed+=tuneNotes[i][1]*60/Number($('#tempo').value);if(seconds<elapsed)return i;}return tuneNotes.length-1;}
const spectrum=new Uint8Array(128);
function drawTune(){
  if(!screenBase('RINGTONE'))return;
  centered('NOKIA TUNE',37,2);
  const index=noteAt(tune.elapsed),frequency=tuneNotes[index][0];
  if(analyser&&tune.playing)analyser.getByteFrequencyData(spectrum);
  for(let i=0;i<24;i++){
    let height;
    if(tune.playing){const energy=analyser?spectrum[Math.min(127,Math.floor(i*3))]/255:0;height=6+Math.abs(Math.sin(i*.59+tune.elapsed*8))*23+Math.max(energy*17,Math.sin(i*.31+frequency*.02)*9);}
    else height=4+Math.sin(i*.6)**2*18;
    const blocks=Math.max(1,Math.round(height/4));ctx.fillStyle=INK;
    for(let j=0;j<blocks;j++)ctx.fillRect(17+i*8,113-j*4,5,3);
  }
  ctx.fillStyle=INK;ctx.fillRect(12,124,200,1);ctx.fillRect(12,126,Math.round(200*tune.elapsed/tune.duration),2);
  pixelText(timeLabel(tune.elapsed),12,143);centered(tune.playing?'PLAYING':'PRESS 5',143);pixelText(timeLabel(tune.duration),184,143);
}
$('#tune-action').addEventListener('click',toggleTune);
$('#volume').addEventListener('input',event=>{state.volume=Number(event.target.value)/100;$('#volume-value').textContent=event.target.value+'%';updateGain();});
$('#tempo').addEventListener('change',()=>{calculateDuration();if(tune.playing)startTune();else{updateTuneUI();drawScreen();}});
function drawScreen(){if(!state.power){ctx.fillStyle='#8c9a74';ctx.fillRect(0,0,224,160);return;}if(state.mode==='snake')drawGame();else if(state.mode==='sms')drawSMS();else drawTune();}
function setMode(mode){
  if(game.status==='running'){game.status='paused';updateGameUI();}
  if(tune.playing)stopTune();state.mode=mode;ensurePower();
  $$('[data-mode]').forEach(button=>{const active=button.dataset.mode===mode;button.classList.toggle('active',active);button.setAttribute('aria-selected',String(active));button.tabIndex=active?0:-1;});
  $$('.mode-panel').forEach(panel=>panel.hidden=panel.id!=='panel-'+mode);
  if(mode==='snake')updateGameUI();if(mode==='sms'){$('#soft-key').setAttribute('aria-label','Сохранить SMS');updateSMS();}if(mode==='tune')updateTuneUI();
  drawScreen();
}
$$('[data-mode]').forEach(button=>{
  button.addEventListener('click',()=>setMode(button.dataset.mode));
  button.addEventListener('keydown',event=>{
    if(!['ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
    event.preventDefault();event.stopPropagation();const tabs=$$('[data-mode]');let index=tabs.indexOf(button);
    if(event.key==='Home')index=0;else if(event.key==='End')index=tabs.length-1;else index=(index+(['ArrowDown','ArrowRight'].includes(event.key)?1:-1)+tabs.length)%tabs.length;
    setMode(tabs[index].dataset.mode);tabs[index].focus();
  });
});
function updatePower(){
  $('#power-key').setAttribute('aria-pressed',String(state.power));$('#power-key').setAttribute('aria-label',state.power?'Выключить телефон':'Включить телефон');
  if(!state.power)canvas.setAttribute('aria-label','Телефон выключен. Нажмите верхнюю кнопку на корпусе для включения.');drawScreen();
}
$('#power-key').addEventListener('click',()=>{
  state.power=!state.power;
  if(!state.power){if(game.status==='running'){game.status='paused';updateGameUI();}stopTune();}
  updatePower();if(state.power){if(state.mode==='snake')updateGameUI();else if(state.mode==='sms')updateSMS();else updateTuneUI();}
  toast(state.power?'Снова на связи.':'Телефон выключен. Можно просто выдохнуть.');
});
function mainAction(){ensurePower();if(state.mode==='snake')toggleGame();else if(state.mode==='sms')saveSMS();else toggleTune();}
$('#soft-key').addEventListener('click',mainAction);
function clearKey(){
  if(!state.power)return;
  if(state.mode==='snake'){if(game.status==='running'){game.status='paused';updateGameUI();}else resetGame();}
  else if(state.mode==='sms'){smsInput.value=Array.from(smsInput.value).slice(0,-1).join('');lastTap=null;updateSMS();}
  else stopTune();beep(300,.025);drawScreen();
}
$('#clear-key').addEventListener('click',clearKey);
function pressKey(key){
  if(!state.power){toast('Включите телефон кнопкой сверху.');return;}
  beep(430+Number.parseInt(key,10)*20||400,.025);
  if(state.mode==='sms')phoneType(key);
  else if(key==='5')mainAction();
  else if(state.mode==='snake'){const direction={'2':'up','4':'left','6':'right','8':'down'}[key];if(direction)changeDirection(direction);}
}
$$('[data-key]').forEach(button=>button.addEventListener('click',()=>pressKey(button.dataset.key)));
$$('[data-rocker]').forEach(button=>button.addEventListener('click',()=>{
  if(!state.power)return;
  const up=button.dataset.rocker==='up';
  if(state.mode==='snake')changeDirection(up?'up':'down');
  if(state.mode==='sms'){smsScroll=Math.max(0,smsScroll+(up?-1:1));drawScreen();}
  if(state.mode==='tune'){const select=$('#tempo');select.selectedIndex=Math.max(0,Math.min(select.options.length-1,select.selectedIndex+(up?1:-1)));select.dispatchEvent(new Event('change'));}
}));
document.addEventListener('keydown',event=>{
  if($('#help-dialog').open||event.ctrlKey||event.metaKey||event.altKey||['INPUT','TEXTAREA','SELECT'].includes(event.target.tagName)||event.target.isContentEditable)return;
  if(!state.power)return;
  const directions={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
  if(state.mode==='snake'&&directions[event.key]){event.preventDefault();changeDirection(directions[event.key]);return;}
  if(event.code==='Space'&&state.mode!=='sms'){event.preventDefault();if(!event.repeat)mainAction();return;}
  if('0123456789*#'.includes(event.key)&&event.key.length===1){
    event.preventDefault();if(event.repeat)return;pressKey(event.key);
    const button=$$('[data-key]').find(item=>item.dataset.key===event.key);if(button){button.classList.add('pressed');setTimeout(()=>button.classList.remove('pressed'),130);}
  }
  if(event.key==='Escape'){event.preventDefault();clearKey();}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(game.status==='running'){game.status='paused';updateGameUI();drawScreen();}if(tune.playing)stopTune();}
});
$('#help-open').addEventListener('click',()=>{
  if(game.status==='running'){game.status='paused';updateGameUI();drawScreen();}
  if(tune.playing)stopTune();$('#help-dialog').showModal();
});
$('#help-dialog').addEventListener('click',event=>{if(event.target===$('#help-dialog')){const bounds=event.target.getBoundingClientRect();if(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom)event.target.close();}});
function animate(now){
  if(state.power&&state.mode==='snake'&&game.status==='running'&&now-game.last>=Number($('#game-speed').value)){game.last=now;stepGame();}
  if(tune.playing){
    tune.elapsed=Math.min(tune.duration,(now-tune.start)/1000);
    if(tune.elapsed>=tune.duration){if($('#tune-loop').checked)startTune();else stopTune(false);}
    else if(now-tune.lastDraw>50){
      tune.lastDraw=now;drawScreen();$('#track-progress').style.width=(tune.elapsed/tune.duration*100)+'%';$('#track-elapsed').textContent=timeLabel(tune.elapsed);
      bars.forEach((bar,i)=>bar.style.height=(5+Math.abs(Math.sin(i*.51+tune.elapsed*7))*30)+'px');
    }
  }
  requestAnimationFrame(animate);
}
resetGame();updateSMS();calculateDuration();drawScreen();requestAnimationFrame(animate);
