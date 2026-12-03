# product-form

## ADDED Requirements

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
- **THEN** la fecha de compra y la tienda están en la misma fila, sin cortarse sus textos ni sus etiquetas, y la fila no es más alta que una de un solo campo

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

## MODIFIED Requirements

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

### Requirement: Quitar la fecha de compra
Dentro del campo Fecha de compra, a la derecha y sin tapar la fecha, SHALL haber un botón con el icono ✕ y el nombre accesible "Quitar fecha de compra", con el tamaño táctil mínimo. Al pulsarlo, el campo MUST quedar vacío y el foco pasa al campo. Si el campo ya está vacío, el botón está desactivado. Guardar con la fecha vacía MUST guardar el producto sin fecha de compra.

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
