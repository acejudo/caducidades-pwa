// Pruebas de los días y semanas de la página Hoy (src/js/calendario.js). Spec: today-page.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const cal = await import('../src/js/calendario.js').catch((error) => {
  console.error(`No se pudo cargar calendario.js: ${error.message}`);
  return {};
});

const HOY = new Date(2026, 11, 19, 10, 0); // sábado 19 dic 2026, hora local
const p = (nombre, fechaCaducidad, extra = {}) => ({ id: nombre, nombre, fechaCaducidad, eliminado: false, ...extra });

test('Días y contadores', () => {
  const dias = cal.semanaDesde([
    p('Huevos', '2026-12-19'), p('Pollo', '2026-12-19'), p('Lechuga', '2026-12-22'), p('Salmón', '2026-12-22'),
  ], HOY, 0);
  assert.deepEqual(dias.map((d) => d.fecha), ['2026-12-19', '2026-12-20', '2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25']);
  assert.deepEqual(dias.map((d) => d.numero), [19, 20, 21, 22, 23, 24, 25]);
  assert.deepEqual(dias.map((d) => d.inicial), ['S', 'D', 'L', 'M', 'X', 'J', 'V']);
  assert.deepEqual(dias.map((d) => d.cuenta), [2, 0, 0, 2, 0, 0, 0]);
  assert.equal(cal.tituloSemana(HOY, 0), 'Próximos 7 días');
});

test('los caducados y los eliminados no cuentan', () => {
  const lista = [p('Yogur', '2026-12-18'), p('Pan', '2026-12-19', { eliminado: true })];
  assert.deepEqual(cal.semanaDesde(lista, HOY, 0).map((d) => d.cuenta), [0, 0, 0, 0, 0, 0, 0]);
  assert.deepEqual(cal.gruposPorDia(lista, HOY, 0, 6), []);
  assert.equal(cal.siguienteProducto(lista, HOY, -1), null);
});

test('Color de cada día', () => {
  const dias = cal.semanaDesde([p('A', '2026-12-21'), p('B', '2026-12-24')], HOY, 0);
  assert.equal(dias[2].nivel, 'rojo');
  assert.equal(dias[5].nivel, 'naranja');
  assert.equal(cal.semanaDesde([], HOY, 1)[1].nivel, 'verde');
});

test('Día para lectores de pantalla', () => {
  const dias = cal.semanaDesde([p('Lechuga', '2026-12-22'), p('Salmón', '2026-12-22'), p('Pan', '2026-12-23')], HOY, 0);
  assert.equal(dias[3].etiqueta, 'martes, 22 de diciembre: 2 productos');
  assert.equal(dias[4].etiqueta, 'miércoles, 23 de diciembre: 1 producto');
  assert.equal(dias[5].etiqueta, 'jueves, 24 de diciembre: nada caduca');
});

test('Semana siguiente', () => {
  const dias = cal.semanaDesde([p('Mantequilla', '2026-12-28')], HOY, 1);
  assert.equal(cal.tituloSemana(HOY, 1), 'Del 26 dic al 1 ene');
  assert.equal(dias[0].fecha, '2026-12-26');
  assert.equal(dias[6].fecha, '2027-01-01', 'pasa de año');
  assert.deepEqual(dias.map((d) => d.cuenta), [0, 0, 1, 0, 0, 0, 0]);
});

test('Sin más semanas', () => {
  const lista = [p('Pan', '2026-12-25')];
  assert.equal(cal.siguienteProducto(lista, HOY, 6), null);
  assert.equal(cal.siguienteProducto([...lista, p('Zumo', '2026-12-26')], HOY, 6).nombre, 'Zumo');
});

test('Grupos de la semana', () => {
  const grupos = cal.gruposPorDia([
    p('Pan de molde', '2026-12-24'), p('Queso fresco', '2026-12-20'), p('Huevos', '2026-12-19'), p('Ajo', '2026-12-19'), p('Zumo', '2026-12-31'),
  ], HOY, 0, 6);
  assert.deepEqual(grupos.map((g) => [g.dias, g.fecha, g.productos.map((x) => x.nombre)]), [
    [0, '2026-12-19', ['Ajo', 'Huevos']], [1, '2026-12-20', ['Queso fresco']], [5, '2026-12-24', ['Pan de molde']],
  ]);
  assert.equal(cal.fechaConDia('2026-12-24', HOY), 'jueves 24 dic');
});

test('Primera semana vacía', () => {
  const lista = [p('Zumo', '2026-12-31'), p('Mantequilla', '2026-12-28')];
  const siguiente = cal.siguienteProducto(lista, HOY, 6);
  assert.equal(siguiente.nombre, 'Mantequilla');
  assert.equal(cal.fechaConDia(siguiente.fechaCaducidad, HOY), 'lunes 28 dic');
  assert.equal(cal.fechaConDia('2027-01-30', HOY), 'sábado 30 ene 2027', 'de otro año, con el año');
});

test('Nada más por caducar', () => {
  assert.equal(cal.siguienteProducto([p('Yogur', '2026-12-10')], HOY, 6), null);
});

test('el cambio de hora no repite ni salta días', () => {
  for (const [hoy, esperado] of [
    [new Date(2027, 2, 27, 23, 30), ['2027-03-27', '2027-03-28', '2027-03-29']], // a la hora de verano
    [new Date(2027, 9, 30, 0, 15), ['2027-10-30', '2027-10-31', '2027-11-01']], // a la de invierno
  ]) {
    assert.deepEqual(cal.semanaDesde([], hoy, 0).slice(0, 3).map((d) => d.fecha), esperado);
  }
});
