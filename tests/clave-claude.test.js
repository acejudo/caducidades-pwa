// Pruebas de la clave de Claude guardada en el dispositivo (src/js/clave-claude.js).
// Spec: claude-client, "Guardar la clave" y "Borrar la clave".
import { test } from 'node:test';
import assert from 'node:assert/strict';

const { preferenciaClave, esClaveValida } = await import('../src/js/clave-claude.js').catch(() => ({}));

const CLAVE = `sk-ant-api03-${'a'.repeat(40)}`;
function almacen() {
  const datos = new Map();
  return { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, String(v)), removeItem: (k) => datos.delete(k), datos };
}

test('formato de la clave', () => {
  assert.equal(esClaveValida(CLAVE), true);
  for (const mala of ['', 'hola', `sk-ant- ${CLAVE.slice(7)}`, `${CLAVE}ñ`, `sk-ant-${'a'.repeat(194)}`, null, 5]) {
    assert.equal(esClaveValida(mala), false, String(mala));
  }
  assert.equal(esClaveValida(`sk-ant-${'a'.repeat(193)}`), true, '200 caracteres');
});

test('Guardar una clave', () => {
  const a = almacen();
  const p = preferenciaClave({ almacenamiento: () => a });
  assert.equal(p.leer(), null);
  assert.deepEqual(p.guardar(`  ${CLAVE}\n`), { recordada: true });
  assert.equal(preferenciaClave({ almacenamiento: () => a }).leer(), CLAVE, 'se recuerda');
});

test('Clave con formato incorrecto', () => {
  const a = almacen();
  const p = preferenciaClave({ almacenamiento: () => a });
  p.guardar(CLAVE);
  assert.throws(() => p.guardar('hola'));
  assert.equal(p.leer(), CLAVE, 'la anterior no cambia');
});

test('una clave guardada mal formada no cuenta', () => {
  const a = almacen();
  a.setItem('caducidades.claveClaude', 'basura');
  assert.equal(preferenciaClave({ almacenamiento: () => a }).leer(), null);
});

test('Borrar confirmado', () => {
  const a = almacen();
  const p = preferenciaClave({ almacenamiento: () => a });
  p.guardar(CLAVE);
  p.borrar();
  assert.equal(p.leer(), null);
  assert.equal(a.datos.size, 0);
});

test('Sin almacenamiento para la clave', () => {
  const p = preferenciaClave({ almacenamiento: () => { throw new Error('bloqueado'); } });
  assert.deepEqual(p.guardar(CLAVE), { recordada: false });
  assert.equal(p.leer(), CLAVE);
  p.borrar();
  assert.equal(p.leer(), null);
});
