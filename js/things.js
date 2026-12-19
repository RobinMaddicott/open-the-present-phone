// Everything that can come out of the present. Each thing: name, rarity, pixel sprite, how it moves (act),
// an effect (fx) and a sound (snd). Every thing gets FRAMES pictures: it rises out of the box, then does its move.

const RARITY = {
  common:    { label: 'COMMON',    coins: 1,   weight: 40, css: '#c0cbdc', rays: null },
  uncommon:  { label: 'UNCOMMON',  coins: 2,   weight: 25, css: '#63c74d', rays: '#0d3a1a' },
  rare:      { label: 'RARE',      coins: 5,   weight: 20, css: '#2ce8f5', rays: '#0d2a4a' },
  epic:      { label: 'EPIC',      coins: 25,  weight: 10, css: '#d77bff', rays: '#3a1a40' },
  legendary: { label: 'LEGENDARY', coins: 100, weight: 3,  css: '#fee761', rays: '#4a3a08' },
  mythic:    { label: 'MYTHIC',    coins: 500, weight: 1,  css: '#ff4fd8', rays: ['#4a0820', '#4a3a08', '#0d3a1a', '#0d2a4a', '#3a1a40'] },   // about 1 in 100; rainbow rays
  super:     { label: 'SUPER',     coins: 1000, weight: 0.42, css: '#fff4b0', rays: ['#5a4a10', '#3a3a3a', '#5a4a10', '#4a2a08'] },   // about 1 in 250; gold and white rays
};
// special kinds, not steps on the ladder: FUSED things (the fuse machine) and Fused Junk; presents never give them
RARITY.fused = { label: 'FUSED', coins: 0, weight: 0, special: true, css: '#ff8cf0', rays: ['#4a0840', '#0d3a4a', '#4a3a08'] };
RARITY.custom = { label: '???', coins: 0, weight: 0, special: true, css: '#ffffff', rays: ['#4a0820', '#0d2a4a', '#3a1a40', '#4a3a08', '#0d3a1a'] };   // your own drawn things (custom.js)
RARITY.mutant = { label: 'MUTANT', coins: 0, weight: 0, special: true, css: '#7dff5a', rays: ['#0d3a1a', '#2a4a08', '#0d3a1a', '#3a1a40'] };   // the mutation lab (mutate.js)
RARITY.junk = { label: 'JUNK', coins: 0, weight: 0, special: true, css: '#8b9bb4', rays: null };
// the order of the rarities from common up (special kinds that are not a step on this ladder are left out)
const RAR_LADDER = Object.keys(RARITY).filter(r => !RARITY[r].special);

