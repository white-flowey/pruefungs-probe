// Service Worker der Prüfungs-Probe.
// Beim Speichern bekommt die Seite einen Stempel (Zeitpunkt + Nummer). Kommt die Seite aus dem Speicher,
// zeigt sie diesen Stempel; kommt sie aus dem Netz, steht dort „Netz“. So sieht man, welcher Speicher genutzt wird.
const CACHE = 'probe-2';
const ANDERE = ['manifest.json', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(ANDERE);
    const html = await (await fetch('index.html', { cache: 'no-store' })).text();
    const zeit = new Date().toLocaleString('de-DE', { hour12: false });
    const nr = Math.random().toString(36).slice(2, 6).toUpperCase();
    const gestempelt = html.replace('content="netz"', `content="speicher|${zeit}|${nr}"`);
    const antwort = () => new Response(gestempelt, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
    await c.put('./', antwort());
    await c.put('index.html', antwort());
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Nur eigene Dateien aus dem Speicher. Anfragen an den Pi und der Internet-Test gehen immer ins Netz.
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(caches.match(event.request, { ignoreSearch: true }).then(hit => hit || fetch(event.request)));
});
