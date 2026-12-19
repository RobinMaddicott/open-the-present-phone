// The resort (B key or the RESORT button): things relax on 5 sunbeds and, after a while, EVOLVE into a rarer form
// (evolve.js: Cat -> Fire Cat -> God Cat). The clock keeps running when the game is closed (real time, Date.now).
// A thing on a sunbed is taken out of your collection (SAVE.found - 1) until it comes back, evolved or not.
// SAVE.resort = 5 places, each null or { name, since }. The beach picture #beach (BW x BH) is drawn live and fills
// the screen like the kitchen (sizeScene in restaurant.js); the evolution show is drawn on its own SW x SH picture.

const BEDS = 5, BW = 160, BH = 90, BED_X = [16, 48, 80, 112, 144], BED_Y = 74, EVO_Y = 16;
if (!Array.isArray(SAVE.resort)) SAVE.resort = [];
SAVE.resort = Array.from({ length: BEDS }, (_, i) => { const b = SAVE.resort[i]; return b && anyThing(b.name) && typeof b.since === 'number' ? b : null; });

const resortEl = document.getElementById('resort'), resortBtn = document.getElementById('resortBtn');
const beach = document.getElementById('beach'), beachX = beach.getContext('2d'), beachWrap = document.getElementById('beachWrap');
const bedsEl = document.getElementById('beds'), resortMsg = document.getElementById('resortMsg');
const eBanner = document.getElementById('eBanner'), eRar = document.getElementById('eRar'), eWhat = document.getElementById('eWhat'), eNew = document.getElementById('eNew');
const bedPick = document.getElementById('bedPick'), bedGrid = document.getElementById('bedGrid');
const evoC = newCanvas(SW, SH), evoX = evoC.getContext('2d');
const EVO_FLICK = 26, EVO_FLASH = 3;
const EV = { phase: 'idle', f: 0, clock: 0, from: null, to: null, t: 0, tick: 0, pickSlot: 0 };
let resortSkip = 0;   // seconds added to the clock (only the test robot uses it)

function resortNow() { return Date.now() + resortSkip * 1000; }
function resortOpen() { return resortEl.classList.contains('show'); }
function bedLeft(b) { return Math.max(0, EVO_TIME[anyThing(b.name).rarity] - (resortNow() - b.since) / 1000); }
function bedReady(b) { return !!b && bedLeft(b) <= 0; }
function resortBusy() { return EV.phase === 'flick' || EV.phase === 'flash' || EV.phase === 'show'; }
function timeText(sec) { sec = Math.ceil(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); }

