// Evolution (the resort, resort.js, makes things evolve). The user's idea: every thing evolves TWICE into something
// personal to it (for example Cat -> Lion -> Great Sphinx), each step one rarity higher (at most Super).
// The forms are drawn by hand in the evos-*.js files: EVOLUTIONS[thing name] = [stage 1, stage 2], each
// { name, act, fx, snd, spr } like a thing (sprite at most 24 x 24). Rarity, base and stage are added here.
// They are in EVOS, NOT in THINGS, so presents never give them. They are saved in SAVE.found like things.
// anyThing(name) finds a thing or an evolved form; EVO_NEXT[name] = the next form (none after stage 2).

// how long a thing must relax before it evolves, by its rarity now (seconds)
const EVO_TIME = { common: 120, uncommon: 180, rare: 300, epic: 900, legendary: 3600, mythic: 3600, super: 3600, fused: 1800, custom: 1800, mutant: 1800 };
function evoUp(rarity, n) { const r = RAR_LADDER; return r[Math.min(r.length - 1, r.indexOf(rarity) + n)]; }

// a golden halo with sparkles (for evolved forms that need extra glory)
FX.evoGod = (c, i, x, y, h) => {
  for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2 + i * 0.2; px(c, Math.round(x + Math.cos(a) * 8), Math.round(y - h - 3 + Math.sin(a) * 2), k % 2 ? 'Y' : 'y'); }
  FX.sparkle(c, i, x, y, h);
};

const EVOS = [], EVO_NEXT = {}, ANY_THING = {};
const EXTRA_THINGS = [];   // fused things and Fused Junk (fused.js), added while playing
// for sorting lists, rarest first: fused things on top, junk at the bottom
function rarRank(r) { return r === 'custom' ? 100 : r === 'fused' ? 99 : r === 'mutant' ? 98 : r === 'junk' ? -1 : RAR_LADDER.indexOf(r); }
for (const t of THINGS) {
  const forms = EVOLUTIONS[t.name]; if (!forms) continue;   // the test checks that every thing has its 2 forms
  let prev = t;
  forms.forEach((f, i) => {
    const e = Object.assign({}, f, { rarity: evoUp(t.rarity, i + 1), base: t.name, stage: i + 1 });
    EVOS.push(e); EVO_NEXT[prev.name] = e.name; prev = e;
  });
}
for (const t of THINGS.concat(EVOS)) ANY_THING[t.name] = t;
function anyThing(name) { return ANY_THING[name]; }

// the first resort version made "<Element> <Name>" and "God <Name>": those saved forms become the new ones
function evoMigrate(name) {
  const m = /^(Fire|Ice|Thunder|Water|Leaf|Shadow|Crystal|God) (.+)$/.exec(name);
  if (!m || ANY_THING[name]) return null;
  const base = THINGS.find(t => t.name === m[2] || t.name.replace(/^(A|An|The)\s+/, '') === m[2]);
  return base && EVOLUTIONS[base.name] ? EVOLUTIONS[base.name][m[1] === 'God' ? 1 : 0].name : null;
}
for (const old of Object.keys(SAVE.found)) { const nw = evoMigrate(old); if (nw) { SAVE.found[nw] = (SAVE.found[nw] || 0) + SAVE.found[old]; delete SAVE.found[old]; } }
if (Array.isArray(SAVE.resort)) for (const b of SAVE.resort) if (b && evoMigrate(b.name)) b.name = evoMigrate(b.name);
if (Array.isArray(SAVE.staff)) SAVE.staff = SAVE.staff.map(n => evoMigrate(n) || n);
