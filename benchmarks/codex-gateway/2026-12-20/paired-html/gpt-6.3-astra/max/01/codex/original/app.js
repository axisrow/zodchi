'use strict';

const $ = selector => document.querySelector(selector);
const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
const motion = matchMedia('(prefers-reduced-motion: reduce)');

// The landscape is painted in whole pixels, back to front, at a fixed horizon.
function paintValley(w, h, foot) {
  const field = new Uint32Array(w * h);
  let seed = 3310;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const int = n => Math.floor(random() * n);
  const table = Float32Array.from({ length: 65536 }, () => random() - .5);
  function noise(x, y = 0) {
    const u = Math.floor(x), v = Math.floor(y);
    const a = x - u, b = y - v, i = (u + v * 251) & 65535;
    return (table[i] * (1 - a) + table[(i + 1) & 65535] * a) * (1 - b) +
      (table[(i + 251) & 65535] * (1 - a) + table[(i + 252) & 65535] * a) * b;
  }
  function mix(a, b, t) {
    t = clamp(t, 0, 1);
    const r = (a >> 16) * (1 - t) + (b >> 16) * t;
    const g = ((a >> 8) & 255) * (1 - t) + ((b >> 8) & 255) * t;
    return (r << 16) | (g << 8) | ((a & 255) * (1 - t) + (b & 255) * t);
  }
  function dot(x, y, color) {
    if (x >= 0 && x < w && y >= 0 && y < h) field[(y | 0) * w + (x | 0)] = color;
  }
  function line(x, y, len, color) {
    const start = Math.max(0, Math.floor(x)), end = Math.min(w, Math.floor(x + len));
    if (end > start && y >= 0 && y < h) field.fill(color, (y | 0) * w + start, (y | 0) * w + end);
  }
  function patch(x, y, rx, ry, color) {
    for (let k = -ry; k <= ry; k++) {
      const len = Math.round(rx * Math.sqrt(1 - (k / (ry + .25)) ** 2));
      line(x - len, y + k, len * 2 + 1, color);
    }
  }
  function silhouette(points, x) {
    const u = x / w;
    let i = 2;
    while (i < points.length - 2 && u > points[i]) i += 2;
    const t = (u - points[i - 2]) / (points[i] - points[i - 2]);
    return points[i - 1] + t * (points[i + 1] - points[i - 1]);
  }

  const horizon = 176;
  for (let y = 0; y <= horizon; y++) {
    const sky = y < 72 ? mix(0x2674e6, 0x57b8ff, y / 72) : mix(0x57b8ff, 0xd7faff, (y - 72) / 83);
    line(0, y, w, sky);
  }

  // Stacked cloud lobes share one light source. Noise breaks up the sunlit edges.
  function cloud(origin, base, size, dir, lobes, colors) {
    const sx = Math.min(1.5, w / 450) * size;
    const sy = size * clamp(w / 330, .7, 1);
    const last = Math.ceil(195 * sx);
    for (let u = -Math.ceil(36 * sx); u < last; u++) {
      const x = origin + dir * u;
      if (x < 0 || x >= w) continue;
      for (let j = -Math.ceil(75 * sy); j <= 12 * sy; j++) {
        const y = base + j;
        const bend = 5 * noise(x * .08, y * .08) + 2.5 * noise(x * .22, y * .25) + noise(x * .6, y * .6);
        const px = u / sx, py = j / sy + bend;
        if (py > 3 + noise(x * .065, y * .5) * 5 + noise(x * .02, 2) * 6) continue;
        let inside = false, light = -100;
        for (const [cx, cy, rx, ry] of lobes) {
          const a = (px - cx) / rx, b = (py - cy) / ry;
          if (a * a + b * b < 1 + .11 * bend / Math.max(1, rx / 12)) {
            inside = true;
            const value = -b * ry * .45 - .42 * (py + 15) - a * dir * 4 + (1 - a * a) * 5;
            light = Math.max(value, light);
          }
        }
        if (!inside) continue;
        light += noise((x + 71) / 12, y / 10) * 8 + noise(x / 4, y / 4) * 3;
        const shade = light > 14 ? 0 : light > 9 ? 1 : light > 4 ? 2 : light > -1 ? 3 : light > -5 ? 4 : 5;
        dot(x, y, colors[shade]);
      }
    }
    for (let i = 0; i < 21 * size; i++) {
      const p = int(150 * sx);
      const x = origin + dir * p;
      const y = base + int(14 * sy) - 5;
      line(x - 5, y, (6 + int(22)) * sx, colors[2 + int(4)]);
    }
  }

  const cumulus = [[0,-24,39,29],[17,-27,24,33],[37,-29,21,24],[63,-25,19,17],
    [53,-8,40,26],[87,-9,24,18],[107,-5,18,14],[127,-3,13,9],[145,0,20,5],
    [82,-23,10,9],[100,-15,8,7],[14,-6,39,18],[69,-3,33,12],[162,1,18,3]];
  const sunCloud = [0xfffef3,0xf5ffff,0xdaf6ff,0xb7e6ff,0xa0d4ff,0x83c5fc];
  const highCloud = [0xfffffb,0xfdffff,0xe6fbff,0xc0eaff,0x9bd6ff,0x8bcfff];
  if (w > 370) {
    cloud(Math.round(w * .225), 54, .29, 1, cumulus, highCloud);
    cloud(Math.round(w * .746), 42, .24, -1, cumulus, highCloud);
  }
  cloud(0, 101, 1, 1, cumulus, sunCloud);
  cloud(w - 1, 101, 1.03, -1, [[-7,-39,31,25],[28,-27,26,30],[48,-14,19,25],[70,-9,18,15],[91,-5,21,14],[111,-3,12,8],[133,0,30,4],[-5,-5,48,31],[15,-45,15,21],[59,-21,10,12]], highCloud);
  cloud(0, 131, .89, 1, cumulus, highCloud);
  cloud(w - 1, 125, .98, -1, cumulus, sunCloud);
  cloud(Math.round(w * .27), 136, .55, 1, cumulus, highCloud);
  cloud(Math.round(w * .76), 139, .53, -1, cumulus, highCloud);

  function birds(x, y, n) {
    for (let i = 0; i < n; i++) {
      const xx = Math.round(w * x) + i * 11;
      const yy = y + [0,-5,1,-1][i], r = i ? 2 : 3;
      for (let k = -r; k <= r; k++) {
        dot(xx + k, yy - Math.round(Math.abs(k) * .59), 0x284f82);
        if (Math.abs(k) < 2) dot(xx + k, yy, 0x284f82);
      }
    }
  }
  if (w > 300) {
    birds(.24, 78, 3);
    birds(.735, 65, 2);
  }

  // Distant peaks, with snow on ridges and blue rock in the gullies.
  const ranges = [
    [0,122,.08,106,.13,122,.21,98,.24,109,.26,105,.38,134,.55,117,.61,133,.72,104,.77,118,.89,97,1,119],
    [0,106,.05,129,.1,121,.15,134,.19,119,.215,111,.233,119,.247,117,.28,131,.32,116,.36,129,.48,145,.6,134,.68,122,.71,129,.8,100,.87,129,.9,124,1,113]
  ];
  ranges.forEach((range, layer) => {
    const ridge = x => Math.floor(silhouette(range, x) + 7 * noise(x / 13, 61 + layer) +
      3 * noise(x / 5, layer + 84) + 1.8 * noise(x / 2, 92 + layer));
    for (let x = 0; x < w; x++) {
      const top = ridge(x);
      for (let y = top; y < horizon; y++) {
        const a = (y - top) * .47;
        const slope = ridge(Math.min(w - 1, x + 3 + a * .35)) - ridge(Math.max(0, x - 3 - a * .35));
        const cut = noise((x + y * .7) / 8, y / 25) * 10 + noise((x + y * .75) / 3, y / 8) * 5;
        const sun = slope + cut < 1;
        const snow = y < 119 + cut * 1.65 + 6 * noise(x * .06, y * .18) - layer * 3;
        let rock;
        if (snow) rock = sun ? 0xedfaff : 0xb1defe;
        else if (sun) rock = cut < -2 ? 0x83c9fa : 0x69b6ec;
        else rock = cut > 1 ? 0x508ed4 : 0x599ddd;
        dot(x, y, mix(rock, 0xb9edff, (layer ? 0 : .29) + (y - 114) * .0105));
      }
    }
  });
  const forest = [
    [[0,127,.15,145,.21,142,.33,153,.48,137,.64,158,.74,144,.89,136,1,111],0x367cca,0x6bbcec,4],
    [[0,120,.08,134,.24,156,.31,151,.48,168,.62,163,.74,156,.88,131,1,128],0x2764ab,0x439cce,6],
    [[0,137,.08,142,.18,157,.22,161,.30,167,.46,181,.60,177,.71,163,.78,164,.94,142,1,134],0x1b628e,0x2d99b3,8],
    [[0,143,.05,148,.105,162,.198,171,.27,174,.32,178,.53,188,.67,176,.85,163,.94,153,1,146],0x105672,0x168492,10]
  ];
  forest.forEach(([shape, dark, light, height], index) => {
    for (let x = 0; x < w; x++) {
      const y = Math.floor(silhouette(shape, x) + noise(x / 18, index + 29) * 6 + noise(x / 6, index + 52) * 2);
      if (y >= horizon) continue;
      const tint = random() * .12;
      for (let j = y; j < horizon; j++) {
        const shade = .28 * noise(x / 8, j / 5) + .25 * noise(x / 2, j / 3);
        dot(x, j, mix(dark, light, .07 + tint + (j - y) / 23 + shade));
      }
      const top = int(height);
      for (let k = 0; k < top; k++) {
        const a = (top - k) >> 2;
        line(x - a, y - k, 1 + 2 * a, mix(dark, light, tint + random() * .12));
      }
      if (index >= 2) dot(x, horizon - 1, index === 3 ? 0x66c792 : 0x6bc3c6);
    }
  });

  // Mirror the treeline in the lake and scatter broken horizontal highlights.
  for (let y = horizon; y < h; y++) {
    const z = y - horizon;
    const water = z < 22 ? mix(0x55c6f4, 0x289ce9, z / 22) : mix(0x289ce9, 0x32d4db, (z - 22) / 34);
    for (let x = 0; x < w; x++) {
      const swell = noise(x / 14, y * 1.2) + noise(x / 4, y * .75) * .42;
      const xx = clamp(x + Math.round(6 * swell), 0, w - 1);
      const yy = clamp(horizon - 1 - Math.floor(z * .86 + 6 * swell), 0, horizon - 1);
      const reflection = field[yy * w + xx];
      const color = mix(water, reflection, .74 - z * .024 + swell * .3);
      dot(x, y, mix(color, swell > 0 ? 0x99f4ff : 0x155bbd, Math.abs(swell) * .52));
    }
    for (let k = 0; k < w / 22; k++) {
      const x = int(w);
      line(x, y, 1 + int(3 + z / 7), mix(water, int(3) ? 0xc3faff : 0x1265b8, random()));
    }
  }
  for (let i = 0; i < w / 2; i++) {
    const x = int(w), y = horizon + int(56);
    line(x, y, 1 + int(5), int(2) ? 0xcafcff : 0x71e5fc);
  }

  function pine(x, y, size, palette, lit) {
    const [black, shade, mid, light, tip] = palette;
    const width = Math.max(1, Math.floor(size / 27));
    for (let j = 0; j < size; j++) {
      line(x - (width >> 1), y - j, width, black);
    }
    const top = y - size;
    for (let k = 2; k < size * .89; k++) {
      if (k > 5 && random() < .18) continue;
      for (const dir of [-1, 1]) {
        const len = Math.floor((k * .22 + 1) * (.52 + random() * .67));
        const sun = dir === lit;
        const accent = random();
        const bough = sun ? (accent < .3 ? mid : shade) : black;
        for (let j = 0; j < len; j++) {
          const a = x + j * dir;
          const b = top + k + Math.floor(j * (.59 - .35 * k / size)) - int(2);
          const needles = Math.ceil((len - j) * .29);
          for (let h = 0; h <= needles; h++) {
            dot(a, b + h, h === needles ? black : bough);
          }
          if (j > len * .35 || len < 3) {
            dot(a, b, sun ? (accent > .65 ? light : mid) : (accent > .65 ? mid : shade));
            if (int(3) === 0) {
              dot(a, b - 1, sun && accent > .58 ? tip : mid);
              dot(a, b - 2, sun && accent > .73 ? tip : shade);
            }
          }
        }
      }
    }
  }
  const distant = [0x104f67, 0x12677a, 0x178479, 0x38a269, 0x65b960];
  const darkPine = [0x0b2947, 0x0b4152, 0x106052, 0x208054, 0x5ca640];
  const pineGreen = [0x0d334a, 0x0e5053, 0x137056, 0x27904b, 0x71b440];
  for (const dir of [1,-1]) {
    const width = Math.floor(w * (dir === 1 ? .17 : .31));
    const coast = dir === 1 ? 188 : 185;
    for (let i = width; i > 0; i--) {
      const x = dir === 1 ? i : w - i;
      const level = Math.floor(coast - 4 * (i / width) + noise(i / 16, 5) * 2);
      const edge = Math.floor(level - (width - i) * .13 - 3 * noise(i / 8, 41));
      line(x, level + 1 + int(5), int(9), 0x1c93b5);
      for (let y = edge; y <= level; y++) {
        dot(x, y, y === level ? 0x16465b : y < edge + 2 ? 0x86c950 : 0x379456);
      }
      if (i % 3 === 0) line(x, level + 1, int(6), 0x91e5df);
      if (i % 4 === 1 && (dir === 1 || i < width * .50 || i > width * .86)) {
        pine(x, edge + 1, 4 + int(15 * (1 - i / width) + 5), distant, dir);
      }
    }
  }

  // A lakeside cabin and a tiny boat supply a sense of scale.
  if (w > 335) {
    const x = Math.floor(w * .799), y = 176;
    function brick(dx, dy, len, color) { line(x + dx, y + dy, len, color) }
    for (let i = 0; i < 7; i++) {
      brick(-9, -i, 19, 0x633f44);
      brick(0, -i, 9, i % 2 ? 0xffc36f : 0xffdb94);
      brick(-8, -i, 7, i % 2 ? 0xbc6844 : 0xcf7853);
    }
    for (let i = 0; i <= 6; i++) {
      brick(-11 + i, -6 - i, 23 - 2 * i, 0x6b3b40);
      brick(-11 + i, -7 - i, 11, i < 2 ? 0xb13934 : 0xf3552d);
      brick(1 + i * .65, -6 - i, 8 - i, 0xf6a458);
    }
    brick(-5, -13, 11, 0xff9a47);
    for (let i = 0; i < 3; i++) {
      brick(-6, -12 - i, 2, 0x794345);
      brick(5, -4 + i, 2, 0x344452);
      brick(-7, -4 + i, 2, 0x493844);
    }
    for (let i = 1; i < 5; i++) brick(1, -i, 2, 0x633a32);
    pine(x - 15, y + 1, 21, distant, 1);
    pine(x + 14, y + 2, 26, distant, -1);
    const a = Math.floor(w * .208), b = horizon + 24;
    for (let j = 0; j < 5; j++) line(a - 5 + int(6), b + 1 + j, 1 + int(8), j % 2 ? 0xc0eaff : 0x288acc);
    for (let j = 0; j < 18; j++) {
      dot(a, b - j, 0x334771);
      if (j < 3) continue;
      line(a - 1 - Math.floor((17 - j) / 2), b - j, Math.floor((17 - j) / 2), 0xfffbe1);
      line(a + 1, b - j, Math.floor((15 - j) * .46), 0xffffff);
    }
    line(a, b - 17, 4, 0xf94b32);
    line(a, b - 16, 2, 0xff852d);
    line(a - 8, b - 1, 17, 0x713639);
    line(a - 6, b, 13, 0x293d61);
    line(a + 7, b, 4, 0xffffff);
    line(a - 12, b, 4, 0xc5f4ff);
  }

  const sizeScale = clamp(w / 430, .62, 1.24);
  for (const dir of [-1, 1]) {
    const base = dir === 1 ? 0 : w - 1;
    const bank = Math.round(w * (dir === 1 ? .13 : .105));
    for (let k = 0; k < bank; k++) {
      const t = k / bank;
      const x = base + k * dir;
      const y = Math.floor(207 - 4 * t);
      const top = Math.floor(y - 20 * (1 - t) + noise(x * .1, 2) * 4);
      for (let j = top; j <= y; j++) dot(x, j, j < top + 5 ? 0x7abe37 : 0x175744);
      line(x, y + 1 + int(3), int(6), 0x166885);
      if (k % 5 === 0) pine(x, top + 2, Math.floor((12 + int(26)) * (1 - t * .8)), pineGreen, dir);
    }
    const pines = dir === 1 ?
      [[.014,203,104],[.089,213,64],[.127,219,38],[.025,220,75],[.061,220,99],[.151,226,32]] :
      [[.082,209,59],[.115,219,49],[.01,214,105],[.053,219,112],[.094,226,64],[.144,227,35]];
    for (const [pos, y, height] of pines) {
      pine(Math.round(base + w * pos * dir), y, Math.ceil(height * sizeScale), height > 80 ? darkPine : pineGreen, dir);
    }
  }

  // Tufts, shadows, and rock faces in the near meadow.
  const bank = x => Math.floor(clamp(foot - 25, 225, 238) - dirSlope(x) +
    3 * noise(x / 32, 90) + noise(x / 7, 80) * 2);
  function dirSlope(x) {
    const t = Math.abs(x / w * 2 - 1);
    return 32 * t ** 3 + 3 * Math.sin(x / w * 15);
  }
  const grass = [0x104436,0x106043,0x138249,0x2d9c3e,0x53b431,0x7bc632,0x9fd136,0xbde341,0xdaf35b];
  function blade(x, y, len, lean, color) {
    for (let k = 0; k < len; k++) dot(x + Math.round(lean * (k / len) ** 2), y - k, color);
  }
  for (let x = 0; x < w; x++) {
    const top = bank(x);
    for (let y = top; y < h; y++) {
      const d = y - top;
      const clumps = 2.8 * noise(x / 24, y / 9) + 1.7 * noise(x / 7, y / 3) + .75 * random();
      const depth = 1 - Math.abs(x / w * 2 - 1);
      const light = 5.2 + 1.2 * depth - .064 * d + clumps + .8 * Math.cos(x * .12 + y * .21);
      const shade = Math.floor(clamp(light, 0, 7));
      dot(x, y, grass[shade]);
      if (random() < .23 || y === top) {
        const color = grass[clamp(shade + (int(4) ? 1 : -2), 0, 8)];
        const len = 1 + int(2 + d * .05);
        blade(x, y, len, int(6) - 3, color);
        if (len >= 3) blade(x - 1, y, len - 1, -2, color);
      }
    }
  }
  function bush(x, y, r) {
    const leaves = [0x0b4340,0x126647,0x178443,0x3aa636,0x73c633,0xb4e340];
    for (let i = 0; i < r * 2; i++) {
      const a = int(2 * r) - r, b = -Math.floor(Math.sqrt(r * r - a * a) * .52) + int(r * .55);
      const radius = 2 + int(r * .28);
      patch(x + a, y + b, radius, radius, leaves[int(2)]);
      for (let j = 0; j < radius * 2; j++) {
        const dx = int(2 * radius) - radius;
        const dy = -Math.round(Math.sqrt(radius * radius - dx * dx)) + int(3);
        const tone = clamp(int(3) + 1 - Math.round((b + dy) / r * 3), 0, 5);
        line(x + a + dx, y + b + dy, 1 + int(3), leaves[tone]);
      }
    }
  }
  function rock(x, y, r) {
    patch(x, y, r + 4, Math.ceil(r * .36), 0x18523e);
    for (let i = -r; i <= r; i++) {
      const height = Math.round(Math.min((r - Math.abs(i)) * 1.35 + 2, r * .93 + i * .12) + noise(i / 4, y) * 3);
      for (let j = 0; j < height; j++) {
        const lit = i - .35 * j > r * .13;
        const top = j > height * .78 + i * .15 + noise(i / 3, j / 3) * 2;
        const color = top ? (lit ? 0xd5d4ac : 0x98b1a1) : lit ? 0x70858d : j < height * .35 ? 0x293f57 : 0x42536a;
        dot(x + i, y - j, color);
      }
    }
  }
  for (const side of [1,-1]) {
    const edge = side === 1 ? 0 : w - 1;
    for (let i = 0; i < 10; i++) {
      const x = edge + side * int(w * .148);
      bush(x, bank(x) + 4 + int(6), 6 + int(11));
    }
    const r = Math.round(sizeScale * 14);
    const x = edge + side * Math.round(w * (side === 1 ? .086 : .105));
    const y = bank(x) + (side === 1 ? 19 : 23);
    rock(x, y, r);
    rock(x + side * r, y + 1, Math.ceil(r * .56));
    rock(x - side * (r + 3), y + 5, Math.round(r * .48));
    bush(edge + side * int(8), y + 2, 19);
    bush(edge + side * int(9), y + 24, 21);
  }
  const petals = [[0xfffef0,0xffb120,0xd1deec],[0xffea48,0xe98219,0xffbf22],
    [0xff739b,0xffed81,0xd83761],[0xff9842,0xffec74,0xf14c23]];
  function flower(x, y, size, kind) {
    const [edge, heart, shade] = petals[kind];
    const lean = int(5) - 2;
    const length = size * 2 + 2 + int(4);
    blade(x, y, length, lean, 0x1b7533);
    blade(x + 1, y, Math.floor(length * .6), 4, 0x97d633);
    blade(x - 1, y, Math.floor(length * .6), -4, 0x29913d);
    y -= length; x += lean;
    if (size === 1) {
      line(x, y, 2, edge);
      dot(x, y + 1, heart);
    } else {
      const r = size - 1;
      for (let i = -r; i <= r; i++) {
        line(x + i, y + 1, 1, shade);
        line(x + i, y, 1, edge);
        dot(x, y + i, i === r ? shade : edge);
        if (size > 2) {
          line(x + i, y - 1, 1, edge);
          line(x - 1, y + i, 3, i === r ? shade : edge);
        }
      }
      line(x, y, size === 3 ? 2 : 1, heart);
    }
  }
  for (let i = 0; i < w * .28; i++) {
    const x = int(w);
    const y = bank(x) + 4 + int(23);
    flower(x, y, 1, int(2));
  }
  for (let i = 0; i < w * .055; i++) {
    const x = int(w * .36);
    const a = i % 2 ? x : w - x;
    const y = bank(a) + 20 + int(59);
    const color = int(4);
    for (let j = 0; j < 5; j++) flower(a + int(22) - 11, y + int(15), 1 + int(y > 243 ? 3 : 2), color);
  }
  for (const side of [1, -1]) {
    for (let i = 0; i < w * .05; i++) {
      const x = (side === 1 ? 0 : w) + side * int(w * .22);
      const y = h - int(21);
      for (let k = 0; k < 17; k++) {
        const length = 4 + int(15);
        const lean = int(20) - 10;
        const color = grass[int(5)];
        for (let j = -1; j <= 1; j++) blade(x + j, y, length - Math.abs(j) * 3, lean, color);
      }
      if (i % 3 === 1) flower(x, y - 4, 3, int(3));
    }
  }
  const rgba = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < field.length; i++) {
    rgba[i * 4] = field[i] >> 16;
    rgba[i * 4 + 1] = (field[i] >> 8) & 255;
    rgba[i * 4 + 2] = field[i] & 255;
    rgba[i * 4 + 3] = 255;
  }
  return rgba;
}

