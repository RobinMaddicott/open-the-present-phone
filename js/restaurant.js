// The restaurant (R key or the RESTAURANT button). Pick 5 things you have found as workers (SAVE.staff, names).
// COOK: the pot bubbles and a dish from DISHES (dishes.js, more-dishes.js) comes out, with rays, its move, effect and
// sound, like a thing from the present. Rarer workers = rarer dishes: each worker adds its row of CHEF_ODDS.
// A dish gives coins (RARITY[..].coins) and is counted in the recipe book (SAVE.dishes = { dish name: how many }).
// The kitchen picture #kit (KW x KH) is drawn live: wall, stove with the pot, the dish show in the middle
// (drawn on a separate SW x SH picture, so the moves and effects work like in the present), workers in front.

if (!Array.isArray(SAVE.staff)) SAVE.staff = [];
if (typeof SAVE.dishes !== 'object' || !SAVE.dishes) SAVE.dishes = {};

const restEl = document.getElementById('rest'), restBtn = document.getElementById('restBtn');
const kit = document.getElementById('kit'), kitX = kit.getContext('2d'), kitWrap = document.getElementById('kitWrap');
const dBanner = document.getElementById('dBanner'), dRar = document.getElementById('dRar'), dWhat = document.getElementById('dWhat');
const dNew = document.getElementById('dNew'), dGain = document.getElementById('dGain');
const chancesEl = document.getElementById('chances'), restMsg = document.getElementById('restMsg'), crewEl = document.getElementById('crew');
const cookBtn = document.getElementById('cookBtn'), staffBtn = document.getElementById('staffBtn'), bookBtn = document.getElementById('bookBtn');
const restClose = document.getElementById('restClose');
const staffPick = document.getElementById('staffPick'), staffGrid = document.getElementById('staffGrid'), staffN = document.getElementById('staffN');
const staffDone = document.getElementById('staffDone');
const book = document.getElementById('book'), bookGrid = document.getElementById('bookGrid'), bookN = document.getElementById('bookN');
const bookClose = document.getElementById('bookClose');

const KW = 160, KH = 90, STAGE_X = (KW - SW) / 2, STAGE_Y = 16, CREW_Y = 82, CREW_N = 5;   // the kitchen fills the screen
const CREW_X = [16, 48, 80, 112, 144];
// chance of each dish rarity (common, uncommon, rare, epic, legendary, mythic, super) that ONE worker of that rarity adds
const CHEF_ODDS = {
  common:    [65, 25, 9, 1, 0, 0, 0],
  uncommon:  [45, 32, 18, 5, 0, 0, 0],
  rare:      [25, 25, 35, 13, 2, 0, 0],
  epic:      [8, 12, 30, 38, 11, 1, 0],
  legendary: [3, 5, 12, 35, 38, 7, 0],
  mythic:    [0, 0, 5, 20, 40, 33, 2],
  super:     [0, 0, 0, 10, 30, 45, 15],
  fused:     [0, 0, 0, 10, 30, 45, 15],
  custom:    [0, 0, 0, 10, 30, 45, 15],
  mutant:    [0, 0, 5, 20, 40, 33, 2],
  junk:      [80, 15, 5, 0, 0, 0, 0],
};
const RAR_ORDER = RAR_LADDER;
const COOK_N = 8, COOK_FPS = 10, DISH_FPS = 8;
const stageC = newCanvas(SW, SH), stageX = stageC.getContext('2d');
const RS = { phase: 'idle', dish: null, last: null, replay: false, f: 0, clock: 0, t: 0 };

function restOpen() { return restEl.classList.contains('show'); }
function restThing(name) { return anyThing(name); }   // things and evolved forms (evolve.js)

