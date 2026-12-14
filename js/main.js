'use strict';
/* Arranque: enciende cada parte en orden. Si agregas un módulo nuevo, enciéndelo aquí. */
SS.ui.iniciarTema();
SS.tienda.iniciar();
SS.portada.iniciar();
SS.carrito.iniciar();
SS.probador.iniciar();
SS.dialogos.iniciar();
SS.guia.iniciar();
document.querySelectorAll('main h2[id]').forEach(SS.ui.revelar);
SS.rutas.iniciar(); // al final: lee la URL y muestra la vista que corresponde
