# product-list

## ADDED Requirements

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

## MODIFIED Requirements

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
