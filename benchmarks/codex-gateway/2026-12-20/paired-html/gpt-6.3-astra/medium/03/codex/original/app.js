const $=s=>document.querySelector(s), screenEl=$('canvas'), ctx=screenEl.getContext('2d')
function resize(){
 const compact=innerWidth<=570
 $('#phone').style.setProperty('--scale',Math.min(1.13,(innerWidth-32)/320,Math.max(.5,(innerHeight-(compact?160:110+Math.min(44,innerHeight*.04)))/664)))
}
resize()
addEventListener('resize',resize)
const digits='123456789*0#'
const latin=['.,!?','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧']
const russian=['.,!?','абвг','дежз','ийкл','мноп','рсту','фхцч','шщъы','ьэюя']
for(let i=0;i<12;i++){
 const b=document.createElement('button')
 b.dataset.key=digits[i]
 b.innerHTML=digits[i]+'<small>'+latin[i]+'</small>'
 $('#keys').append(b)
}
const glyphs={}
function alphabet(chars,rows){
 const patterns=rows.split(' ')
 ;[...chars].forEach((ch,i)=>glyphs[ch]=patterns[i])
}
alphabet('0123456789','ehjlphe 4c4444e eh1248v u11e11u 26aiv22 vggu11u egguhhe v124888 ehhehhe ehhf11e')
alphabet('АБВГДЕЖЗ','ehhhvhh vgguhhu uhhuhhu vgggggg 79999vi vgguggv lle4ell eh161he')
alphabet('ИЙКЛМНОП','hhjlphh 4hjlphh hikokih 799999h hrllhhh hhhvhhh ehhhhhe vhhhhhh')
alphabet('РСТУФХЦЧ','uhhuggg eggggge v444444 hha448g 4ellle4 hha4ahh iiiiiv1 hhhf111')
alphabet('ШЩЪЫЬЭЮЯ','llllllv lllllv1 o88e99e hhtlllt ggguhhu eh171he iltllli fhhf591')
alphabet('NOKITUE+:/-','hpljhhh ehhhhhe hikokih e44444e v444444 hhhhhhe vgguggv 004v400 0400040 112448g 000v000')
const ink='#1c301b'
function rect(x,y,w,h){ctx.fillRect(x,y,w,h)}
function label(str,x,y,center=false){
 str=String(str).toUpperCase()
 if(center)x-=Math.floor(str.length*3)
 for(const c of str){
 const rows=glyphs[c]||''
 for(let r=0;r<7;r++)for(let j=0;j<5;j++)if(parseInt(rows[r],32)&(16>>j))rect(x+j,y+r,1,1)
 x+=6
 }
}
function sprite(x,y,rows){
 rows.forEach((s,r)=>[...s].forEach((v,j)=>{if(v==='1')rect(x+j,y+r,1,1)}))
}
const apple=['0000110','0001000','0110110','1111111','1111111','1111111','0110110']
const trophy=['011111110','110111011','110111011','011111110','000111000','000010000','001111100']
function divider(y){for(let i=1;i<112;i+=3)rect(i,y,2,1)}
let mode=0,muted=false,audioCtx,voice
function tone(freq,duration=.05,gain=.035){
 if(muted||!window.AudioContext)return
 audioCtx??=new AudioContext()
 if(audioCtx.state==='suspended')audioCtx.resume()
 const osc=audioCtx.createOscillator(),amp=audioCtx.createGain(),t=audioCtx.currentTime
 osc.type='square'
 osc.frequency.value=freq
 osc.connect(amp).connect(audioCtx.destination)
 amp.gain.setValueAtTime(gain,t)
 amp.gain.exponentialRampToValueAtTime(.0001,t+duration)
 osc.start()
 osc.stop(t+duration)
 return osc
}
let snake,dir,queued,food,state,score,timer,best=0
try{best=Number(localStorage.getItem('3310best'))||0}catch{}
function reset(){
 clearTimeout(timer)
 snake=[[11,3],[10,3],[9,3],[8,3],[8,4],[8,5],[8,6],[7,6],[6,6],[5,6],[4,6],[4,5],[4,4],[4,3],[4,2],[3,2],[2,2]]
 food=[15,3];state='ready';score=0;dir=[1,0];queued=dir
}
reset()
function game(){
 sprite(2,1,apple);label(String(score).padStart(3,'0'),13,1)
 sprite(81,1,trophy);label(String(best).padStart(3,'0'),94,1)
 divider(10)
 snake.forEach(([x,y],i)=>{
 x=x*6+2;y=y*6+13
 rect(x,y,6,6)
 if(i===0){
 for(const side of [-1,1])ctx.clearRect(x+2+dir[0]+side*dir[1]*2,y+2+dir[1]+side*dir[0]*2,2,2)
 }else ctx.clearRect(x+1,y+1,1,1)
 })
 sprite(food[0]*6+2,food[1]*6+12,apple)
 if(['paused','over','won'].includes(state)){
 rect(15,27,82,18);ctx.clearRect(16,28,80,16)
 label({paused:'Пауза',over:'Конец игры',won:'Победа'}[state],56,32,true)
 }
 label({ready:'Играть',running:'Пауза',paused:'Далее',over:'Снова',won:'Снова'}[state],56,65,true)
}
function tick(){
 dir=queued
 const x=(snake[0][0]+dir[0]+18)%18,y=(snake[0][1]+dir[1]+8)%8
 const eat=x===food[0]&&y===food[1]
 if(snake.slice(0,eat?undefined:-1).some(p=>p[0]===x&&p[1]===y)){
 state='over';tone(120,.5)
 }else{
 snake.unshift([x,y])
 if(!eat)snake.pop()
 else{
 score++;tone(1175,.15)
 if(score>best){best=score;try{localStorage.setItem('3310best',best)}catch{}}
 if(snake.length===144)state='won'
 else do{food=[Math.floor(Math.random()*18),Math.floor(Math.random()*8)]}while(snake.some(p=>String(p)===String(food)))
 }
 if(state==='running')timer=setTimeout(tick,Math.max(95,245-score*7))
 }
 draw()
}
const directions={Up:[0,-1],Down:[0,1],Left:[-1,0],Right:[1,0]}
function play(key){
 key=({'2':'Up','4':'Left','6':'Right','8':'Down','5':'OK'})[key]||key
 if(key==='C')return reset()
 if(key==='OK'&&state==='running'){clearTimeout(timer);state='paused';return}
 if(!directions[key]&&key!=='OK')return
 if(state==='over'||state==='won')reset()
 const d=directions[key]
 if(d&&d[0]*dir[0]+d[1]*dir[1]===0)queued=d
 if(state!=='running'){state='running';timer=setTimeout(tick,245)}
}
let draft='',upper=true,ru=true,last='',tap=0,stamp=0,sent=false
function sms(){
 label((ru?'РУС':'EN')+(upper?'+':'-'),1,1)
 label((160-draft.length)+'/160',70,1)
 divider(10)
 if(sent){label('Отправлено',56,32,true);label('Новое',56,65,true);return}
 const lines=draft.match(/.{1,18}/gu)||['']
 if([...lines.at(-1)].length===18)lines.push('')
 ctx.font='bold 10px monospace'
 lines.slice(-4).forEach((line,i)=>[...line].forEach((c,j)=>ctx.fillText(c,j*6+1,i*12+22)))
 const pixels=ctx.getImageData(0,12,112,49)
 for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=pixels.data[i]>85?255:0
 ctx.putImageData(pixels,0,12)
 rect([...lines.at(-1)].length*6+1,14+Math.min(3,lines.length-1)*12,1,10)
 label('Отправить',56,65,true)
}
function type(key,direct=false){
 if(sent){sent=false;if(!direct&&key==='OK')return}
 const repeat=last===key&&Date.now()-stamp<850
 last=''
 if(direct){if(draft.length+key.length<=160)draft+=key;return}
 if(key==='OK'&&draft){draft='';sent=true;tone(880,.25)}
 if(key==='C')draft=[...draft].slice(0,-1).join('')
 if(key==='#'||key==='Up')upper=!upper
 if(key==='*'||key==='Down')ru=!ru
 if(key==='0'&&draft.length<160)draft+=' '
 if(/^[1-9]$/.test(key)){
 const group=(ru?russian:latin)[+key-1]+key
 if(repeat){draft=draft.slice(0,-1);tap=(tap+1)%group.length}
 else{tap=0;if(draft.length>=160)return}
 last=key;stamp=Date.now()
 draft+=upper?group[tap].toUpperCase():group[tap]
 }
}
const notes=[76,74,66,68,73,71,62,64,71,69,61,64,69],beats=[1,1,2,2,1,1,2,2,1,1,2,2,5]
let playing=false,index=0,volume=4,start=0,ringTimer,frame
function stop(){
 playing=false;clearTimeout(ringTimer);cancelAnimationFrame(frame);voice?.stop();voice=null
}
function note(){
 start=performance.now()
 voice=tone(440*2**((notes[index]-69)/12),beats[index]*.139,.016*volume)
 ringTimer=setTimeout(()=>{index=(index+1)%notes.length;note()},beats[index]*150)
}
function animate(){draw();frame=requestAnimationFrame(animate)}
function ring(key){
 if(key==='C'){stop();index=0}
 if(key==='OK'||key==='5'){
 if(playing)stop()
 else{playing=true;note();animate()}
 }
 if(['Up','Down','2','8'].includes(key))volume=Math.max(1,Math.min(5,volume+(['Up','2'].includes(key)?1:-1)))
}
function visual(){
 label('NOKIA TUNE',1,1)
 for(let i=0;i<volume;i++)rect(92+4*i,7-i-1,3,i+2)
 divider(10)
 const t=(performance.now()-start)/1000
 for(let i=0;i<22;i++){
 const h=playing?2+Math.floor((7+6*Math.cos(i*.47-notes[index]))*(.65+.35*Math.sin(16*t+i*.7))):[2,4,6,3,7,10,5,8,4,2,6][i%11]
 for(let j=0;j<h;j++)rect(2+i*5,51-3*j,3,2)
 }
 rect(2,57,108,1);rect(2+Math.floor(index*104/notes.length),56,4,3)
 label(playing?'Пауза':'Играть',56,65,true)
}
function draw(){
 ctx.clearRect(0,0,112,72);ctx.fillStyle=ink
 ;[game,sms,visual][mode]()
 if(mode===1){
 document.querySelectorAll('#keys small').forEach((s,i)=>s.textContent=ru&&i<9?russian[i]:latin[i])
 }
}
function press(key,direct=false){
 if(mode!==2)tone(650,.055,.017)
 ;[play,type,ring][mode](key,direct)
 draw()
}
const tabs=document.querySelectorAll('nav button')
function pause(){
 if(state==='running')play('OK')
 stop();draw()
}
tabs.forEach((b,i)=>b.onclick=()=>{
 pause();mode=i;last=''
 tabs.forEach((el,j)=>el.setAttribute('aria-pressed',String(i===j)))
 document.querySelectorAll('#keys small').forEach((s,j)=>s.textContent=latin[j])
 draw()
})
tabs[0].click()
document.querySelectorAll('button').forEach(button=>button.addEventListener('click',e=>{if(e.detail)button.blur()}))
document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>press(b.dataset.key))
const dialog=$('dialog')
$('#help').onclick=()=>{pause();dialog.showModal()}
$('#close').onclick=()=>dialog.close()
$('#sound').onclick=()=>{
 muted=!muted
 if(muted)voice?.stop()
 else tone(784,.12)
 $('#waves').setAttribute('d',muted?'M16 9l6 6m0-6-6 6':'M16 9q3 3 0 6m3-9q6 6 0 12')
 $('#sound').setAttribute('aria-label',muted?'Включить звук':'Выключить звук')
}
addEventListener('keydown',e=>{
 if(dialog.open||e.altKey||e.ctrlKey||e.metaKey)return
 let key=e.key.replace(/^Arrow/,'')
 if((key==='Enter'||key===' ')&&e.target.matches('button:focus-visible'))return
 if(mode===1&&key.length===1){e.preventDefault();press(key,true);return}
 key=({Enter:'OK',' ':'OK',Escape:'C',Backspace:'C'})[key]||key
 if(!directions[key]&&!digits.includes(key)&&!['C','OK'].includes(key))return
 e.preventDefault()
 if(!e.repeat||key==='C')press(key)
})
let point
screenEl.onpointerdown=e=>{point=e;screenEl.setPointerCapture(e.pointerId)}
screenEl.onpointerup=e=>{
 if(!point)return
 const x=e.clientX-point.clientX,y=e.clientY-point.clientY
 press(mode||Math.max(Math.abs(x),Math.abs(y))<10?'OK':Math.abs(x)>Math.abs(y)?x>0?'Right':'Left':y>0?'Down':'Up')
 point=null
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
