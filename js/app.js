// Pantallas de la app de gimnasio.
import { abrirHoja, avisar, avisoInstalar, cabecera, cadena, calendario, cerrarHoja, esc, hayHoja, icon, on, pantallaDeError, pestanas, pintarEn, plural, preguntar, sumarMes, uid, vibrar } from './ui.js';
import { corta, DIAS, diaSemana, hoy, larga, LETRAS, lunesDe, mesDe, SEMANA, sumar } from './fechas.js';
import { ajustar, calienta, cardio, crear, discos, ejercicio, enCurso, evolucion, grupo, gruposDe, guardarSesion, maximo, otraFila, ponerPeso, record, resumir, resumirRegistro, semanasSeguidas, trabajo, ultima, vaciarSeries, vacio, valido, volumen } from './datos.js';
import { borrar, escribir, leer } from './almacen.js';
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
// Cantidad con su unidad: minutos en cardio, kilos en lo demás.
const carga = (n, ex) => (ex?.mode === 'cardio' ? `${(Number(n) || 0).toLocaleString('es-ES')} min` : Number(n) ? kilos(n) : 'Sin peso');
const sinEjercicios = () => !datos().categories.some((c) => c.exercises.length);
const nombre = (ex) => ex.name || 'Sin nombre';

// Grupos añadidos solo para hoy, sin tocar el plan semanal.
const K_EXTRA = 'gymlog-extra', K_EMPEZADA = 'gymlog-empezada', K_DESCANSO = 'gymlog-descanso', K_BARRA = 'gymlog-barra';
const subida = (ex) => (ex.step > 0 ? ex.step : cardio(ex) ? 5 : 2.5);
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
// Un ejercicio abierto cada vez: el que toque, o el que elijas.
let abierto = null; // id del ejercicio abierto; '' si se han cerrado todos
const elegida = new Map(); // id del ejercicio -> serie que se está viendo
const completo = (ex) => ex.filas.length > 0 && ex.filas.every((f) => f.ok);
const lineales = () => gruposHoy().flatMap((g) => g.exercises);
function cualAbierto() {
  if (abierto === '') return null;
  const l = lineales();
  return l.find((e) => e.id === abierto) ?? l.find((e) => !completo(e)) ?? null;
}
const cual = (ex) => { const i = elegida.get(ex.id); return i < ex.filas.length ? i : Math.max(0, ex.filas.findIndex((f) => !f.ok)); };
const nombreSerie = (ex, i) => (calienta(ex.filas[i]) ? 'Calentamiento' : `Serie ${ex.filas.slice(0, i + 1).filter((f) => !calienta(f)).length}`);
// «3 × 10 con 40 kg» si todas son iguales; si no, serie por serie.
function resumenSeries(l, ex) {
  if (!l.length) return 'Sin series';
  if (cardio(ex)) return carga(l[0].w, ex);
  const igual = l.every((f) => f.w === l[0].w && f.r === l[0].r);
  const peso = (w) => (w ? kilos(w) : 'sin peso');
  return igual ? `${l.length} × ${l[0].r || '–'}, ${peso(l[0].w)}` : l.map((f) => `${f.w ? f.w.toLocaleString('es-ES') : '–'}×${f.r || '–'}`).join('\u2003');
}
const regulador = (ex, c, texto, valor, paso, unidad) => `<div class="dial"><span>${texto}</span>
  <button class="round" data-do="ajusta" data-id="${esc(ex.id)}" data-c="${c}" data-n="${-paso}" aria-label="Quitar ${paso.toLocaleString('es-ES')} ${unidad}">${icon('minus')}</button>
  <label><input id="v-${c}" type="number" inputmode="${c === 'w' ? 'decimal' : 'numeric'}" step="any" min="0" value="${valor}" placeholder="0" data-change="fila" data-id="${esc(ex.id)}" data-c="${c}" aria-label="${texto}"></label>
  <button class="round" data-do="ajusta" data-id="${esc(ex.id)}" data-c="${c}" data-n="${paso}" aria-label="Añadir ${paso.toLocaleString('es-ES')} ${unidad}">${icon('plus')}</button></div>`;

function tarjeta(ex) {
  const id = esc(ex.id), total = ex.filas.length, hechas = ex.filas.filter((f) => f.ok).length, listo = completo(ex);
  if (cualAbierto()?.id !== ex.id) return `<button class="ex folded" data-k="c-${id}" data-do="abrir" data-id="${id}" aria-expanded="false"><span class="ok ${listo ? '' : 'pend'}">${listo ? icon('check') : `${hechas}/${total}`}</span><span class="grow"><strong>${esc(nombre(ex))}</strong><small>${resumenSeries(ex.filas.filter((f) => !calienta(f)), ex)}</small></span>${ex.upWeight && !listo ? `<span class="up" aria-label="Toca subir">${icon('raise')}</span>` : ''}${icon('down')}</button>`;
  const u = ultima(datos(), ex.id), i = cual(ex), f = ex.filas[i], s = subida(ex);
  const circulos = cadena(ex.filas.map((x, k) => ({ clase: x.ok ? 'on' : '', extra: `${k === i ? 'now' : ''} ${calienta(x) ? 'warm' : ''}`, texto: calienta(x) ? 'C' : ex.filas.slice(0, k + 1).filter((y) => !calienta(y)).length, pie: `${x.w ? x.w.toLocaleString('es-ES') : '–'}×${x.r || '–'}`, attrs: `data-do="ver-serie" data-id="${id}" data-n="${k}" aria-pressed="${k === i}" aria-label="${nombreSerie(ex, k)}${x.ok ? ', hecha' : ''}"` })));
  return `<article class="ex open" data-k="a-${id}">
    <div class="ex-top"><button class="ex-name" data-do="cerrar-ex" aria-expanded="true"><h3>${esc(nombre(ex))}</h3></button><button class="round" data-do="evolucion" data-id="${id}" aria-label="Evolución de ${esc(nombre(ex))}">${icon('line')}</button></div>
    <p class="last">${u ? `Última vez: ${resumenSeries(trabajo(u.registro), ex)}` : 'Primera vez con este ejercicio'}</p>
    ${ex.upWeight && u && u.peso > 0 && ex.weight === u.peso && !hechas ? `<button class="suggest" data-do="sube-todo" data-id="${id}">${icon('raise')}Hoy toca subir a ${carga(u.peso + s, ex)}</button>` : ''}
    ${cardio(ex) ? '' : `<div class="sets">${circulos}<button class="add-set" data-do="mas-serie" data-id="${id}" aria-label="Añadir serie">${icon('plus')}</button></div>`}
    ${f ? `${regulador(ex, 'w', cardio(ex) ? 'Minutos' : 'Peso', f.w || '', s, cardio(ex) ? 'min' : 'kg')}${cardio(ex) ? '' : regulador(ex, 'r', 'Repes', f.r, 1, 'repeticiones')}
    <button class="btn ${f.ok ? '' : 'main'} big" data-do="hecha" data-id="${id}">${f.ok ? `Desmarcar ${cardio(ex) ? '' : nombreSerie(ex, i).toLowerCase()}` : cardio(ex) ? 'Hecho' : `${nombreSerie(ex, i)} ${calienta(f) ? 'hecho' : 'hecha'}`}</button>` : '<p class="hint">Añade una serie para empezar.</p>'}
    <div class="ex-foot"><input class="note" value="${esc(ex.notes)}" placeholder="Añadir nota" data-change="campo" data-id="${id}" data-c="notes" aria-label="Nota"><button class="round" data-do="opciones" data-id="${id}" aria-label="Más opciones de ${esc(nombre(ex))}">${icon('more')}</button></div></article>`;
}
// Tiempo que llevas entrenando, desde la primera serie.
const empezada = () => { const [dia, t] = (leer(K_EMPEZADA) ?? '').split('|'); return dia ? { dia, t: Number(t) || 0 } : null; };
const minutos = () => { const e = empezada(); return e?.t && e.dia === hoy() ? Math.min(300, Math.max(1, Math.round((Date.now() - e.t) / 60000))) : 0; };

