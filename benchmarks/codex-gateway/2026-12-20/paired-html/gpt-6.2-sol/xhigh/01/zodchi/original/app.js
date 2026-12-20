'use strict';

const $ = id => document.getElementById(id);
const canvas = $('pixels');
const ctx = canvas.getContext('2d');
const width = canvas.width;
const height = canvas.height;
const cell = 8;
const cols = width / cell;
const rows = height / cell;
const tabs = [...document.querySelectorAll('[data-mode]')];
let mode = 'snake';

const directions = {up: [0,-1], down: [0,1], left: [-1,0], right: [1,0]};
const gameKeys = {ArrowUp:'up', ArrowDown:'down', ArrowLeft:'left', ArrowRight:'right', w:'up', s:'down', a:'left', d:'right', '2':'up', '4':'left', '6':'right', '8':'down'};
const seed = [[10,4],[9,4],[8,4],[7,4],[7,5],[7,6],[6,6],[5,6],[4,6]];
const same = (a,b) => a[0] === b[0] && a[1] === b[1];
const digits = n => String(n).padStart(2,'0');
let snake, food, direction, turn, score, gameState, gameTimer;
let best = 0;
try { best = Math.max(0, Number(localStorage.getItem('3310-snake-best')) || 0); } catch {}

function drawSnake() {
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle = '#384f29';
  ctx.globalAlpha = .23;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) ctx.fillRect(x*cell+4,y*cell+4,1,1);
  ctx.globalAlpha = 1;
  snake.forEach(([x,y],i) => {
    ctx.fillStyle = i ? '#465a34' : '#283b23';
    ctx.fillRect(x*cell+1,y*cell+1,7,7);
    if (!i) {
      ctx.fillStyle = '#c1d489';
      const [dx,dy] = direction;
      if (dx) {
        ctx.fillRect(x*cell+(dx > 0 ? 6 : 2),y*cell+2,1,1);
        ctx.fillRect(x*cell+(dx > 0 ? 6 : 2),y*cell+6,1,1);
      } else {
        ctx.fillRect(x*cell+2,y*cell+(dy > 0 ? 6 : 2),1,1);
        ctx.fillRect(x*cell+6,y*cell+(dy > 0 ? 6 : 2),1,1);
      }
    }
  });
  if (food) {
    const [x,y] = food.map(n => n*cell);
    ctx.fillStyle = '#283b23';
    ctx.fillRect(x+2,y+2,5,5);
    ctx.fillRect(x+3,y+1,3,7);
    ctx.fillRect(x+1,y+3,7,3);
    ctx.clearRect(x+3,y+3,1,1);
  }
}

function syncGame() {
  const labels = {
    ready:['ГОТОВО','Начать игру','Старт',''],
    playing:['В ИГРЕ','Пауза','Пауза',''],
    paused:['ПАУЗА','Продолжить','Далее','ПАУЗА'],
    over:['ИГРА ОКОНЧЕНА','Играть снова','Заново','ИГРА ОКОНЧЕНА'],
    won:['ПОБЕДА','Играть снова','Заново','ПОБЕДА']
  }[gameState];
  $('snake-status').textContent = labels[0];
  $('game-label').textContent = labels[1];
  $('game-button').classList.toggle('is-playing',gameState === 'playing');
  $('score').textContent = digits(score);
  $('best').textContent = digits(best);
  if (mode !== 'snake') return;
  $('lcd-action').textContent = labels[2];
  $('lcd-counter').textContent = digits(score);
  $('lcd-overlay').textContent = labels[3];
  $('lcd-overlay').hidden = !labels[3];
  $('phone-ok').setAttribute('aria-label',labels[1]);
  drawSnake();
}

function resetGame() {
  clearInterval(gameTimer);
  snake = seed.map(point => [...point]);
  food = [13,3];
  direction = directions.right;
  turn = null;
  score = 0;
  gameState = 'ready';
  syncGame();
}

function endGame(state) {
  clearInterval(gameTimer);
  gameState = state;
  syncGame();
}

function stepGame() {
  if (turn) direction = turn;
  turn = null;
  const [x,y] = snake[0];
  const next = [x+direction[0],y+direction[1]];
  const eats = food && same(next,food);
  const body = eats ? snake : snake.slice(0,-1);
  if (next[0] < 0 || next[1] < 0 || next[0] >= cols || next[1] >= rows || body.some(point => same(point,next))) {
    endGame('over');
    return;
  }
  snake.unshift(next);
  if (eats) {
    score++;
    if (score > best) {
      best = score;
      try { localStorage.setItem('3310-snake-best',String(best)); } catch {}
    }
    const free = [];
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!snake.some(point => same(point,[x,y]))) free.push([x,y]);
    food = free.length ? free[Math.floor(Math.random()*free.length)] : null;
    if (!food) { endGame('won'); return; }
    $('score').textContent = digits(score);
    $('best').textContent = digits(best);
    $('lcd-counter').textContent = digits(score);
  } else snake.pop();
  drawSnake();
}

