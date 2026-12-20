const $=s=>document.querySelector(s),ctx=$('canvas').getContext('2d'),sms=$('#sms')
const names=['Змейка','Написать SMS','Рингтон']
const icons=['M2 4h12v8H6v4h10v-2h6v6H2V9h9V7H2zM18 5h4v4h-4z','M1 4h22v16H1zM3 6l9 7 9-7zM3 9v9h18V9l-9 7z','M9 5l12-3v15h-2v2h-5v-5h4V7l-6 1v11h-2v2H4v-5h5z']
names.forEach((name,i)=>{
 const btn=document.createElement('button')
 btn.innerHTML='<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="'+icons[i]+'"/></svg>'+name
 btn.onclick=()=>openMode(i)
 $('nav').append(btn)
})
const letters=[' 0','.,!?1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9']
;[...'123456789*0#'].forEach((k,i)=>{
 $('.keys').innerHTML+='<button data-k="'+k+'">'+k+'<small>'+['• •','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧'][i]+'</small></button>'
})
let mode=-1,selected=0,mute=false,audio,osc,timer,playing=false,beat=0
let snake,food,dir,next,dead,last='',stamp=0,upper=false,saved=false
try{sms.value=localStorage.getItem('draft')||''}catch{}
const ink='#243419'
function rect(x,y,w,h){ctx.fillStyle=ink;ctx.fillRect(x,y,w,h)}
function label(str,y,size=10,x=56,align='center'){
 ctx.fillStyle=ink;ctx.textAlign=align;ctx.font='bold '+size+'px Arial';ctx.fillText(str,x,y,110)
}
function status(){
 for(let i=0;i<4;i++)rect(1+i*3,8-i*2,2,2+i*2)
 rect(96,2,14,8);rect(110,4,2,4);ctx.clearRect(97,3,12,6)
 for(let i=0;i<3;i++)rect(98+i*4,4,3,4)
 label(new Date().toTimeString().slice(0,5),10,10)
}
function draw(){
 ctx.clearRect(0,0,112,68)
 if(mode===-1){
 status()
 for(const [x,y,w,h] of [[22,20,37,5],[54,25,5,11],[32,31,22,5],[32,36,5,11],[37,42,30,5],[65,39,11,10],[76,43,5,2],[80,41,2,6],[84,23,11,8],[86,21,7,12],[89,18,2,4],[91,16,4,2]])rect(x,y,w,h)
 ctx.clearRect(71,41,2,2);ctx.clearRect(86,24,2,2)
 label('Меню',65,13)
 }else if(mode===3){
 names.forEach((n,i)=>label((i===selected?'► ':'')+n,12+i*17,11))
 label('Выбрать',66)
 }else if(mode===0){
 label('Счёт '+(snake.length-4),9,9,1,'left')
 label(dead?'Заново':playing?'Пауза':'Старт',9,9,111,'right')
 rect(0,11,112,1)
 snake.forEach(([x,y])=>rect(x*5+1,y*5+13,4,4))
 if(food){let [x,y]=food;rect(x*5+1,y*5+14,5,3);rect(x*5+2,y*5+13,3,5)}
 if(!playing)label(dead?(food?'Игра окончена':'Победа!'):'2 ↑   4 ←   6 →   8 ↓',64,10)
 }else if(mode===1){
 label((upper?'АБВ':'абв')+'   '+sms.value.length+'/160',9,10)
 rect(0,11,112,1)
 let lines=['']
 ctx.font='bold 10px Arial'
 for(let c of sms.value+'|'){
 if(ctx.measureText(lines.at(-1)+c).width>109)lines.push('')
 lines[lines.length-1]+=c
 }
 lines.slice(-4).forEach((l,i)=>label(l,21+i*10,10,1,'left'))
 label(saved?'Сохранено ✓':'Сохранить',66,11)
 }else{
 label('Nokia Tune',11,12)
 for(let i=0;i<18;i++){
 let h=playing?1+Math.floor(10*Math.abs(Math.sin(i*.48+beat)*Math.cos(i*.21-beat))):1
 for(let j=0;j<h;j++)rect(3+i*6,47-j*3,4,2)
 }
 label(playing?'Пауза':'Играть',65,12)
 }
 const pixels=ctx.getImageData(0,0,112,68)
 for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=pixels.data[i]>97?255:0
 ctx.putImageData(pixels,0,0)
}
function tone(hz=800,d=.045){
 if(mute||!window.AudioContext)return
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume()
 osc?.stop()
 osc=audio.createOscillator()
 const gain=audio.createGain()
 osc.type='square';osc.frequency.value=hz
 gain.gain.value=.045
 gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d)
 osc.connect(gain).connect(audio.destination)
 osc.start();osc.stop(audio.currentTime+d)
}
function stop(){clearTimeout(timer);playing=false;osc?.stop()}
function openMode(m){
 stop();mode=m;beat=0;last='';saved=false
 sms.hidden=m!==1
 if(m===1){sms.focus();sms.setSelectionRange(sms.value.length,sms.value.length)}
 else sms.blur()
 if(m===0){
 snake=[[9,5],[8,5],[7,5],[6,5]];food=[16,5];dir=next=[1,0];dead=false
 }
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('on',i===m))
 if(m===2){playing=true;music()}
 draw()
}
function step(){
 dir=next
 let x=(snake[0][0]+dir[0]+22)%22,y=(snake[0][1]+dir[1]+11)%11
 if(x===food[0]&&y===food[1]){
 tone(1200,.12)
 }else snake.pop()
 if(snake.some(p=>p[0]===x&&p[1]===y)){
 dead=true;stop();tone(180,.4)
 }else{
 snake.unshift([x,y])
 if(x===food[0]&&y===food[1]){
 const free=Array.from({length:242},(_,i)=>[i%22,Math.floor(i/22)]).filter(p=>!snake.some(q=>String(q)===String(p)))
 food=free[Math.floor(Math.random()*free.length)]
 if(!food){dead=true;stop()}
 }
 if(playing)timer=setTimeout(step,Math.max(85,225-snake.length*4))
 }
 draw()
}
function music(){
 const notes=[659,587,370,415,554,494,294,330,494,440,277,330,440]
 let i=beat++%13,d=[1,1,2,2,1,1,2,2,1,1,2,2,5][i]*135
 tone(notes[i],d/1000);draw();timer=setTimeout(music,d)
}
function press(k){
 if(mode!==2||!playing)tone()
 if(k==='c'&&mode!==1)return openMode(-1)
 if(mode===-1)return openMode(3)
 if(mode===3){
 if(k==='ok')return openMode(selected)
 if('123'.includes(k))return openMode(Number(k)-1)
 selected=(selected+(k==='up'||k==='2'?2:1))%3
 }else if(mode===1){
 if(k==='ok'){
 try{localStorage.setItem('draft',sms.value);saved=true}catch{saved=false}
 last=''
 }else{
 const wasSaved=saved; saved=false
 if(k==='c'){
 if(!sms.value||wasSaved)return openMode(-1)
 sms.value=sms.value.slice(0,-1);last=''
 }else if(k==='#'){upper=!upper;last=''}
 else if(k==='up'||k==='down')return openMode(-1)
 else{
 let chars=letters[k]||'*+-'
 if(upper)chars=chars.toUpperCase()
 let repeat=k===last&&Date.now()-stamp<850
 let idx=repeat?(chars.indexOf(sms.value.slice(-1))+1)%chars.length:0
 sms.value=((repeat?sms.value.slice(0,-1):sms.value)+chars[idx]).slice(0,160)
 last=k;stamp=Date.now()
 }
 }
 sms.focus()
 }else if(k==='ok'||k==='5'){
 if(playing)stop()
 else{
 if(dead&&mode===0)openMode(0)
 playing=true
 if(mode===2)music()
 else timer=setTimeout(step,220)
 }
 }else if(mode===0&&!dead){
 let v={up:[0,-1],down:[0,1],2:[0,-1],4:[-1,0],6:[1,0],8:[0,1]}[k]
 if(v&&!(v[0]===-dir[0]&&v[1]===-dir[1])){
 next=v
 if(!playing){playing=true;timer=setTimeout(step,220)}
 }
 }
 draw()
}
$('article').onclick=e=>{
 let b=e.target.closest('button')
 if(b)press(b.dataset.k)
 else if(e.target===ctx.canvas)mode===1?sms.focus():press('ok')
}
sms.oninput=()=>{last='';saved=false;draw()}
document.onkeydown=e=>{
 if(e.key==='Escape')return openMode(-1)
 if(mode===1&&e.key!=='Enter')return
 let k={ArrowLeft:'4',ArrowRight:'6',ArrowUp:'up',ArrowDown:'down',Enter:'ok',' ':'ok',Backspace:'c'}[e.key]||e.key
 if(['ok','c','up','down'].includes(k)||/^[0-9*#]$/.test(k)){e.preventDefault();press(k)}
}
$('#sound').onclick=()=>{mute=!mute;$('#sound').setAttribute('aria-pressed',String(!mute));if(mute)osc?.stop();else tone()}
setInterval(()=>{if(mode===-1)draw()},10000)
draw()
