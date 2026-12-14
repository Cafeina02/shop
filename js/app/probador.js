'use strict';
/* Probador: eliges prenda, talla y lado, y mueves/estiras un cuadro libre para ubicar el estampado.
   Lo que se copia o cotiza incluye el tamaño y las coordenadas de ese cuadro (ver estampado.js). */
(() => {
  const { $, $$, el, cm, cap } = SS.util;
  const { avisar, volarAlCarrito } = SS.ui;
  const { PRENDAS } = SS.datos;
  const E = SS.estampado;
  const { pasoCm, maxIdea } = SS.config;

  const redondear = (v) => Math.round(v * 100) / 100;

  let rect = null;      // el cuadro, en cm
  let vista = null;     // { g, f } de la última vez que se dibujó
  let gesto = null;     // arrastre en curso

  /* ---------- Formulario ---------- */
  const leerForm = () => Object.fromEntries(new FormData($('#opciones')));
  function radios(contenedor, nombre, opciones, elegido) {
    contenedor.querySelectorAll('label').forEach((l) => l.remove());
    contenedor.append(...opciones.map(([valor, texto]) => {
      const etiqueta = el('label');
      const campo = el('input', '', { type: 'radio', name: nombre, value: valor });
      if (valor === elegido) campo.checked = true;
      etiqueta.append(campo, el('span', texto));
      return etiqueta;
    }));
  }
  const proporcion = () => $('#opciones [name="proporcion"]').checked;

  // El pedido actual, listo para el carrito (o para copiar).
  function pedido() {
    const f = leerForm();
    return {
      prenda: f.prenda, talla: f.talla, cara: f.cara, idea: (f.idea || '').trim().slice(0, maxIdea),
      x: redondear(rect.x), y: redondear(rect.y), w: redondear(rect.w), h: redondear(rect.h),
    };
  }

  /* ---------- Dibujo ---------- */
  const poner = (nodo, atributos) => Object.entries(atributos).forEach(([k, v]) => nodo.setAttribute(k, v));

  function datosDelCuadro() {
    const c = pedido();
    const filas = E.esCuadrado(c)
      ? [['Lado', `${cm(c.w)} cm`]]
      : [['Ancho', `${cm(c.w)} cm`], ['Largo', `${cm(c.h)} cm`]];
    filas.push(['Área', `${cm(c.w * c.h)} cm²`]);
    $('#datos-estampa').replaceChildren(...filas.flatMap(([k, valor]) => [el('dt', k), el('dd', valor)]));
  }

  function dibujar() {
    const { g, f } = vista;
    const { datos } = g;
    const x = g.x0 + rect.x * g.s;
    const y = g.y0 + rect.y * g.s;
    const w = rect.w * g.s;
    const h = rect.h * g.s;
    $('#prenda').setAttribute('href', `#${f.cara === 'espalda' && datos.espalda ? datos.espalda : datos.simbolo}`);
    poner($('#zona-estampa'), { x: g.x0, y: g.y0 + g.arriba * g.s, width: g.ancho * g.s, height: (g.alto - g.arriba) * g.s });
    poner($('#estampa'), { x, y, width: w, height: h });
    poner($('#centro-estampa'), { d: `M${x + w / 2 - 1.5} ${y + h / 2}h3M${x + w / 2} ${y + h / 2 - 1.5}v3` });
    const esquinas = { no: [x, y], ne: [x + w, y], se: [x + w, y + h], so: [x, y + h] };
    $$('.agarre').forEach((a) => a.setAttribute('transform', `translate(${esquinas[a.dataset.esq]})`));

    $('#resumen').textContent = `${E.describir(pedido())}.`;
    datosDelCuadro();
    // Los campos de ancho y alto se actualizan salvo el que se está escribiendo.
    [['ancho', rect.w], ['alto', rect.h]].forEach(([nombre, valor]) => {
      const campo = $(`#opciones [name="${nombre}"]`);
      if (document.activeElement !== campo) campo.value = redondear(valor);
    });
    $('#opciones [name="ancho"]').max = g.maxW;
    $('#opciones [name="alto"]').max = g.maxH;
  }

  function pintarTabla(g, talla) {
    const { datos } = g;
    const cabecera = el('tr');
    cabecera.append(el('th', Object.hasOwn(datos.tallas, 'Única') ? 'Modelo' : 'Talla', { scope: 'col' }),
      ...datos.columnas.map((c) => el('th', `${c} (cm)`, { scope: 'col' })));
    const filas = Object.entries(datos.tallas).map(([t, [a, l]]) => {
      const fila = el('tr', '', t === talla ? { 'aria-current': 'true' } : {});
      fila.append(el('th', t, { scope: 'row' }), el('td', String(a)), el('td', String(l)));
      return fila;
    });
    const thead = el('thead');
    thead.append(cabecera);
    const tbody = el('tbody');
    tbody.append(...filas);
    $('#medidas').replaceChildren(el('caption', `Medidas de ${datos.nombre.toLowerCase()}${datos.real ? '' : ' (de ejemplo)'}`), thead, tbody);
  }

  // Redibuja todo según lo elegido en el formulario. Si cambió la prenda, rehace tallas y cuadro.
  function pintar() {
    const previo = leerForm();
    const prenda = Object.hasOwn(PRENDAS, previo.prenda) ? previo.prenda : 'polera';
    const datos = PRENDAS[prenda];
    if ($('#opciones').dataset.prenda !== prenda) {
      const talla = Object.hasOwn(datos.tallas, previo.talla) ? previo.talla : (datos.tallas.M ? 'M' : Object.keys(datos.tallas)[0]);
      radios($('#g-talla'), 'talla', Object.keys(datos.tallas).map((t) => [t, t]), talla);
      $('#opciones').dataset.prenda = prenda;
      rect = E.inicial(prenda, talla);
    }
    const f = leerForm();
    const g = E.geometria(prenda, f.talla);
    rect = E.limitar(rect, g);
    vista = { g, f };
    dibujar();
    pintarTabla(g, f.talla);
    $('#largo-idea').textContent = `${(f.idea || '').length}/${maxIdea}`;
  }

  /* ---------- Arrastrar, estirar y teclado ---------- */
  function aCm(e, g) {
    const punto = $('#lienzo').createSVGPoint();
    punto.x = e.clientX;
    punto.y = e.clientY;
    const p = punto.matrixTransform($('#lienzo').getScreenCTM().inverse());
    return { x: (p.x - g.x0) / g.s, y: (p.y - g.y0) / g.s };
  }

  function mover(gesto0, p) {
    return E.limitar({
      ...gesto0.rect,
      x: E.aPaso(gesto0.rect.x + p.x - gesto0.inicio.x),
      y: E.aPaso(gesto0.rect.y + p.y - gesto0.inicio.y),
    }, gesto0.g);
  }

  // La esquina contraria a la que se arrastra queda fija.
  function estirar(gesto0, p) {
    const { g, rect: r0, modo } = gesto0;
    const derecha = modo === 'ne' || modo === 'se';
    const abajo = modo === 'se' || modo === 'so';
    const ox = derecha ? r0.x : r0.x + r0.w;
    const oy = abajo ? r0.y : r0.y + r0.h;
    const maxW = Math.min(g.maxW, derecha ? g.ancho - ox : ox);
    const maxH = Math.min(g.maxH, abajo ? g.alto - oy : oy - g.arriba);
    let w = derecha ? p.x - ox : ox - p.x;
    let h = abajo ? p.y - oy : oy - p.y;
    if (proporcion()) {
      const razon = r0.h / r0.w;
      w = E.entre(Math.max(w, h / razon), g.min, Math.min(maxW, maxH / razon));
      h = w * razon;
    } else {
      w = E.entre(w, g.min, maxW);
      h = E.entre(h, g.min, maxH);
    }
    w = E.aPaso(w) || g.min;
    h = E.aPaso(h) || g.min;
    return E.limitar({ x: derecha ? ox : ox - w, y: abajo ? oy : oy - h, w, h }, g);
  }

  function empezar(e, modo) {
    if (e.button > 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    if (modo === 'mover') $('#estampa').focus({ preventScroll: true });
    gesto = { modo, id: e.pointerId, g: vista.g, rect: { ...rect }, inicio: aCm(e, vista.g) };
    $('#lienzo').classList.add('arrastrando');
  }
  function terminar(e) {
    if (!gesto || e.pointerId !== gesto.id) return;
    gesto = null;
    $('#lienzo').classList.remove('arrastrando');
  }

  function teclado(e) {
    const paso = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!paso) return;
    e.preventDefault();
    const [dx, dy] = paso.map((n) => n * pasoCm);
    if (e.shiftKey) {
      let { w, h } = rect;
      w += dx; h += dy;
      if (proporcion()) { if (dx) h = w * (rect.h / rect.w); else w = h * (rect.w / rect.h); }
      rect = E.limitar({ ...rect, w, h }, vista.g);
    } else {
      rect = E.limitar({ ...rect, x: rect.x + dx, y: rect.y + dy }, vista.g);
    }
    dibujar();
  }

  // Escribir el ancho o el alto cambia el tamaño del cuadro (se mantiene su esquina superior izquierda).
  function escribirMedida(nombre, texto) {
    const valor = parseFloat(texto);
    if (!Number.isFinite(valor) || valor <= 0) return;
    const nuevo = Math.round(valor * 10) / 10;
    let { w, h } = rect;
    if (nombre === 'ancho') { w = nuevo; if (proporcion()) h = w * (rect.h / rect.w); }
    else { h = nuevo; if (proporcion()) w = h * (rect.w / rect.h); }
    rect = E.limitar({ ...rect, w, h }, vista.g);
    dibujar();
  }

  /* ---------- Copiar y agregar ---------- */
  function textoConsulta() {
    const c = pedido();
    return [`Hola ${SS.config.nombre}, quiero consultar por: ${E.describir(c)}.`,
      ...(c.idea ? [`Idea: ${c.idea}`] : []), ...E.lineasDetalle(c)].join('\n');
  }

  function iniciar() {
    $('#opciones').addEventListener('input', (e) => {
      if (e.target.name === 'ancho' || e.target.name === 'alto') escribirMedida(e.target.name, e.target.value);
      else pintar();
    });
    $('#opciones').addEventListener('change', (e) => {
      if (e.target.name === 'ancho' || e.target.name === 'alto') dibujar();
    });
    $('#opciones').addEventListener('submit', (e) => e.preventDefault());

    $('#estampa').addEventListener('pointerdown', (e) => empezar(e, 'mover'));
    $('#estampa').addEventListener('keydown', teclado);
    $$('.agarre').forEach((a) => a.addEventListener('pointerdown', (e) => empezar(e, a.dataset.esq)));
    $('#lienzo').addEventListener('pointermove', (e) => {
      if (!gesto || e.pointerId !== gesto.id) return;
      const p = aCm(e, gesto.g);
      rect = gesto.modo === 'mover' ? mover(gesto, p) : estirar(gesto, p);
      dibujar();
    });
    $('#lienzo').addEventListener('pointerup', terminar);
    $('#lienzo').addEventListener('pointercancel', terminar);

    $('#reiniciar').addEventListener('click', () => {
      rect = E.inicial(vista.f.prenda, vista.f.talla);
      dibujar();
    });
    $('#copiar').addEventListener('click', async () => {
      try {
        const que = await SS.imagen.copiar(pedido(), textoConsulta());
        avisar(que === 'imagen' ? 'Copiado: medidas e imagen. Pégalos en tu mensaje.' : 'Se copió el texto. Para la imagen usa "Descargar imagen".');
      } catch { avisar('No se pudo copiar. Prueba con "Descargar imagen".'); }
    });
    $('#descargar').addEventListener('click', () => SS.imagen.descargar(pedido()).catch(() => avisar('No se pudo crear la imagen.')));
    $('#agregar-per').addEventListener('click', () => {
      const c = pedido();
      if (!E.valido({ ...c, n: 1 })) return;
      if (!SS.carrito.agregarPersonalizado(c)) { avisar('Ya tienes 10 personalizados. Cotiza esos primero.'); return; }
      const origen = $('#lienzo');
      volarAlCarrito(origen, origen.getBoundingClientRect());
      avisar('Agregado a personalizados');
    });
    pintar();
  }

  SS.probador = { iniciar };
})();
