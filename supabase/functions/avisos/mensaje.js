// Decide qué dice el recordatorio según lo que falte. Devuelve null si no hay nada pendiente.
const dos = (n) => String(n).padStart(2, '0');
function hoyEn(tz, ahora) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(ahora).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}`;
}
const fecha = (s) => new Date(`${s}T12:00:00Z`);
const sumar = (s, n) => { const d = fecha(s); d.setUTCDate(d.getUTCDate() + n); return `${d.getUTCFullYear()}-${dos(d.getUTCMonth() + 1)}-${dos(d.getUTCDate())}`; };
const hecho = (h, v) => v === 'done' || v === true || (h.type === 'numeric' && typeof v === 'number' && v >= h.target);
const unir = (l) => new Intl.ListFormat('es', { type: 'conjunction' }).format(l);

function falta(h, dia) {
  const v = h.completions?.[dia], semana = fecha(dia).getUTCDay();
  if (h.archived || v === 'skip' || hecho(h, v)) return false;
  if (!h.weekly) return (h.frequency ?? [0, 1, 2, 3, 4, 5, 6]).includes(semana);
  const pos = (semana + 6) % 7, lunes = sumar(dia, -pos);
  let n = 0;
  for (let i = 0; i < 7; i++) if (hecho(h, h.completions?.[sumar(lunes, i)])) n++;
  return h.weekly - n >= 7 - pos;
}

export function mensaje(app, datos, tz, ahora) {
  const dia = hoyEn(tz, ahora);
  if (app === 'habitos') {
    const l = (datos.habits ?? []).filter((h) => falta(h, dia));
    if (!l.length) return null;
    const nombres = l.slice(0, 3).map((h) => `${h.emoji ?? ''} ${h.name}`.trim());
    if (l.length > 3) nombres.push(`${l.length - 3} más`);
    return { titulo: l.length === 1 ? 'Te queda 1 hábito' : `Te quedan ${l.length} hábitos`, texto: unir(nombres) };
  }
  const ids = datos.routine?.[fecha(dia).getUTCDay()] ?? [];
  const grupos = (datos.categories ?? []).filter((c) => ids.includes(c.id)).map((c) => c.name);
  if (!grupos.length || datos.history?.[dia]) return null;
  return { titulo: `Hoy toca ${unir(grupos)}`, texto: 'Abre la app cuando empieces a entrenar.' };
}
