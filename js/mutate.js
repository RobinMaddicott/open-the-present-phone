// The MUTATION LAB (X key or the MUTATE button; the user's idea, 2026-12-17). Choose ONE thing you have and press
// MUTATE! (100 coins). It goes into the green vat and comes out as a MUTANT (rarity 'mutant', special like FUSED):
// a random REAL mutation from MUTATIONS (mutations.js; rarer ones come less often) is added to it, with its own look.
// Everything can be mutated (things, evolved forms, fused, junk, ??? and mutants), up to 3 mutations per thing:
// "Hairy Antennapedia Cat" (newest mutation first). The thing you put in is used up.
// Mutants evolve at the resort: the same mutations on the next form (Albino Cat -> Albino Barbary Lion).
// SAVE.mutant = { mutant name: { base, muts: [mutation names, oldest first] } }, SAVE.mutSeen = [mutation names].
// Loaded after custom.js (so ??? and fused bases exist) and before restaurant.js / resort.js (they check the save).

const MUT_COST = 100, MUT_MAX = 3;
const MUT_W = [0.4, 2, 5, 10];   // weight by tier: 0 = ultra-rare, 1 = rare, 2 = uncommon, 3 = common
const MUT_TIER = ['ULTRA-RARE', 'RARE', 'UNCOMMON', 'COMMON'];
const MUT_BY_NAME = {}, MUT_BY_KEY = {};
for (const m of MUTATIONS) MUT_BY_NAME[m.name] = m;
// every mutation also gets its own MARK on top of its look (user: "make the things look different with each mutation"):
// mutations with the same look get different marks: one of 7 patterns (mutMark) in one of 12 colours
const MUT_ACC = ['r', 'c', 'Y', 'p', 'g', 'o', 'b', 'm', 'w', 'G', 'P', 'y'];
{ const k0 = {}; for (const m of MUTATIONS) { const k = k0[m.look] = (m.look in k0 ? k0[m.look] + 1 : 0); m.mark = k % 7; m.acc = MUT_ACC[(Math.floor(k / 7) * 5 + k % 7) % 12]; } }
if (typeof SAVE.mutant !== 'object' || !SAVE.mutant) SAVE.mutant = {};
if (!Array.isArray(SAVE.mutSeen)) SAVE.mutSeen = [];

// ---------- the looks: sprite -> new sprite ----------
const MUT_LUM = {}, MUT_RGB = {};
for (const ch in PAL) { const v = parseInt(PAL[ch].slice(1), 16), rgb = [v >> 16, (v >> 8) & 255, v & 255]; MUT_RGB[ch] = rgb; MUT_LUM[ch] = (rgb[0] * 0.3 + rgb[1] * 0.59 + rgb[2] * 0.11) / 255; }
function mutRnd(a, b, c) { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); }   // fixed random 0..1
function mutSeed(name) { let h = 7; for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h; }
function mutGrid(s) { return s.px.map(r => r.split('')); }
function mutRows(g) { return g.map(r => r.join('')); }
function mutPad(g, t, r, b, l) {
  const w = (g[0] || []).length + l + r, blank = () => Array(w).fill('.');
  return [].concat(Array.from({ length: t }, blank), g.map(row => Array(l).fill('.').concat(row, Array(r).fill('.'))), Array.from({ length: b }, blank));
}
function mutSet(g, x, y, ch) { if (y >= 0 && y < g.length && x >= 0 && x < g[y].length) g[y][x] = ch; }
function mutSolid(g, x, y) { return y >= 0 && y < g.length && x >= 0 && x < g[y].length && g[y][x] !== '.'; }
function mutTop(g, x) { for (let y = 0; y < g.length; y++) if (g[y][x] !== '.') return y; return -1; }
function mutBottom(g, x) { for (let y = g.length - 1; y >= 0; y--) if (g[y][x] !== '.') return y; return -1; }
function mutLeft(g, y) { return g[y].findIndex(ch => ch !== '.'); }
function mutRight(g, y) { for (let x = g[y].length - 1; x >= 0; x--) if (g[y][x] !== '.') return x; return -1; }
function mutResize(rows, W, H) {   // nearest-neighbour stretch to W x H
  const w = rows[0].length, h = rows.length, out = [];
  for (let y = 0; y < H; y++) { let r = ''; const sr = rows[Math.min(h - 1, Math.floor(y * h / H))]; for (let x = 0; x < W; x++) r += sr[Math.min(w - 1, Math.floor(x * w / W))]; out.push(r); }
  return out;
}
// trim empty edges, then shrink to fit 24 x 24
function mutFinish(g) {
  let rows = mutRows(g);
  while (rows.length > 1 && !/[^.]/.test(rows[0])) rows.shift();
  while (rows.length > 1 && !/[^.]/.test(rows[rows.length - 1])) rows.pop();
  const w = Math.max(...rows.map(r => r.length)); rows = rows.map(r => r.padEnd(w, '.'));
  let a = 0, b = w - 1;
  while (a < b && rows.every(r => r[a] === '.')) a++;
  while (b > a && rows.every(r => r[b] === '.')) b--;
  rows = rows.map(r => r.slice(a, b + 1));
  const W = rows[0].length, H = rows.length;
  if (W > 24 || H > 24) { const k = Math.min(24 / W, 24 / H); rows = mutResize(rows, Math.max(1, Math.min(24, Math.floor(W * k))), Math.max(1, Math.min(24, Math.floor(H * k)))); }
  return spr(rows);
}
function mutMap(g, f) { return g.map((row, y) => row.map((ch, x) => ch === '.' ? ch : f(ch, x, y))); }
function mutRamp(g, list) { return mutMap(g, ch => list[Math.min(list.length - 1, Math.floor(MUT_LUM[ch] * list.length))]); }
function mutNear(rgb) { let best = 'k', bd = 1e9; for (const ch in MUT_RGB) { const c = MUT_RGB[ch], d = (c[0] - rgb[0]) ** 2 + (c[1] - rgb[1]) ** 2 + (c[2] - rgb[2]) ** 2; if (d < bd) { bd = d; best = ch; } } return best; }
const MUT_INV = {}; for (const ch in MUT_RGB) MUT_INV[ch] = mutNear(MUT_RGB[ch].map(v => 255 - v));
function mutMain(g) { const n = {}; for (const row of g) for (const ch of row) if (ch !== '.' && MUT_LUM[ch] > 0.2) n[ch] = (n[ch] || 0) + 1; let best = 'n', bn = 0; for (const ch in n) if (n[ch] > bn) { bn = n[ch]; best = ch; } return best; }
function mutOutline(g, col, chance, seed) {
  g = mutPad(g, 1, 1, 1, 1); const src = g.map(r => r.slice());
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++)
    if (src[y][x] === '.' && (mutSolid(src, x - 1, y) || mutSolid(src, x + 1, y) || mutSolid(src, x, y - 1) || mutSolid(src, x, y + 1)) && mutRnd(x, y, seed) < chance) g[y][x] = typeof col === 'function' ? col(x, y) : col;
  return g;
}

