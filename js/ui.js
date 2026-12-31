// Piezas de interfaz compartidas: iconos, acciones, hojas, avisos y calendario.
import { LETRAS, SEMANA, diaSemana, diasDelMes, hoy, mesDe, nombreMes, sumarMes } from './fechas.js';

// Todo texto escrito por el usuario pasa por aquí antes de ir al HTML.
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
export const uid = () => crypto.randomUUID?.().slice(0, 12) ?? Math.random().toString(36).slice(2, 12);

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
export const vibrar = (p) => navigator.vibrate?.(p);

// Cambia el contenido sin perder qué botón tenía el foco (lo usan los lectores de pantalla).
export function pintarEn(el, html) {
  const a = document.activeElement, dentro = el.contains(a) && a.dataset.do;
  const igual = dentro && ((b) => ['do', 'id', 'n', 'dia', 'a', 'e'].every((k) => b.dataset[k] === a.dataset[k]));
  el.innerHTML = html;
  if (igual) [...el.querySelectorAll('[data-do]')].find(igual)?.focus({ preventScroll: true });
}

// --- Hojas
const abiertas = [];
export function abrirHoja(html, { pequena = false, alCerrar } = {}) {
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet-wrap';
  dlg.innerHTML = `<div class="sheet ${pequena ? 'small' : ''}" tabindex="-1" autofocus></div>`;
  const cuerpo = dlg.firstElementChild;
  cuerpo.innerHTML = html;
  const hoja = {
    el: cuerpo,
    pintar(nuevo) { const y = cuerpo.scrollTop; pintarEn(cuerpo, nuevo); cuerpo.scrollTop = y; },
    cerrar() {
      const i = abiertas.indexOf(hoja);
      if (i < 0) return;
      abiertas.splice(i, 1);
      // Si había un campo a medias, que guarde antes de desaparecer.
      if (cuerpo.contains(document.activeElement)) document.activeElement.blur();
      dlg.close(); dlg.remove(); alCerrar?.();
    },
  };
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); hoja.cerrar(); });
  dlg.addEventListener('click', (e) => { if (e.target === dlg) hoja.cerrar(); });
  let y0 = null;
  cuerpo.addEventListener('touchstart', (e) => { y0 = e.target.closest('.sheet-head') && !e.target.closest('button') ? e.touches[0].clientY : null; }, { passive: true });
  cuerpo.addEventListener('touchmove', (e) => { if (y0 !== null) cuerpo.style.transform = `translateY(${Math.max(0, e.touches[0].clientY - y0)}px)`; }, { passive: true });
  cuerpo.addEventListener('touchend', (e) => { if (y0 === null) return; if (e.changedTouches[0].clientY - y0 > 90) hoja.cerrar(); else cuerpo.style.transform = ''; y0 = null; });
  document.body.append(dlg);
  abiertas.push(hoja);
  dlg.showModal();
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
  ([...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body).append(t);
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
    return `<${tag} class="day ${d.clase} ${d.extra ?? ''} ${union}" ${d.attrs ?? ''}><i>${d.texto}</i></${tag}>`;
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
  return `<nav class="tabs" aria-label="Secciones">${lista.map(([id, ic, nombre]) => `<button data-do="ir" data-a="${id}" ${id === actual ? 'aria-current="page"' : ''}>${icon(ic)}${nombre}</button>`).join('')}</nav>`;
}