function toggleGame() {
  if (gameState === 'playing') { endGame('paused'); return; }
  if (gameState === 'over' || gameState === 'won') resetGame();
  gameState = 'playing';
  gameTimer = setInterval(stepGame,165);
  syncGame();
}

function steer(name) {
  if (gameState !== 'playing' || turn) return;
  const next = directions[name];
  if (direction[0]*next[0] + direction[1]*next[1] === 0) turn = next;
}

const sms = $('sms-input');
const maps = {
  RU: [' 0','.,!?1','АБВГ2','ДЕЁЖЗ3','ИЙКЛ4','МНОП5','РСТУ6','ФХЦЧ7','ШЩЪЫ8','ЬЭЮЯ9'],
  EN: [' 0','.,!?1','ABC2','DEF3','GHI4','JKL5','MNO6','PQRS7','TUV8','WXYZ9']
};
const legends = {RU:['␣','.,!','АБВГ','ДЕЁЖЗ','ИЙКЛ','МНОП','РСТУ','ФХЦЧ','ШЩЪЫ','ЬЭЮЯ'], EN:['␣','.,!','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ']};
let language = 'RU';
let tap = null;
let tapTimer;

function commitTap() { clearTimeout(tapTimer); tap = null; }

function syncSMS() {
  const used = sms.value.length;
  $('sms-length').textContent = used + ' / ' + sms.maxLength;
  const message = $('lcd-message');
  message.textContent = sms.value || 'Введите текст…';
  message.classList.toggle('empty',!used);
  message.scrollTop = message.scrollHeight;
  if (mode === 'sms') $('lcd-counter').textContent = used + '/' + sms.maxLength;
}

function replaceSMS(start,end,text) {
  const next = sms.value.slice(0,start) + text + sms.value.slice(end);
  if (next.length > sms.maxLength) return false;
  sms.value = next;
  sms.setSelectionRange(start+text.length,start+text.length);
  $('sms-feedback').textContent = '';
  syncSMS();
  return true;
}

function typeOnPhone(key) {
  if (key === '#') { changeLanguage(); return; }
  const chars = key === '*' ? '*+-/:()' : maps[language][Number(key)];
  if (!chars) return;
  const start = sms.selectionStart;
  const end = sms.selectionEnd;
  const cycle = tap && tap.key === key && start === end && start === tap.at + 1;
  const at = cycle ? tap.at : start;
  const index = cycle ? (tap.index + 1) % chars.length : 0;
  commitTap();
  if (replaceSMS(at,end,chars[index])) {
    tap = {key,at,index};
    tapTimer = setTimeout(commitTap,850);
  }
}

function backspaceSMS() {
  commitTap();
  const start = sms.selectionStart;
  const end = sms.selectionEnd;
  const last = start === end ? [...sms.value.slice(0,start)].pop() : '';
  replaceSMS(start-(last ? last.length : 0),end,'');
}

function syncLegends() {
  for (const key of document.querySelectorAll('.keypad [data-key]')) {
    const digit = Number(key.dataset.key);
    if (!Number.isInteger(digit)) continue;
    key.querySelector('small').textContent = mode === 'sms' ? legends[language][digit] : legends.EN[digit];
    if (mode === 'sms') key.setAttribute('aria-label',digit + ', ' + (digit ? legends[language][digit] : 'пробел'));
    else key.setAttribute('aria-label',String(digit));
  }
}

function changeLanguage() {
  commitTap();
  language = language === 'RU' ? 'EN' : 'RU';
  $('sms-lang').textContent = language;
  $('lcd-action').textContent = language + ' · SMS';
  syncLegends();
}

const melody = [[659.25,1],[587.33,1],[369.99,2],[415.30,2],[554.37,1],[493.88,1],[293.66,2],[329.63,2],[493.88,1],[440,1],[277.18,2],[329.63,2],[440,4]];
const beat = .17;
let duration = 0;
const track = melody.map(([frequency,beats]) => {
  const note = {frequency,start:duration,length:beats*beat};
  duration += note.length;
  return note;
});
const profile = [21,34,25,48,62,45,79,56,35,42,69,92,58,77,51,30,62,48,74,40,58,33,45,22];
const waveBars = profile.map(() => $('wave').appendChild(document.createElement('i')));
const clock = seconds => '0:' + digits(Math.floor(seconds));
let audio, oscillator, tuneFrame, tuneToken = 0;
let tuneState = 'idle';