const THINGS = [
  // ---------- common ----------
  { name: 'Cat', rarity: 'common', act: 'bounce', fx: 'hearts', snd: 'meow', spr: spr([
    '.N..........N.',
    'NoN........NoN',
    'NooN......NooN',
    'NoooNNNNNNoooN',
    'NooooooooooooN',
    'NoKwooooooKwoN',
    'NoKKooooooKKoN',
    'NooooommoooooN',
    'NoooooNNoooooN',
    '.NooooooooooN.',
    '.NoowoooowooN.',
    'NooowwwwwwoooN',
    'NoooowwwwooooN',
    '.NNNNNNNNNNNN.'])},
  { name: 'Dog', rarity: 'common', act: 'dance', fx: 'hearts', snd: 'woof', spr: spr([
    '.NN........NN.',
    'NnnNNNNNNNNnnN',
    'NnNttttttttNnN',
    'NnNtKwttKwtNnN',
    '.NNtKKttKKtNN.',
    '..NttttttttN..',
    '..NtttKKtttN..',
    '..NttKKKKttN..',
    '..NtttmmtttN..',
    '.NttttmmttttN.',
    '.NnttttttttnN.',
    'NnnnttttttnnnN',
    'NnnnnnnnnnnnnN',
    '.NNNNNNNNNNNN.'])},
  { name: 'Frog', rarity: 'common', act: 'hop', fx: 'puffs', snd: 'ribbit', spr: spr([
    '.GGG......GGG.',
    'GwwwG....GwwwG',
    'GwKwGGGGGGwKwG',
    'GggggggggggggG',
    'GgmggggggggmgG',
    'GgGGGGGGGGGGgG',
    '.GggggggggggG.',
    '.GgYYYYYYYYgG.',
    'GgggYYYYYYgggG',
    'GgGggggggggGgG',
    'GG.GGGGGGGG.GG'])},
  { name: 'Rubber Duck', rarity: 'common', act: 'wiggle', fx: 'bubbles', snd: 'quack', spr: spr([
    '....yyyy......',
    '...yYYYYy.....',
    '..yYYYYYYy....',
    '..yYKwYYYy....',
    '..yYKKYYYyoo..',
    '..yYYYYYYoooo.',
    '...yYYYYyoo...',
    '.yyyyYYYYyy...',
    'yYYYYYYYYYYYy.',
    'yYYYyYYYYYYYYy',
    'yYYYYyyyYYYYy.',
    '.yYYYYYYYYYy..',
    '..yyyyyyyyy...'])},
  { name: 'Fish', rarity: 'common', act: 'flop', fx: 'drops', snd: 'splash', spr: spr([
    '....BBBBB.......',
    '..BBbbbbbBB...BB',
    '.BbwKbbbbbbB.BbB',
    'BbbKKbbcbbbbBbbB',
    'BmbbbbbcbbbbbbbB',
    'BbbbbbcbbbbbBbbB',
    '.BbbbbbbbbbB.BbB',
    '..BBbbbbbBB...BB',
    '....BBBBB.......'])},
  { name: 'Banana', rarity: 'common', act: 'spin', fx: 'stars', snd: 'boing', spr: spr([
    '..........NN',
    '.........NyN',
    '........NYyN',
    '.......NYYy.',
    '......NYYyN.',
    '....NNYYYyN.',
    'NNNNYYYYyN..',
    'NYKYYKYyyN..',
    '.NyyyyyyN...',
    '..NNNNNN....'])},
  { name: 'Cupcake', rarity: 'common', act: 'bounce', fx: 'sparkle', snd: 'ding', spr: spr([
    '.....rR.....',
    '....rrrr....',
    '..mmmmmmmm..',
    '.mwmmmmmmmm.',
    'mmmmmmmmmmmm',
    'mpmmpmmmpmmm',
    '.bBbBbBbBbB.',
    '.bBbBbBbBbB.',
    '..bBbBbBbB..',
    '..bBbBbBbB..',
    '...bbbbbb...'])},
  { name: 'Beach Ball', rarity: 'common', act: 'bounce', fx: 'puffs', snd: 'boing', spr: spr([
    '....rrww....',
    '..rrrrwwbb..',
    '.rrrrwwwbbb.',
    '.rrrwwwwbbbb',
    'rrrrwwwwbbbb',
    'rrrrwwwwbbbb',
    'rrrrwwwwbbbb',
    'yyyyyyyyyyyy',
    '.yyyyyyyyyy.',
    '.Ywyyyyyyyy.',
    '..yyyyyyyy..',
    '....yyyy....'])},
  { name: 'Snail', rarity: 'common', act: 'creep', fx: 'zz', snd: 'slide', spr: spr([
    '......PPPP......',
    '....PPppppPP....',
    '...PppPPPPppP...',
    '..PppPppppPppP..',
    '..PpPpPPppPpPP..',
    '..PpPpPpPpPppP..',
    'K.PppPPpPPppP...',
    't..PPppppppP....',
    '.t..PPPPPPP.....',
    'ttttttttttttttt.',
    'tKtttttttttttttt',
    '.tttttttttttttt.'])},
  { name: 'Old Socks', rarity: 'common', act: 'wiggle', fx: 'stink', snd: 'sad', spr: spr([
    '.rrrr...bbbb..',
    '.wwww...wwww..',
    '.rrrr...bbbb..',
    '.wwww...wwww..',
    '.rrrr...bbbb..',
    '.wwww...wwww..',
    '.rrrr...bbbb..',
    '.rrrrr..bbbbb.',
    '.rrrrrr.bbbbbb',
    '..rrrrr..bbbbb'])},
  { name: 'Nothing (just a moth)', rarity: 'common', act: 'flutter', fx: null, snd: 'flutter', spr: spr([
    'll.....ll',
    'lsl.K.lsl',
    'lssKKKssl',
    '.lsKKKsl.',
    '..lsKsl..',
    '...l.l...'])},
  { name: 'Pizza Slice', rarity: 'common', act: 'spin', fx: 'stars', snd: 'ding', spr: spr([
    'NNNNNNNNNNNN',
    'NnnnnnnnnnnN',
    '.YYrYYYYrYY.',
    '.YrrrYYYYYY.',
    '..YrYYYrYY..',
    '..YYYYrrrY..',
    '...YYYYrY...',
    '...YrYYYY...',
    '....YrrY....',
    '....YYYY....',
    '.....YY.....'])},
  // ---------- rare ----------
  { name: 'Rocket', rarity: 'rare', act: 'launch', fx: 'flame', snd: 'launch', spr: spr([
    '.....rr.....',
    '....rrrr....',
    '...rrrrrr...',
    '...llllll...',
    '..llbbbbll..',
    '..lbccbbbl..',
    '..lbcbbbbl..',
    '..llbbbbll..',
    '..llllllll..',
    '..llllllll..',
    '..ssllllss..',
    '.rrsllllsrr.',
    'rrrsllllsrrr',
    'rr..SSSS..rr'])},
  { name: 'Robot', rarity: 'rare', act: 'dance', fx: 'beep', snd: 'beep', spr: spr([
    '......r.......',
    '......S.......',
    '...llllllll...',
    '...lSSSSSSl...',
    '...lScSScSl...',
    '...lSSSSSSl...',
    '...lSwwwwSl...',
    '...llllllll...',
    '.....SSSS.....',
    '.ssllllllllss.',
    '.s.lrlbblrl.s.',
    '.s.llllllll.s.',
    '.l.llllllll.l.',
    '...ll....ll...',
    '..sss....sss..'])},
  { name: 'Ghost', rarity: 'rare', act: 'float', fx: null, snd: 'ooo', spr: spr([
    '....wwwwww....',
    '..wwwwwwwwww..',
    '.wwwwwwwwwwww.',
    '.wwKKwwwwKKww.',
    '.wwKKwwwwKKww.',
    'wwwwwwwwwwwwww',
    'wwwwwwKKwwwwww',
    'wwwwwwKKwwwwww',
    'wwwwwwwwwwwwww',
    'wwwwwwwwwwwwww',
    'wwlwwwlwwwlwww',
    'w..ww..ww..ww.'])},
  { name: 'Dinosaur', rarity: 'rare', act: 'stomp', fx: 'dust', snd: 'roar', spr: spr([
    '........GGGGGG..',
    '.......GgggggggG',
    '.......GgKgggggG',
    '.......GgggggggG',
    '.......GggggwwwG',
    '......GgggGGGGG.',
    '.G...GggggG.....',
    '.Gg.GgggggGGG...',
    '.GggggggggggG...',
    '..GgggggggggG...',
    '...GgggggggG....',
    '....GggGggG.....',
    '....GgG.GgG.....',
    '....GGG.GGG.....'])},
  { name: 'Octopus', rarity: 'rare', act: 'wiggle', fx: 'bubbles', snd: 'bubble', spr: spr([
    '....pppppp....',
    '..pppppppppp..',
    '.pppppppppppp.',
    '.ppwKppppwKpp.',
    '.ppKKppppKKpp.',
    '.pppppmmppppp.',
    '..pppppppppp..',
    '.pp.pp.pp.pp..',
    '.p..p..p..p...',
    'pp.pp.pp.pp...'])},
  { name: 'Penguin', rarity: 'rare', act: 'hop', fx: 'puffs', snd: 'slide', spr: spr([
    '....BBBB....',
    '...BBBBBB...',
    '..BBwBBwBB..',
    '..BBKBBKBB..',
    '..BBBooBBB..',
    '.BBBwwwwBBB.',
    'BBBwwwwwwBBB',
    'BB.wwwwwww.B',
    'B..wwwwww..B',
    '...wwwwww...',
    '...wwwwww...',
    '....wwww....',
    '...oo..oo...'])},
  { name: 'Slime', rarity: 'rare', act: 'squish', fx: 'drops', snd: 'squish', spr: spr([
    '.....cc.....',
    '...cccccc...',
    '..cwcccccc..',
    '.cwcccccccc.',
    '.ccKccccKcc.',
    'cccKccccKccc',
    'cccccccccccc',
    'cccccKKccccc',
    'cccccccccccc',
    '.bbbbbbbbbb.'])},
  { name: 'Dancing Cactus', rarity: 'rare', act: 'dance', fx: 'notes', snd: 'cha', spr: spr([
    '....mmm.....',
    '....mYm.....',
    '....GGGG....',
    '...GgggG....',
    '...GKgKG.GG.',
    '.GG.GgggGGgG',
    'GggGGgmgGggG',
    'GggGggggggG.',
    '.GGGgggggG..',
    '....GgggG...',
    '....GgggG...',
    '..NNNNNNNN..',
    '..NnnnnnnN..',
    '...NnnnnN...'])},
  // ---------- epic ----------
  { name: 'Baby Dragon', rarity: 'epic', act: 'flap', fx: 'fire', snd: 'fire', spr: spr([
    '.R..........R...',
    '.RR........RR...',
    '.RrRRRRRRRRrR...',
    'RrrrrrrrrrrrrR..',
    'RrrKwrrrrrKwrR..',
    'RrrKKrrrrrKKrR..',
    'RrrrrrrrrrrrrR..',
    '.RrrrrwrrwrrR...',
    '..RRRRRRRRRR....',
    'oo.RyyyyyyR.oo..',
    'ooooRyyyyRoooo..',
    '.oooRyyyyRooo...',
    '....RrrrrR......',
    '...RrR.RrR......',
    '...RR...RR......'])},
  { name: 'UFO', rarity: 'epic', act: 'float', fx: 'beam', snd: 'ufo', spr: spr([
    '......cccc......',
    '....ccwccccc....',
    '....cccgcccc....',
    '..llllllllllll..',
    '.lsssssssssssl..',
    'lsYssYssYssYssl.',
    '.lllllllllllll..',
    '...SSSSSSSSS....'])},
  { name: 'Magic Wand', rarity: 'epic', act: 'spin', fx: 'sparkle', snd: 'magic', spr: spr([
    '.......Y....',
    '......YYY...',
    '...YYYYYYYYY',
    '....YYYwYYY.',
    '.....YYYYY..',
    '....YYY.YYY.',
    '....YY...YY.',
    '....N.......',
    '...N........',
    '..N.........',
    '.N..........',
    'N...........'])},
  { name: 'Volcano', rarity: 'epic', act: 'shake', fx: 'lava', snd: 'rumble', spr: spr([
    '......rro.......',
    '.....NrrorN.....',
    '....NnNrrNnN....',
    '...NnnnNNnnnN...',
    '..NnnnnnnnnnnN..',
    '.NnnnnnnnnnnnnN.',
    'NnnnnnnnnnnnnnnN'])},
  { name: 'Unicorn', rarity: 'epic', act: 'hop', fx: 'rainbow', snd: 'magic', spr: spr([
    '..........Y.....',
    '.........YY.....',
    '........wwww....',
    '.......wwwwwm...',
    '......wwKwwwmp..',
    '......wwwwwwpc..',
    '.....wwwwwwwcm..',
    '....wwwwwwwmp...',
    '.wwwwwwwwwwp....',
    'wwwwwwwwwww.....',
    'mwwwwwwwwww.....',
    'pmwwwwwwwww.....',
    'c.ww.ww.ww.ww...',
    '..ww.ww.ww.ww...',
    '..ll.ll.ll.ll...'])},
  // ---------- legendary ----------
  { name: 'Golden Crown', rarity: 'legendary', act: 'float', fx: 'sparkle', snd: 'fanfare', spr: spr([
    'Y.....Y.....Y',
    'Yy...yYy...yY',
    'YyY.YyYyY.YyY',
    'YyYYyYYYyYYyY',
    'YYYYYYYYYYYYY',
    'YyrryybbyyggY',
    'YyrryybbyyggY',
    'YYYYYYYYYYYYY',
    'ooooooooooooo'])},
  { name: 'Treasure Chest', rarity: 'legendary', act: 'bounce', fx: 'coins', snd: 'coins', spr: spr([
    '..YYYYYYYYYY..',
    '.YyYyYyYyYyYY.',
    'NNNNNNNNNNNNNN',
    'NnnnnnYYnnnnnN',
    'NnnnnnYKnnnnnN',
    'NNNNNNYYNNNNNN',
    'NnnnnnnnnnnnnN',
    'NnnnnnnnnnnnnN',
    'NNNNNNNNNNNNNN'])},
  { name: 'A Present in a Present', rarity: 'legendary', act: 'spin', fx: 'stars', snd: 'fanfare', spr: spr([
    '...m....m...',
    '..mmm..mmm..',
    '...mmmmmm...',
    'bbbbbmmbbbbb',
    'bbbbbmmbbbbb',
    '.BbbbmmbbbB.',
    '.BbbbmmbbbB.',
    '.BbbbmmbbbB.',
    '.BBBBmmBBBB.'])},
];
// thing name -> its 2 evolved forms, drawn in the evos-*.js files (used by evolve.js and the resort)
const EVOLUTIONS = {};

