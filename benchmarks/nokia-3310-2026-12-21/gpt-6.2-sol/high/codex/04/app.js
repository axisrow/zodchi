"use strict";

const lcd = document.querySelector("#lcd");
const pixel = lcd.getContext("2d");
const announcement = document.querySelector("#announcement");
const guide = document.querySelector("#guide");
const soundButton = document.querySelector("#sound");
const powerButton = document.querySelector(".power");
const modeButtons = [...document.querySelectorAll(".mode")];
const dialButtons = [...document.querySelectorAll("[data-key]")];

const ink = "#263619";
const faint = "#647844";
const lcdLight = "#b4c77e";
const labels = { snake: "ЗМЕЙКА", sms: "SMS", ring: "РИНГТОН" };
const modes = Object.keys(labels);

const glyphs = {
  "А": "25755", "Б": "74656", "В": "65656", "Г": "74444", "Д": "35577",
  "Е": "74647", "Ё": "50767", "Ж": "55755", "З": "71217", "И": "55775",
  "Й": "25775", "К": "55655", "Л": "35555", "М": "57755", "Н": "55755",
  "О": "75557", "П": "75555", "Р": "75644", "С": "74447", "Т": "72222",
  "У": "55316", "Ф": "27772", "Х": "55255", "Ц": "55573", "Ч": "55311",
  "Ш": "55557", "Щ": "55571", "Ъ": "62633", "Ы": "55775", "Ь": "44656",
  "Э": "71317", "Ю": "57775", "Я": "75355",
  "A": "25755", "B": "65656", "C": "34443", "D": "65556", "E": "74647",
  "F": "74644", "G": "34553", "H": "55755", "I": "72227", "J": "11152",
  "K": "55655", "L": "44447", "M": "57755", "N": "57775", "O": "25552",
  "P": "65644", "Q": "25573", "R": "65655", "S": "34216", "T": "72222",
  "U": "55557", "V": "55552", "W": "55775", "X": "55255", "Y": "55222", "Z": "71247",
  "0": "75557", "1": "26227", "2": "61247", "3": "71217", "4": "55711",
  "5": "74616", "6": "34653", "7": "71122", "8": "75757", "9": "65716",
  "a": "02353", "b": "46656", "c": "03443", "d": "13353", "e": "02563",
  "f": "32622", "g": "03531", "h": "46655", "i": "20222", "j": "10152",
  "k": "45465", "l": "22223", "m": "07755", "n": "06555", "o": "02552",
  "p": "06564", "q": "03531", "r": "06544", "s": "03416", "t": "27623",
  "u": "05553", "v": "05552", "w": "05577", "x": "05225", "y": "05531", "z": "07127",
  "а": "02353", "б": "34653", "в": "06566", "г": "07444", "д": "03577",
  "е": "02563", "ё": "52563", "ж": "05755", "з": "06126", "и": "05575",
  "й": "20575", "к": "05655", "л": "03555", "м": "05775", "н": "05755",
  "о": "02552", "п": "07555", "р": "06564", "с": "03443", "т": "07222",
  "у": "05531", "ф": "27772", "х": "05225", "ц": "05573", "ч": "05531",
  "ш": "05557", "щ": "05571", "ъ": "06233", "ы": "04775", "ь": "04656",
  "э": "06136", "ю": "05775", "я": "07535",
  " ": "00000", ".": "00002", ",": "00024", "!": "22202", "?": "61202",
  ":": "02020", ";": "02024", "/": "11244", "\\": "44211", "-": "00700",
  "_": "00007", "+": "02720", "=": "07070", "(": "12421", ")": "42124",
  "«": "03553", "»": "06556", "'": "22000", '"': "55000", "@": "75747",
  "#": "57575", "*": "52725", "…": "00005", "<": "12421", ">": "42124",
  "←": "02720", "→": "02720", "&": "25253", "%": "51245",
};

function rect(x, y, width, height, color = ink) {
  pixel.fillStyle = color;
  pixel.fillRect(x, y, width, height);
}

