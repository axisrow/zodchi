const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const NS='http://www.w3.org/2000/svg';
const ink='#17263d';
function svgNode(tag,attrs,parent){const el=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);parent.append(el);return el;}

// The display lettering is built on a square pixel grid.
const titleFont={
 N:['1100011','1110011','1111011','1101111','1100111','1100011','1100011'],
 O:['0111110','1100011','1100011','1100011','1100011','1100011','0111110'],
 K:['1100011','1100110','1101100','1111000','1101100','1100110','1100011'],
 I:['1111','0110','0110','0110','0110','0110','1111'],
 A:['0111110','1100011','1100011','1111111','1100011','1100011','1100011'],
 3:['1111110','0000011','0000011','0011110','0000011','0000011','1111110'],
 1:['00110','01110','00110','00110','00110','00110','11111'],
 0:['0111110','1100011','1100111','1101011','1110011','1100011','0111110']
};
function drawTitle(){
 const group=$('#title-art');
 function line(word,y,width){let units=word.length-1;for(const c of word)units+=titleFont[c][0].length;const size=width/units;let x=0;
  for(const c of word){let d='';titleFont[c].forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]==='1')d+=`M${x+i} ${j}h1v1h-1Z`;});svgNode('path',{d,fill:ink,transform:`translate(0 ${y}) scale(${size} 10)`},group);x+=titleFont[c][0].length+1;}
 }
 line('NOKIA',0,370);line('3310',83,289);
 const apple=['...........dd..','........d.dggd.','........ddggd..','.......ddd.d...','...dddd.ddddd..','..drrrrdrrrrrd.','.drwwrrrrrrrrrd','.drwrrrrrrrrrrd','.drrrrrrrrrrrrd','.drrrrrrrrrrrsd','..drrrrrrrrrssd','..drrrrrrrrssd.','...drrrrrrssd..','....drrddssd...','.....dd..dd....'];
 const colors={d:ink,r:'#fa5040',s:'#cc342c',w:'#fff8df',g:'#60a84f'};
 apple.forEach((row,y)=>[...row].forEach((v,x)=>{if(colors[v])svgNode('rect',{x:299+x*4.75,y:81+y*4.75,width:4.85,height:4.85,fill:colors[v]},group);}));
}
drawTitle();
const labels=[['1','.,?!'],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['*',''],['0','+'],['#','']];
labels.forEach(([digit,letters],i)=>{
 const col=i%3,row=Math.floor(i/3),side=col-1;
 const x=177+side*(94-row*1.6),y=474+row*65+(col===1?13:0),angle=-side*(12-row*1.4);
 const g=svgNode('g',{class:'phone-key','data-key':digit,role:'button',tabindex:'0','aria-label':digit+' '+letters,transform:`translate(${x} ${y}) rotate(${angle})`},$('#keypad'));
 const cap=svgNode('g',{class:'cap',filter:'url(#key-shadow)'},g),href=col===1?'#center-key':'#number-key';
 svgNode('use',{href,fill:'#090f1d',stroke:'#0b1425','stroke-width':5,transform:'translate(0 2)'},cap);
 svgNode('use',{href,fill:'url(#key-edge)',stroke:'#707e94','stroke-width':1.2,transform:'translate(0 1)'},cap);
 svgNode('use',{href,fill:'url(#key-top)',stroke:'#f5f7f6','stroke-width':1.4,transform:'translate(0 -2) scale(.96 .91)'},cap);
 const text=svgNode('text',{class:'digit',x:letters?-13:0,y:digit==='*'?14:7,'text-anchor':'middle'},cap);text.textContent=digit;
 if(letters){const sub=svgNode('text',{class:'letters',x:13,y:4,'text-anchor':'middle'},cap);sub.textContent=letters;}
 if(digit==='5')svgNode('path',{d:'M-5 14H5',stroke:'#7d8b9d','stroke-width':2,'stroke-linecap':'round'},cap);
});

