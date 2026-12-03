# Propuesta: plazos-aprendidos

## Why

La tabla fija solo conoce unos veinte productos. Si el usuario dice una vez cuánto dura otro, la app debe recordarlo.

## What Changes

- Al guardar un alta con una fecha de caducidad puesta por el usuario, la app aprende siempre, sin preguntar, los días que dura ese nombre en ese sitio.
- Lo aprendido va antes que la tabla fija y vale para nombres más largos ("Salmón ahumado" sirve para "Salmón ahumado Norge").
- Ajustes tiene la fila "Plazos aprendidos (N)", que abre una pantalla para verlos, añadirlos, editarlos y borrarlos.
- Los plazos se guardan en el dispositivo y se comparten por Drive en `plazos.json`, en la carpeta de la lista.
- Funciona sin conexión.

## Capabilities

### New Capabilities

- `learned-shelf-life`: aprender, guardar, gestionar y compartir plazos.

### Modified Capabilities

- `shelf-life`: lo aprendido va antes que la tabla fija.
- `product-storage`: almacén de plazos y versión 3.
- `drive-sync`: archivo de plazos.
- `app-navigation`: ruta de la pantalla.
- `ui-theme`: fila nueva en Ajustes.

## Impact

- Código: módulos nuevos `aprendidos.js` (puro) y `plazos-aprendidos.js` (pantalla); `plazos.js`, `storage.js`, `sincronizacion.js`, `drive.js`, `sincronizador.js`, `formulario.js`, `ajustes.js`, `ui.js`, `app.js`, `constantes.js`, `sw.js` y `styles.css`.
- El modelo de producto y `caducidades.json` no cambian.
- Documentación: `docs/SPEC.md` y `docs/DESIGN.md`.
