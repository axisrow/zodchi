"use strict";
const $ = selector => document.querySelector(selector);
const ink = "#302047";

// Paint at the resolution of the scenery, keeping every edge on the pixel grid.
function landscape() {
  const canvas = $("#landscape");
  const size = Math.max(2, Math.round(innerHeight / 310));
  const w = canvas.width = Math.ceil(innerWidth / size);
  const h = canvas.height = Math.ceil(innerHeight / size);
  const c = canvas.getContext("2d");
  let seed = 3310;
  function rand() { seed = (Math.imul(seed,1664525) + 1013904223) >>> 0; return seed / 4294967296 }
  const int = n => Math.floor(rand()*n);
  function rect(x,y,a,b,color) {
    c.fillStyle=color;
    c.fillRect(Math.floor(x),Math.floor(y),Math.ceil(a),Math.ceil(b));
  }
  function gradient(y,end,colors) {
    const g=c.createLinearGradient(0,y,0,end);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));
    rect(0,y,w,end-y,g);
  }
  const shore=Math.floor(h*.671), sun=Math.floor(w*.751), sy=Math.floor(h*.43);
  gradient(0,shore,["#9884cf","#dca0cc","#ffb5a3","#ffda92","#fff2b0"]);
  for(let i=0;i<w/7;i++){
    const x=int(w),y=int(h*.34);
    rect(x,y,1,1,"#fff9deaa");
    if (rand()<.11) {
      rect(x-1,y,3,1,"#fff6d2");rect(x,y-2,1,5,"#fff6d2");
    }
  }
  const r=Math.floor(h*.083);
  const glow=c.createRadialGradient(sun,sy,r*.7,sun,sy,r*3.1);
  glow.addColorStop(0,"#ffec9dbb");glow.addColorStop(1,"#ffdf8700");
  rect(0,0,w,shore,glow);
  for(let y=-r;y<=r;y++){
    const d=Math.round(Math.sqrt(r*r-y*y));
    rect(sun-d,sy+y,d*2+1,1,"#fff8bc");
  }
  function cloud(cx,base,length,height,palette) {
    const puffs=[];
    for(let i=0;i<13;i++){
      const t=rand();
      puffs.push([t, (.18+rand()*.82)*Math.sin(t*Math.PI), .05+rand()*.18]);
    }
    const b=Math.floor(base);
    for(let x=0;x<length;x+=2) {
      let top=0;
      for(const [t,a,radius] of puffs)
        top=Math.max(top,a*Math.sqrt(Math.max(0,1-((x/length-t)/radius)**2)));
      const v=Math.floor(top*height/2)*2;
      if(!v) continue;
      const xx=cx+x-length/2;
      rect(xx,b-v,2,v,palette[0]);
      const edge=Math.floor(v*(.27+.1*Math.sin(x*.19)));
      rect(xx,b-edge,2,edge,palette[1]);
      if(v>5) rect(xx,b-1,2,1,palette[2]);
    }
    for(let i=0;i<12;i++)
      rect(cx+(rand()-.6)*length,b+int(5)-2,int(length/4)+1,1,palette[1]);
  }
  const high=["#ffb4bc","#ffccaf","#ffdfb5"], low=["#ffcb9c","#ffe2a6","#ffecae"];
  for (const [x,y,a,b] of [[.06,.245,.31,.09],[.29,.17,.22,.038],[.51,.27,.25,.056],[.9,.215,.37,.09],[.99,.329,.28,.053],[.22,.375,.34,.06],[.01,.44,.28,.064],[.61,.48,.26,.025],[.91,.46,.25,.03],[.32,.49,.3,.04]])
    cloud(x*w,y*h,a*w,b*h,y<.32?high:low);
  function bird(x,y,s){
    for(let i=0;i<=s;i++){
      rect(x-i,y-Math.min(i,s-1),1,1,"#64416c");
      rect(x+i,y-Math.min(i,s-1),1,1,"#64416c");
    }
  }
  for(const [x,y,s] of [[.225,.29,3],[.26,.27,2],[.277,.305,2],[.819,.376,2],[.847,.355,3]]) bird(x*w,y*h,s);
  function pine(x,y,height,color,lit) {
    height=Math.floor(height);
    const trunk=Math.max(1,Math.floor(height/35));
    rect(x-trunk/2,y-height,trunk,height,color);
    for(let i=1;i<height*.91;i++){
      const p=i/height;
      const span=(.035+.965*p**.82)*height*.215;
      const width=(.49+(p*9%1)*.61)*span;
      const left=int(2)+width*(.65+rand()*.36), right=width*(.65+rand()*.36);
      const yy=y-height+i;
      rect(x-left,yy,left+right,1,color);
      if(height>16){
        rect(x-left,yy+1,left*.26,1,color);
        rect(x+right*.76,yy+1,right*.22,1,color);
        if(lit && rand()<.5)rect(x+(x<sun?right*.76:-left),yy,1+width*.19,1,lit);
      }
    }
  }
  function ridge(points,base,light,rough,trees=0) {
    let n=1,noise=0;
    for(let x=0;x<w;x++){
      const t=x/w;
      if(t>points[n][0]) n++;
      const [x0,y0]=points[n-1],[x1,y1]=points[n];
      noise=noise*.91+(rand()-.5)*rough;
      const y=Math.floor((y0+(y1-y0)*(t-x0)/(x1-x0))*h+noise);
      rect(x,y,1,shore-y,base);
      if(light && (y1>y0)===(x<sun)){
        const len=(t-x0)/(x1-x0);
        const v=(1-Math.abs(2*len-1))*(.03+.013*Math.sin(x*.4))*h;
        rect(x,y,1,Math.min(shore-y,v+int(3)),light);
      }
      if(trees && rand()<.52) pine(x,y+1,2+rand()*trees,base);
    }
  }
  ridge([[0,.44],[.08,.51],[.16,.43],[.225,.52],[.28,.482],[.42,.563],[.61,.49],[.68,.555],[.747,.525],[.81,.577],[.91,.435],[1,.52]],"#e0919f","#f8aa97",1.9);
  ridge([[0,.55],[.07,.473],[.12,.55],[.19,.593],[.32,.506],[.45,.599],[.56,.547],[.68,.615],[.788,.57],[.85,.524],[.9,.56],[1,.424]],"#b97da3","#d98a9e",1.65);
  ridge([[0,.485],[.08,.559],[.18,.586],[.29,.636],[.49,.592],[.62,.601],[.72,.651],[.82,.612],[.91,.56],[1,.536]],"#9166a0",null,.9,h*.024);
  ridge([[0,.569],[.09,.61],[.22,.665],[.32,.637],[.56,.651],[.71,.668],[.84,.65],[1,.577]],"#634c88",null,.45,h*.032);
  gradient(shore,h,["#ffbd99","#db8fa9","#966dae","#58467e"]);
  for(let i=0;i<w*.95;i++){
    const x=int(w),y=shore+int(h-shore);
    rect(x,y,1+int(w*.045),1,rand()<.5?"#ffe4b250":"#97539740");
  }
  for(let i=0;i<h*.53;i++){
    const y=int(.265*h);
    rect(sun+(rand()+rand()-1)*(r+y*.58)-5,shore+y,2+int(r*.73),1,y<h*.14?"#ffedaa":"#ffc099");
  }
  for(const side of [0,1]){
    for(let x=0;x<w*.25;x++){
      const p=x/(w*.25),pos=side?w-x-1:x;
      const y=shore+Math.floor(h*(.08-.067*p));
      rect(pos,y,1,h*.011,"#644881");
      rect(pos,y-1,1,1,"#47366c");
      if(rand()<.56) pine(pos,y,(.014+.14*(1-p)**1.5*rand())*h,"#49396f");
      if(rand()<.42)rect(pos,y+2+int(6),int(8),1,"#6e4d8d");
    }
  }
  for(const side of [0,1]){
    for(const [x,v] of [[.015,.405],[.066,.29],[.1,.17],[.124,.26],[.157,.195],[.195,.145],[.218,.09]]){
      const offset=x+(rand()-.5)*.039;
      pine((side?1-offset:offset)*w,(.817+x*.33)*h,(v+rand()*.066)*h,"#312959","#563665");
    }
  }
  const level=x=>h*(.925-.165*Math.pow(Math.abs(x/w-.5)*2,2.7)+.008*Math.sin(x*.09));
  for(let x=0;x<w;x++){
    const y=level(x);
    rect(x,y-int(5),1,h,"#382653");
    rect(x,y+int(9),1,h,"#221c42");
    if(rand()<.4) rect(x,y-int(8),1,int(6)+4,"#352450");
  }
  for(let i=0;i<w*.58;i++){
    const x=int(w), y=level(x)+int(h*.097)-4;
    if(y>=h) continue;
    rect(x,y,1,int(6)+2,"#573267");
    rect(x+1,y+2,1,2,"#935278");
    if(rand()<.29) {
      const col=rand()<.48?"#fd957e":"#c75d88";
      rect(x-1,y-1,3,1,col);rect(x,y-2,1,2,"#ffd080");
    }
  }
}
landscape();
window.addEventListener("resize",landscape);

