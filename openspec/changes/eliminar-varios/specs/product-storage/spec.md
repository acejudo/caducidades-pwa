# product-storage

## ADDED Requirements

### Requirement: Baja de varios productos
El almacenamiento SHALL poder dar de baja varios productos en una sola operación, con la misma marca de borrado que la baja individual. O se guardan todas las bajas o no se guarda ninguna. MUST avisar de cambio local una sola vez, y solo si alguna baja se ha guardado. Los productos que no existen o ya estaban eliminados se ignoran sin error.

#### Scenario: Baja de varios a la vez
- **WHEN** hay "Leche", "Pan" y "Queso" y se dan de baja "Leche" y "Pan" juntos
- **THEN** solo "Queso" sigue en la lista, "Leche" y "Pan" quedan con marca de borrado y `actualizado` nuevo, y se recibe un único aviso de cambio local

#### Scenario: Fallo a mitad de la baja
- **WHEN** la escritura de uno de los productos falla
- **THEN** ninguno queda eliminado y no se recibe ningún aviso de cambio local

#### Scenario: Productos ya eliminados
- **WHEN** se dan de baja un producto existente, uno ya eliminado y uno que no existe
- **THEN** se elimina el existente, el ya eliminado conserva su `actualizado` y no hay error

#### Scenario: Nada que eliminar
- **WHEN** todos los productos indicados estaban ya eliminados
- **THEN** no cambia nada y no se recibe ningún aviso de cambio local
