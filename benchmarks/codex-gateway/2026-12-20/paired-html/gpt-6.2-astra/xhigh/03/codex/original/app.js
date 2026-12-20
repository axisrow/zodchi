'use strict';

const $ = selector => document.querySelector(selector);
const phone = $('#phone').getContext('2d');
const display = $('#screen').getContext('2d');
const announce = message => { $('#announcement').textContent = message; };
const inks = ['#293a22', '#5d714c'];
const palettes = [
  {name:'Midnight Blue', label:'Тёмно-синий', swatch:'#465775', light:'#657391', mid:'#38445d', dark:'#202b40'},
  {name:'Arctic Silver', label:'Серебристый', swatch:'#adb1b5', light:'#c7ced0', mid:'#919aa2', dark:'#4d5966'},
  {name:'Forest Green', label:'Тёмно-зелёный', swatch:'#526d60', light:'#788e7e', mid:'#4a6355', dark:'#2a4137'}
];
let palette = 0;
const hitAreas = [];
function gradient(ctx,x,y,x2,y2,stops) {
  const g = ctx.createLinearGradient(x,y,x2,y2);
  stops.forEach(([at,color])=>g.addColorStop(at,color));
  return g;
}
function drawPhone() {
  const c = phone, p = palettes[palette];
  c.setTransform(2,0,0,2,0,0);
  c.clearRect(0,0,260,532);
  hitAreas.length = 0;
  const g = (x,y,x2,y2,stops)=>gradient(c,x,y,x2,y2,stops);
  function shape(d,fill,stroke,width=1) {
    const path = new Path2D(d);
    if(fill){c.fillStyle=fill;c.fill(path);}
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(path);}
  }
  function ellipse(x,y,rx,ry,fill) {
    c.fillStyle=fill;c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fill();
  }
  function label(value,x,y,font,color) {
    c.fillStyle=color;c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillText(value,x,y);
  }
  const shell='M130 4 C174 4 216 7 231 23 C245 39 249 83 248 131 C248 173 241 220 238 257 C234 319 243 392 239 445 C236 492 221 511 193 520 C162 530 99 530 67 520 C38 511 24 492 21 445 C17 390 25 319 22 257 C19 212 12 168 12 131 C11 80 15 38 29 23 C44 8 86 4 130 4Z';
  shape(shell,g(10,0,250,0,[[0,'#1b2432'],[.025,'#818b9b'],[.055,p.dark],[.12,p.light],[.22,p.mid],[.53,p.mid],[.86,p.dark],[.95,p.mid],[1,'#111821']]),'#0a101a',2);
  const front='M130 8 C173 8 213 12 228 28 C239 40 242 86 241 131 C241 171 234 217 231 258 C227 319 236 390 232 443 C229 487 218 505 189 515 C158 524 101 524 72 515 C43 505 31 487 28 443 C24 391 33 318 29 258 C26 217 19 170 19 131 C18 86 21 43 33 28 C47 12 87 8 130 8Z';
  shape(front,g(22,0,237,480,[[0,p.light],[.27,p.mid],[.52,p.light],[.68,p.mid],[1,p.dark]]),'#a6b0bd79',1.7);
  shape('M40 23 Q130 -1 220 23',null,'#d0d5da76',2);
  // The brushed surround wraps the display and dips between the navigation keys.
  const frame='M129 16 C166 16 198 19 214 30 C231 46 236 91 233 137 C232 175 227 211 222 229 C217 248 188 249 169 274 C157 289 146 297 130 297 C113 297 102 289 90 274 C72 250 42 247 37 229 C32 210 28 174 27 137 C24 91 29 46 46 30 C63 19 93 16 129 16Z';
  shape(frame,g(28,0,228,210,[[0,'#858d9a'],[.17,'#e1e3e1'],[.32,'#afb5bd'],[.53,'#959eaa'],[.79,'#c7c9cd'],[1,'#818a99']]),'#364352',2);
  const mask='M130 22 C165 22 194 24 208 36 C221 49 226 91 224 134 L218 208 C217 223 211 228 197 233 C172 240 151 245 130 245 C109 245 87 240 63 233 C49 228 42 223 42 208 L36 134 C34 91 39 50 52 36 C66 24 95 22 130 22Z';
  shape(mask,g(32,22,222,230,[[0,p.light],[.2,p.mid],[.57,p.dark],[1,p.mid]]),'#e3e6e4',1.4);
  // Recessed speaker grille with moulded highlights.
  for(let i=0;i<3;i++){
    const w=34-Math.abs(1-i)*6, y=33+i*6;
    c.fillStyle='#9ca5b180';c.beginPath();c.roundRect(130-w/2,y+1,w,3.8,2);c.fill();
    c.fillStyle='#151d2b';c.beginPath();c.roundRect(130-w/2,y,w,3.2,2);c.fill();
  }
  c.save();c.translate(130,76);c.scale(1.19,.9);label('NOKIA',0,0,'900 23px Arial, sans-serif','#edf0ef');c.restore();
  const socket='M44 101 Q44 97 50 97 Q130 92 210 97 Q216 97 216 101 L214 208 Q214 214 208 214 Q131 218 52 214 Q46 214 46 208Z';
  shape(socket,g(0,96,0,215,[[0,'#1a202b'],[.07,'#0e1621'],[.88,'#2c3542'],[1,'#788491']]),'#657282',1);
  shape('M47 106 L213 106 L213 207 L47 207Z','#3c4739');
  // Silver multifunction key with the original blue selection stripe.
  shape('M88 239 Q130 251 172 239 C170 256 148 275 130 277 C112 275 90 256 88 239Z','#1b2330','#5b6271',2);
  shape('M90 238 Q130 246 170 238 C164 254 146 268 130 270 C114 268 96 254 90 238Z',g(0,238,3,272,[[0,'#d0d4d7'],[.27,'#f3f2eb'],[.68,'#b3b7be'],[1,'#737d90']]),'#f2f1e7',1);
  shape('M111 250 Q130 257 149 250',null,'#328ebf',3.3);
  hitAreas.push(['enter','Выбрать',87,236,86,42]);
  function key(x,y,angle,d,paint,edge) {
    c.save();c.translate(x,y);c.rotate(angle*Math.PI/180);
    c.save();c.translate(0,3);shape(d,'#151c29','#1e2635',3);c.restore();
    shape(d,paint,edge,1);
  }
  const small='M-26 -9 C-19 -16 8 -14 24 -7 C32 -2 23 8 12 11 C-5 14 -23 10 -27 4 Q-30 -3 -26 -9Z';
  function sideKey(x,y,angle,isBack) {
    // Construct the gradient in key-local coordinates.
    c.save();c.translate(x,y);c.rotate(angle*Math.PI/180);
    const fill=g(0,-14,0,13,[[0,'#edf0e9'],[.5,'#c5c8ca'],[1,'#979da9']]);c.restore();
    key(x,y,angle,small,fill,'#d7dcde');
    if(isBack)label('C',-1,0,'bold 17px Arial','#303948');
    else {shape('M-16 2 L-10 -4 L-4 2 M4 -1 L10 5 L16 -1',null,'#444a55',2.4);}
    c.restore();
  }
  sideKey(61,258,28,true);sideKey(199,258,-28,false);
  hitAreas.push(['back','Назад',31,238,60,42],['up','Вверх',168,244,29,39],['down','Вниз',197,234,32,41]);
  const ids=['1','2','3','4','5','6','7','8','9','*','0','#'];
  const letters=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','','⇧'];
  ids.forEach((id,i)=>{
    const col=i%3,row=Math.floor(i/3),x=[66,130,194][col],y=307+row*47+(col===1?10:0);
    const a=[13,0,-13][col]*(1-row*.075);
    const d='M-26 -7 C-22 -15 5 -16 24 -10 C30 -7 28 0 23 6 C17 13 -7 16 -21 10 C-28 7 -30 0 -26 -7Z';
    c.save();c.translate(x,y);c.rotate(a*Math.PI/180);
    const fill=g(0,-14,2,14,[[0,'#f5f4e9'],[.33,'#dbddd9'],[.7,'#c1c6c9'],[1,'#8e98a5']]);c.restore();
    key(x,y,a,d,fill,'#dce0db');
    const has=!!letters[i];
    label(id,has?-10:0,-1,'bold 19px Arial','#28323e');
    if(has)label(letters[i],10,1,'bold 9px Arial','#313c48');
    c.restore();
    hitAreas.push([id,'Клавиша '+id,x-29,y-19,58,38]);
  });
  // Bottom microphone and gentle seam in the injection-moulded case.
  ellipse(130,496,3.3,1.9,'#171e29');
  shape('M63 510 Q130 531 196 510',null,'#8c96a242',1);
}

