'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const app = $('#app'), display = $('#display'), draft = $('#draft'), guide = $('#guide');
const lcd = $('#lcd').getContext('2d');
const volume = $('#volume');
let mode = 'snake';
const latin = [' ', '.,?!', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];
const russian = [' ', '.,?!', 'абвг', 'деёжз', 'ийкл', 'мноп', 'рсту', 'фхцч', 'шщъы', 'ьэюя'];

// The moving part of each key sits inside a separate, recessed socket.
function keySurface(shape, transform, legend) {
  const use = (dy, fill, stroke, width) => `<use href='#${shape}' transform='translate(0 ${dy}) ${transform}' fill='${fill}' stroke='${stroke}' stroke-width='${width}'/>`;
  return use(2,'#121b2c','url(#socket)',10) + use(1,'#0c1424','#0b1425',6) + `<g class='travel'>${use(2,'url(#key-side)','#48556a',1.8)}${use(-1.6,'url(#key-top)','url(#key-shine)',1.7)}<g class='legend'>${legend}</g></g>`;
}
function hardwareKey(x,y,key,label,shape,transform,legend) {
  return `<g class='hw' transform='translate(${x} ${y})' data-key='${key}' role='button' tabindex='0' aria-label='${label}'>${keySurface(shape,transform,legend)}</g>`;
}
function buildPhone() {
  let grille = '';
  for(let i=-3;i<=3;i++) {
    const h = 26-Math.abs(i)*3.7, x = 180+i*10.6;
    grille += `<g transform='translate(${x} 54)'><rect x='-3.4' y='${-h/2+1.6}' width='6.8' height='${h}' rx='3.4' fill='#8a99b6' opacity='.67'/><rect x='-3.5' y='${-h/2}' width='7' height='${h}' rx='3.5' fill='#152037'/><rect x='-2.2' y='${-h/2+1}' width='4.4' height='${h-3}' rx='2.2' fill='#0a1222'/></g>`;
  }
  $('#earpiece').innerHTML = grille;
  let html = hardwareKey(180,368,'ok','Выбор действия','navi','',`<path d='M-27-5Q0-1 27-5Q32-4 30 1Q0 6-30 1Q-32-4-27-5Z' fill='url(#blue)' stroke='#174e94' stroke-width='1.3'/><path d='M-27-4Q0 0 27-4' fill='none' stroke='#82b3ed' stroke-width='1.2'/>`);
  html += hardwareKey(82,390,'c','C — сброс или удаление','wing','rotate(24)',`<text x='-2' y='6' font-size='24' font-weight='500' text-anchor='middle'>C</text>`);
  const rocker = `<path d='M-29 5h16l-8 10zM13-7h16l-8-10z'/><path d='M-6-14 7 15' fill='none' stroke='#98a6bb' stroke-width='1.7'/><path d='M-4-14 9 15' fill='none' stroke='#f6f8fa' stroke-width='1.4'/>`;
  html += `<g class='hw' transform='translate(278 390)'>${keySurface('wing','rotate(-24) scale(-1 1)',rocker)}<rect x='-53' y='-10' width='54' height='55' fill='transparent' data-key='down' role='button' tabindex='0' aria-label='Вниз'/><rect x='1' y='-45' width='52' height='55' fill='transparent' data-key='up' role='button' tabindex='0' aria-label='Вверх'/></g>`;
  const labels = ['1','2','3','4','5','6','7','8','9','*','0','#'];
  labels.forEach((key,i) => {
    const row = Math.floor(i/3), col = i%3;
    const x = [82,180,278][col], y = 486+row*76-(col===1?0:20-row*4);
    const transform = col===1?'':`rotate(${(col===0?1:-1)*(11-row*2)}) scale(${col===0?1:-1} 1)`;
    let legend;
    if(key==='1') legend = `<text class='number' text-anchor='middle' x='-13' y='7'>1</text><g fill='none' stroke='#1b2940' stroke-width='1.9'><circle cx='6' cy='0' r='4.2'/><circle cx='19' cy='0' r='4.2'/><path d='M6 4.2h13'/></g>`;
    else if(key==='*') legend = `<path d='M-11-12v23M-21-6-1 5M-21 5-1-6M9 0h13M15.5-6.5v13' stroke='#17243b' stroke-width='3.1' stroke-linecap='round'/>`;
    else if(key==='#') legend = `<path d='M-14-12-19 9M-5-12-10 9M-23-5H0M-25 3h23M14 8v-17m-6 6 6-6 6 6' fill='none' stroke='#17243b' stroke-width='2.7' stroke-linecap='round' stroke-linejoin='round'/>`;
    else if(key==='0') legend = `<text class='number' x='-12' y='7' text-anchor='middle'>0</text><path d='M4-2v6h18v-6' fill='none' stroke='#17243b' stroke-width='2.2'/>`;
    else legend = `<text class='number' x='-16' y='7' text-anchor='middle'>${key}</text><text class='letters' data-letters='${key}' x='10' y='5' text-anchor='middle'>${latin[+key]}</text>`;
    if(key==='5') legend += `<path d='M-4 16h8' stroke='#96a2b5' stroke-width='2.6' stroke-linecap='round'/><path d='M-4 15h8' stroke='#f7f9fd' stroke-width='1.4' stroke-linecap='round'/>`;
    html += hardwareKey(x,y,key,key,col===1?'middle':'num',transform,legend);
  });
  $('#keys').innerHTML = html;
}
buildPhone();
function pressEffect(key) {
  const target = $(`#keys [data-key='${key}']`);
  const hw = target && target.closest('.hw');
  const cap = $(`[data-action='${key}']`);
  for(const [el,cls] of [[hw,'pushed'],[cap,'pressed']]) {
    if(!el) continue;
    clearTimeout(el.releaseTimer);
    el.classList.add(cls);
    el.releaseTimer = setTimeout(()=>el.classList.remove(cls),130);
  }
}