// the workers that are still yours (a worker you traded away leaves the kitchen)
function restStaff() {
  const out = [];
  for (const n of SAVE.staff) { const t = restThing(n); if (t && SAVE.found[n] > 0 && !out.includes(t) && out.length < CREW_N) out.push(t); }
  return out;
}
function restHire(name) {
  const t = restThing(name), staff = restStaff();
  if (!t || !(SAVE.found[name] > 0)) return { error: 'You have not found ' + name + ' yet.' };
  if (staff.includes(t)) return { error: name + ' already works here.' };
  if (typeof factStaff === 'function' && factStaff().includes(t)) return { error: name + ' works at the Pineapple factory!' };
  if (staff.length >= CREW_N) return { error: 'The kitchen is full! Fire someone first.' };
  SAVE.staff = staff.map(s => s.name).concat(name); save(); return { ok: true };
}
function restFire(name) { SAVE.staff = restStaff().map(s => s.name).filter(n => n !== name); save(); }

// chance (0..1) of each rarity, in RAR_ORDER, for these workers
function restChances(staff) {
  const sum = RAR_ORDER.map(() => 0);
  for (const t of staff) CHEF_ODDS[t.rarity].forEach((v, i) => { sum[i] += v; });
  const total = sum.reduce((a, b) => a + b, 0) || 1;
  return sum.map(v => v / total);
}
// a dish for these workers: rarity from restChances, never the same dish as last time
function pickDish(staff, last, rnd = Math.random) {
  const ch = restChances(staff); let roll = rnd(), rar = RAR_ORDER[0];
  for (let i = 0; i < ch.length; i++) { roll -= ch[i]; if (roll < 0) { rar = RAR_ORDER[i]; break; } }
  let pool = DISHES.filter(d => d.rarity === rar && d !== last);
  if (!pool.length) pool = DISHES.filter(d => d !== last);
  return pool[Math.floor(rnd() * pool.length) % pool.length];
}

// ---------- cooking ----------
function restCook(rnd) {
  if (RS.phase === 'cook' || RS.phase === 'show') return { error: 'Wait, still cooking!' };
  const staff = restStaff();
  if (staff.length < CREW_N) { restInfo(); return { error: 'You need 5 workers to cook.' }; }
  RS.dish = pickDish(staff, RS.last, rnd); RS.last = RS.dish; RS.replay = false;
  RS.phase = 'cook'; RS.f = 0; RS.clock = 0; dBanner.classList.remove('show'); restMsg.textContent = '';
  audioOn(); sfx('bubble'); return { dish: RS.dish };
}
function restWatch(d) {
  if (RS.phase === 'cook' || RS.phase === 'show') return;
  book.classList.remove('show'); RS.dish = d; RS.replay = true; RS.phase = 'show'; RS.f = 0; RS.clock = 0;
  dBanner.classList.remove('show'); audioOn(); restSound();
}
function restSound() {   // the sounds of dish picture RS.f
  const d = RS.dish;
  if (RS.f === 0) { sfx('pop'); if (d.rarity !== 'common') sfx(d.rarity); }
  if (RS.f === RISE.length) sfx(d.snd);
}
function restFinish() {
  RS.phase = 'done'; const d = RS.dish;
  showRarity(dRar, d.rarity); dWhat.textContent = d.name;
  if (RS.replay) { dNew.style.display = 'none'; dGain.textContent = 'replay'; }
  else {
    const n = SAVE.dishes[d.name] || 0, gain = RARITY[d.rarity].coins;
    SAVE.dishes[d.name] = n + 1; SAVE.coins += gain; save();
    dNew.style.display = n === 0 ? 'inline' : 'none'; dGain.textContent = '+' + gain + (gain === 1 ? ' coin' : ' coins');
    flyCoins(gain, kit);
  }
  dBanner.classList.add('show'); restInfo();
}
// click the dish (or anywhere on the kitchen) when it is done: it goes away and the pot is back (user, 2026-12-19)
function restDismiss() { if (RS.phase !== 'done') return false; RS.phase = 'idle'; dBanner.classList.remove('show'); restInfo(); return true; }
function restUpdate(dt) {
  RS.t += dt;
  if (RS.phase === 'cook' || RS.phase === 'show') {
    RS.clock += dt;
    for (;;) {
      const dur = RS.phase === 'cook' ? 1 / COOK_FPS : RS.f === FRAMES - 1 ? 0.35 : 1 / DISH_FPS;
      if (RS.clock < dur) break;
      RS.clock -= dur; RS.f++;
      if (RS.phase === 'cook' && RS.f >= COOK_N) { RS.phase = 'show'; RS.f = 0; restSound(); }
      else if (RS.phase === 'show' && RS.f >= FRAMES) { RS.f = FRAMES - 1; restFinish(); break; }
      else if (RS.phase === 'show') restSound();
      else if (RS.f % 3 === 0) sfx('bubble');
    }
  }
  if (restOpen()) drawKitchen();
}

