# product-list Specification

## Purpose

Define el Listado, la pestaña «Caducidades» del inicio: muestra todos los productos guardados en el dispositivo ordenados por caducidad, con su urgencia bien visible, permite filtrarlos por estado y lleva al alta y al detalle.

## Requirements

### Requirement: Productos del listado
Listado SHALL mostrar los productos guardados en el dispositivo que no estén eliminados, en el orden por caducidad de `product-model` (los más próximos o ya caducados primero). La lista MUST funcionar sin conexión.

#### Scenario: Orden del listado
- **WHEN** hay guardados "Queso" (caduca en 10 días), "Leche" (en 3 días) y "Yogur" (caducado ayer)
- **THEN** Listado muestra, de arriba abajo, "Yogur", "Leche" y "Queso"

#### Scenario: Productos eliminados
- **WHEN** un producto guardado está marcado como eliminado
- **THEN** no aparece en Listado

### Requirement: Información de cada producto
Cada producto del listado SHALL mostrarse en una fila compacta con su foto (o un icono genérico), su nombre en una línea y, debajo, el texto relativo de caducidad de `product-model` y la fecha corta ("21 nov", o "30 ene 2027" si es de otro año). La cantidad con su unidad ("0,5 kg") MUST mostrarse a la derecha solo si no es 1 ud. La fila MUST NOT mostrar "Caduca el …" ni "Cantidad:". El nombre MUST mostrarse como texto, nunca como HTML.

#### Scenario: Tarjeta completa
- **WHEN** hoy es 2026-11-17 y hay un producto "Leche entera" que caduca el 2026-11-20 con cantidad 2 y unidad "ud"
- **THEN** su fila muestra "Leche entera", "En 3 días", "20 nov" y "2 ud"

#### Scenario: Cantidad de una unidad
- **WHEN** un producto tiene cantidad 1 y unidad "ud"
- **THEN** su fila no muestra ninguna cantidad

#### Scenario: Cantidad decimal
- **WHEN** un producto tiene cantidad 0.5 y unidad "kg"
- **THEN** su fila muestra "0,5 kg"

#### Scenario: Fecha de otro año
- **WHEN** hoy es 2026-11-25 y un producto caduca el 2027-01-30
- **THEN** su fila muestra "30 ene 2027"

#### Scenario: Producto con foto predeterminada
- **WHEN** un producto tiene la foto predeterminada "Leche"
- **THEN** su fila muestra la imagen de "Leche" en el lugar de la foto

#### Scenario: Producto sin foto
- **WHEN** un producto tiene foto de tipo "ninguna"
- **THEN** su fila muestra un icono genérico de producto en el lugar de la foto

#### Scenario: Nombre con marcado
- **WHEN** un producto se llama `<b>Pan</b>`
- **THEN** la fila muestra literalmente `<b>Pan</b>` y no aplica ningún formato

### Requirement: Indicador de urgencia
El texto relativo de caducidad de cada fila SHALL mostrarse con el color de texto de su nivel de urgencia de `product-model` (rojo, naranja o verde de `ui-theme`), con contraste suficiente sobre el fondo de la fila. El color MUST ir siempre con el texto, para que la urgencia no dependa solo de distinguir colores, y la fila MUST NOT llevar además borde ni etiqueta de color.

#### Scenario: Colores por nivel
- **WHEN** hay un producto que caducó hace 3 días, uno que caduca en 2 días, uno en 5 días y otro en 12 días
- **THEN** sus textos relativos son rojo, rojo, naranja y verde, y dicen "Hace 3 días", "En 2 días", "En 5 días" y "En 12 días"

### Requirement: Filtros por estado
Listado SHALL ofrecer tres filtros excluyentes, en este orden: "Todos" (por defecto), "Caducados" (fecha de caducidad anterior a hoy) y "Esta semana" (caducan hoy o en los próximos 7 días y aún no han caducado). Cada filtro MUST mostrar junto a su nombre el número de productos que cumplen su condición ("Caducados · 3"). El filtro activo MUST verse marcado y conservar el orden de la lista. Al volver a Listado desde otra pantalla MUST mantenerse el último filtro elegido.

