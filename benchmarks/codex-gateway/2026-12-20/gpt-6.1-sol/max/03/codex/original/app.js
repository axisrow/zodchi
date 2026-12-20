"use strict";

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const storage = {
  get(key, fallback) {
    try { const value = localStorage.getItem(`retro3310:${key}`); return value === null ? fallback : JSON.parse(value); }
    catch { return fallback; }
  },
  set(key, value) { try { localStorage.setItem(`retro3310:${key}`, JSON.stringify(value)); } catch { /* The phone also works with storage disabled. */ } }
};

const screen = $("#phone-screen");
const ctx = screen.getContext("2d");
const LCD = "#a8b97b";
const PIXEL = "#344327";
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let mode = "snake";
let powered = true;
let soundEnabled = false;
let toastTimer;

// Original 5 × 7 bitmap alphabet keeps every screen element on the pixel grid.
const glyphs = {
  " ": "00000/00000/00000/00000/00000/00000/00000",
  A:"01110/10001/10001/11111/10001/10001/10001", B:"11110/10001/10001/11110/10001/10001/11110",
  C:"01111/10000/10000/10000/10000/10000/01111", D:"11110/10001/10001/10001/10001/10001/11110",
  E:"11111/10000/10000/11110/10000/10000/11111", F:"11111/10000/10000/11110/10000/10000/10000",
  G:"01111/10000/10000/10111/10001/10001/01110", H:"10001/10001/10001/11111/10001/10001/10001",
  I:"11111/00100/00100/00100/00100/00100/11111", J:"00111/00010/00010/00010/10010/10010/01100",
  K:"10001/10010/10100/11000/10100/10010/10001", L:"10000/10000/10000/10000/10000/10000/11111",
  M:"10001/11011/10101/10101/10001/10001/10001", N:"10001/11001/10101/10011/10001/10001/10001",
  O:"01110/10001/10001/10001/10001/10001/01110", P:"11110/10001/10001/11110/10000/10000/10000",
  Q:"01110/10001/10001/10001/10101/10010/01101", R:"11110/10001/10001/11110/10100/10010/10001",
  S:"01111/10000/10000/01110/00001/00001/11110", T:"11111/00100/00100/00100/00100/00100/00100",
  U:"10001/10001/10001/10001/10001/10001/01110", V:"10001/10001/10001/10001/10001/01010/00100",
  W:"10001/10001/10001/10101/10101/10101/01010", X:"10001/10001/01010/00100/01010/10001/10001",
  Y:"10001/10001/01010/00100/00100/00100/00100", Z:"11111/00001/00010/00100/01000/10000/11111",
  "0":"01110/10001/10011/10101/11001/10001/01110", "1":"00100/01100/00100/00100/00100/00100/01110",
  "2":"01110/10001/00001/00010/00100/01000/11111", "3":"11110/00001/00001/01110/00001/00001/11110",
  "4":"00010/00110/01010/10010/11111/00010/00010", "5":"11111/10000/10000/11110/00001/00001/11110",
  "6":"01110/10000/10000/11110/10001/10001/01110", "7":"11111/00001/00010/00100/01000/01000/01000",
  "8":"01110/10001/10001/01110/10001/10001/01110", "9":"01110/10001/10001/01111/00001/00001/01110",
  ".":"00000/00000/00000/00000/00000/00110/00110", ",":"00000/00000/00000/00000/00110/00110/00100",
  ":":"00000/00110/00110/00000/00110/00110/00000", ";":"00000/00110/00110/00000/00110/00110/00100",
  "!":"00100/00100/00100/00100/00100/00000/00100", "?":"01110/10001/00001/00010/00100/00000/00100",
  "-":"00000/00000/00000/11111/00000/00000/00000", "_":"00000/00000/00000/00000/00000/00000/11111",
  "/":"00001/00001/00010/00100/01000/10000/10000", "\\":"10000/10000/01000/00100/00010/00001/00001",
  "(":"00010/00100/01000/01000/01000/00100/00010", ")":"01000/00100/00010/00010/00010/00100/01000",
  "+":"00000/00100/00100/11111/00100/00100/00000", "=":"00000/00000/11111/00000/11111/00000/00000",
  "#":"01010/01010/11111/01010/11111/01010/01010", "*":"00000/10101/01110/11111/01110/10101/00000",
  "@":"01110/10001/10111/10101/10111/10000/01110", "'":"00100/00100/00000/00000/00000/00000/00000",
  '"':"01010/01010/00000/00000/00000/00000/00000", "%":"11001/11010/00010/00100/01000/01011/10011",
  "♥":"00000/01010/11111/11111/01110/00100/00000",
  Б:"11111/10000/10000/11110/10001/10001/11110", Г:"11111/10000/10000/10000/10000/10000/10000",
  Д:"00110/01010/01010/01010/01010/11111/10001", Ж:"10101/10101/01110/00100/01110/10101/10101",
  З:"01110/10001/00001/00110/00001/10001/01110", И:"10001/10001/10011/10101/11001/10001/10001",
  Й:"01010/00100/10001/10011/10101/11001/10001", Л:"00111/01001/01001/01001/01001/01001/10001",
  П:"11111/10001/10001/10001/10001/10001/10001", У:"10001/10001/10001/01111/00001/10001/01110",
  Ф:"00100/01110/10101/10101/10101/01110/00100", Ц:"10010/10010/10010/10010/10010/11111/00001",
  Ч:"10001/10001/10001/01111/00001/00001/00001", Ш:"10101/10101/10101/10101/10101/10101/11111",
  Щ:"10101/10101/10101/10101/10101/11111/00001", Ъ:"11000/01000/01000/01110/01001/01001/01110",
  Ы:"10001/10001/10001/11101/10101/10101/11101", Ь:"10000/10000/10000/11110/10001/10001/11110",
  Э:"01110/10001/00001/00111/00001/10001/01110", Ю:"10010/10101/10101/11101/10101/10101/10010",
  Я:"01111/10001/10001/01111/00101/01001/10001", Ё:"01010/00000/11111/10000/11110/10000/11111"
};
Object.entries({А:"A",В:"B",Е:"E",К:"K",М:"M",Н:"H",О:"O",Р:"P",С:"C",Т:"T",Х:"X"}).forEach(([ru, en]) => { glyphs[ru] = glyphs[en]; });
const bitmaps = Object.fromEntries(Object.entries(glyphs).map(([char, rows]) => [char, rows.split("/")]));

