(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const screen = $('#screen');
  const ctx = screen.getContext('2d');
  const INK = '#2c3c28';
  const PAPER = '#a8b777';
  const storage = {
    get(key, fallback) { try { const value = localStorage.getItem('3310-' + key); return value === null ? fallback : JSON.parse(value); } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem('3310-' + key, JSON.stringify(value)); return true; } catch { return false; } }
  };
  let mode = 'snake';
  let sound = false;
  let audioContext;
  let masterGain;
  let ringVoice = null;
  let lastTap = { key: '', time: 0, index: 0, position: -1 };
  let uppercase = false;
  let smsNoticeUntil = 0;
  let smsScroll = 0;
  let smsNoticeTimer;
  let smsNotice = '';

  // Original 5 × 7 bitmap alphabet. All screen graphics are drawn locally.
  const glyphs = {
    A:'01110/10001/10001/11111/10001/10001/10001', B:'11110/10001/10001/11110/10001/10001/11110',
    C:'01111/10000/10000/10000/10000/10000/01111', D:'11110/10001/10001/10001/10001/10001/11110',
    E:'11111/10000/10000/11110/10000/10000/11111', F:'11111/10000/10000/11110/10000/10000/10000',
    G:'01111/10000/10000/10111/10001/10001/01111', H:'10001/10001/10001/11111/10001/10001/10001',
    I:'11111/00100/00100/00100/00100/00100/11111', J:'00111/00010/00010/00010/10010/10010/01100',
    K:'10001/10010/10100/11000/10100/10010/10001', L:'10000/10000/10000/10000/10000/10000/11111',
    M:'10001/11011/10101/10101/10001/10001/10001', N:'10001/11001/11001/10101/10011/10011/10001',
    O:'01110/10001/10001/10001/10001/10001/01110', P:'11110/10001/10001/11110/10000/10000/10000',
    Q:'01110/10001/10001/10001/10101/10010/01101', R:'11110/10001/10001/11110/10100/10010/10001',
    S:'01111/10000/10000/01110/00001/00001/11110', T:'11111/00100/00100/00100/00100/00100/00100',
    U:'10001/10001/10001/10001/10001/10001/01110', V:'10001/10001/10001/10001/10001/01010/00100',
    W:'10001/10001/10001/10101/10101/11011/10001', X:'10001/10001/01010/00100/01010/10001/10001',
    Y:'10001/10001/01010/00100/00100/00100/00100', Z:'11111/00001/00010/00100/01000/10000/11111',
    '0':'01110/10001/10011/10101/11001/10001/01110', '1':'00100/01100/00100/00100/00100/00100/01110',
    '2':'01110/10001/00001/00010/00100/01000/11111', '3':'11110/00001/00001/01110/00001/00001/11110',
    '4':'00010/00110/01010/10010/11111/00010/00010', '5':'11111/10000/10000/11110/00001/00001/11110',
    '6':'01110/10000/10000/11110/10001/10001/01110', '7':'11111/00001/00010/00100/01000/01000/01000',
    '8':'01110/10001/10001/01110/10001/10001/01110', '9':'01110/10001/10001/01111/00001/00001/01110',
    '.':'00000/00000/00000/00000/00000/00110/00110', ',':'00000/00000/00000/00000/00110/00100/01000',
    ':':'00000/00110/00110/00000/00110/00110/00000', '!':'00100/00100/00100/00100/00100/00000/00100',
    '?':'01110/10001/00001/00010/00100/00000/00100', '-':'00000/00000/00000/11111/00000/00000/00000',
    '/':'00001/00001/00010/00100/01000/10000/10000', '+':'00000/00100/00100/11111/00100/00100/00000',
    '(':'00010/00100/01000/01000/01000/00100/00010', ')':'01000/00100/00010/00010/00010/00100/01000',
    '♥':'00000/01010/11111/11111/01110/00100/00000', ' ':'00000/00000/00000/00000/00000/00000/00000',
    'Б':'11111/10000/10000/11110/10001/10001/11110', 'Г':'11111/10000/10000/10000/10000/10000/10000',
    'Д':'00110/01010/01010/01010/10010/11111/10001', 'Ж':'10101/10101/01110/00100/01110/10101/10101',
    'З':'01110/10001/00001/00110/00001/10001/01110', 'И':'10001/10001/10011/10101/11001/10001/10001',
    'Й':'01010/00100/10001/10011/10101/11001/10001', 'Л':'00111/01001/01001/01001/01001/01001/10001',
    'П':'11111/10001/10001/10001/10001/10001/10001', 'У':'10001/10001/10001/01111/00001/10001/01110',
    'Ф':'00100/01110/10101/10101/10101/01110/00100', 'Ц':'10010/10010/10010/10010/10010/11111/00001',
    'Ч':'10001/10001/10001/01111/00001/00001/00001', 'Ш':'10101/10101/10101/10101/10101/10101/11111',
    'Щ':'10101/10101/10101/10101/10101/11111/00001', 'Ъ':'11000/01000/01000/01110/01001/01001/01110',
    'Ы':'10001/10001/10001/11101/10101/10101/11101', 'Ь':'10000/10000/10000/11110/10001/10001/11110',
    'Э':'01110/10001/00001/00111/00001/10001/01110', 'Ю':'10010/10101/10101/11101/10101/10101/10010',
    'Я':'01111/10001/10001/01111/00101/01001/10001', 'Ё':'01010/00000/11111/10000/11110/10000/11111'
  };
  Object.entries({А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X'}).forEach(([ru, en]) => { glyphs[ru] = glyphs[en]; });
  const bitmaps = Object.fromEntries(Object.entries(glyphs).map(([key, value]) => [key, value.split('/')]));
  function pixelText(text, x, y, scale = 1, color = INK) {
    ctx.fillStyle = color;
    [...String(text).toUpperCase()].forEach((char, index) => {
      const glyph = bitmaps[char] || bitmaps['?'];
      glyph.forEach((row, py) => [...row].forEach((bit, px) => {
        if (bit === '1') ctx.fillRect(x + (index * 6 + px) * scale, y + py * scale, scale, scale);
      }));
    });
  }
  function centered(text, y, scale = 1) { pixelText(text, Math.floor((168 - ([...text].length * 6 - 1) * scale) / 2), y, scale); }
  function line(x, y, w, h = 1) { ctx.fillStyle = INK; ctx.fillRect(x, y, w, h); }
  function screenBase(title) {
    ctx.fillStyle = PAPER; ctx.fillRect(0, 0, 168, 112);
    for (let i = 0; i < 4; i++) line(3 + i * 3, 10 - i * 2, 2, 2 + i * 2);
    pixelText(title, 23, 4);
    ctx.strokeStyle = INK; ctx.lineWidth = 1;
    ctx.strokeRect(146.5, 4.5, 16, 8); line(163, 7, 2, 3);
    for (let i = 0; i < 3; i++) line(149 + i * 4, 6, 3, 5);
    line(2, 16, 164);
  }
  function screenFooter(label) { line(2, 99, 164); centered(label, 103); }
  function screenLabel(label) { screen.setAttribute('aria-label', label); }

  function ensureAudio() {
    try {
      if (!audioContext) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return false;
        audioContext = new Audio(); masterGain = audioContext.createGain();
        masterGain.gain.value = sound ? 0.13 : 0; masterGain.connect(audioContext.destination);
      }
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {
        $('#game-status').textContent = 'Браузер не разрешил звук. Игра доступна без него.';
      });
      return true;
    } catch { return false; }
  }
  function setSound(enabled) {
    sound = enabled;
    if (sound && !ensureAudio()) {
      sound = false;
      $('#sound-label').textContent = 'Звук недоступен';
      $('#sound-toggle').setAttribute('aria-pressed', 'false');
      return;
    }
    if (masterGain) masterGain.gain.setTargetAtTime(sound ? 0.13 : 0, audioContext.currentTime, .02);
    $('#sound-toggle').setAttribute('aria-pressed', String(sound));
    $('#sound-label').textContent = sound ? 'Звук включён' : 'Включить звук';
  }
  function tone(frequency, duration = .08, level = .3, isRing = false) {
    if (!sound || !ensureAudio()) return null;
    const osc = audioContext.createOscillator(); const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    osc.type = isRing ? 'square' : 'sine'; osc.frequency.value = frequency;
    gain.gain.setValueAtTime(0, now); gain.gain.linearRampToValueAtTime(level, now + .006);
    gain.gain.setValueAtTime(level, now + Math.max(.007, duration - .025));
    gain.gain.exponentialRampToValueAtTime(.001, now + duration);
    osc.connect(gain); gain.connect(masterGain); osc.start(now); osc.stop(now + duration + .01);
    osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    return osc;
  }
  function keyBeep() { if (mode !== 'ringtone' || !ring.playing) tone(880, .045, .18); }
  $('#sound-toggle').addEventListener('click', () => { setSound(!sound); if (sound) tone(880, .08); });

  const savedHigh = storage.get('record', 0);
  const game = { state:'idle', snake:[], direction:{x:1,y:0}, queue:[], food:null, score:0,
    high:Number.isFinite(savedHigh) && savedHigh >= 0 ? savedHigh : 0, timer:null, cols:30, rows:15 };
  function placeFood() {
    const available = [];
    for (let y = 0; y < game.rows; y++) for (let x = 0; x < game.cols; x++) {
      if (!game.snake.some(p => p.x === x && p.y === y)) available.push({x,y});
    }
    game.food = available.length ? available[Math.floor(Math.random() * available.length)] : null;
  }
  function resetGame() {
    clearTimeout(game.timer); game.state = 'idle'; game.score = 0; game.direction = {x:1,y:0}; game.queue = [];
    game.snake = Array.from({length:5}, (_, i) => ({x:10-i,y:7})); placeFood(); updateGameUI(); render();
  }
  function updateGameUI() {
    $('#score').textContent = String(game.score).padStart(3, '0');
    $('#high-score').textContent = String(game.high).padStart(3, '0');
    const labels = { idle:'Начать игру', running:'На паузу', paused:'Продолжить', over:'Ещё одну попытку', won:'Сыграть снова' };
    const messages = { idle:'Без уровней. Без спешки. Почти.', running:'Лови пиксели. Береги хвост.', paused:'Пауза. Твоя змейка никуда не спешит.', over:'Бывает. Легенды тоже начинают заново.', won:'Весь экран твой. Вот это рекорд!' };
    $('#snake-start-label').textContent = labels[game.state];
    $('#snake-start-icon').textContent = game.state === 'running' ? 'Ⅱ' : '↗';
    $('#game-status').textContent = messages[game.state];
    screenLabel(`Змейка. Счёт ${game.score}. ${messages[game.state]}`);
  }
  function scheduleTick() { clearTimeout(game.timer); game.timer = setTimeout(tick, Math.max(75, 170 - game.score * .4)); }
  function toggleGame() {
    if (game.state === 'running') { game.state = 'paused'; clearTimeout(game.timer); }
    else { if (['idle','over','won'].includes(game.state)) resetGame(); game.state = 'running'; scheduleTick(); }
    updateGameUI(); render();
  }
  function direction(x, y) {
    if (game.state === 'idle') toggleGame();
    if (game.state !== 'running' || game.queue.length >= 2) return;
    const previous = game.queue.length ? game.queue[game.queue.length-1] : game.direction;
    if ((x === -previous.x && y === -previous.y) || (x === previous.x && y === previous.y)) return;
    game.queue.push({x,y});
  }
  function tick() {
    if (game.state !== 'running') return;
    if (game.queue.length) game.direction = game.queue.shift();
    const head = {x:game.snake[0].x + game.direction.x,y:game.snake[0].y + game.direction.y};
    const ate = head.x === game.food?.x && head.y === game.food?.y;
    const body = ate ? game.snake : game.snake.slice(0,-1);
    if (head.x < 0 || head.x >= game.cols || head.y < 0 || head.y >= game.rows || body.some(p => p.x === head.x && p.y === head.y)) {
      game.state = 'over'; tone(150,.3,.4); updateGameUI(); render(); return;
    }
    game.snake.unshift(head);
    if (ate) {
      game.score += 10; tone(1046,.07,.35);
      if (game.score > game.high) { game.high = game.score; storage.set('record', game.high); }
      placeFood();
      if (!game.food) game.state = 'won';
      updateGameUI();
    } else game.snake.pop();
    render(); if (game.state === 'running') scheduleTick();
  }
  function drawSnake() {
    screenBase('SNAKE II');
    if (game.state === 'idle') {
      centered('SNAKE', 27, 2);
      centered('ЕЩЁ ОДНУ?', 48);
      const demo = [[0,2],[1,2],[2,2],[3,2],[3,1],[3,0],[4,0],[5,0],[6,0],[7,0],[8,0],[8,1],[8,2],[9,2],[10,2],[11,2]];
      demo.forEach(([x,y]) => line(35+x*6,64+y*6,5,5));
      ctx.fillStyle = PAPER; ctx.fillRect(103,77,1,1);
      line(121,75,5,5);line(123,72,2,2);line(120,76,7,3);
      pixelText('HI ' + String(game.high).padStart(3,'0'), 65,88);
      screenFooter('ИГРАТЬ'); return;
    }
    ctx.strokeStyle = INK; ctx.strokeRect(7.5,20.5,152,77);
    game.snake.forEach((p,i) => {
      line(9+p.x*5,22+p.y*5,4,4);
      if (i===0) { ctx.fillStyle=PAPER;ctx.fillRect(10+p.x*5,23+p.y*5,1,1); }
    });
    if (game.food) { line(9+game.food.x*5,22+game.food.y*5,4,4);ctx.fillStyle=PAPER;ctx.fillRect(10+game.food.x*5,23+game.food.y*5,2,2); }
    if (game.state !== 'running') {
      ctx.fillStyle=PAPER;ctx.fillRect(29,43,110,35);ctx.strokeStyle=INK;ctx.strokeRect(29.5,43.5,109,34);
      centered(game.state==='paused'?'ПАУЗА':game.state==='won'?'ПОБЕДА!':'ИГРА ОКОНЧЕНА',49);
      centered('СЧЁТ ' + game.score,63);
    }
    screenFooter(game.state==='running' ? 'СЧЁТ '+String(game.score).padStart(3,'0') : game.state==='paused' ? 'ПРОДОЛЖИТЬ' : 'ЕЩЁ РАЗ');
  }
  $('#snake-start').addEventListener('click', toggleGame);

  const draft = storage.get('draft', {});
  $('#sms-recipient').value = typeof draft?.recipient === 'string' ? draft.recipient.slice(0,30) : 'Мама';
  $('#sms-text').value = typeof draft?.text === 'string' ? draft.text.slice(0,160) : '';
  const savedMessages = storage.get('messages', []);
  let messages = Array.isArray(savedMessages) ? savedMessages.filter(m => m && typeof m.text==='string' && typeof m.recipient==='string' && Number.isFinite(m.time)).slice(-30) : [];
  function smsLines() {
    const text = $('#sms-text').value || 'НАПИШИ МНЕ :)';
    const result = [];
    text.split('\n').forEach(paragraph => {
      const chars = [...paragraph];
      if (!chars.length) result.push('');
      while (chars.length) result.push(chars.splice(0,25).join(''));
    });
    return result;
  }
  function updateSMS(fromKey = false) {
    const text = $('#sms-text').value;
    $('#sms-count').textContent = `${text.length} / 160`;
    $('#sms-send').disabled = !text.trim() || !$('#sms-recipient').value.trim();
    $('#outbox-count').textContent = String(messages.length);
    storage.set('draft', {text,recipient:$('#sms-recipient').value});
    if (!fromKey) lastTap.key = '';
    smsScroll = Math.max(0, smsLines().length-5);
    smsNoticeUntil=0;
    if (mode==='sms') { render(); screenLabel(`SMS для ${$('#sms-recipient').value}. ${text || 'Пустое сообщение'}`); }
  }
  function drawSMS() {
    screenBase('СООБЩЕНИЕ');
    if (performance.now() < smsNoticeUntil) {
      ctx.strokeStyle=INK;ctx.strokeRect(65.5,33.5,36,23);line(66,34,2,2);
      for(let i=0;i<18;i++) {line(66+i,35+Math.floor(i*.55),1);line(100-i,35+Math.floor(i*.55),1);}
      centered(smsNotice,67);centered('В ИСХОДЯЩИХ',80);screenFooter('ГОТОВО');return;
    }
    pixelText('КОМУ: '+$('#sms-recipient').value.slice(0,20),6,23);
    line(5,34,158);
    const lines=smsLines();
    lines.slice(smsScroll,smsScroll+5).forEach((text,i)=>pixelText(text,6,40+i*10));
    if (lines.length > 5) pixelText(smsScroll > 0 ? '+' : '-',158,84);
    screenFooter(uppercase?'АБВ / ОТПРАВИТЬ':'абв / ОТПРАВИТЬ');
  }
  function sendSMS() {
    const text = $('#sms-text').value.trim(); const recipient = $('#sms-recipient').value.trim();
    if (!text || !recipient) { $('#sms-status').textContent='Укажи получателя и напиши пару слов.'; return; }
    messages.push({text,recipient,time:Date.now()}); messages=messages.slice(-30);
    const persisted=storage.set('messages',messages);
    $('#sms-text').value=''; updateSMS();
    $('#sms-status').textContent=persisted?'SMS сохранено в исходящих. Привет из 2000-го!':'SMS в исходящих до закрытия страницы: хранилище недоступно.';
    smsNotice=persisted?'СОХРАНЕНО!':'В ПАМЯТИ!'; smsNoticeUntil=performance.now()+2400;
    clearTimeout(smsNoticeTimer);smsNoticeTimer=setTimeout(render,2450);
    tone(784,.14,.3);render();screenLabel('SMS сохранено локально в исходящих.');
  }
  const alphabet = {'1':'. ,!?1','2':'абвг2','3':'дежзё3','4':'ийкл4','5':'мноп5','6':'рсту6','7':'фхцч7','8':'шщъы8','9':'ьэюя9','0':' 0','*':'+-():*'};
  function typeKey(key) {
    if (key==='#') {uppercase=!uppercase;lastTap.key='';render();return;}
    const choices=alphabet[key];if(!choices)return;
    const input=$('#sms-text');const now=performance.now();
    const repeat=lastTap.key===key && now-lastTap.time<900 && lastTap.position>=0 && input.selectionStart===lastTap.position+1 && input.selectionEnd===input.selectionStart;
    const start=repeat?lastTap.position:input.selectionStart;const end=repeat?start+1:input.selectionEnd;
    if(input.value.length-(end-start)>=160)return;
    const index=repeat?(lastTap.index+1)%choices.length:0;
    let char=choices[index];if(uppercase)char=char.toUpperCase();
    input.value=input.value.slice(0,start)+char+input.value.slice(end);input.setSelectionRange(start+1,start+1);
    lastTap={key,time:now,index,position:start};updateSMS(true);
  }
  function deleteSMSCharacter() {
    const input=$('#sms-text');const start=input.selectionStart;const end=input.selectionEnd;
    if(start===end && start===0)return;
    // Array.from keeps surrogate pairs intact when removing a pasted emoji.
    const prefix=input.value.slice(0,start);const remove=start===end?([...prefix].pop()?.length||0):0;
    input.value=input.value.slice(0,start-remove)+input.value.slice(end);input.setSelectionRange(start-remove,start-remove);updateSMS();
  }
  $('#sms-text').addEventListener('input',()=>{updateSMS();$('#sms-status').textContent='Только здесь. Всё остаётся в браузере.';});
  $('#sms-recipient').addEventListener('input',()=>updateSMS());
  $('#sms-text').addEventListener('click',()=>{lastTap.key='';});
  $('#sms-send').addEventListener('click',sendSMS);
  $('#sms-outbox').addEventListener('click',()=>{
    const list=$('#outbox-list');list.replaceChildren();
    if(!messages.length){const empty=document.createElement('p');empty.className='outbox-empty';empty.textContent='Пока пусто. Самое время написать кому-нибудь тёплые слова.';list.append(empty);}
    [...messages].reverse().forEach(message=>{
      const item=document.createElement('article');item.className='outbox-item';
      const name=document.createElement('strong');name.textContent=message.recipient;
      const date=document.createElement('time');date.dateTime=new Date(message.time).toISOString();date.textContent=new Date(message.time).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});
      const body=document.createElement('p');body.textContent=message.text;item.append(name,date,body);list.append(item);
    });
    openDialog($('#outbox-dialog'));
  });

  // Nokia Tune: the familiar phrase from Tárrega's public-domain Gran Vals.
  const melody=[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
  const ring={playing:false,index:0,current:-1,started:0,duration:0,timer:null,frame:null,tempo:1};
  function ringUI() {
    $('#ringtone-play-label').textContent=ring.playing?'На паузу':ring.index?'Продолжить':'Слушать рингтон';
    $('#ringtone-play-icon').textContent=ring.playing?'Ⅱ':'▷';
    if(mode==='ringtone')screenLabel(`Nokia Tune. ${ring.playing?'Воспроизведение':'Пауза'}. Темп ${ring.tempo}.`);
  }
  function stopRing(reset=false) {
    ring.playing=false;clearTimeout(ring.timer);cancelAnimationFrame(ring.frame);
    if(ringVoice){try{ringVoice.stop();}catch{}ringVoice=null;}
    if(reset){ring.index=0;ring.current=-1;}ringUI();render();
  }
  function nextNote() {
    if(!ring.playing)return;
    if(ring.index>=melody.length){
      if(!$('#ringtone-loop').checked){stopRing(true);return;}
      ring.current=-1;ring.index=0;ring.started=performance.now();ring.duration=500/ring.tempo;ring.timer=setTimeout(nextNote,ring.duration);return;
    }
    const [midi,beats]=melody[ring.index];ring.current=ring.index;ring.index++;
    ring.duration=beats*180/ring.tempo;ring.started=performance.now();
    ringVoice=tone(440*Math.pow(2,(midi-69)/12),ring.duration*.87/1000,.24,true);
    ring.timer=setTimeout(nextNote,ring.duration);
  }
  function animateRing(){if(!ring.playing||mode!=='ringtone')return;render();ring.frame=requestAnimationFrame(animateRing);}
  function toggleRing() {
    if(ring.playing){stopRing();return;}
    setSound(true);if(!sound){$('#ringtone-play-label').textContent='Звук недоступен';return;}
    ring.playing=true;nextNote();ringUI();animateRing();
  }
  function drawRing() {
    screenBase('МЕЛОДИИ');centered('NOKIA TUNE',24);
    const active=ring.playing&&ring.current>=0;
    const progress=active?Math.min(1,(performance.now()-ring.started)/ring.duration):0;
    const pulse=active?Math.sin(progress*Math.PI)*.65+.35:0;
    for(let i=0;i<19;i++){
      const seed=Math.abs(Math.sin(i*1.7+(ring.current+1)*.86));
      const height=active?Math.round((8+seed*32)*pulse):3+Math.round(Math.abs(Math.sin(i*.65))*7);
      for(let j=0;j<height;j+=3)line(10+i*8,83-j,5,2);
    }
    line(8,88,152);
    if(ring.current>=0)line(8,88,Math.round((ring.current+progress+1)/melody.length*152),2);
    screenFooter(ring.playing?'ПАУЗА':'СЛУШАТЬ');
  }
  $('#ringtone-play').addEventListener('click',toggleRing);
  $('#tempo').addEventListener('input',()=>{ring.tempo=Number($('#tempo').value);$('#tempo-value').textContent=ring.tempo.toFixed(1)+'×';ringUI();});

  function render(){if(mode==='snake')drawSnake();else if(mode==='sms')drawSMS();else drawRing();}
  function switchMode(next) {
    if(!['snake','sms','ringtone'].includes(next)||mode===next)return;
    if(game.state==='running'){game.state='paused';clearTimeout(game.timer);updateGameUI();}
    if(ring.playing)stopRing();
    mode=next;
    $$('.mode-tab').forEach(tab=>{const active=tab.dataset.mode===mode;tab.classList.toggle('active',active);tab.setAttribute('aria-pressed',String(active));});
    $$('.mode-panel').forEach(panel=>{panel.hidden=panel.id!=='panel-'+mode;});
    if(mode==='snake')updateGameUI();else if(mode==='sms')updateSMS();else ringUI();
    render();
  }
  $$('.mode-tab').forEach(tab=>tab.addEventListener('click',()=>switchMode(tab.dataset.mode)));
  function select(){keyBeep();if(mode==='snake')toggleGame();else if(mode==='sms')sendSMS();else toggleRing();}
  function clear(){keyBeep();if(mode==='snake')resetGame();else if(mode==='sms')deleteSMSCharacter();else stopRing(true);}
  function upDown(amount){
    keyBeep();if(mode==='snake')direction(0,amount);
    else if(mode==='sms'){smsScroll=Math.max(0,Math.min(Math.max(0,smsLines().length-5),smsScroll+amount));render();}
    else{ring.tempo=Math.max(.7,Math.min(1.4,Math.round((ring.tempo-amount*.1)*10)/10));$('#tempo').value=ring.tempo;$('#tempo-value').textContent=ring.tempo.toFixed(1)+'×';ringUI();}
  }
  function handlePhoneKey(key){
    keyBeep();
    if(mode==='sms'){typeKey(key);return;}
    if(mode==='ringtone'){if(key==='5')toggleRing();else if(key==='2')upDown(-1);else if(key==='8')upDown(1);return;}
    const directions={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]};
    if(directions[key])direction(...directions[key]);else if(key==='5')toggleGame();else if(key==='0')resetGame();
  }
  $('#phone-select').addEventListener('click',select);$('#phone-clear').addEventListener('click',clear);
  $('#phone-up').addEventListener('click',()=>upDown(-1));$('#phone-down').addEventListener('click',()=>upDown(1));
  $$('.number-key').forEach(button=>button.addEventListener('click',()=>handlePhoneKey(button.dataset.key)));
  document.addEventListener('keydown',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||document.querySelector('dialog[open]'))return;
    if(event.target instanceof HTMLElement && (event.target.matches('input,textarea,select')||event.target.isContentEditable))return;
    const key=event.key;
    if(mode==='snake'){
      const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
      if(directions[key]){event.preventDefault();direction(...directions[key]);return;}
      if(key===' ' && !event.target.closest('button,a')){event.preventDefault();if(!event.repeat)toggleGame();return;}
      if(key==='Escape'&&game.state==='running'){toggleGame();return;}
    }
    if(key==='c'||key==='C'||key==='Backspace'){event.preventDefault();clear();return;}
    if(/^[0-9*#]$/.test(key)){
      event.preventDefault();const button=$$('.number-key').find(b=>b.dataset.key===key);
      if(button){button.classList.add('pressed');setTimeout(()=>button.classList.remove('pressed'),130);}handlePhoneKey(key);
    }
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(game.state==='running'){game.state='paused';clearTimeout(game.timer);updateGameUI();}if(ring.playing)stopRing();render();}
  });
  function openDialog(dialog){
    if(game.state==='running'){game.state='paused';clearTimeout(game.timer);updateGameUI();render();}
    if(ring.playing)stopRing();dialog.showModal();
  }
  $('#about-open').addEventListener('click',()=>openDialog($('#about-dialog')));
  $$('[data-close]').forEach(button=>button.addEventListener('click',()=>button.closest('dialog').close()));
  $$('dialog').forEach(dialog=>dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}}));
  $('.brand').addEventListener('click',event=>{event.preventDefault();switchMode('snake');window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});});
  updateSMS();resetGame();
})();