// put a thing on a sunbed (the first free one, or slot)
function resortAdd(name, slot) {
  const t = anyThing(name);
  if (!t || !(SAVE.found[name] > 0)) return { error: 'You do not have ' + name + '.' };
  if (!EVO_NEXT[name]) return { error: name + ' is fully evolved! It cannot evolve any more.' };
  if (slot === undefined || SAVE.resort[slot]) slot = SAVE.resort.indexOf(null);
  if (slot < 0) return { error: 'All sunbeds are taken!' };
  if (EV.phase === 'done') { EV.phase = 'idle'; eBanner.classList.remove('show'); }   // the last evolution goes away
  SAVE.found[name]--; SAVE.resort[slot] = { name, since: resortNow() }; save(); showCount(); resortInfo();
  return { ok: true, slot };
}
// back to the collection without evolving
function resortHome(slot) {
  const b = SAVE.resort[slot]; if (!b || resortBusy()) return;
  SAVE.found[b.name] = (SAVE.found[b.name] || 0) + 1; SAVE.resort[slot] = null; save(); showCount(); resortInfo();
}
// evolve the thing on a ready sunbed: the save changes at once, then the show plays
function resortEvolve(slot) {
  const b = SAVE.resort[slot];
  if (resortBusy()) return { error: 'Wait, something is evolving!' };
  if (!bedReady(b)) return { error: 'Not ready yet, it is still relaxing.' };
  const from = anyThing(b.name), to = anyThing(EVO_NEXT[b.name]);
  EV.isNew = !(SAVE.found[to.name] > 0);
  SAVE.found[to.name] = (SAVE.found[to.name] || 0) + 1; SAVE.resort[slot] = null; save(); showCount();
  Object.assign(EV, { phase: 'flick', f: 0, clock: 0, from, to }); eBanner.classList.remove('show'); bedPick.classList.remove('show');
  audioOn(); resortInfo(); return { to };
}
function evoStep() {   // sounds and phase changes when EV.f moves on
  if (EV.phase === 'flick') {
    tone(300 + EV.f * 28, 0.09, { type: 'square', vol: 0.06 });
    if (EV.f >= EVO_FLICK) { EV.phase = 'flash'; EV.f = 0; sfx('pop'); sfx('magic'); }
  } else if (EV.phase === 'flash' && EV.f >= EVO_FLASH) { EV.phase = 'show'; EV.f = 0; sfx(EV.to.rarity); sfx(EV.to.snd); }
  else if (EV.phase === 'show' && EV.f >= ACT_N) { EV.f = ACT_N - 1; EV.phase = 'done'; evoFinish(); }
}
function evoFinish() {
  showRarity(eRar, EV.to.rarity); eWhat.textContent = EV.from.name + ' evolved into ' + EV.to.name + '!';
  eNew.style.display = EV.isNew ? 'inline' : 'none'; eBanner.classList.add('show'); resortInfo();
}
function resortDismiss() { if (EV.phase !== 'done') return false; EV.phase = 'idle'; eBanner.classList.remove('show'); resortInfo(); return true; }   // click: the evolved thing goes away
function resortUpdate(dt) {
  EV.t += dt; EV.tick += dt;
  if (resortBusy()) {
    EV.clock += dt;
    for (;;) {
      const dur = EV.phase === 'flick' ? Math.max(0.05, 0.22 - EV.f * 0.007) : EV.phase === 'flash' ? 0.09 : 1 / 8;
      if (EV.clock < dur || !resortBusy()) break;
      EV.clock -= dur; EV.f++; evoStep();
    }
  }
  if (EV.tick >= 1) { EV.tick = 0; resortButton(); if (resortOpen() && !bedPick.classList.contains('show')) resortInfo(); }
  if (resortOpen()) drawBeach();
}
function resortButton() {
  const n = SAVE.resort.filter(bedReady).length;
  resortBtn.textContent = n ? 'RESORT (' + n + ' ready!)' : 'RESORT'; resortBtn.classList.toggle('ready', n > 0);
}

