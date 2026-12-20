'use strict';

const $ = selector => document.querySelector(selector);
const modes = document.querySelectorAll('[data-mode]');
const screenCanvas = $('#screen');
const input = $('#typing');
const ctx = screenCanvas.getContext('2d');
const helpDialog = $('#instructions');
let mode = 'snake';
let sound = true;

// A small, locally generated texture for the painted plastic and paper.
function addGrain() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 140;
  const brush = tile.getContext('2d');
  const data = brush.createImageData(140, 140);
  for (let i = 0; i < data.data.length; i += 4) {
    const shade = Math.random() * 255;
    data.data.set([shade, shade, shade, 255], i);
  }
  brush.putImageData(data, 0, 0);
  document.documentElement.style.setProperty('--grain', 'url(' + tile.toDataURL() + ')');
}

// The switch recess stays still while the silver cap moves down.
const keypad = new Map();
function makeKey(code, name, x, y, w, h, angle, path, legend) {
  const button = document.createElement('button');
  button.dataset.key = code;
  button.setAttribute('aria-label', name);
  button.style.cssText = `left:${x / 3.6}%;top:${y / 8.2}%;width:${w / 3.6}%;height:${h / 8.2}%;--angle:${angle}deg`;
  button.innerHTML = `<svg viewBox="${-w / 2} ${-h / 2} ${w} ${h}" aria-hidden="true">
    <g stroke-linejoin="round">
      <path d="${path}" transform="translate(0 3)" fill="#050814" stroke="#667391" stroke-width="9" opacity=".52"/>
      <path d="${path}" transform="translate(0 2)" stroke="#080d1a" stroke-width="9"/>
      <path d="${path}" transform="translate(0 3)" stroke="#01030a" stroke-width="6"/>
      <g class="cap">
        <path d="${path}" fill="url(#keyside)" stroke="url(#keyside)" stroke-width="3" transform="translate(0 3)"/>
        <path d="${path}" fill="url(#keyface)" stroke="url(#keyrim)" stroke-width="2"/>
        ${legend}
      </g>
    </g></svg>`;
  button.addEventListener('pointerdown', event => {
    if (event.pointerType === 'mouse') event.preventDefault();
  });
  button.addEventListener('click', () => press(code));
  $('#keys').append(button);
  keypad.set(code, button);
}

function buildKeypad() {
  makeKey('ok', 'Старт', 180, 392, 134, 62, 0,
    'M-63-9C-66-25-49-25-30-24Q0-22 30-24C49-25 66-25 63-9C58 14 37 25 0 25S-58 14-63-9Z',
    '<path d="M-31-1Q0 3 31-1" fill="none" stroke="#07386b" stroke-width="8" stroke-linecap="round"/><path d="M-31-1Q0 3 31-1" fill="none" stroke="#2095d7" stroke-width="4.8" stroke-linecap="round"/>');
  makeKey('clear', 'C — сброс', 76, 424, 92, 54, 32,
    'M-41 0C-41-17-25-24-2-23C21-22 42-16 42 0C42 16 24 22 0 22C-24 22-41 16-41 0Z',
    '<text text-anchor="middle" y="9" font-size="29">C</text>');

  // Two halves of a single diagonal scroll rocker.
  for (const sign of [-1, 1]) {
    const up = sign === 1;
    const half = up
      ? 'M-18-22Q-23-22-23-16L-23 16Q-23 22-18 22C13 23 23 12 23 0S12-23-18-22Z'
      : 'M18 22Q23 22 23 16L23-16Q23-22 18-22C-13-23-23-12-23 0S-12 23 18 22Z';
    const arrow = up ? 'M-8 3L0-6L8 3' : 'M-8-3L0 6L8-3';
    makeKey(up ? 'up' : 'down', up ? 'Вверх' : 'Вниз',
      284 + sign * 22, 424 - sign * 13.75, 52, 48, -32,
      half,
      `<path d="${arrow}" transform="translate(${-sign * 3} 0) rotate(32)" fill="none" stroke="#172039" stroke-width="3.6" stroke-linecap="round"/>`);
  }

  const digits = '123456789*0#';
  const labels = ['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','','⇧'];
  const side = 'M-40 0C-40-18-24-23-3-23C22-23 40-17 40 0S23 23 0 23C-23 23-40 16-40 0Z';
  for (let i = 0; i < digits.length; i++) {
    const col = i % 3 - 1;
    const row = Math.floor(i / 3);
    const digit = digits[i];
    let detail = `<text x="-3" y="6" font-size="${i < 9 ? 16 : 21}" letter-spacing="-.6">${labels[i]}</text>`;
    if (digit === '1') detail = '<path d="M6 4a5 5 0 1 1 .1 0H20a5 5 0 1 1 .1 0" fill="none" stroke="#141d33" stroke-width="2.3"/>';
    if (digit === '0') detail = '<path d="M2 0V5H22V0" fill="none" stroke="#141d33" stroke-width="2.4"/>';
    const legend = `<text x="-17" y="${digit === '*' ? 17 : 10}" text-anchor="middle" font-size="${digit === '*' ? 39 : 28}">${digit}</text>` + detail;
    makeKey(digit, (digit + ' ' + labels[i]).trim(), 180 + col * 99,
      501 + row * 70 + (col === 0 ? 11 : 0), 89, 55, -col * (12 - row * 1.5), side, legend);
  }
}

