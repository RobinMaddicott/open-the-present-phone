// The cozy living room behind the present (user's choice, 2026-12-15): striped wallpaper, a window with falling
// snow, a crackling fireplace, a twinkling tree and a rug that the present stands on. Drawn live about 8 times a
// second on the canvas #room, with pixels exactly as big as the present's pixels (sizeScreen in game.js calls
// roomSize with its zoom). The present pictures are see-through, so the room shows behind them.
// On/off: ROOM button or G key, saved as SAVE.room (on unless it is false). Off = plain black, like before.
const roomBox = document.getElementById('roomBox'), roomCv = document.getElementById('room'), roomX = roomCv.getContext('2d');
const roomBtn = document.getElementById('roomBtn');
let roomW = SW, roomH = SH, roomF = -1, roomT = 0, roomRay = '';
const ROOM_RAYS = { uncommon: '#63c74d', rare: '#2ce8f5', epic: '#d77bff', legendary: '#fee761', mythic: ['#e43b44', '#feae34', '#63c74d', '#0099db', '#b55088'],
  super: ['#fee761', '#ffffff', '#feae34', '#ffffff'], custom: ['#ffffff', '#e43b44', '#2ce8f5', '#fee761', '#b55088'],
  fused: ['#ff8cf0', '#2ce8f5', '#fee761'], mutant: ['#7dff5a', '#fee761', '#7dff5a', '#d77bff'] };

function roomOn() { return SAVE.room !== false; }
function roomRnd(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }   // fixed random 0..1
function roomEllipse(c, x, y, rx, ry, col) {
  for (let dy = -Math.floor(ry); dy <= Math.floor(ry); dy++) {
    const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (dy / ry) * (dy / ry))));
    rect(c, x - w, y + dy, w * 2 + 1, 1, col);
  }
}

// the room is a bit bigger than the screen, with the present exactly in its middle (even margins: the pixels line up)
function roomSize(k) {
  const W = window.innerWidth || 1280, H = window.innerHeight || 720;
  roomW = SW + 2 * Math.ceil((W / k - SW) / 2 + 1); roomH = SH + 2 * Math.ceil((H / k - SH) / 2 + 1);
  roomCv.width = roomW; roomCv.height = roomH;
  roomCv.style.width = roomW * k + 'px'; roomCv.style.height = roomH * k + 'px';
  drawRoom();
}

