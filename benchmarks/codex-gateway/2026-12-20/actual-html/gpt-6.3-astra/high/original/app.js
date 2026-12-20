const $=s=>document.querySelector(s);
const $$=s=>[...document.querySelectorAll(s)];
const canvas=$('#lcd'),ctx=canvas.getContext('2d'),display=$('#display');
const ink='#26391f';
const keyGroup=(key,label,contents,transform='')=>`<g transform='${transform}' data-key='${key}' role='button' tabindex='0' aria-label='${label}'>${contents}</g>`;
const cap=(id,inside='',fill='key')=>`<use href='#${id}' transform='translate(0 3)' stroke='#0b1421' stroke-width='6' fill='#0b1421'/><use href='#${id}' stroke='#607187' stroke-width='1.5' fill='#596575'/><g class='cap'><use href='#${id}' transform='translate(0 -2)' fill='url(#${fill})' stroke='url(#rim)' stroke-width='2'/>${inside}</g>`;
$('#speaker').innerHTML=Array.from({length:7},(_,i)=>{const x=180+(i-3)*13,y=52+Math.abs(i-3)*1.5;return `<ellipse cx='${x}' cy='${y+1}' rx='4.4' ry='5.9' fill='#697a91'/><ellipse cx='${x}' cy='${y}' rx='4.4' ry='5.8' fill='url(#hole)'/><ellipse cx='${x}' cy='${y-1}' rx='2.8' ry='4.2' fill='#070f1c'/>`}).join('');
$('#navkeys').innerHTML=keyGroup('ok','Выбор',cap('navshape',`<path d='M147 360Q180 366 213 360' fill='none' stroke='#eff6fa' stroke-width='10' stroke-linecap='round'/><path d='M147 359Q180 365 213 359' fill='none' stroke='#14519d' stroke-width='8' stroke-linecap='round'/><path d='M148 357Q180 363 212 357' fill='none' stroke='#4687cb' stroke-width='2' stroke-linecap='round'/>`,'navi'))+keyGroup('back','Назад или удалить',cap('wing',`<text x='74' y='413' text-anchor='middle' font-size='27' transform='rotate(36 74 405)'>C</text>`))+`<g transform='translate(360 0) scale(-1 1)'>${cap('wing',`<path d='M80 383L62 414' stroke='#8a939e' stroke-width='1.3'/><path d='M82 385L64 416' stroke='#eff1f1' stroke-width='1.2'/><path fill='#1e3046' d='M46 392l10-15 10 15zM86 411h21l-10 15z'/>`)}</g>`+keyGroup('up','Вверх',`<path class='cap' fill='transparent' d='M285 355h53v48l-41 10-19-28z'/>`)+keyGroup('down','Вниз',`<path class='cap' fill='transparent' d='M280 385l22 30-28 39h-46v-39z'/>`);
const numbers=['1','2','3','4','5','6','7','8','9','*','0','#'];
const legends=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','',''];
$('#numberkeys').innerHTML=numbers.map((n,i)=>{
 const col=i%3,row=Math.floor(i/3),x=[78,180,282][col],y=505+row*68-(col===1?0:15),angle=col===1?0:(col===0?1:-1)*(13-row*1.6);
 let label=`<text x='-25' y='8' font-size='27'>${n}</text><text x='-6' y='7' font-size='14.5' letter-spacing='-.3'>${legends[i]}</text>`;
 if(i===0)label=`<text x='-24' y='8' font-size='27'>1</text><g stroke='#152236' stroke-width='2' fill='none'><circle cx='2' cy='0' r='4.5'/><circle cx='17' cy='0' r='4.5'/><path d='M2 4.5h15'/></g>`;
 if(i===9)label=`<text x='-20' y='14' font-size='35'>*</text><text x='2' y='6' font-size='21'>+</text>`;
 if(i===10)label=`<text x='-19' y='8' font-size='27'>0</text><path d='M4 1v5h17V1' stroke='#172437' fill='none' stroke-width='2.3'/>`;
 if(i===11)label=`<text x='-20' y='8' font-size='27'>#</text><path d='M5 1l8-9 8 9h-5v6h-6V1z' fill='#172437'/>`;
 let shape=col===1?'midkey':'sidekey';
 let surface=cap(shape,col===2?'':label);
 if(col===2)surface=`<g transform='scale(-1 1)'>${surface}</g><g class='cap'>${label}</g>`;
 return keyGroup(n,n+' '+legends[i],surface,`translate(${x} ${y}) rotate(${angle})`);
}).join('');
const font={
 ' ':'0000000000','0':'3e5149453e','1':'00427f4000','2':'4261514946','3':'2141454b31','4':'1814127f10','5':'2745454539','6':'3c4a494930','7':'0171090503','8':'3649494936','9':'064949291e',
 A:'7e1111117e',B:'7f49494936',C:'3e41414122',D:'7f4141221c',E:'7f49494941',F:'7f09090901',G:'3e4149497a',H:'7f0808087f',I:'00417f4100',J:'2040413f01',K:'7f08142241',L:'7f40404040',M:'7f020c027f',N:'7f0408107f',O:'3e4141413e',P:'7f09090906',Q:'3e4151215e',R:'7f09192946',S:'4649494931',T:'01017f0101',U:'3f4040403f',V:'1f2040201f',W:'3f4038403f',X:'6314081463',Y:'0708700807',Z:'6151494543',
 a:'2054545478',b:'7f48444438',c:'3844444420',d:'384444487f',e:'3854545418',f:'087e090102',g:'0c5252523e',h:'7f08040478',i:'00447d4000',j:'2040443d00',k:'7f10284400',l:'00417f4000',m:'7c04180478',n:'7c08040478',o:'3844444438',p:'7c14141408',q:'081414187c',r:'7c08040408',s:'4854545420',t:'043f444020',u:'3c4040207c',v:'1c2040201c',w:'3c4030403c',x:'4428102844',y:'0c5050503c',z:'4464544c44',
 'Б':'7f49494931','Г':'7f01010101','Д':'605e414f70','Ё':'7d55555545','Ж':'77087f0877','З':'2241494936','И':'7f2010087f','Й':'7e2111097e','Л':'403e01017f','П':'7f0101017f','У':'470848281f','Ф':'1c227f221c','Ц':'3f20203f60','Ч':'070808087f','Ш':'7f407f407f','Щ':'3f203f207f','Ъ':'017f484830','Ы':'7f4830007f','Ь':'7f48484830','Э':'224149493e','Ю':'7f083e413e','Я':'461909097f',
 'б':'3c4a494931','в':'7c54545428','г':'7c04040404','д':'605c444c70','ё':'3855545518','ж':'6c107c106c','з':'2844545428','и':'7c2010087c','й':'7c2110097c','к':'7c10284400','л':'403c04047c','м':'7c0810087c','н':'7c1010107c','п':'7c0404047c','т':'04047c0404','ф':'18247f2418','ц':'3c20203c60','ч':'0c1010107c','ш':'7c407c407c','щ':'3c203c207c','ъ':'047c505020','ы':'7c5020007c','ь':'7c50505020','э':'2844545438','ю':'7c10384438','я':'485434147c',
 '.':'0060600000',',':'0040200000',':':'0036360000',';':'0056360000','!':'00005f0000','?':'0201510906','-':'0808080808','+':'08083e0808','/':'2010080402','*':'14083e0814','#':'147f147f14','(':'001c224100',')':'0041221c00','<':'0814224100','>':'0041221408','=':'1414141414','_':'4040404040','@':'3e415d550e','%':'2313086462','№':'7f087f0507','"':'0007000700',"'":'0000030000'
};
Object.entries({'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X','а':'a','е':'e','о':'o','р':'p','с':'c','у':'y','х':'x'}).forEach(([a,b])=>font[a]=font[b]);
function rect(x,y,w=1,h=1,color=ink){ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
function erase(x,y,w,h){ctx.clearRect(Math.round(x),Math.round(y),w,h)}
function txt(str,x,y,scale=1,inverse=false){
 [...String(str)].forEach((ch,i)=>{const data=font[ch]||font['?'];for(let j=0;j<5;j++){let col=parseInt(data.slice(j*2,j*2+2),16);for(let k=0;k<7;k++)if(col&(1<<k)){const xx=x+(i*6+j)*scale,yy=y+k*scale;if(inverse)erase(xx,yy,scale,scale);else rect(xx,yy,scale,scale)}}});
}
function center(str,y,size=1,inv=false){txt(str,Math.floor((126-(str.length*6-1)*size)/2),y,size,inv)}
function sprite(rows,x,y,s=1){rows.forEach((line,j)=>[...line].forEach((v,i)=>{if(v==='1')rect(x+i*s,y+j*s,s,s)}))}
function line(x1,y1,x2,y2){let n=Math.max(Math.abs(x2-x1),Math.abs(y2-y1));for(let i=0;i<=n;i++)rect(x1+(x2-x1)*i/n,y1+(y2-y1)*i/n)}
function footer(label){const w=label.length*6+8;rect(4,69,Math.max(1,(118-w)>>1),1);rect(63+Math.ceil(w/2),69,Math.max(1,(118-w)>>1),1);center(label,66)}
function heading(s){center(s,3);rect(3,12,120)}
function statusIcons(){sprite(['10001','10001','01110','00100','00100','00100','00100','00100'],4,4);for(let i=0;i<4;i++)rect(11+i*3,11-i*2,2,i*2+1);rect(105,4,15,8);erase(106,5,13,6);rect(120,6,2,4);for(let i=0;i<4;i++)rect(107+i*3,6,2,4)}
function landscape(){
 const peaks=[[0,48],[9,42],[15,45],[28,35],[38,44],[45,39],[53,48],[61,44],[69,47],[82,34],[89,42],[95,38],[108,47],[116,42],[125,48]];
 for(let i=1;i<peaks.length;i++){const [x,y]=peaks[i-1],[a,b]=peaks[i];for(let j=x;j<a;j++){let yy=Math.round(y+(b-y)*(j-x)/(a-x));rect(j,yy,1,55-yy);if(j%3===0&&yy<48)erase(j,yy+3,1,2)}}
 for(let j=0;j<126;j++){const h=51+Math.round(2*Math.sin(j*.1));erase(j,h,1,7);rect(j,59-Math.round(Math.abs(j-63)*.08),1,3+Math.round(Math.abs(j-63)*.08))}
 [[3,39,4],[12,44,3],[20,48,2],[102,46,3],[112,39,4],[122,44,3],[91,50,2]].forEach(([x,y,s])=>{for(let k=0;k<3;k++)for(let j=0;j<=s+1;j++)rect(x-j,y+k*s+j,2*j+1,1);rect(x-1,y+3*s,3,7)});
 rect(37,54,10);rect(52,56,17);rect(76,53,8);rect(29,57,6);rect(85,55,5);
 sprite(['1000001','0110110','0001000'],48,36);sprite(['10001','01110','00100'],59,33);
 sprite(['0011100','0111110','1111111','1111111','1111111','0111110','0011100'],99,28);
}
function home(){statusIcons();const now=new Date(),time=[now.getHours(),now.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');center(time,8,3);landscape();footer('Меню')}
let screen='home',menuIndex=0,enabled=true,audioCtx=null,voice=null;
const modes=['snake','sms','tone'],titles=['Змейка','Сообщения','Рингтоны'];
const guide=$('#guide'),typing=$('#typing');
function audioReady(){if(!enabled)return;try{if(!audioCtx)audioCtx=new (window.AudioContext||window.webkitAudioContext)();if(audioCtx.state==='suspended')audioCtx.resume()}catch(e){}}
function beep(freq=880,duration=.045,volume=.07,type='square'){
 if(!enabled)return;audioReady();if(!audioCtx)return;
 const t=audioCtx.currentTime,osc=audioCtx.createOscillator(),gain=audioCtx.createGain();osc.type=type;osc.frequency.value=freq;gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(volume,t+.005);gain.gain.setValueAtTime(volume,t+duration*.75);gain.gain.exponentialRampToValueAtTime(.0001,t+duration);osc.connect(gain);gain.connect(audioCtx.destination);osc.start(t);osc.stop(t+duration+.01);return osc;
}
function stopVoice(){if(voice){try{voice.stop()}catch(e){}voice=null}}
$('#sound').onclick=()=>{enabled=!enabled;$('#sound').setAttribute('aria-pressed',String(enabled));$('#sound span').textContent=enabled?'Звук вкл.':'Звук выкл.';if(enabled){audioReady();beep()}else stopVoice()};
function showHelp(){if(screen==='snake'&&game.state==='run'){game.state='pause';draw()}if(screen==='tone'&&playing)toggleTone();guide.showModal()}
$('#help').onclick=showHelp;
$$('#guide button').forEach(b=>b.onclick=()=>guide.close());
guide.onclick=e=>{if(e.target===guide){const r=guide.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close()}};
$('#hint').onclick=()=>{if(screen==='sms'||screen==='recipient'){typing.inputMode=screen==='sms'?'text':'tel';typing.focus({preventScroll:true})}else showHelp()};
function updateUI(){
 const active=['recipient','sent'].includes(screen)?'sms':screen;
 $$('.launcher').forEach(b=>{b.classList.toggle('active',b.dataset.app===active);b.setAttribute('aria-pressed',String(b.dataset.app===active))});
 $('#hint span').textContent=({snake:'Стрелки — ход, пробел — пауза',sms:'Ввести текст с клавиатуры',recipient:'Ввести номер с клавиатуры',tone:'Стрелки — мелодия, пробел — пауза'})[screen]||'Управление с клавиатуры';
 const desc=({home:'Главный экран. Меню',menu:'Меню',snake:'Змейка',sms:'Написать SMS',recipient:'Номер получателя',sent:'SMS отправлено',tone:'Рингтоны',off:'Телефон выключен'})[screen];
 $('#status').textContent=desc;display.setAttribute('aria-label',desc);display.classList.toggle('off',screen==='off');
}
function go(next){
 if(screen==='tone'){playing=false;stopVoice()}
 if(screen==='sms')commit();
 typing.blur();screen=next;
 if(modes.includes(next))menuIndex=modes.indexOf(next);
 if(next==='snake')resetGame();
 if(next==='tone'){noteIndex=0;playing=true;playNote()}
 updateUI();draw();
}
$$('.launcher').forEach(b=>b.onclick=()=>{audioReady();if(screen===b.dataset.app){if(screen==='snake')gameToggle();else if(screen==='tone')toggleTone();else typing.focus({preventScroll:true});draw();return}if(b.dataset.app!=='tone')beep();go(b.dataset.app)});
function menu(){heading('Меню');titles.forEach((s,i)=>{const y=16+i*15;if(i===menuIndex)rect(3,y-2,120,13);txt(String(i+1),8,y+1,1,i===menuIndex);txt(s,23,y+1,1,i===menuIndex)});footer('Выбрать')}
let game={},best=0;
try{best=Number(localStorage.getItem('3310best'))||0}catch(e){}
function resetGame(){game={body:[[10,5],[9,5],[8,5],[7,5],[6,5]],dir:[1,0],queue:[],food:[18,5],score:0,state:'ready',next:0}}
function gameToggle(){if(game.state==='over'||game.state==='won')resetGame();if(game.state==='run')game.state='pause';else{game.state='run';game.next=performance.now()+240}}
const directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0],'2':[0,-1],'8':[0,1],'4':[-1,0],'6':[1,0]};
function steer(key){const dir=directions[key];if(!dir)return;if(game.state==='ready')gameToggle();if(game.state!=='run')return;const last=game.queue.at(-1)||game.dir;if(last[0]*dir[0]+last[1]*dir[1]===0&&game.queue.length<2)game.queue.push(dir)}
function stepGame(now){
 const g=game;if(g.state!=='run'||now<g.next)return;g.next=now+Math.max(95,240-g.score*5);if(g.queue.length)g.dir=g.queue.shift();
 const x=g.body[0][0]+g.dir[0],y=g.body[0][1]+g.dir[1],eat=x===g.food[0]&&y===g.food[1];
 if(x<0||x>=25||y<0||y>=10||g.body.slice(0,eat?g.body.length:-1).some(p=>p[0]===x&&p[1]===y)){g.state='over';beep(175,.28,.09);return}
 g.body.unshift([x,y]);if(!eat){g.body.pop();return}
 g.score++;beep(1245,.08);if(g.score>best){best=g.score;try{localStorage.setItem('3310best',best)}catch(e){}}
 const free=[];for(let j=0;j<10;j++)for(let i=0;i<25;i++)if(!g.body.some(p=>p[0]===i&&p[1]===j))free.push([i,j]);
 if(!free.length){g.state='won';return}g.food=free[Math.floor(Math.random()*free.length)];
}
function snake(){const g=game;txt('Счёт:'+g.score,2,1);txt('Рек:'+best,78,1);rect(0,10,126);rect(0,61,126);rect(0,10,1,52);rect(125,10,1,52);
 g.body.forEach(([x,y],i)=>{const xx=x*5+1,yy=y*5+11;rect(xx,yy,4,4);if(i===0){const [dx,dy]=g.dir;if(dx){erase(xx+(dx>0?2:1),yy,1,1);erase(xx+(dx>0?2:1),yy+3,1,1)}else{erase(xx,yy+(dy>0?2:1),1,1);erase(xx+3,yy+(dy>0?2:1),1,1)}}else erase(xx+1,yy+1,2,2)});
 sprite(['00100','01110','11111','11111','01110'],g.food[0]*5+1,g.food[1]*5+11);
 const banner=({over:'Игра окончена',won:'Победа!',pause:'Пауза'})[g.state];
 if(banner){const w=banner.length*6+14;rect((126-w)/2,25,w,22);erase((126-w)/2+1,26,w-2,20);center(banner,32)}
 if(g.state==='ready')center('2  4  6  8',17);
 footer(({ready:'Старт',run:'Пауза',pause:'Продолжить',over:'Ещё раз',won:'Ещё раз'})[g.state]);
}
let message='',recipient='',inputMode=0,pending=null,warning='',warnUntil=0;
const maps=[[' 0','.,?!1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'],[' 0','.,?!1','abc2','def3','ghi4','jkl5','mno6','pqrs7','tuv8','wxyz9']];
function commit(){pending=null}
function warn(s){warning=s;warnUntil=performance.now()+1400}
function addText(value){commit();for(const ch of value){if(message.length>=160){warn('Лимит 160');break}if(font[ch])message+=ch;else if(ch==='\n')message+=' '}}
function multiTap(k){
 if(k==='#'){commit();inputMode=(inputMode+1)%3;return}
 if(inputMode===2&&k!=='*'){addText(k);return}
 const chars=k==='*'?'.,!?:;()-+*/@':maps[inputMode][Number(k)];if(!chars)return;
 const now=performance.now();let index=0;
 if(pending&&pending.key===k&&now<pending.until){index=(pending.index+1)%chars.length;message=message.slice(0,-1)}
 if(message.length>=160){warn('Лимит 160');return}
 let ch=chars[index];if(!message.length||/[.!?] $/.test(message))ch=ch.toUpperCase();message+=ch;pending={key:k,index,until:now+850};
}
function sms(){
 txt(['Абв','Abc','123'][inputMode],3,2);const count=String(160-message.length);txt(count,122-count.length*6,2);sprite(['111111111','110000011','101000101','100101001','100000001','111111111'],57,2);rect(3,12,120);
 const offset=Math.max(0,Math.floor(message.length/20)-4)*20;
 const visible=message.slice(offset);for(let j=0;j<5;j++)txt(visible.slice(j*20,j*20+20),3,16+j*9);
 if(pending&&performance.now()>pending.until)commit();
 if(pending){let p=visible.length-1;rect(3+(p%20)*6,23+Math.floor(p/20)*9,5)}else if(Math.floor(performance.now()/480)%2===0)rect(3+(visible.length%20)*6,15+Math.floor(visible.length/20)*9,1,9);
 footer(performance.now()<warnUntil?warning:'Далее');
}
function recipientScreen(){heading('Получатель');txt('Номер:',4,19);txt(recipient,4,33);if(Math.floor(performance.now()/480)%2===0)rect(4+recipient.length*6,32,1,9);center('SMS: '+message.length+' симв.',50);footer(performance.now()<warnUntil?warning:'Отправить')}
function sent(){heading('Сообщения');sprite(['00000000001','00000000011','00000000110','00000001100','10000011000','11000110000','01101100000','00111000000','00010000000'],52,18,2);center('SMS отправлено',43);center('Демо-режим',54);footer('ОК')}
const melodies=[
 {name:'Nokia Tune',tempo:143,notes:[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,5],[0,3]]},
 {name:'Каскад',tempo:125,notes:[[72,1],[76,1],[79,1],[84,2],[79,1],[76,1],[74,2],[77,1],[81,1],[84,2],[81,1],[77,1],[72,4],[0,3]]},
 {name:'Пульс',tempo:155,notes:[[69,1],[0,1],[69,1],[76,1],[73,2],[69,1],[0,1],[71,1],[78,1],[74,2],[71,1],[76,1],[73,1],[69,3],[0,2]]}
];
let melody=0,noteIndex=0,playing=false,noteStart=0,noteEnd=0;
function playNote(){const song=melodies[melody],[pitch,beats]=song.notes[noteIndex];noteStart=performance.now();noteEnd=noteStart+beats*song.tempo;stopVoice();if(pitch)voice=beep(440*2**((pitch-69)/12),beats*song.tempo*.00088,.068)}
function toggleTone(){playing=!playing;if(playing)playNote();else stopVoice()}
function changeTune(dir){melody=(melody+dir+melodies.length)%melodies.length;noteIndex=0;playing=true;playNote()}
function tone(now){
 const song=melodies[melody];if(playing&&now>=noteEnd){noteIndex=(noteIndex+1)%song.notes.length;playNote()}
 center(song.name,3);txt('<',3,3);txt('>',118,3);rect(3,13,120);
 const pitch=song.notes[noteIndex][0],phase=Math.max(0,Math.min(1,(now-noteStart)/(noteEnd-noteStart)));
 for(let i=0;i<19;i++){const dist=Math.abs(i-(pitch-60)*.75);let level=playing&&pitch?1+Math.floor((3+4*Math.max(0,1-dist/8)+2*Math.sin(i*1.7+noteIndex*2)+1.2*Math.sin(i*.6+now/130))*(1-phase*.65)):1;level=Math.max(1,Math.min(9,level));for(let j=0;j<level;j++)rect(7+i*6,46-j*3,4,2)}
 rect(5,53,116,4);erase(6,54,114,2);rect(6,54,Math.floor(114*(noteIndex+(playing?phase:0))/song.notes.length),2);
 footer(playing?'Пауза':'Играть');
}
function draw(now=performance.now()){erase(0,0,126,76);switch(screen){case 'home':home();break;case 'menu':menu();break;case 'snake':snake();break;case 'sms':sms();break;case 'recipient':recipientScreen();break;case 'sent':sent();break;case 'tone':tone(now);break}}
function back(){
 switch(screen){
 case 'home':return;
 case 'menu':go('home');break;
 case 'sms':if(message){commit();message=message.slice(0,-1)}else go('menu');break;
 case 'recipient':if(recipient)recipient=recipient.slice(0,-1);else go('sms');break;
 case 'sent':go('home');break;
 default:go('menu');
 }
}
function press(k){
 if(guide.open)return;audioReady();
 if(k==='power'){go(screen==='off'?'home':'off');beep(600,.08);return}
 if(screen==='off'){if(k==='ok')go('home');return}
 if(screen!=='tone'&&screen!=='snake')beep(numbers.includes(k)?750+numbers.indexOf(k)*31:880,.033,.035);
 if(k==='back'){back();draw();return}
 if(k==='escape'){if(screen==='recipient')go('sms');else if(screen==='menu'||screen==='sent')go('home');else if(screen!=='home')go('menu');return}
 switch(screen){
 case 'home':if(k==='ok'||k==='down'||k==='up'){menuIndex=k==='up'?2:0;go('menu')}else if(numbers.includes(k)){recipient=k;message='';go('sms');multiTap(k);recipient=''}break;
 case 'menu':if(k==='up'||k==='left')menuIndex=(menuIndex+2)%3;else if(k==='down'||k==='right')menuIndex=(menuIndex+1)%3;else if(k==='ok')go(modes[menuIndex]);else if(['1','2','3'].includes(k))go(modes[Number(k)-1]);break;
 case 'snake':if(k==='ok'||k==='5')gameToggle();else steer(k);break;
 case 'sms':if(k==='ok'){commit();if(message.trim()){warnUntil=0;go('recipient')}else warn('Нет текста')}else if(numbers.includes(k))multiTap(k);break;
 case 'recipient':if(k==='ok'){if(recipient.replace(/\D/g,'').length<3)warn('Введите номер');else{message='';recipient='';go('sent');beep(1050,.16)}}else if(/^\d$/.test(k)&&recipient.length<18)recipient+=k;else if((k==='*'||k==='+')&&!recipient)recipient='+';break;
 case 'sent':if(k==='ok')go('home');break;
 case 'tone':if(k==='ok'||k==='5')toggleTone();else if(['up','left','4','2'].includes(k))changeTune(-1);else if(['down','right','6','8'].includes(k))changeTune(1);break;
 }
 draw();
}
let holdTimer,held=false;
$$('[data-key]').forEach(el=>{
 const key=el.dataset.key;
 el.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();audioReady();el.classList.add('pressed');el.setPointerCapture(e.pointerId);held=false;if(key==='back')holdTimer=setTimeout(()=>{held=true;go('home')},650)});
 el.addEventListener('pointerup',e=>{clearTimeout(holdTimer);el.classList.remove('pressed');if(!held&&e.button===0)press(key);held=false});
 el.addEventListener('pointercancel',()=>{clearTimeout(holdTimer);el.classList.remove('pressed');held=false});
 el.addEventListener('click',e=>{if(e.detail===0)press(key)});
});
let touchStart=null;
display.addEventListener('pointerdown',e=>{e.preventDefault();touchStart=[e.clientX,e.clientY];display.setPointerCapture(e.pointerId)});
display.addEventListener('pointerup',e=>{if(!touchStart)return;const dx=e.clientX-touchStart[0],dy=e.clientY-touchStart[1];touchStart=null;if(Math.max(Math.abs(dx),Math.abs(dy))>12){press(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));return}if(screen==='sms'||screen==='recipient'){typing.inputMode=screen==='sms'?'text':'tel';typing.focus({preventScroll:true})}else if(screen==='menu'){const r=display.getBoundingClientRect(),yy=(e.clientY-r.top)*76/r.height;if(yy>=14&&yy<=59)menuIndex=Math.min(2,Math.floor((yy-14)/15));press('ok')}else press('ok')});
display.addEventListener('pointercancel',()=>touchStart=null);
typing.addEventListener('input',()=>{if(screen==='sms')addText(typing.value);if(screen==='recipient')recipient=(recipient+typing.value.replace(/[^0-9+]/g,'')).slice(0,18);typing.value='';draw()});
typing.addEventListener('beforeinput',e=>{if(e.inputType==='deleteContentBackward'){e.preventDefault();press('back')}});
window.addEventListener('keydown',e=>{
 if(guide.open||e.metaKey||e.ctrlKey||e.altKey||e.isComposing)return;
 const key=e.key;
 if((key==='Enter'||key===' ')&&e.target.closest?.('[data-key]')){e.preventDefault();if(!e.repeat)press(e.target.closest('[data-key]').dataset.key);return}
 if((key==='Enter'||key===' ')&&e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&screen==='home')return;
 if(e.target===typing&&key.length===1)return;
 if(screen==='sms'&&key.length===1&&font[key]){e.preventDefault();addText(key);draw();return}
 let k=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'ok',Escape:'escape',Backspace:'back',' ':'ok'})[key];
 if(!k&&(numbers.includes(key)||key==='+'))k=key;
 if(!k&&screen==='snake')k=({w:'up',s:'down',a:'left',d:'right','ц':'up','ы':'down','ф':'left','в':'right'})[key.toLowerCase()];
 if(!k)return;e.preventDefault();if(e.repeat&&['ok','escape'].includes(k))return;
 const el=$$('[data-key]').find(el=>el.dataset.key===k);if(el){el.classList.add('pressed');setTimeout(()=>el.classList.remove('pressed'),100)}press(k);
});
window.addEventListener('paste',e=>{if(screen==='sms'&&e.target!==typing){e.preventDefault();addText(e.clipboardData.getData('text'));draw()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(screen==='snake'&&game.state==='run')game.state='pause';if(screen==='tone'&&playing)toggleTone();draw()}});
let lastDraw=0;
function frame(now){if(now-lastDraw>(screen==='tone'||screen==='snake'?33:180)){if(screen==='snake')stepGame(now);draw(now);lastDraw=now}requestAnimationFrame(frame)}
updateUI();draw();requestAnimationFrame(frame);