#### Scenario: Filtro Pronto
- **WHEN** hay productos que caducan dentro de −1, 0, 7 y 8 días y el usuario elige "Esta semana"
- **THEN** se muestran solo los de 0 y 7 días

#### Scenario: Filtro Caducadas
- **WHEN** hay productos que caducan dentro de −3, −1, 0 y 5 días y el usuario elige "Caducados"
- **THEN** se muestran solo los de −3 y −1 días, en ese orden

#### Scenario: Contadores
- **WHEN** hay productos que caducan dentro de −3, −1, 0, 5 y 20 días
- **THEN** los filtros dicen "Todos · 5", "Caducados · 2" y "Esta semana · 2"

#### Scenario: Filtro conservado
- **WHEN** el usuario elige "Esta semana", abre el Detalle de un producto y vuelve a Listado
- **THEN** el filtro "Esta semana" sigue activo

### Requirement: Estados vacíos
Si no hay ningún producto guardado, Listado SHALL mostrar un mensaje que lo indique e invite a añadir uno con "Añadir". Si hay productos pero ninguno cumple el filtro activo (sin búsqueda), MUST mostrar un mensaje propio de ese filtro, distinto del anterior.

#### Scenario: Sin productos
- **WHEN** no hay ningún producto guardado
- **THEN** Listado muestra "Todavía no hay productos" con una invitación a pulsar "Añadir", sin buscador ni filtros, y el botón "Añadir" sigue visible

#### Scenario: Filtro sin resultados
- **WHEN** hay productos pero ninguno caducado y el usuario elige "Caducados"
- **THEN** Listado muestra "No hay productos caducados" en lugar de la lista

#### Scenario: Esta semana sin resultados
- **WHEN** hay productos pero ninguno caduca en los próximos 7 días y el usuario elige "Esta semana"
- **THEN** Listado muestra "No hay productos que caduquen esta semana"

### Requirement: Error al cargar los productos
Si los productos no se pueden leer del almacenamiento local, Listado SHALL mostrar un mensaje de error en español con un botón "Reintentar" que vuelve a intentar la lectura. El resto de la app (cabecera con el acceso a Ajustes y botón "Añadir") MUST seguir funcionando.

#### Scenario: Almacenamiento no disponible
- **WHEN** el almacenamiento local falla al abrir Listado
- **THEN** se muestra "No se pudieron cargar los productos" con el botón "Reintentar", y el acceso a Ajustes y "Añadir" siguen funcionando

#### Scenario: Reintento correcto
- **WHEN** tras el error el almacenamiento vuelve a estar disponible y el usuario pulsa "Reintentar"
- **THEN** se muestra la lista de productos

### Requirement: Navegación desde el listado
Listado SHALL tener un botón flotante con el icono + y el texto "Añadir" que abre un menú con "Producto" (abre Nuevo producto) y "Desde ticket" (abre Leer ticket). El menú se cierra con Escape o tocando fuera. Pulsar cualquier producto MUST abrir el Detalle de ese producto, salvo en el modo selección, en el que lo marca o lo desmarca. En ese modo "Añadir" no se muestra.

#### Scenario: Abrir el detalle
- **WHEN** el usuario pulsa el producto con id `abc`
- **THEN** se muestra la pantalla Detalle del producto `abc`

#### Scenario: Añadir producto
- **WHEN** el usuario pulsa "Añadir" y después "Producto"
- **THEN** se muestra Nuevo producto

#### Scenario: Añadir desde ticket
- **WHEN** el usuario pulsa "Añadir" y después "Desde ticket"
- **THEN** se muestra Leer ticket

#### Scenario: Cerrar el menú
- **WHEN** el menú está abierto y el usuario pulsa Escape
- **THEN** se cierra sin cambiar de pantalla