// Six-by-eight character cells, drawn on an 84 by 48 monochrome matrix.
const glyphs = Object.create(null);
function alphabet(chars, codes) {
  const rows = codes.split(' ');
  [...chars].forEach((ch,i)=>{ glyphs[ch]=rows[i]; });
}
alphabet('0123456789','0e11131519110e 040c040404040e 0e11010204081f 1e01010e01011e 02060a121f0202 1f101e0101110e 0608101e11110e 1f010204080808 0e11110e11110e 0e11110f01020c');
alphabet('ABCDEFGHIJKLMNOPQRSTUVWXYZ','0e11111f111111 1e11111e11111e 0f10101010100f 1e11111111111e 1f10101e10101f 1f10101e101010 0f10101711110f 1111111f111111 0e04040404040e 0702020212120c 11121418141211 1010101010101f 111b1515111111 11191513111111 0e11111111110e 1e11111e101010 0e11111115120d 1e11111e141211 0f10100e01011e 1f040404040404 1111111111110e 11111111110a04 1111111515150a 11110a040a1111 11110a04040404 1f01020408101f');
alphabet('abcdefghijklmnopqrstuvwxyz','00000e010f110f 10101e1111111e 00000f1010100f 01010f1111110f 00000e111f100e 0608081e080808 00000f110f010e 10101e11111111 04000c0404040e 0200060202120c 10101214181412 0c04040404040e 00001a15151515 00001e11111111 00000e1111110e 00001e111e1010 00000f110f0101 00001718101010 00000f100e011e 08081e08080906 0000111111110f 00001111110a04 0000111115150a 0000110a040a11 000011110f010e 00001f0204081f');
alphabet('АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ','0e11111f111111 1f10101e11111e 1e11111e11111e 1f101010101010 060a0a0a0a1f11 1f10101e10101f 0a001f101e101f 1515150e151515 0e11010601110e 11111315191111 0a041113151911 11121418141211 07090909090911 111b1515111111 1111111f111111 0e11111111110e 1f111111111111 1e11111e101010 0f10101010100f 1f040404040404 1111110f01020c 040e1515150e04 11110a040a1111 12121212121f01 1111110f010101 1515151515151f 15151515151f01 1808080e09090e 1111111d15151d 1010101e11111e 0e11010701110e 1215151d151512 0f11110f050911');
alphabet('абвгдеёжзийклмнопрстуфхцчшщъыьэюя','00000e010f110f 030c101e11110e 00001e111e111e 00001f10101010 00060909091f11 00000e111f100e 0a000e111f100e 000015150e1515 00001e0106011e 00001113151911 0a041113151911 000011121c1211 00000709090911 0000111b151111 000011111f1111 00000e1111110e 00001f11111111 00001e111e1010 00000f1010100f 00001f04040404 000011110f010e 00040e15150e04 0000110a040a11 00001212121f01 000011110f0101 0000151515151f 00001515151f01 000018080e090e 000011111d151d 000010101e111e 00001e0107011e 000012151d1512 00000f110f0911');
alphabet(' .,:;!?+-*/#()=%@_','00000000000000 00000000000606 00000000000604 00000606000606 00000606000604 04040404040004 0e110102040004 0004041f040400 0000001f000000 00150e1f0e1500 01010204081010 0a0a1f0a1f0a0a 02040808080402 08040202020408 00001f001f0000 19190204081313 0e11171517100e 0000000000001f');
glyphs[String.fromCharCode(39)]='04040000000000';
glyphs[String.fromCharCode(34)]='0a0a0000000000';
function pixel(x,y,w=1,h=1) {
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) lcd.fillRect((x+i)*8,(y+j)*8,7.48,7.48);
}
function clear(x=0,y=0,w=84,h=48) { lcd.clearRect(x*8,y*8,w*8,h*8); }
function drawText(value,x,y,align='left') {
  const chars = [...String(value)];
  const width = chars.length*6-1;
  if(align==='center') x-=Math.floor(width/2);
  if(align==='right') x-=width;
  for(const ch of chars) {
    const code = glyphs[ch] || glyphs['?'];
    for(let j=0;j<7;j++) {
      const row = parseInt(code.slice(j*2,j*2+2),16);
      for(let i=0;i<5;i++) if(row & (16>>i)) pixel(x+i,y+j);
    }
    x+=6;
  }
}
function sprite(x,y,rows) {
  rows.forEach((row,j)=>[...row].forEach((bit,i)=>{if(bit==='1') pixel(x+i,y+j);}));
}
function frame(x,y,w,h) {
  pixel(x,y,w);pixel(x,y+h-1,w);pixel(x,y,1,h);pixel(x+w-1,y,1,h);
}
function header(title) {
  for(let i=0;i<4;i++) pixel(i*3,6-i*2,2,i*2+1);
  frame(71,0,11,7);pixel(82,2,2,3);
  for(let i=0;i<3;i++) pixel(73+i*2,2,1,3);
  drawText(title,42,0,'center');pixel(0,8,84);
}
function softkey(title) {
  pixel(0,38,84);
  drawText(title,42,41,'center');
}
function screenLabel(label) {
  if(display.getAttribute('aria-label')!==label) {
    display.setAttribute('aria-label',label);
    display.title=label;
  }
}
function paint() {
  clear();lcd.fillStyle='#1c301b';
  if(mode==='snake') drawGame();
  else if(mode==='sms') drawSMS();
  else drawRing();
}

