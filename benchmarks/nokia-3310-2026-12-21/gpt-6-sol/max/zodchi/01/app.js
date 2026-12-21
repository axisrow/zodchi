const app = document.getElementById('app');
const menuItems = [{mode:'snake',icon:'▦',name:'ЗМЕЙКА',no:'01'},{mode:'sms',icon:'✉',name:'НОВОЕ SMS',no:'02'},{mode:'tone',icon:'♫',name:'РИНГТОН',no:'03'}];
const navKeys = [['menu','МЕНЮ','Левый выбор'],['up','▲','Вверх'],['back','НАЗАД','Назад'],['left','◀','Влево'],['select','OK','Выбрать'],['right','▶','Вправо'],['call','✆','Подтвердить'],['down','▼','Вниз'],['end','●','На главный экран']];
const padKeys = [['1','.,?!'],['2','АБВГ'],['3','ДЕЖЗ'],['4','ИЙКЛ'],['5','МНОП'],['6','РСТУ'],['7','ФХЦЧ'],['8','ШЩЪЫ'],['9','ЬЭЮЯ'],['*','СТЕРЕТЬ'],['0','ПРОБЕЛ'],['#','РЕГИСТР']];
const navMarkup = navKeys.map(([key,face,label]) => `<button class='nav-key' type='button' data-key='${key}' aria-label='${label}'>${face}</button>`).join('');
const padMarkup = padKeys.map(([key,letters]) => `<button class='pad-key' type='button' data-key='${key}' aria-label='Кнопка ${key}, ${letters}'><strong>${key}</strong><small>${letters}</small></button>`).join('');
app.innerHTML = `<div class='page'><header class='masthead'><div class='mast-logo'><i aria-hidden='true'></i><span>NOKIA 3310</span></div><span class='mast-note'>ИНТЕРАКТИВНАЯ КЛАССИКА</span><span class='mast-count'>01 / 03</span></header><main class='stage'><section class='intro'><div class='eyebrow'>ПИКСЕЛЬНАЯ КЛАССИКА</div><h1>Nokia <span>3310.</span></h1><p>Маленький экран — большие возможности. Играйте в Змейку, набирайте SMS и включайте знакомый рингтон.</p><div class='intro-rule'></div><div class='intro-caption'>Нажмите кнопку. Начните заново.</div><p class='intro-small'>Телефон работает и мышью, и с клавиатуры.</p></section><div class='phone-area'><section class='phone' aria-label='Интерактивный телефон Nokia 3310'><div class='phone-top'><div class='speaker' aria-hidden='true'><i></i><i></i><i></i><i></i><i></i></div><div class='brand'>NOKIA</div></div><div class='screen-frame'><div class='screen-glass'><div class='lcd-top'><span>▂▃▅</span><span>3310</span><span class='battery'>▰</span></div><div id='lcdContent' class='lcd-content'></div><div class='soft-row'><span id='softLeft'></span><span id='softRight'></span></div></div></div><div class='nav-grid'>${navMarkup}</div><div class='keypad'>${padMarkup}</div><div class='phone-bottom' aria-hidden='true'><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div></section></div><aside class='modes'><div class='modes-head'><strong>РЕЖИМЫ</strong><span>ВЫБЕРИТЕ ОДИН</span></div><button class='mode-card' type='button' data-open='snake'><span class='mode-no'>01</span><span><strong>Змейка</strong><small>Стрелки или 2 / 4 / 6 / 8</small></span><span class='mode-arrow'>↗</span></button><button class='mode-card' type='button' data-open='sms'><span class='mode-no'>02</span><span><strong>Сообщения</strong><small>Текст кнопками или клавиатурой</small></span><span class='mode-arrow'>↗</span></button><button class='mode-card' type='button' data-open='tone'><span class='mode-no'>03</span><span><strong>Рингтон</strong><small>Мелодия и пиксельная волна</small></span><span class='mode-arrow'>↗</span></button><div class='side-note'>OK — выбрать или запустить. НАЗАД — вернуться в меню. В SMS кнопка * стирает знак, а # меняет регистр.</div></aside></main><footer class='footer'><span>КЛАВИАТУРА: ↑ ↓ ← → · ENTER · ESC</span><span id='currentMode'>ГЛАВНОЕ МЕНЮ</span></footer></div>`;
const screen = document.getElementById('lcdContent');
const softLeft = document.getElementById('softLeft');
const softRight = document.getElementById('softRight');
let mode = 'home';
let selected = 0;
let smsTo = '';
let smsText = '';
let smsFocus = 'text';
let smsUpper = true;
let lastTap = null;
let snake = null;
let snakeTimer = null;
let bestScore = 0;
let audioCtx = null;
let toneNodes = [];
let tonePlaying = false;
let toneRaf = 0;
let toneStartedAt = 0;
const melody = [[659,0.19],[587,0.19],[370,0.34],[415,0.34],[554,0.19],[494,0.19],[294,0.34],[330,0.34],[494,0.19],[440,0.19],[277,0.34],[330,0.34],[440,0.55]];
const toneLength = melody.reduce((sum,note) => sum + note[1],0);
try { const draft = JSON.parse(localStorage.getItem('nokia3310-draft') || 'null'); if (draft && typeof draft.text === 'string') { smsTo = typeof draft.to === 'string' ? draft.to : ''; smsText = draft.text; } } catch (error) {}
function setSoft(left,right) { softLeft.textContent = left; softRight.textContent = right; }
function render() {
  if (mode === 'home') {
    screen.innerHTML = `<div class='home-view'><div class='lcd-kicker'>ГЛАВНОЕ МЕНЮ <span>≡</span></div><div class='home-wordmark'>NOKIA<span>3310</span></div><div class='lcd-line'></div><div class='menu-list'>${menuItems.map((item,index) => `<button class='menu-item ${index === selected ? 'selected' : ''}' type='button' data-open='${item.mode}'><span class='menu-icon'>${item.icon}</span><span>${item.name}</span><small>${item.no}</small></button>`).join('')}</div></div>`;
    setSoft('ВЫБРАТЬ','МЕНЮ');
  } else if (mode === 'snake') {
    screen.innerHTML = `<div class='game-view'><div class='lcd-kicker'>ЗМЕЙКА <span>▣</span></div><div class='game-head'><span>СЧЁТ <span id='gameScore'>0</span></span><span>РЕКОРД <span id='gameBest'>0</span></span></div><div class='game-wrap'><canvas id='gameCanvas' class='game-canvas' width='192' height='120' aria-label='Поле игры Змейка'></canvas><div id='gameOverlay' class='game-overlay'>OK ДЛЯ СТАРТА</div></div><button id='gameButton' class='lcd-cta' type='button' data-action='snake-toggle'>▶ НАЧАТЬ</button></div>`;
    setSoft('СТАРТ','ВЫХОД');
    resetSnake();
  } else if (mode === 'sms') {
    screen.innerHTML = `<div class='sms-view'><div class='lcd-kicker'>НОВОЕ SMS <span>✎</span></div><label class='sms-label'>КОМУ<input id='smsTo' type='tel' autocomplete='off' placeholder='Номер получателя'></label><label class='sms-label'>ТЕКСТ<textarea id='smsInput' spellcheck='false' placeholder='Ваше сообщение...'></textarea></label><div class='sms-meta'><span id='smsCount'>0 ЗНАКОВ</span><span id='smsCase'>АБВ</span></div><div id='smsStatus' class='sms-status' aria-live='polite'>ЧЕРНОВИК</div><button class='lcd-cta' type='button' data-action='save-sms'>▣ СОХРАНИТЬ ЧЕРНОВИК</button></div>`;
    document.getElementById('smsTo').value = smsTo;
    document.getElementById('smsInput').value = smsText;
    updateSMS();
    setSoft('СОХРАНИТЬ','НАЗАД');
  } else if (mode === 'tone') {
    screen.innerHTML = `<div class='tone-view'><div class='lcd-kicker'>РИНГТОН <span>♫</span></div><div class='tone-title'>КЛАССИЧЕСКИЙ<br>РИНГТОН</div><div class='tone-disc'>♫</div><div class='visualizer' aria-hidden='true'>${Array.from({length:19},(_,index) => `<i class='visual-bar' style='height:${12 + (index * 11) % 42}px'></i>`).join('')}</div><div class='tone-track'><span id='toneProgress' class='tone-progress'></span></div><div id='toneStatus' class='tone-status' aria-live='polite'>НАЖМИТЕ OK</div><button id='toneButton' class='lcd-cta' type='button' data-action='tone-toggle'>▶ СЛУШАТЬ</button></div>`;
    setSoft('ИГРАТЬ','НАЗАД');
  }
  document.querySelectorAll('.mode-card').forEach(card => card.classList.toggle('active',card.dataset.open === mode));
  document.getElementById('currentMode').textContent = mode === 'home' ? 'ГЛАВНОЕ МЕНЮ' : menuItems.find(item => item.mode === mode).name;
}
function openMode(next) {
  if (mode === 'snake') clearSnakeTimer();
  if (mode === 'tone') stopTone();
  mode = next;
  render();
}
function clearSnakeTimer() { if (snakeTimer) { clearInterval(snakeTimer); snakeTimer = null; } }
function freeFood() {
  const free = [];
  for (let y = 0; y < 10; y++) for (let x = 0; x < 16; x++) if (!snake.body.some(part => part.x === x && part.y === y)) free.push({x,y});
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}
function resetSnake() {
  clearSnakeTimer();
  snake = {body:[{x:7,y:5},{x:6,y:5},{x:5,y:5}],dir:{x:1,y:0},next:{x:1,y:0},food:null,score:0,status:'ready'};
  snake.food = freeFood();
  drawSnake();
  updateSnakeUI();
}
function drawSnake() {
  const canvas = document.getElementById('gameCanvas');
  if (!canvas || !snake) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = '#adbf80'; ctx.fillRect(0,0,192,120);
  ctx.strokeStyle = 'rgba(42,65,41,.12)'; ctx.lineWidth = 1;
  for (let x = 0; x <= 16; x++) { ctx.beginPath(); ctx.moveTo(x * 12 + .5,0); ctx.lineTo(x * 12 + .5,120); ctx.stroke(); }
  for (let y = 0; y <= 10; y++) { ctx.beginPath(); ctx.moveTo(0,y * 12 + .5); ctx.lineTo(192,y * 12 + .5); ctx.stroke(); }
  if (snake.food) { const x = snake.food.x * 12, y = snake.food.y * 12; ctx.fillStyle = '#263b29'; ctx.fillRect(x + 4,y + 1,4,10); ctx.fillRect(x + 1,y + 4,10,4); }
  snake.body.forEach((part,index) => { const x = part.x * 12, y = part.y * 12; ctx.fillStyle = '#263b29'; ctx.fillRect(x + 1,y + 1,10,10); ctx.fillStyle = index === 0 ? '#adbf80' : '#688557'; ctx.fillRect(x + 4,y + 4,4,4); });
}
function updateSnakeUI() {
  const score = document.getElementById('gameScore'), best = document.getElementById('gameBest'), overlay = document.getElementById('gameOverlay'), button = document.getElementById('gameButton');
  if (!score || !snake) return;
  score.textContent = snake.score; best.textContent = bestScore;
  overlay.hidden = snake.status === 'running';
  overlay.textContent = snake.status === 'ready' ? 'OK ДЛЯ СТАРТА' : snake.status === 'paused' ? 'ПАУЗА' : snake.status === 'won' ? 'ПОБЕДА! ЕЩЁ РАЗ?' : snake.status === 'over' ? 'ИГРА ОКОНЧЕНА' : '';
  button.textContent = snake.status === 'running' ? 'Ⅱ ПАУЗА' : snake.status === 'ready' ? '▶ НАЧАТЬ' : snake.status === 'paused' ? '▶ ПРОДОЛЖИТЬ' : '↻ ИГРАТЬ СНОВА';
  setSoft(snake.status === 'running' ? 'ПАУЗА' : 'СТАРТ','ВЫХОД');
}
function toggleSnake() {
  if (snake.status === 'running') { clearSnakeTimer(); snake.status = 'paused'; }
  else { if (snake.status === 'over' || snake.status === 'won') resetSnake(); snake.status = 'running'; clearSnakeTimer(); snakeTimer = setInterval(tickSnake,170); }
  updateSnakeUI();
}
function turnSnake(direction) {
  if (!snake || snake.status === 'over' || snake.status === 'won') return;
  if (direction.x !== -snake.dir.x || direction.y !== -snake.dir.y) snake.next = direction;
  if (snake.status !== 'running') toggleSnake();
}
function tickSnake() {
  snake.dir = snake.next;
  const head = {x:snake.body[0].x + snake.dir.x,y:snake.body[0].y + snake.dir.y};
  const eating = snake.food && head.x === snake.food.x && head.y === snake.food.y;
  const bodyToCheck = eating ? snake.body : snake.body.slice(0,-1);
  if (head.x < 0 || head.x >= 16 || head.y < 0 || head.y >= 10 || bodyToCheck.some(part => part.x === head.x && part.y === head.y)) { clearSnakeTimer(); snake.status = 'over'; updateSnakeUI(); return; }
  snake.body.unshift(head);
  if (eating) { snake.score++; bestScore = Math.max(bestScore,snake.score); snake.food = freeFood(); if (!snake.food) { clearSnakeTimer(); snake.status = 'won'; } }
  else snake.body.pop();
  drawSnake(); updateSnakeUI();
}
function updateSMS() {
  const to = document.getElementById('smsTo'), input = document.getElementById('smsInput');
  if (!to || !input) return;
  smsTo = to.value; smsText = input.value;
  document.getElementById('smsCount').textContent = `${Array.from(smsText).length} ЗНАКОВ`;
  document.getElementById('smsCase').textContent = smsUpper ? 'АБВ' : 'абв';
  document.getElementById('smsStatus').textContent = 'ЧЕРНОВИК';
}
function saveSMS() {
  updateSMS();
  try { localStorage.setItem('nokia3310-draft',JSON.stringify({to:smsTo,text:smsText})); document.getElementById('smsStatus').textContent = 'ЧЕРНОВИК СОХРАНЁН'; }
  catch (error) { document.getElementById('smsStatus').textContent = 'ЧЕРНОВИК В ПАМЯТИ'; }
}
function smsTarget() { return document.getElementById(smsFocus === 'to' ? 'smsTo' : 'smsInput'); }
function tapSMS(key) {
  const target = smsTarget(); if (!target) return;
  let start = target.selectionStart, end = target.selectionEnd;
  if (start == null) start = target.value.length;
  if (end == null) end = start;
  if (key === '*') { if (start === end && start > 0) start--; target.setRangeText('',start,end,'end'); lastTap = null; }
  else if (key === '#') { smsUpper = !smsUpper; lastTap = null; }
  else if (smsFocus === 'to') { target.setRangeText(key,start,end,'end'); lastTap = null; }
  else {
    const groups = {'1':'.,!?-','2':'АБВГ','3':'ДЕЖЗ','4':'ИЙКЛ','5':'МНОП','6':'РСТУ','7':'ФХЦЧ','8':'ШЩЪЫ','9':'ЬЭЮЯ','0':' '};
    const chars = Array.from(groups[key] || key);
    const now = Date.now();
    if (key !== '0' && lastTap && lastTap.key === key && now - lastTap.time < 850 && lastTap.pos + 1 === start && start === end) {
      const cycle = (lastTap.cycle + 1) % chars.length;
      const letter = smsUpper ? chars[cycle] : chars[cycle].toLowerCase();
      target.setRangeText(letter,lastTap.pos,start,'end');
      lastTap = {key,time:now,pos:lastTap.pos,cycle};
    } else {
      const letter = smsUpper ? chars[0] : chars[0].toLowerCase();
      target.setRangeText(letter,start,end,'end');
      lastTap = {key,time:now,pos:start,cycle:0};
    }
  }
  updateSMS(); target.focus({preventScroll:true});
}
function moveSMSCaret(delta) {
  const target = smsTarget(); if (!target) return;
  const next = Math.max(0,Math.min(target.value.length,(target.selectionStart || 0) + delta));
  target.focus({preventScroll:true}); target.setSelectionRange(next,next); lastTap = null;
}
function stopTone() {
  tonePlaying = false;
  cancelAnimationFrame(toneRaf);
  toneNodes.forEach(node => { try { node.stop(); } catch (error) {} });
  toneNodes = [];
  updateToneUI();
}
function updateToneUI() {
  const button = document.getElementById('toneButton'), status = document.getElementById('toneStatus');
  if (!button || !status) return;
  button.textContent = tonePlaying ? '■ ОСТАНОВИТЬ' : '▶ СЛУШАТЬ';
  status.textContent = tonePlaying ? 'ИГРАЕТ...' : 'НАЖМИТЕ OK';
  setSoft(tonePlaying ? 'СТОП' : 'ИГРАТЬ','НАЗАД');
}
function animateTone() {
  if (!tonePlaying || mode !== 'tone') return;
  const elapsed = (performance.now() - toneStartedAt) / 1000;
  if (elapsed >= toneLength) { stopTone(); return; }
  let remaining = elapsed, noteIndex = 0;
  while (noteIndex < melody.length - 1 && remaining > melody[noteIndex][1]) { remaining -= melody[noteIndex][1]; noteIndex++; }
  document.querySelectorAll('.visual-bar').forEach((bar,index) => { const wave = Math.abs(Math.sin(elapsed * 17 + index * .78 + noteIndex * .45)); bar.style.height = `${10 + Math.round(wave * (36 + noteIndex % 4 * 5))}px`; });
  document.getElementById('toneProgress').style.width = `${Math.min(100,elapsed / toneLength * 100)}%`;
  toneRaf = requestAnimationFrame(animateTone);
}
function toggleTone() {
  if (tonePlaying) { stopTone(); return; }
  tonePlaying = true; toneStartedAt = performance.now();
  document.getElementById('toneProgress').style.width = '0%';
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (AudioContextClass) {
    try {
      if (!audioCtx) audioCtx = new AudioContextClass();
      audioCtx.resume();
      let at = audioCtx.currentTime + .025;
      melody.forEach(([frequency,duration]) => {
        const oscillator = audioCtx.createOscillator(), gain = audioCtx.createGain();
        oscillator.type = 'square'; oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0,at);
        gain.gain.linearRampToValueAtTime(.038,at + .012);
        gain.gain.setValueAtTime(.027,at + duration - .04);
        gain.gain.linearRampToValueAtTime(0,at + duration);
        oscillator.connect(gain); gain.connect(audioCtx.destination);
        oscillator.start(at); oscillator.stop(at + duration);
        toneNodes.push(oscillator); at += duration;
      });
    } catch (error) {}
  }
  updateToneUI(); animateTone();
}
function handleKey(key) {
  if (key === 'back' || key === 'end') { if (mode !== 'home') openMode('home'); return; }
  if (mode === 'home') {
    if (key === 'up' || key === 'left') { selected = (selected + menuItems.length - 1) % menuItems.length; render(); }
    else if (key === 'down' || key === 'right') { selected = (selected + 1) % menuItems.length; render(); }
    else if (key === 'select' || key === 'menu' || key === 'call') openMode(menuItems[selected].mode);
    else if (['1','2','3'].includes(key)) openMode(menuItems[Number(key) - 1].mode);
  } else if (mode === 'snake') {
    const directions = {up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0},'2':{x:0,y:-1},'8':{x:0,y:1},'4':{x:-1,y:0},'6':{x:1,y:0}};
    if (directions[key]) turnSnake(directions[key]);
    else if (['select','menu','call','5','0'].includes(key)) toggleSnake();
  } else if (mode === 'sms') {
    if (['select','menu','call'].includes(key)) saveSMS();
    else if (key === 'up' || key === 'down') { smsFocus = key === 'up' ? 'to' : 'text'; lastTap = null; smsTarget().focus({preventScroll:true}); }
    else if (key === 'left' || key === 'right') moveSMSCaret(key === 'left' ? -1 : 1);
    else if (padKeys.some(item => item[0] === key)) tapSMS(key);
  } else if (mode === 'tone' && ['select','menu','call','5','0'].includes(key)) toggleTone();
}
app.addEventListener('click',event => {
  const action = event.target.closest('[data-action]');
  if (action) { if (action.dataset.action === 'snake-toggle') toggleSnake(); else if (action.dataset.action === 'save-sms') saveSMS(); else if (action.dataset.action === 'tone-toggle') toggleTone(); return; }
  const open = event.target.closest('[data-open]');
  if (open) { selected = Math.max(0,menuItems.findIndex(item => item.mode === open.dataset.open)); openMode(open.dataset.open); return; }
  const key = event.target.closest('[data-key]');
  if (key) handleKey(key.dataset.key);
});
app.addEventListener('input',event => { if (event.target.id === 'smsTo' || event.target.id === 'smsInput') { lastTap = null; updateSMS(); } });
app.addEventListener('focusin',event => { if (event.target.id === 'smsTo' && smsFocus !== 'to') { smsFocus = 'to'; lastTap = null; } else if (event.target.id === 'smsInput' && smsFocus !== 'text') { smsFocus = 'text'; lastTap = null; } });
app.addEventListener('click',event => { if (event.target.id === 'smsTo' || event.target.id === 'smsInput') lastTap = null; });
document.addEventListener('keydown',event => {
  if (event.key === 'Escape') { event.preventDefault(); handleKey('back'); return; }
  if (event.target.matches && event.target.matches('input,textarea')) return;
  const keys = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'select',' ':'select',Backspace:mode === 'sms' ? '*' : 'back'};
  const key = keys[event.key] || (padKeys.some(item => item[0] === event.key) ? event.key : null);
  if (key) { event.preventDefault(); handleKey(key); }
});
render();
