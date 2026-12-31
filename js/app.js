// Pantallas de la app de gimnasio.
import { abrirHoja, avisar, cabecera, cadena, calendario, cerrarHoja, esc, icon, on, pestanas, plural, preguntar, sumarMes, uid, vibrar } from './ui.js';
import { corta, DIAS, diaSemana, hoy, larga, LETRAS, lunesDe, mesDe, SEMANA, sumar } from './fechas.js';
import { crear, discos, ejercicio, enCurso, evolucion, grupo, gruposDe, guardarSesion, record, series, ultima, vaciarSeries, vacio, valido } from './datos.js';
import { borrar, escribir, leer } from './almacen.js';
import { sugerir } from './sugerencias.js';
import { crearAjustes } from './ajustes.js';
import { crearCuenta, mmss, pitar, prepararSonido } from './cuenta-atras.js';
import { activarSinConexion } from './sin-conexion.js';

const raiz = document.getElementById('app');
const almacen = crear((m) => avisar(m, { dura: 9000 }));
let vista = 'hoy', mes = mesDe(hoy()), diaPintado = hoy();
const datos = () => almacen.datos;
const guardar = () => { almacen.guardar(); pintar(); };
const lista = new Intl.ListFormat('es', { type: 'conjunction' });
const kilos = (n) => `${(Number(n) || 0).toLocaleString('es-ES')} kg`;
const nombre = (ex) => ex.name || 'Sin nombre';

// Grupos añadidos solo para hoy, sin tocar el plan semanal.
const K_EXTRA = 'gymlog-extra', K_EMPEZADA = 'gymlog-empezada', K_DESCANSO = 'gymlog-descanso', K_BARRA = 'gymlog-barra';
const subida = (ex) => (ex.step > 0 ? ex.step : 2.5);
const abiertos = new Set(); // ejercicios terminados que se han vuelto a desplegar
function extras() { try { const e = JSON.parse(leer(K_EXTRA)); return e?.dia === hoy() ? e.ids : []; } catch { return []; } }
function gruposHoy() {
  const ids = new Set([...gruposDe(datos(), hoy()).map((c) => c.id), ...extras()]);
  // Un grupo con series marcadas se ve siempre, para que no se guarde nada a escondidas.
  return datos().categories.filter((c) => ids.has(c.id) || c.exercises.some((e) => e.completedSets > 0));
}

