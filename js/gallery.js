// The GALLERY (A key or the GALLERY button; the user's idea, 2026-12-19): a museum hall with 3 marble stands.
// Put ANY thing you have on a stand (normal, evolved, fused, junk, mutant, ???). It is only SHOWN: it stays yours
// and can still be used everywhere. If you trade, fuse or mutate your last one, its stand goes empty.
// SAVE.gallery = [name or null, name or null, name or null]. The hall #gal (GW x GH) is drawn live and fills the
// screen like the kitchen (sizeScene in restaurant.js). Each thing plays its own move on its own SW x SH picture.

const GW = 160, GH = 90, STANDS = 3, STAND_X = [35, 80, 125], STAND_TOP = 52;
if (!Array.isArray(SAVE.gallery)) SAVE.gallery = [];
SAVE.gallery = Array.from({ length: STANDS }, (_, i) => typeof SAVE.gallery[i] === 'string' ? SAVE.gallery[i] : null);

const galEl = document.getElementById('gallery'), galBtn = document.getElementById('galBtn');
const gal = document.getElementById('gal'), galX = gal.getContext('2d'), galWrap = document.getElementById('galWrap');
const galStands = document.getElementById('galStands'), galMsg = document.getElementById('galMsg');
const galPick = document.getElementById('galPick'), galGrid = document.getElementById('galGrid'), galPickT = document.getElementById('galPickT');
const galDown = document.getElementById('galDown');
const galC = Array.from({ length: STANDS }, () => newCanvas(SW, SH));
const GA = { t: 0, stand: 0, shine: [-9, -9, -9] };   // shine = when a thing was just put on that stand (sparkles)

function galOpen() { return galEl.classList.contains('show'); }
// the thing on stand k, or null (empty, or you do not have it any more)
function galThing(k) { const n = SAVE.gallery[k]; return n && SAVE.found[n] > 0 && anyThing(n) || null; }
function galPut(k, name) {
  const t = anyThing(name);
  if (!t || !(SAVE.found[name] > 0)) return { error: 'You do not have ' + name + '.' };
  SAVE.gallery = SAVE.gallery.map(n => n === name ? null : n);   // one thing on one stand: it moves
  SAVE.gallery[k] = name; save(); GA.shine[k] = GA.t; galInfo();
  sfx('pop'); if (t.rarity !== 'common') sfx(t.rarity); sfx(t.snd);
  return { ok: true };
}
function galTake(k) { SAVE.gallery[k] = null; save(); galInfo(); sfx('click'); }