function print(value, x, y, { scale = 1, color = ink, align = "left" } = {}) {
  const characters = [...String(value)];
  const width = (characters.length * 4 - 1) * scale;
  if (align === "center") x -= Math.floor(width / 2);
  if (align === "right") x -= width;
  characters.forEach((character, index) => {
    const rows = glyphs[character] || glyphs[character.toUpperCase()] || glyphs["?"];
    for (let row = 0; row < 5; row += 1) {
      for (let col = 0; col < 3; col += 1) {
        if (Number(rows[row]) & (4 >> col)) {
          rect(x + (index * 4 + col) * scale, y + row * scale, scale, scale, color);
        }
      }
    }
  });
}

function displayHeader(title) {
  print(title, 42, 1, { align: "center" });
  for (let bar = 0; bar < 4; bar += 1) rect(2 + bar * 2, 6 - bar - 1, 1, bar + 1);
  rect(72, 1, 10, 5);
  rect(82, 2, 1, 3);
  rect(73, 2, 8, 3, lcdLight);
  rect(74, 3, 6, 1);
  rect(1, 7, 82, 1, faint);
}

function softkey(title, back = "C") {
  rect(1, 40, 82, 1, faint);
  print(back, 2, 42, { color: faint });
  print(title, 42, 42, { align: "center" });
}

function readStorage(key, fallback) {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function store(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // The phone remains usable when storage is disabled.
  }
}

function announce(message) {
  announcement.textContent = message;
}

let powered = true;
let soundEnabled = readStorage("retrolab.sound", "on") !== "off";
let mode = "snake";
let menuIndex = 0;
let audioContext;
let audioOutput;

function prepareAudio() {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    if (!audioContext) {
      const context = new Audio();
      const output = context.createGain();
      output.connect(context.destination);
      audioContext = context;
      audioOutput = output;
    }
    audioOutput.gain.value = soundEnabled ? 1 : 0;
    if (soundEnabled && audioContext.state === "suspended") {
      void audioContext.resume().catch(() => {});
    }
  } catch {
    // The LCD can visualize the ringtone when audio is unavailable.
  }
}

function tone(start, frequency, duration, volume) {
  if (!audioContext) return null;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = "square";
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(volume, start + 0.008);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope);
  envelope.connect(audioOutput);
  oscillator.onended = () => {
    oscillator.disconnect();
    envelope.disconnect();
  };
  oscillator.start(start);
  oscillator.stop(start + duration);
  return oscillator;
}

const directions = {
  up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0],
};
const snakeKeys = { "2": "up", "8": "down", "4": "left", "6": "right" };
const field = { cols: 20, rows: 8 };
const game = { state: "ready", score: 0, best: Number(readStorage("retrolab.best", 0)) || 0 };
let gameTimer;

function drawSnake() {
  if (game.state === "ready") {
    displayHeader("NOKIA");
    print("ЗМЕЙКА", 42, 12, { scale: 2, align: "center" });
    rect(19, 26, 19, 3);
    rect(35, 26, 3, 10);
    rect(35, 33, 17, 3);
    rect(49, 26, 3, 10);
    rect(49, 26, 8, 3);
    rect(55, 25, 4, 5);
    rect(57, 26, 1, 1, lcdLight);
    rect(65, 27, 3, 3, faint);
    softkey("СТАРТ");
    lcd.setAttribute("aria-label", "Змейка. Нажмите Выбрать для начала игры.");
    return;
  }
  displayHeader(`${game.score}/${game.best}`);
  const drawCell = ([x, y], color = ink) => rect(2 + x * 4, 8 + y * 4, 3, 3, color);
  game.body.forEach((cell, index) => drawCell(cell, index ? faint : ink));
  if (game.food) drawCell(game.food);
  if (game.state !== "playing") {
    rect(12, 17, 60, 15, lcdLight);
    rect(12, 17, 60, 1);
    rect(12, 31, 60, 1);
    const title = { paused: "ПАУЗА", lost: "КОНЕЦ ИГРЫ", won: "ПОБЕДА" }[game.state];
    print(title, 42, 22, { align: "center" });
  }
  softkey({ playing: "ПАУЗА", paused: "ДАЛЕЕ", lost: "СНОВА", won: "СНОВА" }[game.state]);
  lcd.setAttribute("aria-label", `Змейка. Счёт ${game.score}, рекорд ${game.best}. ${{ playing: "Игра идёт.", paused: "Пауза.", lost: "Игра окончена.", won: "Победа." }[game.state]}`);
}

