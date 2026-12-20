'use strict';

const byId = id => document.getElementById(id);
const modes = ['snake', 'sms', 'ring'];
const pixelInk = '#2c3928';
const pixelLight = '#acbd88';
let mode = 'snake';
let zoomed = false;
let menuOpen = false;
let menuIndex = 0;

function shape(ctx, outline, fill, stroke, weight = 1) {
  const path = typeof outline === 'string' ? new Path2D(outline) : outline;
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill(path);
  }
  if (stroke) {
    ctx.lineWidth = weight;
    ctx.strokeStyle = stroke;
    ctx.stroke(path);
  }
}

function gradient(ctx, coordinates, stops) {
  const paint = ctx.createLinearGradient(...coordinates);
  for (const [position, color] of stops) paint.addColorStop(position, color);
  return paint;
}

function bitmap(ctx, rows, x, y, size, color) {
  ctx.fillStyle = color;
  rows.forEach((row, rowIndex) => {
    for (let column = 0; column < row.length; column++) {
      if (row[column] === '#') ctx.fillRect(x + column * size, y + rowIndex * size, size, size);
    }
  });
}

function installIcons() {
  const pixels = {
    brick: [
      '....#######.....', '...#########..#.', '...#########..#.',
      '...##.....##...#', '...##.....##...#', '...##.....##....',
      '..##########....', '..#########.....', '..###..####.....',
      '..#########.....', '..##.#.#.##.....', '.##########.....',
      '.##.#.#.##......', '.#########......', '.#########......', '..#######.......'
    ],
    snake: [
      '..........####..', '.........######.', '.........###.##.',
      '.....#####.####.', '....######......', '....##..........',
      '....##..........', '....######......', '.....######.....',
      '.........##.....', '.........##.....', '..#########.....',
      '.#########......', '.##.............'
    ],
    mail: [
      '.##############.', '################', '###..........###',
      '####........####', '##.##......##.##', '##..##....##..##',
      '##...######...##', '##....####....##', '##............##',
      '##............##', '################', '.##############.'
    ],
    note: [
      '......#########.', '......#########.', '......##.....##.',
      '......#########.', '......#########.', '......##.....##.',
      '......##.....##.', '......##.....##.', '......##.....##.',
      '......##..#####.', '...#####.######.', '..######.######.',
      '..######..####..', '...####.........'
    ]
  };
  const strokes = {
    sound: 'M3 9h4l5-4v14l-5-4H3z M15 8c2.5 2 2.5 6 0 8 M18 5c4.5 3.8 4.5 10.2 0 14',
    mute: 'M3 9h4l5-4v14l-5-4H3z M16 9l5 6m0-6-5 6',
    help: 'M22 12a10 10 0 1 1-20 0a10 10 0 0 1 20 0z M9 9a3 3 0 1 1 5 2.2c-1.6 1-2 1.5-2 3 M12 17v.4',
    crosshair: 'M4 13V6h7 M20 11v7h-7 M7 12h10 M12 7v10',
    expand: 'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
    shrink: 'M3 9h6V3 M15 3v6h6 M21 15h-6v6 M9 21v-6H3',
    keyboard: 'M2 5h20v14H2z M5 9h1m3 0h1m3 0h1m3 0h1 M5 12h1m3 0h1m3 0h1m3 0h1 M7 15h10',
    trophy: 'M7 3h10v5c0 3-2 6-5 6s-5-3-5-6z M7 5H3v2c0 3 2 4 5 4 M17 5h4v2c0 3-2 4-5 4 M12 14v5m-4 2h8m-6-2h4',
    reset: 'M4 10a8 8 0 1 1 1.3 7 M4 4v6h6',
    repeat: 'M3 10V8c0-2 1-3 3-3h12m-3-3 3 3-3 3 M21 14v2c0 2-1 3-3 3H6m3 3-3-3 3-3',
    drive: 'M6 4h12l4 10v5H2v-5z M3 14h18 M16 16.5h2',
    save: 'M3 3h14l4 4v14H3z M7 3v7h9V3 M7 21v-7h10v7',
    close: 'M5 5l14 14m0-14L5 19',
    trash: 'M4 6h16M9 6V3h6v3 M6 6l1 15h10l1-15 M10 10v7m4-7v7'
  };
  const fills = { play: 'M6 3l15 9-15 9z', pause: 'M5 3h5v18H5z M14 3h5v18h-5z' };
  const images = new Map();
  for (const name of [...Object.keys(pixels), ...Object.keys(strokes), ...Object.keys(fills)]) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext('2d');
    if (pixels[name]) {
      ctx.scale(6, 6);
      bitmap(ctx, pixels[name], 0, Math.floor((16 - pixels[name].length) / 2), 1, '#000');
    } else {
      ctx.scale(4, 4);
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      shape(ctx, strokes[name] || fills[name], fills[name] && '#000', strokes[name] && '#000', 1.7);
    }
    images.set(name, canvas);
  }
  function paint(element) {
    const source = images.get(element.dataset.icon);
    if (!source) return;
    const style = getComputedStyle(element);
    const color = style.getPropertyValue('--icon-color').trim() || style.color;
    const signature = element.dataset.icon + color;
    if (element.iconSignature === signature) return;
    element.iconSignature = signature;
    const canvas = element.firstElementChild || element.appendChild(document.createElement('canvas'));
    canvas.width = canvas.height = source.width;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(source, 0, 0);
    ctx.globalCompositeOperation = 'source-in';
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  function paintInside(root) {
    if (root.nodeType !== 1) return;
    if (root.matches('[data-icon]')) paint(root);
    root.querySelectorAll('[data-icon]').forEach(paint);
  }
  paintInside(document.body);
  new MutationObserver(changes => {
    for (const change of changes) {
      if (change.type === 'attributes') paintInside(change.target);
      else change.addedNodes.forEach(paintInside);
    }
  }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-icon', 'aria-selected', 'aria-pressed', 'disabled'] });
}

const numberRows = [
  [['1', ''], ['2', 'abc'], ['3', 'def']],
  [['4', 'ghi'], ['5', 'jkl'], ['6', 'mno']],
  [['7', 'pqrs'], ['8', 'tuv'], ['9', 'wxyz']],
  [['*', '+'], ['0', '␣'], ['#', '']]
];
const phoneTargets = [];

function drawPhone() {
  const canvas = byId('phone-art');
  const resolution = Math.min(3, Math.max(2, window.devicePixelRatio || 1));
  canvas.width = 280 * resolution;
  canvas.height = 590 * resolution;
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / 280, canvas.height / 590);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  const grain = document.createElement('canvas');
  grain.width = grain.height = 96;
  const grainCtx = grain.getContext('2d');
  const noise = grainCtx.createImageData(96, 96);
  let seed = 3310;
  for (let i = 0; i < noise.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const color = seed & 256 ? 255 : 0;
    noise.data[i] = noise.data[i + 1] = noise.data[i + 2] = color;
    noise.data[i + 3] = 2 + (seed >>> 28);
  }
  grainCtx.putImageData(noise, 0, 0);
  const texture = ctx.createPattern(grain, 'repeat');
  const outer = 'M140 4C193 4 234 7 249 23C262 38 267 78 268 131C270 185 265 238 262 285C259 330 260 379 263 425C266 478 264 518 252 549C242 574 208 584 143 586C83 586 46 578 31 556C17 535 13 490 15 442C17 394 21 343 18 297C16 252 10 206 11 147C10 95 14 48 26 27C39 9 85 4 140 4Z';
  const face = 'M140 8C192 8 232 11 245 27C257 42 261 82 262 132C264 186 260 238 256 282C253 329 254 378 257 425C261 474 259 515 247 544C237 568 205 578 142 579C84 580 50 571 36 551C23 531 19 489 21 443C23 393 27 343 24 297C22 251 16 205 17 147C16 95 20 51 31 31C44 13 86 8 140 8Z';
  shape(ctx, outer, gradient(ctx, [9, 0, 269, 0], [[0, '#151e32'], [.035, '#798397'], [.075, '#354258'], [.47, '#4e5971'], [.92, '#202a3f'], [.975, '#45536b'], [1, '#151b29']]), '#0c111c', 1.6);
  shape(ctx, face, gradient(ctx, [15, 20, 267, 41], [[0, '#35435e'], [.045, '#576b87'], [.095, '#405575'], [.23, '#3c5275'], [.56, '#314666'], [.87, '#2b3d59'], [.96, '#223149'], [1, '#131e32']]), '#64718a', .75);
  ctx.save();
  ctx.clip(new Path2D(face));
  const light = ctx.createRadialGradient(83, 91, 8, 118, 144, 275);
  light.addColorStop(0, '#b8ccf129');
  light.addColorStop(.58, '#7896c209');
  light.addColorStop(1, '#0c173122');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, 280, 590);
  shape(ctx, face, texture);
  const chin = ctx.createLinearGradient(0, 520, 0, 586);
  chin.addColorStop(0, '#15203500');
  chin.addColorStop(.76, '#101c2c22');
  chin.addColorStop(1, '#091423a6');
  ctx.fillStyle = chin;
  ctx.fillRect(0, 520, 280, 70);
  ctx.restore();
  shape(ctx, 'M19 143C18 94 22 51 32 32C41 17 75 13 107 12', null, '#c2d0e17d', 1.7);
  shape(ctx, 'M25 440C21 486 25 526 37 547C46 562 66 568 82 571', null, '#96a8c350', 1.4);
  shape(ctx, 'M255 420C258 463 260 506 247 540C239 559 221 571 193 574', null, '#102038a1', 2);
  shape(ctx, 'M194 8Q207 6 221 10L225 13Q207 10 193 11Z', '#252e40', '#838c9c', .65);

  [24, 39, 49, 39, 24].forEach((width, i) => {
    const left = 140 - width / 2;
    const top = 27 + i * 6.1;
    const slot = new Path2D();
    slot.roundRect(left, top, width, 3.15, 1.55);
    ctx.save();
    ctx.translate(0, 1.1);
    shape(ctx, slot, '#7b8aa1');
    ctx.restore();
    shape(ctx, slot, gradient(ctx, [0, top, 0, top + 3.2], [[0, '#070e1b'], [.55, '#111b2b'], [1, '#344259']]));
  });

  const shield = 'M48 82C62 74 105 71 140 71C178 71 218 74 232 81C240 86 245 106 246 141C248 175 247 205 242 227C239 243 228 253 213 263C195 274 181 282 165 296C155 305 148 311 140 311C130 311 123 305 113 296C100 285 87 275 67 264C49 254 40 243 37 229C31 202 31 166 32 140C33 110 38 88 48 82Z';
  ctx.save();
  ctx.shadowColor = '#101a2d';
  ctx.shadowBlur = 3;
  ctx.shadowOffsetY = 2.6;
  shape(ctx, shield, '#aeb7bd', '#18273b', 5);
  ctx.restore();
  shape(ctx, shield, gradient(ctx, [30, 85, 245, 237], [[0, '#a5b1bf'], [.09, '#d2d8db'], [.33, '#c5cdd1'], [.58, '#b6c0c6'], [.85, '#a7b3bd'], [1, '#929ea9']]), '#e0e4e6', 1);
  ctx.save();
  ctx.globalAlpha = .45;
  shape(ctx, shield, texture);
  ctx.restore();
  shape(ctx, 'M42 117C45 87 48 84 60 81C99 72 185 72 221 81', null, '#f2f4f3b8', 1.5);
  shape(ctx, 'M40 225C43 242 57 253 77 264C95 275 112 290 124 300Q140 316 154 301C171 283 190 271 209 260', null, '#76859599', 1.8);

  ctx.save();
  ctx.translate(99, 86);
  ctx.scale(.88, .9);
  const wordmark = 'M0 0h6l11 10V0h5v15h-6L5 5v10H0z M28 0h13q5 0 5 5v5q0 5-5 5H28q-4 0-4-5V5q0-5 4-5z M31 3.5q-2 0-2 2v4q0 2 2 2h8q2 0 2-2v-4q0-2-2-2z M49 0h5v6l10-6h7L59 7l12 8h-8l-9-6v6h-5z M73 0h5v15h-5z M86 0h6l9 15h-6l-1.6-3h-9L83 15h-6z M86.5 8.5h5.3L89.2 3.6z';
  ctx.fillStyle = '#28333e';
  ctx.fill(new Path2D(wordmark), 'evenodd');
  ctx.restore();

  const pocket = 'M45 113Q46 108 54 107Q138 103 225 107Q235 108 236 114Q239 163 236 222Q236 230 227 231Q139 237 52 231Q43 230 43 223Q40 165 45 113Z';
  shape(ctx, pocket, gradient(ctx, [42, 109, 232, 232], [[0, '#84918e'], [.32, '#818c84'], [.78, '#9ca799'], [1, '#c2c9bb']]), '#8d999e', 1.4);
  const glass = new Path2D();
  glass.roundRect(46, 115, 188, 112, 3.4);
  shape(ctx, glass, gradient(ctx, [46, 115, 230, 225], [[0, '#768669'], [.45, '#a5b68c'], [1, '#aabb91']]), '#65745e', .8);
  shape(ctx, 'M49 117Q146 115 231 117', null, '#53644999', 2);

  function moldedKey(x, y, angle, outline, height, legend) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle * Math.PI / 180);
    ctx.save();
    ctx.translate(.5, 2.4);
    ctx.shadowColor = '#071121a6';
    ctx.shadowOffsetY = 1.1;
    ctx.shadowBlur = 2.2;
    shape(ctx, outline, '#52606a', '#111c2c', 4.7);
    ctx.restore();
    const bevel = gradient(ctx, [0, -height, 2, height], [[0, '#f3f5ef'], [.32, '#c8cdd0'], [.8, '#7c878e'], [1, '#58616b']]);
    const surface = gradient(ctx, [-9, -height, 9, height], [[0, '#f3f4ed'], [.18, '#e1e4df'], [.43, '#d1d6d3'], [.71, '#bac2c2'], [.91, '#a3aeb1'], [1, '#868f99']]);
    shape(ctx, outline, surface, bevel, 2.1);
    ctx.save();
    ctx.globalAlpha = .32;
    shape(ctx, outline, texture);
    ctx.restore();
    legend();
    ctx.restore();
  }

  const navi = 'M-42 -7C-39 -14-23 -17 0 -17C23 -17 39 -14 42 -7C46 1 30 12 13 17Q0 21-13 17C-30 12-46 1-42 -7Z';
  moldedKey(140, 269, 0, navi, 19, () => {
    shape(ctx, 'M-21 -2Q0 1 21 -2Q24 -2 23 1Q22 4 18 5Q0 10-18 5Q-23 4-24 0Q-24 -2-21 -2Z', gradient(ctx, [0, -2, 0, 8], [[0, '#294784'], [.45, '#3b64a3'], [1, '#253b72']]), '#5b72a4', .75);
    shape(ctx, 'M-17 0Q0 4 17 0', null, '#8eabd9', 1);
  });
  const soft = 'M-31 -5C-29 -13-14 -14 3 -12C19 -11 31 -7 32 0C33 7 22 12 8 13C-6 14-22 11-29 5Q-33 0-31 -5Z';
  moldedKey(61, 279, 31, soft, 14, () => {
    ctx.fillStyle = '#303d49';
    ctx.font = 'bold 19px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('C', 0, 6);
  });
  moldedKey(219, 279, -31, soft, 14, () => {
    shape(ctx, 'M-19 -3l6 6 6-6z M7 3l6-6 6 6z', '#374551');
    shape(ctx, 'M0 -8v16', null, '#8c999d', .9);
    shape(ctx, 'M1 -8v16', null, '#edf0e7', .7);
  });
  phoneTargets.push(
    { key: 'soft', label: 'Центральная кнопка', x: 140, y: 269, w: 86, h: 38, a: 0 },
    { key: 'c', label: 'C — стереть или назад', x: 61, y: 279, w: 66, h: 30, a: 31 },
    { key: 'up', label: 'Вверх', x: 234, y: 271, w: 32, h: 28, a: -31 },
    { key: 'down', label: 'Вниз', x: 204, y: 287, w: 32, h: 28, a: -31 }
  );

  const middleKey = 'M-34 -4C-32 -13-20 -17-2 -18C16 -18 31 -13 34 -5C38 5 27 12 13 16Q0 20-13 16C-27 12-38 5-34 -4Z';
  const sideKey = 'M-33 -5C-32 -14-24 -18-12 -17C2 -17 23 -11 30 -4C37 3 30 11 18 15C4 19-16 15-26 9Q-35 3-33 -5Z';
  const rightKey = 'M33 -5C32 -14 24 -18 12 -17C-2 -17-23 -11-30 -4C-37 3-30 11-18 15C-4 19 16 15 26 9Q35 3 33 -5Z';
  numberRows.forEach((row, r) => row.forEach(([digit, letters], c) => {
    const x = [61, 140, 219][c];
    const y = [344, 397, 449, 500][r] + (c === 1 ? 9 : 0);
    const angle = (1 - c) * (12 - r * 1.5);
    moldedKey(x, y, angle, [sideKey, middleKey, rightKey][c], 18, () => {
      ctx.fillStyle = '#293949';
      ctx.textAlign = 'center';
      const hasLetters = Boolean(letters) || digit === '1';
      const digitX = hasLetters ? -10 : 0;
      ctx.font = '600 ' + (digit === '*' ? 29 : 23) + 'px Arial, sans-serif';
      ctx.fillText(digit, digitX, digit === '*' ? 12 : 7.5);
      if (digit === '1') {
        shape(ctx, 'M3 4a2.1 2.1 0 1 0 0-.1z M12 4a2.1 2.1 0 1 0 0-.1z M5 6h9', null, '#46535b', 1.2);
      } else if (digit === '0') {
        shape(ctx, 'M2 2v4h13V2', null, '#46535b', 1.4);
      } else {
        ctx.font = '600 10.5px Arial, sans-serif';
        ctx.fillText(letters, 10.5, 5);
      }
    });
    phoneTargets.push({ key: digit, label: digit + (letters ? ' ' + letters : ''), x, y, w: 69, h: 37, a: angle });
  }));
  shape(ctx, 'M81 568Q140 581 201 568', null, '#8190a022', 1);

  const keypad = byId('phone-keys');
  for (const { key, label, x, y, w, h, a } of phoneTargets) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'phone-key';
    button.dataset.key = key;
    button.ariaLabel = label;
    button.title = label;
    Object.assign(button.style, { left: x / 280 * 100 + '%', top: y / 590 * 100 + '%', width: w / 280 * 100 + '%', height: h / 590 * 100 + '%' });
    button.style.setProperty('--angle', a + 'deg');
    keypad.append(button);
  }
}

