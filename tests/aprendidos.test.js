// Pruebas de los plazos aprendidos (src/js/aprendidos.js). Spec: learned-shelf-life.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const { idPlazo, validarPlazo, nuevoPlazo, buscarAprendido, diasEntre } = await import('../src/js/aprendidos.js').catch(() => ({}));
const { plazoDeProducto, proponerFecha } = await import('../src/js/plazos.js');
const constantes = await import('../src/js/constantes.js');

const AHORA = new Date('2026-12-03T10:00:00.000Z');
const plazo = (nombre, sitio, dias, minuto = 0) => nuevoPlazo({ nombre, sitio, dias, origen: 'tu' }, new Date(AHORA.getTime() + minuto * 60000));

test('topes de los plazos', () => {
  assert.equal(constantes.PLAZOS_MAX, 500);
  assert.equal(constantes.PLAZO_DIAS_MAX, 1095);
  assert.equal(constantes.PLAZOS_MAX_BYTES, 512 * 1024);
  assert.equal(constantes.DRIVE_PLAZOS, 'plazos.json');
});

test('Mismo nombre', () => {
  const id = idPlazo('Salmón ahumado', 'Nevera');
  assert.equal(idPlazo('  salmon ahumados ', 'Nevera'), id);
  assert.equal(idPlazo('Salmón, ahumado!', 'Nevera'), id);
  assert.notEqual(idPlazo('SALMONES AHUMADOS', 'Nevera'), id);
  assert.notEqual(idPlazo('Salmón ahumado', 'Congelador'), id);
});

test('Valores no válidos', () => {
  const bueno = { nombre: 'Tofu', sitio: 'Nevera', dias: 7, origen: 'tu' };
  assert.deepEqual(validarPlazo(bueno), {});
  for (const dias of [1, 1095]) assert.deepEqual(validarPlazo({ ...bueno, dias }), {});
  for (const dias of [0, 1096, 2.5, NaN, '7', null]) assert.ok(validarPlazo({ ...bueno, dias }).dias, String(dias));
  for (const nombre of ['', '   ', '!!!', 'a'.repeat(101), null]) assert.ok(validarPlazo({ ...bueno, nombre }).nombre, String(nombre));
  assert.ok(validarPlazo({ ...bueno, sitio: 'Garaje' }).sitio);
  assert.ok(validarPlazo({ ...bueno, origen: 'otro' }).origen);
  assert.throws(() => nuevoPlazo({ ...bueno, dias: 0 }));
});

test('nuevoPlazo: forma y fecha que no retrocede', () => {
  const p = plazo(' Salmón ahumado ', 'Nevera', 7);
  assert.deepEqual(p, {
    id: idPlazo('Salmón ahumado', 'Nevera'), nombre: 'Salmón ahumado', sitio: 'Nevera', dias: 7, origen: 'tu',
    eliminado: false, actualizado: AHORA.toISOString(),
  });
  const otro = nuevoPlazo({ nombre: 'Salmón ahumado', sitio: 'Nevera', dias: 9, origen: 'tu' }, new Date('2020-01-01'), p);
  assert.ok(otro.actualizado > p.actualizado);
});

test('Nombre más largo', () => {
  assert.equal(proponerFecha('Salmón ahumado Norge', 'Nevera', '2026-12-03', [plazo('Salmón ahumado', 'Nevera', 7)]), '2026-12-10');
});

test('Gana el más concreto', () => {
  const lista = [plazo('Yogur griego', 'Nevera', 15), plazo('Yogur', 'Nevera', 20, 5)];
  assert.equal(buscarAprendido('Yogur griego natural', lista).dias.Nevera, 15);
});

test('si empatan en palabras, el más reciente', () => {
  const lista = [plazo('Tarta', 'Nevera', 4), plazo('Queso', 'Nevera', 20, 5)];
  assert.equal(buscarAprendido('Tarta de queso', lista).dias.Nevera, 20);
});

test('Solo palabras enteras y seguidas', () => {
  assert.equal(buscarAprendido('Panceta', [plazo('Pan', 'Despensa', 3)]), null);
  assert.equal(buscarAprendido('Queso muy fresco', [plazo('Queso fresco', 'Nevera', 5)]), null);
});

test('Excepción que no se ha aprendido', () => {
  const lista = [plazo('Arroz', 'Despensa', 300), plazo('Leche', 'Nevera', 6)];
  assert.equal(plazoDeProducto('Arroz con leche', lista), null);
});

test('Excepción aprendida', () => {
  const p = plazoDeProducto('Arroz con leche casero', [plazo('Arroz con leche', 'Nevera', 5), plazo('Arroz', 'Despensa', 300, 5)]);
  assert.equal(p.sitio, 'Nevera');
  assert.equal(p.dias.Nevera, 5);
});

test('Aprendido antes que la tabla', () => {
  const p = plazoDeProducto('Pollo', [plazo('Pollo', 'Nevera', 4)]);
  assert.equal(p.sitio, 'Nevera');
  assert.equal(p.dias.Nevera, 4);
});

test('Sitio no aprendido', () => {
  assert.equal(plazoDeProducto('Pollo', [plazo('Pollo', 'Nevera', 4)]).dias.Congelador, 180);
});

test('Varios sitios aprendidos', () => {
  const p = plazoDeProducto('Tofu', [plazo('Tofu', 'Congelador', 90, 5), plazo('Tofu', 'Nevera', 7)]);
  assert.equal(p.sitio, 'Congelador');
  assert.deepEqual({ ...p.dias }, { Congelador: 90, Nevera: 7 });
});

test('un plazo borrado no cuenta', () => {
  assert.equal(buscarAprendido('Tofu', [{ ...plazo('Tofu', 'Nevera', 7), eliminado: true }]), null);
});

test('diasEntre', () => {
  assert.equal(diasEntre('2026-12-03', '2026-12-10'), 7);
  assert.equal(diasEntre('2027-03-27', '2027-03-29'), 2, 'con cambio de hora');
  assert.equal(diasEntre('2026-12-03', '2026-12-01'), -2);
});

test('los módulos nuevos están en el shell', () => {
  const sw = readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8');
  for (const m of ['aprendidos', 'plazos-aprendidos', 'tique', 'leer-tique']) assert.ok(sw.includes(`'./js/${m}.js'`), m);
});
