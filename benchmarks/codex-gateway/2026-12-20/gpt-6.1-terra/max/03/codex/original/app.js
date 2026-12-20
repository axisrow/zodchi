(() => {
  'use strict';

  const canvas = document.querySelector('#lcd');
  const ctx = canvas.getContext('2d', { alpha: false });
  const announcement = document.querySelector('#phone-announcement');
  const modeButtons = [...document.querySelectorAll('.mode-card')];
  const panels = [...document.querySelectorAll('[data-panel]')];
  const modes = ['snake', 'sms', 'ringtone'];
  const modeNames = ['Змейка', 'Сообщения', 'Мелодия'];
  const smsInput = document.querySelector('#sms-input');
  const smsCount = document.querySelector('#sms-count');
  const smsFeedback = document.querySelector('#sms-feedback');
  const snakeButton = document.querySelector('#snake-action');
  const snakeStatus = document.querySelector('#snake-status');
  const bestScore = document.querySelector('#best-score');
  const ringtoneButton = document.querySelector('#ringtone-action');
  const ringtoneTime = document.querySelector('#ringtone-time');
  const ringtoneNote = document.querySelector('#ringtone-note');
  const barsContainer = document.querySelector('#visualizer-bars');

  const colors = { background: '#adbf91', dark: '#293e2a', medium: '#687e59', pale: '#9bae83' };
  const cols = 18;
  const rows = 10;
  let activeMode = 'snake';
  let view = 'feature';
  let menuIndex = 0;
  let smsUppercase = true;
  let lastTap = { key: '', time: 0, index: 0 };
  let smsSavedUntil = 0;
  let smsFeedbackTimer;

  function readStorage(key, fallback) {
    try { return localStorage.getItem(key) ?? fallback; } catch (_) { return fallback; }
  }
  function writeStorage(key, value) {
    try { localStorage.setItem(key, value); return true; } catch (_) { return false; }
  }
  function removeStorage(key) {
    try { localStorage.removeItem(key); } catch (_) { /* The phone still works for this session. */ }
  }
  function announce(message) {
    announcement.textContent = message;
  }
  function pad(number) { return String(number).padStart(2, '0'); }

  const snake = {
    body: [], food: { x: 13, y: 3 }, direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 }, turned: false, score: 0,
    best: Math.max(0, Number.parseInt(readStorage('nokia3310-best', '0'), 10) || 0),
    status: 'ready', timer: null, won: false
  };

  function resetSnake() {
    snake.body = [{ x: 7, y: 5 }, { x: 6, y: 5 }, { x: 5, y: 5 }, { x: 4, y: 5 }, { x: 4, y: 4 }, { x: 4, y: 3 }];
    snake.food = { x: 13, y: 3 };
    snake.direction = { x: 1, y: 0 };
    snake.nextDirection = { x: 1, y: 0 };
    snake.turned = false;
    snake.score = 0;
    snake.won = false;
  }

  function updateSnakeUI() {
    const labels = { ready: 'Начать игру', running: 'Пауза', paused: 'Продолжить', over: 'Играть снова' };
    const statuses = { ready: 'ГОТОВ К НОВОМУ РЕКОРДУ?', running: `СЕЙЧАС: ${pad(snake.score)} ОЧКОВ`, paused: 'ИГРА НА ПАУЗЕ', over: snake.won ? 'ПОБЕДА! ВСЁ ПОЛЕ ЗАПОЛНЕНО' : `ИГРА ОКОНЧЕНА · СЧЁТ ${pad(snake.score)}` };
    snakeButton.firstElementChild.textContent = labels[snake.status];
    snakeStatus.textContent = statuses[snake.status];
    bestScore.textContent = pad(snake.best);
  }

  function pauseSnake() {
    if (snake.status !== 'running') return;
    clearInterval(snake.timer);
    snake.timer = null;
    snake.status = 'paused';
    updateSnakeUI();
  }

  function toggleSnake() {
    if (snake.status === 'running') {
      pauseSnake();
      announce('Игра на паузе.');
    } else {
      if (snake.status === 'ready' || snake.status === 'over') resetSnake();
      snake.status = 'running';
      snake.timer = setInterval(snakeTick, 165);
      updateSnakeUI();
      announce('Игра началась. Управляйте стрелками или кнопками 2, 4, 6 и 8.');
    }
    renderLCD();
  }

  function placeFood() {
    const empty = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!snake.body.some(part => part.x === x && part.y === y)) empty.push({ x, y });
      }
    }
    if (!empty.length) return false;
    snake.food = empty[Math.floor(Math.random() * empty.length)];
    return true;
  }

  function finishSnake(won = false) {
    clearInterval(snake.timer);
    snake.timer = null;
    snake.status = 'over';
    snake.won = won;
    updateSnakeUI();
    announce(won ? `Победа! Счёт: ${snake.score}.` : `Игра окончена. Счёт: ${snake.score}.`);
    renderLCD();
  }

  function snakeTick() {
    snake.direction = snake.nextDirection;
    snake.turned = false;
    const head = { x: snake.body[0].x + snake.direction.x, y: snake.body[0].y + snake.direction.y };
    const eating = head.x === snake.food.x && head.y === snake.food.y;
    const bodyToCheck = eating ? snake.body : snake.body.slice(0, -1);
    if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || bodyToCheck.some(part => part.x === head.x && part.y === head.y)) {
      finishSnake();
      return;
    }
    snake.body.unshift(head);
    if (eating) {
      snake.score++;
      if (snake.score > snake.best) {
        snake.best = snake.score;
        writeStorage('nokia3310-best', String(snake.best));
      }
      if (!placeFood()) { finishSnake(true); return; }
      updateSnakeUI();
    } else {
      snake.body.pop();
    }
    renderLCD();
  }

  function steerSnake(x, y) {
    if (snake.status === 'ready' || snake.status === 'over') toggleSnake();
    if (snake.status !== 'running' || snake.turned) return;
    if (x === -snake.direction.x && y === -snake.direction.y) return;
    snake.nextDirection = { x, y };
    snake.turned = true;
  }

  const notes = [
    { name: 'E5', frequency: 659.25, duration: .18 },
    { name: 'D5', frequency: 587.33, duration: .18 },
    { name: 'F♯4', frequency: 369.99, duration: .36 },
    { name: 'G♯4', frequency: 415.30, duration: .36 },
    { name: 'C♯5', frequency: 554.37, duration: .18 },
    { name: 'B4', frequency: 493.88, duration: .18 },
    { name: 'D4', frequency: 293.66, duration: .36 },
    { name: 'E4', frequency: 329.63, duration: .36 },
    { name: 'B4', frequency: 493.88, duration: .18 },
    { name: 'A4', frequency: 440, duration: .18 },
    { name: 'C♯5', frequency: 554.37, duration: .36 },
    { name: 'E4', frequency: 329.63, duration: .36 },
    { name: 'A4', frequency: 440, duration: .72 }
  ];
  const totalDuration = notes.reduce((sum, note) => sum + note.duration, 0);
  const ringtone = { context: null, playing: false, oscillators: [], frame: null, startedAt: 0, elapsed: 0, current: -1 };
  const visualBars = notes.map((note) => {
    const bar = document.createElement('span');
    bar.style.setProperty('--bar-height', `${20 + Math.round((note.frequency - 290) / 370 * 73)}%`);
    barsContainer.appendChild(bar);
    return bar;
  });

  function updateRingtoneUI() {
    ringtoneButton.firstElementChild.textContent = ringtone.playing ? 'Остановить' : 'Слушать мелодию';
    ringtoneButton.lastElementChild.textContent = ringtone.playing ? '■' : '▶';
    const seconds = Math.min(4, Math.floor(ringtone.elapsed + .01));
    ringtoneTime.textContent = `00:${pad(seconds)} / 00:04`;
    ringtoneNote.textContent = ringtone.playing && ringtone.current >= 0 ? `НОТА ${notes[ringtone.current].name}` : (ringtone.elapsed > 0 ? 'ПРОИГРЫВАНИЕ ЗАВЕРШЕНО' : 'ГОТОВО К ПРОИГРЫВАНИЮ');
    visualBars.forEach((bar, index) => bar.classList.toggle('current', ringtone.playing && index === ringtone.current));
  }

  function stopRingtone(completed = false) {
    if (ringtone.frame) cancelAnimationFrame(ringtone.frame);
    ringtone.oscillators.forEach(oscillator => { try { oscillator.stop(); } catch (_) { /* Already stopped. */ } });
    ringtone.oscillators = [];
    ringtone.playing = false;
    ringtone.frame = null;
    ringtone.current = -1;
    ringtone.elapsed = completed ? Math.ceil(totalDuration) : 0;
    updateRingtoneUI();
    renderLCD();
  }

  function animateRingtone() {
    if (!ringtone.playing) return;
    ringtone.elapsed = Math.max(0, ringtone.context.currentTime - ringtone.startedAt);
    if (ringtone.elapsed >= totalDuration) {
      stopRingtone(true);
      announce('Мелодия закончилась.');
      return;
    }
    let cursor = 0;
    ringtone.current = notes.findIndex(note => {
      cursor += note.duration;
      return ringtone.elapsed < cursor;
    });
    updateRingtoneUI();
    renderLCD();
    ringtone.frame = requestAnimationFrame(animateRingtone);
  }

  function toggleRingtone() {
    if (ringtone.playing) {
      stopRingtone();
      announce('Мелодия остановлена.');
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) {
      ringtoneNote.textContent = 'ЗВУК НЕ ПОДДЕРЖИВАЕТСЯ БРАУЗЕРОМ';
      announce('К сожалению, этот браузер не поддерживает воспроизведение звука.');
      return;
    }
    try {
      ringtone.context = ringtone.context || new AudioContext();
      if (ringtone.context.state === 'suspended') ringtone.context.resume().catch(() => {});
      ringtone.startedAt = ringtone.context.currentTime + .04;
      ringtone.elapsed = 0;
      ringtone.playing = true;
      let start = ringtone.startedAt;
      notes.forEach(note => {
        const oscillator = ringtone.context.createOscillator();
        const gain = ringtone.context.createGain();
        oscillator.type = 'square';
        oscillator.frequency.setValueAtTime(note.frequency, start);
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.linearRampToValueAtTime(.045, start + .012);
        gain.gain.setValueAtTime(.045, start + note.duration - .035);
        gain.gain.exponentialRampToValueAtTime(.0001, start + note.duration - .008);
        oscillator.connect(gain);
        gain.connect(ringtone.context.destination);
        oscillator.start(start);
        oscillator.stop(start + note.duration);
        ringtone.oscillators.push(oscillator);
        start += note.duration;
      });
      updateRingtoneUI();
      announce('Играет классическая мелодия Nokia.');
      ringtone.frame = requestAnimationFrame(animateRingtone);
    } catch (_) {
      stopRingtone();
      ringtoneNote.textContent = 'НЕ УДАЛОСЬ ВОСПРОИЗВЕСТИ ЗВУК';
      announce('Не удалось воспроизвести звук.');
    }
  }

  function updateSms() {
    smsCount.textContent = smsInput.value.length;
    renderLCD();
  }

  function saveSms() {
    if (!smsInput.value.trim()) {
      smsFeedback.textContent = 'Сначала напиши сообщение';
      announce('Сначала напишите сообщение.');
    } else {
      const saved = writeStorage('nokia3310-draft', smsInput.value);
      smsFeedback.textContent = saved ? 'Черновик сохранён' : 'Черновик сохранён на время сеанса';
      smsSavedUntil = Date.now() + 1800;
      announce(smsFeedback.textContent);
      renderLCD();
      setTimeout(renderLCD, 1850);
    }
    clearTimeout(smsFeedbackTimer);
    smsFeedbackTimer = setTimeout(() => { smsFeedback.textContent = ''; }, 3000);
  }

  function clearSms() {
    smsInput.value = '';
    removeStorage('nokia3310-draft');
    lastTap.key = '';
    smsFeedback.textContent = '';
    updateSms();
    announce('Черновик очищен.');
  }

  const keyLetters = { '1': '.,?!1', '2': 'ABC2', '3': 'DEF3', '4': 'GHI4', '5': 'JKL5', '6': 'MNO6', '7': 'PQRS7', '8': 'TUV8', '9': 'WXYZ9', '0': ' 0' };
  function typeOnPhone(key) {
    if (key === '*') {
      smsInput.value = Array.from(smsInput.value).slice(0, -1).join('');
      lastTap.key = '';
    } else if (key === '#') {
      smsUppercase = !smsUppercase;
      lastTap.key = '';
      announce(smsUppercase ? 'Включены заглавные буквы.' : 'Включены строчные буквы.');
    } else if (keyLetters[key]) {
      const now = Date.now();
      const choices = smsUppercase ? keyLetters[key] : keyLetters[key].toLowerCase();
      const cycling = lastTap.key === key && now - lastTap.time < 900 && smsInput.value.length > 0;
      const index = cycling ? (lastTap.index + 1) % choices.length : 0;
      if (cycling) smsInput.value = smsInput.value.slice(0, -1) + choices[index];
      else if (smsInput.value.length < 160) smsInput.value += choices[index];
      else { lastTap.key = ''; return; }
      lastTap = { key, time: now, index };
    }
    smsFeedback.textContent = '';
    updateSms();
  }

  function setMode(mode) {
    if (!modes.includes(mode)) return;
    if (activeMode === 'snake') pauseSnake();
    if (ringtone.playing) stopRingtone();
    activeMode = mode;
    view = 'feature';
    menuIndex = modes.indexOf(mode);
    modeButtons.forEach(button => {
      const selected = button.dataset.mode === mode;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    panels.forEach(panel => { panel.hidden = panel.dataset.panel !== mode; });
    announce(`Режим: ${modeNames[menuIndex]}.`);
    renderLCD();
  }

  function openMenu() {
    if (view === 'menu') {
      view = 'feature';
    } else {
      pauseSnake();
      if (ringtone.playing) stopRingtone();
      menuIndex = modes.indexOf(activeMode);
      view = 'menu';
      announce('Меню телефона. Используйте кнопки вверх и вниз, затем нажмите центральную кнопку.');
    }
    renderLCD();
  }

  function handlePhoneKey(key) {
    if (key === 'back') { openMenu(); return; }
    if (view === 'menu') {
      if (key === 'up' || key === '2') menuIndex = (menuIndex + modes.length - 1) % modes.length;
      else if (key === 'down' || key === '8') menuIndex = (menuIndex + 1) % modes.length;
      else if (key === 'select') { setMode(modes[menuIndex]); return; }
      renderLCD();
      return;
    }
    if (key === 'select') {
      if (activeMode === 'snake') toggleSnake();
      else if (activeMode === 'sms') saveSms();
      else toggleRingtone();
      return;
    }
    if (activeMode === 'snake') {
      const directions = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0], '2': [0, -1], '4': [-1, 0], '6': [1, 0], '8': [0, 1] };
      if (directions[key]) steerSnake(...directions[key]);
    } else if (activeMode === 'sms' && (keyLetters[key] || key === '*' || key === '#')) {
      typeOnPhone(key);
    }
  }

  function text(value, x, y, options = {}) {
    ctx.fillStyle = options.color || colors.dark;
    ctx.font = `${options.bold === false ? '' : 'bold '}${options.size || 8}px monospace`;
    ctx.textAlign = options.align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function drawStatus() {
    ctx.fillStyle = colors.background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = colors.dark;
    for (let i = 0; i < 4; i++) ctx.fillRect(7 + i * 3, 14 - i * 2, 2, 3 + i * 2);
    ctx.fillRect(146, 6, 18, 9);
    ctx.fillRect(164, 9, 2, 3);
    ctx.fillStyle = colors.background;
    ctx.fillRect(148, 8, 14, 5);
    ctx.fillStyle = colors.dark;
    ctx.fillRect(149, 9, 10, 3);
    text('NOKIA', 87, 13, { size: 8, align: 'center' });
    ctx.fillStyle = colors.medium;
    ctx.fillRect(6, 19, 162, 1);
  }

  function drawFooter(left, right) {
    ctx.fillStyle = colors.medium;
    ctx.fillRect(6, 111, 162, 1);
    text(left, 7, 122, { size: 7 });
    text(right, 167, 122, { size: 7, align: 'right' });
  }

  function drawSnake() {
    text('ЗМЕЙКА', 7, 30, { size: 8 });
    text(`СЧЁТ ${pad(snake.score)}`, 167, 30, { size: 7, align: 'right' });
    const cell = 6, x0 = 33, y0 = 39;
    ctx.strokeStyle = colors.medium;
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 - 2.5, y0 - 2.5, cols * cell + 4, rows * cell + 4);
    ctx.fillStyle = colors.pale;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) ctx.fillRect(x0 + x * cell + 2, y0 + y * cell + 2, 1, 1);
    ctx.fillStyle = colors.dark;
    snake.body.forEach((part, index) => {
      const x = x0 + part.x * cell, y = y0 + part.y * cell;
      ctx.fillRect(x, y, 5, 5);
      if (index === 0) {
        ctx.fillStyle = colors.background;
        ctx.fillRect(x + 2, y + 1, 1, 1);
        ctx.fillStyle = colors.dark;
      }
    });
    const foodX = x0 + snake.food.x * cell, foodY = y0 + snake.food.y * cell;
    ctx.fillRect(foodX + 1, foodY, 3, 5);
    ctx.fillRect(foodX, foodY + 1, 5, 3);
    const message = { ready: 'НАЖМИ ИГРАТЬ', running: '', paused: 'ПАУЗА', over: snake.won ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА' }[snake.status];
    if (message) text(message, 87, 107, { size: 7, align: 'center' });
    drawFooter('C: МЕНЮ', snake.status === 'running' ? 'ПАУЗА' : (snake.status === 'paused' ? 'ДАЛЕЕ' : 'ИГРАТЬ'));
  }

  function wrapSms(value, maxWidth) {
    const lines = [''];
    for (const char of value) {
      if (char === '\n') { lines.push(''); continue; }
      const last = lines.length - 1;
      if (ctx.measureText(lines[last] + char).width > maxWidth) lines.push(char);
      else lines[last] += char;
    }
    return lines;
  }

  function drawSms() {
    text('НОВОЕ SMS', 7, 30, { size: 8 });
    text(`${smsInput.value.length}/160`, 167, 30, { size: 7, align: 'right' });
    ctx.fillStyle = colors.medium;
    ctx.fillRect(7, 35, 160, 1);
    ctx.font = 'bold 8px monospace';
    if (smsInput.value) {
      const lines = wrapSms(smsInput.value, 154).slice(-7);
      lines.forEach((line, index) => text(line, 9, 47 + index * 9, { size: 8 }));
      const lastLine = lines[lines.length - 1] || '';
      const cursorX = Math.min(163, 9 + ctx.measureText(lastLine).width + 1);
      ctx.fillStyle = colors.dark;
      ctx.fillRect(cursorX, 40 + (lines.length - 1) * 9, 4, 8);
    } else {
      text('НАПИШИ СООБЩЕНИЕ_', 9, 48, { size: 8, color: colors.medium });
    }
    if (Date.now() < smsSavedUntil) text('СОХРАНЕНО', 87, 105, { size: 7, align: 'center' });
    drawFooter('C: МЕНЮ', 'СОХРАНИТЬ');
  }

  function drawRingtone() {
    text('МЕЛОДИИ', 7, 30, { size: 8 });
    text('01/01', 167, 30, { size: 7, align: 'right' });
    text('NOKIA TUNE', 87, 46, { size: 10, align: 'center' });
    ctx.fillStyle = colors.medium;
    ctx.fillRect(13, 53, 148, 1);
    notes.forEach((note, index) => {
      const height = 7 + Math.round((note.frequency - 290) / 370 * 23);
      const x = 21 + index * 10;
      ctx.fillStyle = index === ringtone.current && ringtone.playing ? colors.dark : colors.medium;
      ctx.fillRect(x, 90 - height, 6, height);
      if (index === ringtone.current && ringtone.playing) ctx.fillRect(x - 1, 90 - height, 8, 2);
    });
    const second = Math.min(4, Math.floor(ringtone.elapsed + .01));
    text(`00:${pad(second)} / 00:04`, 87, 103, { size: 7, align: 'center' });
    drawFooter('C: МЕНЮ', ringtone.playing ? 'СТОП' : 'СЛУШАТЬ');
  }

  function drawMenu() {
    text('МЕНЮ', 7, 30, { size: 8 });
    text(`${pad(menuIndex + 1)}/03`, 167, 30, { size: 7, align: 'right' });
    const labels = ['ЗМЕЙКА', 'СООБЩЕНИЯ', 'МЕЛОДИЯ'];
    labels.forEach((label, index) => {
      const y = 39 + index * 20;
      if (index === menuIndex) {
        ctx.fillStyle = colors.dark;
        ctx.fillRect(8, y - 2, 158, 16);
      }
      text(`${pad(index + 1)}  ${label}`, 14, y + 9, { size: 8, color: index === menuIndex ? colors.background : colors.dark });
      if (index === menuIndex) text('>', 158, y + 9, { size: 8, align: 'right', color: colors.background });
    });
    text('↑ ↓  ВЫБЕРИ ПУНКТ', 87, 105, { size: 7, align: 'center' });
    drawFooter('НАЗАД', 'ВЫБРАТЬ');
  }

  function renderLCD() {
    ctx.imageSmoothingEnabled = false;
    drawStatus();
    if (view === 'menu') {
      drawMenu();
      canvas.setAttribute('aria-label', `Меню телефона. Выбрано: ${modeNames[menuIndex]}.`);
    } else if (activeMode === 'snake') {
      drawSnake();
      canvas.setAttribute('aria-label', `Экран телефона: Змейка. Счёт ${snake.score}. ${snake.status === 'running' ? 'Игра идёт.' : 'Нажмите центральную кнопку для игры.'}`);
    } else if (activeMode === 'sms') {
      drawSms();
      canvas.setAttribute('aria-label', `Экран телефона: новое SMS. Символов: ${smsInput.value.length} из 160.`);
    } else {
      drawRingtone();
      canvas.setAttribute('aria-label', `Экран телефона: Nokia Tune. ${ringtone.playing ? 'Мелодия играет.' : 'Нажмите центральную кнопку для прослушивания.'}`);
    }
  }

  modeButtons.forEach(button => button.addEventListener('click', () => setMode(button.dataset.mode)));
  document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => handlePhoneKey(button.dataset.key)));
  snakeButton.addEventListener('click', () => { if (view === 'menu') view = 'feature'; toggleSnake(); });
  ringtoneButton.addEventListener('click', () => { if (view === 'menu') view = 'feature'; toggleRingtone(); });
  document.querySelector('#save-sms').addEventListener('click', saveSms);
  document.querySelector('#clear-sms').addEventListener('click', clearSms);
  smsInput.addEventListener('input', () => { lastTap.key = ''; smsFeedback.textContent = ''; updateSms(); });
  document.addEventListener('keydown', event => {
    if (event.target instanceof HTMLTextAreaElement || event.target instanceof HTMLInputElement) return;
    const arrows = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (arrows[event.key] && (view === 'menu' || activeMode === 'snake')) {
      event.preventDefault();
      handlePhoneKey(arrows[event.key]);
    } else if (/^[0-9*#]$/.test(event.key)) {
      event.preventDefault();
      handlePhoneKey(event.key);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      handlePhoneKey('back');
    } else if ((event.key === ' ' || event.key === 'Enter') && !(event.target instanceof HTMLButtonElement) && !(event.target instanceof HTMLAnchorElement)) {
      event.preventDefault();
      handlePhoneKey('select');
    }
  });

  smsInput.value = readStorage('nokia3310-draft', '').slice(0, 160);
  resetSnake();
  updateSnakeUI();
  updateRingtoneUI();
  updateSms();
})();
