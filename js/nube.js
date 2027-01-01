// Copia en la nube con Supabase. La app siempre trabaja con los datos del móvil;
// la nube se pone al día cuando hay conexión.
import { SUPABASE_KEY, SUPABASE_URL } from './config.js';
import { borrar, escribir, leer } from './almacen.js';

export const hayNube = Boolean(SUPABASE_URL && SUPABASE_KEY);
const json = (k) => { try { return JSON.parse(leer(k)); } catch { return null; } };

export function crearNube({ app, almacen, estaVacio, elegir, alCambiar, alSincronizar }) {
  const kSesion = `nube-sesion-${app}`, kMeta = `nube-meta-${app}`;
  let sesion = json(kSesion);
  // version: última versión de la nube que tiene este móvil. pendiente: hay cambios sin subir.
  let meta = json(kMeta) ?? { version: 0, pendiente: false, fecha: null };
  let estado = 'listo', ocupada = false, repetir = false, cambios = 0, espera;

  const ponMeta = (m) => { meta = { ...meta, ...m }; escribir(kMeta, JSON.stringify(meta)); };
  const ponEstado = (e) => { estado = e; alCambiar(); };
  const ponSesion = (r) => {
    sesion = r && { acceso: r.access_token, refresco: r.refresh_token, caduca: Date.now() + r.expires_in * 1000, correo: r.user.email };
    if (sesion) escribir(kSesion, JSON.stringify(sesion)); else borrar(kSesion);
  };

  async function pedir(ruta, { metodo = 'GET', cuerpo, acceso, extra } = {}) {
    let r;
    try {
      r = await fetch(SUPABASE_URL + ruta, {
        method: metodo, cache: 'no-store', body: cuerpo && JSON.stringify(cuerpo),
        headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', ...(acceso && { Authorization: `Bearer ${acceso}` }), ...extra },
      });
    } catch { throw Object.assign(new Error('Sin conexión'), { sinRed: true }); }
    const d = await r.json().catch(() => null);
    if (!r.ok) throw Object.assign(new Error(d?.msg || d?.message || d?.error_description || `Error ${r.status}`), { status: r.status, codigo: d?.error_code });
    return d;
  }
  async function acceso() {
    if (sesion.caduca - Date.now() > 60000) return sesion.acceso;
    try { ponSesion(await pedir('/auth/v1/token?grant_type=refresh_token', { metodo: 'POST', cuerpo: { refresh_token: sesion.refresco } })); }
    catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) { ponSesion(null); e.message = 'La sesión ha caducado. Vuelve a entrar.'; } throw e; }
    return sesion.acceso;
  }

  async function ronda() {
    const token = await acceso();
    const tabla = '/rest/v1/app_data', filtro = `?app=eq.${app}`;
    const [fila] = await pedir(`${tabla}${filtro}&select=data,version`, { acceso: token });
    const marca = cambios;
    const hecho = (version) => ponMeta({ version, pendiente: cambios !== marca, fecha: Date.now() });
    const traer = () => {
      escribir(`${app}-antes-nube`, JSON.stringify(almacen.datos));
      almacen.sustituir(fila.data, { deLaNube: true });
      hecho(fila.version);
    };
    const subir = async (base) => {
      const cuerpo = { app, data: almacen.datos, version: base + 1 };
      const extra = { Prefer: 'return=representation' };
      const r = base === 0
        ? await pedir(`${tabla}?select=version`, { metodo: 'POST', cuerpo, acceso: token, extra })
        : await pedir(`${tabla}${filtro}&version=eq.${base}&select=version`, { metodo: 'PATCH', cuerpo, acceso: token, extra });
      // Si no se ha cambiado ninguna fila, otro móvil se adelantó: se vuelve a comparar.
      if (!r.length) repetir = true; else hecho(base + 1);
    };

    if (!fila) { if (!estaVacio()) await subir(0); else hecho(0); return; }
    if (fila.version === meta.version) { if (meta.pendiente) await subir(fila.version); else hecho(fila.version); return; }
    const sinCambiosAqui = meta.version > 0 ? !meta.pendiente : estaVacio();
    if (sinCambiosAqui || JSON.stringify(fila.data) === JSON.stringify(almacen.datos)) { traer(); return; }
    const quien = await elegir();
    if (quien === 'nube') traer();
    else if (quien === 'movil') { escribir(`${app}-otra-version`, JSON.stringify(fila.data)); await subir(fila.version); }
    else throw new Error('Falta elegir qué datos conservar.');
  }

  async function sincronizar() {
    if (!hayNube || !sesion) return;
    if (ocupada) { repetir = true; return; }
    ocupada = true; clearTimeout(espera); ponEstado('sincronizando');
    try { let vueltas = 0; do { repetir = false; await ronda(); } while (repetir && ++vueltas < 4); ponEstado('listo'); alSincronizar?.(); }
    catch (e) { ponEstado(e.sinRed ? 'sin-red' : e.message); }
    finally { ocupada = false; }
  }

  if (hayNube) {
    almacen.alCambiar(({ deLaNube }) => {
      if (deLaNube) return;
      cambios++; ponMeta({ pendiente: true });
      clearTimeout(espera); espera = setTimeout(sincronizar, 1500);
    });
    document.addEventListener('visibilitychange', () => { if (!document.hidden || meta.pendiente) sincronizar(); });
    window.addEventListener('online', sincronizar);
  }

  // Los enlaces de los correos vuelven a la app con los datos detrás de la almohadilla (#).
  const vuelta = new URLSearchParams(location.hash.slice(1));
  const enlace = vuelta.has('error_description') ? { tipo: 'error' } : vuelta.has('access_token') ? { tipo: vuelta.get('type'), acceso: vuelta.get('access_token') } : null;
  if (enlace) history.replaceState(null, '', location.pathname);
  const aqui = () => encodeURIComponent(location.origin + location.pathname);
  const traducir = (e) => {
    if (e.codigo === 'over_email_send_rate_limit') e.message = 'Se han pedido demasiados correos. Espera una hora y prueba otra vez.';
    if (e.codigo === 'weak_password') e.message = 'Elige una contraseña más larga o menos común.';
    if (e.codigo === 'same_password') e.message = 'Esa ya es tu contraseña actual.';
    if (e.codigo === 'signup_disabled') e.message = 'No se admiten cuentas nuevas. Entra con la que ya tienes.';
    return e;
  };

  return {
    enlace,
    // Petición a la base de datos con la sesión del usuario.
    async consultar(ruta, opciones = {}) { return pedir(ruta, { ...opciones, acceso: await acceso() }); },
    async recordar(email) { try { await pedir(`/auth/v1/recover?redirect_to=${aqui()}`, { metodo: 'POST', cuerpo: { email } }); } catch (e) { throw traducir(e); } },
    async cambiarClave(password, token) { try { await pedir('/auth/v1/user', { metodo: 'PUT', cuerpo: { password }, acceso: token ?? await acceso() }); } catch (e) { throw traducir(e); } },
    get correo() { return sesion?.correo ?? null; },
    get estado() { return estado; },
    get fecha() { return meta.fecha; },
    get pendiente() { return meta.pendiente; },
    sincronizar,
    async entrar(email, password) {
      try { ponSesion(await pedir('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email, password } })); }
      catch (e) {
        if (e.codigo === 'invalid_credentials') e.message = 'El correo o la contraseña no coinciden.';
        if (e.codigo === 'email_not_confirmed') e.message = 'Primero abre el enlace que te ha llegado por correo.';
        throw e;
      }
      sincronizar();
    },
    // Devuelve true si ya ha entrado, false si falta confirmar el correo.
    async registrar(email, password) {
      let r;
      try { r = await pedir(`/auth/v1/signup?redirect_to=${aqui()}`, { metodo: 'POST', cuerpo: { email, password } }); } catch (e) { throw traducir(e); }
      if (!r.access_token) return false;
      ponSesion(r); sincronizar(); return true;
    },
    async borrarCuenta() {
      await pedir('/rest/v1/rpc/borrar_mi_cuenta', { metodo: 'POST', acceso: await acceso(), cuerpo: {} });
      ponSesion(null); ponMeta({ version: 0, pendiente: false, fecha: null }); ponEstado('listo');
    },
    salir() {
      const t = sesion?.acceso;
      ponSesion(null); ponMeta({ version: 0, pendiente: false, fecha: null }); ponEstado('listo');
      if (t) pedir('/auth/v1/logout?scope=local', { metodo: 'POST', acceso: t }).catch(() => {});
    },
  };
}