function renderTune(time,playing) {
  const index = playing ? track.findIndex(note => time >= note.start && time < note.start + note.length) : -1;
  const note = track[index];
  const level = note ? 1 - .45*(time-note.start)/note.length : 1;
  const heights = profile.map((h,i) => note ? Math.min(98,8+h*level*(.65+.55*Math.abs(Math.sin(i*.62+index*.8+note.frequency/90)))) : h);
  waveBars.forEach((bar,i) => {
    bar.style.setProperty('--height',heights[i] + '%');
    bar.classList.toggle('hot',playing && i <= time/duration*(waveBars.length-1));
  });
  $('tune-progress').value = Math.min(1,time/duration);
  $('tune-time').textContent = clock(time);
  if (mode !== 'tune') return;
  $('lcd-counter').textContent = clock(time);
  ctx.clearRect(0,0,width,height);
  ctx.fillStyle = '#354b2a';
  for (let i = 0; i < 16; i++) {
    const blocks = Math.round(heights[i+4]/10);
    for (let j = 0; j < blocks; j++) ctx.fillRect(10+i*8,59-j*5,5,4);
  }
  ctx.font = 'bold 9px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('NOKIA TUNE',width/2,77);
  ctx.textAlign = 'start';
}

function syncTune() {
  const busy = tuneState === 'starting' || tuneState === 'playing';
  $('tune-label').textContent = busy ? 'Остановить' : 'Воспроизвести';
  $('tune-button').classList.toggle('is-playing',busy);
  $('tune-status').textContent = {idle:'ГОТОВО',starting:'ЗАПУСК',playing:'ИГРАЕТ',error:'ЗВУК НЕДОСТУПЕН'}[tuneState];
  if (mode === 'tune') {
    $('lcd-action').textContent = busy ? 'Стоп' : 'Слушать';
    $('phone-ok').setAttribute('aria-label',$('tune-label').textContent);
  }
}

function stopTune(state = 'idle') {
  tuneToken++;
  cancelAnimationFrame(tuneFrame);
  if (oscillator) {
    oscillator.onended = null;
    try { oscillator.stop(); } catch {}
    oscillator = null;
  }
  tuneState = state;
  syncTune();
  renderTune(0,false);
}

async function toggleTune() {
  if (tuneState === 'playing' || tuneState === 'starting') { stopTune(); return; }
  const token = ++tuneToken;
  tuneState = 'starting';
  syncTune();
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Audio unavailable');
    audio ||= new Audio();
    if (audio.state !== 'running') await audio.resume();
    if (tuneToken !== token || mode !== 'tune') return;
    const voice = audio.createOscillator();
    const volume = audio.createGain();
    const start = audio.currentTime + .025;
    voice.type = 'square';
    volume.gain.value = 0;
    voice.connect(volume);
    volume.connect(audio.destination);
    for (const note of track) {
      const at = start + note.start;
      voice.frequency.setValueAtTime(note.frequency,at);
      volume.gain.setValueAtTime(0,at);
      volume.gain.linearRampToValueAtTime(.043,at+.008);
      volume.gain.setValueAtTime(.043,at+note.length-.045);
      volume.gain.linearRampToValueAtTime(0,at+note.length-.018);
    }
    voice.onended = () => {
      voice.disconnect();
      volume.disconnect();
      if (token === tuneToken) { oscillator = null; stopTune(); }
    };
    oscillator = voice;
    voice.start(start);
    voice.stop(start+duration);
    tuneState = 'playing';
    syncTune();
    const animate = () => {
      if (token !== tuneToken) return;
      renderTune(Math.min(duration,Math.max(0,audio.currentTime-start)),true);
      tuneFrame = requestAnimationFrame(animate);
    };
    animate();
  } catch {
    if (token === tuneToken) stopTune('error');
  }
}

