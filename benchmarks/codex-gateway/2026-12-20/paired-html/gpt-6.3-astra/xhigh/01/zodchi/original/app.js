'use strict';
const $ = id => document.getElementById(id);
const lcd = $('lcd');
const entry = $('typing');
const dialog = $('instructions');
const buttons = [...document.querySelectorAll('.mode')];
let mode = 'snake';
let sound = true;

// Molded keypad and the recessed earpiece.
$('speaker').innerHTML = [9,15,20,23,20,15,9].map((h,i) => {
  const x = 138 + i*14;
  return `<rect x='${x-4.8}' y='${48-h/2}' width='9.6' height='${h+2.5}' rx='4.8' fill='url(#slot)'/><rect x='${x-3.5}' y='${48-h/2}' width='7' height='${h}' rx='3.5' fill='#0a1223'/><path d='M${x-1.6} ${50-h/2}v${h-4}' stroke='#050a13' stroke-width='1.7' stroke-linecap='round'/>`;
}).join('');
const labels = ['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','',''];
const numbers = ['1','2','3','4','5','6','7','8','9','*','0','#'];
$('numberKeys').innerHTML = numbers.map((n,i) => {
  const col = i%3;
  const row = Math.floor(i/3);
  const x = [78,180,282][col];
  const y = 474 + row*65 + (col===1 ? 12 : 0);
  const a = (1-col)*(11-row*.9);
  const s = col===1 ? 1.07 : 1;
  let legend = `<text x='-17' y='9' font-size='29' font-weight='700'>${n}</text><text x='13' y='6' font-size='${labels[i].length>3?13.5:15}' font-weight='600'>${labels[i]}</text>`;
  if(n==='1') legend += `<g fill='none' stroke='#1b273d' stroke-width='1.8'><circle cx='6' cy='1' r='4.5'/><circle cx='20' cy='1' r='4.5'/><path d='M6 5.5H20'/></g>`;
  if(n==='*') legend = `<path d='M-13-12V12M-24-6-2 6M-24 6-2-6' stroke='#1b273d' stroke-width='4' stroke-linecap='round'/><text x='15' y='7' font-size='20'>+</text>`;
  if(n==='0') legend += `<path d='M3 1V5H23V1' stroke='#1b273d' stroke-width='2' fill='none'/>`;
  if(n==='#') legend += `<path d='M7 8V1H3L13-9 23 1H19V8Z' stroke='#1b273d' stroke-width='1.7' fill='none'/>`;
  if(n==='5') legend += `<circle cx='-34' cy='0' r='1.8' fill='#7d8999'/><circle cx='34' cy='0' r='1.8' fill='#7d8999'/>`;
  return `<g transform='translate(${x} ${y}) rotate(${a}) scale(${s} 1)' data-key='${n}' role='button' tabindex='0' aria-label='${n} ${labels[i]}'>
    <use href='#numShape' transform='translate(0 3) scale(1.085 1.17)' fill='#56637e'/>
    <use href='#numShape' transform='translate(0 1) scale(1.09 1.17)' fill='#0c1529'/>
    <g class='cap'>
      <use href='#numShape' transform='translate(0 2.7) scale(1.02 1.04)' fill='#111b2d'/>
      <use href='#numShape' transform='translate(0 1)' fill='url(#keyRim)' stroke='#8691a3' stroke-width='.8'/>
      <use href='#numShape' transform='translate(0 -2) scale(.965 .915)' fill='url(#silver)' stroke='#f6f7f4' stroke-width='1'/>
      <path d='M-35-13Q-26-22 0-22T35-13' fill='none' stroke='#fff' stroke-opacity='.8' stroke-width='1.2'/>
      <g transform='translate(0 -1.5)' font-family='Arial,Helvetica,sans-serif' text-anchor='middle' fill='#19253b'>${legend}</g>
    </g>
  </g>`;
}).join('');
const keys = [...document.querySelectorAll('[data-key]')];

