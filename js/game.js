// Open the Present: click the closed present; it shakes, the lid flies off and a random thing comes out
// (rarer things less often, never the same thing twice in a row). The last picture stays until you click again.
// Everything found is counted in SAVE.found (see sound.js) and shown on the collection screen.

const scr = document.getElementById('scr'), sx = scr.getContext('2d');
const hint = document.getElementById('hint'), muteBtn = document.getElementById('mute');
const banner = document.getElementById('banner'), rarEl = document.getElementById('rar'), whatEl = document.getElementById('what'), newEl = document.getElementById('new');
const colBtn = document.getElementById('colBtn'), col = document.getElementById('col'), colGrid = document.getElementById('colGrid');
const gainEl = document.getElementById('gain'), fly = document.getElementById('fly');
const coinBox = document.getElementById('coins'), coinN = document.getElementById('coinN'), coinIcon = coinBox.querySelector ? coinBox.querySelector('.coin') : coinBox;

// the pictures are drawn behind the loading screen (#loading), a little every frame: see loadStep below
let state = 'loading', replay = false, cur = null, last = null, seq = [], si = 0, clock = 0;
const OPEN_FPS = 12, THING_FPS = 8;

// rarity by weight, then a thing of that rarity (not the one from last time)
function pickThing(lastThing, rnd = Math.random) {
  let total = 0; for (const r in RARITY) total += RARITY[r].weight;
  let roll = rnd() * total, rar = 'common';
  for (const r in RARITY) { roll -= RARITY[r].weight; if (roll < 0) { rar = r; break; } }
  let pool = THINGS.filter(t => t.rarity === rar && t !== lastThing);
  if (!pool.length) pool = THINGS.filter(t => t !== lastThing);
  return pool[Math.floor(rnd() * pool.length) % pool.length];
}

// rarity name in its colour on element el (Mythic gets a rainbow animation, see style.css)
function showRarity(el, r) { el.textContent = RARITY[r].label; el.style.color = RARITY[r].css; el.classList.toggle('mythic', r === 'mythic'); el.classList.toggle('super', r === 'super'); el.classList.toggle('fused', r === 'fused'); el.classList.toggle('custom', r === 'custom'); el.classList.toggle('mutant', r === 'mutant'); }
// the light rays of the thing coming out (rotating: frame si) are drawn live: on the picture when the room is off,
// on the room (room.js, brighter) when it is on
function presentRays() { return cur && state !== 'closed' && state !== 'loading' && si >= 4 && RARITY[cur.rarity].rays ? { rarity: cur.rarity, f: si } : null; }
function show(pic) {
  sx.clearRect(0, 0, SW, SH);
  const r = presentRays(); if (r && !(typeof roomOn === 'function' && roomOn())) drawRays(sx, RARITY[r.rarity].rays, r.f);
  sx.drawImage(pic, 0, 0);
}
function showAgain() { if (state !== 'loading') show(state === 'closed' || !seq[si] ? PICS.closed : seq[si].pic); }
function sizeScreen() {
  const W = window.innerWidth || 1280, H = window.innerHeight || 720;
  const k = Math.max(1, Math.floor(Math.min(W * 0.95 / SW, H * 0.56 / SH)));   // whole number: crisp pixels
  scr.style.width = SW * k + 'px'; scr.style.height = SH * k + 'px';
  if (typeof roomSize === 'function') roomSize(k);   // the living room behind it gets the same pixel size (room.js)
}

// thing = a thing to show again from the collection (a replay: no coins, not counted); otherwise a random one.
// gift = true: thing is a real present (the daily reward, daily.js): it counts and gives coins
function openPresent(thing, gift) {
  replay = !!thing && !gift; cur = thing || pickThing(last); if (!replay) last = cur; state = 'playing'; si = 0; clock = 0;
  seq = PICS['open-' + cur.rarity].map((pic, f) => ({ pic, dur: 1 / OPEN_FPS, snd: f === 0 ? 'rattle' : f === 4 ? 'pop' : null }));
  thingPics(cur).forEach((pic, f) => seq.push({ pic, dur: 1 / THING_FPS,
    snd: f === 0 && cur.rarity !== 'common' ? cur.rarity : f === RISE.length ? cur.snd : null }));
  seq[seq.length - 1].dur = 0.35;   // a short pause on the last picture before "click to close"
  hint.textContent = ''; banner.classList.remove('show');
  show(seq[0].pic); if (seq[0].snd) sfx(seq[0].snd);
}
function finish() {
  state = 'done';
  if (replay) {
    showRarity(rarEl, cur.rarity);
    whatEl.textContent = cur.name; newEl.style.display = 'none'; gainEl.textContent = 'replay';
    banner.classList.add('show'); hint.textContent = 'Click to close it'; return;
  }
  const n = SAVE.found[cur.name] || 0, gain = RARITY[cur.rarity].coins;
  SAVE.found[cur.name] = n + 1; SAVE.coins += gain; save();
  showRarity(rarEl, cur.rarity);
  whatEl.textContent = cur.name; newEl.style.display = n === 0 ? 'inline' : 'none';
  gainEl.textContent = '+' + gain + (gain === 1 ? ' coin' : ' coins');
  banner.classList.add('show'); hint.textContent = 'Click to close it'; showCount();
  flyCoins(gain);
}

