// PERSONALISED "???" things (the user's idea, 2026-12-16): when you have 10,000 coins the screen fades to black and the
// game asks if you want to spend them on your own thing. You type any name and DRAW it yourself on a 20 x 20 board
// (the game's colours, PAL). Its rarity is "???" (RARITY.custom, special: presents never give it). It can work in the
// restaurant and factory, evolve at the resort (Mega and Ultra forms, like fused things) and be traded (the drawing
// goes inside the trade code: customEncode / customDecode). Saying "Not now" keeps the coins; it asks again next game
// (Q key or the ??? button any time). SAVE.custom = { name: { rows, act } }. Loaded after fused.js.

const CUSTOM_COST = 10000, CUSTOM_N = 20, CUSTOM_MIN = 12;
const CUSTOM_ACTS = ['bounce', 'hop', 'float', 'wiggle', 'dance', 'spin', 'flutter', 'squish'];
const CUSTOM_COLS = Object.keys(PAL);   // colour letters; '.' = see-through
if (!SAVE.custom || typeof SAVE.custom !== 'object' || Array.isArray(SAVE.custom)) SAVE.custom = {};
delete SAVE.music;   // the music was removed (user); drop its old setting

// make the ??? thing and its 2 evolved forms from the saved drawing
function customRows(rows) {
  return Array.isArray(rows) && rows.length >= 1 && rows.length <= CUSTOM_N &&
    rows.every(r => typeof r === 'string' && r.length <= CUSTOM_N && [...r].every(ch => ch === '.' || PAL[ch])) && rows.some(r => /[^.]/.test(r));
}
function customRegister(name, data) {
  const had = ANY_THING[name]; if (had) return had.rarity === 'custom' && !had.stage ? had : null;
  if (!data || !customRows(data.rows)) return null;
  const act = CUSTOM_ACTS.includes(data.act) ? data.act : 'bounce';
  const base = { name, rarity: 'custom', act, fx: 'sparkle', snd: 'legendary', spr: spr(data.rows) };
  const mega = Object.assign({}, base, { name: 'Mega ' + name, spr: fuseOutline(base.spr, 'w'), base: name, stage: 1 });
  const ultra = Object.assign({}, base, { name: 'Ultra ' + name, fx: 'evoGod', spr: fuseOutline(fuseOutline(fuseCrown(base.spr), 'Y'), 'c'), base: name, stage: 2 });
  for (const t of [base, mega, ultra]) { EXTRA_THINGS.push(t); ANY_THING[t.name] = t; }
  EVO_NEXT[base.name] = mega.name; EVO_NEXT[mega.name] = ultra.name;
  return base;
}
for (const n in SAVE.custom) if (!customRegister(n, SAVE.custom[n])) delete SAVE.custom[n];
for (const n in SAVE.fused) if (!fuseRegister(n, SAVE.fused[n])) delete SAVE.fused[n];   // fused things with a ??? part (fused.js could not make them yet)

function customFree(name) { return !anyThing(name) && !anyThing('Mega ' + name) && !anyThing('Ultra ' + name); }
function customTrim(grid) {   // cut off the empty edges of the drawing
  let rows = grid.slice();
  while (rows.length && !/[^.]/.test(rows[0])) rows.shift();
  while (rows.length && !/[^.]/.test(rows[rows.length - 1])) rows.pop();
  if (!rows.length) return [];
  let a = CUSTOM_N, b = 0;
  for (const r of rows) { const m = r.match(/[^.]/), z = r.search(/[^.]\.*$/); if (m) { a = Math.min(a, m.index); b = Math.max(b, z); } }
  return rows.map(r => r.slice(a, b + 1));
}
function customPainted(grid) { return grid.join('').replace(/\./g, '').length; }

