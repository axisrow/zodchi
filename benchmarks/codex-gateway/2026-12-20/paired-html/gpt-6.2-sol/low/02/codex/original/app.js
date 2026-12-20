const panel = document.querySelector('#panel');
const canvas = document.querySelector('#screen');
const ctx = canvas.getContext('2d');
const lcdAction = document.querySelector('#lcd-action');
const keys = ['1','2','3','4','5','6','7','8','9','*','0','#'];
const letters = ['.,!?', 'АБВГ', 'ДЕЁЖЗ', 'ИЙКЛ', 'МНОП', 'РСТУ', 'ФХЦЧ', 'ШЩЪЫ', 'ЬЭЮЯ', '', ' ', ''];
const keypad = document.querySelector('#keypad');
keypad.innerHTML = keys.map((key, index) =>
  `<button data-key="${key}">${key}<small>${letters[index].trim()}</small></button>`
).join('');

let mode = 'snake';
let score = 0;
let best = 0;
try { best = Number(localStorage.getItem('3310-best')) || 0; } catch {}
let snake, food, direction, nextDirection, timer, gameStatus;
const columns = 22;
const rows = 10;
const moves = { '2':[0,-1], '4':[-1,0], '6':[1,0], '8':[0,1] };

let draft = '';
let lastTap = null;
let audioContext;
let oscillator;
let toneTimer;
let toneIndex = -1;
const melody = [[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
const barHeights = [19,28,41,33,49,66,50,73,92,58,43,64,78,94,58,40,52,33,26,17];

function resetSnake() {
  clearInterval(timer);
  timer = null;
  snake = [[7,5],[6,5],[5,5],[4,5]];
  direction = moves['6'];
  nextDirection = direction;
  food = [14,5];
  gameStatus = 'ready';
  score = 0;
}

function draw() {
  ctx.clearRect(0,0,144,72);
  ctx.fillStyle = '#283b24';
  ctx.font = 'bold 10px monospace';
  if (mode === 'snake') {
    ctx.strokeStyle = '#61734b';
    ctx.strokeRect(5.5,5.5,133,61);
    snake.forEach(([x,y]) => ctx.fillRect(6+x*6,6+y*6,5,5));
    if (food) {
      ctx.fillRect(7+food[0]*6,7+food[1]*6,3,3);
      ctx.fillRect(8+food[0]*6,6+food[1]*6,1,5);
    }
    if (gameStatus === 'over' || gameStatus === 'won') {
      ctx.fillStyle = '#a9bc77';
      ctx.fillRect(27,25,90,20);
      ctx.fillStyle = '#283b24';
      ctx.fillText(gameStatus === 'won' ? 'Победа!' : 'Игра окончена', 32,39);
    }
  } else if (mode === 'sms') {
    const lines = (draft || 'Новое SMS').split('\n').flatMap(line => line.match(/.{1,21}/gu) || ['']);
    lines.slice(-5).forEach((line,index) => ctx.fillText(line,5,13+index*13));
  } else {
    ctx.fillText('NOKIA TUNE', 5, 14);
    barHeights.forEach((value,index) => {
      const height = Math.round(value * (toneIndex < 0 ? .29 : .25 + .22 * (1 + Math.cos(index - toneIndex * 1.6))));
      ctx.fillRect(6+index*7,65-height,4,height);
    });
  }
}

function renderPanel() {
  document.querySelector('#lcd-label').textContent = {snake:'ЗМЕЙКА',sms:'SMS',tone:'РИНГТОН'}[mode];
  if (mode === 'snake') {
    panel.innerHTML = `<h2>Змейка</h2><p>Собирайте точки и избегайте стен и хвоста. Управление стрелками или 2, 4, 6, 8.</p>
      <div class="stats"><div><span>СЧЁТ</span><b id="score">${score}</b></div><div><span>РЕКОРД</span><b id="best">${best}</b></div></div>
      <button class="primary" data-key="ok"></button>`;
  } else if (mode === 'sms') {
    panel.innerHTML = `<h2>Новое SMS</h2><p>Печатайте здесь или нажимайте цифру несколько раз, чтобы выбрать букву.</p>
      <textarea maxlength="160" aria-label="Текст SMS" placeholder="Текст сообщения"></textarea><div class="counter"></div>
      <button class="primary" data-key="ok">Сохранить SMS</button><div class="notice" role="status"></div>`;
    panel.querySelector('textarea').value = draft;
    updateDraft();
  } else {
    panel.innerHTML = `<h2>Nokia Tune</h2><p>Классический рингтон на мотив «Gran Vals» Франсиско Тарреги.</p>
      <div class="bars" aria-hidden="true">${barHeights.map(height => `<i style="--height:${height}%"></i>`).join('')}</div>
      <button class="primary" data-key="ok"></button><div class="notice" role="status"></div>`;
  }
  refresh();
}

function refresh() {
  const button = panel.querySelector('.primary');
  if (mode === 'snake') {
    panel.querySelector('#score').textContent = score;
    panel.querySelector('#best').textContent = best;
    button.textContent = timer ? 'Пауза' : ({ready:'Начать игру', paused:'Продолжить', over:'Играть снова', won:'Играть снова'})[gameStatus];
    lcdAction.textContent = timer ? 'ПАУЗА' : 'СТАРТ';
  } else if (mode === 'sms') {
    lcdAction.textContent = 'СОХР.';
  } else {
    button.textContent = toneIndex < 0 ? 'Воспроизвести' : 'Остановить';
    lcdAction.textContent = toneIndex < 0 ? 'ИГРАТЬ' : 'СТОП';
    panel.querySelectorAll('.bars i').forEach((bar,index) => {
      bar.classList.toggle('live', toneIndex >= 0 && Math.cos(index - toneIndex * 1.6) > -.18);
    });
  }
  draw();
}

function step() {
  direction = nextDirection;
  const [x,y] = snake[0];
  const head = [x+direction[0],y+direction[1]];
  const matches = ([a,b]) => a === head[0] && b === head[1];
  const eating = matches(food);
  if (head[0] < 0 || head[0] >= columns || head[1] < 0 || head[1] >= rows ||
      snake.slice(0,eating ? snake.length : -1).some(matches)) {
    stopSnake('over');
    return;
  }
  snake.unshift(head);
  if (eating) {
    score++;
    if (score > best) {
      best = score;
      try { localStorage.setItem('3310-best', best); } catch {}
    }
    const empty = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        if (!snake.some(([a,b]) => a === x && b === y)) empty.push([x,y]);
      }
    }
    food = empty[Math.floor(Math.random()*empty.length)];
    if (!food) {
      stopSnake('won');
      return;
    }
  } else snake.pop();
  refresh();
}

