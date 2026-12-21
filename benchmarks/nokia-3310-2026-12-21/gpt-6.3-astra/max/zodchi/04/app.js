(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const phone = $('#phone');
  const lcd = $('#lcd');
  const draft = $('#draft');
  const help = $('#help');
  const soundButton = $('#sound');
  const ctx = $('canvas').getContext('2d');
  const ink = '#213019';
  ctx.scale(6,6);
  ctx.imageSmoothingEnabled = false;

  // Each key has a recessed socket, a side wall and a separate moving face.
  const oval = 'M-44 -2C-44 -17 -28 -23 0 -23C28 -23 44 -17 44 -2C44 15 26 23 0 23C-26 23 -44 15 -44 -2Z';
  const leftKey = 'M-43 -5C-43 -20 -26 -24 -5 -23C22 -22 44 -14 44 2C44 19 25 24 2 23C-23 22 -43 12 -43 -5Z';
  const rightKey = 'M43 -5C43 -20 26 -24 5 -23C-22 -22 -44 -14 -44 2C-44 19 -25 24 -2 23C23 22 43 12 43 -5Z';
  const navi = 'M-67 -10C-67 -27 -42 -19 0 -19C42 -19 67 -27 67 -10C67 11 38 30 0 30C-38 30 -67 11 -67 -10Z';
  const clearKey = 'M0 -43C15 -43 23 -23 23 0C23 25 15 43 0 43C-16 43 -23 24 -23 0C-23 -25 -15 -43 0 -43Z';
  const upKey = 'M0 -43C16 -43 23 -24 23 -4Q23 -2 20 -2H-20Q-23 -2 -23 -4C-23 -24 -16 -43 0 -43Z';
  const downKey = 'M0 43C16 43 23 24 23 4Q23 2 20 2H-20Q-23 2 -23 4C-23 24 -16 43 0 43Z';
  const latin = ['', '', 'abc','def','ghi','jkl','mno','pqrs','tuv','wxyz'];
  const russian = ['', '', 'абвг','деёжз','ийкл','мноп','рсту','фхцч','шщъы','ьэюя'];
  function key(id, x, y, angle, path, label, art) {
    return `<g class='key' data-key='${id}' role='button' tabindex='0' aria-label='${label}' transform='translate(${x} ${y}) rotate(${angle})'>
      <path d='${path}' transform='translate(0 2)' fill='#0b1020' stroke='url(#buttonRim)' stroke-width='9'/>
      <path d='${path}' transform='translate(0 3)' fill='#060a14' stroke='#070c18' stroke-width='4'/>
      <g class='cap'><path d='${path}' transform='translate(0 3)' fill='url(#keySide)' stroke='#4c576c' stroke-width='.9'/>
      <path d='${path}' transform='translate(0 -1)' fill='url(#keyFace)' stroke='url(#keyHighlight)' stroke-width='1.5'/>
      <path d='${path}' transform='translate(0 -1)' fill='url(#keyEdge)'/>
      <g fill='#18243b' transform='translate(0 -1)'>${art}</g></g></g>`;
  }
  let keyArt = key('nav',180,354,0,navi,'Выбрать',`<path d='M-25 1Q0 3 25 1' fill='none' stroke='#748caf' stroke-width='7' stroke-linecap='round'/><path d='M-25 0Q0 2 25 0' fill='none' stroke='#1559b2' stroke-width='5.5' stroke-linecap='round'/><path d='M-23 -1Q0 1 23 -1' fill='none' stroke='#3676d3' stroke-width='1.5' stroke-linecap='round'/>`);
  keyArt += key('c',76,388,-35,clearKey,'C — назад или удалить',`<text class='num' transform='rotate(18)' y='9'>C</text>`);
  keyArt += key('up',284,388,35,upKey,'Вверх',`<path transform='translate(0 -20) rotate(-35)' d='M-10 5L0 -7L10 5Z'/>`);
  keyArt += key('down',284,388,35,downKey,'Вниз',`<path transform='translate(0 20) rotate(-35)' d='M-10 -5L0 7L10 -5Z'/>`);
  ['1','2','3','4','5','6','7','8','9','*','0','#'].forEach((id,i) => {
    const col = i%3;
    const row = Math.floor(i/3);
    const angle = (1-col)*(13-row*1.6);
    let art = `<text class='num' x='-17' y='9'>${id}</text>`;
    if (id === '1') art += `<g fill='none' stroke='#18243b' stroke-width='2.2'><circle cx='6' cy='2' r='5'/><circle cx='20' cy='2' r='5'/><path d='M6 7H20'/></g>`;
    else if (id === '0') art += `<path d='M2 1V7H24V1' fill='none' stroke='#18243b' stroke-width='2.6'/>`;
    else if (id === '*') art = `<path d='M-16 -11V11M-25.5 -5.5L-6.5 5.5M-25.5 5.5L-6.5 -5.5M6 1H22M14 -7V9' stroke='#18243b' stroke-width='3.3' stroke-linecap='round'/>`;
    else if (id === '#') art += `<path d='M14 9V-8M6 0L14 -8L22 0' fill='none' stroke='#18243b' stroke-width='2.6' stroke-linejoin='round'/>`;
    else art += `<text class='letters' data-letters='${id}' x='12' y='6'>${latin[id]}</text>`;
    if (id === '5') art += `<path d='M-5 15H5' stroke='#8c99ad' stroke-width='3.5' stroke-linecap='round'/><path d='M-5 14H5' stroke='#f2f6ff' stroke-width='2' stroke-linecap='round'/>`;
    keyArt += key(id,[78,180,282][col],469+row*65+(col===1?11:0),angle,[leftKey,oval,rightKey][col],id,art);
  });
  $('#keys').innerHTML = keyArt;
  const keys = new Map($$('.key').map(el => [el.dataset.key,el]));

  // 5 by 7 dot-matrix alphabet. Each integer encodes one row of a glyph.
  const font = {
    ' ':[0,0,0,0,0,0,0], '0':[14,17,19,21,25,17,14], '1':[4,12,4,4,4,4,14], '2':[14,17,1,2,4,8,31], '3':[30,1,1,14,1,1,30], '4':[2,6,10,18,31,2,2], '5':[31,16,16,30,1,1,30], '6':[6,8,16,30,17,17,14], '7':[31,1,2,4,8,8,8], '8':[14,17,17,14,17,17,14], '9':[14,17,17,15,1,2,12],
    A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
    a:[0,0,14,1,15,17,15],b:[16,16,30,17,17,17,30],c:[0,0,15,16,16,16,15],d:[1,1,15,17,17,17,15],e:[0,0,14,17,31,16,14],f:[6,8,8,30,8,8,8],g:[0,0,15,17,15,1,14],h:[16,16,30,17,17,17,17],i:[4,0,12,4,4,4,14],j:[2,0,6,2,2,18,12],k:[16,16,17,18,28,18,17],l:[12,4,4,4,4,4,14],m:[0,0,26,21,21,21,21],n:[0,0,30,17,17,17,17],o:[0,0,14,17,17,17,14],p:[0,0,30,17,30,16,16],q:[0,0,15,17,15,1,1],r:[0,0,22,25,16,16,16],s:[0,0,15,16,14,1,30],t:[8,8,30,8,8,9,6],u:[0,0,17,17,17,19,13],v:[0,0,17,17,17,10,4],w:[0,0,17,17,21,21,10],x:[0,0,17,10,4,10,17],y:[0,0,17,17,15,1,14],z:[0,0,31,2,4,8,31],
    Б:[31,16,16,30,17,17,30],Г:[31,16,16,16,16,16,16],Д:[6,10,10,10,10,31,17],Ё:[10,0,31,16,30,16,31],Ж:[21,21,14,4,14,21,21],З:[14,17,1,6,1,17,14],И:[17,17,19,21,25,17,17],Й:[10,4,17,19,21,25,17],Л:[7,9,9,9,9,9,17],П:[31,17,17,17,17,17,17],У:[17,17,10,4,4,8,16],Ф:[4,14,21,21,21,14,4],Ц:[18,18,18,18,18,31,1],Ч:[17,17,17,15,1,1,1],Ш:[21,21,21,21,21,21,31],Щ:[21,21,21,21,21,31,1],Ъ:[24,8,8,14,9,9,14],Ы:[17,17,17,29,21,21,29],Ь:[16,16,16,30,17,17,30],Э:[14,17,1,15,1,17,14],Ю:[18,21,21,29,21,21,18],Я:[15,17,17,15,5,9,17],
    б:[3,12,16,30,17,17,14],в:[0,0,30,17,30,17,30],г:[0,0,31,16,16,16,16],д:[0,0,6,10,10,31,17],ё:[10,0,14,17,31,16,14],ж:[0,0,21,21,14,21,21],з:[0,0,30,1,6,1,30],и:[0,0,17,19,21,25,17],й:[10,4,17,19,21,25,17],к:[0,0,17,18,28,18,17],л:[0,0,7,9,9,9,17],м:[0,0,17,27,21,17,17],н:[0,0,17,17,31,17,17],п:[0,0,31,17,17,17,17],т:[0,0,31,4,4,4,4],ф:[4,4,14,21,14,4,4],ц:[0,0,18,18,18,31,1],ч:[0,0,17,17,15,1,1],ш:[0,0,21,21,21,21,31],щ:[0,0,21,21,21,31,1],ъ:[0,0,24,8,14,9,14],ы:[0,0,17,17,29,21,29],ь:[0,0,16,16,30,17,30],э:[0,0,30,1,15,1,30],ю:[0,0,18,21,29,21,18],я:[0,0,15,17,15,9,17],
    '.':[0,0,0,0,0,6,6], ',':[0,0,0,0,6,6,4], ':':[0,6,6,0,6,6,0], ';':[0,6,6,0,6,6,4], '!':[4,4,4,4,4,0,4], '?':[14,17,1,2,4,0,4], '-':[0,0,0,31,0,0,0], '+':[0,4,4,31,4,4,0], '/':[1,1,2,4,8,16,16], '*':[0,21,14,31,14,21,0], '#':[10,10,31,10,31,10,10], '(':[2,4,8,8,8,4,2], ')':[8,4,2,2,2,4,8], '=':[0,0,31,0,31,0,0], '_':[0,0,0,0,0,0,31], '@':[14,17,23,21,23,16,14], '%':[24,25,2,4,8,19,3], '&':[12,18,20,8,21,18,13], '<':[1,2,4,8,4,2,1], '>':[16,8,4,2,4,8,16]
  };
  Object.entries({А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X',а:'a',е:'e',о:'o',р:'p',с:'c',у:'y',х:'x'}).forEach(([a,b]) => font[a] = font[b]);
  font[String.fromCharCode(39)] = [4,4,8,0,0,0,0];
  font[String.fromCharCode(34)] = [10,10,10,0,0,0,0];
  function box(x,y,w=1,h=1) { ctx.fillRect(x,y,w,h); }
  function erase(x,y,w,h) { ctx.clearRect(x,y,w,h); }
  function width(s,bold=false) { return s.length*(bold?7:6)-1; }
  function write(s,x,y,bold=false) {
    for (const ch of s) {
      const rows = font[ch] || font['?'];
      rows.forEach((bits,j) => {
        for (let k=0;k<5;k++) if (bits & (16>>k)) box(x+k,y+j,bold?2:1,1);
      });
      x += bold?7:6;
    }
  }
  function center(s,y,bold=false) { write(s,Math.floor((84-width(s,bold))/2),y,bold); }
  function sprite(rows,x,y) {
    rows.forEach((row,j) => {
      for (let i=0;i<row.length;i++) if (row[i]==='#') box(x+i,y+j);
    });
  }
  function header(title) {
    for (let i=0;i<4;i++) box(3+i*3,8-i*2,2,2+i*2);
    box(68,3,12,7);erase(69,4,10,5);box(80,5,1,3);
    for (let i=0;i<3;i++) box(70+i*3,5,2,3);
    center(title,3,true);
  }
  function softLabel(s) {
    center(s,39,true);
    sprite(['..#..','.###.','#####','.....','#####','.###.','..#..'],76,39);
  }
  const mascot = [
    '..................................##########',
    '................................##############',
    '...............................################',
    '..............................#######....#######',
    '..............................######.....########',
    '.............................#######...##########',
    '.............................#######...#######..##',
    '.............................########..#######..##',
    '.............................#####################',
    '.............................######..#############',
    '..............######.........#######..###########',
    '............##########.......########',
    '...........############......###################',
    '..........#####..#######.....##################',
    '#.........####....######.....###############',
    '##.......#####.....######....######',
    '###.....######.....######...#######',
    '####...######.......##############',
    '.###########........##############',
    '..#########..........############',
    '...#######............##########',
    '.....###................######'
  ];
  const apple = ['.....##..','....##...','....#....','.###.###.','#########','#..######','#.#######','#########','#########','.#######.','..##.##..'];
  function titleScreen(t) {
    header('Змейка');
    sprite(mascot,6,13);
    erase(20,25,2,1);erase(29,30,2,1);erase(11,31,2,1);erase(37,29,2,1);
    const reach = Math.floor(t/520)%5===0?5:0;
    box(51,24,6+reach);box(57+reach,23,2);box(57+reach,25,2);
    sprite(apple,66,19+Math.floor(t/650)%2);
    softLabel('Играть');
  }

  let mode = 'snake';
  let sound = true;
  let audio = null;
  let master = null;
  let melodyVoice = null;
  let volume = 4;
  let volumeUntil = 0;
  function unlock() {
    if (!sound) return;
    try {
      if (!audio) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        audio = new Audio();
        master = audio.createGain();
        const lowPass = audio.createBiquadFilter();
        lowPass.type = 'lowpass';lowPass.frequency.value = 3900;
        master.connect(lowPass);lowPass.connect(audio.destination);
      }
      if (audio.state==='suspended') audio.resume().catch(()=>{});
    } catch (e) { audio = null; }
  }
  function beep(hz, seconds=.045, strength=.016, wave='square') {
    if (!sound || !audio || !master || !hz) return null;
    const start = audio.currentTime;
    const osc = audio.createOscillator();
    const envelope = audio.createGain();
    osc.type = wave;osc.frequency.value = hz;
    envelope.gain.setValueAtTime(.0001,start);
    envelope.gain.exponentialRampToValueAtTime(strength,start+.006);
    envelope.gain.setValueAtTime(strength,start+Math.max(.007,seconds-.024));
    envelope.gain.exponentialRampToValueAtTime(.0001,start+seconds);
    osc.connect(envelope);envelope.connect(master);
    osc.start(start);osc.stop(start+seconds+.015);
    osc.onended = () => { osc.disconnect();envelope.disconnect(); };
    return osc;
  }
  function silenceMelody() {
    if (melodyVoice) { try {melodyVoice.stop();} catch(e) {} melodyVoice = null; }
  }
  soundButton.addEventListener('click',() => {
    sound = !sound;unlock();
    soundButton.setAttribute('aria-pressed',String(sound));
    if (master) master.gain.setTargetAtTime(sound?1:0,audio.currentTime,.008);
    if (sound) { lastNote = -1;beep(960,.07,.017); }
    soundButton.blur();
  });
  document.addEventListener('pointerdown',unlock,{passive:true});

  // Snake uses a 28 x 12 wrapping board below its score strip.
  const vectors = {'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]};
  let phase = 'ready';
  let snake = [];
  let food = [20,6];
  let direction = '6';
  let queue = [];
  let score = 0;
  let best = 0;
  let nextMove = 0;
  try { best = Math.max(0,Math.min(336,Number(localStorage.getItem('3310-best'))||0)); } catch(e) {}
  const wrap = (value,limit) => (value+limit)%limit;
  const same = (a,b) => a[0]===b[0] && a[1]===b[1];
  function startGame(dir='6') {
    const [dx,dy] = vectors[dir];
    snake = Array.from({length:5},(_,i) => [wrap(12-i*dx,28),wrap(6-i*dy,12)]);
    food = [wrap(12+dx*7,28),wrap(6+dy*5,12)];
    phase = 'running';direction = dir;queue = [];score = 0;
    nextMove = performance.now()+330;
    beep(740,.07,.021);
  }
  function turn(dir) {
    if (phase==='ready'||phase==='over'||phase==='won') {startGame(dir);return;}
    if (phase==='paused') {phase='running';nextMove=performance.now()+165;}
    const prev = queue.length?queue[queue.length-1]:direction;
    const [a,b] = vectors[prev], [x,y] = vectors[dir];
    if (a*x+b*y===0 && queue.length<2) queue.push(dir);
  }
  function newFood() {
    const occupied = new Set(snake.map(([x,y])=>y*28+x));
    const free = [];
    for (let i=0;i<336;i++) if (!occupied.has(i)) free.push(i);
    if (!free.length) {phase='won';sync();return;}
    const p = free[Math.floor(Math.random()*free.length)];
    food = [p%28,Math.floor(p/28)];
  }
  function move(t) {
    if (queue.length) direction = queue.shift();
    const [dx,dy] = vectors[direction];
    const head = [wrap(snake[0][0]+dx,28),wrap(snake[0][1]+dy,12)];
    const eating = same(head,food);
    if (snake.slice(0,eating?snake.length:-1).some(p=>same(p,head))) {
      phase='over';beep(147,.33,.045);sync();return;
    }
    snake.unshift(head);
    if (eating) {
      score++;
      if (score>best) {
        best=score;
        try { localStorage.setItem('3310-best',String(best)); } catch(e) {}
      }
      beep(1108,.09,.028);newFood();
    } else snake.pop();
    nextMove = t+Math.max(76,186-score*4);
  }
  function drawGame(t) {
    if (phase==='ready') {titleScreen(t);return;}
    if (phase==='over'||phase==='won') {
      center(phase==='won'?'Победа!':'Конец игры',3,true);
      center('Счёт: '+score,15);center('Рекорд: '+best,25);
      softLabel('Заново');return;
    }
    sprite(['...##','..#..','##.##','#####','#####','.###.'],2,2);
    write(String(score),10,1);
    sprite(['#######','#.###.#','.#####.','..###..','...#...','..###..'],45,2);
    write(String(best),55,1);box(76,2,2,6);box(80,2,2,6);
    box(0,10,84);
    snake.forEach(([x,y],i) => {
      const px=x*3,py=12+y*3;
      box(px,py,3,3);
      if (i===0) erase(px+1,py+1,1,1);
      else if (i%2===0) erase(px,py,1,1);
    });
    const fx=food[0]*3,fy=12+food[1]*3;
    box(fx+1,fy);box(fx,fy+1,3);box(fx+1,fy+2);
    if (Math.floor(t/300)%2) {box(fx+2,fy);box(fx,fy+2);}
    if (phase==='paused') {
      erase(9,14,66,31);box(10,15,64,29);erase(11,16,62,27);
      center('Пауза',19,true);center('Дальше',32);
    }
  }

  // Multi-tap input and direct keyboard input share the same selection.
  let layout = 0;
  let lastTap = null;
  let sent = false;
  let sentAt = 0;
  let cursorAt = 0;
  const symbols = '.,?!:;1-';
  function refreshLegends() {
    const groups = mode==='sms' && layout===0?russian:latin;
    $$('[data-letters]').forEach(label => {
      const letters = groups[label.dataset.letters];
      label.textContent = mode==='sms' && layout===2?'':letters;
      label.style.fontSize = letters.length>3?'13px':'15px';
    });
  }
  function focusDraft() {
    if (sent) {sent=false;draft.value='';sync();}
    try {draft.focus({preventScroll:true});} catch(e) {draft.focus();}
    cursorAt=performance.now();
  }
  function insert(value) {
    const a=draft.selectionStart,b=draft.selectionEnd;
    if (draft.value.length-(b-a)+value.length>160) return false;
    draft.setRangeText(value,a,b,'end');cursorAt=performance.now();return true;
  }
  function removeChar() {
    lastTap=null;
    if (sent) {sent=false;draft.value='';return;}
    const a=draft.selectionStart,b=draft.selectionEnd;
    if (a!==b) draft.setRangeText('',a,b,'end');
    else if (a) draft.setRangeText('',a-1,a,'end');
    cursorAt=performance.now();
  }
  function smsKey(k) {
    if (sent) {sent=false;draft.value='';}
    if (k==='#') {layout=(layout+1)%3;lastTap=null;refreshLegends();return;}
    if (k==='up'||k==='down') {
      const p=Math.max(0,Math.min(draft.value.length,draft.selectionStart+(k==='up'?-1:1)));
      draft.setSelectionRange(p,p);lastTap=null;cursorAt=performance.now();return;
    }
    if (layout===2 && k!=='*') {lastTap=null;insert(k);return;}
    if (k==='0') {lastTap=null;insert(' ');return;}
    const group=k==='*'?'+-*/()=@#%':k==='1'?symbols:(layout===0?russian:latin)[k]+k;
    const time=performance.now();
    let index=0;
    if (lastTap && lastTap.key===k && time-lastTap.time<920 && draft.selectionStart===lastTap.pos+1 && draft.selectionEnd===draft.selectionStart) {
      index=(lastTap.index+1)%group.length;
      draft.setSelectionRange(lastTap.pos,lastTap.pos+1);
    }
    const pos=draft.selectionStart;
    const before=draft.value.slice(0,pos).trimEnd();
    const capital=!before || '.!?'.includes(before.slice(-1));
    if (insert(capital?group[index].toUpperCase():group[index])) lastTap={key:k,time,index,pos};
  }
  function sendSMS() {
    lastTap=null;
    if (sent) {sent=false;draft.value='';sync();focusDraft();return;}
    if (!draft.value.trim()) {focusDraft();return;}
    draft.blur();sent=true;sentAt=performance.now();
    beep(988,.12,.028);setTimeout(()=>beep(1318,.14,.025),135);
  }
  draft.addEventListener('input',()=>{
    lastTap=null;sent=false;cursorAt=performance.now();
    if (draft.value.includes(String.fromCharCode(10))) draft.value=draft.value.split(String.fromCharCode(10)).join(' ');
    paint(cursorAt);
  });
  draft.addEventListener('select',()=>{if(mode==='sms') paint(performance.now());});
  function drawSMS(t) {
    if (sent) {
      const x=Math.min(32,Math.floor((t-sentAt)/12));
      box(x,5,20,14);erase(x+1,6,18,12);
      for(let j=0;j<8;j++){box(x+j+1,6+j);box(x+18-j,6+j);}
      if (x<32) {box(x-7,8,5);box(x-10,12,8);box(x-5,16,3);}
      center('Отправлено',24,true);softLabel('Новое SMS');return;
    }
    const value=draft.value;
    write('SMS',2,1,true);write(['Абв','Abc','123'][layout],24,1);
    const count=value.length+'/160';write(count,83-width(count),1);box(1,9,82);
    const pos=draft.selectionStart;
    const first=Math.max(0,Math.floor(pos/13)-2);
    for (let row=0;row<3;row++) {
      const start=(first+row)*13;
      write(value.slice(start,start+13),3,12+row*9);
    }
    if (!value) {
      ctx.globalAlpha=.48;write('Введите',3,12);write('текст...',3,21);ctx.globalAlpha=1;
    }
    if (lastTap && t-lastTap.time<920) {
      const p=lastTap.pos;
      box(3+(p%13)*6,19+(Math.floor(p/13)-first)*9,5);
    } else if (Math.floor((t-cursorAt)/500)%2===0) {
      box(2+(pos%13)*6,12+(Math.floor(pos/13)-first)*9,1,7);
    }
    if (first>0) sprite(['.#.','###'],80,12);
    if (value.length>(first+3)*13) sprite(['###','.#.'],80,34);
    softLabel(value.trim()?'Отправить':'Ввод');
  }

  // The monophonic tune and the spectrum use one shared playhead.
  const melody = [[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4],[0,5]];
  const unit=132;
  let duration=0;
  const notes=melody.map(([pitch,length])=>{
    const note={pitch,start:duration,length:length*unit};
    duration+=note.length;return note;
  });
  let playing=false;
  let playhead=0;
  let lastNote=-1;
  let noteIndex=0;
  function toggleTune() {
    playing=!playing;lastNote=-1;
    if (!playing) silenceMelody();
    else {unlock();advanceTune(0);}
  }
  function stopTune() {
    playing=false;playhead=0;lastNote=-1;noteIndex=0;volumeUntil=0;silenceMelody();
  }
  function advanceTune(ms) {
    playhead=(playhead+ms)%duration;
    noteIndex=notes.findIndex(n=>playhead<n.start+n.length);
    if (noteIndex<0) noteIndex=0;
    if (noteIndex!==lastNote) {
      silenceMelody();lastNote=noteIndex;
      const n=notes[noteIndex];
      if (n.pitch) {
        const hz=440*Math.pow(2,(n.pitch-69)/12);
        const seconds=Math.max(.035,(n.length-(playhead-n.start))*.00091);
        melodyVoice=beep(hz,seconds,.009*volume);
      }
    }
  }
  function drawTone(t) {
    center('Nokia Tune',2,true);
    const n=notes[noteIndex];
    const f=(playhead-n.start)/n.length;
    const pitch=n.pitch?((n.pitch-60)/17):0;
    const pulse=n.pitch?1-.6*f:0;
    for(let i=0;i<19;i++) {
      const x=5+i*4;
      const shape=.45+.25*Math.sin(i*.89+playhead*.008)+.2*Math.cos(i*.47-playhead*.014);
      const energy=Math.exp(-Math.pow((i-3-12*pitch)/4,2));
      const h=playing?Math.max(1,Math.min(10,Math.round(1+pulse*(shape*6+energy*5)))):2+Math.round(4*Math.abs(Math.sin(i*.57+.3)));
      for (let j=0;j<h;j++) box(x,32-2*j,3,1);
      if (h>2) box(x,31-2*h,3,1);
    }
    box(4,36,76);box(4,35,Math.round(76*playhead/duration),2);
    if (volumeUntil>t) {
      erase(16,14,52,18);box(17,15,50,16);erase(18,16,48,14);
      for(let i=0;i<5;i++){box(22+i*8,19,6,8);if(i>=volume)erase(23+i*8,20,4,6);}
    }
    softLabel(playing?'Пауза':playhead?'Продолжить':'Слушать');
  }

  function paint(t) {
    erase(0,0,84,48);ctx.fillStyle=ink;
    if (mode==='snake') drawGame(t);
    else if (mode==='sms') drawSMS(t);
    else drawTone(t);
    // Fine seams keep the LCD cells visible even when the device is enlarged.
    ctx.fillStyle='rgba(197,218,142,.31)';
    for(let x=0;x<84;x++) box(x,0,1/6,48);
    for(let y=0;y<48;y++) box(0,y,84,1/6);
    ctx.fillStyle=ink;
  }
  function sync() {
    const active=mode==='snake'?phase==='running':mode==='tone'&&playing;
    $$('.mode').forEach(button=>{
      const selected=button.dataset.mode===mode;
      button.setAttribute('aria-pressed',String(selected));
      button.classList.toggle('playing',selected&&active);
    });
    draft.hidden=mode!=='sms'||sent;
    refreshLegends();
    let label;
    if (mode==='snake') label=phase==='running'?'Змейка — пауза':phase==='paused'?'Змейка — продолжить':phase==='over'?'Конец игры. Счёт: '+score+'. Играть заново':phase==='won'?'Победа! Играть заново':'Змейка — играть';
    else if (mode==='sms') label=sent?'SMS отправлено. Новое сообщение':'Ввести текст SMS';
    else label=playing?'Nokia Tune — пауза':'Nokia Tune — слушать';
    lcd.setAttribute('aria-label',label);
    keys.get('nav').setAttribute('aria-label',mode==='sms'&&!sent?'Отправить SMS':label);
    $('#status').textContent=label;
    paint(performance.now());
  }
  function action() {
    unlock();
    if (mode==='snake') {
      if (phase==='running') phase='paused';
      else if (phase==='paused') {phase='running';nextMove=performance.now()+200;}
      else startGame();
    } else if (mode==='sms') sendSMS();
    else toggleTune();
    sync();
  }
  function selectMode(name,launch=false) {
    if (name!==mode) {
      if (mode==='tone') stopTune();
      if (phase==='running') phase='paused';
      draft.blur();lastTap=null;mode=name;
    }
    sync();
    if (launch) {
      if (mode==='sms') {
        if (sent) {draft.value='';sent=false;sync();}
        if (matchMedia('(pointer:fine)').matches) focusDraft();
      } else action();
    }
  }
  function flash(k) {
    const el=keys.get(k);
    if (!el) return;
    el.classList.add('pressed');
    clearTimeout(el.pressTimer);
    el.pressTimer=setTimeout(()=>el.classList.remove('pressed'),105);
  }
  function press(k) {
    unlock();flash(k);
    if (k==='nav') {action();return;}
    if (k==='c') {
      if (mode==='snake') phase='ready';
      else if (mode==='sms') {
        if (draft.value || sent) removeChar();else selectMode('snake');
      } else if (playing||playhead) stopTune();else selectMode('snake');
      beep(415,.038,.013);
    } else if (mode==='sms') {
      smsKey(k);beep(760+(Number(k)||0)*33,.04,.013);
    } else if (mode==='tone') {
      if (k==='up'||k==='down'||k==='2'||k==='8') {
        volume=Math.min(5,Math.max(0,volume+((k==='up'||k==='2')?1:-1)));
        volumeUntil=performance.now()+900;
        silenceMelody();lastNote=-1;
      } else if (k==='5') toggleTune();
      else if (k==='4'||k==='6') {
        playhead=wrap(playhead+(k==='4'?-unit*3:unit*3),duration);lastNote=-1;advanceTune(0);
        if (!playing) silenceMelody();
      }
    } else if ((k==='up'||k==='down') && phase==='ready') {
      selectMode(k==='up'?'tone':'sms');
    } else if (k==='5') {action();return;}
    else {
      const dir=k==='up'?'2':k==='down'?'8':k;
      if (vectors[dir]) turn(dir);
      else beep(520,.035,.01);
    }
    sync();
  }
  $$('.mode').forEach(button=>button.addEventListener('click',()=>{
    button.blur();selectMode(button.dataset.mode,true);
  }));
  $$('.swatches button').forEach(button=>button.addEventListener('click',()=>{
    phone.dataset.case=button.dataset.color;
    $$('.swatches button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    button.blur();
  }));
  $('#keys').addEventListener('click',e=>{
    const target=e.target.closest('.key');
    if (target) {target.blur();press(target.dataset.key);}
  });
  let swipeStart=null;
  let suppressClick=0;
  lcd.addEventListener('pointerdown',e=>{
    if (mode==='snake') {
      swipeStart={x:e.clientX,y:e.clientY};
      lcd.setPointerCapture(e.pointerId);
    }
  });
  lcd.addEventListener('pointercancel',()=>{swipeStart=null;});
  lcd.addEventListener('pointerup',e=>{
    if (!swipeStart) return;
    const dx=e.clientX-swipeStart.x,dy=e.clientY-swipeStart.y;
    swipeStart=null;
    if (Math.max(Math.abs(dx),Math.abs(dy))>12) {
      suppressClick=performance.now()+350;
      press(Math.abs(dx)>Math.abs(dy)?(dx>0?'6':'4'):(dy>0?'8':'2'));
    }
  });
  lcd.addEventListener('click',e=>{
    lcd.blur();
    if (performance.now()<suppressClick) return;
    if (mode==='sms'&&!sent) {
      const r=lcd.getBoundingClientRect();
      if (draft.value.trim() && e.clientY>r.top+r.height*.78) action();
      else focusDraft();
    } else action();
  });
  const arrows={ArrowUp:'2',ArrowLeft:'4',ArrowRight:'6',ArrowDown:'8'};
  const movement={w:'2',a:'4',d:'6',s:'8','ц':'2','ф':'4','в':'6','ы':'8'};
  document.addEventListener('keydown',e=>{
    if (help.open || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    const k=e.key;
    if (k==='Tab') return;
    if (k==='Enter'||k===' ') {
      const target=e.target.closest('.key');
      if (target) {e.preventDefault();if(!e.repeat)press(target.dataset.key);return;}
      if (e.target.closest('button')) return;
    }
    if (k==='Escape') {
      e.preventDefault();draft.blur();
      if (mode!=='snake') selectMode('snake');
      else {phase='ready';sync();}
      return;
    }
    if (mode==='sms') {
      if (k==='Enter') {e.preventDefault();if(!e.repeat)press('nav');return;}
      if (e.target===draft) {lastTap=null;cursorAt=performance.now();return;}
      if (k==='Backspace'||k==='Delete') {e.preventDefault();press('c');return;}
      if (arrows[k]) {e.preventDefault();press(k==='ArrowLeft'||k==='ArrowUp'?'up':'down');return;}
      if (k.length===1) {
        e.preventDefault();
        if (sent) {sent=false;draft.value='';}
        lastTap=null;insert(k);sync();focusDraft();
      }
      return;
    }
    let code=null;
    if (k==='Enter'||k===' '||k.toLowerCase()==='p') code='nav';
    else if (k==='Backspace'||k.toLowerCase()==='c'||k.toLowerCase()==='с') code='c';
    else if (arrows[k]) code=arrows[k];
    else if (mode==='snake'&&movement[k.toLowerCase()]) code=movement[k.toLowerCase()];
    else if (k.length===1 && '0123456789*#'.includes(k)) code=k;
    if (code) {
      e.preventDefault();
      if (!e.repeat || (mode==='tone'&&arrows[k])) press(code);
    }
  });
  function pauseForInterruption() {
    if (phase==='running') phase='paused';
    if (playing) {playing=false;silenceMelody();lastNote=-1;}
    sync();
  }
  $('#guide').addEventListener('click',()=>{
    pauseForInterruption();help.showModal();
  });
  $('.close').addEventListener('click',()=>help.close());
  help.addEventListener('click',e=>{
    if (e.target!==help) return;
    const r=help.getBoundingClientRect();
    if (e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) help.close();
  });
  help.addEventListener('close',()=>$('#guide').blur());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseForInterruption();});
  let lastTick=performance.now();
  let lastPaint=0;
  function tick(t) {
    const dt=Math.min(100,t-lastTick);lastTick=t;
    if (!help.open && !document.hidden) {
      let repaint=false;
      if (mode==='snake') {
        if (phase==='running'&&t>=nextMove) {move(t);repaint=true;}
        if ((phase==='ready'||phase==='running')&&t-lastPaint>145) repaint=true;
      } else if (mode==='tone') {
        if (playing) advanceTune(dt);
        if ((playing&&t-lastPaint>30)||t-lastPaint>150) repaint=true;
      } else if (t-lastPaint>(sent&&t-sentAt<480?24:95)) repaint=true;
      if (repaint) {paint(t);lastPaint=t;}
    }
    requestAnimationFrame(tick);
  }
  sync();requestAnimationFrame(tick);
})();