// ---------- moves: for picture i (0..7) of the move, where the thing is: x, y = offset from standing in the box ----------
const ACT_N = 8, RISE = [15, 10, 5, 0];   // 4 pictures rising out of the box + 8 pictures of its move
const FRAMES = RISE.length + ACT_N;
const T = i => i / (ACT_N - 1);
const ACTS = {
  bounce: i => ({ y: -[0, 3, 6, 7, 6, 3, 0, 0][i], sx: i === 0 || i === 6 ? 1.15 : 1, sy: i === 0 || i === 6 ? 0.85 : 1 }),
  hop:    i => ({ x: Math.round(T(i) * 22), y: Math.round(T(i) * 15 - Math.sin(Math.PI * T(i)) * 14) }),
  float:  i => ({ y: -Math.round(3 + i * 2.2) + (i % 2) }),
  launch: i => ({ y: -Math.round(i * i * 1.4), sx: i > 0 ? 0.9 : 1, sy: i > 0 ? 1.1 : 1 }),
  wiggle: i => ({ x: i % 2 ? 1 : -1, flip: i % 2 === 1 }),
  dance:  i => ({ flip: Math.floor(i / 2) % 2 === 1, y: i % 2 ? -2 : 0 }),
  spin:   i => { const c = Math.cos(T(i) * Math.PI * 2); return { sx: Math.max(0.15, Math.abs(c)), flip: c < 0, y: -Math.round(Math.sin(Math.PI * T(i)) * 8) }; },
  creep:  i => ({ x: Math.round(i * 0.8), sx: 1 + (i % 2) * 0.12, sy: 1 - (i % 2) * 0.08 }),
  shake:  i => ({ x: [1, -1, 1, -1, 1, -1, 0, 0][i] }),
  stomp:  i => ({ x: [1, -1, 0, 0, 1, -1, 0, 0][i], y: -[0, 0, 4, 0, 0, 4, 0, 0][i] }),
  flutter: i => ({ x: Math.round(Math.sin(i * 1.3) * 7), y: -(4 + i * 3), sy: i % 2 ? 0.6 : 1 }),
  flap:   i => ({ y: -2 - (i % 2 ? 2 : 0), sy: i % 2 ? 1.05 : 0.95 }),
  flop:   i => ({ y: -[0, 4, 6, 4, 0, 3, 0, 0][i], flip: i % 4 >= 2, sy: i % 2 ? 1 : 0.85 }),
  squish: i => ({ sx: [1, 1.3, 0.8, 1.2, 0.9, 1.1, 1, 1][i], sy: [1, 0.7, 1.3, 0.8, 1.15, 0.9, 1, 1][i] }),
};

