// Recordatorios: el móvil se apunta en la base de datos y el servidor le avisa a su hora si queda algo pendiente.
import { CLAVE_AVISOS } from './config.js';
import { borrar, escribir, leer } from './almacen.js';

export const admiteAvisos = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const bytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

export function crearAvisos({ app, nube }) {
  const K = `${app}-avisos`;
  const horas = () => { try { return JSON.parse(leer(K)) ?? []; } catch { return []; } };

  async function apuntar(lista) {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription() ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(CLAVE_AVISOS) });
    const { endpoint, keys } = sub.toJSON();
    await nube.consultar('/rest/v1/avisos?on_conflict=endpoint', { metodo: 'POST', extra: { Prefer: 'resolution=merge-duplicates,return=minimal' }, cuerpo: { endpoint, app, p256dh: keys.p256dh, auth: keys.auth, horas: lista, tz: Intl.DateTimeFormat().resolvedOptions().timeZone } });
    escribir(K, JSON.stringify(lista));
    return endpoint;
  }
  return {
    get horas() { return horas(); },
    async activar(lista) {
      if (await Notification.requestPermission() !== 'granted') throw new Error('Has bloqueado los avisos. Puedes permitirlos en Ajustes del iPhone, Notificaciones.');
      return apuntar([...new Set(lista)].sort());
    },
    async probar() {
      const endpoint = await apuntar(horas());
      const { resultado } = await nube.consultar('/functions/v1/avisos', { metodo: 'POST', cuerpo: { prueba: true, endpoint } });
      if (!(resultado?.[0] >= 200 && resultado[0] < 300)) throw new Error('El servidor de avisos no ha podido enviarlo. Quita los avisos y vuelve a activarlos.');
    },
    async quitar() {
      const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
      if (sub) { await nube.consultar(`/rest/v1/avisos?endpoint=eq.${encodeURIComponent(sub.endpoint)}`, { metodo: 'DELETE' }); await sub.unsubscribe(); }
      borrar(K);
    },
    // Al abrir la app se renueva el apunte, por si el móvil lo ha cambiado o estás en otro huso horario.
    async renovar() { if (horas().length && nube.correo && admiteAvisos() && Notification.permission === 'granted') await apuntar(horas()).catch(() => {}); },
  };
}
