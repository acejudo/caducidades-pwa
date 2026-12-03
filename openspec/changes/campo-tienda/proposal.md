# Propuesta: campo-tienda

## Why

Al revisar un producto no se sabe en qué tienda se compró. Guardarla permite consultarlo.

## What Changes

- Campo opcional `tienda` en el producto: texto de hasta 40 caracteres o `null`.
- Desplegable "Tienda" en el alta y en la edición, en la misma fila que la fecha de compra: Sin tienda, Mercadona, Lidl, Carrefour, Dia, Alcampo y Otra.
- El alta empieza con la última tienda guardada en ese dispositivo.
- El Detalle muestra la tienda, si la hay.
- Se quita la ✕ de la fecha de compra, para que la fila quepa a 360 px. La fecha se vacía desde el calendario del dispositivo. La ✕ de la fecha de caducidad se queda.
- El Listado y el buscador no cambian. Los productos que ya existen quedan sin tienda, sin migración.

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-model`: campo `tienda`.
- `product-form`: desplegable, última tienda y fila sin la ✕ de compra.
- `product-detail`: tienda en los datos.

## Impact

- Código: `constantes.js`, `productos.js`, `formulario.js`, `detalle.js`, `iconos.js`, módulo nuevo `ultima-tienda.js` (y `SHELL_FILES`) y `styles.css`.
- El archivo de Drive incluye el campo sin cambiar de versión.
- Documentación: `docs/SPEC.md` y `docs/DESIGN.md`.
