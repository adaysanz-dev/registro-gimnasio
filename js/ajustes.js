// Pantalla de Ajustes: tema, copias de seguridad, nube y borrado. Igual en las dos apps.
import { abrirHoja, avisar, cabecera, cerrarHoja, esc, icon, on, preguntar } from './ui.js';
import { escribir, leer } from './almacen.js';
import { crearNube, hayNube } from './nube.js';
import { hoy } from './fechas.js';

const hace = (ms) => {
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return 'ahora mismo';
  if (min < 60) return `hace ${min} min`;
  if (min < 1440) return `hace ${Math.round(min / 60)} h`;
  const d = Math.round(min / 1440); return d === 1 ? 'ayer' : `hace ${d} días`;
};

export function crearAjustes({ app, almacen, vacio, valido, estaVacio, resumen, pintar }) {
  const kCopia = `${app}-ultima-copia`;
  const nube = crearNube({
    app, almacen, estaVacio, alCambiar: pintar,
    elegir: async () => {
      const r = await preguntar('Hay dos versiones', `Los datos de este móvil (${resumen(almacen.datos)}) no coinciden con los de la nube. ¿Con cuáles te quedas? La otra versión se guarda aparte en este móvil.`, { si: 'Los de la nube', no: 'Los de este móvil' });
      return r === null ? null : r ? 'nube' : 'movil';
    },
  });

  async function exportar() {
    const nombre = `${app}-${hoy()}.json`;
    const texto = JSON.stringify(almacen.datos, null, 1);
    const hecha = () => { escribir(kCopia, String(Date.now())); pintar(); };
    for (const type of ['application/json', 'text/plain']) {
      const files = [new File([texto], nombre, { type })];
      if (!navigator.canShare?.({ files })) continue;
      try { await navigator.share({ files }); hecha(); avisar('Copia creada'); return; }
      catch (e) { if (e.name === 'AbortError') { avisar('No se ha guardado ninguna copia'); return; } }
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: 'application/json' })); a.download = nombre;
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
    hecha(); avisar(`Descargando ${nombre}. Comprueba que está en Archivos.`, { dura: 5000 });
  }

  async function importar(_, input) {
    const archivo = input.files[0]; input.value = '';
    if (!archivo) return;
    let nuevos;
    try { nuevos = JSON.parse(await archivo.text()); if (!valido(nuevos)) throw 0; }
    catch { avisar('Ese archivo no es una copia de esta app.'); return; }
    if (!await preguntar('Importar copia', `La copia tiene ${resumen(nuevos)}. Sustituirá lo que hay ahora: ${resumen(almacen.datos)}.`, { si: 'Importar' })) return;
    const antes = structuredClone(almacen.datos);
    almacen.sustituir(nuevos); pintar();
    avisar('Copia importada', { boton: 'Deshacer', hacer: () => { almacen.sustituir(antes); pintar(); } });
  }

  async function borrarTodo() {
    const aviso = nube.correo ? ' También se borrará de la nube.' : '';
    if (!await preguntar('Borrar todos los datos', `Vas a borrar ${resumen(almacen.datos)}.${aviso}`, { si: 'Borrar todo', peligro: true })) return;
    const antes = structuredClone(almacen.datos);
    almacen.sustituir(vacio()); pintar();
    avisar('Datos borrados', { boton: 'Deshacer', dura: 12000, hacer: () => { almacen.sustituir(antes); pintar(); } });
  }

  let modo = 'entrar';
  const hojaCuenta = () => `${cabecera(modo === 'entrar' ? 'Entrar' : 'Crear cuenta')}
    <form id="cuenta"><label class="field"><span>Correo</span><input class="input" name="correo" type="email" autocomplete="username" required></label>
    <label class="field"><span>Contraseña${modo === 'crear' ? ' (mínimo 8 caracteres)' : ''}</span><input class="input" name="clave" type="password" minlength="${modo === 'crear' ? 8 : 1}" autocomplete="${modo === 'entrar' ? 'current-password' : 'new-password'}" required></label>
    <p class="hint" id="cuenta-aviso" role="alert"></p>
    <div class="btns"><button class="btn main">${modo === 'entrar' ? 'Entrar' : 'Crear cuenta'}</button></div></form>
    <button class="btn" style="margin-top:10px" data-do="cuenta-modo">${modo === 'entrar' ? 'Todavía no tengo cuenta' : 'Ya tengo cuenta'}</button>`;
  let hoja;
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'cuenta') return;
    e.preventDefault();
    const f = e.target, aviso = f.querySelector('#cuenta-aviso'), boton = f.querySelector('.btn');
    boton.disabled = true; aviso.textContent = '';
    try {
      if (modo === 'entrar') await nube.entrar(f.correo.value.trim(), f.clave.value);
      else if (!await nube.registrar(f.correo.value.trim(), f.clave.value)) {
        modo = 'entrar'; hoja.pintar(hojaCuenta());
        hoja.el.querySelector('#cuenta-aviso').textContent = 'Te hemos enviado un correo. Abre el enlace y después entra aquí.';
        return;
      }
      cerrarHoja(); pintar(); avisar('Copia en la nube activada');
    } catch (err) { aviso.textContent = err.message; boton.disabled = false; }
  });

  on({
    exportar, importar, 'borrar-todo': borrarTodo,
    tema: ({ t }) => { window.tema.cambiar(t); pintar(); },
    cuenta: () => { modo = 'entrar'; hoja = abrirHoja(hojaCuenta()); },
    'cuenta-modo': () => { modo = modo === 'entrar' ? 'crear' : 'entrar'; hoja.pintar(hojaCuenta()); },
    sincronizar: () => nube.sincronizar(),
    salir: async () => { if (await preguntar('Cerrar sesión', 'Tus datos se quedan en este móvil, pero dejarán de copiarse a la nube.', { si: 'Cerrar sesión' })) { nube.salir(); pintar(); } },
  });

  function estadoNube() {
    if (nube.estado === 'sincronizando') return 'Sincronizando…';
    if (nube.estado === 'sin-red') return 'Sin conexión. Se subirá cuando vuelva.';
    if (nube.estado !== 'listo') return nube.estado;
    return nube.fecha ? `Al día, ${hace(nube.fecha)}` : 'Conectada';
  }
  const seccionNube = () => !hayNube ? '' : `<section class="section"><div class="section-head"><h2>Copia en la nube</h2></div><div class="list">
    ${nube.correo ? `<button class="item" data-do="sincronizar">${icon('cloud')}<span class="grow">${esc(nube.correo)}<small>${esc(estadoNube())}</small></span></button>
      <button class="item" data-do="salir">${icon('exit')}<span class="grow">Cerrar sesión</span></button>`
    : `<button class="item" data-do="cuenta">${icon('cloud')}<span class="grow">Entrar o crear cuenta<small>Para no perder nada si cambias de móvil</small></span>${icon('next', 'end')}</button>`}</div></section>`;

  return {
    nube,
    html(extra = '') {
      const copia = Number(leer(kCopia));
      return `<header class="top"><h1>Ajustes</h1></header>
        <div class="segments" role="group" aria-label="Tema">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([t, n]) => `<button data-do="tema" data-t="${t}" aria-pressed="${window.tema.actual() === t}">${n}</button>`).join('')}</div>
        ${seccionNube()}
        <section class="section"><div class="section-head"><h2>Copia de seguridad</h2></div><div class="list">
          <button class="item" data-do="exportar">${icon('share')}<span class="grow">Exportar mis datos<small>${copia ? `Última copia: ${hace(copia)}` : 'Aún no has hecho ninguna copia'}</small></span></button>
          <label class="item">${icon('file')}<span class="grow">Importar una copia</span><input type="file" accept=".json,application/json,text/plain" data-change="importar"></label>
        </div></section>
        ${extra}
        <section class="section"><div class="list"><button class="item danger" data-do="borrar-todo">${icon('trash')}<span class="grow">Borrar todos los datos</span></button></div></section>`;
    },
  };
}
