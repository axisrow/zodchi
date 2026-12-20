'use strict';

const $ = (selector) => document.querySelector(selector);
const tabs = [...document.querySelectorAll('.tab')];
const stage = $('#stage');
const handset = $('#handset');
const lcd = $('#lcd');
const ctx = lcd.getContext('2d');
const modes = ['snake', 'sms', 'tone'];
const names = { snake: 'ЗМЕЙКА', sms: 'SMS', tone: 'РИНГТОН' };
const setText = (node, value) => { if (node.textContent !== String(value)) node.textContent = value; };
const two = (n) => String(n).padStart(2, '0');
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
function load(key) { try { return localStorage.getItem('nokia3310.' + key) || ''; } catch { return ''; } }
function store(key, value) { try { localStorage.setItem('nokia3310.' + key, value); return true; } catch { return false; } }

let powered = true;
let mode = 'snake';
let menuIndex = null;

// The display is drawn on its native pixel grid, including its type.
const glyph = {
  ' ': [0,0,0,0,0,0,0], '?': [14,17,1,2,4,0,4], '!': [4,4,4,4,4,0,4], '.': [0,0,0,0,0,0,4], ',': [0,0,0,0,0,4,8], ':': [0,0,4,0,0,4,0], '-': [0,0,0,31,0,0,0], '/': [1,1,2,4,8,16,16], '+': [0,4,4,31,4,4,0], '*': [0,21,14,31,14,21,0], '#': [10,10,31,10,31,10,10], '↑': [4,14,21,4,4,4,4], '↓': [4,4,4,4,21,14,4], '→': [0,4,2,31,2,4,0], '♯': [10,11,30,10,15,26,10],
  '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14], '2': [14,17,1,2,4,8,31], '3': [30,1,1,14,1,1,30], '4': [2,6,10,18,31,2,2], '5': [31,16,16,30,1,1,30], '6': [14,16,16,30,17,17,14], '7': [31,1,2,4,8,8,8], '8': [14,17,17,14,17,17,14], '9': [14,17,17,15,1,1,14],
  A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30], C: [14,17,16,16,16,17,14], D: [30,17,17,17,17,17,30], E: [31,16,16,30,16,16,31], F: [31,16,16,30,16,16,16], G: [14,17,16,23,17,17,14], H: [17,17,17,31,17,17,17], I: [14,4,4,4,4,4,14], J: [7,2,2,2,18,18,12], K: [17,18,20,24,20,18,17], L: [16,16,16,16,16,16,31], M: [17,27,21,21,17,17,17], N: [17,25,21,19,17,17,17], O: [14,17,17,17,17,17,14], P: [30,17,17,30,16,16,16], Q: [14,17,17,17,21,18,13], R: [30,17,17,30,20,18,17], S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4], U: [17,17,17,17,17,17,14], V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,27,17], X: [17,17,10,4,10,17,17], Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31],
  Б: [31,16,16,30,17,17,30], Г: [31,16,16,16,16,16,16], Д: [14,10,10,10,10,31,17], Ё: [10,0,31,16,30,16,31], Ж: [21,21,14,4,14,21,21], З: [14,17,1,6,1,17,14], И: [17,17,19,21,25,17,17], Й: [10,4,17,19,21,25,17], Л: [7,9,9,9,9,9,17], П: [31,17,17,17,17,17,17], У: [17,17,17,15,1,17,14], Ф: [4,14,21,21,14,4,4], Ц: [18,18,18,18,18,31,1], Ч: [17,17,17,15,1,1,1], Ш: [21,21,21,21,21,21,31], Щ: [21,21,21,21,21,31,1], Ъ: [24,8,8,14,9,9,14], Ы: [17,17,17,29,21,21,29], Ь: [16,16,16,30,17,17,30], Э: [14,17,1,7,1,17,14], Ю: [18,21,21,29,21,21,18], Я: [15,17,17,15,5,9,17]
};
const aliases = { А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X' };
const ink = '#304520';
const soft = '#5b763b';
const line = '#8ba35b';
const green = '#c2d58d';
const pixel = (x, y, w, h, color = ink) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); };
const widthOf = (text) => [...text].length * 6 - 1;
function textAt(value, x, y, color = ink) {
  for (const letter of value) {
    const upper = letter.toUpperCase();
    const rows = glyph[aliases[upper] || upper] || glyph['?'];
    for (let r = 0; r < 7; r++) for (let c = 0; c < 5; c++) {
      if (rows[r] & (16 >> c)) pixel(x + c, y + r, 1, 1, color);
    }
    x += 6;
  }
}
function centered(value, y, color) { textAt(value, Math.floor((120 - widthOf(value)) / 2), y, color); }
function outline(x, y, w, h, color = ink) {
  pixel(x, y, w, 1, color); pixel(x, y + h - 1, w, 1, color);
  pixel(x, y + 1, 1, h - 2, color); pixel(x + w - 1, y + 1, 1, h - 2, color);
}
function header(title) {
  for (let i = 0; i < 4; i++) pixel(6 + i * 3, 11 - (2 + i * 2), 2, 2 + i * 2, soft);
  outline(101, 4, 12, 7, soft); pixel(113, 6, 2, 3, soft);
  for (let i = 0; i < 3; i++) pixel(103 + i * 3, 6, 2, 3, soft);
  centered(title, 4);
  pixel(5, 15, 110, 1, line);
}
function softLabel(label) { centered(label, 75); }
function draw() {
  if (!ctx) return;
  pixel(0, 0, 120, 84, powered ? green : '#8f9b72');
  if (!powered) return;
  if (menuIndex !== null) {
    header('МЕНЮ');
    modes.forEach((value, i) => {
      const y = 20 + i * 17;
      if (i === menuIndex) pixel(5, y - 2, 110, 13, ink);
      textAt((i + 1) + '. ' + names[value], 9, y, i === menuIndex ? green : ink);
      if (i === menuIndex) textAt('→', 103, y, green);
    });
    softLabel('ВЫБРАТЬ');
  } else if (mode === 'snake') drawGame();
  else if (mode === 'sms') drawSms();
  else drawTone();
}

