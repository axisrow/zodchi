const $=s=>document.querySelector(s),ctx=$('canvas').getContext('2d',{willReadFrequently:true})
const names=['Змейка','SMS','Рингтон'],paths=['M2 3h16v9H6v4h12v-2h5v7H2V8h12V7H2zM15 16h2v2h-2z','M1 4h22v16H1zM3 6l9 8 9-8h-3l-6 5-6-5z','M9 5l13-3v15a4 3 0 1 1-3-3V7l-7 1v11a4 3 0 1 1-3-3z']
let mode=0,home=true,msg='',last='',when=0,upper=true,snake,dir,next,playing=false,dead=false,food,timer,audio,osc,index=0
names.forEach((name,i)=>{
 const b=document.createElement('button')
 b.innerHTML='<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="'+paths[i]+'"/></svg>'+name
 b.onclick=()=>{b.blur();openMode(i)}
 $('nav').append(b)
})
const groups=[' 0','.,!?1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9']
;[...'123456789*0#'].forEach((k,i)=>{
 $('#keys').innerHTML+='<button data-k="'+k+'">'+k+'<span>'+['.,','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧'][i]+'</span></button>'
})
function box(x,y,w,h){ctx.fillRect(x,y,w,h)}
function label(s,y,size=14,x=84,align='center'){
 ctx.textAlign=align
 ctx.font='bold '+size+'px monospace'
 ctx.fillText(s,x,y,164)
}
function draw(){
 document.querySelectorAll('#keys span').forEach((el,i)=>el.textContent=(!home&&mode===1&&i>0&&i<9)?groups[i+1].slice(0,-1):['.,','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧'][i])
 ctx.clearRect(0,0,168,96)
 ctx.fillStyle='#213417'
 document.querySelectorAll('nav button').forEach((b,i)=>b.classList.toggle('active',i===mode))
 if(home){
 for(let i=0;i<5;i++)box(3+i*5,15-i*3,4,3+i*3)
 box(142,5,21,12);box(163,8,3,6)
 ctx.clearRect(144,7,17,8)
 for(let i=0;i<3;i++)box(145+i*6,8,4,6)
 label('Меню',16)
 const path=new Path2D(paths[mode])
 ctx.save();ctx.translate(71,21);ctx.fill(path,'evenodd');ctx.restore()
 label('‹ '+names[mode]+' ›',65,19)
 label('Выбрать',91,16)
 }else if(mode===0){
 if(!snake||dead){
 label(dead?'Счёт '+(snake.length-4):'Змейка',21,20)
 label('2 ↑   8 ↓',43)
 label('4 ←   6 →',62)
 label(dead?'Ещё раз':'Старт',90,17)
 }else{
 label('Счёт '+(snake.length-4),13,13,2,'left')
 label(playing?'Пауза':'Играть',13,13,166,'right')
 box(0,16,168,1)
 snake.forEach(([x,y])=>box(x*6,y*6+18,5,5))
 const [x,y]=food;box(x*6+2,y*6+18,2,6);box(x*6,y*6+20,6,2)
 }
 }else if(mode===1){
 label((upper?'АБВ':'абв')+'   SMS   '+msg.length+'/160',13,12)
 box(0,16,168,1)
 const lines=(msg+(msg.length<160?'_':'')).match(/.{1,21}/gu)||[]
 lines.slice(-4).forEach((s,i)=>label(s,31+i*14,12,2,'left'))
 label(msg?'C стереть  # регистр':'2–9 буквы  0 пробел',92,12)
 }else{
 label('Nokia Tune',19,17)
 for(let i=0;i<21;i++){
 const h=playing?6+Math.round(34*Math.abs(Math.sin(i*.65+index)*Math.cos(i*.2-index))):4
 for(let j=0;j<h;j+=5)box(12+i*7,48-Math.floor(h/10)*5+j,5,3)
 }
 label(playing?'Стоп':'Слушать',91,16)
 }
 const pixels=ctx.getImageData(0,0,168,96)
 for(let i=3;i<pixels.data.length;i+=4)pixels.data[i]=pixels.data[i]>100?255:0
 ctx.putImageData(pixels,0,0)
}
function stop(){
 clearTimeout(timer);playing=false
 if(osc){osc.stop();osc=null}
}
function openMode(i){
 stop();mode=i;home=false;snake=null;dead=false;last='';draw()
}
function place(){
 do food=[Math.floor(Math.random()*28),Math.floor(Math.random()*13)]
 while(snake.some(p=>String(p)===String(food)))
}
function tick(){
 dir=next
 const p=[(snake[0][0]+dir[0]+28)%28,(snake[0][1]+dir[1]+13)%13]
 if(String(p)!==String(food))snake.pop()
 if(snake.some(q=>String(q)===String(p))){dead=true;stop()}
 else{
 snake.unshift(p)
 if(snake.length===364){dead=true;stop()}
 else{
 if(String(p)===String(food))place()
 timer=setTimeout(tick,Math.max(85,205-snake.length*4))
 }
 }
 draw()
}
const notes=[76,74,66,68,73,71,62,64,71,69,61,64,69]
function tone(){
 const duration=[1,1,2,2,1,1,2,2,1,1,2,2,6][index]*135
 const t=audio.currentTime,g=audio.createGain()
 osc=audio.createOscillator();osc.type='square'
 osc.frequency.value=440*2**((notes[index]-69)/12)
 g.gain.setValueAtTime(.055,t);g.gain.exponentialRampToValueAtTime(.001,t+duration/1050)
 osc.connect(g).connect(audio.destination);osc.start();osc.stop(t+duration/1000)
 draw()
 timer=setTimeout(()=>{if(++index===notes.length){stop();draw()}else tone()},duration)
}
function press(k){
 if(k==='Escape'||k==='Backspace'){
 if(!home&&mode===1&&msg&&k==='Backspace'){msg=msg.slice(0,-1);last=''}
 else{stop();home=true}
 }else if(home){
 if(k==='Enter')return openMode(mode)
 if(['ArrowUp','ArrowLeft','2'].includes(k))mode=(mode+2)%3
 if(['ArrowDown','ArrowRight','8'].includes(k))mode=(mode+1)%3
 }else if(mode===0){
 if(k==='Enter'||k==='5'){
 if(playing)stop()
 else{
 if(!snake||dead){snake=[[10,6],[9,6],[8,6],[7,6]];dead=false;next=dir=[1,0];place()}
 playing=true;timer=setTimeout(tick,200)
 }
 }else if(snake){
 const d=({2:[0,-1],4:[-1,0],6:[1,0],8:[0,1]})[({ArrowUp:2,ArrowDown:8,ArrowLeft:4,ArrowRight:6})[k]||k]
 if(d&&d[0]*dir[0]+d[1]*dir[1]===0)next=d
 }
 }else if(mode===1){
 const now=Date.now()
 if(k==='Enter')home=true
 else if(k==='#')upper=!upper
 else if(/^\d$/.test(k)){
 const group=upper?groups[k].toUpperCase():groups[k]
 let pos=0
 if(last===k&&now-when<850){pos=(group.indexOf(msg.slice(-1))+1)%group.length;msg=msg.slice(0,-1)}
 if(msg.length<160)msg+=group[pos]
 when=now
 }else if(k.length===1&&msg.length<160)msg+=k
 last=k
 }else if(k==='Enter'||k==='5'){
 if(playing)stop()
 else{audio??=new AudioContext();audio.resume();index=0;playing=true;tone()}
 }
 draw()
}
document.querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{b.blur();press(b.dataset.k==='Escape'?'Backspace':b.dataset.k)})
window.onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.key==='Tab')return
 if(e.target.matches('button:focus-visible')&&['Enter',' '].includes(e.key))return
 e.preventDefault();press(e.key)
}
draw()
