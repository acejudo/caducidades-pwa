# product-form Specification

## Purpose

Define las pantallas Nuevo producto y Editar producto: un formulario único para crear y modificar productos en el almacenamiento local, con validación en español, confirmaciones antes de perder o borrar datos y vuelta al listado al terminar.

## Requirements

### Requirement: Campos del formulario
Nuevo producto y Editar producto SHALL mostrar, en este orden:
- en una misma fila, la miniatura de la foto y el campo Nombre;
- en una misma fila, Fecha de compra (opcional) y el desplegable Tienda;
- Fecha de caducidad (obligatoria), con los plazos rápidos;
- "Dónde lo guardas": un selector de cuatro opciones siempre a la vista (Nevera, Congelador, Despensa y Otros), que se guarda en la categoría del producto;
- Cantidad, con botones − y + junto a un desplegable de unidad (ud, pack, kg, g, l, ml);
- las notas plegadas.

Cada campo MUST tener su etiqueta visible; los obligatorios llevan `*` y los opcionales "(opcional)", salvo Tienda, que ya ofrece "Sin tienda". En Nuevo producto, la fecha de compra MUST venir rellena con la fecha de hoy del dispositivo.

#### Scenario: Formulario de alta vacío
- **WHEN** el usuario abre Nuevo producto el 25 de noviembre de 2026
- **THEN** ve los campos en ese orden, con la fecha de compra 25/11/2026, el nombre y la fecha de caducidad vacíos, "Sin tienda" (si no hay última tienda), cantidad 1, unidad "ud", "Nevera" seleccionada, "Añadir notas" y el botón "Guardar", sin "Cancelar" ni "Eliminar"

#### Scenario: Formulario de edición relleno
- **WHEN** el usuario abre Editar producto de un producto existente
- **THEN** ve todos sus datos en los campos, su ubicación seleccionada, el botón "Guardar" y la papelera "Eliminar producto" en la cabecera

#### Scenario: Edición sin fecha de compra
- **WHEN** el usuario abre Editar producto de un producto guardado sin fecha de compra
- **THEN** el campo Fecha de compra está vacío; no se rellena con la fecha de hoy

#### Scenario: Unidad fuera de la lista
- **WHEN** se edita un producto guardado con una unidad que no está en la lista (por ejemplo, "bote")
- **THEN** el desplegable incluye esa unidad, la muestra seleccionada y se conserva al guardar

#### Scenario: Elegir dónde se guarda
- **WHEN** el usuario toca "Congelador" en Nuevo producto, rellena el resto y guarda
- **THEN** el producto se guarda con la categoría "Congelador"

### Requirement: Botones de cantidad
El botón + SHALL sumar 1 a la cantidad sin pasar de 9999 (queda desactivado cuando sumar 1 pasaría del máximo) y el botón − MUST restar 1, sin bajar de 1 (en ese punto queda desactivado). La cantidad también MUST poder escribirse a mano, con coma o punto decimal.

#### Scenario: Sumar y restar
- **WHEN** la cantidad es 1 y el usuario pulsa + dos veces y − una vez
- **THEN** la cantidad es 2

#### Scenario: Mínimo
- **WHEN** la cantidad es 1
- **THEN** el botón − está desactivado

#### Scenario: Máximo
- **WHEN** la cantidad es 9999, o 9998,5
- **THEN** el botón + está desactivado, y vuelve a activarse al pulsar −

#### Scenario: Cantidad decimal escrita
- **WHEN** el usuario escribe "0,5" en la cantidad, elige "kg" y guarda
- **THEN** el producto se guarda con cantidad 0.5 y unidad "kg"

#### Scenario: Cantidad escrita por encima del máximo
- **WHEN** el usuario escribe "10000" en la cantidad y pulsa "Guardar"
- **THEN** aparece junto a la cantidad el mensaje en español con el máximo, el foco va a la cantidad y no se guarda nada

### Requirement: Validación en el formulario
Al pulsar "Guardar" con datos no válidos según `product-model`, el formulario SHALL mostrar el mensaje en español de cada campo incorrecto junto a ese campo, marcarlo como no válido para los lectores de pantalla y mover el foco al primero. MUST NOT guardarse nada ni perderse lo escrito. El mensaje de un campo MUST desaparecer al corregirlo.

