'use strict';

const $ = selector => document.querySelector(selector);
const lcd = $('#lcd').getContext('2d');
const phoneKeys = [];
const lcdInk = '#2c3c23';
let mode = 'snake';
let soundEnabled = true;
let audioContext;
let activeVoice;

function audioReady() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!audioContext) audioContext = new Audio();
  if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
}

function beep(frequency, duration = .04, loudness = .025, waveform = 'sine') {
  if (!soundEnabled || !audioContext || !frequency) return;
  const time = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = waveform;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(.0001, time);
  gain.gain.exponentialRampToValueAtTime(loudness, time + .008);
  gain.gain.exponentialRampToValueAtTime(.0001, time + duration);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start(time);
  oscillator.stop(time + duration + .01);
  oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  return oscillator;
}

const bodyPath = 'M150 5 C196 5 238 8 254 18 C273 30 277 62 281 105 C289 170 288 242 281 310 C275 369 275 418 278 471 C281 534 277 579 263 606 C249 628 210 636 150 637 C91 636 51 630 36 607 C21 581 17 536 21 471 C25 416 25 374 18 311 C10 244 11 167 18 105 C22 66 26 33 44 20 C61 9 104 5 150 5Z';
const facePath = 'M150 11 C200 11 239 14 252 25 C271 42 275 92 279 150 C283 218 278 272 272 327 C264 404 271 477 270 525 C270 579 258 607 243 614 C223 627 191 631 150 631 C101 630 73 625 53 613 C32 598 27 559 28 517 C28 453 35 401 27 326 C20 262 16 215 21 150 C24 90 30 44 47 28 C62 16 103 11 150 11Z';
const trimPath = 'M150 91 C201 91 237 95 249 108 C259 119 262 154 262 182 L260 253 C259 286 244 309 219 334 C201 352 176 369 150 369 C123 369 99 352 81 334 C56 311 43 288 40 256 L38 182 C37 152 41 122 50 110 C62 95 100 91 150 91Z';
const lensPath = 'M150 97 C192 97 231 99 242 112 C251 123 254 157 254 181 L251 250 C249 269 247 278 235 285 C211 297 178 301 150 301 C117 301 86 296 65 286 C55 280 51 269 49 252 L46 182 C45 156 49 124 56 114 C67 101 105 97 150 97Z';

function buildKeys() {
  phoneKeys.push({key:'enter', label:'Выбор / старт', x:150,y:327,w:104,h:39,a:0,kind:'navi',mark:''},
    {key:'clear',label:'Сброс / удалить',x:66,y:350,w:62,h:32,a:32,kind:'utility',mark:'C'},
    {key:'up',label:'Вверх / предыдущая мелодия',x:244,y:339,w:40,h:30,a:-38,kind:'utility',mark:'▴'},
    {key:'down',label:'Вниз / следующая мелодия',x:212,y:364,w:40,h:30,a:-38,kind:'utility',mark:'▾'});
  const chars = ['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','', '+',''];
  [...'123456789*0#'].forEach((value,i) => {
    const row = Math.floor(i/3), col = i%3;
    phoneKeys.push({key:value,label:value,x:[65,150,235][col],y:400 + row*51 + (col===1?10:0),w:col===1?76:73,h:34,a:[15,0,-15][col],mark:value,letters:chars[i]});
  });
  const container = $('#keys');
  phoneKeys.forEach(k => {
    const btn = document.createElement('button');
    btn.className = 'phone-key ' + (k.kind || '');
    btn.style.cssText = 'left:'+((k.x-k.w/2)/3)+'%;top:'+((k.y-k.h/2)/6.4)+'%;width:'+(k.w/3)+'%;height:'+(k.h/6.4)+'%;transform:rotate('+k.a+'deg)';
    btn.setAttribute('aria-label',k.label);
    btn.dataset.key = k.key;
    btn.innerHTML = '<span class="key-content"><b>'+k.mark+'</b><small>'+(k.letters||'')+'</small></span>';
    btn.addEventListener('click',() => { audioReady(); handlePhoneKey(k.key); });
    container.append(btn);
  });
}

