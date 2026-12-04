# Tareas

## 1. Lógica de la sugerencia (Node)

- [x] 1.1 Rojo: `tests/sugerencia.test.js` con el esquema, "No es un alimento" (validación) y `aPlazos`; módulo en `SHELL_FILES`. Verificar que fallan con `npm test`.
- [x] 1.2 Verde (design §1 y §2): `sugerencia.js` y `sw.js`. Verificar con `npm test` en verde.

## 2. Formulario (navegador)

- [x] 2.1 Rojo: en `tests/navegador/formulario.test.js`, "Cuándo se ofrece", "Pedir la sugerencia", "Aplicar la sugerencia", "Sugerencia de Claude sin tocar" y "Alta con la sugerencia sin scroll", con cliente, clave y conexión falsos. Verificar que fallan.
- [x] 2.2 Verde (design §2 a §5): `formulario.js`, `borradores.js` y CSS; `docs/SPEC.md` y `docs/DESIGN.md`. Verificar con `npm run test:navegador` en verde.

## 3. Verificación final

- [x] 3.1 `npm test` y `npm run test:navegador` en verde.
- [x] 3.2 Capturas a 360×740 y 390×740 del alta con el botón, preguntando y con la sugerencia aplicada: sin scroll ni errores de consola o CSP.
- [x] 3.3 Repasar el diff con la regla de `CLAUDE.md`.
- [x] 3.4 Manual (usuario): escribir un producto desconocido, pulsar "Sugerir con Claude", guardar y comprobar que el siguiente alta lo propone sin preguntar y que aparece en Plazos aprendidos con "Claude".

## Workflow follow-up

- Archivar con `/opsx:archive` y actualizar la tabla de `CLAUDE.local.md`.
