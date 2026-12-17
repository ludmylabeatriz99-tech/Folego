// Service worker do Fôlego.
// Guarda SOMENTE o esqueleto estático do app (página, manifest, ícones).
// Nunca guarda respostas do Supabase, tokens ou dados financeiros, e não permite gravar offline.
const CACHE = 'folego-shell-v2';
const SHELL = ['./', 'app.html', 'manifest.webmanifest', 'icon.svg'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  // Só mesma origem e só leitura. Tudo o mais (Supabase, CDN, POST) vai direto para a rede.
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // config.js e a página: sempre rede primeiro, para nunca ficar preso em versão velha.
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok && SHELL.some(p => url.pathname.endsWith(p.replace('./', '')) || url.pathname.endsWith('/'))) {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(req, copy));
      }
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('app.html')))
  );
});