function vistaHoy() {
  const grupos = gruposHoy(), c = enCurso(datos()), hecho = datos().history[hoy()];
  const min = c.series ? minutos() : 0;
  const titulo = grupos.length ? lista.format(grupos.map((g) => g.name)) : hecho ? 'Entrenamiento hecho' : 'Hoy descansas';
  if (sinEjercicios()) return `<header class="top"><div><h1>Hoy</h1><p>${larga(hoy())}</p></div></header>${avisoInstalar()}
    <div class="empty"><h2>Tu rutina está vacía</h2><p>Añade lo que haces cada día de la semana y aquí verás lo que toca.</p><button class="btn main" data-do="ir" data-a="rutina">Crear mi rutina</button></div>`;
  const vistos = new Set(grupos.map((g) => g.id)), otros = datos().categories.some((c) => c.exercises.length && !vistos.has(c.id)) ? '<button class="btn" data-do="otro-grupo">Entrenar otro grupo</button>' : '';
  return `${avisoInstalar()}<header class="top"><div><h1>${esc(titulo)}</h1><p>${larga(hoy())}${min ? `, llevas ${min} min` : ''}</p></div></header>
    ${c.series ? '' : `<div class="panel" data-k="semana">${semana()}</div>`}
    ${grupos.map((g) => `<section class="section" data-k="g-${esc(g.id)}"><div class="section-head"><h2>${esc(g.name)}</h2><button class="link" data-do="ver-rutina" data-id="${esc(g.id)}">Editar</button></div>${g.exercises.map(tarjeta).join('') || `<div class="list">${botonEjercicio(g)}</div>`}</section>`).join('')}
    ${grupos.length ? `<div class="finish">${c.series ? `<button class="btn main" data-do="terminar">Terminar entrenamiento</button><p class="hint">${plural(c.series, 'serie marcada', 'series marcadas')} en ${plural(c.ejercicios, 'ejercicio', 'ejercicios')}</p>` : ''}${otros}</div>`
    : `<div class="empty"><p>${hecho ? 'Ya has guardado la sesión de hoy.' : 'No hay ningún grupo en el plan de hoy.'}</p>${otros}</div>`}`;
}
function barraDescanso() {
  return `<div class="rest" id="descanso"><button class="rest-time" data-do="descanso-elegir" aria-label="Cambiar el tiempo de descanso"><span id="d-nombre">Descanso</span><b id="d-tiempo"></b></button>
    <button class="round" data-do="descanso-mas" aria-label="15 segundos más">+15</button><button class="round main" id="d-boton" data-do="descanso"></button><i id="d-barra"></i></div>`;
}

// ---------- Rutina ----------
// Se elige un día arriba y debajo está lo que se hace ese día, listo para cambiarlo ahí mismo.
let dsel = diaSemana(hoy());
const diaMin = (n) => DIAS[n].toLowerCase();
const diasDe = (c) => SEMANA.filter((n) => datos().routine[n].includes(c.id));
const botonEjercicio = (g) => `<button class="item add" data-k="mas-${esc(g.id)}" data-do="nuevo-ejercicio" data-g="${esc(g.id)}">${icon('plus')}<span class="grow">Añadir ejercicio</span></button>`;
function bloque(c) {
  const otros = diasDe(c).filter((n) => n !== dsel);
  return `<section class="section" data-k="b-${esc(c.id)}" data-bloque="${esc(c.id)}"><div class="section-head"><h2>${esc(c.name)}${otros.length ? `<small>También ${esc(lista.format(otros.map((n) => `el ${diaMin(n)}`)))}</small>` : ''}</h2><button class="round" data-do="grupo" data-id="${esc(c.id)}" aria-label="Opciones de ${esc(c.name)}">${icon('more')}</button></div>
    <div class="list">${c.exercises.map((ex) => `<button class="item" data-k="i-${esc(ex.id)}" data-do="editar-ejercicio" data-id="${esc(ex.id)}"><span class="grow"><strong>${esc(nombre(ex))}</strong><small>${resumenSeries(ex.filas.filter((f) => !calienta(f)), ex)}</small></span>${icon('next', 'end')}</button>`).join('')}${botonEjercicio(c)}</div></section>`;
}
function vistaRutina() {
  const d = datos(), del = (n) => d.categories.filter((c) => d.routine[n].includes(c.id)), suyos = del(dsel);
  // Un grupo sin día ni ejercicios no aporta nada, así que no se enseña.
  const sueltos = d.categories.filter((c) => c.exercises.length && !diasDe(c).length);
  const hay = SEMANA.some((n) => del(n).length);
  const semana = cadena(SEMANA.map((n) => { const g = del(n); return { clase: g.length ? 'on' : '', extra: n === dsel ? 'now' : '', texto: LETRAS[n], pie: g.length ? `${esc(g[0].name)}${g.length > 1 ? `<br>+${g.length - 1}` : ''}` : hay ? '' : undefined, attrs: `data-do="dia" data-d="${n}" aria-pressed="${n === dsel}" aria-label="${DIAS[n]}, ${g.length ? esc(lista.format(g.map((c) => c.name))) : 'descanso'}"` }; }));
  return `<header class="top"><h1>Rutina</h1></header><div class="panel week">${semana}</div>
    <h2 class="day-title">${DIAS[dsel]}${dsel === diaSemana(hoy()) ? '<small>Hoy</small>' : ''}</h2>
    ${suyos.map(bloque).join('') || '<p class="rest-day">Día de descanso</p>'}
    <button class="btn ${suyos.length ? '' : 'main'} add-group" data-do="nuevo-grupo">${suyos.length ? 'Añadir otro grupo' : 'Añadir grupo'}</button>
    ${sueltos.length ? `<h2 class="day-title">Sin día</h2>${sueltos.map(bloque).join('')}` : ''}`;
}