// Snake
const cols = 21;
const rows = 8;
const cell = 5;
const dirs = { up: [0,-1], down: [0,1], left: [-1,0], right: [1,0] };
const initialBody = [[11,2],[10,2],[9,2],[8,2],[7,2],[6,2],[6,3],[6,4],[6,5],[5,5],[4,5]];
const storedBest = Number(load('best'));
const game = { state: 'ready', body: [], food: null, direction: 'right', next: null, score: 0, best: Number.isSafeInteger(storedBest) && storedBest > 0 ? storedBest : 0, timer: 0 };
const gamePlay = $('#game-play');
const gameReset = $('#game-reset');
const gameStatus = $('#game-status');
const score = $('#score');
const best = $('#best');
const gameLabels = {
  ready: ['Готова к игре', 'Начать игру', 'СТАРТ'],
  running: ['Идёт игра', 'Пауза', 'ПАУЗА'],
  paused: ['Пауза', 'Продолжить', 'ДАЛЕЕ'],
  over: ['Игра окончена', 'Играть снова', 'СНОВА'],
  won: ['Победа', 'Играть снова', 'СНОВА']
};
function refreshGame() {
  const [status, action] = gameLabels[game.state];
  setText(gameStatus, powered ? status : 'Телефон выключен');
  gameStatus.dataset.state = game.state === 'won' ? 'done' : game.state;
  setText(gamePlay.querySelector('span'), action);
  gamePlay.querySelector('use').setAttribute('href', game.state === 'running' ? '#i-pause' : '#i-play');
  gamePlay.disabled = gameReset.disabled = !powered;
  setText(score, two(game.score)); setText(best, two(game.best));
}
function resetGame() {
  clearTimeout(game.timer);
  Object.assign(game, { state: 'ready', body: initialBody.map((p) => p.slice()), food: [16,4], direction: 'right', next: null, score: 0, timer: 0 });
  refreshGame(); refreshNavi(); draw();
}
function scheduleTick() { game.timer = setTimeout(tick, Math.max(78, 208 - game.score * .64)); }
function startGame() {
  if (game.state === 'over' || game.state === 'won') resetGame();
  game.state = 'running';
  refreshGame(); refreshNavi(); draw(); scheduleTick();
}
function pauseGame() {
  if (game.state !== 'running') return;
  clearTimeout(game.timer); game.timer = 0; game.next = null; game.state = 'paused';
  refreshGame(); refreshNavi(); draw();
}
function toggleGame() {
  if (!powered) return;
  if (game.state === 'running') pauseGame();
  else startGame();
}
function steer(dir) {
  if (!powered || mode !== 'snake' || menuIndex !== null) return;
  if (game.state === 'ready') startGame();
  if (game.state !== 'running' || game.next || dir === game.direction) return;
  const [dx, dy] = dirs[dir];
  const [oldX, oldY] = dirs[game.direction];
  if (dx + oldX !== 0 || dy + oldY !== 0) game.next = dir;
}
const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
function pickFood() {
  const free = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    if (!game.body.some((p) => p[0] === x && p[1] === y)) free.push([x, y]);
  }
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}
function tick() {
  game.timer = 0;
  if (game.state !== 'running') return;
  game.direction = game.next || game.direction;
  game.next = null;
  const [dx, dy] = dirs[game.direction];
  const next = [game.body[0][0] + dx, game.body[0][1] + dy];
  const ate = same(next, game.food);
  const bodyCount = game.body.length - (ate ? 0 : 1);
  if (next[0] < 0 || next[1] < 0 || next[0] >= cols || next[1] >= rows || game.body.some((p, i) => i < bodyCount && same(p, next))) {
    game.state = 'over';
  } else {
    game.body.unshift(next);
    if (ate) {
      game.score += 10;
      if (game.score > game.best) { game.best = game.score; store('best', game.best); }
      game.food = pickFood();
      if (!game.food) game.state = 'won';
    } else game.body.pop();
  }
  if (ate || game.state !== 'running') { refreshGame(); refreshNavi(); }
  draw();
  if (game.state === 'running') scheduleTick();
}
function drawGame() {
  header('ЗМЕЙКА');
  textAt('СЧЁТ ' + two(game.score), 7, 19);
  const record = 'РЕК ' + two(game.best);
  textAt(record, 113 - widthOf(record), 19, soft);
  const x = 8, y = 30;
  outline(x - 1, y - 1, cols * cell + 2, rows * cell + 2, line);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) pixel(x + c * cell + 2, y + r * cell + 2, 1, 1, '#adc176');
  game.body.forEach(([c, r], i) => {
    const px = x + c * cell, py = y + r * cell;
    pixel(px, py, cell, cell);
    if (i === 0) {
      const [dx, dy] = dirs[game.direction];
      pixel(px + 2 + dx, py + 2 + dy, 1, 1, green);
    } else pixel(px + 2, py + 2, 1, 1, '#6d8749');
  });
  if (game.food) {
    const px = x + game.food[0] * cell, py = y + game.food[1] * cell;
    pixel(px + 2, py, 1, 2); pixel(px, py + 1, 5, 3); pixel(px + 1, py + 4, 3, 1); pixel(px + 1, py + 2, 1, 1, green);
  }
  const overlay = { paused: 'ПАУЗА', over: 'ФИНИШ', won: 'ПОБЕДА' }[game.state];
  if (overlay) {
    pixel(32, 41, 56, 17, green); outline(32, 41, 56, 17);
    centered(overlay, 46);
  }
  softLabel(gameLabels[game.state][2]);
}

