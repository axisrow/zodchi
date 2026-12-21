const app = document.querySelector('#app');

const allowedViews = ['home', 'snake', 'sms', 'ringtone'];
const homeItems = [
  { view: 'snake', icon: '▦', label: 'ЗМЕЙКА', caption: 'ИГРАТЬ' },
  { view: 'sms', icon: '✉', label: 'SMS', caption: 'СОЗДАТЬ' },
  { view: 'ringtone', icon: '♫', label: 'РИНГТОН', caption: 'СЛУШАТЬ' }
];

const toneNotes = [
  { frequency: 659.25, duration: 0.16, label: 'E5' },
  { frequency: 587.33, duration: 0.16, label: 'D5' },
  { frequency: 369.99, duration: 0.22, label: 'F♯4' },
  { frequency: 415.30, duration: 0.22, label: 'G♯4' },
  { frequency: 554.37, duration: 0.22, label: 'C♯5' },
  { frequency: 493.88, duration: 0.22, label: 'B4' },
  { frequency: 293.66, duration: 0.22, label: 'D4' },
  { frequency: 329.63, duration: 0.22, label: 'E4' },
  { frequency: 493.88, duration: 0.22, label: 'B4' },
  { frequency: 440, duration: 0.22, label: 'A4' },
  { frequency: 277.18, duration: 0.22, label: 'C♯4' },
  { frequency: 329.63, duration: 0.22, label: 'E4' },
  { frequency: 440, duration: 0.4, label: 'A4' }
];

const state = {
  view: 'home',
  homeIndex: 0,
  sms: '',
  smsNotice: '',
  snake: {
    cols: 18,
    rows: 12,
    body: [],
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    food: { x: 12, y: 6 },
    score: 0,
    running: false,
    over: false,
    timer: null
  },
  tone: {
    playing: false,
    frame: 0,
    startedAt: 0,
    total: 0,
    nodes: []
  }
};

let audioContext = null;

function escapeHTML(value) {
  return String(value).replace(/[&<>]/g, function(character) {
    if (character === '&') return '&amp;';
    if (character === '<') return '&lt;';
    return '&gt;';
  });
}

function twoDigits(value) {
  return value < 10 ? '0' + value : String(value);
}

function clockText() {
  const now = new Date();
  return twoDigits(now.getHours()) + ':' + twoDigits(now.getMinutes());
}

function homeView() {
  const cards = homeItems.map(function(item, index) {
    const selected = index === state.homeIndex ? ' selected' : '';
    return `<button class='menu-card${selected}' data-view='${item.view}' aria-label='Открыть ${item.label}'><span class='menu-icon'>${item.icon}</span><span class='menu-label'>${item.label}</span><span class='menu-caption'>${item.caption}</span></button>`;
  }).join('');

  return `<div class='home-view'>
    <div class='home-kicker'>МОБИЛЬНЫЙ ТЕЛЕФОН</div>
    <div class='home-logo'>NOKIA</div>
    <div class='home-model'>3310 <span>READY</span></div>
    <div class='home-menu'>${cards}</div>
    <div class='home-help'>▲ ▼ ВЫБОР · OK ОТКРЫТЬ</div>
  </div>`;
}

function snakeView() {
  return `<div class='app-view'>
    <div class='view-title'><span>ЗМЕЙКА</span><span class='view-badge'>СЧЁТ <b data-score>${String(state.snake.score).padStart(3, '0')}</b></span></div>
    <div class='snake-stage'>
      <canvas id='snakeCanvas' class='snake-canvas' width='180' height='120' aria-label='Игровое поле Змейка'></canvas>
      <div class='game-overlay' data-snake-overlay>
        <strong data-overlay-title>ГОТОВЫ?</strong>
        <span data-overlay-copy>НАЖМИТЕ СТАРТ</span>
      </div>
    </div>
    <div class='microcopy'>СТЕНЫ И ХВОСТ — ОПАСНО</div>
    <div class='screen-actions'>
      <button class='screen-button' data-action='snake-start'>СТАРТ</button>
      <button class='screen-button' data-action='snake-reset'>RESET</button>
    </div>
  </div>`;
}