// ---------- coins: the counter shows `shown`; little coins fly from the present to it and add their value on arrival ----------
if (typeof SAVE.coins !== 'number' || !(SAVE.coins >= 0)) SAVE.coins = 0;
for (const old in RENAMED) if (SAVE.found[old]) { SAVE.found[RENAMED[old]] = (SAVE.found[RENAMED[old]] || 0) + SAVE.found[old]; delete SAVE.found[old]; }
let shown = SAVE.coins, flyers = [], coinSnd = 0;
function showCoins() { coinN.textContent = shown; }
function flyCoins(gain, from = scr) {   // from = the picture the coins fly out of
  const k = Math.min(gain, 14), each = Math.floor(gain / k);
  const a = from.getBoundingClientRect && from.getBoundingClientRect(), b = coinIcon.getBoundingClientRect && coinIcon.getBoundingClientRect();
  for (let i = 0; i < k; i++) {
    const v = each + (i === 0 ? gain - each * k : 0);
    if (!a || !b || !document.createElement) { shown += v; continue; }   // no screen (test robot): add at once
    const el = document.createElement('span'); el.className = 'coin'; fly.appendChild(el);
    const x0 = a.left + a.width * (0.4 + Math.random() * 0.2), y0 = a.top + a.height * (0.35 + Math.random() * 0.2);
    flyers.push({ el, v, t: -i * 0.07, x0, y0, x1: b.left, y1: b.top, cx: (x0 + b.left) / 2 + (Math.random() - 0.5) * 200, cy: Math.min(y0, b.top) - 60 - Math.random() * 80 });
    el.style.transform = 'translate(' + x0 + 'px,' + y0 + 'px)'; el.style.visibility = 'hidden';
  }
  showCoins();
}
function updateCoins(dt) {
  coinSnd = Math.max(0, coinSnd - dt);
  for (const f of flyers) {
    f.t += dt; if (f.t < 0) continue;
    const u = Math.min(1, f.t / 0.75), e = u * u * (3 - 2 * u), m = 1 - e;   // ease in-out along a curve
    const x = m * m * f.x0 + 2 * m * e * f.cx + e * e * f.x1, y = m * m * f.y0 + 2 * m * e * f.cy + e * e * f.y1;
    f.el.style.visibility = 'visible'; f.el.style.transform = 'translate(' + x + 'px,' + y + 'px)';
    if (u >= 1) {
      f.done = true; f.el.remove(); shown += f.v; showCoins();
      coinBox.classList.remove('bump'); void coinBox.offsetWidth; coinBox.classList.add('bump');
      if (coinSnd <= 0) { sfx('coin'); coinSnd = 0.05; }
    }
  }
  flyers = flyers.filter(f => !f.done);
}
function closePresent() { state = 'closed'; cur = null; show(PICS.closed); banner.classList.remove('show'); hint.textContent = 'Click the present!'; sfx('click'); }

function click() {
  if (state === 'loading' || dailyShown() || typeof customShown === 'function' && customShown()) return;
  audioOn();
  if (col.classList.contains('show')) { col.classList.remove('show'); return; }
  if (state === 'closed') openPresent();
  else if (state === 'done') closePresent();
  // while playing: ignore clicks
}

