(() => {
  'use strict';

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const modes = ['snake', 'sms', 'ring'];
  const modeNames = ['Змейка', 'SMS', 'Рингтон'];
  let mode = 'snake';
  let menuOpen = false;
  let menuIndex = 0;

  function readLocal(key, fallback) {
    try {
      const value = localStorage.getItem('retrocell.' + key);
      return value === null ? fallback : JSON.parse(value);
    } catch { return fallback; }
  }

  function writeLocal(key, value) {
    try { localStorage.setItem('retrocell.' + key, JSON.stringify(value)); } catch {}
  }

  const iconPixels = {
    receiver: [
      '..........##....', '..###.......##..', '.#####...##..##.', '.#####.....#..#.',
      '.####.......#..#', '.####..........#', '..###...........', '..####..........',
      '...####.........', '....####...###..', '.....####.#####.', '......#########.',
      '.......#######..', '.........####...', '................', '................'
    ],
    snake: [
      '................', '..........####..', '.........###.##.', '.........######.',
      '.........##...##', '...####..##.....', '..######.##.....', '..##..##.##.....',
      '..##..##.##.....', '..##..#####.....', '..##...###......', '.###............',
      '###.............', '##..............'
    ],
    mail: [
      '################', '################', '###..........###', '#####......#####',
      '##..##....##..##', '##...##..##...##', '##....####....##', '##.....##.....##',
      '##............##', '##............##', '################', '################'
    ],
    music: [
      '...........####.', '.......########.', '....###########.', '....####....###.',
      '....##.......##.', '....##.......##.', '....##.......##.', '....##.......##.',
      '....##.......##.', '....##....#####.', '....##...######.', '.#####...#####..',
      '######....###...', '#####...........', '.###............'
    ],
    play: ['..##........', '..###.......', '..####......', '..#####.....', '..######....', '..#######...', '..########..', '..#######...', '..######....', '..#####.....', '..####......', '..###.......', '..##........'],
    pause: ['.####..####.', '.####..####.', '.####..####.', '.####..####.', '.####..####.', '.####..####.', '.####..####.', '.####..####.', '.####..####.', '.####..####.', '.####..####.', '.####..####.'],
    volume: [
      '......##....#...', '.....###.....#..', '....####..#...#.', '.#######...#..#.',
      '.#######...#...#', '.#######...#...#', '.#######...#...#', '.#######...#...#',
      '.#######...#..#.', '....####..#...#.', '.....###.....#..', '......##....#...'
    ],
    mute: [
      '......##........', '.....###........', '....####........', '.#######..#...#.',
      '.#######...#.#..', '.#######....#...', '.#######...#.#..', '.#######..#...#.',
      '....####........', '.....###........', '......##........'
    ],
    keyboard: [
      '.##############.', '################', '##............##', '##.#.#.#.#.##.##',
      '##............##', '##.##.#.#.#.#.##', '##............##', '##..########..##',
      '##............##', '################', '.##############.'
    ],
    trophy: [
      '...##########...', '################', '##.##########.##', '##.##########.##',
      '.###.######.###.', '..###########...', '......####......', '.......##.......',
      '.......##.......', '.....######.....', '....########....'
    ],
    folder: ['.#####..........', '#######.........', '################', '################', '##............##', '##............##', '##............##', '##............##', '##............##', '################'],
    save: ['#############..', '##.##....##.##.', '##.##....##..##', '##.########..##', '##...........##', '##...........##', '##.#########.##', '##.##.....##.##', '##.##.....##.##', '##.##.....##.##', '###############'],
    repeat: ['...........#....', '...........##...', '..############..', '.##############.', '.##........##...', '.##........#....', '.##..........##.', '.##..........##.', '....#........##.', '...##........##.', '.##############.', '..############..', '...##...........', '....#...........']
  };
  function setIcon(element, name) {
    element.dataset.icon = name;
    const rows = iconPixels[name];
    const canvas = element.firstElementChild || document.createElement('canvas');
    canvas.width = Math.max(...rows.map((row) => row.length));
    canvas.height = rows.length;
    const pen = canvas.getContext('2d');
    pen.fillStyle = getComputedStyle(element).color;
    rows.forEach((row, y) => Array.from(row).forEach((pixel, x) => {
      if (pixel === '#') pen.fillRect(x, y, 1, 1);
    }));
    if (!canvas.parentNode) element.append(canvas);
  }
  $$('.pixel-icon').forEach((element) => setIcon(element, element.dataset.icon));

  // The casing is painted at a higher resolution than the independent 84 × 48 LCD.
  const hardware = $('#hardware');
  const h = hardware.getContext('2d');
  const shell = new Path2D('M139 6 C88 5 49 9 31 22 C16 34 12 56 9 98 C5 151 7 211 11 267 C14 324 19 380 21 431 C23 475 25 521 33 554 C38 578 48 590 68 596 C99 606 181 606 213 596 C235 589 244 575 250 548 C258 511 259 466 262 422 C265 369 271 316 274 254 C278 189 275 110 271 75 C268 40 259 24 240 17 C212 7 178 6 139 6 Z');
  const fascia = new Path2D('M139 54 C97 54 61 56 42 66 C28 73 23 86 23 109 C22 144 23 186 26 214 C28 236 35 246 52 252 C72 259 88 261 103 275 C117 289 127 295 140 295 C154 295 169 286 182 273 C196 260 219 257 234 249 C248 242 252 228 253 208 C255 175 257 131 255 103 C254 80 248 70 232 64 C209 55 174 54 139 54 Z');
  const digitShape = new Path2D('M-29 -12 C-18 -18 9 -20 24 -14 C32 -11 34 -5 31 2 C28 11 14 18 0 19 C-15 19 -28 13 -32 5 C-35 -1 -34 -8 -29 -12 Z');
  const midShape = new Path2D('M-28 -13 C-15 -18 15 -18 28 -12 C35 -8 35 -1 31 5 C26 13 12 17 0 18 C-15 18 -28 12 -33 4 C-36 -3 -34 -9 -28 -13 Z');
  const naviShape = new Path2D('M-36 -13 C-25 -17 -14 -11 0 -11 C14 -11 26 -18 36 -13 C44 -9 43 -2 38 5 C29 15 13 21 0 21 C-13 21 -30 15 -38 5 C-44 -2 -44 -8 -36 -13 Z');
  const clearShape = new Path2D('M-22 -10 C-15 -15 5 -15 19 -9 C28 -4 28 3 21 9 C13 15 -6 15 -19 9 C-28 5 -28 -5 -22 -10 Z');
  const rockerShape = new Path2D('M-16 -10 C-6 -13 9 -12 16 -7 C21 -2 18 6 9 10 C1 14 -11 12 -17 7 C-21 2 -21 -5 -16 -10 Z');
  const digitNames = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'];
  const legends = ['· ·', 'abc', 'def', 'ghi', 'jkl', 'mno', 'pqrs', 'tuv', 'wxyz', '+', '␣', '⇧'];
  const pressed = new Set();
  const pressTimers = new Map();

  function linear(x1, y1, x2, y2, stops) {
    const gradient = h.createLinearGradient(x1, y1, x2, y2);
    stops.forEach(([at, color]) => gradient.addColorStop(at, color));
    return gradient;
  }
  function surface(path, fill, stroke, weight = 1) {
    if (fill) { h.fillStyle = fill; h.fill(path); }
    if (stroke) { h.strokeStyle = stroke; h.lineWidth = weight; h.stroke(path); }
  }
  function line(path, color, width) { surface(new Path2D(path), null, color, width); }
  function rounded(x, y, width, height, radius) {
    const path = new Path2D();
    path.moveTo(x + radius, y);
    path.arcTo(x + width, y, x + width, y + height, radius);
    path.arcTo(x + width, y + height, x, y + height, radius);
    path.arcTo(x, y + height, x, y, radius);
    path.arcTo(x, y, x + width, y, radius);
    path.closePath();
    return path;
  }
  function makeGrain() {
    const tile = document.createElement('canvas');
    tile.width = tile.height = 120;
    const pen = tile.getContext('2d');
    const pixels = pen.createImageData(120, 120);
    let random = 73;
    for (let i = 0; i < pixels.data.length; i += 4) {
      random = (random * 16807) % 2147483647;
      const light = random % 256;
      pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = light;
      pixels.data[i + 3] = 255;
    }
    pen.putImageData(pixels, 0, 0);
    return h.createPattern(tile, 'repeat');
  }
  const grain = makeGrain();
  function texture(path, opacity) {
    h.save();
    h.globalAlpha = opacity;
    surface(path, grain);
    h.restore();
  }
  function digitPosition(index) {
    const col = index % 3;
    const row = Math.floor(index / 3);
    const inset = row * 1.6;
    return {
      x: [64 + inset, 140, 216 - inset][col],
      y: 347 + row * 58 + (col === 1 ? 10 : 0),
      angle: [16 - row * 1.5, 0, -16 + row * 1.5][col]
    };
  }
  function moldedKey(id, x, y, angle, path, legend) {
    h.save();
    h.translate(x, y);
    h.rotate(angle * Math.PI / 180);
    h.translate(0, 2);
    surface(path, '#101725', '#151c29', 5);
    const down = pressed.has(id);
    h.translate(0, down ? -1 : -4);
    const plastic = linear(-9, -18, 8, 21, [
      [0, '#f5f4e9'], [.16, '#e1e3d9'], [.48, '#d4d7cf'], [.76, '#b8bfb9'], [.93, '#a0a9a5'], [1, '#818b8c']
    ]);
    surface(path, plastic, '#929c9c', 1.6);
    h.save();
    h.clip(path);
    h.translate(0, 1.7);
    surface(path, null, '#ffffff94', 2);
    h.restore();
    texture(path, .04);
    if (down) surface(path, '#33364521');
    h.fillStyle = '#303947';
    h.textBaseline = 'middle';
    h.textAlign = 'center';
    legend();
    h.restore();
  }
  function paintHardware() {
    h.setTransform(hardware.width / 280, 0, 0, hardware.height / 610, 0, 0);
    h.clearRect(0, 0, 280, 610);
    h.lineCap = h.lineJoin = 'round';
    h.save();
    h.translate(2.1, 4.4);
    surface(shell, '#161b25', '#232937', 1.2);
    h.restore();
    const body = linear(3, 195, 278, 219, [
      [0, '#222b3a'], [.027, '#677287'], [.057, '#526078'], [.14, '#445168'],
      [.35, '#38465c'], [.68, '#2e3a50'], [.87, '#263144'], [.96, '#333f53'], [1, '#192230']
    ]);
    surface(shell, body, '#414b5b', 1.2);
    const shine = h.createRadialGradient(91, 28, 12, 118, 130, 450);
    shine.addColorStop(0, '#99a6bb42');
    shine.addColorStop(.42, '#798aa10b');
    shine.addColorStop(1, '#09132220');
    surface(shell, shine);
    texture(shell, .073);
    line('M24 50 C30 16 70 12 117 11 C172 9 216 12 241 23', '#c4cedc6b', 1.9);
    line('M14 92 C6 191 17 277 20 326 C23 384 26 443 28 487', '#a8b5c452', 1.7);
    line('M266 71 C277 191 266 306 260 383 C257 457 256 531 241 569', '#111a2b9e', 2);
    line('M35 546 C42 575 49 586 76 593 C117 601 173 599 204 592', '#8e9ba849', 2);

    // Recessed earpiece and the pearl-grey removable surround.
    [9, 14, 17, 18, 15, 10].forEach((length, i) => {
      const x = 119 + i * 7.3;
      surface(rounded(x, 32 - length / 2 + 1.3, 4.8, length, 2.3), '#7a8694');
      surface(rounded(x, 32 - length / 2 - .5, 4.8, length, 2.3), '#17202c');
      surface(rounded(x + 1, 32 - length / 2 + 1, 1.8, length - 3, .9), '#080f19');
    });
    h.save();
    h.translate(0, 2);
    surface(fascia, '#151e2a', '#172230', 2.6);
    h.restore();
    surface(fascia, linear(21, 107, 258, 180, [
      [0, '#959e9f'], [.033, '#d5d9d4'], [.095, '#eeeee4'], [.28, '#dcded6'],
      [.57, '#c5c9c3'], [.86, '#b4bab6'], [.96, '#a5aeaa'], [1, '#767f81']
    ]), '#a5ada9', 1);
    texture(fascia, .055);
    line('M29 123 C27 93 29 78 46 69 C72 58 112 57 144 57 C181 57 215 58 233 67', '#fffef3ae', 1.8);
    line('M36 232 C44 250 72 249 94 262 C111 273 120 291 141 292 C160 291 171 276 187 264', '#727c7e9c', 1.5);
    h.save();
    h.translate(140, 82);
    h.scale(1.17, .92);
    h.textAlign = 'center';
    h.textBaseline = 'middle';
    h.font = '900 21px Arial, sans-serif';
    h.fillStyle = '#fbfbec';
    h.fillText('NOKIA', 0, 1);
    h.fillStyle = '#29333d';
    h.fillText('NOKIA', 0, 0);
    h.restore();

    surface(rounded(33, 99, 212, 135, 10), linear(39, 101, 232, 234, [
      [0, '#919a96'], [.28, '#6d7773'], [.7, '#c6cbc0'], [1, '#f3f2e7']
    ]), '#929b95', 1);
    surface(rounded(36, 101, 206, 129, 8), linear(37, 101, 221, 231, [
      [0, '#343e3b'], [.14, '#525d52'], [.87, '#747f70'], [1, '#a2ad96']
    ]));
    const glass = rounded(40, 105, 198, 120, 4);
    surface(glass, linear(44, 104, 199, 224, [[0, '#91a576'], [.28, '#acbf8e'], [.7, '#bbc999'], [1, '#bac999']]), '#5c695b', .9);
    h.save();
    h.clip(glass);
    h.fillStyle = linear(0, 105, 0, 118, [[0, '#354b386b'], [1, '#354b3800']]);
    h.fillRect(40, 105, 198, 13);
    h.fillStyle = linear(40, 0, 50, 0, [[0, '#4e634b46'], [1, '#4e634b00']]);
    h.fillRect(40, 105, 10, 120);
    texture(glass, .034);
    h.restore();

    moldedKey('navi', 140, 260, 0, naviShape, () => {
      line('M-16 -1 Q0 4 16 -1', '#eaf2ef', 4.4);
      line('M-16 -2 Q0 3 16 -2', '#426b9b', 3.7);
    });
    moldedKey('clear', 64, 283, 26, clearShape, () => {
      h.font = 'bold 17px Arial, sans-serif';
      h.fillText('C', 0, 1);
    });
    moldedKey('up', 224, 273, -27, rockerShape, () => {
      surface(new Path2D('M-6 3 L0 -4 L6 3 Z'), '#42505b');
    });
    moldedKey('down', 204, 301, -25, rockerShape, () => {
      surface(new Path2D('M-6 -3 L0 4 L6 -3 Z'), '#42505b');
    });
    digitNames.forEach((id, i) => {
      const {x, y, angle} = digitPosition(i);
      moldedKey(id, x, y, angle, i % 3 === 1 ? midShape : digitShape, () => {
        const label = legends[i];
        h.font = 'bold 9.5px Arial, sans-serif';
        const lettersWidth = h.measureText(label).width;
        h.font = '600 23px Arial, sans-serif';
        h.fillText(id, -lettersWidth / 2 - 2, 1);
        h.font = 'bold 9.5px Arial, sans-serif';
        h.fillText(label, 9.5, 5);
      });
    });
    surface(rounded(135, 575, 10, 3.5, 1.7), '#617083');
    surface(rounded(135, 574, 10, 3.5, 1.7), '#131c2a');
  }

  function addPhoneKey(id, label, x, y, width, height, angle = 0) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'phone-key';
    button.dataset.key = id;
    button.setAttribute('aria-label', label);
    button.title = label;
    Object.assign(button.style, {
      left: (x - width / 2) / 280 * 100 + '%',
      top: (y - height / 2) / 610 * 100 + '%',
      width: width / 280 * 100 + '%',
      height: height / 610 * 100 + '%',
      transform: 'rotate(' + angle + 'deg)'
    });
    $('#phone-keys').append(button);
  }
  addPhoneKey('navi', 'Выбор', 140, 263, 86, 39);
  addPhoneKey('clear', 'C — назад или удалить символ. Удерживайте для меню', 64, 283, 55, 33, 26);
  addPhoneKey('up', 'Вверх', 224, 273, 45, 28, -27);
  addPhoneKey('down', 'Вниз', 204, 301, 45, 28, -25);
  digitNames.forEach((id, i) => {
    const pos = digitPosition(i);
    addPhoneKey(id, 'Клавиша ' + id, pos.x, pos.y, 68, 42, pos.angle);
  });
  function flashKey(id) {
    clearTimeout(pressTimers.get(id));
    pressed.add(id);
    paintHardware();
    pressTimers.set(id, setTimeout(() => {
      pressed.delete(id);
      pressTimers.delete(id);
      paintHardware();
    }, 140));
  }
  paintHardware();

  const lcd = $('#lcd');
  const pixels = lcd.getContext('2d');
  const ink = '#293820';
  const font = {
    ' ': [0,0,0,0,0,0,0], A: [14,17,17,31,17,17,17], B: [30,17,17,30,17,17,30],
    C: [14,17,16,16,16,17,14], D: [30,17,17,17,17,17,30], E: [31,16,16,30,16,16,31],
    F: [31,16,16,30,16,16,16], G: [14,17,16,23,17,17,15], H: [17,17,17,31,17,17,17],
    I: [14,4,4,4,4,4,14], J: [7,2,2,2,18,18,12], K: [17,18,20,24,20,18,17],
    L: [16,16,16,16,16,16,31], M: [17,27,21,21,17,17,17], N: [17,25,25,21,19,19,17],
    O: [14,17,17,17,17,17,14], P: [30,17,17,30,16,16,16], Q: [14,17,17,17,21,18,13],
    R: [30,17,17,30,20,18,17], S: [15,16,16,14,1,1,30], T: [31,4,4,4,4,4,4],
    U: [17,17,17,17,17,17,14], V: [17,17,17,17,17,10,4], W: [17,17,17,21,21,27,17],
    X: [17,17,10,4,10,17,17], Y: [17,17,10,4,4,4,4], Z: [31,1,2,4,8,16,31],
    Б: [31,16,16,30,17,17,30], Г: [31,16,16,16,16,16,16], Д: [6,10,10,10,10,31,17],
    Ё: [10,0,31,16,30,16,31], Ж: [21,21,14,4,14,21,21], З: [14,17,1,6,1,17,14],
    И: [17,17,19,21,25,17,17], Й: [10,4,17,19,21,25,17], Л: [7,9,9,9,9,9,17],
    П: [31,17,17,17,17,17,17], У: [17,17,17,15,1,1,14], Ф: [4,14,21,21,14,4,4],
    Ц: [18,18,18,18,18,31,1], Ч: [17,17,17,15,1,1,1], Ш: [21,21,21,21,21,21,31],
    Щ: [21,21,21,21,21,31,1], Ъ: [24,8,8,14,9,9,14], Ы: [17,17,17,29,21,21,29],
    Ь: [16,16,16,30,17,17,30], Э: [14,17,1,15,1,17,14], Ю: [18,21,21,29,21,21,18], Я: [15,17,17,15,5,9,17],
    a: [0,0,14,1,15,17,15], b: [16,16,22,25,17,17,30], c: [0,0,14,17,16,17,14],
    d: [1,1,13,19,17,17,15], e: [0,0,14,17,31,16,14], f: [6,9,8,28,8,8,8],
    g: [0,15,17,17,15,1,14], h: [16,16,22,25,17,17,17], i: [4,0,12,4,4,4,14],
    j: [2,0,6,2,2,18,12], k: [16,16,18,20,24,20,18], l: [12,4,4,4,4,4,14],
    m: [0,0,26,21,21,21,21], n: [0,0,22,25,17,17,17], o: [0,0,14,17,17,17,14],
    p: [0,30,17,17,30,16,16], q: [0,15,17,17,15,1,1], r: [0,0,22,25,16,16,16],
    s: [0,0,15,16,14,1,30], t: [8,8,28,8,8,9,6], u: [0,0,17,17,17,19,13],
    v: [0,0,17,17,17,10,4], w: [0,0,17,17,21,21,10], x: [0,0,17,10,4,10,17],
    y: [0,17,17,17,15,1,14], z: [0,0,31,2,4,8,31],
    б: [3,12,16,30,17,17,14], в: [0,0,30,17,30,17,30], г: [0,0,31,16,16,16,16],
    д: [0,0,14,10,10,31,17], ё: [10,0,14,17,31,16,14], ж: [0,0,21,21,14,21,21],
    з: [0,0,30,1,14,1,30], и: [0,0,17,19,21,25,17], й: [10,4,17,19,21,25,17],
    к: [0,0,17,18,28,18,17], л: [0,0,7,9,9,9,17], м: [0,0,17,27,21,17,17],
    н: [0,0,17,17,31,17,17], п: [0,0,31,17,17,17,17], т: [0,0,31,4,4,4,4],
    ф: [4,4,14,21,14,4,4], ц: [0,0,18,18,18,31,1], ч: [0,0,17,17,15,1,1],
    ш: [0,0,21,21,21,21,31], щ: [0,0,21,21,21,31,1], ъ: [0,0,24,8,14,9,14],
    ы: [0,0,17,17,29,21,29], ь: [0,0,16,16,30,17,30], э: [0,0,14,1,7,1,14],
    ю: [0,0,18,21,29,21,18], я: [0,0,15,17,15,9,17],
    '0': [14,17,19,21,25,17,14], '1': [4,12,4,4,4,4,14], '2': [14,17,1,2,4,8,31],
    '3': [30,1,1,14,1,1,30], '4': [2,6,10,18,31,2,2], '5': [31,16,16,30,1,1,30],
    '6': [14,16,16,30,17,17,14], '7': [31,1,2,4,8,8,8], '8': [14,17,17,14,17,17,14],
    '9': [14,17,17,15,1,1,14], '.': [0,0,0,0,0,12,12], ',': [0,0,0,0,0,4,8],
    '?': [14,17,1,2,4,0,4], '!': [4,4,4,4,4,0,4], ':': [0,4,4,0,4,4,0],
    '-': [0,0,0,31,0,0,0], '+': [0,4,4,31,4,4,0], '/': [1,1,2,4,8,16,16],
    '#': [10,10,31,10,31,10,10], '*': [0,21,14,31,14,21,0], '@': [14,17,23,21,23,16,14],
    '(': [2,4,8,8,8,4,2], ')': [8,4,2,2,2,4,8], '"': [10,10,0,0,0,0,0],
    '—': [0,0,0,31,0,0,0], '…': [0,0,0,0,0,0,21]
  };
  const sharedLetters = {А:'A',В:'B',Е:'E',К:'K',М:'M',Н:'H',О:'O',Р:'P',С:'C',Т:'T',Х:'X',а:'a',е:'e',о:'o',р:'p',с:'c',у:'y',х:'x'};
  Object.entries(sharedLetters).forEach(([letter, shape]) => { font[letter] = font[shape]; });
  const miniFont = {
    '0':[7,5,5,5,7], '1':[2,6,2,2,7], '2':[7,1,7,4,7], '3':[7,1,7,1,7],
    '4':[5,5,7,1,1], '5':[7,4,7,1,7], '6':[7,4,7,5,7], '7':[7,1,2,2,2],
    '8':[7,5,7,5,7], '9':[7,5,7,1,7], ':':[0,2,0,2,0], '/':[1,1,2,4,4]
  };
  function lcdText(value, x, y, mini = false) {
    const width = mini ? 3 : 5;
    for (const ch of value) {
      const rows = mini ? miniFont[ch] : (font[ch] || font[ch.toUpperCase()] || font['?']);
      if (rows) rows.forEach((bits, row) => {
        for (let col = 0; col < width; col++) {
          if (bits & (1 << (width - 1 - col))) pixels.fillRect(x + col, y + row, 1, 1);
        }
      });
      x += width + 1;
    }
  }
  function centerText(value, y) { lcdText(value, Math.round((85 - Array.from(value).length * 6) / 2), y); }
  function battery() {
    pixels.fillRect(73, 1, 9, 1);
    pixels.fillRect(73, 5, 9, 1);
    pixels.fillRect(73, 1, 1, 5);
    pixels.fillRect(81, 1, 1, 5);
    pixels.fillRect(82, 2, 1, 3);
    pixels.fillRect(75, 3, 5, 1);
  }
  function lcdStatus() {
    for (let i = 0; i < 4; i++) pixels.fillRect(1 + i * 3, 5 - i, 2, 1 + i);
    const date = new Date();
    const time = String(date.getHours()).padStart(2, '0') + ':' + String(date.getMinutes()).padStart(2, '0');
    lcdText(time, 32, 1, true);
    battery();
  }
  function softLabel(label) {
    const left = Math.round((85 - Array.from(label).length * 6) / 2);
    pixels.fillRect(1, 42, Math.max(0, left - 5), 1);
    pixels.fillRect(88 - left, 42, Math.max(0, left - 5), 1);
    lcdText(label, left, 39);
  }
  function screenDescription(description) {
    if (lcd.getAttribute('aria-label') !== description) lcd.setAttribute('aria-label', description);
  }
  function snakeArtwork() {
    const tail = [[0,3],[1,3],[2,3],[2,2],[2,1],[3,1],[4,1],[5,1],[5,2],[5,3],[6,3],[7,3],[8,3],[8,2],[8,1],[8,0],[9,0],[10,0]];
    tail.forEach(([x, y]) => pixels.fillRect(15 + x * 3, 11 + y * 3, 3, 3));
    pixels.fillRect(43, 9, 7, 5);
    pixels.fillRect(45, 8, 4, 1);
    pixels.clearRect(47, 10, 1, 1);
    pixels.fillRect(50, 12, 3, 1);
    pixels.fillRect(52, 11, 1, 1);
    pixels.fillRect(60, 16, 5, 5);
    pixels.fillRect(59, 17, 7, 3);
    pixels.fillRect(62, 14, 1, 2);
    pixels.fillRect(63, 13, 2, 1);
    pixels.clearRect(61, 17, 1, 1);
  }

  const directions = {up: [0,-1], down: [0,1], left: [-1,0], right: [1,0]};
  const stepsMs = [405, 275, 170];
  const cols = 20;
  const rows = 9;
  const storedSpeed = readLocal('speed', 1);
  const game = {
    state: 'ready', body: [], direction: 'right', turns: [], food: null,
    score: 0, best: Math.max(0, Number(readLocal('best', 0)) || 0),
    speed: [0,1,2].includes(storedSpeed) ? storedSpeed : 1, timer: null
  };
  const scoreText = (score) => String(score).padStart(3, '0');

  function paintGame() {
    if (game.state === 'ready') {
      lcdStatus();
      snakeArtwork();
      centerText('Змейка', 26);
      softLabel('Играть');
      screenDescription('Змейка. Нажмите «Играть» центральной кнопкой.');
      return;
    }
    lcdText('СЧЁТ', 1, 0);
    lcdText(scoreText(game.score), 28, 1, true);
    battery();
    pixels.fillRect(0, 8, 84, 1);
    pixels.fillRect(0, 47, 84, 1);
    pixels.fillRect(0, 9, 1, 38);
    pixels.fillRect(83, 9, 1, 38);
    if (game.food) {
      const x = 2 + game.food.x * 4;
      const y = 10 + game.food.y * 4;
      pixels.fillRect(x, y + 1, 3, 2);
      pixels.fillRect(x + 1, y + 3, 1, 1);
      pixels.fillRect(x + 2, y, 1, 1);
    }
    game.body.forEach((part, i) => {
      const x = 2 + part.x * 4;
      const y = 10 + part.y * 4;
      pixels.fillRect(x, y, i === 0 ? 4 : 3, i === 0 ? 4 : 3);
      if (i === 0) {
        const [dx, dy] = directions[game.direction];
        pixels.clearRect(x + (dx > 0 ? 3 : dx < 0 ? 0 : 1), y + (dy > 0 ? 3 : dy < 0 ? 0 : 1), 1, 1);
      }
    });
    const overlay = {paused: 'Пауза', over: 'Игра окончена', win: 'Победа!' }[game.state];
    if (overlay) {
      const wide = Math.max(58, overlay.length * 6 + 4);
      const left = Math.floor((84 - wide) / 2);
      pixels.clearRect(left, 15, wide, 24);
      pixels.fillRect(left, 15, wide, 1);
      pixels.fillRect(left, 38, wide, 1);
      pixels.fillRect(left, 15, 1, 24);
      pixels.fillRect(left + wide - 1, 15, 1, 24);
      centerText(overlay, 19);
      centerText(game.state === 'paused' ? 'Дальше' : 'Счёт ' + game.score, 29);
    }
    screenDescription('Змейка. ' + (overlay || 'Игра идёт') + '. Счёт ' + game.score);
  }
  function actionButton(id, label, icon) {
    const button = $(id);
    button.querySelector('span').textContent = label;
    setIcon(button.querySelector('i'), icon);
  }
  function updateGamePanel() {
    $('#best-score').textContent = scoreText(game.best);
    const message = {
      ready: 'Собирайте еду и избегайте столкновений со стенами и своим хвостом.',
      playing: 'Счёт ' + scoreText(game.score) + ' · Игра идёт. Направляйте змейку к еде.',
      paused: 'Счёт ' + scoreText(game.score) + ' · Игра на паузе.',
      over: 'Игра окончена. Ваш счёт — ' + scoreText(game.score) + '.',
      win: 'Всё поле заполнено! Ваш счёт — ' + scoreText(game.score) + '.'
    };
    $('#game-message').textContent = message[game.state];
    const labels = {ready: 'Начать игру', playing: 'Пауза', paused: 'Продолжить', over: 'Играть снова', win: 'Играть снова'};
    actionButton('#game-action', labels[game.state], game.state === 'playing' ? 'pause' : 'play');
    $$('[data-speed]').forEach((button) => button.setAttribute('aria-pressed', Number(button.dataset.speed) === game.speed));
  }
  function nextFood() {
    const vacant = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!game.body.some((part) => part.x === x && part.y === y)) vacant.push({x, y});
      }
    }
    return vacant.length ? vacant[Math.floor(Math.random() * vacant.length)] : null;
  }
  function scheduleStep() {
    clearTimeout(game.timer);
    if (game.state === 'playing') game.timer = setTimeout(stepGame, stepsMs[game.speed]);
  }
  function stepGame() {
    if (game.state !== 'playing') return;
    if (game.turns.length) game.direction = game.turns.shift();
    const [dx, dy] = directions[game.direction];
    const head = {x: game.body[0].x + dx, y: game.body[0].y + dy};
    const eats = head.x === game.food.x && head.y === game.food.y;
    const occupied = game.body.some((part, i) =>
      (eats || i < game.body.length - 1) && part.x === head.x && part.y === head.y
    );
    if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows || occupied) {
      game.state = 'over';
      tone(130.81, .21, .033);
      updateGamePanel();
    } else {
      game.body.unshift(head);
      if (eats) {
        game.score++;
        if (game.score > game.best) {
          game.best = game.score;
          writeLocal('best', game.best);
        }
        game.food = nextFood();
        if (!game.food) game.state = 'win';
        tone(783.99, .08, .023);
        updateGamePanel();
      } else {
        game.body.pop();
      }
    }
    paintLcd();
    scheduleStep();
  }
  function pauseGame() {
    if (game.state !== 'playing') return;
    game.state = 'paused';
    clearTimeout(game.timer);
    updateGamePanel();
    paintLcd();
  }
  function toggleGame() {
    menuOpen = false;
    if (game.state === 'playing') { pauseGame(); return; }
    if (game.state !== 'paused') {
      game.score = 0;
      game.direction = 'right';
      game.turns = [];
      game.body = [{x: 7, y: 4}, {x: 6, y: 4}, {x: 5, y: 4}, {x: 4, y: 4}];
      game.food = {x: 13, y: 4};
    }
    game.state = 'playing';
    updateGamePanel();
    paintLcd();
    scheduleStep();
  }
  function steer(direction) {
    if (game.state === 'ready') toggleGame();
    if (game.state !== 'playing' || game.turns.length >= 2) return;
    const previous = game.turns[game.turns.length - 1] || game.direction;
    const [dx, dy] = directions[direction];
    const [lastX, lastY] = directions[previous];
    if (direction !== previous && !(dx === -lastX && dy === -lastY)) game.turns.push(direction);
  }

  const smsField = $('#sms-text');
  const storedDraft = readLocal('draft', '');
  smsField.value = typeof storedDraft === 'string' ? storedDraft.slice(0, 160) : '';
  smsField.setSelectionRange(smsField.value.length, smsField.value.length);
  const savedData = readLocal('messages', []);
  let savedMessages = Array.isArray(savedData) ? savedData.filter((text) => typeof text === 'string' && text.trim()) : [];
  const russianKeys = [' ', '.,?!1', 'абвг2', 'деёжз3', 'ийкл4', 'мноп5', 'рсту6', 'фхцч7', 'шщъы8', 'ьэюя9'];
  const latinKeys = [' ', '.,?!1', 'abc2', 'def3', 'ghi4', 'jkl5', 'mno6', 'pqrs7', 'tuv8', 'wxyz9'];
  const inputModes = ['абв', 'АБВ', 'abc', 'ABC', '123'];
  let inputMode = 0;
  let pendingTap = null;
  let tapTimer = null;
  let cursorVisible = true;

  function finishTap() {
    pendingTap = null;
    clearTimeout(tapTimer);
  }
  function updateSmsPanel() {
    const text = smsField.value;
    const alreadySaved = savedMessages.includes(text);
    $('#sms-count').textContent = text.length + ' / 160';
    $('#case-toggle').textContent = inputModes[inputMode];
    $('#saved-count').textContent = savedMessages.length ? String(savedMessages.length) : '';
    $('#save-sms').disabled = !text.trim() || alreadySaved;
    $('#save-sms span').textContent = alreadySaved ? 'Сохранено' : 'Сохранить SMS';
  }
  function draftChanged() {
    menuOpen = false;
    cursorVisible = true;
    writeLocal('draft', smsField.value);
    updateSmsPanel();
    paintLcd();
  }
  function replaceSms(text, start = smsField.selectionStart, end = smsField.selectionEnd) {
    if (smsField.value.length - (end - start) + text.length > 160) {
      notify('В SMS помещается 160 символов.');
      return false;
    }
    smsField.setRangeText(text, start, end, 'end');
    draftChanged();
    return true;
  }
  function tapDigit(key) {
    if (inputMode === 4 || key === '0') {
      finishTap();
      replaceSms(inputMode === 4 ? key : ' ');
      return;
    }
    let letters = key === '*' ? '+-*/@:' : (inputMode < 2 ? russianKeys : latinKeys)[Number(key)];
    if (!letters) return;
    if (inputMode === 1 || inputMode === 3) letters = letters.toUpperCase();
    const now = performance.now();
    const cycle = pendingTap && pendingTap.key === key && now - pendingTap.time < 900 &&
      smsField.selectionStart === pendingTap.start + 1 && smsField.selectionEnd === smsField.selectionStart;
    const index = cycle ? (pendingTap.index + 1) % letters.length : 0;
    const start = cycle ? pendingTap.start : smsField.selectionStart;
    if (!replaceSms(letters[index], start, smsField.selectionEnd)) return;
    pendingTap = {key, index, start, time: now};
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => { finishTap(); paintLcd(); }, 900);
    paintLcd();
  }
  function shiftInputMode() {
    finishTap();
    inputMode = (inputMode + 1) % inputModes.length;
    updateSmsPanel();
    paintLcd();
  }
  function eraseSms() {
    finishTap();
    const start = smsField.selectionStart;
    const end = smsField.selectionEnd;
    if (start !== end) { replaceSms(''); return; }
    if (start) {
      const before = Array.from(smsField.value.slice(0, start));
      replaceSms('', start - before[before.length - 1].length, start);
    }
  }
  function stepCursor(forward) {
    finishTap();
    const start = smsField.selectionStart;
    const end = smsField.selectionEnd;
    let index = forward ? end : start;
    if (start === end) {
      const chars = Array.from(forward ? smsField.value.slice(end) : smsField.value.slice(0, start));
      const char = forward ? chars[0] : chars[chars.length - 1];
      index += (forward ? 1 : -1) * (char || '').length;
    }
    smsField.setSelectionRange(index, index);
    cursorVisible = true;
    paintLcd();
  }
  function saveSms() {
    finishTap();
    const text = smsField.value;
    if (!text.trim()) { notify('Введите текст SMS.'); return; }
    if (!savedMessages.includes(text)) {
      savedMessages = [text, ...savedMessages];
      writeLocal('messages', savedMessages);
    }
    updateSmsPanel();
    paintLcd();
    notify('SMS сохранено');
  }
  function showSaved() {
    const list = $('#saved-messages');
    list.replaceChildren();
    if (!savedMessages.length) {
      const empty = document.createElement('p');
      empty.className = 'empty-list';
      empty.textContent = 'Здесь появятся сообщения, которые вы сохраните.';
      list.append(empty);
    }
    savedMessages.forEach((text) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'saved-item';
      button.textContent = text;
      button.addEventListener('click', () => {
        finishTap();
        smsField.value = text.slice(0, 160);
        smsField.setSelectionRange(smsField.value.length, smsField.value.length);
        draftChanged();
        $('#saved-dialog').close();
        smsField.focus();
      });
      list.append(button);
    });
    openDialog($('#saved-dialog'));
  }
  function lcdLines(text) {
    const lines = [''];
    for (const char of text) {
      if (char === '\n') { lines.push(''); continue; }
      if (Array.from(lines[lines.length - 1]).length === 13) lines.push('');
      lines[lines.length - 1] += char;
    }
    return lines;
  }
  function paintSms() {
    lcdText('SMS', 1, 0);
    lcdText(inputModes[inputMode], 65, 0);
    pixels.fillRect(0, 8, 84, 1);
    const lines = lcdLines(smsField.value);
    const before = lcdLines(smsField.value.slice(0, smsField.selectionEnd));
    const lastRow = before.length - 1;
    const top = Math.max(0, lastRow - 2);
    for (let i = 0; i < 3; i++) lcdText(lines[top + i] || '', 2, 11 + i * 9);
    const caret = Array.from(before[lastRow]).length * 6 + 2;
    if (cursorVisible || pendingTap) pixels.fillRect(pendingTap ? Math.max(2, caret - 6) : caret, 18 + (lastRow - top) * 9, pendingTap ? 5 : 3, 1);
    softLabel('Сохр.');
    screenDescription('SMS. ' + (smsField.value || 'Пустое сообщение'));
  }

  let soundOn = readLocal('sound', true) !== false;
  let audioContext = null;
  const voices = new Set();
  function prepareAudio() {
    if (!soundOn) return;
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!audioContext && Context) audioContext = new Context();
      if (audioContext && audioContext.state !== 'running' && audioContext.state !== 'closed') {
        audioContext.resume().then(() => {
          if (music.playing) music.lastNote = -1;
        }).catch(() => {});
      }
    } catch { audioContext = null; }
  }
  function tone(frequency, seconds, volume, wave = 'square') {
    if (!soundOn || !audioContext || audioContext.state !== 'running' || seconds <= .008) return;
    const now = audioContext.currentTime;
    const oscillator = audioContext.createOscillator();
    const level = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    filter.type = 'lowpass';
    filter.frequency.value = 2900;
    filter.Q.value = .65;
    level.gain.setValueAtTime(.0001, now);
    level.gain.exponentialRampToValueAtTime(volume, now + Math.min(.006, seconds / 4));
    level.gain.setValueAtTime(volume * .9, now + seconds * .72);
    level.gain.exponentialRampToValueAtTime(.0001, now + seconds);
    oscillator.connect(filter);
    filter.connect(level);
    level.connect(audioContext.destination);
    voices.add(oscillator);
    oscillator.onended = () => {
      voices.delete(oscillator);
      oscillator.disconnect();
      filter.disconnect();
      level.disconnect();
    };
    oscillator.start(now);
    oscillator.stop(now + seconds + .003);
  }
  function silence() {
    voices.forEach((oscillator) => {
      try { oscillator.stop(); } catch {}
    });
  }
  function updateSoundButton() {
    const state = soundOn ? 'включён' : 'выключен';
    $('#sound-label').textContent = soundOn ? 'Звук вкл.' : 'Звук выкл.';
    $('#sound-toggle').setAttribute('aria-pressed', soundOn);
    $('#sound-toggle').setAttribute('aria-label', 'Звук ' + state);
    setIcon($('#sound-toggle i'), soundOn ? 'volume' : 'mute');
  }

  // A monophonic performance of the Gran Vals phrase. The same score drives both displays.
  const phrase = [[88,.5],[86,.5],[78,1],[80,1],[85,.5],[83,.5],[74,1],[76,1],[83,.5],[81,.5],[73,1],[76,1],[81,2]];
  const noteNames = ['До','До♯','Ре','Ре♯','Ми','Фа','Фа♯','Соль','Соль♯','Ля','Ля♯','Си'];
  let duration = 0;
  const notes = phrase.map(([pitch, beats]) => {
    const start = duration;
    duration += beats * 420;
    return {pitch, start, end: duration, hz: 440 * 2 ** ((pitch - 69) / 12), label: noteNames[pitch % 12] + ' ' + (Math.floor(pitch / 12) - 1)};
  });
  const music = {playing: false, elapsed: 0, origin: 0, repeat: false, lastNote: -1, frame: 0, paintedAt: 0};
  const spectrum = $('#spectrum');
  const bars = spectrum.getContext('2d');
  function noteAt(elapsed) {
    const index = notes.findIndex((note) => elapsed < note.end);
    return index < 0 ? notes.length - 1 : index;
  }
  function timeText(ms) {
    const seconds = Math.floor(ms / 1000);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }
  function paintTimeline() {
    const w = spectrum.width;
    const height = spectrum.height;
    const count = 52;
    const step = w / count;
    const index = noteAt(music.elapsed);
    bars.clearRect(0, 0, w, height);
    for (let i = 0; i < count; i++) {
      const instant = (i + .5) / count * duration;
      const sample = notes[noteAt(instant)];
      const decay = 1 - .25 * (instant - sample.start) / (sample.end - sample.start);
      const level = Math.round((3 + (sample.pitch - 73) / 15 * 6) * decay);
      const x = Math.round(i * step);
      for (let row = 0; row < 9; row++) {
        if (row >= level) bars.fillStyle = '#e9e1ef';
        else if (music.playing && sample === notes[index]) bars.fillStyle = '#59397f';
        else bars.fillStyle = instant <= music.elapsed ? '#8e65ae' : '#b99fce';
        bars.fillRect(x, height - 6 - row * 8, Math.max(2, Math.floor(step) - 2), 5);
      }
    }
    if (music.elapsed > 0 && music.elapsed < duration) {
      bars.fillStyle = '#553777';
      bars.fillRect(Math.floor(w * music.elapsed / duration), 0, 2, height);
    }
    const finished = music.elapsed >= duration;
    const time = finished ? Math.ceil(duration / 1000) * 1000 : music.elapsed;
    $('#music-time').textContent = timeText(time) + ' / ' + timeText(Math.ceil(duration / 1000) * 1000);
    $('#note-readout').textContent = music.playing ? 'Нота ' + notes[index].label :
      finished ? 'Мелодия завершена' : music.elapsed ? 'Пауза · ' + notes[index].label : 'Готов к воспроизведению';
  }
  function paintMusicLcd() {
    lcdStatus();
    centerText('Nokia Tune', 9);
    const note = notes[noteAt(music.elapsed)];
    const position = (music.elapsed - note.start) / (note.end - note.start);
    const energy = music.elapsed >= duration ? .15 : 1 - .55 * position;
    const peak = (note.pitch - 70) * .63;
    for (let i = 0; i < 16; i++) {
      const fundamental = Math.exp(-Math.abs(i - peak) * .48);
      const harmonic = .63 * Math.exp(-Math.abs(i - peak / 2) * .6);
      const level = Math.min(7, Math.round(1 + 6 * (fundamental + harmonic) * energy));
      for (let row = 0; row < level; row++) pixels.fillRect(3 + 5 * i, 34 - row * 2, 3, 1);
    }
    softLabel(music.playing ? 'Пауза' : 'Играть');
    screenDescription('Nokia Tune. ' + (music.playing ? 'Нота ' + note.label : 'Воспроизведение остановлено'));
  }
  function updateMusicPanel() {
    const label = music.playing ? 'Пауза' : music.elapsed >= duration ? 'Слушать снова' : music.elapsed ? 'Продолжить' : 'Воспроизвести';
    actionButton('#music-action', label, music.playing ? 'pause' : 'play');
    $('#repeat').setAttribute('aria-pressed', music.repeat);
    paintTimeline();
  }
  function musicFrame(now) {
    if (!music.playing) return;
    music.elapsed = Math.max(0, now - music.origin);
    if (music.elapsed >= duration) {
      if (music.repeat) {
        music.elapsed %= duration;
        music.origin = now - music.elapsed;
        music.lastNote = -1;
      } else {
        music.elapsed = duration;
        music.playing = false;
        updateMusicPanel();
        paintLcd();
        return;
      }
    }
    const index = noteAt(music.elapsed);
    if (index !== music.lastNote) {
      music.lastNote = index;
      const note = notes[index];
      const release = note.end - (note.end - note.start) * .12;
      tone(note.hz, (release - music.elapsed) / 1000, .036);
    }
    if (now - music.paintedAt >= 32) {
      paintTimeline();
      paintLcd();
      music.paintedAt = now;
    }
    music.frame = requestAnimationFrame(musicFrame);
  }
  function pauseMusic() {
    if (!music.playing) return;
    music.elapsed = Math.min(duration, performance.now() - music.origin);
    music.playing = false;
    cancelAnimationFrame(music.frame);
    silence();
    updateMusicPanel();
    paintLcd();
  }
  function toggleMusic() {
    menuOpen = false;
    if (music.playing) { pauseMusic(); return; }
    prepareAudio();
    if (music.elapsed >= duration) music.elapsed = 0;
    music.playing = true;
    music.origin = performance.now() - music.elapsed;
    music.lastNote = -1;
    music.paintedAt = -Infinity;
    updateMusicPanel();
    musicFrame(performance.now());
  }
  function skipNote(delta) {
    const index = Math.max(0, Math.min(notes.length - 1, noteAt(music.elapsed) + delta));
    music.elapsed = notes[index].start;
    music.origin = performance.now() - music.elapsed;
    music.lastNote = -1;
    silence();
    updateMusicPanel();
    paintLcd();
  }
  function toggleRepeat() {
    music.repeat = !music.repeat;
    updateMusicPanel();
  }

  function paintMenu() {
    lcdText('Меню', 1, 0);
    battery();
    modeNames.forEach((name, i) => {
      const y = 10 + i * 9;
      pixels.save();
      if (i === menuIndex) {
        pixels.fillRect(0, y - 1, 84, 9);
        pixels.globalCompositeOperation = 'destination-out';
      }
      lcdText(name, 5, y);
      pixels.restore();
    });
    softLabel('Выбор');
    screenDescription('Меню. Выбрано приложение ' + modeNames[menuIndex]);
  }
  function paintLcd() {
    pixels.clearRect(0, 0, 84, 48);
    pixels.fillStyle = ink;
    if (menuOpen) paintMenu();
    else if (mode === 'snake') paintGame();
    else if (mode === 'sms') paintSms();
    else paintMusicLcd();
  }
  function showShortcuts() {
    const touchKeys = window.matchMedia('(pointer: coarse)').matches;
    const groups = {
      snake: [[touchKeys ? ['2','4','6','8'] : ['←','↑','↓','→'], 'Движение'], [[touchKeys ? '5' : 'Пробел'], 'Старт / пауза']],
      sms: [[['2–9'], 'Набор на корпусе'], [['#'], 'Режим ввода']],
      ring: [[[touchKeys ? '5' : 'Пробел'], 'Старт / пауза'], [touchKeys ? ['4','6'] : ['←','→'], 'Выбор ноты']]
    };
    const guide = $('#shortcuts');
    guide.replaceChildren();
    groups[mode].forEach(([keys, label]) => {
      const group = document.createElement('span');
      group.className = 'shortcut';
      const symbols = document.createElement('span');
      symbols.className = 'keys';
      keys.forEach((key) => {
        const cap = document.createElement('kbd');
        cap.textContent = key;
        symbols.append(cap);
      });
      group.append(symbols, document.createTextNode(label));
      guide.append(group);
    });
  }
  function selectMode(next, focusTab = false) {
    if (mode !== next) {
      pauseGame();
      pauseMusic();
      finishTap();
    }
    menuOpen = false;
    mode = next;
    modes.forEach((name) => {
      const selected = name === next;
      const tab = $('#tab-' + name);
      tab.setAttribute('aria-selected', selected);
      const icon = tab.querySelector('.pixel-icon');
      setIcon(icon, icon.dataset.icon);
      tab.tabIndex = selected ? 0 : -1;
      $('#panel-' + name).hidden = !selected;
    });
    if (focusTab) $('#tab-' + next).focus();
    showShortcuts();
    paintLcd();
  }
  function toggleMenu() {
    pauseGame();
    pauseMusic();
    finishTap();
    menuOpen = !menuOpen;
    menuIndex = modes.indexOf(mode);
    paintLcd();
  }
  function phoneKey(id) {
    prepareAudio();
    flashKey(id);
    if (!music.playing && (mode === 'sms' || menuOpen)) {
      const index = Math.max(0, digitNames.indexOf(id));
      tone(440 + index * 36, .045, .016, 'sine');
    }
    if (menuOpen) {
      if (id === 'clear') toggleMenu();
      else if (id === 'navi' || id === '5') selectMode(modes[menuIndex]);
      else {
        const delta = ['up','2','4'].includes(id) ? -1 : ['down','8','6'].includes(id) ? 1 : 0;
        menuIndex = (menuIndex + delta + modes.length) % modes.length;
        paintLcd();
      }
      return;
    }
    if (id === 'clear') {
      if (mode === 'sms' && smsField.value.length) eraseSms();
      else toggleMenu();
      return;
    }
    if (mode === 'snake') {
      const direction = {up: 'up', down: 'down', '2': 'up', '4': 'left', '6': 'right', '8': 'down'}[id];
      if (direction) steer(direction);
      else if (id === 'navi' || id === '5') toggleGame();
    } else if (mode === 'sms') {
      if (id === 'navi') saveSms();
      else if (id === '#') shiftInputMode();
      else if (id === 'up' || id === 'down') stepCursor(id === 'down');
      else tapDigit(id);
    } else {
      if (id === 'navi' || id === '5') toggleMusic();
      else if (id === '#') toggleRepeat();
      else if (['up','2','4'].includes(id)) skipNote(-1);
      else if (['down','8','6'].includes(id)) skipNote(1);
    }
  }

  let noticeTimer;
  function notify(message) {
    const notice = $('#notice');
    clearTimeout(noticeTimer);
    notice.textContent = message;
    notice.classList.add('visible');
    noticeTimer = setTimeout(() => {
      notice.classList.remove('visible');
      notice.textContent = '';
    }, 1900);
  }
  function openDialog(dialog) {
    pauseGame();
    pauseMusic();
    finishTap();
    dialog.showModal();
  }
  $$('dialog').forEach((dialog) => {
    dialog.querySelector('.close-dialog').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', (event) => {
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
  });
  $('#show-keys').addEventListener('click', () => openDialog($('#help-dialog')));
  $('#sound-toggle').addEventListener('click', () => {
    soundOn = !soundOn;
    writeLocal('sound', soundOn);
    updateSoundButton();
    if (soundOn) {
      prepareAudio();
      if (music.playing) music.lastNote = -1;
      else tone(659.25, .075, .018, 'sine');
    } else silence();
  });
  $$('.mode-tabs button').forEach((tab) => {
    tab.addEventListener('click', () => selectMode(tab.dataset.mode));
    tab.addEventListener('keydown', (event) => {
      if (menuOpen || !tab.matches(':focus-visible')) return;
      let index = modes.indexOf(tab.dataset.mode);
      if (event.key === 'ArrowLeft') index = (index + 2) % 3;
      else if (event.key === 'ArrowRight') index = (index + 1) % 3;
      else if (event.key === 'Home') index = 0;
      else if (event.key === 'End') index = 2;
      else return;
      event.preventDefault();
      event.stopPropagation();
      selectMode(modes[index], true);
    });
  });
  let clearHold;
  let heldForMenu = false;
  const clearKey = $('.phone-key[data-key="clear"]');
  clearKey.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    heldForMenu = false;
    clearHold = setTimeout(() => {
      heldForMenu = true;
      flashKey('clear');
      toggleMenu();
    }, 600);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((name) =>
    clearKey.addEventListener(name, () => clearTimeout(clearHold))
  );
  $('#phone-keys').addEventListener('click', (event) => {
    const key = event.target.closest('.phone-key');
    if (!key) return;
    if (key === clearKey && heldForMenu) { heldForMenu = false; return; }
    phoneKey(key.dataset.key);
  });
  function revealHandset() {
    if (!window.matchMedia('(max-width: 800px)').matches) return;
    const phone = $('#handset');
    const bounds = phone.getBoundingClientRect();
    if (bounds.top < 0 || bounds.bottom > window.innerHeight) phone.scrollIntoView({block: 'center'});
  }
  $('#game-action').addEventListener('click', () => {
    prepareAudio();
    toggleGame();
    if (game.state === 'playing') revealHandset();
  });
  $$('[data-speed]').forEach((button) => {
    button.addEventListener('click', () => {
      game.speed = Number(button.dataset.speed);
      writeLocal('speed', game.speed);
      updateGamePanel();
      scheduleStep();
    });
  });
  smsField.addEventListener('input', () => { finishTap(); draftChanged(); });
  smsField.addEventListener('pointerdown', finishTap);
  ['click','keyup','select'].forEach((event) => smsField.addEventListener(event, () => {
    cursorVisible = true;
    if (mode === 'sms') paintLcd();
  }));
  $('#case-toggle').addEventListener('click', shiftInputMode);
  $('#save-sms').addEventListener('click', saveSms);
  $('#open-saved').addEventListener('click', showSaved);
  $('#music-action').addEventListener('click', () => {
    toggleMusic();
    if (music.playing) revealHandset();
  });
  $('#repeat').addEventListener('click', toggleRepeat);

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.isComposing || $('dialog[open]')) return;
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && event.target === smsField) {
      event.preventDefault();
      saveSms();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      if (event.target === smsField) smsField.blur();
      if (!event.repeat) toggleMenu();
      return;
    }
    if (event.target === smsField) return;
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    const activate = event.key === 'Enter' || event.key === ' ';
    // Keep native keyboard activation when a control has keyboard focus.
    if (button && activate && !menuOpen && (event.key === 'Enter' || button.matches(':focus-visible'))) return;
    let id = null;
    if (event.key.startsWith('Arrow')) {
      if (mode === 'sms' && !menuOpen) {
        id = ['ArrowUp','ArrowLeft'].includes(event.key) ? 'up' : 'down';
      } else {
        id = {ArrowUp: '2', ArrowDown: '8', ArrowLeft: '4', ArrowRight: '6'}[event.key];
      }
    } else if (event.key === 'Backspace') id = 'clear';
    else if (event.key === 'Enter' || (event.key === ' ' && (mode !== 'sms' || menuOpen))) id = 'navi';
    else if (/^[0-9*#]$/.test(event.key)) id = event.key;
    if (id) {
      event.preventDefault();
      if (!event.repeat) phoneKey(id);
    } else if (mode === 'sms' && !menuOpen && Array.from(event.key).length === 1) {
      event.preventDefault();
      finishTap();
      smsField.focus();
      replaceSms(event.key);
    }
  });
  function pauseActivities() { pauseGame(); pauseMusic(); }
  window.addEventListener('blur', pauseActivities);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pauseActivities();
    else paintLcd();
  });
  let lastMinute = new Date().getMinutes();
  setInterval(() => {
    if (document.hidden || menuOpen || $('dialog[open]')) return;
    if (mode === 'sms') {
      cursorVisible = !cursorVisible;
      paintLcd();
    } else if (lastMinute !== new Date().getMinutes()) {
      lastMinute = new Date().getMinutes();
      paintLcd();
    }
  }, 550);

  updateGamePanel();
  updateSmsPanel();
  updateMusicPanel();
  updateSoundButton();
  selectMode('snake');
})();
