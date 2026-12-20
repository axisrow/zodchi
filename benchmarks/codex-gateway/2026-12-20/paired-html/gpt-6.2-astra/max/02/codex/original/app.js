"use strict";

const $ = id => document.getElementById(id);
const appNames = { snake: "Змейка", sms: "SMS", ring: "Рингтон" };
const apps = Object.keys(appNames);
const state = { app: "snake", power: true, menu: false, menuIndex: 0 };
const storage = {
  pending: new Map(),
  read(key, fallback) {
    if (this.pending.has(key)) return this.pending.get(key);
    try {
      const value = localStorage.getItem("signal-lab." + key);
      return value === null ? fallback : JSON.parse(value);
    } catch { return fallback; }
  },
  write(key, value) {
    try {
      localStorage.setItem("signal-lab." + key, JSON.stringify(value));
      this.pending.delete(key);
      return true;
    } catch {
      this.pending.set(key, value);
      return false;
    }
  }
};
const padScore = value => String(value).padStart(3, "0");
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
function announce(text) { $("announcement").textContent = text; }
function buttonLabel(button, icon, label) {
  button.querySelector("use").setAttribute("href", "#i-" + icon);
  button.querySelector("span").textContent = label;
}

// The same five-column character generator drives the LCD and the game artwork.
const glyphs = {
  " ":[0,0,0,0,0,0,0], A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30],
  C:[14,17,16,16,16,17,14], D:[30,17,17,17,17,17,30], E:[31,16,16,30,16,16,31],
  F:[31,16,16,30,16,16,16], G:[14,17,16,23,17,17,14], H:[17,17,17,31,17,17,17],
  I:[31,4,4,4,4,4,31], J:[7,2,2,2,2,18,12], K:[17,18,20,24,20,18,17],
  L:[16,16,16,16,16,16,31], M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17],
  O:[14,17,17,17,17,17,14], P:[30,17,17,30,16,16,16], Q:[14,17,17,17,21,18,13],
  R:[30,17,17,30,20,18,17], S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4],
  U:[17,17,17,17,17,17,14], V:[17,17,17,17,17,10,4], W:[17,17,17,21,21,27,17],
  X:[17,17,10,4,10,17,17], Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
  "0":[14,17,19,21,25,17,14],"1":[4,12,4,4,4,4,14],"2":[14,17,1,6,8,16,31],
  "3":[30,1,1,14,1,1,30],"4":[2,6,10,18,31,2,2],"5":[31,16,16,30,1,1,30],
  "6":[6,8,16,30,17,17,14],"7":[31,1,2,4,8,8,8],"8":[14,17,17,14,17,17,14],
  "9":[14,17,17,15,1,2,12],".":[0,0,0,0,0,0,4],":":[0,0,4,0,0,4,0],
  ",":[0,0,0,0,0,4,8],"!":[4,4,4,4,4,0,4],"?":[14,17,1,2,4,0,4],
  "-":[0,0,0,31,0,0,0],"+":[0,4,4,31,4,4,0],"/":[1,2,2,4,8,8,16],
  "#":[10,10,31,10,31,10,10],"*":[0,21,14,31,14,21,0],"›":[0,8,4,2,4,8,0],
  Б:[31,16,16,30,17,17,30],Г:[31,16,16,16,16,16,16],Д:[6,10,10,10,10,31,17],
  Ё:[10,0,31,16,30,16,31],Ж:[21,21,14,4,14,21,21],З:[14,17,1,6,1,17,14],
  И:[17,17,19,21,25,17,17],Й:[10,4,17,19,21,25,17],Л:[7,9,9,9,9,9,17],
  П:[31,17,17,17,17,17,17],У:[17,17,17,15,1,2,28],Ф:[4,14,21,21,14,4,4],
  Ц:[18,18,18,18,18,31,1],Ч:[17,17,17,15,1,1,1],Ш:[21,21,21,21,21,21,31],
  Щ:[21,21,21,21,21,31,1],Ъ:[24,8,8,14,9,9,14],Ы:[17,17,17,29,21,21,29],
  Ь:[16,16,16,30,17,17,30],Э:[14,17,1,15,1,17,14],Ю:[18,21,21,29,21,21,18],
  Я:[15,17,17,15,5,9,17]
};
for (const [letter, latin] of Object.entries({А:"A",В:"B",Е:"E",К:"K",М:"M",Н:"H",О:"O",Р:"P",С:"C",Т:"T",Х:"X"})) glyphs[letter] = glyphs[latin];

function pixelText(ctx, text, x, y, unit, color, spacing = 1) {
  ctx.fillStyle = color;
  for (const char of String(text).toUpperCase()) {
    const rows = glyphs[char] || glyphs["?"];
    rows.forEach((bits, row) => {
      for (let col = 0; col < 5; col++) {
        if (bits & (16 >> col)) ctx.fillRect(x + col * unit, y + row * unit, unit, unit);
      }
    });
    x += (5 + spacing) * unit;
  }
}
function centeredText(ctx, text, cx, y, color, unit = 1) {
  pixelText(ctx, text, Math.round(cx - (Array.from(text).length * 6 - 1) * unit / 2), y, unit, color);
}

const phoneCanvas = $("phone-body");
const pc = phoneCanvas.getContext("2d");
const modelWidth = 248;
const modelHeight = 548;
let pressedKey = "";
let keyFlashTimer;
const telephoneKeys = [
  { id: "select", x: 118, y: 233, w: 75, h: 26, angle: 0, label: "Центральная клавиша" },
  { id: "clear", x: 60, y: 244, w: 36, h: 24, angle: 28, label: "C — стереть или вернуться" },
  { id: "up", x: 183, y: 231, w: 37, h: 21, angle: -30, label: "Вверх" },
  { id: "down", x: 173, y: 249, w: 37, h: 21, angle: -30, label: "Вниз" }
];
const keyLetters = ["", "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz", "+", "␣", "⇧"];
["1","2","3","4","5","6","7","8","9","*","0","#"].forEach((id, i) => {
  const row = Math.floor(i / 3);
  const col = i % 3;
  telephoneKeys.push({
    id, x: col === 0 ? 56 + row * 1.8 : col === 1 ? 124 : 192 - row * 1.8,
    y: 301 + row * 52 + (col === 1 ? 10 : 0), w: 58 - row * .7, h: 32,
    angle: col === 0 ? 15 - row : col === 2 ? -15 + row : 0,
    label: id + (keyLetters[i] ? " " + keyLetters[i] : ""), letters: keyLetters[i], col
  });
});

function linear(ctx, x1, y1, x2, y2, stops) {
  const fill = ctx.createLinearGradient(x1, y1, x2, y2);
  stops.forEach(([at, color]) => fill.addColorStop(at, color));
  return fill;
}
function shape(ctx, path, fill, stroke, weight = 1) {
  const outline = typeof path === "string" ? new Path2D(path) : path;
  if (fill) { ctx.fillStyle = fill; ctx.fill(outline); }
  if (stroke) { ctx.lineWidth = weight; ctx.strokeStyle = stroke; ctx.stroke(outline); }
}
function line(ctx, path, color, weight) { shape(ctx, path, null, color, weight); }

