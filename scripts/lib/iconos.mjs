// Iconos PNG de la app que se generan desde src/img/icons/icon.svg (logo-nevera). Los usan
// scripts/generar-iconos.mjs y las pruebas (tests/iconos.test.js), para que no se
// desincronicen. Los nombres y tamaños son los que declaran manifest.json e index.html.
export const ICONOS = Object.freeze([
  Object.freeze({ archivo: 'icon-192.png', lado: 192 }),
  Object.freeze({ archivo: 'icon-512.png', lado: 512 }),
  Object.freeze({ archivo: 'icon-maskable-512.png', lado: 512 }),
  Object.freeze({ archivo: 'apple-touch-icon.png', lado: 180 }),
]);
