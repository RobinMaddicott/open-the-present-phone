// The Pineapple factory (P key or the PINEAPPLE button; the user's idea). Pineapple is the game's own made-up tech
// company. Hire 5 of your things as workers (not the ones in the restaurant). Every minute they make a gadget
// (GADGETS in gadgets.js), even while the game is closed (real time, like the resort); rarer workers make rarer gadgets.
// NO storage (user): they make ONE gadget, it waits on the counter until a customer (a pixel person) buys it with
// SELL!, then they make the next one. Credits buy UPGRADES: faster machines, better quality, better prices.
// SAVE.factory = { staff, since (when the gadget being made was started, null = stopped), stock ([] or [the finished
// gadget's name]), credits, up: { speed, quality, price } (levels 0..4) }.

const FW = 160, FH = 90, FCREW_N = 5, FCREW_X = [12, 29, 46, 63, 80], FCREW_Y = 63, COUNTER_X = 148, SHOP_X = 118, CUST_Y = 75;
const SPEED_T = [60, 50, 40, 30, 20], PRICE_X = [1, 1.25, 1.5, 2, 3];
const GPRICE = { common: 5, uncommon: 10, rare: 25, epic: 60, legendary: 150, mythic: 500, super: 2000 };
const UPS = [
  { key: 'speed', name: 'FASTER MACHINES', cost: [100, 300, 800, 2000], what: l => 'a gadget every ' + SPEED_T[l] + ' seconds' },
  { key: 'quality', name: 'BETTER QUALITY', cost: [150, 500, 1200, 3000], what: l => l ? 'quality level ' + l + ': rarer gadgets' : 'normal quality' },
  { key: 'price', name: 'BETTER PRICES', cost: [120, 400, 1000, 2500], what: l => 'customers pay x' + PRICE_X[l] },
];
const GADGET_BY = {}; for (const g of GADGETS) GADGET_BY[g.name] = g;
{ const o = SAVE.factory && typeof SAVE.factory === 'object' ? SAVE.factory : {};
  SAVE.factory = { staff: Array.isArray(o.staff) ? o.staff : [], since: typeof o.since === 'number' ? o.since : null,
    stock: Array.isArray(o.stock) ? o.stock.filter(n => GADGET_BY[n]).slice(0, 1) : [], credits: o.credits >= 0 ? Math.floor(o.credits) : 0,
    up: Object.assign({ speed: 0, quality: 0, price: 0 }, o.up || {}) };
  delete SAVE.factory.up.room; }

const factEl = document.getElementById('factory'), factBtn = document.getElementById('factBtn');
const fab = document.getElementById('fab'), fabX = fab.getContext('2d'), fabWrap = document.getElementById('fabWrap');
const fcrew = document.getElementById('fcrew'), fstock = document.getElementById('fstock'), fmsg = document.getElementById('fmsg'), credN = document.getElementById('credN');
const pBanner = document.getElementById('pBanner'), pRar = document.getElementById('pRar'), pWhat = document.getElementById('pWhat'), pGain = document.getElementById('pGain');
const fstaffPick = document.getElementById('fstaffPick'), fstaffGrid = document.getElementById('fstaffGrid'), fstaffN = document.getElementById('fstaffN');
const fup = document.getElementById('fup'), fupList = document.getElementById('fupList'), fupN = document.getElementById('fupN');
const sellBtn = document.getElementById('sellBtn');
// customers: pixel people with different hair, skin, clothes; some are fans in Pineapple T-shirts holding a phone.
// Letters in the template: H hair, F skin, S shirt, P trousers, O shoes, L logo leaf, Y logo, Q phone
function personSpr(k) {
  const pick = (list, n) => list[Math.floor(hr(k, n) * list.length) % list.length];
  const skin = pick(['t', 'n', 'N', 't', 'n'], 1), hair = pick(['k', 'N', 'n', 'Y', 'o', 's', 'k'], 2), shirt = pick(['r', 'b', 'g', 'p', 'o', 'c', 'w', 'm', 'k'], 3);
  const pants = pick(['B', 'k', 'S', 'n', 'b'], 4), shoes = pick(['k', 'w', 'r', 'N'], 5), style = k % 5, fan = k % 3 === 0;
  const head = [
    ['...HHHH...', '..HHHHHH..', '..HFFFFH..', '..FKFFKF..', '..FFFFFF..', '...FMMF...'],   // short hair
    ['...HHHH...', '..HHHHHH..', '.HHFFFFHH.', '.HFKFFKFH.', '.HFFFFFFH.', '.HHFMMFHH.'],   // long hair
    ['..CCCC....', '.CCCCCCCC.', '..HFFFFH..', '..FKFFKF..', '..FFFFFF..', '...FMMF...'],   // cap
    ['.HHHHHHHH.', 'HHHHHHHHHH', 'HHFFFFFFHH', '.HFKFFKFH.', '..FFFFFF..', '...FMMF...'],   // big curly hair
    ['....HH....', '...HHHH...', '..HFFFFH..', '..FKFFKF..', '..FFFFFF..', '...FMMF...'],   // bun
  ][style];
  const body = ['....FF....', '.SSSSSSSS.', 'SSSSLSSSSS', 'SS.SYSS.SS', 'SS.SSSS.SS', (fan ? 'FF.SSSS.FQ' : 'FF.SSSS.FF'), '...SSSS...',
    '..PPPPPP..', '..PP..PP..', '..PP..PP..', '..PP..PP..', '.OOO..OOO.'];
  const col = { H: hair, F: skin, K: 'k', M: 'R', C: pick(['r', 'b', 'Y', 'g'], 7), S: shirt, P: pants, O: shoes,
    L: fan ? 'g' : shirt, Y: fan ? 'Y' : shirt, Q: 'c' };
  if (fan && (shirt === 'Y' || shirt === 'w')) col.S = 'k';
  return spr(head.concat(body).map(r => r.replace(/[A-Z]/g, ch => col[ch] || ch)));
}
const CUSTOMERS = Array.from({ length: 20 }, (_, k) => personSpr(k));
const FC = { t: 0, tick: 0, cust: null, phase: 'idle', f: 0, clock: 0, sold: null };