const fruit = ['....#..', '...#...', '.##.##.', '#######', '#######', '.#####.', '..#.#..'];

function drawBanner(canvas) {
  const ctx = canvas.getContext('2d');
  const accent = '#c4e998';
  if (canvas.dataset.art === 'snake') {
    const trail = [[0, 5], [1, 5], [2, 5], [2, 4], [2, 3], [3, 3], [4, 3], [5, 3], [5, 4], [5, 5], [5, 6], [6, 6], [7, 6], [8, 6], [8, 5], [8, 4], [8, 3], [8, 2], [9, 2], [10, 2], [11, 2]];
    trail.forEach(([col, row], i) => {
      const side = i === 0 ? 5 : i === 1 ? 7 : 9;
      const x = 8 + col * 10 + (9 - side);
      const y = row * 10 + Math.floor((9 - side) / 2);
      ctx.fillStyle = '#142312';
      ctx.fillRect(x + 2, y + 3, side, side);
      ctx.fillStyle = ['#9fc77b', '#a8cf81', '#afd688'][i % 3];
      ctx.fillRect(x, y, side, side);
      ctx.fillStyle = '#d1eaa8';
      ctx.fillRect(x, y, side - 1, 2);
      ctx.fillStyle = '#80a668';
      ctx.fillRect(x + side - 2, y + 2, 2, side - 2);
      if (side > 7) ctx.fillRect(x + 2, y + 5, 2, 2);
    });
    bitmap(ctx, ['.######..', '########.', '#########', '#########', '####.....', '.#######.'], 128, 16, 2, accent);
    ctx.fillStyle = '#283923';
    ctx.fillRect(139, 18, 3, 3);
    ctx.fillStyle = '#b7d68f';
    ctx.fillRect(143, 25, 8, 1);
    ctx.fillRect(150, 23, 3, 2);
    bitmap(ctx, fruit, 161, 41, 2, '#c8e69a');
    ctx.fillStyle = '#6e9257';
    ctx.fillRect(163, 50, 2, 3);
    [[27, 16], [144, 58], [180, 34]].forEach(([x, y]) => {
      ctx.fillRect(x, y + 2, 5, 1);
      ctx.fillRect(x + 2, y, 1, 5);
    });
  } else if (canvas.dataset.art === 'sms') {
    const envelope = ['.##################.', '####################', '###..............###', '####............####', '##.##..........##.##', '##..##........##..##', '##...##......##...##', '##....##....##....##', '##.....######.....##', '##...##......##...##', '##.##..........##.##', '####################', '.##################.'];
    bitmap(ctx, envelope, 71, 20, 4, '#182817');
    bitmap(ctx, envelope, 68, 15, 4, accent);
    ctx.fillStyle = '#88a76a';
    ctx.fillRect(38, 29, 21, 3);
    ctx.fillRect(28, 38, 24, 3);
    ctx.fillRect(42, 47, 17, 3);
  } else {
    bitmap(ctx, ['....########', '....########', '....##....##', '....##....##', '....##....##', '....##....##', '....##.#####', '.#####.#####', '######..###.', '######......', '.###........'], 71, 13, 5, accent);
    [6, 14, 23, 16, 8].forEach((height, i) => {
      ctx.fillStyle = i % 2 ? '#74985c' : '#567648';
      ctx.fillRect(140 + 6 * i, 57 - height, 3, height);
    });
    ctx.fillStyle = '#799d60';
    ctx.fillRect(44, 29, 3, 11);
    ctx.fillRect(40, 33, 11, 3);
  }
}

