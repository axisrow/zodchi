const app = document.querySelector('#app');

app.innerHTML = `
  <section class="phone" aria-label="Nokia 3310">
    <div class="brand">NOKIA <span>connecting people</span></div>
    <div class="screen-frame"><div class="screen" id="screen"></div></div>
    <div class="keypad">
      <button class="key" data-key="1">1</button><button class="key" data-key="2">2<br><small>ABC</small></button><button class="key" data-key="3">3<br><small>DEF</small></button>
      <button class="key" data-key="4">4<br><small>GHI</small></button><button class="key" data-key="5">5<br><small>JKL</small></button><button class="key" data-key="6">6<br><small>MNO</small></button>
      <button class="key" data-key="7">7<br><small>PQRS</small></button><button class="key" data-key="8">8<br><small>TUV</small></button><button class="key" data-key="9">9<br><small>WXYZ</small></button>
      <button class="key" data-key="*">*</button><button class="key" data-key="0">0</button><button class="key" data-key="#">#</button>
    </div>
    <div class="nav-ring"></div><div class="credit">↑ 2.4V • 3310 classic ↑</div>
  </section>`;

const screen = document.querySelector('#screen');
let clockTimer;
function status() { return `<div class="status"><span class="signal">▂▄▆▇</span><span>12:45</span><span>▰ 87%</span></div>`; }
function home() {
  clearInterval(clockTimer);
  screen.innerHTML = `${status()}<div class="home-logo">NOKIA<small>3310</small></div><div class="menu-hint">Нажмите МЕНЮ</div><div class="controls"><button id="menuBtn">МЕНЮ</button><button id="smsQuick">SMS</button></div>`;
  document.querySelector('#menuBtn').onclick = menu;
  document.querySelector('#smsQuick').onclick = sms;
}
function menu() {
  screen.innerHTML = `${status()}<div class="view-title">Главное меню</div><div class="menu-grid"><button class="menu-item" id="snake"><b>▦</b>Змейка</button><button class="menu-item" id="sms"><b>✉</b>Составить SMS</button><button class="menu-item" id="ring"><b>♫</b>Рингтон</button><button class="menu-item" id="about"><b>▣</b>О телефоне</button></div><div class="controls"><button id="homeBtn">НАЗАД</button></div>`;
  document.querySelector('#snake').onclick = snake;
  document.querySelector('#sms').onclick = sms;
  document.querySelector('#ring').onclick = ringtone;
  document.querySelector('#about').onclick = () => { screen.innerHTML = `${status()}<div class="view-title">Nokia 3310</div><div class="ringtone-note">Надёжный. Простой.<br>Легендарный.</div><div class="controls"><button onclick="menu()">НАЗАД</button></div>`; };
  document.querySelector('#homeBtn').onclick = home;
}
function backButton() { return `<div class="controls"><button onclick="menu()">НАЗАД</button></div>`; }
function sms() {
  screen.innerHTML = `${status()}<div class="view-title">Новое сообщение</div><textarea id="message" maxlength="160" placeholder="Введите текст..."></textarea><div class="sms-meta"><span id="counter">0/160</span><span>SMS</span></div><div class="sms-actions"><button id="send">ОТПРАВИТЬ</button><button id="clear">ОЧИСТИТЬ</button></div>${backButton()}`;
  const field = document.querySelector('#message');
  field.oninput = () => document.querySelector('#counter').textContent = `${field.value.length}/160`;
  document.querySelector('#clear').onclick = () => { field.value = ''; field.focus(); document.querySelector('#counter').textContent = '0/160'; };
  document.querySelector('#send').onclick = () => { document.querySelector('#send').textContent = 'ОТПРАВЛЕНО ✓'; document.querySelector('#send').disabled = true; };
  field.focus();
}
function snake() {
  screen.innerHTML = `${status()}<div class="view-title">Змейка <span id="score">0</span></div><div class="snake-wrap"><canvas id="snakeCanvas" width="240" height="240"></canvas><div class="game-info"><span>СЧЁТ: <b id="points">0</b></span><button id="restart">СТАРТ</button></div><div class="help">Клавиши ← ↑ ↓ → или 2 4 6 8</div></div>${backButton()}`;
  const canvas = document.querySelector('#snakeCanvas'), ctx = canvas.getContext('2d'), size = 12;
  let body = [{x: 10, y: 10}, {x: 9, y: 10}, {x: 8, y: 10}], food = {x: 16, y: 14}, dir = {x: 1, y: 0}, next = dir, score = 0, running = false, loop;
  function draw() { ctx.fillStyle = '#91b568'; ctx.fillRect(0, 0, 240, 240); ctx.strokeStyle = '#739957'; for (let i=0;i<20;i++) { ctx.beginPath(); ctx.moveTo(i*size,0); ctx.lineTo(i*size,240); ctx.moveTo(0,i*size); ctx.lineTo(240,i*size); ctx.stroke(); } ctx.fillStyle = '#193b35'; ctx.fillRect(food.x*size+2,food.y*size+2,size-4,size-4); body.forEach((p,i) => { ctx.fillStyle = i ? '#557a52' : '#193b35'; ctx.fillRect(p.x*size+1,p.y*size+1,size-2,size-2); }); }
  function tick() { dir = next; const head = {x: body[0].x+dir.x, y: body[0].y+dir.y}; if (head.x<0||head.x>=20||head.y<0||head.y>=20||body.some(p=>p.x===head.x&&p.y===head.y)) { clearInterval(loop); running=false; document.querySelector('#restart').textContent='ЗАНОВО'; return; } body.unshift(head); if (head.x===food.x&&head.y===food.y) { score++; document.querySelector('#points').textContent=score; food={x:Math.floor(Math.random()*20),y:Math.floor(Math.random()*20)}; } else body.pop(); draw(); }
  function start() { body=[{x:10,y:10},{x:9,y:10},{x:8,y:10}]; dir={x:1,y:0}; next=dir; score=0; document.querySelector('#points').textContent='0'; clearInterval(loop); running=true; loop=setInterval(tick,150); draw(); }
  document.querySelector('#restart').onclick=start;
  document.addEventListener('keydown', e => { const keys={ArrowUp:{x:0,y:-1},ArrowDown:{x:0,y:1},ArrowLeft:{x:-1,y:0},ArrowRight:{x:1,y:0},'2':{x:0,y:-1},'8':{x:0,y:1},'4':{x:-1,y:0},'6':{x:1,y:0}}; const d=keys[e.key]; if(d && !(d.x===-dir.x&&d.y===-dir.y)) { next=d; if(!running) start(); e.preventDefault(); } }); draw();
}
function ringtone() {
  screen.innerHTML = `${status()}<div class="view-title">Рингтон</div><div class="visualizer" id="visualizer">${Array.from({length:14},(_,i)=>`<i class="bar" style="height:${25+(i%5)*12}%"></i>`).join('')}</div><div class="ringtone-note">♪ Nokia Tune ♪</div><button class="large-btn" id="play">▶ ПРОСЛУШАТЬ</button>${backButton()}`;
  let timer, playing=false;
  document.querySelector('#play').onclick = e => { playing=!playing; e.target.textContent=playing?'■ ОСТАНОВИТЬ':'▶ ПРОСЛУШАТЬ'; clearInterval(timer); if(playing) timer=setInterval(()=>document.querySelectorAll('.bar').forEach(b=>b.style.height=`${20+Math.random()*70}%`),130); };
}
home();
