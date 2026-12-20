'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];
const cases = [
  ['Синий', '#344465', '090f1c', '182139', '2b3956', '43516d', '687891', 'a4afbf'],
  ['Серебристый', '#c4c6c6', '25292e', '73797f', 'afb3b6', 'c8ccce', 'e4e6e4', 'ffffff'],
  ['Бордовый', '#a3404b', '1d090e', '4b1524', '862938', 'a94651', 'ca737a', 'f4c3bb'],
  ['Бирюзовый', '#317c77', '06191e', '12383f', '1e6265', '317c7c', '61a49e', 'b2d8d1']
];

// The shell, display window and keys all share the same 360 × 780 coordinate space.
const shell = 'M180 5 C236 5 287 9 311 23 C344 42 356 85 358 146 C361 228 351 330 345 416 C341 489 351 580 346 651 C342 709 325 747 287 762 C259 773 215 776 180 776 C145 776 101 773 73 762 C35 747 18 709 14 651 C9 580 19 489 15 416 C9 330 -1 228 2 146 C4 85 16 42 49 23 C73 9 124 5 180 5Z';
const rim = 'M180 75 C229 75 277 77 310 87 Q334 94 336 122 C341 170 336 270 331 311 Q327 354 302 377 C266 411 221 431 180 431 C139 431 94 411 58 377 Q33 354 29 311 C24 270 19 170 24 122 Q26 94 50 87 C83 77 131 75 180 75Z';
const glass = 'M180 88 Q255 88 300 97 Q319 101 321 122 C325 176 322 251 318 290 Q317 305 298 314 C255 332 225 343 180 343 C135 343 105 332 62 314 Q43 305 42 290 C38 251 35 176 39 122 Q41 101 60 97 Q105 88 180 88Z';
const wordmark = `<path id="nokia" fill-rule="evenodd" d="M0 25V0H13L28 18V0H36V25H23L8 7V25Z
M50 0H67Q77 0 77 8V17Q77 25 67 25H50Q40 25 40 17V8Q40 0 50 0ZM52 6Q49 6 49 9V16Q49 19 52 19H65Q68 19 68 16V9Q68 6 65 6Z
M81 0H90V10L103 0H115L99 12L116 25H103L90 15V25H81ZM117 0H126V25H117ZM128 25L141 0H153L166 25H156L154 20H139L137 25ZM142 14H151L146.5 5Z"/>`;

function gradient(id, colors, direction = 'x') {
  const vector = { x: '', y:'x2="0%" y2="100%"', d:'x2="60%" y2="100%"' }[direction];
  return `<linearGradient id="${id}" ${vector}>` + colors.map(([x, color, a = 1]) =>
    `<stop offset="${x}%" stop-color="#${color}" stop-opacity="${a}"/>`
  ).join('') + '</linearGradient>';
}

function plastics([,, edge, deep, mid, light, gleam, shine]) {
  return [
    gradient('paint', [[0,edge],[.6,mid],[1.8,light],[4.2,gleam],[7,light],[16,mid],[40,mid],[78,deep],[89,deep],[94,mid],[97,deep],[99,edge],[100,'05060b']]),
    gradient('light', [[0,shine,.95],[.6,shine,.76],[1.8,gleam,.75],[4.5,light,.3],[10,mid,0],[40,deep,0],[53,edge,.24],[59,mid,.22],[74,mid,.12],[92,deep,.14],[97,edge,.45],[99.7,edge,.94],[100,'060710',1]], 'y'),
    gradient('side', [[0,'ffffff',.42],[3,'ffffff',.18],[15,'ffffff',0],[65,'000000',0],[95,'02050a',.26],[100,'02050a',.5]]),
    gradient('cap', [[0,shine],[1.6,gleam],[5,light],[8,mid],[25,deep],[80,deep],[95,edge],[100,edge]], 'y')
  ].join('');
}

function materials() {
  return [
    gradient('rimEdge', [[0,'70767f'],[2,'dadcde'],[12,'e6e7ea'],[24,'9c9fa2'],[72,'a4a8ad'],[92,'6c737b'],[98,'acb1bc'],[100,'40434b']]),
    gradient('metal', [[0,'777c84'],[1,'cdd0d1'],[2.2,'f3f4f3'],[5,'dadcde'],[12,'c3c6c9'],[34,'d2d3d5'],[53,'bfc2c6'],[81,'a0a4ac'],[94,'9ca1aa'],[98,'85888e'],[100,'575962']]),
    gradient('metalLight', [[0,'ffffff',.79],[4,'ffffff',0],[43,'ffffff',0],[69,'4b515d',.13],[77,'666872',.24],[90,'ffffff',.1],[97,'545769',.23],[100,'1e222b',.4]], 'y'),
    gradient('bezel', [[0,'30333a'],[22,'23262c'],[48,'191c21'],[77,'101216'],[100,'181a20']], 'd'),
    gradient('gloss', [[0,'ffffff',.19],[46,'ffffff',.03],[46.3,'ffffff',0],[100,'ffffff',0]], 'd'),
    gradient('lcdEdge', [[0,'050509'],[60,'24292b'],[96,'40454d'],[100,'72767a']], 'y'),
    gradient('crystal', [[0,'718448'],[3,'a1b76c'],[9,'b7cd80'],[43,'cbde92'],[90,'c2d488'],[100,'b1c67c']], 'y'),
    gradient('lcdShade', [[0,'243311',.5],[1,'243311',.22],[4,'536a36',.08],[20,'fdffa1',.04],[69,'fdffad',.05],[97,'485823',.03],[100,'33451d',.21]]),
    gradient('hole', [[0,'000108'],[73,'0b0c15'],[100,'14161a']], 'y'),
    gradient('socket', [[0,'0e111c'],[59,'080a11'],[90,'11141b'],[100,'3b4352']], 'y'),
    gradient('rubber', [[0,'f0f2f1'],[18,'dadcdd'],[40,'b2b6bc'],[76,'868c97'],[92,'636875'],[100,'434751']], 'y'),
    gradient('key', [[0,'ffffff'],[15,'eef0f1'],[49,'e0e3e5'],[82,'c9cdd2'],[93,'a4aab2'],[100,'767e8b']], 'y'),
    gradient('keySides', [[0,'4f5665',.34],[3.5,'ffffff',.4],[9,'ffffff',.24],[29,'ffffff',0],[63,'737887',0],[88,'666d79',.08],[96,'242a3b',.2],[100,'1d1e26',.49]]),
    gradient('blue', [[0,'00246d'],[33,'0062dc'],[76,'168afe'],[100,'003e98']], 'y'),
    `<radialGradient id="bulb" cx="30%" cy="20%" r="80%"><stop stop-color="white" stop-opacity=".55"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>`,
    ...[1,2,4,7].map(n => `<filter id="blur${n}" x="-40%" y="-70%" width="180%" height="260%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="${n}"/></filter>`)
  ].join('');
}

