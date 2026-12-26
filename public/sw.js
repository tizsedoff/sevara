// Solo recibe los avisos de pedidos para el panel: no guarda páginas ni toca la navegación de la tienda.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* aviso sin datos */ }
  e.waitUntil((async () => {
    const abiertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of abiertas) c.postMessage({ tipo: 'pedido' }); // si el panel está abierto, se actualiza solo
    await self.registration.showNotification(d.titulo || 'SEVARA', {
      body: d.texto || 'Hay novedades en el panel.', icon: '/icono-192.png', badge: '/insignia.png',
      tag: d.tag || 'sevara', renotify: true, vibrate: [90, 60, 90], data: { url: d.url || '/admin' },
    });
  })());
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || '/admin', self.location.origin).href;
  e.waitUntil((async () => {
    const abierta = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true })).find((c) => new URL(c.url).pathname.startsWith('/admin'));
    if (!abierta) return self.clients.openWindow(url);
    await abierta.focus().catch(() => {}); // si el sistema no deja traerla al frente, igual se abre el pedido
    abierta.postMessage({ tipo: 'abrir', url });
  })());
});