// Monophonic synthesizer and shared sound controls.
let audio=null, master=null, analyser=null, muted=false;
const spectrum = new Uint8Array(256);
function unlockAudio() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if(!Audio) return;
    if(!audio) {
      audio = new Audio(); master=audio.createGain();
      analyser=audio.createAnalyser();analyser.fftSize=512;analyser.smoothingTimeConstant=.69;
      analyser.connect(master);master.connect(audio.destination);
      master.gain.value=muted?0:+volume.value/100;
    }
    if(audio.state==='suspended') audio.resume().catch(()=>{});
  } catch(e) { audio=null; }
}
function tone(hz,duration=.06,strength=.07,type='square') {
  if(!audio || !analyser || !hz) return null;
  const now=audio.currentTime, osc=audio.createOscillator(), envelope=audio.createGain();
  osc.type=type;osc.frequency.value=hz;
  envelope.gain.setValueAtTime(.0001,now);
  envelope.gain.linearRampToValueAtTime(strength,now+.006);
  envelope.gain.setValueAtTime(strength,now+Math.max(.007,duration-.018));
  envelope.gain.exponentialRampToValueAtTime(.0001,now+duration);
  osc.connect(envelope);envelope.connect(analyser);osc.start(now);osc.stop(now+duration+.01);
  osc.onended=()=>{osc.disconnect();envelope.disconnect();};
  return osc;
}
function updateSound() {
  const on=!muted && +volume.value>0;
  if(master) master.gain.setTargetAtTime(on?+volume.value/100:0,audio.currentTime,.012);
  const label=on?'Выключить звук':'Включить звук';
  $('#sound').setAttribute('aria-pressed',String(on));
  $('#sound').setAttribute('aria-label',label);$('#sound').title=label;
  $('#level').value=(muted?0:volume.value)+'%';
  volume.style.setProperty('--volume',(muted?0:volume.value)+'%');
}
$('#sound').addEventListener('click',()=>{
  unlockAudio();
  if(+volume.value===0){volume.value=60;muted=false;} else muted=!muted;
  updateSound();
  if(!muted && !ring.live) tone(880,.045,.04);
});
volume.addEventListener('input',()=>{unlockAudio();muted=false;updateSound();});

