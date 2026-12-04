# product-list

## MODIFIED Requirements

### Requirement: Navegación desde el listado
Listado SHALL tener un botón flotante con el icono + y el texto "Añadir" que abre un menú con "Producto" (abre Nuevo producto) y "Desde ticket" (abre Leer ticket). El menú se cierra con Escape o tocando fuera. Pulsar cualquier producto MUST abrir el Detalle de ese producto.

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
