// Pruebas de la lista de la compra (src/js/compra.js). Spec: shopping-list.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const {
  validarArticulo, nuevoArticulo, comprar, devolver, reanadir, separar, buscarRepetido, autor, articuloDelArchivo,
} = await import('../src/js/compra.js').catch(() => ({}));

const AHORA = new Date('2026-12-16T10:00:00.000Z');
const ANA = { email: 'ana@example.com', nombre: 'Ana' };
const LUIS = { email: 'luis.perez@example.com', nombre: 'Luis' };
const min = (n) => new Date(AHORA.getTime() + n * 60000);

test('Producto válido', () => {
  const a = nuevoArticulo({ nombre: '  Leche ', cantidad: ' 2 brik ' }, ANA, AHORA);
  assert.match(a.id, /^[0-9a-f-]{36}$/);
  assert.equal(a.nombre, 'Leche');
  assert.equal(a.cantidad, '2 brik');
  assert.equal(a.anadidoPor, 'ana@example.com');
  assert.equal(a.anadido, AHORA.toISOString());
  assert.equal(a.comprado, null);
  assert.equal(a.eliminado, false);
  assert.equal(a.actualizado, AHORA.toISOString());
  assert.deepEqual(validarArticulo(a), {});
  const sinCantidad = nuevoArticulo({ nombre: 'Pan' }, ANA, AHORA);
  assert.equal(sinCantidad.cantidad, '');
  assert.equal(separar([a]).porComprar[0], a);
});

test('Valores no válidos', () => {
  for (const nombre of ['', '   ', 'a'.repeat(101), null, 5]) {
    assert.ok(validarArticulo({ nombre, cantidad: '' }).nombre, String(nombre));
    assert.throws(() => nuevoArticulo({ nombre }, ANA, AHORA));
  }
  assert.deepEqual(validarArticulo({ nombre: 'a'.repeat(100), cantidad: 'b'.repeat(20) }), {});
  assert.ok(validarArticulo({ nombre: 'Pan', cantidad: 'b'.repeat(21) }).cantidad);
  assert.ok(validarArticulo({ nombre: 'Pan', cantidad: 3 }).cantidad);
  assert.throws(() => nuevoArticulo({ nombre: 'Pan', cantidad: 'b'.repeat(21) }, ANA, AHORA));
  assert.throws(() => nuevoArticulo({ nombre: 'Pan' }, { email: 'sin-arroba' }, AHORA));
});

test('Repetido en Por comprar', () => {
  const leche = nuevoArticulo({ nombre: 'Leche' }, ANA, AHORA);
  assert.deepEqual(buscarRepetido('leche', [leche]), { articulo: leche, comprado: false });
  assert.deepEqual(buscarRepetido('  LECHE  ', [leche]), { articulo: leche, comprado: false });
  assert.equal(buscarRepetido('Leche entera', [leche]), null);
  assert.equal(buscarRepetido('Leche', [{ ...leche, eliminado: true }]), null);
});

test('Repetido con tildes', () => {
  const platanos = nuevoArticulo({ nombre: 'Plátanos' }, ANA, AHORA);
  assert.equal(buscarRepetido('platanos', [platanos])?.articulo, platanos);
  const queso = nuevoArticulo({ nombre: 'Queso  rallado' }, ANA, AHORA);
  assert.equal(buscarRepetido('queso rallado', [queso])?.articulo, queso);
});

test('Repetido en Comprado', () => {
  const cafe = comprar(nuevoArticulo({ nombre: 'Café', cantidad: '1' }, LUIS, AHORA), min(1));
  assert.deepEqual(buscarRepetido('cafe', [cafe]), { articulo: cafe, comprado: true });
  const vuelto = reanadir(cafe, { cantidad: '2' }, ANA, min(2));
  assert.equal(vuelto.id, cafe.id);
  assert.equal(vuelto.comprado, null);
  assert.equal(vuelto.cantidad, '2');
  assert.equal(vuelto.anadidoPor, 'ana@example.com');
  assert.equal(vuelto.anadido, min(2).toISOString());
  assert.equal(vuelto.actualizado, min(2).toISOString());
  // Si aparecen a la vez uno pendiente y uno comprado, manda el pendiente.
  const pendiente = nuevoArticulo({ nombre: 'café' }, ANA, min(3));
  assert.equal(buscarRepetido('Café', [cafe, pendiente]).articulo, pendiente);
});

test('Orden de las secciones', () => {
  const leche = nuevoArticulo({ nombre: 'Leche' }, ANA, min(1));
  const huevos = nuevoArticulo({ nombre: 'Huevos' }, ANA, min(2));
  const pan = comprar(nuevoArticulo({ nombre: 'Pan' }, ANA, min(0)), min(3));
  const cafe = comprar(nuevoArticulo({ nombre: 'Café' }, ANA, min(0)), min(4));
  const borrado = { ...nuevoArticulo({ nombre: 'Sal' }, ANA, min(5)), eliminado: true };
  const { porComprar, comprados } = separar([leche, pan, borrado, huevos, cafe]);
  assert.deepEqual(porComprar.map((a) => a.nombre), ['Huevos', 'Leche']);
  assert.deepEqual(comprados.map((a) => a.nombre), ['Café', 'Pan']);
});

test('comprar y devolver: fechas que no retroceden', () => {
  const leche = nuevoArticulo({ nombre: 'Leche' }, ANA, AHORA);
  const comprada = comprar(leche, min(1));
  assert.equal(comprada.comprado, min(1).toISOString());
  assert.equal(comprada.actualizado, min(1).toISOString());
  const devuelta = devolver(comprada, AHORA); // reloj atrasado
  assert.equal(devuelta.comprado, null);
  assert.equal(devuelta.anadido, leche.anadido);
  assert.ok(Date.parse(devuelta.actualizado) > Date.parse(comprada.actualizado));
});

test('Añadido por la sesión', () => {
  assert.equal(autor('ana@example.com', ANA), 'ti');
  assert.equal(autor('ANA@example.com', ANA), 'ti');
});

test('Añadido por otra persona', () => {
  assert.equal(autor('luis.perez@example.com', ANA), 'luis.perez');
  assert.equal(autor('luis.perez@example.com', null), 'luis.perez');
});

test('artículo del archivo: válido, no válido y fecha futura', () => {
  const leche = nuevoArticulo({ nombre: 'Leche', cantidad: '2' }, ANA, AHORA);
  assert.deepEqual(articuloDelArchivo(leche, AHORA), { articulo: leche, corregido: false });
  const comprada = comprar(leche, min(1));
  assert.deepEqual(articuloDelArchivo(comprada, min(1)).articulo, comprada);
  for (const malo of [
    null, 'x', { ...leche, id: 'no-uuid' }, { ...leche, nombre: 'a'.repeat(300) }, { ...leche, cantidad: 7 },
    { ...leche, anadidoPor: 'nadie' }, { ...leche, anadido: 'ayer' }, { ...leche, comprado: 'hoy' },
    { ...leche, eliminado: 'no' }, { ...leche, actualizado: undefined },
  ]) {
    assert.equal(articuloDelArchivo(malo, AHORA), null, JSON.stringify(malo));
  }
  const futuro = articuloDelArchivo({ ...leche, actualizado: '2030-01-01T00:00:00.000Z' }, AHORA);
  assert.equal(futuro.corregido, true);
  assert.equal(futuro.articulo.actualizado, AHORA.toISOString());
  // Campos de más no pasan.
  assert.equal('extra' in articuloDelArchivo({ ...leche, extra: 1 }, AHORA).articulo, false);
});