#### Scenario: Guardar sin obligatorios
- **WHEN** el usuario pulsa "Guardar" con el nombre y la fecha de caducidad vacíos
- **THEN** aparecen "El nombre es obligatorio" y "La fecha de caducidad es obligatoria" junto a sus campos, el foco va a Nombre y no se crea ningún producto

#### Scenario: Corregir un campo
- **WHEN** tras ese error el usuario escribe un nombre sin propuesta de fecha
- **THEN** desaparece el mensaje del nombre y sigue el de la fecha de caducidad

### Requirement: Guardar
Al pulsar "Guardar" con datos válidos, la app SHALL crear el producto (Nuevo) o actualizarlo (Editar) en el almacenamiento local, también sin conexión, y volver al Listado, donde MUST aparecer ya con los datos nuevos. Mientras guarda, el botón MUST quedar desactivado para evitar guardados duplicados. Se MUST guardar la foto que muestra la zona de foto; en Editar, si no se eligió otra, se conserva la que tenía el producto.

#### Scenario: Alta correcta
- **WHEN** el usuario rellena "Yogur" con caducidad dentro de 5 días y pulsa "Guardar"
- **THEN** se crea el producto, se muestra el Listado y "Yogur" aparece en él

#### Scenario: Edición correcta
- **WHEN** el usuario cambia la cantidad de un producto a 3 y pulsa "Guardar"
- **THEN** el producto queda guardado con cantidad 3 y el mismo id, y se muestra el Listado

#### Scenario: Alta con foto
- **WHEN** el usuario elige la foto "Yogur" en Nuevo producto, rellena el resto y pulsa "Guardar"
- **THEN** el producto se guarda con `foto: { tipo: "predeterminada", valor: "yogur" }`

#### Scenario: Cambiar la foto en la edición
- **WHEN** el usuario edita un producto con la foto "Leche", elige "Sin foto" y pulsa "Guardar"
- **THEN** el producto se guarda con `foto: { tipo: "ninguna", valor: null }`

#### Scenario: Edición sin tocar la foto
- **WHEN** el usuario edita un producto con la foto "Leche", cambia solo el nombre y pulsa "Guardar"
- **THEN** el producto conserva la foto "Leche"

#### Scenario: Doble pulsación
- **WHEN** el usuario pulsa "Guardar" dos veces seguidas en un alta válida
- **THEN** se crea un único producto

#### Scenario: Fallo al guardar
- **WHEN** el almacenamiento local falla al guardar
- **THEN** el formulario sigue abierto con lo escrito, muestra "No se pudo guardar el producto. Inténtalo de nuevo." y el botón "Guardar" vuelve a estar disponible

### Requirement: Eliminar desde la edición
En Editar producto, la cabecera SHALL mostrar a la derecha del título un botón con icono de papelera y nombre accesible "Eliminar producto", con el tamaño táctil mínimo. Solo MUST aparecer cuando el producto se ha cargado. Al pulsarlo SHALL pedir confirmación indicando el nombre del producto. Si se confirma, MUST eliminar el producto según `product-storage` y volver al Listado; si no, no cambia nada.

#### Scenario: Eliminar confirmado
- **WHEN** el usuario pulsa la papelera en la edición de "Leche" y confirma
- **THEN** "Leche" deja de existir en el almacenamiento y de aparecer en el Listado, que se muestra a continuación

#### Scenario: Eliminar cancelado
- **WHEN** el usuario pulsa la papelera y en la confirmación elige no eliminar
- **THEN** sigue en el formulario, el producto no cambia y el foco vuelve a la papelera

#### Scenario: Papelera solo en la edición
- **WHEN** el usuario abre Nuevo producto, o Editar producto de un id que no existe
- **THEN** la cabecera no muestra la papelera

### Requirement: Diálogo de confirmación
Las confirmaciones SHALL mostrarse en un diálogo modal de la app, en español, con un título, un texto y dos botones (la acción y la alternativa para no hacerla). Mientras está abierto MUST impedir interactuar con la pantalla de detrás; la tecla Escape o la alternativa MUST cerrarlo sin hacer la acción, y el foco MUST volver al elemento que lo abrió.

#### Scenario: Cerrar con Escape
- **WHEN** el diálogo de eliminar está abierto y el usuario pulsa Escape
- **THEN** el diálogo se cierra, el producto no se elimina y el foco vuelve al botón "Eliminar"

