/* Treino Simples — abre sem internet.
   Página: rede primeiro (com limite de 4 s), cópia salva como reserva.
   Bibliotecas e fontes têm versão fixa: cópia salva primeiro. */
const CACHE = 'treino-simples-v11';
const SDK = ['app', 'auth', 'firestore'].map(n => `https://www.gstatic.com/firebasejs/10.12.2/firebase-${n}-compat.js`);
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    await c.addAll(['./', 'manifest.webmanifest', 'icone-192.png', 'icone-180.png']);
    await Promise.allSettled(SDK.map(async u => c.put(u, await fetch(u, { mode: 'no-cors' }))));
    self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('treino-simples-') && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (r.mode === 'navigate') {
    e.respondWith((async () => {
      const c = await caches.open(CACHE), saved = await c.match('./');
      const net = fetch(r).then(res => { if (res.ok) c.put('./', res.clone()); return res; });
      if (!saved) return net;
      net.catch(() => {});
      return Promise.race([net, new Promise(ok => setTimeout(() => ok(saved), 4000))]).catch(() => saved);
    })());
    return;
  }
  const fixed = u.origin === location.origin || u.hostname === 'www.gstatic.com' || u.hostname.startsWith('fonts.g');
  if (!fixed) return;                       /* login e banco de dados passam direto */
  e.respondWith((async () => {
    const c = await caches.open(CACHE), hit = await c.match(r);
    if (hit) return hit;
    const res = await fetch(r);
    if (res.ok || res.type === 'opaque') c.put(r, res.clone());
    return res;
  })());
});