const outerShell = new Path2D("M123 5 C83 5 56 6 40 13 C18 23 11 48 9 83 C5 140 5 194 12 239 C17 274 20 302 21 340 L24 416 C26 460 27 487 34 507 C41 528 57 536 80 540 Q125 549 167 540 C195 534 210 525 216 506 C223 481 225 421 226 371 C226 325 229 288 235 247 C241 201 243 146 239 88 C237 49 231 26 212 15 C194 5 162 5 123 5 Z");
const frontShell = new Path2D("M122 9 C79 9 53 11 38 19 C20 32 15 57 14 92 C11 152 12 197 19 238 C25 277 28 309 28 346 L31 418 Q33 480 41 502 C48 524 68 533 96 536 Q136 541 165 532 C191 527 204 518 210 499 Q218 463 219 376 Q219 307 228 242 Q239 157 232 86 C230 50 224 31 208 21 C190 9 161 9 122 9 Z");
const fascia = new Path2D("M20 98 C21 76 25 57 35 48 C42 41 50 41 62 45 C78 51 84 54 97 55 Q124 59 152 55 C171 53 182 42 195 42 C209 41 221 52 226 72 C234 103 232 157 227 186 C222 217 210 243 192 261 C172 280 150 289 125 292 C97 291 69 280 49 260 C30 239 23 213 19 184 C16 160 17 123 20 98 Z");
const keyPath = new Path2D("M-29 -4 C-28 -12 -18 -15 -4 -15 C8 -16 21 -15 27 -9 C34 -1 27 8 15 12 C2 18 -16 16 -25 9 C-30 5 -31 0 -29 -4 Z");
const centerKeyPath = new Path2D("M-29 -6 C-27 -13 -18 -15 -9 -13 Q0 -11 9 -13 C20 -15 27 -12 29 -5 C32 7 19 14 2 15 C-14 16 -30 11 -30 0 Z");

function makeGrain() {
  const grain = document.createElement("canvas");
  grain.width = modelWidth * 2;
  grain.height = modelHeight * 2;
  const ctx = grain.getContext("2d");
  const pixels = ctx.createImageData(grain.width, grain.height);
  let seed = 1342;
  for (let i = 0; i < pixels.data.length; i += 4) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const value = seed >>> 24;
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = value;
    pixels.data[i + 3] = 18;
  }
  ctx.putImageData(pixels, 0, 0);
  return grain;
}
const grain = makeGrain();

function drawNumberKey(key) {
  const c = pc;
  c.save();
  c.translate(key.x, key.y);
  c.rotate(key.angle * Math.PI / 180);
  c.scale(key.w / 60, key.h / 32);
  const path = key.col === 1 ? centerKeyPath : keyPath;
  c.save();
  c.translate(.7, 2.6);
  c.scale(1.055, 1.12);
  c.shadowBlur = 3;
  c.shadowColor = "#111824";
  shape(c, path, "#17202f", "#718097", .9);
  c.restore();
  const down = pressedKey === key.id;
  c.translate(0, down ? 2 : 0);
  shape(c, path, linear(c, 0, -16, 3, 17, [[0,"#eceddf"],[.11,"#c6cbd0"],[.7,"#919dad"],[.93,"#697686"],[1,"#4f5c70"]]), "#263246", 1.1);
  c.save();
  c.translate(-.3, -1.65);
  c.scale(.965, .88);
  shape(c, path, linear(c, -5, -17, 3, 16, [[0,"#fffef1"],[.17,"#e8e8db"],[.48,"#d4d7d0"],[.83,"#b7bfc1"],[1,"#a4aeb7"]]), "#e3e5d8", .6);
  c.restore();
  c.fillStyle = "#26303a";
  c.textAlign = "center";
  c.font = (key.id === "*" ? "bold 23px" : "bold 18px") + " Arial, sans-serif";
  c.fillText(key.id === "*" ? "∗" : key.id, -10.5, 5);
  if (key.id === "1") {
    line(c, "M2 4a3 3 0 1 1 3-3v3h7a3 3 0 1 0-3-3v3", "#344150", 1.3);
  } else if (key.id === "0") {
    line(c, "M2 2v3h13V2", "#344150", 1.4);
  } else if (key.id === "#") {
    line(c, "M4 5V1H1l6-6 6 6h-3v4z", "#344150", 1.05);
  } else {
    c.font = key.letters.length > 3 ? "bold 9px Arial" : "bold 10px Arial";
    c.fillText(key.letters, 8, 4.7);
  }
  c.restore();
}

function drawNavKey(x, y, rotation, path, pressed, paint) {
  const c = pc;
  c.save();
  c.translate(x, y);
  c.rotate(rotation * Math.PI / 180);
  c.save();
  c.translate(.8, 2.5);
  c.scale(1.055, 1.07);
  shape(c, path, "#151e2f", "#6f7a8a", 1);
  c.restore();
  c.translate(0, pressed ? 2 : 0);
  shape(c, path, linear(c, -7, -15, 5, 16, [[0,"#f7f8e9"],[.19,"#e1e2d7"],[.57,"#c1c8cc"],[.88,"#9fabb8"],[1,"#758496"]]), "#19283e", .9);
  paint(c);
  c.restore();
}

function drawHandset() {
  const c = pc;
  c.setTransform(phoneCanvas.width / modelWidth, 0, 0, phoneCanvas.height / modelHeight, 0, 0);
  c.clearRect(0, 0, modelWidth, modelHeight);
  c.lineJoin = "round";
  c.lineCap = "round";
  shape(c, outerShell, linear(c, 6, 0, 241, 0, [[0,"#171f30"],[.026,"#69748b"],[.065,"#414e65"],[.2,"#29374f"],[.63,"#253147"],[.91,"#182338"],[.966,"#556179"],[1,"#1b2435"]]), "#252c39", 1.15);
  shape(c, frontShell, linear(c, 13, 0, 237, 7, [[0,"#57657d"],[.033,"#5e6c85"],[.09,"#465672"],[.26,"#3d4c68"],[.59,"#35445f"],[.87,"#303d57"],[.97,"#25324a"],[1,"#202a40"]]), "#7e899855", .9);
  c.save();
  c.clip(frontShell);
  const sheen = c.createRadialGradient(57, 57, 0, 68, 80, 320);
  sheen.addColorStop(0, "#9ca8b82e");
  sheen.addColorStop(1, "#929fb100");
  c.fillStyle = sheen;
  c.fillRect(0, 0, modelWidth, modelHeight);
  c.restore();

  line(c, "M18 127Q13 46 36 25Q55 9 109 10", "#a4acc18a", 1.35);
  line(c, "M37 475Q39 512 58 523Q80 538 128 537Q182 536 200 512", "#192337a8", 1.3);
  line(c, "M42 494Q53 532 109 534", "#8d97aa63", .85);
  // A shallow recess in the top cap holds the three acoustic slots.
  shape(c, "M93 7 Q122 3 150 7 L146 10 Q120 8 97 10 Z", "#273044", "#69768b", .55);
  for (let i = 0; i < 3; i++) {
    const width = [39, 49, 39][i];
    const y = 24 + i * 5.2;
    const start = 124 - width / 2;
    const path = "M" + start + " " + y + " Q124 " + (y - 2.6) + " " + (start + width) + " " + y;
    c.save(); c.translate(0, 1.1);
    line(c, path, "#8c97a580", 3.2);
    c.restore();
    line(c, path, "#17202e", 3);
    line(c, path, "#0e1520", 1.15);
  }

  c.save(); c.translate(.7, 2);
  shape(c, fascia, "#202b3f", "#263044", 2);
  c.restore();
  shape(c, fascia, linear(c, 15, 42, 221, 280, [[0,"#939ca7"],[.09,"#eff0df"],[.21,"#d2d6cf"],[.47,"#c5cbc9"],[.72,"#b6bfc1"],[.92,"#a2acb3"],[1,"#8d99a4"]]), "#dce0d4", .85);
  line(c, "M20 145Q18 74 34 52Q41 41 54 45M194 44Q219 42 227 88", "#f7f8e8bb", 1.6);
  line(c, "M22 179Q25 238 58 263Q93 290 124 289Q171 282 197 255", "#737e8dbb", 1.3);
  // The maker's mark is printed on the flat part of the replaceable fascia.
  c.save();
  c.translate(124, 76.5);
  c.font = "900 17px 'Arial Black', Arial, sans-serif";
  c.scale(79 / c.measureText("NOKIA").width, .96);
  c.textAlign = "center";
  c.fillStyle = "#eff1e4"; c.fillText("NOKIA", 0, .8);
  c.fillStyle = "#283344"; c.fillText("NOKIA", 0, 0);
  c.restore();

  const glassRim = "M34 87 Q124 79 214 87 Q221 88 220 98 L217 181 Q216 197 208 201 Q123 213 40 202 Q32 200 31 189 L28 102 Q27 89 34 87 Z";
  c.save(); c.translate(0, 1.3);
  shape(c, glassRim, "#edf0e3", "#e7ebe1", 1.3);
  c.restore();
  shape(c, glassRim, linear(c, 70, 83, 100, 207, [[0,"#3b454b"],[.07,"#687274"],[.2,"#929b96"],[.84,"#aeb6a6"],[1,"#798477"]]), "#737d7b", .9);
  const glass = "M37 90 Q124 84 210 90 Q216 91 215 99 L212 182 Q212 194 205 197 Q124 206 43 198 Q36 196 36 185 L33 102 Q33 92 37 90 Z";
  shape(c, glass, linear(c, 50, 86, 145, 203, [[0,"#83915e"],[.12,"#a4b77a"],[.43,"#afc181"],[.85,"#a8ba7c"],[1,"#9daa72"]]), "#666e58", 1);
  line(c, "M37 95Q37 90 44 90Q122 84 207 90", "#68734c8c", 2);

  const navBay = "M35 208Q121 224 211 207C211 225 203 242 188 255Q154 284 125 284Q85 280 59 256Q41 239 35 208Z";
  shape(c, navBay, linear(c, 50, 209, 195, 273, [[0,"#59677c"],[.21,"#414f68"],[.65,"#394760"],[1,"#2b374e"]]), "#8b96a3", 1);
  line(c, "M37 208Q121 224 209 207", "#eef0df", 1.5);
  drawNavKey(118, 233, 0, "M-35-5 Q-31-13-20-12 Q0-9 20-12 Q33-14 36-4 Q38 5 24 10 Q0 16-24 10 Q-38 6-35-5Z", pressedKey === "select", ctx => {
    line(ctx, "M-25 -6 Q0 -2 25 -6", "#f5f5e9", 1.6);
    line(ctx, "M-16 0 Q0 3 16 0", "#6584aa", 4);
    line(ctx, "M-15 -1 Q0 2 15 -1", "#394d72", 1.7);
  });
  drawNavKey(60, 244, 28, "M-17-4Q-16-12-5-12Q12-12 17-5Q22 5 12 10Q-3 15-14 7Q-19 4-17-4Z", pressedKey === "clear", ctx => {
    ctx.fillStyle = "#394454"; ctx.textAlign = "center"; ctx.font = "bold 15px Arial"; ctx.fillText("C", 0, 5);
  });
  drawNavKey(178, 240, -30, "M-18-9Q-19-20-7-21Q8-23 15-14Q23-4 18 9Q14 20 0 21Q-13 20-17 10Q-20 1-18-9Z", pressedKey === "up" || pressedKey === "down", ctx => {
    shape(ctx, "M-5-5L0-11L5-5Z M-4 5L1 11L6 5Z", "#526074");
    line(ctx, "M-13 0Q0 3 14 0", "#8592a0", .8);
    line(ctx, "M-12 1Q0 4 14 1", "#e9e9dd", .8);
  });
  for (const key of telephoneKeys.slice(4)) drawNumberKey(key);

  line(c, "M46 499 Q123 521 201 499", "#53627b55", .9);
  c.beginPath(); c.ellipse(124, 511.5, 2.7, 2.05, 0, 0, Math.PI * 2);
  c.fillStyle = "#828b964f"; c.fill();
  c.beginPath(); c.ellipse(124, 510.7, 2.15, 1.65, 0, 0, Math.PI * 2);
  c.fillStyle = "#182234"; c.fill();
  c.save(); c.clip(outerShell);
  c.drawImage(grain, 0, 0, modelWidth, modelHeight);
  c.restore();
}