const MUT_LOOKS = {
  albino: g => mutRamp(g, ['m', 'l', 'w', 'w']),
  black: g => mutRamp(g, ['K', 'k', 'k', 'S']),
  red: g => mutRamp(g, ['R', 'R', 'r', 'm']),
  yellow: g => mutRamp(g, ['o', 'y', 'Y', 'Y']),
  blue: g => mutRamp(g, ['B', 'B', 'b', 'c']),
  green: g => mutRamp(g, ['G', 'G', 'g', 'Y']),
  purple: g => mutRamp(g, ['P', 'P', 'p', 'm']),
  gold: (g, s) => mutMap(mutRamp(g, ['N', 'o', 'y', 'Y']), (ch, x, y) => mutRnd(x, y, s) < 0.08 ? 'w' : ch),
  glow: (g, s) => mutOutline(mutRamp(g, ['G', 'g', 'g', 'Y']), 'g', 1, s),
  ghost: g => mutMap(mutRamp(g, ['S', 's', 'l', 'w']), (ch, x, y) => (x + y * 2) % 5 === 0 ? '.' : ch),
  invert: g => mutMap(g, ch => MUT_INV[ch]),
  rainbow: g => mutMap(g, (ch, x, y) => MUT_LUM[ch] < 0.3 ? ch : 'roYgbp'[(y + Math.floor(x / 2)) % 6]),
  spots: (g, s) => mutMap(g, (ch, x, y) => mutRnd(Math.floor(x / 2), Math.floor(y / 2), s) < 0.25 ? (MUT_LUM[ch] > 0.45 ? 'k' : 'l') : ch),
  stripes: g => mutMap(g, (ch, x, y) => (x + y) % 4 === 0 ? (MUT_LUM[ch] > 0.35 ? 'k' : 'o') : ch),
  hairy: (g, s) => mutOutline(g, (x, y) => (x + y) % 2 ? 'N' : 'n', 0.6, s),
  sparkle: (g, s) => mutMap(mutOutline(g, (x, y) => (x + y) % 2 ? 'Y' : 'w', 0.45, s), (ch, x, y) => ch !== 'Y' && mutRnd(x, y, s + 1) < 0.06 ? 'w' : ch),
  spikes: g => {
    g = mutPad(g, 2, 0, 0, 0);
    for (let x = 0; x < g[0].length; x += 2) { const y = mutTop(g, x); if (y > 1) { mutSet(g, x, y - 1, 'l'); mutSet(g, x, y - 2, 'w'); } }
    return g;
  },
  antennae: g => {
    g = mutPad(g, 4, 2, 0, 2); const w = g[0].length, cx = Math.floor(w / 2);
    for (const d of [-1, 1]) {
      const x = cx + d * Math.max(2, Math.floor(w / 6)), y = mutTop(g, x); if (y < 0) continue;
      mutSet(g, x, y - 1, 'k'); mutSet(g, x, y - 2, 'k'); mutSet(g, x + d, y - 3, 'k'); mutSet(g, x + d, y - 4, 'r'); mutSet(g, x + d * 2, y - 4, 'r');
    }
    return g;
  },
  eyes: (g, s) => {
    const spots = [];
    for (let y = 0; y < g.length * 0.7; y++) for (let x = 0; x < g[y].length - 1; x++) if (mutSolid(g, x, y) && mutSolid(g, x + 1, y)) spots.push([x, y]);
    for (let k = 0; k < 3 && spots.length; k++) { const [x, y] = spots[Math.floor(mutRnd(k, s, 3) * spots.length)]; g[y][x] = 'w'; g[y][x + 1] = 'K'; }
    return g;
  },
  cyclops: g => {
    const cx = Math.floor(g[0].length / 2), cy = Math.max(1, Math.round(g.length * 0.3));
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) mutSet(g, cx + dx, cy + dy, dx || dy ? 'w' : 'K');
    mutSet(g, cx - 2, cy, 'k'); mutSet(g, cx + 2, cy, 'k');
    return g;
  },
  legs: g => {
    g = mutPad(g, 0, 0, 3, 0);
    for (let x = 1; x < g[0].length - 1; x += 2) { const y = mutBottom(g, x); if (y < 0) continue; mutSet(g, x, y + 1, 'k'); mutSet(g, x, y + 2, 'k'); mutSet(g, x + (x < g[0].length / 2 ? -1 : 1), y + 3, 'k'); }
    return g;
  },
  wings: g => {
    const L = Math.max(3, Math.min(6, Math.floor((24 - g[0].length) / 2))); g = mutPad(g, 0, L, 0, L);
    const y0 = Math.max(0, Math.floor(g.length * 0.15));
    for (let i = 0; i < 6 && y0 + i < g.length; i++) {
      const y = y0 + i, n = L - Math.abs(i - 2), lx = mutLeft(g, y), rx = mutRight(g, y); if (lx < 0) continue;
      for (let k = 1; k <= n; k++) { mutSet(g, lx - k, y, k === n ? 'w' : 'c'); mutSet(g, rx + k, y, k === n ? 'w' : 'c'); }
    }
    return g;
  },
  wingless: g => { const w = g[0].length, cut = Math.max(1, Math.floor(w / 5)); return g.map(row => row.map((ch, x) => x < cut || x >= w - cut ? '.' : ch)); },
  twohead: g => {
    const h = g.length, w = g[0].length, top = Math.max(1, Math.ceil(h * 0.45));
    const head = g.slice(0, top).map(r => r.concat(['.'], r)), pad = Math.floor((w + 1) / 2);
    return head.concat(g.slice(top).map(r => Array(pad).fill('.').concat(r, Array(w + 1 - pad).fill('.'))));
  },
  giant: g => mutResize(mutRows(g), Math.round(g[0].length * 1.4), Math.round(g.length * 1.4)).map(r => r.split('')),
  tiny: g => mutResize(mutRows(g), Math.max(3, Math.round(g[0].length * 0.6)), Math.max(3, Math.round(g.length * 0.6))).map(r => r.split('')),
  tall: g => mutResize(mutRows(g), Math.max(3, Math.round(g[0].length * 0.75)), Math.round(g.length * 1.4)).map(r => r.split('')),
  wide: g => mutResize(mutRows(g), Math.round(g[0].length * 1.5), Math.max(3, Math.round(g.length * 0.7))).map(r => r.split('')),
  flip: g => g.slice().reverse(),
  mirror: g => g.map(r => { const l = r.slice(0, Math.ceil(r.length / 2)); return l.concat(l.slice(0, Math.floor(r.length / 2)).reverse()); }),
  wobbly: (g, s) => { g = mutPad(g, 0, 2, 0, 2); return g.map((r, y) => { const d = Math.round(Math.sin(y * 0.9 + s) * 1.6); return d > 0 ? Array(d).fill('.').concat(r.slice(0, r.length - d)) : r.slice(-d).concat(Array(-d).fill('.')); }); },
  crystal: g => mutOutline(mutMap(mutRamp(g, ['B', 'b', 'c', 'w']), (ch, x, y) => (x + y) % 3 === 0 && ch !== 'B' ? 'w' : ch), 'c', 1, 0),
  frozen: g => {
    g = mutPad(mutRamp(g, ['B', 'b', 'c', 'w']), 0, 0, 3, 0);
    for (let x = 0; x < g[0].length; x += 3) { const y = mutBottom(g, x); if (y < 0) continue; mutSet(g, x, y + 1, 'c'); if (x % 2) mutSet(g, x, y + 2, 'w'); }
    return g;
  },
  fire: (g, s) => {
    g = mutPad(mutRamp(g, ['R', 'r', 'o', 'Y']), 4, 0, 0, 0);
    for (let x = 0; x < g[0].length; x++) { const y = mutTop(g, x); if (y < 0) continue; const n = Math.floor(mutRnd(x, s, 5) * 4); for (let k = 1; k <= n; k++) mutSet(g, x, y - k, k === n ? 'Y' : k > 1 ? 'y' : 'o'); }
    return g;
  },
  slime: (g, s) => {
    g = mutPad(g, 0, 0, 3, 0);
    for (let x = 0; x < g[0].length; x++) {
      const t = mutTop(g, x); if (t >= 0 && mutRnd(x, s, 1) < 0.5) g[t][x] = 'g';
      const y = mutBottom(g, x); if (y >= 0 && mutRnd(x, s, 2) < 0.35) { const n = 1 + Math.floor(mutRnd(x, s, 4) * 3); for (let k = 1; k <= n; k++) mutSet(g, x, y + k, k === n ? 'G' : 'g'); }
    }
    return g;
  },
  horns: g => {
    g = mutPad(g, 3, 1, 0, 1); const w = g[0].length;
    for (const d of [-1, 1]) {
      const x = d < 0 ? Math.floor(w * 0.3) : Math.ceil(w * 0.7) - 1, y = mutTop(g, x); if (y < 0) continue;
      mutSet(g, x, y - 1, 'l'); mutSet(g, x, y - 2, 'l'); mutSet(g, x + d, y - 3, 'w');
    }
    return g;
  },
  tentacles: (g, s) => {
    g = mutPad(g, 0, 1, 4, 1);
    for (let x = 1; x < g[0].length - 1; x += 3) { const y = mutBottom(g, x); if (y < 0) continue; for (let k = 1; k <= 4; k++) mutSet(g, x + Math.round(Math.sin(k + s) * 0.8), y + k, k % 2 ? 'p' : 'm'); }
    return g;
  },
  tail: g => {
    const col = mutMain(g); g = mutPad(g, 4, 5, 0, 0);
    const y = Math.min(g.length - 1, Math.floor(g.length * 0.7)), x = mutRight(g, y); if (x < 0) return g;
    [[1, 0], [2, -1], [3, -2], [4, -3], [4, -4]].forEach(([dx, dy], i) => mutSet(g, x + dx, y + dy, i === 4 ? 'k' : col));
    return g;
  },
  holes: (g, s) => {
    const inner = [];
    for (let y = 1; y < g.length - 1; y++) for (let x = 1; x < g[y].length - 1; x++) if (mutSolid(g, x, y) && mutSolid(g, x - 1, y) && mutSolid(g, x + 1, y) && mutSolid(g, x, y - 1) && mutSolid(g, x, y + 1)) inner.push([x, y]);
    g = g.map(r => r.slice());
    for (let k = 0; k < 3 && inner.length; k++) { const [x, y] = inner[Math.floor(mutRnd(k, s, 7) * inner.length)]; g[y][x] = '.'; if (k % 2) g[y][x + 1] = '.'; }
    return g;
  },
  pixel: g => g.map((r, y) => r.map((ch, x) => g[y & ~1][x & ~1] === undefined ? ch : g[y & ~1][x & ~1])),
};
FX.mutGlow = (c, i, x, y, h) => {   // green bubbles and specks of radiation rising around a mutant
  for (let k = 0; k < 7; k++) {
    const a = hr(k, 3) - 0.5, up = (hr(3, k) * (h + 12) + i * 3) % (h + 12);
    px(c, Math.round(x + a * 34), Math.round(y - up), k % 3 ? 'g' : 'Y');
    if (k % 2) px(c, Math.round(x + a * 34) + 1, Math.round(y - up), 'G');
  }
};
// a mutant's effect: its base thing's effect plus the green glow (made the first time it is needed)
function mutFx(fx) {
  if (!fx || !FX[fx] || fx === 'mutGlow') return 'mutGlow';
  const key = 'mut_' + fx;
  if (!FX[key]) FX[key] = (c, i, x, y, h) => { FX.mutGlow(c, i, x, y, h); FX[fx](c, i, x, y, h); };
  return key;
}
// the mark of a mutation: a pattern in its own colour (light grey when that is already the thing's main colour)
function mutMark(g, m) {
  const h = g.length, w = g[0].length, a = m.acc === mutMain(g) ? 'l' : m.acc;
  if (m.mark === 0) return mutOutline(g, a, 1, 0);   // outline
  if (m.mark === 1) return mutMap(g, (ch, x, y) => (x * 3 + y * 5) % 7 === 0 ? a : ch);   // dots
  if (m.mark === 2) { const y0 = Math.floor(h * 0.55); return mutMap(g, (ch, x, y) => y === y0 || y === y0 + 1 && h > 8 ? a : ch); }   // band
  if (m.mark === 3) {   // cheeks
    for (let y = Math.floor(h * 0.45); y < Math.min(h, Math.floor(h * 0.45) + 2); y++) { const l = mutLeft(g, y), r = mutRight(g, y); if (l < 0) continue; for (const x of [l + 1, l + 2, r - 1, r - 2]) mutSet(g, x, y, a); }
    return g;
  }
  if (m.mark === 4) { g = mutPad(g, 2, 0, 0, 0); for (let x = 0; x < g[0].length; x += 3) { const y = mutTop(g, x); if (y > 0) { mutSet(g, x, y - 1, a); mutSet(g, x, y - 2, a); } } return g; }   // tufts
  if (m.mark === 5) return mutMap(g, (ch, x, y) => Math.abs(x - w / 2 + 0.5) <= w / 5 && y >= h * 0.6 && y < h * 0.85 ? a : ch);   // belly patch
  return mutOutline(g, (x, y) => (x + y) % 2 ? a : 'w', 0.35, 7);   // sparkles around it
}
function mutLook(s, m) { const f = MUT_LOOKS[m.look] || MUT_LOOKS.spots; return mutFinish(mutMark(f(mutGrid(s), mutSeed(m.name)), m)); }

