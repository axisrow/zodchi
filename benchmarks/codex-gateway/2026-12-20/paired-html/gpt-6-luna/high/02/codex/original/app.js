const app = document.querySelector('#app');

app.innerHTML = `
  <div class="layout">
    <section class="intro" aria-label="О телефоне">
      <div class="eyebrow">A pocket-sized time machine</div>
      <h1>Телефон, который <span>всё помнит.</span></h1>
      <p>Пиксельный экран, знакомые кнопки и те самые звуки из начала нулевых. Возьмите его в руки — и вернитесь на минутку.</p>
      <ul class="feature-list"><li><b>01</b> Сыграйте партию в «Змейку»</li><li><b>02</b> Составьте SMS на 160 символов</li><li><b>03</b> Послушайте легендарный рингтон</li></ul>
      <div class="hint">КЛАВИШИ ↑ ↓ ← → · ENTER · ESC</div>
    </section>
    <section class="phone-wrap" aria-label="Интерактивная Nokia 3310">
      <div class="powered">BUILT TO LAST · 2000</div>
      <div class="phone">
        <div class="topmark"><span class="brand">NOKIA<sup>™</sup></span><span class="model">3310</span></div>
        <div class="speaker" aria-hidden="true"></div>
        <div class="screen-bezel"><div class="screen" id="screen" aria-live="polite"></div></div>
        <div class="nav-zone">
          <button class="soft-button" data-action="softleft" aria-label="Левая софт-клавиша">Menu</button>
          <div class="nav-arrows" aria-label="Навигация">
            <button class="nav-arrow up" data-action="up" aria-label="Вверх">▲</button>
            <button class="nav-arrow left" data-action="left" aria-label="Влево">◀</button>
            <button class="nav-arrow ok" data-action="ok" aria-label="Выбрать">OK</button>
            <button class="nav-arrow right" data-action="right" aria-label="Вправо">▶</button>
            <button class="nav-arrow down" data-action="down" aria-label="Вниз">▼</button>
          </div>
          <button class="soft-button" data-action="softright" aria-label="Правая софт-клавиша">Back</button>
        </div>
        <div class="keypad" aria-label="Цифровые кнопки">
          <button class="key" data-digit="1">1<small>.,?!</small></button><button class="key" data-digit="2">2<small>ABC</small></button><button class="key" data-digit="3">3<small>DEF</small></button>
          <button class="key" data-digit="4">4<small>GHI</small></button><button class="key" data-digit="5">5<small>JKL</small></button><button class="key" data-digit="6">6<small>MNO</small></button>
          <button class="key" data-digit="7">7<small>PQRS</small></button><button class="key" data-digit="8">8<small>TUV</small></button><button class="key" data-digit="9">9<small>WXYZ</small></button>
          <button class="key" data-digit="*">*</button><button class="key" data-digit="0">0<small>+</small></button><button class="key" data-digit="#">#</button>
        </div>
        <div class="phone-bottom"><span>CONNECTING PEOPLE</span><span>◉ ◉ ◉</span></div>
      </div>
      <div class="toast" id="toast" role="status"></div>
      <div class="mobile-hint">Используйте кнопки телефона для навигации</div>
    </section>
  </div>`;