// a fixed "random" number 0..1 for a and b (same every time, so pictures never change)
function hr(a, b) { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); }

// ---------- effects: drawn on top, i = picture of the move (0..7), (x, y) = bottom-centre of the thing, h = its height ----------
const FX = {
  hearts(c, i, x, y, h) { for (let k = 0; k < 3; k++) { const d = (i * 2 + k * 5) % 14; if (i > 0) drawSpr(c, FXS.heart, x + (k - 1) * 9, y - h - d); } },
  notes(c, i, x, y, h) { for (let k = 0; k < 3; k++) { const d = (i * 3 + k * 6) % 16; if (i > 0) drawSpr(c, FXS.note, x + (k - 1) * 11 + (i % 2), y - h - d); } },
  sparkle(c, i, x, y, h) { for (let k = 0; k < 6; k++) { const a = hr(k, i), b = hr(i, k + 9); drawSpr(c, (k + i) % 3 ? FXS.star : FXS.spark, x + (a - 0.5) * 34, y - b * (h + 14)); } },
  stars(c, i, x, y, h) { for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + i * 0.6; drawSpr(c, FXS.star, x + Math.cos(a) * 14, y - h / 2 + Math.sin(a) * 8); } },
  bubbles(c, i, x, y, h) { for (let k = 0; k < 4; k++) drawSpr(c, FXS.bubble, x + (k - 1.5) * 7 + hr(k, 1) * 3, y - h - ((i * 3 + k * 7) % 18)); },
  drops(c, i, x, y, h) { if (i % 4 < 2) for (let k = 0; k < 4; k++) drawSpr(c, FXS.drop, x + (k - 1.5) * 8, y - h - 2 - (i % 2) * 3 - hr(k, i) * 4); },
  puffs(c, i, x, y) { if (i >= ACT_N - 3) { const g = i - (ACT_N - 3); drawSpr(c, FXS.puff, x - 9 - g * 2, y); drawSpr(c, FXS.puff, x + 9 + g * 2, y); } },
  dust(c, i, x, y) { if (i === 3 || i === 6 || i === 7) { drawSpr(c, FXS.puff, x - 10, y); drawSpr(c, FXS.puff, x + 10, y); } },
  zz(c, i, x, y, h) { for (let k = 0; k < 2; k++) drawSpr(c, FXS.zz, x + 6 + k * 5, y - h - ((i * 2 + k * 6) % 12)); },
  stink(c, i, x, y, h) { for (let k = 0; k < 3; k++) for (let d = 0; d < 8; d++) px(c, x + (k - 1) * 5 + Math.round(Math.sin(d * 0.9 + i + k) * 1.5), y - h - 2 - d - (i % 3), d % 2 ? 'g' : 'G'); },
  beep(c, i, x, y, h) { px(c, x, y - h, i % 2 ? 'Y' : 'r'); if (i % 2) { px(c, x - 1, y - h, 'y'); px(c, x + 1, y - h, 'y'); px(c, x, y - h - 1, 'y'); } },
  flame(c, i, x, y) { if (i === 0) return; const cols = ['Y', 'y', 'o', 'r']; for (let k = 0; k < 4; k++) rect(c, x - 3 + k % 2, y + k * 2, 6 - (k % 2) * 2, 2 + (i % 2), cols[k]); drawSpr(c, FXS.puff, x - 8, GROUND); drawSpr(c, FXS.puff, x + 8, GROUND); },
  fire(c, i, x, y, h) { if (i < 2) return; const len = Math.min(5, i - 1) * 6, my = y - h + 7; for (let d = 0; d < len; d++) { const w = 1 + Math.floor(d / 4); rect(c, x + 8 + d, my - w, 1, w * 2 + 1, d > len - 6 ? 'r' : d > len / 2 ? 'o' : (d + i) % 3 ? 'y' : 'Y'); } },
  beam(c, i, x, y) { if (i < 2) return; for (let d = 1; y + d < GROUND; d++) { const w = 3 + Math.floor(d / 2); for (let k = -w; k <= w; k++) if ((k + d + i) % 3 === 0) px(c, x + k, y + d, 'c'); } },
  lava(c, i, x, y, h) { if (i < 2) return; for (let k = 0; k < 8; k++) { const a = hr(k, 3) - 0.5, up = ((i - 2) * 5 + k * 3) % 26; rect(c, x + a * (6 + up), y - h - up + (a * a * up * 0.6), 2, 2, k % 3 ? 'o' : 'r'); } rect(c, x - 2, y - h - 1, 4, 2, 'Y'); },
  rainbow(c, i, x, y, h) { const cols = ['r', 'o', 'Y', 'g', 'b', 'p']; for (let k = 0; k < 6; k++) rect(c, x - 6 - Math.min(i, 6) * 4, y - h + 4 + k, Math.min(i, 6) * 4 + 2, 1, cols[k]); },
  coins(c, i, x, y, h) { if (i < 1) return; for (let k = 0; k < 7; k++) { const a = Math.PI * (0.15 + 0.7 * (k / 6)), d = (i - 1) * 4 + hr(k, 2) * 4; drawSpr(c, FXS.coin, x - Math.cos(a) * d * 1.4, y - h + 2 - Math.sin(a) * d + (i - 1) * (i - 1) * 0.5); } },
};

