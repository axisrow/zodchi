(() => {
  const content = document.querySelector('#lcd-content');
  const leftSoftLabel = document.querySelector('#soft-left');
  const rightSoftLabel = document.querySelector('#soft-right');
  const cards = [...document.querySelectorAll('.mode-card')];
  const panelIndex = document.querySelector('#panel-index');
  const illustration = document.querySelector('#memory-illustration');
  const memoryLabel = document.querySelector('#memory-label');
  const memoryTitle = document.querySelector('#memory-title');
  const memoryDescription = document.querySelector('#memory-description');
  const metricLabel = document.querySelector('#metric-label');
  const metricValue = document.querySelector('#metric-value');
  const memoryAction = document.querySelector('#memory-action');
  const memoryActionText = document.querySelector('#memory-action-text');
  const memoryHint = document.querySelector('#memory-hint');

  const modeDetails = {
    snake: {
      index: '01 / ИГРА', label: 'ПРОВЕРЬ РЕАКЦИЮ', title: 'Змейка',
      description: 'Никаких уровней и подсказок. Только ты, пиксельная змейка и рекорд, который нужно побить.',
      metric: 'ТВОЙ РЕКОРД', action: 'НАЧАТЬ ИГРУ', hint: '<span>↑ ↓ ← →</span> или кнопки на телефоне',
      art: '<span class="art-grid"></span><span class="art-snake">▰<br>▰<br>▰▰<br>　▰</span><span class="art-apple">✦</span><span class="art-corner">N° 01</span>',
      artClass: 'snake-art'
    },
    sms: {
      index: '02 / СООБЩЕНИЕ', label: 'КОРОТКО И ПО ДЕЛУ', title: '160 символов',
      description: 'Составь короткое послание. Печатай на клавиатуре или нажимай цифры, как в старые добрые.',
      metric: 'ОСТАЛОСЬ ЗНАКОВ', action: 'НАПИСАТЬ SMS', hint: '<span>2 — 9</span> буквы · <span>0</span> пробел · <span>*</span> стереть',
      art: '<span class="art-grid"></span><span class="art-envelope">✉</span><span class="art-corner">N° 02</span>',
      artClass: 'sms-art'
    },
    ringtone: {
      index: '03 / ЗВУК', label: 'СЛЫШИШЬ ЭТО?', title: 'Nokia Tune',
      description: 'Знакомая мелодия Nokia Tune, созданная по мотивам гитарного вальса «Gran Vals» Франсиско Тарреги.',
      metric: 'ТАКТЫ', action: 'СЫГРАТЬ РИНГТОН', hint: '<span>♪</span> звук включится после нажатия',
      art: '<span class="art-grid"></span><span class="art-ring">♪</span><span class="art-bars"><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="art-corner">N° 03</span>',
      artClass: 'tone-art'
    }
  };

  const noteSequence = [
    ['E5', .17], ['D5', .17], ['F#4', .34], ['G#4', .34],
    ['C#5', .17], ['B4', .17], ['D4', .34], ['E4', .34],
    ['B4', .17], ['A4', .17], ['C#4', .34], ['E4', .34], ['A4', .58]
  ];
  const frequencies = { C4: 261.63, 'C#4': 277.18, D4: 293.66, E4: 329.63, F4: 349.23, 'F#4': 369.99, 'G#4': 415.3, A4: 440, B4: 493.88, C5: 523.25, 'C#5': 554.37, D5: 587.33, E5: 659.25 };
  const t9 = {
    '1': '.,?!1', '2': 'АБВГ2', '3': 'ДЕЁЖЗ3', '4': 'ИЙКЛ4', '5': 'МНОП5',
    '6': 'РСТУ6', '7': 'ФХЦЧ7', '8': 'ШЩЪЫ8', '9': 'ЬЭЮЯ9'
  };

  let mode = 'snake';
  let selectedMode = 'snake';
  let snake = [];
  let direction = { x: 1, y: 0 };
  let nextDirection = { x: 1, y: 0 };
  let food = { x: 14, y: 3 };
  let score = 0;
  let best = readBest();
  let gameTimer = null;
  let gameStarted = false;
  let gameOver = false;
  let smsSent = false;
  let audioContext = null;
  let masterGain = null;
  let toneTimer = null;
  let activeOscillators = [];
  let tonePlaying = false;
  let lastT9Digit = '';
  let lastT9At = 0;
  let t9Cycle = 0;

  function readBest() {
    try { return Math.max(0, Number(localStorage.getItem('nokia3310-snake-best')) || 0); }
    catch { return 0; }
  }

  function saveBest() {
    try { localStorage.setItem('nokia3310-snake-best', String(best)); }
    catch { /* The game still works if storage is disabled. */ }
  }

  function showPanel(name) {
    const info = modeDetails[name];
    panelIndex.textContent = info.index;
    memoryLabel.textContent = info.label;
    memoryTitle.textContent = info.title;
    memoryDescription.textContent = info.description;
    illustration.className = `memory-illustration ${info.artClass}`;
    illustration.innerHTML = info.art;
    metricLabel.textContent = info.metric;
    memoryActionText.textContent = info.action;
    memoryHint.innerHTML = info.hint;
    cards.forEach(card => card.classList.toggle('is-active', card.dataset.mode === name));
    refreshMetric();
  }

  function refreshMetric() {
    if (selectedMode === 'snake') {
      metricValue.textContent = String(best).padStart(3, '0');
      memoryActionText.textContent = mode === 'snake' && gameStarted ? 'ПАУЗА' : mode === 'snake' && gameOver ? 'ИГРАТЬ ЕЩЁ' : 'НАЧАТЬ ИГРУ';
    }
    if (selectedMode === 'sms') {
      const editor = document.querySelector('#sms-editor');
      metricValue.textContent = String(160 - (editor ? editor.value.length : 0)).padStart(3, '0');
      memoryActionText.textContent = smsSent ? 'НОВОЕ СООБЩЕНИЕ' : 'НАПИСАТЬ SMS';
      if (smsSent) metricValue.textContent = '✓';
    }
    if (selectedMode === 'ringtone') {
      metricValue.textContent = tonePlaying ? '♪' : '13';
      memoryActionText.textContent = tonePlaying ? 'ПРОИГРЫВАЕТСЯ' : 'СЫГРАТЬ РИНГТОН';
    }
    if (mode === 'snake' && selectedMode === 'snake' && gameStarted) metricValue.textContent = String(score).padStart(3, '0');
  }

  function setMode(name) {
    if (!modeDetails[name]) return;
    if (mode === 'snake') stopGame();
    if (mode === 'ringtone') stopTone();
    mode = name;
    selectedMode = name;
    if (name === 'snake') resetGame();
    if (name === 'sms') smsSent = false;
    renderScreen();
    showPanel(name);
    setSoftLabels();
  }

  function goHome() {
    if (mode === 'snake') stopGame();
    if (mode === 'ringtone') stopTone();
    selectedMode = modeDetails[mode] ? mode : selectedMode;
    mode = 'home';
    renderScreen();
    showPanel(selectedMode);
    setSoftLabels();
  }

  function setSoftLabels() {
    if (mode === 'snake') {
      leftSoftLabel.textContent = gameStarted && !gameOver ? 'Пауза' : 'Старт';
      rightSoftLabel.textContent = 'Меню';
    } else if (mode === 'sms') {
      leftSoftLabel.textContent = smsSent ? 'Новое' : 'Отправить';
      rightSoftLabel.textContent = 'Меню';
    } else if (mode === 'ringtone') {
      leftSoftLabel.textContent = tonePlaying ? 'Заново' : 'Слушать';
      rightSoftLabel.textContent = 'Меню';
    } else {
      leftSoftLabel.textContent = 'Открыть';
      rightSoftLabel.textContent = 'Назад';
    }
  }

  function renderScreen() {
    if (mode === 'home') {
      const date = new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());
      content.innerHTML = `<div class="home-screen">
        <div><div class="home-date">${date.toLocaleUpperCase('ru-RU')}</div><div class="home-clock" id="home-clock">20:08</div></div>
        <p class="home-slogan">Вам пришло одно<br>очень важное воспоминание.</p>
        <div class="home-shortcuts"><button type="button" data-home-mode="snake">Змейка</button><button type="button" data-home-mode="sms">SMS</button><button type="button" data-home-mode="ringtone">Рингтон</button></div>
      </div>`;
      content.querySelectorAll('[data-home-mode]').forEach(button => button.addEventListener('click', () => setMode(button.dataset.homeMode)));
      return;
    }
    if (mode === 'snake') {
      content.innerHTML = `<div class="screen-title-row"><span class="screen-title">ЗМЕЙКА</span><span class="screen-subtitle">СЧЁТ <b id="snake-score">${String(score).padStart(2, '0')}</b></span></div>
        <canvas class="snake-canvas" id="snake-canvas" width="200" height="70" aria-label="Игровое поле Змейки"></canvas>
        <div class="snake-hint"><span id="snake-hint-text">СОБЕРИ ЯБЛОКИ</span><span>ПАУЗА: <b>II</b></span></div>
        <div class="snake-start-cover" id="snake-overlay"><strong>НАЖМИ, ЧТОБЫ ИГРАТЬ</strong><span>УПРАВЛЕНИЕ: ← ↑ ↓ →</span><button class="lcd-button" type="button" data-lcd-action="start-snake">▶ СТАРТ</button></div>`;
      drawSnake();
      updateSnakeOverlay();
    }
    if (mode === 'sms') {
      if (smsSent) {
        content.innerHTML = `<div class="sms-sent"><span class="sent-mark">✉</span><strong>СООБЩЕНИЕ ОТПРАВЛЕНО</strong><span id="sent-message"></span></div>`;
        content.querySelector('#sent-message').textContent = window.lastSentMessage || 'До скорой встречи!';
      } else {
        content.innerHTML = `<div class="sms-screen"><div class="sms-recipient">КОМУ: <b>ЛУЧШЕМУ ДРУГУ</b></div><textarea class="sms-editor" id="sms-editor" maxlength="160" placeholder="Напиши что-нибудь хорошее…" aria-label="Текст SMS"></textarea><div class="sms-meta"><span id="sms-count">0 / 160</span><button class="lcd-button" type="button" data-lcd-action="send-sms">ОТПРАВИТЬ →</button></div></div>`;
        const editor = content.querySelector('#sms-editor');
        editor.addEventListener('input', () => {
          content.querySelector('#sms-count').textContent = `${editor.value.length} / 160`;
          refreshMetric();
        });
      }
    }
    if (mode === 'ringtone') {
      content.innerHTML = `<div class="tone-screen"><div class="tone-title"><span>NOKIA TUNE</span><span>♪ 01</span></div><div class="tone-spectrum" id="tone-spectrum" aria-label="Визуализатор мелодии">${Array.from({ length: 19 }, () => '<i></i>').join('')}</div><div class="tone-wave-note"><span id="tone-status">ГОТОВ К ЗВОНКУ</span><span>GRAN VALSE</span></div></div>`;
    }
  }

  function resetGame() {
    stopGame();
    snake = [{ x: 6, y: 3 }, { x: 5, y: 3 }, { x: 4, y: 3 }];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    food = { x: 14, y: 3 };
    score = 0;
    gameStarted = false;
    gameOver = false;
  }

  function drawSnake() {
    const canvas = document.querySelector('#snake-canvas');
    if (!canvas) return;
    const context = canvas.getContext('2d');
    const cell = 10;
    context.fillStyle = '#bdcf94';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = 'rgba(48,64,45,.12)';
    for (let x = 0; x < canvas.width; x += cell) {
      for (let y = 0; y < canvas.height; y += cell) {
        if ((x / cell + y / cell) % 2 === 0) context.fillRect(x, y, 1, 1);
      }
    }
    context.fillStyle = '#805b40';
    context.fillRect(food.x * cell + 2, food.y * cell + 2, 6, 6);
    context.fillStyle = '#425c39';
    context.fillRect(food.x * cell + 6, food.y * cell + 1, 2, 2);
    snake.forEach((part, index) => {
      context.fillStyle = index === 0 ? '#263c2d' : '#40593a';
      context.fillRect(part.x * cell + 1, part.y * cell + 1, 8, 8);
      if (index === 0) {
        context.fillStyle = '#cbd89e';
        context.fillRect(part.x * cell + (direction.x === -1 ? 2 : 6), part.y * cell + 3, 1, 1);
        context.fillRect(part.x * cell + (direction.x === -1 ? 2 : 6), part.y * cell + 6, 1, 1);
      }
    });
  }

  function updateSnakeOverlay() {
    const overlay = document.querySelector('#snake-overlay');
    if (!overlay) return;
    overlay.style.display = gameStarted && !gameOver ? 'none' : 'flex';
    if (gameOver) {
      overlay.classList.add('game-over');
      overlay.innerHTML = `<div>ИГРА ОКОНЧЕНА<br><span style="font-size:7px">СЧЁТ: ${String(score).padStart(2, '0')}</span><br><button class="lcd-button" type="button" data-lcd-action="start-snake">ЕЩЁ РАЗ ↻</button></div>`;
    } else {
      overlay.classList.remove('game-over');
      overlay.innerHTML = '<strong>НАЖМИ, ЧТОБЫ ИГРАТЬ</strong><span>УПРАВЛЕНИЕ: ← ↑ ↓ →</span><button class="lcd-button" type="button" data-lcd-action="start-snake">▶ СТАРТ</button>';
    }
    overlay.querySelector('[data-lcd-action="start-snake"]')?.addEventListener('click', startSnake);
  }

  function startSnake() {
    if (mode !== 'snake') return;
    if (gameOver) resetGame();
    if (!gameStarted) {
      gameStarted = true;
      gameOver = false;
      setSoftLabels();
      refreshMetric();
      updateSnakeOverlay();
      gameTimer = window.setInterval(tickSnake, 175);
    }
  }

  function stopGame() {
    if (gameTimer) window.clearInterval(gameTimer);
    gameTimer = null;
    gameStarted = false;
  }

  function tickSnake() {
    direction = nextDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    const ate = head.x === food.x && head.y === food.y;
    const body = ate ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.x >= 20 || head.y < 0 || head.y >= 7 || body.some(part => part.x === head.x && part.y === head.y)) {
      finishSnake();
      return;
    }
    snake.unshift(head);
    if (ate) {
      score += 1;
      if (score > best) { best = score; saveBest(); }
      placeFood();
    } else snake.pop();
    drawSnake();
    const scoreNode = document.querySelector('#snake-score');
    if (scoreNode) scoreNode.textContent = String(score).padStart(2, '0');
    refreshMetric();
  }

  function placeFood() {
    do { food = { x: Math.floor(Math.random() * 20), y: Math.floor(Math.random() * 7) }; }
    while (snake.some(part => part.x === food.x && part.y === food.y));
  }

  function finishSnake() {
    stopGame();
    gameOver = true;
    drawSnake();
    updateSnakeOverlay();
    setSoftLabels();
    refreshMetric();
  }

  function changeDirection(name) {
    const directions = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
    const proposed = directions[name];
    if (mode !== 'snake' || !proposed || !gameStarted) return;
    if (proposed.x + nextDirection.x === 0 && proposed.y + nextDirection.y === 0) return;
    nextDirection = proposed;
  }

  function sendSms() {
    if (mode !== 'sms') return;
    if (smsSent) {
      smsSent = false;
      renderScreen();
      showPanel('sms');
      setSoftLabels();
      document.querySelector('#sms-editor')?.focus();
      return;
    }
    const editor = document.querySelector('#sms-editor');
    if (!editor || !editor.value.trim()) {
      editor?.focus();
      if (editor) editor.placeholder = 'Здесь должно быть сообщение :)';
      return;
    }
    window.lastSentMessage = editor.value;
    smsSent = true;
    renderScreen();
    showPanel('sms');
    setSoftLabels();
    refreshMetric();
  }

  function insertFromKey(digit) {
    if (mode !== 'sms' || smsSent) return;
    const editor = document.querySelector('#sms-editor');
    if (!editor) return;
    let start = editor.selectionStart ?? editor.value.length;
    let end = editor.selectionEnd ?? start;
    let value = editor.value;
    if (digit === '*') {
      if (start === end && start > 0) start -= 1;
      editor.value = value.slice(0, start) + value.slice(end);
      editor.setSelectionRange(start, start);
      editor.dispatchEvent(new Event('input', { bubbles: true }));
      return;
    }
    let insertion;
    const now = Date.now();
    if (digit === '0') {
      insertion = ' ';
      lastT9Digit = '';
    } else if (digit === '#') {
      insertion = '☺';
      lastT9Digit = '';
    } else {
      const letters = t9[digit];
      if (!letters) return;
      const repeated = digit === lastT9Digit && now - lastT9At < 850 && start === end && start > 0;
      if (repeated) {
        const previous = value[start - 1];
        const oldIndex = letters.indexOf(previous);
        if (oldIndex !== -1) {
          insertion = letters[(oldIndex + 1) % letters.length];
          start -= 1;
        } else insertion = letters[0];
      } else insertion = letters[0];
      lastT9Digit = digit;
      lastT9At = now;
    }
    editor.value = `${value.slice(0, start)}${insertion}${value.slice(end)}`.slice(0, 160);
    const cursor = Math.min(start + insertion.length, editor.value.length);
    editor.setSelectionRange(cursor, cursor);
    editor.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function ensureAudio() {
    if (audioContext) return audioContext;
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return null;
    audioContext = new AudioCtor();
    masterGain = audioContext.createGain();
    masterGain.gain.value = 0.12;
    masterGain.connect(audioContext.destination);
    return audioContext;
  }

  async function playTone() {
    if (mode !== 'ringtone') return;
    stopTone();
    tonePlaying = true;
    const spectrum = document.querySelector('#tone-spectrum');
    const status = document.querySelector('#tone-status');
    spectrum?.classList.add('playing');
    if (status) status.textContent = 'ВХОДЯЩИЙ ЗВОНОК';
    setSoftLabels();
    refreshMetric();
    const context = ensureAudio();
    if (context) {
      try {
        if (context.state === 'suspended') await context.resume();
        if (mode !== 'ringtone' || !tonePlaying) return;
        let at = context.currentTime + 0.035;
        noteSequence.forEach(([note, length]) => {
          const oscillator = context.createOscillator();
          const envelope = context.createGain();
          const duration = length;
          oscillator.type = 'square';
          oscillator.frequency.value = frequencies[note];
          envelope.gain.setValueAtTime(0, at);
          envelope.gain.linearRampToValueAtTime(0.17, at + 0.014);
          envelope.gain.setValueAtTime(0.17, at + Math.max(.02, duration - .025));
          envelope.gain.linearRampToValueAtTime(0, at + duration);
          oscillator.connect(envelope);
          envelope.connect(masterGain);
          oscillator.start(at);
          oscillator.stop(at + duration + .01);
          activeOscillators.push(oscillator);
          oscillator.onended = () => { activeOscillators = activeOscillators.filter(item => item !== oscillator); };
          at += duration + .035;
        });
      } catch {
        // The visualizer remains usable in browsers that block audio output.
      }
    }
    const total = noteSequence.reduce((sum, item) => sum + item[1] + .035, 0) * 1000;
    toneTimer = window.setTimeout(() => stopTone(), total);
  }

  function stopTone() {
    if (toneTimer) window.clearTimeout(toneTimer);
    toneTimer = null;
    activeOscillators.forEach(oscillator => { try { oscillator.stop(); } catch { /* Already ended. */ } });
    activeOscillators = [];
    tonePlaying = false;
    document.querySelector('#tone-spectrum')?.classList.remove('playing');
    const status = document.querySelector('#tone-status');
    if (status) status.textContent = 'ГОТОВ К ЗВОНКУ';
    setSoftLabels();
    refreshMetric();
  }

  function primaryAction() {
    if (mode === 'home') { setMode(selectedMode); return; }
    if (mode === 'snake') {
      if (gameStarted) {
        stopGame();
        setSoftLabels();
        updateSnakeOverlay();
        refreshMetric();
      } else startSnake();
    } else if (mode === 'sms') sendSms();
    else if (mode === 'ringtone') playTone();
  }

  function cyclePanelMode(directionStep) {
    const names = Object.keys(modeDetails);
    const currentIndex = names.indexOf(selectedMode);
    selectedMode = names[(currentIndex + directionStep + names.length) % names.length];
    if (mode === 'home') showPanel(selectedMode);
    else setMode(selectedMode);
  }

  cards.forEach(card => card.addEventListener('click', () => setMode(card.dataset.mode)));
  document.querySelectorAll('[data-soft="left"]').forEach(button => button.addEventListener('click', primaryAction));
  document.querySelectorAll('[data-soft="right"]').forEach(button => button.addEventListener('click', goHome));
  document.querySelector('[data-action="primary"]')?.addEventListener('click', primaryAction);
  document.querySelectorAll('[data-direction]').forEach(button => button.addEventListener('click', () => {
    if (mode === 'snake') changeDirection(button.dataset.direction);
    else cyclePanelMode(['left', 'up'].includes(button.dataset.direction) ? -1 : 1);
  }));
  document.querySelectorAll('[data-digit]').forEach(button => button.addEventListener('click', () => insertFromKey(button.dataset.digit)));
  memoryAction.addEventListener('click', () => {
    if (selectedMode === 'snake') {
      if (!gameStarted) startSnake();
      else { stopGame(); setSoftLabels(); updateSnakeOverlay(); refreshMetric(); }
    } else if (selectedMode === 'sms') {
      if (smsSent) sendSms();
      else document.querySelector('#sms-editor')?.focus();
    } else playTone();
  });
  content.addEventListener('click', event => {
    const action = event.target.closest('[data-lcd-action]')?.dataset.lcdAction;
    if (action === 'start-snake') startSnake();
    if (action === 'send-sms') sendSms();
  });

  document.querySelector('.wordmark').addEventListener('click', event => { event.preventDefault(); goHome(); });
  document.addEventListener('keydown', event => {
    const isEditor = event.target instanceof HTMLTextAreaElement;
    if (mode === 'snake' && !isEditor) {
      const keyboard = { ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right' };
      if (keyboard[event.key]) { event.preventDefault(); changeDirection(keyboard[event.key]); }
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); primaryAction(); }
    }
    if (event.key === 'Escape' && mode !== 'home') goHome();
    if (isEditor && (event.ctrlKey || event.metaKey) && event.key === 'Enter') sendSms();
  });

  function updateClock() {
    const formatted = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
    document.querySelector('#lcd-clock').textContent = formatted;
    const homeClock = document.querySelector('#home-clock');
    if (homeClock) homeClock.textContent = formatted;
  }

  resetGame();
  renderScreen();
  showPanel('snake');
  setSoftLabels();
  updateClock();
  window.setInterval(updateClock, 15000);
})();
