// Piezas de interfaz compartidas: iconos, acciones, hojas, avisos y calendario.
import { LETRAS, SEMANA, diaSemana, diasDelMes, hoy, mesDe, nombreMes, sumarMes } from './fechas.js';

// Todo texto escrito por el usuario pasa por aquí antes de ir al HTML.
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export { uid } from './almacen.js';

const TRAZOS = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  close: '<path d="M18 6 6 18M6 6l12 12"/>',
  next: '<path d="m9 18 6-6-6-6"/>',
  prev: '<path d="m15 18-6-6 6-6"/>',
  up: '<path d="m6 15 6-6 6 6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  raise: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  today: '<rect x="3" y="4" width="18" height="17" rx="4"/><path d="M8 2v4M16 2v4M8.5 13.5l2.5 2.5 4.5-5"/>',
  calendar: '<rect x="3" y="4" width="18" height="17" rx="4"/><path d="M8 2v4M16 2v4M3 10h18"/>',
  chart: '<path d="M4 20V11M10 20V4M16 20v-7M22 20H2"/>',
  line: '<path d="m3 17 6-6 4 4 8-9"/><path d="M15 6h6v6"/>',
  settings: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/>',
  weights: '<path d="M6.5 6v12M17.5 6v12M3 9v6M21 9v6M6.5 12h11"/>',
  share: '<path d="M12 15V3M8 7l4-4 4 4"/><path d="M6 11H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-1"/>',
  file: '<path d="M12 3v12M8 11l4 4 4-4"/><path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"/>',
  trash: '<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15M10 11v6M14 11v6"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v11h14V9M10 13h4"/>',
  play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>',
  pause: '<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  restart: '<path d="M4 5v5h5"/><path d="M4.6 14a8 8 0 1 0 1-7.6L4 10"/>',
  note: '<path d="M5 3h14v12l-6 6H5z"/><path d="M13 21v-6h6"/>',
  cloud: '<path d="M7 19a5 5 0 0 1-.6-10A6 6 0 0 1 18 10.5a4.3 4.3 0 0 1-.5 8.5z"/>',
  exit: '<path d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9"/>',
  bell: '<path d="M18 9a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9"/><path d="M10 20.5a2.3 2.3 0 0 0 4 0"/>',
  history: '<path d="M4 5v5h5"/><path d="M4.6 14a8 8 0 1 0 1-7.6L4 10"/><path d="M12 8v4.5l3 1.8"/>',
  key: '<circle cx="8" cy="15" r="4.5"/><path d="m11.5 11.5 8-8M16 7l3 3"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5z"/>',
  shield: '<path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>',
  more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3.5"/>',
  flame: '<path d="M12 3c1 4 5 5.5 5 10.5a5 5 0 0 1-10 0c0-2 1-3 2-4 .3 1.5 1 2 1.5 2C11 9 10.5 6 12 3z"/>',
  flag: '<path d="M5 21V4M5 4h12l-2 4 2 4H5"/>',
  edit: '<path d="M4 20h4L19.5 8.5a2.8 2.8 0 0 0-4-4L4 16z"/>',
};
export const icon = (nombre, clase = '') => `<svg class="i ${clase}" viewBox="0 0 24 24" aria-hidden="true">${TRAZOS[nombre]}</svg>`;

// --- Acciones: <button data-do="nombre" data-id="..."> llama a la función registrada.
const acciones = {};
export const on = (mapa) => Object.assign(acciones, mapa);
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-do]');
  if (el && !el.disabled) acciones[el.dataset.do]?.(el.dataset, el, e);
});
document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-change]');
  if (el) acciones[el.dataset.change]?.(el.dataset, el, e);
});
// Vibración corta, en los móviles que la permiten (el iPhone no).
export const vibrar = (p) => navigator.vibrate?.(p);