// ---------- making mutants ----------
function mutName(base, muts) { return muts.slice().reverse().join(' ') + ' ' + base; }
function mutOk(muts) { return Array.isArray(muts) && muts.length >= 1 && muts.length <= MUT_MAX && new Set(muts).size === muts.length && muts.every(n => MUT_BY_NAME[n]); }
// the mutant for this base thing and these mutations (registers it and the mutant forms it evolves into)
function mutRegister(base, muts, want) {
  const key = base + '|' + muts.join('|');
  if (MUT_BY_KEY[key]) return MUT_BY_KEY[key];
  const b = anyThing(base); if (!b || !mutOk(muts)) return null;
  let name = want && !ANY_THING[want] ? want : mutName(base, muts);
  for (let k = 2; ANY_THING[name]; k++) name = mutName(base, muts) + ' ' + k;   // a name that is taken gets a number
  let s = b.spr; for (const n of muts) s = mutLook(s, MUT_BY_NAME[n]);
  const t = { name, rarity: 'mutant', mutBase: base, muts: muts.slice(), act: b.act, fx: mutFx(b.fx), snd: b.snd, spr: s };
  EXTRA_THINGS.push(t); ANY_THING[name] = t; MUT_BY_KEY[key] = t; SAVE.mutant[name] = { base, muts: muts.slice() };
  const next = EVO_NEXT[base] && mutRegister(EVO_NEXT[base], muts); if (next) EVO_NEXT[name] = next.name;
  return t;
}
// what a thing turns into with one more mutation m (the mutations of a mutant are kept)
function mutNext(t, m) { return mutRegister(t.mutBase || t.name, (t.muts || []).concat(m.name)); }
function mutable(t) { return !!t && SAVE.found[t.name] > 0 && (t.muts || []).length < MUT_MAX; }
// a random mutation the thing does not have yet; common ones come more often
function mutPick(t, rnd = Math.random) {
  const list = MUTATIONS.filter(m => !(t.muts || []).includes(m.name));
  let sum = 0; for (const m of list) sum += MUT_W[m.tier];
  let r = rnd() * sum; for (const m of list) { r -= MUT_W[m.tier]; if (r < 0) return m; }
  return list[list.length - 1];
}
// register saved mutants (a few rounds: a mutant of a fused thing of a mutant needs the others first)
function mutLoad() {
  for (let pass = 0; pass < 3; pass++) {
    for (const n in SAVE.mutant) { const d = SAVE.mutant[n]; if (d && typeof d.base === 'string' && mutOk(d.muts)) mutRegister(d.base, d.muts, n); }
    for (const n in SAVE.fused) if (!ANY_THING[n] && Array.isArray(SAVE.fused[n])) fuseRegister(n, SAVE.fused[n]);
  }
  for (const n in SAVE.mutant) { const d = SAVE.mutant[n]; if (!d || typeof d.base !== 'string' || !mutOk(d.muts)) delete SAVE.mutant[n]; }
}
mutLoad();