### Requirement: Producto inexistente
Si se abre Editar producto de un id que no existe o está eliminado, la pantalla SHALL mostrar "Este producto no existe o se ha eliminado" con un enlace al Listado, sin formulario.

#### Scenario: Editar un id desconocido
- **WHEN** el usuario abre Editar producto con un id que no existe
- **THEN** ve el aviso y el enlace "Volver al listado"

### Requirement: Borrador al elegir foto
Al pulsar la zona de foto, el formulario SHALL guardar en memoria lo escrito, la foto actual y si la eligió el usuario, y abrir Elegir foto. Al volver a ese mismo formulario (el alta, o la edición del mismo producto) MUST recuperar lo escrito y la foto, o la foto elegida en Elegir foto si se eligió una. Guardar, volver descartando o eliminar MUST descartar el borrador.

#### Scenario: Ir a Elegir foto y volver
- **WHEN** el usuario escribe "Pollo" en Nuevo producto, pulsa la zona de foto y después vuelve
- **THEN** el formulario muestra "Pollo" en el nombre

#### Scenario: Volver sin elegir conserva la foto
- **WHEN** el formulario tiene la foto "Queso", el usuario pulsa la zona de foto y vuelve con la flecha sin elegir nada
- **THEN** el formulario sigue mostrando la foto "Queso"

#### Scenario: Borrador descartado al guardar
- **WHEN** tras recuperar el borrador el usuario guarda el producto y después abre de nuevo Nuevo producto
- **THEN** el formulario aparece vacío y sin foto

### Requirement: Zona de foto
La zona de foto del formulario SHALL ser una miniatura cuadrada a la izquierda del campo Nombre, con una pequeña insignia de cámara. Muestra la foto actual del formulario según `product-photos`: la imagen del catálogo, la foto real o, si no hay foto, un icono de cámara. Su nombre accesible MUST indicar la acción ("Elegir foto" sin foto, "Cambiar foto" con foto) e incluir el nombre de la foto actual ("Leche", "tu foto"). Al pulsarla MUST abrir Elegir foto de ese formulario. Cambiar la foto MUST contar como un cambio sin guardar al volver.

#### Scenario: Alta sin foto
- **WHEN** el usuario abre Nuevo producto
- **THEN** la miniatura muestra el icono de cámara y su nombre accesible empieza por "Elegir foto"

#### Scenario: Edición con foto
- **WHEN** el usuario abre Editar producto de un producto con la foto "Yogur"
- **THEN** la miniatura muestra la imagen de "Yogur" y su nombre accesible incluye "Yogur"

#### Scenario: Edición con foto real
- **WHEN** el usuario abre Editar producto de un producto con una foto real guardada en el dispositivo
- **THEN** la miniatura muestra esa foto y su nombre accesible incluye "tu foto"

#### Scenario: Cancelar tras cambiar la foto
- **WHEN** el usuario abre Editar producto, elige otra foto en Elegir foto y, de vuelta en el formulario, pulsa la flecha de volver
- **THEN** se pregunta "¿Descartar los cambios?"

### Requirement: Guardar con foto real
Al guardar un producto con una foto real recién elegida, la app SHALL guardar la foto en el dispositivo y después el producto con `foto: { tipo: "real", valor: <nombre de la foto> }`. Si no se puede guardar la foto, MUST NOT guardarse el producto y MUST mostrarse "No se pudo guardar el producto. Inténtalo de nuevo.". Descartar el formulario MUST NOT dejar la foto como foto de ningún producto.

#### Scenario: Alta con foto real
- **WHEN** el usuario elige una imagen de la galería en Nuevo producto, rellena el resto y pulsa "Guardar"
- **THEN** el producto se guarda con una foto de tipo "real" y el Listado lo muestra con esa foto, también sin conexión

#### Scenario: Cancelar con foto real
- **WHEN** el usuario elige una imagen de la galería en Editar producto, pulsa la flecha de volver y confirma descartar
- **THEN** el producto conserva la foto que tenía

#### Scenario: Fallo al guardar la foto
- **WHEN** el usuario guarda un producto con foto real y el almacenamiento de fotos falla
- **THEN** el producto no se guarda, se muestra "No se pudo guardar el producto. Inténtalo de nuevo." y el formulario conserva lo escrito y la foto

