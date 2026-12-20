(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const canvas = $('lcd');
  const ctx = canvas.getContext('2d');
  const paper = '#b6c984', ink = '#293d29', dim = '#7d9359';
  const features = ['snake', 'sms', 'tone'];
  const modeButtons = [...document.querySelectorAll('.mode-button')];
  const phone = document.querySelector('.phone');
  const phoneKeys = new Map([...phone.querySelectorAll('button[data-key]')].map(button => [button.dataset.key, button]));
  const status = { home: '00 / ОЖИДАНИЕ', menu: '00 / МЕНЮ', snake: '01 / ЗМЕЙКА', sms: '02 / SMS', tone: '03 / РИНГТОН' };
  const screenNames = { home: 'Nokia 3310, экран ожидания', menu: 'Меню телефона', snake: 'Игровое поле Змейки', sms: 'Черновик SMS на экране', tone: 'Визуализатор Nokia Tune на экране' };
  let mode = 'home';
  let menuIndex = 0;

  const glyphs = {
    A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30], C:[14,17,16,16,16,17,14], D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16], G:[14,17,16,23,17,17,14], H:[17,17,17,31,17,17,17], I:[31,4,4,4,4,4,31], J:[7,2,2,2,18,18,12], K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31], M:[17,27,21,21,17,17,17], N:[17,25,21,19,17,17,17], O:[14,17,17,17,17,17,14], P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17], S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4], U:[17,17,17,17,17,17,14], V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,27,17], X:[17,17,10,4,10,17,17], Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
    0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14], 2:[14,17,1,2,4,8,31], 3:[30,1,1,14,1,1,30], 4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30], 6:[14,16,16,30,17,17,14], 7:[31,1,2,4,8,8,8], 8:[14,17,17,14,17,17,14], 9:[14,17,17,15,1,1,14],
    Б:[31,16,16,30,17,17,30], Г:[31,16,16,16,16,16,16], Д:[14,10,10,10,18,31,17], Ё:[10,0,31,16,30,16,31], Ж:[21,21,14,4,14,21,21], И:[17,17,19,21,25,17,17], Й:[10,4,17,19,21,25,17], Л:[7,9,9,9,9,9,17], П:[31,17,17,17,17,17,17], У:[17,17,17,15,1,1,14], Ф:[4,14,21,21,14,4,4], Ц:[18,18,18,18,18,31,1], Ч:[17,17,17,15,1,1,1], Ш:[21,21,21,21,21,21,31], Щ:[21,21,21,21,21,31,1], Ъ:[24,8,8,14,9,9,14], Ы:[17,17,17,29,21,21,29], Ь:[16,16,16,30,17,17,30], Э:[14,17,1,15,1,17,14], Ю:[18,21,21,29,21,21,18], Я:[15,17,17,15,5,9,17],
    ' ':[0,0,0,0,0,0,0], '.':[0,0,0,0,0,0,1], ',':[0,0,0,0,0,1,2], '!':[1,1,1,1,1,0,1], '?':[14,17,1,2,4,0,4], ':':[0,1,0,0,1,0,0], '-':[0,0,0,7,0,0,0], '/':[1,1,2,4,8,16,16], '↑':[4,14,21,4,4,4,4], '↓':[4,4,4,4,21,14,4]
  };
  const aliases = { А:'A', В:'B', Е:'E', З:'3', К:'K', М:'M', Н:'H', О:'O', Р:'P', С:'C', Т:'T', Х:'X' };
  const widths = { ' ':3, '.':1, ',':2, '!':1, ':':1, '-':3 };
  const patterns = value => Array.from(String(value).toUpperCase(), char => {
    const key = aliases[char] || char;
    return [glyphs[key] || glyphs['?'], widths[key] || 5];
  });
  const lineWidth = items => Math.max(0, items.reduce((sum, item) => sum + item[1] + 1, 0) - 1);

  function box(x, y, w, h, color = ink) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  function letters(value, x, y, align = 'left', scale = 1, color = ink) {
    const items = patterns(value);
    const width = lineWidth(items) * scale;
    let left = Math.round(x - (align === 'center' ? width / 2 : align === 'right' ? width : 0));
    ctx.fillStyle = color;
    for (const [rows, cols] of items) {
      rows.forEach((row, yy) => {
        for (let xx = 0; xx < cols; xx++) {
          if (row & (1 << (cols - xx - 1))) ctx.fillRect(left + xx * scale, y + yy * scale, scale, scale);
        }
      });
      left += (cols + 1) * scale;
    }
  }
  function indicators() {
    for (let i = 0; i < 4; i++) box(4 + i * 3, 10 - i * 2, 2, 2 + i * 2);
    box(68, 3, 11, 8);
    box(79, 5, 2, 4);
    box(69, 4, 9, 6, paper);
    for (let i = 0; i < 3; i++) box(70 + i * 3, 5, 2, 4);
  }
  function draw() {
    box(0, 0, canvas.width, canvas.height, paper);
    if (mode === 'snake') return drawSnake();
    if (mode === 'sms') return drawSms();
    if (mode === 'tone') return drawTone();
    indicators();
    if (mode === 'menu') {
      ['ЗМЕЙКА', 'SMS', 'РИНГТОН'].forEach((name, i) => {
        const y = 14 + i * 11;
        if (menuIndex === i) { box(3, y - 1, 78, 9); box(6, y + 3, 2, 2, paper); }
        letters(name, 12, y, 'left', 1, i === menuIndex ? paper : ink);
      });
    } else {
      letters('NOKIA', 42, 13, 'center', 2);
      letters('3310', 42, 29, 'center');
      box(4, 38, 76, 1, dim);
      letters('МЕНЮ', 42, 40, 'center');
    }
  }

  function read(key) { try { return localStorage.getItem('nokia3310.' + key); } catch { return null; } }
  function store(key, value) { try { localStorage.setItem('nokia3310.' + key, value); } catch {} }
  const two = n => String(n).padStart(2, '0');

  // Snake: a logical grid drawn directly into the 84 by 48 LCD.
  const field = { x: 3, y: 12, size: 3, cols: 26, rows: 11 };
  const vectors = { up: [0,-1], down: [0,1], left: [-1,0], right: [1,0] };
  const numberDirections = { 2: 'up', 4: 'left', 6: 'right', 8: 'down' };
  let snake = [], direction = vectors.right, turn = null, food = null;
  let score = 0, best = Math.max(0, Number(read('best')) || 0), phase = 'ready', snakeTimer = 0;
  const snakeAction = $('snake-action');
  const sameCell = (a, b) => a.x === b.x && a.y === b.y;
  function snakeHud() {
    $('snake-score').textContent = two(score);
    $('snake-best').textContent = two(best);
    snakeAction.textContent = { ready: 'Старт', playing: 'Пауза', paused: 'Продолжить', over: 'Заново', won: 'Заново' }[phase];
    $('snake-note').textContent = { ready: 'Собирайте точки, не задевая стены и хвост.', playing: '', paused: 'Игра на паузе.', over: 'Столкновение. Попробуйте ещё раз!', won: 'Всё поле занято. Победа!' }[phase];
    $('snake-note').hidden = phase === 'playing';
  }
  function clearSnakeTimer() { clearInterval(snakeTimer); snakeTimer = 0; }
  function resetSnake() {
    clearSnakeTimer();
    snake = [8, 7, 6, 5].map(x => ({ x, y: 5 }));
    direction = vectors.right;
    turn = null;
    food = { x: 16, y: 5 };
    score = 0;
    phase = 'ready';
    snakeHud();
  }
  function clockSnake() {
    clearSnakeTimer();
    snakeTimer = setInterval(tickSnake, Math.max(68, 163 - score * 5));
  }
  function putFood() {
    const empty = [];
    for (let y = 0; y < field.rows; y++) {
      for (let x = 0; x < field.cols; x++) {
        if (!snake.some(part => part.x === x && part.y === y)) empty.push({ x, y });
      }
    }
    food = empty.length ? empty[Math.floor(Math.random() * empty.length)] : null;
  }
  function tickSnake() {
    if (mode !== 'snake' || phase !== 'playing') return;
    if (turn) { direction = turn; turn = null; }
    const head = { x: snake[0].x + direction[0], y: snake[0].y + direction[1] };
    const eats = food && sameCell(head, food);
    const hitsTail = snake.some((part, i) => (eats || i < snake.length - 1) && sameCell(part, head));
    if (head.x < 0 || head.x >= field.cols || head.y < 0 || head.y >= field.rows || hitsTail) {
      phase = 'over';
      clearSnakeTimer();
      snakeHud();
    } else {
      snake.unshift(head);
      if (eats) {
        score++;
        if (score > best) { best = score; store('best', best); }
        putFood();
        if (!food) { phase = 'won'; clearSnakeTimer(); } else clockSnake();
        snakeHud();
      } else snake.pop();
    }
    draw();
  }
  function toggleSnake() {
    if (phase === 'playing') { phase = 'paused'; clearSnakeTimer(); }
    else {
      if (phase === 'over' || phase === 'won') resetSnake();
      phase = 'playing';
      clockSnake();
    }
    snakeHud();
    draw();
  }
  function steer(key) {
    if (phase !== 'ready' && phase !== 'playing') return;
    const next = vectors[key];
    if (!turn && next !== direction && (next[0] !== -direction[0] || next[1] !== -direction[1])) turn = next;
    if (phase === 'ready') toggleSnake();
  }
  function drawSnake() {
    const { x, y, size } = field;
    letters('СЧ ' + two(score), 3, 1);
    letters('РЕК ' + two(best), 81, 1, 'right');
    box(1, 10, 82, 1, dim); box(1, 46, 82, 1, dim);
    box(1, 11, 1, 35, dim); box(82, 11, 1, 35, dim);
    snake.forEach(part => box(x + part.x * size, y + part.y * size, size, size));
    const head = snake[0];
    if (head) box(x + head.x * size + 1 + direction[0], y + head.y * size + 1 + direction[1], 1, 1, paper);
    if (food) {
      const fx = x + food.x * size, fy = y + food.y * size;
      box(fx + 1, fy, 1, 3); box(fx, fy + 1, 3, 1);
    }
    if (phase !== 'playing') {
      const title = { ready: 'ЗМЕЙКА', paused: 'ПАУЗА', over: 'КОНЕЦ', won: 'ПОБЕДА' }[phase];
      const hint = { ready: 'СТАРТ', paused: 'ДАЛЕЕ', over: 'ЗАНОВО', won: 'ЗАНОВО' }[phase];
      box(14, 15, 56, 23, ink); box(15, 16, 54, 21, paper);
      letters(title, 42, 18, 'center'); letters(hint, 42, 28, 'center');
    }
  }

  // The text box and the multi-tap keypad edit the same local draft.
  const smsText = $('sms-text');
  const maxSms = smsText.maxLength;
  const groups = { 0: ' ', 1: '.,?!', 2: 'АБВГ', 3: 'ДЕЁЖЗ', 4: 'ИЙКЛ', 5: 'МНОП', 6: 'РСТУ', 7: 'ФХЦЧ', 8: 'ШЩЪЫ', 9: 'ЬЭЮЯ' };
  smsText.value = (read('sms') || '').slice(0, maxSms);
  let uppercase = true, tap = null, tapTimer = 0;
  function commitTap() { clearTimeout(tapTimer); tap = null; }
  function updateSms(save = true) {
    $('sms-count').textContent = smsText.value.length + ' / ' + maxSms;
    $('sms-clear').disabled = !smsText.value;
    if (save) store('sms', smsText.value);
    if (mode === 'sms') draw();
  }
  function eraseSms() {
    commitTap();
    const a = smsText.selectionStart, b = smsText.selectionEnd;
    if (a !== b) smsText.setRangeText('', a, b, 'end');
    else if (a > 0) {
      const last = Array.from(smsText.value.slice(0, a)).pop();
      smsText.setRangeText('', a - last.length, a, 'end');
    }
    updateSms();
  }
  function typeOnPhone(key) {
    if (key === '#') { commitTap(); uppercase = !uppercase; draw(); return; }
    if (key === '*') { eraseSms(); return; }
    const group = groups[key];
    if (!group) return;
    const a = smsText.selectionStart, b = smsText.selectionEnd;
    const now = performance.now();
    const repeat = tap && tap.key === key && a === tap.start + 1 && a === b && now - tap.time < 760;
    let index = 0, start = a;
    if (repeat) { index = (tap.index + 1) % group.length; start = tap.start; }
    else if (smsText.value.length - (b - a) >= maxSms) return;
    commitTap();
    const char = uppercase ? group[index] : group[index].toLowerCase();
    smsText.setRangeText(char, start, b, 'end');
    if (key !== '0') {
      tap = { key, index, start, time: now };
      tapTimer = setTimeout(() => { commitTap(); if (mode === 'sms') draw(); }, 760);
    }
    updateSms();
  }
  function drawSms() {
    const value = smsText.value;
    letters('SMS', 3, 1);
    letters(value.length + '/' + maxSms, 81, 1, 'right');
    box(3, 9, 78, 1, dim);
    if (!value) {
      letters('ТЕКСТ...', 7, 14, 'left', 1, dim);
      box(3, 14, 1, 7);
    } else {
      const wrap = input => input.split('\n').flatMap(line => line.match(/.{1,13}/gu) || ['']);
      const rows = wrap(value);
      const before = wrap(value.slice(0, smsText.selectionStart));
      const row = before.length - 1;
      const first = Math.max(0, row - 2);
      rows.slice(first, first + 3).forEach((line, i) => letters(line, 3, 11 + i * 8));
      const caret = Math.min(81, 3 + (before[row] ? lineWidth(patterns(before[row])) + 1 : 0));
      box(caret, 11 + (row - first) * 8, 1, 7, tap ? dim : ink);
    }
    box(3, 37, 78, 1, dim);
    letters('ГОТОВО', 42, 40, 'center');
    letters(uppercase ? '↑' : '↓', 80, 40, 'right');
  }

  // One note timeline drives the Web Audio voices and both visualizers.
  const tune = [[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],[71,1],[69,1],[61,2],[64,2],[69,4]];
  let tuneLength = 0;
  const notes = tune.map(([pitch, beats]) => {
    const note = { pitch, start: tuneLength, duration: beats * .174 };
    tuneLength += note.duration;
    return note;
  });
  const loopLength = tuneLength + .58;
  const chart = $('tone-chart'), toneAction = $('tone-action');
  const bars = notes.map(note => {
    const bar = document.createElement('span');
    bar.style.setProperty('--height', (29 + (note.pitch - 61) * 4.4) + '%');
    chart.appendChild(bar);
    return bar;
  });
  let audio, bus, toneTimer = 0, frame = 0, tonePlaying = false;
  let audioStart = 0, wallStart = 0, nextLoop = 0, tonePosition = 0, noteIndex = -1;
  const voices = new Set();
  function setNote(index) {
    noteIndex = index;
    bars.forEach((bar, i) => {
      bar.classList.toggle('on-note', i === index);
      bar.classList.toggle('played', i < index);
    });
    $('tone-step').textContent = two(index + 1) + ' / ' + two(notes.length);
  }
  function scheduleTune() {
    if (!bus || audio.state === 'closed') return;
    const now = audio.currentTime;
    if (nextLoop < now - loopLength) nextLoop += Math.floor((now - nextLoop) / loopLength) * loopLength;
    while (nextLoop < now + .23) {
      for (const note of notes) {
        const when = nextLoop + note.start;
        if (when < now - .02) continue;
        const start = Math.max(when, now);
        const voice = audio.createOscillator();
        const envelope = audio.createGain();
        voice.type = 'square';
        voice.frequency.value = 440 * 2 ** ((note.pitch - 69) / 12);
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(.11, start + .009);
        envelope.gain.setValueAtTime(.09, start + note.duration * .74);
        envelope.gain.linearRampToValueAtTime(0, start + note.duration * .94);
        voice.connect(envelope); envelope.connect(bus);
        voices.add(voice);
        voice.onended = () => { voices.delete(voice); voice.disconnect(); envelope.disconnect(); };
        voice.start(start); voice.stop(start + note.duration);
      }
      nextLoop += loopLength;
    }
  }
  function toneUi() {
    toneAction.setAttribute('aria-pressed', String(tonePlaying));
    $('tone-action-text').textContent = tonePlaying ? 'Стоп' : 'Играть';
  }
  function animateTone() {
    if (!tonePlaying || mode !== 'tone') return;
    const elapsed = bus && audio.state === 'running' ? audio.currentTime - audioStart : (performance.now() - wallStart) / 1000;
    tonePosition = Math.max(0, elapsed) % loopLength;
    const index = notes.findIndex(note => tonePosition >= note.start && tonePosition < note.start + note.duration);
    if (index !== noteIndex) setNote(index);
    chart.style.setProperty('--progress', 100 * Math.min(1, tonePosition / tuneLength) + '%');
    draw();
    frame = requestAnimationFrame(animateTone);
  }
  function stopTone() {
    tonePlaying = false;
    clearInterval(toneTimer);
    cancelAnimationFrame(frame);
    if (bus) { bus.disconnect(); bus = null; }
    for (const voice of voices) { try { voice.stop(); } catch {} }
    voices.clear();
    tonePosition = 0;
    chart.style.setProperty('--progress', '0%');
    setNote(-1);
    toneUi();
    if (mode === 'tone') draw();
  }
  function toggleTone() {
    if (tonePlaying) { stopTone(); return; }
    tonePlaying = true;
    wallStart = performance.now();
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (Audio) {
        audio = audio || new Audio();
        audio.resume().catch(() => {});
        bus = audio.createGain();
        bus.gain.value = .58;
        bus.connect(audio.destination);
        audioStart = audio.currentTime + .04;
        nextLoop = audioStart;
        scheduleTune();
        toneTimer = setInterval(scheduleTune, 90);
      }
    } catch { if (bus) { bus.disconnect(); bus = null; } }
    toneUi();
    animateTone();
  }
  function drawTone() {
    letters('NOKIA TUNE', 42, 2, 'center');
    box(4, 11, 76, 1, dim);
    notes.forEach((note, i) => {
      const h = 6 + Math.round((note.pitch - 61) * .8);
      box(4 + i * 6, 32 - h, 4, h, i === noteIndex || i < noteIndex ? ink : dim);
      if (i === noteIndex) box(4 + i * 6, 31 - h, 4, 1);
    });
    box(4, 35, 76, 2, dim);
    box(4, 35, Math.min(76, Math.floor(76 * tonePosition / tuneLength)), 2);
    letters(tonePlaying ? 'СТОП' : 'ИГРАТЬ', 42, 40, 'center');
  }

  function syncMode() {
    const active = features.includes(mode);
    $('idle-panel').hidden = active;
    $('mode-index').hidden = active;
    $('menu-back').hidden = !active;
    modeButtons.forEach((button, i) => {
      const feature = button.dataset.mode;
      button.setAttribute('aria-pressed', String(mode === feature));
      button.classList.toggle('is-cursor', mode === 'menu' && menuIndex === i);
      $(feature + '-panel').hidden = mode !== feature;
    });
    $('stage-mode').textContent = status[mode];
    canvas.setAttribute('aria-label', screenNames[mode]);
    draw();
  }
  function go(next) {
    if (mode === next) return;
    if (mode === 'snake') clearSnakeTimer();
    if (mode === 'tone') stopTone();
    if (mode === 'sms') commitTap();
    mode = next;
    const index = features.indexOf(next);
    if (index >= 0) menuIndex = index;
    if (next === 'snake') resetSnake();
    syncMode();
  }
  function back() { go(mode === 'menu' || mode === 'home' ? 'home' : 'menu'); }
  function press(key) {
    const button = phoneKeys.get(key);
    if (button) {
      button.classList.add('is-pressed');
      setTimeout(() => button.classList.remove('is-pressed'), 110);
    }
    if (key === 'select') {
      if (mode === 'home') go('menu');
      else if (mode === 'menu') go(features[menuIndex]);
      else if (mode === 'snake') toggleSnake();
      else if (mode === 'tone') toggleTone();
      else back();
      return;
    }
    if (key === 'clear') {
      if (mode === 'sms' && smsText.value) eraseSms(); else back();
      return;
    }
    const arrow = Object.hasOwn(vectors, key);
    if (mode === 'home' || mode === 'menu') {
      if (/^[1-3]$/.test(key)) go(features[Number(key) - 1]);
      else if (arrow) {
        if (mode === 'home') go('menu');
        else {
          menuIndex = (menuIndex + (key === 'up' || key === 'left' ? -1 : 1) + features.length) % features.length;
          syncMode();
        }
      }
    } else if (mode === 'snake') {
      const dir = arrow ? key : numberDirections[key];
      if (dir) steer(dir);
      else if (key === '5') toggleSnake();
    } else if (mode === 'sms') {
      if (arrow) {
        commitTap();
        const shift = { left: -1, right: 1, up: -13, down: 13 }[key];
        const caret = Math.max(0, Math.min(smsText.value.length, smsText.selectionStart + shift));
        smsText.setSelectionRange(caret, caret);
        draw();
      } else typeOnPhone(key);
    }
  }

  phone.addEventListener('click', event => {
    const button = event.target.closest('button[data-key]');
    if (button) press(button.dataset.key);
  });
  modeButtons.forEach(button => button.addEventListener('click', event => {
    const next = button.dataset.mode;
    go(next);
    if (next === 'snake') snakeAction.focus({ preventScroll: true });
    else if (next === 'tone') toneAction.focus({ preventScroll: true });
    else if (event.detail === 0) smsText.focus({ preventScroll: true });
  }));
  $('menu-back').addEventListener('click', () => { go('menu'); modeButtons[menuIndex].focus({ preventScroll: true }); });
  snakeAction.addEventListener('click', () => {
    toggleSnake();
    if (phase === 'playing' && matchMedia('(max-width: 920px)').matches && canvas.getBoundingClientRect().top < 0) {
      document.querySelector('.stage').scrollIntoView({ block: 'start' });
    }
  });
  document.querySelectorAll('[data-direction]').forEach(button => button.addEventListener('click', () => steer(button.dataset.direction)));
  toneAction.addEventListener('click', toggleTone);
  smsText.addEventListener('input', () => { commitTap(); updateSms(); });
  smsText.addEventListener('pointerdown', commitTap);
  for (const event of ['keyup', 'click', 'select']) smsText.addEventListener(event, () => { if (mode === 'sms') draw(); });
  $('sms-clear').addEventListener('click', () => { commitTap(); smsText.value = ''; updateSms(); });

  const arrows = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return;
    const key = event.key;
    if (key === 'Escape' && mode !== 'home') { event.preventDefault(); if (!event.repeat) back(); return; }
    if (event.target instanceof Element && event.target.closest('input, textarea, [contenteditable]')) return;
    if (key === 'Enter' || key === ' ') {
      if (event.target instanceof Element && event.target.closest('button')) return;
      event.preventDefault();
      if (!event.repeat) press('select');
    } else if (arrows[key] && mode !== 'tone') {
      event.preventDefault();
      press(arrows[key]);
    } else if (/^[0-9*#]$/.test(key) && mode !== 'tone') {
      event.preventDefault();
      if (!event.repeat || mode === 'snake') press(key);
    } else if (key === 'Backspace' && mode === 'sms') {
      event.preventDefault();
      eraseSms();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    if (mode === 'snake' && phase === 'playing') toggleSnake();
    if (tonePlaying) stopTone();
  });
  updateSms(false);
  syncMode();
})();
