// The fuse machine (U key or the FUSE button; the user's idea). Choose 3 different things you have and press FUSE!
// (100 coins). The 3 things go into the machine and are used up. 50/50: a brand-new FUSED thing (fused.js: it has a
// piece of each of the 3, its own rarity FUSED, and it can evolve at the resort) or a sad Fused Junk.
// The lab picture #lab (LW x LH) is drawn live and fills the screen like the kitchen (sizeScene in restaurant.js);
// the machine show is drawn on its own SW x SH picture in the glass chamber, the 3 chosen things stand on pods below.

const FUSE_COST = 100, LW = 160, LH = 90, CH_X = (LW - SW) / 2, CH_Y = 8, POD_X = [40, 80, 120], POD_Y = 86;
const FUSE_N = 26, FUSE_FLASH = 3;
const fuseEl = document.getElementById('fuse'), fuseBtn = document.getElementById('fuseBtn');
const lab = document.getElementById('lab'), labX = lab.getContext('2d'), labWrap = document.getElementById('labWrap');
const fuseGo = document.getElementById('fuseGo'), fuseSel = document.getElementById('fuseSel'), fuseMsg = document.getElementById('fuseMsg');
const uBanner = document.getElementById('uBanner'), uRar = document.getElementById('uRar'), uWhat = document.getElementById('uWhat'), uNew = document.getElementById('uNew');
const fusePick = document.getElementById('fusePick'), fuseGrid = document.getElementById('fuseGrid'), fuseN = document.getElementById('fuseN');
const fuseC = newCanvas(SW, SH), fuseX = fuseC.getContext('2d');
const FU = { phase: 'idle', pick: [], f: 0, clock: 0, t: 0, result: null, parts: [], isNew: false, good: false };

function fuseOpen() { return fuseEl.classList.contains('show'); }
function fuseBusy() { return FU.phase === 'fuse' || FU.phase === 'flash' || FU.phase === 'show'; }
function fusable(t) { return t && t.rarity !== 'fused' && t.rarity !== 'junk' && SAVE.found[t.name] > 0; }
function fusePicked() { FU.pick = FU.pick.filter(n => fusable(anyThing(n))); return FU.pick.map(anyThing); }

// choose / un-choose a thing (at most 3, all different)
function fuseToggle(name) {
  if (fuseBusy()) return { error: 'Wait, the machine is working!' };
  if (FU.pick.includes(name)) { FU.pick = FU.pick.filter(n => n !== name); return { ok: true }; }
  if (!fusable(anyThing(name))) return { error: 'You cannot fuse ' + name + '.' };
  if (fusePicked().length >= 3) return { error: 'You already chose 3 things.' };
  FU.pick.push(name); return { ok: true };
}
// FUSE! The save changes at once (coins, the 3 things, the result), then the show plays
function fuseStart(rnd = Math.random) {
  if (fuseBusy()) return { error: 'Wait, the machine is working!' };
  const ts = fusePicked();
  if (ts.length < 3) return { error: 'Choose 3 things to fuse first.' };
  if (SAVE.coins < FUSE_COST) return { error: 'Fusing costs ' + FUSE_COST + ' coins. Open more presents!' };
  SAVE.coins -= FUSE_COST; shown -= FUSE_COST; showCoins();
  for (const t of ts) SAVE.found[t.name]--;
  FU.good = ts.some(t => t.rarity === 'custom') || rnd() < 0.5;   // with a ??? thing (custom.js) it ALWAYS works (user)
  const r = FU.good ? fuseFind(ts.map(t => t.name)) : JUNK;
  FU.isNew = !(SAVE.found[r.name] > 0); SAVE.found[r.name] = (SAVE.found[r.name] || 0) + 1; save(); showCount();
  Object.assign(FU, { phase: 'fuse', f: 0, clock: 0, result: r, parts: ts, pick: [] });
  uBanner.classList.remove('show'); fusePick.classList.remove('show'); audioOn(); sfx('rumble'); fuseInfo();
  return { result: r, good: FU.good };
}
function fuseStep() {   // sounds and phase changes when FU.f moves on
  if (FU.phase === 'fuse') {
    tone(200 + FU.f * 35, 0.08, { type: 'sawtooth', vol: 0.05 }); if (FU.f % 6 === 0) noise(0.1, { filter: 'highpass', freq: 3000, vol: 0.2 });
    if (FU.f >= FUSE_N) { FU.phase = 'flash'; FU.f = 0; sfx(FU.good ? 'magic' : 'boom'); }
  } else if (FU.phase === 'flash' && FU.f >= FUSE_FLASH) {
    FU.phase = 'show'; FU.f = 0; if (FU.good) sfx('super'); else { sfx('sad'); sfx('fart'); }
  } else if (FU.phase === 'show') {
    if (FU.f === RISE.length) sfx(FU.result.snd);
    if (FU.f >= FRAMES) { FU.f = FRAMES - 1; FU.phase = 'done'; fuseFinish(); }
  }
}
function fuseFinish() {
  const r = FU.result; showRarity(uRar, r.rarity);
  uWhat.textContent = FU.good ? FU.parts.map(t => t.name).join(' + ') + ' = ' + r.name + '!' : 'Oh no... ' + r.name;
  uNew.style.display = FU.isNew ? 'inline' : 'none'; uBanner.classList.add('show'); fuseInfo();
}
function fuseDismiss() { if (FU.phase !== 'done') return false; FU.phase = 'idle'; uBanner.classList.remove('show'); fuseInfo(); return true; }   // click: the result goes away
function fuseUpdate(dt) {
  FU.t += dt;
  if (fuseBusy()) {
    FU.clock += dt;
    for (;;) {
      const dur = FU.phase === 'fuse' ? Math.max(0.04, 0.12 - FU.f * 0.003) : FU.phase === 'flash' ? 0.09 : FU.f === FRAMES - 1 ? 0.35 : 1 / 8;
      if (FU.clock < dur || !fuseBusy()) break;
      FU.clock -= dur; FU.f++; fuseStep();
    }
  }
  if (fuseOpen()) drawLab();
}

