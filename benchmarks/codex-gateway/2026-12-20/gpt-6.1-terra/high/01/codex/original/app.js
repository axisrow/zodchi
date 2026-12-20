const content = document.querySelector('#screen-content');
const softLeft = document.querySelector('#soft-left');
const softRight = document.querySelector('#soft-right');
let mode = 'snake', timer, snake, food, direction, nextDirection, score, running = false, sms = '', audio, toneTimers = [];
const size = 12;
function setMode(next) {
  clearInterval(timer); running = false; stopTone(); mode = next;
  document.querySelectorAll('.feature').forEach(button => button.classList.toggle('active', button.dataset.mode === mode));
  if (mode === 'snake') resetSnake();
  if (mode === 'sms') renderSms();
  if (mode === 'tone') renderTone();
}
function resetSnake() {
  snake = [{x:5,y:5},{x:4,y:5},{x:3,y:5}]; direction = {x:1,y:0}; nextDirection = direction; score = 0; food = {x:9,y:5}; running = false;
  content.innerHTML = '<div class="screen-title">ЗМЕЙКА <span id="score">0</span></div><canvas id="game" width="120" height="84" aria-label="Игровое поле"></canvas><div class="screen-hint" id="game-hint">НАЖМИТЕ — ЧТОБЫ НАЧАТЬ</div>';
  softLeft.textContent = 'СТАРТ'; softRight.textContent = 'ЗАНОВО'; drawSnake();
}
function drawSnake() {
  const ctx = document.querySelector('#game').getContext('2d'); ctx.fillStyle = '#9db487'; ctx.fillRect(0,0,120,84); ctx.fillStyle = '#283f2e';
  snake.forEach(part => ctx.fillRect(part.x*10+1,part.y*7+1,8,5)); ctx.fillRect(food.x*10+2,food.y*7+1,6,5);
  document.querySelector('#score').textContent = score;
}
function tick() {
  direction = nextDirection; const head = {x:(snake[0].x+direction.x+size)%size,y:(snake[0].y+direction.y+size)%size};
  const eating = head.x === food.x && head.y === food.y;
  if (snake.slice(0, eating ? undefined : -1).some(p => p.x === head.x && p.y === head.y)) { clearInterval(timer); running = false; document.querySelector('#game-hint').textContent = 'ИГРА ОКОНЧЕНА · ЗАНОВО ↗'; softLeft.textContent = 'ЗАНОВО'; return; }
  snake.unshift(head); if (!eating) snake.pop(); else { score++; const free = []; for(let y=0;y<size;y++) for(let x=0;x<size;x++) if(!snake.some(p=>p.x===x&&p.y===y)) free.push({x,y}); if(!free.length){clearInterval(timer);running=false;document.querySelector('#game-hint').textContent='ПОБЕДА!';return;} food=free[Math.floor(Math.random()*free.length)]; } drawSnake();
}
function startSnake() { if(running) return; if(softLeft.textContent === 'ЗАНОВО') resetSnake(); running=true; softLeft.textContent='ПАУЗА'; document.querySelector('#game-hint').textContent='2 / 4 / 6 / 8 — УПРАВЛЕНИЕ'; timer=setInterval(tick,180); }
function turn(x,y) { if(mode !== 'snake') return; if(x !== -direction.x || y !== -direction.y) nextDirection={x,y}; if(!running) startSnake(); }
function renderSms() {
  content.innerHTML='<div class="screen-title">НОВОЕ СООБЩЕНИЕ</div><textarea maxlength="160" aria-label="Текст сообщения" placeholder="Напишите что-нибудь..."></textarea><div class="sms-count"><span id="count">0</span>/160</div><div class="screen-hint" id="sms-hint">ВАШЕ СООБЩЕНИЕ</div>';
  const field=content.querySelector('textarea'); field.value=sms; content.querySelector('#count').textContent=sms.length; field.addEventListener('input',()=>{sms=field.value;content.querySelector('#count').textContent=sms.length;}); softLeft.textContent='ГОТОВО'; softRight.textContent='ОЧИСТИТЬ';
}
function renderTone() { content.innerHTML='<div class="screen-title">NOKIA TUNE ♪</div><div class="wave">'+[16,28,40,22,44,32,18,38,26,42,20,30,14].map((h,i)=>`<i style="--h:${h}px;--d:${i*0.04}s"></i>`).join('')+'</div><div class="screen-hint" id="tone-hint">КЛАССИКА, КОТОРАЯ<br>ВСЕГДА С ВАМИ</div>'; softLeft.textContent='ИГРАТЬ'; softRight.textContent='СТОП'; }
function stopTone(){ toneTimers.forEach(clearTimeout); toneTimers=[]; if(audio){audio.close();audio=null;} }
function playTone(){ stopTone(); const AudioContext = window.AudioContext || window.webkitAudioContext; if(!AudioContext){document.querySelector('#tone-hint').textContent='ЗВУК НЕДОСТУПЕН';return;} audio=new AudioContext(); const notes=[659,587,370,415,554,494,294,330,494,440,277,330,440]; const durations=[.18,.18,.35,.35,.18,.18,.35,.35,.18,.18,.35,.35,.6]; let time=audio.currentTime+.05; notes.forEach((freq,i)=>{const osc=audio.createOscillator(), gain=audio.createGain();osc.type='square';osc.frequency.value=freq;gain.gain.setValueAtTime(.035,time);gain.gain.setValueAtTime(.035,time+durations[i]-.025);gain.gain.linearRampToValueAtTime(0,time+durations[i]);osc.connect(gain);gain.connect(audio.destination);osc.start(time);osc.stop(time+durations[i]);time+=durations[i]+.025;}); content.querySelector('.wave').classList.add('playing'); softLeft.textContent='ИГРАЕТ'; toneTimers.push(setTimeout(()=>{if(mode==='tone'){content.querySelector('.wave').classList.remove('playing');softLeft.textContent='ИГРАТЬ';}stopTone();},(time-audio.currentTime)*1000)); }
function select(){if(mode==='snake'){if(running){clearInterval(timer);running=false;softLeft.textContent='ПРОДОЛЖИТЬ';document.querySelector('#game-hint').textContent='ПАУЗА';}else startSnake();}else if(mode==='sms'){document.querySelector('#sms-hint').textContent=sms.trim()?'СООБЩЕНИЕ ГОТОВО ✓':'НАПИШИТЕ СООБЩЕНИЕ';}else playTone();}
function back(){if(mode==='snake'){clearInterval(timer);resetSnake();}else if(mode==='sms'){sms='';renderSms();}else{stopTone();renderTone();}}
document.querySelectorAll('.feature').forEach(button=>button.addEventListener('click',()=>setMode(button.dataset.mode)));
document.querySelector('[data-action="select"]').addEventListener('click',select);document.querySelector('[data-action="back"]').addEventListener('click',back);document.querySelector('[data-action="up"]').addEventListener('click',()=>turn(0,-1));
document.querySelectorAll('[data-key]').forEach(button=>button.addEventListener('click',()=>{const key=button.dataset.key;if(mode==='snake'){if(key==='2')turn(0,-1);if(key==='8')turn(0,1);if(key==='4')turn(-1,0);if(key==='6')turn(1,0);if(key==='5')select();}else if(mode==='sms'){sms=(sms+(key==='0'?' ':key)).slice(0,160);renderSms();}}));
document.addEventListener('keydown',event=>{if(event.target.tagName==='TEXTAREA')return;const dirs={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};if(dirs[event.key]&&mode==='snake'){event.preventDefault();turn(...dirs[event.key]);}else if(event.key==='Enter'){event.preventDefault();select();}else if(event.key==='Escape')back();});
setMode('snake');
