'use strict';
/* Catálogo de ejemplo. Más adelante vendrá de la API y el precio real lo calculará el servidor:
   estos precios son solo para mostrar. Para agregar un producto, copia una línea y cambia los datos. */
(() => {
  const { slug } = SS.util;

  const TALLAS = ['S', 'M', 'L', 'XL'];

  // Temáticas: cada una es una sección dentro de la tienda (#/tematica/<slug>).
  // Para crear otra, agrega una línea aquí y asígnala en "tematicas" de los productos.
  const TEMATICAS = [
    ['Películas', 'Cine, estrenos y clásicos.'],
    ['Series', 'Para maratonear.'],
    ['Deportes', 'Cancha, estadio y barrio.'],
    ['Anime', 'Del manga a la polera.'],
    ['Videojuegos', 'Una partida más.'],
    ['Música', 'Bandas, discos y tocatas.'],
  ].map(([nombre, frase]) => ({ slug: slug(nombre), nombre, frase }));

  // categoria: Ropa | Accesorios | Stickers.  tematicas: slugs de TEMATICAS (puede ir vacío o tener varias).
  // tallas: si el producto lleva talla.  claves: sinónimos para el buscador.
  const PRODUCTOS = [
    { id: 'p1', nombre: 'Polera Paradero', frase: 'Para esperar la micro con algo de dignidad.', precio: 12990, arte: 'a-polera', categoria: 'Ropa', tematicas: [], tallas: TALLAS, claves: 'camiseta remera polo playera' },
    { id: 'p2', nombre: 'Polerón Helada', frase: 'Para cuando dijiste que no hacía tanto frío.', precio: 24990, arte: 'a-poleron', categoria: 'Ropa', tematicas: [], tallas: TALLAS, claves: 'sudadera buzo hoodie canguro capucha' },
    { id: 'p3', nombre: 'Tazón Lunes', frase: 'No arregla el lunes. Aguanta el café.', precio: 6990, arte: 'a-tazon', categoria: 'Accesorios', tematicas: [], claves: 'taza mug jarro vaso cafe' },
    { id: 'p4', nombre: 'Bolsa Feria', frase: 'Cabe la verdura y la mitad de tu vida.', precio: 7990, arte: 'a-bolsa', categoria: 'Accesorios', tematicas: [], claves: 'bolso tote bag tela' },
    { id: 'p5', nombre: 'Jockey Solazo', frase: 'Tapa el sol y el pelo de ayer.', precio: 9990, arte: 'a-jockey', categoria: 'Accesorios', tematicas: [], claves: 'gorra gorro cap sombrero' },
    { id: 'p6', nombre: 'Pack Poste', frase: 'Pégalos en tus cosas. En las ajenas, no.', precio: 2990, arte: 'a-stickers', categoria: 'Stickers', tematicas: [], claves: 'sticker pegatina calcomania adhesivo' },
    // De aquí en adelante: ejemplos para mostrar las temáticas.
    { id: 'p7', nombre: 'Polera Cartelera', frase: 'Para quedarse hasta los créditos.', precio: 13990, arte: 'a-polera', categoria: 'Ropa', tematicas: ['peliculas'], tallas: TALLAS, claves: 'cine pelicula film camiseta' },
    { id: 'p8', nombre: 'Polerón Segundo Tiempo', frase: 'Para el frío de la galería.', precio: 25990, arte: 'a-poleron', categoria: 'Ropa', tematicas: ['deportes'], tallas: TALLAS, claves: 'futbol estadio hinchada sudadera' },
    { id: 'p9', nombre: 'Tazón Opening', frase: 'Café para el capítulo que sigue.', precio: 7490, arte: 'a-tazon', categoria: 'Accesorios', tematicas: ['anime', 'series'], claves: 'manga otaku taza mug' },
    { id: 'p10', nombre: 'Jockey Una Más', frase: 'Para la partida que iba a ser la última.', precio: 10490, arte: 'a-jockey', categoria: 'Accesorios', tematicas: ['videojuegos'], claves: 'gamer gaming consola gorra' },
    { id: 'p11', nombre: 'Pack Vinilo', frase: 'Para pegar en la guitarra y la mochila.', precio: 3490, arte: 'a-stickers', categoria: 'Stickers', tematicas: ['musica'], claves: 'banda disco rock sticker' },
  ];
  PRODUCTOS.forEach((p) => { p.slug = slug(p.nombre); });

  // Slides de la portada: "id" es el producto que abre el botón.
  const OFERTAS = [
    { titulo: 'Nuevos estampados', texto: 'La Paradero ya está en la calle', id: 'p1' },
    { titulo: 'Para el frío', texto: 'Polerón Helada, para salir igual', id: 'p2' },
    { titulo: 'Para regalar', texto: 'Tazón Lunes, para quien no quiere ir', id: 'p3' },
  ];

  const SECCIONES = ['Ropa', 'Accesorios', 'Stickers'];

  // Búsquedas rápidas derivadas de lo anterior (no se editan).
  const porId = (id) => PRODUCTOS.find((p) => p.id === id);
  const porSlug = new Map(PRODUCTOS.map((p) => [p.slug, p]));
  const CATEGORIAS = Object.fromEntries(SECCIONES.map((s) => [slug(s), s]));
  const TEMATICA = Object.fromEntries(TEMATICAS.map((t) => [t.slug, t]));

  SS.datos = { TALLAS, TEMATICAS, PRODUCTOS, OFERTAS, SECCIONES, porId, porSlug, CATEGORIAS, TEMATICA };
})();