#### Scenario: Añadir en el modo selección
- **WHEN** el modo selección está activo
- **THEN** no se ve "Añadir", y vuelve a verse al salir del modo

### Requirement: Días restantes actualizados
Los días restantes, la urgencia, las secciones, los filtros y sus contadores SHALL calcularse con la fecha del día en que se muestran. Si la app vuelve a primer plano después de haber estado en segundo plano, Listado MUST recalcularlos.

#### Scenario: La app vuelve al día siguiente
- **WHEN** Listado quedó abierto con un producto que caducaba "Mañana" y el usuario vuelve a la app al día siguiente
- **THEN** el producto muestra "Hoy" sin tener que recargar

### Requirement: Deslizar para mostrar Eliminar
Deslizar una tarjeta hacia la izquierda más allá de un umbral SHALL dejarla desplazada con un botón "Eliminar" visible a su derecha. Si el desplazamiento no llega al umbral, la tarjeta MUST volver a su sitio. El desplazamiento vertical de la lista MUST seguir funcionando con normalidad. Solo una tarjeta puede estar abierta: abrir otra, deslizarla a la derecha o tocar fuera de ella la cierra. En el modo selección las tarjetas MUST NOT deslizarse.

#### Scenario: Deslizar lo suficiente
- **WHEN** el usuario desliza la tarjeta de "Leche" hacia la izquierda más allá del umbral y suelta
- **THEN** la tarjeta queda desplazada y se ve el botón "Eliminar"

#### Scenario: Deslizar poco
- **WHEN** el usuario desliza la tarjeta hacia la izquierda sin llegar al umbral y suelta
- **THEN** la tarjeta vuelve a su sitio y no se ve "Eliminar"

#### Scenario: Gesto vertical
- **WHEN** el usuario arrastra el dedo sobre una tarjeta sobre todo en vertical
- **THEN** la lista se desplaza y la tarjeta no se abre

#### Scenario: Tocar una tarjeta abierta
- **WHEN** la tarjeta de "Leche" está abierta y el usuario la toca
- **THEN** la tarjeta se cierra y no se abre el Detalle

#### Scenario: Una sola abierta
- **WHEN** la tarjeta de "Leche" está abierta y el usuario abre la de "Queso"
- **THEN** la de "Leche" se cierra

#### Scenario: Deslizar en el modo selección
- **WHEN** el modo selección está activo y el usuario desliza la fila de "Leche" hacia la izquierda
- **THEN** la fila no se mueve ni aparece su botón "Eliminar"

#### Scenario: Entrar con una tarjeta abierta
- **WHEN** la tarjeta de "Leche" está abierta y el usuario pulsa "Seleccionar"
- **THEN** la tarjeta se cierra y "Leche" se muestra con su casilla sin marcar

### Requirement: Eliminar desde el listado
Pulsar "Eliminar" en una tarjeta abierta SHALL pedir confirmación indicando el nombre del producto. Si se confirma, MUST eliminarlo según `product-storage` y quitarlo de la lista sin salir de Listado (con el estado vacío que corresponda). Si no, la tarjeta se cierra sin cambios. Si la eliminación falla, MUST mostrar un mensaje de error en español y conservar el producto en la lista.

#### Scenario: Eliminar confirmado
- **WHEN** el usuario abre la tarjeta de "Leche", pulsa "Eliminar" y confirma
- **THEN** "Leche" deja de existir en el almacenamiento y desaparece de la lista

#### Scenario: Eliminar el último producto
- **WHEN** solo hay un producto y el usuario lo elimina deslizando
- **THEN** Listado muestra "Todavía no hay productos"

#### Scenario: Eliminar cancelado
- **WHEN** el usuario pulsa "Eliminar" en una tarjeta abierta y en la confirmación elige no eliminar
- **THEN** la tarjeta se cierra y el producto sigue en la lista