function readLocal(key, fallback) {
  try {
    const stored = localStorage.getItem('bricklab.' + key);
    return stored === null ? fallback : JSON.parse(stored);
  } catch {
    return fallback;
  }
}

function writeLocal(key, value) {
  try {
    localStorage.setItem('bricklab.' + key, JSON.stringify(value));
  } catch {
    byId('storage-label').textContent = 'Хранение на время сеанса';
  }
}

function statusMessage(message) {
  byId('status-text').textContent = message;
}

function labelButton(id, icon, label) {
  const button = byId(id);
  button.firstElementChild.dataset.icon = icon;
  button.lastElementChild.textContent = label;
}

const sound = {
  enabled: readLocal('sound', true) !== false,
  volume: Math.max(0, Math.min(100, Number(readLocal('volume', 60)) || 0)),
  context: null,
  input: null,
  master: null
};

function refreshSound() {
  byId('sound-switch').setAttribute('aria-checked', String(sound.enabled));
  byId('sound-switch').firstElementChild.dataset.icon = sound.enabled ? 'sound' : 'mute';
  byId('sound-switch').title = sound.enabled ? 'Выключить звук' : 'Включить звук';
  byId('volume').value = sound.volume;
  byId('volume-value').textContent = sound.volume + '%';
  if (sound.master) {
    const level = sound.enabled ? Math.pow(sound.volume / 100, 1.4) * .32 : 0;
    sound.master.gain.setTargetAtTime(level, sound.context.currentTime, .012);
  }
}

function prepareAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return false;
  try {
    if (!sound.context) {
      sound.context = new Audio();
      sound.master = sound.context.createGain();
      sound.master.gain.value = 0;
      sound.input = sound.context.createBiquadFilter();
      sound.input.type = 'lowpass';
      sound.input.frequency.value = 3200;
      sound.input.Q.value = .55;
      sound.input.connect(sound.master);
      sound.master.connect(sound.context.destination);
      refreshSound();
    }
    if (sound.context.state === 'suspended') sound.context.resume().catch(() => {});
    return true;
  } catch {
    return false;
  }
}

function voice(frequency, start, duration, level, wave, group) {
  const ctx = sound.context;
  const osc = ctx.createOscillator();
  const envelope = ctx.createGain();
  osc.frequency.value = frequency;
  osc.type = wave;
  const attack = Math.min(.008, duration / 4);
  const release = Math.min(.025, duration / 3);
  envelope.gain.setValueAtTime(.0001, start);
  envelope.gain.exponentialRampToValueAtTime(level, start + attack);
  envelope.gain.setValueAtTime(level * .83, start + duration - release);
  envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
  osc.connect(envelope);
  envelope.connect(sound.input);
  if (group) group.add(osc);
  osc.onended = () => {
    osc.disconnect();
    envelope.disconnect();
    if (group) group.delete(osc);
  };
  osc.start(start);
  osc.stop(start + duration + .003);
}