// Snake: the playing field wraps at its edges.
const dirs={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1],up:[0,-1],down:[0,1]};
const game={state:'idle',body:[],direction:[1,0],queue:[],food:[0,0],score:0,best:0,timer:null};
try{game.best=Number(localStorage.getItem('3310-best'))||0;}catch(e){}
function drawGame() {
  if(game.state==='idle') {
    header('Змейка');
    const parts=[[0,3],[1,3],[2,3],[2,2],[2,1],[2,0],[3,0],[4,0],[5,0],[5,1],[5,2],[5,3],[5,4],[6,4],[7,4],[8,4],[8,3],[8,2],[9,2]];
    parts.forEach(([x,y],i)=>{if(i===0)pixel(7,28,3,2);else pixel(6+x*5,12+y*5,4,4);});
    sprite(56,20,['0111110','1111111','1111011','1111111','1111100','1111111','0111110']);
    pixel(63,24,3);pixel(66,23);pixel(66,25);
    sprite(69,16,['00000110','00001100','00010000','01101110','11111111','10111111','11111111','11111111','01111110','00100100']);
    softkey('Старт');screenLabel('Змейка. Начать игру');return;
  }
  drawText('Счёт '+game.score,0,0);
  const bestWidth=String(game.best).length*6;
  sprite(74-bestWidth,0,['1111111','1011101','1111111','0111110','0011100','0001000','0011100']);
  drawText(game.best,84,0,'right');pixel(0,8,84);
  game.body.forEach(([x,y],i)=>{
    const sx=x*3,sy=9+y*3;
    if(i===0) {pixel(sx,sy,3,3);clear(sx+1+game.direction[0],sy+1+game.direction[1],1,1);}
    else {pixel(sx,sy,3,3);clear(sx+2,sy+2,1,1);}
  });
  const [fx,fy]=game.food;
  sprite(fx*3,fy*3+9,['011','111','110']);
  if(game.state!=='running') {
    clear(1,14,82,29);frame(1,14,82,29);
    const paused=game.state==='paused';
    drawText(paused?'Пауза':game.state==='won'?'Победа!':'Игра окончена',42,19,'center');
    drawText(paused?'Продолжить':'Заново',42,31,'center');
    screenLabel(paused?'Продолжить игру':'Начать заново');
  } else screenLabel('Счёт '+game.score+'. Приостановить игру');
}
function resetGame() {
  clearTimeout(game.timer);game.state='idle';game.score=0;game.queue=[];paint();
}
function startGame(direction=[1,0]) {
  clearTimeout(game.timer);
  const [dx,dy]=direction, x=dx===-1?18:dx===1?9:14, y=6;
  game.body=Array.from({length:5},(_,i)=>[x-dx*i,y-dy*i]);
  game.direction=direction;game.queue=[];game.score=0;
  game.food=[(x+dx*7+28)%28,(y+dy*5+13)%13];
  game.state='running';tone(660,.055,.045);paint();scheduleGame();
}
function scheduleGame() {
  clearTimeout(game.timer);
  if(game.state==='running') game.timer=setTimeout(stepGame,Math.max(92,226-game.score*6));
}
function stepGame() {
  if(game.state!=='running'||mode!=='snake') return;
  if(game.queue.length) game.direction=game.queue.shift();
  const [dx,dy]=game.direction;
  const x=(game.body[0][0]+dx+28)%28,y=(game.body[0][1]+dy+13)%13;
  const ate=x===game.food[0]&&y===game.food[1];
  const occupied=ate?game.body:game.body.slice(0,-1);
  if(occupied.some(([a,b])=>a===x&&b===y)) {
    game.state='lost';tone(145,.28,.075);paint();
    $('#announcement').textContent='Игра окончена. Счёт '+game.score;return;
  }
  game.body.unshift([x,y]);
  if(!ate) game.body.pop();
  else {
    game.score++;tone(1175,.085,.065);
    if(game.score>game.best){game.best=game.score;try{localStorage.setItem('3310-best',String(game.best));}catch(e){}}
    const available=[];
    for(let b=0;b<13;b++) for(let a=0;a<28;a++) if(!game.body.some(([u,v])=>a===u&&b===v)) available.push([a,b]);
    if(available.length) game.food=available[Math.floor(Math.random()*available.length)];
    else {game.state='won';game.food=[-2,-2];}
  }
  paint();scheduleGame();
}
function pauseGame() {
  if(game.state==='running'){game.state='paused';clearTimeout(game.timer);paint();}
}
function toggleGame() {
  if(game.state==='running') pauseGame();
  else if(game.state==='paused'){game.state='running';paint();scheduleGame();}
  else startGame();
}
function turn(direction) {
  if(!['running','paused'].includes(game.state)){startGame(direction);return;}
  const last=game.queue[game.queue.length-1]||game.direction;
  if(game.queue.length<2 && last[0]*direction[0]+last[1]*direction[1]===0) game.queue.push(direction);
  if(game.state==='paused') toggleGame();
}

