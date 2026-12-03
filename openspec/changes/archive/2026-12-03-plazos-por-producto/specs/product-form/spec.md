# product-form

## ADDED Requirements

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

## MODIFIED Requirements

### Requirement: Validación en el formulario
Al pulsar "Guardar" con datos no válidos según `product-model`, el formulario SHALL mostrar el mensaje en español de cada campo incorrecto junto a ese campo, marcarlo como no válido para los lectores de pantalla y mover el foco al primero. MUST NOT guardarse nada ni perderse lo escrito. El mensaje de un campo MUST desaparecer al corregirlo.

#### Scenario: Guardar sin obligatorios
- **WHEN** el usuario pulsa "Guardar" con el nombre y la fecha de caducidad vacíos
- **THEN** aparecen "El nombre es obligatorio" y "La fecha de caducidad es obligatoria" junto a sus campos, el foco va a Nombre y no se crea ningún producto

#### Scenario: Corregir un campo
- **WHEN** tras ese error el usuario escribe un nombre sin propuesta de fecha
- **THEN** desaparece el mensaje del nombre y sigue el de la fecha de caducidad