function fa() { return SAVE.factory; }
function factOpen() { return factEl.classList.contains('show'); }
function factStaff() {
  const out = [];
  for (const n of fa().staff) { const t = anyThing(n); if (t && SAVE.found[n] > 0 && !out.includes(t) && out.length < FCREW_N) out.push(t); }
  return out;
}
function factHire(name) {
  const t = anyThing(name), staff = factStaff();
  if (!t || !(SAVE.found[name] > 0)) return { error: 'You have not found ' + name + ' yet.' };
  if (staff.includes(t)) return { error: name + ' already works here.' };
  if (restStaff().includes(t)) return { error: name + ' works in the restaurant!' };
  if (staff.length >= FCREW_N) return { error: 'The factory is full! Send someone home first.' };
  fa().staff = staff.map(s => s.name).concat(name); factTick(); save(); return { ok: true };
}
function factFire(name) { fa().staff = factStaff().map(s => s.name).filter(n => n !== name); factTick(); save(); }
function factTime() { return SPEED_T[fa().up.speed]; }
function factRoom() { return 1; }   // one gadget at a time: no storage
function factPrice(g) { return Math.round(GPRICE[g.rarity] * PRICE_X[fa().up.price]); }

// chance of each rarity (RAR_LADDER) for these workers: like the restaurant, then each quality level moves 15% up a step
function factChances(staff, q = fa().up.quality) {
  let ch = restChances(staff);
  for (let k = 0; k < q; k++) ch = ch.map((v, i) => v * 0.85 + (i > 0 ? ch[i - 1] * 0.15 : 0) + (i === ch.length - 1 ? v * 0.15 : 0));
  return ch;
}
function factPick(staff, q, rnd = Math.random) {
  const ch = factChances(staff, q); let roll = rnd(), rar = RAR_LADDER[0];
  for (let i = 0; i < ch.length; i++) { roll -= ch[i]; if (roll < 0) { rar = RAR_LADDER[i]; break; } }
  const pool = GADGETS.filter(g => g.rarity === rar);
  return pool[Math.floor(rnd() * pool.length) % pool.length] || GADGETS[0];
}
// make the gadgets that are due (also the ones made while the game was closed)
function factTick() {
  const F = fa(), staff = factStaff(), now = resortNow(), T = factTime() * 1000;
  if (staff.length < FCREW_N || F.stock.length >= factRoom()) { if (F.since !== null) { F.since = null; save(); } return; }
  if (F.since === null) { F.since = now; save(); return; }
  let made = 0;
  while (F.stock.length < factRoom() && now - F.since >= T) { F.since += T; F.stock.push(factPick(staff).name); made++; }
  if (F.stock.length >= factRoom()) F.since = null;
  if (made) { save(); if (factOpen()) sfx('ding'); }
}
function factLeft() { const F = fa(); return F.since === null ? null : Math.max(0, factTime() - (resortNow() - F.since) / 1000); }

