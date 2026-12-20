'use strict';

const $ = id => document.getElementById(id);
const canvas = $('pixels');
const ctx = canvas.getContext('2d');
const sms = $('sms-input');
const modeButtons = [...document.querySelectorAll('[data-mode]')];
const numberKeys = [...document.querySelectorAll('[data-key]')];
const directions = {up:[0,-1], down:[0,1], left:[-1,0], right:[1,0]};
const digitDirections = {'2':'up','4':'left','6':'right','8':'down'};
const glyphs = {'1':'.,?!1','2':'АБВГ2','3':'ДЕЁЖЗ3','4':'ИЙКЛ4','5':'МНОП5','6':'РСТУ6','7':'ФХЦЧ7','8':'ШЩЪЫ8','9':'ЬЭЮЯ9','0':' 0','*':'*+-', '#':'\n#'};
const notes = [[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
const beat = 0.175;
let timeline = 0;
const melody = notes.map(([pitch, length]) => {
  const note = {pitch, offset:timeline, duration:length * beat};
  timeline += note.duration;
  return note;
});
const bars = melody.map(note => {
  const bar = document.createElement('span');
  bar.style.height = `${11 + (note.pitch - 61) * 1.65}px`;
  $('tone-bars').append(bar);
  return bar;
});
const cols = 32, rows = 17;
let mode = 'snake', state = 'ready', snake, food, velocity, queued, score = 0, record = 0;
let gameClock = 0, tapped = null, audio = null, audioJob = null, animation = 0, audioTicket = 0;
try {
  record = Math.max(0, Number(localStorage.getItem('3310-record')) || 0);
  sms.value = (localStorage.getItem('3310-sms') || '').slice(0,160);
} catch (_) { /* The phone also works without storage. */ }

const count = n => String(n).padStart(2,'0');
const tell = text => { $('feedback').textContent = text; };
function actionLabel(id, icon, label) {
  const marker = document.createElement('span');
  marker.setAttribute('aria-hidden','true');
  marker.textContent = icon;
  $(id).replaceChildren(marker, ` ${label}`);
}
function lcdFooter(left, right, center = '') {
  $('lcd-left').textContent = left;
  $('lcd-right').textContent = right;
  $('lcd-center').textContent = center;
}
function pixelGrid() {
  ctx.clearRect(0,0,160,88);
  ctx.fillStyle = '#344b2230';
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) ctx.fillRect(x*5+2,y*5+3,1,1);
  }
}
function drawSnake() {
  pixelGrid();
  if (food) {
    const [x,y] = food;
    ctx.fillStyle = '#344921';
    const fx = x*5, fy = y*5+1;
    ctx.fillRect(fx+2,fy,1,5);
    ctx.fillRect(fx,fy+2,5,1);
  }
  snake.forEach(([x,y],i) => {
    ctx.fillStyle = i === 0 ? '#253717' : '#40562d';
    ctx.fillRect(x*5,y*5+1,5,5);
    if (i > 0) {
      ctx.fillStyle = '#b2ca7e70';
      ctx.fillRect(x*5+1,y*5+2,2,1);
    } else {
      const [dx,dy] = velocity;
      ctx.fillStyle = '#d7e9ae';
      if (dx) {
        ctx.fillRect(x*5+(dx > 0 ? 3 : 1),y*5+2,1,1);
        ctx.fillRect(x*5+(dx > 0 ? 3 : 1),y*5+4,1,1);
      } else {
        ctx.fillRect(x*5+1,y*5+(dy > 0 ? 4 : 2),1,1);
        ctx.fillRect(x*5+3,y*5+(dy > 0 ? 4 : 2),1,1);
      }
    }
  });
  if (state === 'over' || state === 'won' || state === 'paused') {
    ctx.fillStyle = '#a8c277';
    ctx.fillRect(29,35,102,18);
    ctx.strokeStyle = '#344921';
    ctx.strokeRect(29.5,35.5,101,17);
    ctx.fillStyle = '#253717';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(state === 'paused' ? 'ПАУЗА' : state === 'won' ? 'ПОБЕДА' : 'КОНЕЦ ИГРЫ',80,47);
  }
  lcdFooter(`СЧЁТ ${count(score)}`,`РЕК ${count(record)}`,state === 'ready' ? '▶' : '');
}
function stopGame(next) {
  clearInterval(gameClock);
  gameClock = 0;
  if (next) state = next;
}
function previewSnake() {
  stopGame('ready');
  snake = [[21,5],[20,5],[19,5],[18,5],[17,5],[16,5],[15,5],[15,6],[15,7],[15,8],[15,9],[15,10],[14,10],[13,10],[12,10],[11,10],[10,10],[9,10],[8,10],[8,11],[8,12],[8,13],[7,13],[6,13]];
  food = [25,5];
  velocity = [1,0];
  queued = null;
  score = 0;
  actionLabel('play-snake','▶','Начать игру');
  drawSnake();
}
function placeFood() {
  const occupied = new Set(snake.map(([x,y]) => y*cols+x));
  const free = [];
  for (let i=0;i<cols*rows;i++) if (!occupied.has(i)) free.push(i);
  if (!free.length) return null;
  const cell = free[Math.floor(Math.random()*free.length)];
  return [cell%cols,Math.floor(cell/cols)];
}
function endGame(next, message) {
  stopGame(next);
  actionLabel('play-snake','▶','Играть снова');
  tell(`${message} Счёт: ${score}.`);
  drawSnake();
}
function step() {
  if (queued) {velocity = queued; queued = null;}
  const x = snake[0][0]+velocity[0], y = snake[0][1]+velocity[1];
  const growth = food && x === food[0] && y === food[1];
  const limit = growth ? snake.length : snake.length-1;
  if (x < 0 || y < 0 || x >= cols || y >= rows || snake.slice(0,limit).some(([sx,sy]) => x === sx && y === sy)) {
    endGame('over','Игра окончена.');
    return;
  }
  snake.unshift([x,y]);
  if (growth) {
    score++;
    if (score > record) {
      record = score;
      try { localStorage.setItem('3310-record',String(record)); } catch (_) {}
    }
    food = placeFood();
    if (!food) {endGame('won','Поле заполнено!'); return;}
  } else snake.pop();
  drawSnake();
}
function toggleGame() {
  if (state === 'running') {
    stopGame('paused');
    actionLabel('play-snake','▶','Продолжить');
    tell('Игра на паузе.');
  } else {
    if (state !== 'paused') {
      snake = [[10,8],[9,8],[8,8],[7,8],[6,8]];
      food = [16,8];
      velocity = [1,0];
      queued = null;
      score = 0;
    }
    state = 'running';
    gameClock = setInterval(step,145);
    actionLabel('play-snake','Ⅱ','Пауза');
    tell('');
  }
  drawSnake();
}
function steer(which) {
  if (state !== 'running' || queued) return;
  const next = directions[which];
  if (next && next[0]*velocity[0]+next[1]*velocity[1] === 0) queued = next;
}

