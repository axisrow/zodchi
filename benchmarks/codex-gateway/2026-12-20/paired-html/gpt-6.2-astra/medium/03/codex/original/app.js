const screen=document.querySelector('#screen'), action=document.querySelector('#action');
const names=['Змейка','Сообщения','Рингтон'], icons=['▧','✉','♫'];
let page='menu', choice=0, timer, snake, food, dir, next, score, running=false, ended=false, draft='', last='', tap=0, at=0, audio, oscillator, beat=0;
const letters=['','.,?!','абвг','деёжз','ийкл','мноп','рсту','фхцч','шщъы','ьэюя'];
const pad=document.querySelector('.pad');
[...'123456789*0#'].forEach((key,i)=>{const b=document.createElement('button');b.dataset.k=key;b.innerHTML=key+'<sup>'+['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','␣','⇧'][i]+'</sup>';pad.append(b)});
function clock(){document.querySelector('time').textContent=new Date().toLocaleTimeString('ru',{hour:'2-digit',minute:'2-digit'})}clock();setInterval(clock,10000);
function stop(){clearInterval(timer);running=false;if(oscillator){try{oscillator.stop()}catch{}oscillator=null}}
function menu(){stop();page='menu';screen.replaceChildren();names.forEach((name,i)=>{let b=document.createElement('button');b.className=i===choice?'sel':'';b.textContent=icons[i]+' '+name;b.onclick=()=>{choice=i;openPage()};screen.append(b)});action.textContent='Выбрать'}
function openPage(){page=['snake','sms','ring'][choice];if(page==='sms'){screen.innerHTML='<textarea maxlength="160" aria-label="Текст SMS" placeholder="Текст SMS…"></textarea><div class="line"></div>';let field=screen.firstChild;field.value=draft;field.oninput=()=>{draft=field.value;counter()};counter();field.focus();action.textContent='Сохранить';last='';return}
screen.innerHTML='<div class="line"></div><canvas width="84" height="32"></canvas>';if(page==='snake'){snake=[[8,8],[7,8],[6,8]];dir=next=[1,0];score=0;ended=false;placeFood();drawSnake()}else{beat=0;drawRing()}}
function counter(){screen.lastChild.textContent=draft.length+'/160'}
function placeFood(){do{food=[Math.floor(Math.random()*42),Math.floor(Math.random()*16)]}while(snake.some(p=>p[0]===food[0]&&p[1]===food[1]))}
function ctx(){let c=screen.querySelector('canvas').getContext('2d');c.clearRect(0,0,84,32);c.fillStyle='#32452a';return c}
function drawSnake(){let c=ctx();snake.forEach(([x,y])=>c.fillRect(x*2,y*2,2,2));c.fillRect(food[0]*2,food[1]*2,2,2);screen.firstChild.textContent=(ended?'Игра окончена':'Змейка')+' · '+score;action.textContent=ended?'Ещё раз':running?'Пауза':'Играть'}
function step(){dir=next;let p=[snake[0][0]+dir[0],snake[0][1]+dir[1]],eat=p+''===food+'';if(p[0]<0||p[0]>=42||p[1]<0||p[1]>=16||snake.slice(0,eat?undefined:-1).some(q=>q+''===p+'')){stop();ended=true}else{snake.unshift(p);if(eat){score++;if(snake.length===672){stop();ended=true}else placeFood()}else snake.pop()}drawSnake()}
const tune=[[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
function drawRing(){let c=ctx();for(let x=0;x<20;x++){let h=running?3+Math.abs(Math.sin(x*.71+beat*.85)*Math.cos(x*.17-beat*.41))*28:2;for(let y=0;y<h;y+=3)c.fillRect(2+x*4,30-y,3,2)}screen.firstChild.textContent='♫ Nokia Tune';action.textContent=running?'Стоп':'Воспроизвести'}
function note(){if(page!=='ring'||!running)return;let [m,d]=tune[beat%tune.length];oscillator=audio.createOscillator();let gain=audio.createGain();oscillator.type='square';oscillator.frequency.value=440*2**((m-69)/12);gain.gain.setValueAtTime(.034,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+d*.135);oscillator.connect(gain);gain.connect(audio.destination);oscillator.start();oscillator.stop(audio.currentTime+d*.14);drawRing();beat++;timer=setTimeout(()=>{if(beat===tune.length){stop();drawRing()}else note()},d*155)}
function press(k){if(k==='back'){menu();return}if(page==='menu'){if(['down','8','up','2'].includes(k)){choice=(choice+(['down','8'].includes(k)?1:2))%3;menu()}else if(k==='ok'||k==='5')openPage();return}
if(page==='snake'){if(k==='ok'||k==='5'){if(ended)openPage();if(running)stop();else{running=true;timer=setInterval(step,165)}drawSnake()}let v=({up:[0,-1],'2':[0,-1],down:[0,1],'8':[0,1],left:[-1,0],'4':[-1,0],right:[1,0],'6':[1,0]})[k];if(v&&(v[0]!==-dir[0]||v[1]!==-dir[1]))next=v}
if(page==='ring'&&k==='ok'){if(running){stop();drawRing()}else{audio??=new AudioContext();audio.resume();running=true;beat=0;note()}}
if(page==='sms'){if(k==='ok'){try{localStorage.setItem('nokia-draft',draft)}catch{}menu();return}let chars=letters[k]||(k==='0'?' ':k);if(k.length!==1)return;let cycle=last===k&&Date.now()-at<850;if(cycle){tap++;draft=draft.slice(0,-1)}else tap=0;draft=(draft+chars[tap%chars.length]).slice(0,160);last=k;at=Date.now();screen.firstChild.value=draft;counter()}}
try{draft=localStorage.getItem('nokia-draft')||''}catch{}
document.querySelector('.phone').addEventListener('click',e=>{let b=e.target.closest('[data-k]');if(b)press(b.dataset.k)});
action.onclick=()=>press('ok');action.style.cursor='pointer';
document.addEventListener('keydown',e=>{if(e.target.tagName==='TEXTAREA'&&!['Escape','Enter'].includes(e.key))return;let k=({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Escape:'back',Enter:'ok'})[e.key]||(/^[0-9*#]$/.test(e.key)?e.key:null);if(k){e.preventDefault();press(k)}});
menu();
