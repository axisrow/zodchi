const $=s=>document.querySelector(s), canvas=$('#screen'), ctx=canvas.getContext('2d'), sms=$('#sms');
const ink='#26391e';ctx.fillStyle=ink;
let mode='snake',state='ready',body,dir,next,food,score,timer,record=0;
try{record=Number(localStorage.getItem('3310-record'))||0}catch(e){}
const labels=['','.,?!','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz'];
for(const k of ['1','2','3','4','5','6','7','8','9','*','0','#']){
 const b=document.createElement('button');b.dataset.key=k;b.innerHTML='<b>'+k+'</b><small>'+(k==='0'?'+':k==='*'?'':k==='#'?'↑':labels[k])+'</small>';$('#keys').append(b);
}
function header(a,b){$('#status').innerHTML='<span>'+a+'</span><span>'+b+'</span>'}
function clear(){ctx.clearRect(0,0,108,53);$('#caption').textContent=''}
function rect(x,y,w,h){ctx.fillRect(x,y,w,h)}
function reset(){clearInterval(timer);score=0;state='ready';dir=next=[1,0];body=[[15,5],[14,5],[13,5],[12,5],[11,5],[11,6],[11,7],[11,8],[10,8],[9,8],[8,8],[7,8],[6,8],[6,7],[6,6],[6,5],[6,4],[6,3],[5,3],[4,3],[3,3]];food=[21,3];drawSnake()}
function drawSnake(){clear();header('Счёт: '+score,'Рекорд: '+record);rect(0,0,108,1);rect(0,52,108,1);rect(0,1,1,51);rect(107,1,1,51);
 body.forEach(([x,y],i)=>{let a=2+x*4,b=2+y*4;rect(a,b,4,4);if(i===0){ctx.clearRect(a+1+dir[0],b+1+dir[1],1,1)}else if(i%2===0)ctx.clearRect(a+1,b+1,1,1)});
 if(food){let x=2+food[0]*4,y=2+food[1]*4;rect(x,y,4,4);rect(x-1,y+1,6,2);rect(x+2,y-2,1,2);rect(x+3,y-2,1,1);ctx.clearRect(x+1,y+1,1,1)}
 $('#caption').textContent=({paused:'Пауза',over:'Игра окончена',won:'Победа!'})[state]||'';
 $('#action').textContent=({ready:'Старт',playing:'Пауза',paused:'Далее',over:'Снова',won:'Снова'})[state];
}
function tick(){dir=next;const p=[body[0][0]+dir[0],body[0][1]+dir[1]],eat=p[0]===food[0]&&p[1]===food[1];
 if(p[0]<0||p[0]>=26||p[1]<0||p[1]>=12||body.slice(0,eat?body.length:-1).some(q=>q[0]===p[0]&&q[1]===p[1])){state='over';clearInterval(timer);drawSnake();return}
 body.unshift(p);if(!eat)body.pop();else{score+=10;record=Math.max(record,score);try{localStorage.setItem('3310-record',record)}catch(e){}const free=[];for(let x=0;x<26;x++)for(let y=0;y<12;y++)if(!body.some(q=>q[0]===x&&q[1]===y))free.push([x,y]);food=free[Math.floor(Math.random()*free.length)];if(!food){state='won';clearInterval(timer)}}drawSnake()
}
function play(){if(state==='playing'){clearInterval(timer);state='paused'}else{if(state==='over'||state==='won')reset();state='playing';timer=setInterval(tick,220)}drawSnake()}
const letters=[' 0','.,?!1','абвг2','дежз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'];
let last='',lastTime=0,cycle=0,upper=false,latin=false,sent=false;
function drawSms(){clear();header(latin?(upper?'ABC':'abc'):(upper?'АБВ':'абв'),(160-sms.value.length)+'/160');$('#action').textContent=sent?'Новое SMS':'Отправить';if(sent)$('#caption').textContent='SMS отправлено ✓'}
function edit(k){if(sent){sent=false;sms.value='';last=''}let a=sms.selectionStart,b=sms.selectionEnd;
 if(k==='clear'){last='';sms.setRangeText('',a===b?Math.max(0,a-1):a,b,'end')}
 else if(k==='#'){upper=!upper;last=''}else if(k==='*'){latin=!latin;last=''}else if(/^\d$/.test(k)){
 const chars=latin&&Number(k)>1?labels[k]+k:letters[k],now=Date.now();if(last===k&&now-lastTime<900&&a===b&&a>0){cycle=(cycle+1)%chars.length;a--}else cycle=0;
 if(sms.value.length-(b-a)<160){let c=chars[cycle];sms.setRangeText(upper?c.toUpperCase():c,a,b,'end');last=k;lastTime=now;sms.scrollTop=sms.scrollHeight}}
 drawSms()}
