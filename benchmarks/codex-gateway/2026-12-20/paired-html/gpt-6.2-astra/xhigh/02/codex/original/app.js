"use strict";

const $ = id => document.getElementById(id);
const modes = [
  ["snake", "Змейка", "Классическая игра"],
  ["sms", "Сообщения", "Создание SMS"],
  ["tone", "Рингтоны", "Визуализатор мелодий"]
];
const icons = {
  snake: '<path d="M2 5h14v2h2v7h-2v2H6v3h15v-2h3v6H4v-2H2v-7h2v-2h10V9H2zM1 4h6v6H1z"/><path fill="#fff2df" d="M2 5h2v2H2z"/>',
  sms: '<path d="M1 5h22v16H1zm2 3v11h18V8h-2v2h-3v2h-3v2h-2v-2H8v-2H5V8zm3-1v1h3v2h6V8h3V7z" fill-rule="evenodd"/>',
  tone: '<path d="M9 5h4V4h5V3h5v15h-2v2h-5v-2h-1v-3h2v-1h4V7h-3v1h-5v1h-2v12H9v2H4v-1H2v-4h2v-1h5z"/>',
  play: '<path d="M5 2l14 10L5 22z"/>',
  pause: '<path d="M4 3h6v18H4zm10 0h6v18h-6z"/>',
  send: '<path d="M2 3l20 9-20 9 2-8 12-1-12-1z"/>'
};
const icon = name => '<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>';
function readLocal(key, fallback) {
  try { return JSON.parse(localStorage.getItem("signal3310."+key)) ?? fallback; }
  catch { return fallback; }
}
function saveLocal(key, value) {
  try { localStorage.setItem("signal3310."+key, JSON.stringify(value)); } catch {}
}
let mode = "snake";
let soundOn = readLocal("sound", true);
let audioContext, analyser, spectrum;
function audioReady() {
  if (!soundOn) return;
  try {
    audioContext ??= new (window.AudioContext || window.webkitAudioContext)();
    if (!analyser) {
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      analyser.smoothingTimeConstant = .72;
      analyser.maxDecibels = -32;
      analyser.connect(audioContext.destination);
      spectrum = new Uint8Array(analyser.frequencyBinCount);
    }
    if (audioContext.state === "suspended") audioContext.resume().catch(()=>{});
  } catch {}
}
let voice;
function beep(freq, duration, volume=.035) {
  if (!soundOn || !audioContext || !freq) return;
  silence();
  const osc = audioContext.createOscillator(), amp = audioContext.createGain();
  const now = audioContext.currentTime;
  osc.type = "square"; osc.frequency.value = freq;
  amp.gain.setValueAtTime(.0001,now);
  amp.gain.exponentialRampToValueAtTime(volume,now+.008);
  amp.gain.exponentialRampToValueAtTime(.0001,now+duration);
  osc.connect(amp); amp.connect(analyser);
  osc.start(now); osc.stop(now+duration+.01);
  osc.onended = () => { osc.disconnect(); amp.disconnect(); if (voice===osc) voice=null; };
  voice=osc;
}
function silence() { if (voice) { try { voice.stop(); } catch {} voice=null; } }
function renderSound() {
  $("sound-label").textContent=soundOn?"Звук включён":"Звук выключен";
  $("sound").setAttribute("aria-pressed",soundOn);
  $("sound-icon").innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 9h4l5-4v14l-5-4H3z"/>'+(soundOn?'<path d="M16 8q4 4 0 8m3-11q7 7 0 14"/>':'<path d="m16 9 6 6m0-6-6 6"/>')+'</svg>';
}
$("sound").onclick=()=>{ soundOn=!soundOn; saveLocal("sound",soundOn); renderSound(); if(soundOn) audioReady(); else silence(); };
renderSound();

