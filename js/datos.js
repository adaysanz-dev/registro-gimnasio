// Datos del gimnasio y cálculos. Aquí no hay nada de pantalla.
import { crearAlmacen, uid } from './almacen.js';
import { diaSemana, hoy, lunesDe, sumar } from './fechas.js';

const GRUPOS = ['Pierna', 'Espalda', 'Pecho', 'Hombro', 'Brazo', 'Cardio'];

export const valido = (d) => Boolean(d) && Array.isArray(d.categories) && d.categories.every((c) => c && c.id && Array.isArray(c.exercises));
export const vacio = () => ({ categories: GRUPOS.map((name) => ({ id: uid(), name, exercises: [] })), history: {}, routine: {}, logs: [] });

// Cada ejercicio tiene una lista de series (filas): { w: peso o minutos, r: repeticiones, t: 'w' si es de
// calentamiento, ok: hecha hoy }. Al guardar la sesión se quedan como punto de partida para la próxima.
// «weight», «sets», «repsCount» y «completedSets» son un resumen que se recalcula con resumir().
export const cardio = (ex) => ex.mode === 'cardio';
export const calienta = (f) => f.t === 'w';
const num = (x) => Math.max(0, Number(x) || 0);
const LIMITE = 20;
function filasDe(ex) {
  if (cardio(ex)) return [{ w: num(ex.weight), r: '', ok: ex.completedSets > 0 }];
  const n = Math.min(LIMITE, parseInt(ex.sets, 10) || 0), r = parseInt(ex.repsCount, 10) || '';
  return Array.from({ length: n }, (_, i) => ({ w: num(ex.weight), r, ok: i < ex.completedSets }));
}
export function resumir(ex) {
  const n = ex.filas.filter((f) => !calienta(f)), alta = n.reduce((m, f) => (f.w > (m?.w ?? -1) ? f : m), null);
  ex.sets = n.length || ''; ex.weight = alta?.w ?? num(ex.weight); ex.repsCount = alta?.r ?? ex.repsCount;
  ex.completedSets = ex.filas.filter((f) => f.ok).length;
  return ex;
}

// Completa lo que falte en datos de versiones anteriores, sin quitar nada.
export function normalizar(d) {
  d.history ??= {}; d.logs ??= []; d.routine ??= {}; d.sesiones ??= {};
  for (let i = 0; i < 7; i++) d.routine[i] ??= [];
  d.categories.forEach((c) => c.exercises.forEach((ex) => {
    ex.completedSets ??= ex.checked ? parseInt(ex.sets, 10) || 1 : 0;
    ex.notes ??= ''; ex.weight = num(ex.weight);
    // Un ejercicio del grupo Cardio sin peso ni marcas se mide en minutos.
    if (ex.mode === undefined) ex.mode = /cardio/i.test(c.name) && !(ex.weight > 0) && !d.logs.some((l) => l.id === ex.id) ? 'cardio' : 'fuerza';
    if (!Array.isArray(ex.filas)) ex.filas = filasDe(ex);
    resumir(ex);
  }));
  return d;
}
// Cambia de golpe el peso, las series o las repeticiones de todo el ejercicio (pantalla de edición).
export function ajustar(ex, campo, valor) {
  if (campo === 'weight') ex.filas.forEach((f) => { if (!calienta(f)) f.w = num(valor); });
  if (campo === 'repsCount') ex.filas.forEach((f) => { if (!calienta(f)) f.r = parseInt(valor, 10) || ''; });
  if (campo === 'sets') {
    const quiero = Math.min(LIMITE, parseInt(valor, 10) || 0), hay = () => ex.filas.filter((f) => !calienta(f)).length;
    while (hay() < quiero) ex.filas.push(otraFila(ex));
    while (hay() > quiero) ex.filas.splice(ex.filas.findLastIndex((f) => !calienta(f)), 1);
  }
  if (campo === 'mode') { ex.mode = valor; ex.completedSets = 0; ex.weight = 0; ex.sets = 3; ex.repsCount = 10; ex.filas = filasDe(ex); }
  if (campo === 'weight' && !ex.filas.length) ex.weight = num(valor);
  return resumir(ex);
}
export function otraFila(ex) { const u = ex.filas.findLast((f) => !calienta(f)); return { w: u?.w ?? num(ex.weight), r: u?.r ?? (parseInt(ex.repsCount, 10) || 10), ok: false }; }
// Cambia el peso de una serie y de las siguientes sin hacer que tenían el mismo.
export function ponerPeso(ex, i, w) {
  const antes = ex.filas[i].w, tipo = calienta(ex.filas[i]);
  ex.filas.forEach((f, k) => { if (k === i || (k > i && !f.ok && f.w === antes && calienta(f) === tipo)) f.w = num(Math.round(w * 100) / 100); });
  return resumir(ex);
}