function sameCell(first, second) {
  return first[0] === second[0] && first[1] === second[1];
}

function placeFood() {
  const empty = [];
  for (let y = 0; y < field.rows; y += 1) {
    for (let x = 0; x < field.cols; x += 1) {
      const cell = [x, y];
      if (!game.body.some(segment => sameCell(cell, segment))) empty.push(cell);
    }
  }
  return empty[Math.floor(Math.random() * empty.length)];
}

function stopGameTimer() {
  clearTimeout(gameTimer);
}

function scheduleGame() {
  stopGameTimer();
  gameTimer = setTimeout(tickGame, Math.max(100, 235 - game.score * 9));
}

function startGame() {
  game.body = [[6, 4], [5, 4], [4, 4], [3, 4]];
  game.score = 0;
  game.direction = directions.right;
  game.pending = null;
  game.food = placeFood();
  game.state = "playing";
  scheduleGame();
  announce("Игра началась.");
}

function finishGame(state) {
  game.state = state;
  stopGameTimer();
  if (soundEnabled && audioContext) tone(audioContext.currentTime, state === "won" ? 740 : 165, .16, .055);
  announce(`${state === "won" ? "Победа!" : "Игра окончена."} Счёт ${game.score}.`);
  render();
}

function tickGame() {
  if (game.state !== "playing" || !powered || mode !== "snake") return;
  if (game.pending) game.direction = game.pending;
  game.pending = null;
  const [dx, dy] = game.direction;
  const [x, y] = [game.body[0][0] + dx, game.body[0][1] + dy];
  const next = [x, y];
  const eats = sameCell(next, game.food);
  const occupied = eats ? game.body : game.body.slice(0, -1);
  if (x < 0 || y < 0 || x >= field.cols || y >= field.rows || occupied.some(cell => sameCell(next, cell))) {
    finishGame("lost");
    return;
  }
  game.body.unshift(next);
  if (eats) {
    game.score += 1;
    if (game.score > game.best) {
      game.best = game.score;
      store("retrolab.best", game.best);
    }
    game.food = placeFood();
    if (!game.food) {
      finishGame("won");
      return;
    }
    if (soundEnabled && audioContext) tone(audioContext.currentTime, 640, .085, .045);
  } else {
    game.body.pop();
  }
  render();
  scheduleGame();
}

function handleSnake(key) {
  if (key === "select" || key === "5") {
    if (game.state === "playing") {
      game.state = "paused";
      stopGameTimer();
      announce("Игра на паузе.");
    } else if (game.state === "paused") {
      game.state = "playing";
      scheduleGame();
      announce("Игра продолжена.");
    } else {
      startGame();
    }
  }
  const direction = directions[snakeKeys[key] || key];
  if (direction && game.state === "playing" && !game.pending && direction !== game.direction
    && !sameCell(direction, game.direction.map(value => -value))) {
    game.pending = direction;
  }
}

const punctuation = ".,?!-:;()@/+&%";
const layouts = [
  [" ", punctuation, "абвг", "деёжз", "ийкл", "мноп", "рсту", "фхцч", "шщъы", "ьэюя"],
  [" ", punctuation, "abc", "def", "ghi", "jkl", "mno", "pqrs", "tuv", "wxyz"],
];
const layoutNames = ["RU", "EN", "123"];
const sms = {
  text: [...readStorage("retrolab.draft", "")].slice(0, 160).join(""),
  layout: 0,
  upper: false,
  state: "editing",
  offset: 0,
  pending: null,
};
let tapTimer;