// ---------- Hoy ----------
function semana() {
  const lunes = lunesDe(hoy());
  return cadena(SEMANA.map((_, i) => {
    const d = sumar(lunes, i), si = datos().history[d], plan = gruposDe(datos(), d).length;
    return { clase: si ? 'on' : '', extra: `${plan ? '' : 'bare'} ${d === hoy() ? 'today' : ''} ${d > hoy() ? 'next' : ''}`, texto: LETRAS[diaSemana(d)], attrs: si ? `data-do="sesion" data-dia="${d}" aria-label="${larga(d)}, entrenado"` : undefined };
  }));
}
function tarjeta(ex) {
  const n = series(ex), listo = n > 0 && ex.completedSets >= n, id = esc(ex.id), u = ultima(datos(), ex.id), s = subida(ex);
  // Lo terminado se pliega para dejar a la vista lo siguiente.
  if (listo && !abiertos.has(ex.id)) return `<button class="ex folded" data-do="desplegar" data-id="${id}"><span class="ok">${icon('check')}</span><span class="grow"><strong>${esc(nombre(ex))}</strong><small>${plural(n, 'serie', 'series')} con ${kilos(ex.weight)}</small></span>${icon('down')}</button>`;
  const pasos = cadena(Array.from({ length: n }, (_, i) => ({ clase: i < ex.completedSets ? 'on' : '', texto: i + 1, attrs: `data-do="serie" data-id="${id}" data-n="${i + 1}" aria-label="Serie ${i + 1}" aria-pressed="${i < ex.completedSets}"` })));
  return `<article class="ex ${listo ? 'ready' : ''}">
    <div class="ex-top"><h3>${esc(nombre(ex))}</h3><button class="round" data-do="evolucion" data-id="${id}" aria-label="Evolución de ${esc(nombre(ex))}">${icon('line')}</button></div>
    <p class="last">${u ? `Última vez: ${kilos(u.peso)}, ${esc(u.series)}${u.repes ? ` × ${esc(u.repes)}` : ' series'}` : 'Primera vez con este ejercicio'}</p>
    <div class="load"><button class="round" data-do="peso" data-id="${id}" data-n="${-s}" aria-label="Quitar ${s.toLocaleString('es-ES')} kg">${icon('minus')}</button>
      <label class="kg"><input type="number" inputmode="decimal" step="any" min="0" value="${ex.weight}" data-change="campo" data-id="${id}" data-c="weight" aria-label="Peso"><span>kg</span></label>
      <button class="round" data-do="peso" data-id="${id}" data-n="${s}" aria-label="Añadir ${s.toLocaleString('es-ES')} kg">${icon('plus')}</button>
      <span class="reps"><input type="number" inputmode="numeric" min="0" value="${esc(ex.sets)}" placeholder="–" data-change="campo" data-id="${id}" data-c="sets" aria-label="Series"><i>×</i><input type="number" inputmode="numeric" min="0" value="${esc(ex.repsCount)}" placeholder="–" data-change="campo" data-id="${id}" data-c="repsCount" aria-label="Repeticiones"></span></div>
    ${n ? pasos : '<p class="hint" style="margin:0">Pon el número de series para poder marcarlas.</p>'}
    <div class="ex-foot"><input class="note" value="${esc(ex.notes)}" placeholder="Añadir nota" data-change="campo" data-id="${id}" data-c="notes" aria-label="Nota"><button class="raise" data-do="subir" data-id="${id}" aria-pressed="${Boolean(ex.upWeight)}">${icon('raise')}Subir peso</button></div></article>`;
}
function vistaHoy() {
  const grupos = gruposHoy(), c = enCurso(datos()), hecho = datos().history[hoy()];
  const titulo = grupos.length ? lista.format(grupos.map((g) => g.name)) : hecho ? 'Entrenamiento hecho' : 'Hoy descansas';
  const otros = datos().categories.length > grupos.length ? '<button class="btn" data-do="otro-grupo">Entrenar otro grupo</button>' : '';
  return `<header class="top"><div><h1>${esc(titulo)}</h1><p>${larga(hoy())}</p></div></header>
    <div class="panel">${semana()}</div>
    ${grupos.map((g) => `<section class="section"><div class="section-head"><h2>${esc(g.name)}</h2><button class="link" data-do="grupo" data-id="${esc(g.id)}">Editar</button></div>${g.exercises.map(tarjeta).join('') || `<div class="list"><button class="item" data-do="grupo" data-id="${esc(g.id)}">${icon('plus')}<span class="grow">Añadir ejercicios de ${esc(g.name.toLowerCase())}</span></button></div>`}</section>`).join('')}
    ${grupos.length ? `<div class="finish">${c.series ? `<button class="btn main" data-do="terminar">Terminar entrenamiento</button><p class="hint">${plural(c.series, 'serie marcada', 'series marcadas')} en ${plural(c.ejercicios, 'ejercicio', 'ejercicios')}</p>` : ''}${otros}</div>`
    : `<div class="empty"><p>${hecho ? 'Ya has guardado la sesión de hoy.' : 'No hay ningún grupo en el plan de hoy.'}</p>${otros}</div>`}`;
}
function barraDescanso() {
  return `<div class="rest" id="descanso"><button class="rest-time" data-do="descanso-elegir" aria-label="Cambiar el tiempo de descanso"><span id="d-nombre">Descanso</span><b id="d-tiempo"></b></button>
    <button class="round" data-do="descanso-mas" aria-label="15 segundos más">+15</button><button class="round main" id="d-boton" data-do="descanso"></button><i id="d-barra"></i></div>`;
}

