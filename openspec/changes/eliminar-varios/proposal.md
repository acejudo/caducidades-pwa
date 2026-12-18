# Propuesta

## Why

Para limpiar la lista hay que eliminar los productos uno a uno: deslizar la fila, tocar «Eliminar» y confirmar. Con muchos caducados es lento y repetitivo.

## What Changes

- Botón «Seleccionar» junto al buscador del Listado, que activa el **modo selección**.
- Mantener pulsado un producto también lo activa, con ese producto ya marcado.
- En ese modo cada fila es una casilla: tocarla la marca o la desmarca, sin abrir el Detalle. Deslizar y «Añadir» no están disponibles.
- Cada sección tiene «Todos» para marcar sus productos visibles, o «Ninguno» si ya lo están.
- La búsqueda y los filtros siguen funcionando. Lo que deja de verse se desmarca: nunca se elimina nada que no esté a la vista.
- Barra inferior con «Cancelar» y «Eliminar (N)». Una sola confirmación para todos los marcados.
- Se eliminan todos en una sola operación. Si falla, no se elimina ninguno y la selección se conserva.
- El botón Atrás del móvil sale del modo selección en lugar de salir del Listado.

Fuera de este cambio: deshacer un borrado, otras acciones sobre varios productos (cambiar la fecha o el sitio) y la selección en Compra, que ya tiene «Vaciar».

## Capabilities

### New Capabilities

Ninguna.

### Modified Capabilities

- `product-list`: modo selección, marcar por secciones y eliminar varios. Tocar una fila, deslizarla y «Añadir» cambian mientras está activo.
- `product-storage`: baja de varios productos en una sola operación, con un solo aviso de cambio local.
- `ui-feedback`: aviso breve con el número de productos eliminados.
- `app-navigation`: Atrás cierra el modo selección antes de cambiar de pantalla.

## Impact

- Código: `src/js/listado.js`, `src/js/storage.js`, `src/js/router.js`, `src/css/styles.css` y dos módulos nuevos, `src/js/seleccion.js` (puro) y `src/js/pulsacion.js` (también en `SHELL_FILES` de `src/sw.js`).
- Datos: sin cambios en el modelo, en IndexedDB ni en los archivos de Drive. Las bajas se sincronizan como las individuales.
- Documentación: `docs/SPEC.md` §5.1 y `docs/DESIGN.md` §5.1.