// ---------- drawing ----------
function drawEvo() {
  const c = evoX, from = EV.from, to = EV.to, f = EV.f;
  c.clearRect(0, 0, SW, SH);
  if (EV.phase === 'flick') {
    const fast = f > EVO_FLICK / 2 ? 1 : 2, newOne = Math.floor(f / fast) % 2 === 1;
    drawSpr(c, newOne ? to.spr : from.spr, BOX_X, GROUND, { tint: newOne ? '#ffffff' : null });
    for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + f * 0.3, d = 26 - f * 0.8; px(c, Math.round(BOX_X + Math.cos(a) * d), Math.round(GROUND - 10 + Math.sin(a) * d * 0.6), 'w'); }
    return;
  }
  if (EV.phase === 'flash') { rect(c, 0, 0, SW, SH, f === 1 ? '#ffffff' : '#c0cbdc'); return; }
  drawRays(c, RARITY[to.rarity].rays, f + OPEN_N);
  const p = ACTS[to.act](f), x = BOX_X + (p.x || 0), y = GROUND + (p.y || 0);
  drawSpr(c, to.spr, x, y, p);
  if (to.fx) FX[to.fx](c, f, x, y, Math.round(to.spr.h * (p.sy || 1)));
}
function drawBeach() {
  const c = beachX, t = EV.t;
  // sky, sun, clouds, sea with waves, sand, palm trees
  const sky = ['#3b9be0', '#4aa8e6', '#5bb6ec', '#6cc3f0', '#7fd0f4', '#93dcf7'];
  for (let k = 0; k < 6; k++) rect(c, 0, k * 8, BW, 8, sky[k]);
  rect(c, 124, 14, 14, 14, 'Y'); rect(c, 121, 17, 20, 8, 'Y'); rect(c, 127, 11, 8, 20, 'Y'); rect(c, 126, 16, 4, 4, 'w');
  for (const [cx0, cy, sp] of [[10, 18, 1.5], [70, 12, 1], [100, 30, 2]]) { const cx = ((cx0 + t * sp) % (BW + 30)) - 20; rect(c, cx, cy, 16, 3, 'w'); rect(c, cx + 3, cy - 2, 8, 2, 'w'); rect(c, cx + 2, cy + 3, 12, 1, 'l'); }
  rect(c, 0, 46, BW, 12, '#0099db'); rect(c, 0, 46, BW, 2, '#2ce8f5');
  for (let k = 0; k < 14; k++) { const wx = (k * 23 + Math.floor(t * 6)) % BW, wy = 49 + (k * 5) % 8; rect(c, wx, wy, 5, 1, 'w'); }
  rect(c, 0, 58, BW, 32, '#f2d08a'); rect(c, 0, 58, BW, 1, 'w');
  for (let k = 0; k < 40; k++) px(c, Math.floor(hr(k, 1) * BW), 60 + Math.floor(hr(k, 2) * 30), k % 3 ? '#d9b46e' : '#fff3c4');
  for (const [px0, dir] of [[4, 1], [156, -1]]) {
    for (let y = 0; y < 34; y++) rect(c, px0 + dir * Math.round(Math.sin(y / 34 * 1.4) * 6), 70 - y, 3, 1, y % 4 ? 'n' : 'N');
    const tx = px0 + dir * 6 + 1, ty = 36;
    for (let k = 0; k < 5; k++) { const a = -Math.PI + k * Math.PI / 4 + Math.sin(t + k) * 0.05; for (let d = 0; d < 13; d++) rect(c, tx + Math.cos(a) * d, ty + Math.sin(a) * d * 0.6 + d * d * 0.03, 2, 2, d % 3 ? 'g' : 'G'); }
    rect(c, tx - 1, ty, 3, 3, 'N');
  }
  // 5 sunbeds with parasols; the relaxing things on them
  for (let k = 0; k < BEDS; k++) {
    const x = BED_X[k], b = SAVE.resort[k], cols = ['r', 'b', 'Y', 'g', 'p'][k];
    rect(c, x - 1, 44, 1, BED_Y - 44, 'l');
    for (let w = 0; w < 6; w++) rect(c, x - 2 - w * 2, 44 + w, 4 + w * 4, 1, w % 2 ? 'w' : cols);
    rect(c, x - 10, BED_Y - 3, 20, 3, 'w'); for (let s = 0; s < 20; s += 4) rect(c, x - 10 + s, BED_Y - 3, 2, 3, cols);
    rect(c, x - 9, BED_Y, 1, 3, 'S'); rect(c, x + 8, BED_Y, 1, 3, 'S'); rect(c, x - 10, BED_Y + 3, 20, 1, '#d9b46e');
    if (!b) continue;
    const th = anyThing(b.name), bob = Math.floor(t + k) % 2 ? 0 : -1;
    drawSpr(c, th.spr, x, BED_Y - 3 + bob);
    if (bedReady(b)) { const up = Math.floor(t * 4) % 2; rect(c, x - 1, BED_Y - th.spr.h - 12 - up, 3, 6, 'Y'); rect(c, x - 1, BED_Y - th.spr.h - 5 - up, 3, 2, 'Y');
      FX.sparkle(c, Math.floor(t * 8) % 8, x, BED_Y - 3, th.spr.h); }
    else FX.zz(c, Math.floor(t * 4) % 8, x, BED_Y - 3, th.spr.h);
  }
  if (EV.phase !== 'idle' && EV.phase !== 'done' || EV.phase === 'done' && eBanner.classList.contains('show')) {
    rect(c, 0, 0, BW, BH, 'rgba(0, 0, 0, 0.55)'); drawEvo(); c.drawImage(evoC, (BW - SW) / 2, EVO_Y);
  }
}