// ---------- the machine ----------
const ML_W = 160, ML_H = 90, VAT_X = (ML_W - SW) / 2, VAT_Y = 10, MUT_N = 30, MUT_FLASH = 3;
const mutEl = document.getElementById('mutLab'), mutBtn = document.getElementById('mutBtn');
const mlab = document.getElementById('mlab'), mlabX = mlab.getContext('2d'), mlabWrap = document.getElementById('mlabWrap');
const mutGo = document.getElementById('mutGo'), mutSel = document.getElementById('mutSel'), mutMsg = document.getElementById('mutMsg');
const xBanner = document.getElementById('xBanner'), xRar = document.getElementById('xRar'), xWhat = document.getElementById('xWhat'), xNew = document.getElementById('xNew');
const mutPickEl = document.getElementById('mutPick'), mutGrid2 = document.getElementById('mutGrid');
const mutC = newCanvas(SW, SH), mutX = mutC.getContext('2d');
const MU = { phase: 'idle', pick: null, f: 0, clock: 0, t: 0, from: null, result: null, mut: null, isNew: false };

function mutOpen() { return mutEl.classList.contains('show'); }
function mutBusy() { return MU.phase === 'zap' || MU.phase === 'flash' || MU.phase === 'show'; }
function mutChosen() { const t = MU.pick && anyThing(MU.pick); if (!mutable(t)) MU.pick = null; return MU.pick ? t : null; }
function mutChoose(name) {
  if (mutBusy()) return { error: 'Wait, the lab is busy!' };
  const t = anyThing(name);
  if (!t || !(SAVE.found[name] > 0)) return { error: 'You do not have ' + name + '.' };
  if (!mutable(t)) return { error: name + ' already has ' + MUT_MAX + ' mutations. That is the most!' };
  MU.pick = name; if (MU.phase === 'done') mutDismiss(); mutInfo(); return { ok: true };
}
// MUTATE! The save changes at once (coins, the thing, the mutant), then the show plays
function mutStart(rnd = Math.random) {
  if (mutBusy()) return { error: 'Wait, the lab is busy!' };
  const t = mutChosen();
  if (!t) return { error: 'Choose a thing to mutate first.' };
  if (SAVE.coins < MUT_COST) return { error: 'Mutating costs ' + MUT_COST + ' coins. Open more presents!' };
  const m = mutPick(t, rnd), r = mutNext(t, m);
  if (!r) return { error: 'The machine sparks... it cannot mutate that.' };
  SAVE.coins -= MUT_COST; shown -= MUT_COST; showCoins();
  SAVE.found[t.name]--;
  MU.isNew = !(SAVE.found[r.name] > 0); SAVE.found[r.name] = (SAVE.found[r.name] || 0) + 1;
  if (!SAVE.mutSeen.includes(m.name)) SAVE.mutSeen.push(m.name);
  save(); showCount();
  if (!(SAVE.found[t.name] > 0)) MU.pick = null;
  Object.assign(MU, { phase: 'zap', f: 0, clock: 0, from: t, result: r, mut: m });
  xBanner.classList.remove('show'); mutPickEl.classList.remove('show'); audioOn(); sfx('mutZap'); mutInfo();
  return { result: r, mutation: m };
}
function mutStep() {
  if (MU.phase === 'zap') {
    tone(150 + MU.f * 30, 0.07, { type: 'square', vol: 0.04, vib: 30 });
    if (MU.f % 5 === 0) sfx('mutBubble');
    if (MU.f % 9 === 4) noise(0.08, { filter: 'highpass', freq: 4000, vol: 0.25 });
    if (MU.f >= MUT_N) { MU.phase = 'flash'; MU.f = 0; sfx('boom'); }
  } else if (MU.phase === 'flash' && MU.f >= MUT_FLASH) {
    MU.phase = 'show'; MU.f = 0; sfx('mutReveal'); if (MU.mut.tier === 0) sfx('super');
  } else if (MU.phase === 'show') {
    if (MU.f === RISE.length) sfx(MU.result.snd);
    if (MU.f >= FRAMES) { MU.f = FRAMES - 1; MU.phase = 'done'; mutFinishShow(); }
  }
}
function mutFinishShow() {
  showRarity(xRar, 'mutant');
  xWhat.textContent = MU.from.name + ' -> ' + MU.result.name + '!';
  xNew.style.display = MU.isNew ? 'inline' : 'none'; xBanner.classList.add('show'); mutInfo();
}
function mutDismiss() { if (MU.phase !== 'done') return false; MU.phase = 'idle'; xBanner.classList.remove('show'); mutInfo(); return true; }
function mutUpdate(dt) {
  MU.t += dt;
  if (mutBusy()) {
    MU.clock += dt;
    for (;;) {
      const dur = MU.phase === 'zap' ? Math.max(0.04, 0.11 - MU.f * 0.0025) : MU.phase === 'flash' ? 0.09 : MU.f === FRAMES - 1 ? 0.35 : 1 / 8;
      if (MU.clock < dur || !mutBusy()) break;
      MU.clock -= dur; MU.f++; mutStep();
    }
  }
  if (mutOpen()) drawMutLab();
}

