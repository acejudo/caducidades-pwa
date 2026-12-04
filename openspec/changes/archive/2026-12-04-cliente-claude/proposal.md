# Propuesta: cliente-claude

## Why

Las próximas funciones necesitan preguntar a Claude. Antes hace falta guardar la clave del usuario y tener un único módulo que haga las peticiones.

## What Changes

- Ajustes tiene la fila "Clave de Claude", que abre una pantalla para guardar, probar y borrar la clave.
- La clave se guarda solo en ese dispositivo y solo se envía a la API de Claude. Se borra al terminar la sesión.
- "Probar clave" hace una petición mínima y dice si funciona.
- Módulo cliente para pedir respuestas JSON, con límites de tiempo y tamaño y errores claros. Nada lo llama por su cuenta.
- La política de seguridad de contenido permite conectar con `https://api.anthropic.com/v1/messages`.

## Capabilities

### New Capabilities

- `claude-client`: clave de Claude y peticiones a su API.

### Modified Capabilities

- `user-auth`: la clave se borra al terminar la sesión.
- `app-navigation`: ruta de la pantalla.
- `ui-theme`: fila nueva en Ajustes.
- `pwa-shell`: conexión permitida.

## Impact

- Código: módulos nuevos `claude.js`, `clave-claude.js` y `pantalla-clave.js`; `constantes.js`, `auth.js`, `ajustes.js`, `ui.js`, `app.js`, `index.html`, `sw.js` y `styles.css`.
- Sin dependencias: se usa `fetch`.
- Documentación: `docs/SPEC.md`, `docs/DESIGN.md` y `README.md`.