// Seven-pixel bitmap alphabet. Each number is one five-bit row.
const glyph = {
  ' ':[0,0,0,0,0,0,0],
  '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[14,16,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,1,14],
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
  a:[0,0,14,1,15,17,15],b:[16,16,22,25,17,17,30],c:[0,0,14,17,16,17,14],d:[1,1,13,19,17,17,15],e:[0,0,14,17,31,16,14],f:[6,9,8,30,8,8,8],g:[0,0,15,17,15,1,14],h:[16,16,22,25,17,17,17],i:[4,0,12,4,4,4,14],j:[2,0,6,2,2,18,12],k:[16,16,18,20,24,20,18],l:[12,4,4,4,4,4,14],m:[0,0,26,21,21,21,17],n:[0,0,22,25,17,17,17],o:[0,0,14,17,17,17,14],p:[0,0,30,17,30,16,16],q:[0,0,15,17,15,1,1],r:[0,0,22,25,16,16,16],s:[0,0,15,16,14,1,30],t:[8,8,30,8,8,9,6],u:[0,0,17,17,17,19,13],v:[0,0,17,17,17,10,4],w:[0,0,17,17,21,21,10],x:[0,0,17,10,4,10,17],y:[0,0,17,17,15,1,14],z:[0,0,31,2,4,8,31],
  Б:[31,16,16,30,17,17,30],Г:[31,16,16,16,16,16,16],Д:[6,10,10,10,10,31,17],Ё:[10,0,31,16,30,16,31],Ж:[21,21,21,14,21,21,21],З:[14,17,1,6,1,17,14],И:[17,17,19,21,25,17,17],Й:[10,4,17,19,21,25,17],Л:[7,9,9,9,9,9,17],П:[31,17,17,17,17,17,17],У:[17,17,17,15,1,17,14],Ф:[4,14,21,21,14,4,4],Ц:[18,18,18,18,18,31,1],Ч:[17,17,17,15,1,1,1],Ш:[21,21,21,21,21,21,31],Щ:[21,21,21,21,21,31,1],Ъ:[24,8,8,14,9,9,14],Ы:[17,17,17,29,21,21,29],Ь:[16,16,16,30,17,17,30],Э:[14,17,1,7,1,17,14],Ю:[18,21,21,29,21,21,18],Я:[15,17,17,15,5,9,17],
  б:[7,8,16,30,17,17,14],в:[0,0,30,17,30,17,30],г:[0,0,31,16,16,16,16],д:[0,0,6,10,10,31,17],ё:[10,0,14,17,31,16,14],ж:[0,0,21,21,14,21,21],з:[0,0,30,1,14,1,30],и:[0,0,17,19,21,25,17],й:[10,4,17,19,21,25,17],к:[0,0,17,18,28,18,17],л:[0,0,7,9,9,9,17],м:[0,0,17,27,21,17,17],н:[0,0,17,17,31,17,17],п:[0,0,31,17,17,17,17],т:[0,0,31,4,4,4,4],ф:[4,4,14,21,14,4,4],ц:[0,0,18,18,18,31,1],ч:[0,0,17,17,15,1,1],ш:[0,0,21,21,21,21,31],щ:[0,0,21,21,21,31,1],ъ:[0,0,24,8,14,9,14],ы:[0,0,17,17,29,21,29],ь:[0,0,16,16,30,17,30],э:[0,0,14,1,7,1,14],ю:[0,0,18,21,29,21,18],я:[0,0,15,17,15,9,17],
  '.':[0,0,0,0,0,6,6],',':[0,0,0,0,6,6,4],':':[0,6,6,0,6,6,0],';':[0,6,6,0,6,6,4],'!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],'-':[0,0,0,31,0,0,0],'+':[0,4,4,31,4,4,0],'=':[0,0,31,0,31,0,0],'_':[0,0,0,0,0,0,31],'/':[1,1,2,4,8,16,16],'(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],'*':[0,21,14,31,14,21,0],'#':[10,10,31,10,31,10,10],'@':[14,17,23,21,23,16,14],'%':[25,25,2,4,8,19,19],'&':[12,18,20,8,21,18,13],'<':[2,4,8,16,8,4,2],'>':[8,4,2,1,2,4,8]
};
for(const [ru,en] of Object.entries({А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X',а:'a',е:'e',о:'o',р:'p',с:'c',у:'y',х:'x'})) glyph[ru]=glyph[en];
glyph[String.fromCharCode(34)]=[10,10,10,0,0,0,0];
glyph[String.fromCharCode(39)]=[4,4,8,0,0,0,0];
const ctx = $('screen').getContext('2d');
ctx.scale(6,6);
const ink='#1b2b18', pale='#b9cc89';
function rect(x,y,w,h,color=ink){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function frame(x,y,w,h){rect(x,y,w,1);rect(x,y+h-1,w,1);rect(x,y,1,h);rect(x+w-1,y,1,h);}
function text(str,x,y,align='left',bold=false,color=ink){
  const chars=Array.from(String(str));
  const width=chars.length*6-1;
  if(align==='center') x-=Math.floor(width/2);
  if(align==='right') x-=width;
  chars.forEach((ch,i)=>{
    const rows=glyph[ch]||glyph['?'];
    rows.forEach((row,j)=>{for(let k=0;k<5;k++) if(row&(16>>k))rect(x+i*6+k,y+j,bold?1.32:1,1,color);});
  });
}
function sprite(rows,x,y){rows.forEach((row,j)=>Array.from(row).forEach((p,i)=>{if(p==='1')rect(x+i,y+j,1,1);}));}
function signal(){for(let i=0;i<4;i++)rect(1+i*3,6-i*2,2,2+i*2);}
function battery(){frame(82,1,12,7);rect(94,3,1,3);for(let i=0;i<3;i++)rect(84+i*3,3,2,3);}
function envelope(x,y){frame(x,y,12,8);for(let i=0;i<5;i++){rect(x+1+i,y+1+Math.floor(i*.75),1,1);rect(x+10-i,y+1+Math.floor(i*.75),1,1);}}
function footer(label){text(label,48,53,'center',true);}
function draw(){
  ctx.clearRect(0,0,96,60);
  if(mode==='snake')drawSnake();
  if(mode==='sms')drawSMS();
  if(mode==='ring')drawRing();
  for(let i=0;i<96;i++)rect(i+.85,0,.15,60,'rgba(189,210,147,.2)');
  for(let i=0;i<60;i++)rect(0,i+.85,96,.15,'rgba(189,210,147,.2)');
}
function announce(s){$('status').textContent=s;lcd.setAttribute('aria-label',s);}

// Audio is synthesized locally, after the first user gesture.
let audio=null, voice=null, volume=6;
function unlock(){
  if(!sound)return;
  try{
    const Engine=window.AudioContext||window.webkitAudioContext;
    if(!Engine)return;
    if(!audio)audio=new Engine();
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch(e){audio=null;}
}
function silence(){
  if(voice){try{voice.stop();}catch(e){}voice=null;}
}
function tone(hz,ms,level=.03,kind='square',melody=false){
  if(!sound||!audio||!hz||level<=0)return;
  const osc=audio.createOscillator(), gain=audio.createGain();
  const t=audio.currentTime, end=t+ms/1000;
  osc.type=kind;osc.frequency.value=hz;
  gain.gain.setValueAtTime(.0001,t);
  gain.gain.linearRampToValueAtTime(level,t+.006);
  gain.gain.setValueAtTime(level,Math.max(t+.007,end-.035));
  gain.gain.exponentialRampToValueAtTime(.0001,end);
  osc.connect(gain);gain.connect(audio.destination);
  osc.start(t);osc.stop(end+.005);
  osc.onended=()=>{osc.disconnect();gain.disconnect();if(voice===osc)voice=null;};
  if(melody)voice=osc;
}

// Snake: a 23 by 9 wrapping field with queued turns.
const dirs={2:[0,-1],4:[-1,0],6:[1,0],8:[0,1],up:[0,-1],down:[0,1]};
let snake, apple, direction, turns, score, game, gameTimer, best=0;
try{best=Number(localStorage.getItem('3310-best'))||0;}catch(e){}
function resetSnake(){
  clearTimeout(gameTimer);
  snake=[[15,4],[14,4],[13,4],[12,4],[11,4],[11,3],[11,2],[10,2],[9,2],[8,2],[7,2],[7,3],[7,4],[7,5],[7,6],[6,6],[5,6],[4,6],[3,6],[2,6]];
  apple=[19,4];direction=[1,0];turns=[];score=0;game='ready';
  if(mode==='snake')announce('Змейка: играть');
}
function schedule(){clearTimeout(gameTimer);if(game==='running')gameTimer=setTimeout(tick,Math.max(100,275-score*6));}
function pauseGame(){
  if(game==='running'){game='paused';clearTimeout(gameTimer);announce('Пауза. Продолжить игру');}
}
function playGame(){
  if(game==='running'){pauseGame();return;}
  if(game==='over'||game==='won')resetSnake();
  game='running';schedule();announce('Змейка: пауза. Счёт '+score);
}
function turn(next){
  if(game==='over'||game==='won')resetSnake();
  const d=turns[turns.length-1]||direction;
  if(d[0]*next[0]+d[1]*next[1]===0&&turns.length<2)turns.push(next);
  if(game!=='running')playGame();
}
function placeApple(){
  const free=[];
  for(let y=0;y<9;y++)for(let x=0;x<23;x++)if(!snake.some(p=>p[0]===x&&p[1]===y))free.push([x,y]);
  return free.length?free[Math.floor(Math.random()*free.length)]:null;
}
function tick(){
  if(game!=='running'||mode!=='snake')return;
  if(turns.length)direction=turns.shift();
  const head=[(snake[0][0]+direction[0]+23)%23,(snake[0][1]+direction[1]+9)%9];
  const eat=head[0]===apple[0]&&head[1]===apple[1];
  if(snake.slice(0,eat?snake.length:-1).some(p=>p[0]===head[0]&&p[1]===head[1])){
    game='over';tone(155,350,.04);announce('Конец игры. Счёт '+score+'. Играть ещё раз');draw();return;
  }
  snake.unshift(head);
  if(eat){
    score++;tone(1175,85,.035);apple=placeApple();
    if(score>best){best=score;try{localStorage.setItem('3310-best',String(best));}catch(e){}}
    if(!apple)game='won';
    announce(game==='won'?'Победа!':'Счёт '+score+'. Пауза');
  }else snake.pop();
  draw();schedule();
}
function drawSnake(){
  signal();battery();text('СЧЁТ '+String(score).padStart(3,'0'),48,1,'center',true);
  frame(1,10,94,40);
  ctx.save();ctx.beginPath();ctx.rect(2,11,92,38);ctx.clip();
  snake.slice(1).reverse().forEach(([x,y])=>rect(2+x*4,12+y*4,3.72,3.72));
  const [hx,hy]=snake[0];
  ctx.save();ctx.translate(4+hx*4,14+hy*4);ctx.rotate(Math.atan2(direction[1],direction[0]));
  rect(-2,-3,4,6);rect(2,-2,1,4);rect(0,-2,1,1,pale);rect(0,1,1,1,pale);rect(3,0,2,1);rect(5,-1,1,1);rect(5,1,1,1);ctx.restore();
  if(apple){
    const x=Math.max(2,Math.min(87,4+apple[0]*4-3)),y=Math.max(11,Math.min(41,14+apple[1]*4-4));
    sprite(['0000110','0001100','0110110','1111111','1011111','1111111','0111110','0010100'],x,y);
  }
  ctx.restore();
  if(game==='paused'){
    rect(27,22,42,16,pale);frame(27,22,42,16);text('Пауза',48,26,'center',true);
  }
  if(game==='over'||game==='won'){
    rect(6,15,84,30,pale);frame(6,15,84,30);text(game==='won'?'Победа!':'Конец игры',48,20,'center',true);text('Рекорд '+best,48,32,'center');
  }
  footer({ready:'Играть',running:'Пауза',paused:'Дальше',over:'Ещё раз',won:'Ещё раз'}[game]);
}

// Multi-tap SMS editor, shared with the native keyboard input.
const ru=[' 0','.,?!1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'];
const en=[' 0','.,?!1','abc2','def3','ghi4','jkl5','mno6','pqrs7','tuv8','wxyz9'];
const cases=['Абв','абв','АБВ','abc','ABC','123'];
let language=0, step='body', message='', multi=null, multiTimer, caretOn=true;
function finishTap(){clearTimeout(multiTimer);multi=null;}
function editorState(){
  const label=step==='body'?'Текст SMS':'Номер получателя';
  entry.hidden=mode!=='sms'||step==='done';
  entry.maxLength=step==='body'?160:16;
  entry.inputMode=step==='body'?'text':'tel';
  entry.setAttribute('aria-label',label);
  if(mode==='sms')announce(step==='done'?'SMS отправлено в симуляторе. Новое SMS':label+'. '+(step==='body'?entry.value.length+' из 160 символов':entry.value));
}
function resetEditor(value=''){
  finishTap();entry.value=value;entry.setSelectionRange(value.length,value.length);caretOn=true;editorState();
}
function insert(str,replace=false){
  if(step==='done')return;
  let a=entry.selectionStart,b=entry.selectionEnd;
  if(replace&&a>0)a--;
  if(step==='number')str=Array.from(str).filter(c=>'0123456789'.includes(c)||(c==='+'&&a===0&&!entry.value.includes('+'))).join('');
  const room=entry.maxLength-entry.value.length+b-a;
  if(room<=0||!str)return;
  entry.setRangeText(str.slice(0,room),a,b,'end');caretOn=true;editorState();
}
function erase(){
  finishTap();
  if(step==='done'){step='body';resetEditor();return;}
  const a=entry.selectionStart,b=entry.selectionEnd;
  if(a!==b||a>0)entry.setRangeText('',a===b?a-1:a,b,'end');
  else if(step==='number'&&!entry.value){step='body';resetEditor(message);return;}
  caretOn=true;editorState();
}
function moveCursor(delta){
  finishTap();const p=Math.min(entry.value.length,Math.max(0,entry.selectionStart+delta));entry.setSelectionRange(p,p);caretOn=true;
}
function multiTap(k){
  if(step==='done'){step='body';resetEditor();}
  if(step==='number'){
    if(k==='*')insert('+');else if(k!=='#')insert(k);
    return;
  }
  if(k==='#'){finishTap();language=(language+1)%cases.length;return;}
  if(language===5&&k!=='*'){finishTap();insert(k);return;}
  const repeat=multi&&multi.key===k&&multi.pos===entry.selectionStart;
  let choices=k==='*'?'.,?!:;()-+/@#*':(language<3?ru:en)[Number(k)];
  const before=entry.value.slice(0,entry.selectionStart-(repeat?1:0)).trimEnd();
  if(language===2||language===4||(language===0&&(!before||'.!?'.includes(before.slice(-1)))))choices=choices.toUpperCase();
  const index=repeat?(multi.index+1)%choices.length:0;
  if(!repeat&&entry.value.length>=entry.maxLength&&entry.selectionStart===entry.selectionEnd)return;
  insert(choices[index],!!repeat);
  multi={key:k,index,pos:entry.selectionStart};clearTimeout(multiTimer);
  multiTimer=setTimeout(()=>{multi=null;if(mode==='sms')draw();},900);
}
function focusEntry(){if(step!=='done'){entry.focus({preventScroll:true});caretOn=true;}}
function smsAction(){
  finishTap();
  if(step==='body'){
    if(!entry.value.trim()){focusEntry();return;}
    message=entry.value;step='number';resetEditor();
  }else if(step==='number'){
    if(!/[0-9]/.test(entry.value)){focusEntry();return;}
    step='done';entry.blur();resetEditor();message='';tone(1047,165,.035);
  }else{step='body';resetEditor();}
}
function smsKey(key){
  if(key==='ok')smsAction();
  else if(key==='clear')erase();
  else if(key==='up'||key==='down')moveCursor(key==='up'?-1:1);
  else if(numbers.includes(key))multiTap(key);
}
function drawSMS(){
  if(step==='done'){
    sprite(['00000000000001','00000000000011','00000000000110','00000000001100','11000000011000','01100000110000','00110001100000','00011011000000','00001110000000'],41,7);
    text('SMS отправлено',48,24,'center',true);text('в симуляторе',48,35,'center');footer('Новое SMS');return;
  }
  envelope(1,0);text(step==='body'?cases[language]:'123',17,1);
  if(step==='body')text(String(160-entry.value.length),95,1,'right');else battery();
  rect(0,10,96,1);
  const value=entry.value;
  const pos=entry.selectionStart;
  if(step==='number'){
    text('Кому:',2,16,'left',true);text(value,0,29);
    if(caretOn)rect(Math.min(95,pos*6),37,pos===16?1:5,1);
    footer(value&&value!=='+'?'Отправить':'Ввести');return;
  }
  const start=Math.max(0,Math.floor(pos/16)-3)*16;
  const selectionEnd=entry.selectionEnd;
  if(!value){text('Введите текст',0,14,'left',false,'#607447');}
  for(let i=start;i<Math.min(value.length,start+64);i++){
    const x=((i-start)%16)*6,y=13+Math.floor((i-start)/16)*9;
    const marked=(multi&&i===pos-1)||(i>=pos&&i<selectionEnd);
    if(marked)rect(x,y,6,8);
    text(value[i],x,y,'left',false,marked?pale:ink);
  }
  if(caretOn&&!multi&&pos===selectionEnd){
    const offset=pos-start;const x=(offset%16)*6,y=13+Math.floor(offset/16)*9;
    rect(x,y+7,5,1);
  }
  footer(value.trim()?'Далее':'Писать');
}
entry.addEventListener('input',()=>{
  finishTap();caretOn=true;
  if(step==='number'){
    const raw=entry.value;const cleaned=(raw.startsWith('+')?'+':'')+raw.replace(/[^0-9]/g,'');
    if(raw!==cleaned)entry.value=cleaned;
  }
  editorState();draw();
});
entry.addEventListener('keyup',()=>{if(mode==='sms')draw();});
entry.addEventListener('select',()=>{if(mode==='sms')draw();});
setInterval(()=>{if(mode==='sms'&&step!=='done'){caretOn=!caretOn;draw();}},500);

// The ringtone and its LCD spectrum share the same musical clock.
const notes=[[1318.51,1],[1174.66,1],[739.99,2],[830.61,2],[1108.73,1],[987.77,1],[587.33,2],[659.25,2],[987.77,1],[880,1],[554.37,2],[659.25,2],[880,4],[0,4]];
const beat=126;
let songLength=0;
const melody=notes.map(([freq,n])=>{const note={freq,start:songLength,duration:n*beat};songLength+=n*beat;return note;});
let playing=false, offset=0, started=0, lastNote=-1, ringTimer, showVolumeUntil=0;
function position(){return (offset+(playing?performance.now()-started:0))%songLength;}
function currentNote(t){return melody.findIndex(n=>t>=n.start&&t<n.start+n.duration);}
function updateRing(){
  if(!playing||mode!=='ring')return;
  const t=position();const i=currentNote(t);
  if(i>=0&&i!==lastNote){
    lastNote=i;silence();const note=melody[i];
    const ms=note.duration-(t-note.start)-12;
    if(note.freq&&ms>10)tone(note.freq,ms,volume*.006,'square',true);
  }
  draw();
}
function pauseRing(reset=false){
  if(playing)offset=position();
  playing=false;clearInterval(ringTimer);silence();lastNote=-1;
  if(reset)offset=0;
  if(mode==='ring')announce('Рингтон: воспроизвести');
}
function toggleRing(){
  if(playing){pauseRing();return;}
  unlock();playing=true;started=performance.now();lastNote=-1;
  announce('Рингтон: пауза');updateRing();ringTimer=setInterval(updateRing,32);
}
function changeVolume(v){
  volume=Math.max(0,Math.min(9,v));showVolumeUntil=performance.now()+950;lastNote=-1;silence();
  if(volume>0&&!sound){sound=true;$('sound').setAttribute('aria-pressed','true');unlock();}
  if(!playing)tone(880,85,volume*.005);
  announce('Громкость '+volume+' из 9');
  setTimeout(()=>{if(mode==='ring')draw();},980);
}
function drawRing(){
  const t=position();const i=Math.max(0,currentNote(t));const note=melody[i];
  sprite(['0011111','0010001','0010001','0010001','1110111','1110111','0100010'],1,1);
  text('Nokia Tune',46,1,'center',true);
  for(let n=0;n<5;n++)if(sound&&volume>n*2)rect(80+n*3,7-n*1.35,2,1+n*1.35);
  if(!sound||!volume){text('x',89,1);}
  rect(0,10,96,1);
  if(performance.now()<showVolumeUntil){
    text('Громкость',48,17,'center');
    for(let n=0;n<9;n++){frame(4+n*10,31,8,9);if(n<volume)rect(6+n*10,33,4,5);}
  }else{
    const phase=(t-note.start)/note.duration;
    const energy=note.freq?(.65+.35*Math.cos(phase*Math.PI)):0;
    for(let k=0;k<18;k++){
      const center=2+(note.freq-550)/800*13;
      const peak=Math.exp(-Math.pow((k-center)/3.3,2));
      const ripple=(Math.sin(t*.012+k*1.47)+Math.sin(k*.7-t*.008)+2)/4;
      const height=Math.max(1,Math.min(10,Math.round(1+energy*(peak*5.7+ripple*4.2))));
      for(let j=0;j<height;j++)rect(3+k*5,42-j*3,4,2);
    }
  }
  frame(2,47,92,3);rect(3,48,Math.floor(t/songLength*90),1);
  footer(playing?'Пауза':offset?'Продолжить':'Слушать');
}
function ringKey(key){
  if(key==='ok'||key==='5')toggleRing();
  else if(key==='clear')pauseRing(true);
  else if(key==='up'||key==='2'||key==='6')changeVolume(volume+1);
  else if(key==='down'||key==='8'||key==='4')changeVolume(volume-1);
  else if(key==='0')changeVolume(0);
  else if(key==='*')pauseRing(true);
  else if(key==='#')$('sound').click();
  else if(/^[0-9]$/.test(key))changeVolume(Number(key));
}

function flash(key){
  const el=keys.find(b=>b.dataset.key===key);if(!el)return;
  el.classList.add('pressed');clearTimeout(el.timer);el.timer=setTimeout(()=>el.classList.remove('pressed'),130);
}
function action(key){
  unlock();flash(key);
  if(mode!=='ring')tone(720+Math.max(0,numbers.indexOf(key))*29,35,.014,'sine');
  if(mode==='snake'){
    if(key==='ok'||key==='5')playGame();
    else if(key==='clear')resetSnake();
    else if(dirs[key])turn(dirs[key]);
  }else if(mode==='sms')smsKey(key);
  else ringKey(key);
  draw();
}
function selectMode(next){
  unlock();
  if(mode===next){
    if(mode==='sms')focusEntry();else action('ok');
    return;
  }
  if(mode==='snake')pauseGame();
  if(mode==='ring')pauseRing(true);
  finishTap();entry.blur();mode=next;
  buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  entry.hidden=mode!=='sms'||step==='done';
  if(mode==='snake')announce(game==='paused'?'Змейка: продолжить':'Змейка: играть');
  if(mode==='sms'){editorState();if(matchMedia('(pointer:fine)').matches)focusEntry();}
  if(mode==='ring')toggleRing();else tone(880,55,.018,'sine');
  draw();
}
buttons.forEach(b=>b.addEventListener('click',e=>{if(e.detail)b.blur();selectMode(b.dataset.mode);}));
keys.forEach(el=>{
  el.addEventListener('click',()=>action(el.dataset.key));
  el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();if(!e.repeat)action(el.dataset.key);}});
  el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')e.preventDefault();});
});
let swipe=null, wasSwipe=false;
lcd.addEventListener('pointerdown',e=>{
  wasSwipe=false;
  if(mode==='snake'){swipe=[e.clientX,e.clientY];lcd.setPointerCapture(e.pointerId);}
});
lcd.addEventListener('pointerup',e=>{
  if(!swipe||mode!=='snake')return;
  const dx=e.clientX-swipe[0],dy=e.clientY-swipe[1];swipe=null;
  if(Math.max(Math.abs(dx),Math.abs(dy))>12){wasSwipe=true;action(Math.abs(dx)>Math.abs(dy)?(dx>0?'6':'4'):(dy>0?'8':'2'));}
});
lcd.addEventListener('pointercancel',()=>{swipe=null;});
lcd.addEventListener('click',e=>{
  if(wasSwipe&&e.detail){wasSwipe=false;return;}
  if(e.detail)lcd.blur();
  const box=lcd.getBoundingClientRect();
  if(mode==='sms'&&step!=='done'&&e.detail&&e.clientY<box.top+box.height*.82){
    finishTap();focusEntry();
    if(entry.value){
      const x=Math.round(((e.clientX-box.left)/box.width-.03)/.94*16);
      const line=Math.max(0,Math.min(3,Math.floor((((e.clientY-box.top)/box.height-.058)/.884*60-12)/9)));
      const start=Math.max(0,Math.floor(entry.selectionStart/16)-3)*16;
      const p=Math.max(0,Math.min(entry.value.length,(step==='body'?start+line*16:0)+x));
      entry.setSelectionRange(p,p);
    }
    draw();return;
  }
  action('ok');
});
$('sound').addEventListener('click',e=>{
  if(e.detail)$('sound').blur();sound=!sound;$('sound').setAttribute('aria-pressed',String(sound));
  silence();lastNote=-1;
  if(sound){if(!volume)volume=6;unlock();if(!playing)tone(988,95,.025,'sine');}
  draw();
});
function pauseAll(){if(game==='running')pauseGame();if(playing)pauseRing();draw();}
$('help').addEventListener('click',()=>{pauseAll();dialog.showModal();});
$('closeHelp').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAll();});
window.addEventListener('pagehide',pauseAll);
window.addEventListener('blur',()=>{if(game==='running'){pauseGame();draw();}});

