// Pruebas de la sugerencia de plazo con Claude (src/js/sugerencia.js). Spec: claude-suggestion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { ESQUEMA, INSTRUCCIONES, MAX_TOKENS, validarSugerencia, aPlazos } = await import('../src/js/sugerencia.js').catch(() => ({}));
const { CATEGORIAS } = await import('../src/js/constantes.js');
const { plazoDeProducto } = await import('../src/js/plazos.js');

const respuesta = (cambios = {}) => ({ esAlimento: true, sitio: 'Nevera', dias: { Nevera: 7, Congelador: 60, Despensa: null, Otros: null }, ...cambios });

test('esquema e instrucciones', () => {
  assert.equal(MAX_TOKENS, 300);
  assert.equal(ESQUEMA.additionalProperties, false);
  assert.deepEqual([...ESQUEMA.required].sort(), ['dias', 'esAlimento', 'sitio']);
  assert.deepEqual([...ESQUEMA.properties.dias.required].sort(), [...CATEGORIAS].sort());
  assert.equal(ESQUEMA.properties.dias.additionalProperties, false);
  for (const prohibido of ['minimum', 'maximum', 'minLength', 'maxLength']) assert.ok(!JSON.stringify(ESQUEMA).includes(prohibido), prohibido);
  assert.ok(/días|dura/i.test(INSTRUCCIONES));
  assert.ok(readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8').includes("'./js/sugerencia.js'"));
});

test('Sugerencia aplicada (validación)', () => {
  assert.deepEqual(validarSugerencia(respuesta()), { sitio: 'Nevera', dias: { Nevera: 7, Congelador: 60 } });
});

test('valores no válidos se ignoran', () => {
  assert.deepEqual(validarSugerencia(respuesta({ dias: { Nevera: 0, Congelador: 2.5, Despensa: 1096, Otros: 30, Garaje: 5 } })),
    { sitio: 'Otros', dias: { Otros: 30 } }, 'un sitio sin días pasa al primero con días');
  assert.deepEqual(validarSugerencia(respuesta({ sitio: 'Garaje' })), { sitio: 'Nevera', dias: { Nevera: 7, Congelador: 60 } });
});

test('No es un alimento', () => {
  for (const mala of [respuesta({ esAlimento: false }), respuesta({ dias: { Nevera: null, Congelador: null, Despensa: null, Otros: null } }),
    respuesta({ dias: 'x' }), null, [], { esAlimento: 'si' }]) {
    assert.equal(validarSugerencia(mala), null, JSON.stringify(mala));
  }
});

test('aPlazos', () => {
  const ahora = new Date('2026-12-04T10:00:00.000Z');
  const plazos = aPlazos('Hummus', { sitio: 'Nevera', dias: { Congelador: 60, Nevera: 7 } }, ahora);
  assert.deepEqual(plazos.map((p) => `${p.nombre}|${p.sitio}|${p.dias}|${p.origen}`), ['Hummus|Nevera|7|claude', 'Hummus|Congelador|60|claude']);
  const p = plazoDeProducto('Hummus', plazos);
  assert.equal(p.sitio, 'Nevera', 'el habitual es el más reciente');
  assert.deepEqual({ ...p.dias }, { Nevera: 7, Congelador: 60 });
});