// --- Pintar: cambia solo lo que es distinto. Así se ven las transiciones y no se pierde el foco ni lo escrito.
const clave = (n) => (n.nodeType === 1 && (n.id || n.dataset.k)) || '';
function igualar(viejo, nuevo) {
  for (const { name, value } of nuevo.attributes) if (!(name === 'open' && viejo.localName === 'details') && viejo.getAttribute(name) !== value) {
    viejo.setAttribute(name, value);
    if (name === 'value' && viejo !== document.activeElement) viejo.value = value;
  }
  for (const { name } of [...viejo.attributes]) if (!nuevo.hasAttribute(name) && name !== 'open') viejo.removeAttribute(name);
  if (viejo.localName === 'input') {
    if (viejo !== document.activeElement && nuevo.hasAttribute('value')) viejo.value = nuevo.getAttribute('value');
    if (viejo.type === 'checkbox') viejo.checked = nuevo.hasAttribute('checked');
  } else if (viejo.localName === 'textarea') { if (viejo !== document.activeElement) viejo.value = nuevo.textContent; return; }
  hijos(viejo, nuevo);
}
function hijos(viejo, nuevo) {
  let actual = viejo.firstChild;
  for (const n of [...nuevo.childNodes]) {
    const k = clave(n);
    let par = actual;
    if (k) { par = [...viejo.children].find((x) => clave(x) === k && x.localName === n.localName); }
    else while (par && (clave(par) || par.nodeName !== n.nodeName)) par = par.nextSibling;
    if (!par) { viejo.insertBefore(n, actual); continue; }
    if (par !== actual) viejo.insertBefore(par, actual); else actual = actual.nextSibling;
    if (par.nodeType === 1) igualar(par, n); else if (par.data !== n.data) par.data = n.data;
  }
  while (actual) { const s = actual.nextSibling; actual.remove(); actual = s; }
}
export function pintarEn(el, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  hijos(el, t.content);
}

// Título pequeño arriba cuando se baja por la pantalla.
addEventListener('scroll', () => document.documentElement.classList.toggle('scrolled', scrollY > 46), { passive: true });

// --- Hojas
const abiertas = [];
const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
export const hayHoja = () => abiertas.length > 0;
// El teclado del iPhone tapa la página sin encogerla: la hoja se coloca en la parte que queda a la vista.
const ventana = window.visualViewport;
function ajustarTeclado() {
  const raiz = document.documentElement, tapado = innerHeight - ventana.height > 120;
  raiz.classList.toggle('keyboard', tapado);
  if (!tapado) return;
  raiz.style.setProperty('--visible-alto', `${ventana.height}px`);
  raiz.style.setProperty('--visible-arriba', `${ventana.offsetTop}px`);
  const a = document.activeElement;
  if (a?.closest('.sheet')) a.scrollIntoView({ block: 'nearest' });
}
ventana?.addEventListener('resize', ajustarTeclado);
ventana?.addEventListener('scroll', ajustarTeclado);