function commitTap(redraw = false) {
  clearTimeout(tapTimer);
  if (!sms.pending) return;
  sms.pending = null;
  if (redraw) render();
}

function saveDraft() {
  store("retrolab.draft", sms.text);
}

function addSms(character) {
  if (sms.text.length >= 160) return false;
  sms.text += character;
  sms.offset = 0;
  saveDraft();
  return true;
}

function drawSms() {
  displayHeader(`SMS ${sms.text.length}/160`);
  if (sms.state === "saved") {
    print("SMS СОХРАНЕНО", 42, 16, { align: "center" });
    print("В ПАМЯТИ", 42, 25, { align: "center" });
    softkey("НАЗАД");
    lcd.setAttribute("aria-label", "SMS сохранено в памяти этого браузера.");
    return;
  }
  if (!sms.text) {
    print("НОВОЕ СООБЩЕНИЕ", 42, 13, { color: faint, align: "center" });
    print("КЛАВИШИ 0-9", 42, 22, { color: faint, align: "center" });
  }
  const lines = sms.text.match(/.{1,19}/gu) || [""];
  if (lines.at(-1).length === 19 && !sms.pending) lines.push("");
  const first = Math.max(0, lines.length - 4 - sms.offset);
  lines.slice(first, first + 4).forEach((line, index) => print(line, 3, 10 + index * 7));
  if (sms.offset === 0 && sms.text) {
    const line = lines.at(-1);
    const y = 10 + (Math.min(lines.length, 4) - 1) * 7;
    const x = 3 + line.length * 4;
    rect(sms.pending ? x - 4 : x, y + 5, sms.pending ? 3 : 2, 1);
  }
  softkey(sms.text.trim() ? "ГОТОВО" : "ПУСТО");
  print(layoutNames[sms.layout] + (sms.upper && sms.layout !== 2 ? "+" : ""), 81, 42, { align: "right", color: faint });
  lcd.setAttribute("aria-label", sms.text ? `Редактор SMS, ${sms.text.length} из 160 символов. ${sms.text}` : "Редактор SMS. Наберите новое сообщение.");
}

function updateDialLabels() {
  const layout = mode === "sms" ? sms.layout : 0;
  dialButtons.forEach(button => {
    const key = button.dataset.key;
    if (/^[1-9]$/.test(key)) {
      const symbols = layout === 2 ? "" : layouts[layout][Number(key)].toUpperCase();
      button.querySelector("span").textContent = key === "1" && symbols ? ".,?!" : symbols;
      button.setAttribute("aria-label", symbols ? `${key}, ${symbols}` : key);
    }
    if (key === "#") button.querySelector("span").textContent = layoutNames[layout];
  });
}

function handleSms(key) {
  if (sms.state === "saved") {
    sms.state = "editing";
    return;
  }
  if (key === "select") {
    commitTap();
    if (sms.text.trim()) {
      saveDraft();
      sms.state = "saved";
      announce("SMS сохранено в памяти этого браузера.");
    }
  } else if (key === "clear") {
    commitTap();
    if (!sms.text) {
      chooseMode("menu");
      return;
    }
    sms.text = [...sms.text].slice(0, -1).join("");
    sms.offset = 0;
    saveDraft();
  } else if (key === "*" || key === "#") {
    commitTap();
    if (key === "*") sms.upper = !sms.upper;
    if (key === "#") sms.layout = (sms.layout + 1) % layoutNames.length;
    updateDialLabels();
  } else if (key === "up" || key === "down") {
    commitTap();
    const maxOffset = Math.max(0, Math.floor(sms.text.length / 19) + 1 - 4);
    sms.offset = Math.max(0, Math.min(maxOffset, sms.offset + (key === "up" ? 1 : -1)));
  } else if (/^\d$/.test(key)) {
    if (key === "0" || sms.layout === 2) {
      commitTap();
      addSms(sms.layout === 2 ? key : " ");
      return;
    }
    const symbols = layouts[sms.layout][Number(key)] + key;
    if (sms.pending?.key === key) {
      sms.pending.index = (sms.pending.index + 1) % symbols.length;
      const symbol = symbols[sms.pending.index];
      sms.text = sms.text.slice(0, -1) + (sms.upper ? symbol.toUpperCase() : symbol);
      saveDraft();
    } else {
      commitTap();
      if (!addSms(sms.upper ? symbols[0].toUpperCase() : symbols[0])) return;
      sms.pending = { key, index: 0 };
    }
    sms.offset = 0;
    clearTimeout(tapTimer);
    tapTimer = setTimeout(() => commitTap(true), 850);
  }
}

