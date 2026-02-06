const CACHE_NAME = 'bunny-hop-v1';

const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './style.css',
  './js/game.js',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

// Add sprite files dynamically
const SPRITE_FILES = [
  'bunny-idle.png', 'bunny-run1.png', 'bunny-run2.png', 'bunny-jump.png',
  'mouse-walk1.png', 'mouse-walk2.png', 'star.png', 'heart.png',
  'tile-grass.png', 'tile-dirt.png', 'tile-cloud.png',
  'bg-cloud1.png', 'bg-cloud2.png', 'bg-hill.png', 'bg-flower1.png',
  'bg-flower2.png', 'bg-bush.png', 'goal-flag.png', 'goal-house.png'
];

const ALL_ASSETS = [
  ...ASSETS_TO_CACHE,
  ...SPRITE_FILES.map(f => `./assets/sprites/${f}`)
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => {
      // Cache core files first, sprites may not exist yet
      return cache.addAll(ASSETS_TO_CACHE).then(() => {
        // Try to cache sprites but don't fail if they don't exist
        return Promise.allSettled(
          SPRITE_FILES.map(f =>
            cache.add(`./assets/sprites/${f}`).catch(() => {})
          )
        );
      });
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request).then(cached => {
      return cached || fetch(event.request).then(response => {
        // Cache new requests dynamically
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
        }
        return response;
      }).catch(() => {
        // Return offline fallback for navigation requests
        if (event.request.mode === 'navigate') {
          return caches.match('./index.html');
        }
      });
    })
  );
});
