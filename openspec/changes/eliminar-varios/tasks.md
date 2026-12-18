# Tareas

## 1. Lógica de la selección (Node)

- [x] 1.1 Rojo: `tests/seleccion.test.js` con "Marcar y desmarcar", "Marcar los caducados", "Desmarcar la sección", "Completar la sección a mano", "Buscar con productos marcados" y "Todos con una búsqueda", comprobando también que no se modifica el `Set` recibido; `seleccion.js` en `SHELL_FILES` (`tests/sw.test.js`). Verificar que fallan con `npm test`.
- [x] 1.2 Verde (design §1): `src/js/seleccion.js` y `src/sw.js`. Verificar con `npm test` en verde.

## 2. Baja de varios (navegador)

- [x] 2.1 Rojo: en `tests/navegador/storage.test.js`, "Baja de varios a la vez", "Fallo a mitad de la baja", "Productos ya eliminados" y "Nada que eliminar". Verificar que fallan con `npm run test:navegador`.
- [x] 2.2 Verde (design §5): `eliminarProductos` en `storage.js`, con la función interna compartida con `borrarArticulos` y `eliminarProducto`. Verificar con `npm run test:navegador` en verde, incluidas las pruebas existentes de bajas y de la compra.

## 3. Atrás con una capa abierta (navegador)

- [x] 3.1 Rojo: `tests/navegador/router.test.js` (añadido a `tests/navegador/index.html`), con el historial real en un `iframe` propio: "Atrás sale del modo selección", "Atrás después de cancelar", "Salir a otra pantalla con el modo activo" y "Recargar con el modo activo", y que `volver()` conserva su comportamiento. Verificar que fallan con `npm run test:navegador`.
- [x] 3.2 Verde (design §6): `abrirCapa` en `router.js`. Verificar con `npm test` y `npm run test:navegador` en verde.

## 4. Modo selección en el Listado (navegador)

- [x] 4.1 Rojo: en `tests/navegador/listado.test.js`, "Entrar en el modo selección", "Marcar y desmarcar", "Cancelar la selección", "Listado vacío sin Seleccionar", "Marcar los caducados", "Desmarcar la sección", "Completar la sección a mano", "Buscar con productos marcados", "Cambiar de filtro con productos marcados", "Todos con una búsqueda", "Contador de la barra", "Nada marcado", "Añadir en el modo selección", "Deslizar en el modo selección" y "Entrar con una tarjeta abierta". Comprobar que no queda texto suelto. Verificar que fallan con `npm run test:navegador`.
- [x] 4.2 Verde (design §2, §3 y §4): modo selección, filas con casilla, botones de sección y barra en `listado.js`, con la clase `casilla` compartida con Compra en `styles.css`. Verificar con `npm run test:navegador` en verde, también las pruebas de Compra.
- [x] 4.3 Rojo: "Marcar con el teclado", "Foco al entrar y al salir", "Nombre del botón de sección", "Última fila sobre la barra" y una prueba de medidas a 360 px (buscador y «Seleccionar» en una fila, barra sin cortes y botones de 44 px como mínimo). Verificar que fallan con `npm run test:navegador`.
- [x] 4.4 Verde (design §3 y §4): foco, nombres accesibles, anuncio del número y estilos. Verificar con `npm run test:navegador` en verde y `npm test` (CSP) en verde.

## 5. Eliminar los seleccionados (navegador)

- [x] 5.1 Rojo: en `tests/navegador/listado.test.js`, "Eliminar varios confirmado", "Eliminar uno desde la selección", "Eliminar varios cancelado", "Eliminar toda la lista", "Fallo al eliminar varios", "Reintentar la eliminación", "Eliminar ocho productos" y "Eliminar un solo seleccionado", y que un segundo toque mientras se elimina no repite la baja. Verificar que fallan con `npm run test:navegador`.
- [x] 5.2 Verde (design §4 y §5): confirmación, baja, aviso, error en la barra y salida del modo. Verificar con `npm run test:navegador` en verde.
- [x] 5.3 Actualizar `docs/SPEC.md` §5.1 y `docs/DESIGN.md` §5.1 con el modo selección. Verificar que describen lo mismo que las specs.

## 6. Verificación final

- [x] 6.1 `npm test` y `npm run test:navegador` en verde.
- [x] 6.2 Capturas con `captura-app.mjs` a 360 y 390 px: listado normal con «Seleccionar», modo sin marcar, con una sección marcada y la confirmación. Verificar que no hay cortes ni errores de consola o de CSP.
- [x] 6.3 Repasar el diff con la regla «Nada de pistas en lo que se publica» de `CLAUDE.md` antes del *commit*.
- [ ] 6.4 Manual (usuario, móvil instalado): limpiar los caducados con «Todos», entrar manteniendo pulsado un producto (sin que salga el menú del navegador), salir del modo con Atrás y con «Cancelar», buscar con productos marcados y comprobar que las bajas se sincronizan.

## 7. Mantener pulsado (navegador)

- [x] 7.1 Rojo: en `tests/navegador/listado.test.js`, "Mantener pulsado un producto", "Toque corto", "Mover el dedo antes de tiempo", "Sin menú del navegador" y "La fila pulsada no se mueve", además de `pointercancel` y el ratón. Verificar que fallan con `npm run test:navegador`.
- [x] 7.2 Verde (design §7): `pulsacion.js` (en `SHELL_FILES`), `listado.js`, `deslizar.js` y `styles.css`; `docs/SPEC.md` §5.1. Verificar con `npm test` y `npm run test:navegador` en verde.
- [x] 7.3 Comprobar con `captura-app.mjs` y un toque largo real del navegador que se entra en el modo con el producto marcado, sin errores de consola ni de CSP.

## Workflow follow-up

- Archivar con `/opsx:archive` y actualizar la tabla de `CLAUDE.local.md`.