#### Scenario: Fallo al eliminar
- **WHEN** el almacenamiento local falla al eliminar desde el listado
- **THEN** se muestra "No se pudo eliminar el producto. Inténtalo de nuevo." y el producto sigue en la lista

### Requirement: Secciones del listado
Listado SHALL mostrar los productos visibles agrupados en las secciones de `product-model` ("Caducados", "Esta semana" y "Más adelante"), en ese orden. Cada sección MUST tener una cabecera con su título y el número de productos que contiene, y MUST NOT mostrarse si no tiene ninguno. Dentro de cada sección se conserva el orden por caducidad.

#### Scenario: Tres secciones
- **WHEN** hoy es 2026-11-25 y hay productos que caducan dentro de −20, −1, 0, 4, 9 y 60 días
- **THEN** Listado muestra "Caducados" con 2, "Esta semana" con 2 y "Más adelante" con 2, en ese orden, y cada cabecera indica su número

#### Scenario: Sección vacía oculta
- **WHEN** ningún producto ha caducado
- **THEN** no aparece la sección "Caducados"

#### Scenario: Una sección con un filtro
- **WHEN** el usuario elige el filtro "Caducados"
- **THEN** solo se ve la sección "Caducados", con su cabecera

### Requirement: Búsqueda por nombre
Listado SHALL tener un buscador "Buscar producto" que, al escribir, muestra solo los productos del filtro activo cuyo nombre contiene el texto, sin distinguir mayúsculas ni acentos; vacío, MUST mostrar todos los del filtro. Si ninguno coincide, MUST mostrar "Ningún producto coincide con «texto»", con el texto tal cual. Los contadores de los filtros MUST NOT depender de la búsqueda. Sin productos guardados no se muestra, y al volver a Listado aparece vacío.

#### Scenario: Buscar sin acentos
- **WHEN** hay "Plátano", "Pan" y "Leche" y el usuario escribe "PLATANO"
- **THEN** solo se ve "Plátano"

#### Scenario: Búsqueda y filtro
- **WHEN** hay "Leche" caducada y "Leche de avena" que caduca en 20 días, el filtro activo es "Caducados" y el usuario escribe "leche"
- **THEN** solo se ve "Leche"

#### Scenario: Sin coincidencias
- **WHEN** el usuario escribe "zzz"
- **THEN** se muestra "Ningún producto coincide con «zzz»" y el botón "Añadir" sigue visible

#### Scenario: Contadores con búsqueda
- **WHEN** hay 3 productos caducados y el usuario escribe un texto que solo coincide con uno de ellos
- **THEN** el filtro sigue mostrando "Caducados · 3"

#### Scenario: Búsqueda vacía al volver
- **WHEN** el usuario busca "leche", abre el Detalle de un producto y vuelve a Listado
- **THEN** el buscador está vacío y se ven todos los productos del filtro activo

### Requirement: Añadir sin tapar la lista
El botón "Añadir" SHALL quedar fijo abajo a la derecha, por encima de la zona segura. Al desplazar la lista hasta el final, la última fila MUST quedar entera por encima del botón.

#### Scenario: Última fila visible
- **WHEN** hay suficientes productos para desplazar la lista y el usuario llega al final, a 390 px de ancho
- **THEN** el borde inferior de la última fila queda por encima del borde superior de "Añadir"

### Requirement: Modo selección
Listado SHALL tener un botón "Seleccionar" junto al buscador que activa el modo selección. En él cada fila MUST mostrar una casilla, y tocarla la marca o la desmarca. Al entrar con él no hay nada marcado. "Cancelar" MUST salir del modo sin eliminar nada. Sin productos guardados, "Seleccionar" no se muestra. La selección no se conserva al salir del modo ni de la pantalla.

#### Scenario: Entrar en el modo selección
- **WHEN** el usuario pulsa "Seleccionar"
- **THEN** todas las filas muestran una casilla sin marcar, aparece la barra inferior y "Seleccionar" y "Añadir" dejan de verse

