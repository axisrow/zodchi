"use strict";

const $ = selector => document.querySelector(selector);
const repeat = (count, draw) => Array.from({length: count}, (_, i) => draw(i)).join("");

// The case and all keycaps share the same light source, above and to the left.
function gradient(id, colors, direction = 'x2="0" y2="1"') {
  const stops = colors.split(" ");
  return `<linearGradient id="${id}" ${direction}>${stops.map((entry, i) => {
    const [color, position] = entry.split(":");
    return `<stop offset="${position ?? i / (stops.length - 1)}" stop-color="#${color}"/>`;
  }).join("")}</linearGradient>`;
}
const across = 'x2="1" y2="0"';
const caseShape = "M180 6 C249 6 300 14 324 36 Q350 59 354 135 Q359 207 350 322 Q344 416 347 492 L351 632 Q353 709 323 739 Q292 772 180 775 Q68 772 37 739 Q7 709 9 632 L13 492 Q16 416 10 322 Q1 207 6 135 Q10 59 36 36 C60 14 111 6 180 6Z";
const trimShape = "M27 110 Q31 99 45 100 C95 104 119 125 180 125 C241 125 265 104 315 100 Q329 99 333 110 C344 178 339 271 330 332 Q325 383 289 408 Q250 438 180 443 Q110 438 71 408 Q35 383 30 332 C21 271 16 178 27 110Z";
const frameShape = "M49 159 Q49 142 65 141 Q180 134 295 141 Q311 142 311 159 L311 295 Q311 311 295 313 Q180 324 65 313 Q49 311 49 295Z";

$("#shell").innerHTML = `<svg viewBox="0 0 360 780" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
  <defs>
    ${gradient("edge","171f33 5e6880:.016 303748:.034 202639:.08 222b40:.89 121629:.97 090e1b",across)}
    ${gradient("navy","313b58 758099:.022 505e7c:.055 394566:.12 273451:.32 242f4c:.68 1b263f:.89 2b3652:.955 434f68:.977 111a31",across)}
    ${gradient("topLight","8692a8 4c5a79:.028 35405e:.08 24304c:.19 1e2947:.55 263250:.85 212c47:.94 0c152c:.99 47556f")}
    ${gradient("trim","9ca5b8 f9fafe:.027 d9dce6:.08 c4c9d6:.29 b9c0cf:.74 a4abba:.94 d3dae4:.978 707989",across)}
    ${gradient("rim","fefeff ccd3df:.52 969eae:.83 6c7280")}
    ${gradient("frame","727d90 374055:.065 2d374a:.87 1d2332:.945 7a8495")}
    ${gradient("glass","1c252a 55604c:.07 697752:.95 ccdba6")}
    ${gradient("slot","101727 0c1221:.67 333e59:.86 69748c")}
    ${gradient("pearl","fff 959fb2:.11 49536a:.5 24304b")}
    ${gradient("buttonSide","dee1e9 888fa0:.62 565f72:.89 303647")}
    ${gradient("buttonFace","fff f3f4f8:.12 e5e7ee:.49 c9cfdb:.91 b5bdd0")}
    ${gradient("buttonLight","bfc5d2 fefeff:.09 e8ebf3:.43 d2d7e2:.86 a6acba",across)}
    <path id="bodyShape" d="${caseShape}"/>
    <path id="trimShape" d="${trimShape}"/>
    <path id="frameShape" d="${frameShape}"/>
    <clipPath id="bodyClip"><use href="#bodyShape"/></clipPath>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="3" stitchTiles="stitch"/>
      <feColorMatrix type="saturate" values="0"/>
    </filter>
    <filter id="blur" x="-30%" y="-50%" width="160%" height="210%"><feGaussianBlur stdDeviation="2.1"/></filter>
  </defs>
  <rect x="147" y="1" width="66" height="19" rx="8" fill="url(#slot)"/>
  <use href="#bodyShape" fill="url(#edge)" stroke="#171c2f" stroke-width="2"/>
  <use href="#bodyShape" fill="url(#navy)" transform="translate(5 0) scale(.972 .987)"/>
  <use href="#bodyShape" fill="url(#topLight)" opacity=".55" transform="translate(7 0) scale(.961 .982)"/>
  <path d="M17 183 Q13 68 45 38 Q69 14 180 13 Q289 14 315 38 Q342 62 343 160" fill="none" stroke="#afbdd6" stroke-width="4" opacity=".29" filter="url(#blur)"/>
  <path d="M28 703 Q37 762 180 765 T332 703" fill="none" stroke="#687694" stroke-width="3" opacity=".3" filter="url(#blur)"/>
  <g transform="translate(180 51)">
    <ellipse rx="47" ry="20" fill="#172238" opacity=".34" filter="url(#blur)"/>
    ${repeat(7, i => {
      const x = (i-3)*11, y = Math.abs(i-3)*1.6;
      return `<rect x="${x-3.4}" y="${-14+y}" width="6.8" height="${29-2*y}" rx="3.4" fill="url(#slot)" transform="rotate(${(i-3)*3} ${x} 0)"/>`;
    })}
  </g>
  <g transform="translate(108 85) scale(1.04 1)" fill="#f3f5fa" fill-rule="evenodd">
    <path d="M0 0H12L24 16V0H31V23H20L7 6V23H0Z
      M42 0H59Q66 0 66 6V17Q66 23 59 23H42Q35 23 35 17V6Q35 0 42 0ZM45 5Q43 5 43 7V16Q43 18 45 18H56Q58 18 58 16V7Q58 5 56 5Z
      M70 0H78V10L90 0H101L87 11L102 23H90L78 13V23H70Z M103 0H111V23H103Z
      M113 23L125 0H136L148 23H139L137 19H124L122 23ZM126 14H135L130.5 5Z" transform="scale(.94 1)"/>
  </g>
  <use href="#trimShape" transform="translate(0 2)" stroke="#10192e" stroke-width="4" filter="url(#blur)"/>
  <use href="#trimShape" fill="url(#trim)" stroke="url(#rim)" stroke-width="3"/>
  <use href="#trimShape" fill="url(#rim)" opacity=".29"/>
  <use href="#frameShape" stroke="#eef2fa" stroke-width="8" transform="translate(0 1.5)"/>
  <use href="#frameShape" stroke="#808898" stroke-width="6" fill="url(#frame)"/>
  <use href="#frameShape" fill="url(#frame)" stroke="#283044" stroke-width="1.7"/>
  <rect x="54" y="150" width="252" height="149" rx="11" fill="url(#glass)" stroke="#151b27" stroke-width="2.5"/>
  <path d="M64 146 Q171 138 296 146" stroke="#c1c9da" opacity=".47" fill="none"/>
  <rect x="162" y="737" width="36" height="7" rx="3.5" fill="url(#slot)"/>
  <g clip-path="url(#bodyClip)" opacity=".115">
    <rect width="360" height="780" filter="url(#grain)"/>
  </g>
</svg>`;

