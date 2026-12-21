(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const canvas = $('#lcd');
  const ctx = canvas.getContext('2d');
  const INK = '#2c3d26';
  const LCD = '#a8b879';
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const storage = {
    get(key, fallback) { try { return JSON.parse(localStorage.getItem('3310-' + key)) ?? fallback; } catch { return fallback; } },
    set(key, value) { try { localStorage.setItem('3310-' + key, JSON.stringify(value)); } catch { /* The phone also works without storage. */ } }
  };
  // Original 5 × 7 bitmap alphabet: every lit pixel is drawn on the LCD.
  const font = {
    'A':[14,17,17,31,17,17,17],'B':[30,17,17,30,17,17,30],'C':[14,17,16,16,16,17,14],
    'D':[30,17,17,17,17,17,30],'E':[31,16,16,30,16,16,31],'F':[31,16,16,30,16,16,16],
    'G':[14,17,16,23,17,17,15],'H':[17,17,17,31,17,17,17],'I':[14,4,4,4,4,4,14],
    'J':[7,2,2,2,18,18,12],'K':[17,18,20,24,20,18,17],'L':[16,16,16,16,16,16,31],
    'M':[17,27,21,21,17,17,17],'N':[17,25,25,21,19,19,17],'O':[14,17,17,17,17,17,14],
    'P':[30,17,17,30,16,16,16],'Q':[14,17,17,17,21,18,13],'R':[30,17,17,30,20,18,17],
    'S':[15,16,16,14,1,1,30],'T':[31,4,4,4,4,4,4],'U':[17,17,17,17,17,17,14],
    'V':[17,17,17,17,17,10,4],'W':[17,17,17,21,21,21,10],'X':[17,17,10,4,10,17,17],
    'Y':[17,17,10,4,4,4,4],'Z':[31,1,2,4,8,16,31],
    '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],
    '3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],
    '6':[14,16,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],
    '9':[14,17,17,15,1,1,14],' ':[0,0,0,0,0,0,0],'.':[0,0,0,0,0,12,12],
    ',':[0,0,0,0,0,4,8],':':[0,12,12,0,12,12,0],';':[0,12,12,0,4,4,8],
    '-':[0,0,0,31,0,0,0],'!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],
    '/':[1,1,2,4,8,16,16],'+':[0,4,4,31,4,4,0],'(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],
    '#':[10,31,10,10,31,10,0],'*':[0,21,14,31,14,21,0],'=':[0,0,31,0,31,0,0],
    '"':[10,10,0,0,0,0,0],"'":[4,4,0,0,0,0,0],'_':[0,0,0,0,0,0,31],
    '@':[14,17,23,21,23,16,14],'♥':[0,10,31,31,14,4,0],
    'Б':[31,16,16,30,17,17,30],'Г':[31,16,16,16,16,16,16],'Д':[7,9,9,9,9,31,17],
    'Ж':[21,21,14,4,14,21,21],'З':[30,1,1,14,1,1,30],'И':[17,17,19,21,25,17,17],
    'Й':[10,4,17,19,21,25,17],'Л':[7,9,9,9,9,9,17],'П':[31,17,17,17,17,17,17],
    'У':[17,17,17,15,1,17,14],'Ф':[4,14,21,21,21,14,4],'Ц':[18,18,18,18,18,31,1],
    'Ч':[17,17,17,15,1,1,1],'Ш':[21,21,21,21,21,21,31],'Щ':[21,21,21,21,21,31,1],
    'Ъ':[24,8,8,14,9,9,14],'Ы':[17,17,17,29,21,21,29],'Ь':[16,16,16,30,17,17,30],
    'Э':[14,17,1,7,1,17,14],'Ю':[18,21,21,29,21,21,18],'Я':[15,17,17,15,5,9,17],
    'Ё':[10,0,31,16,30,16,31]
  };
  Object.entries({'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X'}).forEach(([ru,en]) => { font[ru] = font[en]; });
  function pixelText(text, x, y, scale = 1, color = INK) {
    ctx.fillStyle = color;
    for (const char of String(text).toUpperCase()) {
      const rows = font[char] || font['?'];
      rows.forEach((row, yy) => { for (let xx = 0; xx < 5; xx++) if (row & (1 << (4 - xx))) ctx.fillRect(x + xx * scale, y + yy * scale, scale, scale); });
      x += 6 * scale;
    }
  }
  function centered(text, y, scale = 1) { pixelText(text, Math.round((168 - (text.length * 6 - 1) * scale) / 2), y, scale); }
  function rect(x,y,w,h,color=INK) { ctx.fillStyle=color;ctx.fillRect(x,y,w,h); }
  function outline(x,y,w,h) { rect(x,y,w,1);rect(x,y+h-1,w,1);rect(x,y,1,h);rect(x+w-1,y,1,h); }
  let mode = 'snake';
  let muted = true;
  let toastTimer;
  function toast(message) { $('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),2800); }
  const savedBest = Number(storage.get('best', 0));
  const game = {state:'idle',score:0,best:Number.isFinite(savedBest) ? Math.max(0,savedBest) : 0,speed:'normal',snake:[],direction:{x:1,y:0},queue:[],food:{x:19,y:4},lastTick:0,won:false};
  const speeds = {slow:230,normal:150,fast:90};
  const cols=26, rows=10;
  function resetGame() {
    game.state='idle';game.score=0;game.won=false;
    game.snake=[{x:10,y:4},{x:9,y:4},{x:8,y:4},{x:7,y:4},{x:6,y:4}];
    game.direction={x:1,y:0};game.queue=[];game.food={x:19,y:4};updateGameUI();draw();
  }
  function updateGameUI() {
    $('#score').textContent=String(game.score).padStart(3,'0');$('#best').textContent=String(game.best).padStart(3,'0');
    const labels={idle:'Начать игру',running:'Пауза',paused:'Продолжить',over:'Ещё одну партию'};
    $('#game-start span').textContent=labels[game.state];
    const states={idle:'Готовы вспомнить?',running:'Играем!',paused:'Можно выдохнуть',over:game.won?'Поле пройдено!':'Попробуем ещё?'};
    $('#game-status').textContent=states[game.state];
    $('#game-start use').setAttribute('href',game.state==='running'?'#i-snake':'#i-play');
    if(mode==='snake') {
      $('#phone-select').setAttribute('aria-label',labels[game.state]);
      canvas.setAttribute('aria-label',`Змейка. ${states[game.state]} Счёт: ${game.score}. Рекорд: ${game.best}.`);
    }
  }
  function gameAction() {
    if(game.state==='running') game.state='paused';
    else { if(game.state==='over'||game.state==='idle') resetGame();game.state='running';game.lastTick=performance.now(); }
    updateGameUI();draw();
  }
  function turn(x,y) {
    if(game.state!=='running') return;
    const last=game.queue.at(-1)||game.direction;
    if((x===-last.x&&y===-last.y)||(x===last.x&&y===last.y)||game.queue.length>=2) return;
    game.queue.push({x,y});
  }
  function spawnFood() {
    const free=[];
    for(let y=0;y<rows;y++) for(let x=0;x<cols;x++) if(!game.snake.some(p=>p.x===x&&p.y===y)) free.push({x,y});
    if(!free.length) {game.won=true;endGame();return;}
    game.food=free[Math.floor(Math.random()*free.length)];
  }
  function endGame() {game.state='over';updateGameUI();beep(170,.2);draw();}
  function tickGame() {
    if(game.queue.length) game.direction=game.queue.shift();
    const head={x:game.snake[0].x+game.direction.x,y:game.snake[0].y+game.direction.y};
    const eating=head.x===game.food.x&&head.y===game.food.y;
    const body=eating?game.snake:game.snake.slice(0,-1);
    if(head.x<0||head.x>=cols||head.y<0||head.y>=rows||body.some(p=>p.x===head.x&&p.y===head.y)) {endGame();return;}
    game.snake.unshift(head);
    if(eating) {
      game.score+=10;
      if(game.score>game.best){game.best=game.score;storage.set('best',game.best);}
      beep(920,.07);spawnFood();updateGameUI();
    } else game.snake.pop();
  }
  // Audio is synthesized locally. No samples, downloads or audio files.
  let audioContext, master;
  const voices=new Set();
  function ensureAudio() {
    const AudioCtor=window.AudioContext||window.webkitAudioContext;
    if(!AudioCtor) return null;
    try {
      if(!audioContext) {audioContext=new AudioCtor();master=audioContext.createGain();master.gain.value=muted?0:.65;master.connect(audioContext.destination);}
      if(audioContext.state==='suspended') audioContext.resume().catch(()=>{});
      return audioContext;
    } catch {return null;}
  }
  function setMuted(value) {
    muted=value;
    if(master) master.gain.setTargetAtTime(muted?0:.65,audioContext.currentTime,.015);
    $('#sound-toggle').setAttribute('aria-pressed',String(muted));
    $('#sound-toggle').setAttribute('title',muted?'Включить звук':'Выключить звук');
    $('#sound-toggle span').textContent=muted?'Звук выключен':'Звук включён';
    $('#sound-toggle use').setAttribute('href',muted?'#i-mute':'#i-volume');
    updateAudioStatus();
  }
  function tone(frequency, start, duration, volume=.055, track=false) {
    if(!audioContext) return;
    const oscillator=audioContext.createOscillator(), gain=audioContext.createGain();
    oscillator.type='square';oscillator.frequency.value=frequency;
    gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(volume,start+.007);
    gain.gain.setValueAtTime(volume,start+Math.max(.008,duration-.03));gain.gain.linearRampToValueAtTime(0,start+duration);
    oscillator.connect(gain);gain.connect(master);oscillator.start(start);oscillator.stop(start+duration+.01);
    if(track) voices.add(oscillator);
    oscillator.onended=()=>{voices.delete(oscillator);oscillator.disconnect();gain.disconnect();};
  }
  function beep(frequency=660,duration=.055) {if(muted)return;const ac=ensureAudio();if(ac)tone(frequency,ac.currentTime,duration,.018);}
  const tracks=[
    {name:'Nokia Tune',kind:'THE ORIGINAL',unit:.25,notes:[['E5',1],['D5',1],['F#4',2],['G#4',2],['C#5',1],['B4',1],['D4',2],['E4',2],['B4',1],['A4',1],['C#4',2],['E4',2],['A4',4]]},
    {name:'Nostalgia',kind:'A LITTLE MEMORY',unit:.22,notes:[['E5',1],['G5',1],['E5',1],['C5',1],['D5',2],['G4',2],['C5',1],['E5',1],['D5',1],['B4',1],['C5',3],['G4',1],['A4',1],['C5',1],['E5',2],['D5',2],['C5',4]]},
    {name:'Cosmic',kind:'FROM OUTER SPACE',unit:.19,notes:[['A4',1],['E5',1],['A5',1],['E5',1],['G5',2],['E5',2],['D5',1],['A4',1],['D5',1],['F5',1],['E5',2],['C5',2],['A4',1],['C5',1],['E5',1],['A5',1],['G5',2],['E5',2],['A4',4]]}
  ];
  function frequency(note) {const match=/^([A-G])(#?)(\d)$/.exec(note);const semitones={C:-9,D:-7,E:-5,F:-4,G:-2,A:0,B:2};return 440*Math.pow(2,(semitones[match[1]]+(match[2]?1:0)+(Number(match[3])-4)*12)/12);}
  let trackIndex=0,playing=false,playStarted=0,playElapsed=0;
  const bars=Array.from({length:28},(_,i)=>{const bar=document.createElement('span');$('#equalizer').append(bar);return bar;});
  const duration=()=>tracks[trackIndex].notes.reduce((sum,n)=>sum+n[1]*tracks[trackIndex].unit,0)+.2;
  const timeLabel=(seconds)=>'0:'+String(Math.floor(seconds)).padStart(2,'0');
  function updateAudioStatus() {$('#audio-status').textContent=playing?(muted?'БЕЗ ЗВУКА':'СЕЙЧАС ИГРАЕТ'):'ГОТОВ К ИГРЕ';}
  function stopRingtone() {
    playing=false;voices.forEach(voice=>{try{voice.stop();}catch{}});voices.clear();
    $('#visualizer').classList.remove('playing');$('#ringtone-play span').textContent='Послушать рингтон';
    $('#ringtone-play use').setAttribute('href','#i-play');updateAudioStatus();
    if(mode==='ringtone') $('#phone-select').setAttribute('aria-label','Послушать рингтон');
  }
  function playRingtone(unmute = true) {
    if(playing){stopRingtone();draw();return;}
    if(unmute) setMuted(false);
    const ac=ensureAudio();
    if(!ac){toast('Этот браузер не поддерживает синтез звука. Визуализатор работает.');}
    playElapsed=0;playStarted=performance.now();playing=true;
    let offset=0;
    const track=tracks[trackIndex];
    for(const [note,beats] of track.notes) {const length=beats*track.unit;if(ac)tone(frequency(note),ac.currentTime+.04+offset,length*.88,.055,true);offset+=length;}
    $('#visualizer').classList.add('playing');$('#ringtone-play span').textContent='Остановить рингтон';$('#ringtone-play use').setAttribute('href','#i-music');
    $('#phone-select').setAttribute('aria-label','Остановить рингтон');updateAudioStatus();draw();
  }
  function selectTrack(index) {
    const wasPlaying=playing;stopRingtone();trackIndex=(index+tracks.length)%tracks.length;playElapsed=0;
    $$('[data-track]').forEach(button=>{const selected=Number(button.dataset.track)===trackIndex;button.classList.toggle('selected',selected);button.setAttribute('aria-pressed',String(selected));});
    $('#track-name').textContent=tracks[trackIndex].name;$('#track-kind').textContent=`0${trackIndex+1} / ${tracks[trackIndex].kind}`;
    if(wasPlaying)playRingtone(false);updateVisualizer(performance.now());draw();
  }
  function currentNote() {let end=0;const track=tracks[trackIndex];for(let i=0;i<track.notes.length;i++){end+=track.notes[i][1]*track.unit;if(playElapsed<end)return i;}return track.notes.length-1;}
  function barHeight(i,now) {
    if(!playing) return 5+Math.round((Math.sin(i*1.1)+1)*5+Math.sin(i*.22)**2*15);
    const t=reducedMotion?currentNote()*.3:now/170;
    return 7+Math.round(Math.abs(Math.sin(i*.61+t)*Math.cos(i*.19-t*.57))*43);
  }
  function updateVisualizer(now) {
    bars.forEach((bar,i)=>{bar.style.height=barHeight(i,now)+'px';bar.style.opacity=playing?'1':'.5';});
    $('#track-progress').style.width=Math.min(100,playElapsed/duration()*100)+'%';
    $('#track-time').textContent=timeLabel(playElapsed)+' / '+timeLabel(Math.ceil(duration()));
  }
  let smsLanguage='ru',uppercase=false,lastTap=null,smsSent=false,smsSending=false,smsScroll=0;
  const textArea=$('#sms-text'), recipient=$('#recipient');
  const draft=storage.get('draft',{});
  if(draft && typeof draft.text==='string')textArea.value=draft.text.slice(0,160);
  if(draft && typeof draft.recipient==='string')recipient.value=draft.recipient.slice(0,24);
  const keyLetters={ru:{1:'.,!?1',2:'абвг2',3:'дежзё3',4:'ийкл4',5:'мноп5',6:'рсту6',7:'фхцч7',8:'шщъы8',9:'ьэюя9'},en:{1:'.,!?1',2:'abc2',3:'def3',4:'ghi4',5:'jkl5',6:'mno6',7:'pqrs7',8:'tuv8',9:'wxyz9'}};
  function wrapMessage(value) {const lines=[];for(const paragraph of value.split('\n')){if(!paragraph){lines.push('');continue;}for(let i=0;i<paragraph.length;i+=25)lines.push(paragraph.slice(i,i+25));}return lines;}
  function updateSMS(autoScroll=true) {
    $('#sms-count').textContent=textArea.value.length;
    storage.set('draft',{text:textArea.value,recipient:recipient.value});
    if(autoScroll)smsScroll=Math.max(0,wrapMessage(textArea.value).length-5);
    if(mode==='sms')canvas.setAttribute('aria-label',smsSent?'SMS отправлено локально.':`Новое SMS. ${textArea.value.length} из 160 символов. ${textArea.value}`);
    draw();
  }
  function editSMS() {smsSent=false;$('#sms-status').textContent='Можно печатать и кнопками телефона';updateSMS();}
  function smsKey(key) {
    if(smsSending)return;
    smsSent=false;
    if(key==='#'){uppercase=!uppercase;lastTap=null;toast(uppercase?'Заглавные буквы':'Строчные буквы');draw();return;}
    const letters=key==='0'?' ':key==='*'?'. ,?!:)' : keyLetters[smsLanguage][key];
    if(!letters)return;
    const now=performance.now();
    const same=lastTap&&lastTap.key===key&&now-lastTap.time<850&&textArea.selectionStart===lastTap.start+1&&key!=='0';
    let start=textArea.selectionStart, end=textArea.selectionEnd,index=0;
    if(same){start=lastTap.start;end=start+1;index=(lastTap.index+1)%letters.length;}
    if(textArea.value.length-(end-start)>=160){toast('Все 160 знаков заняты');return;}
    const char=uppercase?letters[index].toUpperCase():letters[index];
    textArea.setRangeText(char,start,end,'end');lastTap={key,time:now,index,start};editSMS();
  }
  function deleteSMS() {
    if(smsSending)return;
    let start=textArea.selectionStart,end=textArea.selectionEnd;
    if(start===end)start=Math.max(0,start-1);
    textArea.setRangeText('',start,end,'end');lastTap=null;editSMS();
  }
  async function sendSMS(event) {
    if(event)event.preventDefault();
    if(smsSending)return;
    const digits=recipient.value.replace(/\D/g,'');
    recipient.setCustomValidity(digits.length<5||digits.length>15?'Введите номер: от 5 до 15 цифр.':'');
    textArea.setCustomValidity(textArea.value.trim()?'':'Напишите несколько слов.');
    if(!$('#sms-form').reportValidity())return;
    smsSending=true;lastTap=null;$('#sms-send').disabled=true;$('#sms-send span').textContent='Отправляем в прошлое…';$('#sms-status').textContent='Устанавливаем связь с 2000-м…';
    textArea.readOnly=true;recipient.readOnly=true;draw();
    await new Promise(resolve=>setTimeout(resolve,700));
    storage.set('last-sms',{recipient:recipient.value,text:textArea.value,date:new Date().toISOString()});
    smsSending=false;smsSent=true;textArea.readOnly=false;recipient.readOnly=false;$('#sms-send').disabled=false;$('#sms-send span').textContent='Отправить ещё раз';
    $('#sms-status').textContent='Доставлено в воспоминания ✓';beep(880,.12);toast('SMS отправлено. Ваш 2000-й передаёт привет.');updateSMS(false);
  }
  function drawStatus() {
    for(let i=0;i<4;i++)rect(5+i*3,11-i*2,2,2+i*2);
    pixelText('NOKIA',23,5);
    const now=new Date();pixelText(String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0'),93,5);
    outline(140,5,21,8);rect(161,7,2,4);for(let i=0;i<4;i++)rect(142+i*4,7,3,4);
    rect(5,16,158,1);
  }
  const attractSnake=[{x:17,y:3},{x:16,y:3},{x:15,y:3},{x:14,y:3},{x:13,y:3},{x:12,y:3},{x:12,y:4},{x:12,y:5},{x:12,y:6},{x:11,y:6},{x:10,y:6},{x:9,y:6},{x:8,y:6},{x:7,y:6},{x:6,y:6},{x:6,y:5},{x:6,y:4},{x:6,y:3},{x:6,y:2},{x:5,y:2},{x:4,y:2},{x:3,y:2}];
  function drawSnake() {
    pixelText('SNAKE II',6,21);pixelText(String(game.score).padStart(3,'0'),143,21);
    outline(4,30,160,63);
    const body=game.state==='idle'?attractSnake:game.snake;
    body.forEach((p,i)=>{const x=6+p.x*6,y=32+p.y*6;rect(x,y,5,5);if(i===0){rect(x+3,y+1,1,1,LCD);rect(x+3,y+3,1,1,LCD);}});
    if(!game.won){const food=game.state==='idle'?{x:21,y:3}:game.food;const x=6+food.x*6,y=32+food.y*6;rect(x+1,y+1,3,4);rect(x,y+2,5,2);rect(x+3,y,1,1);}
    if(game.state==='paused'||game.state==='over') {
      rect(20,46,129,32,LCD);outline(22,48,125,28);
      centered(game.state==='paused'?'ПАУЗА':game.won?'ПОБЕДА!':'ИГРА ОКОНЧЕНА',52);
      centered(game.state==='paused'?'ВЫДОХНИТЕ :)':'СЧЁТ: '+game.score,64);
    }
    const labels={idle:'ИГРАТЬ',running:'ПАУЗА',paused:'ПРОДОЛЖИТЬ',over:'ЕЩЁ РАЗ'};
    centered(labels[game.state],101);
  }
  function drawSMS() {
    pixelText('SMS',6,22);pixelText(String(textArea.value.length)+'/160',119,22);
    if(smsSent||smsSending){
      outline(64,43,40,25);
      for(let i=0;i<19;i++){rect(65+i,44+Math.floor(i*.55),1,1);rect(102-i,44+Math.floor(i*.55),1,1);}
      centered(smsSending?'ОТПРАВКА...':'ОТПРАВЛЕНО!',77);
    }else{
      const lines=wrapMessage(textArea.value||'Напиши мне :)');
      lines.slice(smsScroll,smsScroll+5).forEach((line,i)=>pixelText(line,8,36+i*11));
      if(smsScroll>0)pixelText('+',157,35);
    }
    rect(5,96,158,1);pixelText(smsLanguage==='ru'?(uppercase?'АБВ':'абв'):'ABC',6,101);centered(smsSent?'ГОТОВО':'ОТПРАВИТЬ',101);
  }
  function drawRingtone(now) {
    centered(tracks[trackIndex].name,23);
    const i=currentNote();
    if(playing)centered(tracks[trackIndex].notes[i][0],37);else centered('МОНОФОНИЯ',37);
    for(let b=0;b<22;b++){const h=Math.round(barHeight(b,now)*.7);rect(8+b*7,84-h,5,h);}
    rect(8,89,151,1);rect(8,88,Math.round(151*Math.min(1,playElapsed/duration())),3);
    centered(playing?'СТОП':'СЛУШАТЬ',101);
  }
  function draw(now=performance.now()) {ctx.clearRect(0,0,168,112);drawStatus();if(mode==='snake')drawSnake();else if(mode==='sms')drawSMS();else drawRingtone(now);}
  function setMode(next) {
    if(next===mode)return;
    if(game.state==='running'){game.state='paused';updateGameUI();}
    if(playing)stopRingtone();
    mode=next;lastTap=null;
    $$('.app-tab').forEach(tab=>{const active=tab.dataset.mode===mode;tab.classList.toggle('active',active);tab.setAttribute('aria-selected',String(active));tab.tabIndex=active?0:-1;});
    $$('.app-panel').forEach(panel=>panel.hidden=panel.id!=='panel-'+mode);
    $('#phone-select').setAttribute('aria-label',mode==='sms'?'Отправить SMS':mode==='ringtone'?'Послушать рингтон':'Начать игру');
    if(mode==='snake')updateGameUI();else if(mode==='sms')updateSMS(false);else canvas.setAttribute('aria-label','Рингтоны. Выбран '+tracks[trackIndex].name);
    draw();
  }
  function phoneAction() {beep();if(mode==='snake')gameAction();else if(mode==='sms')sendSMS();else playRingtone();}
  function phoneCancel() {beep(440);if(mode==='snake')resetGame();else if(mode==='sms')deleteSMS();else{stopRingtone();playElapsed=0;updateVisualizer(performance.now());draw();}}
  function phoneDirection(up) {beep();if(mode==='snake')turn(0,up?-1:1);else if(mode==='ringtone')selectTrack(trackIndex+(up?-1:1));else{smsScroll=Math.max(0,Math.min(Math.max(0,wrapMessage(textArea.value).length-5),smsScroll+(up?-1:1)));draw();}}
  function pressKey(key) {
    const button=$(`[data-key="${key}"]`);if(button){button.classList.add('pressed');setTimeout(()=>button.classList.remove('pressed'),130);}
    beep(440+(parseInt(key,10)||0)*45);
    if(mode==='sms'){smsKey(key);return;}
    if(key==='#'){setMode(mode==='snake'?'ringtone':'snake');return;}
    if(mode==='snake'){
      const directions={2:[0,-1],4:[-1,0],6:[1,0],8:[0,1]};
      if(directions[key])turn(...directions[key]);else if(key==='5')gameAction();else if(key==='0')resetGame();
    }else{if(key==='2'||key==='4')selectTrack(trackIndex-1);else if(key==='6'||key==='8')selectTrack(trackIndex+1);else if(key==='5')playRingtone();}
  }
  $$('.app-tab').forEach(tab=>{
    tab.addEventListener('click',()=>setMode(tab.dataset.mode));
    tab.addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();const tabs=$$('.app-tab'),current=tabs.indexOf(tab);
      const index=event.key==='Home'?0:event.key==='End'?2:(current+(event.key==='ArrowRight'?1:-1)+tabs.length)%tabs.length;
      setMode(tabs[index].dataset.mode);tabs[index].focus();
    });
  });
  $$('[data-speed]').forEach(button=>button.addEventListener('click',()=>{
    game.speed=button.dataset.speed;
    $$('[data-speed]').forEach(other=>{const active=other===button;other.classList.toggle('selected',active);other.setAttribute('aria-pressed',String(active));});
  }));
  $('#game-start').addEventListener('click',()=>{beep();gameAction();});$('#game-reset').addEventListener('click',resetGame);
  $('#phone-select').addEventListener('click',phoneAction);$('#phone-c').addEventListener('click',phoneCancel);
  $('#phone-up').addEventListener('click',()=>phoneDirection(true));$('#phone-down').addEventListener('click',()=>phoneDirection(false));
  $$('[data-key]').forEach(button=>button.addEventListener('click',()=>pressKey(button.dataset.key)));
  $$('.phone button').forEach(button=>button.addEventListener('mousedown',event=>{if(mode==='sms')event.preventDefault();}));
  $('#sound-toggle').addEventListener('click',()=>{setMuted(!muted);if(!muted){ensureAudio();beep();}});
  $('#ringtone-play').addEventListener('click',playRingtone);
  $$('[data-track]').forEach(button=>button.addEventListener('click',()=>selectTrack(Number(button.dataset.track))));
  $('#sms-form').addEventListener('submit',sendSMS);
  textArea.addEventListener('input',()=>{lastTap=null;textArea.setCustomValidity('');editSMS();});
  textArea.addEventListener('click',()=>{lastTap=null;});
  recipient.addEventListener('input',()=>{recipient.setCustomValidity('');smsSent=false;updateSMS(false);});
  $('#language-toggle').addEventListener('click',()=>{smsLanguage=smsLanguage==='ru'?'en':'ru';lastTap=null;$('#language-toggle').textContent='Клавиши: '+(smsLanguage==='ru'?'АБВ':'ABC')+' ⇄';draw();});
  document.addEventListener('keydown',event=>{
    if(event.defaultPrevented||event.ctrlKey||event.metaKey||event.altKey||['INPUT','TEXTAREA'].includes(event.target.tagName)||event.isComposing)return;
    const directions={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
    if(mode==='snake'&&directions[event.key]){event.preventDefault();turn(...directions[event.key]);return;}
    if(event.key==='Escape'){if(game.state==='running'){game.state='paused';updateGameUI();}if(playing)stopRingtone();draw();return;}
    if(event.repeat)return;
    if(event.key===' '&&mode==='snake'&&event.target.tagName!=='BUTTON'){event.preventDefault();gameAction();}
    else if(event.key==='Enter'&&event.target.tagName!=='BUTTON'&&event.target.tagName!=='A'){event.preventDefault();phoneAction();}
    else if(/^[0-9*#]$/.test(event.key)){event.preventDefault();pressKey(event.key);}
  });
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden){if(game.state==='running'){game.state='paused';updateGameUI();}stopRingtone();draw();}
  });
  let lastRender=0;
  function frame(now) {
    if(mode==='snake'&&game.state==='running'&&now-game.lastTick>=speeds[game.speed]){tickGame();game.lastTick=now;draw(now);}
    if(playing){playElapsed=Math.min(duration(),(now-playStarted)/1000);if(playElapsed>=duration())stopRingtone();}
    if(now-lastRender>80){if(mode==='ringtone')updateVisualizer(now);draw(now);lastRender=now;}
    requestAnimationFrame(frame);
  }
  resetGame();updateSMS();selectTrack(0);setMuted(true);requestAnimationFrame(frame);
})();
