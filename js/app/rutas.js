'use strict';
/* Rutas de la SPA (todo va después del "#", así funciona incluso abriendo el archivo sin servidor):
   #/                           portada
   #/tienda                     todos los productos
   #/tienda/ropa                una categoría (ropa, accesorios, stickers, favoritos)
   #/tematica/anime             una temática
   #/buscar/polera              resultados de búsqueda
   #/producto/polera-paradero   ficha de un producto
   #/probador                   pedido personalizado
   #/soporte, #/envios, #/devoluciones, #/estampados, #/privacidad, #/terminos */
(() => {
  const { $, $$, el } = SS.util;
  const { sinMovimiento } = SS.ui;
  const { PAGINAS, ENLACE_PAGINA, NO_ENCONTRADA, CATEGORIAS, TEMATICA, porSlug } = SS.datos;
  const T = SS.config.nombre;

  const seguro = (t) => { try { return decodeURIComponent(t); } catch { return ''; } };
  function rutaActual() {
    const [seccion = '', extra = '', resto] = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(seguro);
    return { seccion, extra, resto };
  }
  function ir(destino, reemplazar = false) {
    if (location.hash === destino) return;
    if (reemplazar) {
      try {
        history.replaceState(null, '', destino);
        enrutar();
        return;
      } catch { /* algunos navegadores no lo permiten con file:// */ }
    }
    location.hash = destino;
  }

  const VISTAS = ['portada', 'inicio', 'probador', 'pagina'];
  let vistaActual = null;
  let ultimoHash = null;
  let volverA = '#/tienda'; // a dónde vuelve al cerrar una ficha

  function pintarPagina(clave, pagina) {
    const [titulo, ...parrafos] = pagina;
    const enlaces = [];
    if (ENLACE_PAGINA[clave]) enlaces.push(el('a', ENLACE_PAGINA[clave][0], { href: ENLACE_PAGINA[clave][1] }));
    enlaces.push(el('a', 'Volver al inicio', { href: '#/' }));
    $('#vista-pagina').replaceChildren(el('h1', titulo), ...parrafos.map((t) => el('p', t)),
      ...enlaces.flatMap((a, i) => (i ? [' · ', a] : [a])));
  }

  // Decide qué se muestra según la URL y lo pinta.
  function enrutar() {
    // Enlaces internos como "saltar al contenido" no son rutas de la tienda.
    if (location.hash && !location.hash.startsWith('#/')) return;
    const anterior = ultimoHash;
    ultimoHash = location.hash;
    const { seccion, extra, resto } = rutaActual();
    const producto = seccion === 'producto' && !resto ? porSlug.get(extra) : null;

    $$('dialog[open]').forEach((d) => { if (!(producto && d.id === 'detalle')) d.close(); });

    let vista = 'pagina';
    let titulo = T;
    let lista = null;
    let pagina = null;
    let conservar = false;
    if (seccion === '') {
      vista = 'portada';
    } else if (seccion === 'tienda' && !resto && (!extra || extra === 'favoritos' || Object.hasOwn(CATEGORIAS, extra))) {
      vista = 'inicio';
      lista = { categoria: extra || 'todo', tematica: '', q: '' };
    } else if (seccion === 'tematica' && !resto && Object.hasOwn(TEMATICA, extra)) {
      vista = 'inicio';
      lista = { categoria: 'todo', tematica: extra, q: '' };
    } else if (seccion === 'buscar' && !resto) {
      vista = 'inicio';
      lista = { categoria: 'todo', tematica: '', q: extra.trim().slice(0, SS.config.maxBusqueda) };
    } else if (producto) {
      // La ficha se abre sobre la página en que estabas; si entras directo, sobre la tienda.
      conservar = ['portada', 'inicio', 'probador'].includes(vistaActual);
      vista = conservar ? vistaActual : 'inicio';
      if (!conservar) lista = { categoria: 'todo', tematica: '', q: '' };
      titulo = `${producto.nombre} · ${T}`;
    } else if (seccion === 'probador' && !extra) {
      vista = 'probador';
      titulo = `Probador · ${T}`;
    } else if (Object.hasOwn(PAGINAS, seccion) && !extra) {
      pagina = PAGINAS[seccion];
      titulo = `${pagina[0]} · ${T}`;
    } else {
      pagina = NO_ENCONTRADA;
      titulo = `Página no encontrada · ${T}`;
    }

    const cambioVista = vista !== vistaActual;
    VISTAS.forEach((v) => { $(`#vista-${v}`).hidden = v !== vista; });
    vistaActual = vista;
    if (seccion !== 'buscar' && document.activeElement !== $('#q')) $('#q').value = '';
    else if (lista && document.activeElement !== $('#q')) $('#q').value = lista.q;
    if (lista) {
      SS.tienda.aplicarLista(lista, cambioVista);
      if (!producto) titulo = lista.q ? `Buscar «${lista.q}» · ${T}` : `${SS.tienda.tituloLista()} · ${T}`;
    }
    if (pagina) pintarPagina(seccion, pagina);
    document.title = titulo;

    if (producto) {
      if (!/^#\/producto\//.test(anterior || '')) volverA = conservar ? (anterior || '#/') : '#/tienda';
      SS.tienda.verProducto(producto);
    } else if (cambioVista) {
      scrollTo(0, 0);
      if (document.activeElement !== $('#q')) $('#contenido').focus({ preventScroll: true });
    }
    // La primera vez que se entra al probador se muestra la guía.
    if (vista === 'probador' && cambioVista) SS.guia.alEntrar();
  }

  function iniciar() {
    addEventListener('hashchange', enrutar);
    // Al cerrar la ficha (X, Escape, tocar fuera o agregar al carrito) se vuelve a la lista de la que venía.
    $('#detalle').addEventListener('close', () => {
      if (rutaActual().seccion === 'producto') ir(volverA, true);
    });
    enrutar();
  }

  SS.rutas = { iniciar, ir, rutaActual };
})();
