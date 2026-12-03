# Tareas

## 1. Tabla y cálculo (Node)

- [x] 1.1 Rojo: `tests/plazos.test.js` con los escenarios de `shelf-life`, más `proponerFecha` (Pollo en Nevera desde 2026-12-03 → 2026-12-05; en Congelador → 2027-06-01; sitio sin plazo → `null`). Comprobar ahí también que `plazos.js` está en `SHELL_FILES`. Verificar que fallan con `npm test`.
- [x] 1.2 Verde (design §1 y §2): tabla y excepciones en `constantes.js`, `plazos.js` y `SHELL_FILES`. Verificar con `npm test` en verde.

## 2. Sitio y fecha propuestos (navegador)

- [x] 2.1 Rojo: en `tests/navegador/formulario.test.js`, con `hoy` inyectado, los escenarios de "Sitio propuesto en el alta" y "Fecha de caducidad propuesta". Verificar que fallan con `npm run test:navegador`.
- [x] 2.2 Verde (design §3): propuestas en `formulario.js`. Adaptar las pruebas antiguas según el último riesgo del design. Verificar con `npm run test:navegador` en verde.

## 3. Marca "Estimada" y borrador (navegador)

- [x] 3.1 Rojo: los escenarios de "Fecha estimada" y "Propuestas y borrador". Con `styles.css` a 360 px, "Estimada · En 730 días" cabe en una línea. "Alta sin scroll" sigue igual. Verificar que fallan los nuevos con `npm run test:navegador`.
- [x] 3.2 Verde (design §3 y §4): texto, borrador y, si hace falta, CSS. Verificar con `npm run test:navegador` en verde.
- [x] 3.3 Actualizar `docs/SPEC.md` §5.2 y `docs/DESIGN.md` §5.2; verificar que describen la propuesta y la marca "Estimada".

## 4. Quitar la fecha de caducidad (navegador)

- [x] 4.1 Rojo: los escenarios de "Quitar la fecha de caducidad", con `styles.css` en el de 360 px. Comprobar que las pruebas actuales de la ✕ de la fecha de compra buscan la suya. Verificar que fallan los nuevos con `npm run test:navegador`.
- [x] 4.2 Verde (design §5): botón y comportamiento en `formulario.js`; `docs/SPEC.md` §5.2 y `docs/DESIGN.md` §5.2. Verificar con `npm run test:navegador` en verde, incluidos "Alta sin scroll" y "Edición sin scroll".

## 5. Verificación final

- [x] 5.1 `npm test` y `npm run test:navegador` en verde.
- [x] 5.2 Captura de `producto/nuevo` con `captura-app.mjs --alto 740`, escribiendo "Pechuga de pollo" y tocando "Congelador": sin scroll ni errores de consola o CSP.
- [x] 5.3 Repasar el diff con la regla de `CLAUDE.md` antes del *commit*.
- [x] 5.4 Manual (usuario), tras desplegar y abrir y cerrar la app: al escribir "Pollo" salen Nevera y la fecha estimada; al cambiar el sitio cambia la fecha; una fecha puesta a mano no cambia.

- [ ] 5.5 Manual (usuario), tras desplegar de nuevo: la ✕ quita una fecha puesta a mano y, con "Pollo", vuelve la estimada.

## Workflow follow-up

- Archivar con `/opsx:archive` y actualizar la tabla de `CLAUDE.local.md`.