// SMS editing is local. The keypad supports timed multi-tap input.
const inputModes=['Абв','Abc','123','АБВ','ABC','абв','abc'];
let inputMode=0,tap=null,sent=false,blink=true;
function updateLegends() {
  const set=mode==='sms'&&[0,3,5].includes(inputMode)?russian:latin;
  $$('[data-letters]').forEach(el=>{
    const letters=set[+el.dataset.letters];
    el.textContent=letters;
    el.setAttribute('textLength',String(letters.length>3?31:24));
    el.setAttribute('lengthAdjust','spacingAndGlyphs');
  });
}
function syncDraft() {
  $('#count').value=draft.value.length+' / 160';
  $('#send').disabled=!draft.value.trim();
  $('#sms-title').textContent=sent?'SMS отправлено':'Текст SMS';
  draft.placeholder=sent?'Новое сообщение…':'Введите сообщение…';
  blink=true;
  if(mode==='sms') paint();
}
function editDraft(text,from=draft.selectionStart,to=draft.selectionEnd) {
  const space=160-draft.value.length+to-from;
  if(text && !space)return;
  draft.setRangeText(text.slice(0,space),from,to,'end');
  sent=false;syncDraft();
  if(draft.selectionEnd===draft.value.length) draft.scrollTop=draft.scrollHeight;
}
function sendSMS() {
  if(!draft.value.trim()) {sent=false;syncDraft();draft.focus();return;}
  tap=null;sent=true;draft.value='';syncDraft();tone(988,.11,.055);
  $('#announcement').textContent='SMS отправлено в эмуляторе';
}
function smsKey(key) {
  if(key==='ok'){sendSMS();return;}
  const start=draft.selectionStart,end=draft.selectionEnd;
  if(key==='c') {
    tap=null;
    if(sent){sent=false;syncDraft();return;}
    const previous=start>1 && draft.value.codePointAt(start-2)>65535?start-2:start-1;
    editDraft('',start===end?Math.max(0,previous):start,end);return;
  }
  if(key==='up'||key==='down') {
    tap=null;const pos=Math.max(0,Math.min(draft.value.length,start+(key==='up'?-1:1)));
    draft.setSelectionRange(pos,pos);blink=true;paint();return;
  }
  if(key==='#') {
    tap=null;inputMode=(inputMode+1)%inputModes.length;updateLegends();paint();return;
  }
  if(!/^[0-9*]$/.test(key))return;
  if(inputMode===2 && key!=='*'){tap=null;editDraft(key);return;}
  if(key==='0'){tap=null;editDraft(' ');return;}
  const set=[0,3,5].includes(inputMode)?russian:latin;
  const options=key==='*'?'+-/:;()@':set[+key]+key;
  const now=performance.now();
  const cycling=tap&&tap.key===key&&now-tap.time<900&&start===end&&start===tap.position+1;
  const position=cycling?tap.position:start;
  const index=cycling?(tap.index+1)%options.length:0;
  let ch=options[index];
  const prior=draft.value.slice(0,position).trimEnd();
  if([3,4].includes(inputMode)||([0,1].includes(inputMode)&&(!prior||/[.!?]$/.test(prior)))) ch=ch.toUpperCase();
  if(!cycling&&start===end&&draft.value.length>=160)return;
  tap={key,time:now,index,position};editDraft(ch,position,end);
}
function drawSMS() {
  if(sent) {
    header('SMS');
    frame(30,12,24,13);
    for(let i=0;i<10;i++){pixel(31+i,13+Math.floor(i*.7));pixel(52-i,13+Math.floor(i*.7));}
    pixel(24,15,4);pixel(20,18,8);pixel(24,21,4);
    drawText('Отправлено',42,28,'center');softkey('Новая SMS');screenLabel('Написать новое SMS');return;
  }
  drawText(inputModes[inputMode],0,0);drawText(draft.value.length+'/160',84,0,'right');pixel(0,8,84);
  const lines=[''];let row=0,col=0,caretRow=0,caretCol=0;
  for(let i=0;i<=draft.value.length;i++) {
    if(i===draft.selectionStart){caretRow=row;caretCol=col;}
    if(i===draft.value.length)break;
    const ch=draft.value[i];
    if(ch==='\n'){lines.push('');row++;col=0;continue;}
    lines[row]+=ch;col++;
    if(col===14){lines.push('');row++;col=0;}
  }
  const first=Math.max(0,caretRow-2);
  lines.slice(first,first+3).forEach((line,i)=>drawText(line,0,11+i*9));
  if(blink)pixel(caretCol*6,18+(caretRow-first)*9,5);
  softkey('Отправить');screenLabel('Редактировать SMS. '+draft.value.length+' из 160 символов');
}
draft.addEventListener('input',()=>{tap=null;sent=false;syncDraft();});
draft.addEventListener('pointerdown',()=>{tap=null;});
draft.addEventListener('select',()=>{if(mode==='sms')paint();});
draft.addEventListener('keyup',()=>{if(mode==='sms'){blink=true;paint();}});
draft.addEventListener('click',()=>{blink=true;paint();});
$('#send').addEventListener('click',()=>{unlockAudio();sendSMS();});
setInterval(()=>{if(mode==='sms'&&!sent&&!guide.open){blink=!blink;paint();}},530);