const melody = [
  [76, 1], [74, 1], [66, 2], [68, 2],
  [73, 1], [71, 1], [62, 2], [64, 2],
  [71, 1], [69, 1], [61, 2], [64, 2], [69, 4],
];
const beat = .145;
let elapsedMelody = 0;
const notes = melody.map(([pitch, length]) => {
  const note = { pitch, start: elapsedMelody, duration: length * beat };
  elapsedMelody += note.duration;
  return note;
});
const ring = { playing: false, frame: 0, elapsed: 0, tones: [] };

function drawRing() {
  displayHeader("РИНГТОН");
  print("NOKIA TUNE", 42, 11, { align: "center" });
  rect(6, 33, 72, 1, faint);
  notes.forEach((note, index) => {
    const x = 10 + index * 5;
    const height = 4 + Math.round((note.pitch - 61) * .75);
    const current = ring.playing && ring.elapsed >= note.start && ring.elapsed < note.start + note.duration;
    const past = ring.playing && ring.elapsed >= note.start;
    const barHeight = current ? height + 2 : height;
    rect(x, 32 - barHeight, 3, barHeight, past ? ink : faint);
    if (current) rect(x, 35, 3, 1);
  });
  const progress = ring.playing ? Math.min(72, Math.floor(ring.elapsed / elapsedMelody * 72)) : 0;
  if (progress) rect(6, 37, progress, 1);
  softkey(ring.playing ? "СТОП" : "ИГРАТЬ");
  lcd.setAttribute("aria-label", ring.playing ? "Визуализатор Nokia Tune. Мелодия играет." : "Визуализатор Nokia Tune. Нажмите Выбрать для воспроизведения.");
}

function stopRing() {
  cancelAnimationFrame(ring.frame);
  ring.tones.forEach(oscillator => oscillator.stop());
  ring.tones = [];
  ring.playing = false;
  ring.elapsed = 0;
}

function scheduleRingAudio(offset, delay = 0) {
  if (!audioContext) return;
  const now = audioContext.currentTime + delay;
  ring.tones = notes.filter(note => note.start + note.duration - offset > .03).map(note => {
    const start = now + Math.max(0, note.start - offset);
    const duration = Math.max(.02, (note.duration - Math.max(0, offset - note.start)) * .88);
    return tone(start, 440 * 2 ** ((note.pitch - 69) / 12), duration, .04);
  });
}

function playRing() {
  ring.playing = true;
  ring.elapsed = 0;
  const start = performance.now() + 30;
  if (soundEnabled) scheduleRingAudio(0, .03);
  announce("Воспроизводится Nokia Tune.");
  function animate(now) {
    ring.elapsed = Math.max(0, (now - start) / 1000);
    if (ring.elapsed >= elapsedMelody) {
      stopRing();
      render();
      announce("Воспроизведение завершилось.");
      return;
    }
    render();
    ring.frame = requestAnimationFrame(animate);
  }
  ring.frame = requestAnimationFrame(animate);
}

