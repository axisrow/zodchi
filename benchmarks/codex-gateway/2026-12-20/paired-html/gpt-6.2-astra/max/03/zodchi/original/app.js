(() => {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const read = (key, fallback) => { try { const s = localStorage.getItem('3310.' + key); return s === null ? fallback : JSON.parse(s); } catch { return fallback; } };
  const store = (key, value) => { try { localStorage.setItem('3310.' + key, JSON.stringify(value)); } catch {} };
  const linkIcon = (id, name) => $(id).setAttribute('href', '#i-' + name);
  let mode = 'snake';

  // Moulded keys are independent controls on the same drawing as the handset.
  const cap = d => `<path d='${d}' transform='translate(0 2.7)' fill='#394657' stroke='#202b3b' stroke-width='2.8'/><path d='${d}' fill='url(#keymetal)' stroke='#869298' stroke-width='1'/>`;
  const key = (k, title, transform, drawing, width = 64) => `<g class='phonekey' role='button' tabindex='0' data-key='${k}' aria-label='${title}' transform='${transform}'><title>${title}</title><rect x='${-width / 2}' y='-20' width='${width}' height='41' fill='transparent'/><g class='travel'>${drawing}</g></g>`;
  const oval = 'M-28-3C-28-12-17-14-1-14C16-14 28-12 28-3C28 6 14 13 0 14C-15 14-28 7-28-3Z';
  let keys = key('ok', 'Центральная клавиша — выбрать', 'translate(120 237)', cap('M-38-9C-34-16-22-12 0-12C22-12 34-16 38-9C41-3 31 8 17 13Q0 20-17 13C-31 8-41-3-38-9Z') + `<path d='M-14-2Q0 1 14-2' fill='none' stroke='#9ad9ef' stroke-width='5.3' stroke-linecap='round'/><path d='M-14-2.8Q0 .2 14-2.8' fill='none' stroke='#347aab' stroke-width='2.8' stroke-linecap='round'/>`, 82);
  keys += key('c', 'C — назад или удалить', 'translate(52 243) rotate(33)', cap('M-23-6C-20-15-6-14 11-11C24-9 28-1 22 6C15 14-4 14-17 9Q-27 4-23-6Z') + `<text x='0' y='5.5' text-anchor='middle' font-family='Arial,sans-serif' font-size='15' font-weight='700' fill='#374657'>C</text>`, 54);
  const rocker = cap('M-26-5C-24-13-14-14 0-13C14-13 25-11 27-4C30 5 17 12 1 13C-15 13-27 7-26-5Z');
  keys += `<g transform='translate(186 243) rotate(-34)'>${rocker}<path d='M0-10v20' stroke='#a2acae'/>` + key('down', 'Стрелка вниз', 'translate(-13 0)', `<path d='m-5-2 5 5 5-5' fill='none' stroke='#354454' stroke-width='2'/>`, 26) + key('up', 'Стрелка вверх', 'translate(13 0)', `<path d='m-5 2 5-5 5 5' fill='none' stroke='#354454' stroke-width='2'/>`, 26) + '</g>';
  const legends = ['• •', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz', '+', '␣', '⇧'];
  '123456789*0#'.split('').forEach((k, i) => {
    const col = i % 3, x = [53, 120, 187][col], y = 297 + Math.floor(i / 3) * 44 + (col === 1 ? 8 : 0);
    const labels = `<path d='M-22-7Q-12-13 9-11' fill='none' stroke='#ffffffad' stroke-width='1.4'/><g fill='#2c3a49' font-family='Arial,sans-serif'><text x='-14' y='5.8' font-size='18.5' font-weight='700'>${k}</text><text x='7.5' y='3.5' text-anchor='middle' font-size='8.5' font-weight='650'>${legends[i]}</text></g>`;
    keys += key(k, 'Клавиша ' + k, `translate(${x} ${y}) rotate(${[12, 0, -12][col]})`, cap(oval) + labels);
  });
  $('#physical-keys').innerHTML = keys;
  $('#speaker-grill').innerHTML = Array.from({length: 6}, (_, i) => `<rect x='${99 + i * 7.15}' y='30.5' width='4.6' height='8.6' rx='2.1' fill='#1d283b' stroke='#8692a7' stroke-width='.8'/><rect x='${99.6 + i * 7.15}' y='31.1' width='3.4' height='6.6' rx='1.6' fill='#111a28'/>`).join('');
  function finish(color) { if (!['indigo', 'graphite', 'wine'].includes(color)) color = 'indigo'; $('#stage').dataset.finish = color; $$('[data-case]').forEach(b => b.setAttribute('aria-pressed', b.dataset.case === color)); store('finish', color); }
  $$('[data-case]').forEach(b => b.addEventListener('click', () => finish(b.dataset.case))); finish(read('finish', 'indigo'));

  // Five by seven dot characters keep the 84 by 48 display genuinely low resolution.
  const font = {
    '0':[14,17,19,21,25,17,14],'1':[4,12,4,4,4,4,14],'2':[14,17,1,2,4,8,31],'3':[30,1,1,14,1,1,30],'4':[2,6,10,18,31,2,2],'5':[31,16,16,30,1,1,30],'6':[6,8,16,30,17,17,14],'7':[31,1,2,4,8,8,8],'8':[14,17,17,14,17,17,14],'9':[14,17,17,15,1,2,12],
    A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,15],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
    Б:[31,16,16,30,17,17,30],Г:[31,16,16,16,16,16,16],Д:[6,10,10,10,10,31,17],Ё:[10,0,31,16,30,16,31],Ж:[21,21,14,4,14,21,21],З:[14,17,1,6,1,17,14],И:[17,17,19,21,25,17,17],Й:[10,4,17,19,21,25,17],Л:[7,9,9,9,9,9,17],П:[31,17,17,17,17,17,17],У:[17,17,17,15,1,2,12],Ф:[4,14,21,21,14,4,4],Ц:[18,18,18,18,18,31,1],Ч:[17,17,17,15,1,1,1],Ш:[21,21,21,21,21,21,31],Щ:[21,21,21,21,21,31,1],Ъ:[24,8,8,14,9,9,14],Ы:[17,17,17,29,21,21,29],Ь:[16,16,16,30,17,17,30],Э:[14,17,1,15,1,17,14],Ю:[18,21,21,29,21,21,18],Я:[15,17,17,15,5,9,17],
    ' ':[0,0,0,0,0,0,0],'?':[14,17,1,2,4,0,4],'!':[4,4,4,4,4,0,4],'.':[0,0,0,0,0,0,4],',':[0,0,0,0,0,4,8],':':[0,4,0,0,4,0,0],';':[0,4,0,0,4,4,8],'-':[0,0,0,31,0,0,0],'+':[0,4,4,31,4,4,0],'/':[1,1,2,4,8,16,16],'(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],'#':[10,31,10,10,31,10,0],'*':[0,21,14,31,14,21,0]
  };
  Object.entries({А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X'}).forEach(([a,b]) => font[a] = font[b]);
  function dots(txt, put) { Array.from(String(txt).toUpperCase()).forEach((ch, i) => { (font[ch] || font['?']).forEach((row, y) => { for (let x = 0; x < 5; x++) if (row & (16 >> x)) put(i * 6 + x, y); }); }); }
  function digits(el, n) { const txt = String(n).padStart(3, '0'); let path = ''; dots(txt, (x,y) => path += `M${x} ${y}h.93v.93h-.93z`); el.innerHTML = `<span class='sr-only'>${txt}</span><svg class='matrix-num' viewBox='0 0 ${txt.length * 6 - 1} 7' width='${(txt.length * 6 - 1) * 3.42}' aria-hidden='true'><path d='${path}'/></svg>`; }
  const lcd = $('#lcd'), ctx = lcd.getContext('2d'), ink = '#34462e';
  function pixelText(txt, x, y, color = ink) { ctx.fillStyle = color; dots(txt, (a,b) => ctx.fillRect(x+a, y+b, 1, 1)); }
  function topLine(title, value = '') {
    ctx.fillStyle = ink; for (let i=0;i<4;i++) ctx.fillRect(1+i*3, 7-i*2, 2, 2+i*2);
    pixelText(title, 15, 1); if (value) pixelText(value, value.length > 2 ? 49 : 55, 1);
    ctx.fillRect(70, 2, 12, 6); ctx.clearRect(71, 3, 10, 4); for(let i=0;i<3;i++)ctx.fillRect(72+i*3, 3, 2, 4); ctx.fillRect(82, 4, 2, 2);
    ctx.fillStyle = '#7e9065'; for (let x=0;x<84;x+=2) ctx.fillRect(x,10,1,1);
  }

  let soundOn = read('sound', true) !== false, volume = clamp(Number(read('volume', 60)) || 0, 0, 100), audio = null, master = null;
  function applyGain() { if (master) master.gain.setTargetAtTime(soundOn ? .13 * volume / 100 : 0, audio.currentTime, .008); }
  function audioReady() { try { if (!audio) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; audio = new C(); master = audio.createGain(); master.gain.value = soundOn ? .13 * volume / 100 : 0; const filter = audio.createBiquadFilter(); filter.type='lowpass'; filter.frequency.value=2900; master.connect(filter); filter.connect(audio.destination); } if (audio.state === 'suspended') audio.resume().catch(() => {}); } catch {} }
  function beep(freq, len = .055, level = .42, wave = 'triangle') { if (!soundOn || !volume) return null; audioReady(); if (!master) return null; try { const t = audio.currentTime, osc = audio.createOscillator(), env = audio.createGain(); osc.type = wave; osc.frequency.value=freq; env.gain.setValueAtTime(.0001,t); env.gain.exponentialRampToValueAtTime(level,t+.006); env.gain.setValueAtTime(level,t+Math.max(.009,len-.018)); env.gain.exponentialRampToValueAtTime(.0001,t+len); osc.connect(env); env.connect(master); osc.start(t); osc.stop(t+len+.01); osc.onended=()=>{osc.disconnect();env.disconnect();}; return osc; } catch { return null; } }
  function soundUI() { $('#sound').setAttribute('aria-pressed',soundOn); $('#sound-label').textContent = soundOn ? 'Звук вкл.' : 'Звук выкл.'; linkIcon('#sound-icon', soundOn ? 'sound' : 'mute'); applyGain(); }
  $('#sound').onclick = () => { soundOn = !soundOn; store('sound',soundOn); if(soundOn)audioReady(); soundUI(); if(soundOn && !ringPlaying)beep(740,.06); };

  const W=20,H=8, vectors={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
  const sample = [[13,4],[12,4],[11,4],[10,4],[10,3],[10,2],[10,1],[9,1],[8,1],[7,1],[6,1],[6,2],[6,3],[6,4],[6,5],[5,5],[4,5],[3,5],[2,5]];
  let game='ready', body=[], food=[17,3], vec=[1,0], turns=[], timer=0, score=0, best=clamp(Math.floor(Number(read('best',0))||0),0,W*H);
  function gameUI() { $('#game-state').dataset.state=game; $('#game-state').textContent=({ready:'Готово',playing:'Идёт игра',paused:'Пауза',lost:'Игра окончена',won:'Победа'})[game]; $('#game-action-label').textContent=({ready:'Начать игру',playing:'Пауза',paused:'Продолжить',lost:'Сыграть снова',won:'Сыграть снова'})[game]; linkIcon('#game-icon',game==='playing'?'pause':'play'); $('#restart').hidden=game==='ready'; digits($('#score'),score); digits($('#best'),best); drawLCD(); }
  function schedule() { clearTimeout(timer); if(game==='playing')timer=setTimeout(stepGame,Math.max(120,270-score*6)); }
  function startGame(dir=[1,0]) { clearTimeout(timer); game='playing'; score=0; vec=dir.slice(); turns=[]; body=Array.from({length:4},(_,i)=>[7-dir[0]*i,4-dir[1]*i]); food=[14,4]; beep(523,.07); gameUI(); schedule(); }
  function pauseGame() { if(game!=='playing')return; clearTimeout(timer); game='paused'; gameUI(); }
  function toggleGame() { if(game==='playing')pauseGame(); else if(game==='paused'){game='playing';gameUI();schedule();} else startGame(); }
  function backGame() { if(game==='playing')pauseGame(); else { clearTimeout(timer); game='ready'; score=0; turns=[]; gameUI(); } }
  function steer(dir) { if(!vectors[dir])return; const next=vectors[dir]; if(game!=='playing'&&game!=='paused'){startGame(next);return;} if(game==='paused')toggleGame(); const last=turns.length?turns[turns.length-1]:vec; if(turns.length<2 && !(last[0]===-next[0]&&last[1]===-next[1]) && !(last[0]===next[0]&&last[1]===next[1]))turns.push(next); }
  function stepGame() {
    if(game!=='playing')return; if(turns.length)vec=turns.shift(); const next=[body[0][0]+vec[0],body[0][1]+vec[1]], eating=next[0]===food[0]&&next[1]===food[1];
    if(next[0]<0||next[1]<0||next[0]>=W||next[1]>=H||body.slice(0,eating?body.length:-1).some(p=>p[0]===next[0]&&p[1]===next[1])){game='lost';beep(147,.23,.55,'square');gameUI();return;}
    body.unshift(next); if(!eating)body.pop(); else { score++; if(score>best){best=score;store('best',best);} beep(880,.09,.38,'square'); const free=[]; for(let y=0;y<H;y++)for(let x=0;x<W;x++)if(!body.some(p=>p[0]===x&&p[1]===y))free.push([x,y]); if(!free.length){game='won';gameUI();return;} food=free[Math.floor(Math.random()*free.length)]; gameUI(); } drawLCD(); schedule();
  }
  function paintGame() {
    topLine('ЗМЕЙКА',String(score%100).padStart(2,'0')); ctx.fillStyle='#84946c'; ctx.fillRect(0,12,84,1);ctx.fillRect(0,46,84,1);ctx.fillRect(0,13,1,33);ctx.fillRect(83,13,1,33);
    const s=game==='ready'?sample:body, f=game==='ready'?[17,3]:food;ctx.fillStyle=ink;
    s.forEach(([a,b],i)=>{const x=2+a*4,y=14+b*4;ctx.fillRect(x,y,i?3:4,i?3:4);if(i){const p=s[i-1];if(p[0]!==a)ctx.fillRect(3+Math.min(a,p[0])*4,y+1,4,1);else ctx.fillRect(x+1,15+Math.min(b,p[1])*4,1,4);}});
    if(s.length){const d=game==='ready'?[1,0]:vec;ctx.clearRect(2+s[0][0]*4+(d[0]===1?2:1),14+s[0][1]*4+(d[1]===1?2:1),1,1);}
    const fx=2+f[0]*4,fy=14+f[1]*4;ctx.fillRect(fx,fy+1,4,2);ctx.fillRect(fx+1,fy,2,4);ctx.fillRect(fx+3,fy-1,1,1);
    if(['paused','lost','won'].includes(game)){const txt=game==='paused'?'ПАУЗА':game==='won'?'ПОБЕДА':'КОНЕЦ ИГРЫ', w=txt.length*6+5,x=Math.floor((84-w)/2);ctx.fillStyle=ink;ctx.fillRect(x,22,w,14);ctx.fillStyle='#bbcb99';ctx.fillRect(x+1,23,w-2,12);pixelText(txt,x+3,25);}
  }
  $('#game-action').onclick=toggleGame; $('#restart').onclick=()=>startGame(); $$('[data-dir]').forEach(b=>b.onclick=()=>{flash(({up:'2',left:'4',right:'6',down:'8'})[b.dataset.dir]);steer(b.dataset.dir);});

  const area=$('#message'), alphabets=['АБВ','ABC','123']; let layout=0, tap=null, saved=read('messages',[]), savedNotice=false, noticeTimer=0;
  if(!Array.isArray(saved))saved=[]; saved=saved.filter(t=>typeof t==='string').slice(0,20); area.value=String(read('draft','')||'').slice(0,160);
  const letters=[[' ', '.,?!1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'],[' ', '.,?!1','abc2','def3','ghi4','jkl5','mno6','pqrs7','tuv8','wxyz9']];
  function smsUI() { $('#counter').textContent=area.value.length+' / 160';$('#erase').disabled=!area.value.length;$('#save-sms').disabled=!area.value.trim();$('#alphabet').textContent=alphabets[layout]+' ⇄';$('#sms-state').textContent=savedNotice?'Сохранено':'Черновик';drawLCD(); }
  function changed() { savedNotice=false;store('draft',area.value);smsUI(); }
  function insert(txt,a=area.selectionStart,b=area.selectionEnd) { if(area.value.length-(b-a)+txt.length>160)return false;area.setRangeText(txt,a,b,'end');changed();return true; }
  function cycleLayout(){layout=(layout+1)%3;tap=null;smsUI();}
  function backspace(){tap=null;let a=area.selectionStart,b=area.selectionEnd;if(a===b&&a>0){const prev=Array.from(area.value.slice(0,a)).pop();a-=prev?prev.length:1;}insert('',a,b);}
  function multiTap(k){if(k==='#'){cycleLayout();return;} const chars=k==='*'?'. ,?!+-':layout===2?k:letters[layout][Number(k)];if(!chars)return;const now=performance.now();let a=area.selectionStart,b=area.selectionEnd,idx=0; if(chars.length>1&&tap&&tap.key===k&&now-tap.time<900&&a===b&&a===tap.at+1){a=tap.at;idx=(tap.idx+1)%chars.length;} if(insert(chars[idx],a,b))tap={key:k,time:now,idx,at:a};}
  function savedList() { const list=$('#saved-list');list.replaceChildren();$('#saved-count').textContent=saved.length;if(!saved.length){const p=document.createElement('p');p.textContent='Здесь появятся сохранённые SMS.';list.append(p);} saved.forEach((s,i)=>{const b=document.createElement('button');b.textContent=String(saved.length-i).padStart(2,'0')+' / '+s;b.title='Открыть SMS: '+s;b.onclick=()=>{area.value=s.slice(0,160);tap=null;$('.saved').open=false;area.focus();area.setSelectionRange(area.value.length,area.value.length);changed();};list.append(b);}); }
  function saveSMS(){if(!area.value.trim())return;saved.unshift(area.value);saved=saved.slice(0,20);store('messages',saved);area.value='';store('draft','');tap=null;savedNotice=true;savedList();smsUI();beep(784,.09);clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{savedNotice=false;smsUI();},1900);}
  function paintSMS(){topLine('SMS',alphabets[layout]);if(savedNotice){pixelText('СОХРАНЕНО',15,25);return;}if(!area.value){pixelText('НОВОЕ SMS',2,16);ctx.fillRect(2,34,4,1);return;}const lines=[''];let caretLine=0,caretCol=0,pos=0;for(const ch of area.value){let n=lines.length-1;if(ch==='\n'){lines.push('');}else{if(Array.from(lines[n]).length>=13){lines.push('');n++;}lines[n]+=ch;}pos+=ch.length;if(pos<=area.selectionEnd){caretLine=lines.length-1;caretCol=Array.from(lines[caretLine]).length;}}const first=Math.max(0,Math.min(lines.length-4,caretLine-3));lines.slice(first,first+4).forEach((line,i)=>pixelText(line,2,13+i*9));if(caretLine>=first&&caretLine<first+4){ctx.fillStyle=ink;ctx.fillRect(2+caretCol*6,20+(caretLine-first)*9,3,1);}}
  area.addEventListener('input',()=>{tap=null;changed();});area.addEventListener('click',()=>{tap=null;drawLCD();});area.addEventListener('keyup',()=>drawLCD());area.addEventListener('keydown',e=>{tap=null;if((e.ctrlKey||e.metaKey)&&e.key==='Enter'){e.preventDefault();saveSMS();}});$('#alphabet').onclick=cycleLayout;$('#erase').onclick=()=>{area.value='';tap=null;changed();area.focus();};$('#save-sms').onclick=saveSMS;

  const melody=[[659.25,1],[587.33,1],[369.99,2],[415.30,2],[554.37,1],[493.88,1],[293.66,2],[329.63,2],[493.88,1],[440,1],[277.18,2],[329.63,2],[440,4]];
  let duration=0;const notes=melody.map(([hz,units])=>{const start=duration;duration+=units*.185;return {hz,start,end:duration};});
  let ringPlaying=false,ringPos=0,origin=0,loop=read('loop',false)===true,frame=0,lastNote=-1,lastPaint=-100,currentVoice=null;
  const bars=Array.from({length:40},(_,i)=>{const r=document.createElementNS('http://www.w3.org/2000/svg','rect');r.setAttribute('x',i*6+1);r.setAttribute('width',4);$('#spectrum').append(r);return r;});
  const noteAt=t=>{const i=notes.findIndex(n=>t<n.end);return i<0?notes.length-1:i;};
  function heightAt(x){if(ringPos===0&&!ringPlaying)return .14+.63*Math.pow(Math.sin(x*11+.5),2)*(.55+.45*Math.sin(x*3));const n=notes[noteAt(ringPos)], phase=clamp((ringPos-n.start)/(n.end-n.start),0,1),peak=.15+(n.hz-277)/650;return clamp(.08+(1-phase*.75)*(.68*Math.exp(-32*(x-peak)**2)+.32*Math.exp(-50*(x-peak/2)**2))*(.6+.4*Math.abs(Math.sin(x*23+ringPos*9))),.07,1);}
  function waveform(){bars.forEach((r,i)=>{const h=Math.max(2,Math.round(heightAt(i/39)*40));r.setAttribute('y',42-h);r.setAttribute('height',h);});$('#seek').value=Math.round(ringPos/duration*1000);$('#timecode').textContent='0:'+String(Math.floor(ringPos)).padStart(2,'0')+' / 0:'+String(Math.floor(duration)).padStart(2,'0');}
  function paintTone(){topLine('МЕЛОДИЯ');ctx.fillStyle=ink;for(let i=0;i<20;i++){const h=Math.max(2,Math.round(heightAt(i/19)*24));ctx.fillRect(2+i*4,40-h,3,h);}ctx.fillStyle='#7c8e62';ctx.fillRect(2,44,80,2);ctx.fillStyle=ink;ctx.fillRect(2,44,Math.round(80*ringPos/duration),2);}
  function toneUI(){linkIcon('#tone-icon',ringPlaying?'pause':'play');$('#tone-label').textContent=ringPlaying?'Пауза':ringPos>=duration?'Ещё раз':ringPos>0?'Продолжить':'Воспроизвести';$('#tone-state').textContent=ringPlaying?'Звучит':ringPos>=duration?'Завершено':ringPos>0?'Пауза':'Готово';$('#tone-state').dataset.state=ringPlaying?'playing':'ready';$('#repeat').setAttribute('aria-pressed',loop);waveform();drawLCD();}
  function cut(){if(currentVoice){try{currentVoice.stop();}catch{}currentVoice=null;}}
  function animate(t){if(!ringPlaying)return;ringPos=Math.max(0,(t-origin)/1000);if(ringPos>=duration){if(loop){ringPos%=duration;origin=t-ringPos*1000;lastNote=-1;}else{ringPos=duration;ringPlaying=false;cut();toneUI();return;}}const i=noteAt(ringPos);if(i!==lastNote){lastNote=i;cut();currentVoice=beep(notes[i].hz,Math.max(.021,notes[i].end-ringPos-.022),.58,'square');}if(t-lastPaint>=30){lastPaint=t;waveform();drawLCD();}frame=requestAnimationFrame(animate);}
  function pauseRing(reset=false){if(ringPlaying)ringPos=clamp((performance.now()-origin)/1000,0,duration);ringPlaying=false;cancelAnimationFrame(frame);cut();if(reset)ringPos=0;toneUI();}
  function toggleRing(){if(ringPlaying){pauseRing();return;}if(ringPos>=duration-.005)ringPos=0;audioReady();ringPlaying=true;origin=performance.now()-1000*ringPos;lastNote=-1;lastPaint=-100;toneUI();animate(performance.now());}
  function seek(t){ringPos=clamp(t,0,duration);origin=performance.now()-ringPos*1000;lastNote=-1;cut();toneUI();}
  function setVolume(v){volume=clamp(Number(v),0,100);$('#volume').value=volume;store('volume',volume);applyGain();}
  function setLoop(){loop=!loop;store('loop',loop);toneUI();}
  $('#play-tone').onclick=toggleRing;$('#repeat').onclick=setLoop;$('#rewind').onclick=()=>seek(0);$('#seek').oninput=e=>seek(Number(e.target.value)/1000*duration);$('#volume').oninput=e=>setVolume(e.target.value);

  function drawLCD(){if(!ctx)return;ctx.clearRect(0,0,84,48);if(mode==='snake')paintGame();else if(mode==='sms')paintSMS();else paintTone();}
  const modes=['snake','sms','tone'];
  function choose(next){if(!modes.includes(next))return;if(next!==mode){if(mode==='snake')pauseGame();if(mode==='tone'&&ringPlaying)pauseRing();tap=null;}mode=next;$$('[data-mode]').forEach((b,i)=>{const selected=b.dataset.mode===mode;b.setAttribute('aria-selected',selected);b.tabIndex=selected?0:-1;$('#view-'+b.dataset.mode).hidden=!selected;$$('.index-bars i')[i].classList.toggle('on',selected);});lcd.setAttribute('aria-label','Пиксельный экран телефона: '+({snake:'Змейка',sms:'SMS',tone:'Рингтон'})[mode]);drawLCD();}
  $$('[data-mode]').forEach(b=>{b.onclick=()=>choose(b.dataset.mode);b.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();e.stopPropagation();const i=e.key==='Home'?0:e.key==='End'?2:(modes.indexOf(mode)+(e.key==='ArrowRight'?1:2))%3;choose(modes[i]);$('#tab-'+mode).focus();});});
  function flash(k){const el=$(`[data-key='${k}']`);if(el){el.classList.add('pressed');setTimeout(()=>el.classList.remove('pressed'),130);}}
  function press(k){flash(k);if(mode==='snake'){const dir=({'2':'up','4':'left','6':'right','8':'down',up:'up',down:'down'})[k];if(dir)steer(dir);else if(k==='ok'||k==='5')toggleGame();else if(k==='c')backGame();else if(k==='*')startGame();}else if(mode==='sms'){beep(600+(Number(k)||0)*22,.038,.34);if(k==='c')backspace();else if(k==='ok')saveSMS();else if(k==='up'||k==='down'){tap=null;const p=clamp(area.selectionStart+(k==='up'?-1:1),0,area.value.length);area.setSelectionRange(p,p);drawLCD();}else multiTap(k);}else{if(['ok','5','0'].includes(k))toggleRing();else if(k==='c')pauseRing(true);else if(k==='up'||k==='down')setVolume(volume+(k==='up'?10:-10));else if(k==='4'||k==='6')seek(ringPos+(k==='4'?-.5:.5));else if(k==='#')setLoop();else if(k==='*')seek(0);}}
  $('#physical-keys').addEventListener('click',e=>{const k=e.target.closest('[data-key]');if(k)press(k.dataset.key);});
  const guide=$('#guide');$('#help').onclick=()=>{pauseGame();if(ringPlaying)pauseRing();guide.showModal();};guide.addEventListener('click',e=>{if(e.target!==guide)return;const r=guide.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close();});
  document.addEventListener('keydown',e=>{if(guide.open||e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('textarea,input,select,[contenteditable=true]'))return;const el=e.target.closest('[data-key]');if(el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(!e.repeat)press(el.dataset.key);return;}const arrows={ArrowUp:'2',ArrowLeft:'4',ArrowRight:'6',ArrowDown:'8',w:'2',a:'4',d:'6',s:'8'};
    if(mode==='snake'&&arrows[e.key]){e.preventDefault();if(!e.repeat)press(arrows[e.key]);return;}
    if('0123456789*#'.includes(e.key)&&e.key.length===1){e.preventDefault();if(!e.repeat)press(e.key);return;}
    if(e.key==='Backspace'){e.preventDefault();press('c');return;}
    if(e.key==='Enter'||e.key===' '){if(!e.target.closest('button,summary,[role=tab]')){e.preventDefault();if(!e.repeat)press('ok');}return;}
    if(mode==='sms'&&e.key.length===1){e.preventDefault();tap=null;area.focus();insert(e.key);}else if(mode==='tone'&&['ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();press(e.key==='ArrowUp'?'up':'down');}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseGame();if(ringPlaying)pauseRing();}});window.addEventListener('blur',pauseGame);
  soundUI();setVolume(volume);savedList();smsUI();toneUI();gameUI();choose('snake');
})();
