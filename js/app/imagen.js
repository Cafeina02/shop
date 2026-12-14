'use strict';
/* Imagen del pedido: dibuja la prenda con el cuadro del estampado y sus medidas.
   Se dibuja en un canvas (no depende de librerías) y se puede copiar o descargar como PNG. */
(() => {
  const { cm, slug, cap } = SS.util;
  const { PRENDAS } = SS.datos;
  const E = SS.estampado;

  const ANCHO = 900;
  const ALTO = 1160;
  const ESCALA = 7;        // el dibujo de la prenda mide 120 unidades
  const ARRIBA = 130;      // espacio para el título
  const COLORES = { fondo: '#2a2b2f', prenda: '#d8d7d2', estampa: '#f2b705', tinta: '#1f2023', texto: '#f6f5f1' };
  const TITULAR = 'Titular, system-ui, sans-serif';

  // Los trazos salen del mismo dibujo (#b-...) que se ve en el probador.
  const trazos = (id) => [...document.querySelectorAll(`#${id} path`)].map((p) => new Path2D(p.getAttribute('d')));

  function etiqueta(x, texto, px, py, giro = 0) {
    x.save();
    x.translate(px, py);
    x.rotate(giro);
    x.font = `800 30px ${TITULAR}`;
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.lineJoin = 'round';
    x.lineWidth = 8;
    x.strokeStyle = COLORES.prenda;
    x.strokeText(texto, 0, 0);
    x.fillStyle = COLORES.tinta;
    x.fillText(texto, 0, 0);
    x.restore();
  }

  function lineas(x, texto, ancho) {
    const resultado = [];
    let actual = '';
    texto.split(/\s+/).forEach((palabra) => {
      const prueba = actual ? `${actual} ${palabra}` : palabra;
      if (x.measureText(prueba).width > ancho && actual) { resultado.push(actual); actual = palabra; } else actual = prueba;
    });
    if (actual) resultado.push(actual);
    return resultado.slice(0, 3);
  }

  async function crear(c) {
    await Promise.all([document.fonts.load(`800 30px ${TITULAR}`), document.fonts.load(`500 30px ${TITULAR}`)]).catch(() => {});
    const g = E.geometria(c.prenda, c.talla);
    const { datos } = g;
    const lienzo = document.createElement('canvas');
    lienzo.width = ANCHO;
    lienzo.height = ALTO;
    const x = lienzo.getContext('2d');
    x.fillStyle = COLORES.fondo;
    x.fillRect(0, 0, ANCHO, ALTO);

    // Título
    const talla = c.talla === 'Única' ? '' : ` · talla ${c.talla}`;
    x.fillStyle = COLORES.texto;
    x.textBaseline = 'top';
    x.textAlign = 'left';
    x.font = `800 48px ${TITULAR}`;
    x.fillText(`${datos.nombre}${talla}`.toUpperCase(), 40, 34);
    x.font = `500 28px ${TITULAR}`;
    x.fillText(`${cap(c.cara)} · ${SS.config.nombre}`, 40, 92);

    // Prenda y cuadro, en las mismas unidades que el probador
    const origenX = (ANCHO - 120 * ESCALA) / 2;
    x.save();
    x.translate(origenX, ARRIBA);
    x.scale(ESCALA, ESCALA);
    x.fillStyle = COLORES.prenda;
    trazos(c.cara === 'espalda' && datos.espalda ? datos.espalda : datos.simbolo).forEach((p) => x.fill(p));
    const rx = g.x0 + c.x * g.s;
    const ry = g.y0 + c.y * g.s;
    const rw = c.w * g.s;
    const rh = c.h * g.s;
    x.fillStyle = COLORES.estampa;
    x.fillRect(rx, ry, rw, rh);
    x.setLineDash([2, 1.5]);
    x.lineWidth = 0.6;
    x.strokeStyle = COLORES.tinta;
    x.strokeRect(rx, ry, rw, rh);
    x.restore();

    // Medidas sobre el dibujo
    const px = origenX + rx * ESCALA;
    const py = ARRIBA + ry * ESCALA;
    const pw = rw * ESCALA;
    const ph = rh * ESCALA;
    etiqueta(x, `${cm(c.w)} cm`, px + pw / 2, py - 22);
    etiqueta(x, `${cm(c.h)} cm`, px - 22, py + ph / 2, -Math.PI / 2);

    // Resumen abajo
    x.fillStyle = COLORES.texto;
    x.textBaseline = 'top';
    x.textAlign = 'left';
    x.font = `800 40px ${TITULAR}`;
    const medidas = E.esCuadrado(c) ? `Lado ${cm(c.w)} cm` : `Ancho ${cm(c.w)} cm × Largo ${cm(c.h)} cm`;
    x.fillText(medidas, 40, ARRIBA + 120 * ESCALA + 20);
    x.font = `500 32px ${TITULAR}`;
    x.fillText(`Área ${cm(c.w * c.h)} cm²`, 40, ARRIBA + 120 * ESCALA + 72);
    if (c.idea) {
      x.font = '24px system-ui, sans-serif';
      lineas(x, `Idea: ${c.idea}`, ANCHO - 80).forEach((l, i) => x.fillText(l, 40, ARRIBA + 120 * ESCALA + 122 + i * 30));
    }
    return new Promise((resolver, rechazar) => lienzo.toBlob((b) => (b ? resolver(b) : rechazar(new Error('sin imagen'))), 'image/png'));
  }

  // Copia la imagen junto con el texto. Devuelve 'imagen' o 'texto' según lo que el navegador permitió.
  async function copiar(c, texto) {
    const blob = crear(c);
    try {
      await navigator.clipboard.write([new ClipboardItem({
        'image/png': blob,
        'text/plain': Promise.resolve(new Blob([texto], { type: 'text/plain' })),
      })]);
      return 'imagen';
    } catch {
      try {
        await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
        return 'imagen';
      } catch {
        await navigator.clipboard.writeText(texto);
        return 'texto';
      }
    }
  }

  async function descargar(c) {
    const url = URL.createObjectURL(await crear(c));
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = `estampado-${slug(PRENDAS[c.prenda].nombre)}-${slug(c.talla)}-${c.cara}.png`;
    document.body.append(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }

  SS.imagen = { crear, copiar, descargar };
})();
