// Service worker: recebe os avisos (push) mesmo com o app fechado.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let dados = { title: 'Lembrete', body: 'Você tem um aviso.' };
  try { dados = event.data ? event.data.json() : dados; }
  catch (e) { dados.body = event.data ? event.data.text() : dados.body; }
  event.waitUntil(
    self.registration.showNotification(dados.title, {
      body: dados.body,
      icon: './icon-192.png',
      data: { url: './' }
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
      for (const c of lista) { if ('focus' in c) return c.focus(); }
      return self.clients.openWindow('./');
    })
  );
});
