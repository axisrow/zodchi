'use strict';
const $ = selector => document.querySelector(selector);
const modes = [...document.querySelectorAll('.mode')];
const names = { snake: 'Змейка', sms: 'SMS', ring: 'Рингтон' };
const editor = $('#draft');
const display = $('#screen');
const guide = $('#guide');
const statusLine = $('#status');
const labels = ['1','2','3','4','5','6','7','8','9','*','0','#'];
const letters = ['.,?','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧'];

// Sculpted key caps share the same light source and a recessed lower edge.
function cap(shape) {
  const ref = `href='#${shape}'`;
  return `<use ${ref} transform='translate(0 4)' fill='#10182b' stroke='#697790' stroke-width='3'/><use ${ref} transform='translate(0 1)' fill='#0a1224' stroke='#0b1224' stroke-width='6'/><use ${ref} transform='translate(0 1.8)' fill='url(#keyRim)' stroke='#56617a' stroke-width='1.4'/><use ${ref} transform='translate(0 -2) scale(.975 .91)' fill='url(#ivory)' stroke='#f6f7fa' stroke-width='.8'/>`;
}
function key(code, x, y, angle, shape, content, label) {
  return `<g transform='translate(${x} ${y}) rotate(${angle})'><g class='key' data-key='${code}' tabindex='0' role='button' aria-label='${label}'><rect x='-49' y='-31' width='98' height='62' rx='18' fill='transparent'/><g class='travel'>${cap(shape)}${content}</g></g></g>`;
}
let hardware = key('c', 76, 396, 27, 'clearKey', `<text class='print' y='8' font-size='29'>C</text>`, 'Назад или стереть');
hardware += key('ok', 180, 383, 0, 'naviKey', `<path d='M-24-2Q0 4 24-2' fill='none' stroke='#fafcff' stroke-width='9' stroke-linecap='round'/><path d='M-24-3Q0 3 24-3' fill='none' stroke='url(#blueDash)' stroke-width='7' stroke-linecap='round'/>`, 'Выбрать');
hardware += `<g transform='translate(284 396) rotate(-27)'>${cap('rockKey')}<path d='M0-19Q-4 0 0 20' stroke='#98a3b2' fill='none'/><path d='M1-19Q-3 0 1 20' stroke='#ffffffb3' fill='none'/>`;
for (const [k, x, angle, desc] of [['down',-23,207,'Вниз'],['up',23,27,'Вверх']]) {
  hardware += `<g transform='translate(${x} 0)'><g class='key' tabindex='0' role='button' data-key='${k}' aria-label='${desc}'><rect x='-24' y='-29' width='48' height='58' fill='transparent'/><g class='travel'><path class='arrow' transform='rotate(${angle})' d='M-8 5L0-7L8 5Z'/></g></g></g>`;
}
hardware += '</g>';
labels.forEach((code, index) => {
  const col = index % 3, row = Math.floor(index / 3);
  const x = [76,180,284][col];
  const y = [477,553,629,705][row] + (col === 1 ? [21,18,15,12][row] : 0);
  const angle = (1 - col) * [17,13,10,7][row];
  const shape = ['leftKey','digit','rightKey'][col];
  const digit = code === '*' ? '✱' : code;
  const print = `<text class='print digit' y='8'>${digit}<tspan class='letters' dx='5' dy='-2'>${letters[index]}</tspan></text>`;
  hardware += key(code,x,y,angle,shape,print,code + ' ' + letters[index]);
});
$('#keys').innerHTML = hardware;
const keyNodes = new Map([...document.querySelectorAll('.key')].map(node => [node.dataset.key,node]));
function flash(k) {
  const node = keyNodes.get(k);
  if (!node) return;
  node.classList.add('down');
  clearTimeout(node.release);
  node.release = setTimeout(() => node.classList.remove('down'), 112);
}

