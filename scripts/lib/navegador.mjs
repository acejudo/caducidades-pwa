// Ruta de Chrome o Edge para los scripts que lo controlan en modo headless
// (probar-navegador.mjs, captura-app.mjs y generar-iconos.mjs). La variable de entorno
// CHROME manda sobre las rutas habituales de Windows, macOS y Linux.
import { existsSync } from 'node:fs';
import { join } from 'node:path';

export function rutasNavegador(entorno = process.env) {
  const { PROGRAMFILES, LOCALAPPDATA } = entorno;
  const programFilesX86 = entorno['PROGRAMFILES(X86)'];
  return [
    entorno.CHROME,
    PROGRAMFILES && join(PROGRAMFILES, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    programFilesX86 && join(programFilesX86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    LOCALAPPDATA && join(LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe'),
    programFilesX86 && join(programFilesX86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    PROGRAMFILES && join(PROGRAMFILES, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    '/usr/bin/google-chrome',
    '/usr/bin/google-chrome-stable',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/microsoft-edge',
  ].filter(Boolean);
}

// La primera ruta que existe, o null.
export function rutaNavegador(entorno = process.env) {
  return rutasNavegador(entorno).find((ruta) => existsSync(ruta)) ?? null;
}