// ---------- drawing ----------
function drawMutStage() {
  const c = mutX, f = MU.f, cx = BOX_X; c.clearRect(0, 0, SW, SH);
  if (MU.phase === 'idle' || MU.phase === 'done' && !MU.result) {
    const t = mutChosen();
    if (t) drawSpr(c, t.spr, cx, 44 + Math.round(Math.sin(MU.t * 2) * 2));
    else for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + MU.t * 1.5; px(c, Math.round(cx + Math.cos(a) * 9), Math.round(28 + Math.sin(a) * 9), k % 2 ? 'Y' : 'g'); }
    return;
  }
  if (MU.phase === 'zap') {
    const u = f / MUT_N, sh = Math.round((hr(f, 1) - 0.5) * 2 * (1 + u * 3));
    drawSpr(c, MU.from.spr, cx + sh, 44, f % 3 === 0 ? { tint: f % 2 ? '#63c74d' : '#ffffff' } : {});
    for (let b = 0; b < 2; b++) {   // lightning bolts from the top of the vat
      let x = 10 + Math.floor(hr(f, b + 5) * (SW - 20)), y = 0;
      while (y < 36) { const nx = x + Math.round((hr(f + y, b) - 0.5) * 6); rect(c, Math.min(x, nx), y, Math.abs(nx - x) + 1, 1, b ? 'Y' : 'w'); x = nx; px(c, x, y + 1, b ? 'Y' : 'w'); y += 2; }
    }
    return;
  }
  if (MU.phase === 'flash') { rect(c, 0, 0, SW, SH, f === 1 ? '#ffffff' : '#63c74d'); return; }
  const r = MU.result, rising = f < RISE.length, i = f - RISE.length;
  drawRays(c, RARITY.mutant.rays, f + OPEN_N);
  const p = rising ? { y: RISE[f] } : ACTS[r.act](i), x = BOX_X + (p.x || 0), y = 48 + (p.y || 0);
  drawSpr(c, r.spr, x, y, p);
  if (!rising && r.fx && FX[r.fx]) FX[r.fx](c, i, x, y, Math.round(r.spr.h * (p.sy || 1)));
}
function mutFlask(c, x, y, liquid, t, k) {   // a round-bottom flask with bubbles
  rect(c, x - 1, y - 9, 3, 5, '#d8f0ff'); rect(c, x - 2, y - 10, 5, 1, '#ffffff');
  rect(c, x - 4, y - 4, 9, 6, '#d8f0ff'); rect(c, x - 3, y - 5, 7, 8, '#d8f0ff');
  rect(c, x - 3, y - 2, 7, 4, liquid); rect(c, x - 4, y - 1, 9, 2, liquid);
  const b = (Math.floor(t * 4) + k) % 6; px(c, x + (k % 3) - 1, y - 2 - b, '#ffffff');
}
function drawMutLab() {
  const c = mlabX, t = MU.t, busy = mutBusy(), sp = busy ? 4 : 1;
  // pastel tiled wall, a pink and yellow checked floor
  rect(c, 0, 0, ML_W, ML_H, '#efe3ff');
  for (let x = 0; x < ML_W; x += 8) rect(c, x, 0, 1, 72, '#dccbf5');
  for (let y = 0; y < 72; y += 8) rect(c, 0, y, ML_W, 1, '#dccbf5');
  for (let y = 72; y < ML_H; y += 4) for (let x = 0; x < ML_W; x += 4) rect(c, x, y, 4, 4, ((x + y) / 4) % 2 ? '#ffd6e8' : '#fff4b0');
  rect(c, 0, 72, ML_W, 1, '#c9a0dc');
  // DNA helix poster (top left)
  rect(c, 3, 3, 16, 34, '#ffffff'); rect(c, 4, 4, 14, 32, '#1d2b53');
  for (let y = 0; y < 30; y++) {
    const a = y * 0.45 + t * sp, x1 = 11 + Math.round(Math.sin(a) * 5), x2 = 11 - Math.round(Math.sin(a) * 5);
    px(c, x1, 5 + y, '#ff77a8'); px(c, x2, 5 + y, '#29adff');
    if (y % 3 === 0) for (let x = Math.min(x1, x2) + 1; x < Math.max(x1, x2); x++) px(c, x, 5 + y, ['#fee761', '#63c74d', '#ff8cf0', '#2ce8f5'][(y / 3) % 4]);
  }
  // shelf with rainbow flasks
  rect(c, 21, 26, 21, 2, '#a0522d'); rect(c, 21, 28, 21, 1, '#6b3a1e');
  ['#e43b44', '#b55088'].forEach((col, k) => mutFlask(c, 26 + k * 10, 24, col, t * sp, k));
  // workbench with test-tube rack and a microscope
  rect(c, 0, 56, 44, 3, '#c08040'); rect(c, 0, 59, 44, 13, '#8b5a2b'); rect(c, 3, 61, 16, 9, '#6b3a1e'); rect(c, 22, 61, 18, 9, '#6b3a1e');
  px(c, 11, 65, '#fee761'); px(c, 31, 65, '#fee761');
  rect(c, 3, 52, 22, 2, '#5a6988');
  ['#ff77a8', '#63c74d', '#29adff', '#fee761', '#d77bff', '#f77622', '#2ce8f5'].forEach((col, k) => {
    const x = 4 + k * 3, lvl = 3 + Math.round(Math.sin(t * sp + k) * (busy ? 2 : 0.5));
    rect(c, x, 45, 2, 9, '#e8f4ff'); rect(c, x, 54 - lvl, 2, lvl, col);
  });
  rect(c, 30, 53, 9, 3, '#3a4570'); rect(c, 33, 44, 3, 9, '#5a6988'); rect(c, 31, 42, 4, 3, '#222034'); rect(c, 35, 47, 4, 2, '#8b9bb4'); px(c, 31, 41, '#2ce8f5');
  // specimen jars on a shelf (top right): an eyeball, a tentacle and a jelly blob floating in them
  rect(c, 119, 30, 28, 2, '#a0522d'); rect(c, 119, 32, 28, 1, '#6b3a1e');
  [['#b8f5c8', 0], ['#ffd0f0', 1], ['#d0f0ff', 2]].forEach(([col, k]) => {
    const x = 120 + k * 9, bob = Math.round(Math.sin(t * 2 + k) * 1), y0 = 17;
    rect(c, x, y0, 8, 13, '#ffffff'); rect(c, x + 1, y0 + 1, 6, 12, col); rect(c, x - 1, y0 - 1, 10, 2, '#8b9bb4');
    if (k === 0) { rect(c, x + 2, y0 + 4 + bob, 4, 4, '#ffffff'); rect(c, x + 2, y0 + 5 + bob, 3, 2, '#29adff'); px(c, x + 3, y0 + 5 + bob, '#000000'); }
    if (k === 1) for (let y = 0; y < 8; y++) px(c, x + 4 + Math.round(Math.sin(y + t * 3) * 1.5), y0 + 3 + y + bob, '#b55088');
    if (k === 2) { rect(c, x + 2, y0 + 5 + bob, 4, 4, '#63c74d'); px(c, x + 2, y0 + 6 + bob, '#000000'); px(c, x + 4, y0 + 6 + bob, '#000000'); }
  });
  // radiation sign
  rect(c, 124, 4, 11, 11, '#222034'); rect(c, 125, 5, 9, 9, '#fee761');
  rect(c, 129, 9, 1, 1, '#222034'); rect(c, 126, 6, 3, 2, '#222034'); rect(c, 131, 6, 3, 2, '#222034'); rect(c, 128, 11, 3, 2, '#222034');
  // lab coat on a hook
  rect(c, 151, 3, 2, 2, '#8b9bb4'); rect(c, 148, 5, 9, 15, '#ffffff'); rect(c, 148, 5, 1, 15, '#c0cbdc'); rect(c, 152, 5, 1, 10, '#c0cbdc'); px(c, 153, 11, '#2ce8f5');
  // right bench: centrifuge, control panel and the Tesla coil
  rect(c, 118, 56, 42, 3, '#c08040'); rect(c, 118, 59, 42, 13, '#8b5a2b'); rect(c, 121, 61, 16, 9, '#6b3a1e'); px(c, 129, 65, '#fee761');
  rect(c, 120, 47, 13, 9, '#8b9bb4'); rect(c, 121, 46, 11, 2, '#c0cbdc');
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + t * (busy ? 14 : 3); px(c, Math.round(126 + Math.cos(a) * 4), Math.round(51 + Math.sin(a) * 2), ['#e43b44', '#63c74d', '#29adff', '#fee761'][k]); }
  rect(c, 135, 45, 11, 11, '#3a4570');
  for (let k = 0; k < 9; k++) { const on = (Math.floor(t * (busy ? 9 : 2)) + k * 2) % 3 === 0; rect(c, 136 + (k % 3) * 3, 46 + Math.floor(k / 3) * 3, 2, 2, on ? ['#e43b44', '#63c74d', '#fee761', '#2ce8f5'][k % 4] : '#1d2440'); }
  rect(c, 150, 36, 5, 20, '#c08040'); for (let y = 37; y < 55; y += 2) rect(c, 149, y, 7, 1, '#f77622');
  rect(c, 147, 30, 11, 6, '#c0cbdc'); rect(c, 149, 29, 7, 1, '#ffffff');
  if (busy || Math.floor(t * 3) % 4 === 0) for (let k = 0; k < (busy ? 3 : 1); k++) {   // sparks
    let x = 152, y = 30; for (let s = 0; s < 6; s++) { x += Math.round((hr(Math.floor(t * 20), k * 7 + s) - 0.5) * 4); y -= 1 + Math.round(hr(k, s + Math.floor(t * 20)) * 2); px(c, x, y, k % 2 ? '#d77bff' : '#ffffff'); }
  }
  // the big glowing vat in the middle, with pipes to the ceiling
  const sh = MU.phase === 'zap' ? (MU.f % 2 ? 1 : -1) : 0;
  for (const x of [VAT_X + 10, VAT_X + SW - 12]) { rect(c, x, 0, 3, VAT_Y, '#8b9bb4'); rect(c, x + 1, 0, 1, VAT_Y, '#c0cbdc'); if (busy) px(c, x + 1, (Math.floor(t * 20) + x) % VAT_Y, '#63c74d'); }
  rect(c, VAT_X - 4 + sh, VAT_Y - 3, SW + 8, 4, '#5a6988'); rect(c, VAT_X - 4 + sh, VAT_Y + SH - 1, SW + 8, 6, '#5a6988');
  rect(c, VAT_X - 3 + sh, VAT_Y + SH, SW + 6, 1, '#8b9bb4');
  for (let k = 0; k < 7; k++) px(c, VAT_X + 4 + k * 10 + sh, VAT_Y + SH + 2, (Math.floor(t * (busy ? 10 : 2)) + k) % 2 ? '#63c74d' : '#fee761');
  const glow = busy ? (Math.floor(t * 10) % 2 ? '#2fbf55' : '#3ee86a') : '#2fbf55';
  rect(c, VAT_X + sh, VAT_Y + 1, SW, SH - 2, glow); rect(c, VAT_X + sh, VAT_Y + 1, SW, 3, '#7dff9a');
  for (let k = 0; k < (busy ? 16 : 7); k++) {   // bubbles rising in the green liquid
    const bx = VAT_X + 3 + Math.floor(hr(k, 2) * (SW - 6)), by = VAT_Y + SH - 3 - ((hr(2, k) * SH + t * (busy ? 30 : 8) * (1 + hr(k, 9))) % (SH - 5));
    px(c, bx + sh, Math.round(by), '#c8ffd8');
  }
  drawMutStage(); c.drawImage(mutC, VAT_X + sh, VAT_Y);
  rect(c, VAT_X + 3 + sh, VAT_Y + 5, 2, SH - 12, 'rgba(255, 255, 255, 0.35)'); rect(c, VAT_X + 7 + sh, VAT_Y + 5, 1, SH - 22, 'rgba(255, 255, 255, 0.2)');
  rect(c, VAT_X - 2 + sh, VAT_Y + 1, 2, SH - 2, '#8b9bb4'); rect(c, VAT_X + SW + sh, VAT_Y + 1, 2, SH - 2, '#8b9bb4');
}

