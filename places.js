// PHONE VERSION: every place redrawn TALL for an upright phone (user, 2026-12-19: "redraw every place tall").
// Only in the phone build, loaded after the game's scripts and before phone.js. The place pictures become PW x PH
// (100 x 216) and their draw functions are replaced by tall versions here (same things, rearranged: workers and
// sunbeds in two rows, the machines in the middle, more wall above and floor below). The game logic is untouched.
// The picture fills the screen (CSS object-fit: cover); the buttons float on top, the text at the bottom.
// Keep the important things inside x 6..94 so they stay visible on wider phones.

const PW = 100, PH = 216;
for (const id of ['kit', 'beach', 'lab', 'mlab', 'fab', 'gal']) { const cv = document.getElementById(id); cv.width = PW; cv.height = PH; }

// a window with sky, sun, drifting clouds and green hills
function pWindow(c, x, y, w, h, t, sun) {
  rect(c, x, y, w, h, 'N'); rect(c, x + 2, y + 2, w - 4, h - 4, '#7fd4f5'); rect(c, x + 2, y + Math.round(h * 0.45), w - 4, Math.round(h * 0.2), '#a8e4fa');
  if (sun) { rect(c, x + 5, y + 5, 4, 4, 'Y'); rect(c, x + 6, y + 4, 2, 6, 'Y'); }
  const cx = x + 2 + Math.floor(t * 2) % (w + 8) - 8; for (const [dx, dy, cw] of [[0, 2, 7], [2, 0, 3]]) { const a = Math.max(x + 2, cx + dx), b = Math.min(x + w - 2, cx + dx + cw); if (b > a) rect(c, a, y + 5 + dy, b - a, 2, 'w'); }
  rect(c, x + 2, y + h - 8, w - 4, 6, 'g'); rect(c, x + 2, y + h - 6, w - 4, 4, 'G');
  rect(c, x + Math.floor(w / 2) - 1, y + 2, 2, h - 4, 'N'); rect(c, x + 2, y + Math.floor(h / 2) - 1, w - 4, 2, 'N'); rect(c, x - 2, y + h, w + 4, 2, 'n');
}
// an empty place for a worker / thing: a dotted outline with a "?"
function pEmpty(c, x, y, col) {
  for (let yy = y - 16; yy < y; yy += 2) { px(c, x - 6, yy, col); px(c, x + 6, yy, col); }
  rect(c, x - 1, y - 11, 2, 4, col); rect(c, x - 1, y - 5, 2, 2, col);
}

