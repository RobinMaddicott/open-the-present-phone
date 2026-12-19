// The TITLE SCREEN (user's idea, 2026-12-19): shows the moment the page opens (the pictures keep loading behind it).
// START -> 3 SAVE SLOTS (sound.js: slotKey, SLOT). A new slot asks FREE PLAY (everything open, the game as it was)
// or MAIN GAME (unlock every place one by one: unlock.js); the slot remembers it (SAVE.mode). A used slot can be
// DELETED (our own YES / NO box). Choosing another slot than the loaded one reloads the page with that slot
// (many files read SAVE while they load); the flag 'openthepresent-go' (sessionStorage) then skips the title.
// The MENU button brings the title back. Loaded last.

const TW = 160, TH = 90, GO_KEY = 'openthepresent-go';
const titleC = document.getElementById('titleC'), titleX = titleC.getContext('2d'), titleWrap = document.getElementById('titleWrap');
const startBtn = document.getElementById('startBtn'), slotsEl = document.getElementById('slots'), slotList = document.getElementById('slotList');
const modePick = document.getElementById('modePick'), delAsk = document.getElementById('delAsk'), menuBtn = document.getElementById('menuBtn');
const titlePres = newCanvas(SW, SH), titlePx = titlePres.getContext('2d');
const TI = { t: 0, slot: 1 };

// ---------- the slots ----------
function slotData(n) { if (n === SLOT) return SAVE; try { return JSON.parse(localStorage.getItem(slotKey(n)) || 'null'); } catch (e) { return null; } }
function slotEmpty(d) { return !d || d.mode !== 'free' && d.mode !== 'main' && !(d.coins > 0) && !Object.keys(d.found || {}).some(k => d.found[k] > 0); }
function slotMode(d) { return d && d.mode === 'main' ? 'main' : 'free'; }
// play slot n (mode only counts for a new slot): the loaded slot starts at once, another one reloads the page
function titleChoose(n, mode) {
  const d = slotData(n), isNew = slotEmpty(d);
  if (n === SLOT) {
    if (isNew) { SAVE.mode = mode === 'main' ? 'main' : 'free'; save(); }
    else if (SAVE.mode !== 'main') SAVE.mode = 'free';
    titleClose(); sfx('pop'); return 'here';
  }
  try {
    if (isNew) localStorage.setItem(slotKey(n), JSON.stringify({ found: {}, coins: 0, mode: mode === 'main' ? 'main' : 'free' }));
    localStorage.setItem(SLOT_KEY, String(n));
    sessionStorage.setItem(GO_KEY, '1');
  } catch (e) {}
  saveOff = true; sfx('pop');   // this slot is saved already; nothing more may be written to it
  try { location.reload(); } catch (e) {}
  return 'reload';
}
function slotDelete(n) {
  try { localStorage.removeItem(slotKey(n)); } catch (e) {}
  sfx('click');
  if (n === SLOT) { saveOff = true; try { location.reload(); } catch (e) {} return 'reload'; }
  slotsOpen(); return 'ok';
}

