// PHONE VERSION (user, 2026-12-19): only in the phone build (node tools/phone.js -> dist/phone), loaded after all the
// game's scripts. The game itself is the same; this file only changes how it is used on a phone:
// - the long column of place buttons moves into a bottom bar: COLLECTION, PLACES (a sheet with big tiles), MORE
//   (sound, room, fullscreen, menu). The buttons keep their ids, so locks, "ready!" texts and clicks still work.
// - "Click" becomes "Tap" in the hint, no zooming by double-tap or pinch.
// - the service worker (sw.js) keeps a copy on the phone, so it also plays offline and works as a home-screen app.
(function () {
  const $ = id => document.getElementById(id);
  document.documentElement.classList.add('phone');

  // ---------- sheets: a dark panel from the bottom with big buttons ----------
  const sheets = [];
  function makeSheet(id, title, ids) {
    const s = document.createElement('div'), box = document.createElement('div'), h = document.createElement('h2'), grid = document.createElement('div'), x = document.createElement('button');
    s.id = id; s.className = 'psheet'; box.className = 'psbox'; grid.className = 'psgrid'; h.textContent = title;
    x.className = 'psclose'; x.textContent = 'CLOSE';
    for (const i of ids) { const b = $(i); if (b) grid.appendChild(b); }
    box.appendChild(h); box.appendChild(grid); box.appendChild(x); s.appendChild(box); document.body.appendChild(s);
    s.addEventListener('click', e => { if (e.target === s || e.target === x) { e.stopPropagation(); closeSheets(); } });
    grid.addEventListener('click', () => setTimeout(closeSheets, 0), true);   // a place was chosen: the sheet goes away
    sheets.push(s); return s;
  }
  function closeSheets() { for (const s of sheets) s.classList.remove('show'); }
  function openSheet(s) { closeSheets(); s.classList.add('show'); if (typeof sfx === 'function') { audioOn(); sfx('click'); } }

  const places = makeSheet('placesSheet', 'PLACES', ['restBtn', 'resortBtn', 'galBtn', 'fuseBtn', 'mutBtn', 'factBtn', 'tradeBtn', 'customBtn']);
  const more = makeSheet('moreSheet', 'MORE', ['mute', 'roomBtn', 'fullBtn', 'menuBtn']);

  // ---------- the bottom bar ----------
  const bar = document.createElement('div'); bar.id = 'phoneBar';
  const placesBtn = document.createElement('button'), moreBtn = document.createElement('button');
  placesBtn.id = 'placesBtn'; placesBtn.textContent = 'PLACES'; moreBtn.id = 'moreBtn'; moreBtn.textContent = 'MORE';
  const col = $('colBtn'); if (col) bar.appendChild(col);
  bar.appendChild(placesBtn); bar.appendChild(moreBtn); document.body.appendChild(bar);
  placesBtn.addEventListener('click', e => { e.stopPropagation(); openSheet(places); });
  moreBtn.addEventListener('click', e => { e.stopPropagation(); openSheet(more); });
  // PLACES glows when something is waiting in there (an evolution, a gadget, a lock you can open)
  setInterval(() => {
    const busy = [...places.querySelectorAll('button')].some(b => b.classList.contains('ready') || b.classList.contains('canUnlock'));
    placesBtn.classList.toggle('alert', busy);
  }, 1000);

  // ---------- FULLSCREEN (user, 2026-12-19) ----------
  // Android: the FULL button and START go full screen (and keep the phone upright). iPhone browsers cannot do that for
  // a web page: there the button explains Add to Home Screen, which opens the game full screen with its own icon.
  // Already opened from the home screen = full screen: the button goes away.
  // It STAYS full screen (user): once chosen it is remembered (FULL_KEY), and when the phone drops out of full screen
  // (a place, the back gesture, the phone locking), the next tap anywhere brings it back. EXIT FULL forgets it.
  const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || navigator.standalone;
  const de = document.documentElement, canFull = !!(de.requestFullscreen || de.webkitRequestFullscreen);
  const iPhone = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  const full = $('fullBtn'), FULL_KEY = 'openthepresent-full';
  let wantFull = false; try { wantFull = localStorage.getItem(FULL_KEY) === '1'; } catch (e) {}
  function rememberFull(on) { wantFull = on; try { if (on) localStorage.setItem(FULL_KEY, '1'); else localStorage.removeItem(FULL_KEY); } catch (e) {} }
  function goFull() {
    if (standalone || isFull()) return;
    if (canFull) { rememberFull(true); toggleFull(); setTimeout(() => { try { screen.orientation.lock('portrait').catch(() => {}); } catch (e) {} }, 300); return; }
    lockInfo('FULL SCREEN', iPhone
      ? ['On an iPhone the game goes full screen like a real app:', '1. Tap the Share button (the square with the arrow) at the bottom of Safari.', '2. Tap "Add to Home Screen", then "Add".', '3. Open the game with its present icon on your home screen. No browser bars!']
      : ['Your browser cannot show this page full screen.', 'Open the browser menu and choose "Add to Home screen" or "Install app", then open the game from its icon.']);
  }
  if (full) {
    if (standalone) full.style.display = 'none';
    else {
      full.textContent = 'FULL'; bar.insertBefore(full, moreBtn);   // in the bottom bar, always easy to find
      full.addEventListener('click', e => { if (!canFull) { e.stopImmediatePropagation(); goFull(); } else rememberFull(!isFull()); }, true);
      document.addEventListener('fullscreenchange', () => { full.textContent = isFull() ? 'EXIT FULL' : 'FULL'; });
      document.addEventListener('webkitfullscreenchange', () => { full.textContent = isFull() ? 'EXIT FULL' : 'FULL'; });
    }
  }
  // tapping START (or the present on the title) also goes full screen where the phone allows it
  // and when full screen was chosen but got lost, the next tap anywhere goes back to it (a tap is needed: browsers only allow it then)
  window.addEventListener('pointerup', e => { if (wantFull && canFull && !standalone && !isFull() && e.target !== full) goFull(); }, true);
  for (const id of ['startBtn', 'titleC']) { const el = $(id); if (el) el.addEventListener('click', () => { if (canFull) goFull(); }); }

  // ---------- touch words and no zooming ----------
  // every text on the page: "Click" becomes "Tap" (hints, place messages, boxes), also texts the game writes later
  const tapText = n => { if (n.nodeType === 3) { if (/[Cc]lick/.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/Click/g, 'Tap').replace(/click/g, 'tap'); }
    else if (n.nodeType === 1 && !/^(SCRIPT|STYLE|CANVAS)$/.test(n.tagName)) for (const c of n.childNodes) tapText(c); };
  if (window.MutationObserver) new MutationObserver(ms => { for (const m of ms) { tapText(m.target); for (const n of m.addedNodes) tapText(n); } })
    .observe(document.body, { childList: true, characterData: true, subtree: true });
  tapText(document.body);
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('dblclick', e => e.preventDefault());

  // ---------- works offline and as a home-screen app ----------
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  window.dispatchEvent(new Event('resize'));   // the pictures size themselves for the phone layout
})();
