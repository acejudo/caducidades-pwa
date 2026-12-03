// Pruebas de la última tienda elegida en este dispositivo (src/js/ultima-tienda.js).
// Spec: product-form, "Última tienda".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { preferenciaTienda } = await import('../src/js/ultima-tienda.js').catch(() => ({}));

function almacen(inicial = {}) {
  const datos = new Map(Object.entries(inicial));
  return { getItem: (k) => datos.get(k) ?? null, setItem: (k, v) => datos.set(k, v) };
}

test('Siguiente alta: se recuerda entre aperturas', () => {
  const a = almacen();
  assert.equal(preferenciaTienda({ almacenamiento: () => a }).leer(), null, 'al principio, ninguna');
  preferenciaTienda({ almacenamiento: () => a }).guardar('Lidl');
  assert.equal(preferenciaTienda({ almacenamiento: () => a }).leer(), 'Lidl');
});

test('Sin tienda también se recuerda', () => {
  const a = almacen();
  const p = preferenciaTienda({ almacenamiento: () => a });
  p.guardar('Lidl');
  p.guardar(null);
  assert.equal(p.leer(), null);
  assert.equal(preferenciaTienda({ almacenamiento: () => a }).leer(), null);
});

test('una tienda fuera de la lista o un valor que no se entiende cuentan como ninguna', () => {
  for (const valor of ['{"tienda":"Frutería Pepa"}', 'no es json', '{"tienda":5}', 'null']) {
    const a = almacen({ 'caducidades.tienda': valor });
    assert.equal(preferenciaTienda({ almacenamiento: () => a }).leer(), null, valor);
  }
});

test('Sin almacenamiento', () => {
  const p = preferenciaTienda({ almacenamiento: () => { throw new Error('bloqueado'); } });
  assert.equal(p.leer(), null);
  p.guardar('Dia');
  assert.equal(p.leer(), 'Dia', 'vale con la memoria');
});

test('ultima-tienda.js está en el shell', () => {
  assert.match(readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8'), /'\.\/js\/ultima-tienda\.js'/);
});
