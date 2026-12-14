'use strict';
/* Lógica del estampado personalizado, sin dibujar nada (solo cálculos y textos).
   Un estampado es un rectángulo { x, y, w, h } en cm, medido desde la esquina superior izquierda
   de la prenda en plano. A la tienda se le muestran ancho, alto, área y una imagen (imagen.js). */
(() => {
  const { cm } = SS.util;
  const { PRENDAS, CARAS_PERSONALIZADO } = SS.datos;
  const { pasoCm, maxCantidad, maxIdea } = SS.config;

  const aPaso = (v) => Math.round(v / pasoCm) * pasoCm;      // 12,3 -> 12,5
  const entre = (v, min, max) => Math.min(Math.max(v, min), max);

  // Medidas de la prenda elegida y cómo pasar de cm a unidades del dibujo (s = unidades por cm).
  function geometria(prenda, talla) {
    const datos = PRENDAS[prenda];
    const [ancho, alto] = datos.tallas[talla];
    const s = datos.caja.ancho / ancho;
    // "maximo" (opcional, en prendas.js) limita el tamaño del estampado; sin él, vale toda la zona de la prenda.
    const [maxW, maxH] = datos.maximo || [Infinity, Infinity];
    return {
      datos, ancho, alto, arriba: datos.arriba, s, x0: datos.caja.x, y0: datos.caja.base - alto * s, min: 1,
      maxW: Math.min(maxW, ancho), maxH: Math.min(maxH, alto - datos.arriba),
    };
  }

  // Deja el rectángulo dentro de la zona donde se puede estampar.
  function limitar(r, g) {
    const w = entre(r.w, g.min, g.maxW);
    const h = entre(r.h, g.min, g.maxH);
    return { x: entre(r.x, 0, g.ancho - w), y: entre(r.y, g.arriba, g.alto - h), w, h };
  }

  // Cuadro inicial: tamaño de la prenda y centrado hacia el pecho.
  function inicial(prenda, talla) {
    const g = geometria(prenda, talla);
    const [w, h] = g.datos.inicial;
    const sobra = (g.alto - g.arriba - h) / 2;
    const y = g.arriba === 0 ? sobra : g.arriba + Math.min(2, sobra);
    return limitar({ x: aPaso((g.ancho - w) / 2), y: aPaso(y), w, h }, g);
  }

  const esCuadrado = (r) => Math.abs(r.w - r.h) < 1e-6;

  // Un pedido guardado en el navegador puede venir alterado: se revisa todo antes de usarlo.
  function valido(c) {
    if (!c || typeof c !== 'object' || !Object.hasOwn(PRENDAS, c.prenda)) return false;
    const datos = PRENDAS[c.prenda];
    if (!Object.hasOwn(datos.tallas, c.talla) || !CARAS_PERSONALIZADO.includes(c.cara)) return false;
    if (typeof c.idea !== 'string' || !Number.isInteger(c.n) || c.n < 1 || c.n > maxCantidad) return false;
    if (![c.x, c.y, c.w, c.h].every(Number.isFinite)) return false;
    const g = geometria(c.prenda, c.talla);
    const l = limitar(c, g);
    return ['x', 'y', 'w', 'h'].every((k) => Math.abs(l[k] - c[k]) < 1e-6);
  }
  const limpio = (c) => ({
    prenda: c.prenda, talla: c.talla, cara: c.cara, x: c.x, y: c.y, w: c.w, h: c.h, idea: c.idea.slice(0, maxIdea), n: c.n,
  });

  // Texto corto: "Polera hombre talla M, frente, estampado rectangular de 12 × 18 cm".
  function describir(c) {
    const talla = c.talla === 'Única' ? '' : ` talla ${c.talla}`;
    return `${PRENDAS[c.prenda].nombre}${talla}, ${c.cara}, estampado ${esCuadrado(c) ? 'cuadrado' : 'rectangular'} de ${cm(c.w)} × ${cm(c.h)} cm`;
  }

  // Líneas para la cotización: solo medidas y área. La posición va en la imagen.
  function lineasDetalle(c) {
    return [
      ...(esCuadrado(c) ? [`Lado: ${cm(c.w)} cm`] : [`Ancho: ${cm(c.w)} cm`, `Largo: ${cm(c.h)} cm`]),
      `Área: ${cm(c.w * c.h)} cm²`,
    ];
  }

  SS.estampado = { aPaso, entre, geometria, limitar, inicial, esCuadrado, valido, limpio, describir, lineasDetalle };
})();