function drawCase() {
  const c = $('#case').getContext('2d');
  c.scale(2,2);
  function grad(x,y,xx,yy,stops) {
    const g = c.createLinearGradient(x,y,xx,yy);
    stops.forEach(([stop,color])=>g.addColorStop(stop,color));
    return g;
  }
  function shape(path,fill,edge,width=1) {
    const p = new Path2D(path);
    c.fillStyle = fill; c.fill(p);
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p);}
  }
  function rounded(x,y,w,h,r,fill) {
    c.fillStyle=fill;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  }
  function oval(x,y,rx,ry,fill) {
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  shape(bodyPath,grad(10,0,290,0,[[0,'#191d29'],[.04,'#555e71'],[.1,'#272d40'],[.48,'#32384b'],[.87,'#191d29'],[.975,'#3a4050'],[1,'#0e111a']]),'#12141a',1.8);
  shape(facePath,grad(16,0,284,10,[[0,'#272d43'],[.034,'#747f95'],[.07,'#515c75'],[.16,'#424d68'],[.4,'#343f58'],[.72,'#323b53'],[.89,'#293249'],[.96,'#333d50'],[1,'#161d2e']]),'#626b7a',.65);
  c.save();c.clip(new Path2D(facePath));
  const shine=c.createRadialGradient(99,-80,10,101,0,355);shine.addColorStop(0,'#ffffff3c');shine.addColorStop(.65,'#ffffff00');shine.addColorStop(1,'#ffffff00');c.fillStyle=shine;c.fillRect(0,0,300,640);
  let seed=21;
  function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
  for(let i=0;i<38000;i++){c.fillStyle=i%2?'#ffffff0d':'#06091418';c.fillRect(noise()*300,noise()*640,.8,.65);}
  c.restore();
  // Recessed receiver and its moulded acoustic slots.
  for(let i=0;i<5;i++){
    const lengths=[16,22,25,22,16],xx=113+i*16,yy=52-lengths[i]/2;
    rounded(xx,yy,6.6,lengths[i]+1.8,3.3,'#81899a');
    rounded(xx+.25,yy-.3,6.2,lengths[i],3,'#171c29');
    rounded(xx+1.6,yy+1.7,3.6,lengths[i]-3,1.8,'#080c14');
  }
  shape(trimPath,grad(41,97,253,334,[[0,'#e1e3e1'],[.15,'#a5a9ae'],[.46,'#c6c8c9'],[.7,'#959ba1'],[.91,'#b7b9ba'],[1,'#787f88']]),'#262c37',3);
  shape(lensPath,grad(50,102,249,295,[[0,'#343948'],[.33,'#202632'],[.75,'#222731'],[1,'#151921']]),'#4c525d',1.8);
  rounded(50,143,200,122,5,'#111720');rounded(52,146,196,116,3,'#77806c');
  // The two scroll contacts share a single rocker.
  const keyCaps = phoneKeys.filter(k => k.key !== 'down').map(k =>
    k.key === 'up' ? {...k, x:228, y:351.5, w:82, h:31} : k
  );
  keyCaps.forEach(k=>{
    c.save();c.translate(k.x,k.y);c.rotate(k.a*Math.PI/180);
    const w=k.w/2,h=k.h/2;
    const profile=k.kind==='navi'
      ?'M -51 -8 Q -53 -17 -41 -17 Q 0 -12 41 -17 Q 54 -18 50 -6 Q 44 10 18 17 Q 0 23 -19 17 Q -43 10 -51 -8Z'
      :'M '+(-w)+' 0 Q '+(-w)+' '+(-h*.91)+' '+(-w*.54)+' '+(-h)+' Q 0 '+(-h*1.16)+' '+(w*.56)+' '+(-h*.9)+' Q '+(w*1.05)+' '+(-h*.7)+' '+w+' 0 Q '+(w*.99)+' '+(h*.73)+' '+(w*.52)+' '+(h*.88)+' Q 0 '+(h*1.15)+' '+(-w*.52)+' '+(h*.9)+' Q '+(-w)+' '+(h*.72)+' '+(-w)+' 0Z';
    c.translate(0,2.2);shape(profile,'#565e6b','#171c29',4);c.translate(0,-2.2);
    shape(profile,grad(-w*.4,-h,w*.2,h,[[0,'#f3f2e9'],[.16,'#dcdfd9'],[.54,'#c4c7c5'],[.8,'#b9bdbe'],[1,'#8d939b']]),'#c5c8c7',.8);
    c.restore();
  });
  oval(150,607,2.4,2.1,'#1c2432');
}

