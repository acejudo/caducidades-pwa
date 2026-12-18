# Design

## Context

El inicio es el Listado (`#/listado`). Su cabecera, pintada por `ui.js`, lleva el título, el icono de sincronización (`mostrarSincronizacion`) y la acción de Ajustes que devuelve la pantalla. Los plazos aprendidos ya tienen un recorrido completo que sirve de modelo: módulo puro, almacén propio en IndexedDB (versión 3), archivo propio en Drive (`plazos.json`) y una fase propia en el sincronizador. `fusionar`, `purgar`, `planificar` y `guardarFusionados` solo usan `id`, `actualizado` y `eliminado`, así que valen para cualquier colección. El diseño de referencia es la opción A del lienzo enlazado en la propuesta.

## Goals / Non-Goals

**Goals:**
- Reutilizar la maquinaria de los plazos (almacén, fusión y fase de Drive) en lugar de crear otra.
- Que la pantalla funcione igual sin conexión y que lo que llega del otro móvil se vea sin salir de ella.

**Non-Goals:**
- Pasar lo comprado a la nevera y sugerir qué reponer (cambio posterior).
- Agrupar por tienda o por pasillo, reordenar a mano o editar una fila ya añadida (se borra y se añade otra).
- Avisar al otro móvil al instante: llega en la siguiente sincronización, como el resto.

## Decisions

### 1. Datos (`compra.js`, puro)
Cada producto es `{ id, nombre, cantidad, anadidoPor, anadido, comprado, eliminado, actualizado }`:
- `id`: UUID (`crypto.randomUUID()`, validado con `esIdProducto`).
- `cantidad`: `''` si no hay.
- `anadidoPor`: email en minúsculas, de hasta 254 caracteres y con una sola @.
- `anadido`: fecha y hora ISO. Ordena «Por comprar».
- `comprado`: fecha y hora ISO, o `null` si falta por comprar. Ordena «Comprado».

Funciones: `validarArticulo`, `nuevoArticulo(datos, sesion, ahora)`, `comprar` y `devolver` (cambian `comprado` y `actualizado`), `separar(lista)` → `{ porComprar, comprados }` ya ordenadas, `buscarRepetido(nombre, lista)` y `autor(email, sesion)` → «ti» o la parte antes de la @. La comparación de nombres usa `simplificar` de `formato.js` y colapsa los espacios.

Alternativa descartada: un id calculado a partir del nombre, como en los plazos. Dos personas que añaden «Leche» por separado coincidirían, pero «Leche» comprada y «Leche» otra vez pendiente pisarían una el estado de la otra. Con UUID, el raro caso de un repetido entre dos móviles se ve y se borra deslizando.

Volver a añadir un nombre que está en «Comprado» reutiliza ese producto (`anadido` = ahora, `comprado` = `null`, la cantidad nueva y `anadidoPor` = la sesión) en lugar de crear otro. Así no aparece dos veces.

### 2. Almacén (`storage.js`, versión 4)
Almacén `compra` con clave `id`, creado en el `case 3` de `migrar`. Funciones:
- `listarCompra()`: sin bajas.
- `listarTodaLaCompra()`: con bajas.
- `guardarArticulo(articulo)`: alta o cambio. Comprueba `COMPRA_MAX` en las altas y lanza `ErrorLimiteCompra`.
- `borrarArticulos(ids)`: baja de uno o de varios en una sola transacción, con un solo aviso. Lo usan deslizar y «Vaciar».
- `guardarCompraSincronizada(lista, idsPurgados)`: no avisa.

Las escrituras del usuario emiten `cambiosLocales` ('cambio').

### 3. Drive y sincronizador
- `sincronizacion.js`: `leerCompra(texto, ahora)` y `prepararCompra(lista, ahora)`, con `ErrorCompraNoValida` y `ErrorCompraLlena`. Son iguales a los de plazos: versión 1, tope de productos y de bytes al leer y al escribir, productos no válidos ignorados y fechas futuras recortadas.
- `drive.js`: `buscarCompra(carpetaId)` y `crearCompra(carpetaId, texto)`, parametrizando por nombre de archivo las funciones de plazos en vez de copiarlas.
- `sincronizador.js`: `faseCompra` justo después de `sincronizarArchivo` y antes de las fotos. Es una función común con `sincronizarPlazos`, `sincronizarColeccion({ buscar, crear, leer, preparar, tope, listarTodos, guardarSincronizados })`, para no duplicar el bucle de reintentos. `ErrorNoDisponible` se convierte en un error propio, para no relocalizar la lista, y `ErrorArchivoGrande` en `ErrorCompraNoValida`. Mensajes nuevos en `MENSAJES`: `compra` y `compraLlena`.

Va antes que las fotos porque es lo que más prisa corre (se usa en la tienda) y pesa poco. Las fotos pueden tardar.

Alternativa descartada: meter la compra dentro de `caducidades.json`. Una versión anterior de la app reescribe ese archivo sin los campos que no conoce y borraría la compra del otro móvil. Con un archivo aparte, una versión anterior simplemente lo ignora.

### 4. Pestañas (`pestanas-inicio.js`)
`crearPestanasInicio({ actual: 'caducidades' | 'compra', contarPendientes })` → `{ elemento, actualizar(n) }`. Son dos enlaces (`#/listado` y `#/compra`) dentro de un `nav` con `aria-label="Inicio"`, y el actual lleva `aria-current="page"`. El estilo es el control segmentado de la opción A (fondo gris, la seleccionada en blanco). No son `role="tab"`, porque cada una cambia de ruta en lugar de mostrar un panel. `contarPendientes` lee `listarCompra()`; si falla, la pestaña dice «Compra» sin número.

