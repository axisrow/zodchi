const content = document.querySelector('#screen-content');
const leftSoft = document.querySelector('#left-soft');
const rightSoft = document.querySelector('#right-soft');
const guide = document.querySelector('#guide-text');
let mode = 'snake', timer = null, game = null, sms = '', sent = false, audio = null, playing = false, audioTimer = null, frame = null, voices = [], noteIndex = 0;
let best = 0;
try { best = Number(localStorage.getItem('3310-best')) || 0; sms = localStorage.getItem('3310-sms') || ''; } catch {}
const guides = {
 snake: 'Нажмите синюю кнопку, чтобы начать.<br>Управляйте клавишами <kbd>↑</kbd> <kbd>←</kbd> <kbd>↓</kbd> <kbd>→</kbd><br>или кнопками 2, 4, 6, 8 на телефоне.',
 sms: 'Пишите прямо на экране или нажимайте кнопки телефона повторно для выбора буквы. Синяя кнопка — сохранить SMS. C — удалить символ.',
 ringtone: 'Нажмите синюю кнопку, чтобы услышать Nokia Tune. Пиксели двигаются в такт мелодии. Повторное нажатие остановит звук.'
};
function clock() { document.querySelector('#screen-clock').textContent = new Date().toLocaleTimeString('ru-RU', {hour:'2-digit',minute:'2-digit'}); }
clock(); setInterval(clock, 10000);
function stopAudio() { playing = false; clearTimeout(audioTimer); cancelAnimationFrame(frame); voices.forEach(v => {try {v.stop();} catch {}}); voices = []; }
function setMode(next) {
 clearInterval(timer); stopAudio(); mode = next; game = null; sent = false; lastKey = ''; document.querySelectorAll('.feature').forEach(el => {el.classList.toggle('active', el.dataset.mode === mode); el.setAttribute('aria-pressed', String(el.dataset.mode === mode));});
 guide.innerHTML = guides[mode]; rightSoft.textContent = mode === 'sms' ? 'Стереть' : 'Назад';
 if(mode === 'snake') { leftSoft.textContent = 'Играть'; content.innerHTML = '<div class="lcd-title">Змейка II</div><div class="pixel-snake">▪▪▪▪┐<br>　　▪┘</div><div class="lcd-small">Рекорд: '+best+'</div>'; }
 if(mode === 'sms') renderSMS();
 if(mode === 'ringtone') { leftSoft.textContent = 'Играть'; content.innerHTML = '<div class="tune-title">♪ Nokia Tune</div><canvas class="tune-bars" width="168" height="45" aria-label="Визуализатор мелодии"></canvas><div class="tune-state">Классика с 1994 года</div>'; drawBars(); }
}
function startGame() {
 clearInterval(timer); game = {snake:[{x:7,y:6},{x:6,y:6},{x:5,y:6}],dir:{x:1,y:0},next:{x:1,y:0},score:0,paused:false,over:false}; placeFood();
 content.innerHTML = '<div class="game-score"><span id="score">СЧЁТ 0</span><span>РЕКОРД '+best+'</span></div><canvas width="168" height="78" aria-label="Игровое поле Змейки"></canvas>'; leftSoft.textContent = 'Пауза'; drawGame(); timer = setInterval(tick, 155);
}
function placeFood() { const free=[]; for(let y=0;y<13;y++)for(let x=0;x<28;x++)if(!game.snake.some(p=>p.x===x&&p.y===y))free.push({x,y}); game.food = free[Math.floor(Math.random()*free.length)]; }
function tick() {
 if(!game || game.paused || game.over)return; game.dir = game.next; const head={x:game.snake[0].x+game.dir.x,y:game.snake[0].y+game.dir.y}; const eating=head.x===game.food.x&&head.y===game.food.y;
 if(head.x<0||head.x>=28||head.y<0||head.y>=13||game.snake.slice(0,eating?undefined:-1).some(p=>p.x===head.x&&p.y===head.y)){endGame();return;}
 game.snake.unshift(head); if(eating){game.score+=10; if(game.snake.length===364){endGame(true);return;}placeFood();}else game.snake.pop(); drawGame();
}
function drawGame(){const canvas=content.querySelector('canvas');if(!canvas||!game)return;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,168,78);ctx.fillStyle='#283923';game.snake.forEach((p,i)=>{ctx.fillRect(p.x*6,p.y*6,5,5);if(i===0){ctx.fillStyle='#a8b77c';ctx.fillRect(p.x*6+2,p.y*6+1,1,1);ctx.fillStyle='#283923';}});if(game.food){ctx.fillRect(game.food.x*6+1,game.food.y*6,3,5);ctx.fillRect(game.food.x*6,game.food.y*6+1,5,3);}document.querySelector('#score').textContent='СЧЁТ '+game.score;}
function endGame(won=false){game.over=true;clearInterval(timer);if(game.score>best){best=game.score;try{localStorage.setItem('3310-best',best);}catch{}}leftSoft.textContent='Ещё раз';content.insertAdjacentHTML('beforeend','<div class="game-overlay">'+(won?'Вы победили!':'Игра окончена')+'<small>Счёт: '+game.score+' · Рекорд: '+best+'</small></div>');}
function direction(x,y){if(!game||game.over)return;if(game.dir.x!==-x||game.dir.y!==-y)game.next={x,y};}
function togglePause(){game.paused=!game.paused;leftSoft.textContent=game.paused?'Дальше':'Пауза';content.querySelector('.game-overlay')?.remove();if(game.paused)content.insertAdjacentHTML('beforeend','<div class="game-overlay">Пауза<small>Никуда не спешим.</small></div>');}
function renderSMS(){leftSoft.textContent='Сохран.';content.innerHTML='<textarea id="sms-text" maxlength="160" aria-label="Текст SMS" placeholder="Привет! Ты где?" spellcheck="false"></textarea><div class="sms-count"></div>';const area=document.querySelector('#sms-text');area.value=sms;updateCount();area.addEventListener('input',()=>{sms=area.value;sent=false;lastKey='';updateCount();saveDraft();});}
function updateCount(){content.querySelector('.sms-count').textContent=sms.length+'/160';leftSoft.textContent='Сохран.';}
function saveDraft(){try{localStorage.setItem('3310-sms',sms);}catch{}}
let lastKey='', lastTap=0, tapIndex=0;
const letters={'1':'.,!?1','2':'абвг2','3':'деёжз3','4':'ийкл4','5':'мноп5','6':'рсту6','7':'фхцч7','8':'шщъы8','9':'ьэюя9','0':' 0','*':'*+-','#':'#'};
function typeKey(key){if(sent){sent=false;renderSMS();}const area=content.querySelector('textarea');const now=Date.now();let start=area.selectionStart,end=area.selectionEnd;if(lastKey===key&&now-lastTap<900&&start===end&&start>0){tapIndex=(tapIndex+1)%letters[key].length;start--;}else tapIndex=0;const next=sms.slice(0,start)+letters[key][tapIndex]+sms.slice(end);if(next.length<=160){sms=next;area.value=sms;area.setSelectionRange(start+1,start+1);updateCount();saveDraft();}lastTap=now;lastKey=key;}
const tune=[[76,.16],[74,.16],[66,.32],[68,.32],[73,.16],[71,.16],[62,.32],[64,.32],[71,.16],[69,.16],[61,.32],[64,.32],[69,.64],[0,.7]];
async function playTune(){if(playing){stopAudio();leftSoft.textContent='Играть';content.querySelector('.tune-state').textContent='Мелодия на паузе';drawBars();return;}try{audio ||= new (window.AudioContext||window.webkitAudioContext)();await audio.resume();if(mode!=='ringtone')return;playing=true;leftSoft.textContent='Стоп';content.querySelector('.tune-state').textContent='Сейчас играет · Nokia Tune';noteIndex=0;playNote();animateBars();}catch{content.querySelector('.tune-state').textContent='Звук недоступен';}}
function playNote(){if(!playing)return;const [note,duration]=tune[noteIndex%tune.length];if(note){const osc=audio.createOscillator(),gain=audio.createGain();osc.type='square';osc.frequency.value=440*2**((note-69)/12);gain.gain.setValueAtTime(0,audio.currentTime);gain.gain.linearRampToValueAtTime(.035,audio.currentTime+.008);gain.gain.setValueAtTime(.035,audio.currentTime+duration*.75);gain.gain.linearRampToValueAtTime(0,audio.currentTime+duration*.95);osc.connect(gain);gain.connect(audio.destination);osc.start();osc.stop(audio.currentTime+duration);voices.push(osc);osc.onended=()=>{voices=voices.filter(v=>v!==osc);osc.disconnect();gain.disconnect();};}noteIndex++;audioTimer=setTimeout(playNote,duration*1000);}
function drawBars(){const canvas=content.querySelector('.tune-bars');if(!canvas)return;const ctx=canvas.getContext('2d');ctx.clearRect(0,0,168,45);ctx.fillStyle='#283923';for(let i=0;i<21;i++){const height=playing?Math.max(1,Math.floor((Math.sin(i*.65+performance.now()/150)+1)*3+Math.sin(noteIndex+i)*2+2)):Math.floor(Math.sin(i*.7)*2+3);for(let y=0;y<height;y++)ctx.fillRect(i*8+1,42-y*5,5,3);}}
function animateBars(){if(!playing)return;drawBars();frame=requestAnimationFrame(animateBars);}
function select(){if(mode==='snake'){if(!game||game.over)startGame();else togglePause();}if(mode==='ringtone')playTune();if(mode==='sms'){if(sent){sent=false;renderSMS();return;}if(!sms.trim()){content.querySelector('textarea').focus();return;}saveDraft();sent=true;content.innerHTML='<div class="lcd-title">✓ Сохранено</div><div class="lcd-small">SMS в памяти телефона<br>'+sms.length+' из 160 символов<br>Только на этом устройстве</div>';leftSoft.textContent='Изменить';}}
function back(){if(mode==='sms'){if(sent){sent=false;renderSMS();return;}const area=content.querySelector('textarea');let a=area.selectionStart,b=area.selectionEnd;if(a===b)a=Math.max(0,a-1);sms=sms.slice(0,a)+sms.slice(b);area.value=sms;area.setSelectionRange(a,a);lastKey='';updateCount();saveDraft();}else setMode(mode);}
document.querySelectorAll('.feature').forEach(el=>el.addEventListener('click',()=>setMode(el.dataset.mode)));
document.querySelector('#select-key').addEventListener('click',select);document.querySelector('#back-key').addEventListener('click',back);
document.querySelector('#up-key').addEventListener('click',()=>{if(mode==='snake')direction(0,-1);else if(mode==='sms')content.querySelector('textarea')?.focus();});document.querySelector('#down-key').addEventListener('click',()=>{if(mode==='snake')direction(0,1);else if(mode==='sms')content.querySelector('textarea')?.focus();});
document.querySelectorAll('[data-key]').forEach(el=>el.addEventListener('click',()=>{const key=el.dataset.key;if(mode==='sms')typeKey(key);else if(mode==='snake'){const dirs={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]};if(dirs[key])direction(...dirs[key]);if(key==='5')select();}else if(key==='5')select();}));
document.addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA')return;const dirs={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]};if(mode==='snake'&&dirs[e.key]){e.preventDefault();direction(...dirs[e.key]);}else if((e.key===' '||e.key==='Enter')&&e.target.tagName!=='BUTTON'&&e.target.tagName!=='A'){e.preventDefault();select();}else if(e.key==='Escape')back();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(game&&!game.over&&!game.paused)togglePause();if(playing){stopAudio();leftSoft.textContent='Играть';content.querySelector('.tune-state').textContent='Мелодия на паузе';drawBars();}}});
setMode('snake');