// ---------- Rutina ----------
function vistaRutina() {
  const d = datos();
  return `<header class="top"><h1>Rutina</h1></header>
    <section class="section" style="margin-top:0"><div class="section-head"><h2>Semana</h2></div><div class="list">${SEMANA.map((n) => {
      const g = d.categories.filter((c) => d.routine[n].includes(c.id));
      return `<button class="item" data-do="plan" data-d="${n}"><span class="weekday ${n === diaSemana(hoy()) ? 'now' : ''}">${DIAS[n]}</span><span class="grow plan ${g.length ? '' : 'none'}">${g.length ? esc(lista.format(g.map((c) => c.name))) : 'Descanso'}</span>${icon('next', 'end')}</button>`;
    }).join('')}</div></section>
    <section class="section"><div class="section-head"><h2>Grupos</h2><button class="link" data-do="nuevo-grupo">Añadir grupo</button></div>
    ${d.categories.length ? `<div class="list">${d.categories.map((c) => `<button class="item" data-do="grupo" data-id="${esc(c.id)}"><span class="grow">${esc(c.name)}<small>${c.exercises.length ? esc(c.exercises.map(nombre).join(', ')) : 'Sin ejercicios'}</small></span>${icon('next', 'end')}</button>`).join('')}</div>` : '<p class="hint">Crea un grupo muscular para empezar a añadir ejercicios.</p>'}</section>`;
}
let gr = null; // { id, hoja } del grupo abierto
function htmlGrupo() {
  const c = grupo(datos(), gr.id), i = datos().categories.indexOf(c), total = datos().categories.length;
  const ideas = sugerir(c.name).filter((x) => !c.exercises.some((e) => e.name.toLowerCase() === x.toLowerCase()));
  return `${cabecera(c.name)}
    <label class="field" style="margin-top:0"><span>Nombre del grupo</span><input class="input" maxlength="20" value="${esc(c.name)}" data-change="nombre-grupo"></label>
    <section class="section"><div class="section-head"><h2>Ejercicios</h2></div>
    ${c.exercises.map((ex, k) => { const id = esc(ex.id); return `<div class="edit-ex"><div class="ex-top"><input class="input" id="ej-${id}" maxlength="60" value="${esc(ex.name)}" placeholder="Nombre del ejercicio" data-change="campo" data-id="${id}" data-c="name" aria-label="Nombre">
      <button class="round" data-do="orden" data-id="${id}" data-n="-1" aria-label="Subir" ${k ? '' : 'disabled'}>${icon('up')}</button><button class="round" data-do="orden" data-id="${id}" data-n="1" aria-label="Bajar" ${k < c.exercises.length - 1 ? '' : 'disabled'}>${icon('down')}</button></div>
      <div class="row">${[['weight', 'Peso (kg)', 'decimal'], ['sets', 'Series', 'numeric'], ['repsCount', 'Repes', 'numeric']].map(([campo, t, modo]) => `<label class="field"><span>${t}</span><input class="input" type="number" min="0" step="any" inputmode="${modo}" value="${esc(ex[campo])}" data-change="campo" data-id="${id}" data-c="${campo}"></label>`).join('')}
      <button class="round bin" data-do="quitar-ejercicio" data-id="${id}" aria-label="Eliminar ${esc(nombre(ex))}">${icon('trash')}</button></div>
      <details ${ex.rest || ex.step ? 'open' : ''}><summary>Más opciones</summary><div class="row">${[['rest', 'Descanso (segundos)', 'General'], ['step', 'Cada toque (kg)', '2,5']].map(([campo, t, vacio]) => `<label class="field"><span>${t}</span><input class="input" type="number" min="0" step="any" inputmode="decimal" value="${esc(ex[campo])}" placeholder="${vacio}" data-change="campo" data-id="${id}" data-c="${campo}"></label>`).join('')}</div></details></div>`; }).join('') || '<p class="hint">Todavía no hay ejercicios en este grupo.</p>'}
    <button class="btn main" style="margin-top:12px" data-do="nuevo-ejercicio">Añadir ejercicio</button>
    ${ideas.length ? `<p class="hint" style="margin:18px 4px 8px">O elige uno habitual</p><div class="chips">${ideas.map((x) => `<button data-do="nuevo-ejercicio" data-nombre="${esc(x)}">${esc(x)}</button>`).join('')}</div>` : ''}</section>
    <section class="section"><div class="list">
      <button class="item" data-do="orden-grupo" data-n="-1" ${i ? '' : 'hidden'}>${icon('up')}<span class="grow">Mover antes en la lista</span></button>
      <button class="item" data-do="orden-grupo" data-n="1" ${i < total - 1 ? '' : 'hidden'}>${icon('down')}<span class="grow">Mover después en la lista</span></button>
      <button class="item danger" data-do="quitar-grupo">${icon('trash')}<span class="grow">Eliminar grupo</span></button></div></section>`;
}
const refrescarGrupo = () => { if (gr && grupo(datos(), gr.id)) gr.hoja.pintar(htmlGrupo()); };

