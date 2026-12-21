(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const canvas = $('#lcd'), ctx = canvas.getContext('2d');
  const ink = '#2d4027', paper = '#a9b77d';
  const modes = ['snake', 'sms', 'ringtone'];
  let mode = 'snake', menuIndex = 0, soundEnabled = true, volume = .35;
  let notification = '', notificationUntil = 0, toastTimer;
  function toast(text) { const el = $('#toast'); el.textContent = text; el.classList.add('visible'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 2800); }
  function readStore(key, fallback) { try { const value = localStorage.getItem(key); return value === null ? fallback : JSON.parse(value); } catch { return fallback; } }
  function writeStore(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
  const storedBest = Number(readStore('nokia3310.best', 0));
  let best = Number.isFinite(storedBest) && storedBest > 0 ? Math.floor(storedBest) : 0;
  const pad = n => String(n).padStart(3, '0');
  const game = { snake: [], direction: { x: 1, y: 0 }, food: { x: 13, y: 4 }, score: 0, phase: 'ready', speed: 155, lastStep: 0, turned: false };
  function seedSnake() { game.snake = [{x:8,y:6},{x:7,y:6},{x:6,y:6},{x:5,y:6},{x:4,y:6},{x:4,y:5},{x:4,y:4}]; game.direction = {x:1,y:0}; game.food = {x:13,y:4}; game.score = 0; game.turned = false; }
  seedSnake();
  function updateGameUI() {
    $('#best-score').textContent = pad(best);
    const running = game.phase === 'running', paused = game.phase === 'paused';
    $('#game-toggle .button-text').textContent = running ? 'Пауза' : paused ? 'Продолжить' : ['over','won'].includes(game.phase) ? 'Ещё одну игру' : 'Начать игру';
    $('#game-toggle use').setAttribute('href', running ? '#i-pause' : '#i-play');
  }
  let audio = null, master = null, analyser = null, audioData = null;
  async function ensureAudio() {
    if (!audio) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      audio = new Audio(); master = audio.createGain(); analyser = audio.createAnalyser();
      analyser.fftSize = 512; analyser.smoothingTimeConstant = .65;
      audioData = new Uint8Array(analyser.frequencyBinCount);
      master.gain.value = soundEnabled ? volume * .3 : 0;
      master.connect(analyser); analyser.connect(audio.destination);
    }
    if (audio.state === 'suspended') await audio.resume();
    return audio;
  }
  function tone(frequency, duration, when = audio.currentTime) {
    const oscillator = audio.createOscillator(), envelope = audio.createGain();
    oscillator.type = 'square'; oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(0, when); envelope.gain.linearRampToValueAtTime(.22, when + .008);
    envelope.gain.setValueAtTime(.22, when + Math.max(.009, duration - .025)); envelope.gain.linearRampToValueAtTime(0, when + duration);
    oscillator.connect(envelope); envelope.connect(master); oscillator.start(when); oscillator.stop(when + duration + .01);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    return oscillator;
  }
  function beep(frequency, duration = .05) { if (soundEnabled && audio && audio.state === 'running') tone(frequency, duration); }
  function startGame() {
    seedSnake(); game.phase = 'running'; game.lastStep = performance.now(); updateGameUI();
    if (soundEnabled) ensureAudio().then(() => beep(440)).catch(() => {});
  }
  function toggleGame() {
    if (game.phase === 'running') game.phase = 'paused';
    else if (game.phase === 'paused') { game.phase = 'running'; game.lastStep = performance.now(); }
    else startGame();
    updateGameUI();
  }
  function turn(x, y) {
    if (mode !== 'snake') return;
    if (game.phase === 'ready' || game.phase === 'over' || game.phase === 'won') startGame();
    if (game.phase === 'paused') { game.phase = 'running'; game.lastStep = performance.now(); updateGameUI(); }
    if (game.turned || (x === -game.direction.x && y === -game.direction.y)) return;
    game.direction = {x,y}; game.turned = true;
  }
  function stepSnake() {
    const head = {x:game.snake[0].x + game.direction.x, y:game.snake[0].y + game.direction.y};
    const eating = head.x === game.food.x && head.y === game.food.y;
    const body = eating ? game.snake : game.snake.slice(0, -1);
    if (head.x < 0 || head.x >= 18 || head.y < 0 || head.y >= 9 || body.some(p => p.x === head.x && p.y === head.y)) {
      game.phase = 'over'; beep(120, .22); updateGameUI(); return;
    }
    game.snake.unshift(head); game.turned = false;
    if (!eating) game.snake.pop();
    else {
      game.score += 10; beep(880, .075);
      if (game.score > best) { best = game.score; writeStore('nokia3310.best', best); }
      const free = [];
      for (let y = 0; y < 9; y++) for (let x = 0; x < 18; x++) if (!game.snake.some(p => p.x === x && p.y === y)) free.push({x,y});
      if (!free.length) game.phase = 'won'; else game.food = free[Math.floor(Math.random() * free.length)];
      updateGameUI();
    }
  }
  const noteFrequencies = [659.25,587.33,369.99,415.30,554.37,493.88,293.66,329.63,493.88,440,277.18,329.63,440];
  const noteNames = ['E5','D5','F#4','G#4','C#5','B4','D4','E4','B4','A4','C#4','E4','A4'];
  const noteLengths = [.18,.18,.36,.36,.18,.18,.36,.36,.18,.18,.36,.36,.72];
  const tuneDuration = noteLengths.reduce((a,b) => a+b, 0);
  const tune = { playing:false, starting:false, sources:[], start:0, elapsed:0, levels:Array(18).fill(0) };
  $('.mini-visualizer').innerHTML = '<span></span>'.repeat(13);
  const miniBars = $$('.mini-visualizer span');
  function updateTuneUI() {
    $('#ringtone-toggle .button-text').textContent = tune.starting ? 'Подключаем звук…' : tune.playing ? 'Остановить' : 'Слушать рингтон';
    $('#ringtone-toggle use').setAttribute('href', tune.playing ? '#i-stop' : '#i-play');
  }
  function stopTune(reset = true) {
    for (const source of tune.sources) { try { source.stop(); } catch {} }
    tune.sources = []; tune.playing = false;
    if (reset) tune.elapsed = 0;
    tune.levels.fill(0); updateTuneUI();
  }
  function scheduleTune() {
    tune.start = audio.currentTime; tune.elapsed = 0; tune.playing = true;
    let offset = 0;
    tune.sources = noteFrequencies.map((frequency, index) => { const source = tone(frequency, noteLengths[index] * .88, tune.start + offset); offset += noteLengths[index]; return source; });
    updateTuneUI();
  }
  async function toggleTune() {
    if (tune.starting) return;
    if (tune.playing) { stopTune(); return; }
    tune.starting = true; updateTuneUI();
    try { const ready = await ensureAudio(); if (!ready) toast('Этот браузер не поддерживает воспроизведение звука.'); else if (mode === 'ringtone') { stopTune(); scheduleTune(); if (!soundEnabled || volume === 0) toast('Рингтон играет без звука. Включите звук или увеличьте громкость.'); } }
    catch { toast('Не удалось включить звук. Попробуйте ещё раз.'); }
    finally { tune.starting = false; updateTuneUI(); }
  }
  $('#ringtone-toggle').addEventListener('click', toggleTune);
  $('#volume').addEventListener('input', e => { volume = Number(e.target.value) / 100; $('#volume-value').value = `${e.target.value}%`; if (master) master.gain.setTargetAtTime(soundEnabled ? volume * .3 : 0, audio.currentTime, .02); });
  $('#sound-toggle').addEventListener('click', () => {
    soundEnabled = !soundEnabled;
    if (master) master.gain.setTargetAtTime(soundEnabled ? volume * .3 : 0, audio.currentTime, .02);
    const button = $('#sound-toggle'), label = soundEnabled ? 'Выключить звук' : 'Включить звук';
    button.setAttribute('aria-label', label); button.title = label; button.setAttribute('aria-pressed', String(!soundEnabled));
    $('use', button).setAttribute('href', soundEnabled ? '#i-sound' : '#i-muted');
    toast(soundEnabled ? 'Звук включён' : 'Звук выключен');
  });
  const smsTo = $('#sms-to'), smsText = $('#sms-text');
  const draft = readStore('nokia3310.sms', null);
  if (draft && typeof draft === 'object') { smsTo.value = String(draft.to || '').slice(0,24); smsText.value = String(draft.text || '').slice(0,160); }
  let smsTarget = 'message', upperCase = true, lastTap = {key:'',time:0,index:0};
  const letters = {'1':'. ,!?1'.replace(' ',''),'2':'abc','3':'def','4':'ghi','5':'jkl','6':'mno','7':'pqrs','8':'tuv','9':'wxyz','0':' '};
  function syncSMS(resetTap = true) { $('#sms-count').textContent = `${smsText.value.length} / 160`; smsText.setCustomValidity(''); if (resetTap) lastTap.key = ''; }
  smsTo.addEventListener('focus', () => { smsTarget = 'to'; lastTap.key = ''; });
  smsText.addEventListener('focus', () => { smsTarget = 'message'; });
  smsText.addEventListener('input', () => syncSMS());
  smsText.addEventListener('click', () => { lastTap.key = ''; });
  smsTo.addEventListener('input', () => { lastTap.key = ''; });
  function deleteSMS() {
    const target = smsTarget === 'to' ? smsTo : smsText;
    target.value = target.value.slice(0,-1); syncSMS();
  }
  function typeSMS(key) {
    if (key === '*') { deleteSMS(); return; }
    if (smsTarget === 'to') { if (key === '#' && !smsTo.value) smsTo.value = '+'; else if (/^[0-9]$/.test(key) && smsTo.value.length < 24) smsTo.value += key; return; }
    if (key === '#') { upperCase = !upperCase; lastTap.key = ''; toast(upperCase ? 'Набор: ПРОПИСНЫЕ буквы' : 'Набор: строчные буквы'); return; }
    const alphabet = letters[key]; if (!alphabet) return;
    const now = performance.now(), repeat = key !== '0' && lastTap.key === key && now - lastTap.time < 850;
    const index = repeat ? (lastTap.index + 1) % alphabet.length : 0;
    let character = alphabet[index]; if (upperCase) character = character.toUpperCase();
    if (repeat) smsText.value = smsText.value.slice(0,-1) + character;
    else if (smsText.value.length < 160) smsText.value += character;
    else { toast('В одном сообщении — не больше 160 символов.'); return; }
    lastTap = {key,time:now,index}; syncSMS(false); beep(640,.025);
  }
  $('#sms-form').addEventListener('submit', event => {
    event.preventDefault();
    if (!smsText.value.trim()) { smsText.setCustomValidity('Напишите сообщение.'); smsText.reportValidity(); return; }
    const saved = writeStore('nokia3310.sms', {to:smsTo.value,text:smsText.value});
    notification = saved ? 'SMS SAVED!' : 'SMS READY!'; notificationUntil = performance.now() + 2200;
    toast(saved ? 'SMS сохранено в этом браузере. В сеть ничего не отправлено.' : 'SMS готово, но память браузера недоступна.');
    lastTap.key = ''; beep(740,.1);
  });
  syncSMS();
  function setMode(next) {
    if (mode === 'snake' && next !== 'snake' && game.phase === 'running') game.phase = 'paused';
    if (next !== 'ringtone') stopTune();
    mode = next; notificationUntil = 0;
    if (modes.includes(mode)) menuIndex = modes.indexOf(mode);
    $$('.mode-button').forEach(button => { const selected = button.dataset.mode === mode; button.classList.toggle('active', selected); button.setAttribute('aria-pressed', String(selected)); });
    $$('.mode-panel').forEach(panel => { panel.hidden = panel.id !== `${mode}-panel`; });
    const labels = {snake:'Змейка',sms:'Сообщения',ringtone:'Рингтоны',menu:'Главное меню'};
    canvas.setAttribute('aria-label', `Экран Nokia 3310: ${labels[mode]}`);
    updateGameUI();
  }
  $$('.mode-button').forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
  $('.wordmark').addEventListener('click', event => { event.preventDefault(); setMode('menu'); });
  $('#game-toggle').addEventListener('click', toggleGame);
  $$('[data-speed]').forEach(button => button.addEventListener('click', () => { game.speed = Number(button.dataset.speed); $$('[data-speed]').forEach(item => { const selected = item === button; item.classList.toggle('selected', selected); item.setAttribute('aria-pressed', String(selected)); }); }));
  const keyLabels = [['1','•'],['2','abc'],['3','def'],['4','ghi'],['5','jkl'],['6','mno'],['7','pqrs'],['8','tuv'],['9','wxyz'],['*',''],['0','+'],['#','⇧']];
  $('.keypad').innerHTML = keyLabels.map(([key,label]) => `<button type="button" class="phone-key" data-key="${key}" aria-label="${key}${label ? ', '+label : ''}"><span class="digit">${key}</span><span class="letters">${label}</span></button>`).join('');
  function navigate(direction) {
    if (mode === 'snake') turn(0, direction === 'up' ? -1 : 1);
    else if (mode === 'menu') menuIndex = (menuIndex + (direction === 'up' ? 2 : 1)) % 3;
    else if (mode === 'ringtone') { $('#volume').value = Math.max(0, Math.min(100, Number($('#volume').value) + (direction === 'up' ? 5 : -5))); $('#volume').dispatchEvent(new Event('input')); }
    else { smsTarget = direction === 'up' ? 'to' : 'message'; (smsTarget === 'to' ? smsTo : smsText).focus({preventScroll:true}); }
  }
  function pressKey(key) {
    if (mode === 'sms') { typeSMS(key); return; }
    if (mode === 'snake') { const directions = {'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]}; if (directions[key]) turn(...directions[key]); else if (key === '5') toggleGame(); else if (key === '0') setMode('menu'); }
    else if (mode === 'menu') { if (['1','2','3'].includes(key)) setMode(modes[Number(key)-1]); else if (key === '8') navigate('down'); else if (key === '5') setMode(modes[menuIndex]); }
    else if (mode === 'ringtone') { if (key === '5') toggleTune(); else if (key === '2') navigate('up'); else if (key === '8') navigate('down'); else if (key === '0') setMode('menu'); }
  }
  $$('[data-key]').forEach(button => button.addEventListener('click', () => pressKey(button.dataset.key)));
  $$('[data-direction]').forEach(button => button.addEventListener('click', () => navigate(button.dataset.direction)));
  function selectAction() { if (mode === 'snake') toggleGame(); else if (mode === 'ringtone') toggleTune(); else if (mode === 'sms') $('#sms-form').requestSubmit(); else setMode(modes[menuIndex]); }
  $('#phone-select').addEventListener('click', selectAction);
  $('#phone-back').addEventListener('click', () => { if (mode === 'sms' && (smsTarget === 'to' ? smsTo.value : smsText.value).length) deleteSMS(); else setMode('menu'); });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); setMode('menu'); if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); return; }
    if (event.target.closest('input,textarea,select') || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.target.closest('button,a') && ['Enter',' '].includes(event.key)) return;
    const arrowKeys = {ArrowUp:'2',ArrowLeft:'4',ArrowRight:'6',ArrowDown:'8',w:'2',a:'4',d:'6',s:'8'};
    if (mode === 'snake' && arrowKeys[event.key]) { event.preventDefault(); const key = arrowKeys[event.key]; pressKey(key); flashKey(key); return; }
    if (['ArrowUp','ArrowDown'].includes(event.key)) { event.preventDefault(); navigate(event.key === 'ArrowUp' ? 'up' : 'down'); return; }
    if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!event.repeat) selectAction(); return; }
    if (/^[0-9*#]$/.test(event.key)) { event.preventDefault(); if (!event.repeat) { pressKey(event.key); flashKey(event.key); } }
    else if (mode === 'sms' && event.key === 'Backspace') { event.preventDefault(); deleteSMS(); }
  });
  function flashKey(key) { const button = $(`[data-key="${key}"]`); if (!button) return; button.classList.add('is-down'); setTimeout(() => button.classList.remove('is-down'), 130); }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (game.phase === 'running') { game.phase = 'paused'; updateGameUI(); } if (tune.playing) stopTune(); } });
  const glyphs = {
    A:'0E11111F111111',B:'1E11111E11111E',C:'0E11101010110E',D:'1E11111111111E',E:'1F10101E10101F',F:'1F10101E101010',G:'0E11101711110F',H:'1111111F111111',I:'0E04040404040E',J:'0702020212120C',K:'11121418141211',L:'1010101010101F',M:'111B1515111111',N:'11191513111111',O:'0E11111111110E',P:'1E11111E101010',Q:'0E11111115120D',R:'1E11111E141211',S:'0F10100E01011E',T:'1F040404040404',U:'1111111111110E',V:'11111111110A04',W:'11111115151B11',X:'11110A040A1111',Y:'11110A04040404',Z:'1F01020408101F',
    '0':'0E11131519110E','1':'040C040404040E','2':'0E11010204081F','3':'1E01010601011E','4':'02060A121F0202','5':'1F10101E01011E','6':'0E10101E11110E','7':'1F010204080808','8':'0E11110E11110E','9':'0E11110F01010E',':':'00040400040400','.':'00000000000C0C',',':'00000000000408','!':'04040404040004','?':'0E110102040004','-':'0000001F000000','/':'01010204081010','#':'0A0A1F0A1F0A0A','+':'0004041F040400','(':'02040808080402',')':'08040202020408',"'":'04040800000000',' ':'00000000000000',
    'Б':'1F10101E11111E','Г':'1F101010101010','Д':'060A0A0A0A1F11','Ж':'15150E040E1515','З':'0E11010601110E','И':'11111315191911','Й':'0A041113151911','Л':'07090909111111','П':'1F111111111111','Ф':'040E1515150E04','Ц':'12121212121F01','Ч':'1111110F010101','Ш':'1515151515151F','Щ':'15151515151F01','Ъ':'1818080E09090E','Ы':'11111119151519','Ь':'1010101E11111E','Э':'0E11010701110E','Ю':'1215151D151512','Я':'0F11110F050911'
  };
  const aliases = {'А':'A','В':'B','Е':'E','Ё':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','У':'Y','Х':'X'};
  Object.entries(aliases).forEach(([a,b]) => { glyphs[a] = glyphs[b]; });
  const bitmaps = Object.fromEntries(Object.entries(glyphs).map(([key,hex]) => [key, hex.match(/.{2}/g).map(row => parseInt(row,16))]));
  function text(value, x, y, scale = 1, color = ink) {
    ctx.fillStyle = color;
    for (const character of String(value).toUpperCase()) {
      const rows = bitmaps[character] || bitmaps['?'];
      rows.forEach((row,r) => { for (let c = 0; c < 5; c++) if (row & (1 << (4-c))) ctx.fillRect(Math.round(x+c*scale), Math.round(y+r*scale), scale, scale); });
      x += 6 * scale;
    }
  }
  function centered(value, y, scale = 1, color = ink) { text(value, Math.round((240 - ([...String(value)].length * 6 - 1) * scale) / 2), y, scale, color); }
  function rect(x,y,w,h,color = ink) { ctx.fillStyle = color; ctx.fillRect(x,y,w,h); }
  function outline(x,y,w,h) { ctx.strokeStyle = ink; ctx.lineWidth = 1; ctx.strokeRect(x+.5,y+.5,w-1,h-1); }
  function drawStatus() {
    for (let i=0;i<4;i++) rect(8+i*5,15-(i+1)*2,3,(i+1)*2);
    const now = new Date(); centered(`${String(now.getHours()).padStart(2,'0')}:${String(now.getMinutes()).padStart(2,'0')}`,7);
    outline(209,6,22,10); rect(231,9,2,4); for(let i=0;i<4;i++) rect(212+i*4,9,3,4);
    rect(7,21,226,1); rect(7,149,226,1);
  }
  function drawApple(x,y) { rect(x+3,y+1,3,2);rect(x+5,y,3,1);rect(x+1,y+4,9,5);rect(x+3,y+3,5,7);rect(x+3,y+4,2,2,paper); }
  function drawSnake() {
    text(`SCORE ${pad(game.score)}`,10,27); text(`BEST ${pad(best)}`,164,27);
    outline(9,38,222,110);
    ctx.globalAlpha = .13; for(let y=0;y<9;y++) for(let x=0;x<18;x++) rect(17+x*12,43+y*12,1,1);ctx.globalAlpha = 1;
    drawApple(12+game.food.x*12,39+game.food.y*12);
    game.snake.forEach((part,index) => {
      const x=12+part.x*12, y=39+part.y*12; rect(x+1,y+1,10,10);
      if(index===0){ if(game.direction.x){const eyeX=game.direction.x>0?x+8:x+2;rect(eyeX,y+3,2,2,paper);rect(eyeX,y+7,2,2,paper);}else{const eyeY=game.direction.y>0?y+8:y+2;rect(x+3,eyeY,2,2,paper);rect(x+7,eyeY,2,2,paper);} }
      else {ctx.globalAlpha=.22;rect(x+3,y+3,6,6,paper);ctx.globalAlpha=1;}
    });
    if(game.phase==='ready'){rect(35,47,170,41,paper);centered('SNAKE',52,3);centered('READY TO PLAY?',79);}
    else if(game.phase!=='running'){
      rect(28,66,184,46,paper);outline(29,67,182,44);
      const title=game.phase==='paused'?'PAUSED':game.phase==='won'?'YOU WIN!':'GAME OVER';centered(title,75,2);centered(game.phase==='paused'?'TAKE YOUR TIME':`SCORE ${pad(game.score)}`,98);
    }
    centered(game.phase==='running'?'PAUSE':game.phase==='paused'?'CONTINUE':game.phase==='ready'?'PLAY':'PLAY AGAIN',156);
  }
  function wrapMessage(value) {
    const lines=[];
    for(const paragraph of value.split('\n')){
      if(!paragraph.length){lines.push('');continue;}
      let rest=paragraph;
      while(rest.length>36){let cut=rest.lastIndexOf(' ',36);if(cut<12)cut=36;lines.push(rest.slice(0,cut));rest=rest.slice(cut).replace(/^ /,'');}lines.push(rest);
    }
    return lines;
  }
  function drawSMS(){
    text('SMS',10,27);text(`${pad(smsText.value.length)}/160`,187,27);
    text(`TO: ${smsTo.value || '...'}`.slice(0,36),10,41);rect(10,54,220,1);
    if(smsText.value){wrapMessage(smsText.value).slice(-7).forEach((line,i)=>text(line,12,62+i*11));}
    else {outline(94,71,52,32);for(let i=0;i<24;i++){rect(96+i,73+Math.floor(i*.55),1,1);rect(143-i,73+Math.floor(i*.55),1,1);}centered('YOUR WORDS GO HERE',120);}
    centered('SAVE',156);text(upperCase?'ABC':'abc',10,156);
  }
  function currentNote(){let time=0;for(let i=0;i<noteLengths.length;i++){time+=noteLengths[i];if(tune.elapsed<time)return i;}return noteLengths.length-1;}
  function drawRingtone(){
    centered('NOKIA TUNE',31,2);centered(tune.playing?`PLAYING ${noteNames[currentNote()]}`:'PRESS PLAY',54);
    for(let i=0;i<18;i++){const height=Math.max(2,Math.round(tune.levels[i]*64));for(let j=0;j<height;j+=4)rect(14+i*12,132-j,8,3);}
    rect(12,143,216,1);rect(12,141,Math.round(216*Math.min(1,tune.elapsed/tuneDuration)),3);
    centered(tune.playing?'STOP':'LISTEN',156);
  }
  function drawMenu(){
    centered('NOKIA',32,3);centered('CONNECTING PEOPLE',60);
    ['1 SNAKE','2 MESSAGES','3 RINGTONES'].forEach((label,i)=>{const y=83+i*20;if(i===menuIndex)rect(30,y-4,180,16);text(label,42,y,1,i===menuIndex?paper:ink);});
    centered('SELECT',156);
  }
  let lastFrame=0;
  function frame(now){
    requestAnimationFrame(frame);
    if(document.hidden || now-lastFrame<32)return;lastFrame=now;
    if(mode==='snake'&&game.phase==='running'&&now-game.lastStep>=game.speed){stepSnake();game.lastStep=now;}
    if(tune.playing){
      tune.elapsed=Math.min(tuneDuration,audio.currentTime-tune.start);
      if(tune.elapsed>=tuneDuration){stopTune(false);if($('#repeat-tune').checked&&mode==='ringtone')scheduleTune();}
      if(tune.playing){analyser.getByteFrequencyData(audioData);for(let i=0;i<18;i++){const bin=Math.floor(1+Math.pow(i/17,1.7)*45);tune.levels[i]=Math.min(1,audioData[bin]/190);}}
    }
    if(mode==='ringtone'){
      miniBars.forEach((bar,i)=>{bar.style.height=`${Math.max(3,Math.round(tune.levels[i]*32))}px`;});
      const percent=Math.round(tune.elapsed/tuneDuration*100);$('.track-progress>span').style.width=`${percent}%`;$('.track-progress').setAttribute('aria-valuenow',String(percent));
      const seconds=tune.elapsed>=tuneDuration?4:Math.floor(tune.elapsed);$('#track-time').textContent=`00:${String(seconds).padStart(2,'0')}`;
    }
    rect(0,0,240,168,paper);drawStatus();
    if(mode==='snake')drawSnake();else if(mode==='sms')drawSMS();else if(mode==='ringtone')drawRingtone();else drawMenu();
    if(now<notificationUntil){rect(29,70,182,34,paper);outline(30,71,180,32);centered(notification,83);}
  }
  setMode('snake');requestAnimationFrame(frame);
})();