function smsView() {
  return `<div class='app-view sms-view'>
    <div class='view-title'><span>СОСТАВИТЬ SMS</span><span class='view-badge'>160</span></div>
    <div class='sms-editor'>
      <label class='sms-label' for='smsText'>ТЕКСТ СООБЩЕНИЯ</label>
      <textarea id='smsText' class='sms-text' maxlength='160' placeholder='НАПИШИТЕ СООБЩЕНИЕ'>${escapeHTML(state.sms)}</textarea>
      <div class='sms-meta'><span>СИМВОЛЫ</span><span data-sms-counter>${state.sms.length} / 160</span></div>
      <div class='sms-quick'>
        <button class='quick-key' data-action='snippet' data-snippet='ПРИВЕТ'>ПРИВЕТ</button>
        <button class='quick-key' data-action='snippet' data-snippet='OK'>OK</button>
        <button class='quick-key' data-action='snippet' data-snippet='БУДУ'>БУДУ</button>
      </div>
      <div class='sms-notice' data-sms-notice>${escapeHTML(state.smsNotice || 'ЧЕРНОВИК ГОТОВ')}</div>
      <div class='screen-actions'>
        <button class='screen-button' data-action='sms-clear'>ОЧИСТИТЬ</button>
        <button class='screen-button' data-action='sms-send'>ГОТОВО</button>
      </div>
    </div>
  </div>`;
}

function toneView() {
  const notes = toneNotes.map(function(note) {
    return note.label;
  }).join(' · ');

  return `<div class='app-view tone-view'>
    <div class='view-title'><span>РИНГТОН</span><span class='view-badge'>КЛАССИКА</span></div>
    <canvas id='toneCanvas' class='tone-canvas' width='280' height='100' aria-label='Визуализатор рингтона'></canvas>
    <div class='tone-meta'><span class='tone-name'>CLASSIC TUNE</span><span class='tone-state' data-tone-state>${state.tone.playing ? 'ИГРАЕТ' : 'ГОТОВ'}</span></div>
    <div class='tone-notes'>${notes}</div>
    <button class='screen-button wide' data-action='ringtone-toggle'>${state.tone.playing ? '■ СТОП' : '▶ ИГРАТЬ РИНГТОН'}</button>
    <div class='microcopy'>ЗВУК И ВОЛНА НА ЭКРАНЕ</div>
  </div>`;
}

function screenContent() {
  if (state.view === 'snake') return snakeView();
  if (state.view === 'sms') return smsView();
  if (state.view === 'ringtone') return toneView();
  return homeView();
}

