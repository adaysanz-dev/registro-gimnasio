// Datos del gimnasio y cálculos. Aquí no hay nada de pantalla.
import { crearAlmacen } from './almacen.js';
import { diaSemana, hoy, lunesDe, sumar } from './fechas.js';
import { uid } from './ui.js';

const GRUPOS = ['Pierna', 'Espalda', 'Pecho', 'Hombro', 'Brazo', 'Cardio'];

export const valido = (d) => Boolean(d) && Array.isArray(d.categories) && d.categories.every((c) => c && c.id && Array.isArray(c.exercises));
export const vacio = () => ({ categories: GRUPOS.map((name) => ({ id: uid(), name, exercises: [] })), history: {}, routine: {}, logs: [] });

// Completa lo que falte en datos de versiones anteriores, sin quitar nada.
export function normalizar(d) {
  d.history ??= {}; d.logs ??= []; d.routine ??= {};
  for (let i = 0; i < 7; i++) d.routine[i] ??= [];
  d.categories.forEach((c) => c.exercises.forEach((ex) => {
    ex.completedSets ??= ex.checked ? parseInt(ex.sets, 10) || 1 : 0;
    ex.notes ??= ''; ex.weight ??= 0;
    // Un ejercicio del grupo Cardio sin peso ni marcas se mide en minutos.
    if (ex.mode === undefined) ex.mode = /cardio/i.test(c.name) && !(ex.weight > 0) && !d.logs.some((l) => l.id === ex.id) ? 'cardio' : 'fuerza';
  }));
  return d;
}

// En los ejercicios de cardio, «weight» son minutos y solo hay una serie.
export const cardio = (ex) => ex.mode === 'cardio';
export const series = (ex) => (cardio(ex) ? 1 : parseInt(ex.sets, 10) || 0);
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
export function guardarSesion(d, dia = hoy()) {
  d.categories.forEach((c) => c.exercises.forEach((ex) => {
    if (!(ex.completedSets > 0)) return;
    d.logs.push({ id: ex.id, name: ex.name, catName: c.name, date: dia, weight: ex.weight, sets: ex.completedSets, repsCount: ex.repsCount, ...(cardio(ex) && { mode: 'cardio' }) });
    ex.completedSets = 0;
  }));
  d.history[dia] = true;
}
export const vaciarSeries = (d) => d.categories.forEach((c) => c.exercises.forEach((ex) => { ex.completedSets = 0; }));

// Un punto por día: el peso más alto de ese día.
export function evolucion(d, id) {
  const m = new Map();
  d.logs.filter((l) => l.id === id).forEach((l) => m.set(l.date, Math.max(m.get(l.date) ?? 0, Number(l.weight) || 0)));
  return [...m].map(([dia, peso]) => ({ dia, peso })).sort((a, b) => a.dia.localeCompare(b.dia));
}
// Lo que se hizo la última vez, sin contar hoy.
export function ultima(d, id) {
  const l = d.logs.filter((x) => x.id === id && x.date < hoy()).sort((a, b) => b.date.localeCompare(a.date))[0];
  return l && { dia: l.date, peso: Number(l.weight) || 0, series: l.sets, repes: l.repsCount };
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
export const volumen = (logs) => logs.reduce((t, l) => t + (l.mode === 'cardio' ? 0 : (Number(l.sets) || 0) * (Number(l.repsCount) || 0) * (Number(l.weight) || 0)), 0);

// Sustituye los grupos vacíos y el plan semanal por los de una plantilla. Lo que ya tenga ejercicios se conserva.
export function usarPlantilla(d, p) {
  const nuevos = p.grupos.map(([name, ejercicios]) => ({
    id: uid(), name,
    exercises: ejercicios.map(([n, sets, reps]) => ({ id: uid(), name: n, weight: 0, sets, repsCount: reps, completedSets: 0, upWeight: false, notes: '', mode: 'fuerza' })),
  }));
  d.categories = [...nuevos, ...d.categories.filter((c) => c.exercises.length)];
  for (let i = 0; i < 7; i++) d.routine[i] = [];
  Object.entries(p.dias).forEach(([dia, i]) => { d.routine[dia] = [nuevos[i].id]; });
}
export const crear = (alFallar) => crearAlmacen({ clave: 'gymlog-data', vacio, normalizar, valido, alFallar });
