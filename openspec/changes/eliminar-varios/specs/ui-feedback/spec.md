# ui-feedback

## ADDED Requirements

### Requirement: Aviso breve tras eliminar varios
Tras eliminar varios productos desde el modo selección, la app SHALL mostrar un solo aviso breve con el número de productos eliminados, con el mismo aspecto y duración que el de eliminar uno. Si solo se elimina uno, MUST decir "Producto eliminado".

#### Scenario: Eliminar ocho productos
- **WHEN** el usuario elimina 8 productos seleccionados
- **THEN** se ve "8 productos eliminados" una sola vez

#### Scenario: Eliminar un solo seleccionado
- **WHEN** el usuario elimina un único producto desde el modo selección
- **THEN** se ve "Producto eliminado"