// Five by seven LCD glyphs, including the Russian alphabet.
const font={
 'А':[14,17,17,31,17,17,17],'Б':[31,16,16,30,17,17,30],'В':[30,17,17,30,17,17,30],'Г':[31,16,16,16,16,16,16],'Д':[6,10,10,10,10,31,17],'Е':[31,16,16,30,16,16,31],'Ё':[10,0,31,16,30,16,31],'Ж':[21,21,21,14,21,21,21],'З':[30,1,1,14,1,1,30],'И':[17,17,19,21,25,17,17],'Й':[10,4,17,19,21,25,17],'К':[17,18,20,24,20,18,17],'Л':[7,9,9,9,9,9,17],'М':[17,27,21,21,17,17,17],'Н':[17,17,17,31,17,17,17],'О':[14,17,17,17,17,17,14],'П':[31,17,17,17,17,17,17],'Р':[30,17,17,30,16,16,16],'С':[14,17,16,16,16,17,14],'Т':[31,4,4,4,4,4,4],'У':[17,17,17,15,1,1,14],'Ф':[4,14,21,21,14,4,4],'Х':[17,17,10,4,10,17,17],'Ц':[18,18,18,18,18,31,1],'Ч':[17,17,17,15,1,1,1],'Ш':[21,21,21,21,21,21,31],'Щ':[21,21,21,21,21,31,1],'Ъ':[24,8,8,14,9,9,14],'Ы':[17,17,17,29,21,21,29],'Ь':[16,16,16,30,17,17,30],'Э':[14,17,1,15,1,17,14],'Ю':[18,21,21,29,21,21,18],'Я':[15,17,17,15,5,9,17],
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
 '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[14,16,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,1,14],
 ' ':[0,0,0,0,0,0,0],'.':[0,0,0,0,0,6,6],',':[0,0,0,0,0,4,8],':':[0,4,4,0,4,4,0],'!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],'-':[0,0,0,31,0,0,0],'/':[1,1,2,4,8,16,16],'+':[0,4,4,31,4,4,0],'#':[10,31,10,10,31,10,0],'*':[0,21,14,31,14,21,0],'(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],';':[0,4,4,0,4,4,8],'=':[0,31,0,31,0,0,0],'@':[14,17,23,21,23,16,14],'%':[25,25,2,4,8,19,19], '_':[0,0,0,0,0,0,31]
};
const canvas=$('#lcd'),ctx=canvas.getContext('2d');
ctx.scale(5,5);ctx.imageSmoothingEnabled=false;
const dark='#23331f',light='#b8cc86';
function px(x,y,w=1,h=1,color=dark){ctx.fillStyle=color;ctx.fillRect(x,y,w,h);}
function word(value,x,y,color=dark){
 let off=0;for(const c of String(value)){const rows=font[c.toUpperCase()]||font['?'];const lower=c!==c.toUpperCase();
 for(let j=0;j<7;j++)for(let k=0;k<5;k++)if(rows[j]&(16>>k)){
  if(lower)px(x+off+k,y+2+Math.floor(j*5/7),1,1,color);else px(x+off+k,y+j,1,1,color);
 }off+=6;}
}
function centered(s,y,color=dark){word(s,Math.round((97-[...s].length*6)/2),y,color);}
function sprite(rows,x,y,color=dark){rows.forEach((r,j)=>[...r].forEach((v,i)=>{if(v==='1')px(x+i,y+j,1,1,color);}));}
function rule(y){for(let x=2;x<94;x+=2)px(x,y);}
function footer(s){const w=s.length*6+5,x=Math.floor((96-w)/2);px(2,58,x-4,1);px(x+w+2,58,94-x-w-2,1);px(x,53,w,11);centered(s,55,light);}
function matrix(){ctx.fillStyle='rgba(35,52,24,.09)';for(let i=0;i<96;i++)ctx.fillRect(i,0,.2,64);for(let i=0;i<64;i++)ctx.fillRect(0,i,96,.2);}
const trophy=['111111111','101111101','101111101','011111110','000111000','000010000','001111100'];
const fruit=['0000100','0001000','0110110','1111111','1011111','1111111','0111110','0010100'];
const envelope=['111111111','110000011','101000101','100101001','100010001','100000001','111111111'];
const noteIcon=['0011111','0010001','0010001','0010011','0110111','1110110','1100000'];
let mode='snake',sound=true,audioCtx=null;
const status=$('#status');
function announce(s){status.textContent=s;canvas.setAttribute('aria-label',s);}
function audio(){try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return null;if(!audioCtx)audioCtx=new AC();if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});return audioCtx;}catch{return null;}}
const voices=new Set();
function tone(freq,duration=.06,volume=.04,type='square'){
 if(!sound)return;const ac=audio();if(!ac)return;
 const osc=ac.createOscillator(),gain=ac.createGain(),now=ac.currentTime;
 osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.008);gain.gain.setValueAtTime(volume,now+duration*.72);gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
 osc.connect(gain);gain.connect(ac.destination);voices.add(osc);osc.onended=()=>{voices.delete(osc);gain.disconnect();};osc.start(now);osc.stop(now+duration+.01);
}
function silence(){for(const v of voices){try{v.stop();}catch{}}voices.clear();}
$('#sound').addEventListener('click',()=>{sound=!sound;const b=$('#sound');b.setAttribute('aria-pressed',String(sound));b.title=sound?'Выключить звук':'Включить звук';b.setAttribute('aria-label',b.title);if(sound)tone(880,.09);else silence();});