function drawIcons() {
  document.querySelectorAll('[data-icon]').forEach(canvas=>{
    const c=canvas.getContext('2d'),type=canvas.dataset.icon;
    const active=canvas.closest('.mode').classList.contains('selected');
    c.clearRect(0,0,22,22);c.fillStyle=active?'#28371e':'#c5cabe';
    if(type==='snake'){
      [[1,12],[5,12],[9,12],[9,8],[9,4],[13,4],[17,4]].forEach(([x,y])=>c.fillRect(x,y,4,4));
      c.fillRect(17,8,4,2);c.fillRect(2,7,2,2);c.clearRect(18,5,1,1);
    }else if(type==='sms'){
      c.fillRect(1,4,20,15);c.clearRect(3,6,16,11);
      for(let i=0;i<5;i++){c.fillRect(2+i*2,6+i,2,2);c.fillRect(18-i*2,6+i,2,2);}
    }else{
      c.fillRect(8,5,2,12);c.fillRect(17,3,2,12);c.fillRect(8,4,6,3);c.fillRect(13,3,6,3);
      c.fillRect(3,15,7,4);c.fillRect(4,14,5,6);c.fillRect(12,13,7,4);c.fillRect(13,12,5,6);
    }
  });
}

// A small bitmap alphabet keeps the LCD legible at its native resolution.
const glyphs = {
 '0':'75557','1':'26227','2':'71747','3':'71717','4':'55711','5':'74717','6':'74757','7':'71122','8':'75757','9':'75717',
 A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'57755',N:'57775',O:'25552',P:'65644',Q:'25573',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55775',X:'55255',Y:'55222',Z:'71247',
 А:'25755',Б:'74656',В:'65656',Г:'74444',Д:'35577',Е:'74647',Ё:'54647',Ж:'57575',З:'61616',И:'55775',Й:'25775',К:'55655',Л:'35555',М:'57755',Н:'55755',О:'25552',П:'75555',Р:'65644',С:'34443',Т:'72222',У:'55224',Ф:'27772',Х:'55255',Ц:'55573',Ч:'55711',Ш:'55557',Щ:'55573',Ъ:'64656',Ы:'55757',Ь:'44656',Э:'61716',Ю:'57775',Я:'35755',
 ' ':'00000','-':'00070','.':'00002',',':'00024',':':'02020','!':'22202','?':'61202','/':'11244','+':'02720','#':'57575','*':'05250','(':'24442',')':'21112','_':'00007','@':'75743','«':'03530','»':'06560'
};
function pixelText(text,x,y,color=lcdInk) {
  lcd.fillStyle=color;
  for(const char of String(text).toUpperCase()){
    const glyph=glyphs[char]||glyphs['?'];
    for(let row=0;row<5;row++){
      const mask=Number(glyph[row]);
      for(let bit=0;bit<3;bit++) if(mask & (4>>bit))lcd.fillRect(x+bit,y+row,1,1);
    }
    x+=4;
  }
}
function centered(text,y){pixelText(text,Math.floor((85-text.length*4)/2),y);}
function lcdBase() {
  const bg=lcd.createLinearGradient(0,0,9,48);bg.addColorStop(0,'#99ac78');bg.addColorStop(.24,'#b3c58f');bg.addColorStop(1,'#b4c793');
  lcd.fillStyle=bg;lcd.fillRect(0,0,84,48);
  lcd.fillStyle='#444f2c08';
  for(let y=0;y<48;y+=2)for(let x=y%4?1:0;x<84;x+=2)lcd.fillRect(x,y,1,1);
}
function header(title,stat){
  pixelText(title,2,2);pixelText(stat,83-stat.length*4,2);
  lcd.fillStyle=lcdInk;lcd.fillRect(1,8,82,1);
}
function lcdAction(text) {
  lcd.fillStyle=lcdInk;lcd.fillRect(1,39,82,1);
  centered(text,42);
}