// ---------- drawing ----------
function drawFuseStage() {
  const c = fuseX, f = FU.f; c.clearRect(0, 0, SW, SH);
  const cx = BOX_X, cy = 30;
  if (FU.phase === 'idle' || FU.phase === 'done' && !FU.result) {
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + FU.t * 2; px(c, Math.round(cx + Math.cos(a) * 8), Math.round(cy + Math.sin(a) * 5), k % 2 ? 'c' : 'p'); }
    return;
  }
  if (FU.phase === 'fuse') {
    const u = f / FUSE_N, d = 22 * (1 - u), sc = Math.max(0.25, 1 - u * 0.75);
    FU.parts.forEach((t, k) => { const a = k / 3 * Math.PI * 2 + f * 0.45; drawSpr(c, t.spr, cx + Math.cos(a) * d, cy + 6 + Math.sin(a) * d * 0.5, { sx: sc, sy: sc }); });
    for (let k = 0; k < 10; k++) { const a = hr(k, f) * Math.PI * 2, r = hr(f, k) * 26; px(c, Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r * 0.7), k % 3 ? 'Y' : 'w'); }
    if (f % 3 === 0) for (let y = 4; y < 50; y += 2) px(c, cx + Math.round(Math.sin(y + f) * 3), y, 'c');
    return;
  }
  if (FU.phase === 'flash') { rect(c, 0, 0, SW, SH, f === 1 ? '#ffffff' : '#ff8cf0'); return; }
  const r = FU.result, rising = f < RISE.length, i = f - RISE.length;
  if (RARITY[r.rarity].rays) drawRays(c, RARITY[r.rarity].rays, f + OPEN_N);
  const p = rising ? { y: RISE[f] } : ACTS[r.act](i), x = BOX_X + (p.x || 0), y = 48 + (p.y || 0);
  drawSpr(c, r.spr, x, y, p);
  if (!rising && r.fx) FX[r.fx](c, i, x, y, Math.round(r.spr.h * (p.sy || 1)));
}
function drawLab() {
  const c = labX, t = FU.t, busy = fuseBusy();
  // dark lab wall with bolts, pipes and blinking lights; metal floor
  rect(c, 0, 0, LW, LH, '#1d2440'); for (let x = 0; x < LW; x += 20) rect(c, x, 0, 1, 70, '#252e52');
  for (let x = 4; x < LW; x += 20) for (let y = 6; y < 66; y += 20) px(c, x, y, '#3a4570');
  rect(c, 0, 12, LW, 3, 'S'); rect(c, 0, 13, LW, 1, 's'); rect(c, 0, 56, LW, 2, 'S');
  for (let k = 0; k < 8; k++) { const on = (Math.floor(t * (busy ? 10 : 2)) + k) % 3 === 0; rect(c, 6 + k * 4, 22, 2, 2, on ? ['r', 'g', 'Y', 'c'][k % 4] : 'k'); rect(c, LW - 36 + k * 4, 22, 2, 2, on ? ['c', 'Y', 'g', 'r'][k % 4] : 'k'); }
  for (const sx0 of [6, LW - 36]) { rect(c, sx0, 28, 30, 18, 'k'); rect(c, sx0 + 1, 29, 28, 16, '#0d3a1a');
    for (let x = 0; x < 28; x++) px(c, sx0 + 1 + x, 37 + Math.round(Math.sin(x * 0.5 + t * (busy ? 12 : 3)) * (busy ? 6 : 2)), 'g'); }
  rect(c, 0, 70, LW, LH - 70, '#3a4570'); for (let x = 0; x < LW; x += 10) rect(c, x, 70, 1, LH - 70, '#2a3358'); rect(c, 0, 70, LW, 1, 's');
  // the machine: a frame around the glass chamber, tubes down to 3 pods
  const sh = busy && FU.phase === 'fuse' ? (FU.f % 2 ? 1 : -1) : 0;
  rect(c, CH_X - 4 + sh, CH_Y - 4, SW + 8, SH + 8, 'S'); rect(c, CH_X - 3 + sh, CH_Y - 3, SW + 6, SH + 6, 's');
  rect(c, CH_X + sh, CH_Y, SW, SH, '#0d2a3a');
  for (let k = 0; k < 6; k++) px(c, CH_X - 2 + sh, CH_Y + 4 + k * 9, busy ? (k + Math.floor(t * 12)) % 2 ? 'Y' : 'r' : 'Y');
  drawFuseStage(); c.drawImage(fuseC, CH_X + sh, CH_Y);
  rect(c, CH_X + 3 + sh, CH_Y + 3, 2, SH - 10, 'rgba(255, 255, 255, 0.25)'); rect(c, CH_X + 7 + sh, CH_Y + 3, 1, SH - 20, 'rgba(255, 255, 255, 0.15)');
  const picked = busy ? [] : fusePicked();
  POD_X.forEach((x, k) => {
    rect(c, x - 1, CH_Y + SH + 4, 3, POD_Y - CH_Y - SH - 10, 'S'); rect(c, x, CH_Y + SH + 4, 1, POD_Y - CH_Y - SH - 10, busy ? 'c' : 's');
    if (busy && FU.phase === 'fuse') for (let y = CH_Y + SH + 4; y < POD_Y - 6; y++) if ((y + FU.f * 2) % 5 === 0) px(c, x, y, 'w');
    rect(c, x - 10, POD_Y - 6, 20, 4, 'S'); rect(c, x - 9, POD_Y - 6, 18, 2, busy ? 'c' : 'p'); rect(c, x - 11, POD_Y - 2, 22, 2, 'k');
    const th = picked[k];
    if (th) { drawSpr(c, th.spr, x, POD_Y - 6 + (Math.floor(t * 2 + k) % 2 ? 0 : -1)); }
    else if (!busy) { for (let y = POD_Y - 22; y < POD_Y - 6; y += 2) { px(c, x - 6, y, '#555555'); px(c, x + 6, y, '#555555'); } rect(c, x - 1, POD_Y - 16, 2, 4, '#555555'); rect(c, x - 1, POD_Y - 10, 2, 2, '#555555'); }
  });
}