function render() {
  const softLeft = state.view === 'home' ? 'ВЫБОР' : 'НАЗАД';
  const softRight = state.view === 'home' ? 'SMS' : 'ДОМ';
  const keypad = [
    ['1', '.,?!'], ['2', 'ABC'], ['3', 'DEF'],
    ['4', 'GHI'], ['5', 'JKL'], ['6', 'MNO'],
    ['7', 'PQRS'], ['8', 'TUV'], ['9', 'WXYZ'],
    ['*', ''], ['0', '+'], ['#', '']
  ].map(function(key) {
    return `<button class='num-key' data-digit='${key[0]}' aria-label='Клавиша ${key[0]}'><span>${key[0]}</span><small>${key[1]}</small></button>`;
  }).join('');

  app.innerHTML = `<div class='phone' role='application' aria-label='Nokia 3310'>
    <div class='speaker' aria-hidden='true'></div>
    <div class='topline'><span class='brand'>NOKIA</span><span class='model'>3310</span></div>
    <section class='screen-frame' aria-label='Пиксельный экран'>
      <div class='lcd'>
        <div class='statusbar'>
          <span class='status-left'><span class='status-dot'></span> NOKIA</span>
          <span data-clock>${clockText()}</span>
          <span class='status-icons'><span>▮▮▮</span><span>▮▮</span></span>
        </div>
        <div class='screen-main'>${screenContent()}</div>
        <div class='softbar'><button class='soft-key' data-action='soft-left'>${softLeft}</button><span class='soft-center'>3310</span><button class='soft-key' data-action='soft-right'>${softRight}</button></div>
      </div>
    </section>
    <div class='control-row'>
      <button class='side-key' data-action='home' aria-label='Домой'><span class='key-icon'>☎</span><small>CALL</small></button>
      <div class='dpad' aria-label='Навигация'>
        <button class='dpad-key dpad-up' data-direction='up' aria-label='Вверх'>▲</button>
        <button class='dpad-key dpad-left' data-direction='left' aria-label='Влево'>◀</button>
        <button class='dpad-key dpad-center' data-direction='enter' aria-label='Выбрать'>OK</button>
        <button class='dpad-key dpad-right' data-direction='right' aria-label='Вправо'>▶</button>
        <button class='dpad-key dpad-down' data-direction='down' aria-label='Вниз'>▼</button>
      </div>
      <button class='side-key' data-action='home' aria-label='Закрыть'><span class='key-icon'>×</span><small>END</small></button>
    </div>
    <div class='keypad' aria-label='Цифровая клавиатура'>${keypad}</div>
  </div>`;

  if (state.view === 'snake') {
    drawSnake();
    updateSnakeUI();
  }
  if (state.view === 'sms') updateSmsUI();
  if (state.view === 'ringtone') {
    drawTone();
    updateToneUI();
  }
}

function setView(view) {
  if (allowedViews.indexOf(view) === -1 || view === state.view) return;
  if (state.view === 'snake') stopSnake();
  if (state.view === 'ringtone') stopRingtone();
  state.view = view;
  if (view === 'snake') resetSnake();
  render();
}

function clearSnakeTimer() {
  if (state.snake.timer !== null) {
    window.clearInterval(state.snake.timer);
    state.snake.timer = null;
  }
}

function stopSnake() {
  clearSnakeTimer();
  state.snake.running = false;
}

function placeFood() {
  const open = [];
  for (let y = 0; y < state.snake.rows; y += 1) {
    for (let x = 0; x < state.snake.cols; x += 1) {
      let occupied = false;
      state.snake.body.forEach(function(part) {
        if (part.x === x && part.y === y) occupied = true;
      });
      if (!occupied) open.push({ x: x, y: y });
    }
  }
  if (open.length) state.snake.food = open[Math.floor(Math.random() * open.length)];
}

function resetSnake() {
  stopSnake();
  state.snake.body = [{ x: 8, y: 6 }, { x: 7, y: 6 }, { x: 6, y: 6 }];
  state.snake.direction = { x: 1, y: 0 };
  state.snake.nextDirection = { x: 1, y: 0 };
  state.snake.score = 0;
  state.snake.over = false;
  placeFood();
}

function changeSnakeDirection(x, y) {
  const current = state.snake.direction;
  if (x === -current.x && y === -current.y) return;
  state.snake.nextDirection = { x: x, y: y };
}

function startSnake() {
  if (state.snake.running) return;
  if (state.snake.over) resetSnake();
  state.snake.running = true;
  state.snake.timer = window.setInterval(stepSnake, 155);
  updateSnakeUI();
}

function pauseSnake() {
  stopSnake();
  updateSnakeUI();
}

function toggleSnake() {
  if (state.snake.running) pauseSnake();
  else startSnake();
}

function endSnake() {
  clearSnakeTimer();
  state.snake.running = false;
  state.snake.over = true;
  updateSnakeUI();
}

function stepSnake() {
  if (!state.snake.running) return;
  state.snake.direction = state.snake.nextDirection;
  const head = state.snake.body[0];
  const next = { x: head.x + state.snake.direction.x, y: head.y + state.snake.direction.y };
  const eats = next.x === state.snake.food.x && next.y === state.snake.food.y;
  const collisionBody = eats ? state.snake.body : state.snake.body.slice(0, -1);
  const hitWall = next.x < 0 || next.y < 0 || next.x >= state.snake.cols || next.y >= state.snake.rows;
  const hitBody = collisionBody.some(function(part) {
    return part.x === next.x && part.y === next.y;
  });

  if (hitWall || hitBody) {
    endSnake();
    return;
  }

  state.snake.body.unshift(next);
  if (eats) {
    state.snake.score += 1;
    placeFood();
  } else {
    state.snake.body.pop();
  }
  drawSnake();
  updateSnakeUI();
}