// The handset is one scalable drawing. Each movable cap has its own fixed socket.
function handset() {
  function gradient(name,colors,across=false){
    return `<linearGradient id="${name}" x2="${across?1:0}" y2="${across?0:1}">${colors.split(" ").map((color,i,all)=>{
      const [hex,pos]=color.split("/");
      return `<stop offset="${pos??i/(all.length-1)}" stop-color="#${hex}"/>`;
    }).join("")}</linearGradient>`;
  }
  const body="M180 7 C270 7 321 16 337 60 C352 104 359 213 356 278 C354 349 342 427 341 504 L339 637 Q338 709 301 730 C273 748 224 756 180 756 C136 756 87 748 59 730 Q22 709 21 637 L19 504 C18 427 6 349 4 278 C1 213 8 104 23 60 C39 16 90 7 180 7Z";
  const front="M180 15 C264 15 313 24 327 68 C340 114 347 222 344 277 C341 344 329 420 329 503 L327 636 Q326 696 293 717 C263 737 221 744 180 744 C139 744 97 737 67 717 Q34 696 33 636 L31 503 C31 420 19 344 16 277 C13 222 20 114 33 68 C47 24 96 15 180 15Z";
  const rim="M180 79 Q278 79 311 106 C333 126 335 190 334 269 L332 319 C331 343 302 349 271 363 Q180 407 89 363 C58 349 29 343 28 319 L26 269 C25 190 27 126 49 106 Q82 79 180 79Z";
  const face="M180 84 Q275 84 306 111 C325 129 326 207 325 264 L323 314 Q323 331 303 338 C263 350 220 372 180 372 C140 372 97 350 57 338 Q37 331 37 314 L35 264 C34 207 35 129 54 111 Q85 84 180 84Z";
  let html=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 760">
  <defs>
    ${gradient("edge","10121e 444963/.012 878fa7/.026 31374e/.046 14172a/.09 303647/.5 191b32/.94 59627c/.977 181b30/.995 080914",true)}
    ${gradient("blue","1c2138 4a5474/.03 69728d/.062 424a6a/.115 363e5b/.32 303754/.62 29314e/.88 48506d/.95 34394f/.979 111423",true)}
    ${gradient("brow","8a95ac 67718e/.016 454e70/.052 333b58/.15 2b3251/.42 424b69/.56 2d3554/.74 242b45/.92 181d34/.982 464c64")}
    ${gradient("trim","5d6577 939bab/.018 d8dce2/.06 aeb5c0/.24 b5bfca/.58 858e9f/.79 e5e9ec/.93 747e8f/.988 41485b",true)}
    ${gradient("panel","161b2f 26304b/.08 252d47/.28 1e243b/.68 2c3451/.94 434c65")}
    ${gradient("bevel","080b12 0e1120/.46 414b5e/.93 717986")}
    ${gradient("socket","0a0c1e 171a2c/.76 707998")}
    ${gradient("pearl","fffffa e6e7ea/.12 d6d8dd/.35 bec3cc/.68 adb2bf/.84 878d9c/.95 636779")}
    ${gradient("side","686c7e cdd0da/.07 eceef2/.22 d1d3da/.53 b7b9c3/.92 757887",true)}
    ${gradient("glint","ffffff eaf3ff/.029 8495b5/.12 475572/.65 20253e/.94 121523")}
    <radialGradient id="shine" cx=".35" cy="0" r=".96"><stop stop-color="#ffffff" stop-opacity=".58"/><stop offset="1" stop-color="#e1eaff" stop-opacity="0"/></radialGradient>
    <filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" stitchTiles="stitch"/></filter>
    <clipPath id="cut"><path d="${front}"/></clipPath>
  </defs>
  <rect x="147" y="1" rx="8" width="66" height="21" fill="url(#socket)" stroke="#141424" stroke-width="2"/>
  <path d="${body}" stroke="#111222" stroke-width="2.4" fill="url(#edge)"/>
  <path d="${body}" fill="url(#blue)" transform="translate(180 380) scale(.978 .99) translate(-180 -380)"/>
  <path d="${front}" fill="url(#brow)" stroke="url(#glint)" stroke-width="1.4"/>
  <path d="${front}" fill="url(#blue)" opacity=".42"/>
  <path d="M37 59 Q53 11 180 13 Q298 12 321 57 Q295 17 180 18 Q61 18 37 59" fill="#c3cde1" opacity=".38"/>
  <g clip-path="url(#cut)" opacity=".085"><path d="${front}" filter="url(#grain)"/></g>
  ${[-3,-2,-1,0,1,2,3].map(i=>{
    const len=22-Math.abs(i)*3.3;
    return `<g transform="translate(${180+i*12} ${49+i*i*.26}) rotate(${-i*5})">
    <rect x="-4.2" y="${1-len/2}" width="8.4" height="${len}" rx="4" fill="#7c86a0"/>
    <rect x="-4" y="${-len/2}" width="8" height="${len}" rx="4" fill="#191c30"/>
    <rect x="-2.5" y="${2-len/2}" width="5" height="${len-4}" rx="3" fill="#0b0e1b"/></g>`;
  }).join("")}
  <path d="${rim}" stroke="#101529" stroke-width="6" fill="none"/>
  <path d="${rim}" stroke="#818ba1" stroke-width="1.7" fill="url(#trim)"/>
  <path d="${rim}" stroke="#fff" stroke-width="1.2" fill="none" transform="translate(180 222) scale(.985 .98) translate(-180 -222)" opacity=".66"/>
  <path d="${face}" stroke="#41475b" stroke-width="2" fill="url(#panel)"/>
  <path d="M45 178 Q45 115 79 107 Q170 69 293 109 Q308 114 310 131 Q215 110 45 178" fill="#8893b5" opacity=".065"/>
  <g transform="translate(102 104) scale(1.04 1.06)" fill="#f3f5f8" fill-rule="evenodd">
    <path d="M0 22V0H12L26 16V0H34V22H22L8 6V22Z M44 0H66Q73 0 73 7V15Q73 22 66 22H44Q37 22 37 15V7Q37 0 44 0M48 5Q46 5 46 8V14Q46 17 48 17H62Q64 17 64 14V8Q64 5 62 5Z M76 0H85V22H76Z M85 11L98 0H110L95 11L110 22H98Z M112 0H121V22H112Z M124 22L136 0H147L159 22H149L147 18H135L133 22Z M137 13H145L141 5Z" transform="scale(.947 1)"/>
  </g>
  <rect x="42" y="142" width="276" height="173" rx="16" stroke="#131928" stroke-width="1.6" fill="url(#bevel)"/>
  <rect x="46" y="147" width="268" height="164" rx="12" fill="#11161b"/>
  <path d="M145 354 Q180 365 215 354 Q180 367 145 354" fill="#505672" opacity=".48"/>
  <g font-family="Arial, Helvetica, sans-serif" fill="#161c33" font-weight="600" text-anchor="middle">`;
  function key(code,label,x,y,path,content,angle=0) {
    html+=`<g transform="translate(${x} ${y}) rotate(${angle})" class="key" role="button" tabindex="0" aria-label="${label}" data-key="${code}">
      <path d="${path}" transform="translate(0 1)" stroke="url(#socket)" stroke-width="9" fill="#090c1a"/>
      <path d="${path}" transform="translate(0 2)" stroke="#101322" stroke-width="5"/>
      <g class="cap">
        <path d="${path}" transform="translate(0 2)" fill="#6c7184" stroke="#4a5063" stroke-width="1.5"/>
        <path class="surface" d="${path}" fill="url(#pearl)" stroke="#d7dbe0" stroke-width="1"/>
        <path d="${path}" fill="url(#side)" opacity=".34"/>
        <path d="${path}" transform="translate(0 -2) scale(.96 .89)" fill="url(#shine)"/>
        ${content}
      </g></g>`;
  }
  key("ok","Выбрать",180,418,"M-60 -18 Q-60 -30 -45 -26 Q0 -15 45 -26 Q60 -30 60 -18 Q56 12 31 19 Q0 28 -31 19 Q-56 12 -60 -18Z",
    '<path d="M-32 -6 Q0 2 32 -6" fill="none" stroke="#4a638c" stroke-width="8" stroke-linecap="round"/><path d="M-32 -5 Q0 3 32 -5" fill="none" stroke="#1395e5" stroke-width="6" stroke-linecap="round"/><path d="M-32 -6 Q0 2 32 -6" fill="none" stroke="#6bd6ff" stroke-width="2" stroke-linecap="round"/>');
  key("back","C — назад или стереть",73,393,"M-39 -8 C-40 -28 -15 -25 6 -19 Q44 -10 42 13 Q40 31 6 21 Q-37 10 -39 -8Z",'<text y="9" font-size="27">C</text>',12);
  key("down","Вниз",265,410,"M-19 9 Q-22 -8 3 -21 Q14 -26 16 -14 L19 7 Q20 16 6 20 Q-17 26 -19 9Z",'<path d="M-11 -3H10L1 10Z"/>');
  key("up","Вверх",307,383,"M-19 -8 Q-20 -17 -3 -23 Q22 -32 20 -11 Q18 9 -7 21 Q-14 25 -15 12Z",'<path d="M-11 4H10L0 -9Z"/>');
  const mid="M-43 -6 Q-43 -23 -25 -22 Q0 -20 25 -22 Q43 -23 43 -6 Q44 22 0 23 Q-44 22 -43 -6Z";
  const left="M-41 -8 Q-41 -26 -21 -24 L16 -19 Q42 -15 41 5 Q40 26 15 23 L-14 19 Q-40 15 -41 -8Z";
  const right="M41 -8 Q41 -26 21 -24 L-16 -19 Q-42 -15 -41 5 Q-40 26 -15 23 L14 19 Q40 15 41 -8Z";
  const chars=["","abc","def","ghi","jkl","mno","pqrs","tuv","wxyz","+","","⇧"];
  Array.from("123456789*0#").forEach((num,i)=>{
    const row=Math.floor(i/3),col=i%3-1;
    const label=chars[i];
    let detail=`<text class="legend" x="16" y="7" font-size="${label.length===4?15:18}" letter-spacing="-.6">${label}</text>`;
    if(i===0) detail='<path d="M10 6a5 5 0 1 1 .1 0H22a5 5 0 1 1 .1 0" fill="none" stroke="#161c33" stroke-width="2.5"/>';
    if(i===10)detail='<path d="M6 1V6H26V1" fill="none" stroke="#161c33" stroke-width="2.5"/>';
    key(num,num+" "+label,180+col*(100-row*1.35),490+row*64-Math.abs(col)*(16-row*1.45),[left,mid,right][col+1],
      `<text x="-17" y="${num==="*"?19:10}" font-size="${num==="*"?45:31}" font-weight="500">${num}</text>${detail}`,col*-3);
  });
  $("#shell").innerHTML=html+`</g>
    <ellipse cx="180" cy="726" rx="7" ry="3.6" fill="#515872"/>
    <ellipse cx="180" cy="725" rx="6.5" ry="3.1" fill="#101426"/>
  </svg>`;
}
handset();

// Seven rows per character. Each base-32 digit represents five horizontal dots.
const font={
  A:"ehhhvhh",B:"uhhuhhu",C:"fgggggf",D:"uhhhhhu",E:"vgguggv",F:"vgguggg",
  G:"fggnhhf",H:"hhhvhhh",I:"e44444e",J:"72222ic",K:"hikokih",L:"ggggggv",
  M:"hrllhhh",N:"hhpljhh",O:"ehhhhhe",P:"uhhuggg",Q:"ehhhlid",R:"uhhukih",
  S:"fgge11u",T:"v444444",U:"hhhhhhe",V:"hhhhha4",W:"hhhlllh",X:"hha4ahh",Y:"hha4444",Z:"v1248gv",
  0:"ehjlphe",1:"4c4444e",2:"eh1248v",3:"u11e11u",4:"26aiv22",5:"vggu11u",6:"egguhhe",7:"v124888",8:"ehhehhe",9:"ehhf11e",
  Б:"vgguhhu",Г:"vgggggg",Д:"eaaaavh",Ё:"a0vgugv",Ж:"lllelll",З:"u11e11u",И:"hhjlphh",Й:"a4hjlph",Л:"799999h",П:"vhhhhhh",
  У:"hhhf11u",Ф:"4ellle4",Ц:"iiiiiv1",Ч:"hhhf111",Ш:"llllllv",Щ:"lllllv1",Ъ:"ocf999e",Ы:"hhhpllp",Ь:"ggguhhu",Э:"eh171he",Ю:"iblllbi",Я:"fhhf59h",
  a:"00e1fhf",b:"gguhhhu",c:"00fgggf",d:"11fhhhf",e:"00ehvgf",f:"698u888",g:"00fhf1e",h:"gguhhhh",
  i:"40c444e",j:"207222c",k:"ggikoii",l:"c44444e",m:"00qllll",n:"00uhhhh",o:"00ehhhe",p:"00uhhug",q:"00fhhf1",r:"00mpggg",s:"00fge1u",t:"88u8887",u:"00hhhhf",v:"00hhha4",w:"00hhlla",x:"00ha4ah",y:"00hhf1e",z:"00v248v",
  б:"3cguhhe",в:"00uhuhu",г:"00vgggg",д:"00eaavh",ё:"a0ehvgf",ж:"00llell",з:"00u161u",и:"00hjlph",й:"a4hjlph",к:"00ikoki",л:"007999h",м:"00hrlhh",н:"00hhvhh",п:"00vhhhh",т:"00v4444",ф:"04elle4",ц:"00iiiv1",ч:"00hhf11",ш:"00llllv",щ:"00lllv1",ъ:"00ocf9e",ы:"00hhplp",ь:"00gguhu",э:"00e171e",ю:"00illli",я:"00fhf9h",
  " ":"0000000",".":"0000066",",":"0000064",":":"0440440",";":"0440448","!":"4444404","?":"eh12404","-":"000v000","+":"004v400","=":"00v0v00","/":"11248gg","(":"2488842",")":"8422248","*":"0level0","#":"aavavaa","@":"ehlnnge","_":"000000v","'":"4400000",'"':"aa00000","%":"hp248jh","<":"1248421",">":"g84248g","♥":"0ahhea4"
};
font["×"]="00ha4ah";
for(const [a,b] of Object.entries({А:"A",В:"B",Е:"E",К:"K",М:"M",Н:"H",О:"O",Р:"P",С:"C",Т:"T",Х:"X",а:"a",е:"e",о:"o",р:"p",с:"c",у:"y",х:"x"}))font[a]=font[b];
for(const letter in font) font[letter]=[...font[letter]].map(s=>parseInt(s,32));

function letters(draw,str,x,y,bold=0){
  for(const char of str){
    (font[char]||font["?"]).forEach((bits,row)=>{
      for(let j=0;j<5;j++) if(bits & (16>>j))draw(x+j,y+row,1+bold,1);
    });
    x+=6+bold;
  }
}
function caption(canvas,str,brand=false){
  const offset=brand?32:0;
  canvas.width=offset+str.length*13-2;
  canvas.height=14;
  const c=canvas.getContext("2d");
  c.fillStyle=ink;
  if(brand)for(let i=0;i<4;i++)c.fillRect(i*6,10-i*3,4,4+i*3);
  [...str].forEach((char,i)=>letters((x,y)=>c.fillRect(offset+i*13+x*2,y*2,3,2),char,0,0));
}
caption($("#brand"),"NOKIA 3310",true);
const art={
  snake:[
    "       ######   ","      #gggggg#  ","     #ghhggggg# ","     #ggg#gg#g# ",
    "     #sgg#gg#g# ","     #sggggggg# ","     #sgg#######","     #sgghhh# r ",
    " ##  #sg#### r r","#gh# #sg#       ","#gg# #sg####    ","#gg###gggggg#   ",
    "#sgggggg###gg#  "," #sssss#   #gg# ","  #####     ##  ","                "],
  sms:[
    "                ","                "," ############## ","#wwwwwwwwwwwwww#",
    "#w#wwwwwwwwww#w#","#ww#wwwwwwww#ww#","#www#wwwwww#www#","#wwww#wwww#wwww#",
    "#wwwww####wwwww#","#www##wwww##www#","#ww#wwwwwwww#ww#","#w#wwwwwwwwww#w#",
    "#bbbbbbbbbbbbbb#"," ############## ","                ","                "],
  ring:[
    "           ###  ","        ###rr#  ","     ###rrrrr#  ","    #rrrrrrrr#  ",
    "    #rrr###rr#  ","    #rr#  #rr#  ","    #rr#  #rr#  ","    #rr#  #rr#  ",
    "    #rr# ###r#  ","    #rr##rrrr#  ","  ###rr##rppp#  "," #rrrrr# ####   ",
    "#rrrrrr#        ","#rpppp#         "," #####          ","                "],
  audio:[
    "                ","       #        ","      ##    #   ","     ###     #  ",
    "    ####  #   # "," #######   #  # "," #######   #   #"," #######    #  #",
    " #######    #  #"," #######   #   #"," #######   #  # ","    ####  #   # ",
    "     ###     #  ","      ##    #   ","       #        ","                "],
  mute:[
    "                ","       #        ","      ##        ","     ###        ",
    "    ####        "," #######  #   # "," #######   # #  "," #######    #   ",
    " #######   # #  "," #######  #   # "," #######        ","    ####        ",
    "     ###        ","      ##        ","       #        ","                "]
};
function icon(button,name){
  const canvas=document.createElement("canvas");
  canvas.width=canvas.height=16;
  const c=canvas.getContext("2d");
  const colors={"#":ink,g:"#8aca4e",s:"#419255",h:"#d2f783",r:"#fd7585",p:"#bf4164",w:"#fffdf0",b:"#9cc9e5"};
  art[name].forEach((row,y)=>[...row].forEach((v,x)=>{
    if(v!==" "){c.fillStyle=colors[v];c.fillRect(x,y,1,1)}
  }));
  button.replaceChildren(canvas);
}
const buttons=[...document.querySelectorAll("[data-app]")];
const apps=buttons.map(button=>button.dataset.app);
const titles=buttons.map(button=>button.getAttribute("aria-label"));
buttons.forEach((button,i)=>{
  icon(button,apps[i]);
  const label=document.createElement("canvas");
  label.className="caption";
  caption(label,titles[i]);
  button.append(label);
});
icon($("#sound"),"audio");
caption($("#help").appendChild(document.createElement("canvas")),"?");
$("#help").firstChild.remove();

const lcd=$("#lcd"), ctx=lcd.getContext("2d");
const dots=new Uint8Array(84*48);
function box(x,y,w=1,h=1,v=1){
  for(let j=Math.max(0,y);j<Math.min(48,y+h);j++){
    for(let i=Math.max(0,x);i<Math.min(84,x+w);i++) dots[j*84+i]=v;
  }
}
function line(...points) {
  let [x,y]=points;
  for(let i=2;i<points.length;i+=2){
    const dx=points[i]-x,dy=points[i+1]-y,len=Math.max(1,Math.abs(dx),Math.abs(dy));
    for(let k=0;k<=len;k++)box(Math.round(x+k*dx/len),Math.round(y+k*dy/len));
    x+=dx;y+=dy;
  }
}
function print(str,x,y,bold=0){letters((a,b,w,h)=>box(a,b,w,h),String(str),x,y,bold)}
function center(str,y,bold=0){print(str,Math.round((85-str.length*(6+bold))/2),y,bold)}
function sprite(id,x,y){
  art[id].forEach((row,j)=>[...row].forEach((ch,i)=>{
    if(!" whg".includes(ch))box(x+i,y+j);
  }));
}
function hands(){
  // Outlines of the two reaching hands
  line(10,6,19,10,26,10,33,12,39,13,44,16,44,17,42,18,37,16,30,16);
  line(10,14,16,17,20,22,25,26,32,28,34,27,34,26,28,23,26,21);
  line(22,16,27,18,32,19,38,22,38,23,36,24,31,22,28,22);
  line(34,26,36,25,35,24);
  line(31,16,34,17,40,19,40,20,38,21);
  line(20,12,29,12,33,13);
  line(11,13,16,16,20,20);
  line(21,22,26,25,30,26);
  line(74,21,66,23,61,23,54,20,49,20,46,19,43,20,44,21,50,23);
  line(74,30,66,29,60,31,54,32,48,31,44,28,44,27,46,27);
  line(54,24,46,24,42,22,41,23,42,25,48,28);
  line(43,26,43,27,49,30,54,30);
  line(58,26,54,27,49,27);
  line(62,29,67,27,74,28);
}
function home(){
  const time=new Date().toTimeString().slice(0,5);
  print(time,54,0);
  for(let j=0;j<4;j++){
    box(0,10+j*6,7-j,5);
    box(77+j,10+j*6,7-j,5);
  }
  line(0,36,3,40,6,36);
  box(3,36,1,11);
  box(78,37,6,10);box(80,35,2,2);box(79,38,4,8,0);
  hands();
  center("Меню",40,1);
  return time+" — Меню";
}

let page="home", selection=0, action=0, sound=true;
const typing=$("#typing");
const help=$("#instructions");
const keyElements=[...document.querySelectorAll(".key")];
function getSaved(name,fallback){
  try{return localStorage.getItem("3310."+name)??fallback}catch{return fallback}
}
function save(name,value){
  try{localStorage.setItem("3310."+name,value)}catch{}
}

// A square-wave buzzer with a short attack and release.
let audio, master, volume=4, playing=false, currentNote=0, nextNote=0, noteStart=0;
function wake(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  if(!audio) {
    audio=new Audio();
    master=audio.createGain();
    master.gain.value=sound ? .1 : 0;
    master.connect(audio.destination);
  }
  if(audio.state==="suspended")audio.resume();
}
function tone(hz,seconds=.045,gain=.36){
  if(!audio||!sound)return;
  const osc=audio.createOscillator(), envelope=audio.createGain(), now=audio.currentTime;
  osc.frequency.value=hz;
  osc.type="square";
  envelope.gain.setValueAtTime(0,now);
  envelope.gain.linearRampToValueAtTime(gain,now+.004);
  envelope.gain.setValueAtTime(gain,now+seconds*.74);
  envelope.gain.linearRampToValueAtTime(0,now+seconds);
  osc.connect(envelope).connect(master);
  osc.start(now);osc.stop(now+seconds+.01);
  return osc;
}
const tune=[[88,1],[86,1],[78,2],[80,2],[85,1],[83,1],[74,2],[76,2],[83,1],[81,1],[73,2],[76,2],[81,4],[0,2]];
let voice;
function silence(){
  if(voice){voice.stop();voice=null}
}
function toggleMusic(){
  playing=!playing;
  silence();
  if(playing)nextNote=0;
}
function musicTick(now){
  if(now>=nextNote){
    if(nextNote)currentNote=(currentNote+1)%tune.length;
    const [pitch,length]=tune[currentNote];
    noteStart=now;
    nextNote=now+length*142;
    if(pitch)voice=tone(440*2**((pitch-69)/12),length*.13,volume*.145);
  }
}
function visualizer(){
  center("Nokia Tune",0,1);
  const [pitch]=tune[currentNote],t=performance.now()-noteStart;
  for(let i=0;i<16;i++){
    const distance=Math.abs(i-(pitch-72)*.89);
    const amplitude=playing&&pitch ? (1+Math.cos(i*1.72+t*.022))*2+12/(1+distance*.38) : 0;
    const height=playing?1+Math.round(amplitude*Math.exp(-t/390)*volume*.23):1+Math.round(3+2*Math.cos(i*.9)+1.4*Math.sin(i*1.7));
    for(let j=0;j<Math.min(10,height);j++)box(2+i*5,28-j*2,4,1);
  }
  box(1,32,82,1);
  box(1+Math.floor(78*currentNote/(tune.length-1)),31,4,3);
  center(playing?"Пауза":"Играть",40,1);
  for(let i=0;i<5;i++)if(i<volume)box(69+i*3,45-i,2,2+i);
  if(!sound)print("×",1,40);
  return "Nokia Tune, "+(playing?"пауза":"играть")+", громкость "+volume;
}

// Snake occupies a 27 × 12 grid below the score.
const directions={2:[0,-1],4:[-1,0],6:[1,0],8:[0,1]};
let snake, direction, turns, food, statusGame, stepAt, score, best=Number(getSaved("best",0));
function resetGame(){
  snake=[[12,6],[11,6],[10,6],[9,6],[8,6],[8,7],[7,7],[6,7],[5,7]];
  direction=directions[6];turns=[];food=[19,6];statusGame="ready";score=0;
}
function playPause(){
  if(statusGame==="over" || statusGame==="win")resetGame();
  statusGame=statusGame==="run"?"paused":"run";
  stepAt=performance.now()+245;
}
function steer(key){
  const turn=directions[key], [dx,dy]=turns.at(-1)||direction;
  if(statusGame==="ready")playPause();
  if(statusGame==="run"&&turns.length<2&&turn[0]*dx+turn[1]*dy===0)turns.push(turn);
}
function tick(now){
  stepAt=now+Math.max(82,212-score*4);
  direction=turns.shift()||direction;
  const x=snake[0][0]+direction[0],y=snake[0][1]+direction[1];
  const eat=x===food[0]&&y===food[1];
  if(x<0||x>=27||y<0||y>=12||snake.some(([a,b],i)=>i<snake.length-(eat?0:1)&&a===x&&b===y)){
    statusGame="over";tone(155,.31,.55);return;
  }
  snake.unshift([x,y]);
  if(!eat){snake.pop();return}
  score++;
  tone(1220,.085);
  if(score>best){best=score;save("best",best)}
  const free=[];
  for(let j=0;j<12;j++)for(let i=0;i<27;i++)
    if(!snake.some(([a,b])=>a===i&&b===j))free.push([i,j]);
  if(!free.length){statusGame="win";return}
  food=free[Math.floor(Math.random()*free.length)];
}
function game(){
  print(String(score).padStart(3,"0"),0,0,1);
  print("Рек."+String(best).padStart(3,"0"),43,0);
  box(0,9,84,39);box(1,10,82,37,0);
  snake.forEach(([x,y],i)=>{
    box(2+x*3,11+y*3,3,3);
    if(i===0)box(3+x*3,12+y*3,1,1,0);
  });
  const [x,y]=food;
  box(3+x*3,11+y*3,1,3);box(2+x*3,12+y*3,3,1);
  const label={ready:"Старт",paused:"Пауза",over:"Конец игры",win:"Победа!"}[statusGame];
  if(label){
    if(statusGame==="ready"){
      box(14,12,56,9,0);
      center("Змейка",13,1);
      center("Старт",38);
    }else{
      box(3,14,78,29);box(4,15,76,27,0);
      center(label,18,1);center(statusGame==="paused"?"Продолжить":"Ещё раз",31);
    }
  }
  return "Змейка, счёт "+score+" "+(label||"");
}

const modes=["АБВ","абв","ABC","abc","123"];
const alphabets=[
  [" ",".,?!1","АБВГ2","ДЕЁЖЗ3","ИЙКЛ4","МНОП5","РСТУ6","ФХЦЧ7","ШЩЪЫ8","ЬЭЮЯ9"],
  [" ",".,?!1","ABC2","DEF3","GHI4","JKL5","MNO6","PQRS7","TUV8","WXYZ9"]
];
let draft=getSaved("draft","").slice(0,160), mode=draft?1:0, pending=null;
let cursor=draft.length;
const actions=["Отправить","Очистить","Выйти","Назад"];
function commit(){
  if(pending&&mode===0&&pending.key!=="*")mode=1;
  pending=null;
}
function writeDraft(str,pos=str.length){
  draft=str.slice(0,160);
  cursor=Math.min(pos,draft.length);
  if(typing.value!==draft)typing.value=draft;
  typing.setSelectionRange(cursor,cursor);
  save("draft",draft);
}
function insert(char){
  if(draft.length===160)return;
  writeDraft(draft.slice(0,cursor)+char+draft.slice(cursor),cursor+char.length);
}
function multiTap(key){
  if(key==="#"){pending=null;mode=(mode+1)%modes.length;updateLegends();return}
  const now=performance.now();
  if(pending&&(pending.key!==key||pending.until<=now))commit();
  if(key==="0"||mode===4&&key!=="*"){
    insert(mode===4?key:" ");return;
  }
  if(!pending){
    if(draft.length===160)return;
    const chars=key==="*" ? ".,?!-:;()@+*/#♥" : alphabets[Math.floor(mode/2)][key];
    pending={key,index:0,chars:mode%2?chars.toLowerCase():chars};
    insert(pending.chars[0]);
  }else{
    pending.index=(pending.index+1)%pending.chars.length;
    writeDraft(draft.slice(0,cursor-1)+pending.chars[pending.index]+draft.slice(cursor),cursor);
  }
  pending.until=now+850;
}
function editor(){
  print(modes[mode],0,0);print("SMS",31,0,1);
  const count=String(160-draft.length);
  print(count,84-6*count.length,0);
  box(0,8,84,1);
  const firstLine=Math.max(0,Math.floor((pending?cursor-1:cursor)/14)-2);
  for(let i=0;i<3;i++){
    const start=(firstLine+i)*14;
    print(draft.slice(start,start+14),0,11+i*9);
  }
  const pos=pending?cursor-1:cursor;
  if(pending||Math.floor(performance.now()/520)%2===0)
    box(pos%14*6,18+(Math.floor(pos/14)-firstLine)*9,5,1);
  center("Опции",41,1);
  return "SMS "+draft+" — Опции";
}
function menu(list,index,title){
  print(title,0,0,1);print((index+1)+"/"+list.length,66,0);
  box(0,9,84,1);
  if(page==="menu"){
    sprite(apps[index],4,15);
    print(list[index],23,20,1);
  }else center(list[index],20,1);
  line(77,18,80,15,83,18);line(77,26,80,29,83,26);
  center("Выбрать",40,1);
  return title+" — "+list[index];
}
function render(){
  dots.fill(0);
  let title;
  switch(page){
    case "home":title=home();break;
    case "menu":title=menu(titles,selection,"Меню");break;
    case "snake":title=game();break;
    case "sms":title=editor();break;
    case "actions":title=menu(actions,action,"Опции");break;
    case "sent":
      sprite("sms",34,3);center("Отправлено",23,1);center("OK",40);
      title="Отправлено (имитация)";break;
    case "ring":title=visualizer();break;
  }
  lcd.setAttribute("aria-label",title);
  ctx.clearRect(0,0,504,288);
  for(let i=0;i<dots.length;i++){
    ctx.fillStyle=dots[i]?"#1b2b11":"rgba(38,60,8,.047)";
    ctx.fillRect(i%84*6,Math.floor(i/84)*6,5.75,5.75);
  }
}

function updateLegends(){
  const ru=page==="sms"&&mode<2;
  for(let n=2;n<=9;n++){
    const label=$('[data-key="'+n+'"] .legend');
    const chars=alphabets[ru?0:1][n].slice(0,-1).toLowerCase();
    label.textContent=chars;
    label.setAttribute("font-size",chars.length===5?13:chars.length===4?15:18);
  }
}
function openPage(target){
  if(page==="ring"){silence();playing=false}
  if(page==="sms")commit();
  page=target;
  typing.hidden=page!=="sms";
  updateLegends();
  const i=apps.indexOf(page);
  if(i>=0)selection=i;
  buttons.forEach((b,j)=>{
    const active=j===i||j===1&&["actions","sent"].includes(page);
    b.classList.toggle("selected",active);
    b.setAttribute("aria-pressed",active);
  });
  if(page==="snake")resetGame();
  if(page==="ring"){currentNote=0;toggleMusic();musicTick(performance.now())}
  if(page==="sms")writeDraft(draft,cursor);
  if(page==="actions")action=0;
  render();
}
function chooseAction(){
  if(action===0){
    if(!draft.trim()){openPage("sms");return}
    writeDraft("");mode=0;
    openPage("sent");tone(1100,.11);
  }else if(action===1){
    writeDraft("");mode=0;openPage("sms");
  }else openPage(action===2?"home":"sms");
}
function navigate(key){
  const step=["down","right","8","6"].includes(key)?1:["up","left","2","4"].includes(key)?-1:0;
  const ok=key==="ok"||key==="5"&&page!=="sms";
  if(key==="esc" || key==="back"&&page!=="sms"){
    openPage(page==="actions"?"sms":"home");
    return;
  }
  switch(page){
    case "home":
      if(/^[123]$/.test(key))openPage(apps[Number(key)-1]);
      else if(ok||step){selection=step<0?2:0;openPage("menu")}
      break;
    case "menu":
      if(ok) openPage(apps[selection]);
      else if(/^[123]$/.test(key))openPage(apps[Number(key)-1]);
      else selection=(selection+step+3)%3;
      break;
    case "snake":
      if(ok)playPause();
      else if(directions[key])steer(key);
      break;
    case "sms":
      if(ok)openPage("actions");
      else if(key==="back"){
        pending=null;
        if(!draft)openPage("home");
        else if(cursor)writeDraft(draft.slice(0,cursor-1)+draft.slice(cursor),cursor-1);
        if(!draft){mode=0;updateLegends()}
      }else if(/^[0-9*#]$/.test(key))multiTap(key);
      else if(step){
        commit();
        writeDraft(draft,Math.max(0,cursor+step));
      }
      break;
    case "actions":
      if(ok)chooseAction();
      else action=(action+step+actions.length)%actions.length;
      break;
    case "sent":openPage("home");break;
    case "ring":
      if(ok)toggleMusic();
      else if(step){
        const increase=["up","right","2","6"].includes(key);
        volume=Math.max(1,Math.min(5,volume+(increase?1:-1)));
      }
      break;
  }
}
function press(key){
  wake();
  if(page!=="ring" && page!=="snake")tone(550+(parseInt(key,10)||0)*48);
  if(page==="snake")key=({left:"4",right:"6",up:"2",down:"8"})[key]||key;
  const el=keyElements.find(k=>k.dataset.key===key);
  if(el){
    el.classList.add("held");
    setTimeout(()=>el.classList.remove("held"),105);
  }
  navigate(key);
  render();
}
keyElements.forEach(k=>k.addEventListener("click",()=>{
  k.blur();press(k.dataset.key);
}));
buttons.forEach(b=>b.addEventListener("click",()=>{
  b.blur();wake();
  if(page===b.dataset.app)press("ok");
  else openPage(b.dataset.app);
}));
$("#sound").addEventListener("click",e=>{
  e.currentTarget.blur();
  wake();sound=!sound;
  if(master)master.gain.value=sound ? .1 : 0;
  icon(e.currentTarget,sound?"audio":"mute");
  e.currentTarget.title=sound?"Выключить звук":"Включить звук";
  e.currentTarget.setAttribute("aria-pressed",sound);
  if(sound&&page!=="ring")tone(800);
  render();
});
function pauseApp(){
  if(page==="snake"&&statusGame==="run")playPause();
  if(playing)toggleMusic();
  render();
}
$("#help").addEventListener("click",e=>{
  e.currentTarget.blur();
  pauseApp();help.showModal();
});
$("#close").addEventListener("click",()=>help.close());
help.addEventListener("click",e=>{
  if(e.target!==help)return;
  const area=help.getBoundingClientRect();
  if(e.clientX<area.left||e.clientX>area.right||e.clientY<area.top||e.clientY>area.bottom)help.close();
});
document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseApp()});

typing.addEventListener("input",()=>{
  commit();
  writeDraft(typing.value.replace(/[\r\n]/g," "),typing.selectionStart);
  render();
});
typing.addEventListener("focus",()=>{commit();typing.setSelectionRange(cursor,cursor)});
typing.addEventListener("click",()=>typing.setSelectionRange(cursor,cursor));
typing.addEventListener("blur",()=>{if(page==="sms")cursor=typing.selectionStart});
document.addEventListener("keydown",e=>{
  if(help.open||e.altKey||e.ctrlKey||e.metaKey||e.isComposing)return;
  const activation=e.key==="Enter"||e.key===" ";
  if(activation&&e.target.closest("button,.key")){
    if(e.target.closest(".key")){
      e.preventDefault();e.target.closest(".key").click();
    }
    return;
  }
  if(page==="sms"&&e.target===typing&&!["Enter","Escape","ArrowLeft","ArrowRight"].includes(e.key))return;
  if(page==="sms"&&e.key.length===1&&!/^[0-9*#]$/.test(e.key)){
    e.preventDefault();commit();insert(e.key);render();return;
  }
  let key=({ArrowUp:"up",ArrowDown:"down",ArrowRight:"right",ArrowLeft:"left",Enter:"ok",Escape:"esc",Backspace:"back"," ":"ok"})[e.key];
  if(!key&&/^[0-9#*]$/.test(e.key))key=e.key;
  if(!key&&page==="snake")key=({w:"2",a:"4",s:"8",d:"6"})[e.key.toLowerCase()];
  if(key){
    e.preventDefault();
    if(!e.repeat||key!=="ok")press(key);
  }
});
let start;
$(".glass").addEventListener("pointerdown",e=>{
  if(page==="sms")return;
  start=[e.clientX,e.clientY];
  e.currentTarget.setPointerCapture(e.pointerId);
});
$(".glass").addEventListener("pointerup",e=>{
  if(page==="sms"||!start)return;
  const dx=e.clientX-start[0],dy=e.clientY-start[1];
  start=null;
  if(Math.max(Math.abs(dx),Math.abs(dy))<10)press("ok");
  else if(Math.abs(dx)>Math.abs(dy))press(dx<0?"left":"right");
  else press(dy<0?"up":"down");
});

let lastPaint=0;
function frame(now){
  if(page==="snake"&&statusGame==="run"&&now>=stepAt){
    tick(now);render();
  }else if(page==="ring"&&playing&&now-lastPaint>32){
    musicTick(now);lastPaint=now;render();
  }else if(page==="sms"&&now-lastPaint>100){
    if(pending&&pending.until<=now)commit();
    lastPaint=now;render();
  }else if(page==="home"&&now-lastPaint>1000){
    lastPaint=now;render();
  }
  requestAnimationFrame(frame);
}
openPage("home");
requestAnimationFrame(frame);