// ---------- customers and selling ----------
function factNewCustomer() {
  const F = fa(); if (!F.stock.length) return;
  FC.cust = { spr: CUSTOMERS[Math.floor(Math.random() * CUSTOMERS.length)], want: F.stock[0], x: FW + 8, state: 'in' };
}
function factSell() {
  const F = fa(), c = FC.cust;
  if (FC.phase === 'show') return { error: 'Wait a moment!' };
  if (!c || c.state !== 'wait') return { error: F.stock.length ? 'Wait for a customer to come to the counter.' : 'Nothing to sell yet. Wait for your workers to make a gadget!' };
  const i = F.stock.indexOf(c.want); if (i < 0) { c.state = 'out'; return { error: 'That one is gone. Next customer!' }; }
  const g = GADGET_BY[c.want], gain = factPrice(g);
  F.stock.splice(i, 1); F.credits += gain; factTick(); save();
  Object.assign(FC, { phase: 'show', f: 0, clock: 0, sold: g }); pBanner.classList.remove('show');
  audioOn(); sfx('pop'); if (g.rarity !== 'common') sfx(g.rarity); factInfo();
  return { gadget: g, credits: gain };
}
function factSoldDone() {
  const g = FC.sold; FC.phase = 'done'; showRarity(pRar, g.rarity); pWhat.textContent = g.name;
  pGain.textContent = '+' + factPrice(g) + ' credits'; pBanner.classList.add('show'); sfx('coins');
  if (FC.cust) FC.cust.state = 'out'; factInfo();
}
function factDismiss() { if (FC.phase !== 'done') return false; FC.phase = 'idle'; pBanner.classList.remove('show'); factInfo(); return true; }   // click: the sold gadget goes away
function factUpgrade(key) {
  const F = fa(), u = UPS.find(x => x.key === key), lvl = F.up[key];
  if (!u) return { error: 'No such upgrade.' };
  if (lvl >= 4) return { error: u.name + ' is already at the top level!' };
  if (F.credits < u.cost[lvl]) return { error: 'You need ' + u.cost[lvl] + ' credits for that.' };
  factTick(); F.credits -= u.cost[lvl]; F.up[key] = lvl + 1; factTick(); save(); sfx('fanfare');
  return { ok: true, level: lvl + 1 };
}

function factoryUpdate(dt) {
  FC.t += dt; FC.tick += dt;
  if (FC.tick >= 1) { FC.tick = 0; factTick(); factButton(); if (factOpen() && !fup.classList.contains('show') && !fstaffPick.classList.contains('show')) factInfo(); }
  if (!factOpen()) return;
  const c = FC.cust;
  if (!c && FC.phase !== 'show') factNewCustomer();
  if (c) {
    if (c.state === 'in') { c.x -= dt * 30; if (c.x <= COUNTER_X) { c.x = COUNTER_X; c.state = 'wait'; sfx('click'); factInfo(); } }
    else if (c.state === 'out') { c.x += dt * 40; if (c.x > FW + 8) FC.cust = null; }
  }
  if (FC.phase === 'show') {
    FC.clock += dt;
    for (;;) {
      const dur = FC.f === FRAMES - 1 ? 0.35 : 1 / 8; if (FC.clock < dur) break;
      FC.clock -= dur; FC.f++;
      if (FC.f === RISE.length) sfx(FC.sold.snd);
      if (FC.f >= FRAMES) { FC.f = FRAMES - 1; factSoldDone(); break; }
    }
  }
  drawFactory();
}
function factButton() { const n = fa().stock.length; factBtn.textContent = n ? 'PINEAPPLE (ready!)' : 'PINEAPPLE'; factBtn.classList.toggle('ready', n > 0); }