function stopSnake(status) {
  clearInterval(timer);
  timer = null;
  gameStatus = status;
  refresh();
}

function updateDraft() {
  panel.querySelector('.counter').textContent = `${draft.length} / 160`;
  panel.querySelector('.notice').textContent = '';
  draw();
}

function editDraft(key) {
  const field = panel.querySelector('textarea');
  let start = field.selectionStart;
  const end = field.selectionEnd;
  const options = letters[keys.indexOf(key)];
  if (key === 'clear') {
    if (start === end && start > 0) start -= [...draft.slice(0,start)].at(-1).length;
    field.setRangeText('', start, end, 'end');
    lastTap = null;
  } else if (options) {
    const now = performance.now();
    const cycling = lastTap?.key === key && lastTap.end === start && start === end && now - lastTap.time < 850;
    const index = cycling ? (lastTap.index + 1) % options.length : 0;
    if (cycling) start--;
    if (draft.length - (end-start) >= 160) return;
    field.setRangeText(options[index],start,end,'end');
    lastTap = {key,index,end:start+1,time:now};
  }
  draft = field.value;
  updateDraft();
}

function stopTone() {
  clearTimeout(toneTimer);
  if (oscillator) {
    oscillator.stop();
    oscillator = null;
  }
  toneIndex = -1;
}

