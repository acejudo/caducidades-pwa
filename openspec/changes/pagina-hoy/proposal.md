# Propuesta

## Why

Al abrir la app se ve la lista entera, y hay que buscar en ella qué caduca cada día. Los productos caducados se acumulan porque nada invita a decidir qué hacer con ellos.

## What Changes

- Página nueva **«Hoy»**, la primera pestaña del inicio y la que se abre al entrar: `Hoy | Caducidades | Compra · N`.
- **Pregunta por los caducados**, arriba: salen marcados, se desmarcan los que se quieren conservar y se eliminan los demás con una sola confirmación. Lo conservado se vuelve a preguntar al día siguiente.
- **Tira de 7 días** desde hoy, con cuántos productos caducan cada día y el color de su urgencia. Tocar un día muestra solo ese día, y las flechas pasan de semana.
- Debajo, **los productos agrupados por día**, con su sitio. Tocar uno abre su Detalle.
- Si no caduca nada, la página lo dice e indica qué es lo siguiente.
- El **aviso rojo del Listado desaparece**: lo sustituye «Hoy». Su interruptor de Ajustes pasa a activar o desactivar la pregunta por los caducados y conserva el valor elegido.
- La app ya instalada también se abre en «Hoy», aunque guarde la dirección de inicio anterior.

Fuera de este cambio: el calendario de mes completo, las notificaciones del sistema, eliminar desde la lista por días (se hace desde el Detalle o en Caducidades) y sincronizar lo conservado entre móviles. Guardar o eliminar un producto sigue llevando a Caducidades, como ahora.

## Capabilities

### New Capabilities

- `today-page`: la página «Hoy», con la tira de 7 días, los productos por día y sus estados vacíos, de carga y de error.

### Modified Capabilities

- `expiry-alerts`: la pregunta diaria por los caducados sustituye al aviso del Listado y cambia lo que controla la preferencia de Ajustes.
- `app-navigation`: ruta de Hoy, ruta por defecto, tres pestañas y apertura de la app instalada.
- `user-auth`: tras entrar, y con la sesión recordada, se muestra Hoy.
- `sync-status`: el icono de la cabecera y el aviso de cambios sin sincronizar salen también en Hoy.
- `ui-feedback`: el aviso breve tras eliminar varios y el indicador de carga valen también en Hoy.

## Impact

- Código nuevo: `src/js/hoy.js` (pantalla), `src/js/calendario.js` (lógica pura), `src/js/pregunta-caducados.js` y `src/js/menu-anadir.js` (sale de `listado.js`), los cuatro en `SHELL_FILES` de `src/sw.js`.
- Código que cambia: `app.js`, `ui.js`, `router.js`, `pestanas-inicio.js`, `avisos.js`, `listado.js`, `productos.js`, `styles.css` y `src/manifest.json`.
- Datos: sin cambios en los productos, en IndexedDB ni en los archivos de Drive. Lo conservado se guarda en `localStorage`, en cada móvil.
- Documentación: `docs/SPEC.md`, `docs/DESIGN.md` y `README.md`.
