'use strict';
/* Portada: carrusel de ofertas (flechas, puntos, deslizar con el dedo y avance automático). */
(() => {
  const { $, el, alClick } = SS.util;
  const { dibujo, deslizable, sinMovimiento } = SS.ui;
  const { OFERTAS, porId } = SS.datos;

  let actual = 0;
  function pintarSlide(n, sentido = 1) {
    actual = (n + OFERTAS.length) % OFERTAS.length;
    const oferta = OFERTAS[actual];
    const producto = porId(oferta.id);
    const texto = el('div', '', { class: 'texto' });
    texto.append(el('h2', oferta.titulo), el('p', oferta.texto),
      el('button', 'Ver producto', { type: 'button', class: 'principal', 'data-ver': oferta.id }));
    $('#slide').style.setProperty('--desde', `${24 * sentido}px`);
    $('#slide').replaceChildren(texto, dibujo(producto.arte, 'arte'));
    $('#puntos').replaceChildren(...OFERTAS.map((_, i) => el('button', '', {
      type: 'button', 'data-ir': i, 'aria-label': `Oferta ${i + 1}`, 'aria-current': i === actual,
    })));
  }

  function iniciar() {
    deslizable($('.ofertas'), () => pintarSlide(actual + 1, 1), () => pintarSlide(actual - 1, -1));
    alClick('slide', (paso) => pintarSlide(actual + Number(paso), Number(paso)));
    alClick('ir', (n) => pintarSlide(Number(n), Number(n) >= actual ? 1 : -1));
    // Avanza sola; se detiene con el mouse o el teclado encima, con un diálogo abierto o en otra vista.
    setInterval(() => {
      const quieta = sinMovimiento || document.hidden || $('#vista-portada').hidden || $('dialog[open]')
        || $('.ofertas').matches(':hover, :focus-within');
      if (!quieta) pintarSlide(actual + 1, 1);
    }, 5000);
    pintarSlide(0);
  }

  SS.portada = { iniciar };
})();
