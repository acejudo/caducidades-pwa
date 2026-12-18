# Tareas

## 1. Productos de la compra (Node)

- [x] 1.1 Rojo: `tests/compra.test.js` con "Producto válido", "Valores no válidos", "Repetido en Por comprar", "Repetido con tildes", "Repetido en Comprado" (reutilizar el producto), "Orden de las secciones", "Añadido por la sesión" y "Añadido por otra persona"; constantes nuevas en `tests/constantes.test.js` y `compra.js` en `SHELL_FILES` (`tests/sw.test.js`). Verificar que fallan con `npm test`.
- [x] 1.2 Verde (design §1 y §7): `compra.js`, `constantes.js` y `sw.js`. Verificar con `npm test` en verde.

## 2. Almacén (navegador)

- [x] 2.1 Rojo: en `tests/navegador/storage.test.js`, "Lista conservada", "Aviso al cambiar la lista", "Vaciar es una sola escritura", "Guardado de la sincronización" (compra), "Alta por encima del máximo" (compra) y "Migrar desde la versión 3". Verificar que fallan con `npm run test:navegador`.
- [x] 2.2 Verde (design §2): `storage.js` en la versión 4. Verificar con `npm run test:navegador` en verde.

## 3. Pantalla Compra (navegador)

- [x] 3.1 Rojo: `tests/navegador/pantalla-compra.test.js` con "Añadir con cantidad", "Añadir con Intro", "Nombre vacío", los tres escenarios de repetidos, "Orden de las secciones", "Sin comprados", "Nombre con etiquetas", "Añadido por otra persona", "Comprar", "Deshacer una compra", "Casilla accesible", "Borrar deslizando", "Vaciar", "Cancelar el vaciado", "Primera vez", "Añadir con la lista llena", "Fallo al marcar" y "Llega un producto del otro móvil" (sincronizador doble). Comprobar en cada una que no queda texto suelto. Añadir el archivo a `tests/navegador/index.html`. Verificar que fallan con `npm run test:navegador`.
- [x] 3.2 Verde (design §5): `pantalla-compra.js` y los estilos de la opción A en `styles.css` (secciones, filas, casilla, tachado y formulario), con los tokens existentes. Verificar con `npm run test:navegador` en verde y sin infracciones de `tests/csp.test.js` (`npm test`).

## 4. Pestañas y ruta (navegador)

- [x] 4.1 Rojo: en `tests/navegador/listado.test.js` y `pantalla-compra.test.js`, "Ir a Compra", "Volver a Caducidades", "Contador" y "Contador al marcar"; en `tests/router.test.js` o `tests/navegacion.test.js`, "Acceso directo a Compra" y "Compra sin sesión"; "Abrir Ajustes desde Compra" e "Icono en Compra" (la cabecera de Compra tiene sincronización y Ajustes). Verificar que fallan con `npm test` y `npm run test:navegador`.
- [x] 4.2 Verde (design §4 y §6): `pestanas-inicio.js` (en `SHELL_FILES`), las pestañas en `listado.js`, la `accionCabecera` compartida, `pantallas.compra` en `ui.js`, la ruta `/compra` en `app.js` y el CSS del control segmentado. Verificar con `npm test` y `npm run test:navegador` en verde.
- [x] 4.3 Comprobar que el Listado sigue cumpliendo "Añadir sin tapar la lista" y "Última fila visible" con las pestañas (las pruebas existentes de `listado.test.js` en verde). Actualizar `docs/SPEC.md` (pantalla Compra y pestañas) y `docs/DESIGN.md` (§4.4, §5.1 y una sección nueva para Compra).

## 5. Sincronización

- [x] 5.1 Rojo: en `tests/sincronizacion.test.js`, "Un producto de la compra no válido en Drive", "Archivo de la compra dañado" (JSON roto y más de 256 KB) y "Compra junta por encima del máximo", además de las fechas futuras recortadas; en `tests/drive.test.js`, `buscarCompra` y `crearCompra` (nombre `compra.json`, carpeta y dueño). Verificar que fallan con `npm test`.
- [x] 5.2 Verde (design §3): `sincronizacion.js` y `drive.js`, parametrizando las funciones de plazos por nombre de archivo sin romper sus pruebas. Verificar con `npm test` en verde.
- [x] 5.3 Rojo: en `tests/navegador/sincronizador.test.js`, "Compartir un producto de la compra", "Compartir una compra", "Sin compra que compartir", "Archivo de compra de otra cuenta", "Compra sin carpeta conocida", "Marcado en los dos", "Vaciado en un dispositivo" y "Fallo solo en la compra" (también que las fotos y los plazos no se tocan en ese caso y que la compra va antes de las fotos). Verificar que fallan con `npm run test:navegador`.
- [x] 5.4 Verde (design §3): `sincronizador.js`, con la función común para plazos y compra y los mensajes nuevos. Verificar con `npm run test:navegador` en verde, también las pruebas de plazos existentes. Actualizar `docs/SPEC.md` (§ sincronización: `compra.json`).

## 6. Verificación final

- [x] 6.1 `npm test` y `npm run test:navegador` en verde.
- [x] 6.2 Capturas con `captura-app.mjs` a 360 y 390 px de ancho: Compra vacía, Compra con por comprar y comprados, y Listado con las pestañas. Sin cortes, sin errores de consola ni de CSP. Compararlas con la opción A del lienzo.
- [x] 6.3 Repasar el diff con la regla de `CLAUDE.md` («Nada de pistas en lo que se publica») antes del *commit*.
- [x] 6.4 Manual (usuario, móvil instalado): añadir, repetir, marcar, deshacer, deslizar y vaciar; cerrar y abrir en modo avión y ver la lista; sincronizar y comprobar que aparece `compra.json` en la carpeta de Drive.
- [ ] 6.5 Manual (pareja, cuando tenga la app actualizada): lo que añade uno aparece en el otro con «Añadido por …», y una compra o un vaciado llega al otro.

## Workflow follow-up

- Archivar con `/opsx:archive` y actualizar la tabla de `CLAUDE.local.md`.
