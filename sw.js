// Service worker of the phone version: keeps a copy of every file on the phone, so the game opens offline and
// works as an app on the home screen. tools/phone.js fills in VERSION and FILES; a new version replaces the old copy.
const VERSION = 'mxuinnjb', FILES = ["./","index.html","style.css","phone.css","places.js","phone.js","privacy.html","support.html","manifest.webmanifest","icon-192.png","icon-512.png","apple-touch-icon.png","js/sound.js","js/sprites.js","js/things.js","js/more-things.js","js/weird-things.js","js/deep-things.js","js/random-things.js","js/silly-things.js","js/wild-things.js","js/mythic-things.js","js/super-things.js","js/food-fx.js","js/dishes.js","js/more-dishes.js","js/weird-dishes.js","js/super-dishes.js","js/gadgets.js","js/evos-first.js","js/evos-more.js","js/evos-weird.js","js/evos-deep.js","js/evos-random.js","js/evos-silly.js","js/evos-wild.js","js/evos-mythic.js","js/evos-super.js","js/evolve.js","js/fused.js","js/room.js","js/game.js","js/trade.js","js/custom.js","js/mutations.js","js/mutate.js","js/restaurant.js","js/resort.js","js/daily.js","js/fuse.js","js/factory.js","js/gallery.js","js/unlock.js","js/title.js"], CACHE = 'open-the-present-' + VERSION;
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// network first (so a new version shows up at once), the saved copy when there is no internet
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
    .catch(() => caches.match(e.request, { ignoreSearch: true })));
});
