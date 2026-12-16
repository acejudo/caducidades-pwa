// Pruebas de las constantes compartidas (src/js/constantes.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';

const constantes = await import('../src/js/constantes.js');

test('constantes de Google Drive', () => {
  assert.equal(constantes.DRIVE_SCOPE, 'https://www.googleapis.com/auth/drive');
  assert.equal(constantes.DRIVE_CARPETA, 'Caducidades');
  assert.equal(constantes.DRIVE_ARCHIVO, 'caducidades.json');
  assert.equal(constantes.DRIVE_CARPETA_FOTOS, 'fotos');
});

test('límites de datos (endurecimiento-seguridad)', () => {
  assert.equal(constantes.NOTAS_MAX, 1000);
  assert.equal(constantes.UNIDAD_MAX, 20);
  assert.equal(constantes.PRODUCTOS_MAX, 2000);
  assert.equal(constantes.ARCHIVO_MAX_BYTES, 5 * 1024 * 1024);
  assert.equal(constantes.MARGEN_FUTURO_MS, 86_400_000);
});

test('lista de la compra (lista-compra)', () => {
  assert.equal(constantes.COMPRA_MAX, 500);
  assert.equal(constantes.COMPRA_MAX_BYTES, 256 * 1024);
  assert.equal(constantes.COMPRA_NOMBRE_MAX, 100);
  assert.equal(constantes.COMPRA_CANTIDAD_MAX, 20);
  assert.equal(constantes.DRIVE_COMPRA, 'compra.json');
});

test('cantidad máxima (validacion-datos-drive)', () => {
  assert.equal(constantes.CANTIDAD_MAX, 9999);
});

test('tope del listado de fotos (validacion-datos-drive)', () => {
  assert.equal(constantes.FOTOS_LISTADO_MAX, constantes.PRODUCTOS_MAX);
});

test('plazos rápidos de caducidad (rediseno-alta-y-foto)', () => {
  assert.deepEqual(constantes.PLAZOS?.map((plazo) => ({ ...plazo })), [
    { texto: '+3 días', dias: 3 },
    { texto: '+1 semana', dias: 7 },
    { texto: '+2 semanas', dias: 14 },
    { texto: '+1 mes', meses: 1 },
  ]);
  assert.ok(Object.isFrozen(constantes.PLAZOS));
});

test('tiendas (campo-tienda)', () => {
  assert.deepEqual([...(constantes.TIENDAS ?? [])], ['Mercadona', 'Lidl', 'Carrefour', 'Dia', 'Alcampo', 'Otra']);
  assert.ok(Object.isFrozen(constantes.TIENDAS));
  assert.equal(constantes.TIENDA_MAX, 40);
});
