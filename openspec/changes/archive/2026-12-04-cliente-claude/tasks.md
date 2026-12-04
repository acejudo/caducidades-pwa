# Tareas

## 1. Clave y cliente (Node)

- [x] 1.1 Rojo: `tests/clave-claude.test.js` (formato, guardar, borrar, sin almacenamiento) y `tests/claude.test.js` con "Solo en el dispositivo", "Petición con respuesta JSON" y "Errores de Claude"; política en `tests/csp.test.js` y módulos en `SHELL_FILES`. Verificar que fallan con `npm test`.
- [x] 1.2 Verde (design §1 a §4): `clave-claude.js`, `claude.js`, lectura con tope compartida, `constantes.js`, `index.html` y `sw.js`; `README.md`. Verificar con `npm test` en verde, incluidas las pruebas de Drive.

## 2. Pantalla y Ajustes (navegador)

- [x] 2.1 Rojo: `tests/navegador/pantalla-clave.test.js` con "Guardar la clave", "Borrar la clave" y "Probar la clave"; "Fila de la clave" y "Ajustes sin scroll" en `ajustes.test.js`; ruta en `tests/navegacion.test.js`. Verificar que fallan.
- [x] 2.2 Verde (design §5 y §6): pantalla, ruta, fila y CSS; `docs/SPEC.md` y `docs/DESIGN.md`. Verificar con `npm run test:navegador` en verde.

## 3. Sesión (navegador)

- [x] 3.1 Rojo: en `tests/navegador/auth.test.js`, "Clave de Claude al terminar la sesión". Verificar que fallan con `npm run test:navegador`.
- [x] 3.2 Verde (design §4): `auth.js`. Verificar con `npm run test:navegador` en verde.

## 4. Verificación final

- [x] 4.1 `npm test` y `npm run test:navegador` en verde.
- [x] 4.2 Capturas a 360×740 y 390×740 de Ajustes y Clave de Claude, sin clave y con una falsa: sin cortes ni errores de consola o CSP, y Ajustes sin scroll a 390×740.
- [x] 4.3 Repasar el diff con la regla de `CLAUDE.md` y comprobar que no hay ninguna clave real.
- [x] 4.4 Manual (usuario): pegar la clave en el móvil, "Probar clave" responde "La clave funciona", sigue ahí al cerrar y abrir la app, y desaparece al cerrar sesión.

## Workflow follow-up

- Archivar con `/opsx:archive` y actualizar la tabla de `CLAUDE.local.md`.