const landscape = $('#landscape');
const scenery = landscape.getContext('2d', {alpha: false});
let scene, shimmer = [];
function resizeScene() {
  const box = landscape.getBoundingClientRect();
  const h = 300, w = clamp(Math.round(box.width * h / box.height), 100, 1200);
  const foot = Math.round(($('#phone').getBoundingClientRect().bottom - box.top) * h / box.height);
  if (scene && landscape.width === w && scene.foot === foot) return;
  landscape.width = w;
  landscape.height = h;
  scene = { data: new ImageData(paintValley(w, h, foot), w, h), foot };
  scenery.putImageData(scene.data, 0, 0);
  shimmer = Array.from({length: 21}, (_, i) => ({
    x: Math.floor(w * (.16 + (i * .1277) % .68)), y: 190 + ((i * 13) % 29)
  }));
}
function ripple(t) {
  if (!scene || motion.matches) return;
  scenery.putImageData(scene.data, 0, 0, 0, 186, landscape.width, 36);
  scenery.fillStyle = '#fff';
  shimmer.forEach(({x, y}, i) => {
    const phase = Math.sin(i * 11 + t / 540);
    if (phase > .64) scenery.fillRect(x - 1, y, 3, 1);
    if (phase > .91) scenery.fillRect(x, y - 1, 1, 3);
    if (phase > .99) scenery.fillRect(x - 2, y, 5, 1);
  });
}
resizeScene();
new ResizeObserver(resizeScene).observe($('#app'));