### Requirement: Alta en una sola pantalla
Nuevo producto y Editar producto SHALL caber enteros, sin scroll, en una pantalla de 390×740 px: todos los campos visibles (con las notas plegadas o, si tienen texto, desplegadas) y, fijo abajo, el botón "Guardar" a todo el ancho. El formulario MUST NOT incluir ningún otro botón para guardar, cancelar o eliminar ("Cancelar", "Eliminar") ni ningún botón después de "Guardar". "Sugerir con Claude" va en la línea de la etiqueta de la fecha de caducidad. Todos los controles MUST conservar el tamaño táctil mínimo.

#### Scenario: Alta sin scroll
- **WHEN** el usuario abre Nuevo producto en una pantalla de 390×740 px, sin teclado
- **THEN** ve la miniatura, todos los campos, los plazos, "Añadir notas" y "Guardar" sin desplazar la pantalla

#### Scenario: Edición sin scroll
- **WHEN** el usuario abre Editar producto de un producto con todos los campos rellenos, incluidas notas de dos líneas, en una pantalla de 390×740 px, sin teclado
- **THEN** ve la miniatura, todos los campos, las notas desplegadas y "Guardar" sin desplazar la pantalla

#### Scenario: Botones en una fila
- **WHEN** se muestra Nuevo producto o Editar producto
- **THEN** la fila fija de abajo solo tiene "Guardar", que ocupa todo su ancho, y no hay botón "Cancelar"

#### Scenario: Eliminar al final de la edición
- **WHEN** el usuario abre Editar producto
- **THEN** no hay ningún botón "Eliminar" en el formulario: está en la cabecera

#### Scenario: Alta con la sugerencia sin scroll
- **WHEN** se ve "Sugerir con Claude" en una pantalla de 390×740 px y de 360 px de ancho
- **THEN** el formulario sigue sin scroll y la etiqueta y el botón caben en una línea

### Requirement: Quitar la fecha de compra
Junto al campo Fecha de compra, en la misma fila, SHALL haber un botón con el icono ✕ y el nombre accesible "Quitar fecha de compra", con el tamaño táctil mínimo. Al pulsarlo, el campo MUST quedar vacío y el foco pasa al campo. Si el campo ya está vacío, el botón está desactivado. Guardar con la fecha vacía MUST guardar el producto sin fecha de compra.

#### Scenario: Alta sin fecha de compra
- **WHEN** el usuario abre Nuevo producto, pulsa "Quitar fecha de compra", rellena nombre y fecha de caducidad y guarda
- **THEN** el producto se guarda sin fecha de compra

#### Scenario: Volver a elegir una fecha
- **WHEN** el usuario quita la fecha de compra y después elige el 20/11/2026
- **THEN** el botón vuelve a estar activo y el producto se guarda con fecha de compra 2026-11-20

#### Scenario: Sin alto añadido
- **WHEN** se muestra el formulario
- **THEN** el botón está en la misma fila que el campo Fecha de compra y la fila no es más alta que la de Fecha de caducidad

#### Scenario: Fecha vaciada en el borrador
- **WHEN** el usuario quita la fecha de compra, va a Elegir foto y vuelve
- **THEN** la fecha de compra sigue vacía y el botón está desactivado

#### Scenario: Cancelar el alta sin tocar nada
- **WHEN** el usuario abre Nuevo producto y pulsa la flecha de volver sin cambiar nada
- **THEN** vuelve atrás sin pedir confirmación, aunque la fecha de compra venga rellena

### Requirement: Volver sin guardar
La flecha de volver de Nuevo producto y Editar producto SHALL volver a la pantalla anterior sin guardar. Si el usuario ha cambiado algún campo o la foto, MUST preguntar antes "¿Descartar los cambios?" y solo salir si lo confirma. Salir así MUST descartar el borrador.

#### Scenario: Volver sin cambios
- **WHEN** el usuario abre Nuevo producto y pulsa la flecha de volver sin tocar nada
- **THEN** vuelve al Listado sin ninguna pregunta, aunque la fecha de compra venga rellena

#### Scenario: Volver con cambios y seguir editando
- **WHEN** el usuario ha escrito un nombre, pulsa la flecha de volver y en la pregunta elige seguir editando
- **THEN** sigue en el formulario con el nombre escrito

#### Scenario: Volver con cambios y descartar
- **WHEN** el usuario ha escrito un nombre, pulsa la flecha de volver y confirma descartar
- **THEN** vuelve al Listado y no se guarda nada