function flashKey(id) {
  clearTimeout(keyFlashTimer);
  pressedKey = id;
  drawHandset();
  keyFlashTimer = setTimeout(() => { pressedKey = ""; drawHandset(); }, 115);
}
function makePhoneKeyboard() {
  for (const key of telephoneKeys) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "phone-key";
    button.dataset.key = key.id;
    button.title = button.ariaLabel = key.label;
    Object.assign(button.style, {
      left: (key.x - key.w / 2) / modelWidth * 100 + "%",
      top: (key.y - key.h / 2) / modelHeight * 100 + "%",
      width: key.w / modelWidth * 100 + "%", height: key.h / modelHeight * 100 + "%",
      transform: "rotate(" + key.angle + "deg)"
    });
    button.addEventListener("click", () => phoneKey(key.id));
    $("phone-keys").append(button);
  }
  drawHandset();
}

const sound = { enabled: storage.read("sound", true) !== false, ctx: null, master: null };
let storedVolume = Number(storage.read("volume", 60));
const ring = {
  playing: false, elapsed: 0, started: 0, loop: false, frame: 0, voices: [],
  volume: Number.isFinite(storedVolume) ? clamp(storedVolume, 0, 100) : 60
};

function audioReady() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  try {
    if (!sound.ctx) {
      sound.ctx = new Audio();
      sound.master = sound.ctx.createGain();
      sound.master.gain.value = sound.enabled ? 1 : 0;
      sound.master.connect(sound.ctx.destination);
    }
    if (sound.ctx.state === "suspended") sound.ctx.resume().catch(() => {});
    return sound.ctx;
  } catch { return null; }
}
function note(freq, start, duration, level, wave = "triangle", output = sound.master) {
  const ctx = sound.ctx;
  if (!ctx || duration < .01) return null;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.value = freq;
  osc.connect(gain); gain.connect(output);
  const end = start + duration;
  const peak = Math.min(start + .008, start + duration / 3);
  gain.gain.setValueAtTime(.0001, start);
  gain.gain.exponentialRampToValueAtTime(Math.max(.0002, level), peak);
  gain.gain.setValueAtTime(Math.max(.0002, level), Math.max(peak, end - .026));
  gain.gain.exponentialRampToValueAtTime(.0001, end);
  osc.start(start); osc.stop(end + .008);
  osc.onended = () => { osc.disconnect(); gain.disconnect(); };
  return osc;
}
function beep(freq = 740, duration = .048) {
  if (!sound.enabled || !state.power) return;
  const ctx = audioReady();
  if (ctx) note(freq, ctx.currentTime + .005, duration, .065);
}
function updateSoundToggle() {
  const button = $("sound-toggle");
  buttonLabel(button, sound.enabled ? "sound" : "mute", sound.enabled ? "Звук вкл." : "Без звука");
  button.setAttribute("aria-pressed", String(sound.enabled));
  button.setAttribute("aria-label", sound.enabled ? "Выключить звук" : "Включить звук");
}
function toggleSound() {
  sound.enabled = !sound.enabled;
  const ctx = audioReady();
  if (ctx) sound.master.gain.setTargetAtTime(sound.enabled ? 1 : 0, ctx.currentTime, .012);
  if (ring.playing) scheduleTune();
  storage.write("sound", sound.enabled);
  updateSoundToggle();
  if (sound.enabled && !ring.playing) beep(880);
}