// ---------- first visit: a short explanation the first time you go into a place (user's idea) ----------
// SAVE.seen = { place: true } remembers which places you have seen. placeIntro(place, title, lines) shows #intro once.
if (typeof SAVE.seen !== 'object' || !SAVE.seen) SAVE.seen = {};
const introEl = document.getElementById('intro');
function introOpen() { return introEl.classList.contains('show'); }
function placeIntro(place, title, lines) {
  if (SAVE.seen[place]) return false;
  SAVE.seen[place] = true; save();
  document.getElementById('introT').textContent = title;
  const box = document.getElementById('introP'); box.innerHTML = '';
  for (const l of lines) { const p = document.createElement('p'); p.textContent = l; box.appendChild(p); }
  introEl.classList.add('show'); return true;
}
function introClose() { introEl.classList.remove('show'); sfx('click'); }
introEl.addEventListener('click', e => { e.stopPropagation(); introClose(); });
function otherScene() { return typeof fuseOpen === 'function' && fuseOpen() || typeof mutOpen === 'function' && mutOpen() || typeof factOpen === 'function' && factOpen() || typeof galOpen === 'function' && galOpen(); }   // screens from later files
function dailyShown() { return typeof dailyOpen === 'function' && dailyOpen(); }   // the daily reward panel (daily.js)
// move the animation on by dt seconds
function update(dt) {
  if (typeof titleUpdate === 'function') titleUpdate(dt);   // the title screen (title.js)
  if (typeof unlockUpdate === 'function') unlockUpdate(dt);   // the key animation (unlock.js)
  if (state === 'loading') { loadStep(); return; }   // (loadRun does this too: whichever runs, loading goes on)
  if (typeof roomTick === 'function') roomTick(dt);   // the living room behind the present (room.js)
  updateCoins(dt); if (typeof restUpdate === "function") restUpdate(dt);
  if (typeof resortUpdate === 'function') resortUpdate(dt);
  if (typeof fuseUpdate === 'function') fuseUpdate(dt);
  if (typeof mutUpdate === 'function') mutUpdate(dt);   // the mutation lab (mutate.js)
  if (typeof factoryUpdate === 'function') factoryUpdate(dt);
  if (typeof galUpdate === 'function') galUpdate(dt);   // the gallery (gallery.js)
  if (typeof customUpdate === 'function') customUpdate(dt);   // the ??? offer at 10,000 coins (custom.js)   // the Pineapple factory (factory.js)   // the fuse machine (fuse.js)   // restaurant.js loads later than the first frame
  if (state !== 'playing') return;
  clock += dt;
  while (state === 'playing' && clock >= seq[si].dur) {
    clock -= seq[si].dur;
    if (si >= seq.length - 1) { finish(); break; }
    si++; show(seq[si].pic); if (seq[si].snd) sfx(seq[si].snd);
  }
}

// ---------- collection ----------
function showCount() {
  const n = THINGS.filter(t => SAVE.found[t.name]).length;
  colBtn.textContent = 'COLLECTION ' + n + '/' + THINGS.length;
}
function openCollection() {
  colGrid.innerHTML = '';
  for (const t of THINGS) {
    const got = SAVE.found[t.name] || 0, card = document.createElement('div'), c = document.createElement('canvas');
    card.className = got ? 'card got' : 'card'; card.style.borderColor = got ? RARITY[t.rarity].css : '#333';
    if (got) { card.title = 'Click to watch it again'; card.addEventListener('click', e => { e.stopPropagation(); watchAgain(t); }); }
    c.width = 20; c.height = 20; drawSpr(c.getContext('2d'), t.spr, 10, 18, got ? {} : { tint: '#2a2a2a' });
    const r = document.createElement('div'); showRarity(r, t.rarity);
    const nm = document.createElement('div'); nm.className = 'n'; nm.textContent = got ? t.name + ' x' + got : '???';
    card.appendChild(c); card.appendChild(r); card.appendChild(nm); colGrid.appendChild(card);
  }
  // evolved forms (from the resort): only the ones you have
  const evs = EVOS.filter(t => SAVE.found[t.name] > 0), head = document.createElement('h2');
  head.className = 'colHead'; head.textContent = 'EVOLVED ' + evs.length + '/' + EVOS.length + (evs.length ? '' : ' (send things to the RESORT to evolve them!)');
  colGrid.appendChild(head);
  for (const t of evs) colGrid.appendChild(watchCard(restCard(t, true, 'card got'), t));
  // fused things and junk (the fuse machine): only when you have some
  const cz = EXTRA_THINGS.filter(t => t.rarity === 'custom' && SAVE.found[t.name] > 0);
  if (cz.length) { const h = document.createElement('h2'); h.className = 'colHead'; h.textContent = '??? ' + cz.length; colGrid.appendChild(h);
    for (const t of cz) { const card = watchCard(restCard(t, true, 'card got'), t); const nm = card.children[card.children.length - 1]; if (SAVE.found[t.name] > 1 && nm) nm.textContent += ' x' + SAVE.found[t.name]; colGrid.appendChild(card); } }
  // mutants (the mutation lab) and how many of the mutations you have seen
  const mz = EXTRA_THINGS.filter(t => t.rarity === 'mutant' && SAVE.found[t.name] > 0).sort((a, b) => a.name.localeCompare(b.name));
  if (mz.length || SAVE.mutSeen && SAVE.mutSeen.length) { const h = document.createElement('h2'); h.className = 'colHead'; h.textContent = 'MUTANTS ' + mz.length + ' (MUTATIONS FOUND ' + (SAVE.mutSeen || []).length + '/' + MUTATIONS.length + ')'; colGrid.appendChild(h);
    for (const t of mz) { const card = watchCard(restCard(t, true, 'card got'), t); const nm = card.children[card.children.length - 1]; if (SAVE.found[t.name] > 1 && nm) nm.textContent += ' x' + SAVE.found[t.name]; colGrid.appendChild(card); } }
  const fz = EXTRA_THINGS.filter(t => t.rarity !== 'custom' && t.rarity !== 'mutant' && SAVE.found[t.name] > 0).sort((a, b) => rarRank(b.rarity) - rarRank(a.rarity));
  if (fz.length) { const h = document.createElement('h2'); h.className = 'colHead'; h.textContent = 'FUSED ' + fz.filter(t => t.rarity === 'fused').length; colGrid.appendChild(h);
    for (const t of fz) { const card = watchCard(restCard(t, true, 'card got'), t); const nm = card.children[card.children.length - 1]; if (SAVE.found[t.name] > 1 && nm) nm.textContent += ' x' + SAVE.found[t.name]; colGrid.appendChild(card); } }
  col.classList.add('show');
}