function housing() {
  let speaker = '';
  for (const [i, width] of [34, 55, 60, 53, 32].entries()) {
    const y = 31 + 7.3 * i;
    const attr = `x="${180-width/2}" width="${width}" height="4.25" rx="2.1"`;
    speaker += `<rect ${attr} y="${y+1.25}" fill="#ffffff" opacity=".27"/>
      <rect ${attr} y="${y}" fill="url(#hole)" stroke="#0a0e17" stroke-width=".7"/>
      <rect x="${182-width/2}" y="${y+.55}" width="${width-4}" height="1.7" rx="1" fill="#03040a"/>`;
  }
  return `
    <use href="#body" y="3" fill="#101321" stroke="#13151c" stroke-width="1.4"/>
    <use href="#body" fill="url(#paint)"/>
    <g clip-path="url(#bodyClip)">
      <use href="#body" fill="url(#light)"/>
      <use href="#body" stroke="url(#side)" stroke-width="28" fill="none" filter="url(#blur7)"/>
      <use href="#body" stroke="url(#side)" stroke-width="6" fill="none"/>
      <path d="M22 622 C24 558 25 506 22 427 C21 361 11 268 10 179 Q10 55 65 29" fill="none" stroke="#fff" opacity=".085" stroke-width="9" filter="url(#blur4)"/>
      <path d="M12 200 Q9 78 46 41 Q69 16 177 15 Q275 15 309 38" stroke="white" opacity=".15" stroke-width="10" filter="url(#blur7)" fill="none"/>
      <use href="#body" stroke="url(#cap)" stroke-width="4" fill="none"/>
      <use href="#body" stroke="#050712" stroke-width="1.6" opacity=".75" fill="none"/>
      <use href="#rim" fill="#000412" y="5" stroke="#000411" stroke-width="3" filter="url(#blur4)" opacity=".65"/>
      <path d="M45 733 Q180 792 315 733 Q268 775 180 770 Q92 775 45 733" fill="url(#cap)" opacity=".25" filter="url(#blur4)"/>
    </g>
    ${speaker}
    <rect x="163" y="747" width="34" height="6" rx="3" fill="#fff" opacity=".18"/>
    <rect x="163" y="746" width="34" height="5.6" rx="2.8" fill="#050814"/>
    <rect x="166" y="747" width="28" height="2.5" rx="1.25" fill="#010108"/>
    <use href="#rim" stroke="#0c0e18" stroke-width="4" fill="url(#rimEdge)"/>
    <use href="#rim" stroke="url(#metalLight)" stroke-width="1.3" fill="none"/>
    <g transform="translate(4 1) scale(.978 .985)">
      <use href="#rim" fill="url(#metal)"/>
      <use href="#rim" fill="url(#metalLight)"/>
      <use href="#rim" stroke="#fafafa" stroke-width="1.7" fill="none" opacity=".42" filter="url(#blur1)"/>
    </g>
    <use href="#glass" stroke="#f4f5f3" stroke-width="4.5" y="1" opacity=".54"/>
    <use href="#glass" stroke="#565861" stroke-width="4" fill="#272b31"/>
    <use href="#glass" stroke="#08080b" stroke-width="2" fill="url(#bezel)"/>
    <use href="#glass" stroke="#fff" stroke-width="1.5" fill="none" opacity=".22" transform="translate(2.4 3.2) scale(.986 .985)"/>
    <use href="#glass" fill="url(#gloss)"/>
    <use href="#nokia" transform="translate(118 106) scale(.747 .8)" fill="#f3f4f4"/>
    <rect x="47" y="137" width="266" height="156" rx="9" stroke="#17181a" stroke-width="2" fill="url(#lcdEdge)"/>
    <rect x="50" y="140" width="260" height="150" rx="6" fill="#0c100a"/>
    <g id="backlight">
      <rect x="50.5" y="140.5" width="259" height="149" rx="5.5" fill="url(#crystal)"/>
      <rect x="50.5" y="140.5" width="259" height="149" rx="5.5" fill="url(#lcdShade)"/>
    </g>
    <svg x="54" y="143" width="252" height="144" viewBox="0 0 84 48" id="display" role="img" aria-label="Экран телефона">
      <defs><pattern id="grid" width="1" height="1" patternUnits="userSpaceOnUse"><rect width=".91" height=".91" fill="#183109" opacity=".08"/></pattern></defs>
      <rect width="84" height="48" fill="url(#grid)"/>
      <path id="pixels" fill="#203211" d=""/>
    </svg>
    <path d="M56 141H304Q309 141 309 146V154L51 255V146Q51 141 56 141" fill="#fff" opacity=".045"/>`;
}

const sideKey = 'M-42 -3 C-42 -17 -34 -24 -20 -24 Q9 -23 29 -15 C43 -10 46 3 36 13 C26 23 -4 26 -26 21 Q-42 17 -42 -3Z';
const centerKey = 'M-44 -2 Q-43 -22 -23 -22 Q0 -21 23 -22 Q43 -22 44 -2 C45 18 28 24 0 24 C-28 24 -45 18 -44 -2Z';
const naviKey = 'M-53 -6 Q-48 -29 -26 -26 Q0 -21 26 -26 Q48 -29 53 -6 C61 16 31 30 0 30 C-31 30 -61 16 -53 -6Z';
const cancelKey = 'M-39 -8 C-41 -22 -33 -30 -19 -26 C-2 -21 16 -11 31 -4 C42 1 43 14 35 23 C29 31 18 28 5 23 C-17 14 -37 4 -39 -8Z';
const rocker = 'M-40 12 Q-42 1 -31 -5 C-9 -16 6 -23 20 -29 C35 -34 44 -21 40 -7 C35 11 -7 33 -24 32 Q-37 31 -40 12Z';

