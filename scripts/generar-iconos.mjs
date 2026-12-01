#!/usr/bin/env node
// Genera los iconos PNG de la app desde el logo (src/img/icons/icon.svg), sin
// dependencias: pinta el SVG en Chrome o Edge headless a cada tamaño de
// scripts/lib/iconos.mjs y lo guarda en src/img/icons/ (pwa-shell, "Logo de la app").
//
//   node scripts/generar-iconos.mjs
//
// Al cambiar el logo: editar icon.svg, ejecutar este script y `npm test` (tests/iconos.test.js
// comprueba los PNG). El SVG se pasa como data: URL, así que no se abre ningún servidor, y
// el navegador se controla por tubería, sin puerto de depuración.

import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crearClienteCdp } from './lib/cdp.mjs';
import { rutaNavegador } from './lib/navegador.mjs';
import { ICONOS } from './lib/iconos.mjs';

const CARPETA = fileURLToPath(new URL('../src/img/icons/', import.meta.url));
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

const navegador = rutaNavegador();
if (!navegador) {
  console.error('No se encontró Chrome ni Edge. Indica la ruta en la variable CHROME.');
  process.exit(1);
}

const svg = readFileSync(join(CARPETA, 'icon.svg'));
const urlSvg = `data:image/svg+xml;base64,${svg.toString('base64')}`;
// Página con el SVG a todo el tamaño de la vista, sin márgenes y con fondo transparente.
const pagina = (lado) => `data:text/html;base64,${Buffer.from(
  `<!doctype html><html><head><style>html,body{margin:0;background:transparent}img{display:block}</style></head>`
  + `<body><img src="${urlSvg}" width="${lado}" height="${lado}" alt=""></body></html>`,
).toString('base64')}`;

const perfil = mkdtempSync(join(tmpdir(), 'caducidades-iconos-'));
const proceso = spawn(navegador, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  `--user-data-dir=${perfil}`, '--remote-debugging-pipe', 'about:blank'], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });
proceso.stdio[3].on('error', () => {});

let terminando = false;
async function terminar(codigo) {
  if (terminando) return;
  terminando = true;
  proceso.kill();
  await pausa(500);
  try { rmSync(perfil, { recursive: true, force: true }); } catch { /* el navegador puede tardar en soltarlo */ }
  process.exit(codigo);
}
process.on('SIGINT', () => terminar(130));
setTimeout(() => {
  console.error('La generación de los iconos tardó demasiado.');
  terminar(1);
}, 60_000).unref();

const cliente = crearClienteCdp(proceso);
let codigo = 1;
try {
  let destino;
  for (let i = 0; i < 50 && !destino; i++) {
    const { result } = await cliente.enviar('Target.getTargets');
    destino = result?.targetInfos?.find((t) => t.type === 'page');
    if (!destino) await pausa(200);
  }
  if (!destino) throw new Error('El navegador no respondió por el protocolo de DevTools.');
  const { result: { sessionId } } = await cliente.enviar('Target.attachToTarget', { targetId: destino.targetId, flatten: true });
  const cdp = async (method, params = {}) => {
    const respuesta = await cliente.enviar(method, params, sessionId);
    if (respuesta.error) throw new Error(`${method}: ${respuesta.error.message}`);
    return respuesta.result;
  };
  const evaluar = async (expresion) => (await cdp('Runtime.evaluate', { expression: expresion, awaitPromise: true, returnByValue: true }))?.result?.value;

  await cdp('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (const { archivo, lado } of ICONOS) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: lado, height: lado, deviceScaleFactor: 1, mobile: false });
    await cdp('Page.navigate', { url: pagina(lado) });
    let lista = false;
    for (let i = 0; i < 50 && !lista; i++) {
      await pausa(100);
      lista = await evaluar('document.readyState === "complete" && document.images[0]?.complete && document.images[0].naturalWidth > 0');
    }
    if (!lista) throw new Error(`No se pudo pintar el logo a ${lado} px.`);
    const { data } = await cdp('Page.captureScreenshot', {
      format: 'png',
      clip: { x: 0, y: 0, width: lado, height: lado, scale: 1 },
    });
    writeFileSync(join(CARPETA, archivo), Buffer.from(data, 'base64'));
    console.log(`${archivo} (${lado}×${lado})`);
  }
  codigo = 0;
} catch (error) {
  console.error(error.message);
} finally {
  await terminar(codigo);
}
