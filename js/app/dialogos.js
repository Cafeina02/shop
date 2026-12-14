'use strict';
/* Diálogos (menú, carrito, login, ficha), cookies, botón de contacto y botón de subir. */
(() => {
  const { $, alClick, guardado, whatsapp } = SS.util;
  const { deslizable, sinMovimiento } = SS.ui;

  function cerrarLaterales() { $('#menu').close(); $('#carrito').close(); }

  // Con "detalle" (al comprar) se pide aceptar las condiciones antes de seguir.
  function abrirLogin(detalle = '') {
    cerrarLaterales();
    $('#login-producto').textContent = detalle;
    $('#aviso').textContent = '';
    $('#acepto').checked = false;
    $('#condiciones').hidden = !detalle;
    $('#google').disabled = Boolean(detalle);
    if (!$('#login').open) $('#login').showModal();
  }

  function iniciar() {
    deslizable($('#menu'), () => $('#menu').close(), null);
    deslizable($('#carrito'), null, () => $('#carrito').close());

    // Tocar fuera de un diálogo lo cierra.
    document.addEventListener('click', (e) => {
      if (!e.target.matches('dialog')) return;
      const r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close();
    });
    alClick('cerrar', (_, boton) => boton.closest('dialog').close());
    alClick('abrir', (que) => {
      if (que === 'login') abrirLogin();
      else if (que === 'guia') SS.guia.abrir();
      else $(`#${que}`).showModal();
    });

    $('#acepto').addEventListener('change', (e) => { $('#google').disabled = !e.target.checked; });
    // Aquí irá la redirección al login que maneja el back.
    $('#google').addEventListener('click', () => {
      $('#aviso').textContent = 'Demostración: el inicio de sesión se conecta cuando esté el back.';
    });

    // Cookies: por ahora solo se recuerda la elección.
    alClick('cookies', (eleccion) => { guardado.poner('cookies', eleccion); $('#cookies').hidden = true; });
    $('#cookies').hidden = Boolean(guardado.leer('cookies'));

    // Botón de contacto: con número válido abre WhatsApp; si no, lleva a Soporte.
    if (whatsapp.valido) {
      Object.entries({ href: whatsapp.url(`Hola ${SS.config.nombre}, quiero hacer una consulta.`), target: '_blank', rel: 'noopener noreferrer' })
        .forEach(([k, v]) => $('#fono').setAttribute(k, v));
    }

    $('#subir').addEventListener('click', () => scrollTo({ top: 0, behavior: sinMovimiento ? 'auto' : 'smooth' }));
    addEventListener('scroll', () => { $('#subir').hidden = scrollY < 500; }, { passive: true });
  }

  SS.dialogos = { iniciar, abrirLogin };
})();