// ---------- Historial ----------
function vistaHistorial() {
  const cal = calendario(mes, (d) => ({ clase: datos().history[d] ? 'on' : '', extra: `bare ${d === hoy() ? 'today' : ''} ${d > hoy() ? 'next' : ''}`, attrs: datos().history[d] ? `data-do="sesion" data-dia="${d}" aria-label="${larga(d)}, entrenado"` : undefined }));
  const dias = Object.keys(datos().history).filter((d) => mesDe(d) === mes && datos().history[d]).sort().reverse();
  return `<header class="top"><h1>Historial</h1></header><div class="panel">${cal}</div>
    <section class="section"><div class="section-head"><h2>${dias.length ? plural(dias.length, 'entrenamiento', 'entrenamientos') : 'Sin entrenamientos este mes'}</h2></div>
    ${dias.length ? `<div class="list">${dias.map((d) => { const l = datos().logs.filter((x) => x.date === d); return `<button class="item" data-do="sesion" data-dia="${d}"><span class="grow">${larga(d)}<small>${l.length ? `${esc(lista.format([...new Set(l.map((x) => x.catName || 'Sin grupo'))]))}, ${plural(l.length, 'ejercicio', 'ejercicios')}` : 'Sin detalle'}</small></span>${icon('next', 'end')}</button>`; }).join('')}</div>` : ''}</section>`;
}
function grafica(puntos) {
  const W = 340, H = 150, izq = 40, der = 14, arr = 24, aba = 24;
  const pesos = puntos.map((p) => p.peso), min = Math.min(...pesos), max = Math.max(...pesos), r = max - min || 1;
  const t0 = Date.parse(puntos[0].dia), t1 = Date.parse(puntos.at(-1).dia);
  const x = (p) => izq + ((Date.parse(p.dia) - t0) / (t1 - t0)) * (W - izq - der);
  const y = (v) => (max === min ? H / 2 : H - aba - ((v - min) / r) * (H - arr - aba));
  const ult = puntos.at(-1);
  return `<svg class="plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="De ${kilos(puntos[0].peso)} a ${kilos(ult.peso)}">
    ${[...new Set([min, max])].map((v) => `<path class="grid" d="M${izq} ${y(v)}H${W - der}"/><text x="${izq - 8}" y="${y(v) + 4}" text-anchor="end">${v.toLocaleString('es-ES')}</text>`).join('')}
    <polyline points="${puntos.map((p) => `${x(p).toFixed(1)},${y(p.peso).toFixed(1)}`).join(' ')}"/>
    ${(puntos.length < 25 ? puntos : [ult]).map((p) => `<circle cx="${x(p).toFixed(1)}" cy="${y(p.peso).toFixed(1)}" r="${p === ult ? 5 : 3}"/>`).join('')}
    <text x="${izq}" y="${H - 5}">${corta(puntos[0].dia)}</text><text x="${W - der}" y="${H - 5}" text-anchor="end">${corta(ult.dia)}</text></svg>`;
}

// ---------- Pintar ----------
const ajustes = crearAjustes({
  app: 'gimnasio', almacen, vacio, valido, pintar: () => pintar(),
  estaVacio: () => !datos().logs.length && !datos().categories.some((c) => c.exercises.length),
  resumen: (d) => `${plural(d.categories.reduce((n, c) => n + c.exercises.length, 0), 'ejercicio', 'ejercicios')} y ${plural(Object.keys(d.history ?? {}).length, 'sesión', 'sesiones')}`,
});
function pintar() {
  diaPintado = hoy();
  const conDescanso = vista === 'hoy' && gruposHoy().some((g) => g.exercises.length);
  raiz.innerHTML = `<main class="screen ${conDescanso ? 'with-rest' : ''}">${{ hoy: vistaHoy, rutina: vistaRutina, historial: vistaHistorial, ajustes: ajustes.html }[vista]()}</main>${conDescanso ? barraDescanso() : ''}
    ${pestanas([['hoy', 'weights', 'Hoy'], ['rutina', 'list', 'Rutina'], ['historial', 'calendar', 'Historial'], ['ajustes', 'settings', 'Ajustes']], vista)}`;
  pintarDescanso(); pantallaEncendida();
}

// ---------- Descanso entre series ----------
let acabado = false;
const cuenta = crearCuenta({ alPasar: () => pintarDescanso(), alAcabar: () => { acabado = true; pitar(); vibrar([200, 100, 200]); pintarDescanso(); } });
function pintarDescanso() {
  const caja = document.getElementById('descanso'); if (!caja) return;
  caja.classList.toggle('over', acabado);
  document.getElementById('d-nombre').textContent = acabado ? 'A por la siguiente' : 'Descanso';
  document.getElementById('d-tiempo').textContent = mmss(cuenta.segundos);
  document.getElementById('d-barra').style.width = `${cuenta.enMarcha || cuenta.segundos < cuenta.total ? (cuenta.segundos / cuenta.total) * 100 : 0}%`;
  const b = document.getElementById('d-boton'), estado = cuenta.enMarcha ? 'pause' : 'play';
  if (b.dataset.icono !== estado) { b.dataset.icono = estado; b.innerHTML = icon(estado); b.setAttribute('aria-label', cuenta.enMarcha ? 'Pausar' : 'Empezar descanso'); }
}
const general = () => Number(leer(K_DESCANSO)) || 90;
function descansar(ex) { acabado = false; prepararSonido(); cuenta.fijar(ex.rest > 0 ? ex.rest : general()); cuenta.empezar(); }