### Requirement: Foto sugerida por el nombre
Mientras el usuario escribe el nombre, si la foto del formulario no la ha elegido él (ni en Elegir foto, ni con "Sin foto", ni es una foto real) y no es la foto que ya tenía el producto, el formulario SHALL mostrar la foto que sugiere `product-photos` para ese nombre, o ninguna si no hay sugerencia. Una foto elegida por el usuario MUST NOT sustituirse nunca por una sugerencia. Esta preferencia MUST conservarse al ir a Elegir foto y volver.

#### Scenario: Sugerencia al escribir
- **WHEN** el usuario abre Nuevo producto y escribe "Pechuga de pollo"
- **THEN** la miniatura muestra la foto "Pollo", y al guardar el producto queda con `foto: { tipo: "predeterminada", valor: "pollo" }`

#### Scenario: La sugerencia cambia con el nombre
- **WHEN** el usuario escribe "Pollo", que sugiere "Pollo", y lo cambia por "Kiwi", que no tiene sugerencia
- **THEN** la miniatura vuelve a la cámara, sin foto

#### Scenario: Foto elegida a mano
- **WHEN** el usuario elige la foto "Queso" en Elegir foto y después escribe "Leche" en el nombre
- **THEN** la miniatura sigue mostrando "Queso"

#### Scenario: Sin foto elegida a mano
- **WHEN** el usuario pulsa "Sin foto" en Elegir foto y después escribe "Leche"
- **THEN** la miniatura sigue sin foto

#### Scenario: Edición conserva su foto
- **WHEN** el usuario edita un producto con la foto "Yogur" y cambia el nombre a "Leche"
- **THEN** el producto conserva la foto "Yogur"

#### Scenario: Edición sin foto
- **WHEN** el usuario edita un producto sin foto llamado "Producto" y cambia el nombre a "Huevos"
- **THEN** la miniatura muestra la foto "Huevos"

### Requirement: Plazos rápidos de caducidad
Bajo la Fecha de caducidad, el formulario SHALL ofrecer los botones "+3 días", "+1 semana", "+2 semanas" y "+1 mes", con el tamaño táctil mínimo, que MUST rellenar la fecha sumando ese plazo a hoy; "+1 mes" va al mismo día del mes siguiente o, si no existe, a su último día. El botón cuyo plazo coincide con la fecha MUST verse marcado y anunciarse como pulsado. Junto a la etiqueta SHALL verse el texto relativo de `product-model` de la fecha ("En 7 días"), con el color de su urgencia.

#### Scenario: Una semana
- **WHEN** hoy es 2026-11-25 y el usuario pulsa "+1 semana"
- **THEN** la fecha de caducidad es 02/12/2026, "+1 semana" está marcado y se ve "En 7 días"

#### Scenario: Un mes desde el día 31
- **WHEN** hoy es 2027-01-31 y el usuario pulsa "+1 mes"
- **THEN** la fecha de caducidad es 28/02/2027

#### Scenario: Plazo y error
- **WHEN** el usuario pulsa "Guardar" sin fecha de caducidad y después pulsa "+3 días"
- **THEN** desaparece el mensaje "La fecha de caducidad es obligatoria"

#### Scenario: Fecha elegida a mano
- **WHEN** el usuario elige en el calendario una fecha que no coincide con ningún plazo
- **THEN** ningún botón de plazo está marcado y se ve el texto relativo de esa fecha

### Requirement: Notas plegadas
En lugar del campo Notas, el formulario SHALL mostrar un botón "Añadir notas (opcional)". Al pulsarlo MUST mostrarse el campo Notas y pasar el foco a él. Si las notas no están vacías (la edición de un producto con notas, o un borrador con notas), el campo MUST verse ya desplegado. Plegar o desplegar no cuenta como un cambio sin guardar.

#### Scenario: Alta con las notas plegadas
- **WHEN** el usuario abre Nuevo producto
- **THEN** ve "Añadir notas" y no el campo Notas

#### Scenario: Desplegar las notas
- **WHEN** el usuario pulsa "Añadir notas", escribe "Abrir y agitar" y guarda
- **THEN** el producto se guarda con esas notas

#### Scenario: Edición con notas
- **WHEN** el usuario edita un producto con notas
- **THEN** el campo Notas se ve desplegado con su texto

