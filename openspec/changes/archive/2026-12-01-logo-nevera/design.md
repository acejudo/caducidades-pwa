# Diseño: logo-nevera

## Contexto

La motivación está en `proposal.md` y el requisito en `specs/pwa-shell/spec.md`.

Estado actual:
- `src/img/icons/icon.svg` es el favicon (calendario con ✓). Los PNG (`icon-192.png`, `icon-512.png`, `icon-maskable-512.png` y `apple-touch-icon.png` de 180 px) se hicieron a mano en el setup, sin generador versionado.
- Los enlaza `manifest.json` (192, 512 y el *maskable*) e `index.html` (favicon SVG y `apple-touch-icon`). Los cinco están en `SHELL_FILES` de `src/sw.js`.
- El workflow de despliegue sustituye `CACHE_VERSION` por el SHA del commit, así que un despliegue con los mismos nombres de archivo ya hace que el Service Worker descargue los iconos nuevos.
- Los scripts sin dependencias ya controlan Chrome o Edge *headless* por tubería (`scripts/lib/cdp.mjs`). La búsqueda de la ruta del navegador está repetida en `probar-navegador.mjs` y `captura-app.mjs`.

El usuario aportó una imagen JPG de 1024 px con el logo dentro de un cuadro redondeado con borde, sombra y fondo gris. Sobre ella se redibujó la nevera en SVG, y el usuario aprobó el resultado (anexo).

## Objetivos / No objetivos

**Objetivos**
- Un único SVG como fuente de todos los iconos.
- PNG reproducibles con un comando.
- El logo se ve entero con cualquier máscara (cuadrado redondeado de iOS o círculo de Android).

**No objetivos**
- Cambiar el nombre de la app, el color de tema ni el manifest.
- Usar el logo dentro de la interfaz (Login, cabecera). Se puede valorar en otro cambio.
- Versionar la imagen JPG original: tiene marco y fondo propios, y el SVG la sustituye.

## Decisiones

### 1. Redibujar en SVG a sangre, en vez de recortar la imagen
- **Elegido:** el SVG del anexo como `src/img/icons/icon.svg`. Es un fondo azul degradado que llena los 512×512 y la nevera escalada un 18 % desde el centro. La nevera, con su trazo, queda dentro del círculo de radio 205 (el 40 % del lado) centrado: es la zona segura de los iconos *maskable*. Su punto más lejano está a unos 186 px del centro. La sombra elíptica de debajo llega a unos 224 px, pero es azul translúcido sobre el fondo azul: si se recorta, solo se pierde fondo.
- **Alternativa descartada: recortar el JPG.** Sus esquinas redondeadas y su borde dejarían un cuadro dentro del cuadro del sistema, y a 192 o 180 px se emborrona.

### 2. El mismo dibujo para el icono `any` y el `maskable`
- Como el dibujo ya respeta la zona segura, `icon-512.png` e `icon-maskable-512.png` son la misma imagen.
- **Alternativa descartada:** un icono `any` con la nevera más grande. Duplica el dibujo sin una diferencia apreciable.

### 3. Generar los PNG con Chrome *headless* desde un script sin dependencias
- **`scripts/lib/iconos.mjs`** (puro) exporta `ICONOS`:
  ```js
  [
    { archivo: 'icon-192.png', lado: 192 },
    { archivo: 'icon-512.png', lado: 512 },
    { archivo: 'icon-maskable-512.png', lado: 512 },
    { archivo: 'apple-touch-icon.png', lado: 180 },
  ]
  ```
  Lo usan el script y las pruebas, para que no se desincronicen.
- **`scripts/generar-iconos.mjs`:**
  - abre el navegador por tubería con `crearClienteCdp`;
  - por cada icono, fija el tamaño de la vista a `lado`×`lado` con `deviceScaleFactor: 1` y carga una página con el SVG como `<img>` a ese tamaño (fondo transparente);
  - lo captura en PNG con `Page.captureScreenshot` y lo escribe en `src/img/icons/`;
  - lee el SVG del disco y lo pasa como `data:` URL, así que no abre ningún servidor ni puerto.
- La búsqueda del navegador se saca a `scripts/lib/navegador.mjs` (`rutaNavegador()`, con la variable `CHROME` como primera opción). La usan los tres scripts.
- **Alternativa descartada:** la opción `--screenshot` de la línea de órdenes de Chrome. Da menos control sobre el tamaño exacto y la escala, y deja un perfil por ejecución.
- **Alternativa descartada:** un paquete de npm (sharp, resvg). El proyecto no admite dependencias.

### 4. Lector de PNG mínimo para las pruebas
- **`scripts/lib/png.mjs`** (puro, Node) con `leerPng(buffer)` → `{ ancho, alto, pixel(x, y) → [r, g, b, a] }`.
- Admite solo lo que genera Chrome: 8 bits, RGBA o RGB, sin entrelazado. Usa `node:zlib` (incluido en Node) y deshace los cinco filtros de fila de PNG.
- Lanza un error claro con cualquier otro formato, en vez de dar píxeles falsos.

