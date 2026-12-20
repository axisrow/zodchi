'use strict';
(() => {
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const clamp = (n,a,b) => Math.min(b,Math.max(a,n));
const paths = {
  snake:`<path d='M10 1h5v1h1v4h-1v1h-4V5H9v8H8v2H3v-1H1V9h2v3h3V4h1V2h3z'/><path fill='white' d='M13 3h1v1h-1z'/>`,
  mail:`<path fill-rule='evenodd' d='M0 2h16v12H0zm2 2v1h2v1h2v1h4V6h2V5h2V4zm0 3v5h12V7h-2v1h-2v1H6V8H4V7z'/>`,
  music:`<path d='M5 3h4V2h4V1h2v11h-1v1h-3v-1h-1v-2h1V9h2V5h-3v1H7v8H6v1H2v-1H1v-2h1v-1h3z'/>`,
  sound:`<path d='M0 6h3V5h1V4h1V3h2v10H5v-1H4v-1H3v-1H0zm9-1h1v1h1v4h-1v1H9zm3-3h1v1h1v2h1v6h-1v2h-1v1h-1v-3h1V5h-1z'/>`,
  mute:`<path d='M0 6h3V5h1V4h1V3h2v10H5v-1H4v-1H3v-1H0zm9-1h2v1h1v1h1V6h1V5h2v2h-1v1h-1v1h1v1h1v2h-2v-1h-1v-1h-1v1h-1v1H9v-2h1V9h1V8h-1V7H9z'/>`,
  help:`<path d='M5 1h6v1h2v5h-1v1h-2v1H9v2H6V8h1V7h2V6h1V4H6v2H3V3h1V2h1zm1 12h3v2H6z'/>`,
  cup:`<path d='M3 1h10v1h3v5h-1v1h-2v1h-2v1h-1v2h2v1h1v2H3v-2h1v-1h2v-2H5V9H3V8H1V7H0V2h3z'/><path fill='#ffb42c' d='M4 2h8v5h-1v1h-1v1H9v4h3v1H4v-1h3V9H6V8H5V7H4zM1 3h2v1H2v2h1v1H2V6H1zm12 0h2v3h-1v1h-1V6h1V4h-1z'/><path fill='#ffdf48' d='M4 2h7v4h-1v1H9v1H6V7H5V6H4zM7 9h1v3H7zm-2 4h5v1H5z'/><path fill='#fff8c7' d='M5 3h1v3H5zm1 0h2v1H6z'/>`
};
const icon = name => `<svg viewBox='0 0 16 16' aria-hidden='true'>${paths[name]}</svg>`;
$$('[data-icon]').forEach(el => el.innerHTML = icon(el.dataset.icon));

// A hand-pixelled lakeside panorama, drawn at a small logical resolution.
function landscape(){
  const canvas = $('#landscape'), c = canvas.getContext('2d');
  const scale = Math.max(1.65,Math.min(innerHeight/288, innerWidth/207));
  const w = canvas.width = Math.round(innerWidth/scale), h = canvas.height = Math.round(innerHeight/scale);
  let seed = 3310;
  const rnd = () => (seed = Math.imul(1664525,seed)+1013904223 >>> 0)/4294967296;
  const rect = (x,y,a,b,color) => {c.fillStyle=color;c.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b));};
  const sky=c.createLinearGradient(0,0,0,h*.88);
  sky.addColorStop(0,'#83c6f7');sky.addColorStop(.52,'#b3defc');sky.addColorStop(.87,'#e0f3ff');sky.addColorStop(1,'#fff6dc');
  rect(0,0,w,h,sky);
  function cloud(x,y,s,flip=false){
    x=Math.round(x*w);y=Math.round(y*h);
    function band(heights,col,off=0){
      for(let i=0;i<heights.length-1;i++){
        const a=Math.round(heights[i][0]*s),b=Math.round(heights[i+1][0]*s),t=Math.round(heights[i][1]*s);
        rect(x+(flip?-b:a),y-t,b-a,t-Math.round(off*s),col);
      }
    }
    band([[0,1],[4,3],[9,5],[14,8],[18,10],[25,10],[25,13],[27,16],[31,19],[35,21],[40,23],[50,23],[50,21],[54,19],[57,16],[59,12],[65,13],[70,12],[73,9],[75,6],[82,5],[82,3],[88,2],[92,1],[96,0]],'#e4f4ff');
    band([[10,5],[14,8],[18,10],[25,10],[25,13],[27,16],[31,19],[35,21],[40,23],[50,23],[50,21],[54,19],[57,16],[59,12],[65,13],[70,12],[73,9],[75,6],[82,5],[82,4]],'#fffef8',4);
    band([[14,4],[24,6],[29,8],[34,9],[39,7],[43,5],[46,4],[49,4]],'#ebf7ff',3);
    band([[0,1],[7,2],[12,3],[25,3],[30,2],[36,1],[40,2],[58,3],[65,5],[71,4],[79,2],[88,1],[96,0]],'#cce9fc');
    for(const [a,b,l] of [[5,3,14],[26,5,19],[62,3,23],[89,2,10]])rect(x+(flip?-a-l:a)*s,y+b*s,l*s,Math.max(1,s),'#eaf7ff');
  }
  const wide = w>320;
  cloud(-.07,.19,wide?1.18:.78);cloud(1.035,.245,wide?1.05:.65,true);
  cloud(.266,.295,.46);cloud(.71,.105,.42);cloud(-.12,.52,.94);
  cloud(1.08,.565,.92,true);cloud(.055,.704,.58);cloud(.785,.715,.65);
  cloud(.405,.645,.48);cloud(.58,.387,.36);
  for(let i=0;i<41;i++){
    const x=rnd()*w,y=rnd()*h*.69;
    if(i%6===0){rect(x-1,y,3,1,'#ffffffaa');rect(x,y-1,1,3,'#ffffffaa');}
    else rect(x,y,rnd()>.8?2:1,1,'#ffffff90');
  }
  function bird(x,y,s){x=Math.floor(x*w);y=Math.floor(y*h);const col='#416e9b';for(let i=0;i<3;i++){rect(x+(i*2-5)*s,y+i*s,2*s,s,col);rect(x+(4-i*2)*s,y+i*s,2*s,s,col);}rect(x,y+3*s,s,s,col);}
  if(wide){bird(.245,.12,1);bird(.279,.092,1);bird(.305,.14,1);bird(.89,.625,1);bird(.922,.601,1);}
  const horizon=Math.round(h*.855);
  function ridge(points,light,dark,ice){
    let j=0;
    for(let x=0;x<w;x++){
      const p=x/w;
      while(j<points.length-2&&p>points[j+1][0])j++;
      const a=points[j],b=points[j+1],f=(p-a[0])/(b[0]-a[0]);
      const y=Math.round(h*(a[1]+(b[1]-a[1])*f)+Math.sin(x*.31)*1.3+Math.sin(x*.89)*.8+rnd()*1.7);
      const shade=b[1]>a[1];
      rect(x,y,1,horizon-y+2,shade?dark:light);
      const d=Math.min(f,1-f), top=Math.min(a[1],b[1]);
      if(ice&&top<.71){
        const len=Math.round((.737-y/h)*h*.48+Math.sin(x*.45)*2+rnd()*3);
        if(len>0)rect(x,y,1,len,shade?'#bedcf5':'#eaf6ff');
      }
      if(rnd()>.42)rect(x,y+3+d*12,1,1+rnd()*5,shade?dark:light);
      if(shade&&x%3===0)rect(x,y+2,1,Math.floor(rnd()*8),light);
    }
  }
  ridge([[0,.693],[.043,.644],[.087,.71],[.135,.678],[.21,.765],[.28,.713],[.345,.77],[.408,.723],[.5,.807],[.6,.737],[.65,.79],[.73,.713],[.778,.754],[.84,.687],[.875,.724],[.94,.628],[1,.69]],'#a6cbea','#90b9e2',true);
  ridge([[0,.747],[.07,.706],[.122,.755],[.165,.73],[.257,.809],[.364,.751],[.46,.822],[.535,.78],[.66,.817],[.744,.771],[.83,.8],[.918,.713],[1,.757]],'#84b3de','#73a3d3',false);
  function pine(x,y,size,col,lit){
    size=Math.max(3,Math.floor(size));
    rect(x,y-size,Math.max(1,size*.04),size,col);
    for(let j=2;j<size*.92;j++){
      const f=j/size, span=Math.floor((j*.22+1)*(.59+(j%Math.max(3,Math.floor(size*.16)))/(size*.34))+.35*rnd());
      const yy=y-size+j;
      rect(x-span,yy,span*2+1,1,col);
      if(lit&&span>1&&rnd()>.42)rect(x-span,yy,Math.ceil(span*.65),1,lit);
      if(span>2&&rnd()>.61)rect(x+span,yy+1,1,1,col);
    }
  }
  const water=c.createLinearGradient(0,horizon,0,h);water.addColorStop(0,'#c9e8f9');water.addColorStop(.38,'#80bdeb');water.addColorStop(1,'#4e91cf');
  rect(0,horizon,w,h-horizon,water);
  for(let i=0;i<w*.53;i++){
    const y=horizon+rnd()*(h-horizon),x=rnd()*w;
    rect(x,y,2+rnd()*15,1,rnd()>.42?'#e7f8ff90':'#387fc060');
  }
  function forest(edge,mid,base,color,trees){
    for(let x=0;x<w;x++){
      const f=Math.abs((x/w)-.5)*2;
      const y=Math.round(h*(mid-(mid-edge)*Math.pow(f,1.85)) + Math.sin(x*.047)*2+Math.cos(x*.112)*1.2);
      if(y>h*base)continue;
      rect(x,y,1,Math.ceil(h*base-y),color);
      if(x%2===0)pine(x,y+1,1+rnd()*trees*(.45+f),color);
      if(base<.9&&rnd()>.76)rect(x,Math.round(h*base)+rnd()*3,2+rnd()*5,1,color);
    }
  }
  forest(.733,.858,.856,'#578aba',6);
  forest(.76,.926,.88,'#3b70a4',11);
  for(const flip of [false,true]){
    const xx=x=>flip?w-1-x:x;
    const shore=(u)=>h*(.844+.134*Math.pow(u/.31,.69))+(flip?2:-1)+Math.sin(u*48)*1.5;
    for(let x=0;x<w*.325;x++){
      const u=x/w,y=shore(u);
      if(y<h*.967)rect(xx(x),y,1,h*.968-y,'#255887');
      if(x%4===0&&u<.265)pine(xx(x),y,Math.max(3,((.263-u)*105+5)*(.45+rnd()*.65)),'#255887','#326797');
    }
    for(let x=0;x<w*.28;x++){
      const u=x/w,y=h*(.913+.098*Math.pow(u/.28,.83))+Math.sin(x*.23)*1.2;
      rect(xx(x),y,1,h-y+1,'#123c65');
      if(x%5===0&&u<.22)pine(xx(x),y+3,(.225-u)*(110+rnd()*110)+4,'#173f66','#24547f');
    }
    for(const [u,t] of [[.013,.219],[.041,.149],[.077,.185],[.114,.112],[.15,.095],[.194,.058]])pine(xx(Math.round(u*w)),h*(.964+u*.16),h*t*(flip?.91:1),'#102f53','#1b476e');
    for(let x=0;x<w*.24;x++){
      const y=h*(.958+x/w*.19)+Math.sin(x*.3)*1.3-rnd()*2;
      rect(xx(x),y,1,h-y+3,'#102e50');
      if(rnd()>.74)rect(xx(x),y-1,2,1,'#36759b');
    }
  }
}
landscape();
let resizeTimer;
addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(landscape,85);});