// ---------- the restaurant kitchen ----------
const PK_STAGE = [14, 66], PK_CREW = [[20, 150], [50, 150], [80, 150], [35, 182], [65, 182]];
function drawKitchen() {
  const c = kitX, t = RS.t;
  rect(c, 0, 0, PW, 100, '#f6c453'); for (let x = 0; x < PW; x += 8) rect(c, x, 0, 4, 100, '#f2b93e');
  for (let x = 0; x < PW; x++) px(c, x, 40 + Math.round(Math.sin(x / 20 * Math.PI) * 1.5), 'k');   // string lights
  for (let k = 0, x = 4; x < PW; x += 10, k++) { const on = (Math.floor(t * 3) + k) % 4 !== 0; rect(c, x, 41 + Math.round(Math.sin(x / 20 * Math.PI) * 1.5), 2, 3, on ? ['r', 'Y', 'g', 'c', 'm', 'o'][k % 6] : 'S'); }
  pWindow(c, 2, 50, 20, 26, t, true); pWindow(c, 78, 50, 20, 26, t + 7, false);
  for (const hx of [30, 70]) { rect(c, hx, 46, 1, 5, 'k'); rect(c, hx - 4, 51, 9, 7, 'o'); rect(c, hx - 3, 52, 7, 5, 'n'); rect(c, hx - 2, 52, 2, 2, 'y'); }   // hanging pans
  for (let y = 100; y < 112; y += 4) for (let x = 0; x < PW; x += 4) rect(c, x, y, 4, 4, ((x + y) / 4) % 2 ? '#3aa89a' : '#2f8f83');
  rect(c, 0, 99, PW, 1, 'n');
  for (const [x0, cols] of [[2, 'rgb'], [77, 'Ycp']]) { rect(c, x0, 96, 21, 1, 'N'); for (let k = 0; k < 3; k++) { rect(c, x0 + 1 + k * 7, 91, 5, 5, cols[k]); rect(c, x0 + 2 + k * 7, 90, 3, 1, 'l'); rect(c, x0 + 2 + k * 7, 92, 1, 2, 'w'); } }   // jars
  // red counter with a black stove in the middle
  rect(c, 0, 112, PW, 12, '#e43b44'); rect(c, 0, 112, PW, 1, 'w'); rect(c, 0, 113, PW, 1, 'R');
  for (const x of [3, 79]) { rect(c, x, 115, 18, 7, 'R'); rect(c, x + 1, 116, 16, 5, 'r'); rect(c, x + 8, 118, 2, 1, 'Y'); }
  rect(c, 34, 112, 32, 12, 'k'); rect(c, 37, 115, 26, 7, '#111111'); rect(c, 37, 115, 26, 1, 's');
  for (let k = 0; k < 4; k++) rect(c, 38 + k * 7, 113, 3, 1, ['r', 'Y', 'g', 'c'][k]);
  if (RS.phase === 'cook') for (let k = 0; k < 4; k++) rect(c, 41 + k * 5, PK_STAGE[1] + GROUND - 1, 3, 1 + ((RS.f + k) % 2), k % 2 ? 'o' : 'y');
  for (let y = 124; y < PH; y += 6) for (let x = 0; x < PW; x += 6) rect(c, x, y, 6, 6, ((x + y) / 6) % 2 ? '#f2e6cc' : '#d94a4a');
  drawStage(); c.drawImage(stageC, PK_STAGE[0], PK_STAGE[1]);
  const staff = restStaff();
  PK_CREW.forEach(([x, y], k) => {
    const th = staff[k]; rect(c, x - 9, y, 18, 1, 'rgba(0, 0, 0, 0.35)');
    if (!th) { pEmpty(c, x, y, '#8a5a3a'); return; }
    let p = { y: Math.floor(RS.t * 2 + k) % 2 ? -1 : 0 };
    if (RS.phase === 'cook') p = ACTS.bounce((RS.f + k * 2) % 8);
    else if (RS.phase === 'done' || RS.phase === 'show') p = ACTS.dance((Math.floor(RS.t * 6) + k) % 8);
    drawSpr(c, th.spr, x + (p.x || 0), y + (p.y || 0), p);
  });
}