// Key dimensions are in the same 360 × 780 coordinate system as the case.
function addKey(code, label, x, y, w, h, angle, path, legend) {
  const button = document.createElement("button");
  button.className = "key";
  button.dataset.key = code;
  button.setAttribute("aria-label", label);
  button.style.cssText = `left:${(x-w/2)/3.6}%;top:${(y-h/2)/7.8}%;width:${w/3.6}%;height:${h/7.8}%;--angle:${angle}deg`;
  button.innerHTML = `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">
    <path d="${path}" transform="translate(1 4)" stroke="#070f20" stroke-width="8" opacity=".76" filter="url(#blur)"/>
    <path d="${path}" transform="translate(0 1)" stroke="#11192a" stroke-width="6" fill="#0c1424"/>
    <g class="cap">
      <path d="${path}" transform="translate(0 3)" fill="url(#buttonSide)" stroke="url(#pearl)" stroke-width="2"/>
      <path d="${path}" fill="url(#buttonFace)" stroke="url(#buttonLight)" stroke-width="1.7"/>
      <path d="${path}" fill="url(#buttonLight)" opacity=".38" transform="translate(2 1) scale(.958 .92)" stroke="#fff" stroke-width="1.2"/>
      <g fill="#1b2642" text-anchor="middle" font-family="Arial,sans-serif">${legend}</g>
    </g></svg>`;
  $("#keys").append(button);
}
addKey("ok","Выбрать",180,362,122,50,0,
  "M3 19 Q6 3 61 2 Q116 3 119 19 C122 36 93 47 61 48 C29 47 0 36 3 19Z",
  '<path d="M33 21 Q61 24 89 21" stroke="#667791" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M33 22 Q61 25 89 22" stroke="#36a4eb" stroke-width="5.5" fill="none" stroke-linecap="round"/>');