let snake,food,direction,turns,score,gameState,gameTimer;
const boardWidth=27,boardHeight=9;
const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
function resetGame() {
  clearInterval(gameTimer);
  snake=[[15,3],[14,3],[13,3],[12,3],[12,4],[12,5],[11,5],[10,5],[9,5],[8,5],[8,4],[8,3],[7,3],[6,3],[5,3]];
  food=[21,4];direction=directions.right;turns=[];score=0;gameState='ready';
}
function drawSnake() {
  lcdBase();header('ЗМЕЙКА',String(score).padStart(3,'0'));
  lcd.fillStyle=lcdInk;
  lcd.fillRect(62,3,4,2);lcd.fillRect(63,5,2,1);lcd.fillRect(62,7,4,1);
  for(const x of [1,82])for(const y of [10,37]){
    lcd.fillRect(x===1?x:x-2,y,3,1);lcd.fillRect(x,y===10?y:y-2,1,3);
  }
  snake.forEach(([col,row],i)=>{
    const x=2+col*3,y=10+row*3;
    lcd.fillStyle=lcdInk;lcd.fillRect(x,y,3,3);
    lcd.fillStyle='#b0c28e';lcd.fillRect(x+1,y+1,1,1);
    if(i===0){lcd.fillStyle=lcdInk;lcd.fillRect(x+1,y+1,1,1);lcd.fillStyle='#b0c28e';lcd.fillRect(x+(direction[0]<0?0:2),y+(direction[1]===1?2:0),1,1);}
  });
  const x=2+food[0]*3,y=10+food[1]*3;
  lcd.fillStyle=lcdInk;lcd.fillRect(x-1,y,4,2);lcd.fillRect(x,y+2,2,1);lcd.fillRect(x+1,y-2,1,2);
  const label={ready:'ИГРАТЬ',playing:'ПАУЗА',paused:'ПРОДОЛЖИТЬ',over:'ЕЩЁ РАЗ',won:'ЕЩЁ РАЗ'}[gameState];
  if(gameState==='over'||gameState==='won') {
    lcd.fillStyle='#b3c58f';lcd.fillRect(8,18,68,13);lcd.strokeStyle=lcdInk;lcd.lineWidth=1;lcd.strokeRect(8.5,18.5,67,12);centered(gameState==='won'?'ПОБЕДА':'ИГРА ОКОНЧЕНА',22);
  }
  lcdAction(label);$('#lcd').setAttribute('aria-label','Змейка. Счёт '+score+'. '+label);
}
function tick() {
  if(turns.length)direction=turns.shift();
  const next=[snake[0][0]+direction[0],snake[0][1]+direction[1]];
  const eating=next[0]===food[0]&&next[1]===food[1];
  const body=eating?snake:snake.slice(0,-1);
  if(next[0]<0||next[1]<0||next[0]>=boardWidth||next[1]>=boardHeight||body.some(p=>p[0]===next[0]&&p[1]===next[1])){
    gameState='over';clearInterval(gameTimer);beep(155,.18);
  }else{
    snake.unshift(next);
    if(eating){
      score+=10;beep(720,.085);
      const empty=[];
      for(let y=0;y<boardHeight;y++)for(let x=0;x<boardWidth;x++)if(!snake.some(p=>p[0]===x&&p[1]===y))empty.push([x,y]);
      if(empty.length)food=empty[Math.floor(Math.random()*empty.length)];
      else{gameState='won';clearInterval(gameTimer);}
    }else snake.pop();
  }
  drawSnake();
}
function toggleGame(){
  if(gameState==='playing'){clearInterval(gameTimer);gameState='paused';}
  else{
    if(gameState==='over'||gameState==='won')resetGame();
    gameState='playing';gameTimer=setInterval(tick,250);
  }
  drawSnake();
}
function steer(dir){
  if(gameState==='over'||gameState==='won')return;
  const target=directions[dir],last=turns[turns.length-1]||direction;
  if(turns.length<2 && last[0]!==-target[0] && last[1]!==-target[1])turns.push(target);
  if(gameState!=='playing')toggleGame();
}

