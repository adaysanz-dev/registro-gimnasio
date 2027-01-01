// Registra el service worker (la app abre sin internet) y avisa cuando hay versión nueva.
import { avisar, hayHoja } from './ui.js';
export async function activarSinConexion() {
  navigator.storage?.persist?.().catch(() => {});
  if (!('serviceWorker' in navigator)) return;
  // Si la versión nueva llega nada más abrir, antes de tocar nada, se recarga sin preguntar.
  let tocado = false;
  for (const t of ['pointerdown', 'keydown']) addEventListener(t, () => { tocado = true; }, { once: true, capture: true });
  const habia = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (habia && !tocado && !hayHoja()) { location.reload(); return; }
    if (habia) avisar('Hay una versión nueva', { boton: 'Actualizar', dura: 15000, hacer: () => location.reload() });
  });
  try {
    const reg = await navigator.serviceWorker.register('service-worker.js', { updateViaCache: 'none' });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
  } catch (e) { console.warn('Sin modo sin conexión', e); }
}
