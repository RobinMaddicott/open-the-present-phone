// MAIN GAME unlocks (user's idea, 2026-12-19). In a MAIN GAME slot (SAVE.mode = 'main', title.js) every place starts
// LOCKED: its button shows a padlock. They open one by one in the order of UNLOCKS: you need the coins (they are
// PAID) and you must have found a thing of that rarity (or rarer). Press the padlock: a golden key flies in, turns,
// the lock springs open and bursts (the key animation on #unlockC). FREE PLAY = everything open, like before.
// HARD (user, 2026-12-19: "a lot harder", then "a bit too hard", then "a tiny bit too hard", then "too hard", then "a bit harder") and SECRET: a locked button only shows a padlock and LOCKED / NEXT LOCK,
// never the place's name (user: no names before you get it); the key animation shows the name.
// SAVE.unlocked = [ids]. Locked buttons and keys are stopped here (capture listeners), so the places need no changes;
// only the automatic ??? offer (custom.js) and the daily reward (game.js startGame) ask featureOn().

const UNLOCKS = [
  { id: 'col', name: 'COLLECTION', btn: 'colBtn', key: 'c', coins: 30, rar: 'uncommon', more: 'Daily rewards are on now too!' },
  { id: 'gallery', name: 'GALLERY', btn: 'galBtn', key: 'a', coins: 150, rar: 'rare' },
  { id: 'rest', name: 'RESTAURANT', btn: 'restBtn', key: 'r', coins: 400, rar: 'rare' },
  { id: 'resort', name: 'RESORT', btn: 'resortBtn', key: 'b', coins: 800, rar: 'epic' },
  { id: 'trade', name: 'TRADING', btn: 'tradeBtn', key: 't', coins: 1600, rar: 'epic' },
  { id: 'fuse', name: 'FUSE MACHINE', btn: 'fuseBtn', key: 'u', coins: 3000, rar: 'legendary' },
  { id: 'mutate', name: 'MUTATION LAB', btn: 'mutBtn', key: 'x', coins: 5000, rar: 'legendary' },
  { id: 'factory', name: 'PINEAPPLE FACTORY', btn: 'factBtn', key: 'p', coins: 8000, rar: 'mythic' },
  { id: 'custom', name: '??? THINGS', btn: 'customBtn', key: 'q', coins: 13000, rar: 'mythic', more: 'Make your own thing (10,000 coins each).' },
];
if (!Array.isArray(SAVE.unlocked)) SAVE.unlocked = [];
SAVE.unlocked = SAVE.unlocked.filter(id => UNLOCKS.some(u => u.id === id));

function mainGame() { return SAVE.mode === 'main'; }
function featureOn(id) { return !mainGame() || SAVE.unlocked.includes(id) || !UNLOCKS.some(u => u.id === id); }
function unlockNext() { return UNLOCKS.find(u => !SAVE.unlocked.includes(u.id)) || null; }
// have you ever found a thing of rarity r or rarer (evolved forms count too)?
function rarFound(r) { const need = RAR_LADDER.indexOf(r); return Object.keys(SAVE.found).some(n => { const t = anyThing(n); return !!t && RAR_LADDER.indexOf(t.rarity) >= need; }); }
function unlockCan(u) { return SAVE.coins >= u.coins && rarFound(u.rar); }

// ---------- the buttons ----------
const UL_LOCK = spr(['.lll.', 'l...l', 'l...l', 'YYYYY', 'yYkYy', 'yykyy', 'yyyyy']);
{ try { const c = newCanvas(5, 7); drawSpr(c.getContext('2d'), UL_LOCK, 2.5, 7);
    if (c.toDataURL && document.documentElement) document.documentElement.style.setProperty('--lock', 'url(' + c.toDataURL() + ')'); } catch (e) {} }
function unlockApply() {
  const next = unlockNext();
  for (const u of UNLOCKS) {
    const b = document.getElementById(u.btn); if (!b) continue;
    const locked = !featureOn(u.id);
    b.classList.toggle('locked', locked); b.classList.toggle('nextLock', locked && u === next); b.classList.toggle('canUnlock', locked && u === next && unlockCan(u));
    if (locked) b.title = u === next ? 'NEXT LOCK: ' + u.coins + ' coins + a ' + RARITY[u.rar].label + ' thing' : 'LOCKED'; else if (b.dataset && b.dataset.tip) b.title = b.dataset.tip;
  }
}
for (const u of UNLOCKS) { const b = document.getElementById(u.btn); if (b && b.dataset) b.dataset.tip = b.title || ''; }