// ---------- the screen ----------
function resortInfo() {
  resortButton(); bedsEl.innerHTML = '';
  for (let k = 0; k < BEDS; k++) {
    const b = SAVE.resort[k], cell = document.createElement('div'), nm = document.createElement('div'), btn = document.createElement('button');
    cell.className = 'bed'; cell.appendChild(nm);
    if (!b) { nm.textContent = 'empty'; btn.textContent = '+ ADD'; btn.addEventListener('click', e => { e.stopPropagation(); bedPickOpen(k); }); }
    else {
      const t = anyThing(b.name); showRarity(nm, t.rarity); nm.textContent = b.name;
      if (bedReady(b)) { btn.textContent = 'EVOLVE!'; btn.className = 'evo'; btn.addEventListener('click', e => { e.stopPropagation(); resortEvolve(k); }); }
      else { const tm = document.createElement('div'); tm.className = 'btime'; tm.textContent = 'relaxing ' + timeText(bedLeft(b)); cell.appendChild(tm);
        btn.textContent = 'take home'; btn.className = 'home'; btn.addEventListener('click', e => { e.stopPropagation(); resortHome(k); }); }
    }
    cell.appendChild(btn); bedsEl.appendChild(cell);
  }
  const used = SAVE.resort.filter(Boolean).length;
  resortMsg.textContent = resortBusy() ? '' : EV.phase === 'done' ? 'Click the picture to clear it.' : used ? 'Relaxing things evolve into rarer ones. The time keeps running when the game is closed.'
    : 'Click + ADD to give one of your things a holiday. When it has relaxed long enough, it EVOLVES!';
}
function bedPickOpen(slot) {
  if (resortBusy()) return;
  EV.pickSlot = slot; bedGrid.innerHTML = '';
  const mine = THINGS.concat(EVOS, EXTRA_THINGS).filter(t => SAVE.found[t.name] > 0 && EVO_NEXT[t.name])
    .sort((a, b) => rarRank(b.rarity) - rarRank(a.rarity) || a.name.localeCompare(b.name));
  if (!mine.length) bedGrid.textContent = 'You have nothing that can evolve. Open some presents!';
  for (const t of mine) {
    const card = restCard(t, true, 'card got'), w = document.createElement('div');
    w.className = 'n'; w.textContent = 'evolves in ' + timeText(EVO_TIME[t.rarity]); w.style.color = '#888'; card.appendChild(w);
    card.addEventListener('click', e => { e.stopPropagation(); const r = resortAdd(t.name, EV.pickSlot); if (!r.error) { bedPick.classList.remove('show'); sfx('click'); } });
    bedGrid.appendChild(card);
  }
  bedPick.classList.add('show');
}
function sizeBeach() { sizeScene(beach, beachWrap, BW, BH); }
function resortEnter() {
  if (state === 'playing') return;
  audioOn(); col.classList.remove('show'); resortEl.classList.add('show'); sizeBeach(); resortInfo(); drawBeach(); sfx('click');
  placeIntro('resort', 'THE RESORT', ['Give your things a holiday: press + ADD to put one on a sunbed.', 'When it has relaxed long enough it EVOLVES into a rarer form (every thing evolves twice).', 'The clock keeps running when the game is closed.']);
}
function resortLeave() {
  if (resortBusy()) return;
  resortEl.classList.remove('show'); bedPick.classList.remove('show'); eBanner.classList.remove('show'); EV.phase = 'idle'; sfx('click');
}
function resortKey(e) {
  if (e.key === 'Escape' || e.key === 'b' || e.key === 'B') { if (bedPick.classList.contains('show')) bedPick.classList.remove('show'); else resortLeave(); }
  else if (e.key === 'f' || e.key === 'F') toggleFull();
  else if (e.key === 'm' || e.key === 'M') { audioOn(); setMuted(!muted); showMute(); }
}

resortBtn.addEventListener('click', e => { e.stopPropagation(); resortEnter(); });
document.getElementById('resortClose').addEventListener('click', e => { e.stopPropagation(); resortLeave(); });
document.getElementById('bedPickClose').addEventListener('click', e => { e.stopPropagation(); bedPick.classList.remove('show'); });
beachWrap.addEventListener('click', e => { e.stopPropagation(); if (resortDismiss()) sfx('click'); });
window.addEventListener('resize', () => { if (resortOpen()) sizeBeach(); });
resortButton();

Object.assign(window.GAME, { resortEnter, resortLeave, resortAdd, resortHome, resortEvolve, resortOpen, resortDismiss, bedReady, bedPickOpen,
  skipTime(sec) { resortSkip += sec; }, get evo() { return EV; } });
