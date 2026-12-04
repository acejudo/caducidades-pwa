# Design

## Context

`claude.js` hace peticiones JSON con esquema. `comprimirFoto` reduce imágenes; `plazos.js` propone sitio y días con lo aprendido; `storage.js` crea productos uno a uno. El ejemplo de ticket real (fuera del repositorio) trae la cantidad delante, el peso en la línea siguiente, abreviaturas y líneas de bolsas, totales e impuestos.

## Goals / Non-Goals

**Goals:** lógica pura en Node, con tickets inventados como ejemplos.

**Non-Goals:** varias fotos por ticket, guardar la foto y leer precios.

## Decisions

### 1. Petición
`tique.js` exporta `INSTRUCCIONES` (en español: líneas por producto, nombre legible sin abreviaturas, productos a peso como 1 ud, sin totales, impuestos ni pago, `esAlimento`, y sitio y días habituales), `ESQUEMA` y `MAX_TOKENS` = 4000. Esquema: `{ esTique, tienda (string|null), fechaCompra (string|null), lineas: [{ nombre, cantidad, unidad (enum UNIDADES), esAlimento, sitio (enum CATEGORIAS | null), dias (integer|null) }] }`, sin `minimum` ni `maxLength`. Los topes los aplica `validarLectura`.

La imagen sale de `comprimirFoto(archivo, { ladoMaximo: 2000 })` y se pasa a base64 en memoria.

### 2. Validar y juntar
`validarLectura(objeto, hoy)` → `{ tienda, fechaCompra, lineas, omitidas }`, o lanza `ErrorClaude('respuesta')`. Las líneas se juntan por `idPlazo(nombre, '')` y unidad. Una tienda que coincide sin mayúsculas ni acentos con una de `TIENDAS` toma su forma; cualquier otra válida se conserva como tienda fuera de la lista.

### 3. Proponer
`proponerLinea(linea, aprendidos, desde)` → `{ sitio, dias, origen: 'tabla' | 'claude' | null }`, con `plazoDeProducto` sobre el nombre legible: si hay plazo, gana su sitio y sus días; si no, los de Claude.

### 4. Guardar
`crearProductos(lista)` en `storage.js`: una transacción con la comprobación del máximo y un solo `cambiosLocales`. Después se aprende con `guardarPlazo` por fila, según la regla de la spec y anotando el fallo en consola.

### 5. Pantalla
`crearPantallaTique({ clave, cliente, almacen, navegacion, confirmar, hoy, avisar })` → `{ elemento, antesDeVolver }`. Estados: inicio, leyendo, error y revisión. Cada lectura lleva un número; al salir o empezar otra, una respuesta antigua se ignora. La revisión es una lista con desplazamiento y el botón fijo abajo.

### 6. Menú de "Añadir"
Un `<dialog>` con dos enlaces. El botón conserva la etiqueta "Añadir".

### 7. Estrategia de pruebas
- **Node:** `tique.js` (esquema, validación, juntar, proponer, ejemplo inventado), excepciones y `SHELL_FILES`.
- **Navegador:** menú, pantalla con un cliente falso (estados, errores, revisión, añadir, salir) y `crearProductos`.
- **Manual:** el ticket real con la clave real en el móvil.

## Risks / Trade-offs

- [Claude lee mal una línea] → todo es editable y se puede desmarcar.
- [Un ticket muy largo no se lee bien en una foto] → dos lecturas.
- [Plazos sugeridos poco precisos] → se ven como fecha editable y se corrigen; así se aprenden.
- [Coste] → una petición por foto, solo al elegirla; el límite de gasto de la cuenta lo acota.