function beep(frequency, duration = .055, delay = 0) {
  if (sound.enabled && sound.volume && prepareAudio()) {
    voice(frequency, sound.context.currentTime + delay, duration, .3, 'triangle');
  }
}

const field = { columns: 20, rows: 9 };
const directions = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
const snake = {
  phase: 'ready', body: [], direction: 'right', turns: [], food: null,
  score: 0, best: Math.max(0, Number(readLocal('record', 0)) || 0), timer: 0
};
const scoreText = points => String(points).padStart(3, '0');

function updateSnake() {
  byId('score').textContent = scoreText(snake.score);
  byId('best').textContent = scoreText(snake.best);
  const labels = { ready: 'Начать игру', running: 'Пауза', paused: 'Продолжить', over: 'Играть снова', won: 'Играть снова' };
  labelButton('snake-action', snake.phase === 'running' ? 'pause' : 'play', labels[snake.phase]);
  byId('snake-restart').hidden = !['running', 'paused'].includes(snake.phase);
  if (mode === 'snake') {
    drawLcd();
    if (zoomed) buildZoomKeys();
  }
}

function resetSnake(run) {
  clearTimeout(snake.timer);
  menuOpen = false;
  snake.phase = run ? 'running' : 'ready';
  snake.body = [[7, 4], [6, 4], [5, 4], [4, 4]];
  snake.food = [13, 4];
  snake.direction = 'right';
  snake.turns = [];
  snake.score = 0;
  updateSnake();
  statusMessage(run ? 'Змейка · Игра идёт' : 'Готов к работе');
  if (run) scheduleStep();
}

function scheduleStep() {
  clearTimeout(snake.timer);
  snake.timer = setTimeout(advanceSnake, Math.max(135, 305 - snake.score * .48));
}

function finishSnake(won) {
  clearTimeout(snake.timer);
  snake.phase = won ? 'won' : 'over';
  updateSnake();
  statusMessage((won ? 'Поле заполнено' : 'Игра окончена') + ' · Счёт ' + snake.score);
  beep(won ? 990 : 330, .11);
  beep(won ? 1320 : 210, .16, .12);
}

function advanceSnake() {
  if (snake.phase !== 'running') return;
  if (snake.turns.length) snake.direction = snake.turns.shift();
  const [dx, dy] = directions[snake.direction];
  const x = snake.body[0][0] + dx;
  const y = snake.body[0][1] + dy;
  const eating = x === snake.food[0] && y === snake.food[1];
  const occupied = eating ? snake.body : snake.body.slice(0, -1);
  if (x < 0 || y < 0 || x >= field.columns || y >= field.rows || occupied.some(p => p[0] === x && p[1] === y)) {
    finishSnake(false);
    return;
  }
  snake.body.unshift([x, y]);
  if (eating) {
    snake.score += 10;
    if (snake.score > snake.best) {
      snake.best = snake.score;
      writeLocal('record', snake.best);
    }
    const free = [];
    for (let row = 0; row < field.rows; row++) {
      for (let col = 0; col < field.columns; col++) {
        if (!snake.body.some(p => p[0] === col && p[1] === row)) free.push([col, row]);
      }
    }
    if (!free.length) {
      snake.food = null;
      finishSnake(true);
      return;
    }
    snake.food = free[Math.floor(Math.random() * free.length)];
    beep(1046, .07);
    updateSnake();
  } else {
    snake.body.pop();
    drawLcd();
  }
  scheduleStep();
}

function pauseSnake() {
  if (snake.phase !== 'running') return;
  clearTimeout(snake.timer);
  snake.phase = 'paused';
  statusMessage('Змейка · Пауза');
  updateSnake();
}

function toggleSnake() {
  menuOpen = false;
  if (snake.phase === 'running') {
    pauseSnake();
  } else if (snake.phase === 'paused') {
    snake.phase = 'running';
    statusMessage('Змейка · Игра идёт');
    updateSnake();
    scheduleStep();
  } else {
    resetSnake(true);
  }
}

function turnSnake(direction) {
  if (snake.phase === 'ready') resetSnake(true);
  if (!['running', 'paused'].includes(snake.phase) || snake.turns.length >= 2) return;
  const previous = snake.turns[snake.turns.length - 1] || snake.direction;
  const [x, y] = directions[previous];
  const [nx, ny] = directions[direction];
  if (direction !== previous && (x + nx !== 0 || y + ny !== 0)) snake.turns.push(direction);
}

const message = byId('message');
const storedMessages = readLocal('messages', []);
const sms = {
  saved: Array.isArray(storedMessages) ? storedMessages.filter(item => item && typeof item.text === 'string' && typeof item.id === 'string') : [],
  view: 'compose', selected: null, alphabet: 'RU', upper: false, tap: null, timer: 0
};
const alphabets = {
  RU: [' ', '.,?!1', 'абвг2', 'деёжз3', 'ийкл4', 'мноп5', 'рсту6', 'фхцч7', 'шщъы8', 'ьэюя9'],
  EN: [' ', '.,?!1', 'abc2', 'def3', 'ghi4', 'jkl5', 'mno6', 'pqrs7', 'tuv8', 'wxyz9']
};
const draft = readLocal('draft', '');
message.value = typeof draft === 'string' ? draft.slice(0, 160) : '';
message.setSelectionRange(message.value.length, message.value.length);

function endTap() {
  clearTimeout(sms.timer);
  sms.tap = null;
}

function updateDraft(persist = true) {
  byId('char-count').textContent = message.value.length + ' / 160';
  byId('save-sms').disabled = !message.value.trim();
  if (persist) writeLocal('draft', message.value);
  if (mode === 'sms') drawLcd();
}

function insertText(text, start = message.selectionStart, end = message.selectionEnd) {
  if (message.value.length - (end - start) + text.length > 160) {
    statusMessage('Достигнут предел в 160 символов');
    return false;
  }
  message.setRangeText(text, start, end, 'end');
  updateDraft();
  statusMessage('SMS · Черновик сохранён');
  return true;
}

function deleteLetter() {
  endTap();
  let start = message.selectionStart;
  const end = message.selectionEnd;
  if (start === end && start > 0) {
    const previous = Array.from(message.value.slice(0, start)).pop();
    start -= previous.length;
  }
  if (start !== end) insertText('', start, end);
}

function tapDigit(key) {
  if (sms.view === 'saved') setSmsView('compose');
  const characters = sms.alphabet === '123' ? key : alphabets[sms.alphabet][Number(key)];
  const last = sms.tap;
  const cycling = last && last.key === key && message.selectionStart === last.end && message.selectionEnd === last.end;
  const index = cycling ? (last.index + 1) % characters.length : 0;
  const start = cycling ? last.start : message.selectionStart;
  const end = cycling ? last.end : message.selectionEnd;
  const value = sms.upper ? characters[index].toUpperCase() : characters[index];
  endTap();
  if (insertText(value, start, end) && characters.length > 1) {
    sms.tap = { key, index, start, end: start + value.length };
    sms.timer = setTimeout(() => { endTap(); drawLcd(); }, 850);
  }
  beep(430 + Number(key) * 32, .03);
  drawLcd();
}

function setSmsView(view) {
  menuOpen = false;
  endTap();
  sms.view = view;
  if (view === 'saved' && !sms.saved.some(item => item.id === sms.selected)) sms.selected = sms.saved[0]?.id || null;
  byId('compose-box').hidden = view !== 'compose';
  byId('saved-list').hidden = view !== 'saved';
  for (const [id, active] of [['compose-view', view === 'compose'], ['saved-view', view === 'saved']]) {
    byId(id).classList.toggle('active', active);
    byId(id).setAttribute('aria-pressed', String(active));
  }
  if (view === 'saved') renderSavedMessages();
  if (mode === 'sms') {
    statusMessage(view === 'compose' ? 'SMS · Редактор открыт' : 'SMS · Сохранённые сообщения');
    drawLcd();
    if (zoomed) buildZoomKeys();
  }
}