// a box with a title and lines (the same box as the first-visit explanations, game.js #intro)
function lockInfo(title, lines) {
  document.getElementById('introT').textContent = title;
  const box = document.getElementById('introP'); box.innerHTML = '';
  for (const l of lines) { const p = document.createElement('p'); p.textContent = l; box.appendChild(p); }
  introEl.classList.add('show'); sfx('click');
}
function needLines(u) {
  return ['The NEXT LOCK needs:', u.coins + ' coins (you have ' + SAVE.coins + ')' + (SAVE.coins >= u.coins ? ' - OK!' : ''),
    'a ' + RARITY[u.rar].label + ' thing (or rarer)' + (rarFound(u.rar) ? ' - found it!' : ' - not found yet')];
}
// press a padlock: unlock it (the key animation) or say what is still needed
function unlockTry(id) {
  const u = UNLOCKS.find(x => x.id === id);
  if (!u || featureOn(id)) return { ok: true, already: true };
  if (ULA.on || state === 'playing' || state === 'loading') return { error: 'busy' };
  const next = unlockNext();
  if (next !== u) { lockInfo('LOCKED', ['Locks open one by one.', 'Open the NEXT LOCK first!'].concat(needLines(next))); return { error: 'first ' + next.id }; }
  if (!unlockCan(u)) { lockInfo('NEXT LOCK', needLines(u).concat(['Keep opening presents!'])); return { error: 'need' }; }
  SAVE.coins -= u.coins; SAVE.unlocked.push(u.id); save();
  shown -= u.coins; showCoins();
  col.classList.remove('show'); banner.classList.remove('show');
  unlockAnim(u); return { ok: true };
}

