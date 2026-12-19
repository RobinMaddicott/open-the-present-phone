// FUSED things (the fuse machine, fuse.js, makes them). The user's idea: a fused thing is a kind of thing of its own
// (rarity 'fused', not a step on RAR_LADDER) and it has a piece of EACH of the 3 things it was made from:
// the top of the first one's picture, the middle of the second and the bottom of the third; its name is a mix of
// the 3 names. The 3 names are sorted first, so the same 3 things always make the same fused thing.
// Fused things evolve too (the resort): <name> -> Mega <name> (glowing outline) -> Ultra <name> (gold outline + crown).
// The bad result of a fuse is Fused Junk (rarity 'junk'). SAVE.fused = { fused name: [3 part names] }.
// They go in EXTRA_THINGS (evolve.js) and ANY_THING/EVO_NEXT, so the resort, restaurant and collection know them.
// They are NOT in THINGS (presents never give them). They can be traded (trade.js sends the 3 parts).

if (typeof SAVE.fused !== 'object' || !SAVE.fused) SAVE.fused = {};

const JUNK = { name: 'Fused Junk', rarity: 'junk', act: 'flop', fx: 'stink', snd: 'sad', spr: spr([
  '....s..l.....',
  '..sSSlsS.N...',
  '.SslSsSSsNn..',
  'SsSKwsSlSSsS.',
  'SlSSsSsnSKwSs',
  '.SsSkkSsSSlS.',
  'sSlSSsSSsSSsS',
  '.SSsSlSsSlSS.',
  '..SS.SSs.SS..'])};
EXTRA_THINGS.push(JUNK); ANY_THING[JUNK.name] = JUNK;

// the name: start of the first name + middle of the second + end of the third ("Rubber Duck", "Pizza Slice", "Rocket" -> "Rubbzasket")
function fuseName(parts) {
  const w = parts.map(n => n.replace(/[^A-Za-z]/g, '') || 'X');
  const a = w[0].slice(0, Math.max(2, Math.ceil(w[0].length / 3)));
  const b = w[1].slice(Math.floor(w[1].length / 3), Math.max(Math.floor(w[1].length / 3) + 1, Math.ceil(w[1].length * 2 / 3)));
  const c = w[2].slice(-Math.max(2, Math.ceil(w[2].length / 3)));
  const s = (a + b + c).toLowerCase();
  return s[0].toUpperCase() + s.slice(1);
}
// the picture: top 40% of the first, middle 40% of the second, bottom 40% of the third, centred, at most 24 high
function fuseSprite(sprs) {
  const cut = (s, from, to) => s.px.slice(Math.floor(s.h * from), Math.max(Math.floor(s.h * from) + 1, Math.ceil(s.h * to)));
  let rows = [cut(sprs[0], 0, 0.4), cut(sprs[1], 0.3, 0.7), cut(sprs[2], 0.6, 1)];
  while (rows[0].length + rows[1].length + rows[2].length > 24) { const k = rows[1].length > 1 ? 1 : rows[0].length > rows[2].length ? 0 : 2; rows[k] = rows[k].slice(k === 0 ? 0 : 1, k === 0 ? -1 : undefined); }
  const w = Math.max(...sprs.map(s => s.w));
  return spr([].concat(...rows).map(r => { const pad = Math.floor((w - r.length) / 2); return '.'.repeat(pad) + r + '.'.repeat(w - r.length - pad); }));
}
// a 1-pixel outline of colour col around a sprite (the evolved fused forms glow)
function fuseOutline(s, col) {
  const rows = ['.'.repeat(s.w + 2)].concat(s.px.map(r => '.' + r + '.'), ['.'.repeat(s.w + 2)]);
  const solid = (x, y) => y >= 0 && y < rows.length && x >= 0 && x < rows[y].length && rows[y][x] !== '.';
  return spr(rows.map((r, y) => r.split('').map((ch, x) => ch !== '.' ? ch :
    solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1) ? col : '.').join('')));
}
function fuseCrown(s) {
  const pad = '.'.repeat(Math.max(0, Math.floor((s.w - 7) / 2))), row = r => (pad + r).padEnd(s.w, '.');
  return spr([row('Y.Y.Y.Y'), row('YYYYYYY'), row('YrYbYrY')].concat(s.px));
}

// make (or find again) the fused thing for these 3 names; registers it and its 2 evolved forms
function fuseRegister(name, parts) {
  if (ANY_THING[name]) return ANY_THING[name];
  const ts = parts.map(anyThing); if (ts.some(t => !t)) return null;
  const base = { name, rarity: 'fused', parts: parts.slice(), act: ts[0].act, fx: ts[1].fx || ts[0].fx || 'sparkle', snd: ts[2].snd, spr: fuseSprite(ts.map(t => t.spr)) };
  const mega = Object.assign({}, base, { name: 'Mega ' + name, fx: 'sparkle', spr: fuseOutline(base.spr, 'c'), base: name, stage: 1 });
  const ultra = Object.assign({}, base, { name: 'Ultra ' + name, fx: 'evoGod', spr: fuseOutline(fuseOutline(fuseCrown(base.spr), 'Y'), 'p'), base: name, stage: 2 });
  for (const t of [base, mega, ultra]) { EXTRA_THINGS.push(t); ANY_THING[t.name] = t; }
  EVO_NEXT[base.name] = mega.name; EVO_NEXT[mega.name] = ultra.name;
  return base;
}
// the fused thing for 3 things (sorted names): the one you made before, or a new name
function fuseFind(names) {
  const parts = names.slice().sort(), key = parts.join('|');
  for (const n in SAVE.fused) if (SAVE.fused[n].join('|') === key) return fuseRegister(n, SAVE.fused[n]);
  let name = fuseName(parts);
  for (let k = 2; ANY_THING[name] || SAVE.fused[name]; k++) name = fuseName(parts) + ' ' + k;   // a name that is already taken gets a number
  SAVE.fused[name] = parts;
  return fuseRegister(name, parts);
}
for (const n in SAVE.fused) if (!Array.isArray(SAVE.fused[n])) delete SAVE.fused[n]; else fuseRegister(n, SAVE.fused[n]);   // ones with a ??? part are made in custom.js
