// Pruebas del sitio y el plazo de un producto por su nombre (src/js/plazos.js).
// Spec: shelf-life.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Import tolerante: si el módulo aún no existe, cada prueba falla por separado (rojo).
const { plazoDeProducto, proponerFecha } = await import('../src/js/plazos.js').catch(() => ({}));
const { PLAZOS_PRODUCTO, SIN_PLAZO } = await import('../src/js/constantes.js');
const { FOTOS_PREDETERMINADAS, sugerirFoto } = await import('../src/js/fotos.js');

const TABLA = {
  yogur: ['Nevera', { Nevera: 21 }],
  leche: ['Nevera', { Nevera: 7, Despensa: 90 }],
  queso: ['Nevera', { Nevera: 21 }],
  huevos: ['Nevera', { Nevera: 28 }],
  mantequilla: ['Nevera', { Nevera: 60, Congelador: 180 }],
  pollo: ['Nevera', { Nevera: 2, Congelador: 180 }],
  carne: ['Nevera', { Nevera: 3, Congelador: 180 }],
  salmon: ['Nevera', { Nevera: 2, Congelador: 90 }],
  embutido: ['Nevera', { Nevera: 14 }],
  manzana: ['Nevera', { Nevera: 30, Despensa: 14 }],
  platano: ['Despensa', { Despensa: 5 }],
  tomate: ['Nevera', { Nevera: 7, Despensa: 5 }],
  lechuga: ['Nevera', { Nevera: 5 }],
  zanahoria: ['Nevera', { Nevera: 21 }],
  pan: ['Despensa', { Congelador: 90, Despensa: 3 }],
  arroz: ['Despensa', { Despensa: 365 }],
  pasta: ['Despensa', { Despensa: 365 }],
  conserva: ['Despensa', { Despensa: 730 }],
  zumo: ['Nevera', { Nevera: 5, Despensa: 180 }],
};

test('Palabra dentro del nombre', () => {
  const plazo = plazoDeProducto('Pechuga de pollo');
  assert.equal(plazo.sitio, 'Nevera');
  assert.equal(plazo.dias.Nevera, 2);
  assert.deepEqual(plazoDeProducto('TOMATES'), plazoDeProducto('Tomate'));
});

test('Nombre desconocido', () => {
  for (const nombre of ['Kiwi', 'Genérico', '', '   ', undefined]) assert.equal(plazoDeProducto(nombre), null, nombre);
});

test('Platos y derivados', () => {
  for (const nombre of ['Arroz con leche', 'Caldo de pollo', 'TOMATES FRITOS', 'Leche condensada', 'Salmón ahumado',
    'Carne seca', 'Croquetas de pollo', 'Pasta de dientes', 'Pan rallado', 'Queso fresco', 'Pan de molde']) {
    assert.equal(plazoDeProducto(nombre), null, nombre);
    assert.notEqual(sugerirFoto(nombre), null, `${nombre} conserva la foto sugerida`);
  }
  assert.equal(sugerirFoto('Caldo de pollo').id, 'pollo');
});

test('las excepciones son las de la spec', () => {
  assert.deepEqual([...(SIN_PLAZO ?? [])], ['ahumado', 'asado', 'caldo', 'concentrado', 'condensado', 'crema', 'croqueta', 'diente',
    'fresco', 'frito', 'helado', 'molde', 'pizza', 'polvo', 'rallado', 'salsa', 'seco', 'sopa', 'tostado', 'triturado', 'con leche']);
  assert.ok(Object.isFrozen(SIN_PLAZO));
  for (const excepcion of SIN_PLAZO) assert.equal(plazoDeProducto(`Pollo ${excepcion}`), null, excepcion);
});

test('Solo palabras enteras', () => {
  assert.equal(plazoDeProducto('Pollo frescor')?.sitio, 'Nevera');
});

test('Tabla completa', () => {
  const ids = FOTOS_PREDETERMINADAS.map((f) => f.id).filter((id) => id !== 'generico');
  assert.deepEqual(Object.keys(PLAZOS_PRODUCTO ?? {}).sort(), ids.sort());
  for (const [id, [sitio, dias]] of Object.entries(TABLA)) {
    assert.deepEqual({ ...PLAZOS_PRODUCTO[id], dias: { ...PLAZOS_PRODUCTO[id].dias } }, { sitio, dias }, id);
    assert.ok(dias[sitio] > 0, `${id}: el sitio habitual tiene plazo`);
    assert.ok(Object.isFrozen(PLAZOS_PRODUCTO[id]) && Object.isFrozen(PLAZOS_PRODUCTO[id].dias));
  }
});

test('Sitio sin plazo', () => {
  assert.equal(proponerFecha('Pan', 'Nevera', '2026-12-03'), null);
  for (const { nombre } of FOTOS_PREDETERMINADAS) assert.equal(proponerFecha(nombre, 'Otros', '2026-12-03'), null);
});

test('fecha propuesta desde la compra', () => {
  assert.equal(proponerFecha('Pechuga de pollo', 'Nevera', '2026-12-03'), '2026-12-05');
  assert.equal(proponerFecha('Pechuga de pollo', 'Congelador', '2026-12-03'), '2027-06-01');
  assert.equal(proponerFecha('Kiwi', 'Nevera', '2026-12-03'), null);
});

test('plazos.js está en el shell', () => {
  assert.match(readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8'), /'\.\/js\/plazos\.js'/);
});

test('Asados y pizzas', () => {
  for (const nombre of ['Pechuga de pollo asada', 'Pizza de pollo y bacon', 'POLLOS ASADOS']) assert.equal(plazoDeProducto(nombre), null, nombre);
});