// ---------- the key animation ----------
const UW = 120, UH = 68, LOCK_X = 60, HOLE_Y = 43;
const unlockFx = document.getElementById('unlockFx'), unlockC = document.getElementById('unlockC'), unlockX = unlockC.getContext('2d');
const unlockT = document.getElementById('unlockT');
const ULA = { on: false, t: 0, u: null, parts: [], trail: [], done: {} };
function ulEase(u) { return 1 - Math.pow(1 - Math.min(1, Math.max(0, u)), 3); }
function ulBounce(x) {   // falls and bounces twice
  const n = 7.5625, d = 2.75; x = Math.min(1, Math.max(0, x));
  if (x < 1 / d) return n * x * x; if (x < 2 / d) return n * (x -= 1.5 / d) * x + 0.75; if (x < 2.5 / d) return n * (x -= 2.25 / d) * x + 0.9375; return n * (x -= 2.625 / d) * x + 0.984375;
}
function unlockAnim(u) {
  Object.assign(ULA, { on: true, t: 0, u, parts: [], trail: [], done: {} });
  unlockT.innerHTML = ''; unlockT.classList.remove('show'); unlockFx.classList.add('show'); sizeUnlock(); audioOn();
}
function sizeUnlock() {
  const W = window.innerWidth || 1280, H = window.innerHeight || 720, k = Math.max(1, Math.floor(Math.min(W / UW, H / UH)));
  unlockC.style.width = UW * k + 'px'; unlockC.style.height = UH * k + 'px'; unlockT.style.fontSize = Math.max(14, k * 3) + 'px';
}
function ulLock(c, x, y, open, shake) {   // the padlock: body top at y, shackle lifted by `open` pixels
  x += shake;
  const sy = y - 14 - open;
  rect(c, x - 9, sy, 18, 3, '#8b9bb4'); rect(c, x - 9, sy, 18, 1, '#c0cbdc');
  rect(c, x - 9, sy, 3, 16 + open, '#8b9bb4'); rect(c, x - 9, sy, 1, 16 + open, '#c0cbdc');
  rect(c, x + 6, sy, 3, 14, '#8b9bb4'); rect(c, x + 8, sy, 1, 14, '#5a6988');   // the short side comes out of the lock when it opens
  rect(c, x - 13, y, 26, 20, '#7a4a10'); rect(c, x - 12, y + 1, 24, 18, '#feae34');
  rect(c, x - 12, y + 1, 24, 2, '#fee761'); rect(c, x - 12, y + 1, 2, 18, '#fee761'); rect(c, x - 12, y + 17, 24, 2, '#c07020');
  for (let k = 0; k < 3; k++) px(c, x - 8 + k * 8, y + 15, '#c07020');
  rect(c, x - 2, HOLE_Y - 2 + (y - 34), 4, 4, '#222034'); rect(c, x - 1, HOLE_Y + 2 + (y - 34), 2, 4, '#222034');
}
function ulKeySide(c, tx, ty) {   // the key seen from the side, its tip at (tx, ty), pointing right
  tx = Math.round(tx); ty = Math.round(ty);
  rect(c, tx - 13, ty - 1, 13, 2, '#feae34'); rect(c, tx - 13, ty - 1, 13, 1, '#fee761');
  rect(c, tx - 4, ty + 1, 2, 2, '#feae34'); rect(c, tx - 1, ty + 1, 1, 3, '#feae34');
  rect(c, tx - 20, ty - 4, 8, 8, '#c07020'); rect(c, tx - 19, ty - 3, 6, 6, '#fee761'); rect(c, tx - 17, ty - 1, 2, 2, '#c07020');
}
function ulKeyFront(c, x, y, w) {   // the key's bow seen from the front, w = how wide it looks (turning)
  w = Math.max(1, Math.round(w)); rect(c, x - Math.floor(w / 2), y - 4, w, 8, '#c07020');
  if (w > 2) rect(c, x - Math.floor(w / 2) + 1, y - 3, w - 2, 6, '#fee761');
  if (w > 4) rect(c, x - 1, y - 1, 2, 2, '#c07020');
}
function unlockDraw() {
  const c = unlockX, t = ULA.t, u = ULA.u; c.clearRect(0, 0, UW, UH);
  const drop = ulBounce(t / 0.5), ly = Math.round(-40 + drop * 74);   // body top: from above the screen to y 34
  const bodyY = t < 0.5 ? ly : 34;
  const pop = t >= 2.1 ? Math.round(ulEase((t - 2.1) / 0.25) * 7 - (t > 2.35 && t < 2.5 ? 1 : 0)) : 0;
  const shake = t >= 2.1 && t < 2.6 ? (Math.floor(t * 30) % 2 ? 1 : -1) : 0;
  if (t >= 2.6) {   // burst: rays, pieces, sparkles
    drawRays(c, RARITY[u.rar].css, t * 8, 14, LOCK_X - BOX_X, 40 - BOX_TOP);
    if (t < 2.7) rect(c, 0, 0, UW, UH, '#ffffff');
    for (const p of ULA.parts) { const s = t - 2.6; const x = p.x + p.vx * s, y = p.y + p.vy * s + 40 * s * s; if (y < UH) rect(c, x, y, p.w, p.w, p.col); }
    for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + t, d = 14 + (k % 3) * 6 + Math.sin(t * 3 + k) * 3; drawSpr(c, (k + Math.floor(t * 6)) % 2 ? FXS.star : FXS.spark, LOCK_X + Math.cos(a) * d * 1.6, 44 + Math.sin(a) * d); }
    return;
  }
  ulLock(c, LOCK_X, bodyY, pop, shake);
  if (t >= 0.5 && t < 1.5) {   // the key flies in on a curve with a sparkle trail, then slides into the keyhole
    const v = ulEase((t - 0.5) / 0.8), m = 1 - v, x0 = -10, y0 = 70, cx = 20, cy = 0, x1 = LOCK_X - 6, y1 = HOLE_Y;
    let tx = m * m * x0 + 2 * m * v * cx + v * v * x1, ty = m * m * y0 + 2 * m * v * cy + v * v * y1;
    if (t >= 1.3) tx = x1 + ulEase((t - 1.3) / 0.2) * 6;
    ULA.trail.push([tx - 16, ty]); if (ULA.trail.length > 14) ULA.trail.shift();
    ULA.trail.forEach(([x, y], k) => { if (k % 2 === 0) px(c, x + Math.sin(k + t * 20) * 2, y + Math.cos(k * 2) * 2, k % 4 ? '#fee761' : '#ffffff'); });
    if (t >= 1.3) { ulKeySide(c, Math.min(tx, LOCK_X - 2), ty); } else ulKeySide(c, tx, ty);
  } else if (t >= 1.5 && t < 2.1) {   // seen from the front, the key turns
    const a = Math.min(1, (t - 1.5) / 0.5) * Math.PI;
    ulKeyFront(c, LOCK_X, HOLE_Y, 8 * Math.abs(Math.cos(a)));
  } else if (t >= 2.1) ulKeyFront(c, LOCK_X + shake, HOLE_Y, 8);
}
function unlockBurst() {
  const cols = ['#feae34', '#fee761', '#c07020', '#8b9bb4', '#c0cbdc', '#ffffff'];
  for (let k = 0; k < 60; k++) {
    const a = Math.random() * Math.PI * 2, sp = 20 + Math.random() * 60;
    ULA.parts.push({ x: LOCK_X - 12 + Math.random() * 24, y: 22 + Math.random() * 30, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 30, w: 1 + (k % 3 === 0 ? 1 : 0), col: cols[k % cols.length] });
  }
}
function unlockSnd(at, f) { if (ULA.t >= at && !ULA.done[at]) { ULA.done[at] = true; f(); } }
function unlockUpdate(dt) {
  if (!ULA.on) return;
  ULA.t += dt;
  unlockSnd(0.45, () => noise(0.08, { freq: 300, vol: 0.4 }));   // the lock lands
  unlockSnd(0.5, () => noise(0.7, { freq: 600, to: 4000, filter: 'bandpass', vol: 0.18 }));   // whoosh
  unlockSnd(1.3, () => { noise(0.05, { freq: 3000, vol: 0.2 }); tone(900, 0.05, { vol: 0.08 }); });   // in the keyhole
  unlockSnd(1.6, () => tone(1400, 0.04, { vol: 0.1 }));
  unlockSnd(2.0, () => { noise(0.06, { freq: 2000, vol: 0.3 }); tone(500, 0.08, { vol: 0.12 }); });   // clunk
  unlockSnd(2.1, () => { sfx('pop'); tone(700, 0.15, { to: 1400, type: 'triangle', vol: 0.12 }); });   // the shackle springs open
  unlockSnd(2.6, () => {
    unlockBurst(); sfx('legendary'); noise(0.6, { freq: 1200, to: 100, vol: 0.35 });
    unlockT.innerHTML = ''; const h = document.createElement('div'), s = document.createElement('div');
    h.className = 'ulName'; h.textContent = ULA.u.name + ' UNLOCKED!'; s.className = 'ulMore'; s.textContent = ULA.u.more || 'Click to go on!';
    unlockT.appendChild(h); unlockT.appendChild(s); unlockT.classList.add('show');
  });
  unlockDraw();
  if (ULA.t > 6) unlockEnd();
}
function unlockEnd() {
  if (!ULA.on) return;
  const u = ULA.u; ULA.on = false; unlockFx.classList.remove('show'); unlockT.classList.remove('show'); unlockApply();
  const b = document.getElementById(u.btn);
  if (b) { b.classList.remove('fresh'); void b.offsetWidth; b.classList.add('fresh'); }
  if (u.id === 'col' && typeof dailyCheck === 'function') dailyCheck();   // daily rewards start with the collection
}

