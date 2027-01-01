// Hace que la app abra sin internet. Al publicar cambios hay que subir VERSION:
// el móvil descarga entonces todos los archivos nuevos de una vez.
const VERSION = '3.2';
const PREFIJO = 'registro-gimnasio-';
const CACHE = PREFIJO + VERSION;
const ARCHIVOS = [
  './', 'index.html', 'privacidad.html', 'manifest.json',
  'css/base.css', 'css/app.css', 'fonts/gabarito.woff2',
  'js/ajustes.js',
  'js/almacen.js',
  'js/app.js',
  'js/avisos.js',
  'js/config.js',
  'js/cuenta-atras.js',
  'js/datos.js',
  'js/fechas.js',
  'js/nube.js',
  'js/plantillas.js',
  'js/sin-conexion.js',
  'js/tema.js',
  'js/sugerencias.js',
  'js/ui.js',
  'js/version.js',
  'icons/icon-192.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE)
    .then((c) => c.addAll(ARCHIVOS.map((a) => new Request(a, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

// Solo se borran las cachés de esta app: las dos comparten dominio en GitHub Pages.
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => k.startsWith(PREFIJO) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(e.request, { ignoreSearch: true })).then((r) => r || fetch(e.request)));
});

// Recordatorios enviados por el servidor.
self.addEventListener('push', (e) => {
  let m = {};
  try { m = e.data.json(); } catch { /* aviso sin texto */ }
  e.waitUntil(self.registration.showNotification(m.titulo || 'Recordatorio', { body: m.texto || '', icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'recordatorio' }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => {
    const abierta = l.find((c) => c.url.startsWith(self.registration.scope));
    return abierta ? abierta.focus() : self.clients.openWindow('./index.html');
  }));
});