// pay 10,000 coins and make the thing. Returns { thing } or { error }
function customMake(name, grid, act) {
  name = String(name || '').trim().replace(/\s+/g, ' ');
  if (!name) return { error: 'Type a name for your thing first!' };
  if (name.length > 24) return { error: 'That name is too long (24 letters at most).' };
  if (!customFree(name)) return { error: 'There is already a thing called ' + name + '. Pick another name!' };
  if (!Array.isArray(grid) || customPainted(grid) < CUSTOM_MIN) return { error: 'Draw a bit more! (at least ' + CUSTOM_MIN + ' squares)' };
  if (SAVE.coins < CUSTOM_COST) return { error: 'You need 10,000 coins.' };
  const rows = customTrim(grid);
  if (!customRows(rows)) return { error: 'Something is wrong with the drawing.' };
  SAVE.coins -= CUSTOM_COST; shown -= CUSTOM_COST;
  SAVE.custom[name] = { rows, act: CUSTOM_ACTS.includes(act) ? act : 'bounce' };
  const t = customRegister(name, SAVE.custom[name]);
  SAVE.found[name] = (SAVE.found[name] || 0) + 1; save();   // saved at once: closing the game now can't lose it
  return { thing: t };
}

// ---------- trade codes: the drawing goes inside the code (only 0-9 a-z) ----------
// x <stage> <move> <name length (2)> <letters (3 each)> <width> then runs of <colour><count>
function customEncode(t) {
  const base = t.base || t.name, d = SAVE.custom[base]; if (!d) return null;
  const chars = [...base].map(ch => ch.codePointAt(0)).map(c => c > 46655 ? 63 : c);
  let s = 'x' + (t.stage || 0) + Math.max(0, CUSTOM_ACTS.indexOf(d.act)).toString(36) + chars.length.toString(36).padStart(2, '0');
  s += chars.map(c => c.toString(36).padStart(3, '0')).join('');
  const w = Math.max(...d.rows.map(r => r.length)), flat = d.rows.map(r => r.padEnd(w, '.')).join('');
  s += w.toString(36);
  for (let i = 0; i < flat.length;) {
    let j = i; while (j < flat.length && flat[j] === flat[i] && j - i < 35) j++;
    s += (flat[i] === '.' ? 0 : CUSTOM_COLS.indexOf(flat[i]) + 1).toString(36) + (j - i).toString(36); i = j;
  }
  return s;
}
function customDecode(s) {
  try {
    if (!/^x[0-2][0-9a-z]{3}/.test(s)) return null;
    const stage = +s[1], act = CUSTOM_ACTS[parseInt(s[2], 36)] || 'bounce', len = parseInt(s.substr(3, 2), 36);
    let p = 5, name = '';
    for (let k = 0; k < len; k++, p += 3) name += String.fromCodePoint(parseInt(s.substr(p, 3), 36));
    const w = parseInt(s[p++], 36); let flat = '';
    for (; p + 1 < s.length + 1 && p < s.length; p += 2) {
      const ci = parseInt(s[p], 36), n = parseInt(s[p + 1], 36);
      if (!(ci >= 0 && ci <= CUSTOM_COLS.length && n > 0)) return null;
      flat += (ci ? CUSTOM_COLS[ci - 1] : '.').repeat(n);
    }
    if (!name.trim() || !(w >= 1 && w <= CUSTOM_N) || flat.length % w) return null;
    const rows = []; for (let i = 0; i < flat.length; i += w) rows.push(flat.slice(i, i + w));
    return customRows(rows) ? { name: name.trim(), rows, act, stage } : null;
  } catch (e) { return null; }
}
// a friend's ??? thing arrives: same name + same drawing = the same thing; a different drawing gets a number
function customReceive(d) {
  const same = n => SAVE.custom[n] && SAVE.custom[n].rows.join('/') === d.rows.join('/');
  let name = d.name;
  for (let k = 2; !same(name) && !customFree(name); k++) name = d.name + ' ' + k;
  if (!same(name)) SAVE.custom[name] = { rows: d.rows, act: d.act };
  const base = customRegister(name, SAVE.custom[name]); if (!base) return null;
  return anyThing([name, 'Mega ' + name, 'Ultra ' + name][d.stage] || name);
}

