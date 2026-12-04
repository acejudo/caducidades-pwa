# Tareas

## 1. Lógica del ticket (Node)

- [x] 1.1 Rojo: `tests/tique.test.js` con "Validar la respuesta", "Líneas del ticket" y "Sitio y fecha de cada línea" (con un ticket inventado con el formato del real); "Asados y pizzas" en `tests/plazos.test.js`; módulos en `SHELL_FILES`. Verificar que fallan con `npm test`.
- [x] 1.2 Verde (design §1 a §3): `tique.js` y `constantes.js`. Verificar con `npm test` en verde.

## 2. Alta de varios (navegador)

- [x] 2.1 Rojo: "Alta de varios" y "Uno no válido" en `tests/navegador/storage.test.js`. Verificar que fallan.
- [x] 2.2 Verde (design §4): `crearProductos`. Verificar con `npm run test:navegador` en verde.

## 3. Menú de "Añadir" (navegador)

- [x] 3.1 Rojo: "Añadir producto", "Añadir desde ticket" y "Cerrar el menú" en `listado.test.js`; ruta en `tests/navegacion.test.js`. Verificar que fallan.
- [x] 3.2 Verde (design §6): menú, ruta y CSS. Verificar con `npm run test:navegador` en verde.

## 4. Pantalla Leer ticket (navegador)

- [x] 4.1 Rojo: `tests/navegador/leer-tique.test.js` con "Foto del ticket", "Leer el ticket", "No es un ticket", "Revisión", "Añadir los productos", "Aprender del ticket", "Salir de la revisión" y "Errores al leer", con un cliente falso. Verificar que fallan.
- [x] 4.2 Verde (design §5): `leer-tique.js`, `fotos-reales.js` (lado máximo) y CSS; `docs/SPEC.md` y `docs/DESIGN.md`. Verificar con `npm run test:navegador` en verde.

## 5. Foto de cada línea (navegador)

- [x] 5.1 Rojo: "Foto sugerida en la revisión", "La foto sigue al nombre" y "Foto guardada" en `leer-tique.test.js`. Verificar que fallan.
- [x] 5.2 Verde: miniatura con `sugerirFoto` y `pintarFoto`, la foto en los datos al guardar, y CSS; `docs/SPEC.md` y `docs/DESIGN.md`. Verificar con `npm run test:navegador` en verde.

## 6. Verificación final

- [x] 6.1 `npm test` y `npm run test:navegador` en verde.
- [x] 6.2 Capturas a 360×740 del menú, el inicio, la revisión con el ticket inventado y un error: sin cortes ni errores de consola o CSP.
- [x] 6.3 Repasar el diff con la regla de `CLAUDE.md` y comprobar que no está el ticket real.
- [x] 6.4 Manual (usuario): leer el ticket real en el móvil, revisar, añadir y ver los productos en el Listado.

## Workflow follow-up

- Archivar con `/opsx:archive` y actualizar la tabla de `CLAUDE.local.md`.