let draft='';
try{draft=(localStorage.getItem('retrocell.sms')||'').slice(0,160);}catch{}
const groups=[
  [' ', '.,!?1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'],
  [' ', '.,!?1','abc2','def3','ghi4','jkl5','mno6','pqrs7','tuv8','wxyz9']
];
let alphabet=0,lastTap=null;
function storeDraft(){
  try{localStorage.setItem('retrocell.sms',draft);}catch{}
  const area=$('#message');
  if(area && area.value!==draft)area.value=draft;
  if($('#count'))$('#count').textContent=draft.length+' / 160';
  drawSMS();
}
function typePhone(key) {
  const now=Date.now();
  if(key==='enter'){$('#message').focus();lastTap=null;return;}
  if(key==='#'){alphabet=1-alphabet;lastTap=null;drawSMS();return;}
  if(key==='clear'){draft=[...draft].slice(0,-1).join('');lastTap=null;storeDraft();return;}
  if(key==='*'){if(draft.length<160)draft+='.';lastTap=null;storeDraft();return;}
  if(!/^\d$/.test(key))return;
  const chars=groups[alphabet][Number(key)];
  const repeat=key!=='0'&&lastTap&&lastTap.key===key&&now-lastTap.time<780;
  if(draft.length>=160&&!repeat)return;
  const index=repeat?(lastTap.index+1)%chars.length:0;
  draft=(repeat?draft.slice(0,-1):draft)+chars[index];
  lastTap={key,index,time:now};
  storeDraft();
}
function drawSMS(){
  lcdBase();header('SMS',alphabet?'ABC':'АБВ');
  const lines=[''];
  for(const char of draft){
    if(char==='\n'){lines.push('');continue;}
    if(lines.at(-1).length>=19)lines.push('');
    lines[lines.length-1]+=char;
  }
  const visible=lines.slice(-4);
  visible.forEach((line,i)=>pixelText(line,3,11+i*7));
  lcd.fillStyle=lcdInk;lcd.fillRect(3+visible.at(-1).length*4,11+(visible.length-1)*7,1,5);
  lcdAction('ВВОД');$('#lcd').setAttribute('aria-label','SMS. '+draft);
}