// ---------- pages: start, slots, mode, delete ----------
function titlePage(p) {
  startBtn.style.display = p === 'start' ? '' : 'none';
  slotsEl.classList.toggle('show', p === 'slots'); modePick.classList.toggle('show', p === 'mode'); delAsk.classList.toggle('show', p === 'del');
  TI.page = p;
}
function titleStart() { audioOn(); sfx('rattle'); slotsOpen(); }
function slotsOpen() {
  slotList.innerHTML = '';
  for (let n = 1; n <= SLOT_N; n++) {
    const d = slotData(n), card = document.createElement('div'), h = document.createElement('h3');
    card.className = 'slot'; h.textContent = 'SLOT ' + n; card.appendChild(h);
    const line = (txt, cls) => { const p = document.createElement('div'); p.textContent = txt; if (cls) p.className = cls; card.appendChild(p); return p; };
    if (slotEmpty(d)) { line('NEW GAME', 'snew'); line('Click to start!', 'sinfo'); }
    else {
      const m = slotMode(d); line(m === 'main' ? 'MAIN GAME' : 'FREE PLAY', 'smode ' + m);
      const found = d.found || {};
      line((d.coins || 0) + ' coins', 'scoins');
      line(THINGS.filter(t => found[t.name]).length + '/' + THINGS.length + ' found', 'sinfo');
      if (m === 'main' && typeof UNLOCKS !== 'undefined') line((Array.isArray(d.unlocked) ? UNLOCKS.filter(u => d.unlocked.includes(u.id)).length : 0) + '/' + UNLOCKS.length + ' unlocked', 'sinfo');
      const gal = document.createElement('div'); gal.className = 'sgal';   // its 3 gallery things
      for (const name of (Array.isArray(d.gallery) ? d.gallery : []).slice(0, 3)) {
        const t = name && anyThing(name); if (!name) continue;
        const c = document.createElement('canvas'), k = t ? Math.max(20, t.spr.w + 2, t.spr.h + 2) : 20; c.width = k; c.height = k;
        if (t) drawSpr(c.getContext('2d'), t.spr, k / 2, k - 2); else { const x = c.getContext('2d'); rect(x, 8, 5, 4, 2, 'l'); rect(x, 11, 7, 1, 3, 'l'); rect(x, 9, 11, 2, 2, 'l'); rect(x, 9, 15, 2, 2, 'l'); }
        c.title = name; gal.appendChild(c);
      }
      if (gal.children.length) card.appendChild(gal);
      const del = document.createElement('button'); del.className = 'tb sdel'; del.textContent = 'DELETE';
      del.addEventListener('click', e => { e.stopPropagation(); delOpen(n); }); card.appendChild(del);
    }
    card.addEventListener('click', e => { e.stopPropagation(); slotPress(n); });
    slotList.appendChild(card);
  }
  titlePage('slots');
}
function slotPress(n) { audioOn(); if (slotEmpty(slotData(n))) modeOpen(n); else titleChoose(n); }
function modeOpen(n) { TI.slot = n; document.getElementById('modeT').textContent = 'SLOT ' + n + ': NEW GAME'; titlePage('mode'); sfx('click'); }
function delOpen(n) { TI.slot = n; document.getElementById('delT').textContent = 'DELETE SLOT ' + n + '?'; titlePage('del'); sfx('click'); }
function titleBack() { if (TI.page === 'mode' || TI.page === 'del') slotsOpen(); else if (TI.page === 'slots') titlePage('start'); sfx('click'); }
function titleClose() { titleScr.classList.add('hide'); titlePage('start'); if (state === 'loading') startGame(); else if (typeof unlockApply === 'function') unlockApply(); }
// the MENU button: back to the title (the game waits behind it)
function titleOpen() {
  if (state === 'loading' || state === 'playing') return;
  col.classList.remove('show'); titleScr.classList.remove('hide'); sizeTitle(); titlePage('start'); drawTitle(); sfx('click');
}