export const series = (ex) => ex.filas.length;
export const grupo = (d, id) => d.categories.find((c) => c.id === id);
export function ejercicio(d, id) {
  for (const c of d.categories) { const ex = c.exercises.find((e) => e.id === id); if (ex) return { c, ex }; }
  return {};
}
export const gruposDe = (d, dia) => d.categories.filter((c) => d.routine[diaSemana(dia)].includes(c.id));
export function enCurso(d) {
  const hechos = d.categories.flatMap((c) => c.exercises).filter((e) => e.completedSets > 0);
  return { ejercicios: hechos.length, series: hechos.reduce((n, e) => n + e.completedSets, 0) };
}
export function guardarSesion(d, dia = hoy(), min = 0) {
  d.categories.forEach((c) => c.exercises.forEach((ex) => {
    const hechas = ex.filas.filter((f) => f.ok);
    if (!hechas.length) return;
    d.logs.push(resumirRegistro({ id: ex.id, name: ex.name, catName: c.name, date: dia, series: hechas.map(({ w, r, t }) => ({ w, r, ...(t && { t }) })), ...(cardio(ex) && { mode: 'cardio' }) }));
    ex.filas.forEach((f) => { f.ok = false; }); resumir(ex);
  }));
  d.history[dia] = true;
  if (min > 0) d.sesiones[dia] = { min: (d.sesiones[dia]?.min ?? 0) + Math.round(min) };
}
export function resumirRegistro(l) {
  const n = l.series.filter((f) => !calienta(f)), base = n.length ? n : l.series, alta = base.reduce((m, f) => (f.w > m.w ? f : m));
  return Object.assign(l, { weight: alta.w, sets: base.length, repsCount: alta.r });
}
export const vaciarSeries = (d) => d.categories.forEach((c) => c.exercises.forEach((ex) => { ex.filas.forEach((f) => { f.ok = false; }); resumir(ex); }));

// Series de trabajo de un registro. Los antiguos solo guardaban un peso para todas.
export const trabajo = (l) => (l.series ? l.series.filter((f) => !calienta(f)) : Array.from({ length: Number(l.sets) || 0 }, () => ({ w: Number(l.weight) || 0, r: Number(l.repsCount) || 0 })));
export const volumen = (logs) => logs.reduce((t, l) => t + (cardio(l) ? 0 : trabajo(l).reduce((n, f) => n + f.w * (Number(f.r) || 0), 0)), 0);
// Peso máximo estimado para una repetición (fórmula de Epley). Con muchas repeticiones deja de ser fiable.
export const maximo = (l) => Math.max(0, ...trabajo(l).filter((f) => f.w > 0 && f.r > 0 && f.r <= 12).map((f) => (Number(f.r) === 1 ? f.w : f.w * (1 + f.r / 30))));
const MEDIDAS = { peso: (l) => Number(l.weight) || 0, maximo: (l) => Math.round(maximo(l) * 2) / 2, volumen: (l) => volumen([l]) };
// Un punto por día con el mejor valor; el volumen se suma.
export function evolucion(d, id, medida = 'peso') {
  const m = new Map();
  d.logs.filter((l) => l.id === id).forEach((l) => { const v = MEDIDAS[medida](l), a = m.get(l.date) ?? 0; m.set(l.date, medida === 'volumen' ? a + v : Math.max(a, v)); });
  return [...m].map(([dia, peso]) => ({ dia, peso })).filter((p) => medida === 'peso' || p.peso).sort((a, b) => a.dia.localeCompare(b.dia));
}
// Lo que se hizo la última vez, sin contar hoy.
export function ultima(d, id) {
  const l = d.logs.filter((x) => x.id === id && x.date < hoy()).sort((a, b) => b.date.localeCompare(a.date))[0];
  return l && { registro: l, dia: l.date, peso: Number(l.weight) || 0, series: l.sets, repes: l.repsCount };
}
export const record = (d, id) => Math.max(0, ...d.logs.filter((l) => l.id === id).map((l) => Number(l.weight) || 0));

// Discos que van a cada lado de la barra. «falta» es lo que no se puede montar con discos normales.
export function discos(peso, barra) {
  let lado = Math.round(((peso - barra) / 2) * 100) / 100;
  if (lado < 0) return null;
  const l = [];
  for (const disco of [25, 20, 15, 10, 5, 2.5, 1.25]) while (lado >= disco) { l.push(disco); lado = Math.round((lado - disco) * 100) / 100; }
  return { lado: l, falta: lado * 2 };
}
// Semanas seguidas con al menos un entrenamiento. La actual no rompe la racha.
export function semanasSeguidas(d) {
  const con = new Set(Object.keys(d.history).filter((x) => d.history[x]).map(lunesDe));
  let s = lunesDe(hoy()), n = 0;
  if (!con.has(s)) s = sumar(s, -7);
  while (con.has(s)) { n++; s = sumar(s, -7); }
  return n;
}

// Sustituye los grupos vacíos y el plan semanal por los de una plantilla. Lo que ya tenga ejercicios se conserva.
export function usarPlantilla(d, p) {
  const nuevos = p.grupos.map(([name, ejercicios]) => ({
    id: uid(), name,
    exercises: ejercicios.map(([n, sets, reps]) => ({ id: uid(), name: n, weight: 0, sets, repsCount: reps, completedSets: 0, upWeight: false, notes: '', mode: 'fuerza' })),
  }));
  d.categories = [...nuevos, ...d.categories.filter((c) => c.exercises.length)];
  for (let i = 0; i < 7; i++) d.routine[i] = [];
  Object.entries(p.dias).forEach(([dia, i]) => { d.routine[dia] = [nuevos[i].id]; });
  normalizar(d);
}
export const crear = (alFallar) => crearAlmacen({ clave: 'gymlog-data', vacio, normalizar, valido, alFallar });
