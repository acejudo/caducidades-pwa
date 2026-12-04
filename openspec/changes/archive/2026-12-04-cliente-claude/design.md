# Design

## Context

La app no tiene servidor ni dependencias. La API de Claude admite peticiones desde el navegador con la cabecera `anthropic-dangerous-direct-browser-access: true`. Ajustes ocupa 705 de los 740 px de referencia.

## Goals / Non-Goals

**Goals:** un único módulo que conozca la API, reutilizable y con `fetch` y clave inyectables.

**Non-Goals:** leer tiques, sugerir plazos y cualquier llamada automática.

## Decisions

### 1. Petición
`POST /v1/messages` con `x-api-key`, `anthropic-version: 2026-10-21`, `content-type` y la cabecera anterior; `credentials: 'omit'`, `referrerPolicy: 'no-referrer'`, `cache: 'no-store'` y `redirect: 'error'`. Cuerpo: modelo, `max_tokens`, `system`, un mensaje, `thinking: { type: 'disabled' }` y `output_config.format` con el esquema. Sin el razonamiento, que aquí no hace falta, todo `max_tokens` queda para la respuesta. El modelo va en `constantes.js`.

El esquema no admite `minimum`, `maxLength` ni similares: los topes los comprueba quien valida la respuesta.

### 2. Leer la respuesta
Por partes y con tope, como las descargas de Drive. `leerHasta` pasa de `drive.js` a un módulo compartido. El tiempo se corta con `AbortController`, también durante la lectura.

### 3. Errores
`ErrorClaude` con `motivo`; el mensaje visible sale de una tabla, nunca del texto de la API. Para distinguir saldo y límite se mira el tipo y el código del error, y en los 400 y 429, si el texto habla de crédito o de límite de gasto.

### 4. Clave
`clave-claude.js` con el patrón de `preferenciaAvisos`. `auth.js` la borra donde olvida la sesión, con una función que las pruebas sustituyen en `usarEntornoAuth`; así vale para todas las formas de terminarla.

### 5. Probar la clave
Una petición mínima a `/v1/messages`. Es la misma dirección que se usará después, así que también comprueba el saldo y la política de seguridad. Otra dirección exigiría ampliar la política.

### 6. Ajustes
Las dos filas van en una sola tarjeta y el relleno de las tarjetas baja a 12 px, para caber en 390×740.

### 7. Estrategia de pruebas
- **Node:** cliente con `fetch` falso, clave, política y `SHELL_FILES`. Los cuerpos de las pruebas de corte son finitos.
- **Navegador:** pantalla, Ajustes a 390×740, sesión y otras ventanas.
- **Manual:** clave real en el móvil.

## Risks / Trade-offs

- [La API cambia el texto de los errores] → se muestra un mensaje más general, nunca uno técnico.
- [La cuenta no admite peticiones desde el navegador] → "Probar clave" lo detecta antes de usarla.
- [La petición de prueba consume saldo] → es mínima y solo al pulsar.
