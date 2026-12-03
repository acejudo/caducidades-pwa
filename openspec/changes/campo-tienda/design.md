# Design

## Context

A 360 px quedan 328 px útiles. Con la fecha, la ✕ y la tienda en una fila, la fecha queda en 136 px y necesita unos 169. Con la ✕ dentro del campo, el campo mide 190 y quedan unos 132 para la fecha, cuyo texto ocupa menos de 90. La alternativa de una fila propia para la tienda pasaba 21 px del alto disponible en la edición con notas.

## Goals / Non-Goals

**Goals:** conservar el alto actual del formulario.

**Non-Goals:** buscar o filtrar por tienda, y editar la lista de tiendas.

## Decisions

### 1. Modelo
`TIENDAS` y `TIENDA_MAX = 40` en `constantes.js`. `normalizarProducto` usa `textoOpcional` y `validarProducto` solo mira la longitud. Así valen los productos antiguos y los de tiendas no listadas. El archivo de Drive sigue en la versión 1: la lectura ya normaliza y valida cada producto.

### 2. Fila
Contenedor en rejilla `minmax(0, 1fr) 130px` con los dos `.campo`, cada uno con su etiqueta y su error. La ✕ va en posición absoluta dentro de `.campo__dentro`, con el relleno derecho del campo reservado para ella. No depende de que el calendario del dispositivo permita vaciar la fecha, que no siempre es así. La opción "Sin tienda" tiene valor vacío.

### 3. Última tienda
`ultima-tienda.js`, con el patrón de `preferenciaAvisos`: `localStorage`, almacenamiento inyectable y memoria si falla. Se guarda después de crear el producto con éxito. El formulario la recibe como dependencia, para no tocar la real en las pruebas.

Va en el dispositivo y no en Drive: cada uno puede comprar en sitios distintos.

### 4. Detalle
Un `dato('Tienda', …)` tras la fecha de compra, con un icono propio en `iconos.js`.

### 5. Estrategia de pruebas
- **Node:** modelo, constantes, lectura del archivo y `ultima-tienda.js` con almacenamiento falso.
- **Navegador:** formulario, última tienda, ancho a 360 px, alto a 390×740 y Detalle.
- **Manual:** móvil instalado y sincronización.

## Risks / Trade-offs

- [Una versión anterior no conoce el campo y puede descartarlo] → actualizar los dispositivos antes de poner la primera tienda.
- [Guardar la tienda anterior sin darse cuenta] → está a la vista y se corrige al editar.
- [La letra de Android es más ancha que la del PC] → prueba a 360 px y comprobación manual.
