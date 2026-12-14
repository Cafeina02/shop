'use strict';
/* Carrito. Dos grupos que nunca se mezclan:
   - estampados de la tienda (se compran, precio fijo)
   - personalizados del probador (se cotizan por chat) */
(() => {
  const { $, el, pesos, cm, guardado, alClick, whatsapp } = SS.util;
  const { dibujo, avisar, copiar, volarAlCarrito } = SS.ui;
  const { porId, PRENDAS } = SS.datos;
  const { maxCantidad, maxPersonalizados } = SS.config;
  const { describir, lineasDetalle, valido, limpio } = SS.estampado;

  /* ---------- Estampados de la tienda ---------- */
  // Clave de una línea: "p1|M" (producto y talla). Se revisa siempre que exista y la talla sea válida.
  const partes = (clave) => {
    const [id, talla = ''] = clave.split('|');
    const p = porId(id);
    const valida = p && (p.tallas ? p.tallas.includes(talla) : talla === '');
    return valida ? { p, nombre: talla ? `${p.nombre} (${talla})` : p.nombre } : null;
  };
  const claveDe = (id, boton) => {
    const talla = boton.closest('.producto')?.querySelector('select')?.value || porId(id).tallas?.[0];
    return talla ? `${id}|${talla}` : id;
  };

  const tienda = new Map();
  try {
    JSON.parse(guardado.leer('carrito') || '[]').forEach(([clave, n]) => {
      if (partes(clave) && Number.isInteger(n) && n > 0) tienda.set(clave, Math.min(n, maxCantidad));
    });
  } catch { /* dato corrupto: se ignora */ }

  /* ---------- Personalizados ---------- */
  const personalizados = [];
  try {
    const guardados = JSON.parse(guardado.leer('personalizados') || '[]');
    if (Array.isArray(guardados)) guardados.slice(0, maxPersonalizados).filter(valido).forEach((c) => personalizados.push(limpio(c)));
  } catch { /* dato corrupto: se ignora */ }

  const textoCotizacion = () => {
    const bloques = personalizados.map((c, i) => [
      `${i + 1}) ${c.n} × ${describir(c)}`,
      ...(c.idea ? [`   Idea: ${c.idea}`] : []),
      ...lineasDetalle(c).map((l) => `   ${l}`),
    ].join('\n'));
    return `Hola ${SS.config.nombre}, quiero cotizar estos pedidos personalizados:\n\n${bloques.join('\n\n')}`;
  };

  // Suma una unidad si ya existe el mismo pedido; devuelve false si el carrito de personalizados está lleno.
  function agregarPersonalizado(nuevo) {
    const llaves = ['prenda', 'talla', 'cara', 'x', 'y', 'w', 'h', 'idea'];
    const igual = personalizados.find((c) => llaves.every((k) => c[k] === nuevo[k]));
    if (igual) igual.n = Math.min(maxCantidad, igual.n + 1);
    else if (personalizados.length >= maxPersonalizados) return false;
    else personalizados.push(limpio({ ...nuevo, n: 1 }));
    pintar();
    return true;
  }

  /* ---------- Dibujo del carrito ---------- */
  function controles(menos, mas, quitar, n, nombre) {
    const caja = el('div', '', { class: 'cantidad' });
    caja.append(
      el('button', '−', { type: 'button', ...menos, 'aria-label': `Una menos: ${nombre}` }),
      el('span', String(n)),
      el('button', '+', { type: 'button', ...mas, 'aria-label': `Una más: ${nombre}` }),
      el('button', 'Quitar', { type: 'button', class: 'enlace', ...quitar }),
    );
    return caja;
  }
  function filaTienda([clave, n]) {
    const { p, nombre } = partes(clave);
    const li = el('li');
    li.append(dibujo(p.arte, 'arte'), el('span', nombre), el('strong', pesos(p.precio * n)),
      controles({ 'data-menos': clave }, { 'data-mas': clave }, { 'data-quitar': clave }, n, nombre));
    return li;
  }
  function filaPersonalizada(c, i) {
    const li = el('li');
    const nombre = describir(c);
    li.append(dibujo(PRENDAS[c.prenda].simbolo, 'arte'), el('span', nombre), el('strong', 'A cotizar'),
      el('small', `Área ${cm(c.w * c.h)} cm²`));
    if (c.idea) li.append(el('small', `Idea: ${c.idea}`));
    const caja = controles({ 'data-per-menos': i }, { 'data-per-mas': i }, { 'data-per-quitar': i }, c.n, nombre);
    caja.append(el('button', 'Copiar imagen', { type: 'button', class: 'enlace', 'data-per-imagen': i }));
    li.append(caja);
    return li;
  }
  function pintar() {
    let total = 0;
    let unidades = 0;
    tienda.forEach((n, clave) => { total += partes(clave).p.precio * n; unidades += n; });
    personalizados.forEach((c) => { unidades += c.n; });
    $('#items').replaceChildren(...[...tienda].map(filaTienda));
    $('#items-per').replaceChildren(...personalizados.map(filaPersonalizada));
    $('#grupo-tienda').hidden = tienda.size === 0;
    $('#grupo-per').hidden = personalizados.length === 0;
    $('#carrito-vacio').hidden = unidades > 0;
    $('#total').textContent = `Total: ${pesos(total)}`;
    $('#contador').textContent = unidades;
    guardado.poner('carrito', JSON.stringify([...tienda]));
    guardado.poner('personalizados', JSON.stringify(personalizados));
  }

  function cambiarTienda(clave, delta) {
    const n = Math.min(maxCantidad, (tienda.get(clave) || 0) + delta);
    if (n > 0) tienda.set(clave, n); else tienda.delete(clave);
    pintar();
    // Mantiene el foco del teclado tras redibujar.
    $(`[data-${delta > 0 ? 'mas' : 'menos'}="${CSS.escape(clave)}"]`)?.focus();
  }
  function cambiarPersonalizado(i, delta) {
    const c = personalizados[i];
    if (!c) return;
    c.n = Math.min(maxCantidad, c.n + delta);
    if (c.n <= 0) personalizados.splice(i, 1);
    pintar();
    $(`[data-per-${delta > 0 ? 'mas' : 'menos'}="${i}"]`)?.focus();
  }

  function iniciar() {
    alClick('comprar', (id, boton) => {
      const { p, nombre } = partes(claveDe(id, boton));
      SS.dialogos.abrirLogin(`${nombre}, ${pesos(p.precio)}`);
    });
    alClick('agregar', (id, boton) => {
      const clave = claveDe(id, boton);
      tienda.set(clave, Math.min(maxCantidad, (tienda.get(clave) || 0) + 1));
      pintar();
      // Se mide antes de cerrar la ficha, para que el vuelo se vea.
      const origen = boton.closest('.producto').querySelector('.arte');
      const rect = origen.getBoundingClientRect();
      if ($('#detalle').open) $('#detalle').close();
      volarAlCarrito(origen, rect);
      avisar(`Agregado: ${partes(clave).nombre}`);
    });
    alClick('mas', (clave) => cambiarTienda(clave, 1));
    alClick('menos', (clave) => cambiarTienda(clave, -1));
    alClick('quitar', (clave) => { tienda.delete(clave); pintar(); });
    alClick('perMas', (i) => cambiarPersonalizado(Number(i), 1));
    alClick('perMenos', (i) => cambiarPersonalizado(Number(i), -1));
    alClick('perImagen', async (i) => {
      const c = personalizados[Number(i)];
      if (!c) return;
      try {
        const que = await SS.imagen.copiar(c, [describir(c), ...lineasDetalle(c)].join('\n'));
        avisar(que === 'imagen' ? 'Imagen copiada. Pégala en tu chat con la tienda.' : 'Se copió el texto. La imagen no se pudo copiar aquí.');
      } catch { avisar('No se pudo copiar la imagen.'); }
    });
    alClick('perQuitar', (i) => { personalizados.splice(Number(i), 1); pintar(); });

    $('#pagar').addEventListener('click', () => SS.dialogos.abrirLogin($('#total').textContent));
    $('#cotizar').addEventListener('click', () => {
      if (!personalizados.length) return;
      const texto = textoCotizacion();
      if (whatsapp.valido) window.open(whatsapp.url(texto), '_blank', 'noopener,noreferrer');
      else copiar(texto, 'Copiado. Pégalo en tu chat con la tienda.');
    });
    pintar();
  }

  SS.carrito = { iniciar, pintar, agregarPersonalizado };
})();