// Five-column bitmap type, drawn directly on the 84 × 48 LCD.
const glyph = {
  ' ':[0,0,0,0,0,0,0], '0':[14,17,19,21,25,17,14], '1':[4,12,4,4,4,4,14], '2':[14,17,1,2,4,8,31], '3':[30,1,1,14,1,1,30], '4':[2,6,10,18,31,2,2], '5':[31,16,16,30,1,1,30], '6':[14,16,16,30,17,17,14], '7':[31,1,2,4,8,8,8], '8':[14,17,17,14,17,17,14], '9':[14,17,17,15,1,1,14],
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,21,19,17,17,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
  Б:[31,16,16,30,17,17,30],Г:[31,16,16,16,16,16,16],Д:[6,10,10,10,10,31,17],Ё:[10,0,31,16,30,16,31],Ж:[21,21,21,14,21,21,21],З:[30,1,1,14,1,1,30],И:[17,17,19,21,25,17,17],Й:[10,4,17,19,21,25,17],Л:[7,9,9,9,9,9,17],П:[31,17,17,17,17,17,17],У:[17,17,17,15,1,1,14],Ф:[4,14,21,21,21,14,4],Ц:[18,18,18,18,18,31,1],Ч:[17,17,17,15,1,1,1],Ш:[21,21,21,21,21,21,31],Щ:[21,21,21,21,21,31,1],Ъ:[24,8,8,14,9,9,14],Ы:[17,17,17,25,21,21,25],Ь:[16,16,16,30,17,17,30],Э:[14,17,1,15,1,17,14],Ю:[18,21,21,29,21,21,18],Я:[15,17,17,15,5,9,17],
  a:[0,0,14,1,15,17,15],b:[16,16,30,17,17,17,30],c:[0,0,15,16,16,16,15],d:[1,1,15,17,17,17,15],e:[0,0,14,17,31,16,14],f:[6,9,8,28,8,8,8],g:[0,0,15,17,15,1,14],h:[16,16,30,17,17,17,17],i:[4,0,12,4,4,4,14],j:[2,0,6,2,2,18,12],k:[16,16,18,20,24,20,18],l:[12,4,4,4,4,4,14],m:[0,0,26,21,21,21,21],n:[0,0,30,17,17,17,17],o:[0,0,14,17,17,17,14],p:[0,0,30,17,30,16,16],q:[0,0,15,17,15,1,1],r:[0,0,22,25,16,16,16],s:[0,0,15,16,14,1,30],t:[8,8,28,8,8,9,6],u:[0,0,17,17,17,19,13],v:[0,0,17,17,17,10,4],w:[0,0,17,17,21,21,10],x:[0,0,17,10,4,10,17],y:[0,0,17,17,15,1,14],z:[0,0,31,2,4,8,31],
  б:[3,12,16,30,17,17,14],в:[0,0,30,17,30,17,30],г:[0,0,31,16,16,16,16],д:[0,0,7,9,9,31,17],ё:[10,0,14,17,31,16,14],ж:[0,0,21,21,14,21,21],з:[0,0,30,1,14,1,30],и:[0,0,17,19,21,25,17],й:[10,4,17,19,21,25,17],к:[0,0,18,20,24,20,18],л:[0,0,7,9,9,9,17],м:[0,0,17,27,21,17,17],н:[0,0,17,17,31,17,17],п:[0,0,31,17,17,17,17],т:[0,0,31,4,4,4,4],ф:[4,4,14,21,21,14,4],ц:[0,0,18,18,18,31,1],ч:[0,0,17,17,15,1,1],ш:[0,0,21,21,21,21,31],щ:[0,0,21,21,21,31,1],ъ:[0,0,24,8,14,9,14],ы:[0,0,17,17,25,21,25],ь:[0,0,16,16,30,17,30],э:[0,0,14,1,15,1,14],ю:[0,0,18,21,29,21,18],я:[0,0,15,17,15,9,17],
  '.':[0,0,0,0,0,6,6],',':[0,0,0,0,6,6,4],'!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],':':[0,6,6,0,6,6,0],';':[0,6,6,0,6,6,4],'-':[0,0,0,31,0,0,0],'+':[0,4,4,31,4,4,0],'/':[1,1,2,4,8,16,16],'*':[0,21,14,31,14,21,0],'#':[10,10,31,10,31,10,10],'(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],'=':[0,0,31,0,31,0,0],'@':[14,17,23,21,23,16,14],'%':[25,25,2,4,8,19,19],'_':[0,0,0,0,0,0,31],'<':[1,2,4,8,4,2,1],'>':[16,8,4,2,4,8,16],'♥':[0,10,31,31,14,4,0]
};
for (const [ru, latin] of Object.entries({А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X',а:'a',е:'e',о:'o',р:'p',с:'c',у:'y',х:'x'})) glyph[ru] = glyph[latin];
glyph[String.fromCharCode(34)] = [10,10,10,0,0,0,0];
glyph[String.fromCharCode(39)] = [4,4,4,0,0,0,0];
let ink = '', negative = '';
function pixel(x,y,w=1,h=1,invert=false) {
  const p = `M${x} ${y}h${w}v${h}h-${w}Z`;
  if (invert) negative += p; else ink += p;
}
function word(value, x, y, invert=false) {
  const chars = Array.from(String(value));
  if (x === null) x = Math.floor((85 - chars.length * 6) / 2);
  chars.forEach((ch, i) => {
    const rows = glyph[ch] || glyph[ch.toUpperCase()] || glyph['?'];
    rows.forEach((bits, row) => {
      let start = -1;
      for (let col=0; col<=5; col++) {
        if (col < 5 && (bits & (16 >> col))) {
          if (start === -1) start = col;
        } else if (start !== -1) {
          pixel(x+i*6+start,y+row,col-start,1,invert);
          start = -1;
        }
      }
    });
  });
}
function footer(text) {
  pixel(0,38,84,10);
  word(text,null,39,true);
}
function title(text) {
  for (let j=0; j<4; j++) pixel(2+3*j,7-2*j,2,1+2*j);
  pixel(68,1,13,7);pixel(69,2,11,5,true);pixel(81,3,2,3);
  for (let j=0;j<3;j++) pixel(70+3*j,3,2,3);
  word(text,null,1);
}
const mascot = [
  [45,11],[43,15],[42,3,49,10],[41,2,45,5,54,6,75,3],
  [40,2,44,5,52,2,55,5,74,3],[40,2,43,6,52,2,55,3,59,1,72,1,74,2],
  [15,11,40,10,54,6,73,2],[13,15,40,19,62,2,70,9],
  [12,3,22,7,40,12,55,7,69,11],[11,3,15,15,40,18,62,2,68,3,73,8],
  [10,3,14,17,40,16,68,2,72,9],[10,7,24,7,40,12,68,2,71,10],
  [9,7,25,7,40,7,68,13],[9,7,25,7,40,7,68,13],
  [9,6,25,7,40,7,69,11],[8,7,25,7,40,7,69,11],
  [3,1,8,6,25,7,40,7,70,9],[3,2,7,7,25,7,39,8,72,2,75,2],
  [3,10,25,8,38,8],[4,8,26,20],[5,5,27,9,42,3],[28,9,41,3],[29,13],[31,9]
];
function drawMascot() {
  title('Змейка');
  mascot.forEach((row,y) => {
    for (let i=0;i<row.length;i+=2) pixel(row[i],y+11,row[i+1]);
  });
  footer('Играть');
}

let mode = 'snake', menu = false, menuIndex = 0;
let sound = true, audio, bus;
function unlockAudio() {
  if (!sound) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    if (!audio) {
      audio = new Audio();
      bus = audio.createGain();
      bus.connect(audio.destination);
    }
    if (audio.state === 'suspended') audio.resume().catch(() => {});
  } catch (_) { audio = null; }
}
function tone(frequency, duration=.065, volume=.027, type='square') {
  if (!sound || !audio || !frequency) return;
  const t = audio.currentTime, oscillator = audio.createOscillator(), envelope = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(.0001,t);
  envelope.gain.linearRampToValueAtTime(volume,t+.006);
  envelope.gain.setValueAtTime(volume,t+duration*.71);
  envelope.gain.exponentialRampToValueAtTime(.0001,t+duration);
  oscillator.connect(envelope);envelope.connect(bus);
  oscillator.start(t);oscillator.stop(t+duration+.01);
  return oscillator;
}
$('#sound').addEventListener('click', event => {
  sound = !sound;
  event.currentTarget.setAttribute('aria-pressed',String(sound));
  unlockAudio();
  if (bus) bus.gain.setTargetAtTime(sound ? 1 : 0,audio.currentTime,.008);
  if (sound && !playing) tone(880,.09,.04);
  if (event.detail) event.currentTarget.blur();
  render();
});

// Snake uses a separate integer board, so animation speed never affects collisions.
const DX = {2:0,4:-1,6:1,8:0}, DY = {2:-1,4:0,6:0,8:1};
const cols = 26, rows = 12;
let game = 'ready', snake = [], direction = 6, turns = [], apple, score = 0, record = 0, gameTimer;
try { record = Number(localStorage.getItem('3310-best')) || 0; } catch (_) {}
function startGame(initial=6) {
  clearTimeout(gameTimer);
  direction = initial;turns = [];score = 0;game = 'running';
  const x = initial === 4 ? 19 : initial === 6 ? 6 : 12;
  const y = initial === 2 ? 8 : initial === 8 ? 3 : 6;
  snake = Array.from({length:4},(_,i) => [x-DX[initial]*i,y-DY[initial]*i]);
  apple = [initial === 4 ? 11 : 14,6];
  gameTimer = setTimeout(step,440);
  statusLine.textContent = 'Игра началась';
  render();
}
function placeApple() {
  const used = new Set(snake.map(([x,y]) => y*cols+x));
  const free = [];
  for (let i=0; i<cols*rows; i++) if (!used.has(i)) free.push(i);
  if (!free.length) return false;
  const n = free[Math.floor(Math.random()*free.length)];
  apple = [n%cols,Math.floor(n/cols)];
  return true;
}
function endGame(won=false) {
  clearTimeout(gameTimer);
  game = won ? 'won' : 'over';
  tone(won ? 988 : 147,.34,.045);
  statusLine.textContent = (won ? 'Победа! ' : 'Игра окончена. ') + 'Счёт: ' + score;
  render();
}
function step() {
  if (game !== 'running' || mode !== 'snake' || menu) return;
  if (turns.length) direction = turns.shift();
  const x=snake[0][0]+DX[direction], y=snake[0][1]+DY[direction];
  const eat = x===apple[0] && y===apple[1];
  const hit = snake.some(([a,b],i) => (eat || i<snake.length-1) && a===x && b===y);
  if (x<0 || y<0 || x>=cols || y>=rows || hit) return endGame();
  snake.unshift([x,y]);
  if (eat) {
    score++;tone(1175,.085,.032);
    if (score>record) {
      record=score;
      try { localStorage.setItem('3310-best',String(record)); } catch (_) {}
    }
    if (!placeApple()) return endGame(true);
  } else snake.pop();
  render();gameTimer=setTimeout(step,Math.max(87,224-score*5));
}
function pauseGame() {
  if (game !== 'running') return;
  clearTimeout(gameTimer);game='paused';render();
}
function toggleGame() {
  if (game==='running') pauseGame();
  else if (game==='paused') {
    game='running';gameTimer=setTimeout(step,260);render();
  } else startGame();
}
function turn(d) {
  if (game==='ready' || game==='over' || game==='won') return startGame(d);
  if (game==='paused') toggleGame();
  const last = turns.length ? turns[turns.length-1] : direction;
  if (d!==last && d+last!==10 && turns.length<2) turns.push(d);
}
function drawGame() {
  if (game==='ready') return drawMascot();
  if (game!=='running') {
    word(game==='paused' ? 'Пауза' : game==='won' ? 'Победа!' : 'Игра окончена',null,2);
    pixel(4,11,76);word('Счёт: '+score,null,15);word('Рекорд: '+record,null,26);
    footer(game==='paused' ? 'Продолжить' : 'Ещё раз');return;
  }
  word('Счёт:'+score,1,1);const best='Рек:'+record;
  word(best,84-best.length*6,1);
  pixel(1,9,82);pixel(1,47,82);pixel(1,10,1,37);pixel(82,10,1,37);
  snake.forEach(([cx,cy],i) => {
    const x=3+cx*3, y=11+cy*3;
    pixel(x,y,3,3);
    if (!i) {
      if (DX[direction]) pixel(x+(direction===6?2:0),y,1,1,true);
      else pixel(x,y+(direction===8?2:0),1,1,true);
    } else pixel(x+1,y+1,1,1,true);
  });
  const ax=3+apple[0]*3,ay=11+apple[1]*3;
  pixel(ax,ay+1,3,2);pixel(ax+1,ay,1);pixel(ax+2,ay-1,1);
}

// The native textarea handles paste, composition, mobile keyboards and selection.
const alphabets = [
  [' ', '.,?!-:()1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'],
  [' ', '.,?!-:()1','abc2','def3','ghi4','jkl5','mno6','pqrs7','tuv8','wxyz9']
];
let language=0, casing=0, multi=null, preview=false, scrollLine=0;
try { editor.value = (localStorage.getItem('3310-draft') || '').slice(0,160); } catch (_) {}
function focusEditor() {
  if (preview) { preview=false;scrollLine=0; }
  editor.focus({preventScroll:true});render();
}
function editRange(value,start=editor.selectionStart,end=editor.selectionEnd) {
  if (editor.value.length-(end-start)+value.length>160) return false;
  editor.setRangeText(value,start,end,'end');
  return true;
}
function smsNumber(k) {
  if (preview) preview=false;
  const now=performance.now();
  if (casing===3 || k==='0') {
    multi=null;editRange(casing===3 ? k : ' ');return;
  }
  const again=multi && multi.key===k && now-multi.time<900 && editor.selectionStart===multi.at+1 && editor.selectionEnd===editor.selectionStart;
  const at=again ? multi.at : editor.selectionStart;
  const chars=alphabets[language][Number(k)];
  const i=again ? (multi.i+1)%chars.length : 0;
  const before=editor.value.slice(0,at).trimEnd();
  const upper=casing===1 || (casing===0 && (!before || '.!?'.includes(before.slice(-1))));
  if (editRange(upper ? chars[i].toUpperCase() : chars[i],at,editor.selectionEnd)) multi={key:k,i,at,time:now};
}
function smsBack() {
  multi=null;
  if (preview) {preview=false;return;}
  const a=editor.selectionStart,b=editor.selectionEnd;
  if (!editor.value.length) return showMenu();
  if (a!==b) editRange('',a,b);
  else if (a) editRange('',a-1,a);
}
function smsDone() {
  multi=null;
  if (preview || !editor.value) return focusEditor();
  preview=true;scrollLine=0;editor.blur();
  try { localStorage.setItem('3310-draft',editor.value); } catch (_) {}
  statusLine.textContent='Черновик SMS сохранён';
}
function splitDraft() {
  const lines=[''];let row=0,col=0;
  for (let i=0;i<=editor.value.length;i++) {
    if (lines[lines.length-1].length===13) lines.push('');
    if (i===editor.selectionStart) {row=lines.length-1;col=lines[row].length;}
    if (i===editor.value.length) break;
    if (editor.value[i]==='\n') lines.push('');
    else lines[lines.length-1]+=editor.value[i];
  }
  return {lines,row,col};
}
function drawSms() {
  const size=editor.value.length+'/160';
  const format = (language ? ['Abc','ABC','abc','123'] : ['Абв','АБВ','абв','123'])[casing];
  if (preview) word('Черновик',1,1);
  else {word(format,2,1);word('SMS',24,1);}
  word(size,84-size.length*6,1);
  pixel(0,9,84);
  const {lines,row,col}=splitDraft();
  const from=preview ? scrollLine : Math.min(Math.max(0,row-2), Math.max(0,lines.length-3));
  if (!editor.value.length) {
    word('Текст SMS',9,15);
  } else {
    lines.slice(from,from+3).forEach((line,i) => word(line,2,11+i*9));
  }
  if (!preview) {
    const cursor=$('#caret');
    cursor.setAttribute('x',editor.value.length ? 1+col*6 : 3);
    cursor.setAttribute('y',editor.value.length ? 11+(row-from)*9 : 15);
    cursor.setAttribute('visibility','visible');
  }
  if (lines.length>3) {
    const thumb=Math.max(2,Math.floor(25*3/lines.length));
    pixel(82,11+Math.round((25-thumb)*from/(lines.length-3)),1,thumb);
  }
  footer(preview ? 'Изменить' : editor.value ? 'Готово' : 'Ввод');
}
editor.addEventListener('input',() => {multi=null;preview=false;if(mode==='sms')render();});
for (const event of ['keyup','select','click']) editor.addEventListener(event,() => {
  if (mode==='sms' && !menu) render();
});

// Pitch and duration pairs in semitones and sixteenth notes.
const melody = [[88,1],[87,1],[78,2],[80,2],[85,1],[83,1],[74,2],[76,2],[83,1],[81,1],[73,2],[76,2],[81,6],[0,2]];
const totalBeats=melody.reduce((sum,n) => sum+n[1],0);
let playing=false, noteIndex=0, noteStart=0, noteLength=0, ringTimer, frame, voice, volume=3;
function stopVoice() {
  if (voice) {try {voice.stop();} catch (_) {} voice=null;}
}
function pauseRing(reset=false) {
  playing=false;clearTimeout(ringTimer);cancelAnimationFrame(frame);stopVoice();
  if (reset) noteIndex=0;
}
function playNote() {
  if (!playing) return;
  const [midi,beats]=melody[noteIndex];
  noteStart=performance.now();noteLength=beats*125;
  if (midi && volume) voice=tone(440*Math.pow(2,(midi-69)/12),noteLength*.00091,.014*volume);
  ringTimer=setTimeout(() => {noteIndex=(noteIndex+1)%melody.length;playNote();},noteLength);
}
function animateRing() {
  if (!playing || mode!=='ring' || menu) return;
  render();frame=requestAnimationFrame(animateRing);
}
function toggleRing() {
  if (playing) pauseRing();
  else {unlockAudio();playing=true;playNote();animateRing();}
  render();
}
function drawRing() {
  word('Nokia Tune',2,1);
  const level=sound ? volume : 0;
  for (let i=0;i<4;i++) {
    if (i<level) pixel(70+i*3,7-2*i,2,1+2*i);
    else pixel(70+i*3,7,2,1);
  }
  pixel(1,9,82);
  const now=performance.now();
  const beat=playing ? Math.min(1,(now-noteStart)/noteLength) : 0;
  const pitch=melody[noteIndex][0];
  const center=(pitch-72)*.91+2;
  for (let i=0;i<20;i++) {
    const wave=Math.sin(i*.68+noteIndex*1.7+beat*2.7);
    const peak=Math.max(0,1-Math.abs(center-i)/9);
    const amp=playing && pitch ? (.23+.77*peak)*(.74+.26*wave)*(1-beat*.41) : .04;
    const n=Math.max(1,Math.min(10,Math.round(amp*11)));
    for (let k=0;k<n;k++) pixel(2+i*4,30-k*2,3,1);
    if (n>1) pixel(2+i*4,30-n*2,3,1);
  }
  const progress=(melody.slice(0,noteIndex).reduce((s,n)=>s+n[1],0)+melody[noteIndex][1]*beat)/totalBeats;
  pixel(2,34,80);pixel(2,33,Math.max(2,Math.round(progress*80)),3);
  footer(playing ? 'Пауза' : 'Играть');
}

function drawMenu() {
  Object.values(names).forEach((label,i) => {
    if (i===menuIndex) pixel(0,1+i*12,84,11);
    word((i+1)+' '+label,5,3+i*12,i===menuIndex);
  });
  footer('Выбрать');
}
function render() {
  ink='';negative='';$('#caret').setAttribute('visibility','hidden');
  if (menu) drawMenu();
  else if (mode==='snake') drawGame();
  else if (mode==='sms') drawSms();
  else drawRing();
  $('#pixels').setAttribute('d',ink);$('#reverse').setAttribute('d',negative);
  const action = menu ? 'Выбрать приложение' : mode==='snake' ? (game==='running' ? 'Пауза' : game==='paused' ? 'Продолжить игру' : 'Играть в Змейку') : mode==='sms' ? 'Ввести текст SMS' : playing ? 'Приостановить рингтон' : 'Воспроизвести рингтон';
  if (display.getAttribute('aria-label')!==action) display.setAttribute('aria-label',action);
}
function leaveMode() {
  clearTimeout(gameTimer);game='ready';pauseRing(true);editor.blur();multi=null;
}
function showMenu() {
  leaveMode();menu=true;menuIndex=Object.keys(names).indexOf(mode);render();
}
function selectMode(next) {
  unlockAudio();leaveMode();mode=next;menu=false;preview=false;scrollLine=0;
  modes.forEach(b => b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  statusLine.textContent=names[mode];
  if (mode==='ring') toggleRing();
  if (mode==='sms') {
    editor.setSelectionRange(editor.value.length,editor.value.length);
    if (window.matchMedia('(pointer:fine)').matches) focusEditor();
  }
  render();
}
function press(k) {
  unlockAudio();flash(k);
  if (mode!=='ring' && !(mode==='snake' && game==='running')) tone(640+(Number(k)||0)*31,.04,.016);
  if (menu) {
    if (k==='up'||k==='2') menuIndex=(menuIndex+2)%3;
    else if (k==='down'||k==='8') menuIndex=(menuIndex+1)%3;
    else if (k==='ok'||k==='5') return selectMode(Object.keys(names)[menuIndex]);
    else if (k==='c') return selectMode(mode);
    else if (['1','3'].includes(k)) return selectMode(Object.keys(names)[Number(k)-1]);
    render();return;
  }
  if (mode==='snake') {
    if (k==='c') {
      if (game==='ready') return showMenu();
      clearTimeout(gameTimer);game='ready';
    } else if (k==='ok'||k==='5') toggleGame();
    else if (k==='up'||k==='down') {
      if (game==='ready') {showMenu();menuIndex=k==='up'?2:1;}
      else turn(k==='up'?2:8);
    } else if (['2','4','6','8'].includes(k)) turn(Number(k));
    else if (game==='ready') showMenu();
  } else if (mode==='sms') {
    if (k==='ok') smsDone();
    else if (k==='c') smsBack();
    else if (k==='*') {language=1-language;multi=null;preview=false;}
    else if (k==='#') {casing=(casing+1)%4;multi=null;preview=false;}
    else if (k==='up'||k==='down') {
      multi=null;
      const shift=k==='up'?-1:1;
      if (preview) scrollLine=Math.max(0,Math.min(splitDraft().lines.length-3,scrollLine+shift));
      else {
        const pos=Math.max(0,Math.min(editor.value.length,editor.selectionStart+shift));
        editor.setSelectionRange(pos,pos);
      }
    } else if (labels.includes(k)) smsNumber(k);
  } else {
    if (k==='ok'||k==='5') toggleRing();
    else if (k==='c') showMenu();
    else if (['up','down','2','8'].includes(k)) {
      volume=Math.max(0,Math.min(4,volume+(k==='up'||k==='2'?1:-1)));
      if (!volume) stopVoice();
    } else if (k==='0') {pauseRing(true);toggleRing();}
  }
  render();
}
modes.forEach(button => button.addEventListener('click', event => {
  if (event.detail) button.blur();
  const next=button.dataset.mode;
  if (next!==mode || menu) selectMode(next);
  else if (next==='sms') focusEditor();
  else press('ok');
}));
$('#keys').addEventListener('click',event => {
  const button=event.target.closest('.key');
  if (button) press(button.dataset.key);
});
let swipe;
display.addEventListener('pointerdown',event => {
  swipe=[event.clientX,event.clientY];display.setPointerCapture(event.pointerId);
});
display.addEventListener('pointercancel',() => {swipe=null;});
display.addEventListener('pointerup', event => {
  if (!swipe) return;
  const dx=event.clientX-swipe[0],dy=event.clientY-swipe[1];swipe=null;
  if (mode==='snake' && !menu && Math.max(Math.abs(dx),Math.abs(dy))>12) {
    press(Math.abs(dx)>Math.abs(dy) ? (dx>0?'6':'4') : (dy>0?'8':'2'));
  } else if (mode==='sms' && !menu) {
    const box=display.getBoundingClientRect();
    if (event.clientY-box.top > box.height*.79 && editor.value && !preview) press('ok');
    else focusEditor();
  } else press('ok');
});
display.addEventListener('click',e => {if (e.detail===0) press('ok');});

function suspend() {
  pauseGame();if (playing) pauseRing();render();
}
$('#help').addEventListener('click',() => {suspend();guide.showModal();});
guide.addEventListener('click',e => {
  if (e.target!==guide) return;
  const b=guide.getBoundingClientRect();
  if (e.clientX<b.left || e.clientX>b.right || e.clientY<b.top || e.clientY>b.bottom) guide.close();
});
document.addEventListener('visibilitychange',() => {if (document.hidden) suspend();});
window.addEventListener('keydown',e => {
  if (guide.open || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
  const keyName=e.key;
  if (e.target===editor) {
    if (keyName==='Escape') {e.preventDefault();editor.blur();showMenu();}
    else if (keyName==='Enter' && !e.shiftKey) {e.preventDefault();press('ok');}
    else if (keyName==='Backspace') flash('c');
    return;
  }
  if (keyName==='Enter' || keyName===' ') {
    if (e.target.closest('button')) return;
    const keyEl=e.target.closest('[data-key]');
    e.preventDefault();
    if (!e.repeat) press(keyEl && keyEl.matches(':focus-visible') ? keyEl.dataset.key : 'ok');
    return;
  }
  if (mode==='sms' && !menu && !preview && keyName.length===1) {
    e.preventDefault();focusEditor();multi=null;editRange(keyName);render();return;
  }
  const arrows={ArrowUp:'2',ArrowDown:'8',ArrowLeft:'4',ArrowRight:'6'};
  let k=arrows[keyName];
  if (mode==='ring' || mode==='sms' || menu) {
    if (keyName==='ArrowUp'||keyName==='ArrowLeft') k='up';
    if (keyName==='ArrowDown'||keyName==='ArrowRight') k='down';
  }
  if (keyName==='Backspace'||keyName==='Escape') k='c';
  if (labels.includes(keyName)) k=keyName;
  if (mode==='snake' && !menu) k=({w:'2',a:'4',s:'8',d:'6',ц:'2',ф:'4',ы:'8',в:'6'})[keyName.toLowerCase()] || k;
  if (k) {e.preventDefault();if (!e.repeat || k==='c') press(k);}
});
render();
