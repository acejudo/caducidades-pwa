# product-storage

## ADDED Requirements

### Requirement: Alta de varios productos
Crear varios productos a la vez SHALL validarlos todos y guardarlos en una sola operación: o se guardan todos o ninguno. Si superarían el máximo de productos, MUST rechazarse sin guardar nada. MUST avisar una sola vez de cambio local.

#### Scenario: Alta de varios
- **WHEN** se crean 3 productos válidos a la vez
- **THEN** se guardan los 3 y hay un único aviso de cambio

#### Scenario: Uno no válido
- **WHEN** uno de los 3 no es válido, o se superaría el máximo
- **THEN** no se guarda ninguno
