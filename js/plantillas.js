// Rutinas de partida. Cada ejercicio es [nombre, series, repeticiones]; los días van de 0 (domingo) a 6 (sábado).
export const PLANTILLAS = [
  {
    nombre: '2 días, cuerpo completo', para: 'Para volver poco a poco',
    dias: { 1: 0, 4: 1 },
    grupos: [
      ['Cuerpo completo A', [['Prensa', 3, 10], ['Press banca', 3, 10], ['Jalón al pecho', 3, 10], ['Elevaciones laterales', 2, 12], ['Plancha (segundos)', 3, 30]]],
      ['Cuerpo completo B', [['Peso muerto rumano', 3, 10], ['Press militar', 3, 10], ['Remo en polea', 3, 10], ['Curl con barra', 2, 12], ['Extensión en polea', 2, 12]]],
    ],
  },
  {
    nombre: '3 días, empuje, tirón y pierna', para: 'Cada músculo una vez a la semana',
    dias: { 1: 0, 3: 1, 5: 2 },
    grupos: [
      ['Empuje', [['Press banca', 3, 8], ['Press inclinado', 3, 10], ['Press militar', 3, 10], ['Elevaciones laterales', 3, 12], ['Extensión en polea', 3, 12]]],
      ['Tirón', [['Jalón al pecho', 3, 10], ['Remo con barra', 3, 8], ['Remo en polea', 3, 10], ['Face pull', 3, 15], ['Curl con barra', 3, 12]]],
      ['Pierna', [['Sentadilla', 3, 8], ['Peso muerto rumano', 3, 10], ['Prensa', 3, 10], ['Curl femoral', 3, 12], ['Gemelos', 3, 15]]],
    ],
  },
  {
    nombre: '4 días, torso y pierna', para: 'Cada músculo dos veces a la semana',
    dias: { 1: 0, 2: 1, 4: 2, 5: 3 },
    grupos: [
      ['Torso A', [['Press banca', 3, 8], ['Remo con barra', 3, 8], ['Press militar', 3, 10], ['Jalón al pecho', 3, 10], ['Curl con barra', 2, 12]]],
      ['Pierna A', [['Sentadilla', 3, 8], ['Peso muerto rumano', 3, 10], ['Extensión de cuádriceps', 3, 12], ['Gemelos', 3, 15]]],
      ['Torso B', [['Press inclinado', 3, 10], ['Remo en polea', 3, 10], ['Elevaciones laterales', 3, 12], ['Face pull', 3, 15], ['Extensión en polea', 2, 12]]],
      ['Pierna B', [['Prensa', 3, 10], ['Hip thrust', 3, 10], ['Curl femoral', 3, 12], ['Zancadas', 3, 10]]],
    ],
  },
];