// The keypad uses multi-tap entry; the textarea is an equivalent direct input.
const keyRows = [ ['1', '.,!?'], ['2', 'АБВГ'], ['3', 'ДЕЁЖЗ'], ['4', 'ИЙКЛ'], ['5', 'МНОП'], ['6', 'РСТУ'], ['7', 'ФХЦЧ'], ['8', 'ШЩЪЫ'], ['9', 'ЬЭЮЯ'], ['*', '+'], ['0', '␣'], ['#', 'Аа'] ];
const keyButtons = {};
const letterKeys = {};
for (const [key, letters] of keyRows) {
  const button = document.createElement('button');
  button.type = 'button'; button.className = 'phone-key';
  button.setAttribute('aria-label', key === '*' ? '* — меню' : key === '0' ? '0 — пробел' : key === '#' ? '# — регистр' : key + ' — ' + letters);
  const num = document.createElement('span'); num.className = 'digit'; num.textContent = key;
  const small = document.createElement('small'); small.textContent = letters;
  button.append(num, small); $('#keypad').append(button); keyButtons[key] = button;
  if (/^[1-9]$/.test(key)) letterKeys[key] = [...letters, key];
  button.addEventListener('click', () => pressKey(key));
}
const draftInput = $('#draft');
const draftCount = $('#sms-count');
const smsSave = $('#sms-save');
const smsClear = $('#sms-clear');
const smsFeedback = $('#sms-feedback');
const defaultFeedback = 'Сообщение не отправляется.';
const maxDraft = draftInput.maxLength;
let draft = load('draft').slice(0, maxDraft);
let upperCase = true;
let tap = null;
let tapTimer = 0;
let smsScroll = 0;
let smsNotice = '';
function commitTap() { clearTimeout(tapTimer); tap = null; }
function refreshSms(skipInput = false) {
  if (!skipInput && draftInput.value !== draft) draftInput.value = draft;
  setText(draftCount, draft.length + ' / ' + maxDraft);
  draftInput.disabled = !powered;
  smsSave.disabled = smsClear.disabled = !powered || !draft.length;
}
function editSms(skipInput = false) {
  smsScroll = 0; smsNotice = '';
  setText(smsFeedback, defaultFeedback);
  refreshSms(skipInput); draw();
}
function smsKey(key) {
  if (key === '#') { commitTap(); upperCase = !upperCase; draw(); return; }
  if (key === '0') {
    commitTap();
    if (draft.length < maxDraft) { draft += ' '; editSms(); }
    return;
  }
  const options = letterKeys[key];
  if (!options) return;
  const now = performance.now();
  const cycling = tap && tap.key === key && tap.until > now;
  if (!cycling && draft.length >= maxDraft) return;
  const i = cycling ? (tap.i + 1) % options.length : 0;
  const char = upperCase ? options[i] : options[i].toLowerCase();
  if (cycling) draft = draft.slice(0, -1) + char;
  else draft += char;
  clearTimeout(tapTimer);
  tap = { key, i, until: now + 800 };
  tapTimer = setTimeout(() => { tap = null; draw(); }, 805);
  editSms();
}
function saveDraft() {
  if (!powered) return;
  commitTap();
  if (!draft.length) { smsNotice = 'ПУСТО'; setText(smsFeedback, 'Сначала наберите сообщение.'); }
  else if (store('draft', draft)) { smsNotice = 'СОХРАНЕНО'; setText(smsFeedback, 'Черновик сохранён на этом устройстве.'); }
  else { smsNotice = 'ОШИБКА'; setText(smsFeedback, 'Не удалось сохранить черновик.'); }
  draw();
}
function smsRows() {
  return draft.split('\n').flatMap((logical) => {
    const chars = [...logical];
    if (!chars.length) return [[]];
    const result = [];
    for (let i = 0; i < chars.length; i += 18) result.push(chars.slice(i, i + 18));
    return result;
  });
}
function drawSms() {
  header('SMS');
  textAt(draft.length + '/' + maxDraft, 6, 19, soft);
  textAt(upperCase ? 'АБ ↑' : 'АБ ↓', 91, 19, soft);
  const all = smsRows();
  const first = Math.max(0, all.length - 5 - smsScroll);
  const visible = all.slice(first, first + 5);
  if (!draft) textAt('ВАШЕ СООБЩЕНИЕ', 6, 32, soft);
  else {
    visible.forEach((row, i) => textAt(row.join(''), 6, 30 + i * 9));
    if (tap && first + visible.length === all.length) {
      pixel(6 + (visible[visible.length - 1].length - 1) * 6, 37 + (visible.length - 1) * 9, 5, 1);
    }
  }
  softLabel(smsNotice || 'СОХРАНИТЬ');
}