function drawSnake() {
  const canvas = document.querySelector('#snakeCanvas');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  const cell = canvas.width / state.snake.cols;
  context.imageSmoothingEnabled = false;
  context.fillStyle = '#9bbc0f';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = 'rgba(48,98,48,0.2)';
  for (let x = 0; x <= state.snake.cols; x += 1) context.fillRect(x * cell, 0, 1, canvas.height);
  for (let y = 0; y <= state.snake.rows; y += 1) context.fillRect(0, y * cell, canvas.width, 1);

  context.fillStyle = '#306230';
  context.fillRect(state.snake.food.x * cell + 2, state.snake.food.y * cell + 2, cell - 4, cell - 4);
  context.fillStyle = '#0f380f';
  context.fillRect(state.snake.food.x * cell + 4, state.snake.food.y * cell + 4, cell - 8, cell - 8);

  state.snake.body.forEach(function(part, index) {
    context.fillStyle = index === 0 ? '#0f380f' : '#306230';
    context.fillRect(part.x * cell + 1, part.y * cell + 1, cell - 2, cell - 2);
    if (index === 0) {
      context.fillStyle = '#9bbc0f';
      context.fillRect(part.x * cell + 3, part.y * cell + 3, 2, 2);
      context.fillRect(part.x * cell + cell - 5, part.y * cell + 3, 2, 2);
    }
  });
}

function updateSnakeUI() {
  const score = document.querySelector('[data-score]');
  if (score) score.textContent = String(state.snake.score).padStart(3, '0');
  const overlay = document.querySelector('[data-snake-overlay]');
  const title = document.querySelector('[data-overlay-title]');
  const copy = document.querySelector('[data-overlay-copy]');
  if (title && copy) {
    if (state.snake.over) {
      title.textContent = 'ИГРА ОКОНЧЕНА';
      copy.textContent = 'СЧЁТ ' + state.snake.score + ' · RESET';
    } else if (!state.snake.running && state.snake.score > 0) {
      title.textContent = 'ПАУЗА';
      copy.textContent = 'НАЖМИТЕ СТАРТ';
    } else {
      title.textContent = 'ГОТОВЫ?';
      copy.textContent = 'НАЖМИТЕ СТАРТ';
    }
  }
  if (overlay) overlay.classList.toggle('is-hidden', state.snake.running);
  const startButton = document.querySelector('[data-action=snake-start]');
  if (startButton) startButton.textContent = state.snake.running ? 'ПАУЗА' : 'СТАРТ';
}

function updateSmsUI() {
  const counter = document.querySelector('[data-sms-counter]');
  if (counter) counter.textContent = state.sms.length + ' / 160';
  const notice = document.querySelector('[data-sms-notice]');
  if (notice) {
    notice.textContent = state.smsNotice || 'ЧЕРНОВИК ГОТОВ';
    notice.classList.toggle('is-alert', state.smsNotice === 'ДОБАВЬТЕ ТЕКСТ');
  }
}

function insertText(text) {
  const field = document.querySelector('#smsText');
  if (!field) return;
  const hasSelection = document.activeElement === field && typeof field.selectionStart === 'number';
  const start = hasSelection ? field.selectionStart : field.value.length;
  const end = hasSelection ? field.selectionEnd : field.value.length;
  const next = (field.value.slice(0, start) + text + field.value.slice(end)).slice(0, 160);
  field.value = next;
  state.sms = next;
  state.smsNotice = '';
  field.focus();
  field.setSelectionRange(next.length, next.length);
  updateSmsUI();
}