// ---------- the resort beach ----------
const PB_BEDS = [[18, 126], [50, 126], [82, 126], [34, 154], [66, 154]], PB_EVO = [14, 42];
function drawBeach() {
  const c = beachX, t = EV.t;
  const sky = ['#2f8fd6', '#3b9be0', '#4aa8e6', '#5bb6ec', '#6cc3f0', '#7fd0f4', '#93dcf7', '#a8e4fa'];
  for (let k = 0; k < 8; k++) rect(c, 0, k * 12, PW, 12, sky[k]);
  rect(c, 68, 48, 14, 14, 'Y'); rect(c, 65, 51, 20, 8, 'Y'); rect(c, 71, 45, 8, 20, 'Y'); rect(c, 70, 50, 4, 4, 'w');
  for (const [cx0, cy, sp] of [[10, 58, 1.5], [60, 74, 1], [30, 46, 2]]) { const cx = ((cx0 + t * sp) % (PW + 30)) - 20; rect(c, cx, cy, 16, 3, 'w'); rect(c, cx + 3, cy - 2, 8, 2, 'w'); rect(c, cx + 2, cy + 3, 12, 1, 'l'); }
  rect(c, 0, 84, PW, 16, '#0099db'); rect(c, 0, 84, PW, 2, '#2ce8f5');
  for (let k = 0; k < 10; k++) { const wx = (k * 23 + Math.floor(t * 6)) % PW, wy = 87 + (k * 5) % 11; rect(c, wx, wy, 5, 1, 'w'); }
  rect(c, 0, 100, PW, PH - 100, '#f2d08a'); rect(c, 0, 100, PW, 1, 'w');
  for (let k = 0; k < 70; k++) px(c, Math.floor(hr(k, 1) * PW), 102 + Math.floor(hr(k, 2) * (PH - 102)), k % 3 ? '#d9b46e' : '#fff3c4');
  for (const [px0, dir] of [[3, 1], [97, -1]]) {   // palm trees at the water's edge
    for (let y = 0; y < 30; y++) rect(c, px0 + dir * Math.round(Math.sin(y / 30 * 1.4) * 5), 104 - y, 3, 1, y % 4 ? 'n' : 'N');
    const tx = px0 + dir * 5 + 1, ty = 74;
    for (let k = 0; k < 5; k++) { const a = -Math.PI + k * Math.PI / 4 + Math.sin(t + k) * 0.05; for (let d = 0; d < 12; d++) rect(c, tx + Math.cos(a) * d, ty + Math.sin(a) * d * 0.6 + d * d * 0.03, 2, 2, d % 3 ? 'g' : 'G'); }
    rect(c, tx - 1, ty, 3, 3, 'N');
  }
  PB_BEDS.forEach(([x, by], k) => {
    const b = SAVE.resort[k], cols = ['r', 'b', 'Y', 'g', 'p'][k];
    rect(c, x - 1, by - 22, 1, 22, 'l');
    for (let w = 0; w < 6; w++) rect(c, x - 2 - w * 2, by - 22 + w, 4 + w * 4, 1, w % 2 ? 'w' : cols);
    rect(c, x - 10, by - 3, 20, 3, 'w'); for (let s = 0; s < 20; s += 4) rect(c, x - 10 + s, by - 3, 2, 3, cols);
    rect(c, x - 9, by, 1, 3, 'S'); rect(c, x + 8, by, 1, 3, 'S'); rect(c, x - 10, by + 3, 20, 1, '#d9b46e');
    if (!b) return;
    const th = anyThing(b.name), bob = Math.floor(t + k) % 2 ? 0 : -1;
    drawSpr(c, th.spr, x, by - 3 + bob);
    if (bedReady(b)) { const up = Math.floor(t * 4) % 2; rect(c, x - 1, by - th.spr.h - 12 - up, 3, 6, 'Y'); rect(c, x - 1, by - th.spr.h - 5 - up, 3, 2, 'Y'); FX.sparkle(c, Math.floor(t * 8) % 8, x, by - 3, th.spr.h); }
    else FX.zz(c, Math.floor(t * 4) % 8, x, by - 3, th.spr.h);
  });
  if (EV.phase !== 'idle' && EV.phase !== 'done' || EV.phase === 'done' && eBanner.classList.contains('show')) {
    rect(c, 0, 0, PW, PH, 'rgba(0, 0, 0, 0.55)'); drawEvo(); c.drawImage(evoC, PB_EVO[0], PB_EVO[1]);
  }
}

// ---------- the fuse machine lab ----------
const PF_CH = [14, 52], PF_POD_X = [22, 50, 78], PF_POD_Y = 178;
function drawLab() {
  const c = labX, t = FU.t, busy = fuseBusy();
  rect(c, 0, 0, PW, PH, '#1d2440'); for (let x = 0; x < PW; x += 20) rect(c, x, 0, 1, 176, '#252e52');
  for (let x = 4; x < PW; x += 20) for (let y = 6; y < 170; y += 20) px(c, x, y, '#3a4570');
  rect(c, 0, 40, PW, 3, 'S'); rect(c, 0, 41, PW, 1, 's'); rect(c, 0, 172, PW, 2, 'S');
  for (let k = 0; k < 12; k++) { const on = (Math.floor(t * (busy ? 10 : 2)) + k) % 3 === 0; rect(c, 4 + k * 8, 45, 2, 2, on ? ['r', 'g', 'Y', 'c'][k % 4] : 'k'); }
  for (const sx0 of [27, 55]) { rect(c, sx0, 122, 18, 14, 'k'); rect(c, sx0 + 1, 123, 16, 12, '#0d3a1a');   // monitors with a wave
    for (let x = 0; x < 16; x++) px(c, sx0 + 1 + x, 129 + Math.round(Math.sin(x * 0.6 + t * (busy ? 12 : 3)) * (busy ? 4 : 1.5)), 'g'); }
  rect(c, 0, 176, PW, PH - 176, '#3a4570'); for (let x = 0; x < PW; x += 10) rect(c, x, 176, 1, PH - 176, '#2a3358'); rect(c, 0, 176, PW, 1, 's');
  const sh = busy && FU.phase === 'fuse' ? (FU.f % 2 ? 1 : -1) : 0, [cx, cy] = PF_CH;
  rect(c, cx - 4 + sh, cy - 4, SW + 8, SH + 8, 'S'); rect(c, cx - 3 + sh, cy - 3, SW + 6, SH + 6, 's'); rect(c, cx + sh, cy, SW, SH, '#0d2a3a');
  for (let k = 0; k < 6; k++) px(c, cx - 2 + sh, cy + 4 + k * 9, busy ? (k + Math.floor(t * 12)) % 2 ? 'Y' : 'r' : 'Y');
  drawFuseStage(); c.drawImage(fuseC, cx + sh, cy);
  rect(c, cx + 3 + sh, cy + 3, 2, SH - 10, 'rgba(255, 255, 255, 0.25)'); rect(c, cx + 7 + sh, cy + 3, 1, SH - 20, 'rgba(255, 255, 255, 0.15)');
  const picked = busy ? [] : fusePicked(), top = cy + SH + 4;
  PF_POD_X.forEach((x, k) => {
    rect(c, x - 1, top, 3, PF_POD_Y - top - 6, 'S'); rect(c, x, top, 1, PF_POD_Y - top - 6, busy ? 'c' : 's');
    if (busy && FU.phase === 'fuse') for (let y = top; y < PF_POD_Y - 6; y++) if ((y + FU.f * 2) % 5 === 0) px(c, x, y, 'w');
    rect(c, x - 10, PF_POD_Y - 6, 20, 4, 'S'); rect(c, x - 9, PF_POD_Y - 6, 18, 2, busy ? 'c' : 'p'); rect(c, x - 11, PF_POD_Y - 2, 22, 2, 'k');
    const th = picked[k];
    if (th) drawSpr(c, th.spr, x, PF_POD_Y - 6 + (Math.floor(t * 2 + k) % 2 ? 0 : -1));
    else if (!busy) pEmpty(c, x, PF_POD_Y - 6, '#555555');
  });
}

