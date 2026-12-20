(() => {
  'use strict';

  const canvas = document.getElementById('screen');
  const ctx = canvas.getContext('2d');
  const smsInput = document.getElementById('sms-input');
  const announcer = document.getElementById('announcer');
  const guideTitle = document.getElementById('guide-title');
  const guideCopy = document.getElementById('guide-copy');
  const guideIndex = document.getElementById('guide-index');
  const phoneHint = document.querySelector('.phone-hint');
  const cards = [...document.querySelectorAll('.app-card')];
  const ink = '#293f2d';
  const paper = '#acbf88';
  const faint = '#8fa875';
  const names = ['snake', 'sms', 'ringtone'];
  const titles = ['ЗМЕЙКА', 'СООБЩЕНИЯ', 'РИНГТОН'];

  // A small original bitmap alphabet keeps every screen pixel sharp without a font download.
  const alphabet = {
    'А':'01110/10001/10001/11111/10001/10001/10001',
    'Б':'11111/10000/10000/11110/10001/10001/11110',
    'В':'11110/10001/10001/11110/10001/10001/11110',
    'Г':'11111/10000/10000/10000/10000/10000/10000',
    'Д':'00111/01001/01001/01001/10001/11111/10001',
    'Е':'11111/10000/10000/11110/10000/10000/11111',
    'Ё':'01010/00000/11111/10000/11110/10000/11111',
    'Ж':'10101/10101/01110/00100/01110/10101/10101',
    'З':'11110/00001/00001/01110/00001/00001/11110',
    'И':'10001/10011/10011/10101/11001/11001/10001',
    'Й':'01010/00100/10001/10011/10101/11001/10001',
    'К':'10001/10010/10100/11000/10100/10010/10001',
    'Л':'00111/01001/01001/01001/01001/01001/10001',
    'М':'10001/11011/10101/10101/10001/10001/10001',
    'Н':'10001/10001/10001/11111/10001/10001/10001',
    'О':'01110/10001/10001/10001/10001/10001/01110',
    'П':'11111/10001/10001/10001/10001/10001/10001',
    'Р':'11110/10001/10001/11110/10000/10000/10000',
    'С':'01111/10000/10000/10000/10000/10000/01111',
    'Т':'11111/00100/00100/00100/00100/00100/00100',
    'У':'10001/10001/10001/01111/00001/00001/11110',
    'Ф':'00100/01110/10101/10101/01110/00100/00100',
    'Х':'10001/10001/01010/00100/01010/10001/10001',
    'Ц':'10010/10010/10010/10010/10010/11111/00001',
    'Ч':'10001/10001/10001/01111/00001/00001/00001',
    'Ш':'10001/10001/10001/10101/10101/10101/11111',
    'Щ':'10100/10100/10100/10100/10100/11111/00001',
    'Ъ':'11000/01000/01000/01110/01001/01001/01110',
    'Ы':'10001/10001/10001/11101/10101/10101/11101',
    'Ь':'10000/10000/10000/11110/10001/10001/11110',
    'Э':'11110/00001/00001/01111/00001/00001/11110',
    'Ю':'10010/10101/10101/11101/10101/10101/10010',
    'Я':'01111/10001/10001/01111/00101/01001/10001',
    'A':'01110/10001/10001/11111/10001/10001/10001',
    'B':'11110/10001/10001/11110/10001/10001/11110',
    'C':'01111/10000/10000/10000/10000/10000/01111',
    'D':'11110/10001/10001/10001/10001/10001/11110',
    'E':'11111/10000/10000/11110/10000/10000/11111',
    'F':'11111/10000/10000/11110/10000/10000/10000',
    'G':'01111/10000/10000/10111/10001/10001/01111',
    'H':'10001/10001/10001/11111/10001/10001/10001',
    'I':'11111/00100/00100/00100/00100/00100/11111',
    'J':'00111/00010/00010/00010/10010/10010/01100',
    'K':'10001/10010/10100/11000/10100/10010/10001',
    'L':'10000/10000/10000/10000/10000/10000/11111',
    'M':'10001/11011/10101/10101/10001/10001/10001',
    'N':'10001/11001/10101/10011/10001/10001/10001',
    'O':'01110/10001/10001/10001/10001/10001/01110',
    'P':'11110/10001/10001/11110/10000/10000/10000',
    'Q':'01110/10001/10001/10001/10101/10010/01101',
    'R':'11110/10001/10001/11110/10100/10010/10001',
    'S':'01111/10000/10000/01110/00001/00001/11110',
    'T':'11111/00100/00100/00100/00100/00100/00100',
    'U':'10001/10001/10001/10001/10001/10001/01110',
    'V':'10001/10001/10001/10001/10001/01010/00100',
    'W':'10001/10001/10001/10101/10101/10101/01010',
    'X':'10001/10001/01010/00100/01010/10001/10001',
    'Y':'10001/10001/01010/00100/00100/00100/00100',
    'Z':'11111/00001/00010/00100/01000/10000/11111',
    '0':'01110/10001/10011/10101/11001/10001/01110',
    '1':'00100/01100/00100/00100/00100/00100/01110',
    '2':'01110/10001/00001/00010/00100/01000/11111',
    '3':'11110/00001/00001/01110/00001/00001/11110',
    '4':'00010/00110/01010/10010/11111/00010/00010',
    '5':'11111/10000/10000/11110/00001/00001/11110',
    '6':'01110/10000/10000/11110/10001/10001/01110',
    '7':'11111/00001/00010/00100/01000/01000/01000',
    '8':'01110/10001/10001/01110/10001/10001/01110',
    '9':'01110/10001/10001/01111/00001/00001/01110',
    '.':'00000/00000/00000/00000/00000/00110/00110',
    ',':'00000/00000/00000/00000/00110/00110/00100',
    ':':'00000/00110/00110/00000/00110/00110/00000',
    ';':'00000/00110/00110/00000/00110/00110/00100',
    '!':'00100/00100/00100/00100/00100/00000/00100',
    '?':'01110/10001/00001/00010/00100/00000/00100',
    '-':'00000/00000/00000/11111/00000/00000/00000',
    '_':'00000/00000/00000/00000/00000/00000/11111',
    '/':'00001/00010/00010/00100/01000/01000/10000',
    '+':'00000/00100/00100/11111/00100/00100/00000',
    '#':'01010/11111/01010/01010/11111/01010/00000',
    '*':'00000/10101/01110/11111/01110/10101/00000',
    '>':'10000/01000/00100/00010/00100/01000/10000',
    '@':'01110/10001/10111/10101/10111/10000/01111',
    '(':'00010/00100/01000/01000/01000/00100/00010',
    ')':'01000/00100/00010/00010/00010/00100/01000',
    '=':'00000/00000/11111/00000/11111/00000/00000',
    "'":'00100/00100/00010/00000/00000/00000/00000',
    '"':'01010/01010/00000/00000/00000/00000/00000',
    ' ':'00000/00000/00000/00000/00000/00000/00000'
  };
  const glyphs = Object.fromEntries(Object.entries(alphabet).map(([key, rows]) => [key, rows.split('/')]));

  let mode = 'snake';
  let selected = 0;
  let smsFinished = false;
  let multiTap = null;
  let best = 0;
  try { best = Number(localStorage.getItem('nokia3310-best')) || 0; } catch (_) { /* Storage is optional. */ }

  const snake = { body: [], direction: { x: 1, y: 0 }, next: { x: 1, y: 0 }, food: { x: 15, y: 6 }, score: 0, status: 'ready', timer: null };
  const tone = { context: null, sources: [], timer: null, frame: null, playing: false, start: 0, duration: 0, note: -1, token: 0 };
  const tune = [
    ['E5', 659.25, .16], ['D5', 587.33, .16], ['F#4', 369.99, .28], ['G#4', 415.30, .28],
    ['C#5', 554.37, .16], ['B4', 493.88, .16], ['D4', 293.66, .28], ['E4', 329.63, .28],
    ['B4', 493.88, .16], ['A4', 440.00, .16], ['C#4', 277.18, .28], ['E4', 329.63, .28], ['A4', 440.00, .48]
  ];
  const smsKeys = { '1': '.,?!1', '2': 'АБВГ2', '3': 'ДЕЁЖЗ3', '4': 'ИЙКЛ4', '5': 'МНОП5', '6': 'РСТУ6', '7': 'ФХЦЧ7', '8': 'ШЩЪЫ8', '9': 'ЬЭЮЯ9', '0': ' 0', '#': '.,!?-@#' };

  function pixelText(value, x, y, color = ink, scale = 1) {
    ctx.fillStyle = color;
    let position = x;
    for (const char of String(value).toUpperCase()) {
      const rows = glyphs[char] || glyphs['?'];
      for (let row = 0; row < 7; row++) {
        for (let col = 0; col < 5; col++) {
          if (rows[row][col] === '1') ctx.fillRect(position + col * scale, y + row * scale, scale, scale);
        }
      }
      position += 6 * scale;
    }
  }

  function centered(value, y, color = ink, scale = 1) {
    pixelText(value, Math.round((132 - (String(value).length * 6 - 1) * scale) / 2), y, color, scale);
  }

  function line(y, x = 4, width = 124) {
    ctx.fillStyle = ink;
    for (let i = x; i < x + width; i += 2) ctx.fillRect(i, y, 1, 1);
  }

  function frame() {
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 132, 96);
    ctx.fillStyle = ink;
    // Signal and battery, drawn as pixels instead of external icons.
    for (let i = 0; i < 4; i++) ctx.fillRect(4 + i * 3, 8 - i * 2, 2, 2 + i * 2);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.strokeRect(115.5, 2.5, 11, 6);
    ctx.fillRect(127, 4, 2, 3);
    ctx.fillRect(117, 4, 7, 3);
    const now = new Date();
    const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    centered(clock, 2);
    line(11);
  }

  function footer(left, right = 'МЕНЮ') {
    line(84);
    pixelText(left, 4, 88);
    pixelText(right, 128 - (right.length * 6 - 1), 88);
  }

  function drawMenu() {
    pixelText('МЕНЮ', 5, 16);
    pixelText('03', 115, 16);
    titles.forEach((title, index) => {
      const y = 28 + index * 17;
      if (index === selected) {
        ctx.fillStyle = ink;
        ctx.fillRect(4, y - 2, 124, 13);
        pixelText('>', 8, y, paper);
        pixelText(title, 20, y, paper);
      } else {
        pixelText(title, 20, y);
      }
    });
    footer('ВЫБРАТЬ', '');
  }

  function drawSnake() {
    pixelText(`СЧЕТ ${String(snake.score).padStart(2, '0')}`, 5, 16);
    pixelText(`РЕК ${String(best).padStart(2, '0')}`, 80, 16);
    const x = 16, y = 28, cell = 5;
    ctx.strokeStyle = ink;
    ctx.strokeRect(x - 2.5, y - 2.5, 104, 54);
    ctx.fillStyle = faint;
    for (let gridX = 0; gridX < 20; gridX++) {
      for (let gridY = 0; gridY < 10; gridY++) ctx.fillRect(x + gridX * cell + 2, y + gridY * cell + 2, 1, 1);
    }
    ctx.fillStyle = ink;
    snake.body.forEach((part, index) => {
      ctx.fillRect(x + part.x * cell, y + part.y * cell, 4, 4);
      if (index === 0) {
        ctx.fillStyle = paper;
        ctx.fillRect(x + part.x * cell + 2, y + part.y * cell + 1, 1, 1);
        ctx.fillStyle = ink;
      }
    });
    ctx.fillRect(x + snake.food.x * cell + 1, y + snake.food.y * cell, 2, 4);
    ctx.fillRect(x + snake.food.x * cell, y + snake.food.y * cell + 1, 4, 2);
    if (snake.status === 'over' || snake.status === 'won') {
      ctx.fillStyle = paper;
      ctx.fillRect(25, 43, 82, 20);
      ctx.strokeStyle = ink;
      ctx.strokeRect(24.5, 42.5, 83, 21);
      centered(snake.status === 'won' ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА', 49);
    } else if (snake.status === 'paused') {
      ctx.fillStyle = paper;
      ctx.fillRect(43, 44, 46, 16);
      ctx.strokeStyle = ink;
      ctx.strokeRect(42.5, 43.5, 47, 17);
      centered('ПАУЗА', 48);
    }
    const action = snake.status === 'running' ? 'ПАУЗА' : snake.status === 'paused' ? 'ДАЛЕЕ' : snake.status === 'over' || snake.status === 'won' ? 'ЗАНОВО' : 'НАЧАТЬ';
    footer(action);
  }

  function wrapSms(value) {
    const lines = [''];
    for (const char of value.toUpperCase()) {
      if (char === '\n') { lines.push(''); continue; }
      if (lines[lines.length - 1].length >= 20) lines.push('');
      lines[lines.length - 1] += char;
    }
    return lines;
  }

  function drawSms() {
    if (smsFinished) {
      pixelText('СООБЩЕНИЕ', 5, 16);
      ctx.strokeStyle = ink;
      ctx.strokeRect(52.5, 30.5, 27, 18);
      ctx.fillStyle = ink;
      for (let i = 0; i < 10; i++) {
        ctx.fillRect(54 + i, 33 + Math.floor(i / 2), 1, 1);
        ctx.fillRect(77 - i, 33 + Math.floor(i / 2), 1, 1);
      }
      centered('ГОТОВО!', 56);
      centered('СОХРАНЕНО ЗДЕСЬ', 69);
      footer('ПРАВИТЬ');
      return;
    }
    pixelText('НОВОЕ SMS', 5, 16);
    pixelText(`${String(smsInput.value.length).padStart(3, '0')}/160`, 85, 16);
    line(26);
    if (!smsInput.value) {
      pixelText('НАПИШИТЕ', 6, 34, faint);
      pixelText('СООБЩЕНИЕ...', 6, 44, faint);
    } else {
      const lines = wrapSms(smsInput.value);
      const beforeCursor = wrapSms(smsInput.value.slice(0, smsInput.selectionStart));
      let cursorRow = beforeCursor.length - 1;
      let cursorColumn = beforeCursor[cursorRow].length;
      if (cursorColumn >= 20) { cursorRow++; cursorColumn = 0; }
      while (lines.length <= cursorRow) lines.push('');
      const firstVisibleRow = Math.max(0, cursorRow - 4);
      lines.slice(firstVisibleRow, firstVisibleRow + 5).forEach((text, index) => pixelText(text, 6, 30 + index * 10));
      if (Math.floor(Date.now() / 500) % 2 === 0) {
        ctx.fillStyle = ink;
        ctx.fillRect(6 + cursorColumn * 6, 30 + (cursorRow - firstVisibleRow) * 10, 4, 7);
      }
    }
    footer('ГОТОВО');
  }

  function drawRingtone() {
    pixelText('NOKIA TUNE', 5, 16);
    ctx.fillStyle = ink;
    // Music note and a row of animated, blocky meters.
    ctx.fillRect(13, 33, 3, 20);
    ctx.fillRect(16, 33, 11, 3);
    ctx.fillRect(24, 33, 3, 16);
    ctx.fillRect(8, 49, 8, 5);
    ctx.fillRect(19, 45, 8, 5);
    const heights = [9, 15, 23, 31, 19, 27, 13, 22, 11];
    for (let i = 0; i < heights.length; i++) {
      let h = heights[i];
      if (tone.playing) h = 6 + ((heights[i] + Math.max(0, tone.note) * (i % 3 + 3)) % 28);
      for (let b = 0; b < Math.floor(h / 4); b++) ctx.fillRect(39 + i * 9, 63 - b * 4, 5, 3);
    }
    centered(tone.playing && tone.note >= 0 ? `НОТА ${tune[tone.note][0]}` : 'КЛАССИКА 2000', 73);
    footer(tone.playing ? 'СТОП' : 'СЛУШАТЬ');
  }

  function render() {
    frame();
    if (mode === 'menu') drawMenu();
    else if (mode === 'snake') drawSnake();
    else if (mode === 'sms') drawSms();
    else drawRingtone();
    const labels = {
      menu: `Меню телефона. Выбрано: ${titles[selected]}.`,
      snake: `Змейка. Счёт ${snake.score}. Рекорд ${best}. ${snake.status === 'running' ? 'Игра идёт.' : snake.status === 'paused' ? 'Пауза.' : snake.status === 'over' ? 'Игра окончена.' : 'Нажмите выбрать, чтобы начать.'}`,
      sms: `Составление SMS. ${smsInput.value.length} из 160 символов.`,
      ringtone: `Классический рингтон Nokia Tune. ${tone.playing ? 'Воспроизводится.' : 'Нажмите выбрать, чтобы слушать.'}`
    };
    canvas.setAttribute('aria-label', labels[mode]);
  }

  function announce(message) {
    announcer.textContent = '';
    window.setTimeout(() => { announcer.textContent = message; }, 10);
  }

  function updateGuide() {
    cards.forEach((card, index) => {
      const active = index === selected;
      card.classList.toggle('active', active);
      card.setAttribute('aria-pressed', String(active));
    });
    guideIndex.textContent = `0${selected + 1} / 03`;
    if (mode === 'menu') {
      guideTitle.textContent = 'Главное меню';
      guideCopy.textContent = 'Выберите приложение боковыми кнопками со стрелками и нажмите синюю кнопку. Или выберите его в списке выше.';
    } else if (mode === 'snake') {
      guideTitle.textContent = 'Готовы побить рекорд?';
      guideCopy.textContent = 'Нажмите синюю кнопку, чтобы начать. Управляйте змейкой клавишами 2, 4, 6, 8 или стрелками на клавиатуре.';
    } else if (mode === 'sms') {
      guideTitle.textContent = 'Передайте привет';
      guideCopy.textContent = 'Нажмите на экран и печатайте или набирайте буквы кнопками телефона. Повторное нажатие меняет букву, ✱ удаляет символ. SMS останется здесь.';
    } else {
      guideTitle.textContent = 'Узнали с первых нот?';
      guideCopy.textContent = 'Нажмите синюю кнопку и послушайте Nokia Tune. Пиксельный визуализатор оживёт вместе с мелодией.';
    }
    const hint = mode === 'sms' ? 'НАЖМИТЕ НА ЭКРАН, ЧТОБЫ ПЕЧАТАТЬ' : mode === 'menu' ? 'СТРЕЛКИ — ВЫБОР, СИНЯЯ КНОПКА — ОК' : 'НАЖМИТЕ СИНЮЮ КНОПКУ, ЧТОБЫ НАЧАТЬ';
    phoneHint.innerHTML = '<span class="hint-dot"></span> ' + hint;
  }

  function resetSnake() {
    window.clearTimeout(snake.timer);
    snake.body = [{ x: 8, y: 4 }, { x: 7, y: 4 }, { x: 6, y: 4 }, { x: 5, y: 4 }, { x: 5, y: 5 }, { x: 5, y: 6 }];
    snake.direction = { x: 1, y: 0 };
    snake.next = { x: 1, y: 0 };
    snake.food = { x: 15, y: 6 };
    snake.score = 0;
    snake.status = 'ready';
  }

  function scheduleSnake() {
    window.clearTimeout(snake.timer);
    snake.timer = window.setTimeout(tickSnake, Math.max(80, 165 - snake.score * 4));
  }

  function tickSnake() {
    if (mode !== 'snake' || snake.status !== 'running') return;
    snake.direction = { ...snake.next };
    const head = { x: snake.body[0].x + snake.direction.x, y: snake.body[0].y + snake.direction.y };
    const eating = head.x === snake.food.x && head.y === snake.food.y;
    const collisionBody = eating ? snake.body : snake.body.slice(0, -1);
    if (head.x < 0 || head.x >= 20 || head.y < 0 || head.y >= 10 || collisionBody.some(part => part.x === head.x && part.y === head.y)) {
      snake.status = 'over';
      announce(`Игра окончена. Счёт: ${snake.score}.`);
      render();
      return;
    }
    snake.body.unshift(head);
    if (eating) {
      snake.score++;
      if (snake.score > best) {
        best = snake.score;
        try { localStorage.setItem('nokia3310-best', String(best)); } catch (_) { /* The game works without storage. */ }
      }
      const free = [];
      for (let y = 0; y < 10; y++) for (let x = 0; x < 20; x++) {
        if (!snake.body.some(part => part.x === x && part.y === y)) free.push({ x, y });
      }
      if (!free.length) {
        snake.status = 'won';
        announce('Победа! Всё поле заполнено.');
        render();
        return;
      }
      snake.food = free[Math.floor(Math.random() * free.length)];
    } else snake.body.pop();
    render();
    scheduleSnake();
  }

  function changeDirection(x, y) {
    if (snake.status !== 'running') return;
    if (snake.direction.x === -x && snake.direction.y === -y) return;
    snake.next = { x, y };
  }

  function toggleSnake() {
    if (snake.status === 'running') {
      snake.status = 'paused';
      window.clearTimeout(snake.timer);
      announce('Пауза.');
    } else {
      if (snake.status === 'over' || snake.status === 'won') resetSnake();
      snake.status = 'running';
      announce('Игра началась.');
      scheduleSnake();
    }
    render();
  }

  function stopTone(finished = false) {
    tone.token++;
    window.clearTimeout(tone.timer);
    window.cancelAnimationFrame(tone.frame);
    tone.sources.forEach(source => { try { source.stop(); } catch (_) { /* Already stopped. */ } });
    tone.sources = [];
    const wasPlaying = tone.playing;
    tone.playing = false;
    tone.note = -1;
    if (wasPlaying && !finished) announce('Мелодия остановлена.');
    if (mode === 'ringtone') render();
  }

  function animateTone() {
    if (!tone.playing || !tone.context) return;
    const elapsed = tone.context.currentTime - tone.start;
    let edge = 0;
    let note = 0;
    for (let i = 0; i < tune.length; i++) {
      edge += tune[i][2];
      if (elapsed < edge) { note = i; break; }
      note = i;
    }
    tone.note = note;
    render();
    tone.frame = window.requestAnimationFrame(animateTone);
  }

  async function playTone() {
    if (tone.playing) { stopTone(); return; }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) { announce('Браузер не поддерживает воспроизведение звука.'); guideCopy.textContent = 'Этот браузер не поддерживает воспроизведение звука.'; return; }
    const token = ++tone.token;
    try {
      tone.context = tone.context || new AudioContext();
      if (tone.context.state === 'suspended') await tone.context.resume();
      if (token !== tone.token || mode !== 'ringtone') return;
      tone.playing = true;
      tone.start = tone.context.currentTime + 0.04;
      let offset = 0;
      tune.forEach(([, frequency, duration]) => {
        const oscillator = tone.context.createOscillator();
        const gain = tone.context.createGain();
        oscillator.type = 'square';
        oscillator.frequency.value = frequency;
        const start = tone.start + offset;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.045, start + 0.01);
        gain.gain.setValueAtTime(0.045, start + duration * 0.75);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration - 0.01);
        oscillator.connect(gain);
        gain.connect(tone.context.destination);
        oscillator.start(start);
        oscillator.stop(start + duration);
        tone.sources.push(oscillator);
        offset += duration;
      });
      tone.duration = offset;
      tone.timer = window.setTimeout(() => stopTone(true), (offset + 0.08) * 1000);
      announce('Играет Nokia Tune.');
      animateTone();
    } catch (_) {
      stopTone(true);
      guideCopy.textContent = 'Не удалось включить звук. Проверьте настройки звука в браузере.';
      announce('Не удалось включить звук.');
    }
  }

  function openApp(app) {
    if (!names.includes(app)) return;
    window.clearTimeout(snake.timer);
    stopTone(true);
    if (app === 'snake') resetSnake();
    mode = app;
    selected = names.indexOf(app);
    smsFinished = false;
    multiTap = null;
    smsInput.classList.toggle('enabled', mode === 'sms');
    smsInput.tabIndex = mode === 'sms' ? 0 : -1;
    if (mode !== 'sms') smsInput.blur();
    updateGuide();
    render();
    announce(`${titles[selected]}.`);
  }

  function openMenu() {
    window.clearTimeout(snake.timer);
    stopTone(true);
    mode = 'menu';
    multiTap = null;
    smsInput.classList.remove('enabled');
    smsInput.tabIndex = -1;
    smsInput.blur();
    updateGuide();
    render();
    announce('Меню телефона.');
  }

  function insertSmsKey(key) {
    if (smsFinished) smsFinished = false;
    const choices = smsKeys[key];
    if (!choices) return;
    const now = Date.now();
    const start = smsInput.selectionStart;
    const end = smsInput.selectionEnd;
    const canCycle = multiTap && multiTap.key === key && now - multiTap.time < 1000 && start === end && start === multiTap.position + 1;
    if (canCycle) {
      const next = (multiTap.choice + 1) % choices.length;
      smsInput.setRangeText(choices[next], multiTap.position, multiTap.position + 1, 'end');
      multiTap = { key, time: now, choice: next, position: multiTap.position };
    } else if (smsInput.value.length - (end - start) < 160) {
      smsInput.setRangeText(choices[0], start, end, 'end');
      multiTap = { key, time: now, choice: 0, position: start };
    }
    render();
  }

  function deleteSms() {
    smsFinished = false;
    const start = smsInput.selectionStart;
    const end = smsInput.selectionEnd;
    if (start !== end) smsInput.setRangeText('', start, end, 'end');
    else if (start > 0) smsInput.setRangeText('', start - 1, start, 'end');
    multiTap = null;
    render();
  }

  function selectAction() {
    if (mode === 'menu') openApp(names[selected]);
    else if (mode === 'snake') toggleSnake();
    else if (mode === 'sms') {
      if (smsFinished) {
        smsFinished = false;
        smsInput.focus();
      } else if (smsInput.value.trim()) {
        smsFinished = true;
        smsInput.blur();
        announce('Сообщение готово и осталось на этом экране.');
      } else {
        smsInput.focus();
        announce('Сначала напишите сообщение.');
      }
      multiTap = null;
      render();
    } else playTone();
  }

  function handleKey(key) {
    if (key === 'back') { openMenu(); return; }
    if (key === 'select') { selectAction(); return; }
    if (mode === 'menu') {
      if (key === 'up' || key === '2') selected = (selected + names.length - 1) % names.length;
      else if (key === 'down' || key === '8') selected = (selected + 1) % names.length;
      else if (['1', '3'].includes(key)) { openApp(names[Number(key) - 1]); return; }
      updateGuide();
      render();
    } else if (mode === 'snake') {
      if (key === 'up' || key === '2') changeDirection(0, -1);
      else if (key === 'down' || key === '8') changeDirection(0, 1);
      else if (key === 'left' || key === '4') changeDirection(-1, 0);
      else if (key === 'right' || key === '6') changeDirection(1, 0);
      else if (key === '5') toggleSnake();
    } else if (mode === 'sms') {
      if (key === '*') deleteSms();
      else if (smsKeys[key]) insertSmsKey(key);
    }
  }

  document.querySelectorAll('[data-key]').forEach(button => button.addEventListener('click', () => handleKey(button.dataset.key)));
  cards.forEach(card => card.addEventListener('click', () => openApp(card.dataset.app)));
  canvas.addEventListener('click', () => { if (mode !== 'sms') selectAction(); });
  smsInput.addEventListener('input', () => { multiTap = null; smsFinished = false; render(); });
  smsInput.addEventListener('select', render);
  smsInput.addEventListener('keyup', render);
  smsInput.addEventListener('click', render);
  smsInput.addEventListener('focus', () => { if (smsFinished) { smsFinished = false; render(); } });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { event.preventDefault(); openMenu(); return; }
    if (event.target === smsInput) return;
    const directions = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
    if (directions[event.key]) { event.preventDefault(); handleKey(directions[event.key]); return; }
    const focusedControl = event.target instanceof Element && event.target.closest('button, a');
    if ((event.key === 'Enter' || (event.key === ' ' && mode !== 'sms')) && !focusedControl) { event.preventDefault(); selectAction(); return; }
    if (mode === 'sms' && event.key === 'Backspace') { event.preventDefault(); deleteSms(); return; }
    if (mode === 'sms' && event.key.length === 1 && !(focusedControl && event.key === ' ') && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      if (smsFinished) smsFinished = false;
      const start = smsInput.selectionStart, end = smsInput.selectionEnd;
      if (smsInput.value.length - (end - start) < 160) smsInput.setRangeText(event.key, start, end, 'end');
      multiTap = null;
      render();
      return;
    }
    if (/^[0-9*#]$/.test(event.key)) { event.preventDefault(); handleKey(event.key); }
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && mode === 'snake' && snake.status === 'running') {
      snake.status = 'paused';
      window.clearTimeout(snake.timer);
      render();
    }
  });

  resetSnake();
  updateGuide();
  render();
  window.setInterval(() => { if (mode === 'sms' || mode === 'menu') render(); }, 500);
})();