function clearSms() {
  state.sms = '';
  state.smsNotice = 'ЧЕРНОВИК ОЧИЩЕН';
  const field = document.querySelector('#smsText');
  if (field) field.value = '';
  updateSmsUI();
}

function sendSms() {
  state.smsNotice = state.sms.trim() ? 'SMS ГОТОВО' : 'ДОБАВЬТЕ ТЕКСТ';
  updateSmsUI();
}

function toneDuration() {
  return toneNotes.reduce(function(total, note) {
    return total + note.duration + 0.04;
  }, 0);
}

function drawTone() {
  const canvas = document.querySelector('#toneCanvas');
  if (!canvas) return;
  const context = canvas.getContext('2d');
  const width = canvas.width;
  const height = canvas.height;
  const now = performance.now();
  const progress = state.tone.playing ? Math.min((now - state.tone.startedAt) / (state.tone.total * 1000), 1) : 0;
  const barWidth = (width - 24) / toneNotes.length;
  const currentIndex = state.tone.playing ? Math.min(toneNotes.length - 1, Math.floor(progress * toneNotes.length)) : -1;

  context.imageSmoothingEnabled = false;
  context.fillStyle = '#9bbc0f';
  context.fillRect(0, 0, width, height);
  context.strokeStyle = 'rgba(15,56,15,0.25)';
  context.lineWidth = 1;
  for (let y = 10; y < height; y += 16) {
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(width, y);
    context.stroke();
  }

  toneNotes.forEach(function(note, index) {
    const barHeight = 16 + Math.round((note.frequency - 240) / 420 * 48);
    const x = 12 + index * barWidth;
    const y = height - 12 - barHeight;
    context.fillStyle = index === currentIndex ? '#0f380f' : '#306230';
    context.fillRect(Math.round(x), y, Math.max(4, Math.floor(barWidth - 3)), barHeight);
  });

  context.strokeStyle = '#0f380f';
  context.lineWidth = 2;
  context.beginPath();
  for (let x = 0; x < width; x += 1) {
    const wave = state.tone.playing ? Math.sin(x * 0.16 + now * 0.012) * 10 : Math.sin(x * 0.16) * 6;
    const y = height / 2 + wave;
    if (x === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.stroke();

  if (state.tone.playing) {
    context.fillStyle = '#0f380f';
    context.fillRect(Math.min(width - 2, Math.floor(progress * width)), 0, 2, height);
    if (progress >= 1) {
      finishRingtone();
      return;
    }
    state.tone.frame = window.requestAnimationFrame(drawTone);
  }
}

function updateToneUI() {
  const toneState = document.querySelector('[data-tone-state]');
  if (toneState) toneState.textContent = state.tone.playing ? 'ИГРАЕТ' : 'ГОТОВ';
  const button = document.querySelector('[data-action=ringtone-toggle]');
  if (button) button.textContent = state.tone.playing ? '■ СТОП' : '▶ ИГРАТЬ РИНГТОН';
}

function finishRingtone() {
  state.tone.playing = false;
  state.tone.frame = 0;
  state.tone.nodes = [];
  updateToneUI();
  drawTone();
}

function startRingtone() {
  if (state.tone.playing) return;
  const begin = function() {
    if (state.view !== 'ringtone') return;
    state.tone.playing = true;
    state.tone.startedAt = performance.now();
    state.tone.total = toneDuration();
    state.tone.nodes = [];
    if (audioContext) {
      try {
        let cursor = audioContext.currentTime + 0.05;
        toneNotes.forEach(function(note) {
          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();
          oscillator.type = 'square';
          oscillator.frequency.value = note.frequency;
          gain.gain.setValueAtTime(0.0001, cursor);
          gain.gain.exponentialRampToValueAtTime(0.12, cursor + 0.01);
          gain.gain.exponentialRampToValueAtTime(0.0001, cursor + note.duration - 0.02);
          oscillator.connect(gain);
          gain.connect(audioContext.destination);
          oscillator.start(cursor);
          oscillator.stop(cursor + note.duration);
          state.tone.nodes.push(oscillator);
          cursor += note.duration + 0.04;
        });
      } catch (error) {
        state.tone.nodes = [];
      }
    }
    updateToneUI();
    drawTone();
  };

  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) {
    begin();
    return;
  }
  try {
    if (!audioContext) audioContext = new AudioCtor();
    const resumeResult = audioContext.state === 'suspended' ? audioContext.resume() : Promise.resolve();
    resumeResult.then(begin).catch(begin);
  } catch (error) {
    begin();
  }
}

function stopRingtone() {
  if (state.tone.frame) window.cancelAnimationFrame(state.tone.frame);
  state.tone.frame = 0;
  state.tone.playing = false;
  state.tone.nodes.forEach(function(node) {
    try {
      node.stop();
    } catch (error) {
      return;
    }
  });
  state.tone.nodes = [];
  if (audioContext && audioContext.state === 'running') {
    try {
      audioContext.suspend();
    } catch (error) {
      return;
    }
  }
  updateToneUI();
}

function toggleRingtone() {
  if (state.tone.playing) stopRingtone();
  else startRingtone();
}

function moveHome(delta) {
  state.homeIndex = (state.homeIndex + delta + homeItems.length) % homeItems.length;
  render();
}

function activateHome() {
  setView(homeItems[state.homeIndex].view);
}

function handleDirection(direction) {
  const directions = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };

  if (state.view === 'home' && direction === 'up') moveHome(-1);
  else if (state.view === 'home' && direction === 'down') moveHome(1);
  else if (state.view === 'home' && direction === 'enter') activateHome();
  else if (state.view === 'snake' && directions[direction]) changeSnakeDirection(directions[direction].x, directions[direction].y);
  else if (state.view === 'snake' && direction === 'enter') toggleSnake();
}