const screen = document.querySelector('#screen');
const toastEl = document.querySelector('#toast');
const menu = ['Игры', 'Сообщения', 'Рингтоны'];
let state = 'home';
let selection = 0;
let draft = localStorage.getItem('nokia3310-draft') || '';
let toastTimer;
let gameTimer;
let audioContext;
let toneTimer;
let snake = [];
let direction = 'right';
let nextDirection = 'right';
let food = {x: 9, y: 4};
let score = 0;
let gameOver = false;
const cellsWide = 14, cellsHigh = 9;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1700);
}
function clockText() { return new Date().toLocaleTimeString('ru-RU', {hour:'2-digit', minute:'2-digit'}); }
function dateText() { return new Date().toLocaleDateString('ru-RU', {weekday:'long', day:'numeric', month:'long'}); }
function statusMarkup() { return `<div class="status"><span>▰ NOKIA</span><span class="status-icons"><span>▴</span><span class="signal"><i></i><i></i><i></i><i></i></span><span class="battery"></span></span></div>`; }
function softMarkup(left='Menu', right='Select') { return `<div class="softkeys"><span>${left}</span><span>◉</span><span>${right}</span></div>`; }
function render() {
  screen.className = `screen${state === 'tone' && toneTimer ? ' tone-playing' : ''}`;
  if (state === 'home') {
    screen.innerHTML = `${statusMarkup()}<div class="screen-content"><div class="home-time">${clockText()}</div><div class="home-date">${dateText()}</div><div class="home-note">Нажмите Menu</div></div>${softMarkup('Menu','Контакты')}`;
  } else if (state === 'menu') {
    screen.innerHTML = `${statusMarkup()}<div class="screen-content"><div class="menu-list"><div class="screen-title">ГЛАВНОЕ МЕНЮ</div>${menu.map((item,i)=>`<div class="menu-item ${selection===i?'active':''}"><span class="idx">${String(i+1).padStart(2,'0')}</span>${item}</div>`).join('')}</div></div>${softMarkup('Выход','Выбрать')}`;
  } else if (state === 'snake') renderSnake();
  else if (state === 'sms') renderSms();
  else if (state === 'sent') screen.innerHTML = `${statusMarkup()}<div class="screen-content"><div class="screen-title">СООБЩЕНИЕ</div><div class="screen-message">SMS отправлено<br>на номер 555-0133</div><div class="screen-sub">Доставлено ✓</div></div>${softMarkup('Меню','OK')}`;
  else if (state === 'tone') renderTone();
}
function renderSnake() {
  const body = Array.from({length:cellsWide*cellsHigh},(_,i)=>{
    const x=i%cellsWide, y=Math.floor(i/cellsWide);
    const cls = snake.some(s=>s.x===x&&s.y===y) ? 'snake' : food.x===x&&food.y===y ? 'food' : '';
    return `<i class="cell ${cls}"></i>`;
  }).join('');
  const label = gameOver ? 'Игра окончена · OK — ещё раз' : score===0 ? 'Нажмите OK, чтобы начать' : 'OK — пауза · стрелки — ход';
  screen.innerHTML = `${statusMarkup()}<div class="screen-content"><div class="game-score"><span>ЗМЕЙКА</span><span>СЧЁТ ${String(score).padStart(3,'0')}</span></div><div class="game-board">${body}</div><div class="screen-action">${label}</div></div>${softMarkup('Меню','Назад')}`;
}
function renderSms() {
  screen.innerHTML = `${statusMarkup()}<div class="screen-content"><div class="sms-top"><span>НОВОЕ SMS</span><span id="smsCount">${draft.length}/160</span></div><textarea class="text-entry" id="smsText" maxlength="160" placeholder="Введите сообщение..." aria-label="Текст SMS"></textarea><div class="sms-bottom"><span>абв▾</span><span>→ отправить</span></div></div>${softMarkup('Сохранить','Отправить')}`;
  const field = document.querySelector('#smsText');
  field.value = draft;
  field.addEventListener('input',()=>{ draft=field.value; document.querySelector('#smsCount').textContent=`${draft.length}/160`; localStorage.setItem('nokia3310-draft',draft); });
}
function renderTone() {
  const bars = Array.from({length:35},(_,i)=>`<i style="--h:${10+((i*37+11)%55)}px"></i>`).join('');
  screen.innerHTML = `${statusMarkup()}<div class="screen-content"><div class="screen-title">NOKIA TUNE</div><div class="wave">${bars}</div><div class="screen-sub">Классическая мелодия · 1994</div><div class="tone-controls"><button class="tone-btn" id="playTone">${toneTimer?'■ СТОП':'▶ СЛУШАТЬ'}</button></div></div>${softMarkup('Меню','Назад')}`;
  document.querySelector('#playTone').addEventListener('click',()=>toneTimer?stopTone():playTone());
}
function enterMenu() { stopGame(); stopTone(); state='menu'; selection=0; render(); }
function back() {
  if (state==='home') { enterMenu(); return; }
  if (state==='menu') { state='home'; render(); return; }
  if (state==='snake'||state==='tone'||state==='sms') { stopGame(); stopTone(); state='menu'; render(); return; }
  if (state==='sent') { state='menu'; render(); }
}
function choose() {
  if (state==='home') { enterMenu(); return; }
  if (state==='menu') {
    if(selection===0) startGame();
    if(selection===1) { state='sms'; render(); }
    if(selection===2) { state='tone'; render(); }
    return;
  }
  if(state==='snake') { if(gameOver) startGame(); else if(gameTimer) pauseGame(); else runGame(); }
  else if(state==='sms') sendSms();
  else if(state==='sent') {state='menu';render();}
  else if(state==='tone') toneTimer?stopTone():playTone();
}
function handle(action) {
  if(action==='softleft') {
    if(state==='home') enterMenu(); else if(state==='menu') {state='home';render();}
    else if(state==='sms') saveDraft(); else {stopGame();stopTone();state='menu';render();}
    return;
  }
  if(action==='softright') {
    if(state==='home') showToast('Контакты · 0 записей'); else if(state==='menu') choose();
    else if(state==='sms') sendSms(); else if(state==='sent') choose(); else {stopGame();stopTone();state='menu';render();}
    return;
  }
  if (state==='menu') {
    if(action==='up'||action==='left') {selection=(selection+menu.length-1)%menu.length;render();}
    else if(action==='down'||action==='right') {selection=(selection+1)%menu.length;render();}
    else if(action==='ok') choose();
    return;
  }
  if(state==='snake') {
    if(action==='up') steer('up'); if(action==='down') steer('down'); if(action==='left') steer('left'); if(action==='right') steer('right'); if(action==='ok') choose();
    return;
  }
  if(state==='sms') { if(action==='left') saveDraft(); else if(action==='right'||action==='ok') sendSms(); return; }
  if(state==='tone') { if(action==='ok') choose(); else if(action==='left'||action==='right') back(); return; }
  if(state==='sent') { if(action==='ok'||action==='right') choose(); else if(action==='left') back(); return; }
  if(state==='home') { if(action==='left'||action==='ok') enterMenu(); else if(action==='right') showToast('Контакты · 0 записей'); }
}
function saveDraft() { localStorage.setItem('nokia3310-draft',draft); showToast('Черновик сохранён'); }
function sendSms() {
  const field=document.querySelector('#smsText'); if(field) draft=field.value;
  if(!draft.trim()) {showToast('Введите текст сообщения'); document.querySelector('#smsText')?.focus(); return;}
  localStorage.removeItem('nokia3310-draft'); draft=''; state='sent'; render();
}
function startGame() {
  stopGame(); state='snake'; score=0; gameOver=false; direction='right'; nextDirection='right'; snake=[{x:4,y:4},{x:3,y:4},{x:2,y:4}]; food={x:9,y:4}; render();
}
function runGame() { if(gameOver) return; if(gameTimer) return; gameTimer=setInterval(tick,190); }
function pauseGame() { clearInterval(gameTimer); gameTimer=null; showToast('Пауза'); }
function stopGame() { clearInterval(gameTimer); gameTimer=null; }
function steer(d) { const opposite={up:'down',down:'up',left:'right',right:'left'}; if(opposite[d]!==direction) nextDirection=d; if(!gameTimer&&!gameOver) runGame(); }
function tick() {
  direction=nextDirection; const head={...snake[0]};
  if(direction==='up') head.y--; if(direction==='down') head.y++; if(direction==='left') head.x--; if(direction==='right') head.x++;
  if(head.x<0||head.x>=cellsWide||head.y<0||head.y>=cellsHigh||snake.some(s=>s.x===head.x&&s.y===head.y)) {gameOver=true;stopGame();render();return;}
  snake.unshift(head);
  if(head.x===food.x&&head.y===food.y) {score+=10; do {food={x:Math.floor(Math.random()*cellsWide),y:Math.floor(Math.random()*cellsHigh)}} while(snake.some(s=>s.x===food.x&&s.y===food.y));}
  else snake.pop();
  render();
}
const notes=[659.25,587.33,369.99,415.30,554.37,493.88,311.13,369.99,493.88,440,277.18,329.63,440,369.99,246.94,293.66,369.99,329.63,207.65,246.94,329.63,293.66,196,246.94,293.66,261.63,174.61,220,261.63,246.94,164.81,196,246.94,220,164.81,196,220,196];
function playTone() {
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC){showToast('Звук недоступен в этом браузере');return;}
  audioContext ||= new AC(); audioContext.resume();
  let i=0;
  const playNote=()=>{
    if(!toneTimer)return;
    if(i>=notes.length){stopTone();return;}
    const now=audioContext.currentTime, osc=audioContext.createOscillator(), gain=audioContext.createGain();
    osc.type='square'; osc.frequency.value=notes[i++]; gain.gain.setValueAtTime(.0001,now); gain.gain.exponentialRampToValueAtTime(.055,now+.012); gain.gain.exponentialRampToValueAtTime(.0001,now+.14); osc.connect(gain);gain.connect(audioContext.destination);osc.start(now);osc.stop(now+.15);
    toneTimer=setTimeout(playNote,155);
  };
  toneTimer=setTimeout(playNote,0); render();
}
function stopTone() { clearTimeout(toneTimer); toneTimer=null; if(state==='tone') render(); }

