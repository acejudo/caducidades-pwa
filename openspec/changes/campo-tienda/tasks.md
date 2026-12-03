# Tareas

## 1. Modelo y última tienda (Node)

- [x] 1.1 Rojo: `tests/productos.test.js`, `tests/constantes.test.js` y `tests/sincronizacion.test.js` con los escenarios de `product-model`; `tests/ultima-tienda.test.js` con leer, guardar, valor desconocido y "Sin almacenamiento", y `ultima-tienda.js` en `SHELL_FILES`. Verificar que fallan con `npm test`.
- [x] 1.2 Verde (design §1 y §3): `constantes.js`, `productos.js`, `ultima-tienda.js` y `sw.js`; `docs/SPEC.md` §4.1. Verificar con `npm test` en verde.

## 2. Formulario (navegador)

- [x] 2.1 Rojo: en `tests/navegador/formulario.test.js`, los escenarios de "Elegir la tienda" y "Campos del formulario". Verificar que fallan con `npm run test:navegador`.
- [x] 2.2 Verde (design §2): desplegable, fila y CSS. Añadir `tienda` donde se comparan todos los campos. Verificar con `npm run test:navegador` en verde, incluidos "Alta sin scroll" y "Edición sin scroll".
- [x] 2.3 Rojo: los escenarios de "Última tienda". Verificar que fallan con `npm run test:navegador`.
- [x] 2.4 Verde (design §3): última tienda en el alta; `docs/SPEC.md` §5.2 y `docs/DESIGN.md` §5.2. Verificar con `npm run test:navegador` en verde.

- [x] 2.5 Rojo: los escenarios de "Quitar la fecha de compra", con la ✕ entre la fecha y la tienda y sin cortar la fecha a 360 px. Verificar que fallan con `npm run test:navegador`.
- [x] 2.6 Verde (design §2): ✕ fuera del campo; `docs/SPEC.md` y `docs/DESIGN.md` §5.2. Verificar con `npm run test:navegador` en verde.

## 3. Detalle (navegador)

- [x] 3.1 Rojo: "Con tienda" y "Sin tienda" en `tests/navegador/detalle.test.js`. Verificar que fallan con `npm run test:navegador`.
- [x] 3.2 Verde (design §4): tienda e icono; `docs/SPEC.md` y `docs/DESIGN.md` del Detalle. Verificar con `npm run test:navegador` en verde.

## 4. Verificación final

- [x] 4.1 `npm test` y `npm run test:navegador` en verde.
- [x] 4.2 Capturas a 360×740 del alta, la edición con notas y el Detalle con tienda: sin cortes, scroll del formulario ni errores de consola o CSP.
- [x] 4.3 Repasar el diff con la regla de `CLAUDE.md` antes del *commit*.
- [ ] 4.4 Manual (usuario): actualizar los dos móviles antes de poner la primera tienda.
- [ ] 4.5 Manual (usuario): la fila se lee bien, la tienda se guarda y se recuerda, el Detalle la muestra, y la ✕ de la fecha de compra la vacía.

## Workflow follow-up

- Archivar con `/opsx:archive` y actualizar la tabla de `CLAUDE.local.md`.