#### Scenario: Marcar y desmarcar
- **WHEN** el usuario toca la fila de "Leche" y después la vuelve a tocar
- **THEN** la casilla se marca y después se desmarca, sin abrir el Detalle

#### Scenario: Cancelar la selección
- **WHEN** hay 2 productos marcados y el usuario pulsa "Cancelar"
- **THEN** la lista vuelve a su estado normal con todos los productos y, si entra de nuevo, no hay nada marcado

#### Scenario: Listado vacío sin Seleccionar
- **WHEN** no hay productos guardados
- **THEN** no se ve "Seleccionar"

### Requirement: Mantener pulsado para seleccionar
Mantener el dedo sobre un producto alrededor de medio segundo, sin moverlo, SHALL activar el modo selección con ese producto marcado. Levantar el dedo MUST NOT desmarcarlo ni abrir el Detalle, y MUST NOT aparecer el menú del navegador para enlaces. Un toque corto, deslizar o desplazar la lista MUST seguir funcionando igual. La fila pulsada MUST quedarse donde estaba.

#### Scenario: Mantener pulsado un producto
- **WHEN** el usuario mantiene el dedo sobre "Leche" y después lo levanta
- **THEN** todas las filas muestran su casilla, solo "Leche" está marcada y la barra dice "Eliminar (1)"

#### Scenario: Toque corto
- **WHEN** el usuario toca "Leche" y levanta el dedo enseguida
- **THEN** se abre su Detalle y no se activa el modo selección

#### Scenario: Mover el dedo antes de tiempo
- **WHEN** el usuario pone el dedo sobre "Leche" y lo mueve para deslizar la fila o desplazar la lista
- **THEN** no se activa el modo selección

#### Scenario: Sin menú del navegador
- **WHEN** el usuario mantiene el dedo sobre un producto
- **THEN** no se abre el menú del enlace

#### Scenario: La fila pulsada no se mueve
- **WHEN** la lista está desplazada y el usuario mantiene pulsado un producto
- **THEN** su fila sigue en el mismo sitio de la pantalla al aparecer las casillas

### Requirement: Marcar una sección entera
En el modo selección, la cabecera de cada sección SHALL tener un botón "Todos" que marca todos sus productos visibles. Si ya están todos marcados, el botón MUST decir "Ninguno" y desmarcarlos. No afecta a las demás secciones.

#### Scenario: Marcar los caducados
- **WHEN** hay 3 productos en "Caducados" y 2 en "Esta semana" y el usuario pulsa "Todos" en "Caducados"
- **THEN** quedan marcados solo los 3 caducados y el botón de esa sección dice "Ninguno"

#### Scenario: Desmarcar la sección
- **WHEN** todos los productos de "Caducados" están marcados y el usuario pulsa "Ninguno"
- **THEN** ninguno de ellos queda marcado

#### Scenario: Completar la sección a mano
- **WHEN** el usuario marca uno a uno todos los productos de una sección
- **THEN** su botón pasa a decir "Ninguno"

### Requirement: Solo se selecciona lo visible
En el modo selección SHALL poderse buscar y cambiar de filtro. Los productos marcados que dejan de verse MUST desmarcarse, y MUST NOT volver a marcarse solos al verse de nuevo. Los que siguen a la vista conservan su marca.

#### Scenario: Buscar con productos marcados
- **WHEN** "Leche" y "Pan" están marcados y el usuario escribe "leche"
- **THEN** "Leche" sigue marcada, la barra indica 1 y, al vaciar el buscador, "Pan" aparece sin marcar

#### Scenario: Cambiar de filtro con productos marcados
- **WHEN** hay marcados un producto caducado y otro que caduca en 20 días y el usuario elige el filtro "Caducados"
- **THEN** solo queda marcado el caducado

#### Scenario: Todos con una búsqueda
- **WHEN** hay 3 caducados, la búsqueda muestra solo uno y el usuario pulsa "Todos" en "Caducados"
- **THEN** solo queda marcado el que se ve