function saveMessage() {
  if (!message.value.trim()) return;
  endTap();
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  sms.saved.unshift({ id, text: message.value, created: Date.now() });
  sms.selected = id;
  writeLocal('messages', sms.saved);
  message.value = '';
  updateDraft();
  setSmsView('saved');
  statusMessage('SMS сохранено');
  beep(840);
}

function renderSavedMessages() {
  const list = byId('saved-list');
  list.replaceChildren();
  byId('saved-count').textContent = sms.saved.length;
  if (!sms.saved.length) {
    const empty = document.createElement('p');
    empty.className = 'empty-list';
    empty.innerHTML = '<span data-icon="mail" aria-hidden="true"></span>Сохранённых SMS пока нет';
    list.append(empty);
    return;
  }
  for (const entry of sms.saved) {
    const row = document.createElement('div');
    const selected = entry.id === sms.selected;
    row.className = 'saved-item' + (selected ? ' selected' : '');
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'saved-message';
    button.setAttribute('aria-pressed', String(selected));
    const text = document.createElement('span');
    text.textContent = entry.text;
    const time = document.createElement('time');
    const date = new Date(entry.created);
    if (Number.isFinite(date.getTime())) {
      time.dateTime = date.toISOString();
      time.textContent = date.toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
    }
    button.append(text, time);
    button.addEventListener('click', () => {
      sms.selected = entry.id;
      renderSavedMessages();
      drawLcd();
      list.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
    });
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'icon-button';
    remove.ariaLabel = 'Удалить сохранённое SMS';
    remove.title = remove.ariaLabel;
    remove.innerHTML = '<span data-icon="trash" aria-hidden="true"></span>';
    remove.addEventListener('click', () => {
      sms.saved = sms.saved.filter(item => item.id !== entry.id);
      if (sms.selected === entry.id) sms.selected = sms.saved[0]?.id || null;
      writeLocal('messages', sms.saved);
      renderSavedMessages();
      drawLcd();
      statusMessage('SMS удалено');
    });
    row.append(button, remove);
    list.append(row);
  }
}

// Monophonic arrangement of the Gran Vals phrase used in Nokia Tune.
const melody = [
  [88, 1], [86, 1], [78, 2], [80, 2], [85, 1], [83, 1], [74, 2],
  [76, 2], [83, 1], [81, 1], [73, 2], [76, 2], [81, 4]
];
let trackDuration = 0;
const notes = melody.map(([pitch, beats]) => {
  const note = { start: trackDuration, length: beats * .235, hz: 440 * Math.pow(2, (pitch - 69) / 12) };
  trackDuration += note.length;
  return note;
});
const ring = { playing: false, offset: 0, started: 0, repeat: false, frame: 0, voices: new Set() };
const playhead = () => ring.playing ? Math.min(trackDuration, (performance.now() - ring.started) / 1000) : ring.offset;
const formatTime = seconds => Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');

function stopVoices() {
  for (const osc of ring.voices) {
    try { osc.stop(); } catch { /* An already-ended voice cleans itself up. */ }
  }
  ring.voices.clear();
}

function playNotes(offset) {
  if (!prepareAudio()) return false;
  const now = sound.context.currentTime;
  for (const note of notes) {
    const end = note.start + note.length * .88;
    if (end <= offset + .003) continue;
    const begin = Math.max(note.start, offset);
    voice(note.hz, now + begin - offset, end - begin, .45, 'square', ring.voices);
  }
  return true;
}

function updateRingButton() {
  const label = ring.playing ? 'Пауза' : ring.offset >= trackDuration ? 'Сначала' : ring.offset > 0 ? 'Продолжить' : 'Воспроизвести';
  labelButton('ring-action', ring.playing ? 'pause' : 'play', label);
  byId('repeat').setAttribute('aria-pressed', String(ring.repeat));
  if (mode === 'ring' && zoomed) buildZoomKeys();
}

function spectrum(count, position) {
  const note = notes.find(n => n.start <= position && position < n.start + n.length);
  if (!note || position <= 0) return Array(count).fill(.04);
  const progress = (position - note.start) / note.length;
  const envelope = Math.min(1, progress * 24) * Math.max(0, Math.min(1, (.91 - progress) * 14));
  return Array.from({ length: count }, (_, i) => {
    const hz = 280 * Math.pow(15, i / (count - 1));
    const band = harmonic => Math.exp(-Math.pow(Math.log(hz / (note.hz * harmonic)) * 4.5, 2));
    return .035 + envelope * (.82 * band(1) + .36 * band(3) + .13 * band(5)) * (1 - progress * .23);
  });
}

function paintVisualizer() {
  const position = playhead();
  const canvas = byId('visualizer');
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#181e18';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const bars = spectrum(46, position);
  bars.forEach((value, i) => {
    const active = Math.max(1, Math.round(value * 13));
    for (let j = 0; j < 13; j++) {
      ctx.fillStyle = j >= active ? '#293327' : j > 7 ? '#c1e993' : '#93ba71';
      ctx.fillRect(10 + i * 9, 53 - j * 3.6, 6, 2.5);
    }
  });
  ctx.fillStyle = '#98c276';
  ctx.fillRect(0, 62, canvas.width * position / trackDuration, 2);
  byId('track-time').textContent = formatTime(position) + ' / ' + formatTime(trackDuration);
  if (mode === 'ring') drawLcd();
}

function ringFrame() {
  if (!ring.playing) return;
  if (playhead() >= trackDuration) {
    stopVoices();
    if (ring.repeat) {
      ring.started = performance.now();
      playNotes(0);
    } else {
      ring.offset = trackDuration;
      ring.playing = false;
      updateRingButton();
      paintVisualizer();
      statusMessage('Мелодия завершена');
      return;
    }
  }
  paintVisualizer();
  ring.frame = requestAnimationFrame(ringFrame);
}

function pauseRing(reset = false) {
  ring.offset = reset ? 0 : playhead();
  ring.playing = false;
  cancelAnimationFrame(ring.frame);
  stopVoices();
  updateRingButton();
  paintVisualizer();
  if (mode === 'ring') statusMessage(reset ? 'Рингтон готов' : 'Рингтон · Пауза');
}

function toggleRing() {
  menuOpen = false;
  if (ring.playing) {
    pauseRing();
    return;
  }
  if (ring.offset >= trackDuration) ring.offset = 0;
  const hasAudio = playNotes(ring.offset);
  ring.playing = true;
  ring.started = performance.now() - ring.offset * 1000;
  statusMessage(hasAudio ? 'Воспроизведение · Nokia Tune' : 'Визуализация · Nokia Tune');
  updateRingButton();
  ringFrame();
}

function setVolume(value) {
  sound.volume = Math.max(0, Math.min(100, Math.round(value)));
  writeLocal('volume', sound.volume);
  refreshSound();
  if (mode === 'ring') drawLcd();
}