function keyShape(id, path, x, y, angle, legend, label, flip = false) {
  const shape = `d="${path}" transform="scale(${flip ? -1 : 1} 1)"`;
  const name = id === 'rocker' ? '' : `data-key="${id}" role="button" aria-label="${label}" tabindex="0"`;
  return `<g transform="translate(${x} ${y}) rotate(${angle})" ${name}>
    <g transform="translate(1 3)">
      <path ${shape} fill="#000410" stroke="#010410" stroke-width="8" opacity=".58" filter="url(#blur4)"/>
    </g>
    <path ${shape} fill="url(#socket)" stroke="url(#socket)" stroke-width="7"/>
    <g class="cap">
      <path ${shape} stroke="#00020b" stroke-width="2.6" transform-origin="0 0"/>
      <path ${shape} fill="url(#rubber)" stroke="#757783" stroke-width=".6"/>
      <g transform="translate(-.65 -3.4) scale(.972 .92)">
        <path ${shape} fill="url(#key)"/>
        <path ${shape} fill="url(#keySides)"/>
        <path ${shape} fill="url(#bulb)" stroke="#ffffff" stroke-width="1" stroke-opacity=".33"/>
      </g>
      <g transform="translate(0 -3)" fill="#141820" font-family="Arial,sans-serif">${legend}</g>
    </g>
    ${id === 'rocker' ? `
      <path d="M-50 -40H-9L14 40H-50Z" fill="transparent" role="button" data-key="down" aria-label="Вниз" tabindex="0"/>
      <path d="M-9 -40H50V40H14Z" fill="transparent" role="button" data-key="up" aria-label="Вверх" tabindex="0"/>` : ''}
  </g>`;
}

function keyboard() {
  let keys = keyShape('cancel', cancelKey, 81, 351, 0,
    '<text text-anchor="middle" x="-4" y="9" font-size="29" transform="rotate(30)">C</text>', 'Стереть или назад');
  keys += keyShape('ok', naviKey, 180, 382, 0,
    `<path fill="#ffffff" d="M-35 -1Q0 5 35 -1Q37 6 29 7Q0 12 -29 7Q-37 6 -35 -1"/>
     <path fill="url(#blue)" stroke="#063487" stroke-width=".9" d="M-34 -3 Q0 3 34 -3Q37 3 30 5Q0 11 -30 5Q-37 3 -34 -3"/>`, 'Выбрать');
  keys += keyShape('rocker', rocker, 278, 351, 0,
    `<path d="M-8 -14L10 19" fill="none" stroke="#90969d" stroke-width="1.5"/>
     <path d="M-7 -14L11 19" fill="none" stroke="white" opacity=".68"/>
     <path d="M-26 8H-9L-17.5 18Z M9 -5H26L17.5 -15Z"/>`);
  const latin = ['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','','⇧'];
  [...'123456789*0#'].forEach((id, i) => {
    const row = Math.floor(i / 3), col = i % 3 - 1;
    const x = 180 + col * (100 - Math.max(0, row-1)*1.5);
    const y = 478 + 72 * row - Math.abs(col) * (18 - 3.6 * row);
    const number = id === '*' ?
      '<path d="M-16 -11V11M-26 -5L-6 5M-26 5L-6 -5" fill="none" stroke="#171a21" stroke-width="3.2"/>' :
      `<text x="${latin[i].length === 4 ? -20 : -16}" y="10" text-anchor="middle" font-size="30">${id}</text>`;
    let secondary = `<text id="letters-${id}" x="${latin[i].length === 4 ? 8 : 13}" y="6" text-anchor="middle" font-size="${i>=9 ? 21 : 15.5}" font-weight="bold">${latin[i]}</text>`;
    if (i===0) secondary = '<path fill="none" stroke="#161b22" stroke-width="2.1" d="M5 5a4.6 4.6 0 1 1 .01 0H20a4.6 4.6 0 1 1 .01 0"/>';
    if (i===4) secondary += '<path d="M-5 15H5" stroke="#949aa1" stroke-width="3.2" stroke-linecap="round"/><path d="M-5 14H5" stroke="white" stroke-width="2.6" stroke-linecap="round"/>';
    if (i===10) secondary = '<path fill="none" stroke="#161b22" stroke-width="2.2" d="M5 1V6H23V1"/>';
    if (i===11) secondary = '<path fill="none" stroke="#161b22" stroke-width="2" d="M5 1L14 -9L23 1H18V9H10V1Z"/>';
    keys += keyShape(id, col ? sideKey : centerKey, x, y, -col*(10-row*1.35),
      number + secondary, `${id} ${latin[i]}`, col>0);
  });
  return keys;
}

