'use strict';
/* Buscador tolerante a faltas de ortografía: "poelra" encuentra "polera". */
(() => {
  const { sinTildes } = SS.util;
  const { PRODUCTOS, TEMATICAS } = SS.datos;

  // Quita tildes y unifica letras que suenan igual (b/v, s/z/c, h muda, ll/y, g/j, qu/k).
  const fonetica = (s) => sinTildes(s)
    .replace(/ch/g, 'x').replace(/ll/g, 'y').replace(/qu/g, 'k').replace(/ck/g, 'k')
    .replace(/g(?=[ei])/g, 'x').replace(/j/g, 'x')
    .replace(/c(?=[eiy])/g, 's').replace(/[zs]/g, 's').replace(/c/g, 'k')
    .replace(/v/g, 'b').replace(/w/g, 'u').replace(/h/g, '')
    .replace(/(.)\1+/g, '$1');
  const IGNORAR = new Set(['de', 'la', 'el', 'los', 'las', 'un', 'una', 'para', 'con', 'y', 'en']);
  const tokenizar = (s) => fonetica(s).split(/[^a-z0-9]+/).filter((t) => t && !IGNORAR.has(t));

  // Distancia de edición que cuenta como un solo error las letras cambiadas de lugar.
  function distancia(a, b) {
    const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
    for (let j = 1; j <= b.length; j += 1) d[0][j] = j;
    for (let i = 1; i <= a.length; i += 1) {
      for (let j = 1; j <= b.length; j += 1) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  const tolerancia = (largo) => (largo <= 3 ? 0 : largo <= 6 ? 1 : 2);
  // También compara con el inicio de la palabra, para que funcione mientras se escribe.
  const parecido = (t, w) => Math.min(distancia(t, w), t.length < w.length ? distancia(t, w.slice(0, t.length)) : Infinity);

  // Cada producto se busca por su nombre, categoría, sinónimos y nombres de sus temáticas.
  const nombreTematica = new Map(TEMATICAS.map((t) => [t.slug, t.nombre]));
  PRODUCTOS.forEach((p) => {
    const tematicas = p.tematicas.map((s) => nombreTematica.get(s)).join(' ');
    p.palabras = tokenizar(`${p.nombre} ${p.categoria} ${p.claves} ${tematicas}`);
  });

  function buscar(texto) {
    const tokens = tokenizar(texto);
    if (!tokens.length) return [...PRODUCTOS];
    return PRODUCTOS
      .map((p) => {
        let puntos = 0;
        for (const t of tokens) {
          const mejor = Math.min(...p.palabras.map((w) => parecido(t, w)));
          if (mejor > tolerancia(t.length)) return null;
          puntos += mejor;
        }
        return { p, puntos };
      })
      .filter(Boolean)
      .sort((a, b) => a.puntos - b.puntos)
      .map((r) => r.p);
  }

  SS.busqueda = { buscar };
})();