// Each row of a five-dot glyph is represented by one base-32 digit.
const letters = {
  ' ':'0000000','0':'ehjlphe','1':'4c4444e','2':'eh1248v','3':'u11e11u','4':'26aiv22',
  '5':'vggu11u','6':'egguhhe','7':'v124888','8':'ehhehhe','9':'ehhf11e',
  A:'ehhvhhh',B:'uhhuhhu',C:'ehggghe',D:'sihhhis',E:'vgguggv',F:'vgguggg',
  G:'fggnhhf',H:'hhhvhhh',I:'e44444e',J:'72222ic',K:'hikokih',L:'ggggggv',
  M:'hrllhhh',N:'hppljjh',O:'ehhhhhe',P:'uhhuggg',Q:'ehhhlid',R:'uhhukih',
  S:'fgge11u',T:'v444444',U:'hhhhhhe',V:'hhhhha4',W:'hhhllla',X:'hha4ahh',Y:'hha4444',Z:'v1248gv',
  Б:'vgguhhu',Г:'vgggggg',Д:'7aaaavh',Ё:'a0vgugv',Ж:'lllelll',З:'eh161he',И:'hhjlpph',
  Й:'a4hjlph',Л:'7aaaaah',П:'vhhhhhh',У:'hhhf11u',Ф:'4ellle4',Ц:'iiiiiv1',
  Ч:'hhhf111',Ш:'llllllv',Щ:'lllllv1',Ъ:'ogguhhu',Ы:'hhhtllt',Ь:'ggguhhu',Э:'eh171he',
  Ю:'illtlli',Я:'fhhf59h',
  a:'00e1fhf',b:'ggmphhu',c:'00fgggf',d:'11djhhf',e:'00ehvgf',f:'68u8888',
  g:'00fhhf1',h:'gguhhhh',i:'40c444e',j:'206222c',k:'ggikoki',l:'c44444e',m:'00qllll',n:'00uhhhh',
  o:'00ehhhe',p:'00uhhug',q:'00fhhf1',r:'00noggg',s:'00fge1u',
  t:'88u8887',u:'00hhhhf',v:'00hhha4',w:'00hhlla',x:'00ha4ah',y:'00hhf1e',z:'00v248v',
  б:'3cguhhe',в:'00uiuiu',г:'00vgggg',д:'007aavh',ё:'0aehvgf',ж:'00llell',з:'00u161u',
  и:'00hjlph',й:'a4hjlph',к:'00ikoki',л:'007aaah',м:'00hrlhh',н:'00hhvhh',п:'00vhhhh',
  т:'00v4444',ф:'04elle4',ц:'00iiiv1',ч:'00hhf11',ш:'00llllv',щ:'00lllv1',ъ:'00oguhu',
  ы:'00hhtlt',ь:'00gguhu',э:'00e171e',ю:'00iltli',я:'00fhf9h',
  '!':'4444404','?':'eh12404','-':'000e000','+':'004v400','/':'112448g',',':'0000048','.':'0000004',
  ':':'0040040',';':'0040048','(':'2488842',')':'8422248','#':'aavavaa','*':'04lel40',
  '=':'00v0v00','"':'aa00000',"'":'4400000','@':'ehlnnge','_':'000000v','%':'op248j3',
};
[...'АВЕКМНОРСТХаеорсух'].forEach((ch,i) => letters[ch] = letters['ABEKMHOPCTXaeopcyx'[i]]);
const dots = new Uint8Array(96 * 64);
function block(x,y,w=1,h=1,color=1) {
  for (let row = y; row < y+h; row++) {
    if (row >= 0 && row < 64 && x < 96 && x+w > 0)
      dots.fill(color, row*96 + Math.max(0,x), row*96 + Math.min(96,x+w));
  }
}
function sprite(x,y,rows) {
  rows.forEach((row,j) => [...row].forEach((v,i) => { if (v === '1') block(x+i,y+j); }));
}
function print(str,x,y,color=1) {
  for (const char of str) {
    const glyph = letters[char] || letters['?'];
    for (let row=0; row<7; row++) {
      const bits = parseInt(glyph[row],32);
      for (let col=0; col<5; col++) if (bits & (16 >> col)) block(x+col,y+row,1,1,color);
    }
    x += 6;
  }
}
function centered(str,y,color=1) {
  print(str,Math.round((97 - [...str].length*6)/2),y,color);
}
function battery() {
  block(79,2,14,7);
  block(93,4,1,3);
  block(80,3,12,5,0);
  for (let x=81; x<=90; x+=3) block(x,4,2,3);
}
function separator(y) {
  for (let x=1; x<95; x+=3) block(x,y,2);
}
function softKey(label) {
  centered(label,56);
  keypad.get('ok').setAttribute('aria-label', label);
}
function render() {
  dots.fill(0);
  if (mode === 'snake') drawGame();
  if (mode === 'sms') drawSms();
  if (mode === 'tone') drawTone();
  ctx.clearRect(0,0,576,384);
  for (let state=0; state<=1; state++) {
    ctx.fillStyle = state ? '#192716' : '#35460f0c';
    for (let i=0; i<dots.length; i++) {
      if (dots[i] === state) ctx.fillRect(i%96*6,Math.floor(i/96)*6,5.65,5.65);
    }
  }
}