// A monophonic melody and its lights share the same audio clock.
const tune = [[76,.25,'E5'],[74,.25,'D5'],[66,.5,'F♯4'],[68,.5,'G♯4'],[73,.25,'C♯5'],[71,.25,'B4'],[62,.5,'D4'],[64,.5,'E4'],[71,.25,'B4'],[69,.25,'A4'],[61,.5,'C♯4'],[64,.5,'E4'],[69,1.5,'A4']];
let tuneLength = 0;
const notes = tune.map(([midi, beats, name]) => {
  const duration = beats * .62;
  const note = { midi, name, duration, start: tuneLength };
  tuneLength += duration;
  return note;
});
const tone = { ctx: null, gain: null, nodes: [], token: 0, frame: 0, playing: false, failed: false, index: -1, elapsed: 0 };
const tonePlay = $('#tone-play');
const toneStatus = $('#tone-status');
const toneNote = $('#tone-note');
const toneTime = $('#tone-time');
const toneProgress = $('#tone-progress');
const volume = $('#volume');
const noteBars = notes.map((note) => {
  const bar = document.createElement('span'); bar.className = 'note-bar';
  bar.style.setProperty('--height', (22 + (note.midi - 61) * 4.8) + '%');
  $('#note-bars').append(bar);
  return bar;
});
const showTime = (seconds) => Math.floor(seconds / 60) + ':' + two(seconds % 60);
setText($('#tone-total'), showTime(Math.ceil(tuneLength)));
function refreshMeter() {
  setText(toneNote, notes[tone.index]?.name || '––');
  noteBars.forEach((bar, i) => {
    bar.classList.toggle('active', tone.index === i);
    bar.classList.toggle('past', i < tone.index || tone.elapsed === tuneLength);
  });
}
function refreshProgress() {
  toneProgress.style.transform = 'scaleX(' + clamp(tone.elapsed / tuneLength, 0, 1) + ')';
  setText(toneTime, showTime(tone.elapsed === tuneLength ? Math.ceil(tuneLength) : Math.floor(tone.elapsed)));
}
function refreshTone() {
  const status = !powered ? 'Телефон выключен' : tone.failed ? 'Звук недоступен' : tone.playing ? 'Звучит' : tone.elapsed === tuneLength ? 'Завершено' : 'Ожидание';
  setText(toneStatus, status);
  toneStatus.dataset.state = tone.failed ? 'over' : tone.playing ? 'running' : tone.elapsed === tuneLength ? 'done' : 'ready';
  setText(tonePlay.querySelector('span'), tone.playing ? 'Остановить' : 'Воспроизвести');
  tonePlay.querySelector('use').setAttribute('href', tone.playing ? '#i-stop' : '#i-play');
  tonePlay.disabled = volume.disabled = !powered;
  refreshMeter(); refreshProgress();
}
function setVolume(value) {
  volume.value = clamp(value, 0, 100);
  if (tone.gain) tone.gain.gain.setTargetAtTime(Number(volume.value) / 100, tone.ctx.currentTime, .02);
}
function stopTone(finished = false) {
  tone.token++;
  cancelAnimationFrame(tone.frame);
  tone.nodes.forEach(({ oscillator, envelope }) => {
    try { oscillator.stop(); } catch { /* The voice already ended. */ }
    oscillator.disconnect(); envelope.disconnect();
  });
  Object.assign(tone, { nodes: [], frame: 0, playing: false, failed: false, index: -1, elapsed: finished ? tuneLength : 0 });
  refreshTone(); refreshNavi(); draw();
}
async function toggleTone() {
  if (!powered || mode !== 'tone') return;
  if (tone.playing) { stopTone(); return; }
  const token = ++tone.token;
  Object.assign(tone, { playing: true, failed: false, index: -1, elapsed: 0 });
  refreshTone(); refreshNavi(); draw();
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) throw new Error('Audio unavailable');
    if (!tone.ctx) {
      tone.ctx = new Audio();
      tone.gain = tone.ctx.createGain();
      const filter = tone.ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 2300;
      tone.gain.gain.value = Number(volume.value) / 100;
      tone.gain.connect(filter); filter.connect(tone.ctx.destination);
    }
    await tone.ctx.resume();
    if (token !== tone.token) return;
    const start = tone.ctx.currentTime + .035;
    notes.forEach((note) => {
      const oscillator = tone.ctx.createOscillator();
      const envelope = tone.ctx.createGain();
      const at = start + note.start;
      const end = at + note.duration * .92;
      oscillator.type = 'square';
      oscillator.frequency.value = 440 * 2 ** ((note.midi - 69) / 12);
      envelope.gain.setValueAtTime(0, at);
      envelope.gain.linearRampToValueAtTime(.105, at + .009);
      envelope.gain.setValueAtTime(.085, end - .026);
      envelope.gain.linearRampToValueAtTime(0, end);
      oscillator.connect(envelope); envelope.connect(tone.gain);
      oscillator.start(at); oscillator.stop(end + .008);
      tone.nodes.push({ oscillator, envelope });
    });
    const animate = () => {
      if (token !== tone.token) return;
      tone.elapsed = Math.max(0, tone.ctx.currentTime - start);
      if (tone.elapsed >= tuneLength) { stopTone(true); return; }
      refreshProgress();
      const next = notes.findIndex(({ start: begin, duration }) => tone.elapsed >= begin && tone.elapsed < begin + duration);
      if (next !== tone.index) { tone.index = next; refreshMeter(); draw(); }
      tone.frame = requestAnimationFrame(animate);
    };
    tone.frame = requestAnimationFrame(animate);
  } catch {
    if (token !== tone.token) return;
    stopTone(); tone.failed = true; refreshTone(); draw();
  }
}
function drawTone() {
  header('РИНГТОН');
  centered(tone.index >= 0 ? 'НОТА ' + notes[tone.index].name : 'NOKIA TUNE', 20);
  pixel(7, 68, 106, 1, line);
  notes.forEach((note, i) => {
    const h = Math.round(9 + (note.midi - 61) * 1.65);
    const color = i === tone.index ? ink : i < tone.index ? soft : '#8ea862';
    for (let step = 0; step < h; step += 4) pixel(8 + i * 8, 65 - step, 6, 2, color);
  });
  softLabel(tone.failed ? 'НЕТ ЗВУКА' : tone.playing ? 'СТОП' : 'ИГРАТЬ');
}

