(() => {
  const content = document.querySelector('#screen-content');
  const leftSoft = document.querySelector('#left-soft');
  const rightSoft = document.querySelector('#right-soft');
  const softLeft = document.querySelector('#soft-left');
  const softRight = document.querySelector('#soft-right');
  const nav = document.querySelector('#nav');
  const clock = document.querySelector('#clock');
  let mode = 'home';
  let smsText = '';
  let sentMessage = '';
  let selected = 0;
  let snake = [];
  let food = 0;
  let direction = 'right';
  let gameTimer = null;
  let audioContext = null;
  let toneTimer = null;
  let isPlaying = false;
  let noteIndex = 0;
  const alphabet = {2:'ABC',3:'DEF',4:'GHI',5:'JKL',6:'MNO',7:'PQRS',8:'TUV',9:'WXYZ'};
  const menu = [
    {label:'Snake', action:()=>startGame()},
    {label:'Write SMS', action:()=>openSms()},
    {label:'Nokia tune', action:()=>openRingtone()}
  ];
  const melody = [659.25,587.33,369.99,415.3,554.37,493.88,293.66,329.63,493.88,440,277.18,329.63,440,392,246.94,293.66,440,329.63,369.99,246.94,277.18,369.99,329.63];
  const noteLengths = [1,1,2,2,1,1,2,2,1,1,2,2,1,1,2,2,1,1,1,1,1,1,2];
  function setSoft(left, right) { leftSoft.textContent=left; rightSoft.textContent=right; }
  function renderHome() {
    mode='home';
    content.innerHTML='<div class="screen-home"><span class="pixel-logo">NOKIA</span><span class="pixel-prompt">PRESS MENU</span></div>';
    setSoft('Menu','Names');
  }
  function renderMenu() {
    mode='menu';
    content.innerHTML='<div class="menu-title">▸ Main menu</div><div class="menu-options">'+menu.map((item,i)=>`<button class="menu-option ${i===selected?'selected':''}" data-menu="${i}">${item.label}</button>`).join('')+'</div>';
    content.querySelectorAll('[data-menu]').forEach(button=>button.addEventListener('click',()=>menu[Number(button.dataset.menu)].action()));
    setSoft('Select','Back');
  }
  function openMenu(){selected=0;renderMenu();}
  function openSms() {
    mode='sms';
    content.innerHTML='<div class="compose-title">New message</div><textarea class="sms-input" maxlength="160" aria-label="Текст SMS" placeholder="Type your message…">'+escapeHtml(smsText)+'</textarea><div class="sms-meta"><span class="sms-count">'+smsText.length+'/160</span><span>▰ 1/1</span></div>';
    const input=content.querySelector('textarea');
    input.addEventListener('input',()=>{smsText=input.value;content.querySelector('.sms-count').textContent=smsText.length+'/160';});
    setSoft('Send','Back');
  }
  function openRingtone() {
    mode='ringtone';
    content.innerHTML='<div style="font-size:9px;margin-bottom:8px">♫ Nokia tune</div><div class="tone-controls"><button class="tone-play" aria-label="Проиграть рингтон">▶</button><span class="tone-note">'+(isPlaying?'Playing…':'Press play')+'</span></div>';
    content.querySelector('.tone-play').addEventListener('click',toggleTune);
    setSoft('Play','Back');
  }
  function drawGame() {
    const cells=Array.from({length:84},()=>'<i></i>');
    snake.forEach(([x,y])=>{if(x>=0&&x<12&&y>=0&&y<7)cells[y*12+x]='<i class="snake"></i>';});
    cells[food]='<i class="food"></i>';
    content.innerHTML='<div class="snake-score">SCORE '+String((snake.length-3)*10).padStart(3,'0')+'</div><div class="snake-field">'+cells.join('')+'</div>';
    setSoft('Pause','Exit');
  }
  function startGame() {
    clearInterval(gameTimer);mode='snake';snake=[[4,3],[3,3],[2,3]];food=62;direction='right';drawGame();
    gameTimer=setInterval(moveSnake,230);
  }
  function moveSnake() {
    if(mode!=='snake')return;
    const [x,y]=snake[0];const vector={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[direction];
    const head=[(x+vector[0]+12)%12,(y+vector[1]+7)%7];
    if(snake.some(([sx,sy],i)=>i<snake.length-1&&sx===head[0]&&sy===head[1])){clearInterval(gameTimer);mode='gameover';content.innerHTML='<div class="game-over">GAME OVER<br>SCORE '+((snake.length-3)*10)+'<br><button class="menu-option selected" id="again">Play again</button></div>';content.querySelector('#again').onclick=startGame;setSoft('Again','Menu');return;}
    snake.unshift(head);
    if(head[1]*12+head[0]===food){food=Math.floor(Math.random()*84);if(snake.length===84){clearInterval(gameTimer);mode='gameover';} }else snake.pop();
    drawGame();
  }
  function changeDirection(next){if(mode!=='snake')return;const opposites={up:'down',down:'up',left:'right',right:'left'};if(opposites[next]!==direction)direction=next;}
  function escapeHtml(text){return text.replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));}
  function softLeftAction(){if(mode==='home')openMenu();else if(mode==='menu')menu[selected].action();else if(mode==='snake'){clearInterval(gameTimer);mode='paused';content.innerHTML='<div class="game-over">PAUSED<br><button class="menu-option selected" id="resume">Resume</button></div>';content.querySelector('#resume').onclick=()=>{mode='snake';drawGame();gameTimer=setInterval(moveSnake,230);};setSoft('Resume','Exit');}else if(mode==='paused'){mode='snake';drawGame();gameTimer=setInterval(moveSnake,230);}else if(mode==='sms'){sentMessage=smsText||' ';mode='sent';content.innerHTML='<div class="sent-message">Message sent<br><br>To: Alex<br>✓ Delivered</div>';setSoft('OK','Back');}else if(mode==='ringtone')toggleTune();else if(mode==='sent'){smsText='';openMenu();}else if(mode==='gameover')startGame();}
  function softRightAction(){if(mode==='home')return; if(mode==='snake'||mode==='paused'||mode==='gameover'){clearInterval(gameTimer);renderMenu();}else if(mode==='menu'||mode==='sms'||mode==='ringtone'||mode==='sent')renderMenu();}
  function navigate(){if(mode==='home'){openMenu();return;}if(mode==='menu'){menu[selected].action();return;}if(mode==='paused'){mode='snake';drawGame();gameTimer=setInterval(moveSnake,230);return;}if(mode==='sms'){softLeftAction();return;}if(mode==='ringtone'){toggleTune();}}
  function handleKey(key){if(mode==='snake'){if(key==='2')changeDirection('up');if(key==='8')changeDirection('down');if(key==='4')changeDirection('left');if(key==='6')changeDirection('right');return;}if(mode==='sms'&&alphabet[key]){const chars=alphabet[key];smsText+=chars[0];const input=content.querySelector('textarea');input.value=smsText;content.querySelector('.sms-count').textContent=smsText.length+'/160';input.focus();}}
  softLeft.addEventListener('click',softLeftAction);softRight.addEventListener('click',softRightAction);nav.addEventListener('click',navigate);
  document.querySelectorAll('.keypad button').forEach(button=>button.addEventListener('click',()=>handleKey(button.dataset.key)));
  document.querySelectorAll('.feature-card').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('.feature-card').forEach(card=>card.classList.remove('active'));button.classList.add('active');if(button.dataset.mode==='snake')startGame();if(button.dataset.mode==='sms')openSms();if(button.dataset.mode==='ringtone')openRingtone();document.querySelector('#phone').scrollIntoView({behavior:'smooth',block:'center'});}));
  document.addEventListener('keydown',event=>{if(event.key==='ArrowUp')changeDirection('up');if(event.key==='ArrowDown')changeDirection('down');if(event.key==='ArrowLeft')changeDirection('left');if(event.key==='ArrowRight')changeDirection('right');if(event.key==='Enter'&&mode==='menu')navigate();});
  function playNextNote(){if(!isPlaying)return;if(noteIndex>=melody.length){isPlaying=false;noteIndex=0;if(mode==='ringtone')openRingtone();return;}if(!audioContext)audioContext=new(window.AudioContext||window.webkitAudioContext)();const osc=audioContext.createOscillator();const gain=audioContext.createGain();const now=audioContext.currentTime;const length=.17*noteLengths[noteIndex];osc.type='square';osc.frequency.value=melody[noteIndex];gain.gain.setValueAtTime(.035,now);gain.gain.exponentialRampToValueAtTime(.001,now+length*.85);osc.connect(gain);gain.connect(audioContext.destination);osc.start(now);osc.stop(now+length);noteIndex++;toneTimer=setTimeout(playNextNote,length*1000);}
  function toggleTune(){if(isPlaying){isPlaying=false;clearTimeout(toneTimer);noteIndex=0;if(mode==='ringtone')openRingtone();return;}isPlaying=true;noteIndex=0;playNextNote();if(mode==='ringtone'){const label=content.querySelector('.tone-note');if(label)label.textContent='Playing…';const play=content.querySelector('.tone-play');if(play)play.textContent='Ⅱ';}}
  setInterval(()=>{const date=new Date();clock.textContent=date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'});},1000);
  renderHome();
})();
