// Pruebas de la búsqueda de rutas del router (src/js/router.js), sin navegador: el
// módulo no toca window al cargarse. Spec: app-navigation.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const router = await import('../src/js/router.js').catch((error) => {
  console.error(`No se pudo cargar router.js: ${error.message}`);
  return {};
});

router.registrar?.('/producto/:id', {});

test('Porcentaje mal formado', () => {
  assert.equal(typeof router.encontrar, 'function', 'encontrar está exportado');
  assert.equal(router.encontrar('/producto/%E0%A4%A'), null);
  assert.equal(router.encontrar('/producto/100%'), null);
});

test('una ruta bien codificada se sigue decodificando', () => {
  assert.equal(router.encontrar('/producto/caf%C3%A9')?.params.id, 'café');
});

// ---------- Apertura de la app instalada ----------

const apertura = (datos) => router.rutaDeApertura({ hash: '#/listado', estado: null, instalada: true, ...datos });

test('Instalada antes del cambio', () => {
  assert.equal(apertura(), '/hoy');
});

test('Recargar en Listado', () => {
  assert.equal(apertura({ estado: { profundidad: 0 } }), null);
});

test('Listado desde el navegador', () => {
  assert.equal(apertura({ instalada: false }), null);
});

test('la apertura en otra dirección no cambia', () => {
  for (const hash of ['', '#/hoy', '#/compra', '#/producto/abc']) assert.equal(apertura({ hash }), null, hash);
});