// Hand-drawn pixel lettering and pictograms for the controls around the phone.
const titleLetters = {
  N:['##...##','###..##','####.##','##.####','##..###','##...##','##...##'],
  O:['.#####.','##...##','##...##','##...##','##...##','##...##','.#####.'],
  K:['##...##','##..##.','##.##..','####...','##.##..','##..##.','##...##'],
  I:['######','..##..','..##..','..##..','..##..','..##..','######'],
  A:['..###..','.##.##.','##...##','##...##','#######','##...##','##...##'],
  ' ':['...'],
  3:['######.','.....##','.....##','..####.','.....##','.....##','######.'],
  1:['..##..','.###..','####..','..##..','..##..','..##..','######'],
  0:['.#####.','##...##','##..###','##.#.##','###..##','##...##','.#####.']
};
const labels = {
  З:['.#####.','##...##','.....##','....##.','..###..','....##.','.....##','##...##','.#####.'],
  м:['.......','.......','.......','##...##','###.###','#######','##.#.##','##...##','##...##'],
  е:['......','......','......','.####.','##..##','######','##....','##..##','.####.'],
  й:['.#..#.','..##..','......','##..##','##..##','##.###','######','###.##','##..##'],
  к:['......','......','......','##..##','##.##.','####..','##.##.','##..##','##..##'],
  а:['......','......','......','.####.','....##','.#####','##..##','##..##','.#####'],
  S:['.#####.','##...##','##.....','###....','.#####.','....###','.....##','##...##','.#####.'],
  M:['##....##','###..###','########','##.##.##','##.##.##','##....##','##....##','##....##','##....##'],
  Р:['######.','##...##','##...##','##...##','######.','##.....','##.....','##.....','##.....'],
  и:['......','......','......','##..##','##..##','##.###','######','###.##','##..##'],
  н:['......','......','......','##..##','##..##','######','##..##','##..##','##..##'],
  г:['.....','.....','.....','#####','##...','##...','##...','##...','##...'],
  т:['......','......','......','######','..##..','..##..','..##..','..##..','..##..'],
  о:['......','......','......','.####.','##..##','##..##','##..##','##..##','.####.']
};
const icons = {
  sound:['......##....#...','.....###.....#..','....####..#...#.','...#####...#..#.','########...##..#','########....#..#','########....#..#','########....#..#','########....#..#','########...##..#','...#####...#..#.','....####..#...#.','.....###.....#..','......##....#...'],
  mute:['......##........','.....###........','....####........','...#####..#....#','########..##..##','########...####.','########....##..','########....##..','########...####.','########..##..##','...#####..#....#','....####........','.....###........','......##........'],
  help:['..#####..','.#######.','###...###','##....###','.....###.','....###..','...###...','...##....','...##....','.........','...##....','...##....'],
  close:['##....##','###..###','.######.','..####..','..####..','.######.','###..###','##....##'],
  snake:['.....######.....','....#llllll#....','...#lhhhhlll#...','...#lhll##ll#...','...#llll##ll##..','...#glgglllll#..','...#gggyyyyyy#rr','....#gg#####...r','....#glly#......','..###gllly###...','.#lhllgggggll#..','#lgggghhhhgggl#.','#ggggggggggggg#.', '.#############..'],
  sms:['.##############.','#yyyyyyyyyyyyyy#','#owwwwwwwwwwwwo#','#ooywwwwwwwwyoo#','#y#oywwwwwwyo#y#','#yy#oywwwwyo#yy#','#yyy#oywwyo#yyy#','#yyyo#oooo#oyyy#','#yyo#y####y#oyy#','#yo#yyyyyyyy#oy#','#o#yyyyyyyyyy#o#','##yyyyyyyyyyyy##','#oooooooooooooo#','.##############.'],
  tone:['.........#####.','.....####pppp#.','...##pppppppp#.','...#pwwpppppp#.','...#ppppppvvv#.','...#ppvv###vp#.','...#pv##...#p#.','...#pv#....#p#.','...#pv#..###p#.','...#pv#.#pppp#.','.###pv#.#hppv#.','#phppv#.#pvvv#.','#hpppv#..####..','#pvvv#.........','.####..........']
};
const swatches = {'#':'#122344',l:'#92ed37',h:'#deff94',g:'#35bb4b',y:'#ffdb54',o:'#ed9331',w:'#fff4b1',r:'#f43a3a',p:'#cb86ff',v:'#9051f6'};
function pathsFor(rows) {
  const paths = {};
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length;) {
      const color = row[x];
      let end = x + 1;
      while (row[end] === color) end++;
      if (color !== '.') paths[color] = (paths[color] || '') + 'M' + x + ' ' + y + 'h' + (end - x) + 'v1H' + x + 'Z';
      x = end;
    }
  });
  return paths;
}
function icon(name) {
  const rows = icons[name], w = Math.max(...rows.map(s => s.length));
  const artwork = Object.entries(pathsFor(rows)).map(([key,path]) => `<path fill="${swatches[key]}" d="${path}"/>`).join('');
  return `<svg aria-hidden="true" class="sprite" viewBox="0 0 ${w} ${rows.length}" shape-rendering="crispEdges">${artwork}</svg>`;
}
function lettering(text, headline = false) {
  const alphabet = headline ? titleLetters : labels;
  const rows = Array.from({length: headline ? 7 : 9}, (_, y) => [...text].map(char => alphabet[char][y] || '...').join('.'));
  const d = pathsFor(rows)['#'];
  const w = rows[0].length;
  if (!headline) return `<svg class="caption" aria-hidden="true" viewBox="0 0 ${w} 9" shape-rendering="crispEdges"><path fill="currentColor" d="${d}"/></svg>`;
  return `<svg viewBox="-1 -1 ${w + 2} 10" shape-rendering="crispEdges">
    <path d="${d}" stroke="#102955" stroke-width="1.25" fill="#102955" transform="translate(0 1.05)"/>
    <path d="${d}" stroke="#122b57" stroke-width="1.25" fill="#122b57"/>
    <path d="${d}" fill="#b3d7ff" transform="translate(0 .54)"/>
    <path d="${d}" fill="white"/>
  </svg>`;
}
const shortcuts = Array.from(document.querySelectorAll('.shortcut'));
$('#brand').innerHTML = lettering('NOKIA 3310', true);
$('#help').innerHTML = icon('help');
$('#close').innerHTML = icon('close');
for (const button of shortcuts) {
  button.innerHTML = icon(button.dataset.mode) + lettering(button.getAttribute('aria-label'));
}
for (const heading of document.querySelectorAll('[data-icon]')) {
  heading.insertAdjacentHTML('afterbegin', icon(heading.dataset.icon));
}