function handleAction(action, button) {
  if (!action) return;
  if (action === 'home') setView('home');
  if (action === 'soft-left') {
    if (state.view === 'home') activateHome();
    else setView('home');
  }
  if (action === 'soft-right') {
    if (state.view === 'home') setView('sms');
    else setView('home');
  }
  if (action === 'snake-start') toggleSnake();
  if (action === 'snake-reset') {
    resetSnake();
    drawSnake();
    updateSnakeUI();
  }
  if (action === 'sms-clear') clearSms();
  if (action === 'sms-send') sendSms();
  if (action === 'ringtone-toggle') toggleRingtone();
  if (action === 'snippet' && button) insertText(button.dataset.snippet || '');
}

app.addEventListener('click', function(event) {
  const target = event.target;
  const button = target && target.closest ? target.closest('button') : null;
  if (!button || !app.contains(button)) return;
  if (button.dataset.view) {
    setView(button.dataset.view);
    return;
  }
  if (button.dataset.direction) {
    handleDirection(button.dataset.direction);
    return;
  }
  if (button.dataset.digit && state.view === 'sms') {
    insertText(button.dataset.digit);
    return;
  }
  handleAction(button.dataset.action, button);
});

app.addEventListener('input', function(event) {
  if (event.target && event.target.id === 'smsText') {
    state.sms = event.target.value.slice(0, 160);
    state.smsNotice = '';
    updateSmsUI();
  }
});

window.addEventListener('keydown', function(event) {
  const directions = {
    ArrowUp: { x: 0, y: -1 },
    ArrowDown: { x: 0, y: 1 },
    ArrowLeft: { x: -1, y: 0 },
    ArrowRight: { x: 1, y: 0 }
  };
  if (state.view === 'snake' && directions[event.key]) {
    event.preventDefault();
    changeSnakeDirection(directions[event.key].x, directions[event.key].y);
    return;
  }
  if (state.view === 'snake' && event.key === ' ') {
    event.preventDefault();
    toggleSnake();
    return;
  }
  if (event.key === 'Escape' && state.view !== 'home') setView('home');
  if (state.view === 'home' && event.key === 'Enter') activateHome();
});

render();
window.setInterval(function() {
  const clock = document.querySelector('[data-clock]');
  if (clock) clock.textContent = clockText();
}, 1000);
