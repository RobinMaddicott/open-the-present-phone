// Trading with friends using TRADE CODES (no server, no accounts: the user's choice).
// GIVE: pick things (and coins) -> they LEAVE your save right away -> you get a code to send to ONE friend.
// GET: paste a friend's code -> you get what is inside. Each code works once per game (SAVE.used), and not in the game
// that made it (SAVE.made). A code looks like  gift-<nonce>-<coins>-<id_count.id_count...>-<check>
// where id = tradeId(thing name) (5 letters/digits) and check catches typos and fiddling. EVERYTHING can be traded
// (user, 2026-12-17); things that are made while playing are sent as a recipe so the friend's game can make them too
// (tradeEnc / tradeParse / tradeBuild): x<drawing> = a ??? thing (customEncode), j0 = Fused Junk,
// f<stage><3 parts> = a fused thing (each part: its length in 3 characters, then the part), m<n><mutation numbers,
// 2 characters each><base> = a mutant (mutate.js). Parts and bases can be any of these again.

if (!Array.isArray(SAVE.used)) SAVE.used = [];
if (!Array.isArray(SAVE.made)) SAVE.made = [];

function tradeHash(str) {   // FNV-1a, 32 bit
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function tradeId(name) { return tradeHash(name).toString(36).padStart(7, '0').slice(-5); }
const TRADE_BY_ID = {}; for (const t of THINGS.concat(EVOS)) TRADE_BY_ID[tradeId(t.name)] = t;   // evolved forms can be traded too

// one thing -> its code piece (only 0-9 a-z), or null
function tradeEnc(t) {
  if (!t) return null;
  if (TRADE_BY_ID[tradeId(t.name)] === t) return tradeId(t.name);
  if (t.rarity === 'custom') return customEncode(t);
  if (t.rarity === 'junk') return 'j0';
  if (t.rarity === 'mutant') {
    const b = tradeEnc(anyThing(t.mutBase)), ids = t.muts.map(n => MUTATIONS.findIndex(m => m.name === n));
    return b && ids.every(i => i >= 0) ? 'm' + ids.length + ids.map(i => i.toString(36).padStart(2, '0')).join('') + b : null;
  }
  if (t.rarity === 'fused') {
    const base = t.stage ? anyThing(t.base) : t, ps = base && base.parts ? base.parts.map(p => tradeEnc(anyThing(p))) : [];
    return ps.length === 3 && ps.every(p => p && p.length < 46656) ? 'f' + (t.stage || 0) + ps.map(p => p.length.toString(36).padStart(3, '0') + p).join('') : null;
  }
  return null;
}
// a code piece -> what it is (nothing is made yet), or null
function tradeParse(s) {
  if (!s) return null;
  if (s.length === 5) return TRADE_BY_ID[s] ? { thing: TRADE_BY_ID[s] } : null;
  if (s === 'j0') return { thing: JUNK };
  if (s[0] === 'x') { const d = customDecode(s); return d ? { custom: d } : null; }
  if (s[0] === 'm') {
    const k = parseInt(s[1], 10); if (!(k >= 1 && k <= MUT_MAX)) return null;
    const muts = []; for (let i = 0; i < k; i++) { const m = MUTATIONS[parseInt(s.substr(2 + i * 2, 2), 36)]; if (!m) return null; muts.push(m.name); }
    const base = tradeParse(s.slice(2 + k * 2)); return base && mutOk(muts) ? { muts, base } : null;
  }
  if (s[0] === 'f') {
    const stage = parseInt(s[1], 10), parts = []; let p = 2;
    if (!(stage >= 0 && stage <= 2)) return null;
    for (let i = 0; i < 3; i++) { const len = parseInt(s.substr(p, 3), 36); if (!(len > 0)) return null; const part = tradeParse(s.substr(p + 3, len)); if (!part) return null; parts.push(part); p += 3 + len; }
    return p === s.length ? { stage, parts } : null;
  }
  return null;
}
// make (or find) the thing for a parsed code piece
function tradeBuild(node) {
  if (node.thing) return node.thing;
  if (node.custom) return customReceive(node.custom);
  if (node.muts) { const b = tradeBuild(node.base); return b ? mutRegister(b.mutBase || b.name, (b.muts || []).concat(node.muts).slice(0, MUT_MAX)) : null; }
  const ps = node.parts.map(tradeBuild); if (ps.some(t => !t)) return null;
  const f = fuseFind(ps.map(t => t.name)); if (!f) return null;
  return anyThing([f.name, 'Mega ' + f.name, 'Ultra ' + f.name][node.stage]);
}

// give = { thingName: count }, coins = number. Takes them out of your save and returns the code (or an error text).
function tradeMake(give, coins) {
  coins = Math.max(0, Math.floor(Number(coins) || 0));
  const parts = [];
  for (const name in give) {
    const n = Math.floor(give[name]);
    if (n <= 0) continue;
    const x = tradeEnc(anyThing(name));
    if (!x) return { error: name + ' cannot be traded.' };
    if ((SAVE.found[name] || 0) < n) return { error: 'You do not have ' + n + ' x ' + name + '.' };
    parts.push(x + (n > 1 ? '_' + n : ''));
  }
  if (coins > SAVE.coins) return { error: 'You only have ' + SAVE.coins + ' coins.' };
  if (!parts.length && !coins) return { error: 'Pick something to give first!' };
  for (const name in give) { const n = Math.floor(give[name]); if (n > 0) SAVE.found[name] -= n; }
  SAVE.coins -= coins; shown -= coins;
  const nonce = Math.floor(Math.random() * 2176782336).toString(36);
  const body = 'gift-' + nonce + '-' + coins + '-' + parts.join('.');
  SAVE.made.push(nonce); save();
  return { code: body + '-' + tradeHash(body).toString(36).slice(-4) };
}

// reads a code (without using it): { nonce, coins, items: [{ thing, n }] } or { error }
function tradeRead(code) {
  const c = String(code || '').toLowerCase().replace(/\s+/g, '');
  const m = c.match(/^(gift-([0-9a-z]+)-(\d+)-([0-9a-z_.]*))-([0-9a-z]+)$/);
  if (!m) return { error: 'That is not a trade code.' };
  if (tradeHash(m[1]).toString(36).slice(-4) !== m[5]) return { error: 'That code has a typo in it. Copy it again!' };
  const items = [];
  for (const p of m[4] ? m[4].split('.') : []) {
    const [id, cnt] = p.split('_'), n = cnt ? parseInt(cnt, 10) : 1;
    const node = tradeParse(id);
    if (!node || !(n > 0)) return { error: 'That code has something this game does not know. Update your game?' };
    items.push({ node, n });
  }
  return { nonce: m[2], coins: parseInt(m[3], 10), items };
}

// uses a friend's code: adds the things and coins. Returns { text } or { error }
function tradeUse(code) {
  const r = tradeRead(code);
  if (r.error) return r;
  if (SAVE.made.includes(r.nonce)) return { error: 'That is your own code! Send it to a friend.' };
  if (SAVE.used.includes(r.nonce)) return { error: 'You already used that code.' };
  const got = [];
  for (const it of r.items) { const n = it.n, thing = tradeBuild(it.node); if (!thing) continue; SAVE.found[thing.name] = (SAVE.found[thing.name] || 0) + n; got.push((n > 1 ? n + ' x ' : '') + thing.name); }
  if (r.coins) { SAVE.coins += r.coins; shown += r.coins; got.push(r.coins + ' coins'); }
  SAVE.used.push(r.nonce); save(); showCount(); showCoins();
  if (r.coins) sfx('coins'); else sfx('legendary');
  return { text: 'You got: ' + (got.join(', ') || 'nothing (it was empty)') };
}

// ---------- the trade screen ----------
const tradeBtn = document.getElementById('tradeBtn'), tradeEl = document.getElementById('trade');
const giveList = document.getElementById('giveList'), giveCoins = document.getElementById('giveCoins');
const codeOut = document.getElementById('codeOut'), codeIn = document.getElementById('codeIn');
const giveMsg = document.getElementById('giveMsg'), getMsg = document.getElementById('getMsg');
let tradePick = {};

function tradeOpen() {
  if (state === 'playing') return;
  col.classList.remove('show'); tradePick = {};
  giveMsg.textContent = ''; getMsg.textContent = ''; codeOut.value = ''; codeIn.value = ''; giveCoins.value = '';
  tradeList(); tradeEl.classList.add('show');
  placeIntro('trade', 'TRADING', ['GIVE: pick things and coins, press MAKE TRADE CODE and send the code to a friend. They leave your collection!', 'GET: paste a code from a friend and press GET IT!', 'Every code works only once.']);
}
function tradeClose() { tradeEl.classList.remove('show'); }
function tradeList() {
  giveList.innerHTML = '';
  const mine = THINGS.concat(EVOS, EXTRA_THINGS).filter(t => SAVE.found[t.name] > 0);
  if (!mine.length) { giveList.textContent = 'Open some presents first!'; return; }
  for (const t of mine) {
    const row = document.createElement('div'), c = document.createElement('canvas'), nm = document.createElement('span');
    const minus = document.createElement('button'), num = document.createElement('span'), plus = document.createElement('button');
    row.className = 'grow'; const sz = Math.max(20, t.spr.w + 2, t.spr.h + 2); c.width = sz; c.height = sz; drawSpr(c.getContext('2d'), t.spr, sz / 2, sz - 2, {});
    nm.className = 'gname'; nm.textContent = t.name + ' (you have ' + SAVE.found[t.name] + ')'; nm.style.color = RARITY[t.rarity].css;
    minus.textContent = '-'; plus.textContent = '+'; num.className = 'gnum';
    const showN = () => { num.textContent = tradePick[t.name] || 0; row.classList.toggle('picked', !!tradePick[t.name]); };
    minus.onclick = () => { tradePick[t.name] = Math.max(0, (tradePick[t.name] || 0) - 1); showN(); };
    plus.onclick = () => { tradePick[t.name] = Math.min(SAVE.found[t.name], (tradePick[t.name] || 0) + 1); showN(); };
    showN();
    for (const x of [c, nm, minus, num, plus]) row.appendChild(x);
    giveList.appendChild(row);
  }
}

if (tradeEl) {
  tradeBtn.addEventListener('click', e => { e.stopPropagation(); if (tradeEl.classList.contains('show')) tradeClose(); else tradeOpen(); });
  tradeEl.addEventListener('click', e => e.stopPropagation());
  document.getElementById('tradeClose').addEventListener('click', tradeClose);
  document.getElementById('makeCode').addEventListener('click', () => {
    const r = tradeMake(tradePick, giveCoins.value);
    if (r.error) { giveMsg.textContent = r.error; return; }
    codeOut.value = r.code; tradePick = {}; giveCoins.value = ''; tradeList(); showCount(); showCoins(); sfx('pop');
    giveMsg.textContent = 'Done! Those are gone from your collection. Send this code to ONE friend.';
  });
  document.getElementById('copyCode').addEventListener('click', () => {
    if (!codeOut.value) return;
    codeOut.select();
    try { if (navigator.clipboard) navigator.clipboard.writeText(codeOut.value); else document.execCommand('copy'); giveMsg.textContent = 'Copied! Paste it into a message to your friend.'; }
    catch (e) { giveMsg.textContent = 'Select the code and press Ctrl+C to copy it.'; }
  });
  document.getElementById('useCode').addEventListener('click', () => {
    const r = tradeUse(codeIn.value);
    getMsg.textContent = r.error || r.text; getMsg.style.color = r.error ? '#ff5050' : '#63c74d';
    if (!r.error) { codeIn.value = ''; tradeList(); }
  });
}
Object.assign(window.GAME, { tradeMake, tradeRead, tradeUse, tradeId, tradeOpen, tradeEnc });
