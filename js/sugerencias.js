// Ejercicios habituales que se ofrecen al editar un grupo con estos nombres.
export const SUGERENCIAS = {
  pierna: ['Sentadilla', 'Prensa', 'Peso muerto rumano', 'Extensión de cuádriceps', 'Curl femoral', 'Zancadas', 'Hip thrust', 'Gemelos'],
  espalda: ['Dominadas', 'Jalón al pecho', 'Remo con barra', 'Remo en polea', 'Remo con mancuerna', 'Peso muerto', 'Pullover en polea'],
  pecho: ['Press banca', 'Press inclinado', 'Press con mancuernas', 'Aperturas', 'Cruces en polea', 'Fondos'],
  hombro: ['Press militar', 'Elevaciones laterales', 'Pájaros', 'Face pull', 'Press Arnold'],
  brazo: ['Curl con barra', 'Curl martillo', 'Curl en banco inclinado', 'Extensión en polea', 'Press francés', 'Fondos en banco'],
  core: ['Plancha', 'Crunch en polea', 'Elevación de piernas', 'Rueda abdominal'],
  cardio: ['Cinta', 'Bicicleta', 'Elíptica', 'Remo', 'Escaleras'],
};
export function sugerir(nombre) {
  const n = nombre.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const claves = { triceps: 'brazo', biceps: 'brazo', gluteo: 'pierna', abdom: 'core' };
  const k = Object.keys(SUGERENCIAS).find((x) => n.includes(x)) ?? claves[Object.keys(claves).find((x) => n.includes(x))];
  return SUGERENCIAS[k] ?? [];
}
