(() => {
  'use strict';

  const canvas = document.getElementById('display');
  const ctx = canvas.getContext('2d');
  const live = document.getElementById('live-status');
  const featureButtons = [...document.querySelectorAll('[data-launch]')];
  const bestLabel = document.getElementById('best-score');
  const ink = '#26392e';
  const paper = '#adbd95';
  const pale = '#d7e1bf';
  const modes = ['snake', 'sms', 'ringtone'];
  const menuNames = ['SNAKE', 'MESSAGES', 'RINGTONE'];
  const groups = {1: '.,?!1', 2: 'ABC2', 3: 'DEF3', 4: 'GHI4', 5: 'JKL5', 6: 'MNO6', 7: 'PQRS7', 8: 'TUV8', 9: 'WXYZ9'};
  const melody = [[659, 170], [587, 170], [370, 340], [415, 340], [554, 170], [494, 170], [294, 340], [330, 340], [494, 170], [440, 170], [277, 340], [330, 340], [440, 430], [0, 520]];

  let screen = 'home';
  let menuIndex = 0;
  let draft = '';
  let best = 0;
  let tapKey = null;
  let tapIndex = 0;
  let tapTime = 0;
  let toast = '';
  let toastUntil = 0;
  const snake = {phase: 'ready', body: [], direction: 'right', queued: 'right', food: {x: 15, y: 5}, score: 0, last: 0};
  const song = {playing: false, index: 0, timer: null, oscillator: null, context: null, started: 0};

  try {
    draft = localStorage.getItem('nokia3310-draft') || '';
    best = Number(localStorage.getItem('nokia3310-best')) || 0;
  } catch (_) {}
  draft = draft.slice(0, 160);
  bestLabel.textContent = best;
  ctx.imageSmoothingEnabled = false;

  function announce(message) { live.textContent = message; }
  function text(value, x, y, size = 6, align = 'left', color = ink) {
    ctx.fillStyle = color;
    ctx.font = `bold ${size}px monospace`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(String(value), Math.round(x), Math.round(y));
  }
  function header(left, right = '') {
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, 84, 8);
    text(left, 2, 6, 6, 'left', pale);
    text(right, 82, 6, 6, 'right', pale);
  }
  function footer(left, right) {
    ctx.fillStyle = ink;
    ctx.fillRect(0, 39, 84, 1);
    text(left, 2, 46, 6);
    text(right, 82, 46, 6, 'right');
  }
  function box(title, hint) {
    ctx.fillStyle = paper;
    ctx.fillRect(7, 15, 70, 25);
    ctx.strokeStyle = ink;
    ctx.strokeRect(7.5, 15.5, 69, 24);
    text(title, 42, 26, 8, 'center');
    text(hint, 42, 35, 5, 'center');
  }
  function drawHome() {
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = ink;
      ctx.fillRect(3 + i * 3, 7 - i, 2, i + 2);
    }
    ctx.strokeStyle = ink;
    ctx.strokeRect(73.5, 2.5, 7, 5);
    ctx.fillStyle = ink;
    ctx.fillRect(81, 4, 2, 2);
    ctx.fillRect(75, 4, 5, 3);
    text('NOKIA', 42, 25, 13, 'center');
    ctx.fillStyle = ink;
    ctx.fillRect(23, 28, 38, 1);
    text(new Date().toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit'}), 42, 36, 6, 'center');
    footer('MENU', '3310');
  }
  function drawMenu() {
    header('MENU', `${menuIndex + 1}/3`);
    menuNames.forEach((name, i) => {
      const y = 10 + i * 10;
      if (i === menuIndex) {
        ctx.fillStyle = ink;
        ctx.fillRect(2, y, 80, 9);
      }
      text(`${i + 1} ${name}`, 5, y + 7, 6, 'left', i === menuIndex ? pale : ink);
    });
    footer('OPEN', 'BACK');
  }
  function drawSnake() {
    header(`SCORE ${snake.score}`, `BEST ${best}`);
    ctx.fillStyle = 'rgba(38,57,46,.08)';
    for (let y = 8; y < 48; y += 4) for (let x = 0; x < 84; x += 4) ctx.fillRect(x + 2, y + 2, 1, 1);
    ctx.fillStyle = ink;
    ctx.fillRect(snake.food.x * 4, 8 + snake.food.y * 4, 3, 3);
    snake.body.forEach((part, i) => {
      ctx.fillRect(part.x * 4, 8 + part.y * 4, i === 0 ? 4 : 3, i === 0 ? 4 : 3);
    });
    if (snake.phase === 'ready') box('SNAKE', 'OK TO START');
    if (snake.phase === 'paused') box('PAUSED', 'OK TO RESUME');
    if (snake.phase === 'over') box('GAME OVER', 'OK TO RETRY');
  }
  function wrapDraft(value) {
    ctx.font = 'bold 6px monospace';
    const lines = [''];
    for (const character of value) {
      const last = lines.length - 1;
      if (ctx.measureText(lines[last] + character).width > 79 && lines[last]) lines.push(character);
      else lines[last] += character;
    }
    return lines;
  }
  function drawSms() {
    header('SMS', `${draft.length}/160`);
    if (!draft) {
      text('WRITE YOUR SMS', 3, 20, 6);
      text('2=ABC  0=SPACE', 3, 29, 5);
    } else {
      const cursor = Date.now() % 1000 < 500 ? '_' : '';
      const lines = wrapDraft(draft + cursor).slice(-4);
      lines.forEach((line, i) => text(line, 3, 15 + i * 7, 6));
    }
    footer('SAVE', 'C:DEL');
    if (toast && Date.now() < toastUntil) box(toast, 'LOCAL DRAFT');
  }
  function drawRingtone() {
    header('RINGTONE', song.playing ? 'ON' : 'OFF');
    const phase = song.playing ? (Date.now() - song.started) / 135 : 0;
    const idle = [5, 8, 12, 7, 14, 9, 5, 11, 16, 8, 12, 6, 9];
    ctx.fillStyle = ink;
    ctx.fillRect(5, 33, 75, 1);
    for (let i = 0; i < 13; i++) {
      const height = song.playing ? 5 + Math.round(16 * Math.abs(Math.sin(phase + i * .72 + song.index * .2))) : idle[i];
      ctx.fillRect(6 + i * 6, 33 - height, 3, height);
    }
    text('NOKIA TUNE', 42, 38, 5, 'center');
    footer(song.playing ? 'STOP' : 'PLAY', 'BACK');
  }
  function render() {
    if (screen === 'snake' && snake.phase === 'playing') {
      const now = performance.now();
      if (now - snake.last >= Math.max(95, 220 - snake.score * 6)) {
        snake.last = now;
        advanceSnake();
      }
    }
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 84, 48);
    ctx.fillStyle = 'rgba(38,57,46,.04)';
    for (let y = 1; y < 48; y += 4) for (let x = 1; x < 84; x += 4) ctx.fillRect(x, y, 1, 1);
    if (screen === 'home') drawHome();
    if (screen === 'menu') drawMenu();
    if (screen === 'snake') drawSnake();
    if (screen === 'sms') drawSms();
    if (screen === 'ringtone') drawRingtone();
  }
  function updateFeatures() {
    featureButtons.forEach(button => {
      const active = button.dataset.launch === screen;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }
  function openScreen(next, autoplay = false) {
    if (screen === 'ringtone' && next !== 'ringtone') stopRingtone();
    screen = next;
    if (next === 'snake') resetSnake();
    if (next === 'ringtone' && autoplay) startRingtone();
    updateFeatures();
    announce({home: 'Главный экран', menu: 'Меню', snake: 'Игра Змейка', sms: 'Редактор SMS', ringtone: 'Визуализатор рингтона'}[next]);
    render();
  }
  function placeFood() {
    const empty = [];
    for (let y = 0; y < 10; y++) for (let x = 0; x < 21; x++) {
      if (!snake.body.some(part => part.x === x && part.y === y)) empty.push({x, y});
    }
    if (empty.length) snake.food = empty[Math.floor(Math.random() * empty.length)];
    else snake.phase = 'over';
  }
  function resetSnake() {
    snake.phase = 'ready';
    snake.body = [{x: 8, y: 5}, {x: 7, y: 5}, {x: 6, y: 5}];
    snake.direction = 'right';
    snake.queued = 'right';
    snake.score = 0;
    snake.last = performance.now();
    placeFood();
  }
  function startOrPauseSnake() {
    if (snake.phase === 'playing') snake.phase = 'paused';
    else {
      if (snake.phase === 'ready' || snake.phase === 'over') resetSnake();
      snake.phase = 'playing';
      snake.last = performance.now();
    }
  }
  function turnSnake(direction) {
    if (snake.phase === 'ready' || snake.phase === 'over') startOrPauseSnake();
    if (snake.phase !== 'playing') return;
    const opposite = {up: 'down', down: 'up', left: 'right', right: 'left'};
    if (direction !== opposite[snake.direction]) snake.queued = direction;
  }
  function advanceSnake() {
    snake.direction = snake.queued;
    const movement = {up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0]}[snake.direction];
    const head = {x: snake.body[0].x + movement[0], y: snake.body[0].y + movement[1]};
    const eating = head.x === snake.food.x && head.y === snake.food.y;
    const occupied = eating ? snake.body : snake.body.slice(0, -1);
    if (head.x < 0 || head.x >= 21 || head.y < 0 || head.y >= 10 || occupied.some(part => part.x === head.x && part.y === head.y)) {
      snake.phase = 'over';
      announce(`Игра окончена. Счёт ${snake.score}. Нажмите OK, чтобы сыграть снова.`);
      return;
    }
    snake.body.unshift(head);
    if (eating) {
      snake.score++;
      if (snake.score > best) {
        best = snake.score;
        bestLabel.textContent = best;
        try { localStorage.setItem('nokia3310-best', String(best)); } catch (_) {}
      }
      placeFood();
    } else snake.body.pop();
  }
  function showToast(message) {
    toast = message;
    toastUntil = Date.now() + 1500;
    render();
  }
  function saveDraft() {
    if (!draft.trim()) { showToast('EMPTY DRAFT'); return; }
    try { localStorage.setItem('nokia3310-draft', draft); } catch (_) {}
    showToast('DRAFT SAVED');
    announce('Черновик SMS сохранён в этом браузере. Сообщение не отправлено.');
  }
  function addCharacter(character) {
    if (draft.length >= 160) { showToast('LIMIT 160'); return; }
    draft += character;
    tapKey = null;
    render();
  }
  function multiTap(key) {
    if (key === '0') { addCharacter(' '); return; }
    if (key === '*' || key === '#') { addCharacter(key); return; }
    const group = groups[key];
    if (!group) return;
    const now = Date.now();
    if (tapKey === key && now - tapTime < 850 && draft.length) {
      tapIndex = (tapIndex + 1) % group.length;
      draft = draft.slice(0, -1) + group[tapIndex];
    } else {
      if (draft.length >= 160) { showToast('LIMIT 160'); return; }
      tapIndex = 0;
      draft += group[0];
    }
    tapKey = key;
    tapTime = now;
    render();
  }
  function playNote() {
    if (!song.playing || screen !== 'ringtone') return;
    const [frequency, duration] = melody[song.index];
    song.started = Date.now();
    if (frequency && song.context) {
      try {
        const oscillator = song.context.createOscillator();
        const gain = song.context.createGain();
        const now = song.context.currentTime;
        oscillator.type = 'square';
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(.001, now);
        gain.gain.linearRampToValueAtTime(.045, now + .012);
        gain.gain.setValueAtTime(.045, now + duration / 1000 * .72);
        gain.gain.linearRampToValueAtTime(.001, now + duration / 1000 * .88);
        oscillator.connect(gain).connect(song.context.destination);
        oscillator.start(now);
        oscillator.stop(now + duration / 1000 * .9);
        song.oscillator = oscillator;
      } catch (_) {}
    }
    song.index = (song.index + 1) % melody.length;
    song.timer = window.setTimeout(playNote, duration);
  }
  function startRingtone() {
    if (song.playing) return;
    song.playing = true;
    song.index = 0;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio && !song.context) song.context = new Audio();
      if (song.context && song.context.state === 'suspended') song.context.resume().catch(() => {});
    } catch (_) {}
    playNote();
    announce('Рингтон воспроизводится. Нажмите OK, чтобы остановить.');
  }
  function stopRingtone() {
    song.playing = false;
    window.clearTimeout(song.timer);
    if (song.oscillator) {
      try { song.oscillator.stop(); } catch (_) {}
      song.oscillator = null;
    }
    render();
  }
  function handleKey(key) {
    if (key === 'home') { openScreen('home'); return; }
    if (key === 'escape') { if (screen !== 'home') openScreen(screen === 'menu' ? 'home' : 'menu'); return; }
    if (key === 'back') {
      if (screen === 'sms' && draft.length) {
        draft = draft.slice(0, -1);
        tapKey = null;
        render();
      } else if (screen !== 'home') openScreen(screen === 'menu' ? 'home' : 'menu');
      return;
    }
    if (key === 'select') {
      if (screen === 'home') openScreen('menu');
      else if (screen === 'menu') openScreen(modes[menuIndex]);
      else if (screen === 'snake') { startOrPauseSnake(); render(); }
      else if (screen === 'sms') saveDraft();
      else if (screen === 'ringtone') { song.playing ? stopRingtone() : startRingtone(); render(); }
      return;
    }
    if (/^[0-9*#]$/.test(key)) {
      if (screen === 'sms') multiTap(key);
      else if (screen === 'snake') {
        const directions = {2: 'up', 4: 'left', 6: 'right', 8: 'down'};
        if (directions[key]) turnSnake(directions[key]);
        else if (key === '5') startOrPauseSnake();
        render();
      } else if ((screen === 'home' || screen === 'menu') && ['1', '2', '3'].includes(key)) openScreen(modes[Number(key) - 1]);
      return;
    }
    if (['up', 'down', 'left', 'right'].includes(key)) {
      if (screen === 'menu') {
        menuIndex = (menuIndex + (key === 'up' || key === 'left' ? 2 : 1)) % 3;
        render();
      } else if (screen === 'snake') { turnSnake(key); render(); }
      else if (screen === 'home') openScreen('menu');
    }
  }
  function flashKey(key) {
    const button = document.querySelector(`[data-key='${key}']`);
    if (!button) return;
    button.classList.add('is-pressed');
    window.setTimeout(() => button.classList.remove('is-pressed'), 130);
  }
  document.addEventListener('click', event => {
    const keyButton = event.target.closest('button[data-key]');
    if (keyButton) { flashKey(keyButton.dataset.key); handleKey(keyButton.dataset.key); return; }
    const feature = event.target.closest('button[data-launch]');
    if (feature) openScreen(feature.dataset.launch, feature.dataset.launch === 'ringtone');
  });
  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const keyboard = {ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'select', Escape: 'escape', Backspace: 'back'};
    if (keyboard[event.key]) {
      event.preventDefault();
      flashKey(keyboard[event.key]);
      handleKey(keyboard[event.key]);
    } else if (event.key === ' ') {
      event.preventDefault();
      if (screen === 'sms') addCharacter(' ');
      else handleKey('select');
    } else if (/^[0-9*#]$/.test(event.key)) {
      event.preventDefault();
      flashKey(event.key);
      handleKey(event.key);
    } else if (screen === 'sms' && event.key.length === 1) {
      event.preventDefault();
      addCharacter(event.key);
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (song.playing) stopRingtone();
      if (snake.phase === 'playing') snake.phase = 'paused';
    }
  });

  resetSnake();
  updateFeatures();
  render();
  window.setInterval(render, 80);
})();
