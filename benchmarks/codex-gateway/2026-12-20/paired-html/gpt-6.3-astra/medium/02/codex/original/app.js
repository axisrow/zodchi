const $=s=>document.querySelector(s), input=$('input'), canvas=$('canvas'), ctx=canvas.getContext('2d')
const names=['Змейка','SMS','Nokia Tune']
const icons=[
'M1 4h2V2h9v2h2v5h-2v2H5v2h10v-2h2V9h2v5h-2v2H3v-2H1v-3h2V9h8V5H7v2H1z M3 4v1h1V4z',
'M1 3h18v14H1z M3 5v1l7 5 7-5V5z M3 9v6h14V9l-7 5z',
'M7 4l11-2v12h-2v2h-4v-4h2v-1h2V6L9 7v9H7v2H2v-4h2v-1h3z']
$('nav').innerHTML=names.map((n,i)=>`<button title="${n}" aria-label="${n}"><svg viewBox="0 0 20 20"><path fill="currentColor" fill-rule="evenodd" d="${icons[i]}"/></svg></button>`).join('')
const buttons=[...document.querySelectorAll('button')]
buttons.forEach((b,i)=>b.onclick=e=>{openApp(i);if(e.detail)b.blur()})
for(let i=-2;i<=2;i++){
 const w=30-4*Math.abs(i)
 $('#speaker').innerHTML+=`<rect x="${170-w/2}" y="${53+i*9}" width="${w}" height="5" rx="2.5" fill="#101321" stroke="#62667d" stroke-width="1"/>`
}
function key(id,x,y,angle,path,label,title=id){
 $('#keys').innerHTML+=`<g class="key" data-id="${id}" role="button" aria-label="${title}" tabindex="0" transform="translate(${x} ${y}) rotate(${angle})">
 <path d="${path}" transform="translate(0 3)" stroke="#121321" stroke-width="6" fill="#131421"/>
 <g class="cap"><path d="${path}" fill="url(#key)" stroke="url(#edge)" stroke-width="2.5"/><g text-anchor="middle" fill="#25283b" font-family="Arial,sans-serif" font-weight="bold">${label}</g></g></g>`
}
key('ok',170,356,0,'M-63 -10 Q-61 -24 -41 -23 Q0 -20 41 -23 Q61 -24 63 -10 Q65 6 46 15 Q0 35 -46 15 Q-65 6 -63 -10Z','<path d="M-25 -3 Q0 3 25 -3" stroke="#215ca3" stroke-width="6" stroke-linecap="round" fill="none"/>','Выбрать')
key('c',90,384,39,'M-40 0 Q-40 -23 -12 -20 L24 -15 Q46 -12 39 5 Q35 22 5 21 Q-36 20 -40 0Z','<text y="8" font-size="24" transform="rotate(-17)">C</text>','Назад / Стереть')
for(const sign of [-1,1]){
 const up=sign===1
 key(up?'up':'down',251+sign*16,384-sign*15,-42,'M-20 -17 Q0 -25 16 -14 Q25 0 16 15 Q0 23 -20 15Z',`<path transform="rotate(42) scale(1 ${sign})" d="M-9 5L0 -6L9 5Z"/>`,up?'Вверх':'Вниз')
}
const letters=['.,!?','абвг','дежз','ийкл','мноп','рсту','фхцч','шщъы','ьэюя']
const latin=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧']
;[...'123456789*0#'].forEach((n,i)=>{
 const col=i%3-1,row=Math.floor(i/3)
 key(n,170+col*(93-row),466+row*63-Math.abs(col)*(16-row*3),-col*(14-row*2),
 'M-40 0 Q-40 -20 -10 -22 Q32 -25 39 -8 Q47 14 18 20 Q-35 29 -40 0Z',
 `<text x="${i===0?0:-14}" y="9" font-size="26">${n}</text><text x="15" y="6" font-size="${i>=9?17:13}">${latin[i]}</text>`,n+' '+(letters[i]||latin[i]))
})
const font={}
function alphabet(chars,data){data.split(' ').forEach((hex,i)=>font[chars[i]]=hex.match(/../g).map(h=>parseInt(h,16)))}
alphabet('ABCDEFGHIJKLMNOPQRSTUVWXYZ','7e0909097e 7f49494936 3e41414122 7f4141221c 7f49494941 7f09090901 3e4141497a 7f0808087f 41417f4141 2040413f01 7f08142241 7f40404040 7f020c027f 7f0408107f 3e4141413e 7f09090906 3e4151215e 7f09192946 2649494932 01017f0101 3f4040403f 1f2040201f 7f2018207f 6314081463 0304780403 6151494543')
alphabet('0123456789','3e5149453e 00427f4000 4261514946 2141454b31 1814127f10 2745454539 3c4a494930 0171090503 3649494936 064949291e')
alphabet('АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ','7e0909097e 7f49494931 7f49494936 7f01010101 603e21217f 7f49494941 7c55545445 77087f0877 2241494936 7f2010087f 7e2112097e 7f08142241 403e01017f 7f020c027f 7f0808087f 3e4141413e 7f0101017f 7f09090906 3e41414122 01017f0101 074848483f 0e117f110e 6314081463 3f20203f60 070808087f 7f407f407f 3f203f207f 017f484830 7f4830007f 7f48484830 224149493e 7f083e413e 461909097f')
alphabet(' .,!?:/+*-#','0000000000 0000600000 0040200000 00005f0000 0201510906 0000360000 2010080402 08083e0808 14083e0814 0808080808 147f147f14')
alphabet('зеймак','0022444428 3844545418 7c2112097c 7c0810087c 2054545478 7c10284400')
function box(x,y,w,h){ctx.fillRect(x,y,w,h)}
function print(str,x,y,s=1){
 str=String(str)
 if(x===null)x=Math.floor((101-str.length*6*s)/2)
 for(const c of str){
 const glyph=font[c]||font[c.toUpperCase()]||font['?']
 glyph.forEach((bits,i)=>{for(let j=0;j<7;j++)if(bits>>j&1)box(x+i*s,y+j*s,s,s)})
 x+=6*s
 }
}
function status(){
 const t=new Date()
 print(t.toTimeString().slice(0,5),null,1)
 for(let i=0;i<4;i++)box(2+i*3,7-2*i,2,2*i+2)
 box(82,1,14,1);box(82,8,14,1);box(82,1,1,8);box(95,1,1,8);box(96,3,2,4)
 for(let i=0;i<3;i++)box(84+4*i,3,3,4)
}
function footer(label,arrows=true){
 print(label.toUpperCase(),null,58)
 if(arrows)for(let i=0;i<4;i++){box(3+i,61-i,1,1+2*i);box(96-i,61-i,1,1+2*i)}
}
function sprite(rows,x,y,s=2){rows.forEach((line,j)=>[...line].forEach((v,i)=>{if(v==='1')box(x+i*s,y+j*s,s,s)}))}
function snakeLogo(){
 sprite(['              11111','             1111111','   11111     1111011','  1111111    1111111 1','  111 111    111   11','  111 111    111     1','  111 111    111',' 111  1111111111','111    11111111','1'],17,13)
 sprite(['    11','   1',' 11 11','1111111','1011111','1111111',' 11111',' 11 11'],70,16)
}
let app=0,mode='home',snake,food,dir,next,score,timer,context,note=-1,osc,lang=0,last='',until=0
function draw(){
 ctx.clearRect(0,0,100,66);ctx.fillStyle='#192816'
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===app))
 if(mode==='game'||mode==='pause'||mode==='end'){
 print(String(score),2,0);print(mode==='game'?'II':'',84,0);box(0,8,100,1)
 snake.forEach(([x,y])=>box(x*4,y*4+10,4,4))
 const [x,y]=food;box(x*4+1,10+y*4,2,4);box(x*4,11+y*4,4,2)
 if(mode!=='game'){
 ctx.clearRect(9,24,82,27)
 print(mode==='pause'?'ПАУЗА':snake.length===350?'ПОБЕДА':'КОНЕЦ ИГРЫ',null,28)
 print(mode==='pause'?'ПРОДОЛЖИТЬ':'ЕЩЁ РАЗ',null,40)
 }
 return
 }
 if(app===1&&mode==='edit'){
 print(['АБВ','ABC','123'][lang],2,0);print(input.value.length+'/160',54,0);box(0,9,100,1)
 const pos=input.selectionStart, start=Math.max(0,Math.floor(pos/16)-3)*16
 for(let i=0;i<4;i++)print(input.value.slice(start+i*16,start+i*16+16).toUpperCase(),2,13+i*11)
 box(2+pos%16*6,21+Math.floor((pos-start)/16)*11,5,1)
 footer('Готово',false);return
 }
 status()
 if(app===0){snakeLogo();print('Змейка',null,38,2);footer('Играть')}
 if(app===1){
 sprite(['1111111111111111','1100000000000011','1011000000001101','1000110000110001','1000001111000001','1000000000000001','1000000000000001','1000000000000001','1111111111111111'],34,14)
 print('SMS',null,37,2);footer(input.value?'Черновик':'Писать')
 }
 if(app===2){
 for(let i=0;i<19;i++){
 const h=mode==='play'?Math.round(3+8*Math.abs(Math.sin(i*.48+note))*tune[note][0]/660):[2,4,6,3,5,9,7,4,5,8,10,6,3,5,7,6,4,3,2][i]
 for(let j=0;j<h;j++)box(3+i*5,34-j*2,4,1)
 }
 print('NOKIA TUNE',null,43);footer(mode==='play'?'Стоп':'Слушать')
 }
}
function placeFood(){
 const occupied=new Set(snake.map(([x,y])=>y*25+x))
 const free=Array.from({length:350},(_,i)=>i).filter(i=>!occupied.has(i))
 const cell=free[Math.floor(Math.random()*free.length)]
 if(free.length)food=[cell%25,Math.floor(cell/25)]
}
function startGame(){
 snake=[[8,6],[7,6],[6,6],[5,6]]
 score=0;food=[17,6];dir=next=[1,0];resume()
}
function resume(){mode='game';timer=setTimeout(step,180)}
function step(){
 dir=next
 const x=snake[0][0]+dir[0],y=snake[0][1]+dir[1]
 const eat=x===food[0]&&y===food[1]
 if(x<0||x>=25||y<0||y>=14||snake.slice(0,eat?snake.length:-1).some(([a,b])=>x===a&&y===b)){
 mode='end'
 }else{
 snake.unshift([x,y])
 if(eat){score++;placeFood()}else snake.pop()
 if(snake.length===350)mode='end'
 else timer=setTimeout(step,Math.max(76,190-score*6))
 }
 draw()
}
const tune=[[659,1],[587,1],[370,2],[415,2],[554,1],[494,1],[294,2],[330,2],[494,1],[440,1],[277,2],[330,2],[440,4]]
function play(){
 context??=new AudioContext()
 context.resume();mode='play';note=-1
 function sound(){
 if(++note===tune.length){openApp(2);return}
 const [freq,length]=tune[note],duration=length*.15,t=context.currentTime
 osc=context.createOscillator()
 const gain=context.createGain()
 osc.type='square';osc.frequency.value=freq
 gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.065,t+.006)
 gain.gain.setTargetAtTime(0,t+duration-.035,.008)
 osc.connect(gain).connect(context.destination);osc.start();osc.stop(t+duration)
 draw();timer=setTimeout(sound,duration*1000)
 }
 sound()
}
function openApp(i){
 clearTimeout(timer)
 if(osc){osc.stop();osc=null}
 input.hidden=true;last='';mode='home';app=(i+3)%3;draw()
}
function edit(id){
 let p=input.selectionStart,end=input.selectionEnd
 if(id==='ok'||(id==='c'&&!input.value)){openApp(1);return}
 if(id==='#'){lang=(lang+1)%3;last=''}
 else if(['up','down','left','right'].includes(id)){
 p=Math.max(0,Math.min(input.value.length,p+(['up','left'].includes(id)?-1:1)))
 input.setSelectionRange(p,p);last=''
 }else if(id==='c'){
 input.setRangeText('',p===end?Math.max(0,p-1):p,end,'end');last=''
 }else{
 const chars=lang===2?id:id==='0'?' ':id==='*'?'.,!?+-/':id==='1'?letters[0]:(lang?latin:letters)[Number(id)-1]
 if(!chars)return
 let idx=0
 if(id===last&&Date.now()<until&&chars.length>1&&p){
 idx=(chars.indexOf(input.value[--p])+1)%chars.length
 }
 if(input.value.length-(end-p)<160)input.setRangeText(chars[idx],p,end,'end')
 last=id;until=Date.now()+850
 }
 draw()
}
const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}
function press(id){
 const el=document.querySelector('[data-id="'+id+'"]')
 if(el){el.classList.add('pressed');setTimeout(()=>el.classList.remove('pressed'),110)}
 if(mode==='edit'){edit(id);return}
 if(id==='c'){openApp(mode==='home'?0:app);return}
 if(app===0&&mode!=='home'){
 const d=dirs[({'2':'up','4':'left','6':'right','8':'down'})[id]||id]
 if(id==='ok'||id==='5'){
 if(mode==='game'){clearTimeout(timer);mode='pause'}
 else if(mode==='pause')resume()
 else startGame()
 }else if(d&&d[0]*dir[0]+d[1]*dir[1]===0)next=d
 }else if(id==='ok'||id==='5'){
 if(app===0)startGame()
 if(app===1){mode='edit';input.hidden=false;input.focus();input.setSelectionRange(input.value.length,input.value.length)}
 if(app===2)mode==='play'?openApp(2):play()
 }else if(['up','left','2','4'].includes(id))openApp(app-1)
 else if(['right','down','6','8'].includes(id))openApp(app+1)
 draw()
}
document.querySelectorAll('.key').forEach(el=>{
 el.onpointerdown=e=>e.preventDefault()
 el.onclick=()=>press(el.dataset.id)
})
input.oninput=()=>{last='';draw()}
input.onselect=draw
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
 if(e.key==='Escape'){openApp(mode==='home'?0:app);return}
 if(mode==='edit'&&e.key!=='Enter'){
 if(document.activeElement!==input)input.focus()
 last='';requestAnimationFrame(draw);return
 }
 const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'ok',' ':'ok',Backspace:'c',c:'c',C:'c'}
 let id=map[e.key]||(/^[0-9*#]$/.test(e.key)?e.key:null)
 if(!id)return
 if(id==='ok'&&e.target.matches('button:focus-visible'))return
 if(id==='ok'&&e.target.matches('.key:focus-visible'))id=e.target.dataset.id
 e.preventDefault()
 if(!e.repeat)press(id)
})
let origin
canvas.style.touchAction='none'
canvas.onpointerdown=e=>{origin=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)}
canvas.onpointerup=e=>{
 if(!origin)return
 const x=e.clientX-origin[0],y=e.clientY-origin[1];origin=null
 if(Math.max(Math.abs(x),Math.abs(y))>12)press(Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'down':'up')
 else if(mode==='edit')input.focus()
 else press('ok')
}
document.onvisibilitychange=()=>{if(document.hidden&&mode==='game')press('ok')}
setInterval(()=>{if(mode==='home')draw()},1000)
openApp(0)