### Requirement: Sitio propuesto en el alta
En Nuevo producto, mientras el usuario no haya tocado "Dónde lo guardas", cada cambio del nombre SHALL seleccionar el sitio habitual de `shelf-life`, o Nevera si no hay propuesta. Tocar una opción, aunque ya esté marcada, MUST contar como elegida por el usuario. La edición MUST NOT proponer nada.

#### Scenario: Sitio habitual
- **WHEN** el usuario escribe "Arroz" en Nuevo producto
- **THEN** queda seleccionada "Despensa"

#### Scenario: Nombre sin propuesta
- **WHEN** el usuario escribe "Arroz" y lo cambia por "Kiwi"
- **THEN** vuelve a estar seleccionada "Nevera"

#### Scenario: Sitio elegido a mano
- **WHEN** el usuario toca "Nevera", que ya estaba marcada, y escribe "Arroz"
- **THEN** sigue seleccionada "Nevera"

#### Scenario: La edición no propone
- **WHEN** en Editar producto el usuario cambia el nombre a "Arroz"
- **THEN** no cambian ni el sitio ni la fecha de caducidad

### Requirement: Fecha de caducidad propuesta
En Nuevo producto, mientras el usuario no haya tocado la fecha de caducidad (a mano, vaciándola o con un plazo rápido), la fecha SHALL ser la de compra (u hoy, si está vacía) más el plazo del sitio seleccionado. MUST recalcularse al cambiar el nombre, el sitio o la fecha de compra, y quedar vacía si no hay plazo. Una fecha puesta por el usuario MUST NOT sustituirse.

#### Scenario: Fecha según el nombre
- **WHEN** hoy es 2026-12-03 y el usuario escribe "Pechuga de pollo"
- **THEN** la fecha de caducidad es 05/12/2026

#### Scenario: Cambiar el sitio
- **WHEN** después toca "Congelador"
- **THEN** la fecha de caducidad es 01/06/2027

#### Scenario: Cambiar la fecha de compra
- **WHEN** hoy es 2026-12-03, el nombre es "Pollo" y el usuario pone la fecha de compra 02/12/2026, y después la quita
- **THEN** la fecha de caducidad es 04/12/2026, y después 05/12/2026

#### Scenario: Sin plazo en el sitio
- **WHEN** el nombre es "Pan" y el usuario toca "Nevera"
- **THEN** la fecha de caducidad queda vacía

#### Scenario: Fecha del usuario
- **WHEN** el usuario pulsa "+1 semana" o elige una fecha a mano, y después escribe "Pollo" o cambia el sitio
- **THEN** la fecha no cambia

#### Scenario: Fecha vaciada por el usuario
- **WHEN** el usuario vacía la fecha propuesta y después cambia el nombre a "Arroz"
- **THEN** la fecha sigue vacía

#### Scenario: Propuesta y error
- **WHEN** se ve "La fecha de caducidad es obligatoria" y el usuario escribe "Pollo"
- **THEN** el mensaje desaparece

### Requirement: Quitar la fecha de caducidad
Junto a la Fecha de caducidad, en la misma fila, SHALL haber un botón ✕ "Quitar fecha de caducidad", con el tamaño táctil mínimo y desactivado si el campo está vacío. En el alta, quitar una fecha puesta por el usuario MUST mostrar la propuesta, si la hay, y la fecha vuelve a seguir al nombre, al sitio y a la compra. En los demás casos, el campo MUST quedar vacío. El foco pasa al campo.

#### Scenario: Quitar una fecha puesta a mano sin propuesta
- **WHEN** el usuario pone una fecha a mano, escribe "Arroz con leche" y pulsa ✕
- **THEN** la fecha queda vacía, el botón se desactiva, y si cambia el nombre a "Pollo" se propone su fecha

#### Scenario: Quitar una fecha puesta a mano con propuesta
- **WHEN** hoy es 2026-12-03, el nombre es "Pollo", el usuario pulsa "+1 semana" y después ✕
- **THEN** la fecha es 05/12/2026 y se ve "Estimada · En 2 días"

#### Scenario: Quitar la fecha estimada
- **WHEN** la fecha es la estimada de "Pollo", el usuario pulsa ✕ y cambia el nombre a "Arroz"
- **THEN** la fecha queda vacía y sigue vacía

