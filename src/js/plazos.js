// Sitio habitual y plazo de caducidad de un producto según su nombre.
// Spec: shelf-life. Puro (sin DOM ni config.js): se prueba en Node.

import { PLAZOS_PRODUCTO, SIN_PLAZO } from './constantes.js';
import { simplificar } from './formato.js';
import { sugerirFoto } from './fotos.js';
import { sumarPlazo } from './productos.js';

// true si el nombre contiene una excepción como palabras enteras, también en plural o en
// femenino. Cada palabra se prueba tal cual, sin la "s" final y con la "a" final como "o".
function tieneExcepcion(nombre) {
  const palabras = simplificar(nombre).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const formas = palabras.map((palabra) => {
    const singular = palabra.replace(/s$/, '');
    return [palabra, singular, singular.replace(/a$/, 'o')];
  });
  return SIN_PLAZO.some((excepcion) => {
    const partes = excepcion.split(' ');
    return formas.some((_, i) => partes.every((parte, j) => formas[i + j]?.includes(parte)));
  });
}

// { sitio, dias: { [sitio]: días } } del producto que reconoce el nombre, o null.
export function plazoDeProducto(nombre = '') {
  const foto = sugerirFoto(nombre);
  if (!foto || tieneExcepcion(nombre)) return null;
  return PLAZOS_PRODUCTO[foto.id] ?? null;
}

// Fecha de caducidad (YYYY-MM-DD) del producto en `sitio`, contando desde `desde`, o null
// si no tiene plazo en ese sitio.
export function proponerFecha(nombre, sitio, desde) {
  const dias = plazoDeProducto(nombre)?.dias[sitio];
  return dias ? sumarPlazo(desde, { dias }) : null;
}
