# Propuesta: importar-ticket

## Why

Tras la compra hay que dar de alta los productos uno a uno. Con una foto del tique, Claude puede leerlos y la app proponerlos todos a la vez para revisarlos.

## What Changes

- "Añadir" del Listado abre un menú: "Producto" (el alta de siempre) y "Desde tique".
- Pantalla "Leer tique": una sola foto (cámara o galería). Se reduce y se envía a Claude, que devuelve la tienda, la fecha y cada línea con nombre legible, cantidad, unidad, si es alimento, sitio y días.
- La respuesta se valida. Los productos a peso cuentan como 1 ud y las líneas repetidas se juntan. Lo que no es alimento no aparece: se ve "N líneas omitidas".
- Sitio y fecha de cada línea: primero lo aprendido y la tabla, aplicados al nombre legible; si no hay nada, lo que sugiere Claude.
- Revisión: tienda y fecha de compra arriba; una fila por producto, marcada, con todo editable. "Añadir N productos" los guarda a la vez y aprende los plazos (origen "claude", o "tu" si el usuario cambió la fecha).
- La foto no se guarda en ningún sitio.
- "asado" y "pizza" pasan a ser excepciones de la tabla fija.

## Capabilities

### New Capabilities

- `receipt-import`: leer un tique y añadir sus productos.

### Modified Capabilities

- `product-list`: "Añadir" abre el menú.
- `shelf-life`: excepciones nuevas.
- `learned-shelf-life`: aprender del tique.
- `product-storage`: alta de varios productos a la vez.
- `app-navigation`: ruta de la pantalla.

## Impact

- Código: módulos nuevos `tique.js` (puro) y `leer-tique.js` (pantalla); `listado.js`, `storage.js`, `fotos-reales.js`, `constantes.js`, `ui.js`, `app.js`, `sw.js` y `styles.css`.
- Usa el cliente de `claude-client`; no cambia la política de seguridad.
- Documentación: `docs/SPEC.md` y `docs/DESIGN.md`.
