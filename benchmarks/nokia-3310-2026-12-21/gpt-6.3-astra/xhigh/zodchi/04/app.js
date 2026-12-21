const $=s=>document.querySelector(s);
const $$=s=>Array.from(document.querySelectorAll(s));
const icons={
 snake:`<path fill-rule='evenodd' d='M12 2h7v2h2v6h-2v2h-6v-2h-2V8H7v2H5v2h2v1h9v2h2v5h-2v2H4v-2H2v-3h3v2h10v-3H6v-1H3v-2H1V8h2V6h2V5h6V4h1zm4 3v2h2V5zM21 8h3v2h-3z'/>`,
 mail:`<path fill-rule='evenodd' d='M2 4h20v2h2v12h-2v2H2v-2H0V6h2zm2 2v2h3v2h3v2h4v-2h3V8h3V6zm-2 3v9h20V9h-2v2h-3v2h-3v2h-4v-2H7v-2H4V9z'/>`,
 music:`<path d='M8 4h5V3h5V2h4v15h-2v2h-5v-1h-2v-4h2v-1h4V7h-3v1h-5v11H9v2H4v-1H2v-4h2v-1h4z'/>`,
 sound:`<path d='M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14'/>`,
 mute:`<path d='M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6'/>`,
 arrow:`<path d='M12 20V4m-7 7 7-7 7 7'/>`,enter:`<path d='M20 5v10H4m5-5-5 5 5 5'/>`,
 repeat:`<path d='M20 8a4 4 0 0 0-4-4H6L3 7m0 0 3 3m-3 6a4 4 0 0 0 4 4h10l3-3m0 0-3-3'/>`,
 play:`<path d='M6 3v18l15-9z'/>`,pause:`<path d='M5 4h5v16H5zm9 0h5v16h-5z'/>`,stop:`<rect x='5' y='5' width='14' height='14' rx='2'/>`
};
function icon(name){const line=['arrow','sound','mute','enter','repeat'].includes(name);return `<svg viewBox='0 0 24 24' aria-hidden='true' ${line?`fill='none' stroke='currentColor' stroke-width='${name==='arrow'?2.4:2}' stroke-linecap='round' stroke-linejoin='round'`:`fill='currentColor'`}>${icons[name]}</svg>`}
$$('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const colors=[
 ['Тёмно-синий','#353e5d','#596886','#141a2e'],['Голубой','#6c95bb','#9dbfdb','#334d70'],['Бордовый','#953e52','#bc6976','#4b1929'],['Зелёный','#36726e','#649d92','#173c42'],['Серебристый','#b5b6c0','#e1e3e9','#626875']
];
const phone=$('#phone');
function finish(n){const c=colors[n];['--base','--light','--shade'].forEach((v,i)=>phone.style.setProperty(v,c[i+1]));$$('.swatch').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===n)))}
colors.forEach(([name,base,light,shade],i)=>{const b=document.createElement('button');b.className='swatch';b.title=name;b.setAttribute('aria-label',name);b.style.cssText=`--base:${base};--light:${light};--shade:${shade}`;b.onclick=()=>finish(i);$('#swatches').append(b)});
finish(0);
const shell=`M180 10C113 10 66 17 42 46C16 78 8 142 6 220C4 308 16 376 18 439C20 509 12 593 22 678C28 742 52 775 112 789Q180 803 248 789C308 775 332 742 338 678C348 593 340 509 342 439C344 376 356 308 354 220C352 142 344 78 318 46C294 17 247 10 180 10Z`;
const silver=`M180 100C96 100 33 115 21 173C12 215 18 293 29 313C39 333 70 343 94 365C113 383 117 410 141 428Q180 453 219 428C243 410 247 383 266 365C290 343 321 333 331 313C342 293 348 215 339 173C327 115 264 100 180 100Z`;
const centerKey=`M-42 -5C-40 -22 -25 -23 0 -23C25 -23 40 -22 42 -5C45 13 32 23 0 24C-32 23 -45 13 -42 -5Z`;
const sideKey=`M-40 -8C-37 -24 -20 -25 0 -23C21 -21 41 -13 41 3C41 19 25 24 3 23C-24 21 -44 12 -40 -8Z`;
const clearKey=`M-43 -6C-42 -22 -27 -27 -4 -24C22 -22 43 -13 43 2C43 18 23 24 2 23C-25 22 -44 11 -43 -6Z`;
const rocker=`M-3 -22C-25 -25 -42 -19 -48 -7C-57 9 -34 26 -3 23Q2 1 -3 -22Z`;
const navi=`M-52 -5C-51 -23 -28 -25 0 -25C28 -25 51 -23 52 -5C54 12 29 26 0 26C-29 26 -54 12 -52 -5Z`;
function hardware(code,label,x,y,angle,d,content,mirror=false){return `<g transform='translate(${x} ${y}) rotate(${angle})'><g class='hardware' role='button' tabindex='0' data-key='${code}' aria-label='${label}'>
 <g transform='scale(${mirror?-1:1} 1)'><path d='${d}' transform='translate(0 3.7) scale(1.085 1.19)' fill='url(#slot)'/><path d='${d}' transform='translate(0 1.8) scale(1.062 1.11)' fill='#101320'/></g>
 <g class='push'><g transform='scale(${mirror?-1:1} 1)'><path d='${d}' transform='translate(0 3.4)' fill='url(#keyedge)'/><path d='${d}' fill='url(#key)' stroke='#555b69' stroke-width='.9'/><path d='${d}' transform='translate(0 -1.7) scale(.955 .89)' fill='url(#keytop)' stroke='#fff' stroke-opacity='.44' stroke-width='1'/></g>${content}</g></g></g>`}
