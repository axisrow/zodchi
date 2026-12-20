(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const scene = $('landscape');
  const sky = scene.getContext('2d');

  // A low-resolution landscape, drawn in integer pixels at the viewport's aspect ratio.
  function landscape() {
    const unit = Math.max(2, Math.round(Math.min(innerHeight / 246, innerWidth / 170)));
    const w = scene.width = Math.ceil(innerWidth / unit);
    const h = scene.height = Math.ceil(innerHeight / unit);
    const sea = Math.round(h * .735);
    const s = Math.min(h / 244, w / 278);
    let seed = 3310;
    function random() { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }
    function box(x, y, a, b, color) {
      if (a <= 0 || b <= 0) return;
      sky.fillStyle = color;
      sky.fillRect(Math.floor(x), Math.floor(y), Math.ceil(a), Math.ceil(b));
    }
    function gradient(y, end, colors) {
      const g = sky.createLinearGradient(0, y, 0, end);
      colors.forEach((c, i) => g.addColorStop(i / (colors.length - 1), c));
      return g;
    }
    box(0, 0, w, h, gradient(0, sea, ['#80c2fa','#a3daff','#d0effc','#fff4d6']));
    const sunX = Math.floor(w * .771), sunY = Math.floor(h * .245);
    const radius = Math.max(8, Math.floor(Math.min(w * .065, h * .066)));
    const glow = sky.createRadialGradient(sunX, sunY, radius * .4, sunX, sunY, radius * 2.85);
    glow.addColorStop(0, '#fffac4c9'); glow.addColorStop(1, '#fffbe000');
    box(0, 0, w, sea, glow);
    function disk(r, color) {
      for (let y = -r; y <= r; y++) {
        const dx = Math.round(Math.sqrt(r * r - y * y));
        box(sunX - dx, sunY + y, dx * 2 + 1, 1, color);
      }
    }
    disk(radius + 1, '#fffce1'); disk(radius, '#ffe996');
    function cloud(px, py, size, reverse = false) {
      const k = size * s, x = Math.round(px * w), y = Math.round(py * h);
      function blocks(c, parts) {
        for (const [a,b,l,d] of parts) {
          const left = reverse ? 100 - a - l : a;
          box(x + (left - 50) * k, y + (b - 27) * k, l * k, d * k, c);
        }
      }
      blocks('#c3def7', [[4,24,85,3],[14,21,76,4],[12,19,64,5],[19,15,54,6],[24,12,41,7],[32,9,21,5],[67,17,15,6],[81,21,12,3],[95,25,5,1],[1,29,25,1],[47,29,20,1]]);
      blocks('#e1f1ff', [[1,22,82,3],[7,19,76,5],[14,15,57,6],[23,9,42,10],[28,6,24,8],[33,3,14,7],[59,13,16,6],[68,16,13,4],[82,21,7,3],[28,25,42,2],[5,26,10,1]]);
      blocks('#fffef6', [[0,21,23,2],[7,18,23,4],[13,15,19,4],[17,12,15,6],[23,8,35,8],[27,5,23,8],[31,2,16,9],[35,0,9,4],[46,5,7,7],[53,10,10,7],[59,12,11,6],[66,15,10,3],[74,17,7,3],[81,20,8,2],[21,16,32,4],[28,19,16,3],[50,15,10,3],[4,24,6,1],[90,23,7,1]]);
      blocks('#f4fbff', [[-5,25,6,1],[11,28,12,1],[37,25,12,1],[76,26,18,1],[99,26,5,1]]);
    }
    cloud(.075, .287, 1.26);
    cloud(.265, .398, .58, true);
    cloud(.865, .345, 1.1, true);
    cloud(1.02, .189, .53);
    cloud(.64, .438, .44);
    cloud(-.025, .445, .63, true);
    function bird(x, y, n) {
      x = Math.floor(x * w); y = Math.floor(y * h);
      const c = '#3a648c';
      box(x - 4*n, y, 2*n, n, c); box(x - 2*n, y+n, 2*n, n, c);
      box(x, y+2*n, n, n, c); box(x+n, y+n, 2*n, n, c); box(x+3*n, y, 2*n, n, c);
    }
    bird(.266,.225,1); bird(.305,.264,1); bird(.233,.266,1); bird(.69,.355,1); bird(.72,.384,1);
    function profile(stops, rough, relative = true) {
      let j = 1, drift = 0;
      return Array.from({length:w}, (_, x) => {
        const t = x / w;
        while (j < stops.length-1 && t > stops[j][0]) j++;
        const [u,a] = stops[j-1], [v,b] = stops[j];
        drift = drift * .69 + (random() - .5) * rough;
        const value = a + (b-a) * (t-u)/(v-u);
        return Math.round((relative ? sea - value * s : h * value) + drift);
      });
    }
    function ridge(stops, rough, color) {
      const line = profile(stops, rough);
      line.forEach((y,x) => box(x, y, 1, sea-y+1, color));
      return line;
    }
    ridge([[0,44],[.055,56],[.09,49],[.15,55],[.185,46],[.232,61],[.28,50],[.315,54],[.39,37],[.51,43],[.6,35],[.69,49],[.73,57],[.77,51],[.835,61],[.9,42],[.955,54],[1,47]], 2.2, '#b8d8ec');
    function mountain(px, height, mirror = 1) {
      const k = height * s / 68, cx = Math.round(px*w), cy = Math.round(sea - height*s);
      function shape(color, coords) {
        const points = coords.map(([x,y]) => [cx+x*k*mirror, cy+y*k]);
        const low = Math.floor(Math.min(...points.map(p => p[1])));
        const high = Math.ceil(Math.max(...points.map(p => p[1])));
        for (let y = low; y < high; y++) {
          const xs = [];
          for (let i=0; i<points.length; i++) {
            const [a,b] = points[i], [c,d] = points[(i+1)%points.length];
            if ((b <= y && d > y) || (d <= y && b > y)) xs.push(a+(c-a)*(y-b)/(d-b));
          }
          xs.sort((a,b) => a-b);
          for (let i=0; i+1<xs.length; i+=2) box(Math.floor(xs[i]),y,Math.ceil(xs[i+1])-Math.floor(xs[i])+1,1,color);
        }
      }
      shape('#84acd8', [[-83,70],[-65,52],[-51,43],[-45,36],[-39,34],[-29,24],[-23,22],[-13,10],[-8,9],[0,0],[6,5],[11,12],[16,13],[25,24],[30,25],[38,33],[46,36],[62,52],[81,70]]);
      shape('#a6cde8', [[0,0],[7,7],[12,13],[17,15],[26,25],[32,27],[45,37],[62,53],[42,48],[20,32],[22,40],[6,25],[-4,32],[2,17],[-2,13]]);
      shape('#709aca', [[-66,58],[-46,39],[-39,37],[-20,18],[-13,12],[-19,27],[-14,26],[-27,40],[-24,41],[-40,52]]);
      shape('#78a4d1', [[-11,48],[-2,30],[3,18],[6,24],[14,32],[10,32],[18,44],[1,32]]);
      shape('#d5e9f9', [[-40,34],[-26,23],[-22,20],[-13,10],[-8,9],[0,0],[6,6],[11,12],[16,13],[23,23],[16,20],[13,19],[15,24],[5,17],[2,11],[-4,18],[-6,16],[-15,24],[-13,18],[-21,24],[-25,27],[-26,26]]);
      shape('#fffdf3', [[-17,15],[-9,9],[-6,8],[0,0],[5,5],[11,13],[16,14],[19,18],[11,15],[10,17],[5,11],[4,14],[0,8],[-1,11],[-4,9]]);
      shape('#bddeef', [[20,25],[25,25],[32,29],[42,36],[33,33],[34,36]]);
    }
    mountain(.264, 46, -1); mountain(.74, 44);
    mountain(.115, 69); mountain(.905, 64, -1);
    box(0, sea-40*s, w, 42*s, gradient(sea-40*s,sea,['#dcefff00','#b7ddf1b5']));
    const farHills = [[0,37],[.06,42],[.14,36],[.21,29],[.28,33],[.4,19],[.51,22],[.62,18],[.7,28],[.77,24],[.89,37],[.94,40],[1,37]];
    ridge(farHills, 1.5, '#72a6c4');
    function fir(x, base, size, color, light) {
      const height = Math.max(2, Math.round(size));
      const top = base-height;
      box(x,top,1,height,color);
      for (let i=2;i<height-1;i++) {
        const f=i/height, level=(f*6)%1;
        const half=height*(.018+f*.195)*(.45+.55*level);
        const left=Math.round(half*(.72+random()*.43)), right=Math.round(half*(.75+random()*.41));
        box(x-left,top+i,left+right+1,1,color);
        if (light && level > .47 && right > 1) box(x+right-Math.ceil(right*.45),top+i,Math.ceil(right*.45)+1,1,light);
      }
    }
    function woods(points, color, treeHeight) {
      const land = ridge(points, 1, color);
      for (let x=0;x<w;x+=1+Math.floor(random()*2)) fir(x,land[x]+2,(2+random()*treeHeight)*s,color);
    }
    woods([[0,32],[.09,30],[.15,22],[.19,24],[.26,16],[.34,18],[.44,11],[.58,12],[.67,9],[.76,16],[.82,20],[.88,19],[.95,29],[1,26]], '#46869f', 5);
    woods([[0,19],[.07,21],[.13,13],[.19,12],[.26,8],[.37,6],[.49,4],[.59,6],[.68,5],[.76,9],[.84,8],[.9,15],[1,23]], '#326d83', 7);
    woods([[0,13],[.1,11],[.16,7],[.24,4],[.33,2],[.44,2],[.55,3],[.62,1],[.73,3],[.81,4],[.91,9],[1,16]], '#245d72', 5);
    box(0,sea,w,h-sea,gradient(sea,h,['#9ddff6','#70c8f3','#50a8df','#468ac6']));
    box(0,sea,w,1,'#d7f6f6');
    for (let i=0;i<w*.95;i++) {
      const x=random()*w, y=sea+1+random()*(h-sea);
      const length=(2+random()*13)*s;
      const color=random()>.47?'#c3edf8':'#5cb2de';
      box(x,y,length,1,color);
    }
    for(let i=0;i<36;i++) box(sunX+(random()-.5)*53*s,sea+random()*40*s,2+random()*10*s,1,'#fff7cd');
    function peninsula(side) {
      const reach=Math.floor(w*(side===1?.193:.173));
      const xAt=x=>side===1?x:w-1-x;
      for(let x=0;x<reach;x++) {
        const k=1-x/reach;
        const base=sea+Math.round((6+8*k)*s);
        const high=Math.ceil((2+11*k+random()*2)*s);
        box(xAt(x),base-high,1,high,'#245d68');
        box(xAt(x),base,1,1,'#194960');
        if(random()>.28) box(xAt(x),base+1,1,random()*7*k,'#4694b5');
        if(x%2===0)fir(xAt(x),base-1,(3+random()*18*k)*s,'#215866','#377d78');
      }
      for(let i=0;i<32;i++){
        const x=Math.floor(random()*reach);
        box(xAt(x),sea+(14+random()*7)*s,random()*8*s+1,1,'#74c5e0');
      }
    }
    peninsula(1); peninsula(-1);
    const bank=profile([[0,.812],[.06,.841],[.127,.866],[.187,.899],[.258,.913],[.345,.938],[.49,.944],[.61,.934],[.735,.921],[.82,.881],[.899,.867],[.959,.836],[1,.81]],1.3,false);
    for (const side of [0,1]) {
      const xx = v => Math.min(w-1,Math.max(0,Math.floor(w*(side?1-v:v))));
      for(let i=0;i<15;i++) {
        const x=xx(random()*.122);
        fir(x,bank[x]+3,(16+random()*28)*s,'#164c56','#2b7867');
      }
      for(const [x0,sz] of [[.013,64],[.051,47],[.084,38],[.107,28]]) {
        const x=xx(x0);
        fir(x,bank[x]+3,(sz+random()*7)*s,'#123f50','#236959');
      }
    }
    for(let x=0;x<w;x++) {
      const y=bank[x], blade=Math.floor(random()*3*s);
      box(x,y-blade,1,h-y+blade,'#a8d95b');
      box(x,y+2+random()*3*s,1,h-y,'#76bf52');
      box(x,y+7*s+random()*5*s,1,h-y,'#4ba55a');
      box(x,y+16*s+random()*8*s,1,h-y,'#298363');
      if(random()>.55)box(x,y-blade,1,1,'#e1f17b');
    }
    for(let i=0;i<w*1.1;i++) {
      const x=Math.floor(random()*w),y=Math.floor(bank[x]+random()*(h-bank[x]));
      const c=['#a2d44f','#d3e968','#70be4c','#318958','#227561'][Math.floor(random()*5)];
      box(x,y,1+random()*3*s,1,c);
      if(random()>.66)box(x+1,y-2,1,2,c);
    }
    for(const side of [0,1]) {
      for(let i=0;i<19;i++) {
        const x=Math.floor((side?1-random()*.253:random()*.253)*(w-1));
        const y=Math.floor(bank[x]+4+random()*Math.max(1,h-bank[x]-6));
        const c=random()>.48?'#fff9d6':'#ffce48';
        box(x,y-1,1,4,'#236c4b');box(x-1,y+1,1,1,'#b3dc54');
        box(x-1,y-2,3,1,c);box(x,y-3,1,3,c);box(x,y-2,1,1,'#eea52f');
      }
    }
  }
  landscape();
  let resizeFrame;
  window.addEventListener('resize',()=>{cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(landscape);});

  // Moulded keys and earpiece.
  for(let i=-3;i<=3;i++) {
    const y=51+Math.abs(i)*1.25, height=18-Math.abs(i)*2;
    $('speaker').insertAdjacentHTML('beforeend',`<g transform='translate(${180+i*15.3} ${y}) rotate(${i*7})'><rect x='-4.7' y='${-height/2+1}' width='9.4' height='${height+1}' rx='4.5' fill='#edf1f6'/><rect x='-4.7' y='${-height/2}' width='9.4' height='${height}' rx='4.5' fill='#586378'/><rect x='-3.5' y='${-height/2+.5}' width='7' height='${height-1.6}' rx='3.5' fill='#172236'/></g>`);
  }
  const lettersEn = ['', '', 'abc','def','ghi','jkl','mno','pqrs','tuv','wxyz'];
  const lettersRu = ['', '', 'абвг','деёжз','ийкл','мноп','рсту','фхцч','шщъы','ьэюя'];
  const keyAttributes=(key,label)=>`data-key='${key}' role='button' tabindex='0' aria-label='${label}'`;
  function keycap(key,label,x,y,d,legend,flip=false) {
    const shape=`<path d='${d}' transform='scale(${flip?-1:1} 1)'/>`;
    const rocker=key===''?`<rect ${keyAttributes('up','Вверх')} x='-38' y='-40' width='38' height='80' fill='transparent'/><rect ${keyAttributes('down','Вниз')} x='0' y='-40' width='38' height='80' fill='transparent'/>`:'';
    return `<g class='switch' transform='translate(${x} ${y})' ${key?keyAttributes(key,label):''} stroke-linejoin='round'>
      <g transform='translate(0 2.7)' fill='#0d1729' stroke='#101a2d' stroke-width='9'>${shape}</g>
      <g fill='#121e34' stroke='#253148' stroke-width='6'>${shape}</g>
      <g class='cap-face'>
        <g transform='translate(0 3.2)' fill='url(#keyDepth)' stroke='#657186' stroke-width='3'>${shape}</g>
        <g fill='url(#cap)' stroke='url(#keyRim)' stroke-width='3'>${shape}</g>
        <g fill='url(#keyLight)'>${shape}</g>${legend}
      </g>${rocker}</g>`;
  }
  const sideControl='M-34 -25C-32 -36 -25 -35 -16 -31L26 -13Q35 -9 35 5L35 25Q35 37 22 32C2 24 -21 8 -29 -5Q-35 -13 -34 -25Z';
  const navi='M-59 -11C-56 -27 -36 -22 0 -21C36 -22 56 -27 59 -11C64 8 45 26 0 27C-45 26 -64 8 -59 -11Z';
  let keys=keycap('C','Назад / стереть',81,334,sideControl,`<text font-size='26' font-weight='600' y='8' transform='rotate(23)'>C</text>`);
  keys+=keycap('ok','Выбрать / пауза',180,350,navi,`<g fill='none' stroke-linecap='round'><path d='M-29 0Q0 4 29 0' stroke='#1e476c' stroke-width='8'/><path d='M-29 0Q0 4 29 0' stroke='#239ada' stroke-width='5'/><path d='M-28 -1Q0 3 28 -1' stroke='#68caff' stroke-width='1.5'/></g>`);
  keys+=keycap('','',279,334,sideControl,`<path d='M-8 -19L8 19' fill='none' stroke='#98a5b7' stroke-width='1.5'/><path d='M-6 -19L10 19' fill='none' stroke='#fff' stroke-opacity='.8'/><path d='M-24 13L-16 5L-8 13M8 -12L16 -4L24 -12' stroke='#22334f' stroke-width='3.8' fill='none' stroke-linejoin='round'/>`,true);
  const sideShapes=[
    'M-40 -27Q-39 -40 -27 -33Q-3 -18 31 -8Q43 -4 43 8L43 26Q43 39 30 36Q-5 28 -34 11Q-43 5 -42 -7Z',
    'M-43 -24Q-42 -37 -30 -32Q-3 -21 31 -15Q44 -13 44 0L44 21Q44 34 31 32Q-8 26 -35 15Q-44 12 -44 0Z',
    'M-44 -19Q-44 -30 -31 -27Q2 -19 32 -17Q45 -16 45 -4L45 17Q45 30 31 29Q-6 26 -34 19Q-44 16 -44 5Z',
    'M-43 -17Q-45 -30 -32 -27Q-4 -21 30 -19Q43 -18 43 -5L43 15Q43 29 30 28Q-1 27 -28 21Q-37 18 -40 7Z'
  ];
  const middle='M-46 -15C-46 -28 -33 -23 0 -22C33 -23 46 -28 46 -15L46 10C46 24 31 25 0 25C-31 25 -46 24 -46 10Z';
  const rowX=[76,75,74,77],rowY=[417,488,556,626],midY=[449,515,580,645];
  [...'123456789*0#'].forEach((key,i)=>{
    const row=Math.floor(i/3),col=i%3,center=col===1;
    const x=center?180:col===0?rowX[row]:360-rowX[row];
    const y=center?midY[row]:rowY[row];
    const angle=(1-col)*[12,7,4,3][row];
    let text='';
    if(key==='1')text=`<text class='number' x='-16' y='9'>1</text><g transform='translate(13 1)' stroke='#293955' stroke-width='2.1' fill='none'><circle cx='-7' r='5'/><circle cx='7' r='5'/><path d='M-7 5H7'/></g>`;
    else if(key==='0')text=`<text class='number' x='-12' y='9'>0</text><path d='M6 1V6H25V1' stroke='#273650' stroke-width='2.4' fill='none'/>`;
    else if(key==='*')text=`<path d='M-14 -10V10M-23 -5L-5 5M-23 5L-5 -5' fill='none' stroke='#22334f' stroke-width='3.3'/><text x='14' y='7' font-size='20' font-weight='bold'>+</text>`;
    else if(key==='#')text=`<text x='-12' y='10' font-size='28' font-weight='bold'>#</text><path d='M9 0L15 -6L21 0M15 -6V8' fill='none' stroke='#273650' stroke-width='2.4'/>`;
    else text=`<text class='number' x='-19' y='9'>${key}</text><text class='letters' data-digit='${key}' x='13' y='6'>${lettersEn[key]}</text>`;
    if(key==='5')text+=`<g fill='#919db0'><circle cx='-38' cy='2' r='2'/><circle cx='38' cy='2' r='2'/></g><g fill='#fff'><circle cx='-38' cy='1' r='1.5'/><circle cx='38' cy='1' r='1.5'/></g>`;
    const offset=center?0:[4,1,1,1][row];
    keys+=keycap(key,key+(lettersEn[key]?' '+lettersEn[key]:''),x,y,center?middle:sideShapes[row],`<g transform='translate(0 ${offset}) rotate(${angle})'>${text}</g>`,col===2);
  });
  $('keypad').innerHTML=keys;

  // Each glyph is seven rows of five LCD dots, encoded as base-32 digits.
  const glyphs=Object.create(null);
  function font(chars, rows) {
    rows.split(' ').forEach((data,i)=>{glyphs[chars[i]]=[...data].map(v=>parseInt(v,32));});
  }
  font('АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ','ehhvhhh vgguhhu uhhuhhu vgggggg 79999vh vgguggv a0vgugv lllelll eh161he hhjlphh a4hjlph hikokih 799999h hrllhhh hhhvhhh ehhhhhe vhhhhhh uhhuggg ehggghe v444444 hhhf1he 4ellle4 hha4ahh iiiiiv1 hhhf111 llllllv lllllv1 o88e99e hhhtllt ggguhhu eh171he illtlli fhhf59h');
  font('абвгдеёжзийклмнопрстуфхцчшщъыьэюя','00e1fhf 3cguhhe 00uhuhu 00vgggg 00799vh 00ehvge a0ehvge 00llell 00u1e1u 00hjlph a4hjlph 00hisih 00f999h 00hrlhh 00hhvhh 00ehhhe 00vhhhh 0uhhugg 00ehghe 00v4444 0hhhf1e 04elle4 00ha4ah 00iiiv1 00hhf11 00llllv 00lllv1 00o8e9e 00hhtlt 00gguhu 00eh7he 00iltli 00fhf9h');
  font('ABCDEFGHIJKLMNOPQRSTUVWXYZ','ehhvhhh uhhuhhu ehggghe uhhhhhu vgguggv vgguggg ehgnhhf hhhvhhh e44444e 72222ic hikokih ggggggv hrllhhh hhpljhh ehhhhhe uhhuggg ehhhlid uhhukih fgge11u v444444 hhhhhhe hhhhha4 hhhllla hha4ahh hha4444 v1248gv');
  font('abcdefghijklmnopqrstuvwxyz','00e1fhf gguhhhu 00ehghe 11fhhhf 00ehvge 698s888 0fhhf1e gguhhhh 40c444e 20622ic gghisih c44444e 00qllhh 00uhhhh 00ehhhe 0uhhugg 0fhhf11 00mpggg 00fge1u 88s8896 00hhhhf 00hhha4 00hhlla 00ha4ah 0hhhf1e 00v248v');
  font('0123456789','ehjlphe 4c4444e eh1248v u11e11u 26aiv22 vggu11u egguhhe v124888 ehhehhe ehhf11e');
  font(' .,!?:;()-+*/#@%=&<>_','0000000 0000004 0000448 4444404 eh12404 0040040 0400448 2488842 8422248 000e000 044v440 0level0 01248g0 aavavaa ehnlngf op248j3 00v0v00 cik8lid 1248421 g84248g 000000v');
  glyphs[String.fromCharCode(34)]=[10,10,10,0,0,0,0];
  glyphs[String.fromCharCode(39)]=[4,4,8,0,0,0,0];
  const dots=new Uint8Array(84*48);
  const lcd=$('lcd'), display=$('pixels').getContext('2d');
  function p(x,y,w=1,h=1,color=1) {
    const left=Math.max(0,x), right=Math.min(84,x+w);
    if(left>=right)return;
    for(let j=Math.max(0,y);j<Math.min(48,y+h);j++)dots.fill(color,j*84+left,j*84+right);
  }
  function cut(x,y,w=1,h=1){p(x,y,w,h,0);}
  function label(text,x,y,color=1) {
    for(const ch of String(text)) {
      const rows=glyphs[ch]||glyphs['?'];
      for(let a=0;a<7;a++)for(let b=0;b<5;b++)if(rows[a]&(16>>b))p(x+b,y+a,1,1,color);
      x+=6;
    }
  }
  function center(text,y,color=1){label(text,Math.floor((85-text.length*6)/2),y,color);}
  function flush() {
    display.clearRect(0,0,672,384);
    display.fillStyle='#19290e';
    for(let i=0;i<dots.length;i++)if(dots[i]){
      display.globalAlpha=dots[i]===2?.41:1;
      display.fillRect((i%84)*8,Math.floor(i/84)*8,7.65,7.65);
    }
    display.globalAlpha=1;
  }
  function status(title) {
    p(2,2,4,1);p(3,3,2,1);p(4,4,1,5);
    for(let i=0;i<3;i++)p(6+3*i,7-2*i,2,2+2*i);
    p(68,2,12,7);cut(69,3,10,5);p(80,4,2,3);
    p(70,4,2,3);p(73,4,2,3);p(76,4,2,3);
    center(title,2);
  }
  function soft(text,arrows=false) {
    center(text,39);
    if(arrows)for(let i=0;i<4;i++){p(4+i,42-i,1,1+2*i);p(79-i,42-i,1,1+2*i);}
  }
  function snakeArt(t) {
    p(8,21,1,5);p(9,24,1,4);p(10,26,2,4);p(11,28,5,3);
    p(14,26,4,4);p(15,23,5,5);p(16,20,5,5);p(17,18,6,4);p(19,16,8,5);p(21,15,4,2);
    p(23,18,6,5);p(25,21,5,6);p(26,24,6,6);p(27,28,7,4);p(29,29,10,5);p(31,33,6,2);
    p(35,26,6,6);p(37,20,6,10);p(38,17,5,6);
    p(40,15,12,10);p(42,13,8,14);p(43,12,6,2);p(50,17,4,10);p(52,19,4,6);
    cut(43,15,5,5);p(46,16,2,3);cut(53,20);cut(47,22);cut(48,23,2,1);cut(50,24,6,1);
    p(55,24,t?5:2,1);if(t){p(60,23,2,1);p(60,25,2,1);}
    cut(18,21,2,2);cut(22,17,2,2);cut(28,26,2,2);cut(35,30,2,2);cut(39,26);
    p(64,22,11,7);p(65,21,4,9);p(70,21,4,9);p(66,30,3,1);p(70,30,3,1);
    p(69,18,1,4);p(70,18,3,2);p(71,17,3,2);cut(66,23,1,3);cut(67,22);
  }
  function envelope(x,y) {
    p(x,y,32,20);cut(x+2,y+2,28,16);
    for(let i=0;i<14;i++){
      const j=Math.floor(i*.7);
      p(x+2+i,y+2+j,1,2);p(x+29-i,y+2+j,1,2);
      if(i<10){p(x+2+i,y+17-j,1,2);p(x+29-i,y+17-j,1,2);}
    }
  }
  function noteArt(t) {
    p(36,16,3,15);p(51,13,3,15);
    for(let i=0;i<18;i++)p(36+i,16-Math.floor(i/5),1,4);
    p(28,29,10,5);p(30,28,8,7);p(43,26,10,5);p(45,25,8,7);
    for(let i=0;i<4;i++){
      const v=2+Math.floor((Math.sin(t/270+i*1.24)+1)*3);
      p(10+i*4,25-v,2,2*v);p(72-i*4,25-v,2,2*v);
    }
  }
  const titles=['Змейка','SMS','Рингтон'];
  const actions=['Играть','Написать','Слушать'];
  let app=0, view='menu';
  function menu(t) {
    status(titles[app]);
    if(app===0)snakeArt(t%1800<1250);
    else if(app===1){const dx=Math.round(Math.sin(t/420)*2);envelope(28+dx,14);p(14+dx,18,10,2);p(9+dx,23,13,2);p(16+dx,28,8,2);}
    else noteArt(t);
    soft(actions[app],true);
  }
  function read(key) {try{return localStorage.getItem('3310-'+key)||'';}catch{return '';}}
  function save(key,value) {try{localStorage.setItem('3310-'+key,String(value));}catch{}}

  // Snake: the edges connect, but the tail is solid.
  let body=[],direction=[1,0],turns=[],food=[14,4],score=0,nextMove=0;
  let best=Number(read('best'))||0;
  const dirs={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0],'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]};
  function startGame(){
    body=[[7,4],[6,4],[5,4],[4,4],[3,4]];direction=[1,0];turns=[];food=[14,4];score=0;
    view='game';nextMove=performance.now()+430;
  }
  function turn(key) {
    const d=dirs[key];if(!d||turns.length>=2)return;
    const last=turns[turns.length-1]||direction;
    if(d[0]*last[0]+d[1]*last[1]===0)turns.push(d);
  }
  function advance(t) {
    if(turns.length)direction=turns.shift();
    const x=(body[0][0]+direction[0]+20)%20,y=(body[0][1]+direction[1]+9)%9;
    const eaten=x===food[0]&&y===food[1];
    if(body.slice(0,eaten?body.length:body.length-1).some(a=>a[0]===x&&a[1]===y)){
      view='lost';tone(132,.29,.12,'triangle');return;
    }
    body.unshift([x,y]);
    if(!eaten)body.pop();
    else {
      score++;tone(880,.092,.075,'square');
      if(score>best){best=score;save('best',best);}
      const free=[];
      for(let i=0;i<180;i++)if(!body.some(a=>a[0]===i%20&&a[1]===Math.floor(i/20)))free.push([i%20,Math.floor(i/20)]);
      if(!free.length){view='won';return;}
      food=free[Math.floor(Math.random()*free.length)];
    }
    nextMove=t+Math.max(110,315-score*8);
  }
  function gameScreen(t) {
    if(view==='lost'||view==='won'){
      center(view==='won'?'Победа!':'Игра окончена',4);center('Счёт: '+score,16);center('Рекорд: '+best,26);soft('Снова');return;
    }
    label('Счёт:'+score,2,1);
    const tx=81-String(best).length*6;
    label(best,tx,1);p(tx-9,1,6,3);p(tx-8,4,4,2);p(tx-7,5,2,2);p(tx-9,7,6,1);p(tx-10,2,1,2);p(tx-3,2,1,2);
    p(1,9,82,1);
    body.forEach(([a,b],i)=>{
      const x=2+a*4,y=11+b*4;
      p(x,y,4,4);cut(x,y);cut(x+3,y+3);
      if(i===0){p(x,y,4,4);cut(x+(direction[0]===-1?0:direction[0]===1?3:1),y+(direction[1]===-1?0:direction[1]===1?3:1));}
    });
    const x=2+food[0]*4,y=11+food[1]*4;
    p(x,y+1,4,2);p(x+1,y,2,4);if(t%700<440)p(x+3,y);
    if(view==='pause'){
      cut(12,13,60,32);p(13,14,58,30);cut(14,15,56,28);
      center('Пауза',19);center('Дальше',32);
    }
  }

  // Multi-tap input, with an independent, persistent draft.
  let message=read('draft').slice(0,160),cursor=message.length,alphabet=0,pending=null;
  const modeNames=['Абв','АБВ','abc','ABC','123'];
  function persist(){save('draft',message);}
  function insert(value) {
    pending=null;
    const str=[...value].map(c=>c==='\n'?' ':glyphs[c]?c:'?').slice(0,160-message.length).join('');
    message=message.slice(0,cursor)+str+message.slice(cursor);cursor+=str.length;persist();
  }
  function erase() {
    pending=null;
    if(!message.length){view='menu';return;}
    if(cursor>0){message=message.slice(0,cursor-1)+message.slice(cursor);cursor--;persist();}
  }
  function multiTap(key) {
    if(key==='#'){alphabet=(alphabet+1)%modeNames.length;pending=null;return;}
    if(key==='0'){insert(alphabet===4?'0':' ');return;}
    if(alphabet===4&&key!=='*'){insert(key);return;}
    const now=performance.now();
    if(pending&&pending.key===key&&now-pending.time<850){
      pending.index=(pending.index+1)%pending.options.length;pending.time=now;
      message=message.slice(0,cursor-1)+pending.options[pending.index]+message.slice(cursor);persist();return;
    }
    if(message.length>=160)return;
    let options=key==='*'?'.,!?-:;()@+*/#':key==='1'?'. ,?!1':(alphabet<2?lettersRu:lettersEn)[key]+key;
    if(alphabet===1||alphabet===3||(alphabet===0&&(!cursor||/[.!?] $/.test(message.slice(0,cursor)))))options=options.toUpperCase();
    insert(options[0]);pending={key,options,index:0,time:now};
  }
  function smsScreen(t) {
    if(view==='confirm'||view==='sent') {
      envelope(26,3);
      if(view==='sent'){
        cut(50,13,14,11);p(52,18,3,2);p(54,20,3,2);
        for(let i=0;i<7;i++)p(56+i,20-i,2,2);
      }
      center(view==='confirm'?'Отправить?':'Отправлено',26);soft(view==='confirm'?'Да':'ОК');return;
    }
    label('SMS',2,1);
    const mode=alphabet===0&&cursor>0?'абв':modeNames[alphabet];
    center(mode,1);const count=String(160-message.length);label(count,82-count.length*6,1);p(1,9,82,1);
    const first=Math.max(0,Math.floor(cursor/13)-2);
    if(!message)label('Текст...',5,12,2);
    for(let row=0;row<3;row++){
      const start=(first+row)*13;
      label(message.slice(start,start+13),4,12+row*9);
    }
    if(pending&&t-pending.time>=850)pending=null;
    if(pending){
      const n=cursor-1,yy=12+(Math.floor(n/13)-first)*9;
      if(yy>=12)p(4+n%13*6,yy+7,5,1);
    } else if(t%1000<600)p(3+(cursor%13)*6,11+(Math.floor(cursor/13)-first)*9,1,8);
    if(first>0){p(81,12);p(80,13,3,1);}
    if(message.length>(first+3)*13){p(80,34,3,1);p(81,35);}
    soft(message?'Отправить':'Назад');
  }

  // A monophonic ringtone and an equalizer driven by its note envelopes.
  let audio=null,master=null,soundOn=read('muted')!=='1',volume=4;
  let voice=null,noteTimer=0,noteIndex=0,noteStart=0,noteLength=0,volumeUntil=0;
  const melody=[[659.25,1],[587.33,1],[369.99,2],[415.30,2],[554.37,1],[493.88,1],[293.66,2],[329.63,2],[493.88,1],[440,1],[277.18,2],[329.63,2],[440,5],[0,3]];
  function enableAudio() {
    if(!soundOn)return;
    try{
      const Audio=window.AudioContext||window.webkitAudioContext;
      if(!Audio)return;
      if(!audio){audio=new Audio();master=audio.createGain();master.gain.value=1;master.connect(audio.destination);}
      if(audio.state==='suspended')audio.resume().catch(()=>{});
    }catch{audio=null;master=null;}
  }
  function tone(hz,seconds,level=.05,type='square') {
    if(!hz||!audio||!master||!soundOn)return null;
    const oscillator=audio.createOscillator(),gain=audio.createGain(),now=audio.currentTime;
    oscillator.type=type;oscillator.frequency.value=hz;
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(level,now+.006);
    gain.gain.setValueAtTime(level*.8,now+Math.max(.007,seconds-.024));gain.gain.exponentialRampToValueAtTime(.0001,now+seconds);
    oscillator.connect(gain);gain.connect(master);oscillator.start(now);oscillator.stop(now+seconds+.01);
    oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();};
    return oscillator;
  }
  function stopNote() {
    clearTimeout(noteTimer);
    if(voice){try{voice.stop();}catch{}voice=null;}
  }
  function playNote() {
    if(view!=='ring')return;
    const [hz,length]=melody[noteIndex];
    noteStart=performance.now();noteLength=length*129;
    voice=tone(hz,noteLength/1000*.91,.018*volume);
    noteTimer=setTimeout(()=>{noteIndex=(noteIndex+1)%melody.length;playNote();},noteLength);
  }
  function ringScreen(t) {
    const active=view==='ring',freq=melody[noteIndex][0];
    const phase=active?Math.min(1,(t-noteStart)/Math.max(noteLength,1)):1;
    center(t<volumeUntil?'Громк. '+volume:'Nokia Tune',2);
    const intensity=active&&freq?(1-.47*phase)*(volume/5*.55+.45):0;
    for(let i=0;i<16;i++){
      const x=3+i*5,peak=(freq-255)/30;
      const level=Math.exp(-Math.pow((i-peak)/2.9,2))+.48*Math.exp(-Math.pow((i-peak*.45)/2,2));
      const count=Math.max(1,Math.min(7,Math.round(1+intensity*(level*5.4+1.4+1.6*Math.sin(i*1.8+t/83)))));
      for(let j=0;j<count;j++)p(x,33-j*3,3,2);
      p(x,32-count*3,3,1);
    }
    p(2,36,80,1,2);p(2,36,Math.floor(80*(noteIndex+phase)/melody.length),1);
    soft(active?'Пауза':'Играть');p(4,42,5,1);p(75,42,5,1);p(77,40,1,5);
  }
  function soundButton(){
    const label=soundOn?'Выключить звук':'Включить звук';
    $('sound').setAttribute('aria-pressed',String(soundOn));$('sound').setAttribute('aria-label',label);$('sound').title=label;
    if(master)master.gain.setTargetAtTime(soundOn?1:0,audio.currentTime,.01);
  }
  soundButton();
  $('sound').addEventListener('click',()=>{
    soundOn=!soundOn;save('muted',soundOn?'0':'1');enableAudio();soundButton();
    if(soundOn&&view!=='ring')tone(740,.065,.044,'triangle');
    $('sound').blur();
  });

  const tabs=[...document.querySelectorAll('[data-app]')];
  const keyEls=[...document.querySelectorAll('[data-key]')];
  const letterEls=[...document.querySelectorAll('[data-digit]')];
  let lastUI='';
  function updateUI(){
    const signature=[app,view,alphabet,score,message].join('|');
    if(signature===lastUI)return;lastUI=signature;
    tabs.forEach((el,i)=>el.setAttribute('aria-pressed',String(app===i)));
    const russian=view==='edit'&&alphabet<2;
    letterEls.forEach(el=>{el.textContent=(russian?lettersRu:lettersEn)[el.dataset.digit];el.classList.toggle('ru',russian);});
    const labels={menu:titles[app]+' — '+actions[app],game:'Змейка. Счёт: '+score+'. Пауза',pause:'Пауза. Продолжить',lost:'Игра окончена. Снова',won:'Победа! Снова',edit:'SMS: '+message+(message?'. Отправить':'. Назад'),confirm:'Подтвердить отправку SMS',sent:'Отправлено. ОК',ring:'Nokia Tune. Пауза',quiet:'Nokia Tune. Воспроизвести'};
    lcd.setAttribute('aria-label',labels[view]);
  }
  function draw(t=performance.now()) {
    dots.fill(0);
    if(view==='menu')menu(t);
    else if(app===0)gameScreen(t);
    else if(app===1)smsScreen(t);
    else ringScreen(t);
    flush();updateUI();
  }
  function home(index=app){stopNote();pending=null;app=(index+3)%3;view='menu';}
  function open(index){
    home(index);
    if(app===0)startGame();
    else if(app===1){view='edit';cursor=message.length;}
    else {view='ring';noteIndex=0;volumeUntil=0;playNote();}
  }
  function pause() {
    if(view==='game')view='pause';
    else if(view==='ring'){stopNote();view='quiet';}
  }
  function flash(key) {
    const el=keyEls.find(el=>el.dataset.key===key);
    if(!el)return;
    const node=el.closest('.switch');node.classList.add('pushed');
    clearTimeout(node.releaseTimer);node.releaseTimer=setTimeout(()=>node.classList.remove('pushed'),110);
  }
  function press(key) {
    enableAudio();flash(key);
    const prev=key==='up'||key==='left',next=key==='down'||key==='right';
    const ok=key==='ok'||key==='5';
    if(view!=='ring'&&view!=='game'&&view!=='quiet')tone(570,.031,.026,'triangle');
    if(key==='esc'){home();}
    else if(key==='C'){
      if(view==='edit')erase();
      else if(view==='confirm')view='edit';
      else if(view==='menu')home(0);
      else home();
    } else if(view==='menu'){
      if(prev||next)home(app+(next?1:-1));
      else if(ok)open(app);
      else if(app===0&&dirs[key]){startGame();turn(key);}
    } else if(app===0){
      if(view==='game'){
        if(ok)pause();else turn(key);
      } else if(view==='pause'&&(ok||dirs[key])){
        view='game';nextMove=performance.now()+300;if(dirs[key])turn(key);
      } else if((view==='lost'||view==='won')&&ok)startGame();
    } else if(app===1){
      if(view==='edit'){
        if(key==='ok'){pending=null;view=message?'confirm':'menu';}
        else if(prev||next){pending=null;cursor=Math.max(0,Math.min(message.length,cursor+(next?1:-1)));}
        else if('0123456789*#'.includes(key))multiTap(key);
      } else if(view==='confirm'&&key==='ok'){
        message='';cursor=0;persist();view='sent';tone(988,.11,.06,'triangle');
      } else if(view==='sent'&&key==='ok')home();
    } else {
      if(ok){if(view==='ring')pause();else{view='ring';playNote();}}
      else if(prev||next||key==='2'||key==='8'||key==='*'||key==='#'){
        const up=key==='up'||key==='right'||key==='2'||key==='#';
        volume=Math.max(1,Math.min(5,volume+(up?1:-1)));volumeUntil=performance.now()+1200;
      }
    }
    draw();
  }
  tabs.forEach((tab,i)=>tab.addEventListener('click',()=>{
    enableAudio();tab.blur();
    if(app!==i||view==='menu'||view==='sent')open(i);
    else if(i!==1)press('ok');
    else if(view==='confirm')view='edit';
    draw();
  }));
  keyEls.forEach(el=>el.addEventListener('click',()=>{el.blur();press(el.dataset.key);}));
  let pointer=null,swiped=false;
  lcd.addEventListener('pointerdown',e=>{
    pointer=[e.clientX,e.clientY];swiped=false;
    if(view==='game')lcd.setPointerCapture(e.pointerId);
  });
  lcd.addEventListener('pointerup',e=>{
    if(!pointer)return;
    const dx=e.clientX-pointer[0],dy=e.clientY-pointer[1];pointer=null;
    if(Math.max(Math.abs(dx),Math.abs(dy))<12)return;
    swiped=true;press(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));
  });
  lcd.addEventListener('pointercancel',()=>{pointer=null;swiped=false;});
  lcd.addEventListener('click',e=>{
    lcd.blur();if(swiped){swiped=false;return;}
    const r=lcd.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    if(e.detail&&y>.71&&(view==='menu'||app===2)&&(x<.22||x>.78))press(x<.22?'left':'right');
    else press('ok');
  });
  const help=$('help');
  $('instructions').addEventListener('click',()=>{pause();draw();$('instructions').blur();help.showModal();});
  $('close-help').addEventListener('click',()=>help.close());
  help.addEventListener('click',e=>{
    const r=help.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)help.close();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();draw();}});
  document.addEventListener('paste',e=>{
    if(view!=='edit'||help.open)return;
    const value=e.clipboardData?.getData('text');if(value){e.preventDefault();insert(value);draw();}
  });
  document.addEventListener('keydown',e=>{
    if(help.open||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
    const k=e.key, focused=e.target.closest?.('button,[data-key]');
    if(focused&&(k==='Enter'||k===' ')){
      if(focused.dataset.key){e.preventDefault();if(!e.repeat)press(focused.dataset.key);}
      return;
    }
    if(e.repeat&&(k==='Enter'||(k===' '&&view!=='edit')))return;
    const common={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Enter:'ok',Backspace:'C',Escape:'esc'};
    let code=common[k];
    if(!code&&view==='edit'){
      if(k==='Delete'){e.preventDefault();if(cursor<message.length){cursor++;erase();draw();}return;}
      if(k==='Home'||k==='End'){e.preventDefault();pending=null;cursor=k==='Home'?0:message.length;draw();return;}
      if(k.length===1){e.preventDefault();insert(k);draw();}return;
    }
    if(!code) {
      if(k.length===1&&'0123456789*#'.includes(k))code=k;
      else if(k===' ')code='ok';
      else code=({w:'up',a:'left',s:'down',d:'right',c:'C',p:'ok'})[k.toLowerCase()];
    }
    if(code){e.preventDefault();press(code);}
  });
  let frame=0;
  draw();
  setInterval(()=>{
    if(document.hidden||help.open)return;
    const now=performance.now();frame++;
    if(view==='game'&&now>=nextMove){advance(now);draw(now);}
    else if(view==='ring'||(view==='menu'&&app===2)||((view==='edit'||view==='menu'||view==='game')&&frame%4===0)||((view==='quiet')&&frame%5===0))draw(now);
  },44);
})();
