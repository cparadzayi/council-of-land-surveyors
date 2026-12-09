// Service worker: offline support for the CLSZ site.
// Bump VERSION whenever any file changes so devices fetch the new copies.
const VERSION = 'clsz-v1';
const PRECACHE = [
  "./",
  "about.html",
  "become-a-surveyor.html",
  "conduct-and-complaints.html",
  "contact.html",
  "css/styles.css",
  "data/notices.json",
  "data/register.json",
  "find-a-surveyor.html",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "icons/icon-maskable-512.png",
  "img/logo.png",
  "index.html",
  "js/app.js",
  "legislation.html",
  "manifest.webmanifest",
  "members-cpd.html",
  "notices.html",
  "offline.html"
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(VERSION).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Register and notices: network first so updates show, saved copy when offline.
  if (url.pathname.includes('/data/')) {
    event.respondWith(
      fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      }).catch(() => caches.match(req))
    );
    return;
  }

  // Everything else: saved copy first, then network, then offline page for pages.
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(VERSION).then((c) => c.put(req, copy));
        return res;
      }).catch(() => (req.mode === 'navigate' ? caches.match('offline.html') : Response.error()));
    })
  );
});