// ---------- the question and the drawing board ----------
const customBtn = document.getElementById('customBtn'), customFade = document.getElementById('customFade');
const customAsk = document.getElementById('customAsk'), customMaker = document.getElementById('customMaker');
const customName = document.getElementById('customName'), customBoard = document.getElementById('customBoard'), customMsg = document.getElementById('customMsg');
const customCols = document.getElementById('customCols'), customActs = document.getElementById('customActs');
const customPrev = document.getElementById('customPrev'), customMakeBtn = document.getElementById('customMake');
const CU = { asked: false, fade: 0, grid: [], undo: [], col: 'k', act: 'bounce', t: 0, down: false, reveal: null };

function customShown() { return customFade.classList.contains('show') || customAsk.classList.contains('show') || customMaker.classList.contains('show'); }
function customBusy() {   // something else is on screen: wait with the question
  return state === 'loading' || state === 'playing' || dailyShown() || restOpen() || resortOpen() ||
    (typeof fuseOpen === 'function' && fuseOpen()) || (typeof factOpen === 'function' && factOpen()) ||
    col.classList.contains('show') || tradeEl.classList.contains('show') || introEl.classList.contains('show');
}
// the screen fades to black, then the question. force = the ??? button / Q key
function customOffer(force) {
  if (typeof featureOn === 'function' && !featureOn('custom')) return false;   // Main Game: ??? is still locked (unlock.js)
  if (customShown() || state === 'playing' || state === 'loading') return false;
  if (!force && (CU.asked || SAVE.coins < CUSTOM_COST || shown < CUSTOM_COST || customBusy())) return false;
  CU.asked = true;
  if (SAVE.coins < CUSTOM_COST) { hint.textContent = 'A ??? thing costs 10,000 coins. You need ' + (CUSTOM_COST - SAVE.coins) + ' more!'; sfx('click'); return false; }
  col.classList.remove('show'); banner.classList.remove('show');
  customFade.classList.add('show'); CU.fade = 0; audioOn(); sfx('rare');
  return true;
}
function customNo() { customAsk.classList.remove('show'); customMaker.classList.remove('show'); customFade.classList.remove('show'); CU.fade = -1; }
function customYes() {
  customAsk.classList.remove('show'); customMaker.classList.add('show');
  if (CU.grid.length !== CUSTOM_N) CU.grid = Array(CUSTOM_N).fill('.'.repeat(CUSTOM_N));
  CU.undo = []; customMsg.textContent = 'Type a name, pick colours and draw your thing!'; customDraw(); sfx('click');
}
function customPaint(x, y) {
  if (x < 0 || y < 0 || x >= CUSTOM_N || y >= CUSTOM_N) return;
  const r = CU.grid[y]; if (r[x] === CU.col) return;
  CU.grid[y] = r.slice(0, x) + CU.col + r.slice(x + 1); customDraw();
}
function customDraw() {
  const c = customBoard.getContext('2d'), k = 16;
  c.fillStyle = '#000'; c.fillRect(0, 0, CUSTOM_N * k, CUSTOM_N * k);
  for (let y = 0; y < CUSTOM_N; y++) for (let x = 0; x < CUSTOM_N; x++) {
    const ch = CU.grid[y][x];
    c.fillStyle = ch === '.' ? ((x + y) % 2 ? '#1a1a24' : '#14141c') : PAL[ch]; c.fillRect(x * k, y * k, k - 1, k - 1);
  }
  const n = customPainted(CU.grid), ok = String(customName.value || '').trim() && n >= CUSTOM_MIN;
  customMakeBtn.classList.toggle('off', !ok);
}
function customMakeIt() {
  const r = customMake(customName.value, CU.grid, CU.act);
  if (r.error) { customMsg.textContent = r.error; sfx('click'); return r; }
  customNo(); showCoins(); showCount(); audioOn();
  CU.reveal = r.thing; CU.grid = []; customName.value = '';
  banner.classList.remove('show'); openPresent(r.thing);
  return r;
}
// called every frame from update (game.js): the fade, the question, the live preview, the reveal banner
function customUpdate(dt) {
  CU.t += dt;
  if (!customShown()) customOffer(false);
  if (customFade.classList.contains('show') && !customAsk.classList.contains('show') && !customMaker.classList.contains('show') && CU.fade >= 0) {
    CU.fade += dt; if (CU.fade > 1.5) { customAsk.classList.add('show'); CU.fade = -1; sfx('legendary'); }
  }
  if (customMaker.classList.contains('show')) {
    const c = customPrev.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 40, 40);
    const rows = customTrim(CU.grid);
    if (rows.length) { const s = spr(rows), p = ACTS[CU.act](Math.floor(CU.t * 8) % 8); drawSpr(c, s, 20 + (p.x || 0), 34 + (p.y || 0), p); }
  }
  if (CU.reveal && state === 'done' && cur === CU.reveal) {   // the show finished: it is NEW and it is yours
    newEl.style.display = 'inline'; gainEl.textContent = 'YOURS!'; hint.textContent = 'Your very own ??? thing! Click to close it'; CU.reveal = null;
  }
}
function customKey(e) {
  if (e.key === 'Escape') { customNo(); return; }
  if (customAsk.classList.contains('show')) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); customYes(); } }
  else if (customMaker.classList.contains('show') && e.key === 'Enter') customMakeIt();
}