### Requirement: Barra de selección
En el modo selección SHALL verse una barra fija abajo, por encima de la zona segura, con "Cancelar" y "Eliminar (N)", donde N es el número de marcados. Con N igual a 0, "Eliminar" MUST estar desactivado. La barra MUST NOT tapar la última fila al llegar al final de la lista, y MUST caber sin cortes a 360 px de ancho.

#### Scenario: Contador de la barra
- **WHEN** el usuario marca 3 productos y desmarca uno
- **THEN** la barra muestra "Eliminar (2)"

#### Scenario: Nada marcado
- **WHEN** no hay ningún producto marcado
- **THEN** "Eliminar (0)" está desactivado

#### Scenario: Última fila sobre la barra
- **WHEN** hay suficientes productos para desplazar la lista y el usuario llega al final, a 360 px de ancho
- **THEN** la última fila queda entera por encima de la barra

### Requirement: Eliminar los seleccionados
"Eliminar (N)" SHALL pedir una sola confirmación con el número de productos, o con el nombre si es uno. Al confirmar, MUST eliminarlos todos según `product-storage`, quitarlos de la lista y salir del modo selección. Si no se confirma, MUST seguir en el modo con la misma selección. Mientras se eliminan, la barra y las casillas no responden.

#### Scenario: Eliminar varios confirmado
- **WHEN** hay 5 productos, el usuario marca 3, pulsa "Eliminar (3)" y confirma "¿Eliminar 3 productos?"
- **THEN** esos 3 dejan de existir, la lista muestra los otros 2 y vuelve a su estado normal

#### Scenario: Eliminar uno desde la selección
- **WHEN** el usuario marca solo "Leche" y pulsa "Eliminar (1)"
- **THEN** la confirmación dice "¿Eliminar «Leche»?"

#### Scenario: Eliminar varios cancelado
- **WHEN** el usuario marca 3 productos, pulsa "Eliminar (3)" y en la confirmación elige no eliminar
- **THEN** no se elimina nada y los 3 siguen marcados

#### Scenario: Eliminar toda la lista
- **WHEN** el usuario marca todos los productos, los elimina y confirma
- **THEN** Listado muestra "Todavía no hay productos"

### Requirement: Fallo al eliminar los seleccionados
Si la eliminación de varios falla, Listado SHALL mostrar un mensaje de error en español junto a la barra, conservar todos los productos y mantener el modo con la misma selección para poder reintentar.

#### Scenario: Fallo al eliminar varios
- **WHEN** hay 3 productos marcados y el almacenamiento falla al eliminarlos
- **THEN** se muestra "No se pudieron eliminar los productos. Inténtalo de nuevo.", siguen todos en la lista y los 3 siguen marcados

#### Scenario: Reintentar la eliminación
- **WHEN** tras el fallo el usuario vuelve a eliminar, confirma y el almacenamiento responde
- **THEN** se eliminan los 3 y el mensaje de error desaparece

### Requirement: Selección accesible
Las filas en modo selección SHALL poder marcarse con teclado y anunciarse como casillas con su nombre y su estado. El botón de cada sección MUST indicar en su nombre accesible a qué sección se refiere, y los cambios en el número de marcados MUST anunciarse. El foco MUST NOT perderse al marcar, al entrar ni al salir del modo. Los botones MUST tener el tamaño táctil mínimo.

#### Scenario: Marcar con el teclado
- **WHEN** el foco está en la fila de "Leche" en modo selección y el usuario pulsa la barra espaciadora
- **THEN** la casilla se anuncia marcada y el foco sigue en esa fila

#### Scenario: Foco al entrar y al salir
- **WHEN** el usuario pulsa "Seleccionar" y después "Cancelar"
- **THEN** el foco pasa a "Cancelar" y después vuelve a "Seleccionar"

#### Scenario: Nombre del botón de sección
- **WHEN** un lector de pantalla llega al botón "Todos" de "Caducados"
- **THEN** su nombre accesible incluye "Todos" y "Caducados"