function drawRoom() {
  const c = roomX, f = Math.max(0, roomF), ox = (roomW - SW) / 2, oy = (roomH - SH) / 2;
  const cx = ox + BOX_X, gy = oy + GROUND, floorY = gy - 12;

  // wall: striped wallpaper with little dots, a border at the top, wooden panels at the bottom
  rect(c, 0, 0, roomW, floorY, '#5c2b3a');
  for (let x = 0; x < roomW; x += 6) rect(c, x, 0, 2, floorY, '#68323f');
  for (let x = 3; x < roomW; x += 6) for (let y = 7; y < floorY - 12; y += 6) px(c, x + 1, y, '#7d4250');
  rect(c, 0, 0, roomW, 3, '#3a1b26'); rect(c, 0, 3, roomW, 1, '#c8955a');
  rect(c, 0, floorY - 12, roomW, 1, '#c8955a'); rect(c, 0, floorY - 11, roomW, 11, '#6e4530');
  for (let x = 2; x < roomW; x += 14) { rect(c, x, floorY - 9, 10, 7, '#5e3a28'); rect(c, x, floorY - 9, 10, 1, '#7d5038'); }
  rect(c, 0, floorY - 1, roomW, 2, '#3b2418');

  // floor: wooden planks
  rect(c, 0, floorY + 1, roomW, roomH - floorY, '#8a5a3c');
  for (let y = floorY + 4, r = 0; y < roomH + 4; y += 4, r++) {
    rect(c, 0, y, roomW, 1, '#6e4530');
    for (let x = (r * 11) % 23; x < roomW; x += 23) rect(c, x, y - 3, 1, 3, '#6e4530');
  }

  // window with a snowy night outside, curtains on both sides
  const wx = Math.round(cx - 60), ww = 24, wh = 26, wy = floorY - 44;
  rect(c, wx - 9, wy - 5, ww + 18, 1, '#c8955a');
  rect(c, wx - 2, wy - 2, ww + 4, wh + 4, '#e9d8b4');
  rect(c, wx, wy, ww, wh, '#1b2a4a'); rect(c, wx, wy + wh - 10, ww, 10, '#24365c');
  rect(c, wx + 15, wy + 3, 4, 4, '#fee761'); rect(c, wx + 14, wy + 4, 1, 2, '#fee761'); rect(c, wx + 17, wy + 3, 2, 2, '#1b2a4a');
  rect(c, wx, wy + wh - 4, ww, 4, '#e8eef7'); rect(c, wx + 3, wy + wh - 6, 7, 2, '#e8eef7');
  for (let i = 0; i < 16; i++) {
    const sx = wx + Math.floor(roomRnd(i) * ww + (Math.floor(f / 5 + i) % 3 === 0 ? 1 : 0)) % ww;
    const sy = wy + Math.floor(roomRnd(i + 50) * wh + f * (0.4 + roomRnd(i + 99) * 0.6)) % (wh - 3);
    px(c, sx, sy, '#ffffff');
  }
  rect(c, wx + ww / 2 - 1, wy, 2, wh, '#e9d8b4'); rect(c, wx, wy + wh / 2 - 1, ww, 2, '#e9d8b4');
  rect(c, wx - 4, wy + wh + 2, ww + 8, 2, '#c8955a');
  for (const side of [wx - 8, wx + ww + 3]) {
    rect(c, side, wy - 4, 5, wh + 10, '#3e8948');
    rect(c, side + 1, wy - 4, 1, wh + 10, '#2f6b37'); rect(c, side + 3, wy - 4, 1, wh + 10, '#63c74d');
    rect(c, side, wy + 12, 5, 1, '#feae34');
  }

  // Christmas tree with twinkling lights, a star and presents under it
  const tx = Math.round(cx - 84), tb = floorY + 9, top = tb - 42;
  rect(c, tx - 2, tb - 5, 5, 5, '#743f39');
  for (let r = 0; r < 34; r++) {
    const hw = Math.round(1 + (r % 11) * 0.8 + Math.floor(r / 11) * 2.6), y = top + 3 + r;
    rect(c, tx - hw, y, hw * 2 + 1, 1, '#3e8948');
    px(c, tx - hw, y, '#63c74d'); rect(c, tx + 1, y, hw, 1, '#2f6b37');
  }
  const LIGHTS = ['#e43b44', '#feae34', '#0099db', '#f6757a', '#2ce8f5', '#ffffff'];
  for (let i = 0; i < 18; i++) {
    const r = 4 + Math.floor(roomRnd(i + 200) * 29), hw = Math.round(1 + (r % 11) * 0.8 + Math.floor(r / 11) * 2.6);
    const x = tx - hw + 1 + Math.floor(roomRnd(i + 300) * Math.max(1, hw * 2 - 1));
    if ((i * 5 + f) % 7 < 5) px(c, x, top + 3 + r, LIGHTS[(i + Math.floor(f / 4)) % LIGHTS.length]);
  }
  const star = f % 8 < 4 ? '#fee761' : '#ffffff';
  rect(c, tx - 1, top, 3, 3, star); px(c, tx, top - 1, star); px(c, tx - 2, top + 1, star); px(c, tx + 2, top + 1, star);
  rect(c, tx - 11, tb - 5, 7, 6, '#0099db'); rect(c, tx - 8, tb - 5, 1, 6, '#fee761'); rect(c, tx - 11, tb - 3, 7, 1, '#fee761');
  rect(c, tx + 4, tb - 6, 7, 7, '#b55088'); rect(c, tx + 7, tb - 6, 1, 7, '#ffffff'); rect(c, tx + 4, tb - 3, 7, 1, '#ffffff');

  // fireplace with a flickering fire, stockings, candles, a clock and a picture above it
  const fx0 = Math.round(cx + 40), fw = 34, fb = floorY + 3, ft = fb - 30;
  rect(c, fx0, ft, fw, fb - ft, '#9a4a3a');
  for (let y = ft + 2, r = 0; y < fb; y += 3, r++) {
    rect(c, fx0, y, fw, 1, '#7a3528');
    for (let x = fx0 + (r % 2) * 3; x < fx0 + fw; x += 6) rect(c, x, y - 2, 1, 2, '#7a3528');
  }
  rect(c, fx0 + 7, ft + 9, fw - 14, fb - ft - 9, '#120a08');
  rect(c, fx0 + 7, ft + 9, 2, 1, '#9a4a3a'); rect(c, fx0 + fw - 9, ft + 9, 2, 1, '#9a4a3a');
  rect(c, fx0 + 9, fb - 3, 16, 2, '#743f39'); rect(c, fx0 + 11, fb - 4, 12, 1, '#5e3a28');
  for (let i = 0; i < 16; i++) {
    const h = 2 + Math.floor(roomRnd(i * 13 + f * 7) * 9 * (1 - Math.abs(i - 7.5) / 10));
    for (let y = 0; y < h; y++) px(c, fx0 + 9 + i, fb - 4 - y, y > h * 0.7 ? '#e43b44' : y > h * 0.35 ? '#f77622' : '#fee761');
  }
  rect(c, fx0 - 2, fb, fw + 4, 2, '#5a6988'); rect(c, fx0 - 2, fb, fw + 4, 1, '#8b9bb4');
  rect(c, fx0 + 4, fb + 2, fw - 8, 1, f % 3 ? '#a86a40' : '#b87848');
  rect(c, fx0 - 3, ft - 2, fw + 6, 3, '#5e3a28'); rect(c, fx0 - 3, ft - 2, fw + 6, 1, '#8a5a3c');
  for (const [sx, col] of [[fx0 + 5, '#e43b44'], [fx0 + fw - 10, '#3e8948']]) {
    rect(c, sx, ft + 1, 4, 7, col); rect(c, sx - 2, ft + 6, 3, 3, col); rect(c, sx, ft + 1, 4, 2, '#ffffff');
  }
  for (const cxl of [fx0 + 1, fx0 + fw - 3]) {
    rect(c, cxl, ft - 6, 2, 4, '#e8eef7'); px(c, cxl + (f % 4 < 2 ? 0 : 1), ft - 7, '#fee761');
  }
  const ck = fx0 + fw / 2 - 3;
  rect(c, ck, ft - 8, 7, 6, '#c8955a'); rect(c, ck + 1, ft - 7, 5, 4, '#e9d8b4'); rect(c, ck + 3, ft - 6, 1, 2, '#222034'); px(c, ck + 4, ft - 5, '#222034');
  const pfx = fx0 + 8, pfy = ft - 23;
  rect(c, pfx, pfy, 18, 13, '#c8955a'); rect(c, pfx + 1, pfy + 1, 16, 11, '#0099db'); rect(c, pfx + 1, pfy + 8, 16, 4, '#63c74d');
  rect(c, pfx + 7, pfy + 5, 4, 4, '#e43b44'); rect(c, pfx + 8, pfy + 5, 1, 4, '#fee761'); rect(c, pfx + 7, pfy + 4, 4, 1, '#fee761');

  // floor lamp
  const lx = Math.round(cx + 88);
  rect(c, lx, floorY - 26, 1, 34, '#3b2418'); rect(c, lx - 3, floorY + 7, 7, 2, '#3b2418');
  rect(c, lx - 4, floorY - 33, 9, 2, '#feae34'); rect(c, lx - 5, floorY - 31, 11, 3, '#feae34'); rect(c, lx - 5, floorY - 28, 11, 1, '#fee761');

  // the rug the present stands on
  roomEllipse(c, cx, gy + 1, 34, 8, '#7a1f2b'); roomEllipse(c, cx, gy + 1, 31, 7, '#feae34');
  roomEllipse(c, cx, gy + 1, 29, 6, '#a22633'); roomEllipse(c, cx, gy + 1, 18, 3, '#c0463e');

  // the light rays of a rare thing coming out of the present (game.js presentRays), bright and see-through
  const ray = typeof presentRays === 'function' ? presentRays() : null;
  if (ray) {
    c.globalAlpha = 0.55;
    drawRays(c, ROOM_RAYS[ray.rarity], ray.f, 10, ox, oy); drawRays(c, ROOM_RAYS[ray.rarity], ray.f, 10, ox + 1, oy);
    c.globalAlpha = 1;
  }
}

// called from update (game.js); only draws while the present screen can be seen
function roomTick(dt) {
  if (!roomOn() || col.classList.contains('show')) return;
  if ((typeof restOpen === 'function' && restOpen()) || (typeof resortOpen === 'function' && resortOpen())) return;
  roomT += dt; const f = Math.floor(roomT * 8), r = typeof presentRays === 'function' ? JSON.stringify(presentRays()) : '';
  if (f !== roomF || r !== roomRay) { roomF = f; roomRay = r; drawRoom(); }
}
function roomShow() {
  roomBox.style.display = roomOn() ? '' : 'none';
  roomBtn.textContent = 'ROOM: ' + (roomOn() ? 'ON' : 'OFF');
  if (roomOn()) drawRoom();
}
function roomToggle() { SAVE.room = !roomOn(); save(); roomShow(); if (typeof showAgain === 'function') showAgain(); sfx('click'); }
function roomStart() { roomShow(); }
roomBtn.addEventListener('click', e => { e.stopPropagation(); roomToggle(); });