function phoneMarkup(color) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 780" width="360" height="780" class="handset" aria-label="Nokia 3310">
    <defs>
      ${wordmark}
      <path id="body" d="${shell}"/>
      <path id="rim" d="${rim}"/>
      <path id="glass" d="${glass}"/>
      <clipPath id="bodyClip"><use href="#body"/></clipPath>
      <g id="plastics">${plastics(cases[color])}</g>
      ${materials()}
    </defs>
    <g data-key="power" role="button" tabindex="0" aria-label="Питание">
      <rect x="145" y="0" height="16" width="70" rx="8" fill="url(#rubber)" stroke="#292d34" stroke-width="1"/>
    </g>
    ${housing()}
    ${keyboard()}
    <path data-key="power" d="M137 0H223V22H137Z" fill="transparent"/>
    <g id="grain" clip-path="url(#bodyClip)" pointer-events="none"></g>
    <rect id="touchscreen" x="50" y="140" width="260" height="150" rx="6" fill="transparent"/>
  </svg>`;
}

// Each pair of hex digits is one column, with the top dot in bit zero.
const font = {
  ' ':'000000', '!':'5f', '?':'0201510906', '.':'60', ',':'8060', ':':'36',
  ';':'8066', '-':'080808', '+':'08083e0808', '=':'14141414', '/':'6010080403',
  '(': '1c2241', ')':'41221c', '[':'7f4141', ']':'41417f', '"':'030003', "'":'03',
  '*':'14083e0814', '#':'147f147f14', '@':'3e415d550e', '%':'6313086463',
  '_':'40404040', '<':'081422', '>':'221408', '|':'7f', '…':'4000400040',
  '&':'3649552250', '$':'244a7f5224', '№':'7f04087f05', '—':'0808080808',
  0:'3e4141413e',1:'42417f4040',2:'6251494946',3:'2241494936',4:'1814127f10',
  5:'2745454539',6:'3e49494930',7:'0101710907',8:'3649494936',9:'064949493e',
  A:'7e0909097e',B:'7f49494936',C:'3e41414122',D:'7f4141221c',E:'7f49494941',
  F:'7f09090901',G:'3e41495132',H:'7f0808087f',I:'417f41',J:'2040413f01',
  K:'7f08142241',L:'7f40404040',M:'7f020c027f',N:'7f0408107f',O:'3e4141413e',
  P:'7f09090906',Q:'3e4151215e',R:'7f09192946',S:'2649494932',T:'01017f0101',
  U:'3f4040403f',V:'1f2040201f',W:'7f2018207f',X:'6314081463',Y:'0304780403',Z:'6151494543',
  a:'2054545478',b:'7f444438',c:'38444444',d:'3844447f',e:'3854545418',
  f:'087e0901',g:'18a4a47c',h:'7f040478',i:'7d',j:'40807d',k:'7f102844',
  l:'3f40',m:'7c04780478',n:'7c040478',o:'38444438',p:'fc242418',q:'182424fc',
  r:'7c080404',s:'48545424',t:'043f4440',u:'3c40407c',v:'1c2040201c',
  w:'3c4038403c',x:'4428102844',y:'1ca0a07c',z:'4464544c44',
  Б:'7f49494931',Г:'7f01010101',Д:'e05e41417fe0',Ё:'7d555545',Ж:'63147f1463',
  З:'2241494936',И:'7f1008047f',Й:'7c2112097c',Л:'403e01017f',П:'7f0101017f',
  У:'074848483f',Ф:'1c227f221c',Ц:'7f40407fc0',Ч:'0f1010107f',Ш:'7f407f407f',
  Щ:'7f407f407fc0',Ъ:'017f484830',Ы:'7f4830007f',Ь:'7f484830',Э:'224949493e',
  Ю:'7f083e41413e',Я:'461909097f',
  б:'3c4a4a32',в:'7c545428',г:'7c040404',д:'e058447ce0',ё:'3855545518',
  ж:'6c107c106c',з:'44545428',и:'7c2010087c',й:'7c2112097c',к:'7c102844',
  л:'403804047c',м:'7c0810087c',н:'7c10107c',п:'7c04047c',т:'04047c0404',
  у:'1ca0a07c',ф:'38447f4438',ц:'7c40407cc0',ч:'1c10107c',ш:'7c407c407c',
  щ:'7c407c407cc0',ъ:'047c5030',ы:'7c5030007c',ь:'7c505020',э:'44545438',
  ю:'7c10384438',я:'4854547c'
};
for (const [i,c] of [...'АВЕКМНОРСТХаесорх'].entries()) font[c] = font['ABEKMHOPCTXaecopx'[i]];

const bitmap = new Uint8Array(84 * 48);
function box(x,y,w=1,h=1,ink=1) {
  for (let j = Math.max(y,0); j < Math.min(y+h,48); j++) {
    if (x + w > 0 && x < 84) bitmap.fill(ink, j*84 + Math.max(x,0), j*84 + Math.min(x+w,84));
  }
}
function sprite(x,y,rows) {
  rows.forEach((s,j) => [...s].forEach((value,i) => {
    if (value === '1') box(x+i,y+j);
  }));
}
const glyph = c => font[c] || font['?'];
const measure = s => [...s].reduce((w,c) => w + glyph(c).length/2 + 1, 0) - 1;
function write(s, x, y, ink=1) {
  for(const char of s) {
    const data = glyph(char);
    for(let i=0; i<data.length; i+=2) {
      let bits = parseInt(data.slice(i,i+2),16);
      for(let j=0; bits; j++,bits>>=1) if(bits&1) box(x,j+y,1,1,ink);
      x++;
    }
    x++;
  }
}
function center(text, y) { write(text, Math.floor((84-measure(text))/2),y) }
function end(text, y) { write(text, 83-measure(text), y) }
function drawPath() {
  let path = '';
  for(let i=0; i<bitmap.length; i++) {
    if(bitmap[i]) path += 'M' + (i%84) + ' ' + Math.floor(i/84) + 'h.93v.93h-.93Z';
  }
  return path;
}
const apple = ['00000110','00011000','01101110','11111111','10111111','10111111','11111111','01111110','00100100'];
const noteIcon = ['00011111','00010001','00010001','00010001','01110001','11110111','01101111','00000110'];
const envelope = ['11111111111','11000000011','10100000101','10010001001','10001110001','10000000001','11111111111'];

function standby() {
  sprite(1,1,['101000001','111000001','010000101','010000101','010010101','010010101','010010101']);
  sprite(70,1,['111111111111','100000000001','1011011011011','1011011011011','1011011011011','100000000001','111111111111']);
  center('Змейка',1);
  box(1,10,82);
  for (const [x,y] of [[0,2],[1,2],[1,1],[1,0],[2,0],[3,0],[4,0],[4,1],[4,2],[5,2],[6,2],[7,2],[7,1]]) {
    box(6+6*x,15+6*y,5,5);
  }
  sprite(54,19,['1111110','1111111','1111011','1111111','1111011','1111111','1111110']);
  sprite(61,21,['001','110','001']);
  sprite(69,18,apple);
  center('Играть',39);
}

function readSetting(name, fallback) {
  try { return localStorage.getItem('3310-' + name) ?? fallback; }
  catch { return fallback; }
}
function saveSetting(name, value) {
  try { localStorage.setItem('3310-' + name, value); }
  catch { /* The phone can also be used without storage. */ }
}

let mode = 'snake';
let powered = true;
let sound = readSetting('sound', 'yes') === 'yes';
let color = Number(readSetting('case','0'));
if (!cases[color]) color = 0;
const game = {
  state: 'ready', body: [], food: 0, heading: 1, queue: [], timer: 0,
  best: Number(readSetting('best', '0')) || 0
};
const turns = {up:-21, down:21, left:-1, right:1, 2:-21, 8:21, 4:-1, 6:1};
const score = () => Math.max(0, game.body.length - 6);
const pad = n => String(n).padStart(3,'0');

function snakeDisplay() {
  if (game.state === 'ready') return standby();
  sprite(1,0,apple);
  write(pad(score()),12,1);
  sprite(55,1,['011111110','111111111','101111101','011111110','000111000','000010000','001111100']);
  end(pad(game.best),1);
  box(0,10,84);
  const x = n => 4 * (n % 21);
  const y = n => 12 + 4 * Math.floor(n / 21);
  game.body.forEach((n,i) => {
    box(x(n),y(n),3,3);
    if (!i) box(x(n)+1,y(n)+1,1,1,0);
  });
  sprite(x(game.food), y(game.food)-1,['001','010','111','111','010']);
  if (game.state !== 'playing') {
    box(4,15,76,30);
    box(5,16,74,28,0);
    const paused = game.state === 'paused';
    center(paused ? 'Пауза' : game.state === 'won' ? 'Победа!' : 'Игра окончена',20);
    center(paused ? 'Продолжить' : 'Заново',33);
  }
}

function scheduleStep() {
  clearTimeout(game.timer);
  game.timer = setTimeout(step, Math.max(92, 250 - score() * 6));
}
function startGame(heading = 1) {
  game.state = 'playing';
  game.heading = heading;
  game.queue = [];
  game.body = [91,90,89,88,87,86];
  if (heading === -1) game.body = [97,98,99,100,101,102];
  game.food = heading === -1 ? 89 : 99;
  announce('Змейка. Игра началась');
  scheduleStep();
}
function pauseGame() {
  if (game.state === 'playing') {
    clearTimeout(game.timer);
    game.state = 'paused';
    announce('Пауза');
  }
}
function snakeKey(key) {
  const turn = turns[key];
  if (key === 'cancel') {
    if (game.state === 'playing') pauseGame();
    else game.state = 'ready';
  } else if (key === '0') startGame();
  else if (turn || key === 'ok' || key === '5') {
    if (game.state === 'playing' && !turn) return pauseGame();
    if (game.state === 'paused') {
      game.state = 'playing';
      scheduleStep();
    }
    if (game.state !== 'playing') return startGame(turn || 1);
    const last = game.queue.at(-1) || game.heading;
    if (turn && game.queue.length < 2 && Math.abs(turn) !== Math.abs(last)) game.queue.push(turn);
  }
}

function step() {
  if (mode !== 'snake' || !powered || game.state !== 'playing') return;
  const direction = game.heading = game.queue.shift() || game.heading;
  const head = game.body[0];
  const next = head + direction;
  const crash = next < 0 || next >= 21*9 || (direction === -1 && head%21 === 0)
    || (direction === 1 && head%21 === 20) || game.body.slice(0,-1).includes(next);
  if (crash) {
    game.state = 'over';
    announce('Игра окончена. Счёт ' + score());
    beep(330,.12);
    beep(196,.26,.12);
  } else {
    game.body.unshift(next);
    if (next === game.food) {
      beep(1047,.065);
      beep(1568,.08,.065);
      if (score() > game.best) {
        game.best = score();
        saveSetting('best', game.best);
      }
      const free = [];
      for(let i=0; i<189; i++) if(!game.body.includes(i)) free.push(i);
      if(free.length) game.food = free[Math.floor(Math.random()*free.length)];
      else {
        game.state = 'won';
        announce('Победа!');
      }
    } else game.body.pop();
    if(game.state === 'playing') scheduleStep();
  }
  render();
}

// The cursor and message limit count characters, including pasted Unicode.
const alphabets = ['Абв','абв','АБВ','Abc','abc','ABC','123'];
const groups = [
  [' 0','.,?!1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'],
  [' 0','.,?!1','abc2','def3','ghi4','jkl5','mno6','pqrs7','tuv8','wxyz9']
];
const sms = {
  stage:'edit', text:[...readSetting('draft','')].slice(0,160), cursor:0, recipient:'',
  alphabet:0, pending:null, timer:0, blink:true
};
sms.cursor = sms.text.length;
function linesOfText() {
  const lines = [{x:2, start:0, content:''}];
  sms.text.forEach((c,i) => {
    let line = lines.at(-1);
    const width = glyph(c).length / 2 + 1;
    if (c === '\n' || line.x + width > 82) {
      line = {x:2, start:i + (c==='\n' ? 1 : 0), content:''};
      lines.push(line);
    }
    if (c !== '\n') {
      line.content += c;
      line.x += width;
    }
  });
  return lines;
}
function smsDisplay() {
  const {stage,text,recipient,cursor,blink} = sms;
  if (stage === 'sent') {
    sprite(30,5,envelope);
    sprite(45,5,['0000001','0000011','0000110','1001100','1111000','0110000']);
    center('Отправлено',19);
    center('Новое',39);
    return;
  }
  sprite(1,1,envelope);
  if (stage === 'to') {
    center('Номер',1);
    box(1,10,82);
    const first = recipient.slice(0,13), last = recipient.slice(13);
    write(first,2,15);
    write(last,2,25);
    if (blink) box(measure(last || first)+3,last ? 25 : 15,1,8);
    center(/\d/.test(recipient) ? 'Отправить' : 'Назад',39);
    return;
  }
  write(alphabets[sms.alphabet],16,1);
  end(text.length + '/160',1);
  box(1,10,82);
  const lines = linesOfText();
  const current = lines.findLastIndex(l => l.start <= cursor);
  const first = Math.max(0, current-2);
  lines.slice(first,first+3).forEach((line,i) => {
    const y = 12+i*9;
    write(line.content,2,y);
    if(i+first===current) {
      const prefix = text.slice(line.start,cursor).join('');
      if(sms.pending) {
        const width = glyph(text[cursor-1]).length/2;
        box(measure(prefix)-width+2,y+7,width);
      } else if(blink) box(measure(prefix)+2,y,1,8);
    }
  });
  if (lines.length > 3) box(83,12+Math.round(first/(lines.length-3)*20),1,6);
  center(text.length ? 'Далее' : 'Писать',40);
}

function commitLetter() {
  clearTimeout(sms.timer);
  sms.pending = null;
  sms.blink = true;
}
function replaceText(chars, remove=0) {
  const items = [...chars].slice(0,160 - sms.text.length + remove);
  sms.cursor -= remove;
  sms.text.splice(sms.cursor,remove,...items);
  sms.cursor += items.length;
  sms.blink = true;
  saveSetting('draft',sms.text.join(''));
}
function insertText(chars) {
  commitLetter();
  if (sms.stage === 'to') {
    sms.recipient = (sms.recipient + chars.replace(/[^0-9+]/g,'')).replace(/(?!^)\+/g,'').slice(0,16);
  } else if(sms.stage === 'edit') replaceText(chars.replace(/\r/g,''));
}
function multiTap(key) {
  if(sms.alphabet===6 && key!=='*') return insertText(key);
  const cycle = sms.pending?.key === key;
  if (!cycle && sms.text.length===160) return;
  let letters = key==='*' ? '.,!?-+():;/*#@' : groups[Number(sms.alphabet>=3)][key];
  const before = sms.text.slice(0,sms.cursor - Number(cycle)).join('');
  if (sms.alphabet%3===2 || (sms.alphabet%3===0 && (!before || /[.!?]\s*$/.test(before)))) {
    letters = letters.toUpperCase();
  }
  const i = cycle ? (sms.pending.i + 1) % letters.length : 0;
  replaceText(letters[i],Number(cycle));
  clearTimeout(sms.timer);
  sms.pending = {key,i};
  sms.timer = setTimeout(() => {commitLetter(); render()},800);
}
function smsKey(key, literal) {
  if(sms.stage === 'sent') {
    sms.stage = 'edit';
    if(['ok','cancel','back'].includes(key)) return;
  }
  if (sms.stage === 'to') {
    if (key==='cancel' && sms.recipient) sms.recipient=sms.recipient.slice(0,-1);
    else if (key==='cancel' || key==='back' || (key==='ok' && !/\d/.test(sms.recipient))) sms.stage='edit';
    else if (key==='ok' && /\d/.test(sms.recipient)) {
      sms.stage='sent';
      sms.recipient='';
      sms.cursor=sms.text.length;
      replaceText('',sms.cursor);
      announce('Отправка SMS смоделирована');
      beep(988,.11);
      beep(1319,.2,.11);
    } else if (/^\d$/.test(key) || key==='*' || key==='+') insertText(key==='*' ? '+' : key);
  } else if (literal) insertText(key);
  else if (/^[0-9*]$/.test(key)) multiTap(key);
  else {
    commitLetter();
    if(key==='#') sms.alphabet = (sms.alphabet + 1) % alphabets.length;
    if(key==='cancel' && sms.cursor) replaceText('',1);
    if(key==='up' || key==='left') sms.cursor=Math.max(sms.cursor-1,0);
    if(key==='down' || key==='right') sms.cursor=Math.min(sms.cursor+1,sms.text.length);
    if(key==='ok') {
      if(sms.text.length) sms.stage='to';
      else focusTyping();
    }
  }
}

// Nokia Tune, from Gran Vals. Durations are measured in sixteenth notes.
const tune = [[88,1],[86,1],[78,2],[80,2],[85,1],[83,1],[74,2],[76,2],
  [83,1],[81,1],[73,2],[76,2],[81,6]];
const phrase = tune.reduce((n, [,length]) => n+length,0);
const ring = {playing:false,bpm:120,position:0,frame:0,origin:0,next:0,channel:null};
let audio, volume;
function audioReady() {
  if(!window.AudioContext) return;
  if(!audio) {
    try { audio = new AudioContext(); }
    catch { return; }
    volume = audio.createGain();
    volume.gain.value = +sound;
    volume.connect(audio.destination);
  }
  if(audio.state === 'suspended') audio.resume().catch(()=>{});
}
function tone(hz, start, duration, level, target) {
  if (!audio || !target || duration < .013) return;
  const wave = audio.createOscillator(), envelope = audio.createGain();
  wave.type='square';
  wave.frequency.value=hz;
  envelope.gain.setValueAtTime(0,start);
  envelope.gain.linearRampToValueAtTime(level,start+.004);
  envelope.gain.setValueAtTime(level,start+duration-.009);
  envelope.gain.linearRampToValueAtTime(0,start+duration);
  wave.connect(envelope);
  envelope.connect(target);
  wave.start(start);
  wave.stop(start+duration);
}
function beep(hz,duration=.035,delay=0) {
  if(sound && audio) tone(hz, audio.currentTime+delay,duration,.027,volume);
}
function ringDisplay() {
  sprite(1,1,noteIcon);
  center('Nokia Tune',1);
  sprite(75,1,sound
    ? ['00010010','00110001','11110101','11110101','11110101','00110001','00010010']
    : ['00010000','00110000','11110101','11110010','11110101','00110000','00010000']);
  box(1,10,82);
  let progress = ring.position % (phrase+3);
  const fraction = Math.min(progress/phrase,1);
  let height;
  const note = tune.find(([pitch,length]) => {
    if (progress < length) {
      height = Math.round(9 - 5*progress/length);
      return true;
    }
    progress-=length;
  });
  const initial = [2,3,5,3,6,8,7,5,3,5,7,4,3,6,8,5,7,4,2,3];
  for(let i=0; i<20; i++) {
    let count = initial[i];
    if (ring.position !== 0 || ring.playing) {
      const distance = note ? Math.abs(i-2-(note[0]-73)) : 0;
      const peak = note ? height/(1+distance*.58) : 0;
      const echo = note ? (2 + 1.8*Math.sin(i*1.72 + progress*4))*height/10 : 0;
      count = Math.min(9,Math.ceil(peak + echo + .5));
    }
    for(let y=0;y<count;y++) box(2+i*4,30-2*y,3,1);
  }
  box(2,35,79);
  box(2+Math.round(76*fraction),34,3,3);
  write(ring.playing ? 'Пауза' : 'Играть',1,40);
  end(ring.bpm+' BPM',40);
}

function musicTime() {return audio ? audio.currentTime : performance.now()/1000}
function playFrame() {
  if(!ring.playing) return;
  const beat = 15/ring.bpm;
  const t = musicTime();
  const elapsed = (t-ring.origin)/beat;
  // Schedule slightly ahead on the audio clock so rendering never sets the rhythm.
  while(ring.next < elapsed+.14/beat) {
    const index = ring.next % (phrase+3);
    let at = 0;
    const note = tune.find(([,length]) => {
      if(index<at+length) return true;
      at+=length;
    });
    if (note) {
      const start = ring.origin + ring.next*beat;
      const end = start + (at+note[1]-index)*beat - .019;
      tone(440 * 2**((note[0]-69)/12),Math.max(t,start),end-Math.max(t,start),.053,ring.channel);
      ring.next = Math.round(ring.next + at + note[1] - index);
    } else ring.next = Math.round(ring.next + phrase + 3 - index);
  }
  if(elapsed===0 || elapsed-ring.position >= .2) {
    ring.position=elapsed;
    render();
  }
  ring.frame=requestAnimationFrame(playFrame);
}
function playMusic() {
  if(audio) {
    ring.channel = audio.createGain();
    ring.channel.connect(volume);
  }
  ring.origin=musicTime()-ring.position*15/ring.bpm;
  ring.next=ring.position;
  ring.playing=true;
  playFrame();
}
function pauseMusic() {
  if (ring.playing) ring.position=(musicTime()-ring.origin)*ring.bpm/15;
  cancelAnimationFrame(ring.frame);
  ring.playing=false;
  ring.channel?.disconnect();
  ring.channel=null;
}
function musicKey(key) {
  const playing=ring.playing;
  if(key==='ok' || key==='5') {
    if(playing) pauseMusic();
    else playMusic();
  } else if(key==='0' || key==='cancel') {
    pauseMusic();
    ring.position=0;
    if(key==='0') playMusic();
  } else if(turns[key]) {
    pauseMusic();
    const faster = ['up','right','2','6'].includes(key);
    ring.bpm = Math.max(60,Math.min(200,ring.bpm + (faster?10:-10)));
    if(playing) playMusic();
  }
}

const icons = {
  snake: ['00000000000000','00000000000000','00111111001111','01111111001101','01100011001111','01100011000110','01100011000110','01100011000110','01100011000110','01100011111110','11100001111100','11000000000000','00000000000000','00000000000000'],
  sms: ['00000000000000','00000000000000','11111111111111','11111111111111','11011000011011','11001100110011','11000111100011','11000011000011','11000000000011','11000000000011','11111111111111','11111111111111','00000000000000','00000000000000'],
  ring: ['00000000001110','00000011111110','00011111111110','00011111100110','00011000000110','00011000000110','00011000000110','00011000000110','00011000111110','00011001111110','01111001111100','11111000111000','11110000000000','01100000000000'],
  sound: ['00000000000000','00000010000100','00000110000010','00001110010001','00011110001001','11111110001001','11111110001001','11111110001001','11111110001001','00011110001001','00001110010001','00000110000010','00000010000100','00000000000000'],
  muted: ['00000000000000','00000010000000','00000110000000','00001110000000','00011110010001','11111110001010','11111110000100','11111110000100','11111110001010','00011110010001','00001110000000','00000110000000','00000010000000','00000000000000'],
  help: ['00001111110000','00111111111100','00111000011100','00111000011100','00000000011100','00000001111000','00000011110000','00000111000000','00000111000000','00000111000000','00000000000000','00000111000000','00000111000000','00000111000000'],
  close: ['110000011','111000111','011101110','001111100','000111000','001111100','011101110','111000111','110000011'],
  arrow: ['00011000','00111100','01111110','11011011','00011000','00011000','00011000','00011000']
};
function icon(name,rotate=0) {
  let path='';
  const rows=icons[name];
  rows.forEach((s,y) => [...s].forEach((value,x) => {
    if(value==='1') path += 'M'+x+' '+y+'h1v1h-1Z';
  }));
  return `<svg class="icon" aria-hidden="true" viewBox="0 0 ${rows.length} ${rows.length}" style="transform:rotate(${rotate}deg)"><path d="${path}"/></svg>`;
}
const arrows = {left:-90, up:0, right:90, down:180};
const shortcuts = {
  snake: [[['up','left','down','right'],'Движение'],[['Пробел'],'Старт / пауза'],[['R'],'Заново']],
  sms: [[['А…Я','A…Z'],'Ввод текста'],[['Backspace'],'Стереть'],[['Enter'],'Выбрать']],
  ring: [[['Пробел'],'Старт / пауза'],[['up','down'],'Темп'],[['R'],'Сначала']]
};
function hintMarkup() {
  return shortcuts[mode].map(([keys,text]) => {
    const pad = keys.map(label => {
      const arrow = Object.hasOwn(arrows,label);
      const key = ({'Пробел':'ok', Enter:'ok',Backspace:'cancel',R:'0','А…Я':'typing','A…Z':'typing'})[label] || label;
      const name = ({left:'Влево',right:'Вправо',up:'Вверх',down:'Вниз'})[label] || label;
      return `<button class="key${!arrow && label.length>3 ? ' wide':''}" data-action="${key}" aria-label="${text}, ${name}">${arrow ? icon('arrow',arrows[label]) : label}</button>`;
    }).join('');
    return `<div class="hint"><div class="combo${keys.length===4 ? ' arrows':''}">${pad}</div><span>${text}</span></div>`;
  }).join('');
}

// Interactive controls
const phone = $('#phone');
const typing = $('#typing');
const manual = $('#manual');
const soundButton = $('#sound');
phone.innerHTML = phoneMarkup(color);
const display = $('#display');
const pixels = $('#pixels');
const touch = $('#touchscreen');
function announce(text) {
  $('#status').textContent = text;
}

// A small tile of translucent pigment softens the smooth gradients on the plastic.
function addGrain() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 192;
  const ctx=tile.getContext('2d');
  if(!ctx) return;
  const data = ctx.createImageData(192,192);
  for(let i=0;i<data.data.length;i+=4) {
    const n=Math.random()-.5;
    data.data.fill(n>0 ? 255 : 0,i,i+3);
    data.data[i+3]=Math.abs(n)*29;
  }
  ctx.putImageData(data,0,0);
  $('#grain').innerHTML=`<defs><pattern id="texture" patternUnits="userSpaceOnUse" width="108" height="108"><image width="108" height="108" href="${tile.toDataURL()}"/></pattern></defs><rect width="360" height="780" fill="url(#texture)"/>`;
}

function render() {
  bitmap.fill(0);
  if(powered) {
    if(mode==='snake') snakeDisplay();
    if(mode==='sms') smsDisplay();
    if(mode==='ring') ringDisplay();
  }
  pixels.setAttribute('d',drawPath());
}
function syncKeys() {
  const ru = mode==='sms' && sms.alphabet<3 && sms.stage==='edit';
  for(let i=2;i<=9;i++) {
    const label = $('#letters-'+i);
    label.textContent = groups[ru?0:1][i].replace('ё','').slice(0,-1);
    label.setAttribute('font-size',ru ? 13.8 : 15.5);
    label.setAttribute('x',ru ? 12 : label.textContent.length===4 ? 8 : 13);
    label.closest('[data-key]').setAttribute('aria-label',i+' '+label.textContent);
  }
  const action = mode==='snake' ? 'Играть или приостановить' : mode==='ring' ? 'Музыка или пауза' :
    sms.stage==='to' ? 'Отправить' : sms.text.length ? 'Далее' : 'Писать SMS';
  $('[data-key="ok"]').setAttribute('aria-label',action);
  display.setAttribute('aria-label', powered ? mode==='sms' && sms.stage==='edit' ?
    'SMS ' + sms.text.join('') : action : 'Телефон выключен');
  typing.hidden = mode!=='sms' || !powered || sms.stage==='sent';
  typing.inputMode=sms.stage==='to' ? 'tel' : 'text';
  typing.setAttribute('aria-label',sms.stage==='to' ? 'Номер получателя' : 'Текст SMS');
  if (typing.hidden) typing.blur();
}
function updateSound() {
  soundButton.innerHTML=icon(sound ? 'sound' : 'muted');
  soundButton.title = sound ? 'Выключить звук' : 'Включить звук';
  soundButton.setAttribute('aria-pressed',String(sound));
  if(volume) volume.gain.value=+sound;
}
function suspend() {
  pauseGame();
  pauseMusic();
  commitLetter();
  render();
}
function power(on) {
  powered=on;
  suspend();
  phone.classList.toggle('off',!powered);
  syncKeys();
  announce(powered ? 'Телефон включён' : 'Телефон выключен');
}
function selectMode(next) {
  suspend();
  mode=next;
  if(!powered) power(true);
  for(const item of $$('[data-mode]')) item.setAttribute('aria-pressed',String(item.dataset.mode===mode));
  $('#shortcuts').innerHTML=hintMarkup();
  syncKeys();
  render();
}
function focusTyping() {
  if(sms.stage==='sent') sms.stage='edit';
  commitLetter();
  syncKeys();
  typing.focus({preventScroll:true});
  render();
}
function pressAnimation(key) {
  const hardware = mode==='snake' ? ({up:'2',left:'4',down:'8',right:'6'})[key] || key : key;
  for (const el of $$('[data-key],[data-action]')) {
    if(el.dataset.key===hardware || el.dataset.action===key) {
      clearTimeout(el.pressTimer);
      el.classList.add('pressed');
      el.pressTimer=setTimeout(()=>el.classList.remove('pressed'),130);
    }
  }
}

function perform(key,literal=false) {
  audioReady();
  if(key==='power') return power(!powered);
  if(!powered) {
    if(key==='ok') power(true);
    return;
  }
  if(key==='typing') return focusTyping();
  if(!literal || /^[0-9*#]$/.test(key)) pressAnimation(key);
  if(mode==='snake') {
    beep(784,.022);
    snakeKey(key);
  }
  if(mode==='sms') {
    if(!literal) beep(880,.035);
    smsKey(key,literal);
    syncKeys();
  }
  if(mode==='ring') musicKey(key);
  render();
}

function showHelp() {
  suspend();
  manual.showModal();
}
$('#help').innerHTML=icon('help');
$('#help').addEventListener('click',showHelp);
$('#close').innerHTML=icon('close');
$('#close').addEventListener('click',()=>manual.close());
manual.addEventListener('click',e=>{
  if(e.target!==manual) return;
  const box=manual.getBoundingClientRect();
  if(e.clientX<box.left || e.clientX>box.right || e.clientY<box.top || e.clientY>box.bottom) manual.close();
});
for(const title of $$('[data-icon]')) title.insertAdjacentHTML('afterbegin',icon(title.dataset.icon));
for(const button of $$('[data-mode]')) {
  button.insertAdjacentHTML('afterbegin',icon(button.dataset.mode));
  button.addEventListener('click',()=>{
    audioReady();
    selectMode(button.dataset.mode);
    beep(784,.04);
  });
}
soundButton.addEventListener('click',()=>{
  audioReady();
  sound=!sound;
  saveSetting('sound',sound?'yes':'no');
  updateSound();
  render();
  if(sound && !ring.playing) beep(990,.065);
});

cases.forEach(([name,paint],i)=>{
  const button=document.createElement('button');
  button.className='swatch';
  button.style.setProperty('--color',paint);
  button.title=name;
  button.setAttribute('aria-label',name);
  button.setAttribute('aria-pressed',String(color===i));
  button.addEventListener('click',()=>{
    $('#plastics').innerHTML=plastics(cases[i]);
    $$('.swatch')[color].setAttribute('aria-pressed','false');
    color=i;
    button.setAttribute('aria-pressed','true');
    saveSetting('case',i);
  });
  $('#colors').append(button);
});

phone.addEventListener('click',e=>{
  const button=e.target.closest('[data-key]');
  if(button) perform(button.dataset.key);
});
$('#shortcuts').addEventListener('click',e=>{
  const button=e.target.closest('[data-action]');
  if(button) perform(button.dataset.action);
});
document.addEventListener('click',e=>{
  if(e.detail && document.activeElement?.matches('button,[data-key]') &&
    e.composedPath().includes(document.activeElement)) document.activeElement.blur();
});

let startPoint;
touch.addEventListener('pointerdown', e=>{
  startPoint={x:e.clientX,y:e.clientY};
  touch.setPointerCapture(e.pointerId);
});
touch.addEventListener('pointercancel',()=>startPoint=null);
touch.addEventListener('pointerup',e=>{
  if(!startPoint) return;
  const dx=e.clientX-startPoint.x,dy=e.clientY-startPoint.y;
  startPoint=null;
  if(mode==='snake' && Math.max(Math.abs(dx),Math.abs(dy))>12) {
    perform(Math.abs(dx)>Math.abs(dy) ? (dx>0?'right':'left') : (dy>0?'down':'up'));
  } else if(mode==='sms' && powered) focusTyping();
  else perform('ok');
});

// The native editor accepts mobile keyboards, speech input and composed characters.
typing.addEventListener('input',e=>{
  if(e.isComposing || !typing.value) return;
  insertText(typing.value);
  typing.value='';
  render();
});
typing.addEventListener('beforeinput',e=>{
  if(e.inputType==='deleteContentBackward' || e.inputType==='insertLineBreak') {
    e.preventDefault();
    perform(e.inputType==='insertLineBreak' ? 'ok' : 'cancel');
  }
});
document.addEventListener('paste',e=>{
  if(powered && mode==='sms' && sms.stage!=='sent' && !manual.open) {
    e.preventDefault();
    insertText(e.clipboardData.getData('text/plain'));
    render();
  }
});
document.addEventListener('keydown', e=>{
  if(manual.open || e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
  const k=e.key;
  if((k===' ' || k==='Enter') && e.target.closest('button,[data-key]')) {
    if(e.target.closest('[data-key]')) {
      e.preventDefault();
      if(!e.repeat) perform(e.target.closest('[data-key]').dataset.key);
    }
    return;
  }
  let key=({Enter:'ok',Backspace:'cancel',Escape:'cancel',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'})[k];
  let literal=false;
  if(mode==='sms') {
    if (k==='Escape') key='back';
    if (k.length===1) {
      key=k;
      literal=true;
    }
  } else {
    if (k===' ') key='ok';
    if (/^[0-9]$/.test(k)) key=k;
    if (e.code==='KeyR' || k.toLowerCase()==='r') key='0';
    if (e.code==='KeyC') key='cancel';
    if (k==='?') return showHelp();
  }
  if(!key) return;
  e.preventDefault();
  if(e.repeat && (key==='ok' || mode==='snake')) return;
  perform(key,literal);
});
setInterval(()=>{
  if(mode==='sms' && powered && !sms.pending && !manual.open) {
    sms.blink=!sms.blink;
    render();
  }
},540);
document.addEventListener('visibilitychange',()=>{
  if(document.hidden) suspend();
});
window.addEventListener('blur',()=>{
  pauseGame();
  render();
});

addGrain();
updateSound();
selectMode(mode);