// ---------- the pictures ----------
// opening the present: 6 pictures (shake, shake, shake, lid jumps, lid flies, open)
const OPEN_N = 6;
function drawOpening(c, f, rays) {
  c.clearRect(0, 0, SW, SH);   // see-through: the room (room.js) or black shows behind
  if (f >= 4) drawRays(c, rays, f);
  drawShadow(c, BOX_X, 30);
  const sh = [0, -1, 1, -1, 0, 0][f];
  if (f >= 4) drawBoxInside(c, BOX_X, BOX_TOP);
  drawBoxBody(c, BOX_X + sh, BOX_TOP);
  if (f < 3) drawLid(c, BOX_X + sh, BOX_TOP, sh);
  else if (f === 3) drawLid(c, BOX_X, BOX_TOP - 4, 0);
  else if (f === 4) { drawLid(c, BOX_X - 16, BOX_TOP - 10, -1); drawSpr(c, FXS.puff, BOX_X - 6, BOX_TOP - 1); drawSpr(c, FXS.puff, BOX_X + 6, BOX_TOP - 1); }
  else drawLid(c, BOX_X - 24, GROUND + 1, 0);
}
function drawClosed(c) { c.clearRect(0, 0, SW, SH); drawShadow(c, BOX_X, 30); drawBoxBody(c, BOX_X, BOX_TOP); drawLid(c, BOX_X, BOX_TOP, 0); }