// ---------- drawing ----------
function galHex(css, a) { const v = parseInt(css.slice(1), 16); return 'rgba(' + (v >> 16) + ',' + ((v >> 8) & 255) + ',' + (v & 255) + ',' + a + ')'; }
const GAL_RAIN = ['#ff4fd8', '#ff5050', '#fee761', '#63c74d', '#2ce8f5'];
function galLight(t) {   // the colour of the spotlight: the rarity's colour (rainbow ones change)
  if (!t) return '#fff4d0';
  if (t.rarity === 'mythic' || t.rarity === 'custom' || t.rarity === 'fused') return GAL_RAIN[Math.floor(GA.t * 3) % GAL_RAIN.length];
  return RARITY[t.rarity].css;
}
// the thing doing its move, on its own picture (same place as in the present, so effects line up)
function galDrawThing(k, t) {
  const c = galC[k].getContext('2d'); c.clearRect(0, 0, SW, SH);
  const i = Math.floor(GA.t * 8 + k * 3) % ACT_N, act = ACTS[t.act];
  const p = Object.assign({}, act ? act(i) : { y: Math.floor(GA.t * 2 + k) % 2 ? 0 : -1 });
  p.x = Math.max(-6, Math.min(6, p.x || 0)); p.y = Math.max(-14, Math.min(0, p.y || 0));   // stay on the stand
  const x = BOX_X + p.x, y = GROUND + p.y;
  drawSpr(c, t.spr, x, y, p);
  if (t.fx && FX[t.fx]) try { FX[t.fx](c, i, x, y, Math.round(t.spr.h * (p.sy || 1))); } catch (e) {}
  if (GA.t - GA.shine[k] < 1.5) FX.sparkle(c, Math.floor(GA.t * 10) % ACT_N, BOX_X, GROUND, t.spr.h);
}
function drawGallery() {
  const c = galX, t = GA.t;
  // wall: dark red wallpaper with stripes, gold line at the top, wooden panels at the bottom
  rect(c, 0, 0, GW, 58, '#5a1a24'); for (let x = 3; x < GW; x += 8) rect(c, x, 5, 2, 45, '#4a141d');
  rect(c, 0, 0, GW, 4, '#2a0a10'); rect(c, 0, 4, GW, 1, '#feae34');
  rect(c, 0, 50, GW, 8, '#3a2418'); rect(c, 0, 50, GW, 1, '#feae34'); for (let x = 2; x < GW; x += 16) rect(c, x, 52, 12, 4, '#4a3020');
  // small paintings between the spotlights: a sunset, a present, a pineapple, a cat
  const frame = (x, y, w, h) => { rect(c, x - 1, y - 1, w + 2, h + 2, '#feae34'); rect(c, x - 1, y + h, w + 2, 1, '#a0522d'); rect(c, x, y, w, h, '#000'); };
  frame(4, 14, 12, 10); rect(c, 4, 14, 12, 5, '#f77622'); rect(c, 4, 17, 12, 2, '#feae34'); rect(c, 8, 16, 4, 2, '#fee761'); rect(c, 4, 19, 12, 5, '#124e89'); rect(c, 6, 21, 3, 1, '#2ce8f5');
  frame(54, 12, 9, 9); rect(c, 54, 12, 9, 9, '#222034'); rect(c, 55, 16, 7, 5, '#e43b44'); rect(c, 58, 16, 1, 5, '#fee761'); rect(c, 55, 15, 7, 1, '#a22633'); px(c, 57, 14, '#fee761'); px(c, 59, 14, '#fee761');
  frame(98, 12, 9, 9); rect(c, 98, 12, 9, 9, '#2ce8f5'); rect(c, 100, 15, 5, 6, '#feae34'); px(c, 101, 16, '#a0522d'); px(c, 103, 18, '#a0522d'); rect(c, 101, 13, 3, 2, '#3e8948'); rect(c, 104, 15, 1, 2, '#2ce8f5');
  frame(144, 14, 12, 10); rect(c, 144, 14, 12, 10, '#68386c'); rect(c, 147, 17, 6, 6, '#8b9bb4'); px(c, 147, 16, '#8b9bb4'); px(c, 152, 16, '#8b9bb4'); px(c, 148, 19, '#63c74d'); px(c, 151, 19, '#63c74d'); px(c, 149, 21, '#f6757a');
  // marble floor in a chequer pattern
  for (let y = 58; y < GH; y += 4) for (let x = 0; x < GW; x += 8) rect(c, x, y, 8, 4, ((x / 8 + (y - 58) / 4) % 2) ? '#a8a8b8' : '#d8d8e0');
  rect(c, 0, 58, GW, 1, '#8b9bb4');
  // plants in pots in the corners
  for (const x of [8, 152]) { rect(c, x - 4, 74, 8, 8, '#a0522d'); rect(c, x - 5, 73, 10, 2, '#c08040');
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.4 + Math.sin(t * 1.5 + k) * 0.05; for (let d = 2; d < 12; d++) px(c, x + Math.cos(a) * d, 73 + Math.sin(a) * d, d % 3 ? '#63c74d' : '#3e8948'); } }
  // the 3 stands with spotlights and the things on them
  for (let k = 0; k < STANDS; k++) {
    const x = STAND_X[k], th = galThing(k), light = galLight(th);
    rect(c, x - 3, 0, 6, 3, '#222034'); rect(c, x - 2, 3, 4, 1, '#fee761');
    for (let y = 4; y < STAND_TOP; y++) { const w = Math.round(3 + (y - 4) * 0.3); rect(c, x - w, y, w * 2, 1, galHex(light, th ? 0.13 : 0.06)); }
    rect(c, x - 13, STAND_TOP - 1, 26, 3, galHex(light, th ? 0.35 : 0.15));
    rect(c, x - 11, STAND_TOP, 22, 3, '#ffffff'); rect(c, x - 11, STAND_TOP + 2, 22, 1, '#c0cbdc');
    rect(c, x - 8, STAND_TOP + 3, 16, 19, '#c0cbdc'); for (let g = -5; g <= 5; g += 5) rect(c, x + g, STAND_TOP + 3, 1, 19, '#8b9bb4'); rect(c, x + 7, STAND_TOP + 3, 1, 19, '#8b9bb4');
    rect(c, x - 11, STAND_TOP + 22, 22, 3, '#ffffff'); rect(c, x - 11, STAND_TOP + 24, 22, 1, '#8b9bb4');
    rect(c, x - 5, STAND_TOP + 8, 10, 4, '#feae34'); rect(c, x - 4, STAND_TOP + 9, 8, 2, '#fee761');   // the gold name plate
    if (th) { galDrawThing(k, th); c.drawImage(galC[k], BOX_X - 22, 0, 44, SH, x - 22, STAND_TOP - GROUND, 44, SH); }
    else if (Math.floor(t * 2) % 2) { rect(c, x - 1, STAND_TOP - 9, 3, 2, '#c0cbdc'); rect(c, x + 1, STAND_TOP - 7, 1, 2, '#c0cbdc'); px(c, x, STAND_TOP - 5, '#c0cbdc'); px(c, x, STAND_TOP - 3, '#c0cbdc'); }   // a "?"
  }
  // red velvet ropes on gold posts in front
  const posts = [14, 57, 103, 146];
  for (let k = 0; k < posts.length - 1; k++) for (let x = posts[k]; x <= posts[k + 1]; x++) {
    const u = (x - posts[k]) / (posts[k + 1] - posts[k]); rect(c, x, 80 + Math.round(Math.sin(u * Math.PI) * 3), 1, 2, x % 3 ? '#e43b44' : '#a22633'); }
  for (const x of posts) { rect(c, x - 1, 78, 3, 10, '#feae34'); rect(c, x - 2, 77, 5, 2, '#fee761'); rect(c, x - 2, 87, 5, 2, '#a0522d'); }
}