const COLS = 28, ROWS = 12;
const directions = { right: [1,0], down: [0,1], left: [-1,0], up: [0,-1] };
const speeds = [365, 295, 226, 164, 112];
const speedNames = ["Низкая", "Неспешная", "Обычная", "Быстрая", "Высокая"];
const game = {
  phase: "ready", body: [], direction: "right", turns: [], food: { x: 19, y: 6 },
  score: 0, best: Math.max(0, Math.floor(Number(storage.read("best", 0)) || 0)),
  speed: clamp(Math.round(Number(storage.read("speed", 2)) || 0), 0, 4), timer: 0
};
function startGame() {
  clearTimeout(game.timer);
  game.body = [{x:10,y:6},{x:9,y:6},{x:8,y:6},{x:7,y:6},{x:6,y:6}];
  game.direction = "right";
  game.turns = [];
  game.food = {x: 19, y: 6};
  game.score = 0;
  game.phase = "running";
  state.menu = false;
  beep(659, .075);
  updateGame();
  game.timer = setTimeout(tickGame, speeds[game.speed]);
}
function pauseGame() {
  if (game.phase !== "running") return;
  clearTimeout(game.timer);
  game.phase = "paused";
  updateGame();
}
function gameAction() {
  if (!state.power) return;
  state.menu = false;
  if (game.phase === "running") { pauseGame(); return; }
  if (game.phase === "paused") {
    game.phase = "running";
    game.turns = [];
    game.timer = setTimeout(tickGame, speeds[game.speed]);
    updateGame();
    return;
  }
  startGame();
}
function turnSnake(direction) {
  if (!state.power || state.app !== "snake" || state.menu) return;
  if (game.phase === "ready") startGame();
  if (game.phase !== "running" || game.turns.length >= 2) return;
  const last = directions[game.turns.at(-1) || game.direction];
  const next = directions[direction];
  if (next[0] * last[0] + next[1] * last[1] === 0) game.turns.push(direction);
}
function placeFood() {
  const cells = new Set(game.body.map(part => part.y * COLS + part.x));
  const free = [];
  for (let i = 0; i < COLS * ROWS; i++) if (!cells.has(i)) free.push(i);
  if (!free.length) { game.phase = "won"; return; }
  const pos = free[Math.floor(Math.random() * free.length)];
  game.food = { x: pos % COLS, y: Math.floor(pos / COLS) };
}
function tickGame() {
  if (game.phase !== "running") return;
  game.direction = game.turns.shift() || game.direction;
  const [dx, dy] = directions[game.direction];
  const head = { x: game.body[0].x + dx, y: game.body[0].y + dy };
  const eating = head.x === game.food.x && head.y === game.food.y;
  const obstacle = eating ? game.body : game.body.slice(0, -1);
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || obstacle.some(p => p.x === head.x && p.y === head.y)) {
    game.phase = "over";
    beep(190, .19);
    announce("Игра окончена. Счёт " + game.score);
    updateGame();
    return;
  }
  game.body.unshift(head);
  if (eating) {
    game.score += 10;
    if (game.score > game.best) {
      game.best = game.score;
      storage.write("best", game.best);
    }
    placeFood();
    beep(1050, .07);
  } else game.body.pop();
  updateGame();
  if (game.phase === "running") game.timer = setTimeout(tickGame, speeds[game.speed]);
}
function changeSpeed(delta) {
  game.speed = clamp(game.speed + delta, 0, speeds.length - 1);
  storage.write("speed", game.speed);
  updateSpeed();
}
function updateSpeed() {
  $("speed-name").textContent = speedNames[game.speed];
  $("speed-down").disabled = game.speed === 0;
  $("speed-up").disabled = game.speed === speeds.length - 1;
  const chart = $("speed-bars");
  chart.replaceChildren();
  for (let i = 0; i < 5; i++) {
    const bar = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    const h = 4 + i * 3;
    bar.setAttribute("x", String(i * 5)); bar.setAttribute("y", String(16 - h));
    bar.setAttribute("width", "3"); bar.setAttribute("height", String(h));
    bar.setAttribute("fill", i <= game.speed ? "#737e5c" : "#d6d9cd");
    chart.append(bar);
  }
}
function updateGame() {
  const labels = {ready:"Начать игру", running:"Пауза", paused:"Продолжить", over:"Сыграть снова", won:"Сыграть снова"};
  const icon = game.phase === "running" ? "pause" : ["over","won"].includes(game.phase) ? "restart" : "play";
  buttonLabel($("game-action"), icon, labels[game.phase]);
  $("game-display").setAttribute("aria-label", labels[game.phase] + " на увеличенном поле");
  $("score").textContent = padScore(game.score);
  $("best").textContent = padScore(game.best);
  $("pause-key").disabled = game.phase !== "running" && game.phase !== "paused";
  paintGame();
  drawLCD();
}

function canvasSurface(canvas) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return null;
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  const width = Math.round(w * ratio), height = Math.round(h * ratio);
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width; canvas.height = height;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(width / w, 0, 0, height / h, 0, 0);
  ctx.clearRect(0, 0, w, h);
  return {ctx, w, h};
}
function drawGrid(ctx, w, h) {
  ctx.fillStyle = linear(ctx, 0, 0, w, h, [[0,"#242b23"],[.58,"#20271f"],[1,"#30372a"]]);
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#b5c29a0b";
  for (let x = 0; x < w; x += 16) ctx.fillRect(x, 0, 1, h);
  for (let y = 0; y < h; y += 16) ctx.fillRect(0, y, w, 1);
  ctx.fillStyle = "#a9ba8b33";
  for (let x = 15; x < w; x += 64) {
    for (let y = 15; y < h; y += 64) {
      ctx.fillRect(x - 1, y, 3, 1); ctx.fillRect(x, y - 1, 1, 3);
    }
  }
  ctx.strokeStyle = "#adb79961";
  ctx.lineWidth = 1;
  for (const [x, y, sx, sy] of [[11,11,1,1],[w-11,11,-1,1],[11,h-11,1,-1],[w-11,h-11,-1,-1]]) {
    ctx.beginPath(); ctx.moveTo(x + sx * 5, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * 5); ctx.stroke();
  }
}
function sprite(ctx, rows, x, y, unit, colors) {
  for (let row = 0; row < rows.length; row++) {
    for (let col = 0; col < rows[row].length; col++) {
      const color = colors[rows[row][col]];
      if (color) { ctx.fillStyle = color; ctx.fillRect(x + col * unit, y + row * unit, unit, unit); }
    }
  }
}
const appleSprite = ["....st..","...st...","..obboo.",".orrrrro","orrhrrro","orrhrrro",".orrrrro","..orooo.","...o.o.."];
const appleColors = { o:"#b74d24", r:"#f57f40", h:"#ffb56e", b:"#73865c", s:"#ccd7a1", t:"#91a76a" };
const posterSpine = [
  [1,16],[2,17],[3,18],[4,18],[5,18],[6,17],[6,16],[6,15],[6,14],[6,13],[7,12],[8,11],[9,11],[10,11],[11,11],
  [12,12],[13,13],[13,14],[13,15],[13,16],[14,17],[15,18],[16,18],[17,18],[18,18],[19,18],[20,17],[21,16],
  [21,15],[21,14],[21,13],[20,12],[19,11],[18,10],[17,9],[16,8],[16,7],[16,6],[17,5],[18,4],[19,4],[20,4],[21,4],[22,4],[23,4]
];
function posterSnake(ctx, x, y, u) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(u, u);
  // Paint the outer silhouette first so adjacent sections have a continuous belly.
  for (let i = 0; i < posterSpine.length; i++) {
    const [cx, cy] = posterSpine[i], size = i < 2 ? i + 1 : 3;
    ctx.fillStyle = "#687d43"; ctx.fillRect(cx, cy + 1, size, size);
  }
  for (let i = 0; i < posterSpine.length; i++) {
    const [cx, cy] = posterSpine[i], size = i < 2 ? i + 1 : 3;
    ctx.fillStyle = "#b8ce86"; ctx.fillRect(cx, cy, size + .005, size + .005);
  }
  for (let i = 3; i < posterSpine.length - 2; i += 3) {
    const [cx, cy] = posterSpine[i];
    ctx.fillStyle = "#889f60"; ctx.fillRect(cx + 1, cy + 1, 1, 1);
    ctx.fillStyle = "#d5e5ad"; ctx.fillRect(cx, cy, 1, 1);
  }
  sprite(ctx, ["..mmmm..",".mhhhhl.","mhhhedeh","mhhhhhhh",".mmmmml."], 22, 2, 1,
    {m:"#93aa68",h:"#c6d99b",l:"#adc381",e:"#eff6d3",d:"#2b3528"});
  ctx.fillStyle = "#ef8b59"; ctx.fillRect(29, 5, 2, .55); ctx.fillRect(30.7, 4.5, 1, .5);
  sprite(ctx, appleSprite, 33, 1, .72, appleColors);
  ctx.restore();
}
function gamePoster(ctx, w, h) {
  const u = Math.min(w * .0092, h * .031);
  const startX = Math.round(w * .069);
  const titleY = Math.round(h * .39 - u * 2);
  pixelText(ctx, "SNAKE", startX, titleY + 2.5, u, "#111b12");
  pixelText(ctx, "SNAKE", startX, titleY, u, "#e1ebbe");
  const numeralX = startX + 30.8 * u;
  ctx.fillStyle = "#ef9155";
  for (const col of [0, 3]) ctx.fillRect(numeralX + col * u, titleY, 1.65 * u, 7 * u);
  const promptUnit = Math.max(.85, u * .23);
  const promptY = titleY + u * 7 + Math.max(12, h * .085);
  shape(ctx, "M" + startX + " " + promptY + "l6 4-6 4z", "#de8954");
  pixelText(ctx, "PRESS START", startX + 13, promptY + .5, promptUnit, "#afbba1");
  const snakeUnit = Math.min(w * .0108, h * .042);
  posterSnake(ctx, w - 39 * snakeUnit - w * .038, (h - 22 * snakeUnit) / 2, snakeUnit);
}