let keys='';
const letters=['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz'];
for(let r=0;r<4;r++)for(let c=0;c<3;c++){
 const i=r*3+c,k='123456789*0#'[i],x=[83,180,277][c],y=481+r*69+(c===1?10:0),angle=(1-c)*(10-r*1.6);
 let legend=`<text x='-17' y='8' font-size='26' text-anchor='middle'>${k}</text>`;
 if(i===0)legend+=`<g transform='translate(0 -4)' stroke='#192237' fill='none' stroke-width='2.2'><circle cx='5' cy='5' r='4.4'/><circle cx='21' cy='5' r='4.4'/><path d='M5 9.4H21'/></g>`;
 else if(i<9)legend+=`<text x='11' y='6' text-anchor='middle' font-size='${letters[i].length>3?14:16}'>${letters[i]}</text>`;
 else if(k==='*')legend=`<g transform='translate(-12 0)' stroke='#192237' stroke-width='3.7' stroke-linecap='round'><path d='M0 -10V10M-9 -5L9 5M9 -5L-9 5'/></g><text x='11' y='7' font-size='19'>+</text>`;
 else if(k==='0')legend+=`<path d='M1 -2v7h22v-7' fill='none' stroke='#192237' stroke-width='2.4'/>`;
 else legend+=`<path d='M3 1l8-8 8 8h-5v7H8V1Z' fill='#192237'/>`;
 keys+=hardware(k,k+(letters[i]?' '+letters[i]:''),x,y,angle,c===1?centerKey:sideKey,`<g transform='rotate(${-angle*.65})'>${legend}</g>`,c===2)
}
let grille='';
for(let i=-3;i<=3;i++){const x=180+i*13,h=31-Math.abs(i)*3.2;grille+=`<rect x='${x-4.9}' y='${64-h/2}' width='9.8' height='${h+2.7}' rx='4.9' fill='url(#grille)'/><rect x='${x-3.4}' y='${64-h/2+.5}' width='6.8' height='${h}' rx='3.4' fill='#101521'/><rect x='${x-2.2}' y='${64-h/2+2}' width='4.4' height='${h-3}' rx='2.2' fill='#080e1a'/>`}
phone.innerHTML=`<svg viewBox='0 0 360 800' xmlns='http://www.w3.org/2000/svg' aria-label='Корпус и клавиатура телефона'>
<defs>
<linearGradient id='rim'><stop stop-color='#070c18'/><stop offset='.014' stop-color='#414962'/><stop offset='.05' stop-color='#151c2d'/><stop offset='.5' stop-color='#0c1121'/><stop offset='.93' stop-color='#0c1121'/><stop offset='.985' stop-color='#3a4357'/><stop offset='1' stop-color='#090e1b'/></linearGradient>
<linearGradient id='body'><stop stop-color='var(--shade)'/><stop offset='.024' stop-color='var(--base)'/><stop offset='.062' stop-color='var(--light)'/><stop offset='.14' stop-color='var(--base)'/><stop offset='.6' stop-color='var(--base)'/><stop offset='.89' stop-color='var(--base)'/><stop offset='.96' stop-color='var(--shade)'/><stop offset='.99' stop-color='var(--base)'/><stop offset='1' stop-color='var(--shade)'/></linearGradient>
<linearGradient id='depth' x2='0' y2='1'><stop stop-color='white' stop-opacity='.33'/><stop offset='.03' stop-color='white' stop-opacity='.12'/><stop offset='.2' stop-color='white' stop-opacity='0'/><stop offset='.57' stop-color='#030718' stop-opacity='.08'/><stop offset='.83' stop-color='#050a16' stop-opacity='.01'/><stop offset='.96' stop-color='#050817' stop-opacity='.2'/><stop offset='1' stop-color='#030714' stop-opacity='.74'/></linearGradient>
<radialGradient id='shine' cx='.31' cy='.1' r='.8'><stop stop-color='white' stop-opacity='.12'/><stop offset='.7' stop-color='white' stop-opacity='0'/><stop offset='1' stop-color='#03071b' stop-opacity='.13'/></radialGradient>
<linearGradient id='grille' x2='0' y2='1'><stop stop-color='#121728'/><stop offset='.5' stop-color='#202945'/><stop offset='1' stop-color='#a5afc6'/></linearGradient>
<linearGradient id='metal' x1='.02' y1='.1' x2='.9' y2='.65'><stop stop-color='#7e8795'/><stop offset='.14' stop-color='#e5e8ec'/><stop offset='.31' stop-color='#b6bdc9'/><stop offset='.56' stop-color='#c8cdd5'/><stop offset='.82' stop-color='#a4abb8'/><stop offset='1' stop-color='#858d9d'/></linearGradient>
<linearGradient id='metalshine' x2='0' y2='1'><stop stop-color='#fff' stop-opacity='.5'/><stop offset='.23' stop-color='#fff' stop-opacity='0'/><stop offset='.65' stop-color='#323b51' stop-opacity='.13'/><stop offset='.76' stop-color='#fff' stop-opacity='.56'/><stop offset='.9' stop-color='#fff' stop-opacity='0'/><stop offset='1' stop-color='#384052' stop-opacity='.35'/></linearGradient>
<linearGradient id='edge' x2='.25' y2='1'><stop stop-color='#fbfdff'/><stop offset='.25' stop-color='#c5c8d1'/><stop offset='.55' stop-color='#747c8a'/><stop offset='1' stop-color='#e5e8ef'/></linearGradient>
<linearGradient id='glassrim' x2='0' y2='1'><stop stop-color='#4d5361'/><stop offset='.1' stop-color='#777e8b'/><stop offset='.83' stop-color='#a9b0ba'/><stop offset='1' stop-color='#e5e8ec'/></linearGradient>
<linearGradient id='lcdgreen' x1='.08' y1='0' x2='.76' y2='1'><stop stop-color='#a3b877'/><stop offset='.24' stop-color='#bfd491'/><stop offset='.54' stop-color='#c5d994'/><stop offset='1' stop-color='#afc17e'/></linearGradient>
<linearGradient id='screenedge' x2='0' y2='1'><stop stop-color='#26351c' stop-opacity='.6'/><stop offset='.065' stop-color='#26351c' stop-opacity='.1'/><stop offset='.18' stop-color='#26351c' stop-opacity='0'/><stop offset='.9' stop-color='#26351c' stop-opacity='0'/><stop offset='1' stop-color='#26351c' stop-opacity='.16'/></linearGradient>
<linearGradient id='slot' x2='0' y2='1'><stop stop-color='#050915'/><stop offset='.6' stop-color='#242a3b'/><stop offset='1' stop-color='#f7faff' stop-opacity='.3'/></linearGradient>
<linearGradient id='keyedge' x2='0' y2='1'><stop stop-color='#9a9da7'/><stop offset='.7' stop-color='#747a89'/><stop offset='1' stop-color='#535b6b'/></linearGradient>
<linearGradient id='key' x1='.2' y1='0' x2='.35' y2='1'><stop stop-color='#fff'/><stop offset='.18' stop-color='#e1e4e9'/><stop offset='.74' stop-color='#c1c6cf'/><stop offset='1' stop-color='#8c95a3'/></linearGradient>
<radialGradient id='keytop' cx='.4' cy='.2' r='.87'><stop stop-color='#f7f8f6'/><stop offset='.55' stop-color='#e1e3e6'/><stop offset='1' stop-color='#b7bec8'/></radialGradient>
<filter id='grain' x='0' y='0' width='100%' height='100%'><feTurbulence type='fractalNoise' baseFrequency='.82' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter>
<clipPath id='shellclip'><path d='${shell}'/></clipPath>
</defs>
<g class='hardware' data-key='power' tabindex='0' role='button' aria-label='Включить или выключить экран'><g class='push'><rect x='149' y='2' width='62' height='21' rx='9' fill='#121828'/><rect x='151' y='3' width='58' height='16' rx='8' fill='url(#metal)'/><path d='M171 6h18' stroke='#ffffff9e' stroke-width='1.5' stroke-linecap='round'/></g></g>
<path d='${shell}' fill='url(#rim)' stroke='#101526' stroke-width='1.6'/>
<g transform='translate(3.6 0) scale(.98 .988)'><path d='${shell}' fill='url(#body)' stroke='var(--shade)' stroke-width='2'/><path d='${shell}' fill='url(#shine)'/><path d='${shell}' fill='url(#depth)'/>
<path d='M19 201Q23 82 57 47Q91 13 184 15Q266 15 303 43' stroke='white' stroke-opacity='.24' fill='none' stroke-width='2.1'/>
<path d='M27 329Q35 411 29 541Q24 677 47 720' fill='none' stroke='white' stroke-opacity='.08' stroke-width='2.5'/>
<path d='M331 322Q324 426 330 529Q335 686 305 737' fill='none' stroke='#0b1020' stroke-opacity='.29' stroke-width='2'/></g>
<g clip-path='url(#shellclip)' opacity='.055' style='mix-blend-mode:overlay;pointer-events:none'><rect width='360' height='800' filter='url(#grain)'/></g>
${grille}
<path d='${silver}' transform='translate(0 3)' stroke='#11172a' stroke-width='6' fill='#141827'/>
<path d='${silver}' fill='url(#metal)' stroke='url(#edge)' stroke-width='3'/><path d='${silver}' fill='url(#metalshine)'/>
<path d='M27 190Q29 133 102 119M28 290Q35 324 81 343Q113 357 130 391' fill='none' stroke='#fff' stroke-opacity='.57' stroke-width='2'/>
<path d='M30 307Q66 340 180 339T330 307Q310 341 261 358Q230 375 230 392H130Q130 375 99 358Q50 341 30 307' fill='#f4f6fd' opacity='.23'/>
<path d='M105 99L107 132Q107 144 121 144H239Q253 144 253 132L255 99' fill='var(--base)' stroke='#222a3c' stroke-opacity='.45' stroke-width='2'/>
<path d='M104 100Q180 91 256 100L252 130Q251 141 239 141H121Q109 141 108 130Z' fill='var(--base)'/>
<path d='M107 129Q107 144 121 144H239Q253 144 253 129' fill='none' stroke='#f5f7fb' stroke-opacity='.65' stroke-width='1.6'/>
<g transform='translate(121 114)' fill='#f7f8f9' fill-rule='evenodd'>
<path d='M0 20V0H8L19 12.7V0H25V20H17L6 7V20ZM36 0H46Q54 0 54 7V13Q54 20 46 20H36Q28 20 28 13V7Q28 0 36 0ZM37 5Q34 5 34 8V12Q34 15 37 15H45Q48 15 48 12V8Q48 5 45 5ZM58 0H65V8L74 0H83L72 9.5L84 20H74L65 11.5V20H58ZM86 0H93V20H86ZM95 20L105 0H113L123 20H116L114 16H104L102 20ZM106 12H112L109 5Z' transform='scale(.96 1)'/></g>
<rect x='39' y='148' width='282' height='181' rx='18' fill='url(#glassrim)'/>
<rect x='43' y='151' width='274' height='174' rx='14' fill='#59606a'/><rect x='46' y='154' width='268' height='167' rx='11' fill='#252d2c'/>
<rect x='49' y='157' width='262' height='160' rx='8' fill='url(#lcdgreen)'/>
<rect x='49' y='157' width='262' height='160' rx='8' fill='url(#screenedge)'/>
<path d='M53 163Q53 160 60 160H298M52 167V306' stroke='#344220' fill='none' stroke-opacity='.28' stroke-width='2'/>
<path d='M52 250V166Q52 160 61 160H246Z' fill='white' opacity='.05'/>
<path d='M61 318H301Q312 318 312 308' stroke='#fff' stroke-opacity='.29' fill='none' stroke-width='1.5'/>
<path d='M117 385Q117 355 180 353T243 385Q243 419 180 424T117 385Z' fill='url(#glassrim)' opacity='.65'/>
${hardware('N','Выбрать',180,387,0,navi,`<rect x='-18' y='-5' width='36' height='6' rx='3' fill='#f7fbff'/><rect x='-18' y='-6' width='36' height='5.5' rx='2.75' fill='#2454ac'/><path d='M-14 -4H14' stroke='#4787dc' stroke-width='1.3'/>`)}
${hardware('C','Назад или стереть',72,402,32,clearKey,`<text x='0' y='9' text-anchor='middle' font-size='27' transform='rotate(-28)'>C</text>`)}
${hardware('D','Вниз',282,404,-36,rocker,`<path transform='translate(-24 0) rotate(36)' d='M-10 -5H10L0 7Z' fill='#293349'/>`)}
${hardware('U','Вверх',284,402,-36,rocker,`<path transform='translate(24 0) rotate(36)' d='M-10 5H10L0 -7Z' fill='#293349'/>`,true)}
${keys}
<ellipse cx='180' cy='755' rx='7.5' ry='4.2' fill='url(#grille)'/><ellipse cx='180' cy='754' rx='5.4' ry='2.7' fill='#090e1a'/>
<path d='M68 759Q109 782 180 782Q250 782 289 759' stroke='white' stroke-width='1.7' stroke-opacity='.1' fill='none'/>
</svg>`;