// ---------- the screen ----------
function mutInfo() {
  const t = mutChosen(), ready = !!t && SAVE.coins >= MUT_COST && !mutBusy();
  mutGo.classList.toggle('off', !ready);
  mutSel.textContent = t ? 'In the vat: ' + t.name + (t.muts ? ' (' + t.muts.length + '/' + MUT_MAX + ' mutations)' : '') : '';
  if (mutBusy()) mutMsg.textContent = '';
  else if (MU.phase === 'done' && xBanner.classList.contains('show')) mutMsg.textContent = MUT_TIER[MU.mut.tier] + ' MUTATION: ' + MU.mut.name + '! Click the picture to clear it.';
  else if (!t) mutMsg.textContent = 'Choose a thing to put in the vat. It will CHANGE for ever!';
  else if (SAVE.coins < MUT_COST) mutMsg.textContent = 'Mutating costs ' + MUT_COST + ' coins. You have ' + SAVE.coins + '.';
  else mutMsg.textContent = 'MUTATE for ' + MUT_COST + ' coins: a random mutation out of ' + MUTATIONS.length + '!';
}
function sizeMutLab() { sizeScene(mlab, mlabWrap, ML_W, ML_H); }
function mutEnter() {
  if (state === 'playing') return;
  audioOn(); col.classList.remove('show'); mutEl.classList.add('show'); sizeMutLab(); mutInfo(); drawMutLab(); sfx('click');
  placeIntro('mutate', 'THE MUTATION LAB', ['CHOOSE A THING and put it in the vat, then press MUTATE! It costs ' + MUT_COST + ' coins.', 'It gets a random REAL mutation out of ' + MUTATIONS.length + '. Some are super rare!', 'Your thing CHANGES for ever. A mutant can be mutated again, up to ' + MUT_MAX + ' mutations.', 'Mutants can evolve at the resort and be traded.']);
}
function mutLeave() {
  if (mutBusy()) return;
  mutEl.classList.remove('show'); mutPickEl.classList.remove('show'); xBanner.classList.remove('show'); MU.phase = 'idle'; sfx('click');
}
function mutPickOpen() {
  if (mutBusy()) return;
  mutGrid2.innerHTML = '';
  const mine = THINGS.concat(EVOS, EXTRA_THINGS).filter(mutable).sort((a, b) => rarRank(b.rarity) - rarRank(a.rarity) || a.name.localeCompare(b.name));
  if (!mine.length) mutGrid2.textContent = 'You have nothing to mutate. Open some presents!';
  for (const t of mine) {
    const card = restCard(t, true, MU.pick === t.name ? 'card got picked' : 'card got');
    card.addEventListener('click', e => { e.stopPropagation(); mutChoose(t.name); sfx('click'); mutPickClose(); });
    mutGrid2.appendChild(card);
  }
  mutPickEl.classList.add('show');
}
function mutPickClose() { mutPickEl.classList.remove('show'); mutInfo(); }
function mutKey(e) {
  if (e.key === 'Escape' || e.key === 'x' || e.key === 'X') { if (mutPickEl.classList.contains('show')) mutPickClose(); else mutLeave(); }
  else if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!mutPickEl.classList.contains('show')) { const r = mutStart(); if (r.error) mutMsg.textContent = r.error; } }
  else if (e.key === 'f' || e.key === 'F') toggleFull();
  else if (e.key === 'm' || e.key === 'M') { audioOn(); setMuted(!muted); showMute(); }
}

mutBtn.addEventListener('click', e => { e.stopPropagation(); mutEnter(); });
mutGo.addEventListener('click', e => { e.stopPropagation(); const r = mutStart(); if (r.error) mutMsg.textContent = r.error; });
document.getElementById('mutPickBtn').addEventListener('click', e => { e.stopPropagation(); mutPickOpen(); });
document.getElementById('mutPickDone').addEventListener('click', e => { e.stopPropagation(); mutPickClose(); });
document.getElementById('mutClose').addEventListener('click', e => { e.stopPropagation(); mutLeave(); });
mlabWrap.addEventListener('click', e => { e.stopPropagation(); if (mutDismiss()) sfx('click'); });
window.addEventListener('resize', () => { if (mutOpen()) sizeMutLab(); });

Object.assign(window.GAME, { mutEnter, mutLeave, mutChoose, mutStart, mutOpen, mutDismiss, mutPickOpen, mutRegister, mutPick, mutLook, get mut() { return MU; } });