function readValue(key) {
  try { return localStorage.getItem('3310-' + key) || ''; } catch { return ''; }
}
function saveValue(key, value) {
  try { localStorage.setItem('3310-' + key,value); return true; } catch { return false; }
}

// Snake runs on a wrapping 19 × 8 grid. Queue turns between ticks so that
// two fast key presses cannot send the head back into the previous segment.
const directions = [[1,0],[0,1],[-1,0],[0,-1]];
const arrows = {6:0,8:1,4:2,2:3};
let game, tick;
let record = Number(readValue('score')) || 0;
function resetGame() {
  clearTimeout(tick);
  const body = [];
  body.push([1,4],[1,5]);
  for (let x=1; x<5; x++) body.push([x,6]);
  for (let y=6; y>1; y--) body.push([5,y]);
  for (let x=5; x<10; x++) body.push([x,1]);
  for (let y=1; y<5; y++) body.push([10,y]);
  for (let x=10; x<=13; x++) body.push([x,5]);
  game = {body, apple:[16,5], direction:0, queue:[], status:'ready', score:0};
}
function pauseGame() {
  clearTimeout(tick);
  if (game.status === 'playing') game.status = 'paused';
}
function startGame() {
  if (['lost','won'].includes(game.status)) resetGame();
  game.status = 'playing';
  clearTimeout(tick);
  tick = setTimeout(move, 320);
}
function snakeKey(key) {
  if (key === 'clear') return resetGame();
  if (key === 'ok') return game.status === 'playing' ? pauseGame() : startGame();
  const facing = game.queue.at(-1) ?? game.direction;
  let next = arrows[key];
  if (key === 'up') next = (facing + 3) % 4;
  if (key === 'down') next = (facing + 1) % 4;
  if (next === undefined || ['lost','won'].includes(game.status)) return;
  if (game.queue.length < 2 && facing%2 !== next%2) game.queue.push(next);
  if (game.status !== 'playing') startGame();
}
function move() {
  const {body,apple} = game;
  game.direction = game.queue.shift() ?? game.direction;
  const [dx,dy] = directions[game.direction];
  const [hx,hy] = body.at(-1);
  const x = (hx + dx + 19) % 19;
  const y = (hy + dy + 8) % 8;
  const eat = x === apple[0] && y === apple[1];
  if (!eat) body.shift();
  if (body.some(([a,b]) => a===x && b===y)) {
    game.status = 'lost';
    beep(160,.35);
  } else {
    body.push([x,y]);
    if (eat) {
      beep(1046,.09);
      game.score++;
      if (game.score > record) {
        record = game.score;
        saveValue('score',record);
      }
      const free = [];
      for (let a=0;a<19;a++) for (let b=0;b<8;b++) {
        if (!body.some(([i,j]) => a===i && b===j)) free.push([a,b]);
      }
      if (!free.length) game.status = 'won';
      else game.apple = free[Math.floor(Math.random()*free.length)];
    }
  }
  if (game.status === 'playing') tick = setTimeout(move,Math.max(98,255-game.score*8));
  render();
}
function drawGame() {
  sprite(2,0,['001111100','111111111','101111101','111111111','001111100','000111000','000010000','000010000','001111100']);
  print(String(game.score).padStart(3,'0'),15,1);
  battery();
  separator(11);
  for (const [x,y] of game.body) block(1+x*5,14+y*5,4,4);
  const [x,y] = game.body.at(-1);
  const [dx,dy] = directions[game.direction];
  const cx = x*5+3, cy = y*5+16;
  block(cx-2,cy-2,5,5);
  block(cx+dx-dy,cy+dy+dx,1,1,0);
  block(cx+dx+dy,cy+dy-dx,1,1,0);
  const [ax,ay] = game.apple;
  if (game.status === 'ready') {
    block(cx-2,cy-3,6,7);
    block(cx+1,cy-2,2,1,0);
    block(cx+1,cy+2,2,1,0);
    sprite(cx+4,cy-1,['001','110','001']);
    sprite(ax*5-2,ay*5+9,['000000110','000001100','000010000','011101110','111111111','101111111','101111111','111111111','011111110','001101100']);
  } else {
    sprite(ax*5,ay*5+13,['00011','00100','11011','11111','01110']);
  }
  const titles = {paused:'Пауза',lost:'Конец игры',won:'Победа!'};
  if (titles[game.status]) {
    block(6,19,84,28,0);
    block(7,20,82,26);
    block(8,21,80,24,0);
    centered(titles[game.status],24);
    centered('Рекорд ' + record,35);
  }
  const actions = {ready:'Старт',playing:'Пауза',paused:'Далее',lost:'Заново',won:'Заново'};
  softKey(actions[game.status]);
  screenCanvas.setAttribute('aria-label','Змейка. Счёт ' + game.score + '. ' + actions[game.status]);
}