function pixelText(text, x, y, scale = 1, align = "left", color = PIXEL) {
  const chars = Array.from(String(text), char => char.toUpperCase());
  const width = chars.length * 6 * scale - scale;
  if (align === "center") x -= Math.floor(width / 2);
  if (align === "right") x -= width;
  ctx.fillStyle = color;
  chars.forEach((char, index) => {
    const bitmap = bitmaps[char] || bitmaps["?"];
    bitmap.forEach((row, py) => {
      for (let px = 0; px < 5; px++) if (row[px] === "1") ctx.fillRect(Math.round(x) + index * 6 * scale + px * scale, y + py * scale, scale, scale);
    });
  });
}

function pixelLine(x, y, width, height = 1) { ctx.fillStyle = PIXEL; ctx.fillRect(x, y, width, height); }
function pixelBox(x, y, width, height) {
  pixelLine(x, y, width); pixelLine(x, y + height - 1, width); pixelLine(x, y, 1, height); pixelLine(x + width - 1, y, 1, height);
}
function toast(message) {
  clearTimeout(toastTimer);
  $("#toast").textContent = message;
  $("#toast").classList.add("visible");
  toastTimer = setTimeout(() => $("#toast").classList.remove("visible"), 3200);
}

// Audio is generated locally. A short envelope softens the original buzzer sound.
let audioContext = null;
let masterGain = null;
const activeVoices = new Set();
function getAudio() {
  if (audioContext) return audioContext;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  try {
    audioContext = new Audio();
    masterGain = audioContext.createGain();
    const filter = audioContext.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 3500;
    masterGain.gain.value = soundEnabled ? 0.17 : 0;
    masterGain.connect(filter); filter.connect(audioContext.destination);
    return audioContext;
  } catch { audioContext = null; return null; }
}
function updateSoundUI() {
  $("#sound-toggle").setAttribute("aria-pressed", String(soundEnabled));
  $("#sound-toggle").title = soundEnabled ? "Выключить звук" : "Включить звук";
  $("#sound-icon").setAttribute("href", soundEnabled ? "#i-sound" : "#i-muted");
  $("#sound-label").textContent = soundEnabled ? "Звук вкл." : "Звук выкл.";
}
async function setSound(enabled) {
  if (enabled) {
    const audio = getAudio();
    if (!audio) { toast("В этом браузере доступен визуализатор без звука."); return false; }
    try { await audio.resume(); }
    catch { toast("Браузер не смог включить звук. Попробуй ещё раз."); return false; }
  }
  soundEnabled = enabled;
  if (masterGain) masterGain.gain.setTargetAtTime(enabled ? 0.17 : 0, audioContext.currentTime, 0.02);
  updateSoundUI();
  return true;
}
function beep(frequency, duration = 0.065, level = 0.2) {
  if (!soundEnabled) return;
  const audio = getAudio();
  if (!audio) return;
  if (audio.state === "suspended") audio.resume().catch(() => {});
  const oscillator = audio.createOscillator();
  const envelope = audio.createGain();
  const now = audio.currentTime;
  oscillator.type = "square"; oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(0, now);
  envelope.gain.linearRampToValueAtTime(level, now + 0.006);
  envelope.gain.setValueAtTime(level * 0.65, now + Math.max(0.008, duration - 0.025));
  envelope.gain.linearRampToValueAtTime(0, now + duration);
  oscillator.connect(envelope); envelope.connect(masterGain);
  activeVoices.add(oscillator);
  oscillator.onended = () => { oscillator.disconnect(); envelope.disconnect(); activeVoices.delete(oscillator); };
  oscillator.start(now); oscillator.stop(now + duration + 0.005);
}
function stopVoices() {
  activeVoices.forEach((voice) => { try { voice.stop(); } catch { /* Already ended. */ } });
  activeVoices.clear();
}