// ---------- the screen ----------
function galInfo() {
  galStands.innerHTML = '';
  for (let k = 0; k < STANDS; k++) {
    const th = galThing(k), box = document.createElement('div'), nm = document.createElement('div'), r = document.createElement('div'), b = document.createElement('button');
    box.className = 'stand';
    if (th) { showRarity(r, th.rarity); nm.textContent = th.name; } else { nm.textContent = 'EMPTY'; nm.style.color = '#aaa'; }
    nm.className = 'sname'; b.className = 'tb'; b.textContent = th ? 'CHANGE' : 'CHOOSE';
    b.addEventListener('click', e => { e.stopPropagation(); galPickOpen(k); });
    box.appendChild(r); box.appendChild(nm); box.appendChild(b); galStands.appendChild(box);
  }
  galMsg.textContent = SAVE.gallery.some((n, k) => galThing(k)) ? '' : 'Put your best things on the stands! They stay yours.';
}
function sizeGallery() { sizeScene(gal, galWrap, GW, GH); }
function galEnter() {
  if (state === 'playing') return;
  audioOn(); col.classList.remove('show'); galEl.classList.add('show'); sizeGallery(); galInfo(); drawGallery(); sfx('click');
  placeIntro('gallery', 'THE GALLERY', ['Show off your 3 favourite things on the marble stands!', 'Click CHOOSE under a stand. Anything goes: evolved, fused, mutants, ??? things...', 'They are only on show: they stay yours and you can still use them.']);
}
function galLeave() { galEl.classList.remove('show'); galPick.classList.remove('show'); sfx('click'); }
function galPickOpen(k) {
  GA.stand = k; galGrid.innerHTML = '';
  galPickT.textContent = 'CHOOSE A THING FOR STAND ' + (k + 1);
  galDown.style.display = galThing(k) ? '' : 'none';
  const mine = THINGS.concat(EVOS, EXTRA_THINGS).filter(t => SAVE.found[t.name] > 0)
    .sort((a, b) => rarRank(b.rarity) - rarRank(a.rarity) || a.name.localeCompare(b.name));
  if (!mine.length) galGrid.textContent = 'You have not found anything yet. Open some presents!';
  for (const t of mine) {
    const card = restCard(t, true, SAVE.gallery[k] === t.name ? 'card got picked' : 'card got');
    card.addEventListener('click', e => { e.stopPropagation(); galPut(k, t.name); galPickClose(); });
    galGrid.appendChild(card);
  }
  galPick.classList.add('show');
}
function galPickClose() { galPick.classList.remove('show'); galInfo(); }
function galUpdate(dt) { GA.t += dt; if (galOpen()) drawGallery(); }
function galKey(e) {
  if (e.key === 'Escape' || e.key === 'a' || e.key === 'A') { if (galPick.classList.contains('show')) galPickClose(); else galLeave(); }
  else if (e.key === 'f' || e.key === 'F') toggleFull();
  else if (e.key === 'm' || e.key === 'M') { audioOn(); setMuted(!muted); showMute(); }
}

galBtn.addEventListener('click', e => { e.stopPropagation(); galEnter(); });
document.getElementById('galClose').addEventListener('click', e => { e.stopPropagation(); galLeave(); });
document.getElementById('galPickClose').addEventListener('click', e => { e.stopPropagation(); galPickClose(); });
galDown.addEventListener('click', e => { e.stopPropagation(); galTake(GA.stand); galPickClose(); });
// click a stand in the picture to choose a thing for it
galWrap.addEventListener('click', e => {
  e.stopPropagation();
  const r = gal.getBoundingClientRect ? gal.getBoundingClientRect() : null; if (!r || !r.width) return;
  const x = (e.clientX - r.left) / r.width * GW, y = (e.clientY - r.top) / r.height * GH;
  const k = STAND_X.findIndex(sx => Math.abs(x - sx) < 16);
  if (k >= 0 && y > 10 && y < 78) galPickOpen(k);
});
window.addEventListener('resize', () => { if (galOpen()) sizeGallery(); });

Object.assign(window.GAME, { galEnter, galLeave, galPut, galTake, galThing, galOpen, galPickOpen, drawGallery, get gal() { return GA; } });