// Shared text and selection for native typing and the physical multi-tap keys.
const alphabets = ['Абв','абв','АБВ','Abc','abc','ABC','123'];
const russian = [' ','.,?!1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'];
const english = [' ','.,?!1','abc2','def3','ghi4','jkl5','mno6','pqrs7','tuv8','wxyz9'];
let alphabet = 0, pending, commitTimer, notice = '', noticeTimer;
input.value = readValue('sms').slice(0,160);
function commitLetter() {
  pending = null;
  clearTimeout(commitTimer);
}
function smsKey(key) {
  notice = '';
  const position = input.selectionStart;
  const end = input.selectionEnd;
  if (key === 'ok') {
    commitLetter();
    notice = saveValue('sms',input.value) ? 'Сохранено' : 'Нет доступа';
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice = ''; render(); },1350);
  } else if (key === '#') {
    commitLetter();
    alphabet = (alphabet + 1) % alphabets.length;
  } else if (key === 'up' || key === 'down') {
    commitLetter();
    const target = key === 'up' ? Math.max(0,position-1) : end+1;
    input.setSelectionRange(target,target);
  } else if (key === 'clear') {
    commitLetter();
    input.setRangeText('',position === end ? Math.max(0,end-1) : position,end,'end');
  } else {
    const group = key === '*' ? '+-:;()*/@' : alphabet === 6 ? key : (alphabet<3 ? russian : english)[key];
    if (!group) return;
    const repeat = group.length > 1 && pending?.key === key && pending.end === position && position === end;
    const start = repeat ? position-1 : position;
    if (input.value.length - (end-start) >= 160) return;
    const index = repeat ? (pending.index+1) % group.length : 0;
    const upper = alphabet%3 === 2 || (alphabet%3 === 0 && /(^|[.!?])\s*$/.test(input.value.slice(0,start)));
    input.setRangeText(upper ? group[index].toUpperCase() : group[index],start,end,'end');
    clearTimeout(commitTimer);
    pending = {key,index,end:start+1};
    commitTimer = setTimeout(() => { commitLetter(); render(); },850);
  }
}
function drawSms() {
  sprite(1,2,['1111111111','1100000011','1010000101','1001001001','1000110001','1000000001','1111111111']);
  print(alphabets[alphabet],15,2);
  const counter = input.value.length + '/160';
  print(counter,96-counter.length*6,2);
  separator(11);
  const {selectionStart,selectionEnd} = input;
  let row=0, col=0, caret;
  const lines = [''];
  for (let i=0; i<=input.value.length; i++) {
    if (col===16) { row++; col=0; lines.push(''); }
    if (i===selectionStart) caret = {row,col};
    if (i===input.value.length) break;
    if (input.value[i]==='\n') { row++; col=0; lines.push(''); }
    else { lines[row]+=input.value[i]; col++; }
  }
  const scroll = Math.max(0,caret.row-3);
  let index = 0;
  for (let i=0; i<scroll+4 && i<lines.length; i++) {
    if (i>=scroll) {
      const top = 15+(i-scroll)*10;
      for (let j=0; j<lines[i].length; j++) {
        const selected = index+j>=selectionStart && index+j<selectionEnd;
        if (selected) block(j*6,top-1,6,9);
        print(lines[i][j],1+j*6,top,selected ? 0 : 1);
      }
    }
    index+=lines[i].length;
    if (lines[i].length<16) index++;
  }
  const y = 15 + (caret.row-scroll)*10;
  if (pending && caret.col>0) block(caret.col*6-5,y+7,5);
  else if (selectionStart===selectionEnd) block(caret.col*6,y-1,1,9);
  softKey(notice || 'Сохран.');
  screenCanvas.setAttribute('aria-label','SMS, ' + counter);
}
input.addEventListener('input', () => { commitLetter(); notice=''; render(); });
input.addEventListener('focus',commitLetter);
input.addEventListener('select', () => { if (mode === 'sms') render(); });
document.addEventListener('selectionchange', () => {
  if (mode === 'sms' && document.activeElement === input) render();
});