// Moulded keys: a recessed socket, a bevel, then a moving cap.
$('#speaker').innerHTML=Array.from({length:7},(_,i)=>{
  const x=138+i*14,y=41+Math.abs(3-i)*1.25;
  return `<rect x='${x-3.8}' y='${y+1.6}' width='7.6' height='16' rx='3.7' fill='#70819a'/><rect x='${x-3.8}' y='${y}' width='7.6' height='16' rx='3.7' fill='#101928'/><rect x='${x-2.2}' y='${y+1}' width='4.4' height='12.8' rx='2.2' fill='#030914'/>`;
}).join('');
const smsSets=[['абв',' .,!?:;-()','абвг','деёжз','ийкл','мноп','рсту','фхцч','шщъы','ьэюя'],['АБВ',' .,!?:;-()','АБВГ','ДЕЁЖЗ','ИЙКЛ','МНОП','РСТУ','ФХЦЧ','ШЩЪЫ','ЬЭЮЯ'],['abc',' .,!?:;-()','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz'],['ABC',' .,!?:;-()','ABC','DEF','GHI','JKL','MNO','PQRS','TUV','WXYZ'],['123']];
function key(k,label,d,transform,content){
  return `<g class='physical' data-k='${k}' aria-label='${label}' role='button' tabindex='0' transform='${transform}'>
    <path d='${d}' transform='translate(0 3)' stroke='#62718a' stroke-opacity='.55' stroke-width='7' fill='none'/>
    <path d='${d}' stroke='#091321' stroke-width='6.3' transform='translate(0 1.8)' fill='#101b2c'/>
    <g class='cap'><path d='${d}' transform='translate(0 3.4)' fill='url(#buttonEdge)' stroke='#657080' stroke-width='1.8'/>
    <path class='surface' d='${d}' fill='url(#button)' stroke='#f1f3f4' stroke-width='1.3'/>${content}</g></g>`;
}
let keys=key('C','Назад или удалить','M-34 -19Q-37 -29 -25 -28Q-5 -23 23 -9Q34 -4 33 9Q32 24 21 26Q12 28 -12 12Q-30 0 -34 -19Z','translate(72 350)',`<text x='-12' y='8' font-size='27' transform='rotate(23)'>C</text>`);
keys+=key('OK','Выбор','M-52 -10Q-49 -26 -24 -25Q0 -22 24 -25Q49 -26 52 -10Q56 8 33 20Q0 35 -33 20Q-56 8 -52 -10Z','translate(180 362)',`<path d='M-26 -3Q0 2 26 -3Q30 -3 29 1L27 5Q0 11 -27 5L-29 1Q-30 -3 -26 -3Z' fill='url(#blue)' stroke='#294c89' stroke-width='1.1'/><path d='M-24 6Q0 11 24 6' fill='none' stroke='white' stroke-width='1.3'/>`);
keys+=key('up','Вверх','M-19 -5Q-4 -15 15 -22Q24 -23 22 -13Q18 6 5 18Q-1 24 -9 18L-21 7Q-26 1 -19 -5Z','translate(301 341)',`<path d='M-8 4L3 -8L12 3L2 1Z' fill='#223344'/>`);
keys+=key('down','Вниз','M-20 1Q-20 -7 -12 -11L3 -19Q8 -21 14 -16L25 -6Q31 -1 24 6Q12 16 -7 21Q-17 23 -19 13Z','translate(263 365)',`<path d='M-7 -3L3 0L13 -4L4 9Z' fill='#223344'/>`);
const middle='M-44 -5Q-44 -23 -20 -24Q0 -21 20 -24Q44 -23 44 -5Q47 15 28 21Q0 28 -28 21Q-47 15 -44 -5Z';
const wing='M-42 -5Q-42 -25 -23 -25Q-2 -25 28 -17Q44 -12 43 5Q43 24 23 25Q-2 24 -29 15Q-43 10 -42 -5Z';
const nums=['1','2','3','4','5','6','7','8','9','*','0','#'];
nums.forEach((k,i)=>{
  const row=Math.floor(i/3),col=i%3,side=col-1;
  const x=180+side*(104-row*1.1),y=side?444+row*68:465+row*67,angle=-side*(11-row*1.8);
  const d=col===1?middle:col===0?wing:'M42 -5Q42 -25 23 -25Q2 -25 -28 -17Q-44 -12 -43 5Q-43 24 -23 25Q2 24 29 15Q43 10 42 -5Z';
  let text=`<text x='-25' y='9' font-size='27'>${k}</text>`;
  if(k==='1')text+=`<g transform='translate(3 -3)' fill='none' stroke='#263447' stroke-width='2.4'><circle cx='4' cy='0' r='4.2'/><circle cx='17' cy='0' r='4.2'/><path d='M4 4.2H17'/></g>`;
  else if(k==='0')text+=`<path d='M1 -2V3H25V-2' stroke='#263447' stroke-width='2.4' fill='none'/>`;
  else if(k==='#')text+=`<path d='M4 0L13 -10L22 0H17V6H9V0Z' fill='none' stroke='#263447' stroke-width='1.9'/>`;
  else if(k==='*')text=`<text x='-25' y='16' font-size='37'>*</text><text x='6' y='5' font-size='20'>+</text>`;
  else text+=`<text class='letters' data-num='${k}' x='11' y='5' font-size='${k==='7'||k==='9'?13:15}' text-anchor='middle'>${smsSets[2][+k]}</text>`;
  keys+=key(k,k,d,`translate(${x} ${y}) rotate(${angle})`,text);
});
$('#buttons').innerHTML=keys;