Se pintan arriba del contenido de Listado y de Compra, debajo de la cabecera. La cabecera sigue igual: el título de la ruta («Caducidades» o «Compra»), el icono de sincronización y Ajustes. Las dos pantallas devuelven la misma `accionCabecera` de Ajustes, que se saca a una función compartida.

Alternativa descartada: meter las pestañas dentro de la cabecera de `ui.js`. Obligaría a `ui.js` a leer el almacén y a saber qué ruta es «inicio».

### 5. Pantalla (`pantalla-compra.js`)
`crearPantallaCompra({ listar, guardar, borrar, sesion, ahora, confirmar, avisar, sincronizador })` → `{ elemento, cargado, accionCabecera }`, con valores por defecto reales. No importa `ui.js`, `auth.js` ni `config.js`: `ui.js` le pasa `sesionActual()` y el sincronizador.

- **Formulario:** `<form>` con el nombre (`enterkeyhint="done"`), la cantidad (unos 90 px) y el botón +. Al enviar: validar, `buscarRepetido` y guardar; después vaciar los campos y devolver el foco al nombre. El aviso de repetido y el de lista llena usan `mostrarAviso` (`feedback.js`) y no vacían los campos.
- **Filas:** cada fila es un `<button role="checkbox" aria-checked>` con el nombre, la cantidad y el autor, dentro de la estructura `.tarjeta-deslizable` / `.tarjeta` / `.tarjeta__eliminar` que espera `activarDeslizar`. Si el gesto ha abierto la fila, el toque no la marca (como el Listado, que no abre el Detalle).
- **Actualización optimista:** se pinta el cambio y, si el guardado falla, se vuelve a leer y se muestra el error.
- **Al sincronizar:** se suscribe al sincronizador y, cuando la fase pasa de `sincronizando` a otra, vuelve a leer y a pintar. Solo vuelve a pintar las secciones, no el formulario, para no perder lo escrito ni el foco. Deja de escuchar cuando el elemento sale del documento (el mismo patrón que `estado-sincronizacion.js`).

Borrar deslizando no pide confirmación, a diferencia del Listado. Un artículo de la compra se vuelve a escribir en un segundo, y en la tienda una confirmación por fila molesta. «Vaciar», que borra varios de golpe, sí la pide.

### 6. Rutas
En `app.js`: `registrar('/compra', { titulo: 'Compra', mostrarSincronizacion: true, render: pantallas.compra })`, antes de las rutas con parámetro. Sin `padre`: es una pantalla de inicio. En `ui.js`: `pantallas.compra`. `tests/navegacion.test.js` ya comprueba que la ruta tiene su pantalla.

Ajustes conserva `padre: '/listado'`. Si se abre desde Compra, la flecha vuelve con `history.back()` a Compra, porque hay historial dentro de la app.

### 7. Constantes
En `constantes.js`: `COMPRA_MAX = 500`, `COMPRA_MAX_BYTES = 256 * 1024`, `COMPRA_NOMBRE_MAX = 100`, `COMPRA_CANTIDAD_MAX = 20` y `DRIVE_COMPRA = 'compra.json'`. Los módulos nuevos van en `SHELL_FILES` de `sw.js`.

### 8. Estrategia de pruebas
- **Node** (`npm test`): `compra.js` (validación, orden, repetidos con mayúsculas, tildes y espacios, y autor), `leerCompra`/`prepararCompra` (topes, productos no válidos y fechas futuras), las funciones nuevas de `drive.js` con `fetch` simulado, las constantes y `SHELL_FILES`.
- **Navegador** (`npm run test:navegador`), con la base de datos `caducidades-pruebas`:
  - almacén y migración desde la versión 3;
  - pantalla Compra: añadir, repetido, marcar, deslizar, vaciar, lista vacía, lista llena, error al guardar, que no quede texto suelto y que la lista se actualice tras sincronizar;
  - pestañas en Listado y Compra, y que el contador cambie al marcar;
  - sincronizador con dobles de Drive: archivo nuevo, archivo de otra cuenta, fusión, fallo y orden de las fases.
- **Capturas** (`captura-app.mjs`): Compra vacía y con datos, y Listado con las pestañas, a 360 y 390 px de ancho.
- **Manual:** dos móviles reales con Drive real (`compra.json` en la carpeta, una compra hecha en uno se ve en el otro) y el uso sin conexión en el móvil instalado.

## Risks / Trade-offs

- [Las pestañas restan unos 50 px al Listado, que hoy muestra unos 9 productos a 390×844] → control segmentado compacto (40 px de alto). Se mide con una captura y se actualiza `docs/DESIGN.md` §5.1.
- [Los dos móviles añaden el mismo nombre a la vez sin conexión] → salen dos filas. Se borra una deslizando. Aceptado frente a un id por nombre (§1).
- [El email de cada persona queda escrito en `compra.json`] → ese archivo solo lo ven las cuentas con acceso a la carpeta, que ya ven al dueño de cada archivo.
- [La compra va antes de las fotos: si falla, las fotos y los plazos esperan] → el error se ve y queda pendiente. La siguiente sincronización lo reintenta todo.
- [IndexedDB pasa a la versión 4; una versión anterior de la app no abriría la base de datos] → como en la versión 3: se corrige publicando. La pareja debe actualizar antes de usarla (ya está en las notas de la hoja de ruta).
- [Las bajas cuentan para el máximo de 500 durante 90 días] → con un uso normal (decenas por semana) no se llega. Si se llega, el mensaje pide vaciar lo comprado.

## Migration Plan

Se despliega como siempre: *push* a `main`, el *workflow* en verde y abrir y cerrar la app. La migración a la versión 4 es automática y solo añade un almacén. Para volver atrás, se publica una versión posterior que conserve la versión 4 de la base de datos.
