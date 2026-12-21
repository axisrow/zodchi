(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const read = key => { try { return localStorage.getItem('3310.' + key); } catch { return null; } };
  const write = (key, value) => { try { localStorage.setItem('3310.' + key, String(value)); return true; } catch { return false; } };
  const announce = text => { $('announcement').textContent = text; };
  const pad = n => String(n).padStart(2, '0');
  let mode = 'snake';

  // Letterpress-style model number, drawn on a seven-pixel grid.
  const numerals = {'3':[30,3,3,14,3,3,30], '1':[6,14,6,6,6,6,15], '0':[14,27,27,27,27,27,14]};
  let titlePath = '';
  [...'3310'].forEach((ch, i) => numerals[ch].forEach((row, y) => { for (let x=0;x<5;x++) if (row & (16 >> x)) titlePath += `M${i*6+x} ${y}h1v1h-1z`; }));
  $('title-pixels').setAttribute('d', titlePath);

  const caps = ['1','2','3','4','5','6','7','8','9','*','0','#'];
  const latin = ['· · ·','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧'];
  const cyr = ['','абвг','деёжз','ийкл','мноп','рсту','фхцч','шщъы','ьэюя','','',''];
  const capShape = 'M-26-7q1-6 12-7 17-2 31 1 10 2 11 8 2 9-7 15-9 5-23 4-15 0-22-5-5-4-2-16Z';
  $('number-pad').innerHTML = caps.map((key,i) => {
    const row=Math.floor(i/3),col=i%3, x=65+col*62, y=320+row*46+(col===1?6:0),angle=(1-col)*(13-row*2);
    return `<g transform='translate(${x} ${y}) rotate(${angle})'><g class='hardware' tabindex='0' role='button' data-key='${key}' aria-label='Клавиша ${key}'><title>${key}${cyr[i]?' · '+cyr[i]:''}</title><path d='${capShape}' fill='#172334' stroke='#1b2838' stroke-width='2.6' transform='translate(0 2.9)'/><g class='keytop'><path class='surface' d='${capShape}' fill='url(#cap)' stroke='#879393' stroke-width='1.1'/><path d='M-22-7q4-7 26-6 11 0 16 2' fill='none' stroke='#fffff6' stroke-width='1.4' opacity='.83'/><text class='key-char' x='-11' y='6' font-size='19' text-anchor='middle'>${key}</text><text class='key-letters' x='9' y='${cyr[i]?0:4}' font-size='${cyr[i]?8.5:9.5}' text-anchor='middle'>${latin[i]}</text><text class='key-letters' x='9' y='8' font-size='6.7' text-anchor='middle'>${cyr[i]}</text></g></g></g>`;
  }).join('');
  function setFinish(color) {
    if (!['navy','sage','berry'].includes(color)) color='navy';
    $('handset').dataset.finish=color;
    all('[data-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.color===color)));
  }
  all('[data-color]').forEach(b=>b.addEventListener('click',()=>{setFinish(b.dataset.color);write('finish',b.dataset.color);}));
  setFinish(read('finish'));

  // A real 84 × 48 monochrome framebuffer. All lettering is bitmap lettering.
  const W=84, H=48, fb=new Uint8Array(W*H);
  const font={
    ' ':[0,0,0,0,0,0,0],'0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[6,8,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,2,12],
    A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,27,17],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
    'Б':[31,16,16,30,17,17,30],'Г':[31,16,16,16,16,16,16],'Д':[6,10,10,10,10,31,17],'Ё':[10,0,31,16,30,16,31],'Ж':[21,21,14,4,14,21,21],'З':[30,1,1,14,1,1,30],'И':[17,17,19,21,25,17,17],'Й':[10,4,17,19,21,25,17],'Л':[7,9,9,9,9,9,17],'П':[31,17,17,17,17,17,17],'У':[17,17,17,15,1,2,12],'Ф':[4,14,21,21,14,4,4],'Ц':[18,18,18,18,18,31,1],'Ч':[17,17,17,15,1,1,1],'Ш':[21,21,21,21,21,21,31],'Щ':[21,21,21,21,21,31,1],'Ъ':[24,8,8,14,9,9,14],'Ы':[17,17,17,29,21,21,29],'Ь':[16,16,16,30,17,17,30],'Э':[14,17,1,15,1,17,14],'Ю':[18,21,21,29,21,21,18],'Я':[15,17,17,15,5,9,17],
    '.':[0,0,0,0,0,0,4],',':[0,0,0,0,0,4,8],':':[0,4,0,0,4,0,0],'/':[1,1,2,4,8,16,16],'-':[0,0,0,31,0,0,0],'!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],'+':[0,4,4,31,4,4,0],'#':[10,31,10,10,31,10,0],'*':[0,21,14,31,14,21,0],'(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8]
  };
  Object.entries({'А':'A','В':'B','Е':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','Х':'X'}).forEach(([a,b])=>font[a]=font[b]);
  function rect(x,y,w,h,on=1) {
    const l=Math.max(0,x|0),r=Math.min(W,(x+w)|0),t=Math.max(0,y|0),b=Math.min(H,(y+h)|0);
    if(l>=r)return;for(let j=t;j<b;j++)fb.fill(on,j*W+l,j*W+r);
  }
  function text(s,x,y,on=1) {for(const ch of String(s).toUpperCase()){const glyph=font[ch]||font['?'];glyph.forEach((row,j)=>{for(let i=0;i<5;i++)if(row&(16>>i))rect(x+i,y+j,1,1,on);});x+=6;}}
  function centered(s,y,on=1){text(s,Math.floor((W-s.length*6+1)/2),y,on);}
  function header(s){text(s,3,1);rect(70,2,10,6);rect(71,3,8,4,0);rect(72,4,6,2);rect(80,4,2,2);rect(2,10,80,1);}
  function strip(s){rect(0,38,84,10);centered(s,40,0);}
  function draw(){
    fb.fill(0);if(mode==='snake')drawGame();else if(mode==='sms')drawSMS();else drawRing();
    let path='';for(let y=0;y<H;y++){let x=0;while(x<W){if(!fb[y*W+x]){x++;continue;}const l=x;while(x<W&&fb[y*W+x])x++;path+=`M${l} ${y}h${x-l}v1H${l}z`;}}
    $('lcd-ink').setAttribute('d',path);
  }

  // Gentle monophonic audio; nothing plays until the user interacts.
  let soundOn=read('sound')!=='off',audio=null,master=null;
  function audioReady(){
    const Context=window.AudioContext||window.webkitAudioContext;if(!Context)return false;
    try{if(!audio){audio=new Context();master=audio.createGain();master.gain.value=soundOn?1:0;master.connect(audio.destination);}if(audio.state==='suspended')audio.resume().catch(()=>{});return true;}catch{return false;}
  }
  function tone(hz,seconds,level=.045,type='square'){
    if(!soundOn||!audioReady())return null;
    const o=audio.createOscillator(),g=audio.createGain(),filter=audio.createBiquadFilter(),t=audio.currentTime,d=Math.max(.025,seconds);
    o.type=type;o.frequency.value=hz;filter.type='lowpass';filter.frequency.value=2400;filter.Q.value=.5;
    g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.009);g.gain.setValueAtTime(level,t+Math.max(.011,d-.035));g.gain.exponentialRampToValueAtTime(.0001,t+d);
    o.connect(filter);filter.connect(g);g.connect(master);o.start(t);o.stop(t+d+.005);o.onended=()=>{o.disconnect();filter.disconnect();g.disconnect();};return o;
  }
  function soundUI(){ $('sound').setAttribute('aria-pressed',String(soundOn));$('sound-label').textContent=soundOn?'Звук вкл.':'Звук выкл.';$('sound-icon').setAttribute('href',soundOn?'#i-sound':'#i-mute'); }
  $('sound').addEventListener('click',()=>{soundOn=!soundOn;write('sound',soundOn?'on':'off');if(soundOn)audioReady();if(master)master.gain.setTargetAtTime(soundOn?1:0,audio.currentTime,.009);if(soundOn&&ringState==='playing')noteIndex=-1;soundUI();});
  soundUI();

  // Snake uses the same framebuffer for the title screen and the game itself.
  let gameState='ready',snake=[],dir=[1,0],queued=[1,0],food=[14,4],score=0,best=Math.max(0,parseInt(read('best'),10)||0),gameTimer=0;
  const dirs={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1],up:[0,-1],down:[0,1]};
  function worm(cells,ox,oy,facing,pattern=false){
    cells.forEach(([cx,cy],i)=>{const x=ox+cx*4,y=oy+cy*4;if(i){const px=ox+cells[i-1][0]*4,py=oy+cells[i-1][1]*4;rect(Math.min(x,px)+1,Math.min(y,py)+1,Math.abs(px-x)+1,Math.abs(py-y)+1);}rect(x,y,3,3);if(pattern&&i%2===1)rect(x+1,y+1,1,1,0);});
    const last=cells[cells.length-1],x=ox+last[0]*4,y=oy+last[1]*4;rect(x-1,y-1,5,5);rect(x+1+facing[0],y+(facing[1]>0?2:0),1,1,0);
  }
  function drawGame(){
    if(gameState==='ready'){
      header('ЗМЕЙКА');worm([[0,2],[0,3],[0,4],[1,4],[2,4],[3,4],[3,3],[3,2],[3,1],[4,1],[5,1],[6,1],[6,2],[6,3],[7,3],[8,3],[9,3],[9,2],[10,2]],9,14,[1,0],true);
      rect(65,21,5,1);rect(64,22,7,4);rect(65,26,5,1);rect(66,27,3,1);rect(67,19,1,2);rect(68,18,2,1);rect(65,22,1,1,0);strip('ИГРАТЬ');return;
    }
    header('СЧЁТ '+pad(score));worm(snake,2,11,dir);const x=2+food[0]*4,y=11+food[1]*4;rect(x+1,y,2,1);rect(x,y+1,3,2);rect(x+1,y+3,1,1);
    if(gameState!=='playing'){const s=gameState==='paused'?'ПАУЗА':gameState==='won'?'ПОБЕДА':'КОНЕЦ ИГРЫ',w=s.length*6+7;rect((84-w)/2-2,20,w+4,17,0);rect((84-w)/2,22,w,13);centered(s,25,0);}
  }
  function gameUI(){const labels={ready:'Начать игру',playing:'Пауза',paused:'Продолжить игру',over:'Сыграть снова',won:'Сыграть снова'};$('game-label').textContent=labels[gameState];$('game-action').classList.toggle('playing',gameState==='playing');$('game-reset').hidden=gameState==='ready';$('best').textContent=pad(best);}
  function placeFood(){const free=[];for(let y=0;y<9;y++)for(let x=0;x<20;x++)if(!snake.some(p=>p[0]===x&&p[1]===y))free.push([x,y]);if(!free.length)return false;food=free[Math.floor(Math.random()*free.length)];return true;}
  function schedule(){clearTimeout(gameTimer);if(gameState==='playing')gameTimer=setTimeout(step,Math.max(145,355-score*9));}
  function step(){
    if(mode!=='snake'||gameState!=='playing')return;dir=queued;const head=snake[snake.length-1],x=head[0]+dir[0],y=head[1]+dir[1],eat=x===food[0]&&y===food[1];
    if(x<0||x>=20||y<0||y>=9||snake.slice(eat?0:1).some(p=>p[0]===x&&p[1]===y)){gameState='over';tone(155,.16,.045,'triangle');announce('Игра окончена. Счёт: '+score);gameUI();draw();return;}
    if(!eat)snake.shift();snake.push([x,y]);if(eat){score++;tone(880,.065,.035);if(score>best){best=score;write('best',best);}if(!placeFood()){gameState='won';announce('Победа!');}gameUI();}draw();schedule();
  }
  function startGame(first=[1,0]){dir=first;queued=first;snake=Array.from({length:4},(_,i)=>[9-(3-i)*dir[0],4-(3-i)*dir[1]]);score=0;placeFood();gameState='playing';if(soundOn)audioReady();gameUI();draw();schedule();announce('Игра началась');}
  function pauseGame(){if(gameState==='playing'){clearTimeout(gameTimer);gameState='paused';gameUI();draw();}}
  function gameAction(){if(gameState==='playing')pauseGame();else if(gameState==='paused'){gameState='playing';gameUI();draw();schedule();}else startGame();}
  function resetGame(){clearTimeout(gameTimer);score=0;gameState='ready';gameUI();draw();announce('Игра сброшена');}
  function move(d){if(gameState==='ready'||gameState==='over'||gameState==='won'){startGame(d);return;}if(d[0]!==-dir[0]||d[1]!==-dir[1])queued=d;if(gameState==='paused')gameAction();}
  $('game-action').addEventListener('click',gameAction);$('game-reset').addEventListener('click',resetGame);all('[data-move]').forEach(b=>b.addEventListener('click',()=>{move(dirs[b.dataset.move]);flash(b.dataset.move);}));

  // SMS supports direct typing as well as multi-tap input on the handset.
  const message=$('message');message.value=(read('sms')||'').slice(0,160);
  const ru=[' 0','.,?!1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'];
  const en=[' 0','.,?!1','abc2','def3','ghi4','jkl5','mno6','pqrs7','tuv8','wxyz9'];
  let lang='ru',upper=false,lastTap='',tapTime=0,tapIndex=0,scrollBack=0,savedUntil=0,saveTimer=0;
  function smsLines(){const lines=[''];for(const ch of message.value){if(ch==='\n'){lines.push('');continue;}if([...lines[lines.length-1]].length>=13)lines.push('');lines[lines.length-1]+=ch;}return lines;}
  function drawSMS(){header('SMS');if(performance.now()<savedUntil){centered('СОХРАНЕНО',22);return;}const lines=smsLines();scrollBack=Math.max(0,Math.min(scrollBack,lines.length-3));const end=lines.length-scrollBack,visible=lines.slice(Math.max(0,end-3),end);if(!message.value){text('ВВОД ТЕКСТА',3,15);rect(3,31,5,1);}else{visible.forEach((line,i)=>text(line,3,13+i*8));if(!scrollBack){const x=3+[...visible[visible.length-1]].length*6;if(x<80)rect(x,19+(visible.length-1)*8,4,1);}}rect(2,38,80,1);text(lang==='ru'?'АБВ':'ABC',3,40);const count=message.value.length+'/160';text(count,82-count.length*6,40);}
  function smsUI(){const n=message.value.length;$('sms-count').textContent=n+' / 160';$('sms-save').disabled=!message.value.trim();$('sms-clear').disabled=!n;}
  function changed(note='Набирайте здесь или кнопками телефона.'){savedUntil=0;scrollBack=0;$('sms-note').textContent=note;smsUI();if(mode==='sms')draw();}
  function saveSMS(){if(!message.value.trim())return;lastTap='';const ok=write('sms',message.value);$('sms-note').textContent=ok?'SMS сохранено в этом браузере.':'SMS осталось в памяти эмулятора до закрытия страницы.';savedUntil=performance.now()+1200;draw();clearTimeout(saveTimer);saveTimer=setTimeout(()=>{if(mode==='sms')draw();},1230);tone(720,.07,.03,'triangle');}
  function smsKey(k){
    if(k==='ok'){saveSMS();return;}
    if(k==='up'||k==='down'){scrollBack+=k==='up'?1:-1;draw();return;}
    if(k==='c'){message.value=[...message.value].slice(0,-1).join('');lastTap='';changed();return;}
    if(k==='*'||k==='#'){if(k==='*')lang=lang==='ru'?'en':'ru';else upper=!upper;lastTap='';changed((lang==='ru'?'Русский':'Латиница')+' · '+(upper?'прописные':'строчные')+' буквы');return;}
    if(!/^[0-9]$/.test(k))return;const chars=(lang==='ru'?ru:en)[Number(k)],now=performance.now(),repeat=k===lastTap&&now-tapTime<850;
    if(!repeat&&message.value.length>=160){changed('Достигнут предел: 160 символов.');return;}tapIndex=repeat?(tapIndex+1)%chars.length:0;if(repeat)message.value=message.value.slice(0,-1);
    let c=chars[tapIndex];message.value+=upper?c.toUpperCase():c;lastTap=k;tapTime=now;changed();
  }
  message.addEventListener('input',()=>{lastTap='';changed();});$('sms-save').addEventListener('click',saveSMS);$('sms-clear').addEventListener('click',()=>{message.value='';lastTap='';write('sms','');changed('Текст очищен.');message.focus();});

  // The visualizer follows the pitch and envelope of each note, even on mute.
  const melody=[[659.25,.5],[587.33,.5],[369.99,1],[415.30,1],[554.37,.5],[493.88,.5],[293.66,1],[329.63,1],[493.88,.5],[440,.5],[277.18,1],[329.63,1],[440,3]];
  const starts=[],beat=.405;let total=0;melody.forEach(n=>{starts.push(total);total+=n[1]*beat;});
  let ringState='ready',elapsed=0,origin=0,frame=0,noteIndex=-1,voice=null,lastPaint=-100;
  const atNote=t=>{let i=0;while(i+1<starts.length&&starts[i+1]<=t)i++;return i;};
  const time=t=>'0:'+pad(Math.floor(t));
  function stopVoice(){if(voice){try{voice.stop();}catch{}voice=null;}}
  function drawRing(){
    header('NOKIA TUNE');const idx=atNote(elapsed),p=Math.max(0,Math.min(1,(elapsed-starts[idx])/(beat*melody[idx][1]))),f=melody[idx][0]/100;
    for(let i=0;i<16;i++){const wave=Math.abs(Math.sin(i*.47+f+p*2.7)*.69+Math.sin(i*.95-f)*.31);const levels=ringState==='ready'?[2,3,4,3,2,4,6,5,3,4,7,5,3,4,3,2][i]:1+Math.round(wave*(7-3*p));for(let j=0;j<levels;j++)rect(3+5*i,34-3*j,3,2);}
    strip(ringState==='playing'?'ПАУЗА':ringState==='paused'?'ПРОДОЛЖИТЬ':ringState==='done'?'ПОВТОРИТЬ':'СЛУШАТЬ');
  }
  function ringUI(){const labels={ready:'Слушать рингтон',playing:'Пауза',paused:'Продолжить',done:'Слушать снова'};$('ring-label').textContent=labels[ringState];$('ring-action').classList.toggle('playing',ringState==='playing');$('track-time').textContent=time(ringState==='done'?Math.ceil(total):elapsed)+' / '+time(Math.ceil(total));$('track-progress').style.width=Math.min(100,elapsed/total*100)+'%';}
  function pump(){
    if(ringState!=='playing')return;const now=performance.now();elapsed=Math.min(total,(now-origin)/1000);
    if(elapsed>=total){ringState='done';stopVoice();ringUI();draw();announce('Мелодия завершена');return;}
    const idx=atNote(elapsed);if(idx!==noteIndex){stopVoice();noteIndex=idx;const len=beat*melody[idx][1];voice=tone(melody[idx][0],Math.max(.025,len*.9-(elapsed-starts[idx])),.048);}
    if(now-lastPaint>47){ringUI();draw();lastPaint=now;}frame=requestAnimationFrame(pump);
  }
  function pauseRing(){if(ringState==='playing'){elapsed=Math.min(total,(performance.now()-origin)/1000);ringState='paused';cancelAnimationFrame(frame);stopVoice();ringUI();draw();}}
  function ringAction(){if(ringState==='playing'){pauseRing();return;}if(ringState==='done')elapsed=0;if(soundOn)audioReady();ringState='playing';origin=performance.now()-elapsed*1000;noteIndex=-1;lastPaint=-100;pump();}
  function resetRing(){cancelAnimationFrame(frame);stopVoice();elapsed=0;noteIndex=-1;ringState='ready';ringUI();draw();}
  function seekNote(delta){const idx=Math.max(0,Math.min(melody.length-1,atNote(elapsed)+delta));elapsed=starts[idx];origin=performance.now()-elapsed*1000;noteIndex=-1;stopVoice();if(ringState!=='playing')ringState='paused';ringUI();draw();}
  $('ring-action').addEventListener('click',ringAction);$('ring-reset').addEventListener('click',resetRing);

  function select(next){if(mode===next)return;if(mode==='snake')pauseGame();if(mode==='ring')pauseRing();lastTap='';mode=next;all('[data-mode]').forEach(b=>{const active=b.dataset.mode===mode;b.setAttribute('aria-pressed',String(active));$('panel-'+b.dataset.mode).hidden=!active;});gameUI();smsUI();ringUI();draw();}
  all('[data-mode]').forEach(b=>b.addEventListener('click',()=>select(b.dataset.mode)));
  function flash(k){const b=$('handset').querySelector(`[data-key='${k}']`);if(b){b.classList.add('pressed');setTimeout(()=>b.classList.remove('pressed'),130);}}
  function handKey(k){flash(k);if(mode==='sms'){tone(570+Number(k||0)*0||570,.035,.025,'triangle');smsKey(k);}else if(mode==='snake'){if(dirs[k])move(dirs[k]);else if(k==='ok'||k==='5')gameAction();else if(k==='c')resetGame();}else if(k==='ok'||k==='5')ringAction();else if(k==='c')resetRing();else if(k==='up'||k==='2')seekNote(-1);else if(k==='down'||k==='8')seekNote(1);}
  $('handset').addEventListener('click',e=>{const key=e.target.closest('[data-key]');if(key)handKey(key.dataset.key);});
  $('handset').addEventListener('keydown',e=>{const key=e.target.closest('[data-key]');if(key&&(e.key==='Enter'||e.key===' ')){e.preventDefault();e.stopPropagation();if(!e.repeat)handKey(key.dataset.key);}});
  const guide=$('guide');$('help-open').addEventListener('click',()=>{pauseGame();pauseRing();guide.showModal();});guide.addEventListener('click',e=>{if(e.target===guide){const r=guide.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close();}});
  document.addEventListener('keydown',e=>{
    if(guide.open||e.isComposing)return;
    if(e.target===message){if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();saveSMS();}else if(e.key==='Escape'){message.blur();}return;}
    if(e.altKey||e.metaKey||e.ctrlKey)return;
    const arrows={ArrowUp:'2',ArrowLeft:'4',ArrowRight:'6',ArrowDown:'8'};
    if(arrows[e.key]){e.preventDefault();if(mode==='snake')handKey(arrows[e.key]);else if(e.key==='ArrowUp'||e.key==='ArrowDown')handKey(e.key==='ArrowUp'?'up':'down');return;}
    if((e.key==='Enter'||e.key===' ')&&e.target.closest('button'))return;
    if(e.key==='Enter'||(e.key===' '&&mode!=='sms')){e.preventDefault();if(!e.repeat)handKey('ok');return;}
    if(e.key==='Escape'){e.preventDefault();if(mode==='snake')pauseGame();else if(mode==='ring')pauseRing();return;}
    if(e.key==='Backspace'||(e.key.toLowerCase()==='c'&&mode!=='sms')){e.preventDefault();handKey('c');return;}
    if(/^[0-9*#]$/.test(e.key)){e.preventDefault();handKey(e.key);return;}
    if(mode==='sms'&&e.key.length===1){e.preventDefault();message.focus({preventScroll:true});if(message.value.length<160){message.value+=e.key;lastTap='';changed();}}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseGame();pauseRing();}});
  gameUI();smsUI();ringUI();draw();
})();
