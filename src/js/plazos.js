// Sitio habitual y plazo de caducidad de un producto según su nombre: lo aprendido y,
// después, la tabla fija. Specs: shelf-life y learned-shelf-life. Puro: se prueba en Node.

import { PLAZOS_PRODUCTO } from './constantes.js';
import { buscarAprendido, excepcionesDe } from './aprendidos.js';
import { sugerirFoto } from './fotos.js';
import { sumarPlazo } from './productos.js';

// El de la tabla fija, o null.
function plazoDeTabla(nombre) {
  const foto = sugerirFoto(nombre);
  if (!foto || excepcionesDe(nombre).length > 0) return null;
  return PLAZOS_PRODUCTO[foto.id] ?? null;
}

// { sitio, dias: { [sitio]: días } } del producto que reconoce el nombre, o null.
// `aprendidos`: plazos aprendidos, que van antes que la tabla.
export function plazoDeProducto(nombre = '', aprendidos = []) {
  const tabla = plazoDeTabla(nombre);
  const aprendido = buscarAprendido(nombre, aprendidos);
  if (!aprendido) return tabla;
  return { sitio: aprendido.sitio, dias: { ...tabla?.dias, ...aprendido.dias } };
}

// Fecha de caducidad (YYYY-MM-DD) del producto en `sitio`, contando desde `desde`, o null
// si no tiene plazo en ese sitio.
export function proponerFecha(nombre, sitio, desde, aprendidos = []) {
  const dias = plazoDeProducto(nombre, aprendidos)?.dias[sitio];
  return dias ? sumarPlazo(desde, { dias }) : null;
}
