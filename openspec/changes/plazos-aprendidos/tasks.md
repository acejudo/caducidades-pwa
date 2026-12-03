# Tareas

## 1. Plazos y propuestas (Node)

- [x] 1.1 Rojo: `tests/aprendidos.test.js` y `tests/plazos.test.js` con "Plazo aprendido", "Reconocer lo aprendido" y "Prioridad de lo aprendido"; topes en `tests/constantes.test.js` y módulos nuevos en `SHELL_FILES`. Verificar que fallan con `npm test`.
- [x] 1.2 Verde (design §1 a §3): `aprendidos.js`, `plazos.js`, `constantes.js` y `sw.js`. Verificar con `npm test` en verde.

## 2. Almacén (navegador)

- [x] 2.1 Rojo: en `tests/navegador/storage.test.js`, "Plazos en el dispositivo", "Migración a la versión 3" y "Máximo de plazos". Verificar que fallan con `npm run test:navegador`.
- [x] 2.2 Verde (design §5): `storage.js`. Verificar con `npm run test:navegador` en verde.

## 3. Aprender en el alta (navegador)

- [x] 3.1 Rojo: en `tests/navegador/formulario.test.js`, "Aprender al guardar un alta" y una propuesta aprendida. Verificar que fallan con `npm run test:navegador`.
- [x] 3.2 Verde (design §2 y §4): `formulario.js`; `docs/SPEC.md`. Verificar con `npm run test:navegador` en verde.

## 4. Pantalla y Ajustes (navegador)

- [x] 4.1 Rojo: `tests/navegador/plazos-aprendidos.test.js` con "Pantalla Plazos aprendidos", "Fila de plazos" y "Ajustes sin scroll" en `ajustes.test.js`, y la ruta. Verificar que fallan con `npm run test:navegador`.
- [x] 4.2 Verde (design §7): pantalla, ruta, fila y CSS; `docs/SPEC.md` y `docs/DESIGN.md`. Verificar con `npm run test:navegador` en verde.

## 5. Sincronización

- [x] 5.1 Rojo: en `tests/sincronizacion.test.js` y `tests/drive.test.js`, "Fusión de plazos", "Límites del archivo de plazos" y las operaciones del archivo. Verificar que fallan con `npm test`.
- [x] 5.2 Verde (design §6): `sincronizacion.js` y `drive.js`. Verificar con `npm test` en verde.
- [x] 5.3 Rojo: en `tests/navegador/sincronizador.test.js`, "Archivo de plazos", "Fusión de plazos" y "Fallo al sincronizar los plazos". Verificar que fallan con `npm run test:navegador`.
- [x] 5.4 Verde (design §6): `sincronizador.js`; `docs/SPEC.md`. Verificar con `npm run test:navegador` en verde.

## 6. Verificación final

- [x] 6.1 `npm test` y `npm run test:navegador` en verde.
- [x] 6.2 Capturas a 360×740 y 390×740 de Ajustes y Plazos aprendidos (vacía y con datos): sin cortes ni errores de consola o CSP, y Ajustes sin scroll a 390×740.
- [x] 6.3 Repasar el diff con la regla de `CLAUDE.md` antes del *commit*.
- [ ] 6.4 Manual (usuario): "Salmón ahumado" a 7 días se propone en el siguiente alta; añadir, editar y borrar en Ajustes; sincroniza sin error y aparece `plazos.json` en Drive.

## Workflow follow-up

- Archivar con `/opsx:archive` y actualizar la tabla de `CLAUDE.local.md`.
