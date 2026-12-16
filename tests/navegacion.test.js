// Pruebas estáticas de la navegación (app-navigation): sin barra inferior y Ajustes como
// pantalla secundaria de Listado. Leen el código: app.js importa config.js y no se puede
// cargar en Node.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), 'utf8');
const app = leer('src/js/app.js');
const ui = leer('src/js/ui.js');
const indice = leer('src/index.html');
const estilos = leer('src/css/styles.css');

// Opciones con las que se registra una ruta en app.js: registrar('/ruta', { ... }).
function opcionesDe(ruta) {
  const linea = app.split(/\r?\n/).find((l) => l.includes(`registrar('${ruta}',`));
  assert.ok(linea, `no se registra ${ruta}`);
  return linea;
}

describe('app-navigation: sin barra inferior', () => {
  test('Sin barra inferior', () => {
    assert.ok(!indice.includes('nav-inferior'), 'index.html no tiene la barra');
    assert.ok(!app.includes('mostrarNav'), 'ninguna ruta pide la barra');
    assert.ok(!/pintarNav|nav-inferior|app--con-nav/.test(ui), 'ui.js no la pinta');
    assert.ok(!/nav-inferior|app--con-nav|--alto-nav/.test(estilos), 'sin estilos de la barra');
  });

  test('Volver de Ajustes', () => {
    assert.match(opcionesDe('/ajustes'), /padre: '\/listado'/);
  });

  test('Sin flecha en pantallas principales', () => {
    assert.doesNotMatch(opcionesDe('/listado'), /padre:/);
    assert.doesNotMatch(opcionesDe('/login'), /padre:/);
  });
});

test('Ruta de Plazos aprendidos', () => {
  assert.match(opcionesDe('/ajustes/plazos'), /titulo: 'Plazos aprendidos', padre: '\/ajustes'/);
});

test('Abrir y volver de la clave', () => {
  assert.match(opcionesDe('/ajustes/clave'), /titulo: 'Clave de Claude', padre: '\/ajustes'/);
});

test('Abrir y volver del ticket', () => {
  assert.match(opcionesDe('/ticket'), /titulo: 'Leer ticket', padre: '\/listado'/);
});

test('cada ruta usa una pantalla que existe', () => {
  const usadas = [...new Set([...app.matchAll(/render: pantallas\.(\w+)/g)].map((m) => m[1]))];
  const bloque = ui.slice(ui.indexOf('export const pantallas = {'));
  const definidas = [...bloque.matchAll(/^ {2}(\w+): /gm)].map((m) => m[1]);
  assert.ok(usadas.length > 5);
  for (const nombre of usadas) assert.ok(definidas.includes(nombre), `ui.js no define pantallas.${nombre}`);
});

// ---------- Compra (lista-compra) ----------

test('Acceso directo a Compra', () => {
  const opciones = opcionesDe('/compra');
  assert.match(opciones, /titulo: 'Compra'/);
  assert.match(opciones, /render: pantallas\.compra/);
  assert.doesNotMatch(opciones, /padre:/, 'es una pantalla de inicio, sin flecha');
  assert.ok(app.indexOf("registrar('/compra',") < app.indexOf("registrar('/producto/:id',"), 'antes de las rutas con parámetro');
});

test('Compra sin sesión', () => {
  // El guardián manda a Login cualquier ruta que no sea Login cuando no hay sesión.
  assert.match(app, /return path === '\/login' \? true : '\/login';/);
});

test('Icono en Compra', () => {
  assert.match(opcionesDe('/compra'), /mostrarSincronizacion: true/);
  assert.match(ui, /if \(ruta\.mostrarSincronizacion\)/);
});

test('Abrir Ajustes desde Compra: la flecha vuelve por el historial', () => {
  // Ajustes conserva su padre; con historial dentro de la app, volver() usa history.back().
  assert.match(opcionesDe('/ajustes'), /padre: '\/listado'/);
  assert.match(leer('src/js/router.js'), /if \(profundidad > 0\) \{\s*history\.back\(\);/);
});