let gr = null; // { id, hoja } del grupo abierto
function htmlGrupo() {
  const c = grupo(datos(), gr.id), suyos = diasDe(c);
  return `${cabecera(c.name)}
    <label class="field" style="margin-top:0"><span>Nombre</span><input class="input" maxlength="20" value="${esc(c.name)}" data-change="nombre-grupo"></label>
    <div class="field"><span>Qué días lo entrenas</span><div class="pick-days">${SEMANA.map((n) => `<button data-do="grupo-dia" data-d="${n}" aria-pressed="${suyos.includes(n)}" aria-label="${DIAS[n]}">${LETRAS[n]}</button>`).join('')}</div></div>
    <div class="list" style="margin-top:22px"><button class="item" data-do="orden-grupo" data-n="-1">${icon('up')}<span class="grow">Hacerlo antes</span></button>
      <button class="item" data-do="orden-grupo" data-n="1">${icon('down')}<span class="grow">Hacerlo después</span></button>
      <button class="item danger" data-do="quitar-grupo">${icon('trash')}<span class="grow">Eliminar grupo</span></button></div>`;
}
const refrescarGrupo = () => { if (gr && grupo(datos(), gr.id)) gr.hoja.pintar(htmlGrupo()); };

// Ficha de un ejercicio, para crearlo o cambiarlo.
let ej = null; // { id, g, modo, hoja }; sin id, es nuevo
const contador = (id, texto, valor, paso, unidad) => `<div class="dial"><span>${texto}</span>
  <button class="round" data-do="contar" data-c="${id}" data-n="${-paso}" aria-label="Quitar ${paso.toLocaleString('es-ES')} ${unidad}">${icon('minus')}</button>
  <input id="${id}" type="number" inputmode="${id === 'e-weight' ? 'decimal' : 'numeric'}" step="any" min="0" value="${esc(valor)}" placeholder="0" aria-label="${texto}">
  <button class="round" data-do="contar" data-c="${id}" data-n="${paso}" aria-label="Añadir ${paso.toLocaleString('es-ES')} ${unidad}">${icon('plus')}</button></div>`;
function htmlEjercicio(ex) {
  const c = ej.modo === 'cardio', oculto = (si) => (si ? 'hidden' : '');
  return `${cabecera(ej.id ? 'Editar ejercicio' : 'Nuevo ejercicio')}
    <label class="field" style="margin-top:0"><span>Nombre</span><input class="input" id="e-nombre" maxlength="60" value="${esc(ex.name)}" autocomplete="off" enterkeyhint="done"></label>
    <div class="segments" style="margin:16px 0 12px">${[['fuerza', 'Series y peso'], ['cardio', 'Tiempo']].map(([m, t]) => `<button data-do="modo" data-m="${m}" aria-pressed="${ej.modo === m}">${t}</button>`).join('')}</div>
    <div class="panel"><div data-fuerza ${oculto(c)}>${contador('e-sets', 'Series', ex.sets, 1, 'series')}${contador('e-repsCount', 'Repeticiones', ex.repsCount, 1, 'repeticiones')}${contador('e-weight', 'Peso (kg)', c ? '' : ex.weight || '', c ? 2.5 : subida(ex), 'kg')}</div>
      <div data-cardio ${oculto(!c)}>${contador('e-min', 'Minutos', c ? ex.weight || '' : '', c ? subida(ex) : 5, 'min')}</div></div>
    <details ${ex.rest || ex.step ? 'open' : ''}><summary>Más opciones</summary><div class="row"><label class="field" data-fuerza ${oculto(c)}><span>Descanso (segundos)</span><input class="input" id="e-rest" type="number" min="0" inputmode="numeric" value="${esc(ex.rest)}" placeholder="General"></label><label class="field"><span>Cada toque de + suma</span><input class="input" id="e-step" type="number" min="0" step="any" inputmode="decimal" value="${esc(ex.step)}" placeholder="${c ? '5' : '2,5'}"></label></div></details>
    ${ej.id ? `<div class="btns"><button class="btn main" data-do="cerrar">Listo</button></div>
    <div class="list" style="margin-top:18px"><button class="item" data-do="orden" data-n="-1">${icon('up')}<span class="grow">Hacerlo antes</span></button><button class="item" data-do="orden" data-n="1">${icon('down')}<span class="grow">Hacerlo después</span></button><button class="item danger" data-do="quitar-ejercicio">${icon('trash')}<span class="grow">Eliminar ejercicio</span></button></div>`
    : '<div class="btns"><button class="btn" data-do="crear-ejercicio" data-otro="1">Añadir y seguir</button><button class="btn main" data-do="crear-ejercicio">Añadir</button></div>'}`;
}
// Pasa al ejercicio lo escrito en la ficha. Solo toca lo que ha cambiado, para no igualar series con pesos distintos.
function aplicarFicha(ex, el, todo) {
  const campo = (id) => el.querySelector(`#${id}`), nuevoModo = ex.mode !== ej.modo;
  ex.name = campo('e-nombre').value.trim() || ex.name;
  if (nuevoModo) ajustar(ex, 'mode', ej.modo);
  (cardio(ex) ? [['weight', 'e-min']] : [['sets', 'e-sets'], ['repsCount', 'e-repsCount'], ['weight', 'e-weight']]).forEach(([c, id]) => { const i = campo(id); if (todo || nuevoModo || i.value !== i.defaultValue) ajustar(ex, c, i.value); });
  ['rest', 'step'].forEach((c) => { ex[c] = Math.min(3600, Math.max(0, parseFloat(campo(`e-${c}`).value) || 0)) || null; });
}
function abrirFicha(ex, g) {
  const mia = ej = { id: ex.id, g: g.id, modo: ex.mode };
  mia.hoja = abrirHoja(htmlEjercicio(ex), { alCerrar: () => {
    const e = mia.id && ejercicio(datos(), mia.id).ex;
    if (e) { ej = mia; aplicarFicha(e, mia.hoja.el); guardar(); }
    ej = null;
  } });
}

