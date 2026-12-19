// Pixel-art tools. A sprite is a list of text rows; each letter is a colour from PAL, '.' is see-through.
// Everything is drawn on a small canvas (SW x SH pixels) that the page shows scaled up with crisp blocks.
const SW = 72, SH = 54;          // size of one picture (a "frame")
const BOX_X = 36, BOX_TOP = 30;  // centre of the box and the top of its body; the ground is at BOX_TOP + 16
const GROUND = BOX_TOP + 16;

const PAL = {
  k: '#222034', K: '#000000', w: '#ffffff', l: '#c0cbdc', s: '#8b9bb4', S: '#5a6988',
  r: '#e43b44', R: '#a22633', o: '#f77622', y: '#feae34', Y: '#fee761',
  g: '#63c74d', G: '#3e8948', b: '#0099db', B: '#124e89', c: '#2ce8f5',
  p: '#b55088', P: '#68386c', m: '#f6757a', n: '#b86f50', N: '#743f39', t: '#e4a672',
};

// text rows -> { w, h, px: rows padded to the same width }
function spr(rows) {
  const w = Math.max(...rows.map(r => r.length));
  return { w, h: rows.length, px: rows.map(r => r.padEnd(w, '.')) };
}

function newCanvas(w, h) {
  const c = typeof document !== 'undefined' && document.createElement ? document.createElement('canvas') : fakeCanvas();
  c.width = w; c.height = h; return c;
}
function fakeCanvas() { // for the test robot (no real canvas in node)
  const ctx = { fillStyle: '', globalAlpha: 1, fillRect() {}, clearRect() {}, drawImage() {}, imageSmoothingEnabled: false };
  return { getContext: () => ctx, style: {} };
}

// draw sprite s with its bottom-centre at (cx, by). o: { sx, sy: stretch, flip, tint: one colour for all pixels }
function drawSpr(ctx, s, cx, by, o = {}) {
  const sx = o.sx || 1, sy = o.sy || 1;
  const dw = Math.max(1, Math.round(s.w * sx)), dh = Math.max(1, Math.round(s.h * sy));
  const x0 = Math.round(cx - dw / 2), y0 = Math.round(by - dh);
  for (let y = 0; y < dh; y++) {
    const row = s.px[Math.min(s.h - 1, Math.floor(y / sy))];
    for (let x = 0; x < dw; x++) {
      let fx = Math.min(s.w - 1, Math.floor(x / sx)); if (o.flip) fx = s.w - 1 - fx;
      const ch = row[fx]; if (ch === '.') continue;
      ctx.fillStyle = o.tint || PAL[ch]; ctx.fillRect(x0 + x, y0 + y, 1, 1);
    }
  }
}
function rect(ctx, x, y, w, h, col) { ctx.fillStyle = PAL[col] || col; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
function px(ctx, x, y, col) { rect(ctx, x, y, 1, 1, col); }

// ---------- the present ----------
const BOW = spr([
  '.yyy....yyy.',
  'yYYYy..yYYYy',
  'yY..yyyy..Yy',
  'yYYYyYYyYYYy',
  '.yyyyYYyyyy.',
]);
// box body (22 x 16), its top at y
function drawBoxBody(ctx, x, y) {
  rect(ctx, x - 11, y, 22, 16, 'R'); rect(ctx, x - 10, y, 20, 15, 'r');
  rect(ctx, x - 10, y, 20, 1, 'R');                    // shadow under the lid
  rect(ctx, x - 2, y, 4, 16, 'y'); rect(ctx, x + 1, y, 1, 16, 'o');
  rect(ctx, x - 9, y + 2, 2, 5, 'm');                  // shine
}
function drawBoxInside(ctx, x, y) { rect(ctx, x - 11, y - 2, 22, 3, 'N'); rect(ctx, x - 10, y - 1, 20, 2, 'K'); }
// lid (24 x 5) with the bow, its bottom at y; tilt = -1/0/1 tips it
function drawLid(ctx, x, y, tilt = 0) {
  for (let i = 0; i < 24; i++) {
    const dy = Math.round(tilt * (i - 12) / 6);
    rect(ctx, x - 12 + i, y - 5 + dy, 1, 5, 'R'); rect(ctx, x - 12 + i, y - 5 + dy, 1, 4, i >= 10 && i < 14 ? 'y' : 'r');
  }
  drawSpr(ctx, BOW, x, y - 4 - Math.round(tilt * -1));
}
function drawShadow(ctx, x, w) { rect(ctx, x - w / 2, GROUND, w, 1, '#1a1a1a'); rect(ctx, x - w / 2 + 2, GROUND + 1, w - 4, 1, '#111111'); }

// light rays behind the box in the rarity colour (or a list of colours: rainbow), turning a little each frame
function drawRays(ctx, col, f, n = 10, ox = 0, oy = 0) {   // ox, oy: moved (the room in room.js)
  if (!col) return;
  for (let k = 0; k < n; k++) {
    ctx.fillStyle = Array.isArray(col) ? col[k % col.length] : col;
    const a = (k / n) * Math.PI * 2 + f * 0.12;
    for (let d = 8; d < 46; d++) {
      const w = d > 30 ? 2 : 1;
      ctx.fillRect(ox + Math.round(BOX_X + Math.cos(a) * d), oy + Math.round(BOX_TOP - 2 + Math.sin(a) * d * 0.8), w, w);
    }
  }
}

// small pixel shapes for effects
const FXS = {
  heart: spr(['.m.m.', 'mmmmm', 'mmmmm', '.mmm.', '..m..']),
  note: spr(['..ww', '..w.', '..w.', 'www.', 'ww..']),
  spark: spr(['..Y..', '..Y..', 'YYwYY', '..Y..', '..Y..']),
  star: spr(['.w.', 'wYw', '.w.']),
  coin: spr(['.yy.', 'yYYy', 'yYoy', '.yy.']),
  bubble: spr(['.c.', 'c.c', '.c.']),
  puff: spr(['.ll.', 'llll', 'llll', '.ll.']),
  drop: spr(['.c', 'cc', 'cc']),
  zz: spr(['www', '.w.', 'www']),
};