// Monophonic melodies, in MIDI pitches and eighth notes.
const tracks = [
  { title:'Nokia Tune', beat:.145, notes:[
    [88,1],[86,1],[78,2],[80,2],[85,1],[83,1],[74,2],[76,2],
    [83,1],[81,1],[73,2],[76,2],[81,6],[0,4]
  ] },
  { title:'К Элизе', beat:.195, notes:[
    [76,1],[75,1],[76,1],[75,1],[76,1],[71,1],[74,1],[72,1],[69,3],
    [60,1],[64,1],[69,1],[71,3],[64,1],[68,1],[71,1],[72,3],[64,1],[76,1],[75,1],
    [76,1],[75,1],[76,1],[71,1],[74,1],[72,1],[69,3],[60,1],[64,1],[69,1],
    [71,3],[64,1],[72,1],[71,1],[69,4],[0,3]
  ] },
  { title:'Ода к радости',beat:.16,notes:[
    [76,2],[76,2],[77,2],[79,2],[79,2],[77,2],[76,2],[74,2],
    [72,2],[72,2],[74,2],[76,2],[76,3],[74,1],[74,4],
    [76,2],[76,2],[77,2],[79,2],[79,2],[77,2],[76,2],[74,2],
    [72,2],[72,2],[74,2],[76,2],[74,3],[72,1],[72,4],[0,3]
  ] }
];
let audio, output, analyser, bins, source, visualTimer;
let trackIndex = 0, startedAt = 0, offset = 0;
const bars = Array(22).fill(0);
function enableAudio() {
  if (!audio && window.AudioContext) {
    audio = new AudioContext();
    output = audio.createGain();
    output.gain.value = +sound;
    output.connect(audio.destination);
    analyser = audio.createAnalyser();
    analyser.fftSize = 1024;
    analyser.smoothingTimeConstant = .68;
    analyser.connect(output);
    bins = new Uint8Array(analyser.frequencyBinCount);
  }
  if (audio?.state === 'suspended') audio.resume().catch(() => {});
}
function beep(frequency, length) {
  if (!audio || !sound) return;
  const osc = audio.createOscillator(), gain = audio.createGain();
  const t = audio.currentTime;
  osc.frequency.value = frequency;
  osc.type = 'square';
  gain.gain.setValueAtTime(.034,t);
  gain.gain.exponentialRampToValueAtTime(.0001,t+length);
  osc.connect(gain).connect(output);
  osc.start();
  osc.stop(t+length);
}
function makeTune(track) {
  const rate = audio.sampleRate;
  const duration = track.notes.reduce((sum,n) => sum+n[1]*track.beat,0);
  const buffer = audio.createBuffer(1,Math.ceil(duration*rate),rate);
  const samples = buffer.getChannelData(0);
  let start=0;
  for (const [pitch,beats] of track.notes) {
    const length = Math.floor(beats*track.beat*rate);
    const step = Math.PI * 2 * 440 * 2**((pitch-69)/12) / rate;
    // A short attack and release avoid clicks at the ends of the pulses.
    for (let i=0; pitch && i<length*.92; i++) {
      const t = step*i;
      const envelope = Math.min(1,i/(.004*rate),(length*.92-i)/(.012*rate));
      samples[start+i] = .105*envelope*(Math.sin(t) + .29*Math.sin(t*2) +
        .34*Math.sin(t*3) + .18*Math.sin(t*5) + .09*Math.sin(t*7));
    }
    start+=length;
  }
  return buffer;
}
function playTone() {
  enableAudio();
  if (!audio || source) return;
  source = audio.createBufferSource();
  source.buffer = makeTune(tracks[trackIndex]);
  source.loop = true;
  source.connect(analyser);
  startedAt = audio.currentTime-offset;
  source.start(0,offset);
  visualTimer = setInterval(render,50);
}
function stopTone(reset=false) {
  if (source) {
    offset = (audio.currentTime-startedAt)%source.buffer.duration;
    source.stop();
    source.disconnect();
    source = null;
    clearInterval(visualTimer);
  }
  if (reset) { offset=0; bars.fill(0); }
}
function toneKey(key) {
  if (key === 'ok' || key === '5') return source ? stopTone() : playTone();
  if (key === 'clear') return stopTone(true);
  if (['up','down','4','6','2','8'].includes(key)) {
    const step = ['up','4','2'].includes(key) ? -1 : 1;
    stopTone(true);
    trackIndex = (trackIndex+step+tracks.length)%tracks.length;
    playTone();
  }
}
function drawTone() {
  const track = tracks[trackIndex];
  centered(track.title,2);
  sprite(0,3,['001','011','111','011','001']);
  sprite(93,3,['100','110','111','110','100']);
  separator(12);
  if (source) {
    analyser.getByteFrequencyData(bins);
    offset = (audio.currentTime-startedAt)%source.buffer.duration;
  }
  for (let i=0; i<bars.length; i++) {
    if (source) {
      // Group the FFT bins on a logarithmic frequency scale.
      const bin = k => Math.floor(190*1.2**k*analyser.fftSize/audio.sampleRate);
      let peak=0;
      for (let b=bin(i); b<=bin(i+1); b++) peak=Math.max(peak,bins[b] || 0);
      bars[i]=Math.max(bars[i]-.7,peak/26);
    }
    for (let j=0; j<Math.max(1,Math.round(bars[i])); j++) block(5+4*i,43-j*3,3,2);
  }
  const duration = track.notes.reduce((sum,n) => sum+n[1]*track.beat,0);
  const progress = Math.floor(offset/duration*87);
  block(3,50,90);
  block(3+progress,49,3,3);
  softKey(source ? 'Пауза' : offset ? 'Далее' : 'Играть');
  screenCanvas.setAttribute('aria-label',track.title + (source ? ', воспроизведение' : ', пауза'));
}

