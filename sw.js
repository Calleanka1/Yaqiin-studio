// Enkel service worker: gör att appen kan installeras och startar snabbt.
const CACHE = 'yaqiin-studio-v2';
const SHELL = ['./', './index.html', './manifest.json', './logo-mark.png', './icon-maskable.png', './apple-touch-icon.png', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL))); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('yaqiin-studio') && k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return; // ljud, video och API går alltid direkt till nätet
  if (u.pathname.includes('/modell/')) return;                             // stora språkmodeller sparas redan av den som lyssnar
  if (u.pathname.startsWith('/cdn-cgi/')) return;                          // inloggningen (Cloudflare Access) sköter sig själv
  if (u.pathname.endsWith('/tal.html') || u.searchParams.has('iso')) {     // lyssnarens eget rum: får använda flera kärnor
    e.respondWith(fetch(e.request).then(r => { const h = new Headers(r.headers); h.set('Document-Isolation-Policy', 'isolate-and-credentialless'); h.set('Cross-Origin-Resource-Policy', 'same-origin'); return new Response(r.body, {status: r.status, statusText: r.statusText, headers: h}); }));
    return;
  }
  // only real pages and files are saved, never a redirect to the login page
  e.respondWith(fetch(e.request).then(r => { if (r.ok && r.type === 'basic' && !r.redirected) { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); } return r; })
    .catch(() => caches.match(e.request).then(r => r || caches.match('./index.html'))));
});
