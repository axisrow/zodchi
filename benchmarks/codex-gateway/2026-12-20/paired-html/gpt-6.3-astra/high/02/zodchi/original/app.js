const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const svgNS='http://www.w3.org/2000/svg';
const keys=$('#keys');
const ru=[' ','.,?!','абвг','дежз','ийкл','мноп','рсту','фхцч','шщъы','ьэюя'];
const en=[' ','.,?!','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz'];
let mode='snake',sound=true,language='ru',audioContext;
const numberShape='M-39-5Q-39-20-24-21Q0-24 25-20Q39-18 39-5L38 6Q36 18 21 20Q0 23-22 20Q-38 18-39 5Z';
const outerShape='M-40-7Q-40-22-25-22Q2-21 27-16Q40-13 40-2L38 8Q36 20 21 21Q-5 22-27 16Q-40 13-40-1Z';
const functionShape='M-42-5Q-43-20-26-21L23-18Q42-16 42 0Q41 17 26 20L-22 21Q-40 20-42 6Z';
const actionShape='M-55-8Q-55-21-38-22Q0-17 38-22Q55-21 55-8L51 7Q48 20 32 23Q0 30-32 23Q-48 20-51 7Z';
const upShape='M-18-14Q-18-21-9-21L5-21Q22-20 21-4L20 5Q19 18 6 20L-10 20Q-18 20-18 12Z';
const downShape='M-21-4Q-21-18-6-19L10-20Q18-20 18-12L18 13Q18 20 10 20L-6 21Q-21 21-21 5Z';
function makeKey(id,x,y,angle,d,label,description,flip=false){
  const g=document.createElementNS(svgNS,'g');
  g.setAttribute('class','key');g.dataset.key=id;g.setAttribute('role','button');g.setAttribute('tabindex','0');g.setAttribute('aria-label',description);g.setAttribute('transform',`translate(${x} ${y}) rotate(${angle})`);
  const transform=flip?'scale(-1 1)':'';
  g.innerHTML=`<path d='${d}' transform='translate(0 2) scale(1.075 1.17) ${transform}' fill='#090f20' stroke='#4c5870' stroke-width='1.2'/><g class='cap'><path d='${d}' transform='translate(0 2) ${transform}' fill='url(#keySide)' filter='url(#keyShadow)'/><path d='${d}' transform='translate(0 -1.8) scale(.978 .94) ${transform}' fill='url(#keyTop)' stroke='#dce1e8' stroke-width='.9'/><path d='${d}' transform='translate(0 -2.6) scale(.95 .88) ${transform}' fill='url(#keyGlow)'/>${label}</g>`;
  keys.append(g);
}
makeKey('C',61,336,29,functionShape,`<text x='0' y='6' font-size='24' text-anchor='middle'>C</text>`,'Отмена, удалить');
makeKey('OK',160,318,0,actionShape,`<path d='M-26-2Q0 3 26-2' fill='none' stroke='#fff' stroke-width='6' stroke-linecap='round'/><path d='M-26-3Q0 2 26-3' fill='none' stroke='#23468c' stroke-width='5.3' stroke-linecap='round'/>`,'Выбрать');
makeKey('down',239,346,-29,downShape,`<path d='M-9-5H8L0 5Z' fill='#202e4a' transform='rotate(29)'/>`,'Вниз');
makeKey('up',279,324,-29,upShape,`<path d='M-8 3H9L0-7Z' fill='#202e4a' transform='rotate(29)'/>`,'Вверх');
['1','2','3','4','5','6','7','8','9','*','0','#'].forEach((id,i)=>{
  const col=i%3,row=Math.floor(i/3),side=col-1;
  const legend=id==='1'?'':id==='0'?'+':en[id]||'';
  const voicemail=`<g transform='translate(5 -2)' fill='none' stroke='#1b2945' stroke-width='1.9'><circle cx='4' cy='0' r='4'/><circle cx='16' cy='0' r='4'/><path d='M4 4H16'/></g>`;
  const label=`<text x='${legend||id==='1'?-16:0}' y='${id==='*'?13:7}' font-size='${id==='*'?35:25}' text-anchor='middle'>${id}</text>`+(id==='1'?voicemail:`<text class='legend' x='12' y='4' font-size='${id==='0'?17:12.5}' text-anchor='middle'>${legend}</text>`);
  makeKey(id,160+side*(91+row*.7),417+row*64+(side===0?13:0),-side*(9-row*.5),side?outerShape:numberShape,label,id+(legend?' '+legend:''),side===1);
});
function legends(){
  for(let n=2;n<=9;n++){
    const key=$(`[data-key='${n}']`),letters=mode==='sms'&&language==='ru'?ru[n]:en[n];
    key.querySelector('.legend').textContent=letters;key.setAttribute('aria-label',n+' '+letters);
  }
}
const canvas=$('#lcd'),ctx=canvas.getContext('2d');
const pixels=new Uint8Array(84*48);
const font={
 '0':'0e11131519110e','1':'040c040404040e','2':'0e11010204081f','3':'1e01010e01011e','4':'02060a121f0202','5':'1f10101e01011e','6':'0e10101e11110e','7':'1f010204080808','8':'0e11110e11110e','9':'0e11110f01010e',
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',G:'0f10101711110f',H:'1111111f111111',I:'0e04040404040e',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',M:'111b1515111111',N:'11191915131311',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'1111111515150a',X:'11110a040a1111',Y:'11110a04040404',Z:'1f01020408101f',
 Б:'1f10101e11111e',Г:'1f101010101010',Д:'060a0a0a0a1f11',Ё:'0a001f101e101f',Ж:'1515150e151515',З:'1e01010601011e',И:'11111315191111',Й:'0a041113151911',Л:'07090909111111',П:'1f111111111111',У:'1111110f01010e',Ф:'040e1515150e04',Ц:'12121212121f01',Ч:'1111110f010101',Ш:'1515151515151f',Щ:'15151515151f01',Ъ:'1810080e09090e',Ы:'1111111d15151d',Ь:'1010101e11111e',Э:'1e01010f01011e',Ю:'1215151d151512',Я:'0f11110f050911',
 ' ':'00000000000000','.':'00000000000606',',':'00000000000604','!':'04040404040004','?':'0e110102040004',':':'00040400040400','-':'0000001f000000','+':'0004041f040400','/':'01010204081010','*':'00150e1f0e1500','#':'000a1f0a1f0a00','(':'02040808080402',')':'08040202020408','=':'00001f001f0000',';':'00040400040408','_':'0000000000001f','@':'0e11171517100e','%':'19190204081313','№':'10191513151b11'
};
Object.entries({А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X'}).forEach(([a,b])=>font[a]=font[b]);
function dot(x,y,v=1){if(x>=0&&x<84&&y>=0&&y<48)pixels[y*84+x]=v}
function box(x,y,w,h,v=1){for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)dot(i,j,v)}
function sprite(x,y,rows){rows.forEach((s,j)=>[...s].forEach((c,i)=>{if(c==='1')dot(x+i,y+j)}))}
function print(text,x,y){
  for(const ch of text.toUpperCase()){
    const data=font[ch]||font['?'];
    for(let j=0;j<7;j++){
      const bits=parseInt(data.slice(j*2,j*2+2),16);
      for(let i=0;i<5;i++)if(bits&(16>>i))dot(x+i,y+j);
    }x+=6;
  }
}
function center(text,y){print(text,Math.floor((85-text.length*6)/2),y)}
function footer(text){
  const w=Math.floor((79-text.length*6)/2);
  box(1,43,w,1);box(83-w,43,w,1);center(text,40);
  $('#display').setAttribute('aria-label','Экран телефона. '+text);
  $('[data-key=OK]').setAttribute('aria-label',text);
}
function battery(){box(68,1,14,6);box(69,2,12,4,0);box(82,3,2,2);for(let i=0;i<4;i++)box(70+i*3,2,2,4)}
function render(){
  pixels.fill(0);
  if(mode==='snake')drawSnake();else if(mode==='sms')drawSMS();else drawRing();
  ctx.clearRect(0,0,840,480);ctx.fillStyle='#192b18';
  for(let i=0;i<pixels.length;i++)if(pixels[i])ctx.fillRect((i%84)*10+0.35,Math.floor(i/84)*10+0.35,9.3,9.3);
}
let snake,food,direction,turns,score,state,gameTimer;
function resetSnake(){
  clearTimeout(gameTimer);state='ready';score=0;direction=[1,0];turns=[];food=[17,3];
  snake=[[14,4],[13,4],[12,4],[11,4],[10,4],[10,3],[10,2],[10,1],[9,1],[8,1],[7,1],[6,1],[6,2],[6,3],[6,4],[6,5],[5,5],[4,5],[3,5],[2,5]];
}
function drawSnake(){
  sprite(0,0,['0111110','1111111','1011101','0111110','0011100','0001000','0011100']);
  print(String(score).padStart(3,'0'),10,0);battery();box(0,8,84,1);
  snake.forEach(([a,b],index)=>{
    const x=a*4,y=10+b*4;box(x,y,3,3);
    if(index>0){const prev=snake[index-1],dx=prev[0]-a,dy=prev[1]-b;if(Math.abs(dx)+Math.abs(dy)===1)box(x+1+dx*2,y+1+dy*2,1,1)}
  });
  const [hx,hy]=snake[0],x=hx*4+1,y=11+hy*4,[dx,dy]=direction;
  box(x-2,y-1,5,3);box(x-1,y-2,3,5);dot(x+dx+dy,y+dy+dx,0);dot(x+dx-dy,y+dy-dx,0);
  box(x+dx*3,y+dy*3,1,1);dot(x+dx*4+dy,y+dy*4+dx);dot(x+dx*4-dy,y+dy*4-dx);
  if(food)sprite(food[0]*4-2,food[1]*4+7,['0000110','0001100','0110110','1111111','1011111','1111111','0111110','0010100']);
  if(state==='lost'||state==='won'||state==='paused'){
    box(7,15,70,17);box(8,16,68,15,0);center(state==='paused'?'Пауза':state==='won'?'Победа':'Конец игры',20);
  }
  footer({ready:'Старт',playing:'Пауза',paused:'Дальше',lost:'Ещё раз',won:'Ещё раз'}[state]);
}
function schedule(){clearTimeout(gameTimer);gameTimer=setTimeout(tick,Math.max(95,235-score*5))}
function tick(){
  if(mode!=='snake'||state!=='playing')return;
  if(turns.length)direction=turns.shift();
  const head=[(snake[0][0]+direction[0]+21)%21,(snake[0][1]+direction[1]+7)%7];
  const eats=head[0]===food[0]&&head[1]===food[1];
  if(snake.slice(0,eats?snake.length:-1).some(p=>p[0]===head[0]&&p[1]===head[1])){
    state='lost';tone(185,.22);hints();render();return;
  }
  snake.unshift(head);
  if(eats){
    score++;tone(1175,.075);
    const free=[];for(let y=0;y<7;y++)for(let x=0;x<21;x++)if(!snake.some(p=>p[0]===x&&p[1]===y))free.push([x,y]);
    food=free[Math.floor(Math.random()*free.length)];
    if(!food){state='won';hints();render();return}
  }else snake.pop();
  render();schedule();
}
function snakeAction(){
  if(state==='playing'){state='paused';clearTimeout(gameTimer)}
  else{if(state==='lost'||state==='won')resetSnake();state='playing';schedule()}
  hints();render();
}
function steer(dir){
  if(state==='lost'||state==='won')return;
  if(state!=='playing')snakeAction();
  const old=turns.length?turns[turns.length-1]:direction;
  if(turns.length<2&&dir[0]*old[0]+dir[1]*old[1]===0)turns.push(dir);
}
let message='',caret=0,preview=false,lastTap='',tapIndex=0,tapTime=0,previewLine=0;
function endTap(){lastTap='';tapIndex=0;tapTime=0}
function drawSMS(){
  sprite(0,0,['111111111','110000011','101000101','100101001','100010001','100000001','111111111']);
  print(preview?'SMS':language==='ru'?'АБВ':'ABC',12,0);
  const counter=message.length+'/160';print(counter,85-counter.length*6,0);box(0,8,84,1);
  const start=preview?previewLine:Math.max(0,Math.floor(caret/13)-2);
  for(let i=0;i<3;i++)print(message.slice((start+i)*13,(start+i+1)*13),2,11+i*9);
  if(!preview){const cx=1+(caret%13)*6,cy=11+(Math.floor(caret/13)-start)*9;box(cx,cy,1,7)}
  if(message.length>39){box(82,11,1,25);box(81,11+Math.round(19*start/Math.max(1,Math.floor(message.length/13)-2)),3,6)}
  footer(preview?'Правка':'Готово');
}
function insertChar(ch){
  if(message.length>=160)return;
  message=message.slice(0,caret)+ch+message.slice(caret);caret++;
}
function smsKey(id){
  if(id==='OK'){preview=!preview;previewLine=0;endTap();hints()}
  else if(id==='C'){
    if(preview){preview=false;hints()}else if(caret>0){message=message.slice(0,caret-1)+message.slice(caret);caret--}endTap();
  }else if(['up','down','left','right'].includes(id)){
    const delta=id==='up'||id==='left'?-1:1;
    if(preview)previewLine=Math.max(0,Math.min(Math.max(0,Math.ceil(message.length/13)-3),previewLine+delta));
    else caret=Math.max(0,Math.min(message.length,caret+delta));endTap();
  }else if(!preview&&id==='#'){language=language==='ru'?'en':'ru';endTap();legends()}
  else if(!preview&&('0123456789*'.includes(id))){
    const now=performance.now(),letters=id==='*'?'+-:;()/@#*=':(language==='ru'?ru:en)[id]+id;
    if(lastTap===id&&now-tapTime<850&&caret>0){tapIndex=(tapIndex+1)%letters.length;message=message.slice(0,caret-1)+letters[tapIndex]+message.slice(caret)}
    else{if(message.length>=160)return;tapIndex=0;insertChar(letters[0])}
    tapTime=now;lastTap=id;
  }render();
}
const melody=[[1318.51,1],[1174.66,1],[739.99,2],[830.61,2],[1108.73,1],[987.77,1],[587.33,2],[659.25,2],[987.77,1],[880,1],[554.37,2],[659.25,2],[880,4]];
let ringPlaying=false,ringIndex=0,ringStart=0,ringFrame=0,activeNote=null;
const unit=163;
function unlock(){
  if(!sound)return;
  try{if(!audioContext){const AC=window.AudioContext||window.webkitAudioContext;if(AC)audioContext=new AC()}if(audioContext?.state==='suspended')audioContext.resume().catch(()=>{})}catch{}
}
function tone(frequency,duration,volume=.05){
  if(!sound||!audioContext)return null;
  const t=audioContext.currentTime,osc=audioContext.createOscillator(),gain=audioContext.createGain();
  osc.type='square';osc.frequency.value=frequency;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.007);gain.gain.setValueAtTime(volume,t+duration*.72);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
  osc.connect(gain);gain.connect(audioContext.destination);osc.start(t);osc.stop(t+duration+.01);osc.onended=()=>{osc.disconnect();gain.disconnect()};return osc;
}
function silence(){if(activeNote){try{activeNote.stop()}catch{}activeNote=null}}
function playNote(){
  silence();ringStart=performance.now();const [frequency,duration]=melody[ringIndex];activeNote=tone(frequency,duration*unit*.00088,.068);
}
function runRing(now){
  if(!ringPlaying||mode!=='ring')return;
  if(now-ringStart>=melody[ringIndex][1]*unit){
    ringIndex++;
    if(ringIndex>=melody.length){stopRing(true);render();return}playNote();
  }render();ringFrame=requestAnimationFrame(runRing);
}
function stopRing(reset=false){ringPlaying=false;cancelAnimationFrame(ringFrame);silence();if(reset)ringIndex=0;hints()}
function ringAction(){
  if(ringPlaying)stopRing();else{ringPlaying=true;playNote();ringFrame=requestAnimationFrame(runRing);hints()}render();
}
function drawRing(){
  sprite(0,0,['0011111','0010001','0010001','1110111','1110111','1100110']);print('Рингтон',12,0);battery();box(0,8,84,1);
  const now=performance.now(),fraction=ringPlaying?Math.min(1,(now-ringStart)/(melody[ringIndex][1]*unit)):0;
  for(let i=0;i<16;i++){
    const peak=melody[ringIndex][0]/100;
    const wave=ringPlaying?.14+.48*Math.abs(Math.sin(now*.013+i*.54))+.38*Math.abs(Math.cos(i*.32-peak)):0;
    const h=ringPlaying?Math.ceil(1+wave*(1-fraction*.48)*9):[2,3,6,4,7,9,6,3,5,8,6,4,7,5,3,2][i];
    for(let j=0;j<h;j++)box(2+i*5,31-j*2,4,1);
  }
  box(1,35,82,1);box(1+Math.round((ringIndex+fraction)/melody.length*78),34,4,3);footer(ringPlaying?'Пауза':'Слушать');
}
function hints(){
  let groups,mobile;
  if(mode==='snake'){
    const label=state==='playing'?'Пауза':state==='paused'?'Дальше':state==='lost'||state==='won'?'Заново':'Старт';
    groups=[[['←','↑','↓','→'],'Движение'],[['Enter'],label]];mobile=`2, 4, 6, 8 — движение · Центр — ${label.toLowerCase()}`;
  }else if(mode==='sms'){
    groups=preview?[[['↑','↓'],'Прокрутка'],[['Enter'],'Правка']]:[[['0–9'],'Ввод'],[['#'],'Язык'],[['C'],'Стереть']];mobile=preview?'Стрелки — прокрутка · Центр — правка':'0–9 — ввод · # — язык · C — стереть';
  }else{
    groups=[[['←','→'],'Перемотка'],[['Enter'],ringPlaying?'Пауза':'Слушать']];mobile='Стрелки — перемотка · Центр — '+(ringPlaying?'пауза':'слушать');
  }
  $('#hints').innerHTML=groups.map(([caps,label])=>`<span class='hint'><span class='caps'>${caps.map(k=>`<kbd>${k}</kbd>`).join('')}</span>${label}</span>`).join('')+`<span class='mobile-hint'>${mobile}</span>`;
}
function changeMode(next){
  if(mode===next)return;
  if(state==='playing')snakeAction();if(ringPlaying)stopRing();endTap();mode=next;
  $$('[data-mode]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.mode===mode)));
  legends();hints();render();
}
function flash(id){const key=$(`[data-key='${id}']`);if(key){key.classList.add('pressed');clearTimeout(key.flashTimer);key.flashTimer=setTimeout(()=>key.classList.remove('pressed'),115)}}
function press(id){
  unlock();flash(id);if(mode!=='ring')tone(815,.035,.018);
  if(mode==='snake'){
    if(id==='OK'||id==='5')snakeAction();
    else if(id==='C'){resetSnake();hints();render()}
    else{const dir={2:[0,-1],4:[-1,0],6:[1,0],8:[0,1],up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[id];if(dir)steer(dir)}
  }else if(mode==='sms')smsKey(id);
  else if(id==='OK'||id==='5')ringAction();
  else if(id==='C'){stopRing(true);render()}
  else if(['left','right','up','down','4','6','2','8'].includes(id)){
    const delta=['left','up','4','2'].includes(id)?-1:1;ringIndex=Math.max(0,Math.min(melody.length-1,ringIndex+delta));if(ringPlaying)playNote();render();
  }
}
$$('[data-mode]').forEach(button=>button.addEventListener('click',()=>{changeMode(button.dataset.mode);button.blur()}));
let longTimer,wasLong=false;
keys.addEventListener('pointerdown',e=>{
  const key=e.target.closest('.key');if(!key)return;wasLong=false;
  if(key.dataset.key==='C'&&mode==='sms')longTimer=setTimeout(()=>{message='';caret=0;preview=false;endTap();wasLong=true;hints();render()},650);
});
for(const type of ['pointerup','pointercancel'])window.addEventListener(type,()=>clearTimeout(longTimer));
keys.addEventListener('click',e=>{const key=e.target.closest('.key');if(!key)return;if(!wasLong)press(key.dataset.key);wasLong=false;key.blur()});
let swipe=null,swiped=false;
const display=$('#display');
display.addEventListener('pointerdown',e=>{swipe=[e.clientX,e.clientY];swiped=false;display.setPointerCapture(e.pointerId)});
display.addEventListener('pointerup',e=>{
  if(!swipe)return;const x=e.clientX-swipe[0],y=e.clientY-swipe[1];swipe=null;
  if(Math.max(Math.abs(x),Math.abs(y))>12){swiped=true;press(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up')}
});
display.addEventListener('click',e=>{if(!swiped||e.detail===0)press('OK');swiped=false;display.blur()});
const manual=$('#manual');
$('#help').onclick=()=>{if(state==='playing')snakeAction();if(ringPlaying){stopRing();render()}manual.showModal()};
$('#close').onclick=()=>manual.close();manual.addEventListener('click',e=>{if(e.target===manual){const r=manual.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)manual.close()}});
manual.addEventListener('close',()=>$('#help').blur());
$('#sound').onclick=()=>{
  sound=!sound;$('#sound').setAttribute('aria-pressed',String(sound));$('#sound').setAttribute('aria-label',sound?'Выключить звук':'Включить звук');
  if(!sound)silence();else{unlock();if(ringPlaying)playNote();else tone(987,.09)}$('#sound').blur();
};
window.addEventListener('keydown',e=>{
  if(manual.open||e.altKey||e.ctrlKey||e.metaKey)return;
  if((e.key==='Enter'||e.key===' ')&&e.target.closest?.('button,.key')){
    if(e.target.closest('.key')){e.preventDefault();if(!e.repeat)press(e.target.closest('.key').dataset.key)}return;
  }
  const arrows={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
  let id=arrows[e.key];
  if(e.key==='Enter')id='OK';else if(e.key==='Backspace'||e.key==='Escape')id='C';
  else if(mode==='sms'&&!preview&&e.key.length===1&&font[e.key.toUpperCase()]&&e.key!=='#'&&e.key!=='*'){
    e.preventDefault();endTap();insertChar(e.key);render();return;
  }else if(e.key===' ')id='OK';else if(e.key.length===1&&'0123456789*#'.includes(e.key))id=e.key;
  else if(mode!=='sms')id=id||({w:'up',a:'left',s:'down',d:'right',c:'C',ц:'up',ф:'left',ы:'down',в:'right',с:'C'})[e.key.toLowerCase()];
  if(id){e.preventDefault();if(!e.repeat||id==='C'||mode==='sms')press(id)}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(state==='playing')snakeAction();if(ringPlaying){stopRing();render()}}});
resetSnake();hints();render();
