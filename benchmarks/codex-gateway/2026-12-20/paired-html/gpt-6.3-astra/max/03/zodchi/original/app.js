(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const app = $('app');
  const display = $('display');
  const canvas = $('lcd');
  const ctx = canvas.getContext('2d');
  const writer = $('message');
  const guide = $('guide');
  const modes = ['snake', 'sms', 'tune'];
  const appButtons = [...document.querySelectorAll('[data-app]')];
  const panes = [...document.querySelectorAll('[data-pane]')];
  let mode = 'snake';
  let powered = true;
  let muted = false;
  let volume = .65;
  let audio = null;
  let master = null;
  let voices = [];
  const say = text => { $('status').textContent = text; };

  // Each key has a recessed socket, a bevel and a separately moving cap.
  const latin = ['', '', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz'];
  const russian = ['', '', 'абвг', 'деёжз', 'ийкл', 'мноп', 'рсту', 'фхцч', 'шщъы', 'ьэюя'];
  function key(code, label, shape, x, y, angle, face) {
    return `<g class='key' data-key='${code}' role='button' tabindex='0' aria-label='${label}' transform='translate(${x} ${y}) rotate(${angle})'>
      <use href='#${shape}' transform='translate(0 1.4)' fill='#091328' stroke='url(#socket)' stroke-width='8.5'/>
      <use href='#${shape}' transform='translate(0 1)' fill='#0a1424' stroke='#071020' stroke-width='4.4'/>
      <g class='travel'>
        <use href='#${shape}' transform='translate(0 1.5)' fill='url(#wall)' stroke='#576374' stroke-width='.9'/>
        <use href='#${shape}' transform='translate(-.35 -1.8) scale(.985 .935)' fill='url(#cap)' stroke='#dce3e9' stroke-width='.9'/>
        <use href='#${shape}' transform='translate(-.35 -1.8) scale(.974 .917)' fill='url(#keyGlint)'/>
        <g class='ink' transform='translate(0 -1.5)'>${face}</g>
      </g>
    </g>`;
  }
  let keys = key('ok', 'Выбрать', 'actionKey', 180, 364, 0, `<path d='M-33-4Q0 2 33-4' fill='none' stroke='#f3f8fc' stroke-width='7.8' stroke-linecap='round' transform='translate(0 1.5)'/><path d='M-33-4Q0 2 33-4' fill='none' stroke='#546a82' stroke-width='7.8' stroke-linecap='round'/><path d='M-33-4Q0 2 33-4' fill='none' stroke='url(#blueLine)' stroke-width='6.3' stroke-linecap='round'/>`);
  keys += key('c', 'Стереть или вернуться', 'clearKey', 75, 382, 0, `<text x='-7' y='15' font-size='27' font-weight='500'>C</text>`);
  keys += key('up', 'Вверх', 'upKey', 301, 370, 0, `<path d='M-8 5 2-8 12 5Z'/>`);
  keys += key('down', 'Вниз', 'downKey', 272, 402, 0, `<path d='M-11-4 0 9 11-4Z'/>`);
  const numeric = ['1','2','3','4','5','6','7','8','9','*','0','#'];
  numeric.forEach((code, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = col === 1 ? 180 : col === 0 ? 80 + row * .8 : 280 - row * .8;
    const y = 470 + row * 64 + (col === 1 ? 10 : 0);
    const angle = (1 - col) * (9 - row * .8);
    let art = `<text class='digit' x='-15' y='9'>${code}</text>`;
    if (code === '1') {
      art += `<g fill='none' stroke='currentColor' stroke-width='2.2'><circle cx='6' cy='1' r='4.7'/><circle cx='20' cy='1' r='4.7'/><path d='M6 5.7H20'/></g>`;
    } else if (code === '0') {
      art += `<path d='M3 0V5H24V0' stroke='currentColor' stroke-width='2.1' fill='none'/>`;
    } else if (code === '*') {
      art = `<g stroke='currentColor' stroke-width='3.7' stroke-linecap='round'><path d='M-14-10V10M-23-5-5 5M-23 5-5-5'/></g><path d='M9 1H24M16.5-6.5V8.5' stroke='currentColor' stroke-width='2.1'/>`;
    } else if (code === '#') {
      art = `<text class='digit' x='-14' y='9'>#</text><path d='M6 1 15-8 24 1H19V8H11V1Z' stroke='currentColor' stroke-width='1.8' fill='none'/>`;
    } else {
      art += `<text class='letters' data-letter='${code}' x='13' y='5'>${latin[code]}</text>`;
    }
    keys += key(code, code, col === 1 ? 'midKey' : 'numKey', x, y, angle, `<g transform='rotate(${-angle * .45})'>${art}</g>`);
  });
  $('keypad').innerHTML = keys;
  const allKeys = [...document.querySelectorAll('[data-key]')];
  function flash(code) {
    allKeys.filter(el => el.dataset.key === code).forEach(el => {
      el.classList.add('pressed');
      clearTimeout(el.releaseTimer);
      el.releaseTimer = setTimeout(() => el.classList.remove('pressed'), 115);
    });
  }

  // The LCD is a genuine 84 by 48 monochrome bitmap.
  const W = 84, H = 48;
  const pixels = new Uint8Array(W * H);
  function box(x, y, w, h, ink = 1) {
    x = Math.round(x); y = Math.round(y);
    const end = Math.min(W, x + w);
    const start = Math.max(0, x);
    if (end <= start) return;
    for (let j = Math.max(0, y); j < Math.min(y + h, H); j++) pixels.fill(ink, j * W + start, j * W + end);
  }
  function sprite(x, y, rows, ink = 1) {
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) if (row[i] === '#') box(x + i, y + j, 1, 1, ink);
    });
  }
  const font = {
    ' ':[0,0,0,0,0,0,0], '0':[14,17,19,21,25,17,14], '1':[4,12,4,4,4,4,14], '2':[14,17,1,2,4,8,31], '3':[30,1,1,14,1,1,30], '4':[2,6,10,18,31,2,2], '5':[31,16,16,30,1,1,30], '6':[14,16,16,30,17,17,14], '7':[31,1,2,4,8,8,8], '8':[14,17,17,14,17,17,14], '9':[14,17,17,15,1,1,14],
    А:[14,17,17,31,17,17,17], Б:[31,16,16,30,17,17,30], В:[30,17,17,30,17,17,30], Г:[31,16,16,16,16,16,16], Д:[6,10,10,10,10,31,17], Е:[31,16,16,30,16,16,31], Ё:[10,0,31,16,30,16,31], Ж:[21,21,21,14,21,21,21], З:[30,1,1,14,1,1,30], И:[17,17,19,21,25,17,17], Й:[10,4,17,19,21,25,17], К:[17,18,20,24,20,18,17], Л:[7,9,9,9,9,9,17], М:[17,27,21,21,17,17,17], Н:[17,17,17,31,17,17,17], О:[14,17,17,17,17,17,14], П:[31,17,17,17,17,17,17], Р:[30,17,17,30,16,16,16], С:[15,16,16,16,16,16,15], Т:[31,4,4,4,4,4,4], У:[17,17,17,15,1,1,14], Ф:[4,14,21,21,21,14,4], Х:[17,17,10,4,10,17,17], Ц:[18,18,18,18,18,31,1], Ч:[17,17,17,15,1,1,1], Ш:[21,21,21,21,21,21,31], Щ:[21,21,21,21,21,31,1], Ъ:[24,8,8,14,9,9,14], Ы:[17,17,17,29,21,21,29], Ь:[16,16,16,30,17,17,30], Э:[30,1,1,15,1,1,30], Ю:[18,21,21,29,21,21,18], Я:[15,17,17,15,5,9,17],
    а:[0,0,14,1,15,17,15], б:[3,12,16,30,17,17,14], в:[0,0,30,17,30,17,30], г:[0,0,31,16,16,16,16], д:[0,0,6,10,10,31,17], е:[0,0,14,17,31,16,14], ё:[10,0,14,17,31,16,14], ж:[0,0,21,21,14,21,21], з:[0,0,30,1,14,1,30], и:[0,0,17,19,21,25,17], й:[10,4,17,19,21,25,17], к:[0,0,17,18,28,18,17], л:[0,0,7,9,9,9,17], м:[0,0,17,27,21,17,17], н:[0,0,17,17,31,17,17], о:[0,0,14,17,17,17,14], п:[0,0,31,17,17,17,17], р:[0,0,30,17,30,16,16], с:[0,0,15,16,16,16,15], т:[0,0,31,4,4,4,4], у:[0,0,17,17,15,1,14], ф:[0,4,14,21,21,14,4], х:[0,0,17,10,4,10,17], ц:[0,0,18,18,18,31,1], ч:[0,0,17,17,15,1,1], ш:[0,0,21,21,21,21,31], щ:[0,0,21,21,21,31,1], ъ:[0,0,24,8,14,9,14], ы:[0,0,17,17,29,21,29], ь:[0,0,16,16,30,17,30], э:[0,0,30,1,15,1,30], ю:[0,0,18,21,29,21,18], я:[0,0,15,17,15,9,17],
    D:[30,17,17,17,17,17,30], F:[31,16,16,30,16,16,16], G:[14,17,16,23,17,17,15], I:[14,4,4,4,4,4,14], J:[7,2,2,2,2,18,12], L:[16,16,16,16,16,16,31], N:[17,25,25,21,19,19,17], Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17], S:[15,16,16,14,1,1,30], U:[17,17,17,17,17,17,14], V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,21,10], Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
    b:[16,16,30,17,17,17,30], d:[1,1,15,17,17,17,15], f:[6,9,8,28,8,8,8], g:[0,0,15,17,15,1,14], h:[16,16,30,17,17,17,17], i:[4,0,12,4,4,4,14], j:[2,0,6,2,2,18,12], k:[16,16,17,18,28,18,17], l:[12,4,4,4,4,4,14], m:[0,0,26,21,21,21,21], n:[0,0,30,17,17,17,17], q:[0,0,15,17,15,1,1], r:[0,0,22,25,16,16,16], s:[0,0,15,16,14,1,30], t:[8,8,28,8,8,9,6], u:[0,0,17,17,17,19,13], v:[0,0,17,17,17,10,4], w:[0,0,17,17,21,21,10], z:[0,0,31,2,4,8,31],
    '.':[0,0,0,0,0,6,6], ',':[0,0,0,0,6,6,4], ':':[0,6,6,0,6,6,0], ';':[0,6,6,0,6,6,4], '!':[4,4,4,4,4,0,4], '?':[14,17,1,2,4,0,4], '-':[0,0,0,31,0,0,0], '+':[0,4,4,31,4,4,0], '=':[0,31,0,31,0,0,0], '*':[0,21,14,31,14,21,0], '#':[10,31,10,10,31,10,0], '/':[1,1,2,4,8,16,16], '(':[2,4,8,8,8,4,2], ')':[8,4,2,2,2,4,8], '@':[14,17,23,21,23,16,14], '%':[24,25,2,4,8,19,3], '_':[0,0,0,0,0,0,31], '<':[1,2,4,8,4,2,1], '>':[16,8,4,2,4,8,16]
  };
  for (const [letter, alias] of Object.entries({A:'А',B:'В',C:'С',E:'Е',H:'Н',K:'К',M:'М',O:'О',P:'Р',T:'Т',X:'Х',a:'а',c:'с',e:'е',o:'о',p:'р',x:'х',y:'у'})) font[letter] = font[alias];
  font[String.fromCharCode(34)] = [10,10,10,0,0,0,0];
  font[String.fromCharCode(39)] = [4,4,8,0,0,0,0];
  function text(value, x, y, size = 1, ink = 1) {
    const letters = Array.from(String(value));
    if (x === null) x = Math.floor((W - (letters.length * 6 - 1) * size) / 2);
    letters.forEach((ch, index) => {
      const glyph = font[ch] || font[ch.toUpperCase()] || font['?'];
      for (let j = 0; j < 7; j++) for (let i = 0; i < 5; i++) {
        if (glyph[j] & (16 >> i)) box(x + (index * 6 + i) * size, y + j * size, size, size, ink);
      }
    });
  }
  const smallDigits = [[7,5,5,5,7],[2,6,2,2,7],[7,1,7,4,7],[7,1,7,1,7],[5,5,7,1,1],[7,4,7,1,7],[7,4,7,5,7],[7,1,2,2,2],[7,5,7,5,7],[7,5,7,1,7]];
  function statusBar() {
    [2,3,5,6].forEach((h, i) => box(i * 3, 6 - h, 2, h));
    const now = new Date();
    const time = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    Array.from(time).forEach((ch, n) => {
      const rows = ch === ':' ? [0,2,0,2,0] : smallDigits[Number(ch)];
      rows.forEach((v, j) => { for (let i = 0; i < 3; i++) if (v & (4 >> i)) box(32 + n * 4 + i, j, 1, 1); });
    });
    box(70, 0, 13, 6); box(71, 1, 11, 4, 0); box(83, 2, 1, 2);
    for (let i = 0; i < 4; i++) box(71 + i * 3, 1, 2, 4);
  }
  function softkey(label, play = false) {
    const width = Math.min(84, Array.from(label).length * 6 + 9 + (play ? 8 : 0));
    const x = Math.floor((W - width) / 2);
    box(x, 39, width, 8); box(x + 1, 38, width - 2, 10);
    if (play) sprite(x + 4, 40, ['#...','##..','###.','####','###.','##..','#...'], 0);
    text(label, x + 5 + (play ? 8 : 0), 40, 1, 0);
  }
  function drawIntro() {
    statusBar();
    text('ЗМЕЙКА', null, 8, 2);
    box(8, 28, 3, 5); box(9, 32, 14, 3); box(20, 26, 3, 8);
    box(21, 25, 15, 3); box(34, 26, 3, 8); box(35, 32, 14, 3);
    box(47, 27, 3, 7); box(48, 26, 7, 3);
    sprite(51, 24, ['..######..','.########.','#######.##','#######.##','##########','.########.','..######..']);
    box(60, 28, 4, 1); box(64, 27, 1, 1); box(64, 29, 1, 1);
    sprite(68, 24, ['.....##..','....##...','....#....','.###.###.','##.######','#.#######','#########','#########','.#######.','..##.##..']);
    softkey('Играть', true);
  }

  // Snake uses a two-turn input buffer, so quick corners are not lost.
  const directions = {2:[0,-1],4:[-1,0],6:[1,0],8:[0,1]};
  let phase = 'intro';
  let snake = [], heading = [1,0], turns = [], food = [14,4];
  let score = 0, best = 0, nextMove = 0;
  try { best = Number(localStorage.getItem('3310-snake-best')) || 0; } catch (_) {}
  function newGame() {
    snake = [[7,4],[6,4],[5,4],[4,4],[3,4]];
    heading = [1,0]; turns = []; food = [14,4]; score = 0;
    phase = 'running'; nextMove = performance.now() + 370;
    say('Игра началась');
  }
  function toggleGame() {
    if (phase === 'running') { phase = 'paused'; say('Пауза'); }
    else if (phase === 'paused') { phase = 'running'; nextMove = performance.now() + 270; say('Игра продолжается'); }
    else newGame();
  }
  function turn(code) {
    const v = directions[code];
    if (phase === 'intro' || phase === 'over' || phase === 'won') {
      newGame();
      if (code === '4') { snake.reverse(); heading = [-1,0]; }
    } else if (phase === 'paused') toggleGame();
    const previous = turns[turns.length - 1] || heading;
    if (turns.length < 2 && previous[0] * v[0] + previous[1] * v[1] === 0) turns.push(v);
  }
  function step(now) {
    if (turns.length) heading = turns.shift();
    const head = [(snake[0][0] + heading[0] + 20) % 20, (snake[0][1] + heading[1] + 9) % 9];
    const eating = head[0] === food[0] && head[1] === food[1];
    if (snake.some(([x,y], i) => (eating || i < snake.length - 1) && x === head[0] && y === head[1])) {
      phase = 'over';
      beep(330, .14, .06); beep(220, .2, .06, .13); beep(165, .3, .06, .3);
      say('Игра окончена. Счёт: ' + score);
      return;
    }
    snake.unshift(head);
    if (!eating) snake.pop();
    else {
      score++;
      if (score > best) {
        best = score;
        try { localStorage.setItem('3310-snake-best', String(best)); } catch (_) {}
      }
      beep(880, .07, .06); beep(1320, .08, .045, .06);
      const free = [];
      for (let y = 0; y < 9; y++) for (let x = 0; x < 20; x++) {
        if (!snake.some(([sx,sy]) => sx === x && sy === y)) free.push([x,y]);
      }
      if (!free.length) { phase = 'won'; say('Победа!'); return; }
      food = free[Math.floor(Math.random() * free.length)];
    }
    nextMove = now + Math.max(105, 255 - score * 7);
  }
  function drawGame() {
    if (phase === 'intro') { drawIntro(); return; }
    text('Счёт ' + score, 0, 0);
    const record = String(best);
    const rx = 84 - record.length * 6;
    sprite(rx - 10, 0, ['.#####.','#######','#.###.#','.#####.','...#...','...#...','.#####.']);
    text(record, rx, 0); box(0, 8, 84, 1);
    if (phase !== 'running') {
      if (phase === 'paused') { text('Пауза', null, 16, 2); softkey('Дальше', true); }
      else { text(phase === 'won' ? 'Победа!' : 'Игра окончена', null, 15); text('Счёт: ' + score, null, 26); softkey('Ещё раз', true); }
      return;
    }
    const fx = 2 + food[0] * 4, fy = 11 + food[1] * 4;
    sprite(fx, fy - 1, ['..#.','####','#.##','####','.##.']);
    snake.forEach(([sx,sy], i) => {
      const x = 2 + sx * 4, y = 11 + sy * 4;
      box(x, y, 4, 4);
      if (!i) {
        if (heading[0]) { box(x + (heading[0] > 0 ? 2 : 1), y, 1, 1, 0); box(x + (heading[0] > 0 ? 2 : 1), y + 3, 1, 1, 0); }
        else { box(x, y + (heading[1] > 0 ? 2 : 1), 1, 1, 0); box(x + 3, y + (heading[1] > 0 ? 2 : 1), 1, 1, 0); }
      } else {
        box(x, y, 1, 1, 0); box(x + 3, y + 3, 1, 1, 0);
      }
    });
  }

  // Multi-tap text entry and native text input share a single draft.
  let language = 0, uppercase = false, tap = null, sent = false;
  function updateLetters() {
    document.querySelectorAll('[data-letter]').forEach(label => {
      const code = label.dataset.letter;
      let letters = mode === 'sms' && language === 0 ? russian[code] : latin[code];
      if (mode === 'sms' && language === 2) letters = '';
      if (mode === 'sms' && uppercase) letters = letters.toUpperCase();
      label.textContent = letters;
      label.classList.toggle('long', letters.length >= 4);
      label.closest('.key').setAttribute('aria-label', code + ' ' + letters);
    });
  }
  function refreshDraft() {
    $('count').textContent = writer.value.length + ' / 160';
    $('send').disabled = !writer.value.trim();
    $('clear').disabled = !writer.value.length;
  }
  function edit(value, start = writer.selectionStart, end = writer.selectionEnd) {
    if (writer.value.length - (end - start) + value.length > 160) return false;
    writer.setRangeText(value, start, end, 'end');
    sent = false; refreshDraft();
    return true;
  }
  function erase() {
    tap = null;
    if (sent) { sent = false; return; }
    const a = writer.selectionStart, b = writer.selectionEnd;
    if (!writer.value) { selectMode('snake'); return; }
    const previous = Array.from(writer.value.slice(0, a)).pop() || '';
    edit('', a === b ? a - previous.length : a, b);
  }
  function smsKey(code) {
    if (code === 'c') { erase(); return; }
    if (code === 'ok') { if (sent) sent = false; else if (writer.value.trim()) sendSMS(); else focusWriter(); return; }
    sent = false;
    if (code === '#') { language = (language + 1) % 3; tap = null; updateLetters(); return; }
    if (code === '*') { uppercase = !uppercase; tap = null; updateLetters(); return; }
    if (code === 'up' || code === 'down') {
      tap = null;
      const pos = Math.max(0, Math.min(writer.value.length, writer.selectionEnd + (code === 'up' ? -1 : 1)));
      writer.setSelectionRange(pos, pos); return;
    }
    if (!numeric.includes(code)) return;
    if (language === 2) { tap = null; edit(code); return; }
    if (code === '0') { tap = null; edit(' '); return; }
    const now = performance.now();
    const a = writer.selectionStart, b = writer.selectionEnd;
    const cycle = tap && tap.code === code && now - tap.time < 900 && a === b && b === tap.end;
    const options = code === '1' ? '.,?!-:()1' : (language ? latin : russian)[code] + code;
    const index = cycle ? (tap.index + 1) % options.length : 0;
    const start = cycle ? a - 1 : a;
    const capital = cycle ? tap.capital : uppercase || start === 0 || /[.!?] $/.test(writer.value.slice(0, start));
    const ch = capital ? options[index].toUpperCase() : options[index];
    if (edit(ch, start, b)) tap = {code, index, capital, time: now, end: writer.selectionEnd};
  }
  function focusWriter() {
    sent = false; tap = null;
    writer.focus({preventScroll: true});
  }
  function sendSMS() {
    if (!writer.value.trim()) return;
    writer.value = ''; writer.blur(); sent = true; tap = null;
    refreshDraft();
    beep(784, .09, .055); beep(1047, .14, .055, .1);
    say('SMS отправлено в симуляторе'); paint();
  }
  function drawSMS() {
    if (sent) {
      statusBar();
      box(30, 11, 24, 14); box(32, 13, 20, 10, 0);
      for (let i = 0; i < 10; i++) { box(32 + i, 13 + Math.floor(i * .6), 1, 2); box(51 - i, 13 + Math.floor(i * .6), 1, 2); }
      sprite(51, 18, ['........##','.......###','......###.','##...###..','###.###...','.#####....','..###.....','...#......']);
      text('SMS отправлено', null, 28); softkey('Новое SMS'); return;
    }
    sprite(0, 0, ['##########','##......##','#.#....#.#','#..#..#..#','#...##...#','#........#','##########']);
    const lang = language === 2 ? '123' : language ? (uppercase ? 'ABC' : 'Abc') : (uppercase ? 'АБВ' : 'Абв');
    text(lang, 14, 0);
    const available = String(160 - writer.value.length);
    text(available, 84 - available.length * 6, 0); box(0, 8, 84, 1);
    const lines = [''];
    let line = 0, column = 0, cursorLine = 0, cursorCol = 0, offset = 0;
    const caret = writer.selectionEnd;
    for (const ch of Array.from(writer.value)) {
      if (ch === '\n') { lines.push(''); line++; column = 0; }
      else {
        lines[line] += ch; column++;
        if (column === 14) { lines.push(''); line++; column = 0; }
      }
      offset += ch.length;
      if (offset <= caret) { cursorLine = line; cursorCol = column; }
    }
    const first = Math.max(0, cursorLine - 2);
    for (let i = 0; i < 3; i++) text(lines[first + i] || '', 0, 11 + i * 9);
    if (performance.now() % 1000 < 620 || !writer.value) box(cursorCol * 6, 18 + (cursorLine - first) * 9, 5, 1);
    softkey(writer.value.trim() ? 'Отправить' : 'Ввод');
  }
  writer.addEventListener('input', () => { sent = false; tap = null; refreshDraft(); paint(); });
  ['click','keyup','select'].forEach(event => writer.addEventListener(event, () => { tap = null; if (mode === 'sms') paint(); }));
  $('clear').addEventListener('click', () => { writer.value = ''; tap = null; sent = false; refreshDraft(); paint(); });
  $('send').addEventListener('click', () => { unlockAudio(); sendSMS(); });

  // Web Audio creates the key sounds and schedules the melody precisely.
  function unlockAudio() {
    try {
      if (!audio) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        audio = new Audio(); master = audio.createGain();
        master.gain.value = muted ? 0 : volume;
        master.connect(audio.destination);
      }
      if (audio.state === 'suspended') audio.resume().catch(() => {});
    } catch (_) { audio = null; master = null; }
  }
  function beep(frequency, seconds, gain = .035, delay = 0, wave = 'sine') {
    if (!audio || !master || seconds <= .008) return null;
    const oscillator = audio.createOscillator();
    const envelope = audio.createGain();
    const t = audio.currentTime + delay;
    oscillator.type = wave; oscillator.frequency.value = frequency;
    envelope.gain.setValueAtTime(.0001, t);
    envelope.gain.linearRampToValueAtTime(gain, t + Math.min(.009, seconds / 4));
    envelope.gain.setValueAtTime(gain * .83, t + seconds * .7);
    envelope.gain.exponentialRampToValueAtTime(.0001, t + seconds);
    oscillator.connect(envelope); envelope.connect(master);
    oscillator.start(t); oscillator.stop(t + seconds + .01);
    oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); };
    return oscillator;
  }
  function sliderProgress(input) { input.style.setProperty('--progress', (Number(input.value) / Number(input.max) * 100) + '%'); }
  function syncVolume() {
    if (master) master.gain.setTargetAtTime(muted ? 0 : volume, audio.currentTime, .012);
    const audible = !muted && volume > 0;
    $('sound').querySelector('use').setAttribute('href', audible ? '#speaker' : '#silent');
    $('sound').setAttribute('aria-pressed', String(audible));
    $('sound').title = audible ? 'Выключить звук' : 'Включить звук';
    $('sound').setAttribute('aria-label', $('sound').title);
    $('volume').value = Math.round(volume * 100);
    $('level').textContent = (muted ? 0 : Math.round(volume * 100)) + '%';
    sliderProgress($('volume'));
  }
  function toggleSound() {
    unlockAudio();
    if (!volume) { volume = .65; muted = false; } else muted = !muted;
    syncVolume(); if (!muted && !playing) beep(880, .07);
  }
  $('sound').addEventListener('click', toggleSound);
  $('volume').addEventListener('input', event => { unlockAudio(); volume = Number(event.target.value) / 100; muted = false; syncVolume(); });
  const melody = [];
  let duration = 0;
  for (const [pitch, length] of [[88,1],[86,1],[78,2],[80,2],[85,1],[83,1],[74,2],[76,2],[83,1],[81,1],[73,2],[76,2],[81,4]]) {
    const ms = length * 200;
    melody.push({pitch, start: duration, end: duration + ms, frequency: 440 * Math.pow(2, (pitch - 69) / 12)});
    duration += ms;
  }
  let playing = false, looping = false, position = 0, startedAt = 0;
  $('seek').max = duration;
  function silenceNotes() {
    for (const voice of voices) { try { voice.stop(); } catch (_) {} }
    voices = [];
  }
  function scheduleNotes() {
    silenceNotes();
    for (const note of melody) {
      const begin = Math.max(position, note.start);
      const length = (note.end - begin - 21) / 1000;
      if (length <= .008) continue;
      const delay = (begin - position) / 1000;
      const voice = beep(note.frequency, length, .073, delay, 'square');
      const harmonic = beep(note.frequency * .5, length, .038, delay, 'triangle');
      if (voice) voices.push(voice);
      if (harmonic) voices.push(harmonic);
    }
  }
  function playerUI() {
    $('listen').querySelector('use').setAttribute('href', playing ? '#pause' : '#play');
    $('listen').setAttribute('aria-label', playing ? 'Пауза' : 'Воспроизвести');
    $('repeat').setAttribute('aria-pressed', String(looping));
    $('seek').value = Math.round(position);
    sliderProgress($('seek'));
    const clock = ms => '0:' + String(Math.floor(ms / 1000)).padStart(2, '0');
    $('elapsed').textContent = clock(position) + ' / ' + clock(duration);
  }
  function startTune() {
    unlockAudio();
    if (position >= duration - 5) position = 0;
    startedAt = performance.now() - position;
    playing = true; scheduleNotes(); playerUI(); say('Nokia Tune');
  }
  function pauseTune(reset = false) {
    if (playing) position = Math.min(duration, performance.now() - startedAt);
    if (reset) position = 0;
    playing = false; silenceNotes(); playerUI();
  }
  function toggleTune() { if (playing) pauseTune(); else startTune(); }
  function repeatTune() { looping = !looping; playerUI(); say(looping ? 'Повтор включён' : 'Повтор выключен'); }
  function drawTune() {
    sprite(5, 0, ['..####','..#..#','..#..#','..#..#','###.##','###.##','.##...']);
    text('Nokia Tune', 16, 0);
    if (looping) sprite(79, 0, ['.###.','#..##','#....','....#','##..#','.###.']);
    const note = melody.find(n => position < n.end) || melody[melody.length - 1];
    const progress = (position - note.start) / (note.end - note.start);
    const center = 1 + (note.pitch - 73) * .85;
    const preview = [2,3,5,3,4,6,7,5,3,4,6,4,5,3,2,1];
    for (let i = 0; i < 16; i++) {
      let bars = preview[i];
      if (playing || position > 0 && position < duration) {
        const peak = Math.exp(-Math.pow((i - center) / 3.3, 2));
        const echo = Math.exp(-Math.pow((i - (15 - center)) / 2.8, 2));
        const wave = .5 + .5 * Math.sin(i * 1.78 + position * .018);
        bars = Math.min(7, Math.max(1, Math.round(1 + (5.8 * peak + 2.7 * echo + 1.9 * wave) * (1 - Math.max(0, progress) * .7))));
      }
      for (let j = 0; j < bars; j++) box(2 + i * 5, 29 - j * 3, 4, 2);
    }
    box(1, 34, 82, 1); box(1 + Math.round(79 * position / duration), 33, 3, 3);
    softkey(playing ? 'Пауза' : position >= duration ? 'Ещё раз' : 'Слушать', !playing);
  }
  $('listen').addEventListener('click', () => press('ok'));
  $('rewind').addEventListener('click', () => { const resume = playing; pauseTune(true); if (resume) startTune(); paint(); });
  $('repeat').addEventListener('click', () => { repeatTune(); paint(); });
  $('seek').addEventListener('input', event => {
    position = Number(event.target.value);
    if (playing) { startedAt = performance.now() - position; scheduleNotes(); }
    playerUI(); paint();
  });

  function paint() {
    pixels.fill(0);
    let label = 'Включить телефон';
    if (powered) {
      if (mode === 'snake') {
        drawGame();
        label = phase === 'running' ? 'Пауза' : phase === 'paused' ? 'Продолжить игру' : 'Играть в Змейку';
      } else if (mode === 'sms') {
        drawSMS(); label = sent ? 'Новое SMS' : 'Ввести текст SMS';
      } else {
        drawTune(); label = playing ? 'Пауза' : 'Слушать Nokia Tune';
      }
    }
    if (display.getAttribute('aria-label') !== label) display.setAttribute('aria-label', label);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#1b2a12';
    for (let i = 0; i < pixels.length; i++) {
      if (pixels[i]) ctx.fillRect(i % W * 8, Math.floor(i / W) * 8, 7.52, 7.52);
    }
  }
  function suspend() {
    if (phase === 'running') phase = 'paused';
    if (playing) pauseTune();
  }
  function power(on) {
    powered = on;
    if (!on) { suspend(); writer.blur(); }
    document.querySelector('.device').classList.toggle('asleep', !on);
    say(on ? 'Телефон включён' : 'Телефон выключен'); paint();
  }
  function selectMode(next) {
    if (next !== mode) { suspend(); writer.blur(); tap = null; }
    mode = next;
    if (!powered) power(true);
    app.dataset.mode = mode;
    appButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.app === mode)));
    panes.forEach(pane => { pane.hidden = pane.dataset.pane !== mode; });
    updateLetters(); refreshDraft(); playerUI(); paint();
  }
  function press(code) {
    unlockAudio(); flash(code);
    if (code === 'power') { power(!powered); beep(powered ? 1047 : 440, .12); return; }
    if (!powered) { power(true); return; }
    if (mode !== 'tune' && !('2468'.includes(code) && phase === 'running' && mode === 'snake')) beep(740 + (Number(code) || 0) * 39, .041, .023);
    if (mode === 'snake') {
      if (code === 'ok' || code === '5') toggleGame();
      else if (code === 'c') {
        if (phase === 'intro') { selectMode('sms'); return; }
        phase = 'intro';
      } else if (code === 'restart' || code === '0') newGame();
      else if (code === 'up' || code === 'down') {
        if (phase === 'intro') { selectMode(code === 'up' ? 'tune' : 'sms'); return; }
        turn(code === 'up' ? '2' : '8');
      } else if (directions[code]) turn(code);
    } else if (mode === 'sms') smsKey(code);
    else {
      if (code === 'ok' || code === '5') toggleTune();
      else if (code === 'c' || code === '0') {
        if (code === 'c' && !playing && position === 0) { selectMode('snake'); return; }
        pauseTune(true);
      } else if (['up','down','2','8'].includes(code)) {
        const change = code === 'up' || code === '2' ? .1 : -.1;
        volume = Math.max(0, Math.min(1, volume + change)); muted = false; syncVolume();
      } else if (code === '*') repeatTune();
      else if (code === '#') toggleSound();
      else if (code === '4' || code === '6') {
        position = Math.max(0, Math.min(duration, position + (code === '4' ? -500 : 500)));
        if (playing) { startedAt = performance.now() - position; scheduleNotes(); }
        playerUI();
      }
    }
    paint();
  }
  allKeys.forEach(el => {
    el.addEventListener('click', () => press(el.dataset.key));
    if (el.namespaceURI === 'http://www.w3.org/2000/svg') {
      el.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault(); event.stopPropagation();
          if (!event.repeat) press(el.dataset.key);
        }
      });
    }
  });
  appButtons.forEach(button => button.addEventListener('click', () => {
    unlockAudio(); selectMode(button.dataset.app); if (!playing) beep(990, .048, .026);
  }));
  display.addEventListener('click', event => {
    if (!powered) { power(true); return; }
    if (mode === 'sms') {
      const rect = display.getBoundingClientRect();
      if (writer.value.trim() && event.clientY > rect.top + rect.height * .78) press('ok');
      else { focusWriter(); paint(); }
    } else press('ok');
  });
  document.addEventListener('mousedown', event => {
    if (event.target.closest('button, [data-key]') && !event.target.closest('dialog')) event.preventDefault();
  });
  const keyMap = {ArrowUp:'2', ArrowDown:'8', ArrowLeft:'4', ArrowRight:'6', Enter:'ok', ' ':'ok', Escape:'c', Backspace:'c'};
  document.addEventListener('keydown', event => {
    if (guide.open || event.isComposing || event.altKey || event.metaKey) return;
    if (event.target === writer) {
      if (event.key === 'Escape') { event.preventDefault(); writer.blur(); }
      if (event.ctrlKey && event.key === 'Enter') { event.preventDefault(); unlockAudio(); sendSMS(); }
      return;
    }
    if (event.ctrlKey || event.target.tagName === 'INPUT') return;
    if (event.target.closest('button, [data-key]') && (event.key === ' ' || event.key === 'Enter')) return;
    if (mode === 'sms' && powered) {
      if (event.key === 'Escape') { event.preventDefault(); selectMode('snake'); return; }
      if (event.key === 'Backspace') { event.preventDefault(); press('c'); return; }
      if (event.key === 'Enter') { event.preventDefault(); press('ok'); return; }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') { event.preventDefault(); press(event.key === 'ArrowLeft' ? 'up' : 'down'); return; }
      if (event.key.length === 1) { event.preventDefault(); tap = null; edit(event.key); paint(); }
      return;
    }
    let code = keyMap[event.key];
    if (numeric.includes(event.key)) code = event.key;
    if (mode === 'snake' && event.code === 'KeyR') code = 'restart';
    if (!code) return;
    event.preventDefault();
    if (event.repeat && !['2','4','6','8'].includes(code)) return;
    if (event.repeat && mode === 'snake') return;
    press(code);
  });
  document.addEventListener('paste', event => {
    if (mode !== 'sms' || !powered || guide.open || event.target === writer) return;
    event.preventDefault();
    const value = event.clipboardData.getData('text/plain');
    const limit = 160 - writer.value.length + writer.selectionEnd - writer.selectionStart;
    tap = null; edit(value.slice(0, limit)); paint();
  });
  $('help').addEventListener('click', () => { suspend(); paint(); guide.showModal(); });
  $('close').addEventListener('click', () => guide.close());
  guide.addEventListener('click', event => {
    const r = guide.getBoundingClientRect();
    if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) guide.close();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { suspend(); paint(); } });
  setInterval(() => {
    if (!powered || document.hidden) return;
    const now = performance.now();
    if (mode === 'snake' && phase === 'running' && now >= nextMove) { step(now); paint(); }
    if (mode === 'tune' && playing) {
      position = Math.min(duration, now - startedAt);
      if (position >= duration) {
        if (looping) { position = 0; startTune(); }
        else { pauseTune(); position = duration; }
      }
      playerUI(); paint();
    }
  }, 33);
  setInterval(() => {
    if (powered && !document.hidden && (mode === 'sms' || mode === 'snake' && phase === 'intro')) paint();
  }, 500);
  syncVolume(); selectMode(modes[0]);
})();
