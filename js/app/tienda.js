'use strict';
/* Tienda: tarjetas de producto, vista previa de 4 caras, filtros, temáticas, favoritos y ficha. */
(() => {
  const { $, $$, el, pesos, slug, guardado, alClick } = SS.util;
  const { dibujo, revelar, deslizable, avisar, sinMovimiento } = SS.ui;
  const { PRODUCTOS, SECCIONES, TEMATICAS, porId, CATEGORIAS, TEMATICA } = SS.datos;

  /* ---------- Vista de las 4 caras (dibujos de prueba hasta tener fotos) ---------- */
  const CARAS = [['', 'Frente'], ['-espalda', 'Espalda'], ['-izq', 'Lado izquierdo'], ['-der', 'Lado derecho']];
  const carasDe = (p) => (p.categoria === 'Stickers' ? CARAS.slice(0, 2) : CARAS);
  function mostrarCara(caja, p, indice) {
    const [sufijo, nombre] = carasDe(p)[indice];
    caja.querySelector('.arte use').setAttribute('href', `#${p.arte}${sufijo}`);
    caja.querySelector('.cara').textContent = nombre;
    caja.querySelectorAll('.marcas i').forEach((m, i) => m.classList.toggle('activa', i === indice));
  }
  function vistaPrevia(foto, p) {
    const marcas = el('span', '', { class: 'marcas', 'aria-hidden': 'true' });
    marcas.append(...carasDe(p).map((_, i) => el('i', '', i === 0 ? { class: 'activa' } : {})));
    foto.append(el('span', 'Frente', { class: 'cara', 'aria-hidden': 'true' }), marcas);
    let reloj;
    let indice = 0;
    const parar = () => {
      clearInterval(reloj);
      indice = 0;
      mostrarCara(foto, p, 0);
    };
    const girar = () => {
      if (sinMovimiento) return;
      clearInterval(reloj);
      const paso = () => {
        if (!foto.isConnected) { clearInterval(reloj); return; }
        indice = (indice + 1) % carasDe(p).length;
        mostrarCara(foto, p, indice);
      };
      paso();
      reloj = setInterval(paso, 900);
    };
    // En celular, deslizar sobre la foto cambia de cara.
    const mover = (d) => {
      const total = carasDe(p).length;
      indice = (indice + d + total) % total;
      mostrarCara(foto, p, indice);
    };
    deslizable(foto, () => mover(1), () => mover(-1));
    foto.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') girar(); });
    foto.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') parar(); });
    foto.addEventListener('focus', () => { if (foto.matches(':focus-visible')) girar(); });
    foto.addEventListener('blur', parar);
  }

  /* ---------- Favoritos (por ahora en este navegador; con el back serán por cuenta) ---------- */
  const favoritos = new Set();
  try {
    JSON.parse(guardado.leer('favoritos') || '[]').forEach((id) => { if (porId(id)) favoritos.add(id); });
  } catch { /* dato corrupto: se ignora */ }

  /* ---------- Tarjetas ---------- */
  function selectorTalla(p) {
    const etiqueta = el('label', 'Talla ');
    const lista = el('select');
    lista.append(...p.tallas.map((t) => el('option', t)));
    etiqueta.append(lista);
    return etiqueta;
  }
  function acciones(p) {
    const caja = el('div', '', { class: 'acciones' });
    if (p.tallas) caja.append(selectorTalla(p));
    caja.append(el('button', 'Comprar', { type: 'button', class: 'principal', 'data-comprar': p.id }),
      el('button', 'Agregar al carrito', { type: 'button', 'data-agregar': p.id }));
    return caja;
  }
  function tarjeta(p) {
    const li = el('li', '', { class: 'producto' });
    const foto = el('button', '', { type: 'button', class: 'foto', 'data-ver': p.id, 'aria-label': `Ver ${p.nombre}` });
    foto.append(dibujo(p.arte, 'arte'));
    vistaPrevia(foto, p);
    const favorito = el('button', '', {
      type: 'button', class: 'favorito', 'data-favorito': p.id,
      'aria-label': `Guardar ${p.nombre} en favoritos`, 'aria-pressed': favoritos.has(p.id),
    });
    favorito.append(dibujo('i-corazon', 'ico'));
    li.append(foto, favorito, el('h3', p.nombre), el('p', pesos(p.precio), { class: 'precio' }), acciones(p));
    revelar(li);
    return li;
  }

  /* ---------- Lista: categoría, temática, búsqueda y orden ---------- */
  const estado = { categoria: 'todo', tematica: '', q: '' };
  let claveLista = null;

  function titularLista() {
    if (estado.q) return `Resultados para «${estado.q}»`;
    if (estado.tematica) return TEMATICA[estado.tematica].nombre;
    if (estado.categoria === 'favoritos') return 'Tus favoritos';
    if (estado.categoria !== 'todo') return CATEGORIAS[estado.categoria];
    return 'Lo que está saliendo';
  }
  function pintarProductos() {
    let lista = SS.busqueda.buscar(estado.q);
    if (estado.tematica) lista = lista.filter((p) => p.tematicas.includes(estado.tematica));
    else if (estado.categoria === 'favoritos') lista = lista.filter((p) => favoritos.has(p.id));
    else if (estado.categoria !== 'todo') lista = lista.filter((p) => p.categoria === CATEGORIAS[estado.categoria]);
    const orden = $('#orden').value;
    if (orden) lista.sort((a, b) => (orden === 'asc' ? a.precio - b.precio : b.precio - a.precio));
    $('#productos').replaceChildren(...lista.map(tarjeta));
    const vacio = $('#sin-resultados');
    vacio.hidden = lista.length > 0;
    if (estado.q) vacio.textContent = `No encontramos «${estado.q}». Prueba con otra palabra o mira toda la tienda.`;
    else if (estado.tematica) vacio.textContent = 'Pronto habrá estampados de esta temática.';
    else if (estado.categoria === 'favoritos') vacio.textContent = 'Aún no tienes favoritos. Toca el corazón de un producto para guardarlo.';
    else vacio.textContent = 'No hay productos en esta categoría.';
  }

  // Lo llama el enrutador cada vez que la URL pide una lista.
  function aplicarLista({ categoria, tematica, q }, cambioVista) {
    const clave = `${categoria}|${tematica}|${q}`;
    const cambio = clave !== claveLista;
    Object.assign(estado, { categoria, tematica, q });
    $$('#categorias button').forEach((b) => b.setAttribute('aria-pressed', !q && !tematica && b.dataset.categoria === categoria));
    $$('.tematicas a').forEach((a) => (a.dataset.tematica === tematica ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    $('#tematicas').open = Boolean(tematica);
    $('#t-destacados').textContent = titularLista();
    if (cambio || !$('#productos').children.length) {
      claveLista = clave;
      pintarProductos();
    }
    // Si la lista quedó arriba de la pantalla (por ejemplo, desde "Secciones más vistas"), se lleva a la vista.
    if (cambio && !cambioVista && document.activeElement !== $('#q')) {
      if ($('#t-destacados').getBoundingClientRect().top < 0) {
        $('#t-destacados').scrollIntoView({ behavior: sinMovimiento ? 'auto' : 'smooth' });
      }
    }
  }
  const tituloLista = () => (estado.tematica ? TEMATICA[estado.tematica].nombre : estado.categoria === 'favoritos' ? 'Favoritos' : (CATEGORIAS[estado.categoria] || 'Tienda'));

  /* ---------- Temáticas: desplegable en la tienda y en el menú ---------- */
  function enlacesTematicas() {
    return TEMATICAS.map((t) => {
      const cuantos = PRODUCTOS.filter((p) => p.tematicas.includes(t.slug)).length;
      const li = el('li');
      const enlace = el('a', t.nombre, { href: `#/tematica/${t.slug}`, 'data-tematica': t.slug });
      enlace.append(el('small', cuantos === 1 ? '1 producto' : `${cuantos} productos`));
      li.append(enlace);
      return li;
    });
  }

  /* ---------- Ficha del producto ---------- */
  function verProducto(p) {
    let cara = 0;
    const foto = el('div', '', { class: 'foto' });
    foto.append(dibujo(p.arte, 'arte'), el('span', 'Frente', { class: 'cara' }));
    const miniaturas = el('div', '', { class: 'miniaturas', role: 'group', 'aria-label': 'Vistas del producto' });
    const irCara = (i) => {
      const total = carasDe(p).length;
      cara = (i + total) % total;
      mostrarCara(foto, p, cara);
      miniaturas.querySelectorAll('button').forEach((m, k) => m.setAttribute('aria-pressed', k === cara));
    };
    miniaturas.append(...carasDe(p).map(([sufijo, nombre], i) => {
      const b = el('button', '', { type: 'button', 'aria-label': nombre, 'aria-pressed': i === 0 });
      b.append(dibujo(`${p.arte}${sufijo}`, 'arte'));
      b.addEventListener('click', () => irCara(i));
      return b;
    }));
    deslizable(foto, () => irCara(cara + 1), () => irCara(cara - 1));
    const nota = el('p', 'El estampado puede variar respecto de la imagen. ');
    nota.append(el('a', 'Ver medidas y cuidados', { href: '#/estampados' }));
    const propio = el('p', '¿Lo quieres con tu propio diseño? ');
    propio.append(el('a', 'Ir al probador', { href: '#/probador' }));
    const ficha = el('div', '', { class: 'producto' });
    ficha.append(foto, miniaturas, el('h2', p.nombre, { id: 't-detalle' }), el('p', pesos(p.precio), { class: 'precio' }), el('p', p.frase));
    if (p.tematicas.length) {
      const temas = el('p', 'Temática: ');
      temas.append(...p.tematicas.flatMap((s, i) => (i ? [', ', el('a', TEMATICA[s].nombre, { href: `#/tematica/${s}` })] : [el('a', TEMATICA[s].nombre, { href: `#/tematica/${s}` })])));
      ficha.append(temas);
    }
    ficha.append(nota, propio, acciones(p));
    $('#ficha').replaceChildren(ficha);
    if (!$('#detalle').open) $('#detalle').showModal();
  }

  /* ---------- Arranque ---------- */
  function iniciar() {
    $('#categorias').replaceChildren(...[['todo', 'Todo'], ...SECCIONES.map((s) => [slug(s), s]), ['favoritos', 'Favoritos']]
      .map(([clave, texto]) => el('button', texto, { type: 'button', 'data-categoria': clave, 'aria-pressed': clave === 'todo' })));
    $('#orden').addEventListener('change', pintarProductos);

    $('#buscador').addEventListener('submit', (e) => { e.preventDefault(); $('#q').blur(); });
    $('#q').addEventListener('input', () => {
      const texto = $('#q').value.trim().slice(0, SS.config.maxBusqueda);
      SS.rutas.ir(texto ? `#/buscar/${encodeURIComponent(texto)}` : '#/tienda', SS.rutas.rutaActual().seccion === 'buscar');
    });

    $('#secciones').replaceChildren(...SECCIONES.map((s) => {
      const li = el('li');
      const cuantos = PRODUCTOS.filter((p) => p.categoria === s).length;
      const boton = el('button', '', { type: 'button', class: 'letrero', 'data-categoria': slug(s) });
      boton.append(el('strong', s), el('span', cuantos === 1 ? '1 producto' : `${cuantos} productos`));
      li.append(boton);
      revelar(li);
      return li;
    }));

    $('#lista-tematicas').replaceChildren(...enlacesTematicas());
    $('#menu-tematicas').replaceChildren(...enlacesTematicas());

    alClick('ver', (id) => SS.rutas.ir(`#/producto/${porId(id).slug}`));
    alClick('categoria', (c) => SS.rutas.ir(c === 'todo' ? '#/tienda' : `#/tienda/${c}`));
    alClick('favorito', (id, boton) => {
      const guardar = !favoritos.has(id);
      if (guardar) favoritos.add(id); else favoritos.delete(id);
      guardado.poner('favoritos', JSON.stringify([...favoritos]));
      boton.setAttribute('aria-pressed', guardar);
      if (estado.categoria === 'favoritos') pintarProductos();
      avisar(guardar ? 'Guardado en favoritos' : 'Quitado de favoritos');
    });
  }

  SS.tienda = { iniciar, estado, aplicarLista, tituloLista, verProducto };
})();
