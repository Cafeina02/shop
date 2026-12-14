'use strict';
/* Guía del probador: ventana con pasos que se abre sola la primera vez que se entra
   (se recuerda en este navegador) y cuando se toca "¿Cómo funciona?". */
(() => {
  const { $, $$, el, guardado, alClick } = SS.util;
  const { deslizable } = SS.ui;

  const CLAVE = 'guiaProbador';
  let actual = 0;

  const pasos = () => [...$$('.guia-slide')];

  function mostrar(n) {
    const total = pasos().length;
    actual = Math.min(Math.max(n, 0), total - 1);
    pasos().forEach((paso, i) => {
      paso.dataset.estado = i === actual ? 'actual' : i < actual ? 'antes' : 'despues';
      paso.inert = i !== actual; // los pasos ocultos no reciben foco ni se leen
    });
    $$('#guia-puntos button').forEach((punto, i) => punto.setAttribute('aria-current', i === actual));
    $('#guia-paso').textContent = `Paso ${actual + 1} de ${total}`;
    $('#guia-atras').disabled = actual === 0;
    $('#guia-sig').textContent = actual === total - 1 ? 'Entendido' : 'Siguiente';
  }
  const siguiente = () => (actual === pasos().length - 1 ? $('#guia').close() : mostrar(actual + 1));

  function abrir() {
    mostrar(0);
    if (!$('#guia').open) $('#guia').showModal();
  }
  // Solo la primera vez: se marca como vista al mostrarla.
  function alEntrar() {
    if (guardado.leer(CLAVE)) return;
    guardado.poner(CLAVE, '1');
    abrir();
  }

  function iniciar() {
    $('#guia-puntos').replaceChildren(...pasos().map((_, i) => el('button', '', {
      type: 'button', 'data-guia-ir': i, 'aria-label': `Ir al paso ${i + 1}`,
    })));
    alClick('guiaIr', (n) => mostrar(Number(n)));
    $('#guia-atras').addEventListener('click', () => mostrar(actual - 1));
    $('#guia-sig').addEventListener('click', siguiente);
    deslizable($('#guia'), siguiente, () => mostrar(actual - 1));
    $('#guia').addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); if (actual < pasos().length - 1) mostrar(actual + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); mostrar(actual - 1); }
    });
    mostrar(0);
  }

  SS.guia = { iniciar, abrir, alEntrar };
})();
