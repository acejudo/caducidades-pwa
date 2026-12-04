// Sugerencia del sitio y el plazo de un producto con Claude, en el alta manual.
// Spec: claude-suggestion. Puro: se prueba en Node (tests/sugerencia.test.js).

import { CATEGORIAS } from './constantes.js';
import { nuevoPlazo, validarPlazo } from './aprendidos.js';

export const MAX_TOKENS = 300;

export const INSTRUCCIONES = `Te dan el nombre de un producto de supermercado, escrito por una persona en España.
Devuelve solo lo que pide el esquema:
- esAlimento: true si es comida o bebida.
- sitio: dónde se suele guardar en casa recién comprado (Nevera, Congelador, Despensa u Otros), o null si no es alimento.
- dias: para cada sitio, los días que suele durar desde la compra guardado allí, como número entero, o null si no se guarda allí o no lo sabes.`;

const DIAS = Object.fromEntries(CATEGORIAS.map((c) => [c, { anyOf: [{ type: 'integer' }, { type: 'null' }] }]));

export const ESQUEMA = Object.freeze({
  type: 'object',
  properties: {
    esAlimento: { type: 'boolean' },
    sitio: { anyOf: [{ type: 'string', enum: [...CATEGORIAS] }, { type: 'null' }] },
    dias: { type: 'object', properties: DIAS, required: [...CATEGORIAS], additionalProperties: false },
  },
  required: ['esAlimento', 'sitio', 'dias'],
  additionalProperties: false,
});

// { sitio, dias: { [sitio]: días } } con solo los plazos válidos, o null si no es un
// alimento o no hay ninguno. Si el sitio sugerido no tiene días, el primero que los tenga.
export function validarSugerencia(objeto) {
  if (!objeto || typeof objeto !== 'object' || objeto.esAlimento !== true) return null;
  const dias = {};
  for (const sitio of CATEGORIAS) {
    const valor = objeto.dias?.[sitio];
    if (Object.keys(validarPlazo({ nombre: 'x', sitio, dias: valor, origen: 'claude' })).length === 0) dias[sitio] = valor;
  }
  const sitios = Object.keys(dias);
  if (sitios.length === 0) return null;
  return { sitio: sitios.includes(objeto.sitio) ? objeto.sitio : sitios[0], dias };
}

// Plazos con origen "claude", uno por sitio con días. El del sitio habitual es el más
// reciente, para que sea el que se propone (learned-shelf-life).
export function aPlazos(nombre, { sitio, dias }, ahora = new Date()) {
  const orden = [sitio, ...Object.keys(dias).filter((s) => s !== sitio)];
  return orden.map((s, i) => nuevoPlazo({ nombre, sitio: s, dias: dias[s], origen: 'claude' }, new Date(ahora.getTime() - i)));
}
