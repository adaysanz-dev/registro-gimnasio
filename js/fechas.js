// Las fechas se guardan como texto 'AAAA-MM-DD' en hora local.
export const SEMANA = [1, 2, 3, 4, 5, 6, 0];
export const LETRAS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

const dos = (n) => String(n).padStart(2, '0');
export const aTexto = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
// A mediodía para que el cambio de hora nunca salte de día.
export const aFecha = (s) => new Date(`${s}T12:00:00`);
// Si te acuestas tarde, el día puede cambiar a las 2:00 o a las 4:00 en vez de a medianoche.
export const corte = () => { try { return Number(localStorage.getItem('dia-corte')) || 0; } catch { return 0; } };
export const hoy = () => aTexto(new Date(Date.now() - corte() * 3600000));
export const diaSemana = (s) => aFecha(s).getDay();
export function sumar(s, n) { const d = aFecha(s); d.setDate(d.getDate() + n); return aTexto(d); }
export const lunesDe = (s) => sumar(s, -((diaSemana(s) + 6) % 7));

export const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
export const larga = (s) => mayus(aFecha(s).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));
export const corta = (s) => aFecha(s).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

// Un mes es 'AAAA-MM'.
export const mesDe = (s) => s.slice(0, 7);
export function sumarMes(mes, n) { const [a, m] = mes.split('-').map(Number); return mesDe(aTexto(new Date(a, m - 1 + n, 1))); }
export function diasDelMes(mes) { const [a, m] = mes.split('-').map(Number); return Array.from({ length: new Date(a, m, 0).getDate() }, (_, i) => `${mes}-${dos(i + 1)}`); }
export const nombreMes = (mes) => mayus(aFecha(`${mes}-01`).toLocaleDateString('es-ES', { month: 'long', year: 'numeric' }));