// Five-column bitmap alphabet. Each bit is one liquid crystal cell.
const glyph={
 ' ':'0000000000','!':'00005f0000','?':'0201510906','.':'0060600000',',':'0080600000',':':'0036360000',';':'0080660000','-':'0808080808','+':'08083e0808','/':'2010080402','(':'001c224100',')':'0041221c00','*':'14083e0814','#':'147f147f14','%':'2313086462','=':'1414141414','_':'4040404040','@':'324979413e',
 '0':'3e5149453e','1':'00427f4000','2':'4261514946','3':'2141454b31','4':'1814127f10','5':'2745454539','6':'3c4a494930','7':'0171090503','8':'3649494936','9':'064949291e',
 A:'7e1111117e',B:'7f49494936',C:'3e41414122',D:'7f4141221c',E:'7f49494941',F:'7f09090901',G:'3e4149497a',H:'7f0808087f',I:'00417f4100',J:'2040413f01',K:'7f08142241',L:'7f40404040',M:'7f020c027f',N:'7f0408107f',O:'3e4141413e',P:'7f09090906',Q:'3e4151215e',R:'7f09192946',S:'4649494931',T:'01017f0101',U:'3f4040403f',V:'1f2040201f',W:'3f4038403f',X:'6314081463',Y:'0304780403',Z:'6151494543',
 a:'2054545478',b:'7f48444438',c:'3844444420',d:'384444487f',e:'3854545418',f:'087e090102',g:'18a4a4a47c',h:'7f08040478',i:'00447d4000',j:'4080847d00',k:'7f10284400',l:'00417f4000',m:'7c04180478',n:'7c08040478',o:'3844444438',p:'fc24242418',q:'18242428fc',r:'7c08040408',s:'4854545420',t:'043f444020',u:'3c4040207c',v:'1c2040201c',w:'3c4030403c',x:'4428102844',y:'1ca0a0a07c',z:'4464544c44',
 Б:'7f49494931',Г:'7f01010101',Д:'60413f4160',Ё:'7d54545445',Ж:'77087f0877',З:'2241494936',И:'7f2010087f',Й:'7e2110097e',Л:'403e01017f',П:'7f0101017f',У:'074848483f',Ф:'1c227f221c',Ц:'3f20203f60',Ч:'0f1010107f',Ш:'7f407f407f',Щ:'3f203f203f',Ъ:'017f484830',Ы:'7f4830007f',Ь:'7f48484830',Э:'224949493e',Ю:'7f083e413e',Я:'461909097f',
 б:'3c4a494930',в:'7c54542800',г:'7c04040404',д:'60403c4460',ё:'3855545518',ж:'6c107c106c',з:'2844545428',и:'7c4020107c',й:'7c4120117c',к:'7c10284400',л:'403804047c',м:'7c0810087c',н:'7c1010107c',п:'7c0404047c',т:'04047c0404',ф:'1824ff2418',ц:'3c20203c60',ч:'0c1010107c',ш:'7c407c407c',щ:'3c203c203c',ъ:'047c505020',ы:'7c5020007c',ь:'7c50502000',э:'2844545438',ю:'7c10384438',я:'482814147c'
};
[...'АВЕКМНОРСТХаеорсух'].forEach((letter,i)=>glyph[letter]=glyph['ABEKMHOPCTXaeopcyx'[i]]);
const font={};
for(const [ch,hex] of Object.entries(glyph))font[ch]=hex.match(/../g).map(v=>parseInt(v,16));
const lcd=$('#display'),ctx=lcd.getContext('2d'),ink='#253822';
function write(str,x,y,context=ctx,color=ink){
  context.fillStyle=color;
  for(const ch of String(str)){
    const data=font[ch]||font['?'];
    for(let i=0;i<5;i++)for(let j=0;j<8;j++)if(data[i]&(1<<j))context.fillRect(x+i,y+j,1,1);
    x+=6;
  }
}
function center(str,y){write(str,Math.floor((97-str.length*6)/2),y);}
function dot(x,y,w=1,h=1){ctx.fillStyle=ink;ctx.fillRect(x,y,w,h);}
function cut(x,y,w=1,h=1){ctx.clearRect(x,y,w,h);}
function frame(x,y,w,h){dot(x,y,w,1);dot(x,y+h-1,w,1);dot(x,y,1,h);dot(x+w-1,y,1,h);}
function sprite(rows,x,y){rows.forEach((row,j)=>[...row].forEach((v,i)=>{if(v==='#')dot(x+i,y+j);else if(v==='.')cut(x+i,y+j);}));}
function top(title){
  sprite(['# #','###',' # ',' # ',' # ',' # ',' # '],3,3);
  for(let i=0;i<4;i++)dot(8+i*2,9-i*2,1,i*2+1);
  frame(80,4,12,6);dot(92,6,1,2);dot(82,6,8,2);center(title,3);
}
function action(label,arrows=false){
  center(label,50);
  if(arrows){for(let i=0;i<4;i++){dot(4+i,53-i,1,1+i*2);dot(91-i,53-i,1,1+i*2);}}
}
const apple=['   ## ','  #   ','## ###','######','######',' #### ','  ##  '];
function splash(t){
  top('Змейка');
  const path=[[9,32],[9,37],[12,40],[19,40],[22,37],[22,25],[25,22],[31,22],[34,25],[34,38],[37,41],[46,41],[49,38],[49,25],[53,21]];
  for(let i=1;i<path.length;i++){
    const [x,y]=path[i-1],[a,b]=path[i],n=Math.max(Math.abs(x-a),Math.abs(y-b));
    for(let j=0;j<=n;j++){
      const u=x+Math.round((a-x)*j/n),v=y+Math.round((b-y)*j/n);
      dot(u-2,v-3,5,7);dot(u-3,v-2,7,5);
    }
  }
  for(const [x,y] of [[9,36],[15,39],[21,33],[21,26],[28,21],[33,29],[33,36],[40,40],[47,39],[48,32]])cut(x,y,2,2);
  cut(6,29,2,3);cut(11,29,2,2);
  sprite(['   #########    ',' #############  ','############### ','#######...######','#######.#.######','#######...###.##','################','#########.......',' ##########    #','  ############# ','    ##########  '],47,15);
  if(Math.floor(t/1700)%4===3&&t%1700<180)dot(54,18,3,3);
  if(Math.floor(t/560)%2===0){dot(62,23,6,1);dot(68,22,2,1);dot(68,24,2,1);}
  const y=22+(Math.floor(t/750)%2);
  sprite(['      ##  ','     ##   ','    #     ',' ##  ###  ','######### ','##.###### ','#.####### ','######### ','######### ',' #######  ','  ## ##   '],76,y);
  dot(71,37,3,1);dot(72,36,1,3);dot(13,17,3,1);dot(14,16,1,3);
  action('Играть',true);
}