// evolved, ??? and fused cards can be watched again too
function watchCard(card, t) { card.title = 'Click to watch it again'; card.addEventListener('click', e => { e.stopPropagation(); watchAgain(t); }); return card; }
// click a found thing in the collection: close the collection and play its animation again
function watchAgain(t) {
  if (state === 'playing') return;
  audioOn(); col.classList.remove('show'); openPresent(t);
}

// ---------- input ----------
window.addEventListener('resize', sizeScreen);
scr.addEventListener('click', e => { e.stopPropagation(); click(); });
document.addEventListener('click', e => {
  if (state === 'loading') return;
  if (e.target === muteBtn || e.target === colBtn || e.target === fullBtn || restOpen() || resortOpen() || otherScene()) return;
  if (col.classList.contains('show') || state === 'done') click();
});
// fullscreen (button or F key); the picture resizes itself through the 'resize' event
const fullBtn = document.getElementById('fullBtn');
function isFull() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
function toggleFull() {
  const d = document.documentElement;
  try {
    if (isFull()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    else if (d) (d.requestFullscreen || d.webkitRequestFullscreen).call(d);
  } catch (e) {}
}
function showFull() { fullBtn.textContent = isFull() ? 'EXIT FULLSCREEN' : 'FULLSCREEN'; }
fullBtn.addEventListener('click', e => { e.stopPropagation(); toggleFull(); });
document.addEventListener('fullscreenchange', () => { showFull(); sizeScreen(); });
document.addEventListener('webkitfullscreenchange', () => { showFull(); sizeScreen(); });
function showMute() { muteBtn.textContent = muted ? 'SOUND: OFF' : 'SOUND: ON'; }
muteBtn.addEventListener('click', e => { e.stopPropagation(); audioOn(); setMuted(!muted); showMute(); });
colBtn.addEventListener('click', e => { e.stopPropagation(); if (col.classList.contains('show')) col.classList.remove('show'); else openCollection(); });
document.addEventListener('keydown', e => {
  if (state === 'loading') return;
  if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return;   // typing a trade code
  const tr = document.getElementById('trade');
  if (introOpen()) { if (e.key === ' ' || e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); introClose(); } return; }
  if (dailyShown()) { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); dailyClaim(); } return; }
  if (typeof customShown === 'function' && customShown()) { customKey(e); return; }
  if (tr && tr.classList.contains('show')) { if (e.key === 'Escape' || e.key === 't' || e.key === 'T') tradeClose(); return; }
  if (restOpen()) { restKey(e); return; }
  if (resortOpen()) { resortKey(e); return; }
  if (typeof fuseOpen === 'function' && fuseOpen()) { fuseKey(e); return; }
  if (typeof mutOpen === 'function' && mutOpen()) { mutKey(e); return; }
  if (typeof factOpen === 'function' && factOpen()) { factKey(e); return; }
  if (typeof galOpen === 'function' && galOpen()) { galKey(e); return; }
  if (e.key === 'a' || e.key === 'A') { galEnter(); return; }   // the gallery (gallery.js)
  if (e.key === 'u' || e.key === 'U') { fuseEnter(); return; }
  if (e.key === 'x' || e.key === 'X') { mutEnter(); return; }   // the mutation lab (mutate.js)
  if (e.key === 'p' || e.key === 'P') { factEnter(); return; }   // the Pineapple factory (factory.js)   // the fuse machine (fuse.js)
  if (e.key === 'g' || e.key === 'G') { roomToggle(); return; }   // living room background on/off (room.js)
  if (e.key === 'q' || e.key === 'Q') { customOffer(true); return; }   // make your own ??? thing (custom.js)
  if (e.key === 'b' || e.key === 'B') { resortEnter(); return; }   // the restaurant has its own keys (restaurant.js)
  if (e.key === 'r' || e.key === 'R') { restEnter(); return; }
  if (e.key === 't' || e.key === 'T') { tradeOpen(); return; }
  if (e.key === 'f' || e.key === 'F') { toggleFull(); return; }
  if (e.key === 'm' || e.key === 'M') { audioOn(); setMuted(!muted); showMute(); }
  else if (e.key === 'c' || e.key === 'C') { if (col.classList.contains('show')) col.classList.remove('show'); else openCollection(); }
  else if (e.key === 'Escape') col.classList.remove('show');
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); click(); }
});