document.addEventListener('keydown',e=>{
  if(dialog.open||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  if(e.target.closest('button,[data-key]')&&(e.key===' '||e.key==='Enter'))return;
  if(mode==='sms'){
    if(e.key==='Enter'){e.preventDefault();action('ok');return;}
    if(e.key==='Escape'){e.preventDefault();if(step==='number'){step='body';resetEditor(message);draw();}else entry.blur();return;}
    if(e.target===entry){finishTap();return;}
    if(e.key==='Backspace'){e.preventDefault();action('clear');return;}
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();moveCursor(e.key==='ArrowLeft'?-1:1);draw();return;}
    if(e.key.length===1&&step!=='done'){
      e.preventDefault();finishTap();insert(e.key);draw();return;
    }
    return;
  }
  const map={ArrowUp:'2',ArrowDown:'8',ArrowLeft:'4',ArrowRight:'6',w:'2',a:'4',s:'8',d:'6','ц':'2','ф':'4','ы':'8','в':'6',' ':'ok',Enter:'ok',Backspace:'clear',Escape:'clear',c:'clear','с':'clear'};
  const key=map[e.key]||map[e.key.toLowerCase()]||(numbers.includes(e.key)?e.key:null);
  if(key){e.preventDefault();if(e.repeat&&(key==='ok'||key==='5'||mode==='snake'))return;action(key);}
});
resetSnake();draw();
