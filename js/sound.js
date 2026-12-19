// Sounds made in code (WebAudio). sfx(name) plays one; the audio starts on the first click (browsers require that).
// The save (browser storage, key 'openthepresent', always inside try/catch) also lives here, because this file loads
// first: SAVE = { muted, found: { thing name: how many times } }.
// 3 SAVE SLOTS (title.js): slot 1 = key 'openthepresent' (the old save), slot 2 = 'openthepresent-2', slot 3 = 'openthepresent-3'.
// 'openthepresent-slot' remembers which slot is loaded; switching to another slot reloads the page.
const SLOT_KEY = 'openthepresent-slot', SLOT_N = 3;
function slotKey(n) { return n === 1 ? 'openthepresent' : 'openthepresent-' + n; }
let SLOT = 1;
try { SLOT = parseInt(localStorage.getItem(SLOT_KEY), 10) || 1; } catch (e) { SLOT = 1; }
if (!(SLOT >= 1 && SLOT <= SLOT_N)) SLOT = 1;
const SAVE_KEY = slotKey(SLOT);
let SAVE = {}, saveOff = false;   // saveOff: stop saving (a slot was deleted and the page reloads)
try { SAVE = JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') || {}; } catch (e) { SAVE = {}; }
if (typeof SAVE.found !== 'object' || !SAVE.found) SAVE.found = {};
function save() { if (saveOff) return; try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) {} }

let actx = null, master = null, muted = SAVE.muted === true;
function setMuted(m) { muted = m; SAVE.muted = m; if (master) master.gain.value = muted ? 0 : 0.5; save(); }

function audioOn() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
  actx = new AC(); master = actx.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(actx.destination);
}

// one note: freq (Hz) sliding to `to`, starting `at` seconds from now
function tone(freq, dur, o = {}) {
  if (!actx) return;
  const t = actx.currentTime + (o.at || 0), osc = actx.createOscillator(), g = actx.createGain();
  osc.type = o.type || 'square'; osc.frequency.setValueAtTime(freq, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  if (o.vib) { const l = actx.createOscillator(), lg = actx.createGain(); l.frequency.value = o.vib; lg.gain.value = freq * 0.04;
    l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + dur); }
  const v = o.vol || 0.2; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(o.out || master); osc.start(t); osc.stop(t + dur + 0.05);
}

// a burst of noise through a filter (hiss, footsteps, crash, boom)
function noise(dur, o = {}) {
  if (!actx) return;
  const t = actx.currentTime + (o.at || 0), n = Math.max(1, Math.floor(actx.sampleRate * dur));
  const buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  src.buffer = buf; f.type = o.filter || 'lowpass'; f.frequency.setValueAtTime(o.freq || 1500, t);
  if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + dur);
  const v = o.vol || 0.3; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(master); src.start(t); src.stop(t + dur + 0.05);
}