// the colour buttons and move buttons
for (const ch of CUSTOM_COLS.concat('.')) {
  const b = document.createElement('button'); b.className = 'ccol' + (ch === CU.col ? ' on' : '');
  b.style.background = ch === '.' ? '#000' : PAL[ch]; b.textContent = ch === '.' ? 'X' : ''; b.title = ch === '.' ? 'Eraser' : 'Colour';
  b.addEventListener('click', e => { e.stopPropagation(); CU.col = ch; for (const o of customCols.children) o.classList.remove('on'); b.classList.add('on'); });
  customCols.appendChild(b);
}
for (const a of CUSTOM_ACTS) {
  const b = document.createElement('button'); b.className = 'tb cact' + (a === CU.act ? ' on' : ''); b.textContent = a.toUpperCase();
  b.addEventListener('click', e => { e.stopPropagation(); CU.act = a; for (const o of customActs.children) o.classList.remove('on'); b.classList.add('on'); });
  customActs.appendChild(b);
}
function customCell(e) {
  const r = customBoard.getBoundingClientRect();
  return [Math.floor((e.clientX - r.left) / r.width * CUSTOM_N), Math.floor((e.clientY - r.top) / r.height * CUSTOM_N)];
}
customBoard.addEventListener('pointerdown', e => { e.preventDefault(); CU.down = true; CU.undo.push(CU.grid.slice()); if (CU.undo.length > 50) CU.undo.shift(); customPaint(...customCell(e)); });
customBoard.addEventListener('pointermove', e => { if (CU.down) customPaint(...customCell(e)); });
window.addEventListener('pointerup', () => { CU.down = false; });
for (const el of [customFade, customAsk, customMaker]) el.addEventListener('click', e => e.stopPropagation());
customName.addEventListener('input', () => customDraw());
customBtn.addEventListener('click', e => { e.stopPropagation(); customOffer(true); });
document.getElementById('customYes').addEventListener('click', e => { e.stopPropagation(); customYes(); });
document.getElementById('customNo').addEventListener('click', e => { e.stopPropagation(); customNo(); });
document.getElementById('customCancel').addEventListener('click', e => { e.stopPropagation(); customNo(); });
document.getElementById('customUndo').addEventListener('click', e => { e.stopPropagation(); if (CU.undo.length) { CU.grid = CU.undo.pop(); customDraw(); } });
document.getElementById('customClear').addEventListener('click', e => { e.stopPropagation(); CU.undo.push(CU.grid.slice()); CU.grid = Array(CUSTOM_N).fill('.'.repeat(CUSTOM_N)); customDraw(); });
customMakeBtn.addEventListener('click', e => { e.stopPropagation(); customMakeIt(); });

Object.assign(window.GAME, { customMake, customOffer, customYes, customNo, customMakeIt, customShown, customEncode, customDecode, customRegister, customTrim,
  get custom() { return CU; } });