// Each character is drawn on the actual 84 by 48 pixel matrix.
const patterns = {
  ' ': '00/00/00/00/00', '.': '0/0/0/0/1', ',': '00/00/00/01/10', ':': '0/1/0/1/0',
  '!': '1/1/1/0/1', '?': '110/001/010/000/010', '-': '000/000/111/000/000',
  '+': '000/010/111/010/000', '/': '001/001/010/100/100', '#': '01010/11111/01010/11111/01010',
  '*': '000/101/010/101/000', '(': '01/10/10/10/01', ')': '10/01/01/01/10',
  '0': '111/101/101/101/111', '1': '010/110/010/010/111', '2': '110/001/010/100/111',
  '3': '110/001/010/001/110', '4': '101/101/111/001/001', '5': '111/100/110/001/110',
  '6': '011/100/111/101/111', '7': '111/001/010/010/010', '8': '111/101/111/101/111',
  '9': '111/101/111/001/110', A: '010/101/111/101/101', B: '110/101/110/101/110',
  C: '011/100/100/100/011', D: '110/101/101/101/110', E: '111/100/110/100/111',
  F: '111/100/110/100/100', G: '0111/1000/1011/1001/0111', H: '101/101/111/101/101',
  I: '111/010/010/010/111', J: '001/001/001/101/010', K: '101/101/110/101/101',
  L: '100/100/100/100/111', M: '10001/11011/10101/10001/10001', N: '1001/1101/1011/1001/1001',
  O: '010/101/101/101/010', P: '110/101/110/100/100', Q: '0110/1001/1001/1011/0111',
  R: '110/101/110/101/101', S: '011/100/010/001/110', T: '111/010/010/010/010',
  U: '101/101/101/101/111', V: '101/101/101/101/010', W: '10001/10001/10101/11011/10001',
  X: '101/101/010/101/101', Y: '101/101/010/010/010', Z: '111/001/010/100/111',
  Б: '111/100/110/101/110', Г: '111/100/100/100/100', Д: '0110/0101/0101/1111/1001',
  Ё: '101/000/111/110/111', Ж: '10101/10101/01110/10101/10101', З: '110/001/010/001/110',
  И: '1001/1011/1011/1101/1001', Й: '0110/1001/1011/1101/1001', Л: '011/101/101/101/101',
  П: '111/101/101/101/101', У: '101/101/011/001/110', Ф: '00100/01110/10101/01110/00100',
  Ц: '1010/1010/1010/1111/0001', Ч: '101/101/111/001/001', Ш: '10101/10101/10101/10101/11111',
  Щ: '101010/101010/101010/111111/000001', Ъ: '1100/0100/0110/0101/0110',
  Ы: '10001/10001/11001/10101/11001', Ь: '100/100/110/101/110', Э: '110/001/011/001/110',
  Ю: '10010/10101/11101/10101/10010', Я: '011/101/011/101/101'
};
for (const [letter, equivalent] of Object.entries({ А: 'A', В: 'B', Е: 'E', К: 'K', М: 'M', Н: 'H', О: 'O', Р: 'P', С: 'C', Т: 'T', Х: 'X' })) {
  patterns[letter] = patterns[equivalent];
}
// Short capitals cover small Cyrillic letters with the same letterform.
for (const [letter, pattern] of Object.entries(patterns)) {
  if (letter.toLowerCase() === letter) continue;
  const rows = pattern.split('/');
  patterns[letter.toLowerCase()] = ['0'.repeat(rows[0].length), rows[0], ...rows.slice(2)].join('/');
}
Object.assign(patterns, {
  a: '000/011/101/101/011', b: '100/100/110/101/110', c: '000/011/100/100/011',
  d: '001/001/011/101/011', e: '000/010/101/110/011', f: '011/010/111/010/010',
  g: '011/101/011/001/110', h: '100/100/110/101/101', i: '1/0/1/1/1',
  j: '01/00/01/01/10', k: '100/101/110/101/101', l: '10/10/10/10/01',
  m: '00000/11010/10101/10101/10101', n: '000/110/101/101/101', o: '000/010/101/101/010',
  p: '110/101/110/100/100', q: '011/101/011/001/001', r: '000/101/110/100/100',
  s: '000/011/110/001/110', t: '010/111/010/010/011', u: '000/101/101/101/011',
  v: '000/101/101/101/010', x: '000/101/010/010/101', y: '101/101/011/001/110',
  б: '001/010/110/101/010', ё: '101/010/101/110/011', й: '010/000/101/111/101'
});
for (const [letter, similar] of Object.entries({ а: 'a', е: 'e', о: 'o', р: 'p', с: 'c', у: 'y', х: 'x' })) {
  patterns[letter] = patterns[similar];
}
const glyphs = Object.fromEntries(Object.entries(patterns).map(([key, pattern]) => [key, pattern.split('/')]));
const fallbackGlyph = ['111', '101', '101', '101', '111'];
const glyph = char => glyphs[char] || fallbackGlyph;

function textWidth(value) {
  return Math.max(0, Array.from(value).reduce((w, char) => w + glyph(char)[0].length + 1, -1));
}

function pixelText(ctx, value, x, y, scale = 1, centered = false, color = pixelInk) {
  let pen = centered ? Math.round(x - textWidth(value) * scale / 2) : x;
  for (const char of value) {
    const rows = glyph(char);
    ctx.fillStyle = color;
    rows.forEach((row, index) => {
      for (let j = 0; j < row.length; j++) {
        if (row[j] === '1') ctx.fillRect(pen + j * scale, y + index * scale, scale, scale);
      }
    });
    pen += (rows[0].length + 1) * scale;
  }
}

function lcdStatus(ctx, title, preserveCase = false) {
  ctx.fillStyle = pixelInk;
  for (let i = 0; i < 4; i++) ctx.fillRect(2 + i * 2, 6 - i, 1, i + 1);
  ctx.fillRect(72, 2, 9, 5);
  ctx.fillRect(81, 3, 1, 3);
  ctx.fillStyle = pixelLight;
  ctx.fillRect(73, 3, 7, 3);
  ctx.fillStyle = pixelInk;
  ctx.fillRect(74, 3, 5, 3);
  pixelText(ctx, preserveCase ? title : title.toUpperCase(), 42, 2, 1, true);
}

function softLabel(ctx, label) {
  label = label.toUpperCase();
  const width = textWidth(label);
  const line = Math.max(3, Math.floor((74 - width) / 2) - 3);
  ctx.fillStyle = '#74855e';
  ctx.fillRect(4, 43, line, 1);
  ctx.fillRect(80 - line, 43, line, 1);
  pixelText(ctx, label, 42, 41, 1, true);
}

function drawSnakeDisplay(ctx) {
  if (snake.phase === 'ready') {
    lcdStatus(ctx, 'Змейка');
    const curve = [[0, 3], [1, 3], [2, 3], [2, 2], [2, 1], [3, 1], [4, 1], [5, 1], [5, 2], [5, 3], [5, 4], [6, 4], [7, 4], [8, 4], [8, 3], [8, 2], [9, 2], [10, 2]];
    curve.forEach(([col, row], i) => {
      ctx.fillStyle = pixelInk;
      ctx.fillRect(8 + col * 4, 12 + row * 4, 4, 4);
      ctx.fillStyle = '#8fa378';
      ctx.fillRect(8 + col * 4 + (i % 2), 13 + row * 4, 1, 1);
    });
    bitmap(ctx, ['.####.', '######', '###.##', '######', '.###..'], 51, 19, 1, pixelInk);
    bitmap(ctx, fruit, 66, 21, 1, pixelInk);
    softLabel(ctx, 'Играть');
    return 'Змейка. Нажмите центральную кнопку, чтобы играть.';
  }
  lcdStatus(ctx, 'Счёт ' + scoreText(snake.score));
  ctx.fillStyle = '#697c54';
  ctx.fillRect(1, 9, 82, 1);
  ctx.fillRect(1, 46, 82, 1);
  ctx.fillRect(1, 10, 1, 36);
  ctx.fillRect(82, 10, 1, 36);
  if (snake.food) {
    const [x, y] = snake.food;
    bitmap(ctx, ['.##.', '####', '####', '.##.'], 2 + x * 4, 10 + y * 4, 1, pixelInk);
  }
  snake.body.forEach(([col, row], i) => {
    const x = 2 + col * 4;
    const y = 10 + row * 4;
    ctx.fillStyle = pixelInk;
    ctx.fillRect(x, y, i ? 3 : 4, i ? 3 : 4);
    if (i === 0) {
      ctx.fillStyle = pixelLight;
      ctx.fillRect(x + (snake.direction === 'right' ? 3 : 0), y + (snake.direction === 'down' ? 3 : 0), 1, 1);
    }
  });
  if (snake.phase !== 'running') {
    ctx.fillStyle = pixelInk;
    ctx.fillRect(9, 15, 66, 25);
    ctx.fillStyle = pixelLight;
    ctx.fillRect(10, 16, 64, 23);
    const title = { paused: 'Пауза', over: 'Конец', won: 'Победа' }[snake.phase];
    pixelText(ctx, title, 42, 19, 2, true);
    pixelText(ctx, snake.phase === 'paused' ? 'Продолжить' : 'Играть снова', 42, 32, 1, true);
    return 'Змейка. ' + title + '. Счёт ' + snake.score;
  }
  return 'Змейка. Игра идёт. Счёт ' + snake.score;
}

function wrapPixels(text, width) {
  const lines = [''];
  let used = 0;
  for (const char of text) {
    const cell = glyph(char)[0].length + 1;
    if (char === '\n' || used + cell - 1 > width) {
      lines.push('');
      used = 0;
    }
    if (char !== '\n') {
      lines[lines.length - 1] += char;
      used += cell;
    }
  }
  return lines;
}

