# shopping-list Specification

## Purpose
Define la lista de la compra compartida: qué guarda cada producto, cómo se añade, se marca como comprado y se borra, y cómo se muestra en la pantalla Compra.

## Requirements

### Requirement: Producto de la lista de la compra
Un producto de la lista de la compra SHALL tener id, nombre (1 a 100 caracteres tras quitar los espacios de los extremos), cantidad opcional (texto libre de hasta 20 caracteres), el email de quien lo añadió, la fecha en que se añadió, la fecha en que se compró (vacía si falta por comprar), marca de baja y fecha de modificación. Un valor no válido MUST impedir guardarlo.

#### Scenario: Producto válido
- **WHEN** se guarda «Leche» con cantidad «2 brik»
- **THEN** queda en «Por comprar» con esa cantidad y el email de la sesión

#### Scenario: Valores no válidos
- **WHEN** se intenta guardar un nombre vacío o de solo espacios, un nombre de 101 caracteres o una cantidad de 21
- **THEN** no se guarda

### Requirement: Añadir a la lista
La pantalla Compra SHALL tener arriba un campo «Añadir algo…», un campo pequeño «Cantidad» opcional y un botón + con el nombre accesible «Añadir». Al añadir, el producto MUST aparecer el primero de «Por comprar», los campos se vacían y el foco vuelve al nombre. Con el nombre vacío, MUST NOT añadirse nada.

#### Scenario: Añadir con cantidad
- **WHEN** el usuario escribe «Huevos» y «1 docena» y pulsa +
- **THEN** «Huevos» aparece el primero de «Por comprar» con «1 docena», y los dos campos quedan vacíos

#### Scenario: Añadir con Intro
- **WHEN** el usuario escribe «Pan» y pulsa Intro en el teclado
- **THEN** se añade «Pan» sin cantidad

#### Scenario: Nombre vacío
- **WHEN** el usuario pulsa + sin escribir nombre
- **THEN** no se añade nada

### Requirement: Nombre repetido
Si el nombre ya está en «Por comprar», sin distinguir mayúsculas, tildes ni espacios repetidos, la app SHALL NOT añadirlo y MUST mostrar el aviso breve «Ya está en la lista», sin borrar lo escrito. Si el nombre solo está en «Comprado», ese producto MUST volver a «Por comprar», el primero, con la cantidad escrita y como añadido por la sesión actual.

#### Scenario: Repetido en Por comprar
- **WHEN** «Leche» está en «Por comprar» y el usuario añade «leche»
- **THEN** se muestra «Ya está en la lista» y sigue habiendo una sola «Leche»

#### Scenario: Repetido con tildes
- **WHEN** «Plátanos» está en «Por comprar» y el usuario añade «platanos»
- **THEN** se muestra «Ya está en la lista»

#### Scenario: Repetido en Comprado
- **WHEN** «Café» está en «Comprado» y el usuario añade «Café» con cantidad «2»
- **THEN** «Café» vuelve el primero de «Por comprar» con «2», sin tachar, y no aparece dos veces

### Requirement: Secciones de la lista
La pantalla Compra SHALL mostrar la sección «Por comprar · N», con lo último añadido arriba, y debajo «Comprado · N», con lo último comprado arriba. Cada fila de «Por comprar» MUST mostrar el nombre, la cantidad si la hay y «Añadido por …». Las filas de «Comprado» MUST mostrar el nombre tachado y la casilla marcada. Una sección vacía MUST NOT mostrarse. Los textos se pintan siempre como texto.

#### Scenario: Orden de las secciones
- **WHEN** se añaden «Leche» y después «Huevos», y después se compra «Pan» y luego «Café»
- **THEN** «Por comprar» muestra «Huevos» antes que «Leche», y «Comprado» muestra «Café» antes que «Pan»

#### Scenario: Sin comprados
- **WHEN** no hay nada comprado
- **THEN** no se ve la sección «Comprado» ni el botón «Vaciar»

#### Scenario: Nombre con etiquetas
- **WHEN** un producto se llama `<b>Leche</b>`
- **THEN** se ve ese texto tal cual, sin negrita

