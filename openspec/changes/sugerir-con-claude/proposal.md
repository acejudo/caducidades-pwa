# Propuesta: sugerir-con-claude

## Why

Al añadir a mano un producto que la app no conoce, hay que pensar dónde guardarlo y cuánto dura. Claude puede sugerirlo con un toque, y la app recordarlo para la siguiente vez.

## What Changes

- En Nuevo producto, junto a la etiqueta de la fecha de caducidad, aparece "Sugerir con Claude" solo si el nombre no tiene plazo aprendido ni de la tabla, el usuario no ha puesto la fecha, hay clave y hay conexión.
- Al pulsarlo se envía solo el nombre. Claude devuelve el sitio habitual y los días en cada sitio. La respuesta se valida.
- El sitio se pone si el usuario no lo eligió y la fecha se propone como "Estimada". Cambiar el sitio usa los días de Claude para ese sitio.
- Al guardar, la sugerencia queda en lo aprendido con origen "Claude", o "Tú" si el usuario cambió la fecha.
- Nunca es automático. Los errores salen con un mensaje breve y no tocan lo escrito.

## Capabilities

### New Capabilities

- `claude-suggestion`: sugerir el plazo de un producto con Claude.

### Modified Capabilities

- `learned-shelf-life`: una fecha estimada que viene de Claude también se aprende.
- `product-form`: el botón va en la línea de la etiqueta.

## Impact

- Código: módulo nuevo `sugerencia.js` (puro); `formulario.js`, `borradores.js`, `sw.js` y `styles.css`.
- Usa el cliente de `claude-client`; no cambia la política de seguridad.
- Documentación: `docs/SPEC.md` y `docs/DESIGN.md`.
