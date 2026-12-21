const lcd = document.querySelector('#lcd');
const featureCard = document.querySelector('#feature-card');
const modeButtons = [...document.querySelectorAll('.mode-button')];
const state = {
  mode: 'home', menuIndex: 0, game: null, gameTimer: null,
  best: Number(localStorage.getItem('nokia-snake-best') || 0),
  recipient: '', message: '', smsStatus: '', language: 'RU', lastTap: null,
  audio: null, melodyTimer: null, melodyIndex: -1, playing: false, volume: .22
};
const modes = ['snake', 'sms', 'ringtone'];
const ruKeys = {'1': '.,?!1', '2': 'АБВГ2', '3': 'ДЕЖЗ3', '4': 'ИЙКЛ4', '5': 'МНОП5', '6': 'РСТУ6', '7': 'ФХЦЧ7', '8': 'ШЩЪЫ8', '9': 'ЬЭЮЯ9'};
const enKeys = {'1': '.,?!1', '2': 'ABC2', '3': 'DEF3', '4': 'GHI4', '5': 'JKL5', '6': 'MNO6', '7': 'PQRS7', '8': 'TUV8', '9': 'WXYZ9'};
const notes = [
  ['E5',659,.18],['D5',587,.18],['F#4',370,.35],['G#4',415,.35],
  ['C#5',554,.18],['B4',494,.18],['D4',294,.35],['E4',330,.35],
  ['B4',494,.18],['A4',440,.18],['C#4',277,.35],['E4',330,.35],['A4',440,.62]
];
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
}
function statusBar() {
  return '<div class="lcd-status"><span class="signal-bars"><i></i><i></i><i></i><i></i><i></i></span><span>⌁ NOKIA</span><span class="battery"><i></i><i></i><i></i><i></i></span></div>';
}
function screen(main, left = 'Меню', right = 'Назад') {
  lcd.innerHTML = `<div class="lcd-screen">${statusBar()}<div class="lcd-main">${main}</div><div class="lcd-softbar"><span>${left}</span><span>${right}</span></div></div>`;
}
function renderScreen() {
  if (state.mode === 'home') {
    const now = new Date();
    screen(`<div class="lcd-home"><div class="lcd-nokia">NOKIA</div><div class="lcd-welcome">Connecting people</div><div class="lcd-time">${now.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'})}</div><div class="lcd-date">${now.toLocaleDateString('ru-RU',{day:'2-digit',month:'long'})}</div></div>`, 'Меню', 'Имена');
  } else if (state.mode === 'menu') {
    const icons = ['▦','✉','♫'];
    screen(`<div class="lcd-menu-title">Меню</div>${modes.map((mode,i) => `<div class="lcd-menu-item ${state.menuIndex === i ? 'active' : ''}"><span>${icons[i]}</span><span>${['Змейка','Сообщения','Рингтон'][i]}</span></div>`).join('')}`, 'Выбрать', 'Назад');
  } else if (state.mode === 'snake') {
    const game = state.game;
    const label = !game || !game.started ? 'Нажмите «Играть»' : game.over ? 'Игра окончена · ещё раз?' : game.paused ? 'Пауза' : '2 / 4 / 6 / 8 — движение';
    screen(`<div class="snake-headline"><span>ЗМЕЙКА</span><span>СЧЁТ ${String(game?.score || 0).padStart(3,'0')}</span></div><canvas class="snake-canvas" id="snake-canvas" width="240" height="120" aria-label="Игровое поле змейки"></canvas><div class="snake-message">${label}</div>`, game?.started && !game.over ? 'Пауза' : 'Играть', 'Назад');
    paintSnake();
  } else if (state.mode === 'sms') {
    const text = state.message ? escapeHtml(state.message) : '<span class="sms-placeholder">Введите сообщение...</span>';
    screen(`<div class="sms-display"><div class="lcd-title">Новое SMS <span style="float:right;font-size:10px">${state.language}</span></div><div class="sms-to">Кому: ${escapeHtml(state.recipient || '—')}</div><div class="sms-preview">${text}</div><div class="sms-count">${state.message.length}/160</div></div>`, 'Отправить', 'Назад');
  } else if (state.mode === 'ringtone') {
    screen(`<div class="ring-display"><div class="lcd-title">Мелодии</div><div class="ring-name">Nokia Tune ♪</div><div class="ring-bars">${Array.from({length:16},(_,i) => `<i style="--bar-height:${barHeight(i)}px"></i>`).join('')}</div><div class="ring-note">${state.playing ? '♫ ' + notes[state.melodyIndex]?.[0] : 'Нажмите воспроизвести'}</div><div class="ring-progress"><span style="--progress:${state.playing ? ((state.melodyIndex+1)/notes.length)*100 : 0}%"></span></div></div>`, state.playing ? 'Стоп' : 'Играть', 'Назад');
  }
}
function barHeight(index) {
  if (!state.playing) return [8,12,18,26,14,9,16,24,30,18,10,15,23,17,11,7][index];
  return 7 + ((index * 17 + state.melodyIndex * 13) % 46);
}
function renderCard() {
  modeButtons.forEach(button => {
    const active = button.dataset.mode === state.mode || (state.mode === 'home' && button.dataset.mode === 'snake');
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', String(active));
  });
  const mode = state.mode === 'home' || state.mode === 'menu' ? 'snake' : state.mode;
  if (mode === 'snake') {
    const game = state.game;
    featureCard.innerHTML = `<div class="feature-card-head"><span class="card-kicker">ИГРА №01</span><span class="card-badge">HIGH SCORE ${String(state.best).padStart(3,'0')}</span></div><h2>Ещё один раунд?</h2><p>Собирайте точки, растите и не кусайте себя за хвост.</p><div class="score-row"><div><strong>${String(game?.score || 0).padStart(2,'0')}</strong><span>Ваш счёт</span></div><div><strong>${String(state.best).padStart(2,'0')}</strong><span>Рекорд</span></div></div><button class="card-primary" type="button" id="snake-start">${game?.started && !game.over ? game.paused ? 'ПРОДОЛЖИТЬ' : 'ПАУЗА' : 'ИГРАТЬ'} <span>↗</span></button><div class="control-hint">Управление: <span class="key-chip">←</span><span class="key-chip">↑</span><span class="key-chip">↓</span><span class="key-chip">→</span> или 2 / 4 / 6 / 8. Смахивайте по экрану на телефоне.</div>`;
    featureCard.querySelector('#snake-start').addEventListener('click', () => { if (state.mode !== 'snake') setMode('snake'); toggleSnake(); });
  } else if (mode === 'sms') {
    featureCard.innerHTML = `<div class="feature-card-head"><span class="card-kicker">СООБЩЕНИЕ №02</span><span class="card-badge">${state.language}</span></div><h2>Напишите SMS</h2><form class="sms-form" id="sms-form"><label for="sms-recipient">КОМУ</label><input id="sms-recipient" type="tel" inputmode="tel" placeholder="Номер телефона" value="${escapeHtml(state.recipient)}" maxlength="24"><label for="sms-message">СООБЩЕНИЕ</label><textarea id="sms-message" maxlength="480" placeholder="Привет! Как дела?">${escapeHtml(state.message)}</textarea><div class="sms-meta"><span>Кнопки телефона: многократное нажатие</span><span id="sms-counter">${state.message.length} / ${Math.max(1,Math.ceil(state.message.length/160))} SMS</span></div><div class="sms-actions"><button class="card-primary" type="submit">ОТПРАВИТЬ ↗</button><span class="sms-sent" id="sms-status">${escapeHtml(state.smsStatus)}</span></div></form><div class="control-hint">✱ — удалить · 0 — пробел · # — сменить язык</div>`;
    const form = featureCard.querySelector('#sms-form');
    form.querySelector('#sms-recipient').addEventListener('input', e => { state.recipient = e.target.value; renderScreen(); });
    form.querySelector('#sms-message').addEventListener('input', e => { state.message = e.target.value; state.lastTap = null; updateSmsCounter(); renderScreen(); });
    form.addEventListener('submit', e => { e.preventDefault(); sendSms(); });
  } else {
    featureCard.innerHTML = `<div class="feature-card-head"><span class="card-kicker">ЗВУК №03</span><span class="card-badge">MONO</span></div><h2>Тот самый звонок</h2><p>Мелодия, которую узнают с первых нот. Включите звук и посмотрите, как оживает экран.</p><div class="ring-notes">${notes.map((note,i) => `<span class="${state.playing && state.melodyIndex === i ? 'active' : ''}">${note[0].replace(/[0-9]/g,'')}</span>`).join('')}</div><button class="card-primary" type="button" id="ring-toggle">${state.playing ? 'ОСТАНОВИТЬ' : 'ВОСПРОИЗВЕСТИ'} <span>${state.playing ? '■' : '▶'}</span></button><div class="ring-volume"><label for="ring-volume">ГРОМКОСТЬ</label><input id="ring-volume" type="range" min="0" max="100" value="${Math.round(state.volume*100/.45)}"></div>`;
    featureCard.querySelector('#ring-toggle').addEventListener('click', toggleRingtone);
    featureCard.querySelector('#ring-volume').addEventListener('input', e => { state.volume = Number(e.target.value) / 100 * .45; });
  }
}
function render() { renderScreen(); renderCard(); }
function setMode(mode) {
  if (state.mode === 'ringtone' && mode !== 'ringtone') stopRingtone();
  if (state.mode === 'snake' && mode !== 'snake') pauseSnake();
  state.mode = mode;
  render();
}
function newGame() {
  const body = [{x:6,y:5},{x:5,y:5},{x:4,y:5}];
  state.game = {body,dir:{x:1,y:0},next:{x:1,y:0},food:{x:15,y:5},score:0,started:true,over:false,paused:false};
  clearInterval(state.gameTimer);
  state.gameTimer = setInterval(tickSnake,145);
  render();
}
function toggleSnake() {
  if (state.mode !== 'snake') setMode('snake');
  if (!state.game || state.game.over || !state.game.started) { newGame(); return; }
  state.game.paused = !state.game.paused;
  render();
}
function pauseSnake() {
  if (state.game && state.game.started && !state.game.over) state.game.paused = true;
}
function turnSnake(x,y) {
  if (state.mode !== 'snake') return;
  if (!state.game?.started || state.game.over) newGame();
  if (state.game.paused) state.game.paused = false;
  if (x !== -state.game.dir.x || y !== -state.game.dir.y) state.game.next = {x,y};
}
function tickSnake() {
  const g = state.game;
  if (!g || g.paused || g.over || state.mode !== 'snake') return;
  g.dir = g.next;
  const head = {x:g.body[0].x+g.dir.x,y:g.body[0].y+g.dir.y};
  const eats = head.x === g.food.x && head.y === g.food.y;
  const bodyToCheck = eats ? g.body : g.body.slice(0,-1);
  if (head.x < 0 || head.x >= 24 || head.y < 0 || head.y >= 12 || bodyToCheck.some(p => p.x === head.x && p.y === head.y)) {
    g.over = true; clearInterval(state.gameTimer); render(); return;
  }
  g.body.unshift(head);
  if (eats) {
    g.score += 10;
    if (g.score > state.best) { state.best = g.score; localStorage.setItem('nokia-snake-best',state.best); }
    const empty = [];
    for (let y=0;y<12;y++) for (let x=0;x<24;x++) if (!g.body.some(p => p.x === x && p.y === y)) empty.push({x,y});
    if (!empty.length) { g.over = true; clearInterval(state.gameTimer); }
    else g.food = empty[Math.floor(Math.random()*empty.length)];
    render();
  } else g.body.pop();
  paintSnake();
}
function paintSnake() {
  const canvas = document.querySelector('#snake-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#a5b88a';ctx.fillRect(0,0,240,120);
  ctx.fillStyle = '#95aa7c';
  for(let y=0;y<12;y++) for(let x=0;x<24;x++) ctx.fillRect(x*10+4,y*10+4,2,2);
  const g = state.game;
  if (!g) {
    [[5,5],[6,5],[7,5],[8,5],[9,5],[9,6],[9,7],[10,7],[11,7]].forEach(([x,y]) => {ctx.fillStyle='#314d37';ctx.fillRect(x*10+1,y*10+1,8,8)});
    ctx.fillStyle='#314d37';ctx.fillRect(17*10+2,5*10+2,6,6);return;
  }
  ctx.fillStyle='#334f37';ctx.fillRect(g.food.x*10+2,g.food.y*10+2,6,6);
  g.body.forEach((p,i) => {ctx.fillStyle=i===0?'#263f2e':'#3e5a3d';ctx.fillRect(p.x*10+1,p.y*10+1,8,8);ctx.fillStyle='#a5b88a';ctx.fillRect(p.x*10+3,p.y*10+3,2,2)});
}
function updateSmsCounter() {
  const counter = document.querySelector('#sms-counter');
  if (counter) counter.textContent = `${state.message.length} / ${Math.max(1,Math.ceil(state.message.length/160))} SMS`;
}
function sendSms() {
  if (!state.recipient.trim()) state.smsStatus = 'Укажите номер';
  else if (!state.message.trim()) state.smsStatus = 'Введите сообщение';
  else { state.smsStatus = 'Демо: SMS отправлено ✓'; state.message = ''; state.lastTap = null; }
  render();
}
function tapKey(key) {
  if (state.mode === 'snake') {
    const directions = {'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]};
    if (directions[key]) turnSnake(...directions[key]);
    return;
  }
  if (state.mode !== 'sms') return;
  const now = Date.now();
  if (key === '*') { state.message = state.message.slice(0,-1); state.lastTap = null; }
  else if (key === '#') { state.language = state.language === 'RU' ? 'EN' : 'RU'; state.lastTap = null; render(); return; }
  else if (key === '0') { state.message += ' '; state.lastTap = null; }
  else {
    const letters = (state.language === 'RU' ? ruKeys : enKeys)[key];
    if (!letters) return;
    if (state.lastTap?.key === key && now-state.lastTap.time < 850) {
      const index = (state.lastTap.index+1)%letters.length;
      state.message = state.message.slice(0,-1)+letters[index];
      state.lastTap = {key,time:now,index};
    } else { state.message += letters[0]; state.lastTap = {key,time:now,index:0}; }
  }
  const textarea = document.querySelector('#sms-message');
  if (textarea) textarea.value = state.message;
  updateSmsCounter(); renderScreen();
}
function stopRingtone() {
  clearTimeout(state.melodyTimer);
  state.playing = false; state.melodyIndex = -1;
  if (state.audio) { state.audio.close().catch(()=>{}); state.audio = null; }
}
function toggleRingtone() {
  if (state.mode !== 'ringtone') setMode('ringtone');
  if (state.playing) { stopRingtone(); render(); return; }
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!AudioContext) return;
  state.audio = new AudioContext();
  state.playing = true; state.melodyIndex = -1;
  playNextNote();
}
function playNextNote() {
  if (!state.playing || !state.audio) return;
  state.melodyIndex += 1;
  if (state.melodyIndex >= notes.length) { stopRingtone(); render(); return; }
  const [,frequency,duration] = notes[state.melodyIndex];
  const oscillator = state.audio.createOscillator();
  const gain = state.audio.createGain();
  oscillator.type = 'square'; oscillator.frequency.value = frequency;
  const start = state.audio.currentTime;
  gain.gain.setValueAtTime(0,start);
  gain.gain.linearRampToValueAtTime(state.volume,start+.012);
  gain.gain.setValueAtTime(state.volume,start+duration*.72);
  gain.gain.linearRampToValueAtTime(0,start+duration*.91);
  oscillator.connect(gain);gain.connect(state.audio.destination);
  oscillator.start(start);oscillator.stop(start+duration);
  render();
  state.melodyTimer = setTimeout(playNextNote,(duration+.045)*1000);
}
function selectAction() {
  if (state.mode === 'home') setMode('menu');
  else if (state.mode === 'menu') setMode(modes[state.menuIndex]);
  else if (state.mode === 'snake') toggleSnake();
  else if (state.mode === 'sms') sendSms();
  else if (state.mode === 'ringtone') toggleRingtone();
}
function backAction() { if (state.mode === 'home') return; if (state.mode === 'menu') setMode('home'); else setMode('menu'); }
function directionAction(direction) {
  if (state.mode === 'menu') {state.menuIndex=(state.menuIndex+(direction==='up'?-1:1)+modes.length)%modes.length;renderScreen();}
  else if (state.mode === 'snake') turnSnake(0,direction==='up'?-1:1);
}
document.querySelectorAll('[data-mode]').forEach(button => button.addEventListener('click',() => setMode(button.dataset.mode)));
document.querySelectorAll('[data-action]').forEach(button => button.addEventListener('click',() => {
  const action = button.dataset.action;
  if (action === 'select' || action === 'call') selectAction();
  else if (action === 'back') backAction();
  else if (action === 'end') setMode('home');
  else directionAction(action);
}));
document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click',() => tapKey(button.dataset.key)));
document.addEventListener('keydown', e => {
  if (['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)) return;
  const directions = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
  if (state.mode === 'snake' && directions[e.key]) {e.preventDefault();turnSnake(...directions[e.key]);return;}
  if (state.mode === 'menu' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {e.preventDefault();directionAction(e.key === 'ArrowUp'?'up':'down');return;}
  if (e.key === 'Enter') {e.preventDefault();selectAction();return;}
  if (e.key === 'Escape' || e.key === 'Backspace' && state.mode !== 'sms') {e.preventDefault();backAction();return;}
  if (state.mode === 'sms') {
    if (e.key === 'Backspace') {e.preventDefault();tapKey('*');}
    else if (/^[0-9*#]$/.test(e.key)) {e.preventDefault();tapKey(e.key);}
    else if (e.key.length === 1) {state.message += e.key;state.lastTap=null;render();}
  }
});
let touchStart = null;
lcd.addEventListener('touchstart',e => { if (state.mode === 'snake') touchStart = {x:e.touches[0].clientX,y:e.touches[0].clientY}; },{passive:true});
lcd.addEventListener('touchend',e => {
  if (!touchStart || state.mode !== 'snake') return;
  const dx=e.changedTouches[0].clientX-touchStart.x,dy=e.changedTouches[0].clientY-touchStart.y;
  if (Math.max(Math.abs(dx),Math.abs(dy))>20) turnSnake(Math.abs(dx)>Math.abs(dy)?Math.sign(dx):0,Math.abs(dy)>Math.abs(dx)?Math.sign(dy):0);
  touchStart=null;
},{passive:true});
render();
setInterval(() => { if (state.mode === 'home') renderScreen(); },15000);