// La pantalla no se apaga mientras hay un entrenamiento en marcha.
let bloqueo = null;
async function pantallaEncendida() {
  const si = vista === 'hoy' && !document.hidden && enCurso(datos()).series > 0;
  try {
    if (si && (!bloqueo || bloqueo.released)) bloqueo = await navigator.wakeLock?.request('screen');
    else if (!si && bloqueo) { await bloqueo.release(); bloqueo = null; }
  } catch { /* no disponible o batería baja */ }
}
document.addEventListener('visibilitychange', pantallaEncendida);

// ---------- Acciones ----------
let hojaDiscos = null;
function nuevoGrupo() {
  const c = { id: uid(), name: 'Nuevo grupo', exercises: [] };
  datos().categories.push(c); guardar(); abrirGrupo(c.id);
  const campo = gr.hoja.el.querySelector('[data-change=nombre-grupo]'); campo.focus(); campo.select();
}
function abrirGrupo(id) { gr = { id }; gr.hoja = abrirHoja(htmlGrupo(), { alCerrar: () => { gr = null; pintar(); } }); }

on({
  ir: ({ a }) => { vista = a; mes = mesDe(hoy()); pintar(); scrollTo(0, 0); },
  mes: ({ n }) => { mes = sumarMes(mes, Number(n)); pintar(); },

  serie: ({ id, n }) => {
    const { ex } = ejercicio(datos(), id), k = Number(n), sube = k > ex.completedSets;
    ex.completedSets = sube ? k : k - 1;
    if (!leer(K_EMPEZADA)) escribir(K_EMPEZADA, hoy());
    if (!enCurso(datos()).series) borrar(K_EMPEZADA);
    if (sube && k >= series(ex)) abiertos.delete(id);
    if (sube) { vibrar(40); descansar(ex); }
    const antes = record(datos(), id), esRecord = sube && antes > 0 && ex.weight > antes && leer('gymlog-record') !== `${id}:${ex.weight}`;
    guardar();
    if (esRecord) { escribir('gymlog-record', `${id}:${ex.weight}`); vibrar([60, 40, 60]); avisar(`Récord en ${nombre(ex)}: ${kilos(ex.weight)} (antes ${kilos(antes)})`, { dura: 4500 }); }
  },
  peso: ({ id, n }) => { const { ex } = ejercicio(datos(), id); ex.weight = Math.max(0, Math.round(((Number(ex.weight) || 0) + Number(n)) * 100) / 100); if (n > 0) ex.upWeight = false; guardar(); },
  desplegar: ({ id }) => { abiertos.add(id); pintar(); },
  discos: ({ id, barra }) => {
    if (barra) escribir(K_BARRA, barra);
    const { ex } = ejercicio(datos(), id), b = Number(leer(K_BARRA)) || 20, r = discos(ex.weight, b);
    const html = `${cabecera('Discos por lado')}<p class="hint" style="margin-top:0">Para ${kilos(ex.weight)} en total</p>
      <div class="plates">${!r ? `<p>La barra ya pesa más de ${kilos(ex.weight)}.</p>` : r.lado.length ? r.lado.map((x) => `<i data-p="${x}">${x.toLocaleString('es-ES')}</i>`).join('') : '<p>Solo la barra.</p>'}</div>
      ${r?.falta ? `<p class="hint">Faltan ${kilos(r.falta)}: no se pueden montar con discos normales.</p>` : ''}
      <div class="field"><span>Peso de la barra</span><div class="segments">${[20, 15, 10].map((x) => `<button data-do="discos" data-id="${esc(id)}" data-barra="${x}" aria-pressed="${b === x}">${x} kg</button>`).join('')}</div></div>`;
    if (barra) hojaDiscos.pintar(html); else hojaDiscos = abrirHoja(html, { pequena: true });
  },
  subir: ({ id }) => { const { ex } = ejercicio(datos(), id); ex.upWeight = !ex.upWeight; guardar(); if (ex.upWeight) avisar('Apuntado para subir peso la próxima vez'); },
  campo: ({ id, c }, el) => {
    const { ex } = ejercicio(datos(), id); if (!ex) return;
    if (c === 'name' || c === 'notes') ex[c] = el.value.trim();
    else if (c === 'weight') { const w = Math.max(0, parseFloat(el.value) || 0); if (w > ex.weight) ex.upWeight = false; ex.weight = w; }
    else if (c === 'rest' || c === 'step') ex[c] = Math.min(3600, Math.max(0, parseFloat(el.value) || 0)) || null;
    else ex[c] = Math.min(99, Math.max(0, parseInt(el.value, 10) || 0)) || '';
    if (c === 'sets') ex.completedSets = Math.min(ex.completedSets, series(ex));
    almacen.guardar();
    // Solo se repinta si cambia algo visible; así no se cierra el teclado al saltar de campo.
    if (!gr && c === 'sets') pintar();
  },
  terminar: async () => {
    const c = enCurso(datos());
    if (!await preguntar('Terminar entrenamiento', `Se guardarán ${plural(c.series, 'serie', 'series')} de ${plural(c.ejercicios, 'ejercicio', 'ejercicios')} en el historial.`, { si: 'Guardar sesión', no: 'Seguir' })) return;
    const hechos = datos().categories.flatMap((x) => x.exercises).filter((e) => e.completedSets > 0).map((e) => ({ nombre: nombre(e), series: e.completedSets, repes: e.repsCount, peso: Number(e.weight) || 0, antes: record(datos(), e.id), ult: ultima(datos(), e.id) }));
    guardarSesion(datos()); borrar(K_EMPEZADA); borrar(K_EXTRA); abiertos.clear(); acabado = false; cuenta.fijar(general()); guardar(); scrollTo(0, 0);
    const volumen = hechos.reduce((t, e) => t + e.series * (Number(e.repes) || 0) * e.peso, 0);
    const cambio = (e) => (e.antes && e.peso > e.antes ? 'Récord' : !e.ult ? 'Primera vez' : e.peso === e.ult.peso ? 'Igual que la última vez' : `${e.peso > e.ult.peso ? '+' : ''}${kilos(Math.round((e.peso - e.ult.peso) * 100) / 100)} que la última vez`);
    abrirHoja(`${cabecera('Entrenamiento guardado')}<dl class="stats"><div><dt>Ejercicios</dt><dd>${c.ejercicios}</dd></div><div><dt>Series</dt><dd>${c.series}</dd></div>${volumen ? `<div><dt>Peso movido</dt><dd>${kilos(volumen)}</dd></div>` : ''}</dl>
      <div class="list">${hechos.map((e) => `<div class="item"><span class="grow">${esc(e.nombre)}<small>${cambio(e)}</small></span><b class="num">${kilos(e.peso)}</b></div>`).join('')}</div>
      <div class="btns"><button class="btn main" data-do="cerrar">Listo</button></div>`);
  },
  'otro-grupo': () => {
    const vistos = new Set(gruposHoy().map((c) => c.id));
    abrirHoja(`${cabecera('Entrenar otro grupo')}<div class="list">${datos().categories.filter((c) => !vistos.has(c.id)).map((c) => `<button class="item" data-do="usar-grupo" data-id="${esc(c.id)}"><span class="grow">${esc(c.name)}<small>${plural(c.exercises.length, 'ejercicio', 'ejercicios')}</small></span>${icon('plus', 'end')}</button>`).join('')}</div><p class="hint">Solo para hoy. Tu plan semanal no cambia.</p>`);
  },
  'usar-grupo': ({ id }) => { escribir(K_EXTRA, JSON.stringify({ dia: hoy(), ids: [...extras(), id] })); cerrarHoja(); pintar(); },

  descanso: () => { if (cuenta.enMarcha) cuenta.pausar(); else { acabado = false; prepararSonido(); cuenta.empezar(); } },
  'descanso-reiniciar': () => { acabado = false; cuenta.reiniciar(); cerrarHoja(); },
  'descanso-mas': () => { acabado = false; prepararSonido(); cuenta.sumar(15); },
  'descanso-elegir': () => abrirHoja(`${cabecera('Descanso entre series')}<div class="chips">${[45, 60, 90, 120, 180].map((s) => `<button data-do="descanso-fijar" data-s="${s}" aria-pressed="${cuenta.total === s}">${mmss(s).replace(/^0/, '')}</button>`).join('')}</div>
    <div class="row" style="align-items:flex-end"><label class="field"><span>Otro, en segundos</span><input class="input" id="d-otro" type="number" inputmode="numeric" min="5" max="3600" placeholder="75"></label><button class="btn main" data-do="descanso-otro">Usar</button></div><button class="btn" style="margin-top:14px" data-do="descanso-reiniciar">Volver a empezar la cuenta</button>`, { pequena: true }),
  'descanso-fijar': ({ s }) => { escribir(K_DESCANSO, s); acabado = false; cuenta.fijar(Number(s)); cerrarHoja(); },
  'descanso-otro': () => { const s = parseInt(document.getElementById('d-otro').value, 10); if (!(s >= 5 && s <= 3600)) { avisar('Escribe entre 5 y 3600 segundos'); return; } escribir(K_DESCANSO, String(s)); acabado = false; cuenta.fijar(s); cerrarHoja(); },

  plan: ({ d }) => abrirHoja(`${cabecera(DIAS[d])}<div class="list">${datos().categories.map((c) => `<label class="item check"><span class="grow">${esc(c.name)}</span><input type="checkbox" data-change="plan-grupo" data-d="${d}" data-id="${esc(c.id)}" ${datos().routine[d].includes(c.id) ? 'checked' : ''}></label>`).join('') || '<p class="item">Crea primero un grupo muscular.</p>'}</div><p class="hint">Sin nada marcado, es día de descanso.</p>`),
  'plan-grupo': ({ d, id }, el) => { const r = datos().routine; r[d] = r[d].filter((x) => x !== id); if (el.checked) r[d].push(id); guardar(); },

  grupo: ({ id }) => abrirGrupo(id),
  'nuevo-grupo': nuevoGrupo,
  'nombre-grupo': (_, el) => { const c = gr && grupo(datos(), gr.id); if (!c) return; const n = el.value.trim(); if (!n) { el.value = c.name; return; } c.name = n; guardar(); gr.hoja.el.querySelector('h2').textContent = n; },
  'orden-grupo': ({ n }) => { const l = datos().categories, i = l.findIndex((c) => c.id === gr.id), j = i + Number(n); [l[i], l[j]] = [l[j], l[i]]; guardar(); refrescarGrupo(); avisar(`Ahora está en el puesto ${j + 1} de ${l.length}`); },
  'quitar-grupo': async () => {
    const { id } = gr, c = grupo(datos(), id);
    if (!await preguntar('Eliminar grupo', `Se borrará «${c.name}» con ${plural(c.exercises.length, 'ejercicio', 'ejercicios')}. Las sesiones guardadas se conservan.`, { si: 'Eliminar', peligro: true })) return;
    const i = datos().categories.indexOf(c), rutina = structuredClone(datos().routine);
    datos().categories.splice(i, 1);
    for (const d in datos().routine) datos().routine[d] = datos().routine[d].filter((x) => x !== id);
    almacen.guardar(); cerrarHoja();
    avisar(`${c.name}: eliminado`, { boton: 'Deshacer', hacer: () => { datos().categories.splice(i, 0, c); datos().routine = rutina; guardar(); } });
  },
  'nuevo-ejercicio': ({ nombre: n = '' }) => {
    const ex = { id: uid(), name: n, weight: 0, sets: 3, repsCount: 10, completedSets: 0, upWeight: false, notes: '' };
    grupo(datos(), gr.id).exercises.push(ex); almacen.guardar(); refrescarGrupo(); if (!n) document.getElementById(`ej-${ex.id}`).focus();
  },
  orden: ({ id, n }) => { const l = grupo(datos(), gr.id).exercises, i = l.findIndex((e) => e.id === id), j = i + Number(n); [l[i], l[j]] = [l[j], l[i]]; almacen.guardar(); refrescarGrupo(); },
  'quitar-ejercicio': ({ id }) => {
    const { c, ex } = ejercicio(datos(), id), i = c.exercises.indexOf(ex);
    c.exercises.splice(i, 1); almacen.guardar(); refrescarGrupo();
    avisar(`${nombre(ex)}: eliminado`, { boton: 'Deshacer', hacer: () => { grupo(datos(), c.id)?.exercises.splice(i, 0, ex); guardar(); refrescarGrupo(); } });
  },

  sesion: ({ dia }) => {
    const m = new Map();
    datos().logs.filter((l) => l.date === dia).forEach((l) => { const k = l.catName || 'Sin grupo'; m.set(k, [...(m.get(k) ?? []), l]); });
    abrirHoja(`${cabecera(larga(dia))}${[...m].map(([g, ls]) => `<section class="section" style="margin-top:12px"><div class="section-head"><h2>${esc(g)}</h2></div><div class="list">${ls.map((l) => `<button class="item" data-do="evolucion" data-id="${esc(l.id)}" data-nombre="${esc(l.name)}"><span class="grow">${esc(l.name || 'Sin nombre')}<small>${plural(Number(l.sets) || 0, 'serie', 'series')}${l.repsCount ? ` de ${esc(l.repsCount)}` : ''}</small></span><b class="num">${kilos(l.weight)}</b></button>`).join('')}</div></section>`).join('') || '<p class="hint">Este día está marcado como entrenado, pero no tiene ejercicios guardados.</p>'}
      <button class="btn danger" style="margin-top:20px" data-do="quitar-sesion" data-dia="${dia}">Eliminar sesión</button>`);
  },
  'quitar-sesion': ({ dia }) => {
    const antes = { logs: datos().logs.filter((l) => l.date === dia), h: datos().history[dia] };
    datos().logs = datos().logs.filter((l) => l.date !== dia); delete datos().history[dia]; cerrarHoja(); guardar();
    avisar('Sesión eliminada', { boton: 'Deshacer', hacer: () => { datos().logs.push(...antes.logs); datos().history[dia] = antes.h; guardar(); } });
  },
  evolucion: ({ id, nombre: n }) => {
    const { ex } = ejercicio(datos(), id), p = evolucion(datos(), id), logs = datos().logs.filter((l) => l.id === id).sort((a, b) => b.date.localeCompare(a.date));
    const dif = p.length > 1 ? Math.round((p.at(-1).peso - p[0].peso) * 100) / 100 : 0;
    abrirHoja(`${cabecera(ex ? nombre(ex) : n || 'Ejercicio')}${!p.length ? '<p class="hint" style="margin-top:0">Aquí verás cómo cambia el peso cuando guardes tu primera sesión con este ejercicio.</p>' : `
      <dl class="stats"><div><dt>Último peso</dt><dd>${kilos(p.at(-1).peso)}</dd></div><div><dt>Récord</dt><dd>${kilos(Math.max(...p.map((x) => x.peso)))}</dd></div>${p.length > 1 ? `<div><dt>Desde el inicio</dt><dd>${dif > 0 ? '+' : ''}${kilos(dif)}</dd></div>` : ''}</dl>
      ${ex ? `<button class="btn" style="margin-bottom:14px" data-do="discos" data-id="${esc(id)}">Qué discos poner en la barra</button>` : ''}${p.length > 1 ? `<div class="panel">${grafica(p)}</div>` : '<p class="hint">Con otra sesión verás la gráfica.</p>'}
      <section class="section"><div class="section-head"><h2>Sesiones</h2></div><div class="list">${logs.map((l) => `<div class="item"><span class="grow">${larga(l.date)}<small>${plural(Number(l.sets) || 0, 'serie', 'series')}${l.repsCount ? ` de ${esc(l.repsCount)}` : ''}</small></span><b class="num">${kilos(l.weight)}</b></div>`).join('')}</div></section>`}`);
  },
});

// Si quedó un entrenamiento de otro día sin guardar, se pregunta qué hacer con él.
async function revisarOlvidado() {
  const dia = leer(K_EMPEZADA), c = enCurso(datos());
  if (!dia || dia >= hoy()) return;
  if (!c.series) { borrar(K_EMPEZADA); return; }
  if (document.querySelector('dialog[open]')) return;
  const r = await preguntar('Entrenamiento sin guardar', `Marcaste ${plural(c.series, 'serie', 'series')} el ${larga(dia).toLowerCase()} y no lo terminaste.`, { si: 'Guardar', no: 'Descartar' });
  if (r === null) return;
  if (r) guardarSesion(datos(), dia); else vaciarSeries(datos());
  borrar(K_EMPEZADA); guardar(); avisar(r ? 'Sesión guardada' : 'Series desmarcadas');
}

almacen.alCambiar(({ deLaNube }) => { if (deLaNube) { while (document.querySelector('dialog[open]')) cerrarHoja(); pintar(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden || diaPintado === hoy()) return; pintar(); revisarOlvidado(); });

almacen.cargar();
cuenta.fijar(general());
pintar(); revisarOlvidado();
ajustes.nube.sincronizar();
activarSinConexion();