// Snake uses a fixed grid, with exactly one direction change accepted per step.
const COLS = 30, ROWS = 15, CELL = 7;
const speeds = { slow:190, medium:125, fast:78 };
const storedBest = storage.get("record", 0);
const storedSpeed = storage.get("speed", "slow");
const game = {
  state:"ready", body:[], food:{x:23,y:5}, direction:{x:1,y:0}, nextDirection:{x:1,y:0},
  turnQueued:false, score:0, best:Number.isFinite(storedBest) ? Math.max(0, Math.floor(storedBest)) : 0,
  speed:Object.hasOwn(speeds, storedSpeed) ? storedSpeed : "slow", lastStep:0, newRecord:false
};
const previewSnake = [[19,6],[18,6],[17,6],[16,6],[15,6],[14,6],[14,7],[14,8],[13,8],[12,8],[11,8],[10,8],[9,8],[8,8],[8,7],[8,6],[8,5],[8,4],[9,4],[10,4],[11,4]].map(([x,y]) => ({x,y}));

function placeFood() {
  const occupied = new Set(game.body.map(part => part.y * COLS + part.x));
  const free = [];
  for (let cell = 0; cell < COLS * ROWS; cell++) if (!occupied.has(cell)) free.push(cell);
  if (!free.length) return null;
  const cell = free[Math.floor(Math.random() * free.length)];
  return {x:cell % COLS, y:Math.floor(cell / COLS)};
}
function updateGameUI() {
  $("#score").textContent = String(game.score).padStart(3,"0");
  $("#high-score").textContent = String(game.best).padStart(3,"0");
  const statuses = {ready:"ГОТОВ К ИГРЕ",running:"ЕЩЁ ОДИН ПОВОРОТ",paused:"МОЖНО ВЫДОХНУТЬ",over:game.newRecord ? "НОВЫЙ РЕКОРД!" : "ЕЩЁ ПО ОДНОЙ?",won:"ЭТО ЛЕГЕНДАРНО!"};
  $("#game-status").textContent = statuses[game.state];
  $("#game-status-dot").classList.toggle("paused", game.state === "paused" || game.state === "over");
  const labels = {ready:"Начать игру",running:"Пауза",paused:"Продолжить",over:"Ещё раз",won:"Сыграть снова"};
  $("#game-action-label").textContent = labels[game.state];
  $("#game-action-icon").setAttribute("href", game.state === "running" ? "#i-pause" : "#i-arrow");
  $$("[data-speed]").forEach(button => {
    const selected = button.dataset.speed === game.speed;
    button.classList.toggle("selected", selected); button.setAttribute("aria-pressed", String(selected));
  });
  $("#speed-value").textContent = `0${Object.keys(speeds).indexOf(game.speed) + 1} / 03`;
  updateScreenLabel();
}
function startGame() {
  if (!powered) togglePower(true);
  game.body = Array.from({length:5}, (_, index) => ({x:12-index,y:7}));
  game.direction = {x:1,y:0}; game.nextDirection = {x:1,y:0}; game.turnQueued = false;
  game.score = 0; game.newRecord = false; game.state = "running"; game.food = placeFood();
  game.lastStep = performance.now(); updateGameUI(); beep(620,0.07);
}
function pauseGame() {
  if (game.state !== "running") return;
  game.state = "paused"; updateGameUI();
}
function gameAction() {
  if (!powered) togglePower(true);
  if (game.state === "running") pauseGame();
  else if (game.state === "paused") { game.state = "running"; game.lastStep = performance.now(); updateGameUI(); }
  else startGame();
}
function turn(x, y) {
  if (!powered) return;
  if (["ready","over","won"].includes(game.state)) startGame();
  if (game.state !== "running" || game.turnQueued) return;
  if ((x === -game.direction.x && y === -game.direction.y) || (x === game.direction.x && y === game.direction.y)) return;
  game.nextDirection = {x,y}; game.turnQueued = true;
}
function endGame(won = false) {
  game.state = won ? "won" : "over";
  updateGameUI();
  beep(won ? 880 : 150,0.24);
  toast(won ? "Ты заполнил весь экран. Настоящая легенда!" : game.newRecord ? `Новый рекорд: ${game.score}. Вот это двухтысячные!` : `Игра окончена. Счёт: ${game.score}. Ещё раз?`);
}
function stepGame() {
  game.direction = {...game.nextDirection}; game.turnQueued = false;
  const head = {x:game.body[0].x + game.direction.x,y:game.body[0].y + game.direction.y};
  const eating = game.food && head.x === game.food.x && head.y === game.food.y;
  const bodyToCheck = eating ? game.body : game.body.slice(0,-1);
  if (head.x < 0 || head.x >= COLS || head.y < 0 || head.y >= ROWS || bodyToCheck.some(part => part.x === head.x && part.y === head.y)) { endGame(); return; }
  game.body.unshift(head);
  if (eating) {
    game.score += 10;
    if (game.score > game.best) { game.best = game.score; game.newRecord = true; storage.set("record",game.best); }
    beep(900,0.085); game.food = placeFood(); updateGameUI();
    if (!game.food) endGame(true);
  } else game.body.pop();
}

