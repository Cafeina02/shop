'use strict';
/* Herramientas pequeñas sin relación con la tienda: se usan en todos lados. */
(() => {
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => document.querySelectorAll(selector);

  const formatoPesos = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' });
  const formatoNumero = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 2 });
  const pesos = (n) => formatoPesos.format(n);
  const cm = (n) => formatoNumero.format(n);

  const sinTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const slug = (s) => sinTildes(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const cap = (s) => s[0].toUpperCase() + s.slice(1);

  // Crea elementos con textContent: nada de innerHTML con datos (evita XSS).
  function el(etiqueta, texto, atributos = {}) {
    const nodo = document.createElement(etiqueta);
    if (texto) nodo.textContent = texto;
    Object.entries(atributos).forEach(([k, v]) => nodo.setAttribute(k, v));
    return nodo;
  }

  // Solo preferencias y el carrito en el navegador (nunca tokens ni datos personales).
  const guardado = {
    leer(clave) { try { return localStorage.getItem(clave); } catch { return null; } },
    poner(clave, valor) { try { localStorage.setItem(clave, valor); } catch { /* sin almacenamiento */ } },
  };

  // Un solo "click" para toda la página: cada módulo registra qué botón data-<nombre> le toca.
  // Ejemplo: alClick('comprar', (valor, boton) => ...) atiende <button data-comprar="p1">.
  const manejadores = new Map();
  const alClick = (nombre, funcion) => manejadores.set(nombre, funcion);
  document.addEventListener('click', (e) => {
    const boton = e.target.closest('button');
    if (!boton) return;
    manejadores.forEach((funcion, nombre) => {
      if (nombre in boton.dataset) funcion(boton.dataset[nombre], boton, e);
    });
  });

  // WhatsApp: solo se usa si el número en config.js es válido.
  const wa = SS.config.whatsapp;
  const whatsapp = {
    valido: /^569\d{8}$/.test(wa),
    url: (texto) => `https://wa.me/${wa}?text=${encodeURIComponent(texto)}`,
  };

  SS.util = { $, $$, pesos, cm, sinTildes, slug, cap, el, guardado, alClick, whatsapp };
})();