document.querySelectorAll('[data-action]').forEach(button=>button.addEventListener('click',()=>handle(button.dataset.action)));
document.querySelectorAll('[data-digit]').forEach(button=>button.addEventListener('click',()=>{
  if(state==='sms') {const field=document.querySelector('#smsText'); const digit=button.dataset.digit; field.value=(field.value+digit).slice(0,160); draft=field.value; document.querySelector('#smsCount').textContent=`${draft.length}/160`;localStorage.setItem('nokia3310-draft',draft);field.focus();}
  else if(state==='home'&&button.dataset.digit==='0') showToast('Сеть · 5 полос');
  else if(state==='menu') {const n=Number(button.dataset.digit)-1;if(n>=0&&n<menu.length){selection=n;render();choose();}}
}));
window.addEventListener('keydown',event=>{
  if(state==='sms'&&document.activeElement?.id==='smsText'&&!['Escape','Enter'].includes(event.key)) return;
  if(event.key==='Escape'||event.key==='Backspace') {event.preventDefault();back();return;}
  const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'ok'};
  if(map[event.key]) {event.preventDefault();handle(map[event.key]);}
});
render();
setInterval(()=>{if(state==='home'){const time=document.querySelector('.home-time'),date=document.querySelector('.home-date');if(time)time.textContent=clockText();if(date)date.textContent=dateText();}},1000);