// ---------- drawing ----------
function drawPineLogo(c, x, y) {   // the big Pineapple logo on the wall (top at y)
  for (const [dx, h] of [[-4, 5], [-2, 7], [0, 8], [2, 7], [4, 5]]) rect(c, x + dx, y + 8 - h, 2, h, dx === 0 ? 'G' : 'g');
  rect(c, x - 6, y + 8, 14, 14, 'y'); rect(c, x - 7, y + 10, 16, 10, 'y'); rect(c, x - 5, y + 9, 12, 12, 'Y');
  for (let k = 0; k < 4; k++) for (let j = 0; j < 3; j++) px(c, x - 4 + j * 4 + (k % 2) * 2, y + 10 + k * 3, 'o');
  // a bite out of the right side, like a certain famous fruit logo
  for (const [dy, w] of [[11, 2], [12, 3], [13, 4], [14, 4], [15, 4], [16, 3], [17, 2]]) rect(c, x + 10 - w, y + dy, w, 1, '#eef1f6');
}
function drawFactory() {
  const c = fabX, t = FC.t, F = fa(), staff = factStaff(), left = factLeft();
  // clean white store: walls, a glass front with the sky, the logo, a light floor
  rect(c, 0, 0, FW, 58, '#eef1f6'); for (let x = 0; x < FW; x += 16) rect(c, x, 0, 1, 58, '#dde3ec');
  rect(c, 0, 0, FW, 3, '#c0cbdc'); rect(c, 0, 56, FW, 2, '#c0cbdc');
  rect(c, 100, 6, 56, 20, 'S'); rect(c, 101, 7, 54, 18, '#7fd4f5'); rect(c, 101, 19, 54, 6, '#a8e4fa'); rect(c, 127, 7, 1, 18, 'S');
  const cx = 101 + ((Math.floor(t * 3)) % 60) - 6; if (cx > 100 && cx < 148) { rect(c, cx, 10, 8, 2, 'w'); rect(c, cx + 2, 9, 4, 1, 'w'); }
  drawPineLogo(c, 48, 6);
  rect(c, 0, 58, FW, FH - 58, '#d0d6e0'); for (let x = 0; x < FW; x += 12) rect(c, x, 58, 1, FH - 58, '#c0c8d4'); rect(c, 0, 74, FW, 1, '#c0c8d4');
  // the assembly line: workers behind a belt with rollers, the gadget being made moves along it
  for (let k = 0; k < FCREW_N; k++) {
    const th = staff[k], x = FCREW_X[k];
    if (!th) { for (let y = FCREW_Y - 16; y < FCREW_Y; y += 2) { px(c, x - 6, y, '#9aa4b8'); px(c, x + 6, y, '#9aa4b8'); } rect(c, x - 1, FCREW_Y - 11, 2, 4, '#9aa4b8'); rect(c, x - 1, FCREW_Y - 5, 2, 2, '#9aa4b8'); continue; }
    const p = left !== null ? ACTS.bounce((Math.floor(t * 8) + k * 2) % 8) : { y: Math.floor(t * 2 + k) % 2 ? -1 : 0 };
    drawSpr(c, th.spr, x + (p.x || 0), FCREW_Y + (p.y || 0), p);
  }
  rect(c, 2, 64, 92, 6, 'S'); rect(c, 2, 64, 92, 1, 'k');
  for (let x = 4; x < 94; x += 6) rect(c, x + (left !== null ? Math.floor(t * 12) % 6 : 0) % 6, 66, 2, 2, 's');
  rect(c, 4, 70, 2, 10, 's'); rect(c, 88, 70, 2, 10, 's');
  if (left !== null) {
    const p = 1 - left / factTime(), bx = 4 + Math.round(p * 82);
    rect(c, bx, 59, 6, 5, 'w'); rect(c, bx, 59, 6, 1, 'l'); px(c, bx + 2, 61, 'g'); px(c, bx + 2, 62, 'Y');
    rect(c, 8, 74, 78, 2, 'k'); rect(c, 8, 74, Math.round(p * 78), 2, 'g');
  } else { rect(c, 8, 74, 78, 2, 'k'); if (staff.length >= FCREW_N && Math.floor(t * 2) % 2) rect(c, 8, 74, 78, 2, 'r'); }
  // the counter (white with a grey top); the finished gadget waits on it; the customer stands next to it
  rect(c, SHOP_X - 18, 62, 36, 12, 'w'); rect(c, SHOP_X - 18, 62, 36, 2, 's'); rect(c, SHOP_X - 18, 73, 36, 1, 'l'); px(c, SHOP_X, 66, 'g'); rect(c, SHOP_X - 1, 67, 3, 3, 'Y');
  if (F.stock.length && FC.phase !== 'show') { const g = GADGET_BY[F.stock[0]]; drawSpr(c, g.spr, SHOP_X, 62 - (Math.floor(t * 2) % 2)); if (Math.floor(t * 3) % 3 === 0) FX.sparkle(c, Math.floor(t * 8) % 8, SHOP_X, 62, g.spr.h); }
  const cu = FC.cust;
  if (cu) {
    const bob = cu.state === 'wait' ? (Math.floor(t * 3) % 2 ? -1 : 0) : Math.floor(t * 8) % 2 ? -1 : 0;
    drawSpr(c, cu.spr, Math.round(cu.x), CUST_Y + bob, { flip: cu.state !== 'out' });
    if (cu.state === 'wait' && FC.phase !== 'show') {
      const g = GADGET_BY[cu.want], by = CUST_Y - cu.spr.h - 3, bw = Math.max(16, g.spr.w + 4), bh = g.spr.h + 4;
      rect(c, cu.x - bw / 2, by - bh, bw, bh, 'w'); rect(c, cu.x - bw / 2, by - bh, bw, 1, 'l'); rect(c, cu.x - 1, by, 3, 2, 'w');
      drawSpr(c, g.spr, Math.round(cu.x), by - 2);
    }
  }
  // the gadget show when a gadget is sold
  if (FC.phase === 'show' || FC.phase === 'done' && pBanner.classList.contains('show')) {
    const g = FC.sold, f = FC.phase === 'show' ? FC.f : FRAMES - 1, rising = f < RISE.length, i = f - RISE.length;
    drawRays(c, ROOM_RAYS[g.rarity], f + OPEN_N, 10, SHOP_X - BOX_X, 52 - BOX_TOP);
    const p = rising ? { y: RISE[f] } : ACTS[g.act](i), x = SHOP_X + (p.x || 0), y = 62 + (p.y || 0);
    drawSpr(c, g.spr, x, y, p); if (!rising && g.fx) FX[g.fx](c, i, x, y, Math.round(g.spr.h * (p.sy || 1)));
  }
}

