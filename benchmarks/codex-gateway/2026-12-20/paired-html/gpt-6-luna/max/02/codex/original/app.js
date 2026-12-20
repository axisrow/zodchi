(() => {
  const screen = document.querySelector('#phone-screen');
  const screenContext = screen.getContext('2d');
  const modeContent = document.querySelector('#mode-content');
  const modeTabs = [...document.querySelectorAll('.mode-tab')];
  const modes = ['home', 'snake', 'sms', 'tone'];
  const modeNames = { home: 'Главная', snake: 'Змейка', sms: 'SMS', tone: 'Рингтон' };
  const keys = {
    '1': ['.', ',', '?', '!', '1'],
    '2': [...'АБВГ'],
    '3': [...'ДЕЁЖЗ'],
    '4': [...'ИЙКЛ'],
    '5': [...'МНОП'],
    '6': [...'РСТУ'],
    '7': [...'ФХЦЧ'],
    '8': [...'ШЩЪЫ'],
    '9': [...'ЬЭЮЯ'],
    '0': [' '],
    '*': ['+', '-', '*', '/']
  };

  let activeMode = 'home';
  let menuIndex = 0;
  let smsRecipient = '+7 900 000-00-00';
  let smsText = '';
  let smsStatus = '';
  let smsStatusType = '';
  let lastMultiTap = null;
  let multiTapTimer = 0;
  let audioContext = null;
  let toneTimer = 0;
  let tonePlaying = false;
  let toneIndex = 0;
  let toneEpoch = 0;
  let snakeTimer = 0;
  let nextDirection = { x: 1, y: 0 };
  let snake = [];
  let food = { x: 16, y: 4 };
  let snakeScore = 0;
  let snakeStarted = false;
  let snakePaused = false;
  let snakeOver = false;

  const melody = [
    { note: 'E5', frequency: 659.25, duration: 0.22, height: 55 },
    { note: 'D5', frequency: 587.33, duration: 0.22, height: 47 },
    { note: 'F♯4', frequency: 369.99, duration: 0.39, height: 32 },
    { note: 'G♯4', frequency: 415.30, duration: 0.39, height: 37 },
    { note: 'C♯5', frequency: 554.37, duration: 0.22, height: 45 },
    { note: 'B4', frequency: 493.88, duration: 0.22, height: 41 },
    { note: 'D4', frequency: 293.66, duration: 0.39, height: 25 },
    { note: 'E4', frequency: 329.63, duration: 0.39, height: 29 },
    { note: 'B4', frequency: 493.88, duration: 0.22, height: 41 },
    { note: 'A4', frequency: 440.00, duration: 0.22, height: 35 },
    { note: 'C♯4', frequency: 277.18, duration: 0.39, height: 23 },
    { note: 'E4', frequency: 329.63, duration: 0.39, height: 29 },
    { note: 'A4', frequency: 440.00, duration: 0.65, height: 35 }
  ];

  function lcdText(text, x, y, size = 5, color = '#3e503a') {
    screenContext.fillStyle = color;
    screenContext.font = `bold ${size}px monospace`;
    screenContext.textBaseline = 'top';
    screenContext.fillText(String(text), x, y, 81 - x);
  }

  function drawLcdBase() {
    screenContext.clearRect(0, 0, 84, 48);
    screenContext.fillStyle = '#c6d39a';
    screenContext.fillRect(0, 0, 84, 48);
    screenContext.fillStyle = 'rgba(63, 81, 49, .08)';
    for (let y = 2; y < 48; y += 4) screenContext.fillRect(0, y, 84, 1);
    screenContext.fillStyle = '#647b4f';
    screenContext.fillRect(4, 4, 2, 1);
    screenContext.fillRect(7, 3, 2, 2);
    screenContext.fillRect(10, 2, 2, 3);
    screenContext.strokeStyle = '#63794c';
    screenContext.lineWidth = 1;
    screenContext.strokeRect(72.5, 2.5, 8, 5);
    screenContext.fillStyle = '#63794c';
    screenContext.fillRect(81, 4, 2, 2);
    screenContext.fillRect(74, 4, 5, 2);
  }

  function wrapLine(text, max = 24) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const lines = [];
    let line = '';
    words.forEach((word) => {
      if (!line && word.length > max) {
        for (let i = 0; i < word.length; i += max) lines.push(word.slice(i, i + max));
      } else if ((line ? line.length + 1 : 0) + word.length > max) {
        lines.push(line);
        line = word;
      } else {
        line += `${line ? ' ' : ''}${word}`;
      }
    });
    if (line) lines.push(line);
    return lines;
  }

  function drawHomeScreen() {
    drawLcdBase();
    lcdText('NOKIA 3310', 5, 12, 6);
    screenContext.fillStyle = '#657a50';
    screenContext.fillRect(4, 20, 76, 1);
    lcdText('Добро пожаловать!', 5, 24, 5);
    lcdText('Время вспомнить.', 5, 32, 5);
    lcdText('Меню', 5, 41, 5);
    lcdText('Имена', 62, 41, 5);
  }

  function drawSmsScreen() {
    drawLcdBase();
    lcdText('НОВОЕ СООБЩЕНИЕ', 4, 10, 5);
    screenContext.fillStyle = '#657a50';
    screenContext.fillRect(4, 17, 76, 1);
    lcdText(smsRecipient ? `Кому: ${smsRecipient}` : 'Кому:', 4, 20, 4.5);
    const rows = wrapLine(smsText || 'Введите текст...', 25).slice(0, 3);
    rows.forEach((row, index) => lcdText(row, 4, 28 + index * 6, 4.5, smsText ? '#344a35' : '#71815c'));
    if (smsStatusType === 'sent') lcdText('✓ ГОТОВО К ОТПРАВКЕ', 4, 42, 4, '#46613d');
    else lcdText('0/160', 62, 42, 4.5);
  }

  function drawSnakeScreen() {
    drawLcdBase();
    lcdText(`ЗМЕЙКА  ${String(snakeScore).padStart(2, '0')}`, 4, 1, 5);
    screenContext.fillStyle = '#7d8f5e';
    screenContext.fillRect(0, 8, 84, 1);
    screenContext.fillStyle = 'rgba(82, 102, 61, .10)';
    for (let x = 0; x <= 84; x += 4) screenContext.fillRect(x, 9, 1, 39);
    for (let y = 9; y <= 48; y += 4) screenContext.fillRect(0, y, 84, 1);
    if (snakeStarted) {
      screenContext.fillStyle = '#425b3b';
      snake.forEach((part, index) => {
        screenContext.fillRect(part.x * 4 + 1, part.y * 4 + 10, 3, 3);
        if (index === 0) {
          screenContext.fillStyle = '#344b34';
          screenContext.fillRect(part.x * 4 + 2, part.y * 4 + 11, 1, 1);
          screenContext.fillStyle = '#425b3b';
        }
      });
      screenContext.fillStyle = '#78834e';
      screenContext.fillRect(food.x * 4 + 1, food.y * 4 + 10, 3, 3);
      if (snakePaused || snakeOver) {
        screenContext.fillStyle = 'rgba(198, 211, 154, .9)';
        screenContext.fillRect(15, 20, 54, 13);
        lcdText(snakeOver ? 'ИГРА ОКОНЧЕНА' : 'ПАУЗА', 20, 24, 5);
      }
    } else {
      const message = snakeOver ? 'ИГРА ОКОНЧЕНА' : snakePaused ? 'ПАУЗА' : 'НАЖМИТЕ ВЫБОР';
      lcdText(message, 17, 25, 5);
      lcdText(snakeOver ? 'СНОВА?' : 'СТАРТ', 32, 33, 5);
    }
  }

  function drawToneScreen() {
    drawLcdBase();
    lcdText('РИНГТОН 01', 5, 11, 5.5);
    screenContext.fillStyle = '#657a50';
    screenContext.fillRect(4, 19, 76, 1);
    const startX = 5;
    const barGap = 5.7;
    melody.forEach((item, index) => {
      const h = Math.round(item.height / 15);
      screenContext.fillStyle = tonePlaying && index === toneIndex ? '#344b35' : '#748655';
      screenContext.fillRect(startX + index * barGap, 39 - h, 3, h);
    });
    lcdText(tonePlaying ? melody[toneIndex].note : 'NOKIA TUNE', 5, 40, 5);
    lcdText(tonePlaying ? '♫' : '▶', 74, 40, 5.5);
  }

  function drawScreen() {
    if (activeMode === 'snake') drawSnakeScreen();
    else if (activeMode === 'sms') drawSmsScreen();
    else if (activeMode === 'tone') drawToneScreen();
    else drawHomeScreen();
    const description = activeMode === 'sms' ? `Экран SMS. ${smsText || 'Новое сообщение'}` : `Пиксельный экран Nokia 3310, режим ${modeNames[activeMode]}`;
    screen.setAttribute('aria-label', description);
  }

  function homeMarkup() {
    return `
      <p class="mode-eyebrow">МЕНЮ / 00:01</p>
      <div class="home-welcome"><small>ДОБРО ПОЖАЛОВАТЬ</small><strong>Снова на связи.</strong></div>
      <div class="quick-list">
        <button class="quick-item" type="button" data-open-mode="snake"><span class="quick-icon">〰</span><span class="quick-text"><strong>Змейка</strong><small>Побейте свой рекорд</small></span><span class="quick-arrow">→</span></button>
        <button class="quick-item" type="button" data-open-mode="sms"><span class="quick-icon">✉</span><span class="quick-text"><strong>Сообщения</strong><small>160 символов — целая история</small></span><span class="quick-arrow">→</span></button>
        <button class="quick-item" type="button" data-open-mode="tone"><span class="quick-icon">♫</span><span class="quick-text"><strong>Рингтон</strong><small>Узнаете с первых нот</small></span><span class="quick-arrow">→</span></button>
      </div>
      <div class="tiny-hint"><kbd>↑</kbd><kbd>↓</kbd><span>или выберите пункт выше</span></div>`;
  }

  function snakeMarkup() {
    const label = snakeOver ? 'Играть снова' : snakePaused && snakeStarted ? 'Продолжить' : snakeStarted ? 'Пауза' : 'Начать игру';
    return `
      <div class="snake-score-row">
        <div><p class="mode-eyebrow">АРКАДА / 01</p><h3 class="mode-heading">Змейка</h3></div>
        <div class="score-box"><span>СЧЁТ</span><strong>${String(snakeScore).padStart(2, '0')}</strong></div>
      </div>
      <p class="mode-description">Собирайте точки, растите и не кусайте собственный хвост.</p>
      <div class="snake-board${snakeStarted ? ' running' : ''}"><div class="snake-board-art" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div><canvas class="snake-preview" width="84" height="48" aria-label="Поле игры Змейка"></canvas></div>
      <div class="snake-actions"><button type="button" class="primary-action" data-action="snake-toggle">${snakePaused && snakeStarted && !snakeOver ? '▶' : snakeStarted && !snakeOver ? 'Ⅱ' : '▶'} <span>${label}</span></button><button type="button" class="secondary-action" data-action="snake-reset">Сбросить</button></div>
      <p class="snake-instructions"><strong>Управление:</strong> стрелки на телефоне или клавиши ← ↑ → ↓. На старте нажмите «Выбрать».</p>`;
  }

  function smsMarkup() {
    const remaining = Math.max(0, 160 - smsText.length);
    return `
      <div class="tone-title-row"><div><p class="mode-eyebrow">СООБЩЕНИЯ / НАПИСАТЬ</p><h3 class="mode-heading">Новое SMS</h3></div><span class="tune-chip">GSM / 160</span></div>
      <div class="sms-fields">
        <label class="field-label" for="sms-recipient"><span>КОМУ</span><span>ПОЛУЧАТЕЛЬ</span></label>
        <input id="sms-recipient" class="recipient-input" type="tel" value="${escapeHtml(smsRecipient)}" autocomplete="off" aria-label="Номер получателя">
        <label class="field-label" for="sms-text" style="margin-top: 12px"><span>СООБЩЕНИЕ</span><span>НАБЕРИТЕ ТЕКСТ</span></label>
        <textarea id="sms-text" class="sms-textarea" maxlength="160" placeholder="Привет! Ты где?" aria-label="Текст SMS">${escapeHtml(smsText)}</textarea>
        <div class="sms-help-row"><span>Пробелы тоже считаются</span><span class="sms-counter">${remaining}<span> / 160</span></span></div>
        <div class="sms-bottom"><button type="button" class="primary-action" data-action="send-sms" ${smsText.trim() ? '' : 'disabled'}><span>➤</span> Отправить</button><span class="sms-status ${smsStatusType}">${escapeHtml(smsStatus)}</span></div>
        <p class="sms-hardware-hint">Набирайте с экрана или жмите цифры телефона: <strong>2 = АБВГ</strong>, <strong>3 = ДЕЁЖЗ</strong>…</p>
      </div>`;
  }

  function toneMarkup() {
    const bars = melody.map((note, index) => `<span class="tone-note${tonePlaying && index === toneIndex ? ' is-playing' : ''}" style="--bar-height:${note.height}px"></span>`).join('');
    const currentNote = tonePlaying ? melody[toneIndex].note : '♪';
    return `
      <div class="tone-title-row"><div><p class="mode-eyebrow">ЗВУК / НОМЕР 01</p><h3 class="mode-heading">Nokia Tune</h3></div><span class="tune-chip">MONO / 3310</span></div>
      <p class="mode-description">Знакомая мелодия в исполнении прямо из динамика вашего браузера.</p>
      <div class="tone-visual${tonePlaying ? ' is-playing' : ''}" aria-label="Визуализация нот Nokia Tune"><div class="tone-progress"></div><div class="tone-notes">${bars}</div><div class="tone-labels"><span>E5</span><span>F♯4</span><span>C♯5</span><span>A4</span></div></div>
      <div class="tone-controls"><button type="button" class="primary-action" data-action="tone-toggle">${tonePlaying ? '<span class="pause-icon"></span> Остановить' : '<span class="play-icon"></span> Слушать мелодию'}</button><div class="tone-note-info"><strong>${currentNote}</strong><small>${tonePlaying ? `НОТА ${String(toneIndex + 1).padStart(2, '0')} / 13` : 'GRAN VALS · 1902'}</small></div></div>
      <div class="tone-meta"><span>Автор оригинала</span><strong>Франсиско Таррега</strong></div>`;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
  }

  function renderPanel() {
    modeTabs.forEach((tab) => {
      const selected = tab.dataset.mode === activeMode;
      tab.classList.toggle('is-active', selected);
      tab.setAttribute('aria-current', selected ? 'page' : 'false');
    });
    modeContent.innerHTML = activeMode === 'snake' ? snakeMarkup() : activeMode === 'sms' ? smsMarkup() : activeMode === 'tone' ? toneMarkup() : homeMarkup();
    if (activeMode === 'snake') renderSnakePreview();
    if (activeMode === 'sms') attachSmsFields();
    if (activeMode === 'tone') updateToneProgress();
    drawScreen();
  }

  function setMode(mode) {
    if (!modes.includes(mode)) return;
    if (activeMode === 'snake' && mode !== 'snake' && snakeStarted && !snakePaused && !snakeOver) {
      snakePaused = true;
      clearInterval(snakeTimer);
    }
    if (activeMode === 'tone' && mode !== 'tone') stopTone();
    activeMode = mode;
    menuIndex = Math.max(0, modes.indexOf(mode));
    renderPanel();
  }

  function attachSmsFields() {
    const recipient = document.querySelector('#sms-recipient');
    const input = document.querySelector('#sms-text');
    recipient.addEventListener('input', () => {
      smsRecipient = recipient.value;
      drawScreen();
    });
    input.addEventListener('input', (event) => {
      smsText = input.value;
      smsStatus = '';
      smsStatusType = '';
      if (!event.hardwareKey) {
        lastMultiTap = null;
        window.clearTimeout(multiTapTimer);
      }
      const count = modeContent.querySelector('.sms-counter');
      const send = modeContent.querySelector('[data-action="send-sms"]');
      const status = modeContent.querySelector('.sms-status');
      if (count) count.innerHTML = `${Math.max(0, 160 - smsText.length)}<span> / 160</span>`;
      if (send) send.disabled = !smsText.trim();
      if (status) { status.textContent = ''; status.className = 'sms-status'; }
      drawScreen();
    });
  }

  function sendSms() {
    if (!smsText.trim()) {
      smsStatus = 'Введите сообщение';
      smsStatusType = 'error';
    } else {
      smsStatus = 'Сообщение готово ✓';
      smsStatusType = 'sent';
    }
    renderPanel();
  }

  function enterSmsCharacter(digit) {
    if (activeMode !== 'sms') return;
    const input = document.querySelector('#sms-text');
    if (!input) return;
    input.focus();
    if (digit === '#') {
      input.setRangeText('\n', input.selectionStart, input.selectionEnd, 'end');
      const inputEvent = new Event('input', { bubbles: true });
      inputEvent.hardwareKey = true;
      input.dispatchEvent(inputEvent);
      return;
    }
    const choices = keys[digit];
    if (!choices) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    const canCycle = lastMultiTap && lastMultiTap.digit === digit && Date.now() - lastMultiTap.at < 950 && start === end && start === lastMultiTap.start + lastMultiTap.character.length && input.value.slice(lastMultiTap.start, start) === lastMultiTap.character;
    if (canCycle) {
      const next = choices[(lastMultiTap.index + 1) % choices.length];
      input.setRangeText(next, lastMultiTap.start, start, 'end');
      lastMultiTap = { digit, index: (lastMultiTap.index + 1) % choices.length, at: Date.now(), start: lastMultiTap.start, character: next };
    } else {
      const character = choices[0];
      input.setRangeText(character, start, end, 'end');
      lastMultiTap = { digit, index: 0, at: Date.now(), start, character };
    }
    window.clearTimeout(multiTapTimer);
    multiTapTimer = window.setTimeout(() => { lastMultiTap = null; }, 960);
    const inputEvent = new Event('input', { bubbles: true });
    inputEvent.hardwareKey = true;
    input.dispatchEvent(inputEvent);
    input.focus();
  }

  function spawnFood() {
    do {
      food = { x: Math.floor(Math.random() * 21), y: Math.floor(Math.random() * 10) };
    } while (snake.some((part) => part.x === food.x && part.y === food.y));
  }

  function resetSnake() {
    clearInterval(snakeTimer);
    snake = [{ x: 10, y: 5 }, { x: 9, y: 5 }, { x: 8, y: 5 }];
    nextDirection = { x: 1, y: 0 };
    snakeScore = 0;
    snakeStarted = false;
    snakePaused = false;
    snakeOver = false;
    spawnFood();
    renderPanel();
  }

  function startSnake() {
    if (snakeOver || !snakeStarted) {
      snake = [{ x: 10, y: 5 }, { x: 9, y: 5 }, { x: 8, y: 5 }];
      nextDirection = { x: 1, y: 0 };
      snakeScore = 0;
      spawnFood();
    }
    snakeStarted = true;
    snakePaused = false;
    snakeOver = false;
    clearInterval(snakeTimer);
    snakeTimer = window.setInterval(tickSnake, 155);
    renderPanel();
  }

  function toggleSnake() {
    if (snakeStarted && !snakeOver && !snakePaused) {
      clearInterval(snakeTimer);
      snakePaused = true;
      renderPanel();
      return;
    }
    startSnake();
  }

  function tickSnake() {
    const head = snake[0];
    const newHead = { x: head.x + nextDirection.x, y: head.y + nextDirection.y };
    const grows = newHead.x === food.x && newHead.y === food.y;
    const body = grows ? snake : snake.slice(0, -1);
    if (newHead.x < 0 || newHead.x > 20 || newHead.y < 0 || newHead.y > 9 || body.some((part) => part.x === newHead.x && part.y === newHead.y)) {
      clearInterval(snakeTimer);
      snakeOver = true;
      snakePaused = false;
      renderPanel();
      return;
    }
    snake.unshift(newHead);
    if (grows) {
      snakeScore += 1;
      spawnFood();
    } else {
      snake.pop();
    }
    drawScreen();
    renderSnakePreview();
    updateSnakeStats();
  }

  function updateSnakeStats() {
    const score = modeContent.querySelector('.score-box strong');
    if (score) score.textContent = String(snakeScore).padStart(2, '0');
  }

  function setDirection(direction) {
    if (activeMode !== 'snake') return;
    if (!snakeStarted) startSnake();
    else if (snakePaused || snakeOver) return;
    const candidate = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[direction];
    if (!candidate || candidate.x === -nextDirection.x && candidate.y === -nextDirection.y) return;
    nextDirection = candidate;
  }

  function paintGame(context, width, height, includeHeader) {
    context.clearRect(0, 0, width, height);
    context.fillStyle = '#c6d39a';
    context.fillRect(0, 0, width, height);
    const top = includeHeader ? 9 : 0;
    if (includeHeader) {
      context.fillStyle = '#3e503a';
      context.font = 'bold 5px monospace';
      context.textBaseline = 'top';
      context.fillText(`SCORE ${String(snakeScore).padStart(2, '0')}`, 3, 1);
    }
    context.fillStyle = 'rgba(82, 102, 61, .10)';
    for (let x = 0; x <= 84; x += 4) context.fillRect(x, top, 1, height - top);
    for (let y = top; y <= height; y += 4) context.fillRect(0, y, width, 1);
    if (!snakeStarted) return;
    context.fillStyle = '#425b3b';
    snake.forEach((part, index) => {
      const y = top + part.y * 4;
      context.fillRect(part.x * 4 + 1, y + 1, 3, 3);
      if (index === 0) {
        context.fillStyle = '#344b34';
        context.fillRect(part.x * 4 + 2, y + 2, 1, 1);
        context.fillStyle = '#425b3b';
      }
    });
    context.fillStyle = '#78834e';
    context.fillRect(food.x * 4 + 1, top + food.y * 4 + 1, 3, 3);
    if (snakePaused || snakeOver) {
      context.fillStyle = 'rgba(198, 211, 154, .88)';
      context.fillRect(13, 16, 58, 15);
      context.fillStyle = '#405239';
      context.font = 'bold 6px monospace';
      context.textAlign = 'center';
      context.fillText(snakeOver ? 'GAME OVER' : 'PAUSE', 42, 21);
      context.textAlign = 'left';
    }
  }

  function renderSnakePreview() {
    const preview = modeContent.querySelector('.snake-preview');
    if (!preview) return;
    paintGame(preview.getContext('2d'), preview.width, preview.height, false);
  }

  function playNote(index, generation) {
    if (!tonePlaying || generation !== toneEpoch || index >= melody.length) {
      if (generation === toneEpoch && index >= melody.length) {
        tonePlaying = false;
        toneIndex = 0;
        renderPanel();
      }
      return;
    }
    toneIndex = index;
    const note = melody[index];
    if (audioContext) {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      oscillator.type = 'square';
      oscillator.frequency.value = note.frequency;
      gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.045, audioContext.currentTime + 0.012);
      gain.gain.setValueAtTime(0.045, audioContext.currentTime + note.duration * 0.7);
      gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + note.duration);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start();
      oscillator.stop(audioContext.currentTime + note.duration + 0.015);
    }
    if (activeMode === 'tone') {
      updateToneProgress();
      drawScreen();
    }
    toneTimer = window.setTimeout(() => playNote(index + 1, generation), note.duration * 1000 + 25);
  }

  function startTone() {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor && !audioContext) audioContext = new AudioCtor();
    if (audioContext && audioContext.state === 'suspended') audioContext.resume();
    window.clearTimeout(toneTimer);
    tonePlaying = true;
    toneIndex = 0;
    toneEpoch += 1;
    renderPanel();
    playNote(0, toneEpoch);
  }

  function stopTone() {
    tonePlaying = false;
    toneIndex = 0;
    toneEpoch += 1;
    window.clearTimeout(toneTimer);
    if (activeMode === 'tone') {
      renderPanel();
      drawScreen();
    }
  }

  function toggleTone() {
    if (tonePlaying) stopTone();
    else startTone();
  }

  function updateToneProgress() {
    const visual = modeContent.querySelector('.tone-visual');
    if (!visual) return;
    visual.classList.toggle('is-playing', tonePlaying);
    const progress = visual.querySelector('.tone-progress');
    const bars = [...visual.querySelectorAll('.tone-note')];
    bars.forEach((bar, index) => bar.classList.toggle('is-playing', tonePlaying && index === toneIndex));
    if (progress) progress.style.left = `${9 + (tonePlaying ? toneIndex / Math.max(1, melody.length - 1) * 80 : 0)}%`;
    const info = modeContent.querySelector('.tone-note-info');
    if (info) info.innerHTML = `<strong>${tonePlaying ? melody[toneIndex].note : '♪'}</strong><small>${tonePlaying ? `НОТА ${String(toneIndex + 1).padStart(2, '0')} / 13` : 'GRAN VALS · 1902'}</small>`;
    const button = modeContent.querySelector('[data-action="tone-toggle"]');
    if (button) button.innerHTML = tonePlaying ? '<span class="pause-icon"></span> Остановить' : '<span class="play-icon"></span> Слушать мелодию';
  }

  function activate(action) {
    if (action === 'menu') { setMode('home'); return; }
    if (action === 'back') {
      if (activeMode === 'tone') stopTone();
      if (activeMode === 'snake' && snakeStarted && !snakeOver) {
        clearInterval(snakeTimer);
        snakePaused = true;
      }
      setMode('home');
      return;
    }
    if (action === 'up' || action === 'down') {
      if (activeMode === 'snake') { setDirection(action); return; }
      const delta = action === 'down' ? 1 : -1;
      menuIndex = (menuIndex + delta + modes.length) % modes.length;
      setMode(modes[menuIndex]);
      return;
    }
    if (['left', 'right'].includes(action)) { setDirection(action); return; }
    if (action === 'select') {
      if (activeMode === 'home') setMode(modes[menuIndex === 0 ? 1 : menuIndex]);
      else if (activeMode === 'snake') toggleSnake();
      else if (activeMode === 'sms') document.querySelector('#sms-text')?.focus();
      else if (activeMode === 'tone') toggleTone();
      return;
    }
    if (action === 'snake-toggle') { toggleSnake(); return; }
    if (action === 'snake-reset') { resetSnake(); return; }
    if (action === 'tone-toggle') { toggleTone(); return; }
    if (action === 'send-sms') { sendSms(); return; }
  }

  document.addEventListener('click', (event) => {
    const modeButton = event.target.closest('[data-mode], [data-open-mode]');
    if (modeButton) {
      setMode(modeButton.dataset.mode || modeButton.dataset.openMode);
      return;
    }
    const actionButton = event.target.closest('[data-action]');
    if (actionButton) { activate(actionButton.dataset.action); return; }
    const digitButton = event.target.closest('[data-digit]');
    if (digitButton) enterSmsCharacter(digitButton.dataset.digit);
  });

  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const isTextField = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
    if (activeMode === 'snake' && !isTextField) {
      const directionByKey = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
      if (directionByKey[event.key]) {
        event.preventDefault();
        setDirection(directionByKey[event.key]);
        return;
      }
    }
    if (event.key === 'Escape' || event.key === 'Backspace' && !isTextField) {
      event.preventDefault();
      activate('back');
    } else if (event.key === 'Enter' && !isTextField) {
      event.preventDefault();
      activate('select');
    } else if (event.key === ' ' && !isTextField && activeMode === 'snake') {
      event.preventDefault();
      toggleSnake();
    }
  });

  resetSnake();
  renderPanel();
})();