const guide = {
  snake: `<h3>Змейка</h3>
    <p>Нажмите кнопку с синей полоской или пробел, чтобы начать игру или сделать паузу.</p>
    <p>Поворачивайте стрелками, кнопками <b>2, 4, 6, 8</b> или свайпом по экрану. Верхняя часть качельки поворачивает влево по ходу движения, нижняя — вправо.</p>
    <p>Собирайте яблоки и избегайте хвоста. Через край можно перейти на другую сторону поля. <b>C</b> сбрасывает игру.</p>`,
  sms: `<h3>Составление SMS</h3>
    <p>Коснитесь экрана, чтобы печатать с клавиатуры, или нажимайте цифру несколько раз для выбора буквы.</p>
    <p><b>2</b> абвг · <b>3</b> деёжз · <b>4</b> ийкл · <b>5</b> мноп<br><b>6</b> рсту · <b>7</b> фхцч · <b>8</b> шщъы · <b>9</b> ьэюя</p>
    <p><b>#</b> меняет регистр и язык, <b>0</b> ставит пробел, <b>1</b> и <b>✱</b> вводят знаки. Стрелки перемещают курсор, <b>C</b> стирает символ.</p>
    <p>Синяя кнопка сохраняет черновик в этом браузере. Сообщение никуда не отправляется.</p>`,
  tone: `<h3>Рингтон</h3>
    <p>Кнопка с синей полоской или пробел включает мелодию и ставит её на паузу. <b>C</b> останавливает воспроизведение.</p>
    <p>Переключайте мелодии стрелками. Столбцы показывают громкость частот, от низких слева до высоких справа.</p>`
};
function setMode(next) {
  if (mode === next) return;
  pauseGame();
  stopTone(true);
  commitLetter();
  notice = '';
  mode = next;
  input.disabled = mode !== 'sms';
  for (const btn of modes) btn.setAttribute('aria-pressed', btn.dataset.mode === mode);
  const labels = {
    snake:['C — сброс','Повернуть влево','Повернуть вправо'],
    sms:['Стереть','Курсор влево','Курсор вправо'],
    tone:['Стоп','Предыдущая мелодия','Следующая мелодия']
  };
  ['clear','up','down'].forEach((key,i) => keypad.get(key).setAttribute('aria-label',labels[mode][i]));
  if (mode === 'tone') playTone();
  render();
}
function press(key) {
  enableAudio();
  const btn = keypad.get(key);
  if (btn) {
    btn.classList.add('pressed');
    setTimeout(() => btn.classList.remove('pressed'),105);
  }
  if (mode !== 'tone') beep(665 + [...keypad.keys()].indexOf(key)*31,.04);
  if (mode === 'snake') snakeKey(key === '5' ? 'ok' : key);
  if (mode === 'sms') smsKey(key);
  if (mode === 'tone') toneKey(key);
  render();
}
for (const btn of modes) btn.addEventListener('click',() => setMode(btn.dataset.mode));
$('#sound').addEventListener('click', () => {
  enableAudio();
  sound = !sound;
  if (audio) output.gain.value = +sound;
  $('#sound').setAttribute('aria-pressed',sound);
  $('#sound span').textContent = sound ? 'Звук вкл.' : 'Звук выкл.';
  if (!source) beep(880,.1);
});
$('#help').addEventListener('click', () => {
  pauseGame();
  $('#guide').innerHTML = guide[mode];
  helpDialog.showModal();
  render();
});
$('#close').addEventListener('click',() => helpDialog.close());
helpDialog.addEventListener('click', event => {
  if (event.target === helpDialog && !helpDialog.matches(':hover')) helpDialog.close();
});
document.addEventListener('visibilitychange',() => {
  if (document.hidden) {
    pauseGame();
    stopTone();
    render();
  }
});

