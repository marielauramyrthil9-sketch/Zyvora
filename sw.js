
const CACHE_NAME = 'zyvora-android-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(
        keys.filter(key => key !== CACHE_NAME)
          .map(key => caches.delete(key))
      )
    ).then(() => self.clients.claim())
  );
});

// Réception des notifications push
self.addEventListener('push', event => {
  let data = {};

  try {
    data = event.data ? event.data.json() : {};
  } catch {
    data = {
      title: 'ZYVORA',
      body: event.data ? event.data.text() : 'Tu as une nouvelle notification.'
    };
  }

  const title = data.title || 'ZYVORA';
  const options = {
    body: data.body || 'Tu as une nouvelle notification.',
    icon: '/zyvora-icon-192(1).png',
    badge: '/zyvora-icon-192(1).png',
    data: {
      url: data.url || '/'
    }
  };

  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Ouverture de ZYVORA quand on touche une notification
self.addEventListener('notificationclick', event => {
  event.notification.close();

  const url = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({
      type: 'window',
      includeUncontrolled: true
    }).then(clients => {
      for (const client of clients) {
        if ('focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }

      return self.clients.openWindow(url);
    })
  );
});

// Mise en cache de la page principale
self.addEventListener('fetch', event => {
  if (event.request.mode !== 'navigate') return;

  event.respondWith(
    fetch(event.request).then(response => {
      if (response.ok) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then(cache =>
          cache.put('/', copy)
        );
      }
      return response;
    }).catch(() => caches.match('/'))
  );
});