#### Scenario: Quitar la fecha en la edición
- **WHEN** el usuario pulsa ✕ en Editar producto y después "Guardar"
- **THEN** la fecha queda vacía, aparece "La fecha de caducidad es obligatoria" y el producto no cambia

#### Scenario: Misma fila que la fecha de caducidad
- **WHEN** se muestra el formulario a 360 px de ancho
- **THEN** la fecha y su ✕ están en la misma fila, que mide lo mismo que la de Fecha de compra

### Requirement: Fecha estimada
Mientras la fecha sea la propuesta, el texto junto a la etiqueta SHALL empezar por "Estimada · " y caber en una línea a 360 px de ancho. MUST NOT guardarse en el producto.

#### Scenario: Marca de estimada
- **WHEN** el usuario escribe "Pollo" y después pulsa "+3 días"
- **THEN** se ve "Estimada · En 2 días" y después "En 3 días"

#### Scenario: La marca no se guarda
- **WHEN** el usuario guarda un producto con la fecha propuesta
- **THEN** el producto tiene esa fecha y ningún campo nuevo

### Requirement: Propuestas y borrador
Al ir a Elegir foto y volver, el formulario SHALL conservar el sitio y la fecha, y MUST recordar si los puso el usuario o la app.

#### Scenario: Volver con una propuesta
- **WHEN** el usuario escribe "Pollo", va a Elegir foto, vuelve y cambia el nombre a "Arroz"
- **THEN** al volver sigue "Estimada", y con "Arroz" cambian el sitio y la fecha

#### Scenario: Volver con valores del usuario
- **WHEN** el usuario elige el sitio y la fecha, va a Elegir foto, vuelve y escribe "Arroz"
- **THEN** no cambian ni el sitio ni la fecha

### Requirement: Elegir la tienda
Nuevo y Editar producto SHALL ofrecer en el desplegable Tienda, en este orden: Sin tienda, Mercadona, Lidl, Carrefour, Dia, Alcampo y Otra. Una tienda guardada que no esté en la lista MUST aparecer como opción extra y conservarse. El desplegable MUST conservarse al ir a Elegir foto y volver.

#### Scenario: Guardar con tienda
- **WHEN** el usuario elige "Lidl" en Nuevo producto, rellena el resto y guarda
- **THEN** el producto se guarda con tienda "Lidl"

#### Scenario: Quitar la tienda
- **WHEN** el usuario elige "Sin tienda" al editar un producto de "Lidl" y guarda
- **THEN** el producto queda sin tienda

#### Scenario: Editar una tienda fuera de la lista
- **WHEN** el usuario edita un producto de "Frutería Pepa" y guarda
- **THEN** la ve seleccionada y se conserva

#### Scenario: Tienda en el borrador
- **WHEN** el usuario elige "Dia", va a Elegir foto y vuelve
- **THEN** sigue "Dia"

#### Scenario: Fila a 360 px
- **WHEN** se muestra el formulario a 360 px de ancho
- **THEN** la fecha de compra, su ✕ y la tienda están en la misma fila, en ese orden, sin cortarse sus textos ni sus etiquetas, y la fila no es más alta que una de un solo campo

### Requirement: Última tienda
Nuevo producto SHALL empezar con la tienda del último producto nuevo guardado en ese dispositivo, incluida "Sin tienda". Editar MUST NOT cambiarla. Si no hay ninguna, no está en la lista o no se puede leer, MUST empezar en "Sin tienda". Una tienda ya puesta MUST NOT contar como cambio sin guardar.

#### Scenario: Siguiente alta
- **WHEN** el usuario guarda un producto nuevo con "Lidl" y abre otra vez Nuevo producto
- **THEN** está seleccionada "Lidl"

#### Scenario: Sin tienda también se recuerda
- **WHEN** después guarda otro con "Sin tienda" y abre Nuevo producto
- **THEN** está seleccionada "Sin tienda"

#### Scenario: Salir sin guardar o editar
- **WHEN** el usuario elige otra tienda y descarta, o la cambia al editar un producto
- **THEN** la última tienda no cambia

#### Scenario: Salir con la tienda puesta
- **WHEN** el usuario abre Nuevo producto con una tienda ya puesta y vuelve sin tocar nada
- **THEN** no se pide confirmación

#### Scenario: Sin almacenamiento
- **WHEN** no se puede leer ni guardar la última tienda
- **THEN** el alta empieza en "Sin tienda" y el producto se guarda igual