// ---------- stop locked buttons and keys (capture: before the places' own listeners) ----------
function onMainScreen() {
  const tr = document.getElementById('trade');
  return state !== 'loading' && !titleUp() && !introOpen() && !dailyShown() && !(typeof customShown === 'function' && customShown()) &&
    !(tr && tr.classList.contains('show')) && !restOpen() && !resortOpen() && !otherScene();
}
window.addEventListener('click', e => {
  if (ULA.on) { e.stopPropagation(); if (ULA.t > 2.8) unlockEnd(); return; }
  const u = e.target && UNLOCKS.find(x => x.btn === e.target.id);
  if (!u || featureOn(u.id)) return;
  e.stopPropagation(); unlockTry(u.id);
}, true);
window.addEventListener('keydown', e => {
  if (ULA.on) { if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if ((e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') && ULA.t > 2.8) { if (e.preventDefault) e.preventDefault(); unlockEnd(); } return; }
  if (!mainGame() || !e.key || e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName) || !onMainScreen()) return;
  const u = UNLOCKS.find(x => x.key === e.key.toLowerCase());
  if (!u || featureOn(u.id)) return;
  if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  unlockTry(u.id);
}, true);
window.addEventListener('resize', () => { if (ULA.on) sizeUnlock(); });
setInterval(() => { if (mainGame() && state !== 'loading') unlockApply(); }, 1000);   // the next padlock glows when you can afford it

Object.assign(window.GAME, { unlockTry, unlockApply, unlockEnd, featureOn, unlockNext, unlockCan, rarFound, mainGame, unlockUpdate, unlockActive: () => ULA.on });
