'use strict';
const $=id=>document.getElementById(id);
const modes=[
 ['Змейка','Пиксельная аркада','<path d="M3 19h8v-6H6V7h11v5h5" fill="none" stroke="currentColor" stroke-width="4"/><path d="M19 8h6v7h-6z"/><path fill="#c9e69a" d="M22 9h2v2h-2z"/>'],
 ['Сообщения','Наберите SMS','<path fill="none" stroke="currentColor" stroke-width="2" d="M2 5h22v16H2z M3 6l10 9L23 6"/>'],
 ['Рингтон','Визуализатор мелодии','<path d="M3 11v5m5-9v13m5-17v21m5-17v13m5-9v5" fill="none" stroke="currentColor" stroke-width="2.7"/>']
];
$('modes').innerHTML=modes.map(([name,desc,icon],i)=>'<button class="mode" data-mode="'+i+'"><span class="icon"><svg viewBox="0 0 27 27" aria-hidden="true" fill="currentColor">'+icon+'</svg></span><span><strong>'+name+'</strong><small>'+desc+'</small></span><span class="arrow">↗</span></button>').join('');
const gradient=(id,stops,vertical=false)=>'<linearGradient id="'+id+'" '+(vertical?'x2="0" y2="1"':'')+'>'+stops.map(([offset,color])=>'<stop offset="'+offset+'" stop-color="'+color+'"/>').join('')+'</linearGradient>';
const path=(d,fill,attr='')=>'<path d="'+d+'" fill="'+fill+'" '+attr+'/>';
const label=(x,y,t,size,attr='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-family="Arial,sans-serif" font-size="'+size+'" '+attr+'>'+t+'</text>';
function key(id,d,txt,desc){
 return '<g class="key" role="button" tabindex="0" aria-label="'+desc+'" data-key="'+id+'">'+path(d,'#101722','transform="translate(0 3)" stroke="#121a25" stroke-width="3"')+path(d,'url(#button)','class="cap" stroke="#b3b8b7" stroke-width="1"')+txt+'</g>';
}
const shell='M57 9 Q140 -3 223 9 Q258 15 263 49 C274 116 274 198 266 284 L254 469 Q251 531 227 544 Q207 556 140 556 Q73 556 53 544 Q29 531 26 469 L14 284 C6 198 6 116 17 49 Q22 15 57 9Z';
const bezel='M51 53 Q72 32 111 33 L169 33 Q208 32 229 53 Q249 75 250 112 L248 223 Q247 252 224 269 L162 310 Q140 327 118 310 L56 269 Q33 252 32 223 L30 112 Q31 75 51 53Z';
let svg='<svg id="phone" viewBox="0 0 280 562" xmlns="http://www.w3.org/2000/svg"><defs>'+
gradient('body',[[0,'#1c2532'],['4%','#536075'],['10%','#303d52'],['35%','#3a4960'],['65%','#36445b'],['92%','#293548'],['97%','#435066'],['100%','#17202f']])+
gradient('rim',[[0,'#76808a'],['8%','#ced1c9'],['35%','#b5bcb9'],['78%','#a8b0ad'],['96%','#d1d2c7'],['100%','#717b81']])+
gradient('button',[[0,'#e1e4dc'],['32%','#c9ceca'],['78%','#afb7b5'],['100%','#838f96']],true)+
gradient('glass',[[0,'#91a36c'],['16%','#b2c684'],['90%','#b9ce8d'],['100%','#a8bd7a']],true)+'</defs>'+
path(shell,'url(#body)','stroke="#202a39" stroke-width="3"')+
path('M25 51 Q28 20 60 15 Q138 3 220 15 Q246 18 254 37','none','stroke="#89909b" stroke-opacity=".53" stroke-width="2"')+
path(bezel,'url(#rim)','stroke="#1d2735" stroke-width="3"')+
path('M66 60 Q78 41 110 40 L170 40 Q202 41 214 60 L233 87 Q241 98 241 116 L240 220 Q240 237 225 248 Q197 270 140 297 Q83 270 55 248 Q40 237 40 220 L39 116 Q39 98 47 87Z','url(#body)')+
Array.from({length:5},(_,i)=>'<rect x="'+(112+i*12)+'" y="'+(54+Math.abs(i-2)*1.6)+'" width="7" height="14" rx="3.5" fill="#19212d" stroke="#556176"/>').join('')+
label(140,106,'NOKIA',26,'fill="#f0f0e2" font-weight="1000" letter-spacing="1" textLength="98" lengthAdjust="spacingAndGlyphs"')+
'<rect x="47" y="118" width="186" height="119" rx="12" fill="#192231" stroke="#515b67" stroke-width="2"/><rect x="53" y="124" width="174" height="105" rx="5" fill="url(#glass)" stroke="#6e7c56" stroke-width="2"/><foreignObject x="57" y="128" width="166" height="97"><div xmlns="http://www.w3.org/1999/xhtml" class="lcd" id="lcd"></div></foreignObject>'+
key('select','M102 261 Q139 273 177 261 Q183 260 179 269 Q170 285 140 289 Q110 285 101 269 Q97 260 102 261Z',path('M119 269 Q140 275 161 269','none','stroke="#415c8c" stroke-width="5" stroke-linecap="round"'),'Выбрать')+
key('clear','M36 271 Q47 267 65 279 L91 299 Q100 310 87 313 Q66 317 43 299 Q32 290 33 279 Q33 274 36 271Z',label(62,298,'C',18,'fill="#36424b" font-style="italic"'),'Стереть или сбросить')+
key('nav','M191 296 L217 277 Q238 263 245 274 Q252 286 232 302 Q212 317 194 314 Q180 312 191 296Z',label(217,299,'⌃ ⌄',16,'fill="#35424e" transform="rotate(-27 217 299)"'),'Прокрутить');
const numbers=['1','2','3','4','5','6','7','8','9','*','0','#'];
const letters=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧'];
numbers.forEach((n,i)=>{
 const col=i%3,row=Math.floor(i/3),x=63+col*77,y=342+row*48-(col===1?0:4);
 svg+='<g transform="translate('+x+' '+y+') rotate('+((1-col)*(12-row*2))+')">'+key(n,'M-31 -6 Q-28 -16 -3 -16 Q23 -17 30 -9 Q36 0 24 10 Q12 18 -13 14 Q-34 11 -31 -6Z',label(-12,6,n,21,'fill="#273644"')+label(11,4,letters[i],10,'fill="#35424b" font-weight="bold"'),n+' '+letters[i])+'</g>';
});
svg+=path('M54 531 Q139 555 226 531','none','stroke="#526075" stroke-width="1.5"')+'</svg>';
$('handset').innerHTML=svg;
let mode=0,canvas,ctx,state='ready',snake,food,dir,nextDir,tick,score;
let draft='';try{draft=localStorage.getItem('museum3310.sms')||''}catch{}
const ink='#304126';
function screen(){ $('lcd').innerHTML='<canvas width="166" height="97" aria-label="'+modes[mode][0]+'"></canvas>';canvas=$('lcd').firstChild;ctx=canvas.getContext('2d');}
function write(t,x,y,size=9,align='left'){ctx.fillStyle=ink;ctx.font='bold '+size+'px monospace';ctx.textAlign=align;ctx.fillText(t,x,y)}
function rect(x,y,w,h){ctx.fillStyle=ink;ctx.fillRect(x,y,w,h)}
function status(t){write(t,2,10,10);for(let i=0;i<4;i++)rect(127+i*3,10-i*2,2,2+i*2);ctx.strokeStyle=ink;ctx.strokeRect(146.5,2.5,14,7);rect(162,4,2,4);rect(148,4,11,4);rect(1,14,164,1)}
function reset(){clearInterval(tick);state='ready';snake=[[16,5],[15,5],[14,5],[13,5],[12,5],[12,6],[12,7],[12,8],[11,8],[10,8],[9,8],[8,8],[8,7],[8,6],[8,5],[8,4],[7,4],[6,4],[5,4]];dir=nextDir=[1,0];score=0;food=[21,4];drawGame()}
function drawGame(){ctx.clearRect(0,0,166,97);status('SNAKE');write('SCORE '+String(score).padStart(3,'0'),3,25,8);
 ctx.strokeStyle='#4b5c3899';ctx.setLineDash([2,2]);ctx.strokeRect(1.5,28.5,163,50);ctx.setLineDash([]);
 snake.forEach(([x,y],i)=>{rect(5+x*5,30+y*4,5,4);if(i===0){ctx.clearRect(7+x*5,30+y*4,1,1)}});let [x,y]=food;rect(6+x*5,29+y*4,2,6);rect(4+x*5,31+y*4,6,2);
 write(({ready:'▶ СТАРТ',playing:'Ⅱ ПАУЗА',paused:'▶ ПРОДОЛЖИТЬ',over:'↻ ЕЩЁ РАЗ'})[state],83,93,10,'center');
 if(state==='over'||state==='paused'){ctx.fillStyle='#b2c684';ctx.fillRect(42,44,82,18);write(state==='over'?'ИГРА ОКОНЧЕНА':'ПАУЗА',83,57,10,'center')}}
function advance(){dir=nextDir;let x=snake[0][0]+dir[0],y=snake[0][1]+dir[1];const eat=x===food[0]&&y===food[1];if(x<0||x>=31||y<0||y>=12||snake.slice(0,eat?undefined:-1).some(p=>p[0]===x&&p[1]===y)){clearInterval(tick);state='over';drawGame();return}snake.unshift([x,y]);if(eat){score++;const free=[];for(let j=0;j<12;j++)for(let i=0;i<31;i++)if(!snake.some(p=>p[0]===i&&p[1]===j))free.push([i,j]);if(free.length)food=free[Math.floor(Math.random()*free.length)];else{state='over';clearInterval(tick)}}else snake.pop();drawGame()}
function toggleGame(){if(state==='over')reset();if(state==='playing'){clearInterval(tick);state='paused'}else{state='playing';tick=setInterval(advance,220)}drawGame()}
let audio,osc,volume,melodyTimer,frame=0,playing=false,noteIndex=0,started=0,duration=0;
const notes=[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
function drawTone(){ctx.clearRect(0,0,166,97);status('RINGTONE');write('Grande Valse',83,31,13,'center');const elapsed=performance.now()-started;for(let i=0;i<32;i++){const a=playing?Math.max(.15,1-elapsed/duration):.32;let h=Math.round(3+33*a*Math.abs(Math.sin(i*.32+(playing?noteIndex:0))*Math.cos(i*.19+elapsed*(playing?.004:0))));rect(4+i*5,72-h,3,h)}rect(2,77,162,1);write(playing?'■ СТОП':'▶ СЛУШАТЬ',83,92,10,'center');if(playing)frame=requestAnimationFrame(drawTone)}
function silence(){if(osc){osc.stop();osc.disconnect();volume.disconnect();osc=null}}
function stopTone(){clearTimeout(melodyTimer);cancelAnimationFrame(frame);silence();playing=false;noteIndex=0}
function playNote(){silence();if(noteIndex>=notes.length){stopTone();drawTone();return}let [pitch,beats]=notes[noteIndex++];duration=beats*155;started=performance.now();osc=audio.createOscillator();volume=audio.createGain();osc.type='square';osc.frequency.value=440*2**((pitch-69)/12);let now=audio.currentTime;volume.gain.setValueAtTime(.0001,now);volume.gain.exponentialRampToValueAtTime(.044,now+.008);volume.gain.exponentialRampToValueAtTime(.0001,now+duration/1000-.018);osc.connect(volume);volume.connect(audio.destination);osc.start();melodyTimer=setTimeout(playNote,duration)}
function toggleTone(){if(playing){stopTone();drawTone();return}try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume().catch(()=>{});playing=true;playNote();drawTone()}catch{stopTone();write('Звук недоступен',83,56,11,'center')}}
let lastKey='',lastTap=0,tapPos=0,tapIndex=0;
const alphabet=[' ','.,!?1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'];
function saveDraft(){draft=$('sms').value;$('count').textContent=draft.length+'/160';try{localStorage.setItem('museum3310.sms',draft)}catch{}}
function editSms(k){const field=$('sms');let start=field.selectionStart,end=field.selectionEnd,value='';
 if(k==='clear'){if(start===end)start=Math.max(0,start-1);lastKey=''}
 else if(k==='select'||k==='nav'){field.focus();lastKey='';return}
 else{const group=alphabet[Number(k)]||k;const again=lastKey===k&&Date.now()-lastTap<850&&start===end&&start===tapPos+1;if(again){start=tapPos;tapIndex=(tapIndex+1)%group.length}else tapIndex=0;if(field.value.length-(end-start)>=160)return;value=group[tapIndex];tapPos=start;lastKey=k;lastTap=Date.now()}
 field.setRangeText(value,start,end,'end');saveDraft()}
const tips=[
 [[['←','↑','↓','→'],'Движение'],[['Пробел'],'Старт / пауза']],
 [[['А–Я'],'Ввод текста'],[['2–9'],'Перебор букв']],
 [[['Пробел'],'Воспроизвести / остановить']]
];
function selectMode(i){clearInterval(tick);stopTone();mode=i;lastKey='';
 document.querySelectorAll('.mode').forEach((el,j)=>{el.classList.toggle('active',i===j);el.setAttribute('aria-pressed',String(i===j))});
 $('instructions').innerHTML=tips[i].map(([keys,text])=>'<div class="row"><span class="keys">'+keys.map(k=>'<kbd>'+k+'</kbd>').join('')+'</span>'+text+'</div>').join('');
 if(i===1){$('lcd').innerHTML='<label for="sms">SMS ✉</label><textarea id="sms" maxlength="160" placeholder="Введите текст…" spellcheck="false"></textarea><span class="counter" id="count"></span>';$('sms').value=draft;$('sms').addEventListener('input',()=>{lastKey='';saveDraft()});saveDraft();$('sms').focus()}else{screen();if(i===0)reset();else drawTone()}}
function press(k){if(mode===1){editSms(k);return}if(mode===2){if(k==='clear'){stopTone();drawTone()}else if(['select','5','nav'].includes(k))toggleTone();return}
 if(k==='clear'){reset();return}if(k==='select'||k==='5'){toggleGame();return}
 const d={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]}[k];if(d&&state!=='over'&&(d[0]!==-dir[0]||d[1]!==-dir[1])){if(state==='ready')toggleGame();nextDir=d}
 if(k==='nav'&&state==='playing')nextDir=[-dir[1],dir[0]]}
$('modes').addEventListener('click',e=>{const el=e.target.closest('.mode');if(el)selectMode(Number(el.dataset.mode))});
$('handset').addEventListener('click',e=>{const el=e.target.closest('.key');if(el)press(el.dataset.key)});
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='TEXTAREA')return;
 const el=e.target.closest('.key');if(el&&e.key==='Enter'){e.preventDefault();press(el.dataset.key);return}
 if(e.target.closest('.mode')&&e.key==='Enter')return;
 const k=({ArrowUp:'2',ArrowDown:'8',ArrowLeft:'4',ArrowRight:'6',' ':'select',Enter:'select',Backspace:'clear'})[e.key]||(/^[0-9*#]$/.test(e.key)?e.key:null);if(k){e.preventDefault();if(!e.repeat)press(k)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode===0&&state==='playing')toggleGame();if(mode===2&&playing){stopTone();drawTone()}}});
selectMode(0);