// Snake: a five-pixel cell with a continuous trail between cells.
let snake,food,direction,turns,score,game,nextStep=0,best=0;
try{best=Number(localStorage.getItem('3310-score'))||0;}catch{}
function resetSnake(){snake=[[12,3],[11,3],[10,3],[10,4],[10,5],[9,5],[8,5],[7,5],[7,4],[7,3],[7,2],[6,2],[5,2],[4,2],[3,2],[3,3],[3,4],[3,5],[3,6]];food=[15,3];direction=[1,0];turns=[];score=0;game='ready';}
resetSnake();
function toggleGame(){
 if(game==='over'||game==='won')resetSnake();
 if(game==='running'){game='paused';announce('Змейка на паузе');}
 else{game='running';nextStep=performance.now()+240;announce('Змейка. Игра идёт');}
 updateHints();render();
}
function turn(dx,dy){if(game==='over'||game==='won')resetSnake();if(game!=='running')toggleGame();const d=turns.length?turns[turns.length-1]:direction;if(dx*d[0]+dy*d[1]===0&&turns.length<2)turns.push([dx,dy]);}
function stepSnake(){
 if(turns.length)direction=turns.shift();
 const x=snake[0][0]+direction[0],y=snake[0][1]+direction[1],eat=x===food[0]&&y===food[1];
 if(x<0||x>=18||y<0||y>=8||snake.slice(0,eat?snake.length:-1).some(c=>c[0]===x&&c[1]===y)){
  game='over';tone(185,.35,.055);announce('Игра окончена. Счёт: '+score);updateHints();return;
 }
 snake.unshift([x,y]);if(!eat)snake.pop();else{
  score++;tone(1175,.09);if(score>best){best=score;try{localStorage.setItem('3310-score',String(best));}catch{}}
  const free=[];for(let j=0;j<8;j++)for(let i=0;i<18;i++)if(!snake.some(c=>c[0]===i&&c[1]===j))free.push([i,j]);
  if(!free.length){game='won';announce('Победа!');updateHints();}else food=free[Math.floor(Math.random()*free.length)];
 }
}
function drawSnake(){
 word('СЧЁТ',3,2);word(String(score).padStart(3,'0'),30,2);sprite(trophy,65,2);word(String(best).padStart(3,'0'),77,2);rule(10);
 if(game!=='won')sprite(fruit,food[0]*5+2,food[1]*5+10);
 for(let i=snake.length-1;i>=0;i--){const [cx,cy]=snake[i],x=3+cx*5,y=12+cy*5;
  if(i){px(x,y,4,4);const [nx,ny]=snake[i-1];if(nx!==cx)px(x+(nx>cx?4:-1),y+1,1,2);else px(x+1,y+(ny>cy?4:-1),2,1);}
  else{px(x-1,y,6,4);px(x,y-1,4,6);const [dx,dy]=direction;
    if(dx){px(x+(dx>0?3:0),y,1,1,light);px(x+(dx>0?3:0),y+3,1,1,light);px(x+(dx>0?5:-3),y+2,2,1);}
    else{px(x,y+(dy>0?3:0),1,1,light);px(x+3,y+(dy>0?3:0),1,1,light);px(x+2,y+(dy>0?5:-3),1,2);}
  }
 }
 if(game==='over'||game==='paused'||game==='won'){
  const label=game==='over'?'КОНЕЦ ИГРЫ':game==='won'?'ПОБЕДА!':'ПАУЗА';
  const width=label.length*6+8,x=(96-width)/2;px(x-2,23,width+4,17,light);px(x,25,width,13);centered(label,28,light);
 }
 footer(({ready:'СТАРТ',running:'ПАУЗА',paused:'ДАЛЕЕ',over:'ЕЩЁ РАЗ',won:'ЕЩЁ РАЗ'})[game]);
}