// ---------- loading screen ----------
const loadEl = document.getElementById('loading'), loadBar = document.getElementById('loadBar'), loadPct = document.getElementById('loadPct');
const loadPic = document.getElementById('loadPic'), loadPx = loadPic.getContext('2d');
let loadReady = false;   // all pictures are drawn
function loadStep(ms = 30) {
  drawOpening(loadPx, Math.floor(Date.now() / 120) % 3, null);   // a little present shaking while you wait
  const p = loadReady ? 1 : makePicturesStep(ms), n = Math.floor(p * 100) + '%';
  loadBar.style.width = n; loadPct.textContent = n;
  if (p >= 1) { loadReady = true; startGame(); }
}
// the title screen (title.js) covers everything until you choose a save slot; the pictures load behind it
const titleScr = document.getElementById('titleScr');
function titleUp() { return !titleScr.classList.contains('hide'); }
// everything is drawn and a slot is chosen: show the present, your coins and your collection
function startGame() {
  if (state !== 'loading' || !loadReady || titleUp()) return;
  state = 'closed'; sizeScreen(); show(PICS.closed); showMute(); showCount(); showCoins();
  if (typeof resortButton === 'function') resortButton();
  if (typeof roomStart === 'function') roomStart();
  loadEl.classList.add('done');
  if (typeof unlockApply === 'function') unlockApply();   // Main Game: locked places (unlock.js)
  if (typeof dailyCheck === 'function' && (typeof featureOn !== 'function' || featureOn('col'))) dailyCheck();   // today's daily reward (daily.js)
}
function loadAll() { loadStep(Infinity); }
// draws pictures in bits of 40 ms with a tiny pause between them, so the page can show the loading bar
// (a message instead of a timer: browsers slow timers down a lot in tabs you are not looking at)
const loadCh = typeof MessageChannel !== 'undefined' ? new MessageChannel() : null;
function loadNext() { if (loadCh) loadCh.port2.postMessage(0); else if (typeof setTimeout !== 'undefined') setTimeout(loadRun, 0); }
function loadRun() { if (state !== 'loading' || loadReady) return; loadStep(40); if (state === 'loading' && !loadReady) loadNext(); }
if (loadCh) loadCh.port1.onmessage = loadRun;
loadNext();
sizeScreen(); showCoins();
let prev = 0;
function loop(now) { const dt = prev ? Math.min(0.1, (now - prev) / 1000) : 0; prev = now; update(dt); requestAnimationFrame(loop); }
if (typeof requestAnimationFrame !== 'undefined') requestAnimationFrame(loop);

// for the test robot (tests/smoke.js) and tools/screenshot.sh
window.GAME = { click, update, pickThing, openCollection, watchAgain, loadAll, loadStep, get state() { return state; }, get cur() { return cur; },
  get si() { return si; }, get seq() { return seq; } };
