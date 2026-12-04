// Pruebas de la lectura de un ticket (src/js/tique.js), con un ticket inventado que imita
// el formato de uno real. Spec: receipt-import.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const ticket = await import('../src/js/tique.js').catch(() => ({}));
const { ESQUEMA, INSTRUCCIONES, MAX_TOKENS, LINEAS_MAX, validarLectura, proponerLinea, textoOmitidas } = ticket;
const { nuevoPlazo } = await import('../src/js/aprendidos.js');
const { UNIDADES, CATEGORIAS } = await import('../src/js/constantes.js');

const HOY = new Date(2026, 11, 4, 12);
const linea = (nombre, cambios = {}) => ({ nombre, cantidad: 1, unidad: 'ud', esAlimento: true, sitio: 'Nevera', dias: 7, ...cambios });
const lectura = (lineas, cambios = {}) => ({ esTique: true, tienda: 'MERCADONA', fechaCompra: '2026-12-03', lineas, ...cambios });
const fallaRespuesta = (fn) => assert.throws(fn, (e) => e.name === 'ErrorClaude' && e.motivo === 'respuesta');

test('esquema e instrucciones', () => {
  assert.equal(MAX_TOKENS, 4000);
  assert.equal(LINEAS_MAX, 60);
  assert.equal(ESQUEMA.additionalProperties, false);
  assert.deepEqual([...ESQUEMA.required].sort(), ['esTique', 'fechaCompra', 'lineas', 'tienda']);
  const item = ESQUEMA.properties.lineas.items;
  assert.equal(item.additionalProperties, false);
  assert.deepEqual([...item.required].sort(), ['cantidad', 'dias', 'esAlimento', 'nombre', 'sitio', 'unidad']);
  assert.deepEqual(item.properties.unidad.enum, [...UNIDADES]);
  for (const c of CATEGORIAS) assert.ok(JSON.stringify(item.properties.sitio).includes(c));
  const sinTopes = JSON.stringify(ESQUEMA);
  for (const prohibido of ['minimum', 'maximum', 'minLength', 'maxLength', 'oneOf']) assert.ok(!sinTopes.includes(prohibido), prohibido);
  for (const idea of ['español', 'peso', 'total', 'esAlimento']) assert.ok(INSTRUCCIONES.toLowerCase().includes(idea.toLowerCase()), idea);
});

test('Ejemplo de ticket', () => {
  const r = validarLectura(lectura([
    linea('Pechuga de pollo asada', { cantidad: 3 }),
    linea('Plátano', { sitio: 'Despensa', dias: 5 }),
    linea('Bolsa de plástico', { esAlimento: false, sitio: null, dias: null }),
    linea('Pañuelos', { esAlimento: false }),
    linea('Yogur de limón'),
    linea('YOGUR DE LIMON '),
  ]), HOY);
  assert.deepEqual(r.lineas.map((l) => `${l.nombre} ${l.cantidad} ${l.unidad}`), ['Pechuga de pollo asada 3 ud', 'Plátano 1 ud', 'Yogur de limón 2 ud']);
  assert.equal(r.omitidas, 2);
  assert.equal(textoOmitidas(r.omitidas), '2 líneas omitidas');
  assert.equal(textoOmitidas(1), '1 línea omitida');
  assert.equal(textoOmitidas(0), '');
});

test('distinta unidad no se junta', () => {
  const r = validarLectura(lectura([linea('Leche', { unidad: 'l' }), linea('Leche', { unidad: 'ud' })]), HOY);
  assert.equal(r.lineas.length, 2);
});

test('Valores no válidos', () => {
  const r = validarLectura(lectura([
    linea('Tofu', { cantidad: 0, unidad: 'caja', sitio: 'Garaje', dias: 5000 }),
    linea('', {}),
    linea(null, {}),
    linea('a'.repeat(101)),
    linea('Hummus', { cantidad: 2.5, dias: 2.5, sitio: null }),
    null,
  ]), HOY);
  assert.deepEqual(r.lineas, [
    { nombre: 'Tofu', cantidad: 1, unidad: 'ud', sitio: null, dias: null },
    { nombre: 'Hummus', cantidad: 2.5, unidad: 'ud', sitio: null, dias: null },
  ]);
});

test('Demasiadas líneas o forma no válida', () => {
  fallaRespuesta(() => validarLectura(lectura(Array.from({ length: 61 }, (_, i) => linea(`P${i}`))), HOY));
  for (const mala of [null, [], 'x', { esTique: true }, lectura('no'), lectura([], { esTique: 'si' })]) {
    fallaRespuesta(() => validarLectura(mala, HOY));
  }
});

test('No es un ticket', () => {
  assert.equal(validarLectura(lectura([linea('Leche')], { esTique: false }), HOY).lineas.length, 0);
  assert.equal(validarLectura(lectura([linea('Bolsa', { esAlimento: false })]), HOY).lineas.length, 0);
});

test('Tienda y fecha', () => {
  let r = validarLectura(lectura([], { tienda: 't'.repeat(41), fechaCompra: '2026-12-05' }), HOY);
  assert.equal(r.tienda, null);
  assert.equal(r.fechaCompra, '2026-12-04', 'una fecha futura pasa a hoy');
  r = validarLectura(lectura([], { tienda: '  mercadona ', fechaCompra: '2026-02-30' }), HOY);
  assert.equal(r.tienda, 'Mercadona', 'toma la forma de la lista');
  assert.equal(r.fechaCompra, '2026-12-04');
  r = validarLectura(lectura([], { tienda: 'Frutería Pepa', fechaCompra: null }), HOY);
  assert.equal(r.tienda, 'Frutería Pepa');
  assert.equal(validarLectura(lectura([], { tienda: '' }), HOY).tienda, null);
  assert.equal(validarLectura(lectura([]), HOY).fechaCompra, '2026-12-03');
});

test('Tabla antes que Claude', () => {
  assert.deepEqual(proponerLinea(linea('Yogur de limón', { dias: 10 }), [], '2026-12-03'),
    { sitio: 'Nevera', dias: 21, fechaCaducidad: '2026-12-24', origen: 'tabla' });
});

test('lo aprendido antes que Claude', () => {
  const aprendidos = [nuevoPlazo({ nombre: 'Salmón ahumado', sitio: 'Nevera', dias: 7, origen: 'tu' })];
  assert.equal(proponerLinea(linea('Salmón ahumado', { dias: 20 }), aprendidos, '2026-12-03').fechaCaducidad, '2026-12-10');
});

test('Nombre legible', () => {
  assert.deepEqual(proponerLinea(linea('Pan de molde natural', { sitio: 'Despensa', dias: 10 }), [], '2026-12-03'),
    { sitio: 'Despensa', dias: 10, fechaCaducidad: '2026-12-13', origen: 'claude' });
});

test('Sin días', () => {
  assert.deepEqual(proponerLinea(linea('Lomo adobado', { sitio: null, dias: null }), [], '2026-12-03'),
    { sitio: 'Nevera', dias: null, fechaCaducidad: '', origen: null });
  assert.equal(proponerLinea(linea('Tofu', { sitio: 'Nevera', dias: null }), [], '2026-12-03').fechaCaducidad, '');
});