### 5. Estrategia de pruebas
- **Node (`npm test`):**
  - **`tests/iconos.test.js`:**
    - **SVG:** `viewBox="0 0 512 512"`, primer elemento visible un `rect` de 512×512 (a sangre), degradado azul, sin `<script>`, atributos `on…` ni referencias externas, y menos de 4 KB.
    - **Archivos:** los de `ICONOS` coinciden con los que declaran `manifest.json` (con sus `sizes`) e `index.html` (`apple-touch-icon`), y con `SHELL_FILES`.
    - **"Icono a sangre":** cada PNG mide `lado`×`lado` y sus cuatro esquinas son opacas y azules (b > 200 y r < 140).
    - **"Recorte circular en Android":** en `icon-maskable-512.png`, todo píxel a más de 205 px del centro es fondo azul y opaco. Se muestrea cada 4 px.
    - **"Mismo logo en todos los iconos":** en cada PNG, el centro del cuerpo de la nevera es casi blanco (r, g, b > 200). Esto distingue el logo nuevo del calendario azul.
  - **`tests/scripts.test.js`:** `leerPng` con un PNG pequeño hecho en la propia prueba (`zlib.deflateSync`, con filtros distintos por fila), un formato no admitido lanza un error, y `ICONOS` contiene los cuatro archivos con sus lados.
- **Navegador:** no hace falta. Ninguna pantalla cambia.
- **Comprobación visual:** ejecutar `node scripts/generar-iconos.mjs` y revisar los PNG a su tamaño y con un recorte circular.
- **Manual (móvil):** el icono nuevo en Android tras desplegar, también en círculo si el lanzador lo recorta. En iOS, al reinstalar (la instalación en iOS sigue pendiente de `pulido-final`).

## Riesgos / Contrapartidas

- **[Riesgo]** Android tarda en actualizar el icono de una app ya instalada. → Normalmente se actualiza en un día. Si no, se desinstala y se vuelve a instalar (los datos están en Drive).
- **[Riesgo]** Chrome y Edge pueden suavizar los bordes de forma ligeramente distinta, y los PNG no salen idénticos byte a byte en cada máquina. → Las pruebas comprueban propiedades (tamaño, esquinas, zona segura, centro), no bytes exactos.
- **[Contrapartida]** A 48 px, los detalles de la ventana del congelador (pez, hoja y manzana) se reducen a una mancha de color. → Aceptado por el usuario: la silueta de la nevera es lo que se reconoce.

## Plan de despliegue

Un *push* a `main`. Los nombres de los iconos no cambian y la caché toma el SHA del commit, así que basta con abrir y cerrar la app una vez. Para volver atrás, se restauran los cinco archivos de `src/img/icons/` del commit anterior.

## Anexo: logo aprobado (`src/img/icons/icon.svg`)

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#6CB6FA"/>
      <stop offset="1" stop-color="#2F73EA"/>
    </linearGradient>
    <linearGradient id="cuerpo" x1="0" y1="0" x2="0.4" y2="1">
      <stop offset="0" stop-color="#FFFFFF"/>
      <stop offset="1" stop-color="#DCEBFC"/>
    </linearGradient>
  </defs>
  <rect width="512" height="512" fill="url(#fondo)"/>
  <!-- Nevera dentro de la zona segura de los iconos maskable (círculo de radio 205) -->
  <g transform="translate(256 256) scale(1.18) translate(-256 -256)">
  <ellipse cx="256" cy="402" rx="122" ry="12" fill="#1D4ED8" opacity="0.28"/>
  <rect x="170" y="112" width="172" height="284" rx="40" fill="url(#cuerpo)" stroke="#1F4E9C" stroke-width="8"/>
  <line x1="172" y1="214" x2="340" y2="214" stroke="#1F4E9C" stroke-width="8"/>
  <!-- tiradores -->
  <rect x="190" y="146" width="18" height="44" rx="9" fill="#93C5FD" stroke="#1F4E9C" stroke-width="5"/>
  <path d="M206 238 c-12 0 -16 10 -16 20 v42 c0 10 4 20 16 20" fill="none" stroke="#1F4E9C" stroke-width="20" stroke-linecap="round"/>
  <path d="M206 238 c-12 0 -16 10 -16 20 v42 c0 10 4 20 16 20" fill="none" stroke="#93C5FD" stroke-width="9" stroke-linecap="round"/>
  <!-- ventana del congelador con un pez, una hoja y una manzana -->
  <rect x="226" y="140" width="96" height="58" rx="10" fill="#DBEAFE" stroke="#60A5FA" stroke-width="5"/>
  <g fill="none" stroke="#1F4E9C" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">
    <path d="M238 176 c8 -10 22 -10 30 0 c-8 10 -22 10 -30 0z"/>
    <path d="M268 176 l8 -7 v14z"/>
  </g>
  <circle cx="245" cy="174" r="2.4" fill="#1F4E9C"/>
  <path d="M262 160 c2 -8 10 -12 16 -10 c-2 8 -9 12 -16 10z" fill="#4ADE80" stroke="#15803D" stroke-width="2.5"/>
  <circle cx="300" cy="178" r="13" fill="#4ADE80" stroke="#15803D" stroke-width="3"/>
  <path d="M300 165 v-6" stroke="#15803D" stroke-width="3" stroke-linecap="round"/>
  <path d="M301 162 c3 -6 9 -7 12 -5 c-3 5 -8 7 -12 5z" fill="#22C55E"/>
  </g>
</svg>
```