### Requirement: Quién lo añadió
Cada fila de «Por comprar» SHALL mostrar «Añadido por ti» si lo añadió la sesión actual y, si no, «Añadido por» seguido de la parte del email antes de la @.

#### Scenario: Añadido por la sesión
- **WHEN** la sesión es `ana@example.com` y ella añadió «Leche»
- **THEN** la fila dice «Añadido por ti»

#### Scenario: Añadido por otra persona
- **WHEN** la sesión es `ana@example.com` y «Huevos» lo añadió `luis.perez@example.com`
- **THEN** la fila dice «Añadido por luis.perez»

### Requirement: Marcar como comprado
Tocar una fila de «Por comprar» SHALL pasarla a «Comprado», la primera. Tocar una fila de «Comprado» MUST devolverla a «Por comprar» en su lugar según la fecha en que se añadió. Cada fila MUST anunciarse como casilla, marcada o sin marcar, y tener la zona táctil mínima.

#### Scenario: Comprar
- **WHEN** el usuario toca «Leche» en «Por comprar»
- **THEN** «Leche» aparece la primera de «Comprado», tachada, y los contadores cambian

#### Scenario: Deshacer una compra
- **WHEN** el usuario toca «Leche» en «Comprado»
- **THEN** vuelve a «Por comprar» sin tachar

#### Scenario: Casilla accesible
- **WHEN** el lector de pantalla llega a «Leche» en «Comprado»
- **THEN** la anuncia como casilla marcada

### Requirement: Borrar un producto
Deslizar una fila hacia la izquierda SHALL mostrar el botón «Eliminar», como en el Listado. Pulsarlo MUST borrar el producto sin confirmación y mostrar el aviso breve «Eliminado de la lista».

#### Scenario: Borrar deslizando
- **WHEN** el usuario desliza «Tomates» y pulsa «Eliminar»
- **THEN** «Tomates» desaparece de la lista y se ve «Eliminado de la lista»

### Requirement: Vaciar lo comprado
Junto al título de «Comprado» SHALL haber un botón «Vaciar» que, tras confirmar con «¿Vaciar lo comprado?», borra todos los productos comprados y deja los de «Por comprar». Si se cancela, MUST NOT cambiar nada.

#### Scenario: Vaciar
- **WHEN** hay 3 comprados y 2 por comprar, y el usuario pulsa «Vaciar» y confirma
- **THEN** desaparece la sección «Comprado» y siguen los 2 por comprar

#### Scenario: Cancelar el vaciado
- **WHEN** el usuario pulsa «Vaciar» y cancela
- **THEN** siguen los 3 comprados

### Requirement: Lista vacía
Sin productos, la pantalla Compra SHALL mostrar «La lista está vacía» y «Añade lo que haga falta comprar», con el campo de añadir a la vista.

#### Scenario: Primera vez
- **WHEN** no hay ningún producto en la lista
- **THEN** se ven los dos textos y el campo «Añadir algo…»

### Requirement: Lista llena
Si el dispositivo ya guarda el máximo de productos de la compra, añadir SHALL mostrar «La lista de la compra está llena. Vacía lo comprado.» sin perder lo escrito.

#### Scenario: Añadir con la lista llena
- **WHEN** hay 500 productos guardados, contando las bajas sin purgar, y el usuario añade otro
- **THEN** se muestra el mensaje y el nombre sigue escrito

### Requirement: Error al guardar
Si no se puede guardar un cambio de la lista, la pantalla SHALL mostrar un mensaje en español y conservar lo que se veía antes del cambio.

#### Scenario: Fallo al marcar
- **WHEN** el almacenamiento falla al marcar «Leche» como comprada
- **THEN** «Leche» sigue en «Por comprar» y se ve «No se pudo guardar el cambio. Inténtalo de nuevo.»

### Requirement: Lista al día tras sincronizar
Con la pantalla Compra abierta, al terminar una sincronización la lista SHALL volver a leerse y pintarse, sin perder lo que se está escribiendo en los campos.

#### Scenario: Llega un producto del otro móvil
- **WHEN** la pantalla Compra está abierta y una sincronización trae «Huevos» añadido en el otro móvil
- **THEN** «Huevos» aparece en «Por comprar» sin salir de la pantalla