// Each physical key has a stationary socket and a separately moving cap.
function buildCase() {
  let holes = '';
  for (let i = -3; i <= 3; i++) {
    const height = 24 - i * i * 1.6;
    holes += `<g transform="translate(${170 + i * 12.5} 46)">
      <rect x="-4.45" y="${-height / 2}" rx="4.4" width="8.9" height="${height + 2}" fill="url(#hole)"/>
      <rect x="-3.2" y="${-height / 2 + 1}" rx="3.2" width="6.4" height="${height - 1}" fill="#070e1c"/>
      <rect x="-1.85" y="${-height / 2 + 3}" rx="1.85" width="3.7" height="${height - 5}" fill="#040610"/>
    </g>`;
  }
  $('#speaker').innerHTML = holes;
  let markup = `<defs>
    <linearGradient id="well" x1=".42" y1="0" x2=".58" y2="1">
      <stop stop-color="#020513"/><stop offset=".46" stop-color="#141d31"/><stop offset="1" stop-color="#70819e"/>
    </linearGradient>
    <linearGradient id="rubber" x1=".35" y1="0" x2=".65" y2="1">
      <stop stop-color="#d0d5df"/><stop offset=".48" stop-color="#abaeb7"/><stop offset=".82" stop-color="#8d939e"/><stop offset="1" stop-color="#626979"/>
    </linearGradient>
    <radialGradient id="pearl" cx=".40" cy=".2" r=".83">
      <stop stop-color="#ffffff"/><stop offset=".35" stop-color="#f2f3ee"/><stop offset=".7" stop-color="#d6d9db"/><stop offset=".89" stop-color="#b6bbc3"/><stop offset="1" stop-color="#9096a3"/>
    </radialGradient>
    <radialGradient id="nav-cap" cx=".43" cy=".16" r=".86">
      <stop stop-color="#f7f8fb"/><stop offset=".35" stop-color="#dfe2e6"/><stop offset=".8" stop-color="#bbc1cb"/><stop offset="1" stop-color="#858c99"/>
    </radialGradient>
    <linearGradient id="shine" x1=".25" y1="0" x2=".6" y2="1">
      <stop stop-color="#fff"/><stop offset=".32" stop-color="#f5f8ff"/><stop offset=".63" stop-color="#cfd4db"/><stop offset="1" stop-color="#8c93a2"/>
    </linearGradient>
    <linearGradient id="strip" x2="0" y2="1">
      <stop stop-color="#043e88"/><stop offset=".6" stop-color="#007ed0"/><stop offset="1" stop-color="#129be2"/>
    </linearGradient>
  </defs>`;
  const middle = 'M-39 -3 C-41 -22 -31 -26 -15 -24 Q0 -22 15 -24 C31 -26 41 -22 39 -3 C37 15 26 23 0 23 C-26 23 -37 15 -39 -3Z';
  const wing = 'M-39 -4 C-39 -19 -30 -25 -15 -23 L20 -20 Q42 -18 38 3 C34 20 24 24 3 22 C-24 20 -39 13 -39 -4Z';
  const navi = 'M-62 -11 C-67 -29 -52 -32 -37 -30 Q0 -26 37 -30 C52 -32 67 -29 62 -11 Q48 26 14 29 Q0 31 -14 29 Q-48 26 -62 -11Z';
  const side = 'M-42 -2 C-43 -17 -34 -26 -18 -23 Q7 -19 34 -9 Q48 -3 39 12 C32 24 21 24 1 21 Q-38 15 -42 -2Z';
  function key(code, title, x, y, angle, profile, content, mirror = false) {
    const navigation = isNaN(Number(code)) && code !== '*' && code !== '#';
    const rocker = code === 'rocker';
    const id = 'key-' + (code === '*' ? 'star' : code === '#' ? 'hash' : code);
    const attrs = (name, description) => `data-key="${name}" role="button" aria-label="${description}" tabindex="0"`;
    const shape = `<use href="#${id}"`;
    markup += `<g transform="translate(${x} ${y}) rotate(${angle})" ${rocker ? '' : attrs(code, title)}>
      <defs><path id="${id}" d="${profile}"/></defs>
      ${rocker ? '' : '<title>' + title + '</title>'}
      <g transform="scale(${mirror ? -1 : 1} 1)" pointer-events="none">
        ${shape} fill="#030610" stroke="#010613" stroke-width="8" opacity=".8" transform="translate(0 5)" filter="url(#soft-shadow)"/>
        ${shape} fill="#080d17" stroke="url(#well)" stroke-width="7" transform="translate(0 2)"/>
        ${shape} fill="#060a13" stroke="#02040c" stroke-width="4" transform="translate(0 1)"/>
        <g class="cap">
          ${shape} fill="url(#rubber)" transform="translate(0 2)" stroke="#676e7a" stroke-width=".75"/>
          ${shape} class="surface" fill="url(#${navigation ? 'nav-cap' : 'pearl'})" stroke="url(#shine)" stroke-width="1.6" transform="translate(0 -2) scale(.978 .955)"/>
          ${shape} stroke="#fff" stroke-width="1" fill="none" transform="translate(0 -4) scale(.91 .84)" opacity=".37"/>
        </g>
      </g>
      <g class="cap" fill="#10182d" pointer-events="none" font-family="Arial, Helvetica, sans-serif" font-weight="bold" text-anchor="middle">${content}</g>
      ${rocker ?
        `<g ${attrs('down','Вниз')}><title>Вниз</title><rect x="-48" y="-25" width="48" height="58" fill="transparent"/></g>
         <g ${attrs('up','Вверх')}><title>Вверх</title><rect x="0" y="-28" width="48" height="58" fill="transparent"/></g>` :
        `<rect x="${code === 'ok' ? -64 : -44}" y="-28" width="${code === 'ok' ? 128 : 88}" height="57" fill="transparent"/>`}
    </g>`;
  }
  key('ok', 'Выбрать', 170, 353, 0, navi, `
    <path d="M-32 -6 Q0 0 32 -6" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
    <path d="M-32 -7 Q0 -1 32 -7" fill="none" stroke="url(#strip)" stroke-width="6.5" stroke-linecap="round"/>`);
  key('back', 'C — назад или удалить', 72, 374, 16, side, '<text x="-3" y="9" font-size="29" transform="rotate(-8)">C</text>');
  key('rocker', '', 268, 374, -16, side, `
    <path d="M-23 0 L-6 0 -14.5 12Z" transform="rotate(16 -14 6)"/>
    <path d="M8 -2 L25 -2 16.5 -14Z" transform="rotate(16 16 -8)"/>
    <path stroke="#9299a7" stroke-width="1.6" fill="none" d="M-3 -10L8 6"/>
    <path stroke="#fff" stroke-width="1.4" fill="none" d="M-4 -9L7 7"/>`, true);
  const letters = ['','abc','def','ghi','jkl','mno','pqrs','tuv','wxyz','+','','⇧'];
  [...'123456789*0#'].forEach((value,i) => {
    const row = Math.floor(i / 3), col = i % 3 - 1;
    const x = 170 + col * (98 + row * .4);
    const y = col ? 454 + row * 66 : 473 + row * 64;
    const angle = -col * (12 - row * 2.1);
    let mark = `<text x="-17" y="8.5" font-size="30">${value}</text>`;
    if (value === '1') {
      mark += '<path d="M8 2a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM24 2a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM3 7H19" transform="translate(3 0)" fill="none" stroke="#111a2b" stroke-width="2.2"/>';
    } else if (value === '0') {
      mark += '<path d="M3 2V7H25V2" fill="none" stroke="#131a27" stroke-width="2"/>';
    } else {
      mark += `<text x="12" y="6" font-size="${i >= 9 ? 18 : letters[i].length > 3 ? 13 : 15}" letter-spacing="-.25">${letters[i]}</text>`;
    }
    if (value === '*') mark = '<path stroke="#131a2d" stroke-width="4" d="M-17 -12V10 M-27 -6L-7 5 M-27 5L-7 -6"/><text x="12" y="6" font-size="20">+</text>';
    if (value === '#') mark = mark.substring(0, mark.indexOf('</text>') + 7) + '<path d="M6 1H3L12 -8 21 1H18V6H6Z" fill="none" stroke="#151b29" stroke-width="2"/>';
    key(value, value + ' ' + letters[i], x, y, angle, col ? wing : middle,
      `<g transform="rotate(${-angle * .68})">${mark}</g>`, col > 0);
  });
  $('#keys').innerHTML = markup;
}
buildCase();