function paintGame() {
  if (state.app !== "snake") return;
  const surface = canvasSurface($("game-canvas"));
  if (!surface) return;
  const {ctx, w, h} = surface;
  drawGrid(ctx, w, h);
  if (game.phase === "ready") { gamePoster(ctx, w, h); return; }
  const size = Math.min((w - 32) / COLS, (h - 18) / ROWS);
  const left = Math.round((w - COLS * size) / 2), top = Math.round((h - ROWS * size) / 2);
  ctx.strokeStyle = "#8b9b705c"; ctx.lineWidth = 1;
  ctx.strokeRect(left - 1.5, top - 1.5, size * COLS + 3, size * ROWS + 3);
  ctx.fillStyle = "#1f291e"; ctx.fillRect(left, top, size * COLS, size * ROWS);
  ctx.fillStyle = "#889c682d";
  for (let x = 0; x < COLS; x++) for (let y = 0; y < ROWS; y++) ctx.fillRect(left + x * size, top + y * size, 1, 1);
  game.body.forEach((cell, index) => {
    const x = left + cell.x * size, y = top + cell.y * size;
    ctx.fillStyle = index ? "#acc781" : "#d4e5ac";
    ctx.fillRect(x, y, size - .65, size - .65);
    ctx.fillStyle = "#78945e";
    ctx.fillRect(x + 1, y + size - 2.5, size - 2.5, 1.5);
    if (!index) {
      const [dx, dy] = directions[game.direction];
      ctx.fillStyle = "#293525";
      ctx.fillRect(x + size * (.44 + .24 * dx - .2 * dy), y + size * (.44 + .24 * dy - .2 * dx), size * .2, size * .2);
    }
  });
  sprite(ctx, appleSprite, left + game.food.x * size, top + game.food.y * size, size / 9, appleColors);
  const message = {paused:"ПАУЗА", over:"ИГРА ОКОНЧЕНА", won:"ПОБЕДА"}[game.phase];
  if (message) {
    ctx.fillStyle = "#162017c9"; ctx.fillRect(left, top, COLS * size, ROWS * size);
    const unit = Math.min(2.5, w / (message.length * 8));
    centeredText(ctx, message, w / 2, h / 2 - 3.5 * unit, "#deebba", unit);
  }
}

function readDrafts(fallback = []) {
  const values = storage.read("drafts", fallback);
  return Array.isArray(values) ? values.filter(item => item && typeof item.id === "string" && typeof item.body === "string" && typeof item.to === "string") : fallback;
}
let drafts = readDrafts();
const lastMessage = storage.read("composer", {}) || {};
const sms = {
  id: typeof lastMessage.id === "string" ? lastMessage.id : null,
  to: String(lastMessage.to || "").slice(0, 60), body: String(lastMessage.body || "").slice(0, 160),
  mode: 0, tap: null, saved: false, listing: false
};
const alphabets = [
  [" ", ".,?!1", "абвг2", "деёжз3", "ийкл4", "мноп5", "рсту6", "фхцч7", "шщъы8", "ьэюя9"],
  [" ", ".,?!1", "abc2", "def3", "ghi4", "jkl5", "mno6", "pqrs7", "tuv8", "wxyz9"]
];
function rememberMessage() {
  storage.write("composer", { id: sms.id, to: sms.to, body: sms.body });
}
function refreshComposer() {
  if (!sms.listing) $("sms-title").textContent = sms.id ? "Редактор SMS" : "Новое SMS";
  $("char-count").textContent = sms.body.length + " / 160";
  $("save-message").disabled = !sms.body.trim() || sms.saved;
  const savedLabel = storage.pending.has("drafts") ? "Сохранено на сеанс" : "Сохранено";
  buttonLabel($("save-message"), sms.saved ? "check" : "save", sms.saved ? savedLabel : "Сохранить черновик");
  $("draft-count").textContent = drafts.length;
  drawLCD();
}
function readComposer(keepTap = false) {
  state.menu = false;
  sms.to = $("recipient").value;
  sms.body = $("message").value;
  sms.saved = false;
  if (!keepTap) sms.tap = null;
  rememberMessage();
  refreshComposer();
}
function fillComposer() {
  $("recipient").value = sms.to;
  $("message").value = sms.body;
  $("message").setSelectionRange(sms.body.length, sms.body.length);
  refreshComposer();
}
function saveMessage() {
  if (!sms.body.trim()) { $("message").focus(); return; }
  sms.tap = null;
  if (!sms.id) sms.id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const item = {id: sms.id, to: sms.to, body: sms.body};
  drafts = [item, ...readDrafts(drafts).filter(draft => draft.id !== sms.id)];
  const persisted = storage.write("drafts", drafts);
  sms.saved = true;
  rememberMessage();
  refreshComposer();
  announce(persisted ? "Черновик сохранён" : "Черновик сохранён до закрытия страницы");
  beep(880, .055);
}
function setDraftList(open) {
  sms.listing = open;
  sms.tap = null;
  $("composer").hidden = open;
  $("drafts-view").hidden = !open;
  $("sms-title").textContent = open ? "Черновики" : sms.id ? "Редактор SMS" : "Новое SMS";
  $("draft-toggle").querySelector("span").textContent = open ? "К сообщению" : "Черновики";
  $("draft-count").hidden = open;
  if (open) renderDraftList();
  drawLCD();
}
function renderDraftList() {
  const list = $("draft-list");
  list.replaceChildren();
  drafts = readDrafts(drafts);
  if (!drafts.length) {
    const empty = document.createElement("p");
    empty.className = "empty-list";
    empty.textContent = "Сохранённых сообщений пока нет.";
    list.append(empty);
  }
  for (const draft of drafts) {
    const row = document.createElement("div");
    row.className = "draft-row";
    const open = document.createElement("button");
    open.type = "button"; open.className = "draft-item";
    const title = document.createElement("strong"), excerpt = document.createElement("span");
    title.textContent = draft.to || "Без получателя"; excerpt.textContent = draft.body;
    open.append(title, excerpt);
    open.addEventListener("click", () => {
      if (sms.body.trim() && !sms.saved && sms.id !== draft.id) saveMessage();
      Object.assign(sms, {id: draft.id, to: draft.to, body: draft.body, saved: true});
      setDraftList(false); rememberMessage(); fillComposer(); $("message").focus();
    });
    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "icon-button";
    remove.setAttribute("aria-label", "Удалить черновик: " + title.textContent);
    remove.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>';
    remove.addEventListener("click", () => {
      drafts = readDrafts(drafts).filter(item => item.id !== draft.id);
      storage.write("drafts", drafts);
      if (sms.id === draft.id) {
        Object.assign(sms, {id:null, body:"", to:"", saved:false});
        rememberMessage(); fillComposer();
      }
      $("draft-count").textContent = drafts.length;
      renderDraftList(); drawLCD(); announce("Черновик удалён");
    });
    row.append(open, remove); list.append(row);
  }
}
function newMessage() {
  if (sms.body.trim() && !sms.saved) saveMessage();
  Object.assign(sms, {id:null, to:"", body:"", saved:false, tap:null});
  setDraftList(false); rememberMessage(); fillComposer(); $("message").focus();
}
function insertMessage(text, start, end, keepTap = false) {
  const field = $("message");
  if (sms.listing) setDraftList(false);
  start = start ?? field.selectionStart;
  end = end ?? field.selectionEnd;
  const room = 160 - field.value.length + end - start;
  if (text && room <= 0) return false;
  field.setRangeText(text.slice(0, room), start, end, "end");
  readComposer(keepTap);
  return true;
}
function typeDigit(key) {
  if (sms.listing) setDraftList(false);
  if (sms.mode === 2 || key === "0") {
    insertMessage(sms.mode === 2 ? key : " ");
    return;
  }
  const choices = alphabets[sms.mode][Number(key)];
  const now = performance.now(), field = $("message");
  const cycle = sms.tap && sms.tap.key === key && now - sms.tap.time < 900 &&
    field.selectionStart === sms.tap.start + 1 && field.selectionStart === field.selectionEnd;
  const index = cycle ? (sms.tap.index + 1) % choices.length : 0;
  const start = cycle ? sms.tap.start : field.selectionStart;
  if (insertMessage(choices[index], start, cycle ? start + 1 : field.selectionEnd, true)) {
    sms.tap = {key, index, start, time: now};
  }
}
function eraseCharacter() {
  const field = $("message");
  let start = field.selectionStart;
  if (start === field.selectionEnd && start) {
    const prior = Array.from(field.value.slice(0, start)).pop();
    start -= prior.length;
  }
  insertMessage("", start, field.selectionEnd);
}

