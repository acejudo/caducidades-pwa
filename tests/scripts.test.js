// Pruebas de las utilidades puras de los scripts de desarrollo (scripts/lib/). Solo se
// importa scripts/lib/: los scripts completos arrancan servidores y navegadores.
// endurecimiento-seguridad, design.md §7.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const servir = await import('../scripts/lib/servir.mjs').catch(() => ({}));
const cdp = await import('../scripts/lib/cdp.mjs').catch(() => ({}));

const RAIZ = join(tmpdir(), 'repo-falso');
const resolver = (pathname, permitidas = ['src', 'tests']) => servir.resolverArchivo?.({ raiz: RAIZ, permitidas, pathname });

describe('resolverArchivo', () => {
  test('niega .git, archivos con punto y salidas de la raíz', () => {
    assert.equal(typeof servir.resolverArchivo, 'function');
    for (const ruta of ['/.git/config', '/src/.env', '/tests/.claude/x', '/../x', '/%2e%2e/x', '/src/..%5c..%5cx', '/src\\..\\..\\x']) {
      assert.equal(resolver(ruta), null, ruta);
    }
  });

  test('niega lo que no está en las carpetas permitidas', () => {
    assert.equal(resolver('/docs/security/REPORT.md'), null);
    assert.equal(resolver('/package.json'), null);
    assert.equal(resolver('/'), null);
  });

  test('una URL mal codificada no lanza: null', () => {
    assert.equal(resolver('/src/%E0%A4%A'), null);
  });

  test('acepta src y tests, y añade index.html a las carpetas', () => {
    assert.equal(resolver('/tests/navegador/'), join(RAIZ, 'tests', 'navegador', 'index.html'));
    assert.equal(resolver('/src/js/app.js'), join(RAIZ, 'src', 'js', 'app.js'));
    assert.equal(resolver('/src/img/caf%C3%A9.svg'), join(RAIZ, 'src', 'img', 'café.svg'));
  });

  test('sin carpetas permitidas, sirve toda la raíz (salvo lo que empieza por punto)', () => {
    assert.equal(resolver('/js/app.js', null), join(RAIZ, 'js', 'app.js'));
    assert.equal(resolver('/', null), join(RAIZ, 'index.html'));
    assert.equal(resolver('/.well-known/x', null), null);
  });
});

describe('separarMensajes (CDP por tubería)', () => {
  test('un mensaje partido en dos trozos', () => {
    assert.equal(typeof cdp.separarMensajes, 'function');
    const primero = cdp.separarMensajes('', '{"id":1,"res');
    assert.deepEqual(primero.mensajes, []);
    const segundo = cdp.separarMensajes(primero.resto, 'ult":{}}\0');
    assert.deepEqual(segundo.mensajes, [{ id: 1, result: {} }]);
    assert.equal(segundo.resto, '');
  });

  test('dos mensajes en un trozo y un resto sin terminar', () => {
    const { mensajes, resto } = cdp.separarMensajes('', '{"id":1}\0{"id":2}\0{"id"');
    assert.deepEqual(mensajes, [{ id: 1 }, { id: 2 }]);
    assert.equal(resto, '{"id"');
  });
});

// ---------- Iconos (logo-nevera) ----------

const png = await import('../scripts/lib/png.mjs').catch(() => ({}));
const iconos = await import('../scripts/lib/iconos.mjs').catch(() => ({}));
const zlib = await import('node:zlib');

// PNG mínimo hecho a mano: `filas` son [filtro, ...bytes] ya filtrados.
function hacerPng({ ancho, alto, tipoColor = 6, bits = 8, entrelazado = 0, filas }) {
  const crc = (buf) => {
    let c = ~0;
    for (const b of buf) {
      c ^= b;
      for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xEDB88320 & -(c & 1));
    }
    return ~c >>> 0;
  };
  const trozo = (tipo, datos) => {
    const cab = Buffer.alloc(8);
    cab.writeUInt32BE(datos.length, 0);
    cab.write(tipo, 4, 'ascii');
    const fin = Buffer.alloc(4);
    fin.writeUInt32BE(crc(Buffer.concat([cab.subarray(4), datos])), 0);
    return Buffer.concat([cab, datos, fin]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(ancho, 0);
  ihdr.writeUInt32BE(alto, 4);
  ihdr[8] = bits;
  ihdr[9] = tipoColor;
  ihdr[12] = entrelazado;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    trozo('IHDR', ihdr),
    trozo('IDAT', zlib.deflateSync(Buffer.from(filas.flat()))),
    trozo('IEND', Buffer.alloc(0)),
  ]);
}