// Seven rows per character. The low bit is the rightmost pixel.
const font = {
  ' ':[0], '!':[1,1,1,1,1,0,1], '"':[5,5,5], "'":[1,1,1], '?':[14,17,1,2,4,0,4],
  '.':[0,0,0,0,0,3,3], ',':[0,0,0,0,0,2,4], ':':[0,3,3,0,3,3], ';':[0,2,2,0,2,2,4],
  '-':[0,0,0,15], '+':[0,4,4,31,4,4], '*':[0,4,21,14,21,4], '#':[10,10,31,10,31,10,10],
  '/':[1,1,2,4,8,16,16], '(':[1,2,4,4,4,2,1], ')':[4,2,1,1,1,2,4],
  '=':[0,0,15,0,15], '<':[1,2,4,8,4,2,1], '>':[8,4,2,1,2,4,8], '_':[0,0,0,0,0,0,31],
  '@':[14,17,23,21,23,16,14], '%':[24,25,2,4,8,19,3], '&':[12,18,20,8,21,18,13],
  '0':[14,17,17,17,17,17,14], '1':[2,6,10,2,2,2,15], '2':[14,17,1,2,4,8,31],
  '3':[30,1,1,14,1,1,30], '4':[2,6,10,18,31,2,2], '5':[31,16,16,30,1,1,30],
  '6':[14,16,16,30,17,17,14], '7':[31,1,2,4,8,8,8], '8':[14,17,17,14,17,17,14],
  '9':[14,17,17,15,1,1,14],
  A:[14,17,17,31,17,17,17],B:[30,17,17,30,17,17,30],C:[14,17,16,16,16,17,14],
  D:[30,17,17,17,17,17,30],E:[31,16,16,30,16,16,31],F:[31,16,16,30,16,16,16],
  G:[14,17,16,23,17,17,14],H:[17,17,17,31,17,17,17],I:[7,2,2,2,2,2,7],
  J:[7,2,2,2,2,18,12],K:[17,18,20,24,20,18,17],L:[16,16,16,16,16,16,31],
  M:[17,27,21,21,17,17,17],N:[17,17,25,21,19,17,17],O:[14,17,17,17,17,17,14],
  P:[30,17,17,30,16,16,16],Q:[14,17,17,17,21,18,13],R:[30,17,17,30,20,18,17],
  S:[15,16,16,14,1,1,30],T:[31,4,4,4,4,4,4],U:[17,17,17,17,17,17,14],
  V:[17,17,17,17,17,10,4],W:[17,17,17,21,21,21,10],X:[17,17,10,4,10,17,17],
  Y:[17,17,10,4,4,4,4],Z:[31,1,2,4,8,16,31],
  Б:[31,16,16,30,17,17,30],Г:[31,16,16,16,16,16,16],Д:[6,10,10,10,10,31,17],
  Ё:[10,0,31,16,30,16,31],Ж:[21,21,21,14,21,21,21],З:[14,17,1,6,1,17,14],
  И:[17,17,19,21,25,17,17],Й:[10,4,17,19,21,25,17],Л:[7,9,9,9,9,9,17],
  П:[31,17,17,17,17,17,17],У:[17,17,17,15,1,17,14],Ф:[4,14,21,21,14,4,4],
  Ц:[18,18,18,18,18,31,1],Ч:[17,17,17,15,1,1,1],Ш:[21,21,21,21,21,21,31],
  Щ:[42,42,42,42,42,63,1],Ъ:[24,8,8,14,9,9,14],Ы:[17,17,17,29,21,21,29],
  Ь:[16,16,16,30,17,17,30],Э:[14,17,1,7,1,17,14],Ю:[18,21,21,29,21,21,18],Я:[15,17,17,15,5,9,17],
  a:[0,0,14,1,15,17,15],b:[16,16,30,17,17,17,30],c:[0,0,15,16,16,16,15],
  d:[1,1,15,17,17,17,15],e:[0,0,14,17,31,16,14],f:[3,4,4,15,4,4,4],
  g:[0,0,15,17,15,1,14],h:[16,16,30,17,17,17,17],i:[1,0,1,1,1,1,1],
  j:[1,0,1,1,1,1,6],k:[16,16,18,20,24,20,18],l:[2,2,2,2,2,2,1],
  m:[0,0,26,21,21,21,21],n:[0,0,30,17,17,17,17],o:[0,0,14,17,17,17,14],
  p:[0,0,30,17,30,16,16],q:[0,0,15,17,15,1,1],r:[0,0,11,12,8,8,8],
  s:[0,0,15,16,14,1,30],t:[8,8,30,8,8,9,6],u:[0,0,17,17,17,19,13],
  v:[0,0,17,17,17,10,4],w:[0,0,17,17,21,21,10],x:[0,0,17,10,4,10,17],
  y:[0,0,17,17,15,1,14],z:[0,0,31,2,4,8,31],
  б:[3,12,16,30,17,17,14],в:[0,0,30,17,30,17,30],г:[0,0,15,8,8,8,8],
  д:[0,0,6,10,10,31,17],ё:[10,0,14,17,31,16,14],ж:[0,0,21,21,14,21,21],
  з:[0,0,30,1,14,1,30],и:[0,0,17,19,21,25,17],й:[10,4,17,19,21,25,17],
  к:[0,0,17,18,28,18,17],л:[0,0,7,9,9,9,17],м:[0,0,17,27,21,17,17],
  н:[0,0,17,17,31,17,17],п:[0,0,31,17,17,17,17],т:[0,0,31,4,4,4,4],
  у:[0,0,17,17,15,1,14],ф:[4,4,14,21,21,14,4],ц:[0,0,18,18,18,31,1],
  ч:[0,0,17,17,15,1,1],ш:[0,0,21,21,21,21,31],щ:[0,0,42,42,42,63,1],
  ъ:[0,0,24,8,14,9,14],ы:[0,0,17,17,29,21,29],ь:[0,0,16,16,30,17,30],
  э:[0,0,30,1,7,1,30],ю:[0,0,18,21,29,21,18],я:[0,0,15,17,15,5,9]
};
[...'АВЕКМНОРСТХаеорсх'].forEach((ch, i) => { font[ch] = font['ABEKMHOPCTXaeopcx'[i]] });
// Some diagonals need a wider design to leave gaps between their strokes.
const boldForms = {
  М:[99,119,107,107,99,99,99], м:[0,0,99,119,107,99,99],
  д:[0,0,30,54,54,63,51], ж:[0,0,107,107,62,107,107],
  й:[34,28,99,103,107,115,99], и:[0,0,99,103,107,115,99],
  ы:[0,0,99,99,123,107,123], ю:[0,0,110,107,123,107,110],
  ш:[0,0,219,219,219,219,255], з:[0,0,62,3,14,3,62],
  '1':[6,14,22,6,6,6,31], ':':[0,3,3,0,3,3]
};
const glyphs = [0,1].map(bold => Object.fromEntries(Object.entries(font).map(([char, pixels]) => {
  const rows = bold ? boldForms[char] || pixels.map(row => row | (row << 1)) : pixels;
  const width = char === ' ' ? 3 : Math.floor(Math.log2(Math.max(...rows))) + 1;
  return [char, {rows, width}];
})));

const dots = new Uint8Array(84 * 48);
const previous = new Uint8Array(dots.length).fill(2);
const panel = $('#pixels').getContext('2d');
const lcd = $('#lcd');
const typing = $('#typing');
const statusLine = $('#status');
function rect(x, y, w = 1, h = 1, color = 1) {
  x = Math.round(x); y = Math.round(y);
  const a = Math.max(0, x), b = Math.min(84, x + w);
  if (b <= a) return;
  for (let j = Math.max(0, y); j < Math.min(y + h, 48); j++) {
    dots.fill(color, a + j * 84, b + j * 84);
  }
}
function stamp(x, y, rows, color = 1) {
  rows.forEach((row, i) => {
    for (let j = 0; j < row.length; j++) if (row[j] !== '.') rect(x + j, y + i, 1, 1, color);
  });
}
function widthOf(str, bold = 0) {
  let n = 0;
  for (const ch of str) n += (glyphs[bold][ch] || glyphs[bold]['?']).width + 1;
  return Math.max(0, n - 1);
}
function print(str, x, y, bold = 0, color = 1) {
  for (const ch of str) {
    const {rows, width} = glyphs[bold][ch] || glyphs[bold]['?'];
    rows.forEach((row, i) => {
      for (let j = 0; j < width; j++) {
        if (row & (1 << j)) rect(x + width - 1 - j, y + i, 1, 1, color);
      }
    });
    x += width + 1;
  }
}
function center(str, y, bold = 0, color = 1) {
  print(str, Math.floor((84 - widthOf(str, bold)) / 2), y, bold, color);
}
function action(text) {
  center(text, 40, 1);
  if (lcd.getAttribute('aria-label') !== text) {
    lcd.setAttribute('aria-label', text);
    $('[data-key="ok"]').setAttribute('aria-label', text);
    $('[data-key="ok"] title').textContent = text;
  }
}
function commitPixels() {
  for (let state = 0; state < 2; state++) {
    panel.fillStyle = state ? '#1b2b15' : 'rgba(63, 86, 23, .046)';
    for (let i = 0; i < dots.length; i++) {
      if (dots[i] !== state || dots[i] === previous[i]) continue;
      const x = i % 84 * 7, y = Math.floor(i / 84) * 7;
      panel.clearRect(x, y, 7, 7);
      panel.fillRect(x, y, 6.62, 6.62);
      previous[i] = state;
    }
  }
}