// SMS drafts never leave this browser. Physical keys support classic multi-tap.
const storedDraft = storage.get("draft", {});
const draft = storedDraft && typeof storedDraft === "object" ? storedDraft : {};
const savedCount = storage.get("sentCount", 0);
const sms = {
  text:typeof draft.text === "string" ? draft.text.slice(0,160) : "",
  recipient:typeof draft.recipient === "string" ? draft.recipient.slice(0,32) : "Лучшему другу",
  language:"ru", upper:false, lastKey:null, tapIndex:0, lastTap:0, sentUntil:0,
  sentCount:Number.isSafeInteger(savedCount) && savedCount > 0 ? savedCount : 0
};
const alphabets = {
  ru:{1:".,?!1",2:"абвг2",3:"дежзё3",4:"ийкл4",5:"мноп5",6:"рсту6",7:"фхцч7",8:"шщъы8",9:"ьэюя9",0:" 0"},
  en:{1:".,?!1",2:"abc2",3:"def3",4:"ghi4",5:"jkl5",6:"mno6",7:"pqrs7",8:"tuv8",9:"wxyz9",0:" 0"}
};
function saveDraft() { storage.set("draft",{text:sms.text,recipient:sms.recipient}); }
function updateSmsUI() {
  $("#sms-text").value = sms.text;
  $("#sms-recipient").value = sms.recipient;
  $("#sms-count").textContent = `${sms.text.length} / 160`;
  $("#sms-send").disabled = !sms.text.trim() || !sms.recipient.trim();
  $(".phone-key[data-key='#'] small").textContent = sms.language === "ru" ? "abc" : "абв";
  updateScreenLabel();
}
function smsKey(key) {
  if (key === "#") { sms.language = sms.language === "ru" ? "en" : "ru"; sms.lastKey = null; toast(`Клавиатура: ${sms.language === "ru" ? "АБВ" : "ABC"}`); updateSmsUI(); return; }
  if (key === "*") { sms.upper = !sms.upper; sms.lastKey = null; toast(sms.upper ? "Заглавные буквы" : "Строчные буквы"); return; }
  const letters = alphabets[sms.language][key];
  if (!letters) return;
  const now = performance.now();
  const cycling = key === sms.lastKey && now - sms.lastTap < 850 && sms.text.length > 0;
  if (!cycling && sms.text.length >= 160) { toast("Все 160 символов заняты. Каждое слово на счету."); return; }
  sms.tapIndex = cycling ? (sms.tapIndex + 1) % letters.length : 0;
  let char = letters[sms.tapIndex];
  if (sms.upper) char = char.toUpperCase();
  sms.text = (cycling ? sms.text.slice(0,-1) : sms.text) + char;
  sms.lastKey = key; sms.lastTap = now; sms.sentUntil = 0;
  updateSmsUI(); saveDraft();
}
function deleteSmsChar() {
  sms.text = Array.from(sms.text).slice(0,-1).join("");
  sms.lastKey = null; sms.sentUntil = 0; updateSmsUI(); saveDraft();
}
function sendSms() {
  if (!sms.recipient.trim()) { toast("Добавь имя или номер получателя."); $("#sms-recipient").focus(); return; }
  if (!sms.text.trim()) { toast("Напиши пару тёплых слов."); $("#sms-text").focus(); return; }
  if (!powered) togglePower(true);
  sms.sentUntil = performance.now() + 3300; sms.sentCount++;
  sms.text = ""; sms.lastKey = null;
  saveDraft(); storage.set("sentCount",sms.sentCount); updateSmsUI();
  $("#sent-status").textContent = `Отправлено: ${sms.sentCount} · Понарошку, только в этом браузере.`;
  $("#sent-status").classList.add("sent");
  toast("SMS отправлено. По-старому, понарошку.");
  beep(784,0.09); setTimeout(() => { if (powered) beep(1047,0.12); },120);
}