export function abrirHoja(html, { pequena = false, alCerrar } = {}) {
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet-wrap';
  dlg.innerHTML = `<div class="sheet ${pequena ? 'small' : ''}"></div>`;
  // El foco va al marco, que ocupa toda la pantalla. Si fuera a la hoja, que empieza fuera, el iPhone
  // desplazaría el marco para enseñarla y se vería salir por arriba.
  dlg.autofocus = true; dlg.tabIndex = -1;
  const cuerpo = dlg.firstElementChild;
  cuerpo.innerHTML = html;
  let bajada = 0;
  const hoja = {
    el: cuerpo, dlg,
    pintar(nuevo) { pintarEn(cuerpo, nuevo); },
    cerrar() {
      const i = abiertas.indexOf(hoja);
      if (i < 0) return;
      abiertas.splice(i, 1);
      if (!abiertas.length) document.documentElement.classList.remove('with-sheet');
      // Si había un campo a medias, que guarde antes de desaparecer.
      if (cuerpo.contains(document.activeElement)) document.activeElement.blur();
      dlg.close();
      if (sinMovimiento.matches) dlg.remove();
      else {
        // Se sigue viendo mientras baja, pero ya no bloquea lo de debajo.
        dlg.classList.add('leaving'); dlg.setAttribute('open', ''); dlg.inert = true;
        cuerpo.animate([{ transform: `translateY(${bajada}px)` }, { transform: 'translateY(100%)' }], { duration: 220, easing: 'cubic-bezier(.4, 0, .9, .6)', fill: 'forwards' }).onfinish = () => dlg.remove();
      }
      alCerrar?.();
    },
  };
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); hoja.cerrar(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) hoja.cerrar(); });
  let y0 = null;
  cuerpo.addEventListener('touchstart', (e) => { y0 = e.target.closest('.sheet-head') && !e.target.closest('button') ? e.touches[0].clientY : null; }, { passive: true });
  cuerpo.addEventListener('touchmove', (e) => { if (y0 === null) return; bajada = Math.max(0, e.touches[0].clientY - y0); cuerpo.style.transform = `translateY(${bajada}px)`; }, { passive: true });
  const soltar = () => {
    if (y0 === null) return;
    y0 = null;
    if (bajada > 90) { hoja.cerrar(); return; }
    cuerpo.animate([{ transform: `translateY(${bajada}px)` }, { transform: 'none' }], { duration: 200, easing: 'ease-out' });
    cuerpo.style.transform = ''; bajada = 0;
  };
  cuerpo.addEventListener('touchend', soltar);
  cuerpo.addEventListener('touchcancel', soltar);
  document.body.append(dlg);
  abiertas.push(hoja);
  document.documentElement.classList.add('with-sheet');
  dlg.showModal();
  dlg.focus({ preventScroll: true });
  dlg.scrollTop = 0;
  if (!sinMovimiento.matches) {
    // Se queda abajo hasta que la animación arranca de verdad; si no, a veces parpadea ya colocada.
    cuerpo.style.transform = 'translate3d(0, 100%, 0)';
    const quitar = () => { cuerpo.style.transform = ''; };
    cuerpo.animate([{ transform: 'translate3d(0, 100%, 0)' }, { transform: 'translate3d(0, 0, 0)' }], { duration: 340, easing: 'cubic-bezier(.22, .9, .3, 1)' }).ready.then(quitar, quitar);
  }
  return hoja;
}
export const cerrarHoja = () => abiertas.at(-1)?.cerrar();
export const cabecera = (titulo) => `<div class="sheet-head"><h2>${esc(titulo)}</h2><button class="round" data-do="cerrar" aria-label="Cerrar">${icon('close')}</button></div>`;
on({ cerrar: cerrarHoja });

export function preguntar(titulo, texto, { si = 'Aceptar', no = 'Cancelar', peligro = false } = {}) {
  return new Promise((resolver) => {
    let respuesta = null;
    const hoja = abrirHoja(`${cabecera(titulo)}<p>${esc(texto)}</p>
      <div class="btns"><button class="btn" data-r="0">${esc(no)}</button><button class="btn ${peligro ? 'danger' : 'main'}" data-r="1">${esc(si)}</button></div>`,
    { pequena: true, alCerrar: () => resolver(respuesta) });
    hoja.el.addEventListener('click', (e) => { const b = e.target.closest('[data-r]'); if (b) { respuesta = b.dataset.r === '1'; hoja.cerrar(); } });
  });
}

let reloj;
export function avisar(texto, { boton, hacer, dura = boton ? 6000 : 2800 } = {}) {
  document.querySelector('.toast')?.remove();
  clearTimeout(reloj);
  const t = document.createElement('div');
  t.className = 'toast'; t.setAttribute('role', 'status');
  const s = document.createElement('span'); s.textContent = texto; t.append(s);
  if (boton) {
    const b = document.createElement('button'); b.textContent = boton;
    b.onclick = () => { t.remove(); hacer(); };
    t.append(b);
  }
  // Una hoja abierta tapa todo lo demás, así que el aviso va dentro de ella.
  (abiertas.at(-1)?.dlg ?? document.body).append(t);
  reloj = setTimeout(() => t.remove(), dura);
}