function snakePicture(x, y) {
  const spine = [[0,9],[2,14],[6,18],[11,18],[15,15],[17,11],[20,10],[23,11],[26,16],[29,18],[33,18],[36,15],[37,10]];
  function stroke(border) {
    for (let i = 1; i < spine.length; i++) {
      const [a,b] = spine[i - 1], [c,d] = spine[i];
      for (let j = 0; j <= 6; j++) {
        const u = Math.round(a + (c - a) * j / 6), v = Math.round(b + (d - b) * j / 6);
        const r = Math.min(3, Math.floor((i - 1 + j / 6) * 1.15)) - border;
        for (let k = -r; k <= r; k++) {
          const span = Math.round(Math.sqrt(r * r - k * k));
          rect(x + u - span, y + v + k, span * 2 + 1, 1, border ? 0 : 1);
        }
      }
    }
  }
  stroke(0);
  stroke(2);
  for (const [a,b] of [[11,16],[16,12],[21,10],[25,15],[30,17],[35,14]]) rect(x + a, y + b, 2, 2);
  const head = [
    '....########......',
    '..############....',
    '.###........###...',
    '.##..........##...',
    '##.......###..###.',
    '##.......#.#...###',
    '##.......###....##',
    '##..............##',
    '###....#........##',
    '.##.....##########',
    '.###.....########.',
    '..###.........##..',
    '...############...',
    '....##########....'
  ];
  rect(x + 33, y + 4, 12, 8, 0);
  stamp(x + 32, y, head);
  stamp(x + 50, y + 9, ['...##','###..','...##']);
  stamp(x + 57, y + 4, [
    '......##..','.....##...','....#.....','.###.####.',
    '##########','#..#######','#.########','##########',
    '##########','.########.','.###..###.'
  ]);
  stamp(x + 7, y + 2, ['..#..','..#..','#####','..#..','..#..']);
  stamp(x + 53, y + 17, ['.#.','###','.#.']);
}
function homeScreen() {
  stamp(0, 1, ['#.#','###','.#.','.#.','.#.','.#.','.#.']);
  for (let i = 0; i < 4; i++) rect(4 + i * 3, 6 - i * 2, 2, 2 + i * 2);
  rect(68, 1, 15, 7);
  rect(69, 2, 13, 5, 0);
  for (let i = 0; i < 4; i++) rect(70 + i * 3, 3, 2, 3);
  rect(83, 3, 1, 3);
  const now = new Date();
  const clock = [now.getHours(), now.getMinutes()].map(n => String(n).padStart(2, '0')).join(':');
  center(clock, 1, 1);
  snakePicture(8, 13);
  action('Меню');
}
function loadValue(name, fallback) {
  try { return localStorage.getItem('3310.' + name) ?? fallback }
  catch { return fallback }
}
function remember(name, value) {
  try { localStorage.setItem('3310.' + name, String(value)) }
  catch { /* The phone can still be used with storage disabled. */ }
}

const items = ['snake', 'sms', 'tone'];
const names = ['Змейка', 'SMS', 'Рингтон'];
const guide = $('#guide');
let mode = 'home';
let menuIndex = 0;
let fromMenu = false;
let notice = '';
let noticeTimer = 0;
let dial = '';
let context;
let soundOn = loadValue('sound', 'yes') !== 'no';
const voices = new Set();

function audioReady() {
  if (!soundOn) return;
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return;
  try {
    if (!context) context = new AudioEngine();
    if (context.state === 'suspended') context.resume().catch(() => {});
  } catch { /* Visual feedback remains available without audio. */ }
}
function beep(frequency, duration = .042, gain = .026, square = false, offset = 0) {
  if (!soundOn || !context || !frequency || !gain) return;
  const osc = context.createOscillator(), envelope = context.createGain();
  const t = context.currentTime + offset;
  osc.type = square ? 'square' : 'sine';
  osc.frequency.value = frequency;
  envelope.gain.setValueAtTime(0, t);
  envelope.gain.linearRampToValueAtTime(gain, t + .005);
  envelope.gain.setValueAtTime(gain * .83, t + duration * .7);
  envelope.gain.linearRampToValueAtTime(0, t + duration);
  osc.connect(envelope);
  envelope.connect(context.destination);
  osc.onended = () => {
    voices.delete(osc);
    envelope.disconnect();
    osc.disconnect();
  };
  voices.add(osc);
  osc.start(t);
  osc.stop(t + duration + .005);
}
function silence() {
  for (const voice of voices) {
    voice.onended = null;
    voice.stop();
    voice.disconnect();
  }
  voices.clear();
}
function soundIcon() {
  const button = $('#sound');
  button.innerHTML = icon(soundOn ? 'sound' : 'mute');
  button.setAttribute('aria-pressed', String(soundOn));
  button.title = soundOn ? 'Выключить звук' : 'Включить звук';
}
soundIcon();

// Monophonic excerpt from Tárrega's Gran Vals. One beat here is a sixteenth note.
const score = [[76,1],[74,1],[66,2],[68,2],[73,1],[71,1],[62,2],[64,2],
  [71,1],[69,1],[61,2],[64,2],[69,4],[0,4]];
const beat = 166;
const phrase = score.reduce((sum, note) => sum + note[1] * beat, 0);
const player = {
  playing: false, position: 0, index: -1, phase: 0, start: 0,
  volume: 6, showVolume: 0
};
function updateTune(now) {
  player.position = Math.max(0, now - player.start) % phrase;
  let elapsed = player.position, index = 0;
  while (index < score.length - 1 && elapsed >= score[index][1] * beat) {
    elapsed -= score[index++][1] * beat;
  }
  const [midi, length] = score[index];
  player.phase = elapsed / (length * beat);
  if (index === player.index) return;
  player.index = index;
  if (midi) {
    const hz = 440 * 2 ** ((midi - 69) / 12);
    const remaining = (length * beat - elapsed) * .001;
    if (remaining > .025) beep(hz, remaining * .90, player.volume * .006, true);
  }
}
function playTune(play) {
  silence();
  player.playing = play;
  if (play) {
    const now = performance.now();
    player.start = now - player.position;
    player.index = -1;
    updateTune(now);
  }
}
function toneScreen(now) {
  if (player.showVolume > now) {
    center('Громкость ' + player.volume, 0);
  } else {
    center('Nokia Tune', 0, 1);
    const note = ['..###','..#.#','..#..','..#..','###..','###..','.##..'];
    stamp(1, 0, note);
    stamp(78, 0, note);
  }
  const midi = score[player.index]?.[0] || 0;
  const pitch = (midi - 61) * .74 + 1;
  for (let i = 0; i < 14; i++) {
    const distance = Math.min(Math.abs(i - pitch), Math.abs(i - (13 - pitch)) * 1.5);
    const energy = 1.3 + 4.7 / (1 + distance * .44) + 2.4 * Math.sin(i * 5 + player.index * .9) ** 2;
    const wave = energy * (1 - .63 * player.phase);
    const count = midi ? clamp(Math.round(wave), 1, 7) : 1;
    const x = 1 + i * 6;
    for (let j = 0; j < count; j++) rect(x, 30 - j * 3, 5, 2);
    if (count < 7 && midi) rect(x, 29 - count * 3, 5);
  }
  rect(0, 35, 84);
  const position = Math.floor(player.position / phrase * 80);
  rect(0, 34, position + 2, 2);
  rect(position, 33, 4, 5);
  if (player.playing) {
    rect(2, 41, 2, 5); rect(6, 41, 2, 5);
  } else stamp(2, 40, ['#...','##..','###.','####','###.','##..','#...']);
  if (soundOn && player.volume) {
    for (let i = 0; i < player.volume; i++) rect(64 + i * 2, 46 - Math.floor(i * .6), 1, Math.floor(i * .6) + 1);
  } else stamp(77, 41, ['#...#','.#.#.','..#..','.#.#.','#...#']);
  action(player.playing ? 'Пауза' : 'Играть');
}

// The playfield is 21 by 9 cells. The bottom ten rows are reserved for the score and soft key.
const vectors = {2:[0,-1],4:[-1,0],6:[1,0],8:[0,1],up:[0,-1],down:[0,1]};
const cols = 21, rows = 9;
let best = clamp(parseInt(loadValue('best','0'), 10) || 0, 0, cols * rows);
let game;
function newGame() {
  game = {
    body: [[10,4],[9,4],[8,4],[7,4],[6,4],[6,5],[6,6],[5,6],[4,6]],
    food: [15,4], direction: [1,0], turns: [], points: 0, state: 'ready', next: 0
  };
}
function startGame() {
  game.state = 'playing';
  game.next = performance.now() + 260;
  statusLine.textContent = 'Змейка. Управление стрелками или кнопками 2, 4, 6, 8.';
}
function toggleGame() {
  if (game.state === 'playing') {
    game.state = 'paused';
    statusLine.textContent = 'Пауза';
  } else {
    if (game.state === 'lost' || game.state === 'won') newGame();
    startGame();
  }
}
function steer(vector) {
  if (game.state === 'lost' || game.state === 'won') return;
  if (game.state === 'ready' || game.state === 'paused') startGame();
  const [dx,dy] = game.turns[game.turns.length - 1] || game.direction;
  if (vector[0] * dx + vector[1] * dy === 0 && game.turns.length < 2) game.turns.push(vector);
}
function includesCell(cells, x, y) {
  return cells.some(p => p[0] === x && p[1] === y);
}
function advanceGame(now) {
  if (game.turns.length) game.direction = game.turns.shift();
  const [dx,dy] = game.direction;
  const x = (game.body[0][0] + dx + cols) % cols, y = (game.body[0][1] + dy + rows) % rows;
  const ate = x === game.food[0] && y === game.food[1];
  if (!ate) game.body.pop();
  if (includesCell(game.body, x, y)) {
    game.state = 'lost';
    statusLine.textContent = 'Игра окончена. Счёт ' + game.points;
    beep(440, .13);
    beep(311, .14, .03, false, .13);
    beep(220, .24, .03, false, .27);
    return;
  }
  game.body.unshift([x,y]);
  if (ate) {
    game.points++;
    if (game.points > best) {
      best = game.points;
      remember('best', best);
    }
    beep(1047, .07, .034);
    beep(1397, .07, .032, false, .08);
    const empty = [];
    for (let i = 0; i < cols * rows; i++) {
      const px = i % cols, py = Math.floor(i / cols);
      if (!includesCell(game.body, px, py)) empty.push([px,py]);
    }
    if (!empty.length) {
      game.state = 'won';
      statusLine.textContent = 'Победа!';
      return;
    }
    game.food = empty[Math.floor(Math.random() * empty.length)];
  }
  game.next = now + Math.max(92, 250 - game.points * 8);
}
function snakeScreen() {
  const {state, body, food, points} = game;
  if (state === 'lost' || state === 'won' || state === 'paused') {
    const title = state === 'paused' ? 'Пауза' : state === 'lost' ? 'Конец игры' : 'Победа!';
    center(title, 1, 1);
    rect(0, 11, 84);
    center('Счёт ' + points, 16);
    center('Рекорд ' + best, 26);
    action(state === 'paused' ? 'Продолжить' : 'Ещё раз');
    return;
  }
  if (state === 'ready') center('Змейка', 2, 1);
  body.forEach(([x, y], i) => {
    x *= 4; y *= 4;
    if (i === 0) {
      rect(x, y, 4, 4);
      const [dx,dy] = game.direction;
      if (dx) {
        rect(x + (dx > 0 ? 2 : 1), y, 1, 1, 0);
        rect(x + (dx > 0 ? 2 : 1), y + 3, 1, 1, 0);
      } else {
        rect(x, y + (dy > 0 ? 2 : 1), 1, 1, 0);
        rect(x + 3, y + (dy > 0 ? 2 : 1), 1, 1, 0);
      }
    } else {
      rect(x, y, 3, 3);
      if (i % 2 === 0) rect(x + 1, y + 1, 1, 1, 0);
    }
  });
  stamp(food[0] * 4, food[1] * 4, ['..#.','####','####','.##.']);
  rect(0, 37, 84);
  stamp(0, 40, ['...##','..#..','##.##','#####','#####','#####','.###.']);
  print(String(points), 6, 40);
  const total = String(best);
  const start = 84 - widthOf(total);
  stamp(start - 8, 40, ['#######','#.###.#','.#####.','..###..','...#...','...#...','.#####.']);
  print(total, start, 40);
  action(state === 'ready' ? 'Старт' : 'Пауза');
}

