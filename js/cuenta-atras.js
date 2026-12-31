// Cuenta atrás basada en la hora de fin: sigue bien aunque el iPhone bloquee la pantalla.
let audio;
export function prepararSonido() {
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); if (audio.state !== 'running') audio.resume(); } catch { /* sin sonido */ }
}
export function pitar() {
  if (!audio) return;
  for (let i = 0; i < 3; i++) {
    const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.3;
    o.frequency.value = 880;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.3);
  }
}
export const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

export function crearCuenta({ alPasar, alAcabar }) {
  let fin = 0, quedan = 0, total = 0, id = null;
  const segundos = () => (id ? Math.max(0, Math.ceil((fin - Date.now()) / 1000)) : quedan);
  const parar = () => { clearInterval(id); id = null; };
  function revisar() {
    if (!id) return;
    if (fin <= Date.now()) { parar(); quedan = 0; alPasar(); alAcabar(); } else alPasar();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) revisar(); });
  return {
    get segundos() { return segundos(); },
    get total() { return total; },
    get enMarcha() { return id !== null; },
    fijar(s) { parar(); total = quedan = s; alPasar(); },
    empezar() { if (id || !total) return; if (!quedan) quedan = total; fin = Date.now() + quedan * 1000; id = setInterval(revisar, 250); alPasar(); },
    sumar(s) { const q = segundos() + s; parar(); quedan = q; total = Math.max(total, q); this.empezar(); },
    pausar() { quedan = segundos(); parar(); alPasar(); },
    reiniciar() { parar(); quedan = total; alPasar(); },
  };
}