// ---------- drawing ----------
// the pot (like the present box: 22 x 16, its top at y)
function drawPotBack(c, x, y) { rect(c, x - 11, y - 2, 22, 3, 'S'); rect(c, x - 10, y - 1, 20, 2, 'K'); }
function drawPotFront(c, x, y) {
  rect(c, x - 13, y + 2, 3, 3, 'S'); rect(c, x + 10, y + 2, 3, 3, 'S');     // handles
  rect(c, x - 11, y, 22, 15, 'S'); rect(c, x - 10, y, 20, 14, 's'); rect(c, x - 9, y + 13, 18, 2, 'S');
  rect(c, x - 8, y + 2, 2, 8, 'l'); rect(c, x - 10, y, 20, 1, 'k');
}
function drawPotLid(c, x, y) { rect(c, x - 12, y - 3, 24, 3, 'S'); rect(c, x - 11, y - 3, 22, 2, 'l'); rect(c, x - 2, y - 5, 4, 2, 'k'); }
function drawStage() {
  const c = stageX, d = RS.dish;
  c.clearRect(0, 0, SW, SH);
  if (RS.phase === 'idle' || RS.phase === 'cook') {
    const sh = RS.phase === 'cook' ? [0, -1, 1, -1, 1, 0, -1, 1][RS.f % 8] : 0;
    const lift = RS.phase === 'cook' && RS.f % 2 ? 2 : 0;
    drawPotFront(c, BOX_X + sh, BOX_TOP); drawPotLid(c, BOX_X + sh, BOX_TOP - lift);
    const k = RS.phase === 'cook' ? RS.f : Math.floor(RS.t * 4);
    for (let i = 0; i < (RS.phase === 'cook' ? 3 : 1); i++) drawSpr(c, FXS.puff, BOX_X - 6 + i * 6 + (k % 2), BOX_TOP - 6 - ((k * 2 + i * 5) % 10));
    return;
  }
  const f = RS.f;
  drawRays(c, RARITY[d.rarity].rays, f + OPEN_N);
  drawPotBack(c, BOX_X, BOX_TOP);
  const rising = f < RISE.length, i = f - RISE.length;
  const p = rising ? { y: RISE[f] } : ACTS[d.act](i);
  const x = BOX_X + (p.x || 0), y = BOX_TOP + 1 + (p.y || 0);
  drawSpr(c, d.spr, x, y, p);
  drawPotFront(c, BOX_X, BOX_TOP);
  drawPotLid(c, BOX_X - 20, GROUND);
  if (!rising && d.fx) FX[d.fx](c, i, x, y, Math.round(d.spr.h * (p.sy || 1)));
}
function drawKitchen() {
  const c = kitX, t = RS.t;
  // upper wall (warm yellow stripes), lower wall (teal tiles), coloured lights, 2 windows, pans, shelves with jars
  rect(c, 0, 0, KW, 46, '#f6c453'); for (let x = 0; x < KW; x += 8) rect(c, x, 0, 4, 46, '#f2b93e');
  for (let y = 46; y < 62; y += 4) for (let x = 0; x < KW; x += 4) rect(c, x, y, 4, 4, ((x + y) / 4) % 2 ? '#3aa89a' : '#2f8f83');
  rect(c, 0, 45, KW, 1, 'n');
  for (let x = 0; x < KW; x++) px(c, x, 9 + Math.round(Math.sin(x / 20 * Math.PI) * 1.5), 'k');
  for (let k = 0, x = 4; x < KW; x += 10, k++) { const on = (Math.floor(t * 3) + k) % 4 !== 0, y = 10 + Math.round(Math.sin(x / 20 * Math.PI) * 1.5);
    rect(c, x, y, 2, 3, on ? ['r', 'Y', 'g', 'c', 'm', 'o'][k % 6] : 'S'); }
  for (const wx of [8, 116]) {
    rect(c, wx, 15, 36, 28, 'N'); rect(c, wx + 2, 17, 32, 24, '#7fd4f5'); rect(c, wx + 2, 29, 32, 6, '#a8e4fa');
    if (wx === 8) { rect(c, wx + 6, 20, 5, 5, 'Y'); rect(c, wx + 7, 19, 3, 7, 'Y'); }
    const cx = wx + 2 + ((Math.floor(t * 2) + wx) % 40) - 8;
    for (const [dx, dy, w] of [[0, 2, 8], [2, 0, 4], [10, 6, 6]]) { const x0 = Math.max(wx + 2, cx + dx), x1 = Math.min(wx + 34, cx + dx + w); if (x1 > x0) rect(c, x0, 19 + dy, x1 - x0, 2, 'w'); }
    rect(c, wx + 2, 35, 32, 6, 'g'); rect(c, wx + 2, 37, 32, 4, 'G'); rect(c, wx + 8, 33, 10, 2, 'g'); rect(c, wx + 20, 34, 12, 1, 'g');
    rect(c, wx + 17, 17, 2, 24, 'N'); rect(c, wx + 2, 28, 32, 2, 'N');
    rect(c, wx - 2, 43, 40, 2, 'n');
    rect(c, wx + 27, 39, 5, 4, 'o'); rect(c, wx + 28, 36, 1, 3, 'G'); rect(c, wx + 30, 35, 1, 4, 'G'); rect(c, wx + 27, 35, 2, 2, 'm'); rect(c, wx + 30, 34, 2, 2, 'Y');
  }
  for (const hx of [54, 104]) { rect(c, hx, 13, 1, 5, 'k'); rect(c, hx - 4, 18, 9, 7, 'o'); rect(c, hx - 3, 19, 7, 5, 'n'); rect(c, hx - 2, 19, 2, 2, 'y'); }
  for (const [x0, cols] of [[4, 'rgbYp'], [122, 'Yrcgm']]) { rect(c, x0, 55, 34, 1, 'N'); for (let k = 0; k < 5; k++) { rect(c, x0 + 2 + k * 7, 50, 5, 5, cols[k]); rect(c, x0 + 3 + k * 7, 49, 3, 1, 'l'); rect(c, x0 + 3 + k * 7, 51, 1, 2, 'w'); } }
  // red counter with cabinets, black stove in the middle, red-and-cream chequered floor
  rect(c, 0, 62, KW, 10, '#e43b44'); rect(c, 0, 62, KW, 1, 'w'); rect(c, 0, 63, KW, 1, 'R');
  for (let x = 6; x < KW; x += 22) if (Math.abs(x + 9 - KW / 2) > 20) { rect(c, x, 65, 18, 6, 'R'); rect(c, x + 1, 66, 16, 4, 'r'); rect(c, x + 8, 67, 2, 1, 'Y'); }
  rect(c, KW / 2 - 16, 62, 32, 10, 'k'); rect(c, KW / 2 - 13, 65, 26, 6, '#111111'); rect(c, KW / 2 - 13, 65, 26, 1, 's');
  for (let k = 0; k < 4; k++) rect(c, KW / 2 - 12 + k * 7, 63, 3, 1, ['r', 'Y', 'g', 'c'][k]);
  if (RS.phase === 'cook') for (let k = 0; k < 4; k++) rect(c, KW / 2 - 9 + k * 5, STAGE_Y + GROUND - 1, 3, 1 + ((RS.f + k) % 2), k % 2 ? 'o' : 'y');
  for (let y = 72; y < KH; y += 6) for (let x = 0; x < KW; x += 6) rect(c, x, y, 6, 6, ((x + y) / 6) % 2 ? '#f2e6cc' : '#d94a4a');
  drawStage(); c.drawImage(stageC, STAGE_X, STAGE_Y);
  // the workers: a little bob, bouncing while cooking, dancing when the dish is out
  const staff = restStaff();
  for (let k = 0; k < CREW_N; k++) {
    const t = staff[k], x = CREW_X[k];
    rect(c, x - 9, CREW_Y, 18, 1, '#111111');
    if (!t) { for (let y = CREW_Y - 16; y < CREW_Y; y += 2) { rect(c, x - 7, y, 1, 1, '#555555'); rect(c, x + 6, y, 1, 1, '#555555'); } rect(c, x - 1, CREW_Y - 11, 2, 4, '#555555'); rect(c, x - 1, CREW_Y - 5, 2, 2, '#555555'); continue; }
    let p = { y: Math.floor(RS.t * 2 + k) % 2 ? -1 : 0 };
    if (RS.phase === 'cook') p = ACTS.bounce((RS.f + k * 2) % 8);
    else if (RS.phase === 'done' || RS.phase === 'show') p = ACTS.dance((Math.floor(RS.t * 6) + k) % 8);
    drawSpr(c, t.spr, x + (p.x || 0), CREW_Y + (p.y || 0), p);
  }
}