// The native text area handles IME, clipboard, and selection. Its value is mirrored on the LCD.
const smsCases = ['Абв','абв','АБВ','Abc','abc','ABC','123'];
const russian = [' ', '.,?!1', 'абвг2', 'деёжз3', 'ийкл4', 'мноп5', 'рсту6', 'фхцч7', 'шщъы8', 'ьэюя9'];
const english = [' ', '.,?!1', 'abc2', 'def3', 'ghi4', 'jkl5', 'mno6', 'pqrs7', 'tuv8', 'wxyz9'];
let smsCase = 0, smsOption = 0, tap = null;
let visibleLines = [];
const smsOptions = ['Сохранить', 'Очистить', 'К тексту'];
typing.value = loadValue('draft', '').slice(0, 160);
typing.setSelectionRange(typing.value.length, typing.value.length);

function typeText(str, start = typing.selectionStart, end = typing.selectionEnd) {
  const capacity = 160 - typing.value.length + end - start;
  if (capacity <= 0 && str) return false;
  typing.setRangeText(str.slice(0, capacity), start, end, 'end');
  remember('draft', typing.value);
  return true;
}
function deleteLetter() {
  tap = null;
  let start = typing.selectionStart;
  if (start && start === typing.selectionEnd) start--;
  typeText('', start);
}
function moveCursor(step) {
  tap = null;
  const pos = clamp(typing.selectionStart + step, 0, typing.value.length);
  typing.setSelectionRange(pos, pos);
}
function tapLetter(key) {
  if (key === '#') {
    tap = null;
    smsCase = (smsCase + 1) % smsCases.length;
    return;
  }
  if ((smsCase === 6 && key !== '*') || key === '0') {
    tap = null;
    typeText(smsCase === 6 ? key : ' ');
    return;
  }
  const time = performance.now();
  const again = tap && tap.key === key && tap.until > time && typing.selectionStart === tap.pos + 1;
  const pos = again ? tap.pos : typing.selectionStart;
  const index = again ? tap.index + 1 : 0;
  let choices = key === '*' ? '.,!?-+@()*#' : (smsCase < 3 ? russian : english)[key];
  const prefix = typing.value.slice(0, pos);
  if (smsCase % 3 === 2 || (smsCase % 3 === 0 && (!prefix || /[.!?]\s*$/.test(prefix)))) {
    choices = choices.toUpperCase();
  }
  if (typeText(choices[index % choices.length], pos)) {
    tap = {key, choices, index, until: time + 880, pos};
  }
}
function smsScreen() {
  const text = typing.value;
  const start = typing.selectionStart, end = typing.selectionEnd;
  const cursor = typing.selectionDirection === 'backward' ? start : end;
  stamp(0, 0, ['.....##','....###','...##..','..##...','.##....','##.....','#......']);
  if (tap) {
    const row = tap.choices;
    const index = tap.index % row.length;
    const x = 9 + (index ? widthOf(row.slice(0, index)) + 1 : 0);
    rect(x - 1, 0, widthOf(row[index]) + 2, 8);
    print(row, 9, 0);
    print(row[index], x, 0, 0, 0);
  } else print(smsCases[smsCase], 9, 0);
  const remaining = String(160 - text.length);
  print(remaining, 84 - widthOf(remaining), 0);
  rect(0, 9, 84);
  const positions = [];
  let x = 1, line = 0;
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i] || '';
    const width = widthOf(ch);
    let needed = width;
    if (x > 1 && /\s/.test(text[i - 1]) && ch && /\S/.test(ch)) {
      const wordWidth = widthOf(text.slice(i).match(/^\S+/)[0]);
      if (wordWidth <= 80) needed = wordWidth;
    }
    if (x + needed > 81 && ch !== ' ') { x = 1; line++ }
    positions.push({x, line, width});
    if (ch === '\n') { x = 1; line++ }
    else x += width + 1;
  }
  const first = Math.max(0, positions[cursor].line - 2);
  visibleLines = [[],[],[]];
  positions.forEach(({x, line, width}, i) => {
    if (line < first || line > first + 2) return;
    const y = 12 + 9 * (line - first);
    visibleLines[line - first].push({x: x + width / 2, pos: i});
    if (i === cursor && start === end && !tap) rect(x - 1, y - 1, 1, 9);
    if (i === text.length || text[i] === '\n') return;
    const marked = i >= start && i < end;
    if (marked) rect(x - 1, y, width + 1, 8);
    print(text[i], x, y, 0, marked ? 0 : 1);
    if (tap && i === tap.pos) rect(x, y + 7, width);
  });
  if (first) stamp(81, 12, ['.#.','###']);
  if (line > first + 2) stamp(81, 35, ['###','.#.']);
  action('Опции');
}
function optionsScreen() {
  smsOptions.forEach((value,i) => {
    const active = i === smsOption;
    if (active) rect(0, i * 12, 84, 11);
    print((i + 1) + ' ' + value, 2, 2 + i * 12, 0, active ? 0 : 1);
  });
  action('Выбрать');
}
function smsCommand(index) {
  if (index === 0) {
    remember('draft', typing.value);
    flash('Сохранено');
  } else if (index === 1) {
    setMode('confirm');
  } else setMode('sms');
}

function menuScreen() {
  const name = items[menuIndex];
  print(String(menuIndex + 1), 77, 0);
  stamp(1, 8, ['...#','..##','.###','####','.###','..##','...#']);
  stamp(79, 10, ['#...','##..','###.','####','###.','##..','#...']);
  const rows = icons[name], width = Math.max(...rows.map(s => s.length));
  const x = Math.floor((84 - width) / 2);
  rows.forEach((row, i) => {
    [...row].forEach((cell,j) => {
      if ('#grov'.includes(cell)) rect(x + j, 4 + i);
    });
  });
  center(names[menuIndex], 23, 1);
  for (let i = 0; i < items.length; i++) rect(34 + i * 6, 34, 4, i === menuIndex ? 2 : 1);
  action('Выбрать');
}
function render(now = performance.now()) {
  dots.fill(0);
  switch (mode) {
    case 'home': homeScreen(); break;
    case 'menu': menuScreen(); break;
    case 'snake': snakeScreen(); break;
    case 'sms': smsScreen(); break;
    case 'options': optionsScreen(); break;
    case 'tone': toneScreen(now); break;
    case 'confirm':
      center('Очистить', 7, 1);
      center('текст SMS?', 19);
      print('C', 0, 40);
      action('Да');
      break;
    case 'notice':
      if (notice === 'Сохранено') stamp(35, 4, ['...........##','..........###','.........###.','........###..','##.....###...','###...###....','.###.###.....','..#####......','...###.......','....#........']);
      center(notice, 21, 1);
      action('OK');
      break;
    case 'dial':
      center('Номер', 0);
      center(dial.slice(0, 12), 13, 1);
      if (dial.length > 12) center(dial.slice(12), 23, 1);
      action('Вызов');
      break;
  }
  commitPixels();
}
function setMode(next) {
  if (mode === 'tone') playTune(false);
  if (mode === 'notice') clearTimeout(noticeTimer);
  tap = null;
  mode = next;
  typing.hidden = mode !== 'sms';
  lcd.tabIndex = typing.hidden ? 0 : -1;
  const active = ['confirm','options'].includes(mode) ? 'sms' : mode;
  for (const button of shortcuts) {
    button.setAttribute('aria-pressed', String(button.dataset.mode === active));
  }
  if (mode === 'snake') newGame();
  if (mode === 'tone') {
    player.position = player.showVolume = 0;
    playTune(true);
  }
  const descriptions = {
    home:'Nokia 3310. Меню', menu:'Меню. ' + names[menuIndex],
    options:'Опции SMS. ' + smsOptions[smsOption], confirm:'Очистить текст SMS?',
    snake:'Змейка. Старт', sms:'Редактор SMS', tone:'Рингтон Nokia Tune',
    notice, dial:'Номер ' + dial
  };
  statusLine.textContent = descriptions[mode];
  render();
}
function openFeature(name, viaMenu = false) {
  fromMenu = viaMenu;
  menuIndex = items.indexOf(name);
  setMode(name);
}
function flash(message) {
  notice = message;
  setMode('notice');
  noticeTimer = setTimeout(() => setMode('home'), 1400);
}
function goBack() {
  if (mode === 'confirm') setMode('options');
  else if (mode === 'options') setMode('sms');
  else if (items.includes(mode) && fromMenu) setMode('menu');
  else setMode('home');
}

