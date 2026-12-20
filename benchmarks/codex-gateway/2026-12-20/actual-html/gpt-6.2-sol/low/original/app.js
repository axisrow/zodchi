const $ = id => document.getElementById(id);
const tabs = [...document.querySelectorAll('[data-mode]')];
let mode = 'home';
function open(next) {
  if (next === 'snake' && mode !== 'snake') resetSnake();
  if (next !== 'snake') stopSnake();
  if (next !== 'tone') stopTone();
  resetTap();
  mode = next;
  for (const id of ['home', 'snake', 'sms', 'tone']) $(id).hidden = id !== mode;
  tabs.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.mode === mode)));
}
tabs.forEach(tab => tab.onclick = () => open(tab.dataset.mode));
$('back').onclick = () => open('home');
$('ok').onclick = () => {
  if (mode === 'home') open('snake');
  else if (mode === 'snake') startSnake();
  else if (mode === 'sms') saveMessage();
  else if (mode === 'tone') sound ? stopTone() : playTone();
};
$('clear').onclick = () => { if (mode === 'sms') erase(); };

const ctx = $('board').getContext('2d');
const cols = 24, rows = 12;
const moves = {2:[0,-1],4:[-1,0],6:[1,0],8:[0,1]};
let body, food, direction, queued, score, gameTimer, turned;
const same = (a,b) => a[0] === b[0] && a[1] === b[1];
function placeFood() {
  const free = [];
  for (let y=0;y<rows;y++) for (let x=0;x<cols;x++) if (!body.some(p => same(p,[x,y]))) free.push([x,y]);
  food = free[Math.floor(Math.random()*free.length)];
}
function draw() {
  ctx.clearRect(0,0,120,60);
  body.forEach(([x,y],i) => { ctx.fillStyle = i ? '#3d552b' : '#203218'; ctx.fillRect(x*5,y*5,4,4); });
  if (food) { ctx.fillStyle='#203218'; ctx.fillRect(food[0]*5+1,food[1]*5+1,3,3); }
  $('score').textContent = String(score).padStart(2,'0');
}
function resetSnake() {
  body = [[9,6],[8,6],[7,6]];
  direction = queued = moves[6]; score = 0; turned = false;
  placeFood(); draw(); $('game-status').textContent = 'OK — начать';
}
function stopSnake() { clearInterval(gameTimer); gameTimer = null; }
function startSnake() {
  if (gameTimer) { stopSnake(); $('game-status').textContent = 'Пауза · OK — продолжить'; return; }
  if ($('game-status').dataset.over === 'yes') resetSnake();
  $('game-status').dataset.over = '';
  $('game-status').textContent = 'Стрелки или 2 / 4 / 6 / 8';
  gameTimer = setInterval(tick, 145);
}
function finish(text) { stopSnake(); $('game-status').dataset.over = 'yes'; $('game-status').textContent = text; }
function tick() {
  direction = queued; turned = false;
  const head = body[0].map((v,i) => v+direction[i]);
  const [x,y] = head, eat = food && same(head,food);
  if (x<0 || x>=cols || y<0 || y>=rows || body.slice(0,eat?body.length:-1).some(p=>same(p,head))) return finish('Конец · OK — заново');
  body.unshift(head);
  if (eat) { score++; placeFood(); } else body.pop();
  draw();
  if (!food) finish('Победа · OK — заново');
}
function steer(key) {
  const d = moves[key];
  if (gameTimer && d && !turned && !same(d, direction) && !same(d, direction.map(v=>-v))) { queued = d; turned = true; }
}