// The handset's monophonic tune. Durations are in quarter-note beats.
const scoreNotes = [
  [88,.5],[86,.5],[78,1],[80,1],[85,.5],[83,.5],[74,1],[76,1],
  [83,.5],[81,.5],[73,1],[76,1],[81,2]
];
const beatLength = 60 / 144;
let tuneLength = 0;
const melody = scoreNotes.map(([midi, beats]) => {
  const duration = beats * beatLength;
  const note = { midi, hz: 440 * 2 ** ((midi - 69) / 12), start: tuneLength, duration };
  tuneLength += duration;
  return note;
});
const noteNames = ["C","C#","D","D#","E","F","F#","G","G#","A","A#","B"];
function pitchName(n) { return noteNames[n.midi % 12] + (Math.floor(n.midi / 12) - 1); }
function position() { return ring.playing ? clamp((performance.now() - ring.started) / 1000, 0, tuneLength) : ring.elapsed; }
function currentNote(at) { return melody.find(n => at < n.start + n.duration) || melody.at(-1); }
function stopVoices() {
  for (const voice of ring.voices) { try { voice.stop(); } catch { /* Already released. */ } }
  ring.voices = [];
}
function scheduleTune() {
  stopVoices();
  if (!sound.enabled || !ring.playing) return;
  const ctx = audioReady();
  if (!ctx) return;
  if (!ring.analyser) {
    ring.analyser = ctx.createAnalyser();
    ring.analyser.fftSize = 2048;
    ring.analyser.smoothingTimeConstant = .63;
    ring.analyser.minDecibels = -88;
    ring.analyser.maxDecibels = -29;
    ring.bus = ctx.createGain();
    ring.bus.gain.value = ring.volume / 100;
    ring.analyser.connect(ring.bus);
    ring.bus.connect(sound.master);
    ring.bins = new Uint8Array(ring.analyser.frequencyBinCount);
  }
  ring.bus.gain.setTargetAtTime(ring.volume / 100, ctx.currentTime, .008);
  const offset = position();
  for (const n of melody) {
    const end = n.start + n.duration * .91;
    if (end <= offset) continue;
    const start = Math.max(n.start, offset);
    const voice = note(n.hz, ctx.currentTime + .012 + start - offset, end - start, .09, "square", ring.analyser);
    if (voice) ring.voices.push(voice);
  }
}
function updateRingButton() {
  buttonLabel($("ring-action"), ring.playing ? "pause" : "play", ring.playing ? "Пауза" : ring.elapsed > .01 && ring.elapsed < tuneLength ? "Продолжить" : "Воспроизвести");
}
function ringFrame() {
  if (!ring.playing) return;
  if (position() >= tuneLength) {
    if (ring.loop) {
      ring.elapsed = 0;
      ring.started = performance.now();
      scheduleTune();
    } else { pauseTune(); return; }
  }
  refreshRing();
  ring.frame = requestAnimationFrame(ringFrame);
}
function playTune() {
  if (!state.power) return;
  if (ring.playing) { pauseTune(); return; }
  if (ring.elapsed >= tuneLength - .005) ring.elapsed = 0;
  state.menu = false;
  ring.started = performance.now() - ring.elapsed * 1000;
  ring.playing = true;
  scheduleTune();
  updateRingButton();
  ringFrame();
}
function pauseTune() {
  if (!ring.playing) return;
  ring.elapsed = position();
  ring.playing = false;
  cancelAnimationFrame(ring.frame);
  stopVoices(); updateRingButton(); refreshRing();
}
function seekTune(fraction) {
  ring.elapsed = clamp(fraction, 0, 1) * tuneLength;
  if (ring.playing) {
    ring.started = performance.now() - ring.elapsed * 1000;
    scheduleTune();
  }
  updateRingButton(); refreshRing();
}
function setVolume(value) {
  ring.volume = clamp(Number(value), 0, 100);
  if (ring.bus) ring.bus.gain.setTargetAtTime(ring.volume / 100, sound.ctx.currentTime, .012);
  $("volume").value = ring.volume;
  $("volume").style.setProperty("--fill", ring.volume + "%");
  $("volume-value").textContent = ring.volume + "%";
  storage.write("volume", ring.volume);
}
function spectrum(count, at) {
  const n = currentNote(at);
  if (ring.playing && ring.analyser && sound.enabled && sound.ctx.state === "running") {
    ring.analyser.getByteFrequencyData(ring.bins);
    const step = sound.ctx.sampleRate / ring.analyser.fftSize;
    return Array.from({length: count}, (_, i) => {
      const lo = Math.floor(190 * 48 ** (i / count) / step);
      const hi = Math.ceil(190 * 48 ** ((i + 1) / count) / step);
      let max = 0;
      for (let bin = lo; bin <= Math.min(hi, ring.bins.length - 1); bin++) max = Math.max(max, ring.bins[bin]);
      return max / 255;
    });
  }
  // With the speaker disabled, display the harmonic spectrum of the same score.
  return Array.from({length: count}, (_, i) => {
    const freq = 190 * 48 ** ((i + .5) / count);
    const hz = ring.playing ? n.hz : 540;
    let volume = 0;
    for (const h of [1,3,5,7,9,11]) {
      const delta = Math.log2(freq / (hz * h));
      volume += Math.exp(-delta * delta * (ring.playing ? 45 : 9)) / Math.sqrt(h);
    }
    const gate = ring.playing ? clamp((n.duration * .94 - at + n.start) / .025, 0, 1) : .8;
    return clamp(volume * gate + (ring.playing ? 0 : .055), 0, 1);
  });
}
function paintRing() {
  if (state.app !== "ring") return;
  const surface = canvasSurface($("ring-canvas"));
  if (!surface) return;
  const {ctx, w, h} = surface;
  drawGrid(ctx, w, h);
  const at = position(), n = currentNote(at);
  pixelText(ctx, "SPECTRUM", 22, 18, 1, "#bdcba8");
  const info = ring.playing ? pitchName(n) + " / " + Math.round(n.hz) + " HZ" : "NOKIA TUNE";
  pixelText(ctx, info, w - 23 - info.length * 6, 18, 1, "#c2cfb0");
  const count = 44, bars = spectrum(count, at), pitch = (w - 44) / count;
  const bottom = h - 26, steps = Math.max(6, Math.floor((h - 58) / 5));
  bars.forEach((v, i) => {
    const lit = Math.round(v * steps);
    for (let j = 0; j < steps; j++) {
      ctx.fillStyle = j >= lit ? "#899d6d16" : j === lit - 1 && ring.playing ? "#f29658" : j / steps > .62 ? "#cee2a5" : "#a2bd7a";
      ctx.fillRect(22 + i * pitch, bottom - j * 5, Math.max(2, pitch - 2), 3);
    }
  });
  ctx.fillStyle = "#97a68b";
  ctx.font = "9px monospace"; ctx.textAlign = "left"; ctx.fillText("190 Hz", 22, h - 10);
  ctx.textAlign = "right"; ctx.fillText("9 kHz", w - 22, h - 10);
  ctx.textAlign = "left";
}
function refreshRing() {
  const at = position(), percent = at / tuneLength;
  $("ring-position").value = Math.round(percent * 1000);
  $("ring-position").style.setProperty("--fill", percent * 100 + "%");
  const sec = at >= tuneLength ? Math.ceil(tuneLength) : Math.floor(at);
  $("elapsed").textContent = "0:" + String(sec).padStart(2, "0");
  $("duration").textContent = "0:" + String(Math.ceil(tuneLength)).padStart(2, "0");
  paintRing(); drawLCD();
}

