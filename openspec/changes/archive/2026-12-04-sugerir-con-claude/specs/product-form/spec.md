# product-form

## MODIFIED Requirements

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