document.addEventListener('keydown', event => {
  if (helpDialog.open || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  const key = event.key;
  if (key === 'Enter' && event.target.tagName === 'BUTTON' && event.target.matches(':focus-visible')) return;
  if (mode === 'sms') {
    if (key === 'Escape') { input.blur(); return; }
    if (event.target === input) return;
    if (key.length===1) {
      event.preventDefault();
      input.focus({preventScroll:true});
      if (input.value.length < 160 || input.selectionStart !== input.selectionEnd) {
        input.setRangeText(key,input.selectionStart,input.selectionEnd,'end');
        notice = '';
        render();
      }
      return;
    }
  }
  const codes = {Enter:'ok',' ':'ok',Escape:'clear',Backspace:'clear',ArrowLeft:'4',ArrowRight:'6',
    ArrowUp:mode === 'snake'?'2':'up',ArrowDown:mode === 'snake'?'8':'down'};
  let code = codes[key] || key;
  if (mode === 'sms' && key === 'ArrowLeft') code='up';
  if (mode === 'sms' && key === 'ArrowRight') code='down';
  if (mode !== 'sms' && key.toLowerCase() === 'c') code='clear';
  if (!keypad.has(code)) return;
  event.preventDefault();
  if (!event.repeat || (mode === 'sms' && code === 'clear')) press(code);
});
let touch;
$('.display').addEventListener('pointerdown', event => {
  if (mode === 'sms') {
    if (event.target !== input) input.focus({preventScroll:true});
    return;
  }
  touch = [event.clientX,event.clientY];
  event.currentTarget.setPointerCapture(event.pointerId);
});
$('.display').addEventListener('pointerup', event => {
  if (!touch || mode === 'sms') return;
  const dx=event.clientX-touch[0], dy=event.clientY-touch[1];
  touch = null;
  if (Math.max(Math.abs(dx),Math.abs(dy)) < 12) press('ok');
  else if (Math.abs(dx)>Math.abs(dy)) press(dx>0?'6':'4');
  else press(dy>0?'8':'2');
});

addGrain();
buildKeypad();
resetGame();
render();