const read=(k,d='')=>{try{return localStorage.getItem('n3310-'+k)??d;}catch{return d;}};
function save(k,v){try{localStorage.setItem('n3310-'+k,v);}catch{}}
let mode='snake',state='home',best=Number(read('best','0'))||0,volume=75,muted=read('mute')==='1';
const editor=$('#editor'),manual=$('#manual'),live=$('#live');
editor.value=read('draft').slice(0,160);
let language=0,sent=false,pending=null,smsNotice=0;
let snake=[],food=[16,5],dir=[1,0],turns=[],lastMove=0,score=0;
let audio=null,master=null,currentTone=null;
function unlock(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{
    if(!audio){audio=new Audio();master=audio.createGain();master.connect(audio.destination);master.gain.value=muted?0:volume/100;}
    if(audio.state==='suspended')audio.resume().catch(()=>{});
  }catch{}
}
function tone(freq,duration=.055,loudness=.055,type='square'){
  if(!audio||muted)return null;
  const o=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
  o.type=type;o.frequency.value=freq;gain.gain.setValueAtTime(.0001,now);
  gain.gain.exponentialRampToValueAtTime(loudness,now+.009);gain.gain.setValueAtTime(loudness,now+duration*.66);
  gain.gain.exponentialRampToValueAtTime(.0001,now+duration);
  o.connect(gain);gain.connect(master);o.start(now);o.stop(now+duration+.01);
  o.onended=()=>{o.disconnect();gain.disconnect();};return o;
}
function soundUI(){
  const b=$('#sound');b.innerHTML=icon(muted?'mute':'sound');b.setAttribute('aria-pressed',String(!muted));
  b.title=muted?'Включить звук':'Выключить звук';b.setAttribute('aria-label',b.title);
  if(master)master.gain.setTargetAtTime(muted?0:volume/100,audio.currentTime,.015);
}
soundUI();
$('#sound').addEventListener('click',()=>{unlock();muted=!muted;save('mute',muted?'1':'0');soundUI();if(!muted)tone(880);});

