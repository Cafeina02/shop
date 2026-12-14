'use strict';
/* Piezas de interfaz reutilizables: avisos, dibujos SVG, animaciones y gestos. */
(() => {
  const { $, el, guardado } = SS.util;

  const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Tema claro/oscuro */
  function aplicarTema(tema) { document.documentElement.dataset.tema = tema; }
  function iniciarTema() {
    aplicarTema(guardado.leer('tema') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro'));
    $('#tema').addEventListener('click', () => {
      const nuevo = document.documentElement.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
      aplicarTema(nuevo);
      guardado.poner('tema', nuevo);
    });
  }

  /* Avisos pequeños abajo ("Agregado al carrito") */
  let reloj;
  function avisar(texto) {
    $('#toast').textContent = texto;
    $('#toast').classList.add('visible');
    clearTimeout(reloj);
    reloj = setTimeout(() => $('#toast').classList.remove('visible'), 2200);
  }
  async function copiar(texto, avisoOk) {
    try {
      await navigator.clipboard.writeText(texto);
      avisar(avisoOk);
    } catch {
      avisar('No se pudo copiar. Selecciona el texto a mano.');
    }
  }

  /* Dibujo SVG tomado del sprite del index.html */
  function dibujo(id, clase) {
    const NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    const use = document.createElementNS(NS, 'use');
    svg.setAttribute('class', clase);
    svg.setAttribute('aria-hidden', 'true');
    use.setAttribute('href', `#${id}`);
    svg.append(use);
    return svg;
  }

  /* Animación al aparecer con el scroll */
  const observador = new IntersectionObserver((entradas) => entradas.forEach((e) => {
    if (!e.isIntersecting) return;
    e.target.classList.add('visto');
    observador.unobserve(e.target);
  }), { threshold: 0.12 });
  function revelar(nodo) {
    if (sinMovimiento) return;
    nodo.classList.add('revelar');
    observador.observe(nodo);
  }

  // Gesto de deslizar solo con dedo o lápiz (el mouse sigue usando las flechas).
  function deslizable(nodo, alIzquierda, alDerecha) {
    let inicio = null;
    nodo.addEventListener('pointerdown', (e) => {
      inicio = e.pointerType === 'mouse' ? null : { x: e.clientX, y: e.clientY };
    });
    nodo.addEventListener('pointerup', (e) => {
      if (!inicio) return;
      const dx = e.clientX - inicio.x;
      const dy = e.clientY - inicio.y;
      inicio = null;
      if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      if (dx < 0) alIzquierda?.(); else alDerecha?.();
    });
    nodo.addEventListener('pointercancel', () => { inicio = null; });
  }

  /* El dibujo "vuela" hasta el carrito */
  function volarAlCarrito(origen, a) {
    const destino = $('#boton-carrito');
    const rebotar = () => destino.animate([{ scale: 1 }, { scale: 1.25 }, { scale: 1 }], 300);
    if (sinMovimiento) return;
    const b = destino.getBoundingClientRect();
    const copia = origen.cloneNode(true);
    copia.removeAttribute('id');
    copia.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    copia.classList.add('volando');
    Object.assign(copia.style, {
      left: `${a.left}px`, top: `${a.top}px`, width: `${a.width}px`, height: `${a.height}px`,
      color: getComputedStyle(origen).color,
    });
    document.body.append(copia);
    const dx = b.left + b.width / 2 - (a.left + a.width / 2);
    const dy = b.top + b.height / 2 - (a.top + a.height / 2);
    copia.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 60}px) scale(.6) rotate(-8deg)`, opacity: 1, offset: 0.5 },
      { transform: `translate(${dx}px, ${dy}px) scale(.12)`, opacity: 0.4 },
    ], { duration: 700, easing: 'cubic-bezier(.4, 0, .2, 1)' }).finished
      .then(() => { copia.remove(); rebotar(); })
      .catch(() => copia.remove());
  }

  SS.ui = { sinMovimiento, iniciarTema, avisar, copiar, dibujo, revelar, deslizable, volarAlCarrito };
})();