function press(key) {
  if (guide.open) return;
  audioReady();
  if (mode !== 'tone' && (mode !== 'snake' || game.state !== 'playing')) {
    beep(key === 'back' ? 660 : key === 'ok' ? 1175 : 925);
  }
  const step = key === 'up' ? -1 : key === 'down' ? 1 : 0;
  const digit = /^[0-9*#]$/.test(key);
  if (key === 'back') {
    if (mode === 'sms' && typing.value) deleteLetter();
    else if (mode === 'dial' && dial.length > 1) dial = dial.slice(0, -1);
    else goBack();
  } else if (mode === 'home') {
    if (step || key === 'ok') {
      menuIndex = step === -1 ? 2 : 0;
      setMode('menu');
    } else if (digit) {
      dial = key;
      setMode('dial');
    }
  } else if (mode === 'menu') {
    if (step) {
      menuIndex = (menuIndex + 3 + step) % 3;
      statusLine.textContent = names[menuIndex];
    }
    if (key === 'ok' || key === '5') openFeature(items[menuIndex], true);
    else if (['1','2','3'].includes(key)) openFeature(items[Number(key) - 1], true);
  } else if (mode === 'snake') {
    if (key === 'ok' || key === '5') toggleGame();
    else if (vectors[key]) steer(vectors[key]);
  } else if (mode === 'tone') {
    if (key === 'ok' || key === '5') playTune(!player.playing);
    if (step || key === '2' || key === '8') {
      const up = key === '2' || step === -1;
      player.volume = clamp(player.volume + (up ? 1 : -1), 0, 10);
      player.showVolume = performance.now() + 900;
      if (!player.volume) silence();
      statusLine.textContent = 'Громкость ' + player.volume;
    }
  } else if (mode === 'sms') {
    if (step) moveCursor(step);
    else if (key === 'ok') {
      smsOption = 0;
      setMode('options');
    } else if (digit) tapLetter(key);
  } else if (mode === 'options') {
    if (step) {
      smsOption = (smsOption + 3 + step) % 3;
      statusLine.textContent = smsOptions[smsOption];
    } else if (key === 'ok') smsCommand(smsOption);
    else if (['1','2','3'].includes(key)) smsCommand(Number(key) - 1);
  } else if (mode === 'confirm' && key === 'ok') {
    typing.value = '';
    remember('draft', '');
    setMode('sms');
  } else if (mode === 'dial') {
    if (digit && dial.length < 24) dial += key;
    if (key === 'ok') flash('Нет сети');
  } else if (mode === 'notice') setMode('home');
  render();
}

const keys = Array.from(document.querySelectorAll('[data-key]'));
const keyElements = Object.fromEntries(keys.map(node => [node.dataset.key, node]));
function keySurface(node) {
  return ['up','down'].includes(node.dataset.key) ? node.parentNode : node;
}
function keyboardPress(key) {
  const button = keyElements[key];
  if (button) {
    const target = keySurface(button);
    target.classList.add('pushed');
    clearTimeout(target.release);
    target.release = setTimeout(() => target.classList.remove('pushed'), 120);
  }
  press(key);
}
for (const node of keys) {
  const target = keySurface(node);
  node.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    target.classList.add('pushed');
    node.setPointerCapture(event.pointerId);
  });
  node.addEventListener('lostpointercapture', () => target.classList.remove('pushed'));
  node.addEventListener('click', () => press(node.dataset.key));
}
let gesture = null;
let swiped = false;
lcd.addEventListener('pointerdown', event => {
  swiped = false;
  if (mode !== 'snake') return;
  gesture = [event.clientX, event.clientY];
  lcd.setPointerCapture(event.pointerId);
});
lcd.addEventListener('pointerup', event => {
  if (!gesture) return;
  const dx = event.clientX - gesture[0], dy = event.clientY - gesture[1];
  gesture = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
  swiped = true;
  keyboardPress(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '6' : '4') : (dy > 0 ? '8' : '2'));
});
lcd.addEventListener('pointercancel', () => { gesture = null });
lcd.addEventListener('click', event => {
  if (!swiped || !event.detail) keyboardPress('ok');
  swiped = false;
});
for (const button of shortcuts) {
  button.addEventListener('click', () => {
    audioReady();
    const name = button.dataset.mode;
    if (button.getAttribute('aria-pressed') === 'true') setMode('home');
    else openFeature(name);
  });
}

$('#sound').addEventListener('click', () => {
  soundOn = !soundOn;
  remember('sound', soundOn ? 'yes' : 'no');
  soundIcon();
  if (soundOn) {
    audioReady();
    if (player.playing) player.index = -1;
    else beep(1047, .07);
  } else silence();
  statusLine.textContent = soundOn ? 'Звук включён' : 'Звук выключен';
  render();
});
let resumeAfterHelp = false;
function pauseActivity() {
  if (mode === 'snake' && game.state === 'playing') toggleGame();
  if (player.playing) playTune(false);
  render();
}
function showHelp() {
  resumeAfterHelp = player.playing;
  pauseActivity();
  guide.showModal();
}
$('#help').addEventListener('click', showHelp);
$('#close').addEventListener('click', () => guide.close());
guide.addEventListener('click', event => {
  if (event.target === guide) guide.close();
});
guide.addEventListener('close', () => {
  if (resumeAfterHelp && mode === 'tone' && !document.hidden) playTune(true);
  render();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    resumeAfterHelp = false;
    pauseActivity();
    silence();
  } else render();
});

typing.addEventListener('input', () => {
  tap = null;
  remember('draft', typing.value);
  render();
});
typing.addEventListener('click', event => {
  tap = null;
  const box = panel.canvas.getBoundingClientRect();
  const x = (event.clientX - box.left) * 84 / box.width;
  const y = (event.clientY - box.top) * 48 / box.height;
  const row = visibleLines[Math.floor((y - 11) / 9)];
  if (row) {
    const pos = row.find(char => x < char.x)?.pos ?? Math.min(typing.value.length, (row.at(-1)?.pos ?? typing.value.length) + 1);
    typing.setSelectionRange(pos, pos);
  }
  render();
});
for (const event of ['keyup', 'select', 'selectionchange']) {
  typing.addEventListener(event, () => { if (mode === 'sms') render() });
}
document.addEventListener('paste', event => {
  if (mode !== 'sms' || event.target === typing || guide.open) return;
  event.preventDefault();
  tap = null;
  typeText(event.clipboardData.getData('text/plain'));
  render();
});

let tabNavigation = false;
document.addEventListener('pointerdown', () => { tabNavigation = false });
document.addEventListener('keydown', event => {
  if (guide.open || event.isComposing || event.altKey) return;
  const key = event.key, enter = key === 'Enter' || key === ' ';
  if (key === 'Tab') {
    tabNavigation = true;
    return;
  }
  if (event.ctrlKey || event.metaKey) {
    if (mode === 'sms' && event.target !== typing && key.toLowerCase() === 'a') {
      event.preventDefault();
      tap = null;
      typing.select();
      render();
    }
    return;
  }
  if (enter && tabNavigation && event.target !== typing) {
    if (event.target.dataset.key) {
      event.preventDefault();
      keyboardPress(event.target.dataset.key);
    }
    return;
  }
  tabNavigation = false;
  if (key === 'Escape') {
    event.preventDefault();
    goBack();
    return;
  }
  if (mode === 'sms') {
    if (event.target === typing && key !== 'Enter') {
      tap = null;
      return;
    }
    if (key.length === 1) {
      event.preventDefault();
      tap = null;
      typeText(key);
      render();
      return;
    }
    if (key === 'Delete') {
      event.preventDefault();
      tap = null;
      typeText('', typing.selectionStart, Math.max(typing.selectionEnd, typing.selectionStart + 1));
      render();
      return;
    }
  } else if (key === '?' || key === 'F1') {
    event.preventDefault();
    showHelp();
    return;
  }
  let code;
  if (key === 'Backspace' || (mode !== 'sms' && key.toLowerCase() === 'c')) {
    if (mode === 'sms' && !typing.value) { event.preventDefault(); return }
    code = 'back';
  } else if (enter) code = 'ok';
  else if (/^[0-9*#]$/.test(key)) code = key;
  else if (mode === 'snake') {
    code = {ArrowUp:'2', ArrowDown:'8', ArrowLeft:'4', ArrowRight:'6', KeyW:'2', KeyS:'8', KeyA:'4', KeyD:'6'}[event.code] ||
      {ArrowUp:'2', ArrowDown:'8', ArrowLeft:'4', ArrowRight:'6'}[key];
  } else if (key === 'ArrowUp' || key === 'ArrowLeft') code = 'up';
  else if (key === 'ArrowDown' || key === 'ArrowRight') code = 'down';
  if (!code) return;
  event.preventDefault();
  if (event.repeat && (code === 'ok' || mode === 'snake')) return;
  keyboardPress(code);
});

let lastRipple = 0, lastMinute = -1;
function tick(now) {
  if (now - lastRipple >= 120) {
    ripple(now);
    lastRipple = now;
  }
  if (!guide.open) {
    if (mode === 'snake' && game.state === 'playing' && now >= game.next) {
      advanceGame(now);
      render(now);
    } else if (mode === 'tone') {
      const expired = player.showVolume && now >= player.showVolume;
      if (expired) player.showVolume = 0;
      if (player.playing) updateTune(now);
      if (expired || player.playing) render(now);
    } else if (mode === 'sms' && tap && now >= tap.until) {
      tap = null;
      render(now);
    } else if (mode === 'home' && lastMinute !== Math.floor(Date.now() / 60000)) {
      lastMinute = Math.floor(Date.now() / 60000);
      render(now);
    }
  }
  requestAnimationFrame(tick);
}
setMode('home');
requestAnimationFrame(tick);
