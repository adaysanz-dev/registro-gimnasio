// Guarda los datos de la app en el móvil (localStorage) y avisa cuando cambian.
const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const escribir = (k, v) => { try { localStorage.setItem(k, v); return true; } catch { return false; } };
export { leer, escribir };
export const borrar = (k) => { try { localStorage.removeItem(k); } catch { /* sin almacenamiento */ } };

export function crearAlmacen({ clave, vacio, normalizar, valido, alFallar }) {
  let datos;
  const oyentes = new Set();
  const almacen = {
    get datos() { return datos; },
    cargar() {
      const texto = leer(clave);
      if (!texto) { datos = normalizar(vacio()); return; }
      // Copia única de los datos tal y como estaban antes de la versión 2.
      if (!leer(`${clave}-antes-v2`)) escribir(`${clave}-antes-v2`, texto);
      try {
        const leido = JSON.parse(texto);
        if (!valido(leido)) throw new Error('formato');
        datos = normalizar(leido);
      } catch {
        // Nunca se pisan unos datos que no se entienden: se apartan para poder recuperarlos.
        escribir(`${clave}-danado`, texto);
        datos = normalizar(vacio());
        alFallar?.('No se han podido leer tus datos. Se ha guardado una copia aparte; no borres la app.');
      }
    },
    guardar({ deLaNube = false } = {}) {
      if (!escribir(clave, JSON.stringify(datos))) alFallar?.('No se ha podido guardar: el almacenamiento está lleno o bloqueado.');
      oyentes.forEach((f) => f({ deLaNube }));
    },
    sustituir(nuevos, opciones) { datos = normalizar(structuredClone(nuevos)); almacen.guardar(opciones); },
    alCambiar(f) { oyentes.add(f); },
  };
  return almacen;
}

// Identificador corto para hábitos, grupos y ejercicios.
export const uid = () => crypto.randomUUID?.().slice(0, 12) ?? Math.random().toString(36).slice(2, 12);
