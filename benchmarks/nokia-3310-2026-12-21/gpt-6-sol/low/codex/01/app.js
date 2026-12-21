const screen = document.querySelector('#screen');
const menuItems = ['Змейка', 'Написать SMS', 'Рингтон'];
const state = { page: 'home', selected: 0, sms: '', upper: true, lastKey: '', lastAt: 0, cycle: 0, score: 0, best: Number(localStorage.getItem('nokia-best') || 0), snake: [], food: null, direction: [1, 0], nextDirection: [1, 0], gameTimer: null, playing: false, audio: null, ringTimer: null, ringStep: 0, toastTimer: null };
const letters = { '1': '.,?!1', '2': 'АБВГ2', '3': 'ДЕЁЖ3', '4': 'ЗИЙК4', '5': 'ЛМНО5', '6': 'ПРСТ6', '7': 'УФХЦ7', '8': 'ЧШЩЪ8', '9': 'ЫЬЭЮ9' };
const melody = [
  [659, .18], [587, .18], [370, .36], [415, .36], [554, .18], [494, .18],
  [294, .36], [330, .36], [494, .18], [440, .18], [277, .36], [330, .36],
  [440, .58], [0, .17]
];
function escapeHtml(value) { return value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function clock() { return new Date().toLocaleTimeString('ru-RU', {hour:'2-digit', minute:'2-digit'}); }
function render() {
  let main = '', left = 'Меню', right = '';
  if (state.page === 'home') {
    const now = new Date();
    main = '<div class="home"><div class="time">' + clock() + '</div><div class="date">' + now.toLocaleDateString('ru-RU', {day:'numeric', month:'long'}) + '</div><div class="home-icon">▦ &nbsp; ✉ &nbsp; ♪</div></div>';
  } else if (state.page === 'menu') {
    main = '<div class="title">МЕНЮ</div><div class="items">' + menuItems.map((item, i) => '<div class="item' + (i === state.selected ? ' selected' : '') + '"><span>' + (i+1) + '. ' + item + '</span><span>›</span></div>').join('') + '</div>';
    left = 'Выбрать'; right = 'Назад';
  } else if (state.page === 'snake-intro') {
    main = '<div class="title">ЗМЕЙКА II</div><div class="game-intro"><strong>◼ ▪ ▪ ◆</strong><br>Собирайте еду.<br>Не кусайте хвост!<br>Рекорд: ' + state.best + '</div>';
    left = 'Играть'; right = 'Назад';
  } else if (state.page === 'snake') {
    const occupied = new Set(state.snake.map(p => p[1]*15+p[0]));
    main = '<div class="game-info"><span>СЧЁТ ' + state.score + '</span><span>РЕКОРД ' + state.best + '</span></div><div class="grid">' + Array.from({length:150}, (_, i) => '<div class="cell' + (occupied.has(i) ? ' snake' : state.food && i === state.food[1]*15+state.food[0] ? ' food' : '') + '"></div>').join('') + '</div>';
    left = 'Пауза'; right = 'Назад';
  } else if (state.page === 'snake-over') {
    main = '<div class="title">ИГРА ОКОНЧЕНА</div><div class="game-over"><strong>Счёт: ' + state.score + '</strong><br>Рекорд: ' + state.best + '<br>Ещё раз?</div>';
    left = 'Играть'; right = 'Меню';
  } else if (state.page === 'snake-pause') {
    main = '<div class="title">ПАУЗА</div><div class="game-over"><strong>▮▮</strong><br>Счёт: ' + state.score + '<br>Нажмите «Продолжить»</div>';
    left = 'Продолжить'; right = 'Меню';
  } else if (state.page === 'sms') {
    main = '<div class="title">НОВОЕ SMS</div><div class="sms-meta">Кому: другу &nbsp; &nbsp; ' + state.sms.length + '/160</div><div class="sms-body">' + escapeHtml(state.sms) + '<span class="caret"></span></div><div class="sms-hint">2–9: буквы · 0: пробел · #: регистр</div>';
    left = 'Отпр.'; right = 'Стереть';
  } else if (state.page === 'ring') {
    main = '<div class="title">МЕЛОДИИ</div><div class="ring-title">♪ Nokia Tune ♪</div><div class="visual' + (state.playing ? ' playing' : '') + '">' + Array.from({length:19}, (_, i) => '<div class="bar" style="--h:' + (12 + ((i*17+7)%42)) + 'px;--d:-' + (i%7)*.09 + 's"></div>').join('') + '</div><div class="ring-note">' + (state.playing ? 'ВОСПРОИЗВОДИТСЯ' : 'НАЖМИТЕ «ИГРАТЬ»') + '</div>';
    left = state.playing ? 'Стоп' : 'Играть'; right = 'Назад';
  }
  screen.innerHTML = '<div class="content"><div class="status"><span>▂▄▆█</span><span>NOKIA</span><span>▰▰▰</span></div><div class="main">' + main + '</div><div class="foot"><span>' + left + '</span><span>' + right + '</span></div></div>';
}
function toast(message) {
  document.querySelector('.toast')?.remove();
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = message; screen.append(el);
  clearTimeout(state.toastTimer); state.toastTimer = setTimeout(() => el.remove(), 1700);
}
function food() {
  const free = [];
  for (let y=0;y<10;y++) for (let x=0;x<15;x++) if (!state.snake.some(p => p[0] === x && p[1] === y)) free.push([x,y]);
  return free[Math.floor(Math.random()*free.length)] || null;
}
function startGame() {
  clearInterval(state.gameTimer);
  state.snake = [[6,5],[5,5],[4,5]]; state.direction = [1,0]; state.nextDirection = [1,0]; state.score = 0; state.food = food(); state.page = 'snake';
  state.gameTimer = setInterval(tick, 190); render();
}
function tick() {
  state.direction = state.nextDirection;
  const head = [state.snake[0][0]+state.direction[0],state.snake[0][1]+state.direction[1]];
  const eating = state.food && head[0] === state.food[0] && head[1] === state.food[1];
  const body = eating ? state.snake : state.snake.slice(0,-1);
  if (head[0]<0 || head[0]>=15 || head[1]<0 || head[1]>=10 || body.some(p => p[0]===head[0] && p[1]===head[1])) {
    clearInterval(state.gameTimer); state.gameTimer = null; state.page = 'snake-over'; render(); return;
  }
  state.snake.unshift(head);
  if (eating) {
    state.score += 10;
    if (state.score > state.best) { state.best = state.score; localStorage.setItem('nokia-best', String(state.best)); }
    state.food = food();
    if (!state.food) { clearInterval(state.gameTimer); state.gameTimer = null; state.page = 'snake-over'; }
  } else state.snake.pop();
  render();
}
function stopRing() { clearTimeout(state.ringTimer); state.ringTimer = null; state.playing = false; state.ringStep = 0; }
function playNote(freq, duration) {
  if (!freq) return;
  try {
    state.audio ||= new (window.AudioContext || window.webkitAudioContext)();
    state.audio.resume();
    const osc = state.audio.createOscillator(), gain = state.audio.createGain(), now = state.audio.currentTime;
    osc.type = 'square'; osc.frequency.value = freq;
    gain.gain.setValueAtTime(.0001,now); gain.gain.exponentialRampToValueAtTime(.075,now+.015); gain.gain.exponentialRampToValueAtTime(.0001,now+duration*.88);
    osc.connect(gain); gain.connect(state.audio.destination); osc.start(now); osc.stop(now+duration);
  } catch { toast('Звук недоступен'); stopRing(); }
}
function ringNext() {
  if (!state.playing) return;
  const [freq,duration] = melody[state.ringStep]; playNote(freq,duration);
  state.ringStep = (state.ringStep+1)%melody.length;
  state.ringTimer = setTimeout(ringNext,duration*1000);
}
function goHome() { clearInterval(state.gameTimer); state.gameTimer=null; stopRing(); state.page='home'; render(); }
function back() {
  if (state.page==='home') return;
  if (state.page==='sms' && state.sms) { state.sms=state.sms.slice(0,-1); state.lastKey=''; render(); return; }
  if (state.page==='snake') clearInterval(state.gameTimer);
  if (state.page==='ring') stopRing();
  state.page = state.page==='menu' ? 'home' : 'menu'; render();
}
function select() {
  if (state.page==='home') state.page='menu';
  else if (state.page==='menu') state.page=['snake-intro','sms','ring'][state.selected];
  else if (state.page==='snake-intro' || state.page==='snake-over') { startGame(); return; }
  else if (state.page==='snake') { clearInterval(state.gameTimer); state.page='snake-pause'; }
  else if (state.page==='snake-pause') { state.page='snake'; state.gameTimer=setInterval(tick,190); }
  else if (state.page==='sms') { if (state.sms.trim()) { state.sms=''; state.lastKey=''; render(); toast('Сообщение отправлено!'); return; } toast('Введите сообщение'); return; }
  else if (state.page==='ring') { if (state.playing) stopRing(); else { state.playing=true; ringNext(); } }
  render();
}
function smsKey(key) {
  if (key==='0') { state.sms+=' '; state.lastKey=''; }
  else if (key==='#') { state.upper=!state.upper; state.lastKey=''; toast(state.upper?'АБВ':'абв'); }
  else if (key==='*') { state.sms+='★'; state.lastKey=''; }
  else if (letters[key]) {
    const now=Date.now(), same=state.lastKey===key && now-state.lastAt<900 && state.sms.length;
    state.cycle=same ? (state.cycle+1)%letters[key].length : 0;
    const char=letters[key][state.cycle], output=state.upper?char:char.toLowerCase();
    state.sms=same ? state.sms.slice(0,-1)+output : state.sms+output;
    state.lastKey=key; state.lastAt=now;
  }
  state.sms=state.sms.slice(0,160); render();
}
function press(key) {
  if (key==='end') { goHome(); return; }
  if (key==='back') { back(); return; }
  if (key==='menu' || key==='call') { select(); return; }
  if (state.page==='sms') {
    if (/^[0-9*#]$/.test(key)) smsKey(key);
    else if (key==='up' || key==='down') { state.lastKey=''; }
    return;
  }
  if (state.page==='menu') {
    if (key==='up' || key==='down') state.selected=(state.selected+(key==='up'?-1:1)+menuItems.length)%menuItems.length;
    else if (['1','2','3'].includes(key)) { state.selected=Number(key)-1; select(); return; }
    render(); return;
  }
  if (state.page==='snake') {
    const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0],'2':[0,-1],'8':[0,1],'4':[-1,0],'6':[1,0]};
    const next=dirs[key];
    if (next && (next[0]!==-state.direction[0] || next[1]!==-state.direction[1])) state.nextDirection=next;
  } else if (state.page==='home' && key==='down') { state.page='menu'; render(); }
}
document.querySelectorAll('button[data-key]').forEach(button => button.addEventListener('click', () => press(button.dataset.key)));
document.addEventListener('keydown', event => {
  const map={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Enter:'menu',Escape:'back',Backspace:'back',' ':'0'};
  const key=map[event.key] || (/^[0-9*#]$/.test(event.key)?event.key:null);
  if (key) { event.preventDefault(); press(key); }
  else if (state.page==='sms' && event.key.length===1 && !event.ctrlKey && !event.metaKey) {
    state.sms=(state.sms+event.key).slice(0,160); state.lastKey=''; render();
  }
});
setInterval(() => { if (state.page==='home') render(); }, 15000);
render();