// SMS editing supports both a computer keyboard and the phone's multi-tap keys.
const input=$('#typing');
let lang='ru',upper=true,lastDigit='',tapIndex=0,lastTap=0,sent=false,caretOn=true;
const abc={ru:[' 0','.,?!1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'],en:[' 0','.,?!1','abc2','def3','ghi4','jkl5','mno6','pqrs7','tuv8','wxyz9']};
function focusSms(){if(mode!=='sms')return;if(sent){sent=false;input.value='';}input.focus({preventScroll:true});caretOn=true;render();}
function syncText(){sent=false;lastDigit='';caretOn=true;render();}
input.addEventListener('input',syncText);input.addEventListener('select',()=>{if(mode==='sms')render();});
function editSms(key){
 if(sent){sent=false;input.value='';if(key==='clear'){render();return;}}
 const now=performance.now();let start=input.selectionStart,end=input.selectionEnd;
 if(key==='clear'){
  if(start===end&&start>0)start--;input.setRangeText('',start,end,'end');lastDigit='';
 }else if(key==='*'){lang=lang==='ru'?'en':'ru';lastDigit='';}
 else if(key==='#'){upper=!upper;lastDigit='';}
 else if(key==='up'||key==='down'){const p=Math.max(0,Math.min(input.value.length,start+(key==='up'?-1:1)));input.setSelectionRange(p,p);lastDigit='';}
 else if(/^\d$/.test(key)){
  const chars=abc[lang][Number(key)];const repeat=key===lastDigit&&now-lastTap<850&&start>0&&start===end;
  if(repeat){start--;tapIndex=(tapIndex+1)%chars.length;}else tapIndex=0;
  if(input.value.length-(end-start)<160){let c=chars[tapIndex];if(upper)c=c.toUpperCase();input.setRangeText(c,start,end,'end');lastTap=now;lastDigit=key;}
 }
 caretOn=true;render();
}
function sendSms(){
 if(sent){sent=false;input.value='';focusSms();return;}
 if(!input.value.trim()){focusSms();return;}
 input.blur();sent=true;lastDigit='';tone(988,.13);announce('SMS отправлено в симуляторе');render();
}
function drawSms(){
 sprite(envelope,3,2);word('SMS',16,2);const count=input.value.length+'/160';word(count,94-count.length*6,2);rule(10);
 if(sent){sprite(['000000001','000000011','000000110','100001100','110011000','011110000','001100000'],44,17);centered('ОТПРАВЛЕНО',31);footer('НОВОЕ');return;}
 const lines=[''];let ci=0,cx=0;const pos=input.selectionEnd;
 for(let i=0;i<=input.value.length;i++){
  if(lines[lines.length-1].length>=15)lines.push('');
  if(i===pos){ci=lines.length-1;cx=lines[ci].length;}
  if(i===input.value.length)break;
  const c=input.value[i];if(c==='\n')lines.push('');else lines[lines.length-1]+=c;
 }
 const first=Math.max(0,ci-3);for(let i=0;i<4;i++)word(lines[first+i]||'',3,13+i*9);
 if(caretOn)px(3+cx*6,13+(ci-first)*9,1,8);
 if(lines.length>4){px(94,13,1,34,'#78905d');px(94,13+Math.floor(25*first/Math.max(1,lines.length-4)),1,9);}
 rule(50);word(lang==='ru'?(upper?'АБВ':'абв'):(upper?'ABC':'abc'),3,55);const label=sent?'НОВОЕ':input.value.trim()?'ОТПРАВ.':'ВВОД';px(48,53,46,11);word(label,Math.floor(71-label.length*3),55,light);
}

