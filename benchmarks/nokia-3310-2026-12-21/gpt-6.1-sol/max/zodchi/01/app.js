(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));
  const modes = ['snake', 'sms', 'tone'];
  const read = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* The phone also works without storage. */ } };
  const pad = number => String(number).padStart(3, '0');
  const formatTime = seconds => '0:' + String(Math.floor(seconds)).padStart(2, '0');
  let mode = 'snake', powered = true, soundEnabled = false, volume = 35;
  let toastTimer;
  const canvas = $('#snake-canvas');
  const pen = canvas.getContext('2d');
  const COLS = 21, ROWS = 10, CELL = 4;
  let gameState = 'ready', score = 0, best = Math.max(0, parseInt(read('n3310-best', '0'), 10) || 0);
  let snake = [], direction = {x: 1, y: 0}, turns = [], food = {x: 16, y: 5}, gameTimer = null, won = false;
  let smsCaps = false, tap = null, sentTimer = null;
  let audioContext = null, masterGain = null, analyser = null;
  let tonePlaying = false, toneTimer = null, toneFrame = null, toneStart = 0, repeatTone = true, oscillators = [];
  const notes = [[659.25,.2],[587.33,.2],[369.99,.4],[415.30,.4],[554.37,.2],[493.88,.2],[293.66,.4],[329.63,.4],[493.88,.2],[440,.2],[277.18,.4],[329.63,.4],[440,.8]];
  const tuneLength = notes.reduce((sum, note) => sum + note[1], 0) + .2;
  const frequencyData = new Uint8Array(128);
  const deskBars = createBars($('#desktop-wave'), 32);
  const phoneBars = createBars($('#phone-wave'), 14);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function toast(message) {
    clearTimeout(toastTimer);
    $('#toast').textContent = message;
    $('#toast').classList.add('show');
    toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3200);
  }
  function announce(message) { $('#live-status').textContent = message; }
  function getAudio() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return null;
      if (!audioContext) {
        audioContext = new Audio();
        masterGain = audioContext.createGain();
        masterGain.gain.value = soundEnabled ? volume / 100 : 0;
        analyser = audioContext.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = .6;
        masterGain.connect(analyser);
        analyser.connect(audioContext.destination);
      }
      if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
      return audioContext;
    } catch { return null; }
  }
  function syncSound() {
    $('#sound-toggle').classList.toggle('is-on', soundEnabled);
    $('#sound-toggle').setAttribute('aria-pressed', String(soundEnabled));
    $('#sound-toggle').setAttribute('aria-label', soundEnabled ? 'Выключить звук' : 'Включить звук');
    $('#sound-label').textContent = soundEnabled ? 'Звук включён' : 'Звук выключен';
    if (masterGain) masterGain.gain.setTargetAtTime(soundEnabled ? volume / 100 : 0, audioContext.currentTime, .02);
  }
  function setSound(on) {
    soundEnabled = on;
    if (on) getAudio();
    syncSound();
  }
  function beep(frequency = 600, duration = .04) {
    if (!soundEnabled || !powered) return;
    const audio = getAudio();
    if (!audio) return;
    const oscillator = audio.createOscillator(), gain = audio.createGain(), now = audio.currentTime;
    oscillator.type = 'square';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(.025, now);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    oscillator.connect(gain); gain.connect(masterGain);
    oscillator.start(now); oscillator.stop(now + duration);
    oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
  }
  function setVolume(value, notify = false) {
    volume = Math.max(0, Math.min(100, Number(value) || 0));
    $('#tone-volume').value = volume;
    $('#volume-value').textContent = volume + '%';
    syncSound();
    if (notify) toast('Громкость: ' + volume + '%');
  }
  function updateClock() {
    $('#lcd-clock').textContent = new Date().toLocaleTimeString('ru-RU', {hour: '2-digit', minute: '2-digit'});
  }
  function setPower(on, notify = true) {
    if (powered === on) return;
    powered = on;
    $('#phone').classList.toggle('is-off', !on);
    $('#lcd').setAttribute('aria-hidden', String(!on));
    $('#power-key').setAttribute('aria-pressed', String(on));
    $('#power-key').setAttribute('aria-label', on ? 'Выключить телефон' : 'Включить телефон');
    $('#power-key').title = on ? 'Выключить телефон' : 'Включить телефон';
    if (!on) { pauseSnake(); stopRingtone(); }
    else { updateClock(); beep(700, .08); }
    if (notify) toast(on ? 'Снова на связи.' : 'Тихий час. Кнопка сверху вернёт тебя на связь.');
  }
  function wakePhone() { setPower(true, false); }
  function syncSoftkey() {
    $('#lcd-softkey').textContent = mode === 'snake' ? (gameState === 'running' ? 'Пауза' : 'Играть') : mode === 'sms' ? 'Отправить' : tonePlaying ? 'Стоп' : 'Слушать';
  }
  function selectMode(next) {
    if (!modes.includes(next)) return;
    if (mode !== next) {
      if (mode === 'snake') pauseSnake();
      if (mode === 'tone') stopRingtone();
    }
    mode = next;
    wakePhone();
    modes.forEach(name => {
      const active = name === mode;
      $('#screen-' + name).hidden = !active;
      $('#panel-' + name).hidden = !active;
      const tab = $('#tab-' + name);
      tab.classList.toggle('is-active', active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
    });
    syncSoftkey();
    beep(440, .025);
  }
  function cycleMode(offset) { selectMode(modes[(modes.indexOf(mode) + offset + modes.length) % modes.length]); }

  function resetSnake() {
    clearInterval(gameTimer); gameTimer = null;
    gameState = 'ready'; score = 0; won = false;
    snake = [{x:9,y:5},{x:8,y:5},{x:7,y:5},{x:6,y:5}];
    direction = {x:1,y:0}; turns = []; food = {x:16,y:5};
    syncSnake(); drawSnake();
  }
  function startSnake() {
    if (!powered) return;
    if (gameState !== 'paused') {
      score = 0; won = false;
      snake = [{x:9,y:5},{x:8,y:5},{x:7,y:5},{x:6,y:5}];
      direction = {x:1,y:0}; turns = []; food = {x:16,y:5};
    }
    clearInterval(gameTimer);
    gameState = 'running';
    gameTimer = setInterval(tickSnake, Number($('#snake-speed').value));
    syncSnake(); drawSnake();
    announce('Игра началась. Стрелки — поворот. Пробел — пауза.');
  }
  function pauseSnake() {
    if (gameState !== 'running') return;
    clearInterval(gameTimer); gameTimer = null;
    gameState = 'paused'; syncSnake(); drawSnake();
    announce('Игра на паузе.');
  }
  function toggleSnake() { gameState === 'running' ? pauseSnake() : startSnake(); }
  function turnSnake(x, y) {
    if (!powered) return;
    if (gameState !== 'running') startSnake();
    const last = turns.length ? turns[turns.length - 1] : direction;
    if ((x === -last.x && y === -last.y) || (x === last.x && y === last.y)) return;
    if (turns.length < 2) turns.push({x,y});
  }
  function spawnFood() {
    const free = [];
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
      if (!snake.some(part => part.x === x && part.y === y)) free.push({x,y});
    }
    food = free.length ? free[Math.floor(Math.random() * free.length)] : null;
    return Boolean(food);
  }
  function tickSnake() {
    if (turns.length) direction = turns.shift();
    const head = {x:snake[0].x + direction.x, y:snake[0].y + direction.y};
    const eats = food && head.x === food.x && head.y === food.y;
    const body = eats ? snake : snake.slice(0, -1);
    if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || body.some(part => part.x === head.x && part.y === head.y)) {
      finishSnake(false); return;
    }
    snake.unshift(head);
    if (eats) {
      score += 10;
      if (score > best) { best = score; save('n3310-best', String(best)); }
      beep(920, .065);
      syncSnake();
      announce('Счёт ' + score + '. Рекорд ' + best + '.');
      if (!spawnFood()) { finishSnake(true); return; }
    } else snake.pop();
    drawSnake();
  }
  function finishSnake(victory) {
    clearInterval(gameTimer); gameTimer = null;
    gameState = 'over'; won = victory;
    syncSnake(); drawSnake(); beep(victory ? 900 : 150, .2);
    if (!victory) {
      $('#phone').classList.add('hit');
      setTimeout(() => $('#phone').classList.remove('hit'), 280);
    }
    announce((victory ? 'Победа! ' : 'Игра окончена. ') + 'Счёт ' + score + '.');
  }
  function syncSnake() {
    $('#lcd-score').textContent = pad(score);
    $('#best-score').textContent = pad(best);
    $('#game-overlay').hidden = gameState === 'running';
    $('#game-overlay-title').textContent = gameState === 'ready' ? 'ЗМЕЙКА' : gameState === 'paused' ? 'ПАУЗА' : won ? 'ПОБЕДА!' : 'ИГРА ОКОНЧЕНА';
    $('#game-overlay-note').textContent = gameState === 'ready' ? 'НАЖМИ 5, ЧТОБЫ НАЧАТЬ' : gameState === 'paused' ? '5 — ПРОДОЛЖИТЬ' : 'СЧЁТ: ' + pad(score) + ' · ЕЩЁ РАЗ?';
    $('#snake-action-label').textContent = gameState === 'running' ? 'Пауза' : gameState === 'paused' ? 'Продолжить игру' : gameState === 'over' ? 'Попробовать ещё раз' : 'Начать игру';
    $('#snake-action-icon').setAttribute('d', gameState === 'running' ? 'M7 5h3v14H7zM14 5h3v14h-3z' : 'M8 5l11 7-11 7z');
    syncSoftkey();
  }
  function drawSnake() {
    if (!pen) return;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.strokeStyle = '#293d232d'; pen.lineWidth = 1;
    pen.strokeRect(.5, .5, canvas.width - 1, canvas.height - 1);
    const preview = [[12,5],[11,5],[10,5],[10,6],[10,7],[9,7],[8,7],[7,7],[7,6],[7,5],[6,5],[5,5]].map(([x,y]) => ({x,y}));
    const parts = gameState === 'ready' ? preview : snake;
    parts.forEach((part, index) => {
      pen.fillStyle = '#293d23';
      pen.fillRect(part.x * CELL, part.y * CELL, CELL, CELL);
      if (index) { pen.fillStyle = '#6e8350'; pen.fillRect(part.x * CELL + 1, part.y * CELL + 1, 1, 1); }
    });
    if (parts.length) {
      const head = parts[0]; pen.fillStyle = '#b7c58d';
      if (direction.x) { const x = head.x * CELL + (direction.x > 0 ? 3 : 0); pen.fillRect(x, head.y * CELL, 1, 1); pen.fillRect(x, head.y * CELL + 3, 1, 1); }
      else { const y = head.y * CELL + (direction.y > 0 ? 3 : 0); pen.fillRect(head.x * CELL, y, 1, 1); pen.fillRect(head.x * CELL + 3, y, 1, 1); }
    }
    const apple = gameState === 'ready' ? {x:17,y:6} : food;
    if (apple) {
      const x = apple.x * CELL, y = apple.y * CELL;
      pen.fillStyle = '#293d23'; pen.fillRect(x, y + 1, 4, 2); pen.fillRect(x + 1, y, 2, 4);
      pen.fillStyle = '#b7c58d'; pen.fillRect(x + 2, y + 1, 1, 1);
    }
  }

  function clearSent() {
    clearTimeout(sentTimer); sentTimer = null;
    $('#lcd-message').classList.remove('is-sent');
  }
  function renderSms() {
    const text = $('#sms-text').value.slice(0, 160), recipient = $('#sms-to').value;
    $('#sms-text').value = text;
    $('#sms-count').textContent = text.length + ' / 160';
    $('#lcd-sms-count').textContent = text.length + '/160';
    $('#sms-input-mode').textContent = smsCaps ? 'АБВ' : 'абв';
    $('#lcd-recipient').textContent = 'Кому: ' + (recipient.trim() || '...');
    if (!sentTimer) {
      $('#lcd-message').textContent = text || 'Напиши что-нибудь тёплое...';
      $('#lcd-message').scrollTop = $('#lcd-message').scrollHeight;
    }
    $('#sms-send').disabled = !text.trim() || !recipient.trim();
    save('n3310-draft', text); save('n3310-recipient', recipient);
  }
  function insertSms(text) {
    const area = $('#sms-text'), start = area.selectionStart, end = area.selectionEnd;
    clearSent(); tap = null;
    if (area.value.length - (end - start) + text.length > 160) { toast('В одном SMS — 160 символов.'); return; }
    area.setRangeText(text, start, end, 'end'); renderSms();
  }
  function typeSmsKey(key) {
    clearSent();
    if (key === '#') { smsCaps = !smsCaps; tap = null; renderSms(); return; }
    if (key === '0') { insertSms(' '); return; }
    const alphabet = {'1': '.,?!', '2': 'абвг', '3': 'дежз', '4': 'ийкл', '5': 'мноп', '6': 'рсту', '7': 'фхцч', '8': 'шщъы', '9': 'ьэюя', '*': '+-@'};
    let letters = alphabet[key];
    if (!letters) return;
    if (smsCaps) letters = letters.toUpperCase();
    const area = $('#sms-text'), now = performance.now(), start = area.selectionStart, end = area.selectionEnd;
    if (tap && tap.key === key && now - tap.time < 850 && start === tap.start + 1 && start === end) {
      tap.index = (tap.index + 1) % letters.length; tap.time = now;
      area.setRangeText(letters[tap.index], tap.start, tap.start + 1, 'end');
    } else {
      if (area.value.length - (end - start) >= 160) { toast('В одном SMS — 160 символов.'); return; }
      area.setRangeText(letters[0], start, end, 'end');
      tap = {key, index:0, time:now, start};
    }
    renderSms();
  }
  function deleteSms() {
    const area = $('#sms-text'), start = area.selectionStart, end = area.selectionEnd;
    clearSent(); tap = null;
    area.setRangeText('', start === end ? Math.max(0, start - 1) : start, end, 'end'); renderSms();
  }
  function sendSms() {
    wakePhone();
    const message = $('#sms-text').value, to = $('#sms-to').value.trim();
    if (!message.trim() || !to) { toast('Добавь получателя и пару тёплых слов.'); return; }
    clearSent(); tap = null;
    save('n3310-last-sms', JSON.stringify({to, message}));
    $('#lcd-message').textContent = 'Сообщение отправлено!';
    $('#lcd-message').classList.add('is-sent');
    sentTimer = setTimeout(() => { sentTimer = null; $('#lcd-message').classList.remove('is-sent'); renderSms(); }, 2300);
    toast('Демо-SMS сохранено в отправленных. Никакой сети.');
    beep(880, .1);
  }

  function createBars(element, count) {
    return Array.from({length:count}, () => { const bar = document.createElement('i'); element.appendChild(bar); return bar; });
  }
  function idleBars() {
    const heights = [6,10,16,24,18,11,7,14,22,29,20,12];
    deskBars.forEach((bar, i) => { bar.style.height = heights[i % heights.length] + 'px'; });
    phoneBars.forEach((bar, i) => { bar.style.height = Math.round(heights[i % heights.length] * .7) + 'px'; });
  }
  function syncTone() {
    $('#tone-play-label').textContent = tonePlaying ? 'Остановить' : 'Слушать рингтон';
    $('#tone-play-icon').setAttribute('d', tonePlaying ? 'M6 6h12v12H6z' : 'M8 5l11 7-11 7z');
    $('#tone-play').setAttribute('aria-pressed', String(tonePlaying));
    syncSoftkey();
  }
  function scheduleTune() {
    toneStart = performance.now(); oscillators = [];
    const audio = getAudio();
    if (audio) {
      let offset = .035;
      notes.forEach(([frequency, duration]) => {
        const oscillator = audio.createOscillator(), gain = audio.createGain(), start = audio.currentTime + offset;
        oscillator.type = 'square'; oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(.0001, start);
        gain.gain.linearRampToValueAtTime(.045, start + .008);
        gain.gain.setValueAtTime(.045, start + duration * .75);
        gain.gain.exponentialRampToValueAtTime(.0001, start + duration * .94);
        oscillator.connect(gain); gain.connect(masterGain);
        oscillator.start(start); oscillator.stop(start + duration);
        oscillator.onended = () => { oscillator.disconnect(); gain.disconnect(); };
        oscillators.push(oscillator); offset += duration;
      });
    }
    clearTimeout(toneTimer);
    toneTimer = setTimeout(() => {
      if (tonePlaying && repeatTone && powered && mode === 'tone') scheduleTune();
      else stopRingtone();
    }, tuneLength * 1000);
  }
  function animateTone(now) {
    if (!tonePlaying) return;
    const elapsed = Math.max(0, (now - toneStart) / 1000), progress = Math.min(1, elapsed / tuneLength);
    if (analyser) analyser.getByteFrequencyData(frequencyData);
    let offset = 0, active = false;
    for (const note of notes) {
      if (elapsed >= offset && elapsed < offset + note[1] * .9) { active = true; break; }
      offset += note[1];
    }
    const envelope = active ? 1 : .15;
    const height = (i, maximum) => {
      const measured = soundEnabled && analyser ? frequencyData[(i * 3 + 1) % frequencyData.length] / 255 : 0;
      const wave = reducedMotion ? .4 : Math.abs(Math.sin(i * .71 + elapsed * 6)) * .45 + Math.abs(Math.sin(i * .3 - elapsed * 4)) * .35;
      return 3 + Math.max(measured, wave) * maximum * envelope;
    };
    deskBars.forEach((bar, i) => { bar.style.height = height(i, 44) + 'px'; });
    phoneBars.forEach((bar, i) => { bar.style.height = height(i * 2, 29) + 'px'; });
    $('#phone-progress').style.width = progress * 100 + '%';
    $('#tone-clock').textContent = formatTime(elapsed);
    $('#tone-elapsed').textContent = formatTime(elapsed);
    toneFrame = requestAnimationFrame(animateTone);
  }
  function startRingtone() {
    wakePhone(); setSound(true);
    tonePlaying = true; scheduleTune(); syncTone();
    cancelAnimationFrame(toneFrame); toneFrame = requestAnimationFrame(animateTone);
  }
  function stopRingtone() {
    clearTimeout(toneTimer); cancelAnimationFrame(toneFrame);
    oscillators.forEach(oscillator => { try { oscillator.stop(); } catch { /* Already ended. */ } });
    oscillators = []; tonePlaying = false;
    $('#phone-progress').style.width = '0%';
    $('#tone-clock').textContent = '0:00'; $('#tone-elapsed').textContent = '0:00';
    idleBars(); syncTone();
  }
  function toggleRingtone() { tonePlaying ? stopRingtone() : startRingtone(); }

  function primaryAction() {
    if (!powered) { toast('Включи телефон маленькой кнопкой сверху.'); return; }
    beep(500, .025);
    if (mode === 'snake') toggleSnake();
    else if (mode === 'sms') sendSms();
    else toggleRingtone();
  }
  function pressKey(key) {
    if (!powered) { toast('Включи телефон маленькой кнопкой сверху.'); return; }
    beep(430 + (Number(key) || 0) * 35, .035);
    if (mode === 'sms') { typeSmsKey(key); return; }
    if (key === '*') { cycleMode(-1); return; }
    if (key === '#') { cycleMode(1); return; }
    if (mode === 'snake') {
      const directions = {'2':[0,-1],'4':[-1,0],'6':[1,0],'8':[0,1]};
      if (directions[key]) turnSnake(...directions[key]);
      else if (key === '5' || key === '0') toggleSnake();
    } else {
      if (key === '5') toggleRingtone();
      if (key === '2') setVolume(volume + 5, true);
      if (key === '8') setVolume(volume - 5, true);
      if (key === '0') setSound(!soundEnabled);
      if (key === '4' || key === '6') startRingtone();
    }
  }
  function flashKey(key) {
    const button = $$('[data-key]').find(element => element.dataset.key === key);
    if (!button) return;
    button.classList.add('pressed'); setTimeout(() => button.classList.remove('pressed'), 120);
  }
  function rocker(offset) {
    if (!powered) return;
    beep(500, .025);
    if (mode === 'snake') turnSnake(0, offset);
    else if (mode === 'tone') setVolume(volume - offset * 5, true);
    else {
      tap = null;
      const area = $('#sms-text'), position = Math.max(0, Math.min(area.value.length, area.selectionStart + offset * 12));
      area.setSelectionRange(position, position);
    }
  }

  $$('[data-mode]').forEach(button => {
    button.addEventListener('click', () => selectMode(button.dataset.mode));
    button.addEventListener('keydown', event => {
      const offsets = {ArrowRight:1, ArrowDown:1, ArrowLeft:-1, ArrowUp:-1};
      if (offsets[event.key]) {
        event.preventDefault(); event.stopPropagation();
        cycleMode(offsets[event.key]); $('#tab-' + mode).focus();
      }
    });
  });
  $$('[data-key]').forEach(button => button.addEventListener('click', () => {
    flashKey(button.dataset.key); pressKey(button.dataset.key); button.blur();
  }));
  $('#sound-toggle').addEventListener('click', () => { setSound(!soundEnabled); if (soundEnabled) beep(660, .06); });
  $('#power-key').addEventListener('click', () => setPower(!powered));
  $('#phone-select').addEventListener('click', event => { primaryAction(); event.currentTarget.blur(); });
  $('#phone-back').addEventListener('click', event => {
    if (!powered) return;
    beep(320, .03);
    if (mode === 'sms') deleteSms();
    else if (mode === 'tone') stopRingtone();
    else if (gameState === 'running') pauseSnake();
    else resetSnake();
    event.currentTarget.blur();
  });
  $('#phone-up').addEventListener('click', event => { rocker(-1); event.currentTarget.blur(); });
  $('#phone-down').addEventListener('click', event => { rocker(1); event.currentTarget.blur(); });
  $('#snake-action').addEventListener('click', () => { wakePhone(); toggleSnake(); });
  $('#hero-start').addEventListener('click', () => { selectMode('snake'); if (gameState !== 'running') startSnake(); });
  $('#reset-app').addEventListener('click', () => { selectMode('snake'); resetSnake(); });
  $('#snake-speed').addEventListener('change', () => {
    if (gameState === 'running') { clearInterval(gameTimer); gameTimer = setInterval(tickSnake, Number($('#snake-speed').value)); }
  });
  $('#sms-text').addEventListener('input', () => { clearSent(); tap = null; renderSms(); });
  $('#sms-text').addEventListener('pointerdown', () => { tap = null; });
  $('#sms-to').addEventListener('input', () => { clearSent(); renderSms(); });
  $('#sms-send').addEventListener('click', sendSms);
  $('#tone-play').addEventListener('click', toggleRingtone);
  $('#tone-volume').addEventListener('input', event => setVolume(event.target.value));
  $('#tone-repeat').addEventListener('click', () => {
    repeatTone = !repeatTone;
    $('#tone-repeat').classList.toggle('is-active', repeatTone);
    $('#tone-repeat').setAttribute('aria-pressed', String(repeatTone));
    $('#tone-repeat').setAttribute('aria-label', repeatTone ? 'Выключить повтор' : 'Включить повтор');
    $('#tone-repeat').title = repeatTone ? 'Повтор включён' : 'Повтор выключен';
  });
  const dialog = $('#help-dialog');
  $('#help-open').addEventListener('click', () => { pauseSnake(); stopRingtone(); dialog.showModal(); });
  $('#help-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });

  let gesture = null;
  canvas.addEventListener('pointerdown', event => {
    if (!powered) return;
    gesture = {x:event.clientX, y:event.clientY};
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointerup', event => {
    if (!gesture || !powered) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y; gesture = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) toggleSnake();
    else if (Math.abs(dx) > Math.abs(dy)) turnSnake(Math.sign(dx), 0);
    else turnSnake(0, Math.sign(dy));
  });
  canvas.addEventListener('pointercancel', () => { gesture = null; });
  document.addEventListener('keydown', event => {
    if (dialog.open) return;
    const target = event.target;
    const editing = target instanceof Element && (target.matches('input, textarea, select') || target.isContentEditable);
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && mode === 'sms') { event.preventDefault(); sendSms(); return; }
    if (editing || event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === '?') { event.preventDefault(); $('#help-open').click(); return; }
    if (event.key === 'Escape') { if (mode === 'snake') pauseSnake(); else selectMode('snake'); return; }
    const directions = {ArrowUp:[0,-1], ArrowDown:[0,1], ArrowLeft:[-1,0], ArrowRight:[1,0]};
    if (directions[event.key]) {
      event.preventDefault();
      if (mode === 'snake') turnSnake(...directions[event.key]);
      else if (event.key === 'ArrowUp') rocker(-1);
      else if (event.key === 'ArrowDown') rocker(1);
      return;
    }
    if (event.repeat) return;
    if (event.code === 'Space' || event.key === 'Enter') {
      if (target instanceof Element && target.closest('button, a')) return;
      event.preventDefault(); primaryAction(); return;
    }
    if (/^[0-9*#]$/.test(event.key)) { event.preventDefault(); flashKey(event.key); pressKey(event.key); return; }
    if (mode === 'sms' && powered) {
      if (event.key === 'Backspace' || event.key === 'Delete') { event.preventDefault(); deleteSms(); }
      else if (event.key.length === 1) { event.preventDefault(); insertSms(event.key); }
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseSnake(); stopRingtone(); } });
  window.addEventListener('blur', pauseSnake);

  $('#sms-text').value = read('n3310-draft', '').slice(0, 160);
  $('#sms-to').value = read('n3310-recipient', 'Друг').slice(0, 20);
  $('#tone-duration').textContent = formatTime(Math.ceil(tuneLength));
  resetSnake(); renderSms(); idleBars(); syncSound(); syncTone(); selectMode('snake'); updateClock();
  setInterval(updateClock, 15000);
})();