function buildKeys(){
  $('#keys').replaceChildren();
  hitAreas.forEach(([id,label,x,y,w,h])=>{
    const button=document.createElement('button');
    button.className='phone-key';button.dataset.key=id;button.setAttribute('aria-label',label);
    Object.assign(button.style,{left:x/2.6+'%',top:y/5.32+'%',width:w/2.6+'%',height:h/5.32+'%'});
    button.addEventListener('click',()=>press(id));$('#keys').append(button);
  });
}
palettes.forEach((p,i)=>{
  const b=document.createElement('button');
  b.className='swatch';b.style.setProperty('--swatch',p.swatch);
  b.title=p.label;b.setAttribute('aria-label',p.label);b.setAttribute('aria-pressed',String(i===0));
  b.onclick=()=>{palette=i;drawPhone();$('#color-name').textContent=p.name;
    document.querySelectorAll('.swatch').forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)));};
  $('#colors').append(b);
});
drawPhone();buildKeys();

// Handmade bitmap glyphs retain square edges at the LCD's native resolution.
const glyphs={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101311110f',H:'1111111f111111',I:'0e04040404040e',J:'0101010111110e',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
 '0':'0e11131519110e','1':'040c040404040e','2':'0e11010204081f','3':'1e01010e01011e','4':'02060a121f0202','5':'1f10101e01011e','6':'0e10101e11110e','7':'1f010204080808','8':'0e11110e11110e','9':'0e11110f01010e',
 Б:'1f10101e11111e',Г:'1f101010101010',Д:'060a0a0a0a1f11',Ж:'1515150e151515',З:'1e01010e01011e',И:'11111315191911',Й:'0a041113151911',Л:'07090909111111',П:'1f111111111111',У:'1111110f01010e',Ф:'040e1515150e04',Ц:'12121212121f01',Ч:'1111110f010101',Ш:'1515151515151f',Щ:'15151515151f01',Ъ:'1810080e09090e',Ы:'1111111d15151d',Ь:'1010101e11111e',Э:'1e01010f01011e',Ю:'1215151d151512',Я:'0f11110f050911',Ё:'0a001f101e101f',
 '.':'00000000000004','!':'04040404040004','?':'0e110102040004','-':'0000001f000000','/':'01020204080810',':':'00000400000400',' ':'00000000000000'
};
Object.entries({А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X'}).forEach(([a,b])=>glyphs[a]=glyphs[b]);
function pixels(str,x,y,align='left'){
  const chars=Array.from(str.toUpperCase());
  if(align==='center')x-=Math.floor((chars.length*6-1)/2);
  if(align==='right')x-=chars.length*6-1;
  for(const char of chars){
    const hex=glyphs[char];
    if(hex){for(let row=0;row<7;row++){const bits=parseInt(hex.slice(row*2,row*2+2),16);for(let col=0;col<5;col++)if(bits&(16>>col))display.fillRect(x+col,y+row,1,1);}}
    else{display.font='8px monospace';display.fillText(char,x,y+7);}
    x+=6;
  }
}
function appIcons(){
  const colors=['#62e1dd','#b79bea','#e2b574'];
  document.querySelectorAll('.app-icon canvas').forEach((el,i)=>{
    const c=el.getContext('2d');c.fillStyle=colors[i];
    const rect=(...args)=>c.fillRect(...args);
    if(i===0){rect(3,5,12,3);rect(12,7,3,5);rect(6,10,9,3);rect(5,12,3,6);rect(7,16,10,3);rect(15,14,6,5);c.clearRect(18,15,1,1);}
    if(i===1){rect(2,5,20,2);rect(2,7,2,12);rect(20,7,2,12);rect(2,17,20,2);for(let j=0;j<5;j++){rect(4+j*1.6|0,7+j,2,2);rect(18-(j*1.6|0),7+j,2,2);}}
    if(i===2){rect(8,5,2,13);rect(18,3,2,13);rect(9,5,5,3);rect(14,3,5,3);rect(3,16,6,4);rect(4,15,5,1);rect(14,14,5,4);rect(15,13,4,1);}
  });
}
appIcons();

let mode='snake', menuIndex=0, gameState='ready', body=[], heading=[1,0], turns=[], food=[22,2], score=0, gameTimer;
const modes=['snake','sms','ring'], names=['Змейка','Сообщения','Рингтоны'];
let draft='',savedText=null,numberMode=false,tapKey='',tapAt=0,tapIndex=0;
try{draft=(localStorage.getItem('signal-draft')||'').slice(0,160);savedText=localStorage.getItem('signal-sms');}catch{}
const groups={'1':'.,!?1','2':'абвг2','3':'деёжз3','4':'ийкл4','5':'мноп5','6':'рсту6','7':'фхцч7','8':'шщъы8','9':'ьэюя9','0':' 0','*':'*-+'};
let audioCtx, audioOn=true, tuneIndex=0, noteIndex=0, playing=false, noteTimer, voice, noteStarted=0, noteLength=1;
const tunes=[
  {name:'Nokia Tune',beat:117,notes:[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]]},
  {name:'Вальс',beat:155,notes:[[72,2],[67,1],[64,1],[67,2],[74,2],[71,1],[67,1],[71,2],[76,2],[74,1],[72,1],[67,2],[72,4]]},
  {name:'Импульс',beat:110,notes:[[64,1],[0,1],[71,1],[76,1],[74,2],[71,1],[67,1],[64,1],[0,1],[67,1],[71,1],[76,2],[79,2]]}
];
function initAudio(){
  if(!audioOn)return;
  try{const Audio=window.AudioContext||window.webkitAudioContext;if(!Audio)return;
    if(!audioCtx)audioCtx=new Audio();
    if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});
  }catch{}
}
function silence(){
  if(voice){try{voice.stop();}catch{}voice=null;}
}
function tone(midi,length,volume=.032){
  if(!audioOn||!audioCtx||!midi)return;
  silence();
  const osc=audioCtx.createOscillator(),gain=audioCtx.createGain(),now=audioCtx.currentTime;
  osc.type='square';osc.frequency.value=440*2**((midi-69)/12);
  gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(volume,now+.005);
  gain.gain.setValueAtTime(volume,now+length*.77);gain.gain.linearRampToValueAtTime(0,now+length);
  osc.connect(gain);gain.connect(audioCtx.destination);osc.start(now);osc.stop(now+length+.01);
  osc.onended=()=>{osc.disconnect();gain.disconnect();if(voice===osc)voice=null;};voice=osc;
}
function icon(name,size=18){
  const paths={sound:'<path d="M3 9h4l5-4v14l-5-4H3z"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    mute:'<path d="M3 9h4l5-4v14l-5-4H3z"/><path d="m16 9 6 6m0-6-6 6"/>',
    keyboard:'<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M5 9h2m2 0h2m2 0h2m2 0h2M5 12h2m2 0h2m2 0h2m2 0h2m-11 3h8"/>'};
  return '<svg aria-hidden="true" width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">'+paths[name]+'</svg>';
}
function updateSound(){
  const b=$('#sound');b.innerHTML=icon(audioOn?'sound':'mute',16);
  b.title=audioOn?'Выключить звук':'Включить звук';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(audioOn));
}
$('#sound').onclick=()=>{audioOn=!audioOn;if(!audioOn)silence();else initAudio();updateSound();};
updateSound();
function stopGame(){clearTimeout(gameTimer);}
function resetGame(){
  stopGame();gameState='ready';score=0;heading=[1,0];turns=[];
  body=[[18,6],[17,6],[16,6],[15,6],[15,5],[15,4],[15,3],[15,2],[14,2],[13,2],[12,2],[11,2],[10,2],[9,2],[9,3],[9,4],[9,5],[9,6],[9,7],[8,7],[7,7],[6,7],[5,7],[4,7]];
  food=[22,3];
}
function newFood(){
  const free=[];
  for(let y=0;y<10;y++)for(let x=0;x<26;x++)if(!body.some(p=>p[0]===x&&p[1]===y))free.push([x,y]);
  if(!free.length){gameState='won';announce('Поле заполнено!');return;}
  food=free[Math.floor(Math.random()*free.length)];
}
function tick(){
  if(gameState!=='running'||mode!=='snake')return;
  heading=turns.shift()||heading;
  const [x,y]=[body[0][0]+heading[0],body[0][1]+heading[1]];
  const eats=x===food[0]&&y===food[1];
  if(x<0||x>=26||y<0||y>=10||body.slice(0,eats?body.length:-1).some(p=>p[0]===x&&p[1]===y)){
    gameState='over';tone(43,.18);announce('Игра окончена. Счёт '+score);
  }else{
    body.unshift([x,y]);if(eats){score++;tone(82,.07);newFood();}else body.pop();
  }
  render();
  if(gameState==='running')gameTimer=setTimeout(tick,Math.max(125,260-score*8));
}
function toggleGame(){
  if(gameState==='running'){stopGame();gameState='paused';}
  else{
    if(gameState!=='paused'){body=[[10,5],[9,5],[8,5],[7,5]];heading=[1,0];score=0;food=[18,5];turns=[];}
    gameState='running';gameTimer=setTimeout(tick,280);
  }
  announce(gameState==='running'?'Игра началась':'Пауза');render();
}
function steer(dir){
  if(gameState==='ready')toggleGame();
  if(gameState!=='running'||turns.length>=2)return;
  const last=turns.at(-1)||heading;
  if(last[0]*dir[0]+last[1]*dir[1]===0)turns.push(dir);
}
function stopMusic(){clearTimeout(noteTimer);playing=false;silence();}
function playNote(){
  if(!playing)return;
  if(noteIndex>=tunes[tuneIndex].notes.length){stopMusic();noteIndex=0;updatePlayer();render();return;}
  const [midi,beats]=tunes[tuneIndex].notes[noteIndex];
  noteLength=tunes[tuneIndex].beat*beats;noteStarted=performance.now();
  tone(midi,noteLength/1000*.93);render();
  noteTimer=setTimeout(()=>{noteIndex++;playNote();},noteLength);
}
function toggleMusic(){
  if(playing)stopMusic();
  else{playing=true;initAudio();playNote();}
  updatePlayer();render();
}
function pickTune(i){
  const resume=playing;stopMusic();tuneIndex=(i+tunes.length)%tunes.length;noteIndex=0;
  if(resume){playing=true;playNote();}
  updatePlayer();render();
}
function updatePlayer(){
  if($('#tunes')){$('#tunes').value=String(tuneIndex);$('#play').textContent=playing?'Пауза':'Слушать';}
}
function setDraft(value){
  draft=value.slice(0,160);
  try{localStorage.setItem('signal-draft',draft);}catch{}
  const area=$('#message');
  if(area&&area.value!==draft)area.value=draft;
  if($('#count'))$('#count').textContent=draft.length+' / 160';
  if($('#save')){$('#save').disabled=!draft.trim();$('#save').textContent=savedText===draft?'Сохранено':'Сохранить';}
  render();
}
function saveSMS(){
  if(!draft.trim())return;
  try{localStorage.setItem('signal-sms',draft);savedText=draft;setDraft(draft);announce('Сообщение сохранено на устройстве');}
  catch{announce('Сохранение недоступно');}
}
function smsKey(id){
  if(id==='#'){numberMode=!numberMode;tapKey='';}
  else if(id==='back'){tapKey='';setDraft(Array.from(draft).slice(0,-1).join(''));}
  else if(id==='enter'){saveSMS();}
  else if(groups[id]){
    if(numberMode){tapKey='';setDraft(draft+id);}
    else{
      const cycle=id===tapKey&&performance.now()-tapAt<850;
      if(!cycle&&draft.length>=160)return;
      tapIndex=cycle?(tapIndex+1)%groups[id].length:0;tapAt=performance.now();tapKey=id;
      setDraft((cycle?draft.slice(0,-1):draft)+groups[id][tapIndex]);
    }
  }
  render();
}
function render(){
  display.clearRect(0,0,112,68);display.fillStyle=inks[0];
  const r=(...args)=>display.fillRect(...args);
  let title=mode==='menu'?'МЕНЮ':mode==='snake'?'ЗМЕЙКА':mode==='sms'?'SMS':'МЕЛОДИЯ';
  pixels(title,4,4);
  if(mode==='snake'){pixels(String(score).padStart(3,'0'),108,4,'right');}
  else{display.strokeStyle=inks[0];display.lineWidth=1;display.strokeRect(94.5,4.5,11,6);r(107,6,2,3);r(96,6,8,3);}
  r(4,14,104,1);
  let footer='';
  if(mode==='snake'){
    body.forEach(([x,y],i)=>{
      const px=4+x*4,py=16+y*4;r(px,py,4,4);display.clearRect(px,py,1,1);
      if(!i){display.clearRect(px+(heading[0]<0?0:3),py+1,1,1);}
    });
    const fx=4+food[0]*4,fy=16+food[1]*4;r(fx+1,fy-1,2,6);r(fx-1,fy+1,6,2);
    if(['over','paused','won'].includes(gameState)){
      const message=gameState==='paused'?'ПАУЗА':gameState==='won'?'ПОБЕДА':'ИГРА ОКОНЧЕНА';
      display.clearRect(8,26,96,19);display.strokeRect(8.5,26.5,95,18);pixels(message,56,32,'center');
    }
    footer={ready:'ИГРАТЬ',running:'ПАУЗА',paused:'ПРОДОЛЖИТЬ',over:'ЕЩЁ РАЗ',won:'ЕЩЁ РАЗ'}[gameState];
  }else if(mode==='sms'){
    pixels(numberMode?'123':'АБВ',58,4);
    const lines=[''];for(const ch of Array.from(draft||'ТЕКСТ SMS')){
      if(ch==='\n'){lines.push('');continue;}if(lines.at(-1).length>=17)lines.push('');lines[lines.length-1]+=ch;
    }
    lines.slice(-4).forEach((line,i)=>pixels(line,5,18+9*i));
    footer='СОХРАНИТЬ';
  }else if(mode==='ring'){
    pixels(tunes[tuneIndex].name,56,18,'center');
    const t=playing?performance.now()/125:0;
    for(let i=0;i<20;i++){
      const envelope=playing?1-Math.min(.85,(performance.now()-noteStarted)/noteLength*.6):.5;
      const height=Math.round((2+Math.abs(Math.sin(i*.65+t)+Math.cos(i*.32-t*.7))*10)*envelope);
      for(let j=0;j<height;j+=3)r(7+i*5,53-j,3,2);
    }
    footer=playing?'ПАУЗА':'СЛУШАТЬ';
  }else{
    names.forEach((name,i)=>{
      if(i===menuIndex){r(3,17+i*13,106,12);display.fillStyle='#b4c694';}
      pixels(name,7,20+i*13);display.fillStyle=inks[0];
    });
    footer='ВЫБРАТЬ';
  }
  r(4,57,104,1);pixels(footer,56,60,'center');
}
function row(label,keys){return '<div class="control-row"><span>'+label+'</span><span class="keygroup">'+keys+'</span></div>';}
function cap(text,id,label){return '<button class="keycap" data-cmd="'+id+'" aria-label="'+label+'">'+text+'</button>';}
const arrows=()=>[['←','left','Влево'],['↑','up','Вверх'],['↓','down','Вниз'],['→','right','Вправо']].map(args=>cap(...args)).join('');
function showControls(){
  const box=$('#controls');const titles={sms:'Редактор SMS',ring:'Проигрыватель',snake:'Управление',menu:'Управление'};
  $('#control-title').innerHTML=icon('keyboard')+titles[mode];
  const enter=cap('Enter','enter','Выбрать или запустить'),esc=cap('Esc','escape','Вернуться в меню');
  if(mode==='sms'){
    box.innerHTML='<textarea class="editor" id="message" aria-label="Текст сообщения" maxlength="160" placeholder="Текст сообщения…"></textarea><div class="editor-foot"><span id="count"></span><button id="save" class="action">Сохранить</button></div><p class="hint">Набор с клавиатуры или кнопками 0–9. # — буквы / цифры.</p>';
    $('#message').addEventListener('input',e=>{tapKey='';setDraft(e.target.value);});$('#save').onclick=saveSMS;setDraft(draft);
  }else if(mode==='ring'){
    box.innerHTML='<div class="player"><select id="tunes" class="tune" aria-label="Мелодия">'+tunes.map((t,i)=>'<option value="'+i+'">'+t.name+'</option>').join('')+'</select><button id="play" class="action"></button></div>'+row('Выбор мелодии',cap('←','left','Предыдущая мелодия')+cap('→','right','Следующая мелодия'))+row('Назад',esc);
    $('#tunes').onchange=e=>pickTune(Number(e.target.value));$('#play').onclick=toggleMusic;updatePlayer();
  }else{
    box.innerHTML=row(mode==='snake'?'Движение':'Навигация',arrows())+row(mode==='snake'?'Старт / пауза':'Выбрать',enter)+row('Назад',esc);
  }
}
function selectMode(next){
  if(mode==='snake'&&gameState==='running'){stopGame();gameState='paused';}
  if(mode==='ring')stopMusic();tapKey='';mode=next;
  if(next!=='menu')menuIndex=modes.indexOf(next);
  document.querySelectorAll('.app-card').forEach(b=>{const active=b.dataset.app===mode;b.classList.toggle('active',active);b.setAttribute('aria-pressed',String(active));});
  showControls();render();announce(mode==='menu'?'Меню':names[menuIndex]);
}
const directions={left:[-1,0],up:[0,-1],down:[0,1],right:[1,0]};
function press(key){
  initAudio();
  if(key==='escape'||(key==='back'&&(mode!=='sms'||!draft))){if(mode!=='menu')selectMode('menu');return;}
  if(mode==='sms'){smsKey(key);return;}
  const id=({'2':'up','4':'left','6':'right','8':'down','5':'enter'})[key]||key;
  if(mode==='menu'){
    if(id==='enter')selectMode(modes[menuIndex]);
    else if(directions[id]){menuIndex=(menuIndex+directions[id].reduce((a,b)=>a+b)+3)%3;render();}
  }else if(mode==='snake'){
    if(id==='enter')toggleGame();else if(directions[id])steer(directions[id]);
  }else if(mode==='ring'){
    if(id==='enter')toggleMusic();else if(directions[id])pickTune(tuneIndex+directions[id].reduce((a,b)=>a+b));
  }
}
$('#apps').addEventListener('click',e=>{const b=e.target.closest('[data-app]');if(!b)return;initAudio();if(b.dataset.app==='snake'&&mode==='snake')toggleGame();else selectMode(b.dataset.app);});
$('#controls').addEventListener('click',e=>{const b=e.target.closest('[data-cmd]');if(b)press(b.dataset.cmd);});
document.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return;
  if(e.key==='Escape'){e.preventDefault();press('escape');return;}
  if(e.target.matches('textarea,input,select'))return;
  if(e.target.closest('button')&&(e.key==='Enter'||e.key===' '))return;
  const key=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'enter',' ':'enter',Backspace:'back'})[e.key]||(/^[0-9*#]$/.test(e.key)?e.key:null);
  if(mode==='sms'&&e.key.length===1){e.preventDefault();tapKey='';setDraft(draft+e.key);return;}
  if(key){e.preventDefault();if(e.repeat&&key==='enter')return;
    press(key);const button=document.querySelector('[data-key="'+key+'"]');
    if(button){button.classList.add('held');setTimeout(()=>button.classList.remove('held'),110);}
  }
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){if(gameState==='running'){stopGame();gameState='paused';}if(playing){stopMusic();updatePlayer();}render();}
});
setInterval(()=>{if(mode==='ring'&&playing)render();},75);
resetGame();showControls();render();