// ---------- the picture: a snowy night, a big present, things peeking out ----------
function titleTree(c, x, s) {
  const h = Math.round(26 * s), base = 76;
  rect(c, x - 1, base - 4, 3, 5, '#3a2418');
  for (let y = 0; y < h; y++) { const w = Math.round((y / h) * 9 * s) + 1, yy = base - 4 - h + y; rect(c, x - w, yy, w * 2 + 1, 1, y % 5 === 0 ? '#e8f0ff' : y % 2 ? '#1e4a3a' : '#163a2e'); }
}
function drawTitle() {
  const c = titleX, t = TI.t; c.imageSmoothingEnabled = false;
  const sky = ['#0b0b24', '#10123a', '#16194a', '#1d2160', '#252a72', '#2f3584', '#3a4090', '#3a4090'];
  for (let k = 0; k < 8; k++) rect(c, 0, k * 12, TW, 12, sky[k]);
  for (let k = 0; k < 50; k++) if ((Math.floor(t * 2) + k * 7) % 11) px(c, Math.floor(hr(k, 3) * TW), Math.floor(hr(k, 4) * 58), k % 5 ? '#c0cbdc' : '#ffffff');
  rect(c, 132, 9, 10, 10, '#fff4d0'); rect(c, 131, 11, 12, 6, '#fff4d0'); rect(c, 134, 8, 4, 12, '#fff4d0'); px(c, 135, 12, '#e8dcb0'); rect(c, 138, 15, 2, 2, '#e8dcb0');
  drawRays(c, RARITY.mythic.rays, t * 6, 12, 80 - BOX_X, 52 - BOX_TOP);   // rainbow rays turning behind the present
  for (let x = 0; x < TW; x++) { const h = Math.round(64 + Math.sin(x * 0.05) * 4 + Math.sin(x * 0.13) * 2); rect(c, x, h, 1, TH - h, '#1a2050'); }
  for (const [x, s] of [[10, 1], [24, 0.7], [37, 0.5], [150, 1], [137, 0.75], [124, 0.5]]) titleTree(c, x, s);
  for (let x = 0; x < TW; x++) { const h = Math.round(74 + Math.sin(x * 0.09 + 1) * 1.5); rect(c, x, h, 1, TH - h, '#dfe8f8'); px(c, x, h, '#ffffff'); }
  for (let k = 0; k < 25; k++) px(c, Math.floor(hr(k, 7) * TW), 77 + Math.floor(hr(k, 8) * 12), '#b8c8e8');
  // two things on the snow, a new pair every 4 seconds
  const pair = Math.floor(t / 4);
  [[44, 1], [116, 2]].forEach(([x, side]) => {
    const th = THINGS[Math.floor(hr(pair, side) * THINGS.length) % THINGS.length], i = Math.floor(t * 8) % ACT_N;
    const p = ACTS.bounce(i); drawSpr(c, th.spr, x, 79 + p.y, p);
  });
  // the present, twice as big: bobbing, and shaking now and then
  const shake = t % 3 > 2.4;
  if (shake) drawOpening(titlePx, Math.floor(t * 12) % 3, null); else drawClosed(titlePx);
  const bob = shake ? 0 : Math.round(Math.sin(t * 2.5));
  c.drawImage(titlePres, 22, 12, 28, 36, 52, 8 + bob, 56, 72);
  // falling snow
  for (let k = 0; k < 60; k++) {
    const x = (hr(k, 1) * TW + Math.sin(t + k) * 3 + TW) % TW, y = (hr(k, 2) * TH + t * (5 + hr(k, 5) * 7)) % TH;
    px(c, x, y, k % 4 ? '#ffffff' : '#c0cbdc');
  }
}
function titleUpdate(dt) { TI.t += dt; if (titleUp()) drawTitle(); }
function sizeTitle() { sizeScene(titleC, titleWrap, TW, TH); }

// ---------- input ----------
titleScr.addEventListener('click', e => { e.stopPropagation(); audioOn(); if (TI.page === 'start' && e.target === titleC) titleStart(); });   // clicking the picture = START
startBtn.addEventListener('click', e => { e.stopPropagation(); titleStart(); });
document.getElementById('slotsBack').addEventListener('click', e => { e.stopPropagation(); titleBack(); });
document.getElementById('modeBack').addEventListener('click', e => { e.stopPropagation(); titleBack(); });
document.getElementById('modeFree').addEventListener('click', e => { e.stopPropagation(); titleChoose(TI.slot, 'free'); });
document.getElementById('modeMain').addEventListener('click', e => { e.stopPropagation(); titleChoose(TI.slot, 'main'); });
document.getElementById('delYes').addEventListener('click', e => { e.stopPropagation(); slotDelete(TI.slot); });
document.getElementById('delNo').addEventListener('click', e => { e.stopPropagation(); titleBack(); });
menuBtn.addEventListener('click', e => { e.stopPropagation(); titleOpen(); });
// while the title shows, the keys belong to it (capture: before the game's own keys)
window.addEventListener('keydown', e => {
  if (!titleUp()) return;
  if (e.stopImmediatePropagation) e.stopImmediatePropagation();
  if (e.key === ' ' || e.key === 'Enter') { if (e.preventDefault) e.preventDefault(); if (TI.page === 'start') titleStart(); }
  else if (e.key === 'Escape') titleBack();
  else if (e.key === 'f' || e.key === 'F') toggleFull();
}, true);
window.addEventListener('resize', () => { if (titleUp()) sizeTitle(); });

// after choosing another slot the page reloads: then go straight into the game
{ let go = false; try { go = sessionStorage.getItem(GO_KEY) === '1'; sessionStorage.removeItem(GO_KEY); } catch (e) { go = false; }
  titlePage('start'); sizeTitle();
  if (go) titleClose(); else drawTitle(); }

Object.assign(window.GAME, { titleChoose, titleOpen, titleStart, titleBack, slotsOpen, slotPress, slotDelete, slotData, slotEmpty, titleUp, drawTitle,
  slotNow: () => SLOT, titlePage: () => TI.page });