function renderSMS(scroll = false) {
  const value = sms.value;
  $('sms-count').textContent = `${value.length} / 160`;
  $('save-sms').disabled = !value.trim();
  if (mode !== 'sms') return;
  $('lcd-message').textContent = value;
  if (scroll) $('lcd-message').scrollTop = $('lcd-message').scrollHeight;
  lcdFooter('ТЕКСТ',`${value.length}/160`);
}
function editSMS(key) {
  const options = glyphs[key];
  const now = performance.now();
  const last = tapped;
  const start = sms.selectionStart, end = sms.selectionEnd;
  if (last && last.key === key && now-last.time < 900 && start === last.position+1 && end === start) {
    const index = (last.index+1)%options.length;
    sms.setRangeText(options[index],last.position,start,'end');
    tapped = {key,index,position:last.position,time:now};
  } else {
    if (sms.value.length - (end-start) >= 160) return;
    sms.setRangeText(options[0],start,end,'end');
    tapped = {key,index:0,position:start,time:now};
  }
  tell('');
  renderSMS(true);
}
function eraseSMS() {
  tapped = null;
  let start = sms.selectionStart, end = sms.selectionEnd;
  if (start === end && start > 0) {
    const previous = [...sms.value.slice(0,start)].pop();
    start -= previous.length;
  }
  sms.setRangeText('',start,end,'end');
  tell('');
  renderSMS(true);
}
function saveSMS() {
  if (!sms.value.trim()) {tell('Сначала наберите сообщение.'); return;}
  tapped = null;
  try {
    localStorage.setItem('3310-sms',sms.value);
    tell('SMS сохранено как черновик на этом устройстве.');
    lcdFooter('ЧЕРНОВИК',`${sms.value.length}/160`);
  } catch (_) { tell('Не удалось сохранить черновик в браузере. Текст остался в поле.'); }
}

