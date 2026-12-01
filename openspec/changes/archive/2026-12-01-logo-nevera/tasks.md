# Tareas

## 1. Lector de PNG y lista de iconos (Node)

- [x] 1.1 Rojo: en `tests/scripts.test.js`, verificar que fallan con `npm test`:
  - `leerPng` lee el ancho, el alto y los píxeles de un PNG RGBA de 3×2 hecho en la propia prueba (`zlib.deflateSync`, con un filtro distinto en cada fila: None, Sub, Up, Average y Paeth en otro de 5×1), y también uno RGB;
  - un PNG entrelazado, de 16 bits o con paleta lanza un error claro;
  - `ICONOS` contiene `icon-192.png` (192), `icon-512.png` (512), `icon-maskable-512.png` (512) y `apple-touch-icon.png` (180).
- [x] 1.2 Verde (design §3 y §4): `scripts/lib/png.mjs` (`leerPng`) y `scripts/lib/iconos.mjs` (`ICONOS`). Verificar con `npm test` en verde.

## 2. Logo nuevo y PNG regenerados

- [x] 2.1 Rojo: `tests/iconos.test.js`, con el nombre de los escenarios de la spec. Verificar que fallan con `npm test` sobre los iconos actuales:
  - **SVG:** `viewBox="0 0 512 512"`, primer elemento visible un `rect` de 512×512, degradado azul, sin `<script>`, atributos `on…` ni `href` externos, y menos de 4 KB;
  - **archivos:** los de `ICONOS` coinciden con los que declaran `manifest.json` (con sus `sizes` y uno `maskable`) e `index.html` (`apple-touch-icon`), y están en `SHELL_FILES`;
  - **"Icono a sangre":** cada PNG mide `lado`×`lado` y sus cuatro esquinas son opacas y azules;
  - **"Recorte circular en Android":** en `icon-maskable-512.png`, todo píxel a más de 205 px del centro (muestreo cada 4 px) es azul y opaco;
  - **"Mismo logo en todos los iconos":** el centro de cada PNG es casi blanco (el cuerpo de la nevera).
- [x] 2.2 Verde (design §1 y §3):
  - extraer la búsqueda del navegador a `scripts/lib/navegador.mjs` y usarla en `probar-navegador.mjs` y `captura-app.mjs`, que deben seguir funcionando (`npm run test:navegador` en verde y una captura de prueba);
  - copiar el SVG del anexo del diseño a `src/img/icons/icon.svg`;
  - escribir `scripts/generar-iconos.mjs`;
  - ejecutar `node scripts/generar-iconos.mjs` para regenerar los cuatro PNG.

  Verificar con `npm test` en verde.
- [x] 2.3 "Regenerar los iconos": ejecutar el script dos veces seguidas y comprobar que los PNG siguen pasando las pruebas y no cambian de tamaño ni de nombre (`git status` solo muestra los cuatro PNG y el SVG). Revisar los PNG a su tamaño y con un recorte circular (captura en el scratchpad), y comparar con el logo aprobado.
- [x] 2.4 Documentación:
  - `docs/DESIGN.md`: el logo (nevera blanca sobre azul degradado, a sangre, dentro de la zona segura);
  - `README.md`: el script en la lista de `scripts/` y cómo regenerar los iconos al cambiar `icon.svg`.

## 3. Verificación final y despliegue

- [x] 3.1 Verificación final: `npm test` y `npm run test:navegador` en verde.
- [x] 3.2 Antes del *commit*: repasar el diff con la regla de `CLAUDE.md` y comprobar que la carpeta del cambio va en el mismo *push* que el código.
- [x] 3.3 Manual (usuario), tras desplegar en `main`:
  - la pestaña del navegador muestra la nevera;
  - en Android, el icono de la app instalada pasa a ser la nevera (puede tardar hasta un día; si no, desinstalar e instalar) y se ve entera con la forma del lanzador;
  - en iOS se comprueba al instalar o reinstalar la app (pendiente de `pulido-final`).

## Seguimiento del flujo

- Archivar con `/opsx:archive` cuando todas las tareas estén hechas y actualizar la tabla de `CLAUDE.local.md`.