describe('leerPng', () => {
  test('RGBA con filtros None, Sub y Up', () => {
    assert.equal(typeof png.leerPng, 'function');
    // Fila 0 (None): rojo, verde, azul. Fila 1 (Sub): cada píxel suma el anterior.
    // Fila 2 (Up): suma el de arriba.
    const imagen = png.leerPng(hacerPng({
      ancho: 3,
      alto: 3,
      filas: [
        [0, 255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255],
        [1, 10, 20, 30, 255, 1, 1, 1, 0, 1, 1, 1, 0],
        [2, 0, 0, 0, 0, 5, 5, 5, 0, 0, 0, 0, 0],
      ],
    }));
    assert.equal(imagen.ancho, 3);
    assert.equal(imagen.alto, 3);
    assert.deepEqual(imagen.pixel(0, 0), [255, 0, 0, 255]);
    assert.deepEqual(imagen.pixel(2, 0), [0, 0, 255, 255]);
    assert.deepEqual(imagen.pixel(0, 1), [10, 20, 30, 255]);
    assert.deepEqual(imagen.pixel(2, 1), [12, 22, 32, 255]);
    assert.deepEqual(imagen.pixel(1, 2), [16, 26, 36, 255]);
  });

  test('filtros Average y Paeth', () => {
    const imagen = png.leerPng(hacerPng({
      ancho: 2,
      alto: 2,
      tipoColor: 2,
      filas: [
        [0, 100, 100, 100, 50, 60, 70],
        // Average: (izquierda + arriba) >> 1. Píxel 0: arriba 100 → 50 + 1. Píxel 1: (51+50)>>1 = 50 → +2.
        [3, 1, 1, 1, 2, 2, 2],
      ],
    }));
    assert.deepEqual(imagen.pixel(0, 1), [51, 51, 51, 255], 'RGB se lee con alfa 255');
    assert.deepEqual(imagen.pixel(1, 1), [52, 57, 62, 255]);
    const paeth = png.leerPng(hacerPng({
      ancho: 2,
      alto: 2,
      tipoColor: 0 + 2,
      filas: [
        [0, 10, 10, 10, 20, 20, 20],
        // Paeth del píxel 1: a=izq (13), b=arriba (20), c=arriba-izq (10) → p=23; elige b (20).
        [4, 3, 3, 3, 1, 1, 1],
      ],
    }));
    assert.deepEqual(paeth.pixel(0, 1), [13, 13, 13, 255]);
    assert.deepEqual(paeth.pixel(1, 1), [21, 21, 21, 255]);
  });

  test('formatos no admitidos lanzan un error claro', () => {
    const fila = [[0, 1, 2, 3, 4]];
    assert.throws(() => png.leerPng(hacerPng({ ancho: 1, alto: 1, entrelazado: 1, filas: fila })), /entrelazad/i);
    assert.throws(() => png.leerPng(hacerPng({ ancho: 1, alto: 1, bits: 16, filas: fila })), /bits/i);
    assert.throws(() => png.leerPng(hacerPng({ ancho: 1, alto: 1, tipoColor: 3, filas: [[0, 0]] })), /color/i);
    assert.throws(() => png.leerPng(Buffer.from('no es un png')), /PNG/);
  });
});

describe('ICONOS', () => {
  test('los cuatro PNG con su lado', () => {
    assert.deepEqual(iconos.ICONOS?.map(({ archivo, lado }) => [archivo, lado]), [
      ['icon-192.png', 192],
      ['icon-512.png', 512],
      ['icon-maskable-512.png', 512],
      ['apple-touch-icon.png', 180],
    ]);
  });
});