const functionShape = "M2 25 C2 4 14 0 30 6 L81 17 Q101 21 94 37 Q87 54 48 48 Q3 43 2 25Z";
addKey("clear","Стереть / Назад",86,373,98,52,18,functionShape,
  '<text x="45" y="37" font-size="27" font-weight="bold">C</text>');
addKey("arrows","Вниз / Вверх",274,373,98,52,-18,
  "M96 25 C96 4 84 0 68 6 L17 17 Q-3 21 4 37 Q11 54 50 48 Q95 43 96 25Z",
  '<path d="M19 25h20L29 37zM58 31h20L68 19z"/><path stroke="#9299a8" stroke-width="2" d="M48 13v34"/>');

const digits = "123456789*0#";
const legends = ["", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz", "+", "␣", "↑"];
const digitShape = "M2 23 C2 5 16 1 43 2 C71 2 90 6 90 23 C90 39 69 49 46 49 C21 49 2 41 2 23Z";
[...digits].forEach((digit, i) => {
  const row = Math.floor(i / 3), col = i % 3 - 1;
  const number = `<text x="${i===6||i===8?22:25}" y="${digit==='*'?43:34}" font-size="${digit==='*'?41:29}" font-weight="bold">${digit}</text>`;
  const letters = i === 0
    ? '<path d="M48 32a6 6 0 1 1 .01 0H66a6 6 0 1 1 .01 0" fill="none" stroke="#1b2642" stroke-width="2.4"/>'
    : `<text x="59" y="32" font-size="${i>8?22:16}" font-weight="bold">${legends[i]}</text>`;
  addKey(digit, digit, 180+col*100, 484+row*67-Math.abs(col)*(21-row*2), 92,52,-col*(15-row*2),digitShape,number+`<g class="legend">${letters}</g>`);
});

// LCD. Each column in a glyph is a vertical strip, least significant bit first.
const glyphs = {
  " ":"000000","!":"5f",'"':"070007","#":"147f147f14","$":"242a7f2a12","%":"2313086462",
  "&":"3649552250","'":"07","(":"1c2241",")":"41221c","*":"14083e0814","+":"08083e0808",
  ",":"a060","-":"08080808",".":"6060","/":"2010080402",":":"3636",";":"a666",
  "<":"08142241","=":"14141414",">":"41221408","?":"0201510906","@":"3e415d551e",
  "[":"7f4141","]":"41417f","_":"40404040","\\":"0204081020","|":"7f","^":"020102","~":"08040810",
  0:"3e41413e",1:"427f40",2:"62514946",3:"22494936",4:"1814127f10",5:"27454539",6:"3e494932",
  7:"01710907",8:"36494936",9:"2649493e",
  A:"7e0909097e",B:"7f49494936",C:"3e41414122",D:"7f4141221c",E:"7f49494941",F:"7f09090901",
  G:"3e4149497a",H:"7f0808087f",I:"417f41",J:"2040413f01",K:"7f08142241",L:"7f40404040",
  M:"7f020c027f",N:"7f0408107f",O:"3e4141413e",P:"7f09090906",Q:"3e4151215e",R:"7f09192946",
  S:"2649494932",T:"01017f0101",U:"3f4040403f",V:"1f2040201f",W:"3f4038403f",X:"6314081463",
  Y:"0304780403",Z:"6151494543",
  a:"20545478",b:"7f444438",c:"38444428",d:"3844447f",e:"38545418",f:"087e0902",
  g:"18a4a47c",h:"7f040478",i:"7d",j:"80407d",k:"7f102844",l:"3f40",m:"7c04780478",
  n:"7c040478",o:"38444438",p:"fc242418",q:"182424fc",r:"7c080404",s:"48545424",t:"043f4420",
  u:"3c40407c",v:"1c2040201c",w:"3c4030403c",x:"4428102844",y:"1ca0a07c",z:"64544c44",
  Б:"7f49494931",Г:"7f010101",Д:"e05847417fc0",Ё:"7c55545544",Ж:"7714081477",З:"2241494936",
  И:"7f1008047f",Й:"7c2112257c",Л:"403e01017f",П:"7f0101017f",У:"074848483f",Ф:"1c227f221c",
  Ц:"7f40407fc0",Ч:"070808087f",Ш:"7f407f407f",Щ:"7f407f407fc0",Ъ:"017f484830",Ы:"7f4830007f",
  Ь:"7f484830",Э:"224149493e",Ю:"7f083e413e",Я:"462919097f",б:"384a494931",в:"7c545428",
  г:"7c040404",д:"c078447cc0",ё:"38555419",ж:"6c1010106c",з:"28445428",и:"7c2010087c",
  й:"7c2112097c",к:"7c102844",л:"4038047c",м:"7c0810087c",н:"7c10107c",п:"7c04047c",
  т:"04047c0404",ф:"1824ff2418",ц:"7c40407cc0",ч:"0c10107c",ш:"7c407c407c",щ:"7c407c407cc0",
  ъ:"047c5030",ы:"7c5030007c",ь:"7c505020",э:"28545438",ю:"7c10384438",я:"4854347c"
};
for (const [i, letter] of [..."АВСЕКМНОРТХаеорсух"].entries()) {
  glyphs[letter] = glyphs["ABCEKMHOPTXaeopcyx"[i]];
}
const columns = ch => (glyphs[ch] || glyphs["?"]).match(/../g).map(hex => parseInt(hex,16));
const widthOf = (s, bold = false) => [...s].reduce((w, ch) => w + columns(ch).length + 1 + Number(bold), -1);
const lcd = $("#lcd").getContext("2d");
const pixels = new Uint8Array(84*48);
function box(x,y,w=1,h=1,color=1) {
  for (let j = Math.max(y,0); j < Math.min(y+h,48); j++) {
    if (x < 84 && x+w > 0) pixels.fill(color, j*84+Math.max(0,x), j*84+Math.min(84,x+w));
  }
}
function write(s, x, y, bold = false) {
  for (const ch of s) {
    for (const bits of columns(ch)) {
      for (let i=0; i<8; i++) if (bits & (1<<i)) box(x,y+i,bold ? 2 : 1);
      x++;
    }
    x += bold ? 2 : 1;
  }
}
function center(s,y,bold=true) { write(s,Math.floor((84-widthOf(s,bold))/2),y,bold) }
function action(s) {
  const d = Math.floor((78-widthOf(s,true))/2);
  box(4,41,d-5);
  box(85-d,41,d-5);
  center(s,37);
  $("#display").setAttribute("aria-label",s);
  $('[data-key="ok"]').setAttribute("aria-label",s);
}
function sprite(rows,x,y) {
  rows.forEach((row,j) => [...row].forEach((ch,i) => { if(ch==="#") box(x+i,y+j) }));
}
function paint() {
  lcd.clearRect(0,0,420,240);
  pixels.forEach((on, i) => {
    lcd.fillStyle = on ? "#1c2a15" : "#364b1a0b";
    lcd.fillRect(i%84*5,Math.floor(i/84)*5,on?4.8:4,on?4.8:4);
  });
}
function statusBar() {
  for (let i=0; i<4; i++) box(4+i*3,8-i*2,2,1+i*2);
  const date = new Date();
  center([date.getHours(),date.getMinutes()].map(n=>String(n).padStart(2,"0")).join(":"),2,false);
  box(67,3,12,6);
  box(79,5,1,2);
  box(68,4,10,4,0);
  for(let i=0; i<3; i++) box(69+i*3,5,2,2);
}
const mascot = [
  "                            #########",
  "                          #############",
  "                         ###         ###",
  "                        ###     ###    ###",
  "                        ##      # #     ####",
  "                       ###      ###       ###",
  "                       ##               #  ##",
  "                       ##                  ##",
  "                       ##    ###          ###",
  "                       ##     ##############   ##",
  "         ######        ##       ##         ####",
  "       ##########      ###    ###              ##",
  "      ###      ###      ##    ##",
  "     ###        ###     ##   ###",
  "##   ##    ##    ##     ##    ##",
  "###  ##   ####   ###   ###    ##",
  " ##  ##   ####    ### ###     ##",
  " ######  ######    #####     ###",
  "  ####   ### ###            ###",
  "   ##   ###   ####        ####",
  "   #######      ############",
  "    ####          ########"
];
const apple = [
  "     #   ##",
  "      # ##",
  "      ###",
  "  #### ####",
  " ###########",
  "##  #########",
  "## ##########",
  "#############",
  "#############",
  " ###########",
  " ###########",
  "  #########",
  "   ### ###"
];
function intro() {
  statusBar();
  sprite(mascot,9,12);
  sprite(apple,62,18);
  action("Играть");
}

// Modes share the display, the centre key and a single audio output.
let mode = "snake";
let sound = true;
let audio, output;
const announce = message => { $("#status").textContent = message };
function unlock() {
  if (!sound) return;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  if (!audio) {
    audio = new Context();
    output = audio.createGain();
    output.connect(audio.destination);
  }
  if (audio.state === "suspended") audio.resume();
}
function beep(frequency, length = .055, volume = .035, wave = "sine") {
  if (!sound || !audio) return;
  const osc = audio.createOscillator(), envelope = audio.createGain();
  const t = audio.currentTime;
  osc.frequency.value = frequency;
  osc.type = wave;
  envelope.gain.setValueAtTime(0,t);
  envelope.gain.linearRampToValueAtTime(volume,t+.006);
  envelope.gain.exponentialRampToValueAtTime(.0001,t+length);
  osc.connect(envelope).connect(output);
  osc.start(t);
  osc.stop(t+length+.01);
  return osc;
}
$("#sound").onclick = () => {
  sound = !sound;
  unlock();
  if (output) output.gain.value = Number(sound);
  $("#sound").setAttribute("aria-pressed",sound);
  $("#sound span").textContent = sound ? "Звук вкл." : "Звук выкл.";
  if (sound && !playing) beep(880);
};

// Snake uses three LCD pixels per square and buffers up to two turns.
const directions = {2:[0,-1],4:[-1,0],6:[1,0],8:[0,1]};
const cols = 26, rows = 11;
let game = "intro", snake, food, direction, turns, timer, best = 0;
try { best = Number(localStorage.getItem("3310-best")) || 0 } catch {}
const score = () => snake.length-5;
function startGame(key="6") {
  snake = [[9,5],[8,5],[7,5],[6,5],[5,5]];
  direction = key === "4" ? "6" : key;
  food = [18,5];
  turns = [];
  runGame();
}
function runGame() {
  game = "running";
  clearTimeout(timer);
  timer = setTimeout(tick, 330);
  announce("Змейка. Направление задают стрелки или 2, 4, 6 и 8.");
}
function pauseGame() {
  if (game !== "running") return;
  clearTimeout(timer);
  game = "paused";
  announce("Пауза");
  render();
}
function finishGame(won) {
  game = won ? "won" : "lost";
  beep(won ? 988 : 155, .4, .05, "triangle");
  announce(`${won?"Победа":"Игра окончена"}. Счёт ${score()}`);
  render();
}
function tick() {
  if (game !== "running") return;
  if (turns.length) direction = turns.shift();
  const [dx,dy] = directions[direction];
  const x = snake[0][0]+dx, y = snake[0][1]+dy;
  const eating = x === food[0] && y === food[1];
  if (x<0 || x>=cols || y<0 || y>=rows ||
      snake.some(([a,b],i) => a===x && b===y && (eating || i<snake.length-1))) {
    finishGame(false);
    return;
  }
  snake.unshift([x,y]);
  if (eating) {
    beep(1046,.12,.04,"square");
    if (score() > best) {
      best = score();
      try { localStorage.setItem("3310-best",best) } catch {}
    }
    const empty = [];
    for (let a=0;a<cols;a++) {
      for (let b=0;b<rows;b++) {
        if (!snake.some(([u,v]) => u===a && v===b)) empty.push([a,b]);
      }
    }
    if (!empty.length) return finishGame(true);
    food = empty[Math.floor(Math.random()*empty.length)];
  } else snake.pop();
  render();
  timer = setTimeout(tick,Math.max(100,270-7*score()));
}
function snakeKey(key) {
  if (key === "clear") {
    clearTimeout(timer);
    game = "intro";
  } else if (key === "ok" || key === "5") {
    if (game === "running") pauseGame();
    else if (game === "paused") runGame();
    else startGame();
  } else if (directions[key]) {
    if (game === "intro") return startGame(key);
    if (game === "paused") runGame();
    if (game !== "running") return;
    const prev = turns.at(-1) || direction;
    if (turns.length < 2 && prev !== key && Number(prev)+Number(key) !== 10) turns.push(key);
  }
}
function drawGame() {
  if (game === "intro") return intro();
  if (game !== "running") {
    center(({paused:"Пауза",won:"Победа!",lost:"Конец игры"})[game],4);
    center("Счёт "+score(),16,false);
    center("Рекорд "+best,25,false);
    action(game==="paused" ? "Продолжить" : "Заново");
    return;
  }
  write("Счёт "+score(),3,2);
  const rec = "Рек. "+best;
  write(rec,81-widthOf(rec),2);
  box(2,11,80,35);
  box(3,12,78,33,0);
  snake.forEach(([x,y],i) => {
    box(3+x*3,12+y*3,3,3);
    if (i===0) box(4+x*3,13+y*3,1,1,0);
  });
  const [x,y] = food;
  box(4+x*3,12+y*3,1,3);
  box(3+x*3,13+y*3,3,1);
  $("#display").setAttribute("aria-label","Пауза");
  $('[data-key="ok"]').setAttribute("aria-label","Пауза");
}

// SMS composition. The native textarea owns the selection and handles mobile keyboards.
const editor = $("#editor");
const alphabets = [
  [" ", ".,!?-:1","абвг2","деёжз3","ийкл4","мноп5","рсту6","фхцч7","шщъы8","ьэюя9"],
  [" ", ".,!?-:1","abc2","def3","ghi4","jkl5","mno6","pqrs7","tuv8","wxyz9"]
];
let language = 0, upper = false, previousTap, preview = false, page = 0;
const maxChars = 160;
function smsLines() {
  const lines = [{text:"",start:0}];
  let offset = 0;
  for (const ch of editor.value) {
    const row = lines.at(-1);
    if (ch==="\n") lines.push({text:"", start:offset+1});
    else if (widthOf(row.text+ch)>75) lines.push({text:ch,start:offset});
    else row.text+=ch;
    offset+=ch.length;
  }
  return lines;
}
function drawSMS() {
  const lines = smsLines();
  const caret = editor.selectionStart;
  const current = lines.findLastIndex(row=>row.start<=caret);
  if (!preview) page = Math.max(0,current-1);
  write(preview ? "SMS" : (language ? (upper?"ABC":"abc") : (upper?"АБВ":"абв")),4,2);
  const counter = editor.value.length+"/160";
  write(counter,80-widthOf(counter),2);
  box(3,10,78);
  for (let i=0;i<2;i++) {
    const row = lines[page+i];
    if (!row) continue;
    const y = 14+i*10;
    write(row.text,4,y);
    if (!preview && page+i===current) {
      const prefix = row.text.slice(0,caret-row.start);
      box(4+widthOf(prefix),y,1,8);
    }
  }
  if (page>0) sprite([" # ","###"],80,14);
  if (page+2<lines.length) sprite(["###"," # "],80,29);
  action(preview ? "Изменить" : "Готово");
}
function editSMS() {
  preview = false;
  editor.focus({preventScroll:true});
  render();
}
function smsKey(key) {
  const now = performance.now(), old = previousTap;
  previousTap = null;
  if (key==="ok") {
    if (preview) return editSMS();
    editor.blur();
    preview = true;
    page = 0;
    announce("Просмотр SMS. "+editor.value);
    return;
  }
  if (preview) {
    if (key==="2" || key==="8") {
      page = Math.min(Math.max(0,smsLines().length-2), Math.max(0,page+(key==="2"?-1:1)));
    } else preview = false;
    return;
  }
  if (key==="*") upper = !upper;
  else if (key==="#") language = 1-language;
  else {
    let a = editor.selectionStart, b = editor.selectionEnd, value = "";
    if (key==="clear") {
      if (a===b && a>0) a -= [...editor.value.slice(0,a)].at(-1).length;
    } else if (key==="up" || key==="down") {
      const pos = key==="up" ? a-1 : b+1;
      editor.setSelectionRange(Math.max(0,pos),Math.max(0,pos));
      return;
    } else {
      const cycle = old && old.key===key && key!=="0" && now-old.time<850 && old.pos===a && a===b;
      if (cycle) a--;
      if (editor.value.length-(b-a)>=maxChars) return;
      const letters = alphabets[language][key];
      const index = cycle ? (old.index+1)%letters.length : 0;
      value = upper ? letters[index].toUpperCase() : letters[index];
      previousTap = {key, time:now, pos:a+1, index};
    }
    editor.setRangeText(value,a,b,"end");
  }
}
editor.addEventListener("input", () => { previousTap=null; render() });
editor.addEventListener("selectionchange", () => { if (mode==="sms") render() });

// Monophonic Nokia Tune, with the duration of each note in eighth notes.
const tune = [[1319,1],[1175,1],[740,2],[831,2],[1109,1],[988,1],[587,2],
  [659,2],[988,1],[880,1],[554,2],[659,2],[880,4]];
let playing = false, note = 0, noteStart, noteTime, frame, voice, tempo = 1;
function playNote(now) {
  const [freq,beats] = tune[note];
  noteStart = now;
  noteTime = beats*205/tempo;
  voice = beep(freq,noteTime/1000*.94,.063,"square");
}
function advanceTune(now) {
  if (!playing) return;
  if (now-noteStart>=noteTime) {
    note = (note+1)%tune.length;
    playNote(now);
  }
  render();
  frame = requestAnimationFrame(advanceTune);
}
function stopTone(reset=false) {
  playing = false;
  cancelAnimationFrame(frame);
  if (voice) voice.stop();
  voice = null;
  if (reset) note = 0;
}
function toneKey(key) {
  if (key==="clear") stopTone(true);
  if (key==="up" || key==="down") tempo = Math.min(1.6,Math.max(.5,tempo+(key==="up" ? .1 : -.1)));
  if (key!=="ok" && key!=="5") return;
  if (playing) return stopTone();
  playing = true;
  playNote(performance.now());
  frame = requestAnimationFrame(advanceTune);
  announce("Nokia Tune");
}
function drawTone() {
  center("Nokia Tune",3);
  const progress = playing ? Math.min(1,(performance.now()-noteStart)/noteTime) : 0;
  const peak = (tune[note][0]-550)/46;
  for (let i=0;i<18;i++) {
    const level = Math.exp(-Math.abs(i-peak)*.36);
    const wave = Math.abs(Math.sin(i*.62+progress*4+note));
    const height = Math.floor((level*6+wave*3)*(1-progress*.7));
    for(let j=0;j<=height;j++) box(7+i*4,30-j*2,3,1);
  }
  action(playing ? "Пауза" : "Слушать");
}
// Keep the initial printed legends, and show controls while a mode is in use.
const printed = [...document.querySelectorAll(".legend")].map(node => ({
  node, digit:node.closest("button").dataset.key, original:node.innerHTML
}));
let layout;
function updateLegends() {
  const next = mode==="sms" ? mode+language+upper : mode==="snake" ? game : mode;
  if (layout===next) return;
  layout=next;
  for (const {node,digit,original} of printed) {
    let label;
    if (mode==="sms") {
      label = ({"0":"␣","1":".,!?","*":"↑","#":language?"РУ":"EN"})[digit] ||
        alphabets[language][digit].slice(0,-1);
      if (upper) label = label.toUpperCase();
    } else if (mode==="snake" && (game==="running" || game==="paused")) {
      label = ({"2":"↑","4":"←","5":game==="paused"?"▶":"Ⅱ","6":"→","8":"↓"})[digit];
    }
    const size = !label ? 0 : label.length===1 ? 22 : label.length>3 ? 13 : 16;
    node.innerHTML = label
      ? `<text x="59" y="32" font-size="${size}" font-weight="bold">${label}</text>`
      : original;
    node.closest("button").setAttribute("aria-label",label ? digit+" "+label : digit);
  }
}
function render() {
  updateLegends();
  pixels.fill(0);
  if (mode==="snake") drawGame();
  if (mode==="sms") drawSMS();
  if (mode==="tone") drawTone();
  paint();
}

// Route both physical and on-screen controls through the same actions.
const menu = document.querySelectorAll("[data-mode]");
const dialog = $("dialog");
function selectMode(next, fromMenu=true) {
  unlock();
  if (next===mode && fromMenu && mode!=="sms") return press("ok");
  pauseGame();
  stopTone(true);
  previousTap = null;
  preview = false;
  mode = next;
  editor.hidden = mode!=="sms";
  menu.forEach(button => button.setAttribute("aria-pressed",button.dataset.mode===mode));
  if (mode==="sms" && fromMenu) editSMS();
  if (mode==="tone" && fromMenu) toneKey("ok");
  render();
}
function press(key) {
  unlock();
  if (mode==="snake" && game==="intro" && (key==="up" || key==="down")) {
    selectMode(key==="up" ? "tone" : "sms",false);
    return;
  }
  if (mode==="tone" && !playing && (key==="up" || key==="down")) {
    selectMode(key==="up" ? "sms" : "snake",false);
    return;
  }
  if (mode==="sms" && !editor.value && (key==="up" || key==="down")) {
    selectMode(key==="up" ? "snake" : "tone",false);
    return;
  }
  if (mode==="snake") snakeKey(key==="up" ? "2" : key==="down" ? "8" : key);
  if (mode==="sms") {
    if (preview && key==="up") key="2";
    if (preview && key==="down") key="8";
    smsKey(key);
    beep(600+40*digits.indexOf(key));
  }
  if (mode==="tone") toneKey(key);
  render();
}
menu.forEach(button => button.onclick = () => selectMode(button.dataset.mode));
const keys = document.querySelectorAll(".key");
keys.forEach(button => {
  button.onclick = event => {
    let key = button.dataset.key;
    if (key==="arrows") {
      const rect = button.getBoundingClientRect();
      key = event.detail && event.clientX>rect.left+rect.width/2 ? "up" : "down";
    }
    press(key);
  };
});
function flash(key) {
  const button = $('[data-key="'+key+'"]');
  if (!button) return;
  button.classList.add("pressed");
  setTimeout(()=>button.classList.remove("pressed"),115);
}
let swipe;
const display = $("#display");
display.onpointerdown = event => {
  swipe = null;
  if (mode!=="snake") return;
  swipe = [event.clientX,event.clientY];
  display.setPointerCapture(event.pointerId);
};
display.onpointerup = event => {
  if (!swipe) return;
  const dx = event.clientX-swipe[0], dy = event.clientY-swipe[1];
  if (Math.max(Math.abs(dx),Math.abs(dy))<12) {
    swipe = null;
    return;
  }
  const key = Math.abs(dx)>Math.abs(dy) ? (dx>0?"6":"4") : (dy>0?"8":"2");
  press(key);
  flash(key);
};
display.onclick = event => {
  if (swipe && event.detail) { swipe=null; return }
  if (mode==="sms" && event.detail) {
    const rect = display.getBoundingClientRect();
    if (event.clientY < rect.top + rect.height*.72) return editSMS();
  }
  flash("ok");
  press("ok");
};
// A mouse click should not redirect the following Space or Enter to the last keycap.
document.addEventListener("click", event => {
  if (event.detail && document.activeElement?.matches("main button")) document.activeElement.blur();
});
const shortcuts = {ArrowUp:"2", ArrowDown:"8", ArrowLeft:"4", ArrowRight:"6",
  KeyW:"2", KeyA:"4", KeyS:"8", KeyD:"6"};
document.addEventListener("keydown",event => {
  if (dialog.open || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
  const key = event.key;
  if ((key==="Enter" || key===" ") && event.target.matches("button:focus-visible")) return;
  let code;
  if (key==="Escape" || (mode!=="sms" && event.code==="KeyC")) code="clear";
  else if (key==="Enter") code="ok";
  else if (mode==="sms" && !preview) {
    if (key==="Backspace" && event.target!==editor) code="clear";
    else {
      if (event.target!==editor && key.length===1) {
        event.preventDefault();
        editSMS();
        if (editor.value.length-editor.selectionEnd+editor.selectionStart<maxChars)
          editor.setRangeText(key,editor.selectionStart,editor.selectionEnd,"end");
        previousTap=null;
        render();
      }
      return;
    }
  } else if (key===" ") code="ok";
  else if (key==="Backspace") code="clear";
  else if (mode==="tone" && ["ArrowUp","ArrowDown"].includes(key)) code=key==="ArrowUp"?"up":"down";
  else code = shortcuts[event.code] || (digits.includes(key) ? key : null);
  if (!code) return;
  event.preventDefault();
  if (event.repeat && code!=="clear") return;
  flash(code);
  press(code);
});

const instructions = {
  snake: [
    ["Направление","← ↑ ↓ →"],["На телефоне","2 4 6 8"],["Старт и пауза","5 / Пробел"],["Вернуться в меню","C / Esc"]
  ],
  sms: [
    ["Буквы по кругу","2 – 9"],["Пробел и знаки","0 / 1"],["Смена регистра","*"],["Русский и английский","#"],
    ["Стереть символ","C"],["Просмотр и ввод","Enter"],["Листать текст","▼ ▲"]
  ],
  tone: [
    ["Запуск и пауза","5 / Пробел"],["Изменить темп","▼ ▲"],["В начало","C / Esc"]
  ]
};
$("#help").onclick = () => {
  pauseGame();
  $("#guide").innerHTML = instructions[mode].map(([label,key]) =>
    `<div><span>${label}</span><kbd>${key}</kbd></div>`).join("");
  dialog.showModal();
};
dialog.onclick = event => {
  const rect = dialog.getBoundingClientRect();
  if (event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) dialog.close();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    pauseGame();
    if (playing) stopTone();
  }
  render();
});
setInterval(()=>{ if (mode==="snake" && game==="intro") render() },1000);
render();