const tunes=[
  {name:'Nokia Tune',bpm:132,notes:[[76,.5],[74,.5],[66,1],[68,1],[73,.5],[71,.5],[62,1],[64,1],[71,.5],[69,.5],[61,1],[64,1],[69,2]]},
  {name:'Ода к радости',bpm:145,notes:[[64,1],[64,1],[65,1],[67,1],[67,1],[65,1],[64,1],[62,1],[60,1],[60,1],[62,1],[64,1],[64,1.5],[62,.5],[62,2]]},
  {name:'Менуэт',bpm:130,notes:[[74,1],[67,.5],[69,.5],[71,.5],[72,.5],[74,1],[67,1],[67,1],[76,1],[72,.5],[74,.5],[76,.5],[78,.5],[79,1],[67,1],[67,1]]}
];
let tuneIndex=0,playing=false,toneTimer,visualFrame,noteIndex=0,noteStart=0,noteLength=1;
function drawTone(now=performance.now()){
  const tune=tunes[tuneIndex];
  lcdBase();header('РИНГТОН','0'+(tuneIndex+1));centered(tune.name.toUpperCase(),11);
  const phase=Math.max(0,Math.min(1,(now-noteStart)/noteLength));
  const n=tune.notes[noteIndex][0];
  for(let i=0;i<18;i++){
    const wave=playing?(Math.sin(i*.65+n*.2+phase*2)+1)*.36+(Math.cos(i*.32-noteIndex)+1)*.12:(Math.sin(i*.6)+1)*.14;
    const h=playing?2+Math.floor(wave*(17-phase*7)):2+Math.round(wave*18);
    lcd.fillStyle=lcdInk;
    for(let j=0;j<h;j+=3)lcd.fillRect(7+i*4,35-j,3,2);
  }
  lcdAction(playing?'СТОП':'ИГРАТЬ');
  $('#lcd').setAttribute('aria-label',tune.name+(playing?' — воспроизведение':' — готов к воспроизведению'));
}
function animateTone(now){if(!playing)return;drawTone(now);visualFrame=requestAnimationFrame(animateTone);}
function stopTone(){
  clearTimeout(toneTimer);cancelAnimationFrame(visualFrame);playing=false;
  if(activeVoice){try{activeVoice.stop();}catch{}activeVoice=null;}
  const play=$('#play-tone');if(play)play.textContent='▷ Играть';
  if(mode==='tone')drawTone();
}
function playNote(){
  const tune=tunes[tuneIndex];
  const [midi,beats]=tune.notes[noteIndex];
  noteLength=60000/tune.bpm*beats;noteStart=performance.now();
  activeVoice=beep(440*2**((midi-69)/12),noteLength/1000*.86,.047,'triangle');
  toneTimer=setTimeout(()=>{
    if(noteIndex+1===tune.notes.length){stopTone();return;}
    noteIndex++;playNote();
  },noteLength);
}
function toggleTone(){
  if(playing){stopTone();return;}
  audioReady();playing=true;noteIndex=0;$('#play-tone').textContent='□ Стоп';playNote();animateTone(performance.now());
}
function changeTune(index){
  const resume=playing;stopTone();tuneIndex=(index+tunes.length)%tunes.length;noteIndex=0;
  $('#tune').value=String(tuneIndex);if(resume)toggleTone();else drawTone();
}

