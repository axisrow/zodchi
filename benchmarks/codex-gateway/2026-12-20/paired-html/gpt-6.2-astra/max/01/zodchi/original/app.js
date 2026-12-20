(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const read = (key, fallback = '') => { try { return localStorage.getItem('3310.' + key) ?? fallback; } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem('3310.' + key, value); } catch {} };
  const announce = msg => { $('#announce').textContent = msg; };
  const apps = ['snake','sms','ring'];
  let app = 'snake', menu = false, menuIndex = 0, muted = read('muted') === '1';

  const keyIds = ['1','2','3','4','5','6','7','8','9','*','0','#'];
  const keyLabels = ['. ,','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧'];
  $('#number-pad').innerHTML = keyIds.map((id,i) => {
    const col = i % 3, x = [58,130,202][col], y = 316 + 47 * Math.floor(i / 3) + (col === 1 ? 9 : 0), a = [11,0,-11][col];
    return `<g class='phone-key' role='button' tabindex='0' data-key='${id}' aria-label='Клавиша ${id}' transform='translate(${x} ${y}) rotate(${a})'><use href='#number-key' fill='#19202e' stroke='#1b2330' stroke-width='2.2' transform='translate(0 2.9)'/><use href='#number-key' fill='url(#keycap)' stroke='#8c95a0' stroke-width='1'/><path d='M-26-8Q-15-17 12-12' fill='none' stroke='#fff' stroke-opacity='.7' stroke-width='1.4'/><g fill='#2c3540' font-family='Arial,sans-serif'><text x='-15' y='7' font-size='21' font-weight='600'>${id}</text><text x='8.5' y='4.4' font-size='9.5' font-weight='600' text-anchor='middle'>${keyLabels[i]}</text></g></g>`;
  }).join('');
  function finish(color) { if (!['navy','graphite','berry'].includes(color)) color = 'navy'; $('#handset').dataset.finish = color; $$('[data-color]').forEach(b => b.setAttribute('aria-pressed', b.dataset.color === color)); write('finish',color); }
  $$('[data-color]').forEach(b => b.addEventListener('click',() => finish(b.dataset.color)));
  finish(read('finish','navy'));

  let ac, bus, musicOsc;
  function audioReady() {
    if (muted) return false;
    try { const Audio = window.AudioContext || window.webkitAudioContext; if (!Audio) return false; if (!ac) { ac = new Audio(); bus = ac.createGain(); bus.gain.value = .55; bus.connect(ac.destination); } if (ac.state === 'suspended') ac.resume().catch(() => {}); return true; } catch { return false; }
  }
  function tone(hz, seconds = .055, level = .055, music = false) {
    if (!audioReady()) return; const t = ac.currentTime, len = Math.max(.025,seconds), osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = music ? 'square' : 'triangle'; osc.frequency.value = hz; gain.gain.setValueAtTime(.0001,t); gain.gain.exponentialRampToValueAtTime(level,t + .007); gain.gain.setValueAtTime(level,t + Math.max(.009,len - .025)); gain.gain.exponentialRampToValueAtTime(.0001,t + len); osc.connect(gain); gain.connect(bus); osc.start(t); osc.stop(t + len + .003); if (music) musicOsc = osc;
    osc.onended = () => { osc.disconnect(); gain.disconnect(); if (musicOsc === osc) musicOsc = null; };
  }
  function stopNote() { if (musicOsc) { try { musicOsc.stop(); } catch {} musicOsc = null; } }
  function soundUI() { const b = $('#sound'); b.querySelector('use').setAttribute('href',muted ? '#i-mute' : '#i-sound'); b.querySelector('span').textContent = muted ? 'Звук выкл.' : 'Звук вкл.'; b.setAttribute('aria-label',muted ? 'Включить звук' : 'Выключить звук'); b.setAttribute('aria-pressed',!muted); b.title = b.getAttribute('aria-label'); }
  $('#sound').addEventListener('click',() => { muted = !muted; write('muted',muted ? '1' : '0'); if (!muted) audioReady(); if (bus) bus.gain.setTargetAtTime(muted ? 0 : .55,ac.currentTime,.008); if (muted) stopNote(); else if (ring.playing) ring.note = -1; else tone(660,.045); soundUI(); }); soundUI();

  const font = {'0':'75557','1':'26227','2':'71747','3':'71717','4':'55711','5':'74717','6':'74757','7':'71122','8':'75757','9':'75717',A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34753',H:'55755',I:'72227',J:'11152',K:'55655',L:'44447',M:'hrlhh',N:'9db99',O:'75557',P:'65644',Q:'75573',R:'65655',S:'34716',T:'72222',U:'55557',V:'55552',W:'hhlrh',X:'55255',Y:'55222',Z:'71247','Б':'74656','Г':'74444','Д':'6aaf9','Ж':'llela','З':'61216','И':'99bd9','Й':'629b9','Л':'35555','П':'75555','Ф':'2fbf2','Ц':'aaaf1','Ч':'55711','Ш':'llllv','Щ':'lllv1','Ъ':'c4646','Ы':'89d9d','Ь':'44656','Э':'61716','Ю':'lrvrl','Я':'35355',' ': '00000','.':'00002',',':'00024','!':'22202','?':'61202',':':'02020','-':'00700','/':'11244','+':'02720','#':'afa fa'.replace(/ /g,''),'*':'05250','(':'24442',')':'21112','_':'00007'};
  const same = {'А':'A','В':'B','Е':'E','Ё':'E','К':'K','М':'M','Н':'H','О':'O','Р':'P','С':'C','Т':'T','У':'Y','Х':'X'}; Object.entries(same).forEach(([a,b]) => font[a] = font[b]);
  const glyphs = {}; Object.entries(font).forEach(([c,s]) => { const rows = [...s].map(v => parseInt(v,32)); glyphs[c] = {rows,w:Math.max(3,Math.max(...rows).toString(2).length)}; });
  const glyph = c => glyphs[c.toUpperCase()] || glyphs['?'];
  const lcd = $('#lcd'), ctx = lcd.getContext('2d'), ink = '#303d25', pale = '#b3c18d'; ctx.imageSmoothingEnabled = false;
  function box(x,y,w,h,color = ink) { ctx.fillStyle = color; ctx.fillRect(x,y,w,h); }
  function pixels(c,fn) { const g = glyph(c); g.rows.forEach((bits,y) => { for (let x=0;x<g.w;x++) if (bits & (1 << (g.w - 1 - x))) fn(x,y); }); return g.w; }
  function print(str,x,y,color = ink) { for (const c of str) x += pixels(c,(a,b) => box(x+a,y+b,1,1,color)) + 1; }
  function width(str) { return [...str].reduce((v,c) => v+glyph(c).w+1,0)-1; }
  function centered(str,y,color) { print(str,Math.floor((84-width(str))/2),y,color); }
  function lcdTop(title, count = '') { box(1,4,2,2); box(4,2,2,4); box(7,0,2,6); print(title,12,1); if (count) print(count,68-width(count),1); box(72,1,10,5); box(82,2,1,3); box(73,2,8,3,pale); box(74,2,2,3); box(77,2,3,3); box(0,8,84,1,'rgba(48,61,37,.55)'); }
  function lcdFoot(label) { box(0,39,84,1,'rgba(48,61,37,.55)'); centered(label,42); box(1,43,3,1); box(80,43,3,1); }
  function digits(id,n) { const el = $(id), s = String(n).padStart(3,'0'); let path = '', offset = 0; for (const c of s) offset += pixels(c,(x,y) => { path += `M${offset+x},${y}h.91v.91h-.91z`; })+1; el.setAttribute('viewBox',`0 0 ${offset-1} 5`); el.style.aspectRatio = `${offset-1}/5`; el.setAttribute('aria-label',String(n)); el.innerHTML = `<path d='${path}'/>`; }

  const COLS = 26, ROWS = 9, dirs = {up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
  const game = {phase:'ready',body:[],food:[21,4],dir:'right',queue:[],score:0,best:Math.max(0,parseInt(read('record','0'),10)||0),timer:0};
  function seedGame() { clearInterval(game.timer); game.phase = 'ready'; game.score = 0; game.dir = 'right'; game.queue = []; game.food = [21,4]; game.body = [[15,4],[14,4],[13,4],[13,3],[13,2],[12,2],[11,2],[10,2],[9,2],[8,2],[8,3],[8,4],[8,5],[8,6],[7,6],[6,6],[5,6],[4,6]]; }
  function gameUI() { const phases = {ready:['Готова','Начать игру'],playing:['В игре','Пауза'],paused:['Пауза','Продолжить'],over:['Конец игры','Играть снова'],won:['Победа','Играть снова']}; const [status,label] = phases[game.phase]; $('#game-state span').textContent = status; $('#game-action span').textContent = label; $('#game-action use').setAttribute('href',game.phase === 'playing' ? '#i-pause' : '#i-play'); $('#game-reset').hidden = game.phase === 'ready'; digits('#score-digits',game.score); digits('#best-digits',game.best); draw(); }
  function playGame() { menu = false; if (['over','won'].includes(game.phase)) seedGame(); clearInterval(game.timer); game.phase = 'playing'; game.timer = setInterval(step,240); gameUI(); }
  function pauseGame() { if (game.phase !== 'playing') return; clearInterval(game.timer); game.phase = 'paused'; gameUI(); }
  function toggleGame() { menu = false; if (game.phase === 'playing') pauseGame(); else playGame(); }
  function steer(d) { menu = false; if (game.phase === 'ready') playGame(); if (game.phase !== 'playing') return; const prev = dirs[game.queue.at(-1) || game.dir], next = dirs[d]; if (game.queue.length < 2 && prev[0]*next[0]+prev[1]*next[1] === 0) game.queue.push(d); }
  function finishGame(won) { clearInterval(game.timer); game.phase = won ? 'won' : 'over'; tone(won ? 880 : 145,.19); announce((won ? 'Победа. ' : 'Игра окончена. ')+'Счёт: '+game.score); gameUI(); }
  function step() { if (game.phase !== 'playing') return; game.dir = game.queue.shift() || game.dir; const v = dirs[game.dir], x = game.body[0][0]+v[0], y = game.body[0][1]+v[1]; const eat = x === game.food[0] && y === game.food[1]; const occupied = eat ? game.body : game.body.slice(0,-1);
    if (x < 0 || y < 0 || x >= COLS || y >= ROWS || occupied.some(p => p[0] === x && p[1] === y)) { finishGame(false); return; }
    game.body.unshift([x,y]); if (!eat) game.body.pop(); else { game.score += 10; if (game.score > game.best) { game.best = game.score; write('record',String(game.best)); } tone(790,.065); const free = []; for (let j=0;j<ROWS;j++) for (let i=0;i<COLS;i++) if (!game.body.some(p => p[0] === i && p[1] === j)) free.push([i,j]); if (!free.length) { finishGame(true); return; } game.food = free[Math.floor(Math.random()*free.length)]; gameUI(); } draw();
  }
  function gameLCD() { lcdTop('ЗМЕЙКА',String(game.score).padStart(3,'0')); for (let y=0;y<ROWS;y++) for (let x=0;x<COLS;x++) box(4+x*3,11+y*3,1,1,'rgba(48,61,37,.12)');
    for (const [x,y,dx,dy] of [[1,10,1,1],[82,10,-1,1],[1,37,1,-1],[82,37,-1,-1]]) { box(x,y,dx*3,1); box(x,y,1,dy*3); }
    game.body.forEach(([x,y],i) => { const a=3+x*3,b=11+y*3; box(a,b,3,3); if (i>0 && i%2) box(a+1,b+1,1,1,'#76865e'); }); const [hx,hy] = game.body[0], dx = dirs[game.dir][0]; box(3+hx*3+(dx<0?0:2),11+hy*3,1,1,pale);
    const a=3+game.food[0]*3,b=11+game.food[1]*3; box(a-1,b,5,2); box(a,b+2,3,2); box(a+1,b-2,1,2); box(a+2,b-2,1,1);
    const note = {paused:'ПАУЗА',over:'ИГРА ОКОНЧЕНА',won:'ПОБЕДА'}[game.phase]; if (note) { const w=width(note)+8,x=Math.floor((84-w)/2); box(x,17,w,14); box(x+1,18,w-2,12,pale); centered(note,21); } lcdFoot({ready:'ИГРАТЬ',playing:'ПАУЗА',paused:'ПРОДОЛЖИТЬ',over:'ЕЩЁ РАЗ',won:'ЕЩЁ РАЗ'}[game.phase]);
  }

  const msg = $('#message'); let draft = read('draft').slice(0,160), sent = [], smsOffset = 0, caps = false, tap = null, sentUntil = 0;
  try { const data = JSON.parse(read('sent','[]')); if (Array.isArray(data)) sent = data.filter(x => typeof x === 'string').slice(0,20); } catch {} msg.value = draft;
  function outboxUI() { $('#sent-count').textContent = sent.length; const list = $('#sent-list'); list.replaceChildren(); for (const text of sent.length ? sent : ['Сообщений пока нет']) { const li=document.createElement('li'); li.textContent=text; list.appendChild(li); } }
  function syncDraft(value) { draft = value.slice(0,160); if (msg.value !== draft) msg.value = draft; write('draft',draft); $('#char-count').textContent = `${draft.length} / 160`; $('#send-sms').disabled = !draft.trim(); smsOffset = 0; sentUntil = 0; draw(); }
  function sendSMS() { if (!draft.trim()) return; menu=false; sent.unshift(draft); sent=sent.slice(0,20); write('sent',JSON.stringify(sent)); tap=null; syncDraft(''); outboxUI(); sentUntil=Date.now()+1800; tone(830,.1); draw(); announce('Сообщение сохранено в исходящих эмулятора'); setTimeout(() => { if (app === 'sms') draw(); },1850); }
  msg.addEventListener('input',() => { menu=false; tap=null; syncDraft(msg.value); }); msg.addEventListener('keydown',e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); sendSMS(); } }); $('#send-sms').addEventListener('click',sendSMS);
  const letters = {'0':' ','1':'.,!?1','2':'abc2','3':'def3','4':'ghi4','5':'jkl5','6':'mno6','7':'pqrs7','8':'tuv8','9':'wxyz9','*':'*+-/'};
  function smsKey(k) { if (k === 'ok') { sendSMS(); return; } if (k === 'c') { if (draft) { tap=null; syncDraft([...draft].slice(0,-1).join('')); } else openMenu(); return; } if (k === 'up' || k === 'down') { smsOffset = Math.max(0,Math.min(Math.max(0,lines(draft).length-4),smsOffset+(k === 'up' ? 1 : -1))); draw(); return; } if (k === '#') { caps=!caps; tap=null; draw(); return; }
    const set = letters[k]; if (!set) return; const now=Date.now(), again=k !== '0' && tap && tap.key === k && now-tap.time<900, i=again ? (tap.i+1)%set.length : 0; if (!again && draft.length>=160) return; const ch=caps?set[i].toUpperCase():set[i]; syncDraft((again?draft.slice(0,-1):draft)+ch); tap={key:k,i,time:now}; tone(410 + (Number(k)||0)*27,.035,.025);
  }
  function lines(str) { const out=['']; for (const c of str) { if (c === '\n') { out.push(''); continue; } const i = out.length-1; if (width(out[i]+c)>79) out.push(c); else out[i]+=c; } return out; }
  function smsLCD() { lcdTop('SMS',String(draft.length)); if (Date.now()<sentUntil) { centered('СООБЩЕНИЕ',15); centered('В ИСХОДЯЩИХ',24); lcdFoot('ГОТОВО'); return; } const text=lines(draft), end = Math.max(1,text.length-smsOffset), visible=text.slice(Math.max(0,end-4),end); visible.forEach((s,i) => print(s,2,11+7*i)); if (!smsOffset) { const last=visible.at(-1)||''; box(Math.min(81,Math.max(2,width(last)+4)),11+(visible.length-1)*7,1,5); } if (!draft) print(caps?'ABC':'abc',66,32,'#75845f'); lcdFoot(draft.trim()?'ОТПРАВИТЬ':'СООБЩЕНИЕ'); }

  const melody=[[659.25,1],[587.33,1],[369.99,2],[415.30,2],[554.37,1],[493.88,1],[293.66,2],[329.63,2],[493.88,1],[440,1],[277.18,2],[329.63,2],[440,5]];
  let duration=0; const notes=melody.map(([hz,u]) => { const from=duration; duration+=u*205; return {hz,from,to:duration}; }); const ring={playing:false,pos:0,start:0,note:-1,frame:0,last:0};
  const meter=$('#equalizer'); for (let i=0;i<32;i++) meter.appendChild(document.createElement('i')); const bars=[...meter.children];
  function levels(n) { const idx=Math.max(0,notes.findIndex(note=>note.to>ring.pos)), note=notes[idx], fraction=Math.max(0,Math.min(1,(ring.pos-note.from)/(note.to-note.from))); return Array.from({length:n},(_,i) => { const x=i/(n-1), peak=(note.hz-250)/650+.12; if (!ring.playing) return .14+.44*Math.pow(Math.sin(x*5.7+.3),2)*(.55+.45*Math.pow(Math.sin(i*1.72),2)); return Math.min(1,.12+(1-.72*fraction)*(.85*Math.exp(-Math.pow((x-peak)*4.5,2))+.4*Math.exp(-Math.pow((x-peak*.43)*7,2)))*(.74+.26*Math.cos(i*1.5+ring.pos/83))); }); }
  const clock = n => '0:'+String(n).padStart(2,'0');
  function ringFrameUI() { const lv=levels(bars.length); bars.forEach((b,i)=>b.style.height=(Math.max(1,Math.round(lv[i]*9))*5-1)+'px'); $('#track-progress').style.width=(ring.pos/duration*100)+'%'; $('#track-clock').textContent=clock(ring.pos>=duration?Math.ceil(duration/1000):Math.floor(ring.pos/1000))+' / '+clock(Math.ceil(duration/1000)); if (app==='ring') draw(); }
  function ringUI() { $('#ring-action use').setAttribute('href',ring.playing?'#i-pause':'#i-play'); $('#ring-action span').textContent=ring.playing?'Пауза':ring.pos>=duration?'Ещё раз':ring.pos>0?'Продолжить':'Воспроизвести'; $('#ring-status').textContent=ring.playing?'Воспроизведение мелодии':ring.pos>=duration?'Мелодия завершена':ring.pos>0?'Воспроизведение приостановлено':'Мелодия готова к воспроизведению'; ringFrameUI(); }
  function ringTick(now) { if (!ring.playing) return; ring.pos=Math.max(0,Math.min(duration,now-ring.start)); if (ring.pos>=duration) { ring.playing=false; ring.note=-1; stopNote(); ringUI(); return; } const i=notes.findIndex(n=>n.to>ring.pos); if (i!==ring.note) { ring.note=i; stopNote(); const ms=notes[i].to-ring.pos-30; if (ms>15) tone(notes[i].hz,ms/1000,.054,true); } if (now-ring.last>40) { ring.last=now; ringFrameUI(); } ring.frame=requestAnimationFrame(ringTick); }
  function pauseRing() { if (!ring.playing) return; ring.pos=Math.min(duration,performance.now()-ring.start); ring.playing=false; cancelAnimationFrame(ring.frame); stopNote(); ringUI(); }
  function playRing() { menu=false; audioReady(); if (ring.pos>=duration) ring.pos=0; ring.note=-1; ring.start=performance.now()-ring.pos; ring.playing=true; ringUI(); ringTick(performance.now()); }
  function toggleRing() { menu=false; if (ring.playing) pauseRing(); else playRing(); }
  function resetRing() { const resume=ring.playing; pauseRing(); ring.pos=0; ring.note=-1; menu=false; if (resume) playRing(); else ringUI(); }
  function ringLCD() { lcdTop('РИНГТОН'); print('NOKIA TUNE',2,11); levels(20).forEach((v,i)=>{ const h=Math.max(1,Math.round(v*6)); for (let j=0;j<h;j++) box(2+i*4,35-j*3,3,2); }); lcdFoot(ring.playing?'ПАУЗА':'СЛУШАТЬ'); }
  $('#ring-action').addEventListener('click',toggleRing); $('#ring-reset').addEventListener('click',resetRing);

  function draw() { ctx.clearRect(0,0,84,48); if (menu) { lcdTop('МЕНЮ'); ['ЗМЕЙКА','СООБЩЕНИЯ','РИНГТОН'].forEach((s,i)=>{const y=11+9*i; if (i===menuIndex) box(0,y-1,84,8); print(String(i+1),2,y,i===menuIndex?pale:ink); print(s,10,y,i===menuIndex?pale:ink); }); lcdFoot('ВЫБРАТЬ'); } else if (app==='snake') gameLCD(); else if (app==='sms') smsLCD(); else ringLCD(); }
  function selectApp(name) { if (!apps.includes(name)) return; if (name!==app) { pauseGame(); pauseRing(); } app=name; menu=false; tap=null; $$('[data-app]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.app===app)); apps.forEach(a=>$('#'+a+'-panel').hidden=a!==app); if (app==='snake') gameUI(); else if (app==='ring') ringUI(); else draw(); lcd.setAttribute('aria-label','Пиксельный экран: '+{snake:'Змейка',sms:'Сообщения',ring:'Рингтон'}[app]); }
  function openMenu() { pauseGame(); pauseRing(); menuIndex=apps.indexOf(app); menu=true; draw(); }
  $$('[data-app]').forEach(b=>b.addEventListener('click',()=>selectApp(b.dataset.app)));
  const dirKey={up:'2',left:'4',down:'8',right:'6'}, numDir={'2':'up','4':'left','8':'down','6':'right'};
  function flash(k) { const b=$(`[data-key='${k}']`); if (b) { b.classList.add('hit'); setTimeout(()=>b.classList.remove('hit'),115); } }
  function phoneKey(k) { flash(k); if (menu) { if (k==='up'||k==='down'||k==='8') menuIndex=(menuIndex+(k==='up'?2:1))%3; else if (k==='ok'||k==='5') return selectApp(apps[menuIndex]); else if (['1','2','3'].includes(k)) return selectApp(apps[Number(k)-1]); else if (k==='c') menu=false; draw(); return; } if (app==='sms') { smsKey(k); return; } if (k==='c') { openMenu(); return; } if (app==='snake') { if (k==='ok'||k==='5') toggleGame(); else if (numDir[k]||k==='up'||k==='down') steer(numDir[k]||k); } else if (k==='ok'||k==='5') toggleRing(); else if (k==='up'||k==='down') resetRing(); }
  $('#phone-svg').addEventListener('click',e=>{const key=e.target.closest('[data-key]'); if(key) phoneKey(key.dataset.key);});
  $('#phone-svg').addEventListener('keydown',e=>{const key=e.target.closest('[data-key]'); if(key&&(e.key==='Enter'||e.key===' ')) { e.stopPropagation(); e.preventDefault(); if (!e.repeat) phoneKey(key.dataset.key); }});
  $('#game-action').addEventListener('click',toggleGame); $('#space-key').addEventListener('click',toggleGame); $('#game-reset').addEventListener('click',()=>{seedGame(); playGame();}); $$('[data-dir]').forEach(b=>b.addEventListener('click',()=>{flash(dirKey[b.dataset.dir]); steer(b.dataset.dir);}));
  document.addEventListener('keydown',e=>{
    if (e.altKey||e.ctrlKey||e.metaKey||e.target.closest('textarea,input,select,[contenteditable=true]')) return;
    const k=e.key, control=e.target.closest('button,summary'), arrow={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[k];
    if (menu) { if (arrow || k==='Enter'||k==='Escape'||['1','2','3'].includes(k)) { e.preventDefault(); phoneKey(arrow || (k==='Enter'?'ok':k==='Escape'?'c':k)); } return; }
    if (k==='Escape') { e.preventDefault(); openMenu(); return; }
    if (app==='snake'&&(arrow||numDir[k])) { e.preventDefault(); const d=arrow||numDir[k]; flash(dirKey[d]); steer(d); return; }
    if (k===' '||k==='Enter') { if (control && !(k===' '&&app==='snake'&&game.phase==='playing')) return; e.preventDefault(); if (!e.repeat) phoneKey('ok'); return; }
    if (app==='sms' && k==='Backspace') { e.preventDefault(); phoneKey('c'); } else if (app==='sms' && k.length===1 && !control) { menu=false; tap=null; syncDraft(draft+k); } else if (keyIds.includes(k)) phoneKey(k);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseGame();pauseRing();}});
  seedGame(); outboxUI(); syncDraft(draft); ringUI(); selectApp('snake');
})();