// ---------- the mutation lab ----------
const PM_VAT = [14, 50];
function drawMutLab() {
  const c = mlabX, t = MU.t, busy = mutBusy(), sp = busy ? 4 : 1;
  rect(c, 0, 0, PW, PH, '#efe3ff');
  for (let x = 0; x < PW; x += 8) rect(c, x, 0, 1, 180, '#dccbf5');
  for (let y = 0; y < 180; y += 8) rect(c, 0, y, PW, 1, '#dccbf5');
  for (let y = 180; y < PH; y += 4) for (let x = 0; x < PW; x += 4) rect(c, x, y, 4, 4, ((x + y) / 4) % 2 ? '#ffd6e8' : '#fff4b0');
  rect(c, 0, 180, PW, 1, '#c9a0dc');
  // DNA poster, radiation sign and lab coat on the wall under the vat
  rect(c, 3, 116, 14, 30, '#ffffff'); rect(c, 4, 117, 12, 28, '#1d2b53');
  for (let y = 0; y < 26; y++) {
    const a = y * 0.45 + t * sp, x1 = 10 + Math.round(Math.sin(a) * 4), x2 = 10 - Math.round(Math.sin(a) * 4);
    px(c, x1, 118 + y, '#ff77a8'); px(c, x2, 118 + y, '#29adff');
    if (y % 3 === 0) for (let x = Math.min(x1, x2) + 1; x < Math.max(x1, x2); x++) px(c, x, 118 + y, ['#fee761', '#63c74d', '#ff8cf0', '#2ce8f5'][(y / 3) % 4]);
  }
  rect(c, 84, 116, 11, 11, '#222034'); rect(c, 85, 117, 9, 9, '#fee761');
  rect(c, 89, 121, 1, 1, '#222034'); rect(c, 86, 118, 3, 2, '#222034'); rect(c, 91, 118, 3, 2, '#222034'); rect(c, 88, 123, 3, 2, '#222034');
  // shelves: rainbow flasks and specimen jars
  rect(c, 21, 140, 24, 2, '#a0522d'); rect(c, 21, 142, 24, 1, '#6b3a1e');
  ['#e43b44', '#b55088'].forEach((col, k) => mutFlask(c, 27 + k * 11, 138, col, t * sp, k));
  rect(c, 52, 140, 28, 2, '#a0522d'); rect(c, 52, 142, 28, 1, '#6b3a1e');
  [['#b8f5c8', 0], ['#ffd0f0', 1], ['#d0f0ff', 2]].forEach(([col, k]) => {
    const x = 53 + k * 9, bob = Math.round(Math.sin(t * 2 + k)), y0 = 127;
    rect(c, x, y0, 8, 13, '#ffffff'); rect(c, x + 1, y0 + 1, 6, 12, col); rect(c, x - 1, y0 - 1, 10, 2, '#8b9bb4');
    if (k === 0) { rect(c, x + 2, y0 + 4 + bob, 4, 4, '#ffffff'); rect(c, x + 2, y0 + 5 + bob, 3, 2, '#29adff'); px(c, x + 3, y0 + 5 + bob, '#000000'); }
    if (k === 1) for (let y = 0; y < 8; y++) px(c, x + 4 + Math.round(Math.sin(y + t * 3) * 1.5), y0 + 3 + y + bob, '#b55088');
    if (k === 2) { rect(c, x + 2, y0 + 5 + bob, 4, 4, '#63c74d'); px(c, x + 2, y0 + 6 + bob, '#000000'); px(c, x + 4, y0 + 6 + bob, '#000000'); }
  });
  // left bench: test tubes and a microscope; right bench: centrifuge, control panel and the Tesla coil
  rect(c, 0, 160, 46, 3, '#c08040'); rect(c, 0, 163, 46, 17, '#8b5a2b'); rect(c, 3, 165, 18, 12, '#6b3a1e'); rect(c, 24, 165, 19, 12, '#6b3a1e'); px(c, 12, 170, '#fee761'); px(c, 33, 170, '#fee761');
  rect(c, 3, 156, 22, 2, '#5a6988');
  ['#ff77a8', '#63c74d', '#29adff', '#fee761', '#d77bff', '#f77622', '#2ce8f5'].forEach((col, k) => { const x = 4 + k * 3, lvl = 3 + Math.round(Math.sin(t * sp + k) * (busy ? 2 : 0.5)); rect(c, x, 149, 2, 9, '#e8f4ff'); rect(c, x, 158 - lvl, 2, lvl, col); });
  rect(c, 30, 157, 9, 3, '#3a4570'); rect(c, 33, 148, 3, 9, '#5a6988'); rect(c, 31, 146, 4, 3, '#222034'); rect(c, 35, 151, 4, 2, '#8b9bb4'); px(c, 31, 145, '#2ce8f5');
  rect(c, 54, 160, 46, 3, '#c08040'); rect(c, 54, 163, 46, 17, '#8b5a2b'); rect(c, 57, 165, 16, 12, '#6b3a1e'); px(c, 65, 170, '#fee761');
  rect(c, 56, 151, 13, 9, '#8b9bb4'); rect(c, 57, 150, 11, 2, '#c0cbdc');
  for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2 + t * (busy ? 14 : 3); px(c, Math.round(62 + Math.cos(a) * 4), Math.round(155 + Math.sin(a) * 2), ['#e43b44', '#63c74d', '#29adff', '#fee761'][k]); }
  rect(c, 71, 149, 11, 11, '#3a4570');
  for (let k = 0; k < 9; k++) { const on = (Math.floor(t * (busy ? 9 : 2)) + k * 2) % 3 === 0; rect(c, 72 + (k % 3) * 3, 150 + Math.floor(k / 3) * 3, 2, 2, on ? ['#e43b44', '#63c74d', '#fee761', '#2ce8f5'][k % 4] : '#1d2440'); }
  rect(c, 87, 140, 5, 20, '#c08040'); for (let y = 141; y < 159; y += 2) rect(c, 86, y, 7, 1, '#f77622');
  rect(c, 84, 134, 11, 6, '#c0cbdc'); rect(c, 86, 133, 7, 1, '#ffffff');
  if (busy || Math.floor(t * 3) % 4 === 0) for (let k = 0; k < (busy ? 3 : 1); k++) {
    let x = 89, y = 134; for (let s = 0; s < 6; s++) { x += Math.round((hr(Math.floor(t * 20), k * 7 + s) - 0.5) * 4); y -= 1 + Math.round(hr(k, s + Math.floor(t * 20)) * 2); px(c, x, y, k % 2 ? '#d77bff' : '#ffffff'); }
  }
  // the big glowing vat with pipes to the ceiling
  const [vx, vy] = PM_VAT, sh = MU.phase === 'zap' ? (MU.f % 2 ? 1 : -1) : 0;
  for (const x of [vx + 10, vx + SW - 12]) { rect(c, x, 0, 3, vy, '#8b9bb4'); rect(c, x + 1, 0, 1, vy, '#c0cbdc'); if (busy) px(c, x + 1, (Math.floor(t * 20) + x) % vy, '#63c74d'); }
  rect(c, vx - 4 + sh, vy - 3, SW + 8, 4, '#5a6988'); rect(c, vx - 4 + sh, vy + SH - 1, SW + 8, 6, '#5a6988'); rect(c, vx - 3 + sh, vy + SH, SW + 6, 1, '#8b9bb4');
  for (let k = 0; k < 7; k++) px(c, vx + 4 + k * 10 + sh, vy + SH + 2, (Math.floor(t * (busy ? 10 : 2)) + k) % 2 ? '#63c74d' : '#fee761');
  const glow = busy ? (Math.floor(t * 10) % 2 ? '#2fbf55' : '#3ee86a') : '#2fbf55';
  rect(c, vx + sh, vy + 1, SW, SH - 2, glow); rect(c, vx + sh, vy + 1, SW, 3, '#7dff9a');
  for (let k = 0; k < (busy ? 16 : 7); k++) { const bx = vx + 3 + Math.floor(hr(k, 2) * (SW - 6)), by = vy + SH - 3 - ((hr(2, k) * SH + t * (busy ? 30 : 8) * (1 + hr(k, 9))) % (SH - 5)); px(c, bx + sh, Math.round(by), '#c8ffd8'); }
  drawMutStage(); c.drawImage(mutC, vx + sh, vy);
  rect(c, vx + 3 + sh, vy + 5, 2, SH - 12, 'rgba(255, 255, 255, 0.35)'); rect(c, vx + 7 + sh, vy + 5, 1, SH - 22, 'rgba(255, 255, 255, 0.2)');
  rect(c, vx - 2 + sh, vy + 1, 2, SH - 2, '#8b9bb4'); rect(c, vx + SW + sh, vy + 1, 2, SH - 2, '#8b9bb4');
}