// The phone and the tabs operate on the same state.
const navi = $('#device-select');
const powerBadge = $('#power-badge');
const powerKey = $('#device-power');
const screenNames = { snake: 'Змейка', sms: 'новое SMS', tone: 'рингтон' };
function refreshNavi() {
  const label = !powered ? 'Телефон выключен' : menuIndex !== null ? 'Выбрать режим' : mode === 'snake' ? gameLabels[game.state][1] : mode === 'sms' ? 'Сохранить черновик' : tone.playing ? 'Остановить рингтон' : 'Воспроизвести рингтон';
  navi.setAttribute('aria-label', label); navi.title = label;
  lcd.setAttribute('aria-label', powered ? 'Пиксельный экран: ' + (menuIndex !== null ? 'меню' : screenNames[mode]) : 'Пиксельный экран выключен');
}
function activate(next, focus = false) {
  menuIndex = null;
  if (mode !== next) {
    if (mode === 'snake') pauseGame();
    if (mode === 'sms') commitTap();
    if (mode === 'tone') stopTone();
  }
  mode = next;
  handset.dataset.mode = mode;
  tabs.forEach((tab) => {
    const active = tab.dataset.mode === mode;
    tab.setAttribute('aria-selected', String(active)); tab.tabIndex = active ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    if (focus && active) tab.focus();
  });
  refreshNavi(); draw();
}
function togglePower() {
  powered = !powered;
  menuIndex = null;
  if (!powered) { pauseGame(); commitTap(); stopTone(); }
  stage.dataset.power = powered ? 'on' : 'off';
  powerBadge.setAttribute('aria-pressed', String(powered)); powerKey.setAttribute('aria-pressed', String(powered));
  setText($('#power-text'), powered ? 'Телефон включён' : 'Телефон выключен');
  stage.querySelectorAll('.phone-key').forEach((key) => { key.disabled = !powered; });
  refreshGame(); refreshSms(); refreshTone(); refreshNavi(); draw();
}
function openMenu() {
  if (!powered) return;
  if (menuIndex !== null) { menuIndex = null; refreshNavi(); draw(); return; }
  pauseGame(); if (tone.playing) stopTone(); commitTap();
  menuIndex = modes.indexOf(mode); refreshNavi(); draw();
}
function select() {
  if (!powered) return;
  if (menuIndex !== null) activate(modes[menuIndex]);
  else if (mode === 'snake') toggleGame();
  else if (mode === 'sms') saveDraft();
  else toggleTone();
}
function back() {
  if (!powered) return;
  if (menuIndex !== null) { menuIndex = null; refreshNavi(); draw(); }
  else if (mode === 'sms' && draft.length) { commitTap(); draft = [...draft].slice(0, -1).join(''); editSms(); }
  else openMenu();
}
function rock(step) {
  if (!powered) return;
  if (menuIndex !== null) { menuIndex = (menuIndex + step + modes.length) % modes.length; draw(); }
  else if (mode === 'snake') steer(step < 0 ? 'up' : 'down');
  else if (mode === 'tone') setVolume(Number(volume.value) + (step < 0 ? 10 : -10));
  else { smsScroll = clamp(smsScroll - step, 0, Math.max(0, smsRows().length - 5)); draw(); }
}
const numberDirections = { '2': 'up', '4': 'left', '6': 'right', '8': 'down' };
function pressKey(key) {
  if (!powered) return;
  if (key === '*') { openMenu(); return; }
  if (menuIndex !== null) {
    if (key === '2') rock(-1);
    if (key === '8') rock(1);
    if (key === '5') select();
  } else if (mode === 'sms') smsKey(key);
  else if (key === '5') select();
  else if (mode === 'snake' && numberDirections[key]) steer(numberDirections[key]);
}

