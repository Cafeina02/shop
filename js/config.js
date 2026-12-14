'use strict';
/* Ajustes de la tienda.
   Todo lo que está en estos archivos lo puede ver cualquiera en el navegador:
   aquí NUNCA van claves, tokens, contraseñas ni precios "reales" (eso lo decide el servidor). */

// Un solo objeto compartido por todos los archivos: SS = Street Supply.
const SS = {};

SS.config = Object.freeze({
  nombre: 'Street Supply',
  // Número de WhatsApp con código de país, sin "+" ni espacios: 569 y ocho dígitos. Vacío = copiar el mensaje.
  whatsapp: '',
  maxCantidad: 20,        // unidades por línea del carrito
  maxPersonalizados: 10,  // líneas personalizadas en el carrito
  maxIdea: 200,           // letras de la idea en el probador
  maxBusqueda: 60,        // letras de la búsqueda
  pasoCm: 0.5,            // el estampado se mueve y cambia de tamaño de a 0,5 cm
});
