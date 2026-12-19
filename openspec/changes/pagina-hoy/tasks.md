# Tareas

## 1. Días y semanas (Node)

- [x] 1.1 Rojo: `tests/calendario.test.js` con "Días y contadores", "Color de cada día", "Día para lectores de pantalla", "Semana siguiente", "Sin más semanas", "Grupos de la semana", "Primera semana vacía" y "Nada más por caducar", más un cambio de año, el cambio de hora y que los caducados no cuentan; `calendario.js` en `SHELL_FILES` (`tests/sw.test.js`). Verificar que fallan con `npm test`.
- [x] 1.2 Verde (design §1): `src/js/calendario.js` y `src/sw.js`. Verificar con `npm test` en verde.

## 2. Menú de «Añadir» compartido (navegador)

- [x] 2.1 Rojo: en `tests/navegador/menu-anadir.test.js` (añadido a `tests/navegador/index.html`), que el botón abre el menú con «Producto» y «Desde ticket», y que Escape y tocar fuera lo cierran y devuelven el foco. Verificar que fallan con `npm run test:navegador`.
- [x] 2.2 Verde (design §2): mover el botón y el menú de `listado.js` a `src/js/menu-anadir.js` (en `SHELL_FILES`). Verificar con `npm test` y `npm run test:navegador` en verde, sin cambiar las pruebas del Listado.

## 3. Pregunta por los caducados (navegador)

- [x] 3.1 Rojo: en `tests/navegador/pregunta-caducados.test.js`, lo conservado: "Reabrir el mismo día", "Preguntar al día siguiente", "Conservar con el almacenamiento bloqueado" y un valor guardado que no se entiende. Verificar que fallan con `npm run test:navegador`.
- [x] 3.2 Verde (design §4): lectura y escritura de `caducidades.conservados` en `src/js/pregunta-caducados.js` (en `SHELL_FILES`). Verificar con `npm run test:navegador` en verde.
- [x] 3.3 Rojo: "Tres caducados", "Un solo caducado", "Caduca hoy", "Desmarcar un caducado", "Ningún caducado marcado", "Doce caducados", "Ver los demás", "Conservar todos", "Revisar lo conservado", "Otro caducado el mismo día" y "Conservar no cambia los productos". Comprobar que no queda texto suelto. Verificar que fallan con `npm run test:navegador`.
- [x] 3.4 Verde (design §3 y §7): el bloque, la línea de lo conservado y sus estilos. Verificar con `npm run test:navegador` en verde.
- [x] 3.5 Rojo: "Eliminar los caducados marcados", "Confirmar uno solo", "Cancelar la eliminación de caducados", "Fallo al eliminar los caducados", "Eliminar solo los visibles" y "Eliminar caducados desde Hoy", que un segundo toque no repite la baja, que lo que llega durante la confirmación no se elimina y a dónde va el foco. Verificar que fallan con `npm run test:navegador`.
- [x] 3.6 Verde (design §3): confirmación, baja con `eliminarProductos`, aviso breve, error y foco. Verificar con `npm run test:navegador` en verde.

## 4. Pantalla Hoy (navegador)

- [x] 4.1 Rojo: en `tests/navegador/hoy.test.js`, "Página con caducados y próximos", "Ver un solo día", "Quitar el día elegido", "Día elegido sin productos", "No se va al pasado", "Sitio de cada producto", "Nombre con marcado en Hoy", "Abrir el Detalle desde Hoy", "Añadir desde Hoy", "Primera vez", "Reintentar en Hoy", "Lectura lenta en Hoy", "Volver al día siguiente", "Llega un producto al sincronizar" y "Volver del Detalle". Comprobar que no queda texto suelto. Verificar que fallan con `npm run test:navegador`.
- [x] 4.2 Verde (design §2): `src/js/hoy.js` (en `SHELL_FILES`) con la pregunta, la tira, la lista por días y sus estados. Verificar con `npm test` y `npm run test:navegador` en verde.
- [x] 4.3 Rojo: "Tira en un móvil estrecho", "Última fila de Hoy visible", "Abrir la app con cambios pendientes" en Hoy y que elegir un día no pierde el foco. Verificar que fallan con `npm run test:navegador`.
- [x] 4.4 Verde (design §2 y §7): estilos, aviso de sincronización y foco. Verificar con `npm run test:navegador` y `npm test` (CSP) en verde.

## 5. Hoy como inicio

- [x] 5.1 Rojo: en `tests/navegacion.test.js`, "Acceso directo a Hoy", "Hoy sin sesión", "Apertura sin ruta", "Abrir Login con sesión", "Icono en Hoy", "Sin flecha en pantallas principales" y la `start_url` del manifest; en `tests/router.test.js`, `rutaDeApertura` con "Instalada antes del cambio", "Recargar en Listado" y "Listado desde el navegador". Verificar que fallan con `npm test`.
- [x] 5.2 Rojo: en las pruebas de navegador de las pestañas, "Ir a Hoy", "Contador" con las tres pestañas y "Pestañas en un móvil estrecho" con 100 productos por comprar; en `router.test.js` de navegador, que Atrás no lleva a Listado tras la apertura. Verificar que fallan con `npm run test:navegador`.
- [x] 5.3 Verde (design §6): `app.js`, `ui.js`, `router.js`, `pestanas-inicio.js`, `manifest.json` y `styles.css`. Verificar con `npm test` y `npm run test:navegador` en verde.

## 6. Ajustes y retirada del aviso del Listado

- [x] 6.1 Rojo: en `tests/navegador/avisos.test.js` y `ajustes.test.js`, "Valor por defecto" con el texto nuevo, "Desactivar los avisos", "Preferencia conservada", "Almacenamiento bloqueado" y "Valor de la versión anterior"; en `listado.test.js`, que no hay aviso de caducidad con productos caducados. Verificar que fallan con `npm run test:navegador`.
- [x] 6.2 Verde (design §5): cambiar la sección de Ajustes y borrar el aviso, `resumirUrgentes`, sus estilos y sus pruebas. Verificar con `npm test` y `npm run test:navegador` en verde, también "Ajustes sin scroll", y que no queda ninguna referencia a `aviso-caducidad` ni a `resumirUrgentes` en `src/` ni en `tests/`.
- [x] 6.3 Actualizar `docs/SPEC.md` (§5, pantalla Hoy, Listado y Ajustes), `docs/DESIGN.md` (§4.4 y §5) y `README.md` (estructura). Verificar que describen lo mismo que las specs.

## 7. Verificación final

- [x] 7.1 `npm test` y `npm run test:navegador` en verde, y `openspec validate pagina-hoy --strict` sin avisos.
- [x] 7.2 Capturas con `captura-app.mjs` a 360 y 390 px: con caducados, con un día elegido, semana vacía, 12 caducados y confirmación. Comparar con el boceto y verificar que no hay cortes ni errores de consola o de CSP.
- [x] 7.3 Repasar el diff con la regla «Nada de pistas en lo que se publica» de `CLAUDE.md` antes del *commit*.
- [ ] 7.4 Manual (usuario, móvil instalado): la app se abre en Hoy desde el icono de siempre, se eliminan unos caducados y se conserva otro, las bajas se sincronizan y al día siguiente vuelve a preguntar.

## Workflow follow-up

- Archivar con `/opsx:archive` y actualizar el *Purpose* de `expiry-alerts` y de `product-list`, que describen el aviso y la pantalla principal anteriores.
- Actualizar la tabla de `CLAUDE.local.md`.