// A repeating, synthesized melody with a pitch- and spectrum-driven display.
const melody=[[1318.51,1],[1174.66,1],[739.99,2],[830.61,2],[1108.73,1],[987.77,1],[587.33,2],[659.25,2],[987.77,1],[880,1],[554.37,2],[659.25,2],[880,4],[0,2]];
const beat=166, songLength=melody.reduce((sum,n)=>sum+n[1]*beat,0);
const ring={live:false,position:0,start:0,index:-1,voice:null,raf:0,levels:Array(16).fill(0),lastFrame:0};
const meter=$('#meter');
for(let i=0;i<36;i++)meter.append(document.createElement('i'));
const bars=[...meter.children];
function musicUI() {
  $('#play-icon').innerHTML=ring.live?`<path d='M5 4h5v16H5zM14 4h5v16h-5z' fill='currentColor' stroke='none'/>`:`<path d='M7 4v16l13-8z' fill='currentColor' stroke='none'/>`;
  const label=ring.live?'Пауза':'Воспроизвести';
  $('#play').setAttribute('aria-label',label);$('#play').title=label;
}
function silenceVoice() {
  if(ring.voice){try{ring.voice.stop();}catch(e){}ring.voice=null;}
}
function updateMeter() {
  bars.forEach((bar,i)=>{
    const v=ring.levels[Math.floor(i*16/bars.length)];
    const idle=.16+.28*Math.abs(Math.sin(i*.72)*Math.cos(i*.33));
    bar.style.height=Math.round(100*(ring.live?Math.max(.09,v*(.77+.22*Math.sin(i*3.1))):idle))+'%';
    bar.style.opacity=ring.live?'1':'.55';
  });
}
function drawRing() {
  header('Nokia Tune');
  for(let i=0;i<16;i++) {
    const amount=ring.live?Math.max(1,Math.round(ring.levels[i]*8)):Math.round(1+3*Math.abs(Math.sin(i*.82)*Math.cos(i*.46)));
    for(let j=0;j<amount;j++)pixel(2+i*5,34-j*3,4,2);
  }
  pixel(0,38,84);pixel(0,37,Math.round(ring.position/songLength*84));
  drawText(ring.live?'Пауза':'Играть',42,41,'center');
  screenLabel(ring.live?'Nokia Tune. Пауза':'Nokia Tune. Воспроизвести');
}
function musicFrame(now) {
  if(!ring.live)return;
  ring.position=Math.max(0,now-ring.start)%songLength;
  let offset=ring.position,index=0;
  while(index<melody.length-1 && offset>=melody[index][1]*beat) {offset-=melody[index][1]*beat;index++;}
  const [hz,length]=melody[index],duration=length*beat;
  if(index!==ring.index) {
    silenceVoice();ring.index=index;
    if(hz)ring.voice=tone(hz,Math.max(.035,(duration-offset)*.00091),.082);
  }
  if(now-ring.lastFrame>32) {
    ring.lastFrame=now;
    if(analyser)analyser.getByteFrequencyData(spectrum);
    const phase=offset/duration;
    for(let i=0;i<16;i++) {
      const center=300+i*100;
      const bin=audio?Math.round(center*512/audio.sampleRate):0;
      const actual=analyser?spectrum[bin]/255:0;
      const fundamental=Math.exp(-Math.pow((center-hz)/245,2));
      const pulse=.5+.5*Math.sin(i*1.38+now*.009);
      const level=hz?(.14+.24*pulse+.64*fundamental+.18*actual)*(1-.31*phase):.04;
      ring.levels[i]=Math.min(1,ring.levels[i]*.32+level*.68);
    }
    updateMeter();if(mode==='ring')paint();
  }
  ring.raf=requestAnimationFrame(musicFrame);
}
function pauseRing(reset=false) {
  ring.live=false;cancelAnimationFrame(ring.raf);silenceVoice();ring.index=-1;
  if(reset){ring.position=0;ring.levels.fill(0);}
  musicUI();updateMeter();if(mode==='ring')paint();
}
function toggleRing() {
  if(ring.live){pauseRing();return;}
  unlockAudio();ring.start=performance.now()-ring.position;ring.live=true;ring.index=-1;ring.lastFrame=-100;
  musicUI();musicFrame(performance.now());
}
$('#play').addEventListener('click',toggleRing);
$('#stop').addEventListener('click',()=>pauseRing(true));