function drawSmsDisplay(ctx) {
  const reading = sms.view === 'saved';
  const content = reading ? (sms.saved.find(item => item.id === sms.selected)?.text || '') : message.value;
  const layout = { RU: sms.upper ? 'АБВ' : 'абв', EN: sms.upper ? 'ABC' : 'abc', '123': '123' }[sms.alphabet];
  lcdStatus(ctx, reading ? 'АРХИВ SMS' : layout + ' ' + (160 - content.length), true);
  const lines = wrapPixels(content, 76);
  const prefix = wrapPixels(content.slice(0, message.selectionEnd), 76);
  const firstLine = reading ? 0 : Math.max(0, prefix.length - 4);
  lines.slice(firstLine, firstLine + 4).forEach((line, i) => pixelText(ctx, line, 3, 12 + i * 7));
  if (reading && !content) pixelText(ctx, 'Пусто', 42, 22, 1, true);
  if (!reading) {
    const last = prefix[prefix.length - 1];
    const caretX = Math.min(80, 3 + textWidth(last) + (last ? 1 : 0));
    const caretY = 12 + (prefix.length - 1 - firstLine) * 7;
    ctx.fillStyle = pixelInk;
    if (sms.tap) ctx.fillRect(Math.max(3, caretX - 4), caretY + 5, 3, 1);
    else ctx.fillRect(caretX, caretY, 1, 5);
  }
  softLabel(ctx, reading ? 'Новое' : 'Сохранить');
  return reading ? 'Сохранённое SMS. ' + content : 'Черновик SMS. ' + content;
}

function drawRingDisplay(ctx) {
  lcdStatus(ctx, 'Рингтон');
  pixelText(ctx, 'Nokia Tune', 42, 12, 1, true);
  spectrum(18, playhead()).forEach((value, i) => {
    const height = Math.max(1, Math.round(16 * value));
    ctx.fillStyle = pixelInk;
    ctx.fillRect(7 + i * 4, 36 - height, 3, height);
  });
  softLabel(ctx, ring.playing ? 'Пауза' : 'Играть');
  return 'Nokia Tune. ' + (ring.playing ? 'Воспроизведение' : 'Остановлено');
}

function drawMenuDisplay(ctx) {
  lcdStatus(ctx, 'Меню');
  ['Змейка', 'SMS', 'Рингтон'].forEach((label, i) => {
    const top = 10 + i * 9;
    if (i === menuIndex) {
      ctx.fillStyle = pixelInk;
      ctx.fillRect(3, top, 78, 8);
    }
    pixelText(ctx, label, 7, top + 2, 1, false, i === menuIndex ? pixelLight : pixelInk);
  });
  softLabel(ctx, 'Выбрать');
  return 'Меню телефона. ' + ['Змейка', 'SMS', 'Рингтон'][menuIndex];
}

function drawLcd() {
  const lcd = byId('lcd');
  const ctx = lcd.getContext('2d');
  ctx.fillStyle = gradient(ctx, [0, 0, 84, 48], [[0, '#b7c793'], [.52, pixelLight], [1, '#a2b581']]);
  ctx.fillRect(0, 0, 84, 48);
  const label = menuOpen ? drawMenuDisplay(ctx) : { snake: drawSnakeDisplay, sms: drawSmsDisplay, ring: drawRingDisplay }[mode](ctx);
  if (lcd.ariaLabel !== label) lcd.ariaLabel = label;
  if (zoomed) {
    const big = byId('big-lcd');
    big.getContext('2d').drawImage(lcd, 0, 0);
    if (big.ariaLabel !== label) big.ariaLabel = label;
  }
}

function makeKeycap(label, key, title) {
  const element = document.createElement(key ? 'button' : 'kbd');
  element.className = 'keycap';
  element.textContent = label;
  if (key) {
    element.type = 'button';
    element.dataset.command = key;
    element.ariaLabel = title || label;
    element.title = title || label;
  }
  return element;
}

const arrowCaps = [['←', 'left', 'Влево'], ['↑', 'up', 'Вверх'], ['↓', 'down', 'Вниз'], ['→', 'right', 'Вправо']];
function buildGuide() {
  const guide = byId('key-guide');
  const groups = {
    snake: [[arrowCaps, 'Движение'], [[['Пробел', 'soft', 'Старт или пауза']], 'Старт / пауза']],
    sms: [[[['2–9']], 'Набор'], [[['#', '#', 'Сменить алфавит']], 'Алфавит'], [[['C', 'c', 'Стереть символ']], 'Стереть']],
    ring: [[[[ 'Пробел', 'soft', 'Воспроизведение или пауза']], 'Пуск / пауза'], [[arrowCaps[1], arrowCaps[2]], 'Громкость']]
  };
  guide.replaceChildren();
  for (const [keys, legend] of groups[mode]) {
    const group = document.createElement('span');
    group.className = 'key-group';
    const row = document.createElement('span');
    row.className = 'key-row';
    keys.forEach(args => row.append(makeKeycap(...args)));
    group.append(row, document.createTextNode(legend));
    guide.append(group);
  }
}

function buildZoomKeys() {
  const keys = byId('zoom-keys');
  const choices = {
    snake: [...arrowCaps, [snake.phase === 'running' ? 'Пауза' : snake.phase === 'paused' ? 'Продолжить' : 'Играть', 'soft']],
    sms: [['Набрать', 'edit'], ['C', 'c', 'Стереть или назад'], [sms.view === 'compose' ? 'Сохранить' : 'Новое', 'soft']],
    ring: [['−', 'down', 'Тише'], ['+', 'up', 'Громче'], [ring.playing ? 'Пауза' : 'Играть', 'soft'], ['Стоп', 'stop']]
  };
  const current = menuOpen ? [arrowCaps[1], arrowCaps[2], ['Выбрать', 'soft']] : choices[mode];
  const focusKey = keys.contains(document.activeElement) ? document.activeElement.dataset.command : '';
  keys.replaceChildren(...current.map(args => makeKeycap(...args)));
  if (focusKey) Array.from(keys.children).find(key => key.dataset.command === focusKey)?.focus({ preventScroll: true });
}

function updateKeyLabels() {
  const keys = byId('phone-keys').children;
  phoneTargets.forEach((target, i) => {
    let label = target.label;
    if (mode === 'sms' && !menuOpen) {
      if (/^[1-9]$/.test(target.key) && sms.alphabet !== '123') {
        const letters = alphabets[sms.alphabet][Number(target.key)].slice(0, -1);
        label = target.key + ' · ' + (sms.upper ? letters.toUpperCase() : letters);
      } else {
        label = { '0': sms.alphabet === '123' ? '0' : 'Пробел', '#': 'Сменить алфавит', '*': 'Сменить регистр' }[target.key] || (/^[1-9]$/.test(target.key) ? target.key : label);
      }
    }
    keys[i].title = label;
    keys[i].ariaLabel = label;
  });
}

function selectMode(next) {
  if (!modes.includes(next)) return;
  if (next !== mode && mode === 'snake') pauseSnake();
  if (next !== mode && mode === 'ring' && ring.playing) pauseRing();
  endTap();
  menuOpen = false;
  mode = next;
  for (const name of modes) {
    const active = name === next;
    byId('tab-' + name).setAttribute('aria-selected', String(active));
    byId('tab-' + name).tabIndex = active ? 0 : -1;
    byId('panel-' + name).hidden = !active;
  }
  buildGuide();
  updateKeyLabels();
  if (zoomed) buildZoomKeys();
  drawLcd();
  if (mode === 'ring') paintVisualizer();
  const snakeStatus = { ready: 'Готов к работе', running: 'Змейка · Игра идёт', paused: 'Змейка · Пауза', over: 'Игра окончена', won: 'Поле заполнено' };
  const currentStatus = { snake: snakeStatus[snake.phase], sms: sms.view === 'saved' ? 'SMS · Сохранённые сообщения' : 'SMS · Редактор открыт', ring: ring.playing ? 'Воспроизведение · Nokia Tune' : 'Рингтон готов' };
  statusMessage(currentStatus[mode]);
}

function showMenu() {
  pauseSnake();
  if (ring.playing) pauseRing();
  endTap();
  menuIndex = modes.indexOf(mode);
  menuOpen = true;
  updateKeyLabels();
  drawLcd();
  if (zoomed) buildZoomKeys();
  statusMessage('Меню телефона');
}

