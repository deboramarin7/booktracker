// Book Tracker — guarda la web para poder abrirla sin conexión.
const CACHE_NAME = 'booktracker-20261231';
const IMG_CACHE = 'booktracker-portadas';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(['/', '/icon-192.png', '/icon-512.png']))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((key) => key !== CACHE_NAME && key !== IMG_CACHE).map((key) => caches.delete(key)))
    ).then(() => fetch('/').then((r) => r.text()).then(precacheAssets)).catch(() => {})
  );
  self.clients.claim();
});

const put = (name, request, response) => caches.open(name).then((cache) => cache.put(request, response));

// Se guardan también las páginas que aún no has abierto, para que funcionen sin conexión.
let precachedFor = '';
async function precacheAssets(html) {
  const main = (html.match(/\/assets\/index-[\w-]+\.js/) || [])[0];
  if (!main || main === precachedFor) return;
  precachedFor = main;
  const cache = await caches.open(CACHE_NAME);
  const res = await fetch(main);
  if (!res.ok) return;
  const code = await res.clone().text();
  await cache.put(main, res);
  const files = [...new Set((code + html).match(/assets\/[\w.-]+\.(?:js|css)/g) || [])].map((f) => '/' + f);
  for (const file of files) {
    if (!(await cache.match(file))) {
      try { const r = await fetch(file); if (r.ok) await cache.put(file, r); } catch { return; }
    }
  }
}

// Máximo de portadas guardadas (las más antiguas se borran).
async function trimImages() {
  const cache = await caches.open(IMG_CACHE);
  const keys = await cache.keys();
  for (const key of keys.slice(0, Math.max(0, keys.length - 250))) await cache.delete(key);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Los datos los gestiona la propia app (src/lib/offline.ts).
  if (url.hostname.endsWith('supabase.co') || url.pathname.startsWith('/auth')) return;

  // Páginas: primero internet; sin conexión (o si tarda más de 4 s), la copia guardada de la web.
  if (req.mode === 'navigate') {
    event.respondWith((async () => {
      const network = fetch(req).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          put(CACHE_NAME, '/', res.clone());
          const job = copy.text().then(precacheAssets).catch(() => {});
          try { event.waitUntil(job); } catch { /* ya respondido */ }
        }
        return res;
      });
      const timeout = new Promise((resolve) => setTimeout(resolve, 4000));
      try {
        const res = await Promise.race([network, timeout]);
        if (res) return res;
      } catch { /* sin conexión */ }
      const cached = await caches.match('/');
      return cached || network;
    })());
    return;
  }

  // Archivos de la web con nombre único (/assets/...): nunca cambian, primero la copia.
  if (url.origin === self.location.origin && url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        if (res.ok) put(CACHE_NAME, req, res.clone());
        return res;
      }))
    );
    return;
  }

  // Portadas: se guardan para verlas sin conexión (incluidas las de otras webs).
  if (req.destination === 'image' && url.origin !== self.location.origin) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res.ok || res.type === 'opaque') { const job = put(IMG_CACHE, req, res.clone()).then(trimImages).catch(() => {}); try { event.waitUntil(job); } catch { /* nada */ } }
        return res;
      }).catch(() => caches.match(req, { cacheName: IMG_CACHE }).then((c) => c || Response.error()))
    );
    return;
  }

  // Lo demás (iconos, fuentes…): primero internet, si no la copia.
  event.respondWith(
    fetch(req).then((res) => {
      if (res.ok) put(CACHE_NAME, req, res.clone());
      return res;
    }).catch(() => caches.match(req).then((c) => c || Response.error()))
  );
});
