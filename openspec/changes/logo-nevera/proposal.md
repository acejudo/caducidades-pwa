# Proposal

## Why

El logo actual (un calendario blanco con ✓ sobre azul) es genérico: es el icono de "calendario" de cualquier app y no dice que la app va de comida. El usuario ha elegido un logo nuevo: una nevera blanca sobre fondo azul degradado, con un pez, una hoja y una manzana en la ventana del congelador.

Además, los iconos PNG de hoy se hicieron a mano y no hay forma de regenerarlos: cambiar el logo obliga a rehacer cinco archivos sin una fuente común.

## What Changes

- **Logo nuevo:** la nevera sobre fondo azul degradado, redibujada en SVG a sangre (sin marco ni esquinas redondeadas propias: las pone el sistema) a partir de la imagen que aportó el usuario. El dibujo queda dentro de la zona segura de los iconos *maskable*, así que se ve entero aunque Android recorte el icono en círculo.
- **Una sola fuente:** `src/img/icons/icon.svg` es el logo. De él salen el icono de la pestaña (el propio SVG) y los PNG de la app instalada: 192 y 512 px, el *maskable* de 512 px y el `apple-touch-icon` de 180 px.
- **Script para regenerar los PNG:** `scripts/generar-iconos.mjs`, sin dependencias, pinta el SVG con Chrome o Edge *headless* a cada tamaño. Cambiar el logo en el futuro es editar el SVG y ejecutar el script.
- **Se mantiene:** los nombres y tamaños de los archivos, el manifest, `index.html` y la lista del *shell* del Service Worker. Como el nombre de la caché cambia en cada despliegue, el móvil descarga los iconos nuevos.

## Capabilities

### New Capabilities

### Modified Capabilities
- `pwa-shell`: requisito nuevo "Logo de la app": todos los iconos son el mismo logo, salen de un único SVG, ocupan el cuadro entero y respetan la zona segura del *maskable*.

## Impact

**Código:**
- `src/img/icons/icon.svg`: el logo nuevo.
- `src/img/icons/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` y `apple-touch-icon.png`: regenerados desde el SVG.
- `scripts/generar-iconos.mjs` (nuevo) y `scripts/lib/iconos.mjs` (nuevo, la lista de iconos y sus tamaños, que comparten el script y las pruebas).
- `docs/DESIGN.md` y `README.md`: el logo y cómo regenerar los iconos.

**Pruebas:** `tests/iconos.test.js` (nuevo, en Node).

**Sin cambios** en el manifest, `index.html`, `src/sw.js`, la CSP, el modelo ni las dependencias.

**Instalaciones existentes:** Android actualiza el icono de la app instalada por su cuenta (puede tardar hasta un día). En iOS hay que quitarla de la pantalla de inicio y volver a añadirla.