// ---------- the screen ----------
function restInfo() {
  const staff = restStaff();
  crewEl.textContent = staff.length ? 'Workers: ' + staff.map(t => t.name).join(', ') : 'No workers yet!';
  if (staff.length < CREW_N) {
    const have = THINGS.filter(t => SAVE.found[t.name] > 0).length;
    chancesEl.innerHTML = ''; cookBtn.classList.add('off');
    restMsg.textContent = have < CREW_N ? 'Open more presents first! You need 5 different things to work here.'
      : 'Choose ' + (CREW_N - staff.length) + ' more worker' + (CREW_N - staff.length === 1 ? '' : 's') + ' to start cooking.';
    return;
  }
  cookBtn.classList.remove('off');
  const ch = restChances(staff);
  chancesEl.innerHTML = 'Dish chances: ' + RAR_ORDER.map((r, i) => ch[i] > 0 ? '<span style="color:' + RARITY[r].css + '">' + RARITY[r].label + ' ' +
    (ch[i] < 0.01 ? '<1' : Math.round(ch[i] * 100)) + '%</span>' : '').filter(Boolean).join(' ');
  if (RS.phase === 'idle') restMsg.textContent = 'Press COOK! (or Space)';
  else if (RS.phase === 'done') restMsg.textContent = 'Click the dish to clear it, or press COOK! again.';
}
// a scene picture (kitchen, beach) as big as the screen allows, at a whole-number zoom (crisp); wrap = its box
// that holds the buttons and text on top of it
function sizeScene(canvas, wrap, w, h) {
  const W = window.innerWidth || 1280, H = window.innerHeight || 720;
  const k = Math.max(1, Math.floor(Math.min(W / w, H / h)));
  wrap.style.width = w * k + 'px'; wrap.style.height = h * k + 'px'; wrap.style.fontSize = Math.max(11, k * 2.4) + 'px';
}
function sizeKitchen() { sizeScene(kit, kitWrap, KW, KH); }
function restEnter() {
  if (state === 'playing') return;   // let the present finish first
  audioOn(); col.classList.remove('show'); restEl.classList.add('show'); sizeKitchen(); restInfo(); drawKitchen(); sfx('click');
  placeIntro('restaurant', 'YOUR RESTAURANT', ['Pick 5 of your things as WORKERS (CHOOSE WORKERS).', 'Press COOK! and they make a real weird dish. Rarer workers cook rarer dishes.', 'Dishes give coins and go in your RECIPE BOOK.']);
}
function restLeave() {
  if (RS.phase === 'cook' || RS.phase === 'show') return;
  restEl.classList.remove('show'); staffPick.classList.remove('show'); book.classList.remove('show');
  dBanner.classList.remove('show'); RS.phase = 'idle'; sfx('click');
}
function staffOpen() {
  if (RS.phase === 'cook' || RS.phase === 'show') return;
  book.classList.remove('show'); staffGrid.innerHTML = '';
  const staff = restStaff(), mine = THINGS.concat(EVOS, EXTRA_THINGS).filter(t => SAVE.found[t.name] > 0)
    .sort((a, b) => rarRank(b.rarity) - rarRank(a.rarity) || a.name.localeCompare(b.name));
  staffN.textContent = staff.length + '/' + CREW_N;
  if (!mine.length) staffGrid.textContent = 'You have not found anything yet. Open some presents!';
  for (const t of mine) {
    const card = restCard(t, true, staff.includes(t) ? 'card got picked' : 'card got');
    card.addEventListener('click', e => {
      e.stopPropagation();
      if (restStaff().includes(t)) restFire(t.name);
      else { const r = restHire(t.name); if (r.error) { staffN.textContent = r.error; sfx('click'); return; } }
      sfx('click'); staffOpen();
    });
    staffGrid.appendChild(card);
  }
  staffPick.classList.add('show');
}
function staffClose() { staffPick.classList.remove('show'); restInfo(); }
// a card with a picture, rarity and name (for the worker list and the recipe book)
function restCard(t, got, cls) {
  const card = document.createElement('div'), c = document.createElement('canvas');
  card.className = cls; card.style.borderColor = got ? RARITY[t.rarity].css : '#333';
  const n = Math.max(20, t.spr.w + 2, t.spr.h + 2);   // evolved forms are bigger than 20 x 20
  c.width = n; c.height = n; drawSpr(c.getContext('2d'), t.spr, n / 2, n - 2, got ? {} : { tint: '#2a2a2a' });
  const r = document.createElement('div'); showRarity(r, t.rarity);
  const nm = document.createElement('div'); nm.className = 'n';
  nm.textContent = !got ? '???' : SAVE.dishes[t.name] && DISHES.includes(t) ? t.name + ' x' + SAVE.dishes[t.name] : t.name;
  card.appendChild(c); card.appendChild(r); card.appendChild(nm); return card;
}
function bookOpen() {
  if (RS.phase === 'cook' || RS.phase === 'show') return;
  staffPick.classList.remove('show'); bookGrid.innerHTML = '';
  bookN.textContent = DISHES.filter(d => SAVE.dishes[d.name]).length + '/' + DISHES.length;
  for (const d of DISHES) {
    const got = SAVE.dishes[d.name] > 0, card = restCard(d, got, got ? 'card got' : 'card');
    if (got) { card.title = 'Click to watch it again'; card.addEventListener('click', e => { e.stopPropagation(); restWatch(d); }); }
    bookGrid.appendChild(card);
  }
  book.classList.add('show');
}
function restKey(e) {
  if (e.key === 'Escape' || e.key === 'r' || e.key === 'R') {
    if (staffPick.classList.contains('show')) staffClose(); else if (book.classList.contains('show')) book.classList.remove('show'); else restLeave();
  } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!staffPick.classList.contains('show') && !book.classList.contains('show')) restCook(); }
  else if (e.key === 'f' || e.key === 'F') toggleFull();
  else if (e.key === 'm' || e.key === 'M') { audioOn(); setMuted(!muted); showMute(); }
}

restBtn.addEventListener('click', e => { e.stopPropagation(); restEnter(); });
cookBtn.addEventListener('click', e => { e.stopPropagation(); const r = restCook(); if (r.error) restMsg.textContent = r.error; });
staffBtn.addEventListener('click', e => { e.stopPropagation(); staffOpen(); });
staffDone.addEventListener('click', e => { e.stopPropagation(); staffClose(); });
bookBtn.addEventListener('click', e => { e.stopPropagation(); bookOpen(); });
bookClose.addEventListener('click', e => { e.stopPropagation(); book.classList.remove('show'); });
restClose.addEventListener('click', e => { e.stopPropagation(); restLeave(); });
window.addEventListener('resize', () => { if (restOpen()) sizeKitchen(); });
kitWrap.addEventListener('click', e => { e.stopPropagation(); if (restDismiss()) sfx('click'); });

Object.assign(window.GAME, { restEnter, restLeave, restHire, restFire, restStaff, restChances, pickDish, restCook, restWatch,
  staffOpen, bookOpen, restOpen, restDismiss, get rest() { return RS; } });
