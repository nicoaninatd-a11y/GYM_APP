// Guarda la app en el dispositivo para que abra sin internet.
// Responde con la copia guardada y la actualiza por detrás: un cambio en el código se ve en la segunda apertura.
// Las imágenes de los diseños se bajan solo cuando se usan y quedan en su propia caja (I). Si cambias alguna, sube el número de I.
const C = 'na-gym-15', I = 'na-gym-img-2';
const FILES = ['./', 'index.html', 'app.css', 'app.js', 'estilo.js', 'iconos.js', 'data.js', 'sheets.js', 'coach.js', 'config.js', 'i18n.js', 'pdf.js', 'share.js', 'places.js', 'vendor/leaflet.js', 'vendor/leaflet.css', 'privacidad.html', 'drive.html', 'drive.js', 'manifest.webmanifest', 'fonts/archivo.woff2', 'fonts/nunito.woff2', 'fonts/fredoka.woff2', 'fonts/anton.woff2', 'fonts/bangers.woff2', 'fonts/patrick.woff2', 'fonts/jersey.woff2', 'fonts/playfair.woff2', 'fonts/atkinson.woff2', 'fonts/atkinson-negrita.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('na-gym-') && x !== C && x !== I).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (new URL(e.request.url).pathname.includes('/img/')) return e.respondWith(caches.open(I).then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
  e.respondWith(caches.open(C).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request, { cache: 'no-cache' }).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; });
    if (hit) { e.waitUntil(net.catch(() => { })); return hit; }
    return net;
  }));
});