// ---------- the Pineapple factory ----------
const PP_SHOP = 60, PP_CUST_Y = 114, PP_CREW = [[20, 132], [50, 132], [80, 132], [35, 158], [65, 158]];
function drawFactory() {
  const c = fabX, t = FC.t, F = fa(), staff = factStaff(), left = factLeft();
  rect(c, 0, 0, PW, 96, '#eef1f6'); for (let x = 0; x < PW; x += 16) rect(c, x, 0, 1, 96, '#dde3ec');
  rect(c, 0, 40, PW, 2, '#c0cbdc'); rect(c, 0, 94, PW, 2, '#c0cbdc');
  rect(c, 52, 46, 44, 22, 'S'); rect(c, 53, 47, 42, 20, '#7fd4f5'); rect(c, 53, 60, 42, 7, '#a8e4fa'); rect(c, 73, 47, 1, 20, 'S');   // glass front
  const cx = 53 + Math.floor(t * 3) % 48 - 6; if (cx > 52 && cx < 88) { rect(c, cx, 51, 8, 2, 'w'); rect(c, cx + 2, 50, 4, 1, 'w'); }
  drawPineLogo(c, 22, 46);
  // the machine's progress bar on the wall
  rect(c, 6, 80, 88, 4, 'k'); rect(c, 7, 81, 86, 2, '#333c5a');
  if (left !== null) rect(c, 7, 81, Math.round((1 - left / factTime()) * 86), 2, 'g'); else if (staff.length >= FCREW_N && Math.floor(t * 2) % 2) rect(c, 7, 81, 86, 2, 'r');
  rect(c, 0, 96, PW, PH - 96, '#d0d6e0'); for (let x = 0; x < PW; x += 12) rect(c, x, 96, 1, PH - 96, '#c0c8d4');
  // the counter: the gadget waits on it, the customer comes in from the right
  rect(c, PP_SHOP - 18, 98, 36, 12, 'w'); rect(c, PP_SHOP - 18, 98, 36, 2, 's'); rect(c, PP_SHOP - 18, 109, 36, 1, 'l'); px(c, PP_SHOP, 102, 'g'); rect(c, PP_SHOP - 1, 103, 3, 3, 'Y');
  if (F.stock.length && FC.phase !== 'show') { const g = GADGET_BY[F.stock[0]]; drawSpr(c, g.spr, PP_SHOP, 98 - (Math.floor(t * 2) % 2)); if (Math.floor(t * 3) % 3 === 0) FX.sparkle(c, Math.floor(t * 8) % 8, PP_SHOP, 98, g.spr.h); }
  const cu = FC.cust;
  if (cu) {
    const x = Math.round(cu.x - 60), bob = cu.state === 'wait' ? (Math.floor(t * 3) % 2 ? -1 : 0) : Math.floor(t * 8) % 2 ? -1 : 0;
    drawSpr(c, cu.spr, x, PP_CUST_Y + bob, { flip: cu.state !== 'out' });
    if (cu.state === 'wait' && FC.phase !== 'show') {
      const g = GADGET_BY[cu.want], by = PP_CUST_Y - cu.spr.h - 3, bw = Math.max(16, g.spr.w + 4), bh = g.spr.h + 4, bx = Math.min(PW - 2 - bw / 2, x);
      rect(c, bx - bw / 2, by - bh, bw, bh, 'w'); rect(c, bx - bw / 2, by - bh, bw, 1, 'l'); rect(c, x - 1, by, 3, 2, 'w');
      drawSpr(c, g.spr, Math.round(bx), by - 2);
    }
  }
  // two assembly lines with the workers behind them; the gadget being made rides the top belt, then the bottom one
  for (const [by, x0, x1] of [[136, 4, 96], [162, 18, 82]]) {
    rect(c, x0, by, x1 - x0, 6, 'S'); rect(c, x0, by, x1 - x0, 1, 'k');
    for (let x = x0 + 2; x < x1 - 2; x += 6) rect(c, x + (left !== null ? Math.floor(t * 12) % 6 : 0) % 6, by + 2, 2, 2, 's');
    rect(c, x0 + 2, by + 6, 2, 8, 's'); rect(c, x1 - 4, by + 6, 2, 8, 's');
  }
  PP_CREW.forEach(([x, y], k) => {
    const th = staff[k];
    if (!th) { pEmpty(c, x, y, '#9aa4b8'); return; }
    const p = left !== null ? ACTS.bounce((Math.floor(t * 8) + k * 2) % 8) : { y: Math.floor(t * 2 + k) % 2 ? -1 : 0 };
    drawSpr(c, th.spr, x + (p.x || 0), y + (p.y || 0), p);
  });
  if (left !== null) {
    const p = 1 - left / factTime(), bx = p < 0.5 ? 4 + Math.round(p * 2 * 86) : 76 - Math.round((p - 0.5) * 2 * 58), by = p < 0.5 ? 131 : 157;
    rect(c, bx, by, 6, 5, 'w'); rect(c, bx, by, 6, 1, 'l'); px(c, bx + 2, by + 2, 'g'); px(c, bx + 2, by + 3, 'Y');
  }
  if (FC.phase === 'show' || FC.phase === 'done' && pBanner.classList.contains('show')) {   // the gadget show when it is sold
    const g = FC.sold, f = FC.phase === 'show' ? FC.f : FRAMES - 1, rising = f < RISE.length, i = f - RISE.length;
    drawRays(c, ROOM_RAYS[g.rarity], f + OPEN_N, 10, PP_SHOP - BOX_X, 88 - BOX_TOP);
    const p = rising ? { y: RISE[f] } : ACTS[g.act](i), x = PP_SHOP + (p.x || 0), y = 98 + (p.y || 0);
    drawSpr(c, g.spr, x, y, p); if (!rising && g.fx) FX[g.fx](c, i, x, y, Math.round(g.spr.h * (p.sy || 1)));
  }
}