const SFX = {
  // the present
  rattle() { for (let i = 0; i < 3; i++) noise(0.06, { at: i * 0.09, freq: 700, vol: 0.3 }); },
  pop() { noise(0.12, { freq: 2500, vol: 0.25 }); tone(500, 0.12, { to: 1000, vol: 0.15 }); },
  click() { tone(800, 0.05, { vol: 0.08 }); },
  // rarity jingles (played when the thing is out)
  uncommon() { [659, 880].forEach((f, i) => tone(f, 0.16, { at: i * 0.09, type: 'triangle', vol: 0.12 })); },
  rare() { [784, 988, 1175].forEach((f, i) => tone(f, 0.2, { at: i * 0.08, type: 'triangle', vol: 0.15 })); },
  epic() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.25, { at: i * 0.08, type: 'square', vol: 0.1 })); },
  legendary() { [523, 523, 523, 659, 784, 0, 659, 784, 1047].forEach((f, i) => f && tone(f, i === 8 ? 0.8 : 0.16, { at: i * 0.13, vol: 0.13 }));
    [262, 330, 392].forEach(f => tone(f, 1.2, { at: 0.9, type: 'triangle', vol: 0.12 })); },
  mythic() { [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.18, { at: i * 0.07, type: 'triangle', vol: 0.12 }));
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 1.8, { at: 0.6 + i * 0.03, type: 'sine', vol: 0.1, vib: 5 }));
    for (let i = 0; i < 12; i++) tone(2000 + (i % 4) * 400, 0.08, { at: 0.7 + i * 0.09, type: 'triangle', vol: 0.05 });
    noise(1.2, { at: 0.55, freq: 200, to: 60, vol: 0.4 }); },
  super() { [262, 392, 523, 784, 1047, 1568, 2093].forEach((f, i) => tone(f, 0.22, { at: i * 0.09, type: 'square', vol: 0.08 }));
    [523, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 2.4, { at: 0.7 + i * 0.04, type: 'sine', vol: 0.09, vib: 6 }));
    for (let i = 0; i < 16; i++) tone(1800 + (i % 5) * 350, 0.07, { at: 0.8 + i * 0.08, type: 'triangle', vol: 0.05 });
    noise(1.6, { at: 0.6, freq: 120, to: 40, vol: 0.5 }); tone(65, 1.8, { at: 0.6, type: 'sawtooth', vol: 0.12 }); },
  // the things
  meow() { tone(700, 0.45, { to: 500, type: 'triangle', vol: 0.18, vib: 8 }); },
  woof() { for (let i = 0; i < 2; i++) { tone(260, 0.12, { at: i * 0.25, to: 160, type: 'sawtooth', vol: 0.2 }); noise(0.08, { at: i * 0.25, freq: 900, vol: 0.2 }); } },
  ribbit() { for (let i = 0; i < 2; i++) tone(180, 0.18, { at: i * 0.3, to: 260, type: 'square', vol: 0.12, vib: 40 }); },
  quack() { for (let i = 0; i < 3; i++) tone(500, 0.12, { at: i * 0.2, to: 350, type: 'sawtooth', vol: 0.12, vib: 30 }); },
  splash() { noise(0.4, { freq: 3000, to: 500, vol: 0.35 }); },
  boing() { tone(150, 0.5, { to: 600, type: 'sine', vol: 0.2, vib: 12 }); },
  ding() { tone(1319, 0.6, { type: 'triangle', vol: 0.2 }); tone(1976, 0.4, { at: 0.08, type: 'sine', vol: 0.1 }); },
  slide() { tone(300, 0.6, { to: 700, type: 'sine', vol: 0.15, vib: 6 }); tone(700, 0.6, { to: 250, type: 'sine', vol: 0.15, vib: 6, at: 0.6 }); },
  sad() { [392, 370, 349, 330].forEach((f, i) => tone(f, i < 3 ? 0.35 : 0.9, { at: i * 0.4, type: 'sawtooth', vol: 0.12, vib: i < 3 ? 0 : 6 })); },
  flutter() { for (let i = 0; i < 10; i++) noise(0.03, { at: i * 0.07, filter: 'bandpass', freq: 2000, vol: 0.2 }); },
  launch() { noise(1.2, { freq: 300, to: 2500, vol: 0.5 }); tone(100, 1.2, { to: 800, type: 'sawtooth', vol: 0.12 }); },
  beep() { [880, 660, 990, 880].forEach((f, i) => tone(f, 0.1, { at: i * 0.15, vol: 0.12 })); },
  ooo() { tone(300, 1.2, { to: 200, type: 'sine', vol: 0.2, vib: 5 }); },
  roar() { noise(1.0, { freq: 900, to: 200, vol: 0.6 }); tone(160, 1.0, { to: 60, type: 'sawtooth', vol: 0.4, vib: 40 }); },
  bubble() { for (let i = 0; i < 6; i++) tone(400 + i * 90, 0.08, { at: i * 0.12, to: 900 + i * 90, type: 'sine', vol: 0.15 }); },
  squish() { tone(120, 0.3, { to: 400, type: 'sine', vol: 0.2 }); noise(0.2, { at: 0.1, freq: 600, vol: 0.2 }); },
  cha() { [523, 523, 523].forEach((f, i) => { tone(f, 0.1, { at: i * 0.18, vol: 0.12 }); noise(0.05, { at: i * 0.18, filter: 'highpass', freq: 5000, vol: 0.2 }); }); },
  fire() { noise(1.0, { freq: 600, to: 2000, vol: 0.4 }); },
  ufo() { tone(600, 1.5, { to: 900, type: 'sine', vol: 0.15, vib: 7 }); },
  magic() { for (let i = 0; i < 8; i++) tone(1000 + i * 150, 0.15, { at: i * 0.06, type: 'triangle', vol: 0.1 }); },
  rumble() { noise(1.6, { freq: 200, to: 80, vol: 0.8 }); tone(50, 1.4, { type: 'sine', vol: 0.4, vib: 10 }); },
  fanfare() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, { at: 1.6 + i * 0.1, type: 'triangle', vol: 0.12 })); },
  // sounds for more-things.js
  scream() { tone(900, 0.9, { to: 1400, type: 'sawtooth', vol: 0.12, vib: 18 }); },
  thud() { noise(0.25, { freq: 250, vol: 0.6 }); tone(70, 0.25, { to: 40, type: 'sine', vol: 0.4 }); },
  honk() { for (let i = 0; i < 2; i++) tone(330, 0.22, { at: i * 0.3, type: 'square', vol: 0.15, vib: 12 }); },
  chomp() { for (let i = 0; i < 3; i++) { noise(0.07, { at: i * 0.18, freq: 500, vol: 0.4 }); tone(200, 0.07, { at: i * 0.18, to: 80, vol: 0.15 }); } },
  fart() { tone(95, 0.8, { to: 55, type: 'sawtooth', vol: 0.25, vib: 22 }); noise(0.8, { freq: 220, vol: 0.25 }); },
  gallop() { for (let i = 0; i < 8; i++) noise(0.04, { at: i * 0.12 + (i % 2) * 0.04, freq: 600, vol: 0.4 }); },
  disco() { [110, 110, 165, 110, 147, 110, 165, 196].forEach((f, i) => { tone(f, 0.12, { at: i * 0.15, type: 'square', vol: 0.12 }); noise(0.03, { at: i * 0.15 + 0.075, filter: 'highpass', freq: 6000, vol: 0.15 }); }); },
  buzz() { tone(220, 1.4, { type: 'sawtooth', vol: 0.07, vib: 35 }); },
  alarm() { for (let i = 0; i < 12; i++) tone(i % 2 ? 1300 : 1000, 0.07, { at: i * 0.09, type: 'square', vol: 0.08 }); },
  moo() { tone(170, 1.1, { to: 120, type: 'sawtooth', vol: 0.15, vib: 4 }); },
  wind() { noise(1.6, { filter: 'bandpass', freq: 300, to: 1500, vol: 0.5 }); },
  laser() { for (let i = 0; i < 3; i++) tone(1600, 0.22, { at: i * 0.28, to: 200, type: 'square', vol: 0.1 }); },
  // sounds for weird-things.js and coins
  modem() { [1200, 2100, 1650, 980, 2400].forEach((f, i) => tone(f, 0.25, { at: i * 0.22, to: f * 1.3, type: 'square', vol: 0.06, vib: 60 })); noise(0.6, { at: 1.1, filter: 'bandpass', freq: 2500, vol: 0.25 }); },
  tick() { for (let i = 0; i < 8; i++) tone(i % 2 ? 1800 : 1400, 0.03, { at: i * 0.15, type: 'square', vol: 0.08 }); },
  march() { for (let i = 0; i < 6; i++) noise(0.08, { at: i * 0.2, freq: i % 2 ? 1200 : 400, vol: 0.45 }); },
  mystery() { [440, 554, 466, 587].forEach((f, i) => tone(f, 0.45, { at: i * 0.3, type: 'sine', vol: 0.15, vib: 6 })); },
  snap() { noise(0.05, { filter: 'highpass', freq: 3000, vol: 0.9 }); tone(2500, 0.05, { to: 400, vol: 0.2 }); },
  gloop() { for (let i = 0; i < 4; i++) tone(180 - i * 20, 0.25, { at: i * 0.22, to: 60, type: 'sine', vol: 0.25 }); },
  gong() { tone(110, 2.2, { type: 'sine', vol: 0.4, vib: 3 }); tone(165, 1.8, { type: 'triangle', vol: 0.15 }); noise(0.3, { freq: 3000, to: 500, vol: 0.2 }); },
  coin() { tone(1319, 0.06, { type: 'square', vol: 0.05 }); tone(1760, 0.1, { at: 0.05, type: 'square', vol: 0.05 }); },
  coins() { for (let i = 0; i < 10; i++) tone(1500 + (i % 3) * 300, 0.1, { at: i * 0.08, type: 'square', vol: 0.06 }); },
  boom() { noise(1.6, { freq: 900, to: 60, vol: 0.7 }); tone(70, 1.2, { to: 30, type: 'sine', vol: 0.5 }); },
  kazoo() { [330, 392, 349, 440].forEach((f, i) => tone(f, 0.22, { at: i * 0.22, type: 'sawtooth', vol: 0.12, vib: 18 })); },
  whale() { tone(220, 1.4, { to: 520, type: 'sine', vol: 0.25, vib: 5 }); tone(520, 1.2, { at: 1.3, to: 180, type: 'sine', vol: 0.2, vib: 5 }); },
  coo() { [0, 0.35].forEach(a => tone(420, 0.3, { at: a, to: 330, type: 'sine', vol: 0.2, vib: 8 })); },
  squawk() { [0, 0.3].forEach(a => tone(900, 0.25, { at: a, to: 600, type: 'sawtooth', vol: 0.12, vib: 30 })); },
  // the mutation lab (mutate.js)
  mutZap() { for (let i = 0; i < 6; i++) { tone(90 + i * 40, 0.18, { at: i * 0.12, to: 1200, type: 'sawtooth', vol: 0.06 }); noise(0.05, { at: i * 0.12, filter: 'highpass', freq: 5000, vol: 0.2 }); } },
  mutBubble() { for (let i = 0; i < 3; i++) tone(250 + Math.random() * 300, 0.07, { at: i * 0.05, to: 700 + Math.random() * 500, type: 'sine', vol: 0.1 }); },
  mutReveal() { [196, 233, 294, 349, 466, 587].forEach((f, i) => tone(f, 0.22, { at: i * 0.08, type: 'square', vol: 0.08, vib: 9 }));
    tone(587, 1.2, { at: 0.5, type: 'sine', vol: 0.12, vib: 7 }); tone(880, 1.0, { at: 0.55, to: 440, type: 'triangle', vol: 0.06, vib: 12 }); },
  theremin() { tone(440, 1.6, { to: 880, type: 'sine', vol: 0.2, vib: 7 }); tone(880, 1, { at: 1.5, to: 330, type: 'sine', vol: 0.18, vib: 7 }); },
};

function sfx(name) { if (!actx || muted) return; const f = SFX[name]; if (f) try { f(); } catch (e) {} }
