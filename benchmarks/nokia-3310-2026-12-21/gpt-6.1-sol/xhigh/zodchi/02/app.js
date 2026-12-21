(() => {
  'use strict';
  const paths = {
    snake: `<path d='M4 5h8v4H7v5h10v-4h-4M4 5v4M17 14v4H7'/><path d='M15 5h.01'/>`,
    sms: `<path d='M4 5h16v12H9l-5 3V5Z'/><path d='m4 6 8 6 8-6'/>`,
    music: `<path d='M9 17V5l11-2v12M9 8l11-2'/><ellipse cx='6' cy='18' rx='3' ry='2'/><ellipse cx='17' cy='16' rx='3' ry='2'/>`,
    sound: `<path d='m11 4-5 4H3v8h3l5 4V4Z'/><path d='M15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14'/>`,
    mute: `<path d='m11 4-5 4H3v8h3l5 4V4Z'/><path d='m16 9 5 6m0-6-5 6'/>`,
    arrow: `<path d='M4 12h15m-5-5 5 5-5 5'/>`,
    play: `<path d='m8 5 11 7-11 7V5Z' fill='currentColor' stroke='none'/>`,
    pause: `<path d='M8 5v14M16 5v14' stroke-width='3'/>`,
    check: `<path d='m5 12 4 4L19 6'/>`,
    trophy: `<path d='M8 4h8v6a4 4 0 0 1-8 0V4Zm4 10v6m-4 0h8M8 6H4v3a4 4 0 0 0 4 4m8-7h4v3a4 4 0 0 1-4 4'/>`,
    save: `<path d='M5 3h12l3 3v15H4V3h1Zm3 0v6h8V3M8 21v-7h8v7'/>`,
    phone: `<path d='M5 3 3 5c0 8 8 16 16 16l2-2-5-5-3 2-5-5 2-3-5-5Z' fill='currentColor' stroke='none'/>`,
    heart: `<path d='M12 20 3 11V5h6l3 3 3-3h6v6l-9 9Z'/>`,
    spark: `<path d='M9 0h6v9h9v6h-9v9H9v-9H0V9h9V0Z' fill='currentColor' stroke='none'/>`
  };
  const icon = name => `<svg viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'>${paths[name] || paths.arrow}</svg>`;
  const keys = [['1',''],['2','abc'],['3','def'],['4','ghi'],['5','jkl'],['6','mno'],['7','pqrs'],['8','tuv'],['9','wxyz'],['*',''],['0','+'],['#','']];
  document.getElementById('app').innerHTML = `
    <div class='site-shell'>
      <header class='site-header'>
        <a class='wordmark' href='#' aria-label='Nokia 3310 home'>NOKIA</a>
        <span class='brand-divider' aria-hidden='true'></span>
        <div class='brand-caption'>THE 3310<br>EXPERIENCE</div>
        <div class='header-actions'><span class='header-note'><i></i>A simpler state of mind.</span><button class='sound-toggle' id='sound-toggle' aria-label='Enable sound' aria-pressed='false'>${icon('mute')}</button></div>
      </header>
      <section class='experience' aria-label='The Nokia 3310 experience'>
        <div class='intro'>
          <div class='eyebrow'><i></i>HELLO, AGAIN.</div>
          <h1>Small phone.<br> <span>Big nostalgia.</span></h1>
          <p class='intro-description'>A tiny screen. A familiar click.<br>Rediscover the simple joy of doing less.</p>
          <div class='intro-rule'></div>
          <div class='little-manifesto'><span class='pixel-spark'>${icon('spark')}</span><p>A pocket-sized escape.<br><strong>No feeds. No fuss. Just play.</strong></p></div>
          <button class='text-link' id='how-button'>A quick trip down memory lane ${icon('arrow')}</button>
        </div>
        <div class='phone-stage'>
          <div class='stage-orbit' aria-hidden='true'></div><span class='orbit-plus' aria-hidden='true'>+</span>
          <div class='phone' id='phone'>
            <div class='speaker' aria-hidden='true'></div>
            <div class='phone-brand'>NOKIA</div>
            <div class='faceplate'><div class='screen-frame'><div class='lcd'><canvas id='screen' width='168' height='120' tabindex='0' aria-label='Nokia pixel screen. Snake ready to play.'></canvas></div></div></div>
            <div class='function-keys'>
              <button class='function-key call-key' id='call-key' aria-label='Select or play'>${icon('phone')}</button>
              <button class='function-key navi-key' id='navi-key' aria-label='Play or pause'><span class='navi-line'></span></button>
              <button class='function-key end-key' id='clear-key' aria-label='Clear or go back'>C</button>
            </div>
            <div class='phone-keypad'>${keys.map(([n,letters]) => `<button class='number-key' data-key='${n}' aria-label='${n === '*' ? 'Star, delete' : n === '#' ? 'Hash, space' : n + ' ' + letters}'><span class='digit'>${n}</span><span class='letters'>${letters}</span></button>`).join('')}</div>
            <div class='model-stamp'>3310</div>
          </div>
          <div class='phone-caption'><span></span>YES, THE BUTTONS WORK<span></span></div>
        </div>
        <aside class='playground' aria-label='Interactive activities'>
          <div class='panel-kicker'>THREE LITTLE REASONS TO STAY</div>
          <div class='activity-card'>
            <div class='mode-tabs' role='tablist' aria-label='Choose an activity'>
              <button class='mode-tab' id='tab-snake' role='tab' data-mode='snake' aria-selected='true' aria-controls='panel-snake'>${icon('snake')}Snake</button>
              <button class='mode-tab' id='tab-sms' role='tab' data-mode='sms' aria-selected='false' aria-controls='panel-sms' tabindex='-1'>${icon('sms')}SMS</button>
              <button class='mode-tab' id='tab-ringtone' role='tab' data-mode='ringtone' aria-selected='false' aria-controls='panel-ringtone' tabindex='-1'>${icon('music')}Ringtone</button>
            </div>
            <section class='mode-panel' id='panel-snake' role='tabpanel' aria-labelledby='tab-snake'>
              <div class='panel-topline'><span class='status-dot'></span>THE POCKET-SIZED CLASSIC</div>
              <h2>One more bite.</h2>
              <p class='panel-description'>A few pixels. An endless appetite.<br>How long can you keep it going?</p>
              <div class='score-grid'>
                <div class='score-cell'><span class='score-label'>YOUR SCORE</span><output class='score-value' id='score' aria-live='polite'>000</output></div>
                <div class='score-cell'><span class='score-label best-label'>PERSONAL BEST ${icon('trophy')}</span><output class='score-value' id='best'>000</output></div>
              </div>
              <button class='primary-button' id='snake-start'>${icon('play')}Start game</button>
              <div class='controls-guide'><div class='arrow-keys' aria-label='Snake direction controls'><button data-dir='up' aria-label='Move up'>↑</button><button data-dir='left' aria-label='Move left'>←</button><span class='dpad-center'>·</span><button data-dir='right' aria-label='Move right'>→</button><button data-dir='down' aria-label='Move down'>↓</button></div><p>Arrow keys to move<br><kbd>Space</kbd> to pause</p></div>
              <p class='panel-footnote'>OR GO OLD SCHOOL: 2 · 4 · 6 · 8</p>
            </section>
            <section class='mode-panel' id='panel-sms' role='tabpanel' aria-labelledby='tab-sms' hidden>
              <div class='panel-topline'><span class='status-dot'></span>A LITTLE HELLO GOES A LONG WAY</div>
              <h2>Say it in 160.</h2>
              <p class='panel-description'>Short messages. Real connections.</p>
              <label class='sms-label' for='recipient'>TO<span>optional</span></label>
              <input class='recipient' id='recipient' type='tel' maxlength='24' placeholder='A phone number' autocomplete='off'>
              <textarea class='message-input' id='message' maxlength='160' aria-label='Compose your SMS' placeholder='Type a little hello…'></textarea>
              <div class='message-meta'><span>1 message. Make it count.</span><output id='character-count'>0 / 160</output></div>
              <button class='primary-button' id='save-message'>${icon('sms')}Save to outbox</button>
              <p class='sms-hint'>Type here or try the multi-tap keypad.<br><strong>*</strong> delete &nbsp;·&nbsp; <strong>#</strong> space</p>
            </section>
            <section class='mode-panel' id='panel-ringtone' role='tabpanel' aria-labelledby='tab-ringtone' hidden>
              <div class='panel-topline'><span class='status-dot'></span>YOU KNOW EVERY NOTE</div>
              <h2>Sounds like memories.</h2>
              <p class='panel-description'>That familiar melody. In living pixels.</p>
              <div class='equalizer' id='equalizer' aria-hidden='true'>${Array.from({length:20},(_,i) => `<span style='height:${18 + (i * 17 % 48)}%'></span>`).join('')}</div>
              <div class='tune-meta'><span id='note-label'>CLASSIC RINGTONE</span><span id='tune-time'>00:00</span></div>
              <label class='tempo-label' for='tempo'>A little faster? A little slower?<output id='tempo-value'>112 BPM</output></label>
              <input class='tempo-range' id='tempo' type='range' min='70' max='170' value='112' aria-label='Ringtone tempo'>
              <button class='primary-button' id='ringtone-play'>${icon('play')}Play ringtone</button>
              <label class='loop-row'><input type='checkbox' id='loop' checked>Loop the good bit</label>
            </section>
          </div>
          <div class='save-note'>${icon('save')}<p id='activity-note'>Your high score stays with you.<br>Your time is yours.</p></div>
        </aside>
      </section>
      <footer class='site-footer'><span>For the joy of pressing buttons.</span><span class='footer-center'><i></i>OFFLINE IS A STATE OF MIND</span><span class='footer-signoff'>MADE OF PIXELS & MEMORIES ${icon('heart')}</span></footer>
    </div>
    <div class='toast' id='toast' role='status' aria-live='polite'></div>
    <dialog id='help-dialog' aria-labelledby='help-title'><button class='dialog-close' id='close-help' aria-label='Close instructions'>×</button><div class='dialog-eyebrow'>WELCOME BACK.</div><h2 class='dialog-title' id='help-title'>Simple feels good.</h2><div class='help-row'>${icon('snake')}<div><h3>Feed your inner Snake champion.</h3><p>Use the arrow keys, swipe the screen, or press 2, 4, 6 and 8. Avoid the edges and your own tail. Space or the middle phone button pauses the game.</p></div></div><div class='help-row'>${icon('sms')}<div><h3>Keep it short and sweet.</h3><p>Write up to 160 characters, or tap a number repeatedly to cycle through its letters. Star deletes. Hash adds a space.</p></div></div><div class='help-row'>${icon('music')}<div><h3>A very familiar little melody.</h3><p>Press play, adjust the tempo, and watch the pixels dance. The speaker button lets you enjoy it silently, too.</p></div></div><p class='dialog-footnote'>SMS messages are saved locally, not sent. Sound begins only when you turn it on or play the ringtone.</p></dialog>
  `;

  const $ = id => document.getElementById(id);
  const read = key => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key,value) => { try { localStorage.setItem(key,value); } catch {} };
  let mode = 'snake';
  let best = Math.max(0,Number(read('3310-best')) || 0);
  let score = 0;
  let gameState = 'ready';
  let snake = [];
  let direction = {x:1,y:0};
  let nextDirection = {x:1,y:0};
  let food = {x:21,y:7};
  let gameTimer;
  let sound = false;
  let audio;
  const oscillators = new Set();
  const initialDraft = read('3310-draft');
  let message = initialDraft === null ? 'Hey! Want to go for a walk? :)' : initialDraft.slice(0,160);
  let sentUntil = 0;
  let tap = {key:'',time:0,index:0,capital:false};
  let ringPlaying = false;
  let ringTimer;
  let noteIndex = -1;
  let ringStarted = 0;
  let toastTimer;
  const frequencies = [659.25,587.33,369.99,415.30,554.37,493.88,293.66,329.63,493.88,440,277.18,329.63,440];
  const durations = [.16,.16,.32,.32,.16,.16,.32,.32,.16,.16,.32,.32,.64];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pad = n => String(n).padStart(3,'0');
  const directions = {up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
  const canvas = $('screen');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  const DARK = '#30452b';
  const LCD = '#bbcd9b';
  const glyphs = {
    A:'01110/10001/10001/11111/10001/10001/10001',B:'11110/10001/10001/11110/10001/10001/11110',C:'01111/10000/10000/10000/10000/10000/01111',D:'11110/10001/10001/10001/10001/10001/11110',E:'11111/10000/10000/11110/10000/10000/11111',F:'11111/10000/10000/11110/10000/10000/10000',G:'01111/10000/10000/10111/10001/10001/01111',H:'10001/10001/10001/11111/10001/10001/10001',I:'11111/00100/00100/00100/00100/00100/11111',J:'00111/00010/00010/00010/10010/10010/01100',K:'10001/10010/10100/11000/10100/10010/10001',L:'10000/10000/10000/10000/10000/10000/11111',M:'10001/11011/10101/10101/10001/10001/10001',N:'10001/11001/10101/10011/10001/10001/10001',O:'01110/10001/10001/10001/10001/10001/01110',P:'11110/10001/10001/11110/10000/10000/10000',Q:'01110/10001/10001/10001/10101/10010/01101',R:'11110/10001/10001/11110/10100/10010/10001',S:'01111/10000/10000/01110/00001/00001/11110',T:'11111/00100/00100/00100/00100/00100/00100',U:'10001/10001/10001/10001/10001/10001/01110',V:'10001/10001/10001/10001/10001/01010/00100',W:'10001/10001/10001/10101/10101/11011/10001',X:'10001/10001/01010/00100/01010/10001/10001',Y:'10001/10001/01010/00100/00100/00100/00100',Z:'11111/00001/00010/00100/01000/10000/11111',
    '0':'01110/10001/10011/10101/11001/10001/01110','1':'00100/01100/00100/00100/00100/00100/01110','2':'01110/10001/00001/00010/00100/01000/11111','3':'11110/00001/00001/01110/00001/00001/11110','4':'00010/00110/01010/10010/11111/00010/00010','5':'11111/10000/10000/11110/00001/00001/11110','6':'01110/10000/10000/11110/10001/10001/01110','7':'11111/00001/00010/00100/01000/01000/01000','8':'01110/10001/10001/01110/10001/10001/01110','9':'01110/10001/10001/01111/00001/00001/01110',
    ':':'00000/00100/00100/00000/00100/00100/00000','/':'00001/00001/00010/00100/01000/10000/10000','!':'00100/00100/00100/00100/00100/00000/00100','?':'01110/10001/00001/00010/00100/00000/00100','-':'00000/00000/00000/11111/00000/00000/00000','.':'00000/00000/00000/00000/00000/00100/00100'
  };
  function pixelText(text,x,y,scale=1) {
    ctx.fillStyle = DARK;
    for (const char of String(text).toUpperCase()) {
      if (char !== ' ') (glyphs[char] || glyphs['?']).split('/').forEach((row,yy) => [...row].forEach((bit,xx) => { if (bit === '1') ctx.fillRect(Math.round(x)+xx*scale,y+yy*scale,scale,scale); }));
      x += 6*scale;
    }
  }
  function centerText(text,y,scale=1) { pixelText(text,Math.round((168-(text.length*6-1)*scale)/2),y,scale); }
  function toast(text) {
    clearTimeout(toastTimer);
    $('toast').textContent = text;
    $('toast').classList.add('visible');
    toastTimer = setTimeout(() => $('toast').classList.remove('visible'),2800);
  }
  function getAudio() {
    try {
      if (!audio) { const Constructor = window.AudioContext || window.webkitAudioContext; if (!Constructor) return null; audio = new Constructor(); }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
      return audio;
    } catch { return null; }
  }
  function tone(frequency,duration=.065,volume=.018) {
    if (!sound) return;
    const a = getAudio();
    if (!a) return;
    const oscillator = a.createOscillator();
    const gain = a.createGain();
    const now = a.currentTime;
    oscillator.type = 'square';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.0001,now);
    gain.gain.exponentialRampToValueAtTime(volume,now+.008);
    gain.gain.setValueAtTime(volume,now+Math.max(.009,duration-.025));
    gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
    oscillator.connect(gain); gain.connect(a.destination);
    oscillators.add(oscillator);
    oscillator.onended = () => { oscillators.delete(oscillator); oscillator.disconnect(); gain.disconnect(); };
    oscillator.start(now); oscillator.stop(now+duration+.01);
  }
  function silence() { oscillators.forEach(o => { try { o.stop(); } catch {} }); oscillators.clear(); }
  function updateSound() {
    $('sound-toggle').innerHTML = icon(sound ? 'sound' : 'mute');
    $('sound-toggle').setAttribute('aria-pressed',String(sound));
    $('sound-toggle').setAttribute('aria-label',sound ? 'Mute sound' : 'Enable sound');
    $('sound-toggle').title = sound ? 'Sound on — click to mute' : 'Sound off — click to enable';
  }
  $('sound-toggle').addEventListener('click',() => {
    sound = !sound;
    if (sound && !getAudio()) { sound = false; toast('Audio is not available in this browser. The pixels still work.'); }
    else { if (!sound) silence(); else tone(659,.08); toast(sound ? 'Sound on. Hello, nostalgia.' : 'Sound off. Keep the pixels moving.'); }
    updateSound();
  });
  function readySnake() {
    clearTimeout(gameTimer); gameState = 'ready'; score = 0;
    direction = {x:1,y:0}; nextDirection = {...direction};
    snake = [[15,7],[14,7],[13,7],[12,7],[11,7],[11,8],[11,9],[10,9],[9,9],[8,9],[7,9],[7,8],[7,7],[7,6],[6,6],[5,6]].map(([x,y]) => ({x,y}));
    food = {x:21,y:7}; updateGame();
  }
  function updateGame() {
    $('score').textContent = pad(score); $('best').textContent = pad(best);
    const labels = {ready:'Start game',playing:'Pause game',paused:'Resume game',over:'Play again',won:'Play again'};
    $('snake-start').innerHTML = icon(gameState === 'playing' ? 'pause' : 'play') + labels[gameState];
    if (mode === 'snake') canvas.setAttribute('aria-label',`Snake: ${gameState}. Score ${score}. Personal best ${best}. Use arrow keys or 2, 4, 6, 8 to move.`);
  }
  function placeFood() {
    if (snake.length >= 26*13) { endGame(true); return; }
    do { food = {x:Math.floor(Math.random()*26),y:Math.floor(Math.random()*13)}; } while (snake.some(p => p.x === food.x && p.y === food.y));
  }
  function startSnake() {
    clearTimeout(gameTimer); score = 0; gameState = 'playing';
    direction = {x:1,y:0}; nextDirection = {...direction};
    snake = [9,8,7,6].map(x => ({x,y:6})); placeFood(); updateGame(); scheduleTick();
  }
  function scheduleTick() {
    clearTimeout(gameTimer);
    if (gameState === 'playing') gameTimer = setTimeout(() => { step(); scheduleTick(); },Math.max(70,170-score*.8));
  }
  function step() {
    direction = {...nextDirection};
    const head = {x:snake[0].x+direction.x,y:snake[0].y+direction.y};
    const eating = head.x === food.x && head.y === food.y;
    const body = eating ? snake : snake.slice(0,-1);
    if (head.x < 0 || head.x >= 26 || head.y < 0 || head.y >= 13 || body.some(p => p.x === head.x && p.y === head.y)) { endGame(); return; }
    snake.unshift(head);
    if (eating) {
      score += 10; tone(880,.065,.022);
      if (score > best) { best = score; write('3310-best',String(best)); }
      placeFood(); updateGame();
    } else snake.pop();
  }
  function endGame(won=false) {
    clearTimeout(gameTimer); gameState = won ? 'won' : 'over'; updateGame();
    tone(won ? 880 : 180,.22,.025);
  }
  function toggleSnake() {
    if (gameState === 'ready' || gameState === 'over' || gameState === 'won') return startSnake();
    if (gameState === 'playing') { gameState = 'paused'; clearTimeout(gameTimer); }
    else { gameState = 'playing'; scheduleTick(); }
    updateGame();
  }
  function move(name) {
    if (mode !== 'snake') return;
    if (gameState === 'ready' || gameState === 'over' || gameState === 'won') startSnake();
    if (gameState !== 'playing') return;
    const d = directions[name];
    if (!(d.x === -direction.x && d.y === -direction.y)) nextDirection = {...d};
  }
  $('snake-start').addEventListener('click',toggleSnake);
  document.querySelectorAll('[data-dir]').forEach(button => button.addEventListener('click',() => move(button.dataset.dir)));

  $('message').value = message;
  $('recipient').value = read('3310-recipient') || '';
  function updateMessage() {
    $('message').value = message;
    $('character-count').textContent = `${message.length} / 160`;
    write('3310-draft',message);
    if (mode === 'sms') canvas.setAttribute('aria-label',`SMS draft, ${message.length} of 160 characters. ${message}`);
  }
  $('message').addEventListener('input',event => { message = event.target.value.slice(0,160); tap.key = ''; sentUntil = 0; updateMessage(); });
  $('recipient').addEventListener('input',event => write('3310-recipient',event.target.value));
  function saveMessage() {
    if (!message.trim()) { toast('A few words first. What would you like to say?'); $('message').focus(); return; }
    let outbox = [];
    try { const saved = JSON.parse(read('3310-outbox') || '[]'); if (Array.isArray(saved)) outbox = saved; } catch {}
    outbox.push({to:$('recipient').value,text:message});
    write('3310-outbox',JSON.stringify(outbox.slice(-20)));
    sentUntil = performance.now()+2400;
    tone(784,.12,.02);
    toast('Saved to your outbox. No message was sent.');
    $('activity-note').textContent = `${outbox.length} ${outbox.length === 1 ? 'message' : 'messages'} in your local outbox. A little hello, ready to go.`;
  }
  $('save-message').addEventListener('click',saveMessage);
  function multiTap(key) {
    sentUntil = 0;
    if (key === '*') { message = message.slice(0,-1); tap.key = ''; }
    else if (key === '#') { if (message.length < 160) message += ' '; tap.key = ''; }
    else {
      const letters = {'1':'.?!1','2':'abc2','3':'def3','4':'ghi4','5':'jkl5','6':'mno6','7':'pqrs7','8':'tuv8','9':'wxyz9','0':' 0'}[key];
      const now = performance.now();
      if (tap.key === key && now-tap.time < 900 && message.length) {
        tap.index = (tap.index+1)%letters.length;
        let char = letters[tap.index]; if (tap.capital) char = char.toUpperCase();
        message = message.slice(0,-1)+char;
      } else {
        if (message.length >= 160) { toast('160 characters. Sometimes less says more.'); return; }
        tap.index = 0; tap.capital = !message.length;
        message += tap.capital ? letters[0].toUpperCase() : letters[0];
      }
      tap.key = key; tap.time = now;
    }
    updateMessage();
  }
  function updateRing() {
    $('ringtone-play').innerHTML = icon(ringPlaying ? 'pause' : 'play') + (ringPlaying ? 'Stop ringtone' : 'Play ringtone');
    $('note-label').textContent = ringPlaying ? `NOTE ${String(noteIndex+1).padStart(2,'0')} / 13` : 'CLASSIC RINGTONE';
  }
  function stopRing() {
    clearTimeout(ringTimer); ringPlaying = false; noteIndex = -1; silence(); updateRing();
    $('tune-time').textContent = '00:00';
  }
  function playNote(index) {
    if (!ringPlaying) return;
    if (index >= frequencies.length) { if (!$('loop').checked) return stopRing(); index = 0; }
    noteIndex = index;
    const duration = durations[index]*120/Number($('tempo').value);
    tone(frequencies[index],duration*.84,.027);
    updateRing();
    ringTimer = setTimeout(() => playNote(index+1),duration*1000);
  }
  function toggleRing() {
    if (ringPlaying) return stopRing();
    sound = true;
    if (!getAudio()) { sound = false; toast('Audio is unavailable. Enjoy the pixel visualizer instead.'); }
    updateSound(); ringPlaying = true; ringStarted = performance.now(); playNote(0);
  }
  $('ringtone-play').addEventListener('click',toggleRing);
  $('tempo').addEventListener('input',() => { $('tempo-value').textContent = `${$('tempo').value} BPM`; });
  function switchMode(next) {
    if (mode === next) return;
    if (gameState === 'playing') { gameState = 'paused'; clearTimeout(gameTimer); updateGame(); }
    if (ringPlaying) stopRing();
    tap.key = ''; mode = next;
    document.querySelectorAll('.mode-tab').forEach(tab => { const selected = tab.dataset.mode === mode; tab.setAttribute('aria-selected',String(selected)); tab.tabIndex = selected ? 0 : -1; });
    ['snake','sms','ringtone'].forEach(name => { $('panel-'+name).hidden = name !== mode; });
    const notes = {snake:'Your high score stays with you.<br>Your time is yours.',sms:'A little hello, saved in this browser.<br>No messages leave this little world.',ringtone:'A melody for your ears.<br>A little dance for your eyes.'};
    $('activity-note').innerHTML = notes[mode];
    $('navi-key').setAttribute('aria-label',mode === 'snake' ? 'Play or pause Snake' : mode === 'sms' ? 'Save message to outbox' : 'Play or stop ringtone');
    canvas.setAttribute('aria-label',mode === 'sms' ? 'Pixel SMS composer' : mode === 'ringtone' ? 'Classic ringtone pixel visualizer' : 'Snake pixel game');
    if (mode === 'snake') updateGame();
    if (mode === 'sms') updateMessage();
  }
  document.querySelectorAll('.mode-tab').forEach(tab => {
    tab.addEventListener('click',() => switchMode(tab.dataset.mode));
    tab.addEventListener('keydown',event => {
      if (!['ArrowRight','ArrowLeft','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const modes = ['snake','sms','ringtone']; let i = modes.indexOf(mode);
      i = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (i+(event.key === 'ArrowRight' ? 1 : 2))%3;
      switchMode(modes[i]); $('tab-'+modes[i]).focus();
    });
  });
  function primaryAction() { if (mode === 'snake') toggleSnake(); else if (mode === 'sms') saveMessage(); else toggleRing(); }
  $('navi-key').addEventListener('click',primaryAction);
  $('call-key').addEventListener('click',primaryAction);
  $('clear-key').addEventListener('click',() => { if (mode === 'sms') multiTap('*'); else if (mode === 'snake') readySnake(); else stopRing(); });
  function pressKey(key) {
    const button = document.querySelector(`.number-key[data-key='${key}']`);
    if (button) { button.classList.add('pressed'); setTimeout(() => button.classList.remove('pressed'),130); }
    if (mode === 'sms') { tone(460+Number(key || 0)*35 || 460,.045,.009); multiTap(key); }
    else if (mode === 'snake') {
      const map = {'2':'up','4':'left','6':'right','8':'down'};
      if (map[key]) move(map[key]); else if (key === '5') toggleSnake(); else if (key === '*') readySnake();
    } else {
      if (key === '*' || key === '#') { if (ringPlaying) stopRing(); else toggleRing(); }
      else { if (!sound) { sound = true; updateSound(); } tone(frequencies[Number(key)%frequencies.length],.18,.025); }
    }
  }
  document.querySelectorAll('.number-key').forEach(button => button.addEventListener('click',() => pressKey(button.dataset.key)));
  document.querySelector('.wordmark').addEventListener('click',event => { event.preventDefault(); switchMode('snake'); });
  $('how-button').addEventListener('click',() => { if (gameState === 'playing') toggleSnake(); $('help-dialog').showModal(); });
  $('close-help').addEventListener('click',() => $('help-dialog').close());
  $('help-dialog').addEventListener('click',event => { if (event.target === $('help-dialog')) $('help-dialog').close(); });
  window.addEventListener('keydown',event => {
    if ($('help-dialog').open || event.ctrlKey || event.metaKey || event.altKey || /INPUT|TEXTAREA|BUTTON|A/.test(event.target.tagName) || event.target.isContentEditable) return;
    const arrows = {ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
    if (mode === 'snake' && arrows[event.key]) { event.preventDefault(); move(arrows[event.key]); }
    else if (event.code === 'Space' || event.key === 'Enter') { event.preventDefault(); if (!event.repeat) primaryAction(); }
    else if ('0123456789*#'.includes(event.key) && event.key.length === 1) { event.preventDefault(); pressKey(event.key); }
  });
  let touchStart;
  canvas.addEventListener('pointerdown',event => { touchStart = {x:event.clientX,y:event.clientY}; canvas.setPointerCapture(event.pointerId); });
  canvas.addEventListener('pointerup',event => {
    if (!touchStart) return;
    const dx = event.clientX-touchStart.x, dy = event.clientY-touchStart.y; touchStart = null;
    if (mode !== 'snake') return;
    if (Math.max(Math.abs(dx),Math.abs(dy)) < 12) toggleSnake();
    else move(Math.abs(dx)>Math.abs(dy) ? (dx>0 ? 'right' : 'left') : (dy>0 ? 'down' : 'up'));
  });
  canvas.addEventListener('pointercancel',() => { touchStart = null; });
  document.addEventListener('visibilitychange',() => { if (document.hidden) { if (gameState === 'playing') toggleSnake(); if (ringPlaying) stopRing(); } });

  function drawStatus() {
    ctx.fillStyle = DARK;
    for (let i=0;i<4;i++) ctx.fillRect(5+i*3,11-i*2,2,2+i*2);
    pixelText(mode === 'snake' ? 'SNAKE' : mode === 'sms' ? 'MESSAGES' : 'RINGTONE',29,4);
    if (mode === 'snake') pixelText(pad(score),109,4);
    ctx.strokeStyle = DARK; ctx.lineWidth = 1; ctx.strokeRect(146.5,3.5,14,7); ctx.fillRect(161,5,2,4);
    ctx.fillRect(148,5,3,4);ctx.fillRect(152,5,3,4);ctx.fillRect(156,5,3,4);
    ctx.fillRect(4,15,160,1);
  }
  function drawSnake() {
    ctx.strokeStyle = DARK; ctx.lineWidth = 1;
    if (gameState !== 'ready') ctx.strokeRect(4.5,19.5,159,81);
    snake.forEach((p,i) => {
      const x = 6+p.x*6, y = 21+p.y*6;
      ctx.fillStyle = DARK; ctx.fillRect(x,y,5,5);
      if (i === 0) { ctx.fillStyle = LCD; if (direction.y) { ctx.fillRect(x+1,y+(direction.y>0 ? 3 : 1),1,1);ctx.fillRect(x+3,y+(direction.y>0 ? 3 : 1),1,1); } else { ctx.fillRect(x+(direction.x>0 ? 3 : 1),y+1,1,1);ctx.fillRect(x+(direction.x>0 ? 3 : 1),y+3,1,1); } }
    });
    ctx.fillStyle = DARK; const fx = 6+food.x*6, fy = 21+food.y*6;
    ctx.fillRect(fx+2,fy,1,5);ctx.fillRect(fx,fy+2,5,1);ctx.fillRect(fx+1,fy+1,3,3);
    if (gameState === 'ready') { centerText('SNAKE',27,2); centerText('READY WHEN YOU ARE',91); }
    if (gameState === 'paused' || gameState === 'over' || gameState === 'won') {
      ctx.fillStyle = LCD;ctx.fillRect(21,41,126,43);ctx.strokeStyle = DARK;ctx.strokeRect(22.5,42.5,123,40);
      centerText(gameState === 'paused' ? 'TAKE A BREATHER' : gameState === 'won' ? 'YOU DID IT!' : 'GAME OVER',50);
      centerText(gameState === 'paused' ? 'PRESS TO RESUME' : 'SCORE '+pad(score),65);
    }
    ctx.fillStyle = DARK;ctx.fillRect(4,104,160,1);
    centerText(gameState === 'playing' ? 'PAUSE' : gameState === 'paused' ? 'RESUME' : gameState === 'over' || gameState === 'won' ? 'PLAY AGAIN' : 'PLAY',110);
  }
  function drawMessage(time) {
    if (time < sentUntil) {
      ctx.fillStyle = DARK; [[55,48,5,5],[60,53,5,5],[65,58,5,5],[70,53,5,5],[75,48,5,5],[80,43,5,5],[85,38,5,5],[90,33,5,5]].forEach(r => ctx.fillRect(...r));
      centerText('SAVED TO OUTBOX',78);centerText('A LITTLE HELLO.',92); return;
    }
    ctx.fillStyle = DARK;ctx.font = '8px monospace';ctx.textBaseline = 'top';
    ctx.fillText('To: '+($('recipient').value || '…'),7,22,153);
    const lines = message.split(String.fromCharCode(10)).flatMap(line => line.match(/.{1,24}/g) || ['']);
    const shown = lines.slice(-6);
    shown.forEach((line,i) => ctx.fillText(line,7,35+i*10));
    if (Math.floor(time/650)%2 === 0 && message.length < 160) { const last = shown[shown.length-1] || '';ctx.fillRect(Math.min(158,7+ctx.measureText(last).width),35+(shown.length-1)*10,1,8); }
    ctx.fillStyle = DARK;ctx.fillRect(4,103,160,1);pixelText('SAVE',65,110);pixelText(String(message.length),142,110);
  }
  function barHeight(i,time) {
    if (!ringPlaying) return 9+(i*17%28);
    const t = reduceMotion ? noteIndex : time/170;
    return Math.max(6,Math.round((.5+.32*Math.sin(i*.72+t)+.17*Math.sin(i*1.5-t*1.2))*51/3)*3);
  }
  const htmlBars = [...$('equalizer').children];
  function drawRing(time) {
    centerText('CLASSIC',24);
    centerText(ringPlaying ? 'NOW PLAYING' : 'READY WHEN YOU ARE',37);
    for (let i=0;i<24;i++) { const h = Math.min(42,barHeight(i,time));ctx.fillStyle = DARK;ctx.fillRect(12+i*6,94-h,4,h); }
    for (let i=0;i<13;i++) { ctx.fillStyle = i === noteIndex ? DARK : '#91a77a';ctx.fillRect(41+i*7,98,4,2); }
    ctx.fillStyle = DARK;ctx.fillRect(4,104,160,1);centerText(ringPlaying ? 'STOP' : 'PLAY',110);
    htmlBars.forEach((bar,i) => { bar.style.height = `${Math.round(barHeight(i,time)/54*100)}%`; });
    if (ringPlaying) { const seconds = Math.floor((time-ringStarted)/1000);$('tune-time').textContent = `${String(Math.floor(seconds/60)).padStart(2,'0')}:${String(seconds%60).padStart(2,'0')}`; }
  }
  let lastFrame = 0;
  function frame(time) {
    if (time-lastFrame > 45) {
      lastFrame = time;ctx.clearRect(0,0,168,120);drawStatus();
      if (mode === 'snake') drawSnake(); else if (mode === 'sms') drawMessage(time); else drawRing(time);
    }
    requestAnimationFrame(frame);
  }
  readySnake();updateMessage();updateSound();updateRing();requestAnimationFrame(frame);
})();
