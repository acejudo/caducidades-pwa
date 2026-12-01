// Pruebas del catálogo de fotos predeterminadas (src/js/fotos.js) y de sus SVG.
// Spec: openspec/specs/product-photos.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

// Import tolerante: si el módulo aún no existe, cada prueba falla por separado (rojo).
const fotos = await import('../src/js/fotos.js').catch((error) => {
  console.error(`No se pudo cargar fotos.js: ${error.message}`);
  return {};
});
const { FOTOS_PREDETERMINADAS, buscarFoto, urlFoto, filtrarFotos, fotoDeProducto } = fotos;

const IDS_SPEC = ['yogur', 'leche', 'pollo', 'queso', 'huevos', 'salmon', 'manzana', 'platano', 'tomate', 'pan', 'arroz', 'generico'];

const ids = (lista) => lista.map((foto) => foto.id);

describe('Catálogo de fotos predeterminadas', () => {
  test('Ids de la SPEC', () => {
    const todos = ids(FOTOS_PREDETERMINADAS);
    for (const id of IDS_SPEC) assert.ok(todos.includes(id), `falta ${id}`);
    assert.equal(new Set(todos).size, todos.length, 'hay ids repetidos');
    for (const id of todos) assert.match(id, /^[a-z]+$/);
    assert.equal(todos.at(-1), 'generico');
    assert.ok(Object.isFrozen(FOTOS_PREDETERMINADAS));
  });

  test('Nombres en español', () => {
    assert.equal(buscarFoto('salmon').nombre, 'Salmón');
    assert.equal(buscarFoto('platano').nombre, 'Plátano');
    assert.equal(buscarFoto('generico').nombre, 'Genérico');
  });

  test('buscarFoto devuelve null con un id desconocido', () => {
    assert.equal(buscarFoto('kiwi'), null);
    assert.equal(buscarFoto(null), null);
  });

  test('urlFoto apunta al SVG de la foto', () => {
    assert.match(urlFoto('leche'), /\/img\/predeterminadas\/leche\.svg$/);
  });
});

describe('Foto de un producto', () => {
  test('Foto predeterminada conocida', () => {
    const foto = fotoDeProducto({ foto: { tipo: 'predeterminada', valor: 'leche' } });
    assert.equal(foto.id, 'leche');
    assert.equal(foto.nombre, 'Leche');
    assert.equal(foto.url, urlFoto('leche'));
  });

  test('Id desconocido', () => {
    assert.equal(fotoDeProducto({ foto: { tipo: 'predeterminada', valor: 'kiwi' } }), null);
  });

  test('Foto predeterminada: tipo', () => {
    assert.equal(fotoDeProducto({ foto: { tipo: 'predeterminada', valor: 'leche' } }).tipo, 'predeterminada');
  });

  test('Foto real en el dispositivo', () => {
    const nombre = '3f2b8c1e-9a4d-4e6f-8b2a-1c5d7e9f0a3b.webp';
    assert.deepEqual(fotoDeProducto({ foto: { tipo: 'real', valor: nombre } }), { tipo: 'real', nombre });
  });

  test('Foto real con nombre no válido', () => {
    assert.equal(fotoDeProducto({ foto: { tipo: 'real', valor: 'abc.jpg' } }), null);
    assert.equal(fotoDeProducto({ foto: { tipo: 'real', valor: '../caducidades.json' } }), null);
  });

  test('Sin foto', () => {
    assert.equal(fotoDeProducto({ foto: { tipo: 'ninguna', valor: null } }), null);
    assert.equal(fotoDeProducto({}), null);
  });
});

describe('Búsqueda de fotos', () => {
  test('Buscar sin acento', () => {
    assert.deepEqual(ids(filtrarFotos('platano')), ['platano']);
  });

  test('Buscar parte del nombre', () => {
    const resultado = ids(filtrarFotos('LE'));
    assert.ok(resultado.includes('leche'));
    assert.ok(!resultado.includes('pan'));
    for (const id of resultado) assert.match(buscarFoto(id).nombre.toLowerCase(), /le/);
  });

  test('Sin coincidencias', () => {
    assert.deepEqual(filtrarFotos('zzz'), []);
  });

  test('Buscador vacío muestra todas', () => {
    assert.deepEqual(ids(filtrarFotos('')), ids(FOTOS_PREDETERMINADAS));
    assert.deepEqual(ids(filtrarFotos('   ')), ids(FOTOS_PREDETERMINADAS));
  });
});

describe('Archivos de las fotos predeterminadas', () => {
  test('cada foto del catálogo tiene un SVG ligero y sin contenido activo', () => {
    for (const { id } of FOTOS_PREDETERMINADAS) {
      const ruta = new URL(`../src/img/predeterminadas/${id}.svg`, import.meta.url);
      assert.ok(existsSync(ruta), `falta ${id}.svg`);
      const svg = readFileSync(ruta, 'utf8');
      assert.match(svg, /<svg[^>]*viewBox="0 0 96 96"/, `${id}.svg sin viewBox`);
      assert.doesNotMatch(svg, /<script|\son\w+=/i, `${id}.svg con contenido activo`);
      // Solo se permiten referencias internas (url(#degradado)); nada externo.
      assert.doesNotMatch(svg, /href=|url\((?!#)/i, `${id}.svg con referencias externas`);
      assert.ok(statSync(ruta).size < 4096, `${id}.svg pesa 4 KB o más`);
    }
  });
});

// ---------- Sugerencia de foto por el nombre (rediseno-alta-y-foto) ----------

describe('Sugerencia de foto por el nombre', () => {
  const sugerida = (nombre) => fotos.sugerirFoto?.(nombre)?.id ?? null;

  test('Palabra dentro del nombre', () => {
    assert.equal(sugerida('Pechuga de pollo'), 'pollo');
  });

  test('Plural y mayúsculas', () => {
    assert.equal(sugerida('TOMATES'), 'tomate');
    assert.equal(sugerida('Salmon ahumado'), 'salmon');
    assert.equal(sugerida('Huevos'), 'huevos');
    assert.equal(sugerida('YOGUR griego'), 'yogur');
    assert.equal(sugerida('Panes de molde'), 'pan');
  });

  test('Sin coincidencias parciales', () => {
    assert.equal(sugerida('Panceta'), null);
    assert.equal(sugerida('Lechuga'), 'lechuga');
  });

  test('Nombre sin sugerencia', () => {
    assert.equal(typeof fotos.sugerirFoto, 'function');
    assert.equal(sugerida('Kiwi'), null);
    assert.equal(sugerida('Genérico'), null);
    assert.equal(sugerida(''), null);
    assert.equal(sugerida('   '), null);
  });

  test('la primera palabra que coincide manda y los signos separan palabras', () => {
    assert.equal(sugerida('Zumo de tomate'), 'zumo');
    assert.equal(sugerida('Arroz,leche'), 'arroz');
  });

  test('devuelve la foto del catálogo', () => {
    assert.equal(fotos.sugerirFoto?.('Leche')?.nombre, 'Leche');
  });
});
