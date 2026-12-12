/* El rojo de los titulos se pinta CON el scroll (12/12/2026).
   Busca en los h2 las palabras en rojo («Lweb», «von Hand gebaut»,
   «inklusive»...). El rojo avanza de izquierda a derecha a la vez que se baja:
   empieza cuando el titulo asoma por abajo y esta del todo pintado cuando
   llega un poco por debajo de la mitad de la pantalla. Si se vuelve a subir,
   se despinta igual. Va atado al scroll, no a un reloj.
   El titular del hero no se toca: sale rojo desde el principio (pedido por el).
   Sin JS, o con «reducir movimiento», se ven en rojo como siempre. */
(function () {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // Donde empieza y donde acaba, en fraccion del alto de la pantalla
  // (posicion del centro del titulo). 0.88 = casi abajo, 0.55 = algo por debajo del medio.
  var DESDE = 0.88, HASTA = 0.55;

  function esRojo(c) {
    var m = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(c || '');
    return !!m && +m[1] > 180 && +m[2] < 150 && +m[3] < 150;
  }

  var titulos = [];   // { h, spans: [], ultimo }

  function spansRojos(h) {
    var out = [];
    if (esRojo(getComputedStyle(h).color)) return out;
    h.querySelectorAll('span').forEach(function (s) {
      if (s.querySelector('img,svg')) return;
      if (!s.textContent.trim()) return;
      if (s.classList.contains('rt-an') || esRojo(getComputedStyle(s).color)) out.push(s);
    });
    return out;
  }

  function colorBase(t) {
    var base = getComputedStyle(t.h).color;
    t.spans.forEach(function (s) { s.style.setProperty('--rt-b', base); });
  }

  function preparar(h) {
    var t = null;
    titulos.forEach(function (x) { if (x.h === h) t = x; });
    var ss = spansRojos(h);
    if (!ss.length) { if (t) titulos.splice(titulos.indexOf(t), 1); return; }
    ss.forEach(function (s) { s.classList.add('rt-an'); });
    if (!t) { t = { h: h }; titulos.push(t); }
    t.spans = ss;
    t.ultimo = -1;
    colorBase(t);
  }

  var pendiente = false;
  function pedir() { if (!pendiente) { pendiente = true; requestAnimationFrame(actualizar); } }

  function actualizar() {
    pendiente = false;
    var vh = window.innerHeight || document.documentElement.clientHeight;
    titulos.forEach(function (t) {
      var b = t.h.getBoundingClientRect();
      if (!b.height) return;                       // escondido
      var centro = (b.top + b.bottom) / 2 / vh;
      var p = (DESDE - centro) / (DESDE - HASTA);
      p = p < 0 ? 0 : p > 1 ? 1 : p;
      p = Math.round(p * 1000) / 1000;
      if (p === t.ultimo) return;
      t.ultimo = p;
      // Si hay dos palabras rojas en el mismo titulo, una detras de otra.
      var n = t.spans.length;
      t.spans.forEach(function (s, i) {
        var q = Math.min(1, Math.max(0, p * n - i));
        s.style.backgroundPosition = ((1 - q) * 100) + '% 0';
      });
    });
  }

  function iniciar() {
    document.querySelectorAll('h2').forEach(function (h) {
      if (h.closest('.hero, .hero-content')) return;
      preparar(h);
      // El cambio de idioma reescribe el titulo: se vuelve a preparar.
      new MutationObserver(function () { preparar(h); pedir(); })
        .observe(h, { childList: true });
    });
    // Modo oscuro: cambia el color del resto del titulo.
    new MutationObserver(function () { titulos.forEach(colorBase); })
      .observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('scroll', pedir, { passive: true });
    window.addEventListener('resize', pedir);
    actualizar();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
