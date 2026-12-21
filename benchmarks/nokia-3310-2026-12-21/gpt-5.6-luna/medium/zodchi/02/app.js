const app = document.querySelector('#app');
let screenName = 'home';
let snakeTimer;
let snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
let food = { x: 14, y: 5 }, direction = { x: 1, y: 0 }, nextDirection = direction, score = 0;
const toneNotes = [659, 659, 659, 523, 659, 784, 392, 523, 392, 330, 440, 494, 466, 440, 392, 659, 784, 880];

function shell(content) {
  app.innerHTML = `<section class="phone">
    <header class="brand"><b>NOKIA</b><span>3310</span></header>
    <div class="screen">${content}</div>
    <div class="controls">
      <div class="softkeys"><button class="key" data-action="back" aria-label="Назад"></button><button class="key" data-action="select" aria-label="Выбрать"></button></div>
      <div class="nav"><button class="up" data-dir="up">▲</button><button class="left" data-dir="left">◀</button><button class="ok" data-action="select">OK</button><button class="right" data-dir="right">▶</button><button class="down" data-dir="down">▼</button></div>
      <div class="numberpad">${['1','2','3','4','5','6','7','8','9','*','0','#'].map((n,i)=>`<button data-key="${n}">${n}<small>${['','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ','','+',''][i]}</small></button>`).join('')}</div>
    </div>
  </section>`;
  bindControls();
}

function status(title) { return `<div class="status"><span>${title}</span><span class="battery">▰▰▰</span></div>`; }
function home() {
  clearInterval(snakeTimer);
  shell(`${status('12:08')}<h1>NOKIA 3310</h1><p style="text-align:center">Добро пожаловать</p><nav class="menu"><button data-screen="snake">▸ Игра: Змейка</button><button data-screen="sms">▸ Новое SMS</button><button data-screen="ringtone">▸ Рингтон</button></nav><p class="hint">ВЫБЕРИТЕ ФУНКЦИЮ</p>`);
}
function showSnake() {
  screenName = 'snake';
  snake = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }]; food = { x: 14, y: 5 }; direction = { x: 1, y: 0 }; nextDirection = direction; score = 0;
  shell(`${status('ЗМЕЙКА')}<div class="gamebar"><span>СЧЁТ: <b id="score">0</b></span><span>◉●◉</span></div><canvas id="snakeCanvas" width="240" height="144"></canvas><p class="hint">СТРЕЛКИ — ДВИЖЕНИЕ</p>`);
  drawSnake(); snakeTimer = setInterval(stepSnake, 155);
}
function drawSnake() {
  const c = document.querySelector('#snakeCanvas'), ctx = c.getContext('2d'); ctx.fillStyle = '#9bbc0f'; ctx.fillRect(0,0,c.width,c.height);
  ctx.strokeStyle = '#7b9b27'; for (let x=0;x<=240;x+=12) { ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,144);ctx.stroke(); } for(let y=0;y<=144;y+=12){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(240,y);ctx.stroke();}
  ctx.fillStyle = '#306230'; ctx.fillRect(food.x*12+2,food.y*12+2,8,8); snake.forEach((s,i)=>{ctx.fillStyle=i?'#306230':'#071b16';ctx.fillRect(s.x*12+1,s.y*12+1,10,10);});
}
function stepSnake() {
  direction = nextDirection; const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
  if (head.x<0||head.x>=20||head.y<0||head.y>=12||snake.some(s=>s.x===head.x&&s.y===head.y)) { clearInterval(snakeTimer); alert('ИГРА ОКОНЧЕНА! Счёт: '+score); showSnake(); return; }
  snake.unshift(head); if(head.x===food.x&&head.y===food.y){score+=10;document.querySelector('#score').textContent=score; do {food={x:Math.floor(Math.random()*20),y:Math.floor(Math.random()*12)}} while(snake.some(s=>s.x===food.x&&s.y===food.y));} else snake.pop(); drawSnake();
}
function showSms() { screenName='sms'; shell(`${status('СООБЩЕНИЕ')}<p>КОМУ: <b>_ _ _</b></p><textarea id="smsText" class="smsbox" maxlength="160" placeholder="Введите текст..."></textarea><p id="counter">0 / 160</p><div class="actions"><button data-action="send">ОТПРАВИТЬ</button><button data-action="back">ОТМЕНА</button></div>`); const box=document.querySelector('#smsText'); box.addEventListener('input',()=>document.querySelector('#counter').textContent=box.value.length+' / 160'); box.focus(); }
function showRingtone() { screenName='ringtone'; shell(`${status('РИНГТОН')}<h1>CLASSIC TUNE</h1><canvas id="toneCanvas" width="320" height="112"></canvas><p style="text-align:center">NOKIA — GRAN VALSE</p><div class="actions"><button data-action="play">▶ ПРОИГРАТЬ</button><button data-action="back">НАЗАД</button></div>`); drawTone(); }
function drawTone() { const c=document.querySelector('#toneCanvas'),ctx=c.getContext('2d');ctx.fillStyle='#9bbc0f';ctx.fillRect(0,0,320,112);ctx.strokeStyle='#306230'; for(let y=16;y<112;y+=16){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(320,y);ctx.stroke();} toneNotes.forEach((n,i)=>{ctx.fillStyle='#306230';const h=Math.max(9,(n-300)/8);ctx.fillRect(i*17+3,108-h,11,h);}); }
function playTone() { const AudioContext=window.AudioContext||window.webkitAudioContext;if(!AudioContext)return;const ac=new AudioContext();toneNotes.forEach((freq,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.value=freq;g.gain.setValueAtTime(.035,ac.currentTime+i*.18);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+i*.18+.15);o.connect(g).connect(ac.destination);o.start(ac.currentTime+i*.18);o.stop(ac.currentTime+i*.18+.16);}); }
function bindControls() { document.querySelectorAll('[data-screen]').forEach(b=>b.onclick=()=>{screenName=b.dataset.screen; screenName==='snake'?showSnake():screenName==='sms'?showSms():showRingtone();}); document.querySelectorAll('[data-action]').forEach(b=>b.onclick=()=>{const a=b.dataset.action;if(a==='back')home();if(a==='select'&&screenName==='home')showSnake();if(a==='send'){alert('СООБЩЕНИЕ СОХРАНЕНО');showSms();}if(a==='play')playTone();}); document.querySelectorAll('[data-dir]').forEach(b=>b.onclick=()=>setDirection(b.dataset.dir)); }
function setDirection(dir) { const moves={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};const d=moves[dir];if(d.x!==-direction.x||d.y!==-direction.y)nextDirection=d; }
document.addEventListener('keydown',e=>{const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};if(map[e.key]){e.preventDefault();if(screenName==='snake')setDirection(map[e.key]);}if(e.key==='Escape')home();});
home();
