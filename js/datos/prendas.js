'use strict';
/* Prendas del probador y sus medidas en cm (ancho y alto de la prenda en plano).
   Polera hombre, oversize, mujer y polerón: medidas reales del proveedor. Bolsa y tazón: de EJEMPLO.

   Cómo se dibuja el estampado (no son medidas reales, solo ubican el dibujo):
   - simbolo / espalda: dibujos de index.html (#b-...) para el frente y la espalda.
   - caja: x = borde izquierdo del cuerpo en el dibujo, ancho = ancho del cuerpo en el dibujo,
           base = altura del borde inferior en el dibujo. El resto se calcula con la talla.
   - arriba: cm desde el borde superior donde NO se estampa (cuello, manijas).
   - inicial: tamaño del cuadro cuando se elige la prenda [ancho, alto] en cm.
   - maximo (opcional): tamaño máximo del estampado [ancho, alto] en cm. Sin él, vale toda la zona de la prenda.
     Ejemplo: agrega  maximo: [30, 40]  a una prenda para que no pasen de 30 × 40 cm. */
(() => {
  const POLERA = { espalda: 'b-polera-e', simbolo: 'b-polera', caja: { x: 34, ancho: 52, base: 104 }, arriba: 8, inicial: [10, 10], real: true };

  SS.datos.PRENDAS = {
    polera: {
      ...POLERA, nombre: 'Polera hombre',
      columnas: ['Ancho', 'Alto'],
      tallas: { S: [49, 68], M: [52, 70], L: [55, 72], XL: [59, 74], '2XL': [63, 76] },
    },
    oversize: {
      ...POLERA, nombre: 'Polera oversize',
      columnas: ['Ancho', 'Alto'],
      tallas: { XS: [51, 72], S: [54, 74], M: [57, 76], L: [60, 78], XL: [63, 80] },
    },
    mujer: {
      ...POLERA, nombre: 'Polera mujer',
      columnas: ['Ancho', 'Alto'],
      tallas: { S: [41, 62], M: [44, 64], L: [47, 66], XL: [50, 68], '2XL': [54, 69], '3XL': [57, 70] },
    },
    poleron: {
      nombre: 'Polerón', simbolo: 'b-poleron', caja: { x: 34, ancho: 52, base: 96 }, arriba: 8, inicial: [10, 10], real: true,
      columnas: ['Ancho', 'Alto'],
      tallas: { XS: [51, 64], S: [54, 66], M: [57, 68], L: [60, 70], XL: [63, 72], '2XL': [66, 74] },
    },
    bolsa: {
      nombre: 'Bolsa', simbolo: 'b-bolsa', caja: { x: 24, ancho: 72, base: 112 }, arriba: 3, inicial: [10, 10],
      columnas: ['Ancho', 'Alto (sin manijas)'],
      tallas: { 'Única': [38, 42] },
    },
    tazon: {
      nombre: 'Tazón', simbolo: 'b-tazon', espalda: 'b-tazon-e', caja: { x: 29, ancho: 62, base: 100 }, arriba: 0, inicial: [4, 4],
      columnas: ['Diámetro', 'Alto'],
      tallas: { 'Única': [8, 9.5] },
    },
  };
  SS.datos.CARAS_PERSONALIZADO = ['frente', 'espalda'];
})();
