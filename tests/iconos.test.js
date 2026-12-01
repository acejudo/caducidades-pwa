// Pruebas del logo de la app (pwa-shell, "Logo de la app"; logo-nevera). Comprueban el SVG
// fuente y los PNG generados desde él con scripts/generar-iconos.mjs.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';

const { leerPng } = await import('../scripts/lib/png.mjs').catch(() => ({}));
const { ICONOS = [] } = await import('../scripts/lib/iconos.mjs').catch(() => ({}));

const ruta = (archivo) => new URL(`../src/img/icons/${archivo}`, import.meta.url);
const svg = readFileSync(ruta('icon.svg'), 'utf8');
const imagen = (archivo) => leerPng(readFileSync(ruta(archivo)));
const esFondoAzul = ([r, , b, a]) => a === 255 && b > 200 && r < 140;
const esCasiBlanco = ([r, g, b, a]) => a === 255 && r > 200 && g > 200 && b > 200;

describe('Logo de la app: SVG fuente', () => {
  test('a sangre, con degradado azul y sin contenido activo', () => {
    assert.match(svg, /<svg[^>]*viewBox="0 0 512 512"/);
    const primero = svg.replace(/<defs>[\s\S]*?<\/defs>/, '').match(/<(rect|path|circle|ellipse|g)\b[^>]*>/)?.[0] ?? '';
    assert.match(primero, /^<rect\b/, 'el primer elemento visible es el fondo');
    assert.match(primero, /width="512"/);
    assert.match(primero, /height="512"/);
    assert.doesNotMatch(primero, /\b(x|y|rx)="[^0"]/, 'sin desplazamiento ni esquinas redondeadas');
    assert.match(svg, /<linearGradient/, 'fondo en degradado');
    assert.doesNotMatch(svg, /<script|\son\w+=/i);
    assert.doesNotMatch(svg, /href=|url\((?!#)/i, 'sin referencias externas');
    assert.ok(statSync(ruta('icon.svg')).size < 4096, 'menos de 4 KB');
  });
});

describe('Logo de la app: archivos declarados', () => {
  test('ICONOS coincide con manifest.json, index.html y el shell del Service Worker', () => {
    const manifest = JSON.parse(readFileSync(new URL('../src/manifest.json', import.meta.url), 'utf8'));
    const html = readFileSync(new URL('../src/index.html', import.meta.url), 'utf8');
    const sw = readFileSync(new URL('../src/sw.js', import.meta.url), 'utf8');
    const lado = (archivo) => ICONOS.find((i) => i.archivo === archivo)?.lado;
    for (const icono of manifest.icons) {
      const archivo = icono.src.replace('img/icons/', '');
      assert.equal(`${lado(archivo)}x${lado(archivo)}`, icono.sizes, archivo);
    }
    assert.ok(manifest.icons.some((i) => i.purpose === 'maskable' && i.src.endsWith('icon-maskable-512.png')));
    assert.match(html, /rel="apple-touch-icon" href="img\/icons\/apple-touch-icon.png"/);
    assert.equal(lado('apple-touch-icon.png'), 180);
    assert.match(html, /rel="icon" type="image\/svg\+xml" href="img\/icons\/icon.svg"/);
    for (const archivo of ['icon.svg', ...ICONOS.map((i) => i.archivo)]) {
      assert.ok(sw.includes(`'./img/icons/${archivo}'`), `${archivo} en SHELL_FILES`);
    }
  });
});

describe('Logo de la app: PNG', () => {
  test('Icono a sangre', () => {
    assert.equal(ICONOS.length, 4);
    for (const { archivo, lado } of ICONOS) {
      const png = imagen(archivo);
      assert.equal(png.ancho, lado, `${archivo}: ancho`);
      assert.equal(png.alto, lado, `${archivo}: alto`);
      for (const [x, y] of [[0, 0], [lado - 1, 0], [0, lado - 1], [lado - 1, lado - 1]]) {
        assert.ok(esFondoAzul(png.pixel(x, y)), `${archivo}: esquina ${x},${y} = ${png.pixel(x, y)}`);
      }
    }
  });

  test('Recorte circular en Android', () => {
    const png = imagen('icon-maskable-512.png');
    const radio = 0.4 * 512;
    for (let y = 0; y < 512; y += 4) {
      for (let x = 0; x < 512; x += 4) {
        if (Math.hypot(x + 0.5 - 256, y + 0.5 - 256) <= radio) continue;
        assert.ok(esFondoAzul(png.pixel(x, y)), `fuera de la zona segura en ${x},${y}: ${png.pixel(x, y)}`);
      }
    }
  });

  test('Mismo logo en todos los iconos', () => {
    assert.ok(ICONOS.length > 0);
    for (const { archivo, lado } of ICONOS) {
      const centro = Math.floor(lado / 2);
      assert.ok(esCasiBlanco(imagen(archivo).pixel(centro, centro)), `${archivo}: el centro es el cuerpo de la nevera`);
    }
  });
});
