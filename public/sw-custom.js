/**
 * Al activarse una versión nueva del service worker, recarga las pestañas/apps
 * abiertas para que dejen de usar el HTML/JS antiguo (evita quedarse en negro
 * después de un despliegue).
 */
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();

      const windowClients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      });

      await Promise.all(
        windowClients.map((client) => {
          if (typeof client.navigate !== 'function') return Promise.resolve();
          return client.navigate(client.url).catch(() => undefined);
        }),
      );
    })(),
  );
});
