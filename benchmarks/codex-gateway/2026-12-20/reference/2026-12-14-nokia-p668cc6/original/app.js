const $=s=>document.querySelector(s);
const phone=$('#phone'),canvas=$('#screen'),ctx=canvas.getContext('2d');
const ink='#263b27';
const grad=(id,colors,x='0',y='1')=>`<linearGradient id='${id}' x1='0' y1='0' x2='${x}' y2='${y}'>${colors.map((c,i)=>`<stop offset='${i/(colors.length-1)}' stop-color='${c}'/>`).join('')}</linearGradient>`;
const outline='M180 5 C116 5 61 10 38 32 Q17 51 15 105 C11 192 16 302 22 397 L30 592 Q32 662 57 697 C77 726 127 734 180 734 C233 734 283 726 303 697 Q328 662 330 592 L338 397 C344 302 349 192 345 105 Q343 51 322 32 C299 10 244 5 180 5Z';
const face='M180 12 C115 12 65 17 43 40 Q26 57 25 110 C20 213 28 318 32 399 L40 589 Q42 657 66 690 C85 715 134 723 180 723 C226 723 275 715 294 690 Q318 657 320 589 L328 399 C332 318 340 213 335 110 Q334 57 317 40 C295 17 245 12 180 12Z';
const silver='M37 96 Q38 83 48 88 Q73 105 111 108 L249 108 Q287 105 312 88 Q322 83 323 96 L322 258 Q321 289 306 313 Q296 327 272 335 L240 346 Q226 352 217 368 Q207 386 180 387 Q153 386 143 368 Q134 352 120 346 L88 335 Q64 327 54 313 Q39 289 38 258Z';
let art=`<defs>
${grad('rim',['#a9b5c4','#46516a','#131b30','#070d1d'],'0.23','1')}
${grad('shell',['#111b33','#485574','#2c3959','#212d49','#18233e','#293654','#10192e'],'1','0')}
${grad('surface',['#53617e','#334261','#273453','#22304d','#19263f','#263551'],'0.42','1')}
${grad('trim',['#f6f7ee','#d7dcd9','#a2adb3','#eff1e9','#bfc9ca','#89969e'],'0.82','1')}
${grad('frame',['#7b888e','#f5f6ef','#d4d9d4','#788690'],'0','1')}
${grad('key',['#fffff8','#edf0e9','#d5dcd9','#a0adb4'],'0.13','1')}
${grad('side',['#819098','#556573','#182841'],'0','1')}
${grad('darkkey',['#5a6984','#34445e','#16233d'],'0','1')}
${grad('blue',['#91dbff','#4087dc','#174990'],'0','1')}
<filter id='grain' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter>
<clipPath id='bodyclip'><path d='${face}'/></clipPath>
</defs>
<path d='${outline}' fill='url(#rim)' stroke='#152039' stroke-width='2'/>
<path d='${outline}' transform='translate(0 -3) scale(1 .994)' fill='url(#shell)' stroke='#66738b' stroke-width='1.3'/>
<path d='${face}' fill='url(#surface)' stroke='#101d33' stroke-width='2'/>
<path d='M31 134 Q30 60 51 41 Q79 13 179 15 Q274 13 308 41' fill='none' stroke='#a1adc3' stroke-opacity='.44' stroke-width='2'/>
<path d='M38 295 Q39 373 47 543 Q49 656 75 688' fill='none' stroke='#8391aa' stroke-opacity='.32' stroke-width='2'/>
<path d='M321 294 Q315 411 312 550 Q310 657 286 689' fill='none' stroke='#0b1429' stroke-opacity='.65' stroke-width='3'/>
<rect width='360' height='740' filter='url(#grain)' clip-path='url(#bodyclip)' opacity='.055'/>
<g fill='#0b1427' stroke='#63718a' stroke-width='1'>${[0,1,2,3,4].map(i=>`<rect x='${142+16*i}' y='${35+Math.abs(i-2)*2}' width='12' height='${26-Math.abs(i-2)*3}' rx='6' transform='rotate(${(i-2)*7} ${148+16*i} 48)'/>`).join('')}</g>
<g fill='#050d20'>${[0,1,2,3,4].map(i=>`<rect x='${144+16*i}' y='${36+Math.abs(i-2)*2}' width='8' height='${21-Math.abs(i-2)*3}' rx='4' transform='rotate(${(i-2)*7} ${148+16*i} 48)'/>`).join('')}</g>
<text x='180' y='93' fill='#eef1ed' text-anchor='middle' font-family='Arial,sans-serif' font-size='25' font-weight='900' letter-spacing='1.3' textLength='119' lengthAdjust='spacingAndGlyphs'>NOKIA</text>
<path d='${silver}' transform='translate(0 4)' fill='#101a2d' stroke='#0c1528' stroke-width='3'/>
<path d='${silver}' fill='url(#trim)' stroke='#f3f5ef' stroke-width='1.5'/>
<path d='M46 111 Q67 119 100 120 H260 Q293 119 314 111 L313 281 Q310 304 291 315 Q267 327 236 331 Q180 340 124 331 Q93 327 69 315 Q50 304 47 281Z' fill='url(#frame)'/>
<rect x='51' y='125' width='258' height='186' rx='13' fill='#566269' stroke='#eef1e8' stroke-width='2'/>
<rect x='54' y='128' width='252' height='180' rx='11' fill='#313f40'/>
<path d='M52 316 Q90 339 122 339 M308 316 Q270 339 238 339' fill='none' stroke='#f9fbf4' stroke-width='2' opacity='.6'/>
<path d='M47 392 Q180 430 313 392' stroke='#121e37' stroke-width='3' fill='none'/><path d='M47 395 Q180 433 313 395' stroke='#53617a' stroke-width='1' fill='none'/>`;
function key(id,label,x,y,angle,d,content,fill='key'){
  return `<g transform='translate(${x} ${y}) rotate(${angle})'><g class='key' data-key='${id}' role='button' tabindex='0' aria-label='${label}'><path d='${d}' transform='translate(0 3)' stroke='#0c162b' stroke-width='7' fill='#0c162b'/><path d='${d}' transform='translate(0 4)' fill='url(#side)' stroke='#738290' stroke-width='1.5'/><g class='cap'><path d='${d}' fill='url(#${fill})' stroke='#e7eae4' stroke-width='1.25'/>${content}</g></g></g>`;
}
const centerKey='M-53 -13 Q-48 -24 -30 -24 L30 -24 Q48 -24 53 -13 Q55 -1 43 10 Q22 28 0 28 Q-22 28 -43 10 Q-55 -1 -53 -13Z';
art+=key('ok','Выбрать / старт',180,349,0,centerKey,`<path d='M-29 -6 Q0 5 29 -6' fill='none' stroke='#1b3c75' stroke-width='9' stroke-linecap='round'/><path d='M-29 -7 Q0 4 29 -7' fill='none' stroke='url(#blue)' stroke-width='6' stroke-linecap='round'/>`);
art+=key('c','Очистить / сбросить',83,369,15,'M-31 -13 Q-29 -21 -16 -20 L18 -16 Q34 -13 32 1 Q29 18 12 19 L-12 17 Q-33 14 -31 -13Z',`<text x='0' y='8' fill='#26354e' text-anchor='middle' font-family='Arial' font-size='24' font-weight='bold'>C</text>`);
art+=key('up','Вверх',263,365,-16,'M-25 -14 Q-24 -20 -10 -20 L10 -20 Q19 -20 20 -13 L20 13 Q18 18 7 18 L-11 18 Q-24 15 -25 6Z',`<path d='M-10 5 L-2 -5 L6 5' stroke='#26354e' fill='none' stroke-width='3.7'/>`);
art+=key('down','Вниз',303,353,-16,'M-15 -18 Q-12 -20 -8 -20 L3 -20 Q17 -20 17 -8 L17 7 Q15 18 4 18 L-8 18 Q-15 17 -15 12Z',`<path d='M-7 -4 L0 5 L7 -4' stroke='#26354e' fill='none' stroke-width='3.7'/>`);
const nums=['1','2','3','4','5','6','7','8','9','*','0','#'];
const letters=['. , ?','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧'];
nums.forEach((n,i)=>{
  const r=Math.floor(i/3),c=i%3,offset=c-1,x=180+offset*(94-r*2),y=440+r*62-(c===1?0:8),angle=offset*-10;
  const d=c===1?'M-39 -12 Q-35 -22 -21 -22 L21 -22 Q35 -22 39 -12 Q44 4 32 14 Q21 22 0 22 Q-21 22 -32 14 Q-44 4 -39 -12Z':'M-38 -11 Q-33 -21 -17 -21 L17 -21 Q34 -21 38 -10 Q43 3 33 12 Q22 21 0 21 Q-22 21 -33 12 Q-43 3 -38 -11Z';
  const content=`<g fill='#24334a' text-anchor='middle' font-family='Arial,sans-serif'><text x='${i===9?-9:-12}' y='${i===9?13:9}' font-size='${i===9?34:27}' font-weight='700'>${n}</text><text x='15' y='5' font-size='${i>8?15:11.5}' font-weight='700'>${letters[i]}</text></g>`;
  art+=key(n,n+' '+letters[i],x,y,angle,d,content);
});
art+=`<ellipse cx='180' cy='686' rx='14' ry='5' fill='#536079'/><ellipse cx='180' cy='684' rx='13' ry='4.5' fill='#0b1427'/><ellipse cx='180' cy='683' rx='8' ry='2' fill='#060d1b'/><path d='M98 704 Q180 727 262 704' fill='none' stroke='#62708a' stroke-width='1.3' opacity='.4'/>`;
phone.innerHTML=art;
let mode='snake',sound=true,audioCtx=null;
function tone(freq,duration=.08,volume=.04,type='square'){
  if(!sound)return;
  try{
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC)return;
    if(!audioCtx)audioCtx=new AC();
    if(audioCtx.state==='suspended')audioCtx.resume();
    const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;
    o.type=type;o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(g);g.connect(audioCtx.destination);o.start(t);o.stop(t+duration+.01);
  }catch(e){}
}
const rect=(x,y,w,h)=>ctx.fillRect(x*2,y*2,w*2,h*2);
function clear(){ctx.clearRect(0,0,168,112);ctx.fillStyle=ink;ctx.strokeStyle=ink;ctx.imageSmoothingEnabled=false}
function text(str,x,y,size=14,align='left'){
  ctx.font=`bold ${size}px 'Courier New',monospace`;ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(str,Math.round(x*2),Math.round(y*2));
}
const digits=['111101101101111','010110010010111','111001111100111','111001111001111','101101111001001','111100111001111','111100111101111','111001001001001','111101111101111','111101111001111'];
function number(n,x,y){[...String(n).padStart(4,'0')].forEach((v,j)=>[...digits[+v]].forEach((p,i)=>{if(p==='1')rect(x+j*4+i%3,y+Math.floor(i/3),1,1)}))}
function header(title){
  for(let i=0;i<4;i++)rect(1+i*2,7-(i+1)*1.5,1.5,(i+1)*1.5);
  rect(72,2,10,1);rect(72,7,10,1);rect(72,3,1,4);rect(81,3,1,4);rect(82,4,1,2);
  for(let i=0;i<3;i++)rect(74+i*2,4,1.5,2);
  if(typeof title==='number')number(title,34,2);else text(title,42,1,13,'center');
  rect(0,9,84,.5);
}
function footer(label){rect(0,45,84,.5);text(label,42,47,16,'center')}
const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
let snake,food,direction,nextDirection,score,game,gameTimer;
function resetSnake(){
  clearTimeout(gameTimer);game='ready';direction=nextDirection='right';score=0;
  snake=[[14,3],[13,3],[12,3],[11,3],[11,2],[11,1],[10,1],[9,1],[8,1],[7,1],[7,2],[7,3],[7,4],[7,5],[6,5],[5,5],[4,5],[3,5],[3,4],[3,3]];food=[18,3];
}
function drawSnake(){
  clear();header(score);
  snake.forEach(([x,y],i)=>{
    const px=x*4+.5,py=y*4+11;
    rect(px,py,3.5,3.5);
    if(i>0){const [a,b]=snake[i-1];rect(px+Math.min(0,(a-x)*4),py+Math.min(0,(b-y)*4),3.5+Math.abs(a-x)*4,3.5+Math.abs(b-y)*4);ctx.clearRect((px+1)*2,(py+1)*2,2,2)}
  });
  const [hx,hy]=snake[0],x=hx*4+.5,y=hy*4+11;
  rect(x-.5,y-.5,4.5,4.5);
  const [dx,dy]=dirs[direction];
  for(const sign of [-1,1])ctx.clearRect(Math.round((x+1.5+dx+dy*sign)*2),Math.round((y+1.5+dy+dx*sign)*2),2,2);
  if(food){const [a,b]=food,fx=a*4,fy=b*4+11;rect(fx,fy+1,4,2);rect(fx+.5,fy+.5,3,3);rect(fx+2,fy-.5,.5,1.5);rect(fx+2.5,fy-1,1.5,.5);ctx.clearRect(fx*2+2,fy*2+2,1,1)}
  if(game==='over'||game==='won'||game==='pause'){
    ctx.clearRect(18,39,132,31);rect(9,19.5,66,1);rect(9,34,66,1);rect(9,20,1,14);rect(74,20,1,14);
    text(game==='pause'?'Пауза':game==='won'?'Победа!':'Игра окончена',42,23,15,'center');
  }
  footer({ready:'Старт',play:'Пауза',pause:'Продолжить',over:'Ещё раз',won:'Ещё раз'}[game]);
}
function tick(){
  if(mode!=='snake'||game!=='play')return;
  direction=nextDirection;
  const [dx,dy]=dirs[direction],x=snake[0][0]+dx,y=snake[0][1]+dy,eat=x===food[0]&&y===food[1];
  if(x<0||x>=21||y<0||y>=8||snake.slice(0,eat?snake.length:-1).some(([a,b])=>a===x&&b===y)){
    game='over';tone(150,.35,.08);$('#status').textContent='Игра окончена. Счёт: '+score;drawSnake();return;
  }
  snake.unshift([x,y]);
  if(eat){
    score+=10;tone(880,.12,.06);const free=[];
    for(let i=0;i<168;i++){const a=i%21,b=Math.floor(i/21);if(!snake.some(([x,y])=>x===a&&y===b))free.push([a,b])}
    if(!free.length){food=null;game='won'}else food=free[Math.floor(Math.random()*free.length)];
  }else snake.pop();
  drawSnake();if(game==='play')gameTimer=setTimeout(tick,Math.max(90,255-score*.65));
}
function toggleGame(){
  if(game==='play'){game='pause';clearTimeout(gameTimer)}else{if(game==='over'||game==='won')resetSnake();game='play';gameTimer=setTimeout(tick,260)}drawSnake();
}
function steer(dir){if(game==='over'||game==='won')return;const [dx,dy]=dirs[direction],[nx,ny]=dirs[dir];if(dx+nx===0&&dy+ny===0)return;nextDirection=dir;if(game==='ready')toggleGame()}
let message='',upper=true,lastKey='',lastTap=0,tapIndex=0,smsNotice='',noticeTimer;
const alphabet={'1':'.,!?1','2':'абвг2','3':'деёжз3','4':'ийкл4','5':'мноп5','6':'рсту6','7':'фхцч7','8':'шщъы8','9':'ьэюя9','0':' 0','*':'+-:;)('};
function drawSms(){
  clear();header('SMS');
  if(smsNotice){text(smsNotice,42,21,15,'center');footer('Назад');return}
  text(upper?'АБВ':'абв',1,11,12);text(String(160-message.length),83,11,12,'right');
  const visible=message.slice(-47),lines=[];
  for(let i=0;i<=visible.length;i+=16)lines.push(visible.slice(i,i+16));
  if(!message){text('Введите текст',1,23,15);rect(1,32,1,7)}else{
    lines.forEach((line,i)=>text(line,1,18+i*8.5,16));
    rect(1+lines.at(-1).length*4.8,18+(lines.length-1)*8.5,1,7);
  }
  footer('Отправить');
}
function smsKey(k,literal=false){
  if(smsNotice){clearTimeout(noticeTimer);smsNotice='';if(k==='ok'||k==='c'){drawSms();return}}
  const now=Date.now();
  if(literal){if(message.length<160)message+=k;lastKey=''}
  else if(k==='c'){message=message.slice(0,-1);lastKey=''}
  else if(k==='#'){upper=!upper;lastKey=''}
  else if(k==='ok'){
    smsNotice=message.trim()?'Отправлено!':'Пустое SMS';
    if(message.trim()){message='';tone(1046,.2,.05)}
    $('#status').textContent=smsNotice;lastKey='';noticeTimer=setTimeout(()=>{smsNotice='';if(mode==='sms')drawSms()},1650);
  }else if(alphabet[k]){
    const options=alphabet[k],repeat=k===lastKey&&now-lastTap<850;
    if(repeat){message=message.slice(0,-1);tapIndex=(tapIndex+1)%options.length}else tapIndex=0;
    if(message.length<160){const ch=options[tapIndex];message+=upper?ch.toUpperCase():ch;lastKey=k;lastTap=now}
  }
  drawSms();
}
const melody=[[659,1],[587,1],[370,2],[415,2],[554,1],[494,1],[294,2],[330,2],[494,1],[440,1],[277,2],[330,2],[440,4],[0,2]];
let playing=false,noteIndex=0,ringTimer,volume=5,beat=0,ringFrame;
function drawRing(){
  clear();header('Рингтон');text('Классика',42,11,14,'center');
  const freq=melody[noteIndex][0];
  for(let i=0;i<17;i++){
    const wave=Math.abs(Math.sin(i*.61+beat*.13)*Math.cos(i*.33-beat*.08));
    const h=playing?Math.max(1,Math.floor(wave*8+freq/260)):1+Math.floor(Math.abs(Math.sin(i*.52))*4);
    for(let j=0;j<h;j++)rect(1+i*4.9,37-j*1.8,3.5,1.3);
  }
  for(let i=0;i<10;i++){if(i<volume)rect(17+i*5,41,4,2);else rect(17+i*5,42.5,4,.5)}
  footer(playing?'Пауза':'Играть');
}
function playNote(){
  if(!playing||mode!=='ring')return;
  const [freq,len]=melody[noteIndex];if(freq)tone(freq,len*.145,volume*.012);
  ringTimer=setTimeout(()=>{noteIndex=(noteIndex+1)%melody.length;playNote()},len*165);
}
function stopRing(){playing=false;clearTimeout(ringTimer);clearInterval(ringFrame)}
function toggleRing(){
  if(playing)stopRing();else{playing=true;playNote();ringFrame=setInterval(()=>{beat++;drawRing()},55)}drawRing();
}
const hints={snake:[[['←','↑','↓','→'],'Управление'],[['Пробел'],'Старт / пауза']],sms:[[['0 – 9'],'Набор текста'],[['#'],'Регистр'],[['C'],'Удалить']],ring:[[['Пробел'],'Старт / пауза'],[['↑','↓'],'Громкость']]};
function switchMode(next){
  if(mode==='snake'&&game==='play'){game='pause';clearTimeout(gameTimer)}
  stopRing();mode=next;
  document.querySelectorAll('[data-mode]').forEach(b=>{const on=b.dataset.mode===mode;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))});
  $('#instructions').innerHTML=hints[mode].map(([keys,label])=>`<div class='hint'><span class='keys'>${keys.map(k=>`<kbd class='${keys.length===1?'wide':''}'>${k}</kbd>`).join('')}</span>${label}</div>`).join('');
  if(mode==='snake')drawSnake();else if(mode==='sms')drawSms();else drawRing();
}
function flash(k){const el=phone.querySelector(`[data-key='${k}']`);if(el){el.classList.add('pressed');setTimeout(()=>el.classList.remove('pressed'),105)}}
function press(k){
  flash(k);if(mode!=='ring'||k!=='ok')tone(520,.045,.02);
  if(mode==='snake'){
    const dir=({'2':'up','4':'left','6':'right','8':'down'})[k]||k;
    if(dirs[dir])steer(dir);else if(k==='ok'||k==='5')toggleGame();else if(k==='c'){resetSnake();drawSnake()}
  }else if(mode==='sms')smsKey(k);
  else{
    if(k==='ok'||k==='5')toggleRing();else if(k==='c'){stopRing();noteIndex=0;beat=0}
    else if(k==='up'||k==='2'||k==='right')volume=Math.min(10,volume+1);
    else if(k==='down'||k==='8'||k==='left')volume=Math.max(1,volume-1);
    drawRing();
  }
}
phone.addEventListener('click',e=>{const el=e.target.closest('[data-key]');if(el)press(el.dataset.key)});
phone.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();press(e.target.dataset.key)}});
document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{switchMode(b.dataset.mode);tone(740,.08,.025);b.blur()}));
$('#sound').addEventListener('click',()=>{
  sound=!sound;$('#sound').setAttribute('aria-pressed',String(sound));$('#sound span').textContent=sound?'Звук включён':'Звук выключен';
  $('#sound path').setAttribute('d',sound?'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14':'M3 9h4l5-4v14l-5-4H3zM16 9l6 6M22 9l-6 6');tone(750);$('#sound').blur();
});
window.addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey||e.target.closest('button'))return;
  if(mode==='sms'&&e.key.length===1&&!/^[0-9*#]$/.test(e.key)){e.preventDefault();smsKey(e.key,true);return}
  const k=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'ok',' ':'ok',Escape:'c',Backspace:'c',c:'c',C:'c'})[e.key]||(/^[0-9*#]$/.test(e.key)?e.key:null);
  if(k){e.preventDefault();if(!e.repeat||k!=='ok')press(k)}
});
let touchStart;
canvas.addEventListener('pointerdown',e=>{touchStart=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointerup',e=>{
  if(!touchStart)return;const x=e.clientX-touchStart[0],y=e.clientY-touchStart[1];touchStart=null;
  if(Math.max(Math.abs(x),Math.abs(y))<12)press('ok');else if(mode!=='sms')press(Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'down':'up'));
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(game==='play')toggleGame();if(playing){stopRing();drawRing()}}});
resetSnake();switchMode('snake');