const lcd = $("lcd").getContext("2d");
const ink = "#2c3925", lcdPaper = "#a9bd7a";
function lcdStatus(title) {
  lcd.fillStyle = ink;
  for (let i = 0; i < 4; i++) lcd.fillRect(i * 3, 6 - i * 2, 2, 1 + i * 2);
  centeredText(lcd, title, 42, 0, ink);
  lcd.fillRect(71, 1, 11, 6); lcd.clearRect(72, 2, 9, 4);
  lcd.fillRect(82, 3, 2, 2);
  for (let i = 0; i < 3; i++) lcd.fillRect(73 + i * 3, 3, 2, 2);
}
function softLabel(text) {
  lcd.fillStyle = "#63774c";
  lcd.fillRect(0, 38, 84, 1);
  centeredText(lcd, text, 42, 40, ink);
}
function drawSnakeLCD() {
  if (game.phase === "ready") {
    const now = new Date();
    lcdStatus(String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0"));
    centeredText(lcd, "Змейка II", 42, 11, ink);
    const snake = [[0,2],[1,2],[2,2],[2,1],[2,0],[3,0],[4,0],[5,0],[5,1],[5,2],[6,2],[7,2],[8,2],[8,1],[8,0],[9,0],[10,0],[11,0]];
    lcd.fillStyle = ink;
    for (const [x,y] of snake) lcd.fillRect(13 + x * 3, 24 + y * 3, 3, 3);
    lcd.fillRect(46, 23, 5, 4); lcd.clearRect(49, 23, 1, 1);
    sprite(lcd, [".o..","..o.",".ooo","oooo",".oo."], 64, 21, 1, {o:ink});
    softLabel("Играть");
    return;
  }
  pixelText(lcd, padScore(game.score), 1, 0, 1, ink);
  const rec = "R " + padScore(game.best);
  pixelText(lcd, rec, 84 - rec.length * 6, 0, 1, ink);
  lcd.fillStyle = "#6a7b51"; lcd.fillRect(0, 9, 84, 1); lcd.fillRect(0, 47, 84, 1);
  lcd.fillStyle = ink;
  game.body.forEach((p, index) => {
    const x = p.x * 3, y = 11 + p.y * 3;
    lcd.fillRect(x, y, 3, 3);
    if (!index) lcd.clearRect(x + 1, y + 1, 1, 1);
    else lcd.clearRect(x, y, 1, 1);
  });
  const ax = game.food.x * 3, ay = 11 + game.food.y * 3;
  lcd.fillRect(ax + 1, ay, 1, 3); lcd.fillRect(ax, ay + 1, 3, 2);
  const label = {paused:"Пауза", over:"Конец игры", won:"Победа"}[game.phase];
  if (label) {
    const width = label.length * 6 + 8;
    const left = Math.floor((84 - width) / 2);
    lcd.fillStyle = ink; lcd.fillRect(left, 19, width, 16);
    lcd.fillStyle = lcdPaper; lcd.fillRect(left + 1, 20, width - 2, 14);
    centeredText(lcd, label, 42, 23, ink);
  }
}
function drawSmsLCD() {
  if (sms.listing) {
    lcdStatus("SMS");
    centeredText(lcd, "Черновики", 42, 14, ink);
    centeredText(lcd, String(drafts.length), 42, 25, ink);
    softLabel("Назад");
    return;
  }
  pixelText(lcd, ["АБВ","ABC","123"][sms.mode], 0, 0, 1, ink);
  const counter = sms.body.length + "/160";
  pixelText(lcd, counter, 85 - counter.length * 6, 0, 1, ink);
  lcd.fillStyle = "#6a7b51"; lcd.fillRect(0, 9, 84, 1);
  const lines = [""];
  let cursorLine = 0, cursorColumn = 0, position = 0;
  const caret = $("message").selectionEnd ?? sms.body.length;
  for (const char of sms.body) {
    if (char === "\n") { lines.push(""); }
    else {
      if (lines.at(-1).length >= 14) lines.push("");
      lines[lines.length - 1] += char;
    }
    position += char.length;
    if (position <= caret) {
      cursorLine = lines.length - 1; cursorColumn = lines.at(-1).length;
    }
  }
  const first = Math.max(0, cursorLine - 2);
  lines.slice(first, first + 3).forEach((line, i) => pixelText(lcd, line, 0, 11 + i * 9, 1, ink));
  lcd.fillStyle = ink; lcd.fillRect(Math.min(83, cursorColumn * 6), 11 + (cursorLine - first) * 9, 1, 7);
  softLabel(sms.saved ? "Сохранено" : "Сохранить");
}
function drawRingLCD() {
  lcdStatus("Мелодия");
  centeredText(lcd, "Nokia Tune", 42, 11, ink);
  const values = spectrum(19, position());
  lcd.fillStyle = ink;
  values.forEach((level, i) => {
    const height = Math.max(1, Math.round(level * 14));
    lcd.fillRect(4 + i * 4, 36 - height, 3, height);
  });
  softLabel(ring.playing ? "Пауза" : "Слушать");
}
function drawLCD() {
  lcd.clearRect(0, 0, 84, 48);
  if (!state.power) return;
  if (state.menu) {
    lcdStatus("Меню");
    apps.forEach((name, i) => {
      const selected = i === state.menuIndex;
      if (selected) { lcd.fillStyle = ink; lcd.fillRect(0, 10 + i * 9, 84, 9); }
      pixelText(lcd, (selected ? "›" : " ") + appNames[name], 2, 11 + i * 9, 1, selected ? lcdPaper : ink);
    });
    softLabel("Выбрать");
  } else if (state.app === "snake") drawSnakeLCD();
  else if (state.app === "sms") drawSmsLCD();
  else drawRingLCD();
}

function selectApp(name) {
  if (!apps.includes(name)) return;
  if (name !== state.app) {
    pauseGame(); pauseTune(); sms.tap = null;
  }
  state.app = name; state.menu = false; state.menuIndex = apps.indexOf(name);
  for (const item of apps) {
    const selected = item === name, tab = $("tab-" + item);
    tab.setAttribute("aria-selected", String(selected)); tab.tabIndex = selected ? 0 : -1;
    $("panel-" + item).hidden = !selected;
  }
  if (name === "snake") updateGame();
  if (name === "sms") { setDraftList(false); refreshComposer(); }
  if (name === "ring") { updateRingButton(); refreshRing(); }
  drawLCD();
}
function togglePower() {
  if (state.power) { pauseGame(); pauseTune(); }
  state.power = !state.power;
  state.menu = false; sms.tap = null;
  const button = $("power-toggle");
  button.setAttribute("aria-pressed", String(state.power));
  button.setAttribute("aria-label", state.power ? "Выключить телефон" : "Включить телефон");
  button.querySelector(".power-text").textContent = state.power ? "Включён" : "Выключен";
  $("off-overlay").hidden = state.power;
  for (const name of apps) $("panel-" + name).inert = !state.power;
  $("phone-keys").inert = !state.power;
  if (state.power) beep(880, .09);
  announce(state.power ? "Телефон включён" : "Телефон выключен");
  drawLCD();
}
function openMenu() {
  pauseGame(); pauseTune();
  sms.tap = null; state.menu = true; state.menuIndex = apps.indexOf(state.app);
  drawLCD();
}
function menuMove(delta) {
  state.menuIndex = (state.menuIndex + delta + apps.length) % apps.length;
  drawLCD();
}
function phoneKey(key) {
  if (!state.power) return;
  flashKey(key);
  if (key !== "select" && !ring.playing) beep(660 + (Number(key) || 0) * 31, .035);
  if (state.menu) {
    if (["up","2","4"].includes(key)) menuMove(-1);
    else if (["down","8","6"].includes(key)) menuMove(1);
    else if (key === "select" || key === "5") selectApp(apps[state.menuIndex]);
    else if (key === "clear" || key === "*") { state.menu = false; drawLCD(); }
    return;
  }
  if (key === "*") { openMenu(); return; }
  if (state.app === "snake") {
    if (key === "select" || key === "5") gameAction();
    else if (key === "clear") {
      if (game.phase === "running") pauseGame(); else openMenu();
    } else {
      const dir = {"2":"up","4":"left","6":"right","8":"down",up:"up",down:"down"}[key];
      if (dir) turnSnake(dir);
    }
  } else if (state.app === "sms") {
    if (/^\d$/.test(key)) typeDigit(key);
    else if (key === "#") { sms.mode = (sms.mode + 1) % 3; sms.tap = null; drawLCD(); }
    else if (key === "clear") {
      if (sms.listing) setDraftList(false);
      else if (sms.body) eraseCharacter();
      else openMenu();
    } else if (key === "select") {
      if (sms.listing) setDraftList(false); else saveMessage();
    } else if (key === "up" || key === "down") {
      const index = clamp($("message").selectionEnd + (key === "up" ? -1 : 1), 0, sms.body.length);
      $("message").setSelectionRange(index, index);
      sms.tap = null; drawLCD();
    }
  } else if (key === "select" || key === "5") playTune();
  else if (key === "up" || key === "2") setVolume(ring.volume + 10);
  else if (key === "down" || key === "8") setVolume(ring.volume - 10);
  else if (key === "4" || key === "6") seekTune(position() / tuneLength + (key === "4" ? -.1 : .1));
  else if (key === "clear") openMenu();
}

function onKeyboard(event) {
  if ($("help-dialog").open || event.isComposing || event.altKey || event.metaKey || event.ctrlKey) return;
  const target = event.target instanceof Element ? event.target : document.activeElement || document.body;
  const key = event.key;
  if (target.closest("input, textarea, [contenteditable=true]")) return;
  const tab = target.closest('[role="tab"]');
  if (tab && ["ArrowRight","ArrowLeft","Home","End"].includes(key)) {
    event.preventDefault();
    let index = apps.indexOf(tab.dataset.app);
    if (key === "Home") index = 0;
    else if (key === "End") index = apps.length - 1;
    else index = (index + (key === "ArrowRight" ? 1 : -1) + apps.length) % apps.length;
    selectApp(apps[index]); $("tab-" + apps[index]).focus();
    return;
  }
  if (!state.power) return;
  if ((key === "Enter" || key === " ") && target.closest("button, a")) return;
  if (event.repeat && ["Enter"," ","Escape","*","#"].includes(key)) { event.preventDefault(); return; }
  const arrow = {ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right"}[key];
  if (key === "Escape") {
    if (state.menu) { state.menu = false; drawLCD(); } else openMenu();
  } else if (arrow) {
    if (state.menu) menuMove(arrow === "up" || arrow === "left" ? -1 : 1);
    else if (state.app === "snake") {
      flashKey({up:"2",down:"8",left:"4",right:"6"}[arrow]);
      turnSnake(arrow);
    } else if (state.app === "ring") {
      if (arrow === "up" || arrow === "down") setVolume(ring.volume + (arrow === "up" ? 5 : -5));
      else seekTune(position() / tuneLength + (arrow === "left" ? -.05 : .05));
    } else phoneKey(arrow === "left" || arrow === "up" ? "up" : "down");
  } else if (key === "Enter" || key === " " && state.app !== "sms") phoneKey("select");
  else if (key === "Backspace") phoneKey("clear");
  else if (/^[0-9*#]$/.test(key)) phoneKey(key);
  else if (key.toLowerCase() === "c" && state.app !== "sms") phoneKey("clear");
  else if (state.app === "sms" && !state.menu && !sms.listing && key.length === 1) insertMessage(key);
  else return;
  event.preventDefault();
}

function bindControls() {
  document.querySelectorAll(".app-tab").forEach(button => button.addEventListener("click", () => selectApp(button.dataset.app)));
  $("sound-toggle").addEventListener("click", toggleSound);
  $("power-toggle").addEventListener("click", togglePower);
  $("power-on").addEventListener("click", () => { togglePower(); $("power-toggle").focus(); });
  $("game-action").addEventListener("click", gameAction);
  $("pause-key").addEventListener("click", () => {
    if (game.phase === "running" || game.phase === "paused") gameAction();
  });
  $("speed-down").addEventListener("click", () => changeSpeed(-1));
  $("speed-up").addEventListener("click", () => changeSpeed(1));
  document.querySelectorAll("[data-dir]").forEach(button => button.addEventListener("click", () => turnSnake(button.dataset.dir)));

  const board = $("game-display");
  let pointer = null, swiped = false;
  board.addEventListener("pointerdown", event => {
    pointer = {x:event.clientX, y:event.clientY};
    swiped = false;
    board.setPointerCapture(event.pointerId);
  });
  board.addEventListener("pointermove", event => {
    if (!pointer) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 14) return;
    swiped = true;
    turnSnake(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
    pointer = {x:event.clientX, y:event.clientY};
  });
  board.addEventListener("pointerup", () => { pointer = null; });
  board.addEventListener("pointercancel", () => { pointer = null; });
  board.addEventListener("click", event => { if (!swiped || event.detail === 0) gameAction(); swiped = false; });

  $("recipient").addEventListener("input", () => readComposer());
  $("message").addEventListener("input", () => readComposer());
  $("message").addEventListener("select", drawLCD);
  $("message").addEventListener("click", () => { sms.tap = null; drawLCD(); });
  $("message").addEventListener("keyup", drawLCD);
  $("save-message").addEventListener("click", saveMessage);
  $("draft-toggle").addEventListener("click", () => setDraftList(!sms.listing));
  $("new-message").addEventListener("click", newMessage);
  $("ring-action").addEventListener("click", playTune);
  $("ring-position").addEventListener("input", event => seekTune(Number(event.target.value) / 1000));
  $("volume").addEventListener("input", event => setVolume(event.target.value));
  $("loop-toggle").addEventListener("click", () => {
    ring.loop = !ring.loop; $("loop-toggle").setAttribute("aria-pressed", String(ring.loop));
  });
  const help = $("help-dialog");
  $("open-help").addEventListener("click", () => { pauseGame(); pauseTune(); help.showModal(); });
  $("close-help").addEventListener("click", () => help.close());
  help.addEventListener("click", event => {
    if (event.target !== help) return;
    const rect = help.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) help.close();
  });
  document.addEventListener("keydown", onKeyboard);
  document.addEventListener("visibilitychange", () => { if (document.hidden) { pauseGame(); pauseTune(); } });
  window.addEventListener("storage", event => {
    if (event.key === "signal-lab.drafts") {
      drafts = readDrafts();
      $("draft-count").textContent = drafts.length;
      if (sms.listing) renderDraftList();
    } else if (event.key === "signal-lab.best") {
      game.best = Math.max(game.best, Number(storage.read("best", 0)) || 0);
      $("best").textContent = padScore(game.best);
    }
  });
  const resize = new ResizeObserver(() => { paintGame(); paintRing(); });
  resize.observe($("game-display")); resize.observe($("ring-canvas"));
  setInterval(() => { if (state.power && state.app === "snake" && game.phase === "ready" && !document.hidden) drawLCD(); }, 10000);
}

makePhoneKeyboard();
fillComposer();
updateSoundToggle();
updateSpeed();
setVolume(ring.volume);
bindControls();
selectApp("snake");