// ---------- the screen ----------
function factInfo() {
  const F = fa(), staff = factStaff(), left = factLeft();
  credN.textContent = F.credits; factButton();
  fcrew.textContent = staff.length ? 'Workers: ' + staff.map(t => t.name).join(', ') : 'No workers yet!';
  fstock.textContent = F.stock.length ? 'Ready to sell: ' + F.stock[0] : left !== null ? 'Making a gadget: ready in ' + timeText(left) : '';
  const cu = FC.cust;
  sellBtn.classList.toggle('off', !(cu && cu.state === 'wait' && FC.phase !== 'show'));
  if (staff.length < FCREW_N) fmsg.textContent = 'Hire ' + (FCREW_N - staff.length) + ' more worker' + (FCREW_N - staff.length === 1 ? '' : 's') + ' (WORKERS) to start the machines.';
  else if (cu && cu.state === 'wait' && FC.phase !== 'show') fmsg.textContent = 'A customer wants a ' + cu.want + '! Press SELL! (or Space)';
  else if (FC.phase === 'show') fmsg.textContent = '';
  else if (FC.phase === 'done') fmsg.textContent = 'Sold! Click the picture to clear it.';
  else fmsg.textContent = F.stock.length ? 'A customer is coming...' : 'Your workers are making a gadget. They keep going when the game is closed.';
}
function sizeFab() { sizeScene(fab, fabWrap, FW, FH); }
function factEnter() {
  if (state === 'playing') return;
  audioOn(); col.classList.remove('show'); factTick(); factEl.classList.add('show'); sizeFab(); factInfo(); drawFactory(); sfx('click');
  placeIntro('factory', 'THE PINEAPPLE STORE', ['Welcome to Pineapple. Think Spiky.', 'Hire 5 of your things as WORKERS.', 'Every minute they make one Pineapple gadget (iPines, PinePods, PineTop Airs...), even when the game is closed. Rarer workers make rarer gadgets.',
    'When a gadget is ready, a customer comes to the counter: press SELL! to earn CREDITS. Then they make the next one.', 'Spend credits on UPGRADES: faster machines, better quality and better prices.']);
}
function factLeave() {
  if (FC.phase === 'show') return;
  factEl.classList.remove('show'); fstaffPick.classList.remove('show'); fup.classList.remove('show'); pBanner.classList.remove('show');
  if (FC.phase === 'done') FC.phase = 'idle'; sfx('click');
}
function fstaffOpen() {
  if (FC.phase === 'show') return;
  fup.classList.remove('show'); fstaffGrid.innerHTML = '';
  const staff = factStaff(), cooks = restStaff();
  const mine = THINGS.concat(EVOS, EXTRA_THINGS).filter(t => SAVE.found[t.name] > 0 && !cooks.includes(t))
    .sort((a, b) => rarRank(b.rarity) - rarRank(a.rarity) || a.name.localeCompare(b.name));
  fstaffN.textContent = staff.length + '/' + FCREW_N;
  if (!mine.length) fstaffGrid.textContent = 'You have nobody free to work here. Open some presents!';
  for (const t of mine) {
    const card = restCard(t, true, staff.includes(t) ? 'card got picked' : 'card got');
    card.addEventListener('click', e => {
      e.stopPropagation();
      if (factStaff().includes(t)) factFire(t.name);
      else { const r = factHire(t.name); if (r.error) { fstaffN.textContent = r.error; sfx('click'); return; } }
      sfx('click'); fstaffOpen();
    });
    fstaffGrid.appendChild(card);
  }
  fstaffPick.classList.add('show');
}
function fstaffClose() { fstaffPick.classList.remove('show'); factInfo(); }
function fupOpen() {
  if (FC.phase === 'show') return;
  fstaffPick.classList.remove('show'); fupList.innerHTML = ''; const F = fa();
  fupN.textContent = F.credits + ' credits';
  for (const u of UPS) {
    const lvl = F.up[u.key], row = document.createElement('div'), txt = document.createElement('div'), btn = document.createElement('button');
    row.className = 'uprow'; txt.innerHTML = '<b>' + u.name + '</b> ' + '★'.repeat(lvl) + '☆'.repeat(4 - lvl) + '<br>now: ' + u.what(lvl) + (lvl < 4 ? '<br>next: ' + u.what(lvl + 1) : '');
    btn.className = 'tb'; btn.textContent = lvl >= 4 ? 'MAX' : 'BUY ' + u.cost[lvl];
    if (lvl >= 4 || F.credits < u.cost[lvl]) btn.classList.add('off');
    btn.addEventListener('click', e => { e.stopPropagation(); const r = factUpgrade(u.key); if (r.error) { fupN.textContent = r.error; sfx('click'); return; } fupOpen(); });
    row.appendChild(txt); row.appendChild(btn); fupList.appendChild(row);
  }
  fup.classList.add('show');
}
function fupClose() { fup.classList.remove('show'); factInfo(); }
function factKey(e) {
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (fstaffPick.classList.contains('show')) fstaffClose(); else if (fup.classList.contains('show')) fupClose(); else factLeave();
  } else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!fstaffPick.classList.contains('show') && !fup.classList.contains('show')) { const r = factSell(); if (r.error) fmsg.textContent = r.error; } }
  else if (e.key === 'f' || e.key === 'F') toggleFull();
  else if (e.key === 'm' || e.key === 'M') { audioOn(); setMuted(!muted); showMute(); }
}