// --- La cadena: cada día es { clase: 'on'|'skip'|'off'|'part'|'', texto, attrs, clases }
export function cadena(dias, estilo = '') {
  const hecho = (d) => d?.clase === 'on';
  const pasa = (d) => hecho(d) || d?.clase === 'skip' || d?.clase === 'off';
  const html = dias.map((d, i) => {
    let union = '';
    if (!d.corte && i > 0) {
      const antes = dias[i - 1];
      if (hecho(d) && hecho(antes)) union = 'join';
      else if (pasa(d) && pasa(antes)) {
        let a = i - 1; while (a >= 0 && !hecho(dias[a]) && pasa(dias[a])) a--;
        let b = i; while (b < dias.length && !hecho(dias[b]) && pasa(dias[b])) b++;
        if (hecho(dias[a]) && hecho(dias[b])) union = 'thin';
      }
    }
    const tag = d.attrs ? 'button' : 'span';
    return `<${tag} class="day ${d.clase} ${d.extra ?? ''} ${union}" ${d.attrs ?? ''}><i>${d.texto}</i>${d.pie === undefined ? '' : `<small>${d.pie}</small>`}</${tag}>`;
  }).join('');
  return `<div class="chain" style="${estilo}">${html}</div>`;
}

export function calendario(mes, pintarDia, estilo = '') {
  const dias = diasDelMes(mes);
  const huecos = (diaSemana(dias[0]) + 6) % 7;
  const lista = dias.map((s) => ({ ...pintarDia(s), corte: diaSemana(s) === 1, texto: Number(s.slice(8)) }));
  return `<div class="cal-head"><button data-do="mes" data-n="-1" aria-label="Mes anterior">${icon('prev')}</button><h3>${nombreMes(mes)}</h3>
    <button data-do="mes" data-n="1" aria-label="Mes siguiente" ${mes >= mesDe(hoy()) ? 'disabled' : ''}>${icon('next')}</button></div>
    <div class="cal">${SEMANA.map((d) => `<span class="wd">${LETRAS[d]}</span>`).join('')}${'<span></span>'.repeat(huecos)}${cadena(lista, estilo)}</div>`;
}
export { sumarMes };

export function pestanas(lista, actual) {
  return `<div class="topbar" aria-hidden="true">${lista.find(([id]) => id === actual)[2]}</div>
    <nav class="tabs" aria-label="Secciones">${lista.map(([id, ic, nombre]) => `<button data-do="ir" data-a="${id}" ${id === actual ? 'aria-current="page"' : ''}>${icon(ic)}${nombre}</button>`).join('')}</nav>`;
}

// Si algo falla al pintar, se ofrece salvar los datos en vez de dejar la pantalla en blanco.
export function pantallaDeError(raiz, error) {
  console.error(error);
  raiz.innerHTML = `<main class="screen"><div class="empty"><h2>Algo ha fallado</h2><p>Tus datos siguen guardados en este móvil. Prueba a recargar y, si se repite, exporta una copia.</p><div class="btns"><button class="btn" data-do="exportar">Exportar mis datos</button><button class="btn main" data-do="recargar">Recargar</button></div></div></main>`;
}
on({ recargar: () => location.reload() });

// En Safari se explica cómo instalarla; ya instalada, no se muestra nada.
export const instalada = () => navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
export const avisoInstalar = () => (instalada() || !/iPhone|iPad/.test(navigator.userAgent) ? '' : `<div class="install">${icon('share')}<span class="grow"><strong>Instálala en tu iPhone</strong><small>Pulsa Compartir y luego «Añadir a pantalla de inicio». Lo que apuntes aquí, en Safari, no pasa a la app instalada si no usas una cuenta.</small></span></div>`);