powerBadge.addEventListener('click', togglePower);
powerKey.addEventListener('click', togglePower);
$('#device-back').addEventListener('click', back);
navi.addEventListener('click', select);
$('#device-up').addEventListener('click', () => rock(-1));
$('#device-down').addEventListener('click', () => rock(1));
for (const tab of tabs) {
  tab.addEventListener('click', () => activate(tab.dataset.mode));
  tab.addEventListener('keydown', (event) => {
    const i = tabs.indexOf(tab);
    const target = { ArrowLeft: (i + 2) % 3, ArrowRight: (i + 1) % 3, Home: 0, End: 2 }[event.key];
    if (target === undefined) return;
    event.preventDefault(); activate(modes[target], true);
  });
}
function dismissMenu() { menuIndex = null; refreshNavi(); }
gamePlay.addEventListener('click', () => { dismissMenu(); toggleGame(); });
gameReset.addEventListener('click', () => { dismissMenu(); resetGame(); });
tonePlay.addEventListener('click', () => { dismissMenu(); toggleTone(); });
volume.addEventListener('input', () => setVolume(Number(volume.value)));
smsSave.addEventListener('click', () => { dismissMenu(); saveDraft(); });
smsClear.addEventListener('click', () => {
  dismissMenu(); commitTap(); draft = ''; editSms();
  setText(smsFeedback, store('draft', '') ? 'Черновик очищен.' : 'Текст очищен, но изменить сохранённый черновик не удалось.');
  draftInput.focus();
});
draftInput.addEventListener('input', () => {
  dismissMenu(); commitTap(); draft = draftInput.value.slice(0, maxDraft); editSms(draftInput.value === draft);
});
const keyboardDirections = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
document.addEventListener('keydown', (event) => {
  if (event.defaultPrevented || !powered || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
  const target = event.target;
  if (target.closest?.('input, textarea, select, [contenteditable], [role=tab]')) return;
  const k = event.key;
  if (k === 'Escape') {
    if (menuIndex !== null) back();
    else if (mode === 'snake') pauseGame();
    else if (mode === 'tone' && tone.playing) stopTone();
    return;
  }
  if (menuIndex !== null && (k === 'ArrowUp' || k === 'ArrowDown')) { event.preventDefault(); rock(k === 'ArrowUp' ? -1 : 1); return; }
  if (/^[0-9*#]$/.test(k)) {
    if (k === '*' || mode === 'sms' || k === '5' || (mode === 'snake' && numberDirections[k]) || menuIndex !== null) {
      event.preventDefault();
      if (!event.repeat || (mode === 'snake' && numberDirections[k])) {
        const button = keyButtons[k]; button.classList.add('is-pressed');
        setTimeout(() => button.classList.remove('is-pressed'), 110); pressKey(k);
      }
    }
    return;
  }
  if (mode === 'sms' && k === 'Backspace') { event.preventDefault(); if (draft || menuIndex !== null) back(); return; }
  const dir = keyboardDirections[k] || keyboardDirections[event.code];
  if (mode === 'snake' && menuIndex === null && dir) { event.preventDefault(); steer(dir); return; }
  if (!target.closest?.('button, a') && (k === ' ' || (k === 'Enter' && menuIndex !== null))) {
    if (menuIndex !== null || mode !== 'sms') { event.preventDefault(); if (!event.repeat) select(); }
  }
});
let swipe = null;
lcd.addEventListener('pointerdown', (event) => {
  if (!powered || mode !== 'snake' || menuIndex !== null) return;
  swipe = { id: event.pointerId, x: event.clientX, y: event.clientY };
  lcd.setPointerCapture(event.pointerId);
});
lcd.addEventListener('pointerup', (event) => {
  if (swipe?.id !== event.pointerId) return;
  const x = event.clientX - swipe.x, y = event.clientY - swipe.y;
  swipe = null;
  if (Math.max(Math.abs(x), Math.abs(y)) < 12) return;
  steer(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : (y > 0 ? 'down' : 'up'));
});
lcd.addEventListener('pointercancel', () => { swipe = null; });
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { pauseGame(); if (tone.playing) stopTone(); }
});

resetGame();
refreshSms();
refreshTone();