// ---------- the screen ----------
function fuseInfo() {
  const ts = fusePicked(), ready = ts.length === 3 && SAVE.coins >= FUSE_COST && !fuseBusy();
  fuseGo.classList.toggle('off', !ready);
  fuseSel.textContent = ts.length ? 'Chosen: ' + ts.map(t => t.name).join(' + ') : '';
  if (fuseBusy()) fuseMsg.textContent = '';
  else if (FU.phase === 'done' && uBanner.classList.contains('show')) fuseMsg.textContent = FU.good ? 'It is in your collection and can EVOLVE at the resort! Click the picture to clear it.' : 'Better luck next time... Click the picture to clear it.';
  else if (ts.length < 3) fuseMsg.textContent = 'Choose ' + (3 - ts.length) + ' more thing' + (ts.length === 2 ? '' : 's') + ' to fuse. They will be used up!';
  else if (SAVE.coins < FUSE_COST) fuseMsg.textContent = 'Fusing costs ' + FUSE_COST + ' coins. You have ' + SAVE.coins + '.';
  else if (ts.some(t => t.rarity === 'custom')) fuseMsg.textContent = 'FUSE for ' + FUSE_COST + ' coins: with a ??? thing it ALWAYS becomes a FUSED thing!';
  else fuseMsg.textContent = 'FUSE for ' + FUSE_COST + ' coins: 50% a brand-new FUSED thing, 50% Fused Junk!';
}
function sizeLab() { sizeScene(lab, labWrap, LW, LH); }
function fuseEnter() {
  if (state === 'playing') return;
  audioOn(); col.classList.remove('show'); fuseEl.classList.add('show'); sizeLab(); fuseInfo(); drawLab(); sfx('click');
  placeIntro('fuse', 'THE FUSE MACHINE', ['CHOOSE 3 THINGS, then press FUSE! It costs ' + FUSE_COST + ' coins and the 3 things are used up.', '50% chance: a brand-new FUSED thing, a mix of all 3, that can evolve at the resort.', '50% chance: Fused Junk...', 'With one of your own ??? things in it, it ALWAYS works!']);
}
function fuseLeave() {
  if (fuseBusy()) return;
  fuseEl.classList.remove('show'); fusePick.classList.remove('show'); uBanner.classList.remove('show'); FU.phase = 'idle'; sfx('click');
}
function fusePickOpen() {
  if (fuseBusy()) return;
  if (FU.phase === 'done') { FU.phase = 'idle'; uBanner.classList.remove('show'); }
  fuseGrid.innerHTML = '';
  const mine = THINGS.concat(EVOS, EXTRA_THINGS).filter(fusable).sort((a, b) => rarRank(b.rarity) - rarRank(a.rarity) || a.name.localeCompare(b.name));
  fuseN.textContent = fusePicked().length + '/3';
  if (!mine.length) fuseGrid.textContent = 'You have nothing to fuse. Open some presents!';
  for (const t of mine) {
    const card = restCard(t, true, FU.pick.includes(t.name) ? 'card got picked' : 'card got');
    card.addEventListener('click', e => { e.stopPropagation(); const r = fuseToggle(t.name); if (r.error) { fuseN.textContent = r.error; sfx('click'); return; } sfx('click'); fusePickOpen(); });
    fuseGrid.appendChild(card);
  }
  fusePick.classList.add('show');
}
function fusePickClose() { fusePick.classList.remove('show'); fuseInfo(); }
function fuseKey(e) {
  if (e.key === 'Escape' || e.key === 'u' || e.key === 'U') { if (fusePick.classList.contains('show')) fusePickClose(); else fuseLeave(); }
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!fusePick.classList.contains('show')) { const r = fuseStart(); if (r.error) fuseMsg.textContent = r.error; } }
  else if (e.key === 'f' || e.key === 'F') toggleFull();
  else if (e.key === 'm' || e.key === 'M') { audioOn(); setMuted(!muted); showMute(); }
}

fuseBtn.addEventListener('click', e => { e.stopPropagation(); fuseEnter(); });
fuseGo.addEventListener('click', e => { e.stopPropagation(); const r = fuseStart(); if (r.error) fuseMsg.textContent = r.error; });
document.getElementById('fusePickBtn').addEventListener('click', e => { e.stopPropagation(); fusePickOpen(); });
document.getElementById('fusePickDone').addEventListener('click', e => { e.stopPropagation(); fusePickClose(); });
document.getElementById('fuseClose').addEventListener('click', e => { e.stopPropagation(); fuseLeave(); });
labWrap.addEventListener('click', e => { e.stopPropagation(); if (fuseDismiss()) sfx('click'); });
window.addEventListener('resize', () => { if (fuseOpen()) sizeLab(); });

Object.assign(window.GAME, { fuseEnter, fuseLeave, fuseToggle, fuseStart, fuseOpen, fuseDismiss, fusePickOpen, get fuse() { return FU; } });