function keyGroup(action, label, content, transform="") {
  return '<g class="phone-key" tabindex="0" role="button" aria-label="'+label+'" data-key="'+action+'" transform="'+transform+'">'+content+'</g>';
}
const keypadLabels=["","", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"];
function keypad() {
  const values=["1","2","3","4","5","6","7","8","9","*","0","#"];
  return values.map((value,i)=>{
    const col=i%3, row=Math.floor(i/3), x=122+(col-1)*(64-row*1.6), y=302+row*44+(col===1?10:0);
    const label=keypadLabels[value] || (value==="1"?"• •":value==="*" ? "+" :value==="#"?"⇧":"␣");
    const shape='M-26 -5Q-25 -13 -14 -14Q1 -17 17 -13Q26 -11 27 -3Q27 6 18 11Q1 17 -17 12Q-28 9 -26 -5Z';
    return keyGroup(value,"Клавиша "+value,
      '<path d="'+shape+'" transform="translate(0 2.3) scale(1.055 1.09)" fill="#121a29" stroke="#485162" stroke-width="1.1"/><path d="'+shape+'" fill="url(#key)" stroke="#d3d3cc" stroke-width=".8"/><path d="M-21 -7Q-12 -15 12 -12" fill="none" stroke="#fff" opacity=".8"/><text x="-9" y="6" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" font-weight="600" fill="#222a35">'+value+'</text><text x="8" y="3" text-anchor="middle" font-family="Arial,sans-serif" font-size="8.5" font-weight="bold" fill="#303744">'+label+'</text>',
      'translate('+x+' '+y+') rotate('+((1-col)*(16-row*1.5))+')');
  }).join("");
}
const bodyPath="M122 4C165 4 198 9 211 22C224 35 228 68 229 99C233 154 229 224 226 279L218 414C216 447 208 470 191 481C173 493 149 496 122 496C95 496 71 493 53 481C36 470 28 447 26 414L18 279C15 224 11 154 15 99C16 65 19 35 32 22C45 9 79 4 122 4Z";
$("phone").innerHTML=`<svg viewBox="0 0 244 500" xmlns="http://www.w3.org/2000/svg" aria-label="Nokia 3310 с рабочей клавиатурой">
<defs>
 <linearGradient id="shell" x1="0" x2="1" y1=".1" y2=".8" gradientUnits="objectBoundingBox"><stop stop-color="var(--light)"/><stop offset=".13" stop-color="var(--mid)"/><stop offset=".56" stop-color="var(--base)"/><stop offset=".88" stop-color="var(--mid)"/><stop offset="1" stop-color="var(--dark)"/></linearGradient>
 <linearGradient id="edge"><stop stop-color="#161d28"/><stop offset=".026" stop-color="#7e8795"/><stop offset=".055" stop-color="#404b5c"/><stop offset=".9" stop-color="#263040"/><stop offset=".976" stop-color="#171e2b"/><stop offset="1" stop-color="#68727f"/></linearGradient>
 <linearGradient id="silver" x1="0" y1="0" x2=".95" y2=".75"><stop stop-color="#e6e5dc"/><stop offset=".23" stop-color="#b9bcb7"/><stop offset=".5" stop-color="#efeee5"/><stop offset=".77" stop-color="#a8ada8"/><stop offset="1" stop-color="#d6d6cc"/></linearGradient>
 <linearGradient id="key" x2=".2" y2="1"><stop stop-color="#f8f6ea"/><stop offset=".48" stop-color="#d6d6cc"/><stop offset=".78" stop-color="#bdbfb8"/><stop offset="1" stop-color="#939a96"/></linearGradient>
 <linearGradient id="glass" x2=".25" y2="1"><stop stop-color="#616d46"/><stop offset=".1" stop-color="#96a773"/><stop offset=".75" stop-color="#b3bf92"/><stop offset="1" stop-color="#a2af80"/></linearGradient>
 <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/></filter>
 <clipPath id="bodyClip"><path d="${bodyPath}"/></clipPath>
</defs>
<path d="${bodyPath}" fill="url(#edge)" stroke="#20252c" stroke-width="1.8"/>
<path d="${bodyPath}" transform="translate(5 1) scale(.958 .984)" fill="url(#shell)" stroke="#9aa1ab" stroke-opacity=".44"/>
<g clip-path="url(#bodyClip)" opacity=".085"><rect width="244" height="500" filter="url(#grain)"/></g>
<path d="M34 38Q38 16 80 13Q123 7 162 12" fill="none" stroke="#c0c6d1" stroke-opacity=".47" stroke-width="1.5"/>
<g fill="#111a28" stroke="#7e8794" stroke-width="1">${[0,1,2].map((n)=>'<rect x="'+(105-n%2*4)+'" y="'+(22+7*n)+'" width="'+(34+n%2*8)+'" height="3.3" rx="1.7"/>').join("")}</g>
<path d="M24 96Q25 72 45 63Q74 50 122 50Q170 50 199 63Q219 72 220 96L216 182Q213 207 189 224Q170 239 158 258Q144 276 122 279Q100 276 86 258Q74 239 55 224Q31 207 28 182Z" fill="url(#silver)" stroke="#182233" stroke-width="2"/>
<path d="M34 93Q34 75 52 67Q79 55 122 55Q165 55 192 67Q210 75 210 93L206 172Q204 192 190 201Q162 219 122 223Q82 219 54 201Q40 192 38 172Z" fill="url(#shell)" stroke="#8f9494" stroke-width="1.4"/>
<text x="122" y="83" text-anchor="middle" fill="#f3f2e9" font-family="Arial Black,Arial,sans-serif" font-size="18" font-weight="1000" letter-spacing=".8" textLength="76" lengthAdjust="spacingAndGlyphs">NOKIA</text>
<rect x="39" y="94" width="166" height="102" rx="10" fill="#768079" stroke="#1b2533" stroke-width="1.6"/>
<rect x="43" y="98" width="158" height="94" rx="6" fill="url(#glass)" stroke="#4a5340" stroke-width="2"/>
<foreignObject x="46.4" y="101.8" width="151.2" height="86.4"><canvas xmlns="http://www.w3.org/1999/xhtml" id="lcd" width="84" height="48" role="img" aria-label="Пиксельный экран"></canvas></foreignObject>
${keyGroup("ok","Выбрать",'<path d="M88 233Q89 226 102 225Q121 224 142 225Q156 225 157 235Q158 248 145 256Q122 270 99 255Q85 246 88 233Z" fill="#172334" stroke="#89908b" stroke-width="1.6"/><path d="M91 232Q93 227 107 227H140Q155 227 154 236Q153 249 137 256Q119 265 103 254Q89 245 91 232Z" fill="url(#key)"/><path d="M106 236Q122 240 139 236" fill="none" stroke="#435780" stroke-width="3.4" stroke-linecap="round"/>')}
${keyGroup("back","Назад или удалить",'<path d="M35 221Q31 219 32 230Q35 245 59 258Q78 269 77 255Q74 239 55 226Q41 217 35 221Z" fill="#101724" stroke="#66717b"/><path d="M35 222Q31 226 38 237Q47 251 66 257Q79 260 72 247Q64 234 49 226Q40 221 35 222Z" fill="url(#key)"/><text x="52" y="245" transform="rotate(32 52 239)" text-anchor="middle" font-family="Arial" font-size="16" fill="#38404b">c</text>')}
<path d="M165 254Q168 240 185 226Q197 215 208 216Q216 221 208 235Q194 258 174 266Q160 269 165 254Z" fill="#141c28" stroke="#666e77"/>
${keyGroup("up","Вверх",'<path d="M184 228Q197 215 207 218Q213 221 207 233L198 244L181 234Z" fill="url(#key)"/><path d="m193 230 7-5-2 8z" fill="#414954"/>')}
${keyGroup("down","Вниз",'<path d="M180 235L197 245Q183 262 171 263Q161 262 168 250Z" fill="url(#key)"/><path d="m175 251 8 3-8 4z" fill="#414954"/>')}
${keypad()}
<path d="M67 474Q122 492 177 474" fill="none" stroke="#8491a4" stroke-opacity=".25"/>
</svg>`;
const colors = {
  blue:["Classic Blue","#69758d","#37425b","#283146","#182133"],
  gray:["Arctic Silver","#c8c9c4","#8c918d","#757b79","#525958"],
  red:["Ruby Red","#b07877","#8d484c","#75383e","#472830"]
};
document.querySelectorAll(".swatch").forEach(button=>button.onclick=()=>{
  const vals=colors[button.dataset.color];
  ["--light","--mid","--base","--dark"].forEach((prop,i)=>$("phone").style.setProperty(prop, vals[i+1]));
  document.querySelector(".stage").style.setProperty("--shell",vals[2]);
  $("finish-name").textContent=vals[0];
  document.querySelectorAll(".swatch").forEach(b=>{b.classList.toggle("selected",b===button); b.setAttribute("aria-pressed",b===button);});
});

const canvas=$("lcd"), ctx=canvas.getContext("2d");
const ink="#303c24";
const glyphs={
  "0":"75557","1":"26227","2":"71747","3":"71717","4":"55711","5":"74717","6":"74757","7":"71122","8":"75757","9":"75717",
  "A":"25755","B":"65656","C":"34443","D":"65556","E":"74647","F":"74644","G":"34553","H":"55755","I":"72227","J":"11152","K":"55655","L":"44447","M":"57755","N":"57775","O":"25552","P":"65644","Q":"25573","R":"65655","S":"34216","T":"72222","U":"55557","V":"55552","W":"55775","X":"55255","Y":"55222","Z":"71247",
  "А":"25755","Б":"74656","В":"65656","Г":"74444","Д":"35577","Е":"74647","Ё":"54647","Ж":"55755","З":"61216","И":"55775","Й":"25775","К":"55655","Л":"35555","М":"57755","Н":"55755","О":"25552","П":"75555","Р":"65644","С":"34443","Т":"72222","У":"55716","Ф":"27772","Х":"55255","Ц":"55573","Ч":"55711","Ш":"55557","Щ":"55573","Ъ":"64656","Ы":"54575","Ь":"44656","Э":"61316","Ю":"55755","Я":"35755",
  " ":"00000",".":"00002",",":"00024","!":"22202","?":"61202","-":"00700",":":"02020","/":"11244","(":"12421",")":"42124","+":"02720","*":"05250","#":"57575","«":"02520","»":"05250","…":"00005","_":"00007","@":"25743"
};
function pixels(value,x,y,align="left"){
  const chars=Array.from(String(value).toUpperCase());
  if(align==="center") x-=Math.floor((chars.length*4-1)/2);
  if(align==="right") x-=chars.length*4-1;
  ctx.fillStyle=ink;
  chars.forEach((c,i)=>{
    const rows=glyphs[c]||glyphs["?"];
    for(let r=0;r<5;r++) for(let col=0;col<3;col++)
      if(Number(rows[r]) & (4>>col)) ctx.fillRect(x+i*4+col,y+r,1,1);
  });
}
function rect(x,y,w,h){ctx.fillStyle=ink;ctx.fillRect(x,y,w,h);}
function dots(x,y,w){for(let i=0;i<w;i+=2) rect(x+i,y,1,1);}
function screenBase(){
  ctx.clearRect(0,0,84,48);
  ctx.fillStyle="rgba(64,78,43,.035)";
  for(let i=0;i<84;i+=2) ctx.fillRect(i,0,1,48);
}
function bottom(label){
  dots(1,39,82); pixels(label,42,42,"center");
}

const cols=26, rows=9, directions={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
let best=Math.max(0,Number(readLocal("record",0))||0);
let snakeState="ready", snake, direction, turnQueue, apple, score, gameTimer;
function resetGame() {
  clearInterval(gameTimer);
  snake=[[15,3],[14,3],[13,3],[12,3],[12,4],[12,5],[12,6],[11,6],[10,6],[9,6],[8,6],[7,6],[6,6],[6,5],[6,4],[6,3],[6,2],[5,2],[4,2],[3,2]];
  direction=directions.right;turnQueue=[];apple=[20,2];score=0;snakeState="ready";
}
function drawSnake() {
  screenBase();
  pixels("Змейка",2,1);pixels(String(score).padStart(3,"0"),81,1,"right");rect(1,8,82,1);
  snake.forEach(([x,y],i)=>{
    rect(3+x*3,11+y*3,3,3);
    ctx.clearRect(4+x*3,12+y*3,1,1);
    if(i===0){rect(4+x*3,12+y*3,1,1);ctx.clearRect(3+x*3+(direction[0]>0?2:0),11+y*3+(direction[1]>0?2:0),1,1);}
  });
  const ax=3+apple[0]*3,ay=11+apple[1]*3;
  rect(ax+1,ay-1,1,1);rect(ax,ay+1,3,1);rect(ax+1,ay,1,3);
  if(["paused","over","won"].includes(snakeState)){
    const msg=snakeState==="paused"?"Пауза":snakeState==="won"?"Победа":"Конец игры";
    const w=msg.length*4+8;
    ctx.fillStyle="#a5b484";ctx.fillRect(42-w/2,18,w,12);
    rect(42-w/2,18,w,1);rect(42-w/2,29,w,1);pixels(msg,42,22,"center");
  }
  bottom({ready:"Играть",playing:"Пауза",paused:"Продолжить",over:"Ещё раз",won:"Ещё раз"}[snakeState]);
}
function finishGame(state){
  snakeState=state;clearInterval(gameTimer);beep(state==="won"?800:144,.2);renderDetail();drawSnake();
}
function stepSnake(){
  if(snakeState!=="playing")return;
  direction=turnQueue.shift()||direction;
  const [hx,hy]=snake[0],x=hx+direction[0],y=hy+direction[1];
  const eating=x===apple[0]&&y===apple[1];
  if(x<0||y<0||x>=cols||y>=rows||snake.slice(0,eating?snake.length:-1).some(p=>p[0]===x&&p[1]===y)){
    finishGame("over");return;
  }
  snake.unshift([x,y]);
  if(eating){
    score++;beep(960,.07);
    if(score>best){best=score;saveLocal("record",best);$("best").textContent=best;}
    const empty=[];
    for(let cy=0;cy<rows;cy++)for(let cx=0;cx<cols;cx++)if(!snake.some(p=>p[0]===cx&&p[1]===cy))empty.push([cx,cy]);
    if(!empty.length){finishGame("won");return;}
    apple=empty[Math.floor(Math.random()*empty.length)];
  }else snake.pop();
  drawSnake();
}
function toggleSnake(){
  audioReady();
  if(snakeState==="playing"){snakeState="paused";clearInterval(gameTimer);}
  else{
    if(snakeState==="over"||snakeState==="won")resetGame();
    snakeState="playing";gameTimer=setInterval(stepSnake,245);
  }
  renderDetail();drawSnake();
}
function steer(key){
  if(snakeState==="ready")toggleSnake();
  if(snakeState!=="playing"||turnQueue.length>=2)return;
  const next=directions[key], previous=turnQueue.at(-1)||direction;
  if((next[0]&&previous[0])||(next[1]&&previous[1]))return;
  turnQueue.push(next);
}
resetGame();

const charLimit=160;
let draft=String(readLocal("draft","")).slice(0,charLimit);
let outbox=readLocal("outbox",[]);
if(!Array.isArray(outbox))outbox=[];
let smsStatus="", lastKey="",lastTap=0, alphabet="ru";
const letters={
  ru:[" ",".,!?1","абвг2","деёжз3","ийкл4","мноп5","рсту6","фхцч7","шщъы8","ьэюя9"],
  en:[" ",".,!?1","abc2","def3","ghi4","jkl5","mno6","pqrs7","tuv8","wxyz9"]
};
let tapIndex=0;
function drawSMS(){
  screenBase();pixels("SMS",2,1);pixels(draft.length+"/160",82,1,"right");rect(1,8,82,1);
  const lines=[""];
  for(const char of draft){
    if(char==="\n")lines.push("");
    else { if(lines.at(-1).length>=19)lines.push("");lines[lines.length-1]+=char; }
  }
  const visible=lines.slice(-4);
  visible.forEach((line,i)=>pixels(line,2,11+i*7));
  const end=visible.at(-1).length*4+2;
  if(end<82)rect(end,16+(visible.length-1)*7,2,1);
  bottom(smsStatus==="Сохранено в исходящих"&&!draft?"Сохранено":"Отправить");
}
function syncSMS(){
  saveLocal("draft",draft);drawSMS();
  const field=$("draft");
  if(field&&field.value!==draft)field.value=draft;
  $("char-count").textContent=draft.length+" / 160";
  $("send-sms").disabled=!draft.trim();
  $("sms-status").textContent=smsStatus||"Исходящие на устройстве: "+outbox.length;
}
function typeKey(key){
  if(key==="#"){alphabet=alphabet==="ru"?"en":"ru";lastKey="";smsStatus="Раскладка клавиш: "+(alphabet==="ru"?"АБВ":"ABC");syncSMS();return;}
  smsStatus="";
  if(key==="back"){draft=Array.from(draft).slice(0,-1).join("");lastKey="";}
  else{
    const options=key==="*"?"*+#":letters[alphabet][Number(key)];
    if(!options)return;
    const now=Date.now(),repeat=key===lastKey&&now-lastTap<950&&options.length>1;
    if(!repeat&&draft.length>=charLimit)return;
    tapIndex=repeat?(tapIndex+1)%options.length:0;
    draft=(repeat?draft.slice(0,-1):draft)+options[tapIndex];
    lastKey=key;lastTap=now;
  }
  syncSMS();
}
function sendSMS(){
  if(!draft.trim())return;
  outbox.unshift({text:draft,time:Date.now()});saveLocal("outbox",outbox);
  draft="";lastKey="";smsStatus="Сохранено в исходящих";audioReady();beep(790,.1);syncSMS();renderDetail();
}

const tunes=[
  {name:"Nokia Tune",beat:.18,notes:[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,5]]},
  {name:"Арпеджио",beat:.16,notes:[[60,1],[64,1],[67,1],[72,2],[71,1],[67,1],[64,2],[62,1],[65,1],[69,1],[74,2],[69,2],[67,2],[72,4]]},
  {name:"Сигнал",beat:.22,notes:[[79,1],[76,1],[72,2],[0,1],[79,1],[76,1],[74,2],[0,1],[77,1],[74,1],[71,2],[72,4]]}
];
let tuneId=0,tonePlaying=false,tonePos=0,toneStart=0,toneFrame=0,noteIndex=-1;
const tuneLength=()=>tunes[tuneId].notes.reduce((n,p)=>n+p[1]*tunes[tuneId].beat,0);
function currentNote(){
  let end=0;
  const index=tunes[tuneId].notes.findIndex(p=>{end+=p[1]*tunes[tuneId].beat;return tonePos<end;});
  return {index,end};
}
function drawTone(){
  screenBase();pixels(tunes[tuneId].name,42,1,"center");rect(1,8,82,1);
  const {index,end}=currentNote();
  const [pitch,beats]=tunes[tuneId].notes[Math.max(0,index)];
  const frequency=440*2**((pitch-69)/12);
  const envelope=Math.min(1,Math.max(0,(end-tonePos)/(beats*tunes[tuneId].beat)));
  const live=tonePlaying&&soundOn&&analyser&&audioContext.state==="running";
  if(live)analyser.getByteFrequencyData(spectrum);
  for(let i=0;i<18;i++){
    const low=200*2**(i/3),high=200*2**((i+1)/3);
    let level=0;
    if(live){
      const binWidth=audioContext.sampleRate/analyser.fftSize;
      const start=Math.floor(low/binWidth),stop=Math.min(spectrum.length,Math.ceil(high/binWidth));
      for(let bin=start;bin<stop;bin++)level=Math.max(level,spectrum[bin]/255);
    }else if(pitch){
      // Draw the square wave's odd harmonics when sound is muted or paused.
      for(let harmonic=1;harmonic<25;harmonic+=2){
        const partial=frequency*harmonic;
        if(partial>=low&&partial<high)level=Math.max(level,envelope/Math.sqrt(harmonic));
      }
    }
    const height=2+Math.round(17*level);
    for(let j=0;j<height;j+=3)rect(7+i*4,32-j,3,2);
  }
  rect(4,36,Math.round(76*tonePos/tuneLength()),1);
  bottom(tonePlaying?"Пауза":"Слушать");
}
function animateTone(t){
  if(!tonePlaying)return;
  tonePos=Math.max(0,(t-toneStart)/1000);
  if(tonePos>=tuneLength()){stopTone(true);drawTone();renderDetail();return;}
  const {index,end}=currentNote();
  if(index!==noteIndex){noteIndex=index;const pitch=tunes[tuneId].notes[index][0];if(pitch)beep(440*2**((pitch-69)/12),Math.max(.02,(end-tonePos)*.9));}
  drawTone();
  if($("tone-time"))$("tone-time").textContent=formatTime(tonePos)+" / "+formatTime(tuneLength());
  toneFrame=requestAnimationFrame(animateTone);
}
function stopTone(reset){
  if(tonePlaying)tonePos=Math.min(tuneLength(),(performance.now()-toneStart)/1000);
  tonePlaying=false;cancelAnimationFrame(toneFrame);noteIndex=-1;silence();
  if(reset)tonePos=0;
}
function toggleTone(){
  audioReady();
  if(tonePlaying)stopTone(false);
  else {if(tonePos>=tuneLength())tonePos=0;tonePlaying=true;toneStart=performance.now()-tonePos*1000;toneFrame=requestAnimationFrame(animateTone);}
  drawTone();renderDetail();
}
function selectTune(id){stopTone(true);tuneId=id;renderDetail();drawTone();}
function formatTime(seconds){return "0:"+String(Math.floor(seconds)).padStart(2,"0");}

function setMode(next){
  if(next===mode)return;
  if(mode==="snake"&&snakeState==="playing"){snakeState="paused";clearInterval(gameTimer);}
  if(mode==="tone")stopTone(false);
  lastKey="";mode=next;renderModes();renderDetail();renderLCD();
}
function renderModes(){
  $("modes").innerHTML=modes.map(([id,name,sub])=>'<button type="button" class="mode '+(id===mode?"active":"")+'" aria-pressed="'+(id===mode)+'" data-mode="'+id+'"><span class="tile">'+icon(id)+'</span><span><span class="mode-name">'+name+'</span><span class="mode-sub">'+sub+'</span></span><i class="selector"></i></button>').join("");
}
$("modes").onclick=e=>{const btn=e.target.closest("[data-mode]");if(btn){setMode(btn.dataset.mode);document.querySelector('[data-mode="'+mode+'"]').focus({preventScroll:true});}};
function renderLCD(){
  canvas.setAttribute("aria-label","Экран Nokia 3310. "+modes.find(m=>m[0]===mode)[1]);
  if(mode==="snake")drawSnake();
  if(mode==="sms")drawSMS();
  if(mode==="tone")drawTone();
}
function renderDetail(){
  const target=$("detail");
  if(mode==="snake"){
    const label={ready:"Начать игру",playing:"Приостановить",paused:"Продолжить игру",over:"Играть снова",won:"Играть снова"}[snakeState];
    target.innerHTML='<div class="detail-head"><h3>Управление</h3><span>Рекорд: <b id="best">'+best+'</b></span></div><div class="guide"><div class="guide-row"><span>Направление</span><div class="keys"><kbd>←</kbd><kbd>↑</kbd><kbd>↓</kbd><kbd>→</kbd></div></div><div class="guide-row"><span>Старт / пауза</span><kbd>Пробел</kbd></div></div><button id="game-action" class="action">'+icon(snakeState==="playing"?"pause":"play")+label+'</button>';
    $("game-action").onclick=toggleSnake;
  }else if(mode==="sms"){
    target.innerHTML='<div class="detail-head"><h3><label for="draft">Новое SMS</label></h3><span id="char-count"></span></div><textarea id="draft" maxlength="160" placeholder="Текст сообщения…" rows="2"></textarea><button class="action" id="send-sms">'+icon("send")+'Отправить SMS</button><p class="small-status" id="sms-status" aria-live="polite"></p>';
    $("draft").value=draft;
    $("draft").oninput=e=>{draft=e.target.value;lastKey="";smsStatus="";syncSMS();};
    syncSMS();
    if(outbox.length){
      const history=document.createElement("details"), summary=document.createElement("summary");
      history.className="history";summary.textContent="Исходящие ("+outbox.length+")";history.append(summary);
      outbox.forEach(msg=>{const p=document.createElement("p");p.textContent=msg.text;history.append(p);});target.append(history);
    }
  }else{
    target.innerHTML='<div class="detail-head"><h3><label for="tune">Мелодия</label></h3><span id="tone-time">'+formatTime(tonePos)+' / '+formatTime(tuneLength())+'</span></div><select id="tune">'+tunes.map((t,i)=>'<option value="'+i+'" '+(i===tuneId?"selected":"")+'>'+t.name+'</option>').join("")+'</select><button class="action" id="tone-action">'+icon(tonePlaying?"pause":"play")+(tonePlaying?"Приостановить":tonePos?"Продолжить":"Воспроизвести")+'</button>';
    $("tune").onchange=e=>selectTune(Number(e.target.value));
    $("tone-action").onclick=toggleTone;
  }
}
function phoneKey(key){
  audioReady();
  if(mode!=="tone")beep(570,.035,.01);
  if(mode==="snake"){
    const dir={"2":"up","8":"down","4":"left","6":"right","up":"up","down":"down"}[key];
    if(dir)steer(dir);
    else if(key==="ok"||key==="5")toggleSnake();
    else if(key==="back"&&snakeState==="playing")toggleSnake();
  }else if(mode==="sms"){
    if(key==="ok")sendSMS();
    else if(key!=="up"&&key!=="down")typeKey(key);
  }else{
    if(key==="up"||key==="2")selectTune((tuneId+2)%3);
    else if(key==="down"||key==="8")selectTune((tuneId+1)%3);
    else if(key==="ok"||key==="5")toggleTone();
    else if(key==="back"){stopTone(true);renderDetail();drawTone();}
  }
}
$("phone").onclick=e=>{
  const button=e.target.closest("[data-key]");
  if(button)phoneKey(button.dataset.key);
  else if(e.target===canvas){if(mode==="sms")$("draft").focus();else phoneKey("ok");}
};
document.addEventListener("keydown",e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||e.target.matches("input,textarea,select")||e.isComposing)return;
  const btn=e.target.closest("[data-key]");
  if(btn&&["Enter"," "].includes(e.key)){e.preventDefault();if(!e.repeat)phoneKey(btn.dataset.key);return;}
  if(e.key===" "&&e.target.closest("button,summary")&&e.target.id!=="game-action"&&e.target.id!=="tone-action")return;
  const arrow={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[e.key];
  let key;
  if(arrow&&mode==="snake"){e.preventDefault();steer(arrow);return;}
  if(e.key===" "&&mode!=="sms")key="ok";
  else if(/^[0-9*#]$/.test(e.key))key=e.key;
  else if(e.key==="Backspace"||e.key==="Escape")key="back";
  if(key){e.preventDefault();if(!e.repeat)phoneKey(key);}
});
document.addEventListener("visibilitychange",()=>{
  if(document.hidden&&snakeState==="playing")toggleSnake();
  if(document.hidden&&tonePlaying){stopTone(false);renderDetail();drawTone();}
});
renderModes();renderDetail();renderLCD();