sms.addEventListener('input',()=>{last='';sent=false;drawSms()});sms.addEventListener('click',()=>{last='';if(sent){sent=false;sms.value='';drawSms()}});
const tune=[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
let audio,osc,ringTimer,frame,playing=false,note=0,started=0,volume=.18;
function bars(t=0){clear();header('Nokia Tune','♪ '+Math.round(volume*50));for(let i=0;i<18;i++){const h=Math.round(4+Math.abs(Math.sin(i*.65+t*.005))*Math.abs(Math.cos(i*.28+t*.003))*35);for(let y=0;y<h;y+=3)rect(1+i*6,42-y,4,2)}rect(1,49,106,1);if(playing)rect(1,48,Math.min(106,Math.floor((performance.now()-started)/3120*106)),3);$('#action').textContent=playing?'Стоп':'Играть';if(playing)frame=requestAnimationFrame(bars)}
function stopRing(){playing=false;clearTimeout(ringTimer);cancelAnimationFrame(frame);if(osc){try{osc.stop()}catch(e){}osc=null}if(mode==='ring')bars()}
function sound(){if(!playing)return;if(note>=tune.length){stopRing();return}const [pitch,length]=tune[note++],duration=length*.13;const now=audio.currentTime,g=audio.createGain();osc=audio.createOscillator();osc.type='square';osc.frequency.value=440*2**((pitch-69)/12);g.gain.setValueAtTime(.001,now);g.gain.linearRampToValueAtTime(volume,now+.008);g.gain.setValueAtTime(volume,now+duration*.72);g.gain.exponentialRampToValueAtTime(.001,now+duration*.94);osc.connect(g);g.connect(audio.destination);osc.start();osc.stop(now+duration);ringTimer=setTimeout(sound,duration*1000)}
function toggleRing(){if(playing){stopRing();return}try{audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();playing=true;started=performance.now();note=0;sound();bars()}catch(e){stopRing();$('#caption').textContent='Звук недоступен'}}
function select(m){clearInterval(timer);if(mode==='snake'&&state==='playing')state='paused';stopRing();mode=m;last='';document.querySelectorAll('.mode').forEach(b=>{b.classList.toggle('active',b.dataset.mode===m);b.setAttribute('aria-pressed',String(b.dataset.mode===m))});canvas.hidden=m==='sms';$('#message').hidden=m!=='sms';$('#hint').textContent=({snake:'Стрелки или 2, 4, 6, 8 — движение. Enter — старт и пауза.',sms:'Печатайте на клавиатуре или нажимайте цифры несколько раз. * — язык, # — регистр, C — удалить.',ring:'Enter — воспроизведение и остановка. ↑ ↓ — громкость.'})[m];if(m==='snake')drawSnake();else if(m==='sms')drawSms();else bars()}
function press(k){if(mode==='snake'){if(k==='ok'||k==='5')play();else if(k==='clear')reset();else{const d=({'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1],up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]})[k];if(d&&state!=='over'&&state!=='won'&&d[0]!==-dir[0]||d&&state!=='over'&&state!=='won'&&d[1]!==-dir[1]){next=d;if(state!=='playing')play()}}}
 else if(mode==='sms'){if(k==='ok'){if(sent){sent=false;sms.value='';drawSms()}else if(sms.value.trim()){sent=true;last='';drawSms()}else{sms.focus();$('#caption').textContent='Введите текст'}}else if(k==='up'||k==='down'){const p=Math.max(0,Math.min(sms.value.length,sms.selectionStart+(k==='up'?-1:1)));sms.setSelectionRange(p,p);last=''}else edit(k)}
 else if(k==='ok'||k==='5')toggleRing();else if(k==='clear')stopRing();else if(['up','down','2','8'].includes(k)){volume=Math.max(.02,Math.min(.2,volume+(['up','2'].includes(k)?.02:-.02)));if(!playing)bars()}}
document.querySelectorAll('.mode').forEach(b=>b.onclick=()=>{select(b.dataset.mode);b.blur()});document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>{press(b.dataset.key);b.blur()});$('#action').onclick=()=>{press('ok');$('#action').blur()};
document.addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey)return;if(e.target===sms){if(e.key==='Escape'){sms.blur();return}if(e.key!=='Enter'||e.shiftKey)return}if(e.target.tagName==='BUTTON'&&(e.key==='Enter'||e.key===' '))return;
 let k=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'ok',' ':'ok',Escape:'clear',Backspace:'clear'})[e.key];if(mode==='sms'&&e.key.length===1){if(sent){sms.value='';sent=false}sms.focus();return}if(!k&&/^[0-9*#]$/.test(e.key))k=e.key;if(!k)return;e.preventDefault();if(e.repeat&&k==='ok')return;press(k);const button=document.querySelector('[data-key="'+k+'"]');if(button){button.classList.add('pressed');setTimeout(()=>button.classList.remove('pressed'),110)}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(mode==='snake'&&state==='playing')play();if(playing)stopRing()}});reset();select('snake');