function selectMode(next) {
  if (mode !== next) {
    if (mode === 'snake' && gameState === 'playing') endGame('paused');
    if (mode === 'tune') stopTune();
    commitTap();
  }
  mode = next;
  for (const tab of tabs) {
    const selected = tab.dataset.mode === mode;
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex = selected ? 0 : -1;
    $(tab.getAttribute('aria-controls')).hidden = !selected;
  }
  $('lcd-overlay').hidden = true;
  $('lcd-message').hidden = mode !== 'sms';
  canvas.hidden = mode === 'sms';
  $('lcd-title').textContent = {snake:'ЗМЕЙКА',sms:'СООБЩЕНИЕ',tune:'РИНГТОН'}[mode];
  canvas.setAttribute('aria-label',mode === 'tune' ? 'Пиксельный визуализатор рингтона' : 'Пиксельное поле игры Змейка');
  $('phone-back').setAttribute('aria-label',{snake:'Сбросить игру',sms:'Удалить символ',tune:'Остановить рингтон'}[mode]);
  syncLegends();
  if (mode === 'snake') syncGame();
  if (mode === 'tune') { syncTune(); renderTune(0,false); }
  if (mode === 'sms') {
    $('phone-ok').setAttribute('aria-label','Вставить пробел');
    $('lcd-action').textContent = language + ' · SMS';
    syncSMS();
  }
}

function cycleMode(offset) {
  const index = tabs.findIndex(tab => tab.dataset.mode === mode);
  selectMode(tabs[(index+offset+tabs.length)%tabs.length].dataset.mode);
}

function phoneKey(key) {
  if (mode === 'sms') typeOnPhone(key);
  else if (mode === 'snake') {
    if (key === '5') toggleGame();
    else if (Object.hasOwn(gameKeys,key)) steer(gameKeys[key]);
  }
}

for (const tab of tabs) {
  tab.addEventListener('click',() => selectMode(tab.dataset.mode));
  tab.addEventListener('keydown',event => {
    if (!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Home') selectMode(tabs[0].dataset.mode);
    else if (event.key === 'End') selectMode(tabs[tabs.length-1].dataset.mode);
    else cycleMode(event.key === 'ArrowLeft' ? -1 : 1);
    tabs.find(item => item.dataset.mode === mode).focus();
  });
}
for (const key of document.querySelectorAll('[data-key]')) key.addEventListener('click',() => phoneKey(key.dataset.key));
$('phone-ok').addEventListener('click',() => {
  if (mode === 'snake') toggleGame();
  if (mode === 'tune') toggleTune();
  if (mode === 'sms') { commitTap(); replaceSMS(sms.selectionStart,sms.selectionEnd,' '); }
});
$('phone-back').addEventListener('click',() => {
  if (mode === 'snake') resetGame();
  if (mode === 'tune') stopTune();
  if (mode === 'sms') backspaceSMS();
});
$('phone-up').addEventListener('click',() => mode === 'snake' && gameState === 'playing' ? steer('up') : cycleMode(-1));
$('phone-down').addEventListener('click',() => mode === 'snake' && gameState === 'playing' ? steer('down') : cycleMode(1));
$('game-button').addEventListener('click',toggleGame);
$('tune-button').addEventListener('click',toggleTune);
$('sms-lang').addEventListener('click',changeLanguage);
sms.addEventListener('input',() => { commitTap(); $('sms-feedback').textContent = ''; syncSMS(); });
sms.addEventListener('focus',commitTap);
$('clear-sms').addEventListener('click',() => { commitTap(); replaceSMS(0,sms.value.length,''); sms.focus(); });
$('copy-sms').addEventListener('click',async () => {
  commitTap();
  if (!sms.value) { $('sms-feedback').textContent = 'Сообщение пустое'; return; }
  const text = sms.value;
  try {
    await navigator.clipboard.writeText(text);
    if (sms.value === text) $('sms-feedback').textContent = 'Скопировано';
  } catch {
    if (mode !== 'sms' || sms.value !== text) return;
    sms.focus();
    sms.select();
    $('sms-feedback').textContent = 'Текст выделен — скопируйте вручную';
  }
});
window.addEventListener('keydown',event => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.isComposing || event.target.closest?.('textarea,input,[contenteditable]')) return;
  const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
  if (mode === 'snake' && gameState === 'playing' && Object.hasOwn(gameKeys,key)) {
    event.preventDefault();
    steer(gameKeys[key]);
  } else if (mode === 'snake' && !event.repeat && (key === '5' || (key === 'Escape' && gameState === 'playing'))) {
    event.preventDefault();
    toggleGame();
  } else if (mode === 'sms' && /^[0-9*#]$/.test(key)) {
    event.preventDefault();
    if (!event.repeat) typeOnPhone(key);
  } else if (mode === 'sms' && key === 'Backspace') {
    event.preventDefault();
    backspaceSMS();
  }
});
document.addEventListener('visibilitychange',() => {
  if (!document.hidden) return;
  if (mode === 'snake' && gameState === 'playing') endGame('paused');
  if (mode === 'tune') stopTune();
});

$('tune-total').textContent = clock(Math.ceil(duration));
resetGame();
selectMode('snake');
