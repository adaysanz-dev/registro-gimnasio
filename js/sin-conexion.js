// Registra el service worker (la app abre sin internet) y avisa cuando hay versión nueva.
import { avisar } from './ui.js';
export async function activarSinConexion() {
  navigator.storage?.persist?.().catch(() => {});
  if (!('serviceWorker' in navigator)) return;
  const habia = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (habia) avisar('Hay una versión nueva', { boton: 'Actualizar', dura: 15000, hacer: () => location.reload() });
  });
  try {
    const reg = await navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  } catch (e) { console.warn('Sin modo sin conexión', e); }
}