function drawMenu() {
  displayHeader("МЕНЮ");
  modes.forEach((entry, index) => {
    const y = 11 + index * 9;
    if (index === menuIndex) rect(7, y - 1, 70, 7);
    print(labels[entry], 42, y, { color: index === menuIndex ? lcdLight : ink, align: "center" });
  });
  softkey("ВЫБРАТЬ", "");
  lcd.setAttribute("aria-label", `Меню телефона. Выбран режим ${labels[modes[menuIndex]]}.`);
}

function render() {
  pixel.clearRect(0, 0, lcd.width, lcd.height);
  if (!powered) {
    lcd.setAttribute("aria-label", "Телефон выключен.");
    return;
  }
  const draw = { snake: drawSnake, sms: drawSms, ring: drawRing, menu: drawMenu }[mode];
  draw();
}

function syncControls() {
  modeButtons.forEach(button => {
    const selected = powered && mode === button.dataset.mode;
    button.classList.toggle("active", selected);
    button.setAttribute("aria-pressed", selected);
  });
  soundButton.setAttribute("aria-checked", soundEnabled);
  powerButton.setAttribute("aria-pressed", powered);
  powerButton.setAttribute("aria-label", powered ? "Выключить телефон" : "Включить телефон");
  document.querySelector(".phone").classList.toggle("off", !powered);
  document.querySelector(".online").classList.toggle("off", !powered);
  document.querySelector("#power-status").textContent = powered ? "Устройство включено" : "Устройство выключено";
  updateDialLabels();
}

function leaveMode() {
  commitTap();
  stopRing();
  stopGameTimer();
  if (game.state === "playing") game.state = "paused";
}

function chooseMode(next) {
  if (next !== mode || !powered) {
    leaveMode();
    const index = modes.indexOf(next);
    if (index !== -1) menuIndex = index;
    mode = next;
    powered = true;
    syncControls();
    render();
    announce(next === "menu" ? "Меню телефона." : `Режим ${labels[next]}.`);
  }
}

function press(key) {
  if (key === "power") {
    if (powered) leaveMode();
    powered = !powered;
    syncControls();
    render();
    announce(powered ? "Телефон включён." : "Телефон выключен.");
    return;
  }
  if (!powered) return;
  if (key === "menu" || (key === "clear" && mode !== "sms")) {
    if (mode === "menu") chooseMode(modes[menuIndex]);
    else chooseMode("menu");
    return;
  }
  if (key === "select" || (mode === "snake" && key === "5")) prepareAudio();
  if (mode === "menu") {
    if (key === "up" || key === "down" || key === "2" || key === "8") {
      menuIndex = (menuIndex + (key === "up" || key === "2" ? modes.length - 1 : 1)) % modes.length;
      announce(labels[modes[menuIndex]]);
    }
    if (key === "select") chooseMode(modes[menuIndex]);
  } else if (mode === "snake") handleSnake(key);
  else if (mode === "sms") handleSms(key);
  else if (mode === "ring" && key === "select") {
    if (ring.playing) {
      stopRing();
      announce("Воспроизведение остановлено.");
    } else playRing();
  }
  render();
}

modeButtons.forEach(button => button.addEventListener("click", event => {
  chooseMode(button.dataset.mode);
  if (event.detail) button.blur();
}));
dialButtons.forEach(button => button.addEventListener("click", event => {
  press(button.dataset.key);
  if (event.detail) button.blur();
}));
soundButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  store("retrolab.sound", soundEnabled ? "on" : "off");
  prepareAudio();
  if (soundEnabled && ring.playing && !ring.tones.length) scheduleRingAudio(ring.elapsed);
  syncControls();
});
document.querySelector("#help").addEventListener("click", () => {
  if (mode === "snake" && game.state === "playing") press("select");
  guide.showModal();
});

const keyMap = {
  Enter: "select", Escape: "menu", Backspace: "clear",
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
};