function act(key) {
  if(guide.open)return;
  unlockAudio();pressEffect(key);
  if(mode==='snake') {
    if(dirs[key]) turn(dirs[key]);
    else if(key==='ok'||key==='5'||key==='0')toggleGame();
    else if(key==='c')resetGame();
  } else if(mode==='sms') {
    if(key!=='ok')tone(860,.027,.02,'sine');
    smsKey(key);
  } else {
    if(key==='ok'||key==='5'||key==='0')toggleRing();
    else if(key==='c')pauseRing(true);
    else if(dirs[key]) {
      const up=['up','2','6'].includes(key);
      volume.value=String(Math.max(0,Math.min(100,+volume.value+(up?10:-10))));
      muted=false;updateSound();
    }
  }
}
function selectMode(next) {
  unlockAudio();
  if(next===mode) {
    if(mode==='sms'){sent=false;syncDraft();draft.focus();}else act('ok');
    return;
  }
  if(mode==='snake')pauseGame();
  if(mode==='ring')pauseRing(true);
  mode=next;app.dataset.mode=next;tap=null;
  $$('[data-nav]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.nav===mode)));
  for(const id of ['snake','sms','ring'])$('#'+id+'-controls').hidden=id!==mode;
  updateLegends();paint();
  if(mode==='ring')toggleRing();
  if(mode==='sms'&&matchMedia('(pointer:fine)').matches)draft.focus({preventScroll:true});
}
$$('[data-nav]').forEach(button=>button.addEventListener('click',()=>selectMode(button.dataset.nav)));
$$('[data-action]').forEach(button=>button.addEventListener('click',()=>act(button.dataset.action)));
$('#keys').addEventListener('click',event=>{
  const el=event.target.closest('[data-key]');if(el)act(el.dataset.key);
});
$('#keys').addEventListener('pointerdown',event=>{if(event.target.closest('[data-key]'))event.preventDefault();});
let swipe=null,swiped=false;
display.addEventListener('pointerdown',event=>{
  swiped=false;
  if(mode==='snake'){swipe=[event.clientX,event.clientY];display.setPointerCapture(event.pointerId);}
});
display.addEventListener('pointerup',event=>{
  if(!swipe||mode!=='snake')return;
  const dx=event.clientX-swipe[0],dy=event.clientY-swipe[1];swipe=null;
  if(Math.max(Math.abs(dx),Math.abs(dy))>12){swiped=true;act(Math.abs(dx)>Math.abs(dy)?(dx>0?'6':'4'):(dy>0?'8':'2'));}
});
display.addEventListener('pointercancel',()=>{swipe=null;swiped=false;});
display.addEventListener('click',()=>{
  if(swiped){swiped=false;return;}
  if(mode==='sms'){sent=false;syncDraft();draft.focus();}else act('ok');
});
function pauseEverything() {
  if(game.state==='running')pauseGame();
  if(ring.live)pauseRing();
}
$('#help').addEventListener('click',()=>{pauseEverything();guide.showModal();});
$('#close').addEventListener('click',()=>guide.close());
guide.addEventListener('click',event=>{
  const bounds=guide.getBoundingClientRect();
  if(event.target===guide&&(event.clientX<bounds.left||event.clientX>bounds.right||event.clientY<bounds.top||event.clientY>bounds.bottom))guide.close();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseEverything();});
window.addEventListener('keydown',event=>{
  if(guide.open||event.ctrlKey||event.metaKey||event.altKey||event.isComposing)return;
  const key=event.key,lower=key.toLowerCase();
  if(event.target===draft) {
    tap=null;
    if(key==='Enter'&&!event.shiftKey){event.preventDefault();unlockAudio();sendSMS();}
    if(key==='Escape')draft.blur();
    return;
  }
  if(event.target===volume&&['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Home','End'].includes(key))return;
  if(key==='Enter'&&event.target.closest('button'))return;
  if((key==='Enter'||key===' ')&&event.target.closest('[data-key]')&&event.target.matches(':focus-visible')){
    event.preventDefault();if(!event.repeat)act(event.target.closest('[data-key]').dataset.key);return;
  }
  if(mode==='sms') {
    if(key==='Enter'){event.preventDefault();act('ok');}
    else if(key==='Backspace'){event.preventDefault();act('c');}
    else if(key==='ArrowLeft'||key==='ArrowRight'){event.preventDefault();act(key==='ArrowLeft'?'up':'down');}
    else if(key.length===1){event.preventDefault();tap=null;draft.focus({preventScroll:true});editDraft(key);}
    return;
  }
  const keys={ArrowUp:'2',ArrowDown:'8',ArrowLeft:'4',ArrowRight:'6',' ':'ok',Enter:'ok',Backspace:'c',Escape:'c'};
  const letters={w:'2',a:'4',s:'8',d:'6','ц':'2','ф':'4','ы':'8','в':'6',c:'c','с':'c'};
  const mapped=keys[key]||letters[lower]||(/^[0-9]$/.test(key)?key:null);
  if(mapped){event.preventDefault();if(!event.repeat||mode==='ring'&&dirs[mapped])act(mapped);}
});
updateLegends();updateSound();syncDraft();musicUI();updateMeter();paint();
