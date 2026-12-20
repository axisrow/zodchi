(() => {
  const content = document.querySelector('#screen-content');
  const statusLabel = document.querySelector('#status-label');
  const clockLabel = document.querySelector('#clock');
  const leftLabel = document.querySelector('#soft-left');
  const rightLabel = document.querySelector('#soft-right');
  const appNames = ['Змейка', 'Сообщение', 'Рингтон'];
  const pages = ['snake', 'sms', 'tone'];
  const keypadLetters = {
    '1': '1.,?!', '2': '2АБВГ', '3': '3ДЕЖЗ', '4': '4ИЙКЛ',
    '5': '5МНОП', '6': '6РСТУ', '7': '7ФХЦЧ', '8': '8ШЩЪЫ',
    '9': '9ЬЭЮЯ', '*': '*+-', '0': '0 ', '#': '#'
  };
  let page = 'home';
  let selected = 0;
  let draft = '';
  let recipient = '';
  let game = { running: false, over: false, score: 0, snake: [], direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 }, food: { x: 13, y: 5 }, timer: null };
  let tone = { playing: false, index: 0, timer: null, ctx: null, nodes: [] };
  let lastMulti = { key: '', time: 0, start: 0, length: 0, index: 0 };
  const ringtone = [
    ['E5', .17], ['D5', .17], ['F#4', .32], ['G#4', .32], ['C#5', .17], ['B4', .17], ['D4', .32], ['E4', .32], ['B4', .17], ['A4', .17], ['C#4', .32], ['E4', .32], ['A4', .55],
    ['E5', .17], ['D5', .17], ['F#4', .32], ['G#4', .32], ['C#5', .17], ['B4', .17], ['D4', .32], ['E4', .32], ['B4', .17], ['A4', .17], ['C#4', .32], ['E4', .32], ['A4', .55]
  ];
  const frequencies = { C: 261.63, D: 293.66, E: 329.63, F: 349.23, G: 392, A: 440, B: 493.88 };
  const noteHz = note => {
    const match = note.match(/^([A-G])(#?)(\d)$/);
    const base = frequencies[match[1]] * (match[2] ? 1.059463 : 1);
    return base * Math.pow(2, Number(match[3]) - 4);
  };

  function updateClock() {
    const now = new Date();
    clockLabel.textContent = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  }
  updateClock();
  setInterval(updateClock, 10000);

  function stopGame() {
    clearInterval(game.timer);
    game.timer = null;
    game.running = false;
  }

  function stopTone() {
    clearTimeout(tone.timer);
    tone.timer = null;
    tone.playing = false;
    tone.nodes.forEach(node => {
      try { node.stop(); } catch (_) { /* already stopped */ }
    });
    tone.nodes = [];
    if (tone.ctx) { tone.ctx.close(); tone.ctx = null; }
    if (page === 'tone') renderTone();
  }

  function leavePage() {
    if (page === 'snake') stopGame();
    if (page === 'tone' && tone.playing) stopTone();
  }

  function goHome() {
    leavePage();
    page = 'home';
    render();
  }

  function openSelected() {
    leavePage();
    page = pages[selected];
    if (page === 'snake') resetGame();
    render();
    if (page === 'sms') document.querySelector('#sms-text')?.focus();
  }

  function renderHome() {
    statusLabel.textContent = 'ГОТОВ';
    leftLabel.textContent = 'ВЫБОР';
    rightLabel.textContent = 'ОТКРЫТЬ';
    content.innerHTML = `<div class="idle-view">
      <div class="idle-moon">◒</div><div class="idle-brand">NOKIA</div><div class="idle-tag">CONNECTING PEOPLE</div>
      <div class="idle-date">${new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: 'short' }).format(new Date()).replace('.', '').toUpperCase()}</div>
      <div class="idle-time">${appNames[selected].toUpperCase()} ◂</div>
    </div>`;
  }

  function renderMenu() {
    statusLabel.textContent = 'МЕНЮ';
    leftLabel.textContent = 'ВЫБРАТЬ';
    rightLabel.textContent = 'НАЗАД';
    const glyphs = ['▦', '✉', '♫'];
    content.innerHTML = `<div class="menu-view"><p class="screen-heading">Выберите функцию</p>${appNames.map((name, i) => `<div class="menu-row${i === selected ? ' active' : ''}"><span class="menu-glyph">${glyphs[i]}</span>${name}</div>`).join('')}</div>`;
  }

  function render() {
    if (page === 'home') renderHome();
    else if (page === 'menu') renderMenu();
    else if (page === 'snake') renderGame();
    else if (page === 'sms') renderSms();
    else renderTone();
  }

  function resetGame() {
    stopGame();
    game = { ...game, running: false, over: false, score: 0, snake: [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }], direction: { x: 1, y: 0 }, nextDirection: { x: 1, y: 0 }, food: { x: 13, y: 5 }, timer: null };
  }

  function renderGame() {
    statusLabel.textContent = 'ИГРА';
    leftLabel.textContent = 'ПАУЗА';
    rightLabel.textContent = 'ВЫХОД';
    content.innerHTML = `<div class="game-view"><div class="game-head"><span>ЗМЕЙКА</span><span>СЧЁТ ${String(game.score).padStart(2, '0')}</span></div><canvas class="game-canvas" width="160" height="88" aria-label="Игровое поле Змейки"></canvas>${!game.running && !game.over ? '<div class="game-hint"><div><b>ЗМЕЙКА</b><br>▲ ▼ ◀ ▶ — движение<br>OK — начать</div></div>' : ''}${game.over ? `<div class="game-over"><b>ИГРА ОКОНЧЕНА</b><span>СЧЁТ ${game.score}</span><span>OK — ещё раз</span></div>` : ''}</div>`;
    paintGame();
  }

  function paintGame() {
    const canvas = content.querySelector('.game-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#94a984'; ctx.fillRect(0, 0, 160, 88);
    ctx.fillStyle = '#52694a'; ctx.fillRect(0, 0, 160, 1); ctx.fillRect(0, 87, 160, 1); ctx.fillRect(0, 0, 1, 88); ctx.fillRect(159, 0, 1, 88);
    ctx.fillStyle = '#8da17c';
    for (let x = 1; x < 20; x++) for (let y = 1; y < 10; y++) if ((x + y) % 2 === 0) ctx.fillRect(x * 8, y * 8, 1, 1);
    ctx.fillStyle = '#263d2a';
    ctx.fillRect(game.food.x * 8 + 1, game.food.y * 8 + 1, 6, 6);
    ctx.fillStyle = '#405838'; ctx.fillRect(game.food.x * 8 + 3, game.food.y * 8 + 3, 2, 2);
    game.snake.forEach((part, i) => {
      ctx.fillStyle = i === 0 ? '#172a20' : '#31492f';
      ctx.fillRect(part.x * 8 + 1, part.y * 8 + 1, 6, 6);
      if (i === 0) { ctx.fillStyle = '#a4b992'; ctx.fillRect(part.x * 8 + 5, part.y * 8 + 2, 1, 1); }
    });
  }

  function beginGame() {
    if (game.over) resetGame();
    game.over = false;
    game.running = true;
    game.timer = setInterval(tickGame, 165);
    renderGame();
  }

  function setDirection(name) {
    const dirs = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const next = dirs[name];
    if (!next || page !== 'snake' || game.over) return;
    if (next.x === -game.direction.x && next.y === -game.direction.y) return;
    game.nextDirection = next;
    if (!game.running) beginGame();
  }

  function tickGame() {
    game.direction = game.nextDirection;
    const head = { x: game.snake[0].x + game.direction.x, y: game.snake[0].y + game.direction.y };
    const eating = head.x === game.food.x && head.y === game.food.y;
    const body = eating ? game.snake : game.snake.slice(0, -1);
    if (head.x < 0 || head.x >= 20 || head.y < 0 || head.y >= 11 || body.some(part => part.x === head.x && part.y === head.y)) {
      clearInterval(game.timer); game.timer = null; game.running = false; game.over = true; renderGame(); return;
    }
    game.snake.unshift(head);
    if (eating) {
      game.score += 1;
      do { game.food = { x: 1 + Math.floor(Math.random() * 18), y: 1 + Math.floor(Math.random() * 9) }; }
      while (game.snake.some(part => part.x === game.food.x && part.y === game.food.y));
    } else game.snake.pop();
    renderGame();
  }

  function renderSms() {
    statusLabel.textContent = 'СООБЩЕНИЕ';
    leftLabel.textContent = 'ОТПРАВИТЬ';
    rightLabel.textContent = 'НАЗАД';
    const count = Array.from(draft).length;
    content.innerHTML = `<form class="sms-view" autocomplete="off" onsubmit="return false"><div class="sms-title"><strong>НОВОЕ SMS</strong><span>TEXT · 01</span></div><div class="sms-to"><label for="sms-to">КОМУ</label><input id="sms-to" type="tel" maxlength="20" placeholder="+7 900 000 00 00" value="${escapeHtml(recipient)}"></div><textarea id="sms-text" maxlength="160" placeholder="Ваше сообщение…" aria-label="Текст SMS">${escapeHtml(draft)}</textarea><div class="sms-bottom"><span class="sms-feedback" id="sms-feedback">160 знаков</span><span id="sms-count">${count} / 160</span></div></form>`;
    const textarea = document.querySelector('#sms-text');
    const to = document.querySelector('#sms-to');
    textarea.addEventListener('input', () => {
      draft = textarea.value;
      document.querySelector('#sms-count').textContent = `${Array.from(draft).length} / 160`;
      document.querySelector('#sms-feedback').textContent = '160 знаков';
      document.querySelector('#sms-feedback').classList.remove('sent');
    });
    to.addEventListener('input', () => { recipient = to.value; });
  }

  function escapeHtml(value) {
    return value.replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
  }

  function sendSms() {
    if (page !== 'sms') return;
    const textarea = document.querySelector('#sms-text');
    const feedback = document.querySelector('#sms-feedback');
    if (!draft.trim()) {
      feedback.textContent = 'Сначала напишите сообщение';
      feedback.classList.remove('sent');
      textarea.focus();
      return;
    }
    feedback.textContent = 'СОХРАНЕНО В ЧЕРНОВИКАХ ✓';
    feedback.classList.add('sent');
  }

  function insertKey(key) {
    if (page !== 'sms') return;
    const field = document.querySelector('#sms-text');
    if (!field) return;
    if (key === '#') { field.focus(); return; }
    const chars = keypadLetters[key] || key;
    const now = Date.now();
    if (key === '0') {
      field.setRangeText(' ', field.selectionStart, field.selectionEnd, 'end');
      field.dispatchEvent(new Event('input'));
      lastMulti = { key: '', time: 0, start: 0, length: 0, index: 0 };
      field.focus();
      return;
    }
    if (key === '*' || chars.length === 1) {
      field.setRangeText(chars, field.selectionStart, field.selectionEnd, 'end');
    } else if (lastMulti.key === key && now - lastMulti.time < 780 && field.selectionStart === lastMulti.start + lastMulti.length) {
      const step = (lastMulti.index + 1) % chars.length;
      const position = lastMulti.start;
      field.setRangeText(chars[step], position, position + lastMulti.length, 'end');
      lastMulti = { key, time: now, start: position, length: 1, index: step };
    } else {
      const position = field.selectionStart;
      field.setRangeText(chars[0], field.selectionStart, field.selectionEnd, 'end');
      lastMulti = { key, time: now, start: position, length: 1, index: 0 };
    }
    field.dispatchEvent(new Event('input'));
    field.focus();
  }

  function renderTone() {
    statusLabel.textContent = 'МЕЛОДИЯ';
    leftLabel.textContent = tone.playing ? 'СТОП' : 'СЛУШАТЬ';
    rightLabel.textContent = 'НАЗАД';
    content.innerHTML = `<div class="tone-view"><div class="tone-head"><strong>NOKIA TUNE</strong><span>${tone.playing ? 'ВОСПРОИЗВЕДЕНИЕ' : 'MONO · 1994'}</span></div><canvas class="tone-canvas" width="256" height="66" aria-label="Визуализация мелодии Nokia Tune"></canvas><div class="tone-notes">MI · RE · FA♯ · SOL♯ · DO♯ · SI</div><div class="tone-caption"><span>GRAN VALS</span><span>${tone.playing ? `${String(Math.min(tone.index + 1, ringtone.length)).padStart(2, '0')} / 26` : '♪  PLAY'}</span></div><div class="tone-track"><i style="width:${tone.playing ? `${Math.min(100, (tone.index / ringtone.length) * 100)}%` : '0%'}"></i></div></div>`;
    paintTone();
  }

  function paintTone() {
    const canvas = content.querySelector('.tone-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 66);
    ctx.strokeStyle = '#647b5a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, 54); ctx.lineTo(256, 54); ctx.stroke();
    const barWidth = 6, gap = 3;
    for (let i = 0; i < 28; i++) {
      const activeDistance = (i - (tone.index % 28) + 28) % 28;
      const pitch = ringtone[i % ringtone.length][0];
      const pitchHeight = 12 + (noteHz(pitch) - 200) / 22;
      const wave = 6 * Math.sin((i * .71) + (tone.playing ? tone.index * .18 : 0));
      const height = Math.max(7, Math.min(42, pitchHeight + wave));
      const x = 3 + i * (barWidth + gap);
      ctx.fillStyle = tone.playing && activeDistance === 0 ? '#172b20' : (i % 3 === 0 ? '#344a35' : '#617750');
      ctx.fillRect(x, 54 - height, barWidth, height);
      ctx.fillRect(x + 2, 56, 1, 2 + (i % 3));
    }
    const cursor = 3 + (tone.index % 28) * (barWidth + gap);
    if (tone.playing) { ctx.fillStyle = '#273d2a'; ctx.fillRect(cursor, 3, 1, 55); }
  }

  function playTone() {
    if (tone.playing) { stopTone(); return; }
    tone.playing = true;
    tone.index = 0;
    renderTone();
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        tone.ctx = new AudioContextClass();
        tone.ctx.resume();
      }
    } catch (_) { tone.ctx = null; }
    playToneNote();
  }

  function playToneNote() {
    if (!tone.playing) return;
    if (tone.index >= ringtone.length) {
      tone.playing = false; tone.timer = null; renderTone();
      tone.nodes.forEach(node => { try { node.stop(); } catch (_) {} }); tone.nodes = [];
      if (tone.ctx) { tone.ctx.close(); tone.ctx = null; }
      return;
    }
    const [note, duration] = ringtone[tone.index];
    if (tone.ctx) {
      const osc = tone.ctx.createOscillator();
      const gain = tone.ctx.createGain();
      const now = tone.ctx.currentTime;
      osc.type = 'square'; osc.frequency.value = noteHz(note);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.075, now + 0.012);
      gain.gain.setValueAtTime(0.075, now + duration * .72);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration * .9);
      osc.connect(gain); gain.connect(tone.ctx.destination);
      osc.start(now); osc.stop(now + duration);
      tone.nodes.push(osc);
    }
    paintTone();
    tone.index++;
    tone.timer = setTimeout(() => { if (page === 'tone' && tone.playing) { renderTone(); playToneNote(); } }, duration * 1000);
  }

  function moveSelection(delta) {
    selected = (selected + delta + pages.length) % pages.length;
    render();
  }

  function navigate(direction) {
    if (page === 'snake') { setDirection(direction); return; }
    if (page === 'home' || page === 'menu') {
      if (direction === 'left' || direction === 'up') moveSelection(-1);
      if (direction === 'right' || direction === 'down') moveSelection(1);
      return;
    }
    if (page === 'tone' && (direction === 'left' || direction === 'right')) moveSelection(direction === 'left' ? -1 : 1);
  }

  function activate() {
    if (page === 'home' || page === 'menu') { openSelected(); return; }
    if (page === 'snake') {
      if (!game.running) beginGame(); else { stopGame(); renderGame(); }
      return;
    }
    if (page === 'sms') { sendSms(); return; }
    playTone();
  }

  document.querySelector('#ok-key').addEventListener('click', activate);
  document.querySelector('#call-key').addEventListener('click', () => page === 'sms' ? sendSms() : activate());
  document.querySelector('#end-key').addEventListener('click', () => page === 'home' ? (page = 'menu', render()) : goHome());
  document.querySelectorAll('.nav-arrow').forEach(button => button.addEventListener('click', () => navigate(button.dataset.dir)));
  document.querySelectorAll('.keypad button').forEach(button => button.addEventListener('click', () => insertKey(button.dataset.key)));
  document.querySelector('.wordmark').addEventListener('click', event => { event.preventDefault(); goHome(); });

  document.addEventListener('keydown', event => {
    const active = document.activeElement;
    const editing = active && (active.tagName === 'TEXTAREA' || (active.tagName === 'INPUT' && active.type !== 'button'));
    if (editing) {
      if (event.key === 'Escape') { active.blur(); goHome(); }
      return;
    }
    const keys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (keys[event.key]) { event.preventDefault(); navigate(keys[event.key]); }
    else if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); activate(); }
    else if (event.key === 'Escape' || event.key === 'Backspace') { event.preventDefault(); page === 'home' ? (page = 'menu', render()) : goHome(); }
    else if (/^[0-9*#]$/.test(event.key)) insertKey(event.key);
  });

  render();
})();
