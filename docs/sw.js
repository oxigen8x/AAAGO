// File dell'app: prima la rete, poi la copia. Foto del sito: prima la copia. dati.json: sempre la versione piu' recente, se c'e' rete.
const APP = 'aa-tv-gh-app-1', IMG = 'aa-tv-gh-img-1', MAX = 120;
const FILE = ['./', 'index.html', 'stile.css', 'config.js', 'qrcode.js', 'dati.json', 'app.js', 'manifest.webmanifest', 'icone/icona-192.png',
  ...['crimson-pro-latin-700', 'crimson-pro-latin-ext-700', 'open-sans-latin-400', 'open-sans-latin-600', 'open-sans-latin-700', 'open-sans-latin-ext-400'].map((f) => 'font/' + f + '-normal.woff2')];
self.addEventListener('install', (e) => e.waitUntil(caches.open(APP).then((c) => c.addAll(FILE)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('aa-tv-gh-') && k !== APP && k !== IMG) await caches.delete(k);
  await self.clients.claim();
})()));
// Mostra subito la copia salvata e intanto la rinnova.
async function immagine(e) {
  const c = await caches.open(IMG), v = await c.match(e.request);
  const nuova = fetch(e.request).then(async (r) => {
    if (r.ok || r.type === 'opaque') { try { await c.put(e.request, r.clone()); const k = await c.keys(); for (let i = 0; i < k.length - MAX; i++) await c.delete(k[i]); } catch (x) { /* spazio finito: si va avanti senza copia */ } }
    return r;
  });
  if (!v) return nuova;
  e.waitUntil(nuova.catch(() => {}));
  return v;
}
async function app(req) {
  const c = await caches.open(APP);
  try { const r = await fetch(req); if (r.ok) c.put(req, r.clone()); return r; }
  catch (x) { const v = await c.match(req, { ignoreSearch: true }); if (v) return v; throw x; }
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url);
  if (u.origin === location.origin && u.pathname.startsWith(new URL('./', location.href).pathname)) e.respondWith(app(e.request));
  else if (e.request.destination === 'image' && /(^|\.)artistiassociatigorizia\.it$/.test(u.hostname)) e.respondWith(immagine(e));
});
