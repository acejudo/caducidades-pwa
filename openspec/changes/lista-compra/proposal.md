# Propuesta: lista-compra

## Why

Hoy la app solo sabe lo que ya está en casa. Falta un sitio común donde cada uno apunte lo que hay que comprar y que el otro lo vea en su móvil, también en la tienda y sin conexión.

## What Changes

- El inicio tiene dos pestañas en la cabecera, «Caducidades» y «Compra · N», donde N es lo que falta por comprar. Cada una tiene su ruta (`#/listado` y `#/compra`).
- La pantalla Compra tiene un campo para añadir (nombre obligatorio y cantidad opcional en texto libre) y dos secciones: «Por comprar» y «Comprado».
- Tocar un producto lo pasa a «Comprado» (tachado), y tocarlo otra vez lo devuelve. «Vaciar» borra lo comprado tras confirmar. Deslizar una fila la borra.
- Cada producto guarda quién lo añadió y muestra «Añadido por ti» o la parte del email de la otra persona antes de la @.
- No se puede repetir un nombre que ya está en «Por comprar». Se avisa con «Ya está en la lista».
- La lista se guarda en el dispositivo y se comparte por Drive en `compra.json`, en la carpeta de la lista. Usa la misma fusión, los mismos topes y las mismas comprobaciones de dueño que los plazos.
- Fuera de este cambio: pasar lo comprado a la nevera y las sugerencias de reposición.

## Capabilities

### New Capabilities

- `shopping-list`: los productos de la lista de la compra, la pantalla Compra y su comportamiento.

### Modified Capabilities

- `app-navigation`: ruta `#/compra`, pestañas del inicio y acceso a Ajustes también desde Compra.
- `product-storage`: almacén de la lista de la compra y versión 4 de la base de datos.
- `drive-sync`: archivo `compra.json`, su fusión, sus límites y su fallo.
- `sync-status`: el icono de sincronización también está en la cabecera de Compra.

## Impact

- Código: módulos nuevos `compra.js` (puro: validación, orden y nombres repetidos), `pantalla-compra.js` (pantalla) y `pestanas-inicio.js` (las dos pestañas); cambios en `storage.js`, `sincronizacion.js`, `drive.js`, `sincronizador.js`, `listado.js`, `ui.js`, `app.js`, `constantes.js`, `sw.js` y `styles.css`.
- El modelo de producto, `caducidades.json` y `plazos.json` no cambian. Una versión anterior de la app ignora `compra.json`.
- IndexedDB pasa a la versión 4.
- Documentación: `docs/SPEC.md` y `docs/DESIGN.md`.
