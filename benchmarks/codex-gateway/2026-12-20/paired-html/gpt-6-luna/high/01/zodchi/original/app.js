const app = document.querySelector('#app');
const state = { view: 'home', score: 0, running: false, over: false, snake: [{x:7,y:6},{x:6,y:6},{x:5,y:6}], food: {x:10,y:6}, direction: 'right', nextDirection: 'right', messages: [], playing: false, audio: null, timer: null };
const W = 15, H = 12;
const labels = {home:'Главное меню', snake:'Змейка', sms:'Сообщения', tune:'Рингтон'};

function shell(content) {
  app.innerHTML = `<section class="phone" aria-label="Телефон Nokia 3310"><div class="display"><div class="status"><span>▰ NOKIA</span><span>◖ ▰ 12:48</span></div>${content}<div class="softkeys"><button data-view="home">Меню</button><span>Выбор</span><button data-view="home">Назад</button></div></div><div class="navpad" aria-label="Навигация"><button class="up" data-dir="up" aria-label="Вверх">▲</button></div><div class="navpad"><button class="left" data-dir="left" aria-label="Влево">◀</button><button class="center" data-view="home">OK</button><button class="right" data-dir="right" aria-label="Вправо">▶</button></div><div class="navpad"><button class="down" data-dir="down" aria-label="Вниз">▼</button></div><div class="keypad"><button data-view="sms">1<small>.,?!</small></button><button data-view="sms">2<small>ABC</small></button><button data-view="sms">3<small>DEF</small></button><button data-view="snake">4<small>GHI</small></button><button data-view="snake">5<small>JKL</small></button><button data-view="tune">6<small>MNO</small></button><button data-view="home">7<small>PQRS</small></button><button data-view="home">8<small>TUV</small></button><button data-view="home">9<small>WXYZ</small></button></div></section>`;
}
function home() { return `<h1 class="screen-title">${labels.home}</h1><p class="screen-copy">Выберите функцию:</p><div class="menu"><button data-view="snake">▣ Змейка<span>Классическая игра</span></button><button data-view="sms">✉ SMS<span>Новое сообщение</span></button><button data-view="tune">♫ Рингтон<span>Мелодия Nokia</span></button><button data-view="home">◉ Настройки<span>Ваш телефон</span></button></div>`; }
function game() {
  let cells = '';
  for (let y=0;y<H;y++) for(let x=0;x<W;x++) { const snake=state.snake.some(p=>p.x===x&&p.y===y), food=state.food.x===x&&state.food.y===y; cells += `<i class="cell${snake?' snake':''}${food?' food':''}"></i>`; }
  return `<h1 class="screen-title">Змейка</h1><div class="game-meta"><span>СЧЁТ ${state.score}</span><span>${state.over?'ИГРА ОКОНЧЕНА':state.running?'ИГРАЕТ':'ПАУЗА'}</span></div><div class="board" aria-label="Игровое поле">${cells}</div><div class="screen-copy">Управляйте стрелками или 2 / 4 / 6 / 8</div><div class="control"><button data-game="start">${state.running?'Пауза':state.over?'Заново':'Старт'}</button></div>`;
}
function sms() {
  const messages = state.messages.length ? state.messages.map(m=>`<div class="bubble out">${escapeHtml(m)}</div>`).join('') : '<span>Пока нет сообщений.<br>Напишите SMS ниже.</span>';
  return `<h1 class="screen-title">Новое SMS</h1><div class="sms-thread" aria-live="polite">${messages}</div><form class="sms-form"><textarea maxlength="160" placeholder="Введите сообщение..." aria-label="Текст SMS"></textarea><button type="submit">Отправить ▸</button></form><p class="footnote">До 160 символов</p>`;
}
function tune() { return `<h1 class="screen-title">Рингтон Nokia</h1><p class="screen-copy">Классическая мелодия</p><div class="visualizer${state.playing?' playing':''}" aria-label="Визуализатор звука">${Array.from({length:9},()=>'<i class="bar"></i>').join('')}</div><div class="control"><button data-tune="toggle">${state.playing?'■ Стоп':'▶ Слушать'}</button></div><p class="footnote">Мелодия звучит прямо в браузере</p>`; }
function render() { const content = state.view==='snake'?game():state.view==='sms'?sms():state.view==='tune'?tune():home(); shell(content); }
function escapeHtml(text) { return text.replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function resetGame() { state.snake=[{x:7,y:6},{x:6,y:6},{x:5,y:6}]; state.food={x:10,y:6}; state.direction='right'; state.nextDirection='right'; state.score=0; state.over=false; }
function placeFood() { do { state.food={x:Math.floor(Math.random()*W),y:Math.floor(Math.random()*H)}; } while(state.snake.some(p=>p.x===state.food.x&&p.y===state.food.y)); }
function tick() {
  if (!state.running) return;
  state.direction=state.nextDirection; const head={...state.snake[0]};
  if(state.direction==='up')head.y--; if(state.direction==='down')head.y++; if(state.direction==='left')head.x--; if(state.direction==='right')head.x++;
  const eats=head.x===state.food.x&&head.y===state.food.y; const body=eats?state.snake:state.snake.slice(0,-1);
  if(head.x<0||head.x>=W||head.y<0||head.y>=H||body.some(p=>p.x===head.x&&p.y===head.y)){state.running=false;state.over=true;render();return;}
  state.snake.unshift(head); if(eats){state.score+=10;placeFood();}else state.snake.pop(); render();
}
function setDirection(dir) { if(state.view!=='snake'||!state.running)return; const opposite={up:'down',down:'up',left:'right',right:'left'}; if(opposite[dir]!==state.direction)state.nextDirection=dir; }
function stopTune() { if(state.timer)clearTimeout(state.timer); state.timer=null; state.playing=false; if(state.audio){state.audio.close().catch(()=>{});state.audio=null;} }
const melody=[659,587,370,415,554,494,294,330,494,440,277,330,440,392,247,294,392,330,208,247,330,294,185,220,294,262,165,196,262,247,165,196];
function playTone(index=0) {
  if(!state.playing||!state.audio)return;
  if(state.audio.state==='suspended')state.audio.resume();
  const osc=state.audio.createOscillator(), gain=state.audio.createGain(); osc.type='square'; osc.frequency.value=melody[index%melody.length]; gain.gain.setValueAtTime(.055,state.audio.currentTime); gain.gain.exponentialRampToValueAtTime(.001,state.audio.currentTime+.17); osc.connect(gain);gain.connect(state.audio.destination);osc.start();osc.stop(state.audio.currentTime+.18);
  state.timer=setTimeout(()=>playTone(index+1),210);
}
app.addEventListener('click', e=>{
  const view=e.target.closest('[data-view]'); if(view){state.view=view.dataset.view;render();return;}
  const dir=e.target.closest('[data-dir]'); if(dir){setDirection(dir.dataset.dir);return;}
  if(e.target.closest('[data-game]')){ if(state.running){state.running=false;}else{if(state.over)resetGame();state.running=true;state.view='snake';}render();return; }
  if(e.target.closest('[data-tune]')){ if(state.playing)stopTune();else{const Audio=window.AudioContext||window.webkitAudioContext;if(Audio){state.audio=new Audio();state.playing=true;playTone();}}render(); }
});
app.addEventListener('submit',e=>{if(!e.target.matches('.sms-form'))return;e.preventDefault();const field=e.target.querySelector('textarea'), value=field.value.trim();if(value){state.messages.push(value);render();}});
document.addEventListener('keydown',e=>{const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right',2:'up',8:'down',4:'left',6:'right'};if(map[e.key]){e.preventDefault();setDirection(map[e.key]);}});
setInterval(tick,145);
render();