function renderControls(){
  const controls=$('#controls');
  const title='<h2 class="control-title"><span class="keyboard" aria-hidden="true"></span>';
  if(mode==='snake'){
    controls.innerHTML=title+'УПРАВЛЕНИЕ</h2><div class="hints"><span class="hint" title="На телефоне — клавиши 2, 4, 6, 8"><span class="keygroup desktop-keys"><kbd>↑</kbd><kbd>←</kbd><kbd>↓</kbd><kbd>→</kbd></span><span class="keygroup touch-keys"><kbd>2</kbd><kbd>4</kbd><kbd>6</kbd><kbd>8</kbd></span> Движение</span><span class="hint"><kbd class="desktop-keys">Enter</kbd><kbd class="touch-keys">5</kbd> Старт / пауза</span></div>';
    drawSnake();
  }else if(mode==='sms'){
    controls.innerHTML=title+'ТЕКСТ SMS</h2><textarea id="message" class="sms-text" rows="2" maxlength="160" placeholder="Введите сообщение…" aria-label="Текст сообщения"></textarea><div class="sms-info"><span>2–9 · Буквы &nbsp; # · Язык &nbsp; C · Удалить</span><span id="count"></span></div>';
    $('#message').value=draft;
    $('#message').addEventListener('input',e=>{draft=e.target.value;lastTap=null;storeDraft();});
    $('#count').textContent=draft.length+' / 160';
    drawSMS();
  }else{
    controls.innerHTML=title+'МЕЛОДИЯ</h2><div class="tone-controls"><select id="tune" class="tune-select" aria-label="Выбрать мелодию">'+tunes.map((t,i)=>'<option value="'+i+'">'+t.name+'</option>').join('')+'</select><button id="play-tone" class="mini-btn">▷ Играть</button></div>';
    $('#tune').value=String(tuneIndex);
    $('#tune').addEventListener('change',e=>changeTune(Number(e.target.value)));
    $('#play-tone').addEventListener('click',toggleTone);
    drawTone();
  }
}
function selectMode(next){
  audioReady();
  if(next===mode){
    if(mode==='snake')toggleGame();
    else if(mode==='sms')$('#message').focus();
    else toggleTone();
    return;
  }
  if(gameState==='playing'){clearInterval(gameTimer);gameState='paused';}
  if(playing)stopTone();
  lastTap=null;mode=next;
  document.querySelectorAll('.mode').forEach(button=>{
    const active=button.dataset.mode===mode;
    button.classList.toggle('selected',active);button.setAttribute('aria-pressed',String(active));
  });
  beep(600,.04);drawIcons();renderControls();
}
function handlePhoneKey(key) {
  beep(440,.032,.016);
  if(mode==='snake'){
    const dir=({2:'up',4:'left',6:'right',8:'down',up:'up',down:'down',left:'left',right:'right'})[key];
    if(dir)steer(dir);
    else if(key==='enter'||key==='5')toggleGame();
    else if(key==='clear'){resetGame();drawSnake();}
  }else if(mode==='sms')typePhone(key);
  else{
    if(['up','2','4','left'].includes(key))changeTune(tuneIndex-1);
    else if(['down','6','8','right'].includes(key))changeTune(tuneIndex+1);
    else if(key==='enter'||key==='5')toggleTone();
    else if(key==='clear')stopTone();
  }
}
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
  const target=e.target;
  if(target.matches('textarea,select,input'))return;
  if(target.closest('button')&&(e.key==='Enter'||e.key===' '))return;
  const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'enter',' ':'enter',Backspace:'clear',Escape:'clear'};
  const key=map[e.key]||(/^[\d*#]$/.test(e.key)?e.key:null);
  if(!key){
    if(mode==='sms'&&e.key.length===1){e.preventDefault();$('#message').focus();if(draft.length<160){draft+=e.key;lastTap=null;storeDraft();}}
    return;
  }
  e.preventDefault();if(e.repeat)return;
  audioReady();
  const physical=mode==='snake'?({up:'2',left:'4',right:'6',down:'8'}[key]||key):key;
  const btn=document.querySelector('.phone-key[data-key="'+physical+'"]');
  if(btn){btn.classList.add('down');setTimeout(()=>btn.classList.remove('down'),120);}
  handlePhoneKey(key);
});
$('#sound').addEventListener('click',()=>{
  audioReady();soundEnabled=!soundEnabled;
  $('#sound').setAttribute('aria-pressed',String(soundEnabled));
  $('#sound-label').textContent=soundEnabled?'Звук вкл.':'Звук выкл.';
  if(!soundEnabled&&activeVoice){try{activeVoice.stop();}catch{}}
  beep(640,.055);
});
document.querySelectorAll('.mode').forEach(btn=>btn.addEventListener('click',()=>selectMode(btn.dataset.mode)));
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden)return;
  if(gameState==='playing')toggleGame();
  if(playing)stopTone();
});
buildKeys();drawCase();drawIcons();resetGame();renderControls();