// picture f (0 .. FRAMES-1) of thing t
function drawThing(c, t, f, rays = RARITY[t.rarity].rays) {
  c.clearRect(0, 0, SW, SH);
  drawRays(c, rays, f + OPEN_N);
  drawShadow(c, BOX_X, 30);
  drawLid(c, BOX_X - 24, GROUND + 1, 0);
  drawBoxInside(c, BOX_X, BOX_TOP);
  const rising = f < RISE.length, i = f - RISE.length;
  const p = rising ? { y: RISE[f] } : ACTS[t.act](i);
  const x = BOX_X + (p.x || 0), y = BOX_TOP + 1 + (p.y || 0);
  drawSpr(c, t.spr, x, y, p);
  drawBoxBody(c, BOX_X, BOX_TOP);
  if (!rising && t.fx) FX[t.fx](c, i, x, y, Math.round(t.spr.h * (p.sy || 1)));
}

// all pictures are drawn once at the start and kept, WITHOUT light rays (game.js show draws them live): PICS.open[0..5], PICS[thing name][0..FRAMES-1]
const PICS = {};
// drawn bit by bit behind the loading screen (game.js loadStep): one job = one picture
let picJobs = null, picDone = 0;
function pictureJobs() {
  const one = draw => { const c = newCanvas(SW, SH); const x = c.getContext('2d'); draw(x); return c; }, jobs = [];
  jobs.push(() => { PICS.closed = one(drawClosed); });
  for (const r in RARITY) { const list = PICS['open-' + r] = []; for (let f = 0; f < OPEN_N; f++) jobs.push(() => { list[f] = one(c => drawOpening(c, f, null)); }); }
  for (const t of THINGS) { const list = PICS[t.name] = []; for (let f = 0; f < FRAMES; f++) jobs.push(() => { list[f] = one(c => drawThing(c, t, f, null)); }); }
  return jobs;
}
// draws pictures for about ms milliseconds; returns how far it is (0 .. 1)
function makePicturesStep(ms) {
  if (!picJobs) picJobs = pictureJobs();
  const end = Date.now() + ms;
  while (picDone < picJobs.length && Date.now() <= end) picJobs[picDone++]();
  return picDone / picJobs.length;
}
function makePictures() { makePicturesStep(Infinity); }
// pictures for a thing that is not in THINGS (a ??? thing, a fused thing...): drawn the first time it is shown
function thingPics(t) {
  if (!PICS[t.name]) PICS[t.name] = Array.from({ length: FRAMES }, (_, f) => { const c = newCanvas(SW, SH); drawThing(c.getContext('2d'), t, f, null); return c; });
  return PICS[t.name];
}
function pictureCount() { return 1 + Object.keys(RARITY).length * OPEN_N + THINGS.length * FRAMES; }
