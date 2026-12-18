// Pruebas de la selección de varios productos (src/js/seleccion.js). Spec: product-list.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const s = await import('../src/js/seleccion.js').catch(() => ({}));
const lista = (seleccion) => [...seleccion].sort();

test('Marcar y desmarcar', () => {
  const vacia = new Set();
  const marcada = s.alternar(vacia, 'leche');
  assert.deepEqual(lista(marcada), ['leche']);
  assert.deepEqual(lista(s.alternar(marcada, 'leche')), []);
  assert.equal(vacia.size, 0, 'no modifica la recibida');
  assert.equal(marcada.size, 1, 'no modifica la recibida');
});

test('Marcar los caducados', () => {
  const antes = new Set(['b', 'otra']);
  assert.deepEqual(lista(s.alternarGrupo(antes, ['a', 'b', 'c'])), ['a', 'b', 'c', 'otra']);
  assert.equal(antes.size, 2, 'no modifica la recibida');
});

test('Desmarcar la sección', () => {
  const antes = new Set(['a', 'b', 'otra']);
  assert.deepEqual(lista(s.alternarGrupo(antes, ['a', 'b'])), ['otra']);
  assert.equal(antes.size, 3, 'no modifica la recibida');
});

test('Completar la sección a mano', () => {
  let seleccion = s.alternar(new Set(), 'a');
  assert.equal(s.grupoCompleto(seleccion, ['a', 'b']), false);
  seleccion = s.alternar(seleccion, 'b');
  assert.equal(s.grupoCompleto(seleccion, ['a', 'b']), true);
  assert.equal(s.grupoCompleto(seleccion, []), false, 'un grupo vacío no está completo');
});

test('Buscar con productos marcados', () => {
  const antes = new Set(['leche', 'pan']);
  const despues = s.soloVisibles(antes, ['leche', 'queso']);
  assert.deepEqual(lista(despues), ['leche']);
  assert.deepEqual(lista(s.soloVisibles(despues, ['leche', 'pan', 'queso'])), ['leche'], 'no vuelve a marcarse');
  assert.equal(antes.size, 2, 'no modifica la recibida');
});

test('Todos con una búsqueda', () => {
  assert.deepEqual(lista(s.alternarGrupo(new Set(), ['visible'])), ['visible']);
});
