// Se carga antes que nada para que la app no parpadee en claro al abrirla en modo oscuro.
(function () {
  var clave = document.documentElement.dataset.themeKey;
  var sistema = matchMedia('(prefers-color-scheme: dark)');
  function guardado() { try { return localStorage.getItem(clave) || 'auto'; } catch (e) { return 'auto'; } }
  function aplicar() {
    var t = guardado();
    var oscuro = t === 'dark' || (t !== 'light' && sistema.matches);
    document.documentElement.dataset.theme = oscuro ? 'dark' : 'light';
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = oscuro ? '#0d161e' : '#edf1f4';
  }
  // Marca cuándo la letra del sistema es muy grande, para cambiar la disposición.
  function letra() {
    var px = parseFloat(getComputedStyle(document.documentElement).fontSize);
    document.documentElement.classList.toggle('big-text', px >= 22);
  }
  addEventListener('load', letra);
  addEventListener('resize', letra);
  document.addEventListener('visibilitychange', letra);
  sistema.addEventListener('change', aplicar);
  window.tema = {
    actual: guardado,
    cambiar: function (t) {
      try { if (t === 'auto') localStorage.removeItem(clave); else localStorage.setItem(clave, t); } catch (e) { /* sin almacenamiento */ }
      aplicar();
    }
  };
  aplicar();
})();
