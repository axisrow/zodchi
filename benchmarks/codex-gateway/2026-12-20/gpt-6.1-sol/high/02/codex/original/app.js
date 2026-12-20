'use strict';
const $ = s => document.querySelector(s);
const canvas = $('#screen'), ctx = canvas.getContext('2d');
const ink = '#293f27', lcd = '#a6b981';
let mode = 'snake', sound = false, audio, playing = false, paused = false, dead = false;
let snake, food, direction, nextDirection, score = 0, best = 0, timer, tunePlaying = false, tuneTimer, noteIndex = 0, activeOscillators = [], lastTap = null, toastTimer;
try { best = Number(localStorage.getItem('nokia3310-best')) || 0; } catch {}
$('#best-score').textContent = String(best).padStart(3, '0');
const melody = [[76,150],[74,150],[66,300],[68,300],[73,150],[71,150],[62,300],[64,300],[71,150],[69,150],[61,300],[64,300],[69,600],[0,200]];
function text(str,x,y,size=9,align='left') {ctx.fillStyle=ink;ctx.font=`bold ${size}px monospace`;ctx.textAlign=align;ctx.fillText(str,x,y);}
function line(x,y,w,h=1){ctx.fillStyle=ink;ctx.fillRect(x,y,w,h);}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),2700);}
function audioContext(){if(!audio)audio=new(window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume();return audio;}
function beep(freq=880,duration=.06,volume=.025){if(!sound)return;try{const a=audioContext(),o=a.createOscillator(),g=a.createGain();o.type='square';o.frequency.value=freq;g.gain.setValueAtTime(volume,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+duration);o.connect(g);g.connect(a.destination);o.start();o.stop(a.currentTime+duration);activeOscillators.push(o);o.onended=()=>{activeOscillators=activeOscillators.filter(v=>v!==o);o.disconnect();g.disconnect();};}catch{toast('Ваш браузер не поддерживает звук');}}
function setSound(value){sound=value;$('#sound-toggle').setAttribute('aria-pressed',String(value));$('#sound-label').textContent=value?'Звук включён':'Звук выключен';if(!value)activeOscillators.forEach(o=>{try{o.stop();}catch{}});}
$('#sound-toggle').addEventListener('click',()=>{setSound(!sound);if(sound)beep();});
function chrome(){ctx.fillStyle=lcd;ctx.fillRect(0,0,168,116);for(let i=0;i<4;i++)line(5+i*3,11-i*2,2,3+i*2);text('NOKIA',26,13,8);const d=new Date();text(`${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`,116,13,8);ctx.strokeStyle=ink;ctx.lineWidth=1;ctx.strokeRect(140.5,5.5,20,8);line(161,8,2,4);for(let i=0;i<4;i++)line(143+i*4,8,3,4);}
function draw(){chrome();if(mode==='snake')drawSnake();else if(mode==='sms')drawSMS();else drawTune();}
function drawSnake(){
 if(playing||dead){text('SCORE '+String(score).padStart(3,'0'),5,27,8);text('HI '+String(best).padStart(3,'0'),163,27,8,'right');ctx.strokeStyle=ink;ctx.strokeRect(3.5,32.5,160,65);snake.forEach((s,i)=>{line(5+s.x*5,34+s.y*5,4,4);if(i===0){ctx.fillStyle=lcd;ctx.fillRect(6+s.x*5,35+s.y*5,1,1);}});line(5+food.x*5,34+food.y*5,4,4);if(paused||dead){ctx.fillStyle=lcd;ctx.fillRect(26,49,116,29);text(dead?'GAME OVER':'PAUSED',84,61,12,'center');text(dead?'TRY AGAIN?':'PRESS TO RESUME',84,73,7,'center');}text(dead?'Retry':paused?'Continue':'Pause',84,110,9,'center');
 }else{text('SNAKE II',84,39,19,'center');text('THE ORIGINAL TIME KILLER',84,51,6,'center');const body=[[42,73],[48,73],[54,73],[60,73],[60,79],[60,85],[66,85],[72,85],[78,85],[84,85],[90,85],[96,85],[96,79],[96,73],[102,73],[108,73]];body.forEach(([x,y])=>line(x,y,5,5));ctx.fillStyle=lcd;ctx.fillRect(111,74,1,1);line(124,76,4,4);text('Play',84,110,10,'center');}
}
function drawSMS(){const value=$('#sms-input').value;text('Write message',5,29,10);text(`${value.length}/160`,162,29,7,'right');line(5,34,158);ctx.font='9px monospace';ctx.textAlign='left';ctx.fillStyle=ink;const rows=[''];for(const ch of value){let row=rows.length-1;if(ch==='\n'||ctx.measureText(rows[row]+ch).width>151){rows.push(ch==='\n'?'':ch);}else rows[row]+=ch;}const visible=rows.slice(-5);visible.forEach((v,i)=>text(v,6,46+i*10,9));if(!value)text('Your message_',6,47,9);text('Send',84,110,9,'center');}
function drawTune(){text('Nokia Tune',84,33,13,'center');text('MONOPHONIC / 13 NOTES',84,45,6,'center');for(let i=0;i<25;i++){const height=tunePlaying?5+Math.round(Math.abs(Math.sin(i*.65+noteIndex*1.1))*27+Math.abs(Math.cos(i+noteIndex))*7):3+Math.round(Math.abs(Math.sin(i*.6))*9);for(let y=0;y<height;y+=4)line(10+i*6,88-y,4,3);}text(tunePlaying?'Stop':'Listen',84,110,9,'center');}
function selectMode(value){if(value!==mode){clearInterval(timer);playing=false;paused=false;dead=false;stopTune();lastTap=null;}mode=value;document.querySelectorAll('.feature').forEach(el=>{const selected=el.dataset.mode===mode;el.classList.toggle('active',selected);el.querySelector('button').setAttribute('aria-expanded',String(selected));});updateGameButton();draw();}
document.querySelectorAll('[data-select]').forEach(b=>b.addEventListener('click',()=>{selectMode(b.dataset.select);beep();}));
function placeFood(){const free=[];for(let y=0;y<12;y++)for(let x=0;x<31;x++)if(!snake.some(s=>s.x===x&&s.y===y))free.push({x,y});if(!free.length){endGame(true);return;}food=free[Math.floor(Math.random()*free.length)];}
function startGame(){stopTune();clearInterval(timer);snake=[{x:12,y:6},{x:11,y:6},{x:10,y:6},{x:9,y:6}];direction={x:1,y:0};nextDirection={...direction};score=0;dead=false;playing=true;paused=false;placeFood();timer=setInterval(tick,140);updateGameButton();draw();}
function tick(){if(!playing||paused)return;direction={...nextDirection};const head={x:snake[0].x+direction.x,y:snake[0].y+direction.y};const eating=head.x===food.x&&head.y===food.y;const collision=snake.slice(0,eating?undefined:-1).some(s=>s.x===head.x&&s.y===head.y);if(head.x<0||head.x>=31||head.y<0||head.y>=12||collision){endGame();return;}snake.unshift(head);if(eating){score+=10;beep(1100,.07);if(score>best){best=score;$('#best-score').textContent=String(best).padStart(3,'0');try{localStorage.setItem('nokia3310-best',String(best));}catch{}}placeFood();}else snake.pop();draw();}
function endGame(won=false){playing=false;dead=true;clearInterval(timer);beep(180,.2);updateGameButton();draw();if(won)toast('Невероятно! Всё поле заполнено.');}
function updateGameButton(){$('#game-action').innerHTML=`${playing?(paused?'Продолжить':'Пауза'):dead?'Ещё раз':'Начать игру'} <span>${playing&&!paused?'Ⅱ':'↗'}</span>`;$('.status-dot').textContent=playing?(paused?'ПАУЗА':'В ИГРЕ'):dead?'ЕЩЁ ПО ОДНОЙ?':'ГОТОВЫ К ИГРЕ';}
function gameAction(){if(!playing)startGame();else{paused=!paused;updateGameButton();draw();}}
$('#game-action').addEventListener('click',gameAction);
function turn(x,y){if(mode!=='snake')return;if(!playing){if(dead||!snake)startGame();else return;}if(paused)return;if(direction.x+x===0&&direction.y+y===0)return;nextDirection={x,y};}
function stopTune(){clearTimeout(tuneTimer);tunePlaying=false;activeOscillators.forEach(o=>{try{o.stop();}catch{}});$('#tune-action').innerHTML='Послушать <span>▶</span>';}
function playNote(){if(!tunePlaying)return;const [note,duration]=melody[noteIndex%melody.length];if(note)beep(440*2**((note-69)/12),duration/1000*.86,.035);draw();noteIndex++;tuneTimer=setTimeout(()=>{if(noteIndex>=melody.length){stopTune();draw();}else playNote();},duration);}
function tuneAction(){if(tunePlaying){stopTune();draw();return;}setSound(true);tunePlaying=true;noteIndex=0;$('#tune-action').innerHTML='Остановить <span>■</span>';playNote();}
$('#tune-action').addEventListener('click',tuneAction);
function updateSMS(){lastTap=null;$('#sms-count').textContent=`${$('#sms-input').value.length} / 160`;if(mode==='sms')draw();}
$('#sms-input').addEventListener('input',updateSMS);
function sendSMS(){if(!$('#sms-input').value.trim()){toast('Сначала напишите сообщение');$('#sms-input').focus();return;}toast('Сообщение отправлено. Поностальгировали ♥');beep(1200,.12);$('#sms-input').value='';updateSMS();}
$('#send-sms').addEventListener('click',sendSMS);
const letters={'1':'. ,!?1','2':'abc2','3':'def3','4':'ghi4','5':'jkl5','6':'mno6','7':'pqrs7','8':'tuv8','9':'wxyz9','0':' 0','*':'+*','#':'#'};
function pressKey(key){beep(650+(Number(key)||0)*35);if(mode==='snake'){const moves={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]};if(moves[key])turn(...moves[key]);if(key==='5')gameAction();return;}if(mode==='ringtone'){if(key==='5')tuneAction();return;}const field=$('#sms-input'),now=Date.now(),chars=letters[key];if(!chars)return;const cycle=lastTap&&lastTap.key===key&&now-lastTap.time<850;let index=cycle?(lastTap.index+1)%chars.length:0;if(cycle)field.value=field.value.slice(0,-1)+chars[index];else if(field.value.length<160)field.value+=chars[index];else return;$('#sms-count').textContent=`${field.value.length} / 160`;lastTap={key,time:now,index};draw();}
document.querySelectorAll('[data-key]').forEach(b=>b.addEventListener('click',()=>pressKey(b.dataset.key)));
$('#soft-key').addEventListener('click',()=>{beep();if(mode==='snake')gameAction();else if(mode==='sms')sendSMS();else tuneAction();});
$('#back-key').addEventListener('click',()=>{beep();if(mode==='sms'){$('#sms-input').value=$('#sms-input').value.slice(0,-1);updateSMS();}else if(mode==='ringtone'){stopTune();draw();}else{clearInterval(timer);playing=false;dead=false;paused=false;snake=null;updateGameButton();draw();}});
$('#nav-up').addEventListener('click',()=>{if(mode==='snake'&&playing)turn(0,-1);else selectMode(['snake','sms','ringtone'][(['snake','sms','ringtone'].indexOf(mode)+2)%3]);});
$('#nav-down').addEventListener('click',()=>{if(mode==='snake'&&playing)turn(0,1);else selectMode(['snake','sms','ringtone'][(['snake','sms','ringtone'].indexOf(mode)+1)%3]);});
$('#power').addEventListener('click',()=>{stopTune();clearInterval(timer);playing=false;dead=false;snake=null;selectMode('snake');toast('Nokia 3310. Снова на связи.');});
$('.wordmark').addEventListener('click',e=>{e.preventDefault();selectMode('snake');});
document.addEventListener('keydown',e=>{if(e.target.matches('textarea,input')||e.ctrlKey||e.metaKey||e.altKey)return;const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};if(arrows[e.key]&&mode==='snake'){e.preventDefault();turn(...arrows[e.key]);}else if(e.key===' '&&mode==='snake'&&e.target===document.body){e.preventDefault();gameAction();}else if(/^[0-9*#]$/.test(e.key)){pressKey(e.key);const b=document.querySelector(`[data-key="${e.key}"]`);b.classList.add('pressed');setTimeout(()=>b.classList.remove('pressed'),130);}});
let touchStart;canvas.addEventListener('touchstart',e=>{touchStart={x:e.touches[0].clientX,y:e.touches[0].clientY};},{passive:true});canvas.addEventListener('touchend',e=>{if(!touchStart||mode!=='snake')return;const x=e.changedTouches[0].clientX-touchStart.x,y=e.changedTouches[0].clientY-touchStart.y;if(Math.max(Math.abs(x),Math.abs(y))>12){if(Math.abs(x)>Math.abs(y))turn(Math.sign(x),0);else turn(0,Math.sign(y));}touchStart=null;},{passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(playing){paused=true;updateGameButton();}stopTune();}draw();});
setInterval(()=>{if(!playing&&!tunePlaying)draw();},10000);
draw();
