import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';

// Un navegador de mentira y un reloj parado, para que el resultado no dependa del día.
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.document = { addEventListener() {} };
const Reloj = Date;
function hoyEs(dia) {
  globalThis.Date = class extends Reloj {
    constructor(...a) { super(...(a.length ? a : [`${dia}T12:00:00`])); }
    static now() { return new Reloj(`${dia}T12:00:00`).getTime(); }
  };
}
test('el modo sin conexión guarda todos los archivos', () => {
  const sw = readFileSync('service-worker.js', 'utf8');
  const lista = [...sw.slice(0, sw.indexOf('];')).matchAll(/'([a-z][^' ]*\.[a-z0-9]+)'/g)].map((m) => m[1]);
  lista.forEach((f) => assert.ok(existsSync(f), `falta ${f}`));
  assert.ok(sw.includes(`VERSION = '${readFileSync('js/version.js', 'utf8').match(/'(.*?)'/)[1]}'`), 'js/version.js y service-worker.js deben tener la misma versión');
  readdirSync('js').forEach((f) => assert.ok(lista.includes(`js/${f}`), `js/${f} no está en service-worker.js`));
});

hoyEs('2026-12-31'); // jueves
const d = await import('../js/datos.js');
const { PLANTILLAS } = await import('../js/plantillas.js');
const { mensaje } = await import('../supabase/functions/avisos/mensaje.js');

test('discos por lado', () => {
  assert.deepEqual(d.discos(62.5, 20), { lado: [20, 1.25], falta: 0 });
  assert.deepEqual(d.discos(61, 20), { lado: [20], falta: 1 });
  assert.equal(d.discos(15, 20), null);
});
test('las plantillas no borran grupos con ejercicios', () => {
  for (const p of PLANTILLAS) {
    const datos = d.normalizar(d.vacio());
    datos.categories[0].exercises.push({ id: 'x', name: 'Mío', weight: 10, sets: 3 });
    d.usarPlantilla(datos, p);
    assert.equal(datos.categories.length, p.grupos.length + 1);
    assert.equal(Object.values(datos.routine).filter((r) => r.length).length, Object.keys(p.dias).length);
    assert.ok(d.valido(datos));
  }
});
test('guardar sesión: apunta lo hecho, vacía las series y el cardio no suma kilos', () => {
  const datos = d.normalizar({ categories: [{ id: 'c', name: 'Pierna', exercises: [{ id: 'a', name: 'S', weight: 40, sets: 3, repsCount: 10, completedSets: 2 }, { id: 'b', name: 'C', weight: 20, mode: 'cardio', completedSets: 1 }, { id: 'e', name: 'N', weight: 5, sets: 3 }] }] });
  d.guardarSesion(datos);
  assert.equal(datos.logs.length, 2);
  assert.equal(d.enCurso(datos).series, 0);
  assert.equal(d.volumen(datos.logs), 800);
});
test('series independientes', () => {
  const ex = d.normalizar({ categories: [{ id: 'c', name: 'Pecho', exercises: [{ id: 'a', name: 'B', weight: 40, sets: 3, repsCount: 10, completedSets: 1 }] }] }).categories[0].exercises[0];
  assert.deepEqual(ex.filas.map((f) => [f.w, f.r, f.ok]), [[40, 10, true], [40, 10, false], [40, 10, false]]);
  d.ponerPeso(ex, 1, 42.5); // se contagia a las siguientes sin hacer, no a las hechas
  assert.deepEqual(ex.filas.map((f) => f.w), [40, 42.5, 42.5]);
  ex.filas.unshift({ w: 20, r: 12, t: 'w', ok: true });
  d.resumir(ex);
  assert.deepEqual([ex.sets, ex.weight], [3, 42.5]);
  d.ajustar(ex, 'sets', 2);
  assert.equal(ex.filas.length, 3);
});
test('el calentamiento no cuenta y los registros antiguos siguen valiendo', () => {
  const nuevo = d.resumirRegistro({ id: 'a', series: [{ w: 60, r: 5, t: 'w' }, { w: 40, r: 10 }, { w: 45, r: 8 }] });
  assert.deepEqual([nuevo.weight, nuevo.sets, nuevo.repsCount], [45, 2, 8]);
  assert.equal(d.volumen([nuevo]), 760);
  assert.equal(d.volumen([{ weight: 40, sets: 3, repsCount: 10 }]), 1200);
  assert.equal(Math.round(d.maximo(nuevo)), 57);
  assert.equal(d.maximo({ weight: 100, sets: 1, repsCount: 1 }), 100);
});
test('normalizar dos veces no cambia nada', () => {
  const a = d.normalizar({ categories: [{ id: 'c', name: 'Cardio', exercises: [{ id: 'a', name: 'Cinta' }] }] });
  const antes = JSON.stringify(a);
  assert.equal(JSON.stringify(d.normalizar(JSON.parse(antes))), antes);
});
test('semanas seguidas', () => {
  const s = (...l) => d.semanasSeguidas({ history: Object.fromEntries(l.map((x) => [x, true])) });
  assert.equal(s('2026-12-15', '2026-12-22'), 2);
  assert.equal(s('2026-12-08', '2026-12-22', '2026-12-30'), 2);
  assert.equal(s('2026-12-01'), 0);
});
test('recordatorio: solo si toca y aún no has entrenado', () => {
  const ahora = new Reloj('2026-12-31T17:00:00Z'), datos = { categories: [{ id: 'c', name: 'Pierna' }], routine: { 4: ['c'] }, history: {} };
  assert.equal(mensaje('gimnasio', datos, 'Atlantic/Canary', ahora).titulo, 'Hoy toca Pierna');
  datos.history['2026-12-31'] = true;
  assert.equal(mensaje('gimnasio', datos, 'Atlantic/Canary', ahora), null);
});
