const CACHE = 'morwin-shell-v1';
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(async cache => {
    const response = await fetch('/', { cache: 'reload' });
    if (response.ok && response.headers.get('content-type')?.includes('text/html')) await cache.put('/', response);
  }));
});
self.addEventListener('activate', event => {
  event.waitUntil(Promise.all([self.clients.claim(), caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('morwin-shell-') && key !== CACHE).map(key => caches.delete(key))))]));
});
self.addEventListener('fetch', event => {
  const request = event.request, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api/')) return;
  if (request.mode === 'navigate' && url.pathname === '/') {
    event.respondWith(fetch(request).then(async response => {
      if (response.ok && response.headers.get('content-type')?.includes('text/html')) {
        const cache = await caches.open(CACHE); await cache.put('/', response.clone());
      }
      return response;
    }).catch(async () => (await caches.match('/')) || Response.error()));
  } else if (url.pathname.startsWith('/_next/static/') || /^\/(?:icon|apple-icon|icon-\d+\.png)/.test(url.pathname)) {
    event.respondWith(caches.match(request).then(cached => cached || fetch(request).then(async response => {
      if (response.ok) { const cache = await caches.open(CACHE); await cache.put(request, response.clone()); }
      return response;
    })));
  }
});
self.addEventListener('push', event => {
  let message; try { message = event.data.json(); } catch { message = { title: 'Morwin Agenda', body: 'Je hebt een herinnering.' }; }
  event.waitUntil(self.registration.showNotification(message.title || 'Morwin Agenda', {
    body: message.body, tag: message.tag, icon: '/icon', badge: '/icon', data: { url: '/?day=' + (message.day || '') },
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(self.clients.openWindow(new URL(event.notification.data?.url || '/', self.location.origin).href));
});