// A monophonic melody drives the animated LCD spectrum.
const tune=[[659.25,1],[587.33,1],[369.99,2],[415.3,2],[554.37,1],[493.88,1],[293.66,2],[329.63,2],[493.88,1],[440,1],[277.18,2],[329.63,2],[440,4],[0,2]];
const beat=155,total=tune.reduce((n,a)=>n+a[1]*beat,0);
let playing=false,musicTime=0,musicStart=0,note=-1,frames=0;
function toggleMusic(){
 if(playing){musicTime=(performance.now()-musicStart)%total;playing=false;silence();announce('Рингтон на паузе');}
 else{audio();musicStart=performance.now()-musicTime;playing=true;note=-1;announce('Играет Nokia Tune');}
 updateHints();render();
}
function stopMusic(){playing=false;musicTime=0;note=-1;silence();updateHints();render();}
function tickMusic(now){
 musicTime=(now-musicStart)%total;let t=0;
 for(let i=0;i<tune.length;i++){const [freq,len]=tune[i];t+=len*beat;if(musicTime<t){if(i!==note){note=i;if(freq)tone(freq,Math.max(.03,(t-musicTime)/1000*.9),.055);}break;}}
}
function drawMusic(){
 sprite(noteIcon,3,2);word('NOKIA TUNE',17,2);sprite(noteIcon,86,2);rule(10);
 const freq=note<0?440:tune[note][0];
 for(let i=0;i<15;i++){
  const peak=Math.exp(-Math.pow((i-((freq-200)/37))/3.2,2));
  const n=playing?Math.max(1,Math.round((2+peak*6+Math.sin(i*1.7+musicTime*.019)*2)*(freq?1:.2))):[2,4,3,6,8,5,7,9,6,4,7,5,3,4,2][i];
  for(let j=0;j<Math.min(n,9);j++)px(4+i*6,40-j*3,4,2);
 }
 px(4,46,88,1);px(4,45,Math.round(musicTime/total*87)+1,3);px(4+Math.round(musicTime/total*85),44,3,5);
 footer(playing?'ПАУЗА':'ИГРАТЬ');
}
function render(){ctx.clearRect(0,0,96,64);if(mode==='snake')drawSnake();else if(mode==='sms')drawSms();else drawMusic();matrix();}
function updateHints(){
 const key=s=>`<kbd>${s}</kbd>`;const keys=arr=>`<span class='keys'>${arr.map(key).join('')}</span>`;
 const h=(controls,label,cls='')=>`<span class='hint ${cls}'>${controls}${label}</span>`;
 let contents='';
 if(mode==='snake'){
  const action=game==='running'?'Пауза':game==='paused'?'Далее':game==='over'||game==='won'?'Заново':'Старт';
  contents=h(keys(['←','↑','↓','→']),'Ход','desktop')+h(key('Пробел'),action,'desktop')+h(keys(['2','4','6','8']),'Ход','mobile')+h(key('5'),action,'mobile');
 }else if(mode==='sms')contents=h(key('*'),'Язык')+h(key('#'),'Регистр')+h(key('C'),'Удалить');
 else contents=h(key('Пробел'),playing?'Пауза':'Играть','desktop')+h(key('5'),playing?'Пауза':'Играть','mobile')+h(key('C'),'Стоп');
 $('#hints').innerHTML=contents;
}
function switchMode(next){
 if(next===mode){if(mode==='sms')focusSms();else if(mode==='snake')toggleGame();else toggleMusic();return;}
 if(game==='running')game='paused';if(playing)stopMusic();input.blur();mode=next;lastDigit='';
 $$('.mode').forEach(b=>{const on=b.dataset.mode===mode;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));});
 if(mode==='sms'){announce('Напишите SMS. Звёздочка меняет язык, решётка — регистр.');focusSms();}
 else if(mode==='music')announce('Рингтон Nokia Tune. Нажмите Играть');else announce('Змейка. Нажмите Старт');
 updateHints();render();
}
$$('.mode').forEach(b=>b.addEventListener('click',()=>{if(sound)audio();switchMode(b.dataset.mode);}));
function flash(key){const el=$(`.phone-key[data-key='${key}']`);if(el){el.classList.add('pressed');setTimeout(()=>el.classList.remove('pressed'),105);}}
function press(key){
 flash(key);if(sound)audio();
 if(mode==='sms'){if(key==='ok')sendSms();else{editSms(key);tone(720+Number(key||0)*20||720,.035,.018);}return;}
 if(mode==='music'){if(key==='clear')stopMusic();else if(['ok','5'].includes(key))toggleMusic();else if(['up','down','4','6'].includes(key)){musicTime=(musicTime+total+(['up','6'].includes(key)?beat*2:-beat*2))%total;musicStart=performance.now()-musicTime;note=-1;silence();render();}return;}
 const dirs={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1],up:[0,-1],down:[0,1]};
 if(dirs[key])turn(...dirs[key]);else if(key==='ok'||key==='5')toggleGame();else if(key==='clear'){resetSnake();updateHints();render();announce('Новая игра');}
}
$$('.phone-key').forEach(el=>{
 el.addEventListener('pointerdown',e=>{e.preventDefault();el.classList.add('pressed');});
 el.addEventListener('pointerleave',()=>el.classList.remove('pressed'));
 el.addEventListener('pointercancel',()=>el.classList.remove('pressed'));
 el.addEventListener('click',()=>press(el.dataset.key));
 el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();press(el.dataset.key);}});
});
let touchStart=null;
$('#screen').addEventListener('pointerdown',e=>{touchStart=[e.clientX,e.clientY];$('#screen').setPointerCapture(e.pointerId);});
$('#screen').addEventListener('pointerup',e=>{
 if(!touchStart)return;const dx=e.clientX-touchStart[0],dy=e.clientY-touchStart[1];touchStart=null;
 if(mode==='snake'&&Math.max(Math.abs(dx),Math.abs(dy))>12){press(Math.abs(dx)>Math.abs(dy)?dx>0?'6':'4':dy>0?'8':'2');return;}
 const r=$('#screen').getBoundingClientRect();if(mode==='sms'&&(e.clientY-r.top)/r.height<.8)focusSms();else press('ok');
});
$('#screen').addEventListener('pointercancel',()=>touchStart=null);
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(mode==='sms'){
  if(e.key==='Escape'){e.preventDefault();input.blur();switchMode('snake');return;}
  if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendSms();return;}
  if(e.target!==input&&e.key.length===1){e.preventDefault();focusSms();if(input.value.length<160){input.setRangeText(e.key,input.selectionStart,input.selectionEnd,'end');syncText();}}
  if(e.target!==input&&e.key==='Backspace'){e.preventDefault();press('clear');}return;
 }
 if(e.key==='Enter'&&e.target.closest('button'))return;
 const key=({ArrowUp:'2',ArrowLeft:'4',ArrowRight:'6',ArrowDown:'8',' ':'5',Enter:'ok',Escape:'clear',Backspace:'clear',c:'clear',C:'clear','с':'clear','С':'clear'})[e.key]||e.key;
 if(['2','4','6','8','5','clear','ok'].includes(key)){e.preventDefault();if(!e.repeat||!['5','ok','clear'].includes(key))press(key);}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(game==='running')toggleGame();if(playing)toggleMusic();}});
let lastBlink=0,lastMusicDraw=0;
function frame(now){
 if(mode==='snake'&&game==='running'&&now>=nextStep){stepSnake();nextStep=now+Math.max(95,240-score*6);render();}
 if(mode==='music'&&playing){tickMusic(now);if(now-lastMusicDraw>40){render();lastMusicDraw=now;}}
 if(mode==='sms'&&!sent&&now-lastBlink>480){caretOn=!caretOn;lastBlink=now;render();}
 requestAnimationFrame(frame);
}
announce('Змейка. Нажмите Старт или пробел');updateHints();render();requestAnimationFrame(frame);
