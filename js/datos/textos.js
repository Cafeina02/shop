'use strict';
/* Textos de las páginas de información. Cada página: [título, párrafo, párrafo, ...].
   Para cambiar un texto o agregar una página, edita aquí (y agrega el enlace en el pie del index.html). */
(() => {
  SS.datos.PAGINAS = {
    soporte: ['Soporte', 'Aquí van los canales de contacto y las preguntas frecuentes.'],
    envios: ['Envíos y boletas', 'Aquí van los plazos y costos de despacho, y cómo recibir la boleta.'],
    devoluciones: ['Cambios y devoluciones',
      'Si el producto llega fallado, distinto a lo acordado o no llega, respondemos: tienes la garantía legal de 6 meses.',
      'Estampados de la tienda: puedes retractarte dentro de 10 días desde que los recibes.',
      'Pedidos personalizados según tus indicaciones: no admiten retracto ni cambio por arrepentimiento. La garantía legal se mantiene.'],
    estampados: ['Medidas y estampados',
      'El resultado impreso puede variar en tamaño, grosor de líneas y color respecto de una pantalla o archivo.',
      'Las medidas de cada talla están en el probador (bolsa y tazón son de ejemplo, por confirmar). Ahí mismo eliges el tamaño y la posición del estampado.',
      'Cuidados de lavado y cómo afecta el estampado a la prenda: por completar.',
      '¿Quieres un diseño propio? Escríbenos antes de comprar para acordar tamaño, ubicación y calidad (contacto por completar).'],
    privacidad: ['Privacidad y cookies', 'Aquí va qué datos se guardan, para qué y cómo pedir su corrección o borrado.'],
    terminos: ['Términos y condiciones', 'Aquí van las condiciones de venta.'],
  };
  // Enlace extra al final de una página: [texto, destino].
  SS.datos.ENLACE_PAGINA = { estampados: ['Ir al probador', '#/probador'] };
  SS.datos.NO_ENCONTRADA = ['No encontramos esa página', 'El enlace no existe o cambió. Puedes volver al inicio o ir a la tienda.'];
})();