function start(){
  state='playing';score=0;snake=[[8,5],[7,5],[6,5],[5,5],[4,5]];food=[16,5];dir=[1,0];turns=[];lastMove=performance.now();
  live.textContent='Игра началась';
}
function toggleGame(){
  if(state==='home'||state==='over'||state==='won')start();
  else if(state==='playing'){state='paused';live.textContent='Пауза';}
  else{state='playing';lastMove=performance.now();live.textContent='Игра продолжается';}
}
const directions={'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]};
function turn(k){
  if(state==='home'||state==='over'||state==='won')start();
  if(state==='paused')toggleGame();
  const v=directions[k],prev=turns[turns.length-1]||dir;
  if(prev[0]*v[0]+prev[1]*v[1]===0&&turns.length<2)turns.push(v);
}
function move(t){
  if(t-lastMove<Math.max(94,235-score*5))return;
  lastMove=t;if(turns.length)dir=turns.shift();
  const head=[(snake[0][0]+dir[0]+23)%23,(snake[0][1]+dir[1]+12)%12];
  const eq=p=>p[0]===head[0]&&p[1]===head[1],eat=eq(food);
  if(!eat)snake.pop();
  if(snake.some(eq)){state='over';tone(134,.37,.09);live.textContent='Игра окончена. Счёт: '+score;return;}
  snake.unshift(head);
  if(eat){
    score++;tone(1046,.095,.075);
    if(score>best){best=score;save('best',best);stat();}
    const free=[];
    for(let y=0;y<12;y++)for(let x=0;x<23;x++)if(!snake.some(p=>p[0]===x&&p[1]===y))free.push([x,y]);
    if(!free.length){state='won';return;}
    food=free[Math.floor(Math.random()*free.length)];
  }
}
function game(t){
  if(state==='home'){splash(t);return;}
  if(state==='over'||state==='won'){
    top('Змейка');center(state==='won'?'Победа!':'Игра окончена',19);center('Счёт: '+score,32);action('Ещё раз');return;
  }
  if(state==='playing')move(t);
  sprite(apple,3,1);write(''+score,12,1);write('Рек: '+best,92-6*('Рек: '+best).length,1);
  frame(1,9,94,50);
  snake.forEach(([x,y],i)=>{const a=2+x*4,b=10+y*4;dot(a,b,4,4);if(i)cut(a+1,b+1,1,1);else{cut(a+(dir[0]===1?3:0),b+(dir[1]===1?3:0));cut(a+(dir[0]===-1?0:3),b+(dir[1]===-1?0:3));}});
  const x=2+food[0]*4,y=10+food[1]*4;
  dot(x,y+1,4,2);dot(x+1,y+3,2,1);dot(x+2,y,1,1);
  if(state==='paused'){cut(12,18,72,32);frame(12,18,72,32);center('Пауза',23);center('Дальше',37);}
}

function refreshLetters(){
  $$('.letters').forEach(el=>{const set=mode==='sms'&&language!==4?smsSets[language]:smsSets[2];const chars=set[+el.dataset.num];el.textContent=chars;el.setAttribute('font-size',chars.length>4?10.7:chars.length===4?12.5:14.5);});
}
function focusText(){if(mode==='sms'&&!sent&&matchMedia('(pointer:fine)').matches)editor.focus({preventScroll:true});}
function draft(){save('draft',editor.value);stat();smsNotice=0;}
function insert(str){
  if(editor.value.length-editor.selectionEnd+editor.selectionStart+str.length>160)return false;
  editor.setRangeText(str,editor.selectionStart,editor.selectionEnd,'end');draft();return true;
}
function smsKey(k){
  if(sent){sent=false;editor.hidden=false;focusText();if(k==='OK'||k==='C')return;}
  const now=performance.now();
  if(k==='OK'){
    if(!editor.value.trim()){smsNotice=now+1200;return;}
    sent=true;pending=null;editor.hidden=true;editor.value='';draft();tone(1175,.18,.075);live.textContent='SMS отправлено в симуляторе';return;
  }
  if(k==='#'){language=(language+1)%smsSets.length;refreshLetters();pending=null;}
  else if(k==='C'){
    pending=null;
    if(!editor.value){selectMode('snake');return;}
    if(editor.selectionStart===editor.selectionEnd)editor.selectionStart=Math.max(0,editor.selectionStart-1);
    insert('');
  }else if(k==='up'||k==='down'){
    pending=null;const pos=clamp(editor.selectionStart+(k==='up'?-1:1),0,editor.value.length);editor.setSelectionRange(pos,pos);
  }else if(k==='0'||k==='*'||language===4){pending=null;insert(k==='0'&&language!==4?' ':k);}
  else if(/^[1-9]$/.test(k)){
    const set=smsSets[language][+k].trim()+k;
    const repeat=pending&&pending.key===k&&now-pending.time<850&&editor.selectionStart===pending.pos;
    const n=repeat?(pending.n+1)%set.length:0;
    if(repeat)editor.selectionStart--;
    if(insert(set[n]))pending={key:k,n,time:now,pos:editor.selectionStart,set};
  }
  focusText();
}
editor.addEventListener('input',()=>{pending=null;draft();});
editor.addEventListener('pointerdown',()=>pending=null);
function sms(t){
  if(sent){top('SMS');sprite(['###############','# #         # #','#  ##     ##  #','#    ## ##    #','#      #      #','#             #','###############'],40,17);center('Отправлено',33);action('ОК');return;}
  write('SMS',3,2);write(smsSets[language][0],28,2);
  const count=editor.value.length+'/160';write(count,94-count.length*6,2);dot(2,11,92,1);
  const text=editor.value,caret=editor.selectionStart,lines=[''];let cx=0,cy=0;
  for(let i=0;i<=text.length;i++){
    if(lines[lines.length-1].length>=15)lines.push('');
    if(i===caret){cy=lines.length-1;cx=lines[cy].length;}
    if(i===text.length)break;
    if(text[i]==='\n')lines.push('');else lines[lines.length-1]+=text[i];
  }
  const offset=Math.max(0,cy-3);
  lines.slice(offset,offset+4).forEach((line,i)=>write(line,3,14+9*i));
  if(Math.floor(t/500)%2===0)dot(3+cx*6,14+(cy-offset)*9,1,8);
  if(pending&&t-pending.time<850){
    const x=Math.floor((97-pending.set.length*6)/2);write(pending.set,x,51);dot(x+6*pending.n,59,5,1);
  }else if(t<smsNotice)center('Введите текст',51);
  else action('Отправить');
}

// Nokia Tune: monophonic oscillator, with the same note clock driving the LCD.
const notes=[[88,1],[86,1],[78,2],[80,2],[85,1],[83,1],[74,2],[76,2],[83,1],[81,1],[73,2],[76,2],[81,5],[0,2]];
const beat=196,total=notes.reduce((s,n)=>s+n[1]*beat,0);
let playing=false,position=0,origin=0,note=-1;
function stopTone(){if(currentTone){try{currentTone.stop();}catch{}currentTone=null;}}
function musicToggle(){
  if(playing){position=(performance.now()-origin)%total;playing=false;stopTone();}
  else{unlock();playing=true;origin=performance.now()-position;note=-1;}
  live.textContent=playing?'Nokia Tune — воспроизведение':'Пауза';
}
function rewind(){position=0;origin=performance.now();note=-1;stopTone();}
function musicKey(k){
  if(k==='OK'||k==='5')musicToggle();
  else if(k==='C'){if(playing||position){playing=false;rewind();}else selectMode('snake');}
  else if(k==='0')rewind();
  else if(['up','down','2','8','4','6'].includes(k)){
    volume=clamp(volume+(['up','2','6'].includes(k)?5:-5),0,100);if(volume>0)muted=false;
    save('mute',muted?'1':'0');soundUI();stat();
  }
}
function music(t){
  top('Nokia Tune');
  if(playing)position=Math.max(0,t-origin)%total;
  let p=position,index=0;
  while(index<notes.length-1&&p>=notes[index][1]*beat){p-=notes[index][1]*beat;index++;}
  const [midi,len]=notes[index];
  if(playing&&note!==index){
    note=index;stopTone();
    if(midi)currentTone=tone(440*Math.pow(2,(midi-69)/12),Math.max(.05,(len*beat-p)*.0009),.088);
  }
  const progress=position/total;
  for(let i=0;i<17;i++){
    const peak=Math.max(0,1-p/(len*beat));
    const a=1+Math.sin(i*.68+index*1.3),b=1+Math.sin(i*1.77-index*.61);
    const levels=position?Math.floor(1+(midi?(a*2.4+b*1.7)*(.32+peak*.68):0)):[2,3,5,3,6,8,4,5,3,7,5,8,6,3,5,3,2][i];
    for(let j=0;j<levels;j++)dot(6+i*5,39-j*3,4,2);
    dot(6+i*5,37-levels*3,4,1);
  }
  dot(5,45,86,1);dot(5,44,Math.floor(86*progress),3);dot(5+Math.floor(84*progress),43,2,5);
  action(playing?'Пауза':position?'Дальше':'Слушать');
}

const modes=['snake','sms','music'];
const arrow=(direction)=>`<svg viewBox='0 0 12 12' style='transform:rotate(${direction}deg)' aria-hidden='true'><path d='M5 0h2v2h2v2h2v2H8V5H7v7H5V5H4v1H1V4h2V2h2z'/></svg>`;
const labels={'2':arrow(0),'4':arrow(270),'6':arrow(90),'8':arrow(180),up:arrow(0),down:arrow(180),OK:'Enter',esc:'Esc',C:'C','#':'#','0':'0'};
const titleKeys={'2':'Вверх','4':'Влево','6':'Вправо','8':'Вниз',up:'Громче',down:'Тише',OK:'Выбор',esc:'Назад',C:'Удалить','#':'Язык и регистр','0':'0'};
const commands={snake:[['Движение','4','2','8','6'],['Старт / пауза','OK'],['Назад','esc']],sms:[['Язык / регистр','#'],['Пробел','0'],['Стереть','C'],['Отправить','OK']],music:[['Громкость','down','up'],['Старт / пауза','OK'],['Сначала','0'],['Назад','esc']]};
function stat(){
  const c=$('#digits'),value=mode==='snake'?String(best).padStart(4,'0'):mode==='sms'?editor.value.length+'/160':volume+'%';
  c.width=value.length*6-1;
  const g=c.getContext('2d');write(value,0,0,g,'#142b4b');c.setAttribute('aria-label',value);
}
function guide(){
  $('.guide').dataset.mode=mode;
  $('#statLabel').textContent={snake:'Рекорд',sms:'Символы',music:'Громкость'}[mode];
  $('#statIcon').innerHTML=icon({snake:'cup',sms:'mail',music:'music'}[mode]);stat();
  $('#commands').innerHTML=commands[mode].map(([label,...keys])=>`<div class='command'><span>${label}</span><div class='caps'>${keys.map(k=>`<button aria-label='${titleKeys[k]}' class='keycap ${labels[k].startsWith('<')?'arrow':''}' data-k='${k}'>${labels[k]}</button>`).join('')}</div></div>`).join('');
}
function selectMode(next){
  if(next!==mode){
    if(mode==='music'){playing=false;rewind();}
    if(mode==='snake'&&state==='playing')state='paused';
    pending=null;sent=false;mode=next;
  }
  editor.hidden=mode!=='sms'||sent;
  $$('.left button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  $('#lcd').setAttribute('aria-label',{snake:'Змейка',sms:'Сообщение',music:'Рингтон Nokia Tune'}[mode]);
  refreshLetters();guide();focusText();render(performance.now());
}
function press(k){
  unlock();
  const visual=k==='esc'?'C':k;
  $$(`[data-k='${visual}']`).forEach(el=>{el.classList.add('pressed');clearTimeout(el.timer);el.timer=setTimeout(()=>el.classList.remove('pressed'),130);});
  if(k==='esc'){
    if(mode!=='snake')selectMode('snake');else state='home';
  }else if(mode==='snake'){
    if(k==='C')state='home';
    else if(k==='OK'||k==='5')toggleGame();
    else if(k==='up'||k==='down'){
      if(state==='home')selectMode(k==='up'?'music':'sms');else turn(k==='up'?'2':'8');
    }else if(directions[k])turn(k);
  }else if(mode==='sms')smsKey(k);
  else musicKey(k);
  if(mode!=='music')tone(k==='OK'?880:620,.035,.027,'sine');
  render(performance.now());
}
$('#app').addEventListener('click',e=>{
  const b=e.target.closest('[data-mode],[data-k]');if(!b)return;
  if(b.dataset.mode){unlock();selectMode(b.dataset.mode);tone(742,.04,.034,'sine');}
  else press(b.dataset.k);
  if(e.detail&&document.activeElement===b)b.blur();
});
let touch=null;
$('#lcd').addEventListener('pointerdown',e=>{
  if(mode==='sms'&&!sent)return;
  touch={x:e.clientX,y:e.clientY,id:e.pointerId};$('#lcd').setPointerCapture(e.pointerId);
});
$('#lcd').addEventListener('pointerup',e=>{
  if(!touch||touch.id!==e.pointerId)return;
  const x=e.clientX-touch.x,y=e.clientY-touch.y;touch=null;
  if(Math.max(Math.abs(x),Math.abs(y))>12&&mode==='snake')press(Math.abs(x)>Math.abs(y)?(x>0?'6':'4'):(y>0?'8':'2'));
  else press('OK');
});
$('#lcd').addEventListener('pointercancel',()=>touch=null);
document.addEventListener('keydown',e=>{
  if(manual.open||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  if((e.key==='Enter'||e.key===' ')&&e.target.closest('button,[role=button]')&&e.target.matches(':focus-visible')){
    if(e.target.matches('[role=button]')){e.preventDefault();press(e.target.dataset.k);}return;
  }
  if(e.key==='Escape'){e.preventDefault();press('esc');return;}
  if(mode==='sms'&&!sent){
    if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();press('OK');return;}
    if(e.target===editor){pending=null;return;}
    if(e.key.length===1){e.preventDefault();editor.focus({preventScroll:true});insert(e.key);return;}
    if(e.key==='Backspace'){e.preventDefault();press('C');}return;
  }
  const keyMap={Enter:'OK',' ':'OK',Backspace:'C',c:'C',C:'C',ArrowUp:mode==='snake'?'2':'up',ArrowDown:mode==='snake'?'8':'down',ArrowLeft:'4',ArrowRight:'6',w:'2',s:'8',a:'4',d:'6'};
  const k=keyMap[e.key]||(/^[0-9*#]$/.test(e.key)?e.key:null);
  if(k){e.preventDefault();if(!e.repeat||k!=='OK')press(k);}
});
function pause(){if(mode==='snake'&&state==='playing')state='paused';if(playing)musicToggle();}
$('#help').addEventListener('click',()=>{pause();manual.showModal();});
$('#close').addEventListener('click',()=>manual.close());
manual.addEventListener('click',e=>{if(e.target===manual){const r=manual.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)manual.close();}});
manual.addEventListener('close',focusText);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
function render(t){ctx.clearRect(0,0,96,60);if(mode==='snake')game(t);else if(mode==='sms')sms(t);else music(t);}
let painted=0;
function loop(t){
  const interval=playing||state==='playing'?30:100;
  if(t-painted>=interval){painted=t;render(t);}
  requestAnimationFrame(loop);
}
selectMode('snake');requestAnimationFrame(loop);
})();