// ---------- Historial ----------
function vistaHistorial() {
  const cal = calendario(mes, (d) => ({ clase: datos().history[d] ? 'on' : '', extra: `bare ${d === hoy() ? 'today' : ''} ${d > hoy() ? 'next' : ''}`, attrs: datos().history[d] ? `data-do="sesion" data-dia="${d}" aria-label="${larga(d)}, entrenado"` : d <= hoy() ? `data-do="dia-vacio" data-dia="${d}" aria-label="${larga(d)}"` : undefined }));
  const dias = Object.keys(datos().history).filter((d) => mesDe(d) === mes && datos().history[d]).sort().reverse();
  const kg = volumen(datos().logs.filter((l) => mesDe(l.date) === mes)), sem = semanasSeguidas(datos());
  return `<header class="top"><h1>Historial</h1></header>
    <dl class="stats"><div><dt>Este mes</dt><dd>${dias.length}<small> ${dias.length === 1 ? 'día' : 'días'}</small></dd></div><div><dt>Semanas seguidas</dt><dd>${sem}</dd></div>${kg ? `<div><dt>Peso movido</dt><dd>${kg >= 10000 ? `${(kg / 1000).toLocaleString('es-ES', { maximumFractionDigits: 1 })}<small> t</small>` : `${Math.round(kg).toLocaleString('es-ES')}<small> kg</small>`}</dd></div>` : ''}</dl><div class="panel">${cal}</div>
    <section class="section"><div class="section-head"><h2>${dias.length ? plural(dias.length, 'entrenamiento', 'entrenamientos') : 'Sin entrenamientos este mes'}</h2></div>
    ${dias.length ? `<div class="list">${dias.map((d) => { const l = datos().logs.filter((x) => x.date === d); return `<button class="item" data-do="sesion" data-dia="${d}"><span class="grow">${larga(d)}<small>${l.length ? `${esc(lista.format([...new Set(l.map((x) => x.catName || 'Sin grupo'))]))}, ${plural(l.length, 'ejercicio', 'ejercicios')}` : 'Sin detalle'}</small></span>${icon('next', 'end')}</button>`; }).join('')}</div>` : ''}</section>`;
}
function grafica(puntos, ex) {
  const W = 340, H = 150, izq = 40, der = 14, arr = 24, aba = 24;
  const pesos = puntos.map((p) => p.peso), min = Math.min(...pesos), max = Math.max(...pesos), r = max - min || 1;
  const t0 = Date.parse(puntos[0].dia), t1 = Date.parse(puntos.at(-1).dia);
  const x = (p) => izq + ((Date.parse(p.dia) - t0) / (t1 - t0)) * (W - izq - der);
  const y = (v) => (max === min ? H / 2 : H - aba - ((v - min) / r) * (H - arr - aba));
  const ult = puntos.at(-1);
  return `<svg class="plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="De ${carga(puntos[0].peso, ex)} a ${carga(ult.peso, ex)}">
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
  avisoTexto: 'Los días que tengas entrenamiento en tu plan, te llegará un aviso a estas horas si aún no lo has guardado.', horaInicial: '17:00',
});
function pintar() { try { pintarVista(); } catch (e) { pantallaDeError(raiz, e); } }
function pintarVista() {
  diaPintado = hoy();
  const conDescanso = vista === 'hoy' && (enCurso(datos()).series > 0 || cuenta.enMarcha);
  pintarEn(raiz, `<main class="screen ${conDescanso ? 'with-rest' : ''}" data-k="${vista}">${{ hoy: vistaHoy, rutina: vistaRutina, historial: vistaHistorial, ajustes: ajustes.html }[vista]()}</main>${conDescanso ? barraDescanso() : ''}
    ${pestanas([['hoy', 'weights', 'Hoy'], ['rutina', 'list', 'Rutina'], ['historial', 'calendar', 'Historial'], ['ajustes', 'settings', 'Ajustes']], vista)}`);
  pintarDescanso(); pantallaEncendida();
}

// ---------- Descanso entre series ----------
let acabado = false;
// Lo que viene después, para ir preparando el peso durante el descanso.
function siguiente() {
  const ex = cualAbierto(), f = ex?.filas.find((x) => !x.ok);
  if (!f) return 'Descanso';
  return `Después: ${nombre(ex)}${f.w ? `, ${carga(f.w, ex)}` : ''}${f.r && !cardio(ex) ? ` × ${f.r}` : ''}`;
}
const cuenta = crearCuenta({ alPasar: () => pintarDescanso(), alAcabar: () => { acabado = true; pitar(); vibrar([200, 100, 200]); pintarDescanso(); } });
function pintarDescanso() {
  const caja = document.getElementById('descanso'); if (!caja) return;
  caja.classList.toggle('over', acabado);
  document.getElementById('d-nombre').textContent = acabado ? 'A por la siguiente' : siguiente();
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
const detalle = (l) => (cardio(l) ? 'Cardio' : resumenSeries(trabajo(l), l));
function abrirDiscos(id, barra) {
  if (barra) escribir(K_BARRA, barra);
  const { ex } = ejercicio(datos(), id), b = Number(leer(K_BARRA)) || 20, peso = ex.filas[cual(ex)]?.w || ex.weight, r = discos(peso, b);
  const html = `${cabecera('Discos por lado')}<p class="hint" style="margin-top:0">Para ${kilos(peso)} en total</p>
    <div class="plates">${!r ? `<p>La barra ya pesa más de ${kilos(peso)}.</p>` : r.lado.length ? r.lado.map((x) => `<i data-p="${x}">${x.toLocaleString('es-ES')}</i>`).join('') : '<p>Solo la barra.</p>'}</div>
    ${r?.falta ? `<p class="hint">Faltan ${kilos(r.falta)}: no se pueden montar con discos normales.</p>` : ''}
    <div class="field"><span>Peso de la barra</span><div class="segments">${[20, 15, 10].map((x) => `<button data-do="discos" data-id="${esc(id)}" data-barra="${x}" aria-pressed="${b === x}">${x} kg</button>`).join('')}</div></div>`;
  if (barra) hojaDiscos.pintar(html); else hojaDiscos = abrirHoja(html, { pequena: true });
}
const nuevo = (g) => ({ name: '', notes: '', upWeight: false, mode: /cardio/i.test(g.name) ? 'cardio' : 'fuerza', sets: 3, repsCount: 10 });
function abrirGrupo(id) { gr = { id }; gr.hoja = abrirHoja(htmlGrupo(), { alCerrar: () => { gr = null; pintar(); } }); }

on({
  ir: ({ a }) => { vista = a; mes = mesDe(hoy()); dsel = diaSemana(hoy()); pintar(); scrollTo(0, 0); },
  mes: ({ n }) => { mes = sumarMes(mes, Number(n)); pintar(); },

  abrir: ({ id }) => { abierto = id; pintar(); },
  'cerrar-ex': () => { abierto = ''; pintar(); },
  'ver-serie': ({ id, n }) => { elegida.set(id, Number(n)); vibrar(6); pintar(); },
  hecha: ({ id }) => {
    const { ex } = ejercicio(datos(), id), i = cual(ex), f = ex.filas[i];
    if (f.ok) { f.ok = false; resumir(ex); elegida.set(id, i); abierto = id; guardar(); return; }
    const antes = record(datos(), id), esRecord = !calienta(f) && antes > 0 && f.w > antes && leer('gymlog-record') !== `${id}:${f.w}`;
    if (!empezada()) escribir(K_EMPEZADA, `${hoy()}|${Date.now()}`);
    f.ok = true; resumir(ex); elegida.delete(id);
    abierto = completo(ex) ? null : id;
    vibrar(30);
    if (!cardio(ex)) descansar(ex);
    guardar();
    if (completo(ex)) { const s = cualAbierto(); if (s) requestAnimationFrame(() => raiz.querySelector('.ex.open')?.scrollIntoView({ block: 'center', behavior: 'smooth' })); }
    if (esRecord) { escribir('gymlog-record', `${id}:${f.w}`); vibrar([60, 40, 60]); avisar(`Récord en ${nombre(ex)}: ${carga(f.w, ex)} (antes ${carga(antes, ex)})`, { dura: 4500 }); }
  },
  ajusta: ({ id, c, n }) => {
    const { ex } = ejercicio(datos(), id), i = cual(ex), f = ex.filas[i];
    if (c === 'w') { const v = Math.max(0, f.w + Number(n)); ponerPeso(ex, i, v); if (n > 0) ex.upWeight = false; }
    else { f.r = Math.min(999, Math.max(0, (Number(f.r) || 0) + Number(n))) || ''; resumir(ex); }
    vibrar(5); guardar();
  },
  fila: ({ id, c }, el) => {
    const { ex } = ejercicio(datos(), id); if (!ex) return;
    const i = cual(ex), v = Math.max(0, parseFloat(el.value.replace(',', '.')) || 0);
    if (c === 'w') { if (v > ex.filas[i].w) ex.upWeight = false; ponerPeso(ex, i, v); } else { ex.filas[i].r = Math.min(999, Math.round(v)) || ''; resumir(ex); }
    guardar();
  },
  'mas-serie': ({ id }) => { const { ex } = ejercicio(datos(), id); if (ex.filas.length >= 20) return; ex.filas.push(otraFila(ex)); resumir(ex); abierto = id; if (ex.filas.filter((f) => !f.ok).length === 1) elegida.delete(id); guardar(); },
  'sube-todo': ({ id }) => { const { ex } = ejercicio(datos(), id), s = subida(ex); ex.filas.forEach((f) => { if (!calienta(f) && f.w > 0) f.w += s; }); ex.upWeight = false; resumir(ex); guardar(); },
  opciones: ({ id }) => {
    const { ex } = ejercicio(datos(), id), f = ex.filas[cual(ex)], op = (hace, ic, texto, extra = '') => `<button class="item ${extra}" data-do="opcion" data-id="${esc(id)}" data-o="${hace}">${icon(ic)}<span class="grow">${texto}</span></button>`;
    abrirHoja(`${cabecera(nombre(ex))}<div class="list">
      ${op('subir', 'raise', ex.upWeight ? 'No subir la próxima vez' : `Subir ${cardio(ex) ? 'tiempo' : 'peso'} la próxima vez`)}
      ${f && !cardio(ex) ? op('calentar', 'flame', calienta(f) ? 'Contar como serie normal' : `Marcar la ${nombreSerie(ex, cual(ex)).toLowerCase()} como calentamiento`) : ''}
      ${f && !cardio(ex) && f.w >= 10 ? op('discos', 'weights', 'Qué discos poner en la barra') : ''}
      ${f && !cardio(ex) ? op('quitar', 'trash', `Quitar ${calienta(f) ? 'el calentamiento' : `la ${nombreSerie(ex, cual(ex)).toLowerCase()}`}`, 'danger') : ''}</div>
      ${cardio(ex) ? '' : '<p class="hint">El calentamiento no cuenta para los récords ni para el peso movido.</p>'}`, { pequena: true });
  },
  opcion: ({ id, o }) => {
    const { ex } = ejercicio(datos(), id), i = cual(ex), f = ex.filas[i];
    cerrarHoja();
    if (o === 'subir') { ex.upWeight = !ex.upWeight; guardar(); if (ex.upWeight) avisar('Apuntado para la próxima vez'); }
    if (o === 'calentar') { if (calienta(f)) delete f.t; else f.t = 'w'; resumir(ex); guardar(); }
    if (o === 'discos') abrirDiscos(id);
    if (o === 'quitar') { ex.filas.splice(i, 1); resumir(ex); elegida.delete(id); guardar(); avisar('Serie quitada', { boton: 'Deshacer', hacer: () => { ex.filas.splice(i, 0, f); resumir(ex); guardar(); } }); }
  },
  discos: ({ id, barra }) => abrirDiscos(id, barra),
  campo: ({ id }, el) => { const { ex } = ejercicio(datos(), id); if (ex) { ex.notes = el.value.trim(); almacen.guardar(); } },
  terminar: async () => {
    const c = enCurso(datos()), faltan = lineales().reduce((n, e) => n + e.filas.filter((f) => !f.ok).length, 0), min = minutos();
    if (!await preguntar('Terminar entrenamiento', `Se guardarán ${plural(c.series, 'serie', 'series')} de ${plural(c.ejercicios, 'ejercicio', 'ejercicios')}.${faltan ? ` Te quedan ${faltan} sin hacer.` : ''}`, { si: 'Guardar sesión', no: 'Seguir' })) return;
    const antes = new Map(datos().categories.flatMap((x) => x.exercises).filter((e) => e.completedSets).map((e) => [e.id, { record: record(datos(), e.id), ult: ultima(datos(), e.id) }])), desde = datos().logs.length;
    guardarSesion(datos(), hoy(), min); borrar(K_EMPEZADA); borrar(K_EXTRA); abierto = null; elegida.clear(); acabado = false; cuenta.fijar(general());
    const nuevos = datos().logs.slice(desde), kg = volumen(nuevos);
    guardar(); scrollTo(0, 0);
    const cambio = (l) => {
      const { record: r, ult } = antes.get(l.id), dif = ult ? Math.round((l.weight - ult.peso) * 100) / 100 : 0;
      if (!ult) return 'Primera vez';
      if (r && l.weight > r) return `<em>Récord, ${dif > 0 ? `+${dif.toLocaleString('es-ES')}` : ''} ${cardio(l) ? 'min' : 'kg'}</em>`;
      if (dif) return `${dif > 0 ? '+' : ''}${dif.toLocaleString('es-ES')} ${cardio(l) ? 'min' : 'kg'} que la última vez`;
      const v = volumen([l]) - volumen([ult.registro]);
      return v > 0 ? 'Mismo peso, más repeticiones' : 'Igual que la última vez';
    };
    abrirHoja(`${cabecera('Entrenamiento guardado')}<dl class="stats">${min ? `<div><dt>Duración</dt><dd>${min}<small> min</small></dd></div>` : ''}<div><dt>Series</dt><dd>${c.series}</dd></div>${kg ? `<div><dt>Peso movido</dt><dd>${Math.round(kg).toLocaleString('es-ES')}<small> kg</small></dd></div>` : ''}</dl>
      <div class="list">${nuevos.map((l) => `<div class="item"><span class="grow">${esc(l.name || 'Sin nombre')}<small>${cambio(l)}</small></span><b class="num">${carga(l.weight, l)}</b></div>`).join('')}</div>
      <p class="hint">${semanasSeguidas(datos()) > 1 ? `Llevas ${semanasSeguidas(datos())} semanas seguidas entrenando.` : 'La próxima vez encontrarás estos mismos pesos ya puestos.'}</p>
      <div class="btns"><button class="btn main" data-do="cerrar">Listo</button></div>`);
  },
  'otro-grupo': () => {
    const vistos = new Set(gruposHoy().map((c) => c.id));
    abrirHoja(`${cabecera('Entrenar otro grupo')}<div class="list">${datos().categories.filter((c) => c.exercises.length && !vistos.has(c.id)).map((c) => `<button class="item" data-do="usar-grupo" data-id="${esc(c.id)}"><span class="grow">${esc(c.name)}<small>${plural(c.exercises.length, 'ejercicio', 'ejercicios')}</small></span>${icon('plus', 'end')}</button>`).join('')}</div><p class="hint">Solo para hoy. Tu plan semanal no cambia.</p>`);
  },
  'usar-grupo': ({ id }) => { escribir(K_EXTRA, JSON.stringify({ dia: hoy(), ids: [...extras(), id] })); cerrarHoja(); pintar(); },

  descanso: () => { if (cuenta.enMarcha) cuenta.pausar(); else { acabado = false; prepararSonido(); cuenta.empezar(); } },
  'descanso-reiniciar': () => { acabado = false; cuenta.reiniciar(); cerrarHoja(); },
  'descanso-mas': () => { acabado = false; prepararSonido(); cuenta.sumar(15); },
  'descanso-elegir': () => abrirHoja(`${cabecera('Descanso entre series')}<div class="chips">${[45, 60, 90, 120, 180].map((s) => `<button data-do="descanso-fijar" data-s="${s}" aria-pressed="${cuenta.total === s}">${mmss(s).replace(/^0/, '')}</button>`).join('')}</div>
    <div class="row" style="align-items:flex-end"><label class="field"><span>Otro, en segundos</span><input class="input" id="d-otro" type="number" inputmode="numeric" min="5" max="3600" placeholder="75"></label><button class="btn main" data-do="descanso-otro">Usar</button></div><button class="btn" style="margin-top:14px" data-do="descanso-reiniciar">Volver a empezar la cuenta</button>`, { pequena: true }),
  'descanso-fijar': ({ s }) => { escribir(K_DESCANSO, s); acabado = false; cuenta.fijar(Number(s)); cerrarHoja(); },
  'descanso-otro': () => { const s = parseInt(document.getElementById('d-otro').value, 10); if (!(s >= 5 && s <= 3600)) { avisar('Escribe entre 5 y 3600 segundos'); return; } escribir(K_DESCANSO, String(s)); acabado = false; cuenta.fijar(s); cerrarHoja(); },

  dia: ({ d }) => { dsel = Number(d); pintar(); },
  'ver-rutina': ({ id }) => {
    const suyos = diasDe(grupo(datos(), id)), h = diaSemana(hoy());
    dsel = suyos.includes(h) ? h : suyos[0] ?? h; vista = 'rutina'; pintar(); scrollTo(0, 0);
    raiz.querySelector(`[data-bloque="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest' });
  },

  grupo: ({ id }) => abrirGrupo(id),
  'nuevo-grupo': () => {
    const mios = datos().categories.filter((c) => c.exercises.length && !datos().routine[dsel].includes(c.id));
    abrirHoja(`${cabecera(`Añadir al ${diaMin(dsel)}`)}<label class="field" style="margin-top:0"><span>Nombre del grupo</span><input class="input" id="g-nombre" maxlength="20" autocomplete="off" enterkeyhint="done"></label>
      <div class="btns"><button class="btn main" data-do="crear-grupo">Crear grupo</button></div>
      ${mios.length ? `<section class="section"><div class="section-head"><h2>Repetir uno tuyo</h2></div><div class="list">${mios.map((c) => `<button class="item" data-do="repetir-grupo" data-id="${esc(c.id)}"><span class="grow">${esc(c.name)}<small>${plural(c.exercises.length, 'ejercicio', 'ejercicios')}</small></span>${icon('plus', 'end')}</button>`).join('')}</div></section>` : ''}`, { pequena: true });
  },
  'crear-grupo': () => {
    const campo = document.getElementById('g-nombre'), name = campo.value.trim();
    if (!name) { campo.classList.add('bad'); avisar('Escribe un nombre'); return; }
    // Si ya hay uno con ese nombre, es el mismo grupo.
    let c = datos().categories.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!c) { c = { id: uid(), name, exercises: [] }; datos().categories.push(c); }
    if (!datos().routine[dsel].includes(c.id)) datos().routine[dsel].push(c.id);
    cerrarHoja(); guardar();
  },
  'repetir-grupo': ({ id }) => { datos().routine[dsel].push(id); cerrarHoja(); guardar(); },
  'grupo-dia': ({ d }) => { const r = datos().routine, { id } = gr; r[d] = r[d].includes(id) ? r[d].filter((x) => x !== id) : [...r[d], id]; guardar(); refrescarGrupo(); },
  'nombre-grupo': (_, el) => { const c = gr && grupo(datos(), gr.id); if (!c) return; const n = el.value.trim(); if (!n) { el.value = c.name; return; } c.name = n; guardar(); refrescarGrupo(); },
  // Cambia el puesto entre los grupos que se ven juntos, no entre todos.
  'orden-grupo': ({ n }) => {
    const l = datos().categories, c = grupo(datos(), gr.id), dia = datos().routine[dsel], juntos = dia.includes(c.id) ? l.filter((x) => dia.includes(x.id)) : l.filter((x) => x.exercises.length && !diasDe(x).length);
    const otro = juntos[juntos.indexOf(c) + Number(n)];
    if (!otro) { avisar(n < 0 ? 'Ya es el primero' : 'Ya es el último'); return; }
    const i = l.indexOf(c), j = l.indexOf(otro); [l[i], l[j]] = [l[j], l[i]]; guardar(); avisar(`Ahora va ${n < 0 ? 'antes' : 'después'} de ${otro.name}`);
  },
  'quitar-grupo': async () => {
    const { id } = gr, c = grupo(datos(), id);
    if (c.exercises.length && !await preguntar('Eliminar grupo', `Se borrará «${c.name}» con ${plural(c.exercises.length, 'ejercicio', 'ejercicios')}. Las sesiones guardadas se conservan.`, { si: 'Eliminar', peligro: true })) return;
    const i = datos().categories.indexOf(c), rutina = structuredClone(datos().routine);
    datos().categories.splice(i, 1);
    for (const d in datos().routine) datos().routine[d] = datos().routine[d].filter((x) => x !== id);
    almacen.guardar(); cerrarHoja();
    avisar(`${c.name}: eliminado`, { boton: 'Deshacer', hacer: () => { datos().categories.splice(i, 0, c); datos().routine = rutina; guardar(); } });
  },

  'nuevo-ejercicio': ({ g }) => { const c = grupo(datos(), g); abrirFicha(nuevo(c), c); },
  'editar-ejercicio': ({ id }) => { const { c, ex } = ejercicio(datos(), id); abrirFicha(ex, c); },
  'crear-ejercicio': ({ otro }) => {
    const { el } = ej.hoja, campo = el.querySelector('#e-nombre');
    if (!campo.value.trim()) { campo.classList.add('bad'); campo.focus(); avisar('Escribe el nombre del ejercicio'); return; }
    const ex = ajustar({ id: uid(), name: '', notes: '', upWeight: false }, 'mode', ej.modo);
    aplicarFicha(ex, el, true); grupo(datos(), ej.g).exercises.push(ex);
    if (!otro) cerrarHoja();
    guardar();
    if (otro) { campo.value = ''; campo.classList.remove('bad'); ['e-weight', 'e-min'].forEach((i) => { el.querySelector(`#${i}`).value = ''; }); campo.focus(); avisar(`${nombre(ex)}: añadido`); }
  },
  contar: ({ c, n }) => { const i = document.getElementById(c); i.value = Math.min(c === 'e-sets' ? 20 : 999, Math.max(0, Math.round(((parseFloat(i.value) || 0) + Number(n)) * 100) / 100)) || ''; vibrar(5); },
  modo: ({ m }, el) => {
    ej.modo = m; el.parentElement.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', b === el));
    ej.hoja.el.querySelectorAll('[data-fuerza]').forEach((x) => { x.hidden = m === 'cardio'; }); ej.hoja.el.querySelectorAll('[data-cardio]').forEach((x) => { x.hidden = m !== 'cardio'; });
  },
  orden: ({ n }) => {
    const l = grupo(datos(), ej.g).exercises, i = l.findIndex((e) => e.id === ej.id), j = i + Number(n);
    if (!l[j]) { avisar(n < 0 ? 'Ya es el primero' : 'Ya es el último'); return; }
    const otro = l[j]; [l[i], l[j]] = [l[j], l[i]]; guardar(); avisar(`Ahora va ${n < 0 ? 'antes' : 'después'} de ${nombre(otro)}`);
  },
  'quitar-ejercicio': () => {
    const { c, ex } = ejercicio(datos(), ej.id), i = c.exercises.indexOf(ex);
    c.exercises.splice(i, 1); cerrarHoja(); guardar();
    avisar(`${nombre(ex)}: eliminado`, { boton: 'Deshacer', hacer: () => { grupo(datos(), c.id)?.exercises.splice(i, 0, ex); guardar(); } });
  },
  'dia-vacio': async ({ dia }) => {
    if (!await preguntar(larga(dia), 'No hay ningún entrenamiento guardado. ¿Entrenaste ese día y se te olvidó apuntarlo?', { si: 'Marcar como entrenado' })) return;
    datos().history[dia] = true; guardar(); avisar('Día marcado', { boton: 'Deshacer', hacer: () => { delete datos().history[dia]; guardar(); } });
  },
  'editar-registro': ({ i }) => {
    const l = datos().logs[i]; if (!l) return;
    const filas = l.series ?? trabajo(l).concat(cardio(l) && !Number(l.sets) ? [{ w: l.weight, r: '' }] : []);
    abrirHoja(`${cabecera(l.name || 'Sin nombre')}<p class="hint" style="margin-top:0">${larga(l.date)}</p>
      ${filas.map((f, k) => `<div class="reg" data-t="${f.t ?? ''}"><b>${f.t ? 'C' : k + 1}</b><label><input class="input" type="number" min="0" step="any" inputmode="decimal" value="${f.w}" aria-label="${cardio(l) ? 'Minutos' : `Peso de la serie ${k + 1}`}"><span>${cardio(l) ? 'min' : 'kg'}</span></label>${cardio(l) ? '' : `<label><input class="input" type="number" min="0" inputmode="numeric" value="${esc(f.r)}" aria-label="Repeticiones de la serie ${k + 1}"><span>rep.</span></label>`}</div>`).join('')}
      <div class="btns"><button class="btn danger" data-do="registro-quitar" data-i="${i}">Eliminar</button><button class="btn main" data-do="registro-ok" data-i="${i}">Guardar</button></div>`, { pequena: true });
  },
  'registro-ok': ({ i }, el) => {
    const l = datos().logs[i], filas = [...el.closest('.sheet').querySelectorAll('.reg')].map((x) => { const [w, r] = [...x.querySelectorAll('input')].map((c) => Math.max(0, parseFloat(c.value) || 0)); return { w, r: Math.round(r ?? 0) || '', ...(x.dataset.t && { t: x.dataset.t }) }; });
    if (filas.length) { l.series = filas; resumirRegistro(l); }
    cerrarHoja(); cerrarHoja(); guardar(); avisar('Registro corregido');
  },
  'registro-quitar': ({ i }) => {
    const [l] = datos().logs.splice(i, 1); cerrarHoja(); cerrarHoja(); guardar();
    avisar(`${l.name || 'Ejercicio'}: eliminado de la sesión`, { boton: 'Deshacer', hacer: () => { datos().logs.splice(i, 0, l); guardar(); } });
  },

  sesion: ({ dia }) => {
    const m = new Map();
    datos().logs.filter((l) => l.date === dia).forEach((l) => { const k = l.catName || 'Sin grupo'; m.set(k, [...(m.get(k) ?? []), l]); });
    const min = datos().sesiones[dia]?.min, kg = volumen(datos().logs.filter((l) => l.date === dia));
    abrirHoja(`${cabecera(larga(dia))}${min || kg ? `<p class="hint" style="margin-top:0">${[min && plural(min, 'minuto', 'minutos'), kg && `${Math.round(kg).toLocaleString('es-ES')} kg movidos`].filter(Boolean).join(', ')}</p>` : ''}${[...m].map(([g, ls]) => `<section class="section" style="margin-top:12px"><div class="section-head"><h2>${esc(g)}</h2></div><div class="list">${ls.map((l) => `<button class="item" data-do="editar-registro" data-i="${datos().logs.indexOf(l)}"><span class="grow">${esc(l.name || 'Sin nombre')}<small>${detalle(l)}</small></span><b class="num">${carga(l.weight, l)}</b></button>`).join('')}</div></section>`).join('') || '<p class="hint">Este día está marcado como entrenado, pero no tiene ejercicios guardados.</p>'}
      ${m.size ? '<p class="hint">Toca un ejercicio para corregirlo.</p>' : ''}<button class="btn danger" style="margin-top:20px" data-do="quitar-sesion" data-dia="${dia}">Eliminar sesión</button>`);
  },
  'quitar-sesion': ({ dia }) => {
    const antes = { logs: datos().logs.filter((l) => l.date === dia), h: datos().history[dia] };
    datos().logs = datos().logs.filter((l) => l.date !== dia); delete datos().history[dia]; cerrarHoja(); guardar();
    avisar('Sesión eliminada', { boton: 'Deshacer', hacer: () => { datos().logs.push(...antes.logs); datos().history[dia] = antes.h; guardar(); } });
  },
  evolucion: ({ id }) => {
    let medida = 'peso';
    const { ex } = ejercicio(datos(), id), logs = datos().logs.filter((l) => l.id === id).sort((a, b) => b.date.localeCompare(a.date));
    const html = () => {
      if (!logs.length) return `${cabecera(nombre(ex))}<p>Aquí verás tu evolución cuando guardes tu primera sesión con este ejercicio.</p>`;
      const p = evolucion(datos(), id, medida), mejor = Math.max(...logs.map(maximo)), dif = p.length > 1 ? Math.round((p.at(-1).peso - p[0].peso) * 10) / 10 : 0;
      return `${cabecera(nombre(ex))}<dl class="stats"><div><dt>Récord</dt><dd>${carga(record(datos(), id), ex)}</dd></div>${mejor && !cardio(ex) ? `<div><dt>Máximo estimado</dt><dd>${kilos(Math.round(mejor))}</dd></div>` : ''}<div><dt>Sesiones</dt><dd>${new Set(logs.map((l) => l.date)).size}</dd></div></dl>
        ${cardio(ex) ? '' : `<div class="segments" style="margin-bottom:12px">${[['peso', 'Peso'], ['maximo', 'Máximo'], ['volumen', 'Volumen']].map(([m, t]) => `<button data-m="${m}" aria-pressed="${m === medida}">${t}</button>`).join('')}</div>`}
        <div class="panel">${p.length > 1 ? grafica(p, ex) : '<p class="hint" style="margin:8px">Con otra sesión verás la gráfica.</p>'}</div>
        <p class="hint">${medida === 'maximo' ? 'Lo que podrías levantar una sola vez, calculado a partir de tus series de 12 repeticiones o menos.' : medida === 'volumen' ? 'Peso por repeticiones, sumando todas las series del día.' : dif ? `${dif > 0 ? '+' : ''}${dif.toLocaleString('es-ES')} ${cardio(ex) ? 'min' : 'kg'} desde la primera sesión.` : 'El peso más alto de cada día.'}</p>
        <section class="section"><div class="section-head"><h2>Sesiones</h2></div><div class="list">${logs.slice(0, 60).map((l) => `<div class="item"><span class="grow">${larga(l.date)}<small>${detalle(l)}</small></span><b class="num">${carga(l.weight, l)}</b></div>`).join('')}</div></section>`;
    };
    const hoja = abrirHoja(html());
    hoja.el.addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (b) { medida = b.dataset.m; hoja.pintar(html()); } });
  },
});

// Si quedó un entrenamiento de otro día sin guardar, se pregunta qué hacer con él.
async function revisarOlvidado() {
  const dia = empezada()?.dia, c = enCurso(datos());
  if (!dia || dia >= hoy()) return;
  if (!c.series) { borrar(K_EMPEZADA); return; }
  if (hayHoja()) return;
  const r = await preguntar('Entrenamiento sin guardar', `Marcaste ${plural(c.series, 'serie', 'series')} el ${larga(dia).toLowerCase()} y no lo terminaste.`, { si: 'Guardar', no: 'Descartar' });
  if (r === null) return;
  if (r) guardarSesion(datos(), dia); else vaciarSeries(datos());
  borrar(K_EMPEZADA); guardar(); avisar(r ? 'Sesión guardada' : 'Series desmarcadas');
}

almacen.alCambiar(({ deLaNube }) => { if (deLaNube) { while (hayHoja()) cerrarHoja(); pintar(); } });
document.addEventListener('visibilitychange', () => { if (document.hidden || diaPintado === hoy()) return; pintar(); revisarOlvidado(); });

almacen.cargar();
cuenta.fijar(general());
pintar(); revisarOlvidado();
ajustes.empezar();
activarSinConexion();