// The Nokia motif comes from Francisco Tárrega's public-domain Gran Vals.
const tracks = {
  nokia:{name:"NOKIA TUNE", notes:[["E5",.25],["D5",.25],["F#4",.5],["G#4",.5],["C#5",.25],["B4",.25],["D4",.5],["E4",.5],["B4",.25],["A4",.25],["C#4",.5],["E4",.5],["A4",1],[null,1]]},
  ascending:{name:"ASCENDING",notes:[["C4",.25],["E4",.25],["G4",.25],["C5",.25],["E5",.25],["G5",.25],["C6",.5],[null,.25],["G5",.25],["C6",.75],[null,1]]},
  digital:{name:"DIGITAL",notes:[["A5",.25],["E5",.25],["A5",.25],[null,.25],["G5",.25],["D5",.25],["G5",.5],["E5",.25],["B4",.25],["E5",.25],["A5",.75],[null,1]]}
};
const tone = {track:"nokia",playing:false,hasPlayed:false,tempo:120,start:0,offset:0,noteIndex:-1,lastNoteToken:"",timeline:[],duration:1};
function buildTimeline() {
  let time = 0;
  tone.timeline = tracks[tone.track].notes.map(([note, beats]) => {
    const duration = beats * 60000 / tone.tempo;
    const entry = {note,start:time,duration}; time += duration; return entry;
  });
  tone.duration = time;
}
function noteFrequency(note) {
  const match = /^([A-G])(#?)(\d)$/.exec(note);
  if (!match) return 440;
  const semitones = {C:0,D:2,E:4,F:5,G:7,A:9,B:11};
  const midi = (Number(match[3]) + 1) * 12 + semitones[match[1]] + (match[2] ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}
function updateToneUI() {
  $("#tone-action-label").textContent = tone.playing ? "Пауза" : tone.offset ? "Продолжить" : "Слушать рингтон";
  $("#tone-action-icon").setAttribute("href", tone.playing ? "#i-pause" : "#i-play");
  $("#tone-status").textContent = tone.playing ? "ЗВОНОК ИЗ ДВУХТЫСЯЧНЫХ" : "МОНОФОНИЯ В МОДЕ";
  $("#tempo-value").textContent = `${tone.tempo} BPM`;
  const count = tracks[tone.track].notes.filter(([note]) => note).length;
  $(".tone-footnote").textContent = `${count} нот. Миллион воспоминаний.`;
  $$("[data-track]").forEach(button => {
    const selected = button.dataset.track === tone.track;
    button.classList.toggle("selected", selected); button.setAttribute("aria-pressed",String(selected));
  });
  updateScreenLabel();
}
let toneRequest = 0;
async function toggleTone() {
  if (!powered) togglePower(true);
  if (tone.playing) { stopTone(); return; }
  const request = ++toneRequest;
  if (!soundEnabled && !tone.hasPlayed) await setSound(true);
  if (request !== toneRequest || mode !== "ringtone" || !powered || document.hidden) return;
  tone.playing = true; tone.hasPlayed = true; tone.start = performance.now() - tone.offset; tone.lastNoteToken = "";
  updateToneUI();
}
function stopTone(reset = false) {
  ++toneRequest;
  if (tone.playing) tone.offset = (performance.now() - tone.start) % tone.duration;
  tone.playing = false;
  if (reset) { tone.offset = 0; tone.noteIndex = -1; }
  stopVoices(); updateToneUI();
}
function tickTone(now) {
  if (!tone.playing) return;
  const elapsed = now - tone.start;
  const position = elapsed % tone.duration;
  const index = tone.timeline.findIndex(entry => position >= entry.start && position < entry.start + entry.duration);
  tone.noteIndex = index;
  const token = `${Math.floor(elapsed / tone.duration)}:${index}`;
  if (token !== tone.lastNoteToken && index >= 0) {
    tone.lastNoteToken = token;
    const entry = tone.timeline[index];
    if (entry.note) beep(noteFrequency(entry.note),Math.max(.025,(entry.start + entry.duration - position) / 1000 * .88),.24);
  }
}

function updateScreenLabel() {
  if (!powered) { screen.setAttribute("aria-label","Телефон выключен. Кнопка питания находится сверху."); return; }
  const labels = {
    snake:`Змейка. Счёт ${game.score}, рекорд ${game.best}. ${game.state === "running" ? "Игра идёт." : "Нажми 5 или кнопку рядом, чтобы играть."}`,
    sms:`SMS для ${sms.recipient || "получателя"}. ${sms.text.length} из 160 символов.`,
    ringtone:`Рингтон ${tracks[tone.track].name}. ${tone.playing ? "Играет." : "Нажми 5, чтобы слушать."}`
  };
  screen.setAttribute("aria-label",labels[mode]);
}
function setMode(nextMode) {
  if (!["snake","sms","ringtone"].includes(nextMode)) return;
  if (nextMode !== mode) { pauseGame(); stopTone(); }
  mode = nextMode;
  if (!powered) togglePower(true);
  $$("[data-mode]").forEach(button => {
    const selected = button.dataset.mode === mode;
    button.classList.toggle("active", selected); button.setAttribute("aria-pressed",String(selected));
  });
  ["snake","sms","ringtone"].forEach(name => { $(`#${name}-panel`).hidden = name !== mode; });
  const hints = {
    snake:"Нажимай на телефоне или используй<br>стрелки и пробел на клавиатуре.",
    sms:"Несколько нажатий — одна буква.<br>Или просто пиши в поле сообщения.",
    ringtone:"Кнопка 5 — слушать и приостановить.<br>Стрелки на телефоне — сменить мелодию."
  };
  $("#keyboard-hint").innerHTML = hints[mode];
  $("#lcd").style.touchAction = mode === "snake" ? "none" : "auto";
  $("#phone-select").setAttribute("aria-label",mode === "sms" ? "Отправить сообщение" : mode === "ringtone" ? "Слушать или приостановить рингтон" : "Начать или приостановить игру");
  updateScreenLabel();
}
function togglePower(force) {
  powered = typeof force === "boolean" ? force : !powered;
  if (!powered) { pauseGame(); stopTone(); stopVoices(); }
  $("#lcd").classList.toggle("powered-off",!powered);
  $("#power-button").setAttribute("aria-label",powered ? "Выключить телефон" : "Включить телефон");
  updateScreenLabel();
  if (powered) beep(523,0.1);
}
function phoneAction() {
  if (!powered) { toast("Кнопка питания — на верхнем торце телефона."); return; }
  if (mode === "snake") gameAction();
  else if (mode === "sms") sendSms();
  else toggleTone();
}
function selectTrack(track) {
  const wasPlaying = tone.playing;
  stopTone(true); tone.track = track; buildTimeline();
  if (wasPlaying) { tone.playing = true; tone.start = performance.now(); tone.lastNoteToken = ""; }
  updateToneUI();
}
function cycleTrack(delta) {
  const keys = Object.keys(tracks);
  const index = keys.indexOf(tone.track);
  selectTrack(keys[(index + delta + keys.length) % keys.length]);
}
function handlePhoneKey(key) {
  if (!powered) { toast("Кнопка питания — на верхнем торце телефона."); return; }
  if (mode === "snake") {
    const directions = {2:[0,-1],4:[-1,0],6:[1,0],8:[0,1]};
    if (directions[key]) turn(...directions[key]);
    else if (key === "5") gameAction();
  } else if (mode === "sms") { smsKey(key); beep(430 + (Number(key) || 0) * 32,0.035,.13); }
  else {
    if (key === "5") toggleTone();
    else if (key === "2" || key === "4") cycleTrack(-1);
    else if (key === "6" || key === "8") cycleTrack(1);
  }
}

// Screen drawing. All geometry and lettering are rendered without image assets.
function drawStatusBar() {
  for (let i = 0; i < 4; i++) pixelLine(6 + i * 4,12 - i * 2,2,3 + i * 2);
  pixelText("RETRO",28,5);
  const clock = new Date().toLocaleTimeString("ru-RU",{hour:"2-digit",minute:"2-digit"});
  pixelText(clock,185,5,1,"right");
  pixelBox(199,4,17,9); pixelLine(216,7,2,3);
  for (let i = 0; i < 4; i++) pixelLine(201 + i * 3,6,2,5);
  pixelLine(5,18,214);
}
function drawSoftKey(label, left = "", right = "") {
  pixelLine(5,151,214);
  pixelText(label,112,157,1,"center");
  if (left) pixelText(left,7,157);
  if (right) pixelText(right,217,157,1,"right");
}
function drawSnake(now) {
  pixelText("SNAKE II",8,25);
  pixelText(String(game.score).padStart(3,"0"),216,25,1,"right");
  pixelBox(5,37,214,110);
  const body = game.state === "ready" ? previewSnake : game.body;
  body.forEach((part,index) => {
    const x = 7 + part.x * CELL, y = 40 + part.y * CELL;
    pixelLine(x,y,6,6);
    if (index > 0) { ctx.fillStyle = LCD; ctx.fillRect(x+2,y+2,2,2); }
    if (index === 0) {
      ctx.fillStyle = LCD;
      if (game.direction.y) { ctx.fillRect(x+1,y+(game.direction.y < 0 ? 1 : 4),1,1); ctx.fillRect(x+4,y+(game.direction.y < 0 ? 1 : 4),1,1); }
      else { ctx.fillRect(x+(game.direction.x < 0 ? 1 : 4),y+1,1,1); ctx.fillRect(x+(game.direction.x < 0 ? 1 : 4),y+4,1,1); }
    }
  });
  if (game.food) {
    const x = 7 + game.food.x * CELL, y = 40 + game.food.y * CELL;
    pixelLine(x+1,y+2,5,4); pixelLine(x+2,y+1,3,1); pixelLine(x+4,y-1,2,2);
    ctx.fillStyle = LCD; ctx.fillRect(x+2,y+3,1,1);
  }
  if (game.state === "ready") {
    pixelText("НАЖМИ 5",112,126,1,"center");
  } else if (game.state !== "running") {
    ctx.fillStyle = LCD; ctx.fillRect(25,70,174,42); pixelBox(25,70,174,42); pixelBox(28,73,168,36);
    const title = game.state === "paused" ? "ПАУЗА" : game.state === "won" ? "ЛЕГЕНДА!" : "ИГРА ОКОНЧЕНА";
    pixelText(title,112,81,1,"center");
    pixelText(game.state === "paused" ? "ВЫДОХНИ. ТЫ УСПЕЕШЬ." : `ТВОЙ СЧЁТ: ${game.score}`,112,96,1,"center");
  }
  drawSoftKey(game.state === "running" ? "ПАУЗА" : game.state === "paused" ? "ДАЛЬШЕ" : "ИГРАТЬ");
}
function wrapPixelText(value, width) {
  const lines = [];
  for (const paragraph of value.split("\n")) {
    if (!paragraph) { lines.push(""); continue; }
    let remaining = Array.from(paragraph);
    while (remaining.length > width) {
      let cut = remaining.slice(0,width+1).lastIndexOf(" ");
      if (cut < width / 2) cut = width;
      lines.push(remaining.slice(0,cut).join(""));
      remaining = remaining.slice(cut + (remaining[cut] === " " ? 1 : 0));
    }
    lines.push(remaining.join(""));
  }
  return lines;
}
function drawEnvelope(x,y) {
  pixelBox(x,y,46,29);
  for (let i = 0; i < 21; i++) { pixelLine(x+2+i,y+2+Math.floor(i*.55),1,2); pixelLine(x+43-i,y+2+Math.floor(i*.55),1,2); }
}
function drawSms(now) {
  if (now < sms.sentUntil) {
    drawEnvelope(89,41);
    pixelText("СООБЩЕНИЕ",112,87,1,"center");
    pixelText("ОТПРАВЛЕНО!",112,100,1,"center");
    pixelText(":)",112,121,1,"center");
    drawSoftKey("НОВОЕ"); return;
  }
  pixelText("СООБЩЕНИЯ",8,25);
  pixelText(`${sms.text.length}/160`,216,25,1,"right");
  pixelText(`КОМУ: ${sms.recipient}`.slice(0,34),8,39);
  pixelLine(7,51,210);
  if (!sms.text) {
    drawEnvelope(89,66);
    pixelText("НАБЕРИ СООБЩЕНИЕ",112,109,1,"center");
    pixelText("КНОПКАМИ ИЛИ В ПОЛЕ",112,123,1,"center");
  } else {
    const lines = wrapPixelText(sms.text,34).slice(-8);
    lines.forEach((line,index) => pixelText(line,8,58 + index*11));
    if (Math.floor(now / 500) % 2 === 0) {
      const lastLine = lines[lines.length-1];
      const length = Array.from(lastLine).length;
      if (length < 34) pixelLine(8+length*6,58+(lines.length-1)*11,1,7);
    }
  }
  drawSoftKey("ОТПРАВ.",sms.language === "ru" ? "АБВ" : "ABC",sms.upper ? "A" : "a");
}
function drawTone(now) {
  pixelText(tracks[tone.track].name,112,26,1,"center");
  pixelText("МОНОФОНИЯ",112,40,1,"center");
  const entry = tone.timeline[tone.noteIndex];
  const sounding = tone.playing && entry && entry.note;
  const position = tone.playing ? (now-tone.start) % tone.duration : tone.offset;
  const phase = tone.playing && entry ? (position-entry.start)/entry.duration : 0;
  for (let i = 0; i < 17; i++) {
    const envelope = sounding ? Math.max(.15,1-phase*.75) : .1;
    const wave = reducedMotion ? .6 : Math.abs(Math.sin(now*.006+i*.72)*.65 + Math.sin(i*1.9+tone.noteIndex)*.35);
    const height = tone.playing ? Math.max(1,Math.floor((4+wave*9)*envelope)) : [2,3,5,4,2,4,6,8,7,5,3,4,6,4,3,2,1][i];
    for (let segment = 0; segment < height; segment++) pixelLine(12+i*12,116-segment*5,7,3);
  }
  pixelLine(8,123,208);
  pixelText(sounding ? entry.note : tone.playing ? "..." : "ГОТОВ?",8,131);
  pixelText(`${tone.tempo} BPM`,216,131,1,"right");
  pixelBox(8,143,208,3);
  if (position) pixelLine(8,143,Math.floor(208*position/tone.duration),3);
  drawSoftKey(tone.playing ? "ПАУЗА" : "СЛУШАТЬ");
}
function drawScreen(now) {
  ctx.fillStyle = powered ? LCD : "#8e9b7d"; ctx.fillRect(0,0,224,168);
  if (!powered) return;
  drawStatusBar();
  if (mode === "snake") drawSnake(now);
  else if (mode === "sms") drawSms(now);
  else drawTone(now);
}

// Connect the exhibit, keypad, keyboard, and touch controls.
$$("[data-mode]").forEach(button => button.addEventListener("click",() => setMode(button.dataset.mode)));
$(".brand").addEventListener("click",event => { event.preventDefault(); setMode("snake"); window.scrollTo({top:0,behavior:reducedMotion ? "instant" : "smooth"}); });
$("#sound-toggle").addEventListener("click",() => setSound(!soundEnabled));
$("#power-button").addEventListener("click",() => togglePower());
$("#game-action").addEventListener("click",gameAction);
$("#phone-select").addEventListener("click",phoneAction);
$("#phone-clear").addEventListener("click",() => {
  if (!powered) return;
  if (mode === "sms") { deleteSmsChar(); beep(390,0.03,.12); }
  else if (mode === "snake") pauseGame();
  else stopTone(true);
});
$("#phone-up").addEventListener("click",() => { if (!powered) return; if (mode === "snake") turn(0,-1); else if (mode === "ringtone") cycleTrack(-1); });
$("#phone-down").addEventListener("click",() => { if (!powered) return; if (mode === "snake") turn(0,1); else if (mode === "ringtone") cycleTrack(1); });
$$(".phone-key").forEach(button => button.addEventListener("click",() => handlePhoneKey(button.dataset.key)));
$$("[data-speed]").forEach(button => button.addEventListener("click",() => { game.speed = button.dataset.speed; storage.set("speed",game.speed); updateGameUI(); }));
$("#reset-record").addEventListener("click",() => { game.best = 0; game.newRecord = false; storage.set("record",0); updateGameUI(); toast("Рекорд обнулён. Самое время для нового."); });
$$("[data-color]").filter(button => button.matches("button")).forEach(button => button.addEventListener("click",() => setColor(button.dataset.color)));
function setColor(color) {
  if (!["navy","sage","burgundy","silver"].includes(color)) color = "navy";
  $("#phone").dataset.color = color;
  $$(".color-swatch").forEach(button => { const selected = button.dataset.color === color; button.classList.toggle("selected",selected); button.setAttribute("aria-pressed",String(selected)); });
  storage.set("color",color);
}
$("#sms-text").addEventListener("input",event => {
  sms.text = event.target.value.slice(0,160); sms.lastKey = null; sms.sentUntil = 0;
  $("#sms-count").textContent = `${sms.text.length} / 160`;
  $("#sms-send").disabled = !sms.text.trim() || !sms.recipient.trim();
  saveDraft(); updateScreenLabel();
});
$("#sms-recipient").addEventListener("input",event => {
  sms.recipient = event.target.value.slice(0,32); sms.lastKey = null; sms.sentUntil = 0;
  $("#sms-send").disabled = !sms.text.trim() || !sms.recipient.trim(); saveDraft(); updateScreenLabel();
});
$("#sms-form").addEventListener("submit",event => { event.preventDefault(); sendSms(); });
$("#sms-text").addEventListener("keydown",event => { if ((event.ctrlKey || event.metaKey) && event.key === "Enter") { event.preventDefault(); sendSms(); } });
$$("[data-track]").forEach(button => button.addEventListener("click",() => selectTrack(button.dataset.track)));
$("#tone-action").addEventListener("click",toggleTone);
$("#tempo").addEventListener("input",event => {
  const playing = tone.playing;
  stopTone(true); tone.tempo = Number(event.target.value); buildTimeline();
  if (playing) { tone.playing = true; tone.start = performance.now(); tone.lastNoteToken = ""; }
  updateToneUI();
});
const aboutDialog = $("#about-dialog");
$("#about-button").addEventListener("click",() => { pauseGame(); stopTone(); aboutDialog.showModal(); });
$("#close-about").addEventListener("click",() => aboutDialog.close());
$("#back-to-phone").addEventListener("click",() => aboutDialog.close());
aboutDialog.addEventListener("click",event => {
  if (event.target !== aboutDialog) return;
  const rect = aboutDialog.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) aboutDialog.close();
});

document.addEventListener("keydown",event => {
  if (aboutDialog.open || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if (event.target.closest("input,textarea,select,[contenteditable=true]")) return;
  if (!powered) return;
  if (mode === "snake") {
    const arrows = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0],w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]};
    if (arrows[event.key]) { event.preventDefault(); if (!event.repeat) turn(...arrows[event.key]); return; }
    if (event.code === "Space" && !event.target.closest("button,a")) { event.preventDefault(); if (!event.repeat) gameAction(); return; }
    if (event.key === "Escape") { pauseGame(); return; }
  }
  if (mode === "ringtone" && event.code === "Space" && !event.target.closest("button,a")) { event.preventDefault(); if (!event.repeat) toggleTone(); return; }
  if (event.key === "Enter" && !event.target.closest("button,a")) { event.preventDefault(); if (!event.repeat) phoneAction(); return; }
  if (/^[0-9*#]$/.test(event.key)) {
    event.preventDefault(); if (event.repeat) return;
    handlePhoneKey(event.key);
    const button = $$(".phone-key").find(key => key.dataset.key === event.key);
    if (button) { button.classList.add("is-pressed"); setTimeout(() => button.classList.remove("is-pressed"),110); }
  } else if (mode === "sms" && event.key === "Backspace") { event.preventDefault(); deleteSmsChar(); }
});
let touchOrigin = null;
screen.addEventListener("pointerdown",event => {
  if (mode !== "snake" || !powered) return;
  touchOrigin = {x:event.clientX,y:event.clientY};
  screen.setPointerCapture(event.pointerId);
});
screen.addEventListener("pointerup",event => {
  if (!touchOrigin || mode !== "snake" || !powered) { touchOrigin = null; return; }
  const x = event.clientX-touchOrigin.x, y = event.clientY-touchOrigin.y;
  touchOrigin = null;
  if (Math.max(Math.abs(x),Math.abs(y)) < 14) { if (game.state !== "running") gameAction(); return; }
  if (Math.abs(x) > Math.abs(y)) turn(Math.sign(x),0); else turn(0,Math.sign(y));
});
screen.addEventListener("pointercancel",() => { touchOrigin = null; });
document.addEventListener("visibilitychange",() => { if (document.hidden) { pauseGame(); stopTone(); } });
window.addEventListener("pagehide",() => { pauseGame(); stopTone(); saveDraft(); });

buildTimeline(); updateSmsUI(); updateGameUI(); updateToneUI();
setColor(storage.get("color","navy")); setMode("snake");
if (sms.sentCount) $("#sent-status").textContent = `Отправлено: ${sms.sentCount} · Только в этом браузере.`;
$("#game-status").setAttribute("aria-live","polite");
drawScreen(performance.now());
let lastDraw = 0;
function frame(now) {
  if (powered && mode === "snake" && game.state === "running" && now-game.lastStep >= speeds[game.speed]) { game.lastStep = now; stepGame(); }
  if (powered && mode === "ringtone") tickTone(now);
  if (now-lastDraw >= (reducedMotion ? 150 : 66)) { lastDraw = now; drawScreen(now); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