function drawTone(index = -1, phase = 0, finished = false) {
  pixelGrid();
  ctx.fillStyle = '#40562d';
  let oldHeight = 0;
  for (let x = 0; x < 160; x += 2) {
    const px = x/159;
    const h = index < 0 ? 0 : Math.round(Math.sin(x*(.2+(melody[index].pitch-61)/160) - phase*16) * Math.sin(Math.PI*px) * (27-15*phase));
    ctx.fillRect(x,44+Math.min(oldHeight,h),2,Math.max(1,Math.abs(oldHeight-h)));
    oldHeight = h;
  }
  for (let i=0;i<bars.length;i++) {
    bars[i].classList.toggle('played',finished || i < index);
    bars[i].classList.toggle('current',i === index);
  }
  $('tone-progress').textContent = `${count(finished ? notes.length : index+1)} / ${notes.length}`;
  lcdFooter('MELODY',index < 0 ? '■' : '♪');
}
function stopTone(finished = false) {
  audioTicket++;
  cancelAnimationFrame(animation);
  animation = 0;
  if (audioJob) {
    for (const osc of audioJob) {try { osc.stop(); } catch (_) {}}
    audioJob = null;
  }
  actionLabel('play-tone','▶',finished ? 'Повторить' : 'Воспроизвести');
  if (mode === 'tone') drawTone(-1,0,finished);
}
async function toggleTone() {
  if (audioJob) {stopTone(); tell(''); return;}
  const ticket = ++audioTicket;
  const sources = [];
  try {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) throw new Error('Audio unavailable');
    audio ||= new Context();
    if (audio.state !== 'running') await audio.resume();
    if (ticket !== audioTicket || mode !== 'tone') return;
    const start = audio.currentTime+.035;
    audioJob = sources;
    for (const note of melody) {
      const time = start+note.offset;
      const end = time+note.duration*.88;
      const osc = audio.createOscillator();
      const envelope = audio.createGain();
      osc.type = 'triangle';
      osc.frequency.value = 440*Math.pow(2,(note.pitch-69)/12);
      envelope.gain.setValueAtTime(.0001,time);
      envelope.gain.linearRampToValueAtTime(.22,time+.009);
      envelope.gain.exponentialRampToValueAtTime(.0001,end);
      osc.connect(envelope);
      envelope.connect(audio.destination);
      osc.onended = () => {osc.disconnect(); envelope.disconnect();};
      osc.start(time);
      osc.stop(end);
      sources.push(osc);
    }
    tell('');
    actionLabel('play-tone','■','Остановить');
    const paint = () => {
      if (ticket !== audioTicket) return;
      const elapsed = audio.currentTime-start;
      if (elapsed >= timeline) {stopTone(true); return;}
      let i = 0;
      while (i+1 < melody.length && elapsed >= melody[i+1].offset) i++;
      drawTone(i,Math.max(0,(elapsed-melody[i].offset)/melody[i].duration));
      animation = requestAnimationFrame(paint);
    };
    paint();
  } catch (_) {
    if (ticket === audioTicket) {stopTone(); tell('Не удалось включить звук в этом браузере.');}
  }
}

function setMode(next) {
  if (mode !== next) {
    stopGame();
    stopTone();
    tapped = null;
  }
  mode = next;
  tell('');
  for (const button of modeButtons) {
    const active = button.dataset.mode === mode;
    button.setAttribute('aria-pressed',String(active));
    $(`panel-${button.dataset.mode}`).hidden = !active;
  }
  $('lcd-message').hidden = mode !== 'sms';
  canvas.hidden = mode === 'sms';
  $('lcd-title').textContent = {snake:'ЗМЕЙКА',sms:'SMS',tone:'NOKIA TUNE'}[mode];
  if (mode === 'snake') {
    canvas.setAttribute('aria-label','Пиксельное поле игры Змейка');
    previewSnake();
  } else if (mode === 'sms') {
    renderSMS(true);
  } else {
    canvas.setAttribute('aria-label','Пиксельная визуализация рингтона Nokia Tune');
    drawTone();
  }
}
for (const button of modeButtons) button.addEventListener('click',() => {
  if (mode !== button.dataset.mode) setMode(button.dataset.mode);
});
for (const button of numberKeys) {
  button.addEventListener('pointerdown',event => {
    if (mode === 'sms' && event.isPrimary && document.activeElement === sms) event.preventDefault();
  });
  button.addEventListener('click',() => {
    const key = button.dataset.key;
    if (mode === 'sms') editSMS(key);
    else if (mode === 'snake') steer(digitDirections[key]);
  });
}
for (const button of document.querySelectorAll('[data-dir]')) button.addEventListener('click',() => {
  if (mode === 'snake' && state === 'running') steer(button.dataset.dir);
  else {
    const index = modeButtons.findIndex(b => b.dataset.mode === mode);
    setMode(modeButtons[(index+(button.dataset.dir === 'up' ? 2 : 1))%3].dataset.mode);
  }
});
$('select').addEventListener('click',() => {
  if (mode === 'snake') toggleGame();
  else if (mode === 'sms') saveSMS();
  else toggleTone();
});
$('back').addEventListener('click',() => {
  if (mode === 'sms') eraseSMS();
  else if (mode === 'snake') {previewSnake(); tell('');}
  else {stopTone(); tell('');}
});
$('play-snake').addEventListener('click',toggleGame);
$('play-tone').addEventListener('click',toggleTone);
$('save-sms').addEventListener('click',saveSMS);
sms.addEventListener('input',() => {tapped = null; tell(''); renderSMS(true);});
sms.addEventListener('click',() => {tapped = null;});
window.addEventListener('keydown',event => {
  if (event.ctrlKey || event.altKey || event.metaKey || event.target.matches?.('textarea,input,[contenteditable]')) return;
  if (mode !== 'snake') return;
  if (event.code === 'Space' && !event.target.closest?.('button')) {
    event.preventDefault();
    if (!event.repeat) toggleGame();
    return;
  }
  const arrow = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[event.key];
  const letter = {KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right'}[event.code];
  const direction = arrow || digitDirections[event.key] || letter;
  if (!direction || state !== 'running') return;
  event.preventDefault();
  steer(direction);
});
document.addEventListener('visibilitychange',() => {
  if (document.hidden && mode === 'snake' && state === 'running') toggleGame();
});
setMode('snake');