function menuCommand(key) {
  if (['up', '2', 'left', '4'].includes(key)) menuIndex = (menuIndex + 2) % 3;
  if (['down', '8', 'right', '6'].includes(key)) menuIndex = (menuIndex + 1) % 3;
  if (key === 'soft' || key === '5') selectMode(modes[menuIndex]);
  if (key === 'c') selectMode(mode);
  drawLcd();
}

function smsCommand(key) {
  if (/^[0-9]$/.test(key)) {
    tapDigit(key);
    return;
  }
  endTap();
  if (key === 'soft') {
    if (sms.view === 'saved') setSmsView('compose');
    else if (message.value.trim()) saveMessage();
    else message.focus();
  } else if (key === 'c') {
    if (sms.view === 'saved') setSmsView('compose');
    else if (message.value) deleteLetter();
    else showMenu();
  } else if (key === '#') {
    const layouts = ['RU', 'EN', '123'];
    sms.alphabet = layouts[(layouts.indexOf(sms.alphabet) + 1) % layouts.length];
    updateKeyLabels();
    statusMessage('Набор SMS · ' + { RU: 'Кириллица', EN: 'Латиница', '123': 'Цифры' }[sms.alphabet]);
  } else if (key === '*') {
    sms.upper = !sms.upper;
    updateKeyLabels();
    statusMessage(sms.upper ? 'SMS · Заглавные буквы' : 'SMS · Строчные буквы');
  } else if (key === 'edit') {
    setSmsView('compose');
    message.focus();
  } else if (key in directions) {
    const step = key === 'left' || key === 'up' ? -1 : 1;
    if (sms.view === 'saved' && sms.saved.length) {
      const current = sms.saved.findIndex(entry => entry.id === sms.selected);
      sms.selected = sms.saved[(current + step + sms.saved.length) % sms.saved.length].id;
      renderSavedMessages();
    } else {
      const cursor = message.selectionEnd;
      const neighbor = step < 0 ? Array.from(message.value.slice(0, cursor)).pop() : Array.from(message.value.slice(cursor))[0];
      const position = cursor + step * (neighbor?.length || 0);
      message.setSelectionRange(position, position);
    }
  }
  drawLcd();
}

function command(key) {
  if (menuOpen) {
    menuCommand(key);
    return;
  }
  if (mode === 'sms') {
    smsCommand(key);
    return;
  }
  const direction = { '2': 'up', '4': 'left', '6': 'right', '8': 'down' }[key] || key;
  if (mode === 'snake') {
    if (direction in directions) turnSnake(direction);
    else if (key === 'soft' || key === '5') toggleSnake();
    else if (key === 'c') {
      if (snake.phase === 'running') pauseSnake();
      else showMenu();
    }
  } else if (key === 'soft' || key === '5') {
    toggleRing();
  } else if (key === 'stop' || (key === 'c' && (ring.playing || ring.offset > 0))) {
    pauseRing(true);
  } else if (key === 'c') {
    showMenu();
  } else if (direction in directions) {
    setVolume(sound.volume + (['up', 'right'].includes(direction) ? 10 : -10));
  }
}

function flashKey(key) {
  const physical = { left: '4', right: '6' }[key] || key;
  const button = byId('phone-keys').querySelector('[data-key="' + physical + '"]');
  if (!button) return;
  button.classList.add('pressed');
  setTimeout(() => button.classList.remove('pressed'), 120);
}

function setZoom(value) {
  zoomed = value;
  byId('device-position').hidden = value;
  byId('enlarged').hidden = !value;
  byId('zoom').setAttribute('aria-pressed', String(value));
  byId('zoom').ariaLabel = value ? 'Показать телефон' : 'Увеличить экран';
  byId('zoom').title = byId('zoom').ariaLabel;
  byId('zoom').firstElementChild.dataset.icon = value ? 'shrink' : 'expand';
  byId('view-label').textContent = value ? 'Экран · 84 × 48' : 'Вид спереди';
  if (value) buildZoomKeys();
  drawLcd();
}

function bindControls() {
  document.querySelectorAll('.app-tab').forEach(tab => {
    tab.addEventListener('click', () => selectMode(tab.dataset.mode));
  });
  byId('phone-keys').addEventListener('click', event => {
    const key = event.target.closest('[data-key]')?.dataset.key;
    if (key) { flashKey(key); command(key); }
  });
  for (const id of ['key-guide', 'zoom-keys']) {
    byId(id).addEventListener('click', event => {
      const key = event.target.closest('[data-command]')?.dataset.command;
      if (key) { flashKey(key); command(key); }
    });
  }
  byId('zoom').addEventListener('click', () => setZoom(!zoomed));
  byId('snake-action').addEventListener('click', toggleSnake);
  byId('snake-restart').addEventListener('click', () => resetSnake(true));
  byId('compose-view').addEventListener('click', () => setSmsView('compose'));
  byId('saved-view').addEventListener('click', () => setSmsView('saved'));
  byId('save-sms').addEventListener('click', saveMessage);
  message.addEventListener('input', () => {
    endTap();
    menuOpen = false;
    updateDraft();
    statusMessage('SMS · Черновик сохранён');
  });
  message.addEventListener('pointerdown', endTap);
  message.addEventListener('keydown', endTap);
  message.addEventListener('select', () => { if (mode === 'sms') drawLcd(); });
  message.addEventListener('keyup', () => { if (mode === 'sms') drawLcd(); });
  byId('ring-action').addEventListener('click', toggleRing);
  byId('repeat').addEventListener('click', () => {
    ring.repeat = !ring.repeat;
    updateRingButton();
    statusMessage(ring.repeat ? 'Повтор мелодии включён' : 'Повтор мелодии выключен');
  });
  byId('volume').addEventListener('input', e => setVolume(Number(e.target.value)));
  byId('sound-switch').addEventListener('click', () => {
    sound.enabled = !sound.enabled;
    writeLocal('sound', sound.enabled);
    refreshSound();
    if (sound.enabled && !ring.playing) beep(800, .04);
    statusMessage(sound.enabled ? 'Звук включён' : 'Звук выключен');
  });

  const help = byId('help');
  byId('show-help').addEventListener('click', () => {
    pauseSnake();
    if (ring.playing) pauseRing();
    help.showModal();
  });
  byId('close-help').addEventListener('click', () => help.close());
  help.addEventListener('click', event => {
    if (event.target !== help) return;
    const rect = help.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) help.close();
  });

  document.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing || help.open) return;
    const target = event.target instanceof Element ? event.target : document.body;
    if (target.closest('textarea, input, [contenteditable="true"]')) return;
    const tab = target.closest('[role="tab"]');
    if (tab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? 2 : (modes.indexOf(mode) + (event.key === 'ArrowLeft' ? 2 : 1)) % 3;
      selectMode(modes[next]);
      byId('tab-' + mode).focus();
      return;
    }
    const gameKeys = mode !== 'sms' && target.closest('#phone-keys, #key-guide, #zoom-keys');
    const shortcutSpace = event.key === ' ' && (tab || gameKeys);
    if (target.closest('button') && [' ', 'Enter'].includes(event.key) && !shortcutSpace) return;
    const mapping = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'soft', ' ': 'soft', Backspace: 'c', Escape: 'c' };
    const key = mapping[event.key] || (/^[\d*#]$/.test(event.key) ? event.key : '');
    if (event.key === 'Escape' && zoomed && !menuOpen) {
      event.preventDefault();
      setZoom(false);
    } else if (key) {
      event.preventDefault();
      if (event.repeat && key !== 'c' && !(key in directions)) return;
      if (tab && mode === 'snake') byId('device-stage').focus({ preventScroll: true });
      if (mode === 'sms' && event.key === ' ' && !menuOpen) {
        endTap();
        if (sms.view !== 'compose') setSmsView('compose');
        insertText(' ');
      } else {
        flashKey(key);
        command(key);
      }
    } else if (mode === 'sms' && sms.view === 'compose' && !menuOpen && event.key.length === 1) {
      event.preventDefault();
      endTap();
      insertText(event.key);
    }
  });
  const pauseSession = () => {
    pauseSnake();
    if (ring.playing) pauseRing();
    endTap();
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseSession(); });
  window.addEventListener('pagehide', pauseSession);
}

installIcons();
drawPhone();
document.querySelectorAll('[data-art]').forEach(drawBanner);
refreshSound();
resetSnake(false);
updateDraft(false);
renderSavedMessages();
paintVisualizer();
selectMode('snake');
bindControls();