document.addEventListener("keydown", event => {
  if (guide.open || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || !powered) return;
  const { key } = event;
  const targetButton = event.target.closest("button");
  if (targetButton && (key === "Enter" || key === " ")) return;
  const mapped = keyMap[key] || (key === " " && mode !== "sms" ? "select" : null);
  if (mapped || ((key === "#" || key === "*") && mode === "sms")) {
    event.preventDefault();
    if (event.repeat && ["select", "menu", "#", "*"].includes(mapped || key)) return;
    const action = mapped || key;
    const visualKey = { left: "4", right: "6" }[action] || action;
    highlightKey(visualKey);
    press(action);
  } else if (mode === "sms" && Object.hasOwn(glyphs, key)) {
    event.preventDefault();
    if (sms.state === "saved") sms.state = "editing";
    commitTap();
    addSms(key);
    render();
  } else if (mode !== "sms" && /^[0-9]$/.test(key)) {
    event.preventDefault();
    if (!event.repeat || key !== "5") {
      highlightKey(key);
      press(key);
    }
  }
});

const keyAnimations = new WeakMap();
function highlightKey(key) {
  const button = dialButtons.find(candidate => candidate.dataset.key === key);
  if (!button) return;
  button.classList.add("pressed");
  clearTimeout(keyAnimations.get(button));
  keyAnimations.set(button, setTimeout(() => button.classList.remove("pressed"), 120));
}

function drawIcon(canvas) {
  const icon = canvas.dataset.icon;
  const ctx = canvas.getContext("2d");
  const accent = getComputedStyle(document.documentElement).getPropertyValue("--accent").trim();
  ctx.strokeStyle = ctx.fillStyle = accent;
  ctx.lineWidth = 1.65;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  function path(points) {
    ctx.beginPath();
    ctx.moveTo(...points[0]);
    points.slice(1).forEach(point => ctx.lineTo(...point));
    ctx.stroke();
  }

  if (icon === "brand") {
    ctx.beginPath();
    ctx.roundRect(0, 0, 32, 32, 7);
    ctx.fill();
    ctx.strokeStyle = "#fff8ed";
    ctx.beginPath();
    ctx.roundRect(10.5, 6, 11, 20, 2.5);
    ctx.stroke();
    ctx.strokeRect(13, 9.5, 6, 6);
    path([[14, 20], [18, 20]]);
    path([[15, 23], [17, 23]]);
  } else if (icon === "snake") {
    ctx.fillRect(2, 5, 10, 3);
    ctx.fillRect(9, 6, 3, 12);
    ctx.fillRect(10, 15, 10, 3);
    ctx.fillRect(17, 10, 3, 6);
    ctx.fillRect(5, 15, 2, 2);
    ctx.clearRect(18, 11, 1, 1);
  } else if (icon === "sms") {
    ctx.beginPath();
    ctx.roundRect(3, 5, 18, 14, 2);
    ctx.stroke();
    path([[4, 7], [12, 13], [20, 7]]);
  } else if (icon === "ring") {
    path([[9, 17], [9, 6], [19, 4], [19, 15]]);
    path([[9, 9], [19, 7]]);
    ctx.beginPath();
    ctx.ellipse(6.5, 17.5, 3, 2.3, -.35, 0, Math.PI * 2);
    ctx.ellipse(16.5, 15.5, 3, 2.3, -.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === "sound") {
    ctx.strokeStyle = "#656158";
    path([[3, 9], [7, 9], [12, 5], [12, 19], [7, 15], [3, 15], [3, 9]]);
    ctx.beginPath();
    ctx.arc(12, 12, 5, -.8, .8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(12, 12, 8, -.8, .8);
    ctx.stroke();
  } else if (icon === "keyboard") {
    ctx.strokeStyle = ctx.fillStyle = "#656158";
    ctx.beginPath();
    ctx.roundRect(2, 6, 20, 12, 2);
    ctx.stroke();
    for (let col = 0; col < 5; col += 1) ctx.fillRect(5 + col * 3, 9, 1.5, 1.5);
    ctx.fillRect(7, 13, 10, 1.5);
  }
}

document.querySelectorAll("canvas[data-icon]").forEach(drawIcon);
syncControls();
render();
