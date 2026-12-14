# Street Supply · front

Tienda SPA en HTML, CSS y JavaScript puros (sin librerías). Se abre con doble clic en `index.html`
o con cualquier servidor estático (`python3 -m http.server`).

## Estructura

```
index.html            Esqueleto de la página, dibujos (sprite SVG) y diálogos
css/                  Estilos, uno por tema. El orden de los <link> importa (movil.css va al final)
  base.css            Colores (claro/oscuro), fuente, botones, selects
  layout.css          Barra, cinta, pie, diálogos, avisos, botón de contacto
  portada.css         Carrusel y accesos grandes
  tienda.css          Tarjetas, filtros, temáticas, ficha
  carrito.css         Carrito
  probador.css        Lienzo del probador
  movil.css           Celular y táctil
js/
  config.js           Ajustes (WhatsApp, límites). Crea el objeto compartido SS
  datos/              Lo que se edita para cambiar contenido (sin tocar lógica)
    productos.js      Productos, temáticas, ofertas de la portada, secciones
    prendas.js        Prendas del probador y sus tallas/medidas
    textos.js         Páginas de información (envíos, devoluciones, etc.)
  nucleo/             Herramientas generales
    util.js           Selectores, el() para crear HTML seguro, almacenamiento, clicks
    ui.js             Avisos, dibujos, animaciones, gestos
  app/                Una pieza de la tienda por archivo
    busqueda.js       Buscador tolerante a faltas
    estampado.js      Cálculos del cuadro del probador (sin dibujar)
    imagen.js         Imagen PNG del cuadro sobre la prenda (copiar / descargar)
    tienda.js         Tarjetas, filtros, temáticas, favoritos, ficha
    portada.js        Carrusel
    carrito.js        Carrito: tienda y personalizados
    probador.js       Lienzo: arrastrar, estirar, teclado
    dialogos.js       Menú, login, cookies, contacto
    rutas.js          URL -> vista (#/tienda, #/tematica/anime, ...)
  main.js             Enciende todo en orden
tools/revisar.py      Revisor de seguridad y orden
```

Los archivos JS son scripts normales (no módulos) para que funcionen abriendo el archivo directo.
Comparten un solo objeto, `SS`. Cuando haya servidor se pueden pasar a módulos `import`.

## Tareas comunes

- **Agregar un producto:** copia una línea en `js/datos/productos.js`.
- **Agregar una temática:** una línea en `TEMATICAS` y su slug en `tematicas` de los productos.
- **Cambiar medidas o agregar una prenda:** `js/datos/prendas.js` (y su dibujo `b-...` en el index).
- **Limitar el tamaño del estampado:** `maximo: [ancho, alto]` en la prenda.
- **WhatsApp:** `whatsapp` en `js/config.js` (569 + 8 dígitos).
- **Textos de páginas:** `js/datos/textos.js`.
- **Una función nueva:** archivo en `js/app/`, agrégalo en el index (antes de `main.js`) y enciéndelo en `main.js`.

## Reglas de seguridad (el revisor las comprueba)

1. Todo lo que está aquí lo ve cualquiera. **Nunca** claves, tokens, contraseñas ni datos de pago.
2. Los textos se insertan con `el()` o `textContent`. **Nunca** `innerHTML`.
3. Sin JavaScript ni `style=` en línea en el HTML; sin recursos de otros sitios (la política CSP los bloquea).
4. Las cookies de sesión las crea el servidor (`HttpOnly`, `Secure`, `SameSite`); el front no las toca.
5. Los precios mostrados son de ejemplo: el servidor recalcula y confirma precios y pagos.
6. El navegador solo guarda preferencias y carrito (en `guardado`, dentro de `util.js`).
7. Los errores que se muestran son genéricos.

Antes de subir cualquier cambio: `python3 tools/revisar.py`.
