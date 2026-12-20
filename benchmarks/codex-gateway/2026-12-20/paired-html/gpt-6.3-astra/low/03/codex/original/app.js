const $=s=>document.querySelector(s), ctx=$('canvas').getContext('2d')
const tabs=[...document.querySelectorAll('nav button')]
const letters=[' 0','.,!?1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9']
const latin=[' 0','.,!?1','abc2','def3','ghi4','jkl5','mno6','pqrs7','tuv8','wxyz9']
Array.from('123456789*0#').forEach((key,i)=>{
 const b=document.createElement('button')
 b.innerHTML=key+'<small>'+['.,','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧'][i]+'</small>'
 b.onclick=()=>press(key)
 $('#keys').append(b)
})
let mode=0,state='ready',body,dir,next,food,score,loop
let sms='',lang=0,last='',stamp=0,cycle=0,saved=false
let audio,osc,timer,playing=false,note=0
const tune=[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,5]]
function reset(){
 clearInterval(loop)
 body=[[13,6],[12,6],[11,6],[10,6],[9,6],[8,6],[7,6],[7,5],[7,4],[7,3],[6,3],[5,3],[4,3],[3,3]]
 food=[18,6];dir=next=[1,0];score=0;state='ready'
}
function tick(){
 dir=next
 const [x,y]=body[0].map((v,i)=>v+dir[i])
 const eat=x===food[0]&&y===food[1]
 if(!eat)body.pop()
 if(x<0||x>=22||y<0||y>=10||body.some(p=>p[0]===x&&p[1]===y)){
  clearInterval(loop);state='over'
 }else{
  body.unshift([x,y])
  if(eat){
   score++
   const free=Array.from({length:220},(_,i)=>[i%22,Math.floor(i/22)]).filter(([a,b])=>!body.some(([u,v])=>a===u&&b===v))
   if(!free.length){state='won';clearInterval(loop)}else food=free[Math.floor(Math.random()*free.length)]
  }
 }
 draw()
}
function stop(){
 clearTimeout(timer);osc?.stop();playing=false
}
function play(){
 const [pitch,length]=tune[note],duration=length*.135
 osc=audio.createOscillator()
 const gain=audio.createGain()
 osc.type='square';osc.frequency.value=440*2**((pitch-69)/12)
 gain.gain.value=.055
 gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration)
 osc.connect(gain).connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration)
 draw()
 timer=setTimeout(()=>{
  if(++note===tune.length){note=0;playing=false;draw()}else play()
 },duration*1000)
}
function select(i){
 if(state==='run'){clearInterval(loop);state='pause'}
 stop();mode=i;last=''
 tabs.forEach((b,j)=>{b.classList.toggle('active',i===j);b.setAttribute('aria-pressed',i===j)})
 $('#hint').textContent=['2, 4, 6, 8 или стрелки — движение. Синяя клавиша или пробел — старт и пауза.','Нажимайте цифру несколько раз для выбора буквы. * — язык, # — регистр, C — стереть. Синяя клавиша — сохранить черновик.','Синяя клавиша или пробел — включить и остановить мелодию.'][i]
 draw()
}
tabs.forEach((b,i)=>b.onclick=()=>select(i))
function press(k,typed=false){
 if(mode===0){
  const move={2:[0,-1],4:[-1,0],6:[1,0],8:[0,1]}[k]
  if(k==='C')reset()
  else if(move||k==='ok'||k==='5'){
   if(state==='over'||state==='won')reset()
   if(move&&move.every((v,i)=>v*dir[i]>=0))next=move
   if(state!=='run'){state='run';loop=setInterval(tick,220)}
   else if(!move){clearInterval(loop);state='pause'}
  }
 }else if(mode===1){
  saved=false
  if(k==='ok'||k==='C'||typed||k==='*'||k==='#')last=''
  if(typed){if(sms.length<160)sms+=k}
  else if(k==='ok'){
   try{localStorage.setItem('3310-sms',sms);saved=true}catch{saved='error'}
  }else if(k==='C')sms=sms.slice(0,-1)
  else if(k==='*')lang^=2
  else if(k==='#')lang^=1
  else if(/^\d$/.test(k)){
   const chars=(lang<2?letters:latin)[k]
   if(last===k&&Date.now()-stamp<800){cycle=(cycle+1)%chars.length;sms=sms.slice(0,-1)}
   else cycle=0
   if(sms.length<160){sms+=lang%2?chars[cycle].toUpperCase():chars[cycle];last=k;stamp=Date.now()}
   else last=''
  }
 }else if(k==='ok'||k==='5'||k==='C'){
  if(playing||k==='C')stop()
  else{audio??=new AudioContext();audio.resume();playing=true;note=0;play();return}
 }
 draw()
}
try{sms=localStorage.getItem('3310-sms')||''}catch{}
$('#ok').onclick=()=>press('ok')
$('#back').onclick=()=>press('C')
$('#rock').onclick=e=>select((mode+(e.clientX<$('#rock').getBoundingClientRect().left+30?2:1))%3)
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab')return
 if(e.key==='Escape'){select(0);return}
 const k=({Enter:'ok',Backspace:'C',ArrowUp:'2',ArrowDown:'8',ArrowLeft:'4',ArrowRight:'6',' ':'ok'})[e.key]
 if(mode===1&&e.key.length===1)press(e.key,true)
 else if(k||/^[0-9*#]$/.test(e.key))press(k||e.key)
 else return
 e.preventDefault()
}
const box=(x,y,w,h)=>ctx.fillRect(x,y,w,h)
function label(t,x,y,size=10,align='center'){
 ctx.font='bold '+size+'px Arial';ctx.textAlign=align;ctx.fillText(t,x,y)
}
function draw(){
 ctx.clearRect(0,0,112,76);ctx.fillStyle='#192612'
 for(let i=0;i<4;i++)box(i*3,8-i*2,2,2+i*2)
 box(100,2,11,7);box(98,4,2,3);ctx.clearRect(101,3,9,5);box(102,4,7,3)
 label(mode===0?'Змейка  '+String(score).padStart(3,'0'):mode===1?['абв','АБВ','abc','ABC'][lang]+'  '+(160-sms.length):'Рингтон',56,10)
 let action
 if(mode===0){
  box(0,12,112,52);ctx.clearRect(1,13,110,50)
  body.forEach(([x,y],i)=>{box(2+x*5,14+y*5,4,4);if(!i)ctx.clearRect(3+x*5,15+y*5,2,2)})
  const [x,y]=food;box(2+x*5,15+y*5,4,3);box(4+x*5,13+y*5,1,2)
  if(['over','pause','won'].includes(state)){
   ctx.clearRect(10,28,92,19);label({over:'Игра окончена',pause:'Пауза',won:'Победа!'}[state],56,41,11)
  }
  action={ready:'Старт',run:'Пауза',pause:'Далее',over:'Заново',won:'Заново'}[state]
 }else if(mode===1){
  box(0,13,112,1)
  ctx.font='11px Arial';ctx.textAlign='left'
  const lines=['']
  for(const c of sms){
   if(ctx.measureText(lines.at(-1)+c).width>107)lines.push('')
   lines[lines.length-1]+=c
  }
  lines.slice(-4).forEach((line,i,a)=>{
   ctx.fillText(line,1,25+i*12)
   if(i===a.length-1)box(2+Math.round(ctx.measureText(line).width),16+i*12,1,11)
  })
  action=saved==='error'?'Ошибка':saved?'Сохранено':'Сохранить'
 }else{
  label('Nokia Tune',56,26,13)
  for(let i=0;i<22;i++){
   const h=playing?3+Math.round(25*Math.abs(Math.sin(i*.47+note)*Math.cos(i*.13-note*.45))):3+Math.round(15*Math.sin(i*.6)**2)
   box(2+i*5,57-h,3,h)
  }
  box(1,60,playing?Math.round(110*(note+1)/13):110,2)
  action=playing?'Стоп':'Играть'
 }
 label(action,56,75,11)
 const pixels=ctx.getImageData(0,0,112,76)
 for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=pixels.data[i]>97?255:0
 ctx.putImageData(pixels,0,0)
}
reset();select(0)