// The display is an 84 by 48 monochrome dot matrix.
const canvas=$('#lcd'),ctx=canvas.getContext('2d');
ctx.scale(6,6);
const ink='#253419';
const font={
 ' ':[0,0,0,0,0,0,0],'.':[0,0,0,0,0,6,6],',':[0,0,0,0,6,6,4],':':[0,6,6,0,6,6,0],';':[0,6,6,0,6,6,4],'!':[4,4,4,4,4,0,4],'?':[14,17,1,2,4,0,4],'-':[0,0,0,31,0,0,0],'+':[0,4,4,31,4,4,0],'/':[1,1,2,4,8,16,16],'*':[0,21,14,31,14,21,0],'#':[10,31,10,10,31,10,0],'(':[2,4,8,8,8,4,2],')':[8,4,2,2,2,4,8],'@':[14,17,23,21,23,16,14],'_':[0,0,0,0,0,0,31],'=':[0,0,31,0,31,0,0],'%':[25,26,2,4,8,11,19],'…':[0,0,0,0,0,0,21],
 0:[14,17,19,21,25,17,14],1:[4,12,4,4,4,4,14],2:[14,17,1,2,4,8,31],3:[30,1,1,14,1,1,30],4:[2,6,10,18,31,2,2],5:[31,16,16,30,1,1,30],6:[14,16,16,30,17,17,14],7:[31,1,2,4,8,8,8],8:[14,17,17,14,17,17,14],9:[14,17,17,15,1,1,14],
 A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],I:[14,4,4,4,4,4,14],J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],M:[17,27,21,21,17,17,17],N:[17,25,25,21,19,19,17],O:[14,17,17,17,17,17,14],P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
 Б:[31,16,16,30,17,17,30],Г:[31,16,16,16,16,16,16],Д:[7,9,9,9,9,31,17],Ё:[10,0,31,16,30,16,31],Ж:[21,21,21,14,21,21,21],З:[30,1,1,14,1,1,30],И:[17,17,19,21,25,17,17],Й:[10,4,17,19,21,25,17],Л:[7,9,9,9,9,9,17],П:[31,17,17,17,17,17,17],У:[17,17,17,15,1,1,14],Ф:[4,14,21,21,21,14,4],Ц:[18,18,18,18,18,31,1],Ч:[17,17,17,15,1,1,1],Ш:[21,21,21,21,21,21,31],Щ:[21,21,21,21,21,31,1],Ъ:[24,8,8,14,9,9,14],Ы:[17,17,17,29,21,21,29],Ь:[16,16,16,30,17,17,30],Э:[14,17,1,7,1,17,14],Ю:[18,21,21,29,21,21,18],Я:[15,17,17,15,5,9,17],
 a:[0,0,14,1,15,17,15],b:[16,16,30,17,17,17,30],c:[0,0,14,17,16,17,14],d:[1,1,15,17,17,17,15],e:[0,0,14,17,31,16,14],f:[6,9,8,28,8,8,8],g:[0,0,15,17,15,1,14],h:[16,16,30,17,17,17,17],i:[4,0,12,4,4,4,14],j:[2,0,6,2,2,18,12],k:[16,16,17,18,28,18,17],l:[12,4,4,4,4,4,14],m:[0,0,26,21,21,21,21],n:[0,0,30,17,17,17,17],o:[0,0,14,17,17,17,14],p:[0,0,30,17,30,16,16],q:[0,0,15,17,15,1,1],r:[0,0,22,25,16,16,16],s:[0,0,15,16,14,1,30],t:[8,8,28,8,8,9,6],u:[0,0,17,17,17,19,13],v:[0,0,17,17,17,10,4],w:[0,0,17,17,21,21,10],x:[0,0,17,10,4,10,17],y:[0,0,17,17,15,1,14],z:[0,0,31,2,4,8,31],
 б:[3,12,16,30,17,17,14],в:[0,0,30,17,30,17,30],г:[0,0,31,16,16,16,16],д:[0,0,7,9,9,31,17],ё:[10,0,14,17,31,16,14],ж:[0,0,21,21,14,21,21],з:[0,0,30,1,14,1,30],и:[0,0,17,19,21,25,17],й:[10,4,17,19,21,25,17],к:[0,0,17,18,28,18,17],л:[0,0,7,9,9,9,17],м:[0,0,17,27,21,17,17],н:[0,0,17,17,31,17,17],п:[0,0,31,17,17,17,17],т:[0,0,31,4,4,4,4],ф:[4,4,14,21,14,4,4],ц:[0,0,18,18,18,31,1],ч:[0,0,17,17,15,1,1],ш:[0,0,21,21,21,21,31],щ:[0,0,21,21,21,31,1],ъ:[0,0,24,8,14,9,14],ы:[0,0,17,17,29,21,29],ь:[0,0,16,16,30,17,30],э:[0,0,14,1,7,1,14],ю:[0,0,18,21,29,21,18],я:[0,0,15,17,15,9,17]
};
for(const [a,b] of Object.entries({А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X',а:'a',е:'e',о:'o',р:'p',с:'c',у:'y',х:'x'}))font[a]=font[b];
function px(x,y,w=1,h=1){ctx.fillRect(x,y,w,h)}
function erase(x,y,w=1,h=1){ctx.clearRect(x,y,w,h)}
function bitmap(rows,x,y){rows.forEach((s,j)=>{for(let i=0;i<s.length;i++)if(s[i]==='1')px(x+i,y+j)})}
function print(s,x,y,bold=false){for(const ch of String(s)){const glyph=font[ch]||font['?'];glyph.forEach((v,j)=>{for(let i=0;i<5;i++)if(v&(16>>i))px(x+i,y+j,bold?2:1,1)});x+=bold?7:6}}
function center(s,y,bold=false){print(s,Math.round((85-Array.from(s).length*(bold?7:6))/2),y,bold)}
function soft(s){const x=Math.floor((84-s.length*7+1)/2);center(s,40,true);if(x>8){bitmap(['100','110','111','110','100'],x-7,41);bitmap(['001','011','111','011','001'],84-x+4,41)}}
function status(){for(let i=0;i<4;i++)px(1+i*3,7-i*2,2,2+i*2);px(71,2,11,7);erase(72,3,9,5);px(82,4,2,3);px(73,4,7,3)}
function title(){status();const chars=[['0111110','1100011','0000011','0000110','0011110','0000011','0000011','1100011','0111110'],['0000000','0000000','1100011','1110111','1111111','1101011','1100011','1100011','1100011'],['0000000','0000000','0111110','1100011','1111111','1100000','1100000','1100011','0111110'],['0110110','0011100','1100011','1100111','1101111','1111011','1110011','1100011','1100011'],['0000000','0000000','1100011','1100110','1101100','1111000','1101100','1100110','1100011'],['0000000','0000000','0111110','0000011','0111111','1100011','1100011','1100111','0111011']];chars.forEach((ch,i)=>bitmap(ch,18+i*8,0));
 px(10,26,10,5);px(8,26,2,4);px(7,25,2,3);px(6,24,1,3);px(17,17,5,12);px(19,15,14,5);px(18,16,3,3);px(31,17,5,14);px(32,16,3,3);px(33,28,15,5);px(32,29,3,3);px(46,21,5,10);px(47,20,7,5);px(47,30,3,2);px(18,29,3,1);
 bitmap(['0011111100','0111111110','1111111111','1111100111','1111100111','1111111111','0111111110','0011111100'],51,18);px(61,23,3,1);px(64,22);px(64,24);
 bitmap(['00000100110','00000101100','00000110000','01111011110','11111111111','11011111111','10111111111','11111111111','11111111111','01111111110','01111111110','00111011100'],68,16);
 soft('Играть')}
let mode='game',on=true,sound=true;
function render(){ctx.clearRect(0,0,84,48);if(!on)return;ctx.fillStyle=ink;if(mode==='game')drawGame();else if(mode==='sms')drawSMS();else drawTone();ctx.fillStyle='rgba(92,111,58,.17)';for(let i=0;i<84;i++)px(i,0,.115,48);for(let i=0;i<48;i++)px(0,i,84,.115)}
function label(s){canvas.setAttribute('aria-label',s)}
let audio=null,voice=null;
function initAudio(){if(!sound)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(AC&&!audio)audio=new AC();if(audio&&audio.state==='suspended')audio.resume().catch(()=>{})}catch{}}
function silence(){if(voice){try{voice.stop()}catch{}voice=null}}
function beep(freq,seconds=.045,volume=.025,ring=false){if(!sound||!audio||!on)return;try{const t=audio.currentTime,osc=audio.createOscillator(),amp=audio.createGain();osc.type=ring?'square':'sine';osc.frequency.value=freq;amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(volume,t+.008);amp.gain.setValueAtTime(volume,t+Math.max(.009,seconds-.022));amp.gain.linearRampToValueAtTime(0,t+seconds);osc.connect(amp);amp.connect(audio.destination);osc.start(t);osc.stop(t+seconds+.01);if(ring){silence();voice=osc}}catch{}}
function changeSound(value){sound=value;$('#sound').setAttribute('aria-pressed',String(sound));$('#sound-label').textContent=sound?'Звук вкл.':'Звук выкл.';$('#sound').setAttribute('aria-label',sound?'Выключить звук':'Включить звук');$('#sound [data-icon]').innerHTML=icon(sound?'sound':'mute');if(!sound)silence();else{initAudio();noteIndex=-1;if(!playing)beep(880,.08)}}
$('#sound').onclick=()=>changeSound(!sound);

// Snake: the board occupies 20 by 9 cells beneath the score line.
const vectors={2:[0,-1],4:[-1,0],6:[1,0],8:[0,1]};
let game='title',snake=[],direction=[1,0],turns=[],food=[14,4],score=0,best=0,timer;
try{best=Number(localStorage.getItem('n3310-best'))||0}catch{}
function placeFood(){const free=[];for(let y=0;y<9;y++)for(let x=0;x<20;x++)if(!snake.some(p=>p[0]===x&&p[1]===y))free.push([x,y]);return free[Math.floor(Math.random()*free.length)]}
function start(dir=[1,0]){clearTimeout(timer);game='running';score=0;direction=dir;turns=[];snake=Array.from({length:4},(_,i)=>[9-dir[0]*i,4-dir[1]*i]);food=[9+dir[0]*(dir[0]?5:3),4+dir[1]*3];label('Змейка. Пауза');render();schedule()}
function schedule(){clearTimeout(timer);timer=setTimeout(step,Math.max(92,238-score*6))}
function step(){if(game!=='running'||mode!=='game'||!on)return;if(turns.length)direction=turns.shift();const x=snake[0][0]+direction[0],y=snake[0][1]+direction[1],eat=x===food[0]&&y===food[1];
 if(x<0||x>=20||y<0||y>=9||snake.slice(0,eat?snake.length:-1).some(p=>p[0]===x&&p[1]===y)){game='lost';beep(170,.25,.055);label('Игра окончена. Счёт '+score+'. Играть заново');render();return}
 snake.unshift([x,y]);if(!eat)snake.pop();else{score++;beep(1046,.09,.045);if(score>best){best=score;try{localStorage.setItem('n3310-best',String(best))}catch{}}food=placeFood();if(!food){game='won';render();return}}
 render();schedule()}
function pause(){if(game==='running'){game='paused';clearTimeout(timer);label('Пауза. Нажмите, чтобы продолжить');render()}}
function gameKey(k){if(k==='C'){clearTimeout(timer);game='title';label('Змейка. Нажмите, чтобы играть');render();return}if(k==='R'){start();return}if(k==='N'||k==='5'){
 if(game==='running')pause();else if(game==='paused'){game='running';label('Змейка. Пауза');render();schedule()}else start();return}
 const dir=vectors[k==='U'?'2':k==='D'?'8':k];if(!dir)return;
 if(game==='title'||game==='lost'||game==='won'){start(dir);return}if(game==='paused')gameKey('N');const prev=turns[turns.length-1]||direction;if(turns.length<2&&prev[0]*dir[0]+prev[1]*dir[1]===0)turns.push(dir)}
function drawGame(){if(game==='title'){title();return}if(game==='paused'||game==='lost'||game==='won'){
 center(game==='paused'?'Пауза':game==='won'?'Победа!':'Игра окончена',1,game!=='lost');px(0,10,84,1);center('Счёт: '+score,15,true);center('Рекорд: '+best,25);soft(game==='paused'?'Дальше':'Заново');return}
 bitmap(['0000100','0001000','0110110','1111111','1111111','0111110','0010100'],1,0);print(String(score).padStart(3,'0'),11,0);
 bitmap(['111111111','101111101','101111101','011111110','000111000','000010000','001111100'],55,0);print(String(best).padStart(3,'0'),66,0);px(39,1,2,6);px(43,1,2,6);
 px(0,9,84,1);px(0,47,84,1);px(0,10,1,37);px(83,10,1,37);
 snake.forEach(([x,y],i)=>{const a=2+x*4,b=11+y*4;px(a,b,4,4);if(i){erase(a,b);erase(a+3,b+3)}else{erase(a+1+(direction[0]>0?1:0),b+1+(direction[1]>0?1:0))}});
 if(food)bitmap(['0010','1111','1111','0110'],2+food[0]*4,11+food[1]*4)}

// SMS editor and multi-tap keypad.
const message=$('#message');
const alphabets=['абв','АБВ','abc','ABC','123'];
const ru=[' ','.,?!1','абвг2','деёжз3','ийкл4','мноп5','рсту6','фхцч7','шщъы8','ьэюя9'];
const en=[' ','.,?!1','abc2','def3','ghi4','jkl5','mno6','pqrs7','tuv8','wxyz9'];
let alphabet=0,pending=null,sent=false,blink=true,sendTimer;
function syncSMS(){sent=false;clearTimeout(sendTimer);blink=true;$('#count').textContent=message.value.length+' / 160';$('#send').disabled=!message.value.trim();$('#send').innerHTML=`<span data-icon='mail'>${icon('mail')}</span>Отправить`;if(mode==='sms')render()}
function insert(s,replace=false){let a=message.selectionStart,b=message.selectionEnd;if(replace)a=Math.max(0,a-1);if(message.value.length-b+a+s.length>160)return;message.setRangeText(s,a,b,'end');syncSMS()}
function smsKey(k){if(k==='N'){sendSMS();return}if(k==='#'){alphabet=(alphabet+1)%5;pending=null;syncSMS();return}if(k==='U'||k==='D'){
 const pos=Math.max(0,Math.min(message.value.length,message.selectionStart+(k==='U'?-1:1)));message.setSelectionRange(pos,pos);pending=null;syncSMS();return}
 if(k==='C'){pending=null;insert('',message.selectionStart===message.selectionEnd);return}
 if(!'0123456789*'.includes(k))return;
 if(alphabet===4&&k!=='*'){pending=null;insert(k);return}
 let group=k==='*'?'*+-/:;()@#':(alphabet<2?ru:en)[Number(k)];if(alphabet===1||alphabet===3)group=group.toUpperCase();const now=performance.now();const again=group.length>1&&pending&&pending.key===k&&now-pending.time<850&&pending.pos===message.selectionStart;const index=again?(pending.index+1)%group.length:0;insert(group[index],again);pending={key:k,time:now,index,pos:message.selectionStart}}
function sendSMS(){if(!message.value.trim()){message.focus();return}pending=null;message.value='';syncSMS();sent=true;$('#send').textContent='Отправлено!';beep(988,.12,.04);label('Сообщение отправлено');render();sendTimer=setTimeout(()=>{syncSMS();if(mode==='sms')label('Редактор SMS')},2000)}
function drawSMS(){if(sent){bitmap(['00000000001','00000000011','00000000110','00000001100','11000011000','01100110000','00111100000','00011000000'],36,5);center('Сообщение',19,true);center('отправлено',29,true);return}
 print(alphabets[alphabet],0,0);const count=message.value.length+'/160';print(count,85-count.length*6,0);px(0,9,84,1);const lines=[''];let cursor=[0,0],pos=0;
 for(const c of message.value){if(pos===message.selectionStart)cursor=[lines.at(-1).length,lines.length-1];if(c==='\n')lines.push('');else{lines[lines.length-1]+=c;if(lines.at(-1).length>=14)lines.push('')}pos+=c.length}
 if(message.selectionStart===message.value.length)cursor=[lines.at(-1).length,lines.length-1];const top=Math.max(0,cursor[1]-2);lines.slice(top,top+3).forEach((s,i)=>print(s,0,11+i*8));if(blink)px(Math.max(0,cursor[0]*6-1),11+(cursor[1]-top)*8,1,7);px(0,36,84,1);soft('Отправить')}
message.addEventListener('input',()=>{pending=null;syncSMS()});
message.addEventListener('click',()=>{pending=null;syncSMS()});
message.addEventListener('keyup',()=>{if(mode==='sms')render()});
$('#send').onclick=()=>{initAudio();sendSMS()};
setInterval(()=>{if(mode==='sms'&&on&&!sent){blink=!blink;render()}},520);
syncSMS();

// A monophonic melody drives both the synthesizer and the LCD bars.
const notes=[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4],[0,2]];
let duration=0;
const melody=notes.map(([key,n])=>{const start=duration;duration+=n*158;return {key,start,end:duration}});
let playing=false,repeat=true,position=0,baseTime=0,noteIndex=-1,frame=0,volume=.65;
const progress=$('#progress');
function time(ms){return '0:'+String(Math.floor(ms/1000)).padStart(2,'0')}
$('#duration').textContent=time(duration);
function rangeStyle(el){el.style.setProperty('--value',Number(el.value)/Number(el.max)*100+'%')}
function updateTime(){progress.value=Math.round(position/duration*1000);rangeStyle(progress);$('#elapsed').textContent=time(position)}
function tick(now){if(!playing)return;position=Math.max(0,now-baseTime);if(position>=duration){if(repeat){position%=duration;baseTime=now-position;noteIndex=-1}else{position=duration;play(false);return}}
 const index=melody.findIndex(n=>n.end>position);if(index!==noteIndex&&index>=0){noteIndex=index;const n=melody[index];if(n.key)beep(440*2**((n.key-69)/12),Math.max(.04,(n.end-position)/1000*.88),volume*.065,true);else silence()}
 updateTime();render();frame=requestAnimationFrame(tick)}
function play(value){cancelAnimationFrame(frame);silence();playing=value;noteIndex=-1;$('#play').innerHTML=`<span data-icon='${playing?'pause':'play'}'>${icon(playing?'pause':'play')}</span>`;$('#play').setAttribute('aria-label',playing?'Пауза':'Воспроизвести');if(mode==='tone')label('Nokia Tune. '+(playing?'Пауза':'Слушать'));if(playing){if(position>=duration)position=0;baseTime=performance.now()-position;tick(performance.now())}else{updateTime();render()}}
function setVolume(value){volume=Math.max(0,Math.min(1,value));$('#volume').value=Math.round(volume*100);$('#volume-label').textContent=$('#volume').value+'%';rangeStyle($('#volume'));if(!volume)silence();noteIndex=-1}
function toneKey(k){if(k==='N'||k==='5')play(!playing);else if(k==='C'){position=0;play(false)}else if(k==='U'||k==='2')setVolume(volume+.05);else if(k==='D'||k==='8')setVolume(volume-.05);else if(k==='4'||k==='6'){position=Math.min(duration,Math.max(0,position+(k==='4'?-500:500)));play(playing)}}
function drawTone(){bitmap(['001111','001001','001001','001011','011011','111000','110000'],0,0);center('Nokia Tune',0,true);bitmap(['001111','001001','001001','001011','011011','111000','110000'],78,0);
 const n=melody[Math.max(0,noteIndex)],t=position/1000;for(let i=0;i<21;i++){const wave=Math.abs(Math.sin(i*.65+t*7.7)+.63*Math.cos(i*.83-t*5.1));const pitch=n.key?((n.key-60)/16)*12+3:10;const peak=Math.exp(-((i-pitch)**2)/14);const h=playing?Math.min(10,Math.round(1+wave*3+peak*5)):Math.round(1+Math.abs(Math.sin(i*.68))*3+Math.sin(i*.24)**2*2);for(let j=0;j<h;j++)px(i*4+1,30-j*2,3,1.55)}
 px(0,34,84,1);px(0,33,Math.round(84*position/duration),3);soft(playing?'Пауза':'Слушать')}
$('#repeat').onclick=()=>{repeat=!repeat;$('#repeat').setAttribute('aria-pressed',String(repeat))};
$('#volume').oninput=e=>{initAudio();setVolume(Number(e.target.value)/100)};
progress.oninput=()=>{position=Number(progress.value)*duration/1000;play(playing)};
setVolume(.65);

function switchMode(next){initAudio();if(!on)on=true;if(next!==mode){if(mode==='game')pause();if(mode==='tone')play(false);pending=null;mode=next;$$('.tab').forEach(b=>{const active=b.dataset.mode===mode;b.classList.toggle('selected',active);b.setAttribute('aria-pressed',String(active))});$$('.panel').forEach(p=>p.hidden=p.id!==mode+'-panel');if(mode==='tone')play(true);else beep(740,.055)}
 label(mode==='game'?'Змейка. Старт или пауза':mode==='sms'?'Редактор SMS':'Nokia Tune. Старт или пауза');render()}
$$('.tab').forEach(b=>b.onclick=()=>switchMode(b.dataset.mode));
function flash(k){$$(`[data-key='${k}']`).forEach(el=>{el.classList.add('pressed');clearTimeout(el.release);el.release=setTimeout(()=>el.classList.remove('pressed'),130)})}
function key(k){initAudio();flash(k);if(k==='power'){if(on){pause();if(playing)play(false);silence()}on=!on;label(on?'Экран включён':'Включить экран');render();return}if(!on){on=true;render();return}
 if(mode==='game'){if(game!=='running'&&k!=='C')beep(690,.04);gameKey(k)}else if(mode==='sms'){beep(540+(Number(k)||0)*42,.05);smsKey(k)}else toneKey(k)}
document.addEventListener('click',e=>{const el=e.target.closest('[data-key]');if(el)key(el.dataset.key);const button=e.target.closest('button,[role=button]');if(button&&e.detail)button.blur()});
let touchStart=null;
canvas.addEventListener('pointerdown',e=>{touchStart=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)});
canvas.addEventListener('pointercancel',()=>touchStart=null);
canvas.addEventListener('pointerup',e=>{if(!touchStart)return;const x=e.clientX-touchStart[0],y=e.clientY-touchStart[1];touchStart=null;if(mode==='game'&&Math.max(Math.abs(x),Math.abs(y))>12)key(Math.abs(x)>Math.abs(y)?(x<0?'4':'6'):(y<0?'2':'8'));else if(mode==='sms'&&on)message.focus();else key('N')});
const guide=$('#guide');
$('#help').onclick=()=>{pause();if(playing)play(false);guide.showModal()};
guide.addEventListener('click',e=>{if(e.target===guide){const r=guide.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close()}});
document.addEventListener('keydown',e=>{if(guide.open||e.altKey||e.metaKey||e.ctrlKey)return;
 if(e.target===message){if(e.key==='Escape'){message.blur();e.preventDefault()}else if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();key('N')}return}
 if(e.target.matches('input[type=range]')&&e.key.startsWith('Arrow'))return;
 if(e.key==='Enter'||e.key===' '){if(e.target.closest('button'))return;if(e.target.dataset.key){e.preventDefault();if(!e.repeat)key(e.target.dataset.key);return}}
 let k=({Enter:'N',' ':'N',Escape:'C',Backspace:'C',ArrowUp:'2',ArrowDown:'8',ArrowLeft:'4',ArrowRight:'6'})[e.key];
 if(mode==='sms'){
 if(e.key==='ArrowLeft'||e.key==='ArrowUp')k='U';else if(e.key==='ArrowRight'||e.key==='ArrowDown')k='D';else if(e.key.length===1){e.preventDefault();pending=null;insert(e.key);return}
 }else if(mode==='game'&&['KeyW','KeyS','KeyA','KeyD','KeyR'].includes(e.code))k=({KeyW:'2',KeyS:'8',KeyA:'4',KeyD:'6',KeyR:'R'})[e.code];
 if('0123456789*#'.includes(e.key))k=e.key;if(k){e.preventDefault();if(!e.repeat||k==='C'||mode==='sms')key(k)}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(playing)play(false)}});
window.addEventListener('blur',pause);
render();