// ---------- the gallery ----------
const PG_STANDS = [[27, 84], [73, 84], [50, 134]];
function drawGallery() {
  const c = galX, t = GA.t;
  rect(c, 0, 0, PW, 104, '#5a1a24'); for (let x = 3; x < PW; x += 8) rect(c, x, 5, 2, 92, '#4a141d');
  rect(c, 0, 0, PW, 4, '#2a0a10'); rect(c, 0, 4, PW, 1, '#feae34');
  rect(c, 0, 96, PW, 8, '#3a2418'); rect(c, 0, 96, PW, 1, '#feae34'); for (let x = 2; x < PW; x += 16) rect(c, x, 98, 12, 4, '#4a3020');
  const frame = (x, y, w, h) => { rect(c, x - 1, y - 1, w + 2, h + 2, '#feae34'); rect(c, x - 1, y + h, w + 2, 1, '#a0522d'); rect(c, x, y, w, h, '#000'); };
  frame(4, 48, 12, 10); rect(c, 4, 48, 12, 5, '#f77622'); rect(c, 4, 51, 12, 2, '#feae34'); rect(c, 8, 50, 4, 2, '#fee761'); rect(c, 4, 53, 12, 5, '#124e89'); rect(c, 6, 55, 3, 1, '#2ce8f5');
  frame(84, 48, 12, 10); rect(c, 84, 48, 12, 10, '#68386c'); rect(c, 87, 51, 6, 6, '#8b9bb4'); px(c, 87, 50, '#8b9bb4'); px(c, 92, 50, '#8b9bb4'); px(c, 88, 53, '#63c74d'); px(c, 91, 53, '#63c74d'); px(c, 89, 55, '#f6757a');
  frame(46, 66, 9, 9); rect(c, 46, 66, 9, 9, '#2ce8f5'); rect(c, 48, 69, 5, 6, '#feae34'); px(c, 49, 70, '#a0522d'); px(c, 51, 72, '#a0522d'); rect(c, 49, 67, 3, 2, '#3e8948');
  for (let y = 104; y < PH; y += 4) for (let x = 0; x < PW; x += 8) rect(c, x, y, 8, 4, ((x / 8 + (y - 104) / 4) % 2) ? '#a8a8b8' : '#d8d8e0');
  rect(c, 0, 104, PW, 1, '#8b9bb4');
  for (const x of [7, 93]) { rect(c, x - 4, 118, 8, 8, '#a0522d'); rect(c, x - 5, 117, 10, 2, '#c08040');
    for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.4 + Math.sin(t * 1.5 + k) * 0.05; for (let d = 2; d < 12; d++) px(c, x + Math.cos(a) * d, 117 + Math.sin(a) * d, d % 3 ? '#63c74d' : '#3e8948'); } }
  PG_STANDS.forEach(([x, top], k) => {
    const th = galThing(k), light = galLight(th);
    if (k < 2) { rect(c, x - 3, 0, 6, 3, '#222034'); rect(c, x - 2, 3, 4, 1, '#fee761'); }
    for (let y = k < 2 ? 4 : 62; y < top; y++) { const w = Math.round(3 + (y - (k < 2 ? 4 : 62)) * 0.25); rect(c, x - w, y, w * 2, 1, galHex(light, th ? 0.13 : 0.06)); }
    rect(c, x - 13, top - 1, 26, 3, galHex(light, th ? 0.35 : 0.15));
    rect(c, x - 11, top, 22, 3, '#ffffff'); rect(c, x - 11, top + 2, 22, 1, '#c0cbdc');
    rect(c, x - 8, top + 3, 16, 19, '#c0cbdc'); for (let g = -5; g <= 5; g += 5) rect(c, x + g, top + 3, 1, 19, '#8b9bb4'); rect(c, x + 7, top + 3, 1, 19, '#8b9bb4');
    rect(c, x - 11, top + 22, 22, 3, '#ffffff'); rect(c, x - 11, top + 24, 22, 1, '#8b9bb4');
    rect(c, x - 5, top + 8, 10, 4, '#feae34'); rect(c, x - 4, top + 9, 8, 2, '#fee761');
    if (th) { galDrawThing(k, th); c.drawImage(galC[k], BOX_X - 22, 0, 44, SH, x - 22, top - GROUND, 44, SH); }
    else if (Math.floor(t * 2) % 2) { rect(c, x - 1, top - 9, 3, 2, '#c0cbdc'); rect(c, x + 1, top - 7, 1, 2, '#c0cbdc'); px(c, x, top - 5, '#c0cbdc'); px(c, x, top - 3, '#c0cbdc'); }
  });
  // the ceiling lamp of the front stand hangs lower, on a chain
  rect(c, 50, 0, 1, 58, '#feae34'); rect(c, 47, 58, 7, 3, '#222034'); rect(c, 48, 61, 5, 1, '#fee761');
}
// tap a stand in the tall gallery (the picture is scaled to fill the screen: object-fit cover)
function pCanvasXY(cv, e, w, h) {
  const r = cv.getBoundingClientRect(), k = Math.max(r.width / w, r.height / h);
  return [(e.clientX - r.left - (r.width - w * k) / 2) / k, (e.clientY - r.top - (r.height - h * k) / 2) / k];
}
document.getElementById('galWrap').addEventListener('click', e => {
  if (e.target !== document.getElementById('gal')) return;
  e.stopPropagation();
  const [x, y] = pCanvasXY(e.target, e, PW, PH), k = PG_STANDS.findIndex(([sx, top]) => Math.abs(x - sx) < 16 && y > top - 34 && y < top + 26);
  if (k >= 0) galPickOpen(k);
}, true);