const message = $('message');
const letters = {1:'.,?!1',2:'абвг2',3:'деёжз3',4:'ийкл4',5:'мноп5',6:'рсту6',7:'фхцч7',8:'шщъы8',9:'ьэюя9',0:' 0','*':'+-:;()'};
let tap, upper = false;
function resetTap() { tap = null; }
function updateMessage(text = 'Клавиши · OK — сохранить') { $('count').textContent = `${message.value.length}/160`; $('sms-status').textContent = text; }
try { message.value = (localStorage.getItem('3310-draft') || '').slice(0,160); } catch {}
updateMessage();
message.addEventListener('input', () => { resetTap(); updateMessage(); });
function insert(key) {
  if (key === '#') { resetTap(); upper = !upper; updateMessage(upper ? 'Верхний регистр' : 'Нижний регистр'); return; }
  const now = Date.now(), end = message.selectionEnd;
  const cycle = tap && tap.key === key && now-tap.time<850 && message.selectionStart===end && tap.end===end;
  const start = cycle ? end-1 : message.selectionStart;
  if (message.value.length-end+start >= 160) return;
  const choices = letters[key];
  const index = cycle ? (tap.index+1)%choices.length : 0;
  const ch = choices[index];
  message.setRangeText(upper ? ch.toUpperCase() : ch,start,end,'end');
  tap = {key,time:now,index,end:message.selectionEnd}; updateMessage();
}
function erase() {
  resetTap();
  let start=message.selectionStart, end=message.selectionEnd;
  if (start===end && start>0) start -= [...message.value.slice(0,start)].pop().length;
  message.setRangeText('',start,end,'end'); updateMessage();
}
function saveMessage() {
  resetTap();
  try { localStorage.setItem('3310-draft',message.value); updateMessage('Черновик сохранён'); }
  catch { updateMessage('Не удалось сохранить'); }
}
document.querySelectorAll('[data-key]').forEach(button => button.onclick = () => {
  if (mode === 'sms') insert(button.dataset.key);
  if (mode === 'snake') steer(button.dataset.key);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && mode !== 'home') { open('home'); return; }
  if (mode !== 'snake' || event.altKey || event.ctrlKey || event.metaKey) return;
  const key = {ArrowUp:'2',ArrowLeft:'4',ArrowRight:'6',ArrowDown:'8'}[event.key] || event.key;
  if (moves[key]) { event.preventDefault(); steer(key); }
});

const bars = Array.from({length:18}, () => $('tone').querySelector('.bars').appendChild(document.createElement('i')));
const melody = [[76,2],[74,2],[66,4],[68,4],[73,2],[71,2],[62,4],[64,4],[71,2],[69,2],[61,4],[64,4],[69,8]];
let audioContext, sound;
function stopTone() {
  if (sound) {
    cancelAnimationFrame(sound.frame);
    for (const node of sound.notes) { try { node.stop(); } catch {} node.disconnect(); }
    sound = null;
  }
  bars.forEach(bar => bar.style.removeProperty('--h'));
  $('tone-status').textContent = 'OK — воспроизвести';
}
async function playTone() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) { $('tone-status').textContent = 'Звук недоступен'; return; }
  const run = {notes:[],frame:0}; sound = run;
  try {
    audioContext ||= new Audio();
    await audioContext.resume();
    if (sound !== run) return;
    const analyser = audioContext.createAnalyser(); analyser.fftSize = 512;
    const volume = audioContext.createGain(); volume.gain.value = 0.075;
    volume.connect(analyser); analyser.connect(audioContext.destination);
    let t = audioContext.currentTime + 0.04;
    for (const [note, beats] of melody) {
      const osc = audioContext.createOscillator(), envelope = audioContext.createGain();
      const length = beats * 0.065;
      osc.type = 'triangle'; osc.frequency.value = 440 * 2 ** ((note-69)/12);
      envelope.gain.setValueAtTime(0,t); envelope.gain.linearRampToValueAtTime(1,t+0.008); envelope.gain.linearRampToValueAtTime(0,t+length-0.012);
      osc.connect(envelope); envelope.connect(volume); osc.start(t); osc.stop(t+length);
      run.notes.push(osc); t += length;
    }
    const bins = new Uint8Array(analyser.frequencyBinCount);
    const last = run.notes.at(-1);
    last.onended = () => { if (sound === run) stopTone(); };
    $('tone-status').textContent = 'OK — остановить';
    function animate() {
      if (sound !== run) return;
      analyser.getByteFrequencyData(bins);
      bars.forEach((bar,i) => {
        const start = i*3+1;
        const peak = Math.max(bins[start],bins[start+1],bins[start+2]);
        bar.style.setProperty('--h', `${10+peak*90/255}%`);
      });
      run.frame = requestAnimationFrame(animate);
    }
    animate();
  } catch { if (sound === run) { stopTone(); $('tone-status').textContent = 'Не удалось включить звук'; } }
}
