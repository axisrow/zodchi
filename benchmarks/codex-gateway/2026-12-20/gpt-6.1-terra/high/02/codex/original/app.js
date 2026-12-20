const content = document.querySelector('#screen-content');
const soft = document.querySelector('#soft-label');
const back = document.querySelector('#back-label');
const items = ['Змейка', 'Сообщения', 'Nokia tune'];
let view = 'home', selected = 0, timer, toneTimer, audio, snake, food, direction, nextDirection, score, running = false, message = '', noteIndex = 0;
const keys = [['1',''],['2','ABC'],['3','DEF'],['4','GHI'],['5','JKL'],['6','MNO'],['7','PQRS'],['8','TUV'],['9','WXYZ'],['✱',''],['0','+'],['#','']];
document.querySelector('#keypad').innerHTML = keys.map(([n, letters]) => `<button class="key" data-key="${n}">${n}<small>${letters || '&nbsp;'}</small></button>`).join('');
function clock(){ document.querySelector('#clock').textContent = new Date().toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}); }
clock(); setInterval(clock, 30000);
function stopGame(){clearInterval(timer); running = false;}
function stopTone(){clearInterval(toneTimer); toneTimer = null; if(audio && audio.state !== 'closed') audio.suspend();}
function openView(name){stopGame(); stopTone(); view = name; document.querySelectorAll('.feature').forEach(el => el.classList.toggle('active',el.dataset.open === name)); if(name === 'snake') resetGame(); render();}
function render(){
 soft.textContent = view === 'home' ? 'ВЫБРАТЬ' : view === 'snake' ? (running ? 'ПАУЗА' : 'СТАРТ') : view === 'tone' ? (toneTimer ? 'СТОП' : 'ИГРАТЬ') : 'ГОТОВО';
 back.textContent = view === 'home' ? '' : 'НАЗАД';
 if(view === 'home') content.innerHTML = `<h2>NOKIA</h2><div class="menu-list">${items.map((x,i)=>`<div class="${i===selected?'chosen':''}">${i===selected?'▶':' '} ${x}</div>`).join('')}</div>`;
 if(view === 'snake'){content.innerHTML = `<p>ЗМЕЙКА &nbsp; СЧЁТ: ${score}</p><canvas width="180" height="100" aria-label="Игровое поле Змейки"></canvas><p>${running ? '2 4 6 8 — движение' : score < 0 ? 'КОНЕЦ ИГРЫ · ВЫБЕРИТЕ СТАРТ' : 'НАЖМИТЕ СТАРТ'}</p>`; drawGame();}
 if(view === 'sms'){content.innerHTML = '<p>НОВОЕ СООБЩЕНИЕ</p><textarea maxlength="160" placeholder="Ваше сообщение..." aria-label="Текст сообщения"></textarea><p id="counter"></p>'; const area=content.querySelector('textarea'); area.value=message; updateCounter(); area.addEventListener('input',()=>{message=area.value; updateCounter();});}
 if(view === 'sent') content.innerHTML = '<h2>✓</h2><p>СООБЩЕНИЕ СОХРАНЕНО</p><p>Как в старые добрые времена</p>';
 if(view === 'tone'){content.innerHTML = `<h2>♫ NOKIA TUNE</h2><p>${toneTimer ? 'ВОСПРОИЗВЕДЕНИЕ' : 'КЛАССИЧЕСКИЙ РИНГТОН'}</p><p style="font-size:20px;letter-spacing:3px">${Array.from({length:12},(_,i)=>i===noteIndex && toneTimer?'▮':'▯').join('')}</p><p>♫ ♩ ♪ ♫ ♩ ♪</p>`;}
}
function updateCounter(){document.querySelector('#counter').textContent = `${message.length}/160 СИМВОЛОВ`;}
function resetGame(){snake=[{x:5,y:5},{x:4,y:5},{x:3,y:5}]; direction={x:1,y:0};nextDirection=direction;score=0; food={x:12,y:5};}
function drawGame(){const c=content.querySelector('canvas');if(!c)return;const ctx=c.getContext('2d');ctx.fillStyle='#aabf88';ctx.fillRect(0,0,180,100);ctx.strokeStyle='#526c4b';ctx.strokeRect(.5,.5,179,99);ctx.fillStyle='#293f2d';snake.forEach(p=>ctx.fillRect(p.x*10+1,p.y*10+1,8,8));ctx.fillRect(food.x*10+2,food.y*10+2,6,6);}
function gameTick(){direction=nextDirection;const head={x:snake[0].x+direction.x,y:snake[0].y+direction.y};if(head.x<0||head.x>=18||head.y<0||head.y>=10||snake.some(p=>p.x===head.x&&p.y===head.y)){stopGame();score=-1;render();return;}snake.unshift(head);if(head.x===food.x&&head.y===food.y){score++;const free=[];for(let y=0;y<10;y++)for(let x=0;x<18;x++)if(!snake.some(p=>p.x===x&&p.y===y))free.push({x,y});if(!free.length){stopGame();render();return;}food=free[Math.floor(Math.random()*free.length)];}else snake.pop();render();}
function move(x,y){if(view==='snake' && (x!==-direction.x || y!==-direction.y))nextDirection={x,y};}
const notes=[659,587,370,415,554,494,294,330,494,440,277,330,440];
function playTone(){if(toneTimer){stopTone();render();return;}audio=audio||new (window.AudioContext||window.webkitAudioContext)();audio.resume();noteIndex=0;function note(){const oscillator=audio.createOscillator(),gain=audio.createGain();oscillator.type='sine';oscillator.frequency.value=notes[noteIndex];gain.gain.setValueAtTime(.12,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.19);oscillator.connect(gain);gain.connect(audio.destination);oscillator.start();oscillator.stop(audio.currentTime+.2);render();noteIndex++;if(noteIndex>=notes.length){stopTone();noteIndex=0;setTimeout(render,200);}}note();if(noteIndex) toneTimer=setInterval(note,220);render();}
function action(a){if(a==='back'){if(view==='home')return;openView('home');return;}if(a==='up'||a==='down'){if(view==='home'){selected=(selected+(a==='up'?-1:1)+3)%3;render();}else move(0,a==='up'?-1:1);return;}if(a==='select'){if(view==='home')openView(['snake','sms','tone'][selected]);else if(view==='snake'){if(score<0)resetGame();if(running)stopGame();else{running=true;timer=setInterval(gameTick,180);}render();}else if(view==='tone')playTone();else if(view==='sms'){message=content.querySelector('textarea').value;view='sent';render();}else openView('home');}}
document.addEventListener('click',e=>{const open=e.target.closest('[data-open]');if(open){openView(open.dataset.open);return;}const button=e.target.closest('[data-action]');if(button){action(button.dataset.action);return;}const key=e.target.closest('[data-key]');if(!key)return;const k=key.dataset.key;if(view==='snake'){if(k==='2')move(0,-1);if(k==='8')move(0,1);if(k==='4')move(-1,0);if(k==='6')move(1,0);}else if(view==='sms'){const area=content.querySelector('textarea');area.value+=k;message=area.value;updateCounter();area.focus();}});
document.addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA'){if(e.key==='Escape'){e.preventDefault();action('back');}return;}if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter','Escape','Backspace'].includes(e.key))e.preventDefault();if(e.key==='ArrowUp')action('up');if(e.key==='ArrowDown')action('down');if(e.key==='ArrowLeft')move(-1,0);if(e.key==='ArrowRight')move(1,0);if(e.key==='Enter')action('select');if(e.key==='Escape'||e.key==='Backspace')action('back');if(view==='snake'){if(e.key==='2')move(0,-1);if(e.key==='8')move(0,1);if(e.key==='4')move(-1,0);if(e.key==='6')move(1,0);}});
render();
