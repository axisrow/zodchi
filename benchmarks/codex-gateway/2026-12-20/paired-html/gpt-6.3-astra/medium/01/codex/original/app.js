const $=s=>document.querySelector(s),phone=$('#phone')
const gradients={
body:['#060914','#455169','#747f96','#33405a','#25324d','#202b46','#1a263e','#101829','#040609'],
face:['#65718a','#3e4c69','#2d3955','#202e4a','#202b44'],
metal:['#757e89','#f0f3f6','#b1b8c2','#f4f4f4','#949ca7'],
rim:['#fff','#828b96','#535966','#dce2e6'],
key:['#fff','#e4e6eb','#c1c6ce','#a0a6b0'],
blue:['#111826','#26334b','#131e35','#080f20']}
const grad=Object.entries(gradients).map(([id,a])=>`<linearGradient id="${id}" x2="${['body','metal'].includes(id)?1:0}" y2="${['body','metal'].includes(id)?0:1}">${a.map((c,i)=>`<stop offset="${i/(a.length-1)}" stop-color="${c}"/>`).join('')}</linearGradient>`).join('')
const path=(d,f,s='none',w=1)=>`<path d="${d}" fill="${gradients[f]?'url(#'+f+')':f}" stroke="${s}" stroke-width="${w}"/>`
const letters=['.,?!','абвг','дежз','ийкл','мноп','рсту','фхцч','шщъы','ьэюя']
const latin=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz']
function key(k,x,y,d,label,angle=0){
return `<g transform="translate(${x} ${y}) rotate(${angle})"><g class="key" role="button" aria-label="${k}" tabindex="0" data-k="${k}"><g transform="translate(0 3)">${path(d,'#646975','#091020',5)}</g>${path(d,'key','#fbfbfb',1.2)}${label}</g></g>`}
let keys=key('OK',165,365,'M-49 -7 Q-47 -20 -32 -17 Q0 -11 32 -17 Q47 -20 49 -7 Q53 13 32 17 Q0 25 -32 17 Q-53 13 -49 -7Z',path('M-25 -1 Q0 5 25 -1','none','#245ba2',5))
+key('C',72,388,'M-33 -6 Q-37 -29 -12 -21 L23 -10 Q40 -4 28 11 Q15 27 -9 19 Q-32 12 -33 -6Z','<text y="7" font-size="23">C</text>',11)
+key('↑',261,374,'M-28 4 Q-34 -8 -17 -14 L13 -25 Q36 -31 31 -10 L28 1 Q26 6 16 9 L-14 17 Q-24 19 -28 4Z',path('M-8 2 L2 -9 L12 -4 L3 -5Z','#202941'))
+key('↓',252,409,'M-28 -4 Q-30 -10 -18 -13 L27 -24 Q39 -25 32 -11 Q24 9 -4 15 Q-23 19 -28 -4Z',path('M-7 -4 L2 2 L12 -9 L2 -2Z','#202941'))
;[...'123456789*0#'].forEach((k,i)=>{
const col=i%3-1,row=Math.floor(i/3),sub=latin[i]||['*','0'].includes(k)&&(k==='*'?'+':'␣')||''
keys+=key(k,165+col*(89-row*1.6),461+row*56-9*Math.abs(col),'M-37 -5 Q-35 -19 -19 -19 Q0 -18 19 -19 Q35 -19 37 -5 Q41 14 20 18 Q0 22 -20 18 Q-41 14 -37 -5Z',`<text font-size="25" x="${sub?-16:0}" y="${k==='*'?14:8}">${k}</text><text x="12" font-size="13" y="6">${sub}</text>`,col*-11)
})
phone.innerHTML=`<svg viewBox="0 0 330 700" xmlns="http://www.w3.org/2000/svg" text-anchor="middle" font-family="Arial" font-weight="bold" fill="#192239"><defs>${grad}</defs>
${path('M165 2 Q277 2 300 32 Q330 62 327 204 L311 559 Q309 658 274 680 Q248 698 165 698 Q82 698 56 680 Q21 658 19 559 L3 204 Q0 62 30 32 Q53 2 165 2Z','body','#060912',3)}
${path('M165 6 Q278 6 298 38 Q323 76 317 189 L298 564 Q293 666 257 677 Q165 699 73 677 Q37 666 32 564 L13 189 Q7 76 32 38 Q52 6 165 6Z','face','#ffffff36',2)}
${path('M165 59 C278 59 310 81 309 140 L302 282 Q300 332 225 351 Q220 395 165 395 Q110 395 105 351 Q30 332 28 282 L21 140 C20 81 52 59 165 59Z','metal','#101829',3)}
${path('M165 68 Q291 68 294 125 L288 277 Q286 322 165 334 Q44 322 42 277 L36 125 Q39 68 165 68Z','blue','#838994',2)}
<rect x="49" y="127" width="232" height="159" rx="8" fill="#101620" stroke="#525d6b" stroke-width="2"/>
<text x="165" y="110" fill="#f3f5f7" font-size="25" font-weight="1000" letter-spacing="1" transform="translate(-49.5 0) scale(1.3 1)">NOKIA</text>
${[28,38,48].map((y,i)=>`<rect x="${137+i*4}" y="${y}" width="${56-i*8}" height="5" rx="3" fill="#080e1a" stroke="#ffffff36"/>`).join('')}
${keys}<ellipse cx="165" cy="671" rx="5" ry="3" fill="#050812"/></svg><canvas width="112" height="75" aria-label="Экран телефона"></canvas>`
const titles=['Змейка','Написать SMS','Рингтон']
const icons=['M2 14h10v-4H5V3h9v3h-3V5H7v3h7v8H2zM1 8h2v3H1z','M1 3h14v11H1zM2 5v8h12V5L8 10zM3 4l5 4 5-4z','M6 3l9-2v11h-1v1h-4v-3h1V9h2V5L8 6v8H7v1H3v-3h1v-1h2z']
$('nav').innerHTML=titles.map((t,i)=>`<button onclick="openMode(${i})"><svg viewBox="0 0 16 16"><path fill="currentColor" fill-rule="evenodd" d="${icons[i]}"/></svg>${t}</button>`).join('')
const canvas=$('canvas'),g=canvas.getContext('2d',{willReadFrequently:true})
const box=(x,y,w,h)=>g.fillRect(x,y,w,h)
function label(t,y,size=10,x=56,align='center',max=109){
 g.font='bold '+size+'px Arial';g.textAlign=align;g.fillText(t,x,y,max)
}
function sprite(rows,x,y,s=1){
 rows.forEach((r,j)=>[...r].forEach((v,i)=>{if(v==='1')box(x+i*s,y+j*s,s,s)}))
}
const digits=['75557','26227','71747','71717','55711','74717','74757','71111','75757','75717']
function home(){
 const date=new Date(),time=[date.getHours(),date.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':')
 ;[...time].forEach((d,i)=>sprite(d===':'?['0','1','0','1','0']:[...digits[d]].map(v=>(+v).toString(2).padStart(3,'0')),29+i*12-(i>2?6:0),9,3))
 sprite(['10101','10101','01110','00100','00100','00100'],5,5)
 sprite(['01110','11111','10001','11111','11111','11111','11111','11111'],102,5)
 for(let i=0;i<4;i++){box(5,14+i*4,7-i,3);box(100+i,15+i*4,7-i,3)}
 sprite(['0011100','0111110','1111111','1111111','1111111','0111110','0011100'],73,29)
 const cloud=['00011110','01111111','11111111111']
 sprite(cloud,21,30);sprite(cloud,53,35)
 for(let x=0;x<112;x++){
 const a=Math.abs(38-x),b=Math.abs(88-x),y=Math.floor(Math.min(34+a*.82,38+b*.66,47+Math.sin(x*.15)*4))
 for(let j=y;j<59;j++)if(j===y||j>y+3+(x*7%5)||((x+j)%2===0&&x>38&&x<65))box(x,j,1,1)
 }
 for(const [x,h] of [[4,17],[12,24],[19,15],[26,10],[94,13],[102,23],[108,16]]){
 for(let j=0;j<h;j++){let w=Math.floor(j/5+j%5/3);box(x-w,58-h+j,2*w+1,1)}
 }
 box(0,58,112,2);label('Меню',71,11)
}
let mode=-1,selected=0,msg='',lang=0,last='',tap=0,stamp=0,notice='',sound=true
let snake,food,dir,pending,state,timer
function reset(){
 snake=[[10,5],[9,5],[8,5],[7,5],[6,5]];food=[16,5];dir=pending=[1,0];state='Старт'
}
function step(){
 dir=pending
 const [x,y]=snake[0].map((n,i)=>n+dir[i]),eat=x===food[0]&&y===food[1]
 if(x<0||x>=21||y<0||y>=10||snake.slice(0,eat?undefined:-1).some(([a,b])=>x===a&&y===b)){
 state='Заново';clearInterval(timer);tone(140,.33);return
 }
 snake.unshift([x,y])
 if(!eat)snake.pop()
 else{
 tone(1100,.09)
 if(snake.length===210){state='Победа';clearInterval(timer);return}
 do{food=[Math.floor(Math.random()*21),Math.floor(Math.random()*10)]}while(snake.some(([a,b])=>food[0]===a&&food[1]===b))
 }
}
function game(k){
 const d={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1],'↑':[0,-1],'↓':[0,1]}[k]
 if(d&&d[0]*dir[0]+d[1]*dir[1]!==-1)pending=d
 if(k==='OK'||k==='5'||(d&&state==='Старт')){
 clearInterval(timer)
 if(state==='Пауза')state='Далее'
 else{if(['Заново','Победа'].includes(state))reset();state='Пауза';timer=setInterval(step,210)}
 }
}
function readDraft(){try{return localStorage.getItem('3310-draft')||''}catch{return ''}}
msg=readDraft()
function sms(k,direct){
 const repeat=k===last&&Date.now()-stamp<900&&!direct
 notice=''
 if(k==='↑'||k==='Backspace')msg=msg.slice(0,-1)
 else if(k==='OK'){
 try{localStorage.setItem('3310-draft',msg);notice='Сохранено'}catch{notice='Ошибка записи'}
 }else if(!direct&&k==='#')lang=(lang+1)%3
 else if(k==='↓')last=''
 if(direct||/^[0-9*]$/.test(k)){
 const set=direct?k:k==='*'?'*#+-:()':lang===2?k:k==='0'?' 0':(lang?latin[k-1]||letters[0]:letters[k-1])+k
 if(repeat){msg=msg.slice(0,-1);tap=(tap+1)%set.length}else tap=0
 if(msg.length>=70){last='';return}
 msg+=set[tap]
 last=direct?'':k;stamp=Date.now()
 }else last=''
}
let audio,playing=false,note=0,beat,voice
const tune=[76,74,66,68,73,71,62,64,71,69,61,64,69],lengths=[1,1,2,2,1,1,2,2,1,1,2,2,5]
function tone(freq,duration){
 if(!sound||!window.AudioContext)return
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume()
 const o=audio.createOscillator(),v=audio.createGain(),t=audio.currentTime
 o.type='square';o.frequency.value=freq;v.gain.value=.045
 v.gain.exponentialRampToValueAtTime(.0001,t+duration)
 o.connect(v).connect(audio.destination);o.start();o.stop(t+duration);voice=o
}
function play(){
 const duration=lengths[note]*.145
 tone(440*2**((tune[note]-69)/12),duration)
 beat=setTimeout(()=>{note=(note+1)%tune.length;play()},duration*1000)
}
function stop(){playing=false;clearTimeout(beat);voice?.stop();voice=null}
function volume(){
 $('#sound').setAttribute('aria-pressed',sound)
 $('#sound').innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9h4l5-4v14l-5-4H3z ${sound?'M15 8q4 4 0 8M18 5q7 7 0 14':'M16 9l6 6m0-6-6 6'}"/></svg>Звук<span></span>`
}
volume()
$('#sound').onclick=()=>{sound=!sound;volume();if(!sound)voice?.stop();else tone(700,.1)}
function openMode(m){
 if(document.activeElement?.matches('nav button'))document.activeElement.blur()
 clearInterval(timer);stop();mode=m;last=notice=''
 if(m>=0)selected=m
 if(m===0)reset()
 if(m===2){note=0;playing=true;play()}
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',i===m))
 $('#help').textContent=([
 '2 4 6 8 — движение · 5 — старт и пауза · C — выход',
 'Повторяйте нажатия для выбора букв. 0 — пробел, # — язык, ↑ — стереть. Синяя клавиша сохраняет черновик на устройстве. C — выход.',
 'Синяя клавиша — пауза и запуск · C — выход'
 ])[m]||''
 draw()
}
function press(k,direct=false){
 if(mode!==2&&k!=='C')tone(620,.045)
 if(mode===1&&direct)sms(k,true)
 else if(k==='C'||k==='Escape')openMode(-1)
 else if(mode===-1){
 if(['1','2','3'].includes(k))openMode(+k-1)
 else openMode(-2)
 }else if(mode===-2){
 if(k==='OK'||k==='5')openMode(selected)
 else if(['1','2','3'].includes(k))openMode(+k-1)
 else selected=(selected+(['↑','2'].includes(k)?2:1))%3
 }else if(mode===0)game(k)
 else if(mode===1)sms(k)
 else if(k==='OK'||k==='5'){if(playing)stop();else{playing=true;play()}}
 draw()
}
function draw(){
 g.clearRect(0,0,112,75);g.fillStyle='#192718'
 if(mode===-1)home()
 else if(mode===-2){
 titles.forEach((t,i)=>{label(t,15+i*19,11,15,'left',94)})
 sprite(['1000','1100','1110','1111','1110','1100','1000'],6,8+selected*19)
 box(3,58,106,1);label('Выбрать',71)
 }else if(mode===0){
 label('Счёт '+(snake.length-5),10,10,4,'left')
 label(state,10,10,108,'right')
 g.strokeStyle=g.fillStyle;g.strokeRect(2.5,15.5,107,52)
 snake.forEach(([x,y],i)=>box(4+x*5,17+y*5,i?4:5,i?4:5))
 sprite(['0110','1111','1111','0110'],4+food[0]*5,17+food[1]*5)
 if(state==='Заново'||state==='Победа'){
 g.clearRect(14,32,84,17);label(state==='Победа'?'Победа!':'Игра окончена',44)
 }
 }else if(mode===1){
 label('SMS   '+['абв','abc','123'][lang],11,10,4,'left');label(70-msg.length+'/70',11,10,108,'right')
 box(4,14,104,1)
 g.font='bold 10px Arial'
 let lines=['']
 for(const c of msg+(Date.now()%1000<600?'|':' ')){
 if(g.measureText(lines.at(-1)+c).width>103)lines.push('')
 lines[lines.length-1]+=c
 }
 lines.slice(-4).forEach((l,i)=>label(l,25+i*11,10,4,'left'))
 label(notice||'Сохранить',71)
 }else{
 label('Nokia Tune',14,13)
 for(let i=0;i<17;i++){
 const h=playing?2+Math.floor(10*(1+Math.sin(note*2+i*.68))*Math.sin((i+1)*Math.PI/18)/2):1
 for(let j=0;j<h;j++)box(6+i*6,52-j*3,4,2)
 }
 label(playing?'Пауза':'Играть',70,11)
 }
 const pixels=g.getImageData(0,0,112,75)
 for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=pixels.data[i]>97?255:0
 g.putImageData(pixels,0,0)
}
document.querySelectorAll('.key').forEach(b=>{
 b.onclick=()=>press(b.dataset.k)
 b.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();e.stopPropagation();b.onclick()}}
})
canvas.onclick=()=>press('OK')
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.closest('button')&&['Enter',' '].includes(e.key))return
 const direct=mode===1&&e.key.length===1
 const k=direct?e.key:({ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'4',ArrowRight:'6',Enter:'OK',' ':'OK',c:'C',Escape:'C'})[e.key]||e.key
 if(!direct&&!/^(OK|C|Backspace|[↑↓0-9*#])$/.test(k))return
 e.preventDefault();press(k,direct)
})
draw();setInterval(draw,100)