function playNote(index) {
  if (oscillator) {
    oscillator.stop();
    oscillator = null;
  }
  if (index >= melody.length) {
    stopTone();
    refresh();
    return;
  }
  const [pitch, beats] = melody[index];
  const duration = beats * .115;
  const now = audioContext.currentTime;
  const gain = audioContext.createGain();
  oscillator = audioContext.createOscillator();
  oscillator.type = 'triangle';
  oscillator.frequency.value = 440 * 2 ** ((pitch-69)/12);
  gain.gain.setValueAtTime(0,now);
  gain.gain.linearRampToValueAtTime(.17,now+.008);
  gain.gain.linearRampToValueAtTime(0,now+duration-.018);
  oscillator.connect(gain).connect(audioContext.destination);
  oscillator.start();
  toneIndex = index;
  refresh();
  toneTimer = setTimeout(() => playNote(index+1),duration*1000);
}

function press(key) {
  if (mode === 'snake') {
    if (key === 'ok') {
      if (timer) return stopSnake('paused');
      if (gameStatus !== 'paused') resetSnake();
      timer = setInterval(step,155);
      refresh();
    } else if (key === 'clear') {
      resetSnake();
      refresh();
    } else {
      const move = moves[key === 'down' ? '8' : key];
      if (move && timer && move[0]*direction[0]+move[1]*direction[1] !== -1) nextDirection = move;
    }
  } else if (mode === 'sms') {
    if (key !== 'ok') return editDraft(key);
    const notice = panel.querySelector('.notice');
    if (!draft.trim()) {
      notice.textContent = 'Введите текст сообщения.';
      return;
    }
    try {
      localStorage.setItem('3310-sms', draft);
      notice.textContent = 'SMS сохранено на этом устройстве.';
    } catch { notice.textContent = 'Хранилище браузера недоступно.'; }
  } else if (key === 'ok' || key === 'clear') {
    if (toneIndex >= 0) {
      stopTone();
      refresh();
    } else if (key === 'ok') {
      const notice = panel.querySelector('.notice');
      try {
        audioContext ??= new AudioContext();
        audioContext.resume().catch(() => {
          if (mode === 'tone' && notice.isConnected) notice.textContent = 'Звук недоступен.';
        });
        playNote(0);
      } catch { notice.textContent = 'Звук недоступен.'; }
    }
  }
}

document.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.key) press(button.dataset.key);
  const targetMode = button.dataset.mode;
  if (!targetMode || targetMode === mode) return;
  if (mode === 'snake' && timer) stopSnake('paused');
  stopTone();
  lastTap = null;
  mode = targetMode;
  document.querySelectorAll('[data-mode]').forEach(tab => {
    const active = tab === button;
    tab.classList.toggle('active',active);
    tab.setAttribute('aria-pressed',active);
  });
  renderPanel();
});
panel.addEventListener('input', event => {
  if (event.target.matches('textarea')) {
    draft = event.target.value;
    lastTap = null;
    updateDraft();
  }
});
document.addEventListener('keydown', event => {
  if (event.target.matches('textarea') || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.target.matches('button') && ['Enter',' '].includes(event.key)) return;
  const mapping = {ArrowUp:'2',ArrowLeft:'4',ArrowRight:'6',ArrowDown:'8',Enter:'ok',' ':'ok',Escape:'clear',Backspace:'clear'};
  const key = mapping[event.key] || (keys.includes(event.key) ? event.key : null);
  if (key) {
    event.preventDefault();
    if (!event.repeat || key !== 'ok') press(key);
  }
});
try { draft = (localStorage.getItem('3310-sms') || '').slice(0,160); } catch {}
resetSnake();
renderPanel();