factBtn.addEventListener('click', e => { e.stopPropagation(); factEnter(); });
sellBtn.addEventListener('click', e => { e.stopPropagation(); const r = factSell(); if (r.error) fmsg.textContent = r.error; });
document.getElementById('fstaffBtn').addEventListener('click', e => { e.stopPropagation(); fstaffOpen(); });
document.getElementById('fstaffDone').addEventListener('click', e => { e.stopPropagation(); fstaffClose(); });
document.getElementById('fupBtn').addEventListener('click', e => { e.stopPropagation(); fupOpen(); });
document.getElementById('fupClose').addEventListener('click', e => { e.stopPropagation(); fupClose(); });
document.getElementById('factClose').addEventListener('click', e => { e.stopPropagation(); factLeave(); });
fabWrap.addEventListener('click', e => { e.stopPropagation(); if (factDismiss()) sfx('click'); });
window.addEventListener('resize', () => { if (factOpen()) sizeFab(); });
factTick(); factButton();

Object.assign(window.GAME, { factEnter, factLeave, factHire, factFire, factStaff, factTick, factSell, factUpgrade, factChances, factPick, factOpen,
  fstaffOpen, fupOpen, factDismiss, factCustomer() { factNewCustomer(); if (FC.cust) { FC.cust.x = COUNTER_X; FC.cust.state = 'wait'; } }, get factory() { return FC; } });
