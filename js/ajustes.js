// Pantalla de Ajustes: tema, copias de seguridad, nube y borrado. Igual en las dos apps.
import { abrirHoja, avisar, avisoInstalar, cabecera, cerrarHoja, esc, icon, on, preguntar } from './ui.js';
import { escribir, leer } from './almacen.js';
import { crearNube, hayNube } from './nube.js';
import { admiteAvisos, crearAvisos } from './avisos.js';
import { VERSION } from './version.js';
import { hoy, larga } from './fechas.js';

const hace = (ms) => {
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return 'ahora mismo';
  if (min < 60) return `hace ${min} min`;
  if (min < 1440) return `hace ${Math.round(min / 60)} h`;
  const d = Math.round(min / 1440); return d === 1 ? 'ayer' : `hace ${d} días`;
};

export function crearAjustes({ app, almacen, vacio, valido, estaVacio, resumen, pintar, alSincronizar, avisoTexto, horaInicial }) {
  const kCopia = `${app}-ultima-copia`;
  const nube = crearNube({
    app, almacen, estaVacio, alCambiar: pintar, alSincronizar: () => alSincronizar?.(nube),
    elegir: async () => {
      const r = await preguntar('Hay dos versiones', `Los datos de este móvil (${resumen(almacen.datos)}) no coinciden con los de la nube. ¿Con cuáles te quedas? La otra versión se guarda aparte en este móvil.`, { si: 'Los de la nube', no: 'Los de este móvil' });
      return r === null ? null : r ? 'nube' : 'movil';
    },
  });

  const avisos = crearAvisos({ app, nube });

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

  // ---------- Cuenta ----------
  let modo = 'entrar', tokenEnlace = null;
  const TEXTOS = {
    entrar: { titulo: 'Entrar', boton: 'Entrar' },
    crear: { titulo: 'Crear cuenta', boton: 'Crear cuenta' },
    recordar: { titulo: 'Recuperar contraseña', boton: 'Enviar enlace' },
    nueva: { titulo: 'Nueva contraseña', boton: 'Guardar contraseña' },
  };
  const hojaCuenta = () => {
    const t = TEXTOS[modo], pideCorreo = modo !== 'nueva', pideClave = modo !== 'recordar', estrena = modo === 'crear' || modo === 'nueva';
    return `${cabecera(t.titulo)}<form id="cuenta">
      ${modo === 'recordar' ? '<p>Te enviaremos un enlace para elegir una contraseña nueva. Tus datos no cambian.</p>' : ''}
      ${pideCorreo ? '<label class="field"><span>Correo</span><input class="input" name="correo" type="email" autocomplete="username" required></label>' : ''}
      ${pideClave ? `<label class="field"><span>Contraseña${estrena ? ' (mínimo 8 caracteres)' : ''}</span><input class="input" name="clave" type="password" minlength="${estrena ? 8 : 1}" autocomplete="${estrena ? 'new-password' : 'current-password'}" required></label>` : ''}
      <p class="hint" id="cuenta-aviso" role="alert"></p>
      <div class="btns"><button class="btn main">${t.boton}</button></div></form>
      ${modo === 'nueva' ? '' : `<div class="btns" style="margin-top:10px">${modo === 'entrar' ? '<button class="btn" data-do="cuenta-modo" data-m="recordar">He olvidado la contraseña</button><button class="btn" data-do="cuenta-modo" data-m="crear">Crear cuenta</button>' : '<button class="btn" data-do="cuenta-modo" data-m="entrar">Ya tengo cuenta</button>'}</div>`}`;
  };
  let hoja;
  const decir = (t) => { hoja.el.querySelector('#cuenta-aviso').textContent = t; };
  const cambiarModo = (m, texto = '') => { modo = m; hoja.pintar(hojaCuenta()); decir(texto); };
  document.addEventListener('submit', async (e) => {
    if (e.target.id !== 'cuenta') return;
    e.preventDefault();
    const f = e.target, boton = f.querySelector('.btn'), correo = f.correo?.value.trim(), clave = f.clave?.value;
    boton.disabled = true; decir('');
    try {
      if (modo === 'recordar') { await nube.recordar(correo); cambiarModo('entrar', 'Si ese correo tiene cuenta, te llegará un enlace en unos minutos.'); return; }
      if (modo === 'nueva') { await nube.cambiarClave(clave, tokenEnlace); cerrarHoja(); avisar(tokenEnlace ? 'Contraseña cambiada. Vuelve a la app y entra con ella.' : 'Contraseña cambiada', { dura: 7000 }); tokenEnlace = null; return; }
      if (modo === 'crear' && !await nube.registrar(correo, clave)) { cambiarModo('entrar', 'Te hemos enviado un correo. Abre el enlace y después entra aquí.'); return; }
      if (modo === 'entrar') await nube.entrar(correo, clave);
      cerrarHoja(); pintar(); avisar('Copia en la nube activada');
    } catch (err) { decir(err.message); boton.disabled = false; }
  });
  function abrirEnlace() {
    if (!nube.enlace) return;
    if (nube.enlace.tipo === 'recovery') { tokenEnlace = nube.enlace.acceso; modo = 'nueva'; hoja = abrirHoja(hojaCuenta()); }
    else if (nube.enlace.tipo === 'error') abrirHoja(`${cabecera('El enlace ya no vale')}<p>Ha caducado o ya se había usado. Pide otro desde Ajustes, en la app.</p>`, { pequena: true });
    else abrirHoja(`${cabecera('Correo confirmado')}<p>Ya puedes cerrar esta página, abrir la app desde su icono y entrar con tu cuenta en Ajustes.</p>`, { pequena: true });
  }

  // ---------- Recordatorios ----------
  let horasEd = [], hojaAvisos;
  const htmlAvisos = () => `${cabecera('Recordatorios')}<p>${avisoTexto}</p>
    ${horasEd.map((h, i) => `<div class="hour"><input class="input" type="time" value="${h}" data-change="aviso-hora" data-i="${i}" aria-label="Hora ${i + 1}" required>${horasEd.length > 1 ? `<button class="round" data-do="aviso-menos" data-i="${i}" aria-label="Quitar esta hora">${icon('close')}</button>` : ''}</div>`).join('')}
    ${horasEd.length < 4 ? '<button class="link" style="margin:6px 4px 0" data-do="aviso-mas">Añadir otra hora</button>' : ''}
    <p class="hint" id="aviso-estado" role="alert"></p>
    <div class="btns"><button class="btn main" data-do="aviso-guardar">${avisos.horas.length ? 'Guardar' : 'Activar'}</button></div>
    ${avisos.horas.length ? '<div class="btns" style="margin-top:10px"><button class="btn" data-do="aviso-probar">Enviar una prueba</button><button class="btn danger" data-do="aviso-quitar">Quitar avisos</button></div>' : ''}`;
  async function conAvisos(el, tarea) {
    el.disabled = true;
    try { await tarea(); } catch (e) { const p = hojaAvisos.el.querySelector('#aviso-estado'); if (p) p.textContent = e.message; } finally { el.disabled = false; }
  }

  // ---------- Versiones anteriores ----------
  async function abrirVersiones() {
    const h = abrirHoja(`${cabecera('Versiones anteriores')}<p>Cargando…</p>`);
    try {
      const l = await nube.consultar(`/rest/v1/app_data_historial?app=eq.${app}&select=dia&order=dia.desc`);
      h.pintar(`${cabecera('Versiones anteriores')}${l.length ? `<p>Así estaban tus datos antes del primer cambio de cada día. Se guardan 30 días.</p><div class="list" style="margin-top:14px">${l.map(({ dia }) => `<button class="item" data-do="version" data-dia="${dia}"><span class="grow">${larga(dia)}</span>${icon('next', 'end')}</button>`).join('')}</div>` : '<p>Todavía no hay ninguna. Se guardará una cada día que cambies algo.</p>'}`);
    } catch (e) { h.pintar(`${cabecera('Versiones anteriores')}<p>${esc(e.message)}</p>`); }
  }
  async function volverA({ dia }) {
    let fila;
    try { [fila] = await nube.consultar(`/rest/v1/app_data_historial?app=eq.${app}&dia=eq.${dia}&select=data`); } catch (e) { avisar(e.message); return; }
    if (!fila || !valido(fila.data)) { avisar('Esa versión no se puede leer'); return; }
    if (!await preguntar('Volver a esta versión', `Tenía ${resumen(fila.data)}. Sustituirá lo que hay ahora: ${resumen(almacen.datos)}.`, { si: 'Recuperar' })) return;
    const antes = structuredClone(almacen.datos);
    cerrarHoja(); almacen.sustituir(fila.data); pintar();
    avisar('Versión recuperada', { boton: 'Deshacer', dura: 12000, hacer: () => { almacen.sustituir(antes); pintar(); } });
  }

  on({
    exportar, importar, 'borrar-todo': borrarTodo,
    tema: ({ t }) => { window.tema.cambiar(t); pintar(); },
    cuenta: () => { modo = 'entrar'; hoja = abrirHoja(hojaCuenta()); },
    'cuenta-modo': ({ m }) => cambiarModo(m),
    clave: () => { modo = 'nueva'; tokenEnlace = null; hoja = abrirHoja(hojaCuenta()); },
    avisos: () => { horasEd = avisos.horas.length ? avisos.horas : [horaInicial]; hojaAvisos = abrirHoja(htmlAvisos()); },
    'aviso-hora': ({ i }, el) => { if (el.value) horasEd[i] = el.value.slice(0, 5); },
    'aviso-mas': () => { horasEd = [...horasEd, '12:00']; hojaAvisos.pintar(htmlAvisos()); },
    'aviso-menos': ({ i }) => { horasEd = horasEd.filter((_, k) => k !== Number(i)); hojaAvisos.pintar(htmlAvisos()); },
    'aviso-guardar': (_, el) => conAvisos(el, async () => { await avisos.activar(horasEd); horasEd = avisos.horas; hojaAvisos.pintar(htmlAvisos()); pintar(); avisar('Recordatorios activados'); }),
    'aviso-probar': (_, el) => conAvisos(el, async () => { await avisos.probar(); avisar('Enviado. Debería llegarte en unos segundos.'); }),
    'aviso-quitar': (_, el) => conAvisos(el, async () => { await avisos.quitar(); cerrarHoja(); pintar(); avisar('Recordatorios quitados'); }),
    versiones: abrirVersiones, version: volverA,
    'borrar-cuenta': async () => {
      if (!await preguntar('Borrar la cuenta', 'Se borrarán para siempre tu cuenta, tus copias en la nube y tus recordatorios, también los de la otra app. Los datos de este móvil se quedan.', { si: 'Borrar cuenta', peligro: true })) return;
      try { if (avisos.horas.length) await avisos.quitar().catch(() => {}); await nube.borrarCuenta(); pintar(); avisar('Cuenta borrada'); } catch (e) { avisar(e.message); }
    },
    sincronizar: () => nube.sincronizar(),
    salir: async () => { if (await preguntar('Cerrar sesión', 'Tus datos se quedan en este móvil, pero dejarán de copiarse a la nube.', { si: 'Cerrar sesión' })) { if (avisos.horas.length) await avisos.quitar().catch(() => {}); nube.salir(); pintar(); } },
  });

  function estadoNube() {
    if (nube.estado === 'sincronizando') return 'Sincronizando…';
    if (nube.estado === 'sin-red') return 'Sin conexión. Se subirá cuando vuelva.';
    if (nube.estado !== 'listo') return nube.estado;
    return nube.fecha ? `Al día, ${hace(nube.fecha)}` : 'Conectada';
  }
  const seccionNube = () => !hayNube ? '' : `<section class="section"><div class="section-head"><h2>Copia en la nube</h2></div><div class="list">
    ${nube.correo ? `<button class="item" data-do="sincronizar">${icon('cloud')}<span class="grow">${esc(nube.correo)}<small>${esc(estadoNube())}</small></span></button>
      <button class="item" data-do="versiones">${icon('history')}<span class="grow">Versiones anteriores<small>Por si borras algo sin querer</small></span>${icon('next', 'end')}</button>
      <button class="item" data-do="clave">${icon('key')}<span class="grow">Cambiar contraseña</span>${icon('next', 'end')}</button>
      <button class="item" data-do="salir">${icon('exit')}<span class="grow">Cerrar sesión</span></button>
      <button class="item danger" data-do="borrar-cuenta">${icon('trash')}<span class="grow">Borrar la cuenta</span></button>`
    : `<button class="item" data-do="cuenta">${icon('cloud')}<span class="grow">Entrar o crear cuenta<small>Para no perder nada si cambias de móvil</small></span>${icon('next', 'end')}</button>`}</div></section>`;

  function seccionAvisos() {
    if (!hayNube) return '';
    const l = avisos.horas, puede = nube.correo && admiteAvisos();
    const texto = !nube.correo ? 'Entra en tu cuenta para poder activarlos' : !admiteAvisos() ? 'Solo funcionan al abrir la app desde el icono de la pantalla de inicio' : l.length ? `Cada día a las ${l.map((h) => h.replace(/^0/, '')).join(', ')}` : 'Desactivados';
    return `<section class="section"><div class="section-head"><h2>Recordatorios</h2></div><div class="list"><button class="item" data-do="${puede ? 'avisos' : 'cuenta'}" ${puede || !nube.correo ? '' : 'disabled'}>${icon('bell')}<span class="grow">Avisarme de lo pendiente<small>${texto}</small></span>${puede || !nube.correo ? icon('next', 'end') : ''}</button></div></section>`;
  }

  return {
    nube,
    // Se llama una vez, cuando la app ya está en pantalla.
    empezar() { abrirEnlace(); nube.sincronizar(); avisos.renovar(); },
    html(extra = '') {
      const copia = Number(leer(kCopia));
      return `<header class="top"><h1>Ajustes</h1></header>${avisoInstalar()}
        <div class="section-head"><h2>Aspecto</h2></div>
        <div class="segments" role="group" aria-label="Tema">${[['auto', 'Automático'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([t, n]) => `<button data-do="tema" data-t="${t}" aria-pressed="${window.tema.actual() === t}">${n}</button>`).join('')}</div>
        ${seccionAvisos()}
        ${seccionNube()}
        <section class="section"><div class="section-head"><h2>Copia de seguridad</h2></div><div class="list">
          <button class="item" data-do="exportar">${icon('share')}<span class="grow">Exportar mis datos<small>${copia ? `Última copia: ${hace(copia)}` : 'Aún no has hecho ninguna copia'}</small></span></button>
          <label class="item">${icon('file')}<span class="grow">Importar una copia</span><input type="file" accept=".json,application/json,text/plain" data-change="importar"></label>
        </div></section>
        ${extra}
        <section class="section"><div class="list"><button class="item danger" data-do="borrar-todo">${icon('trash')}<span class="grow">Borrar todos los datos</span></button></div></section>
        <section class="section"><div class="list"><a class="item" href="privacidad.html">${icon('shield')}<span class="grow">Privacidad</span>${icon('next', 'end')}</a></div><p class="hint version">Versión ${VERSION}</p></section>`;
    },
  };
}
