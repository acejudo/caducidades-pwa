# product-storage

## ADDED Requirements

### Requirement: Lista de la compra en el dispositivo
La lista de la compra SHALL guardarse en el almacenamiento local, también sin conexión, y conservarse al cerrar sesión. Cada alta, compra, vuelta a «Por comprar», baja o vaciado hecho por el usuario MUST avisar de cambio local; lo que llega de Drive no. Borrar un producto o vaciar lo comprado lo marca como baja.

#### Scenario: Lista conservada
- **WHEN** se añade «Leche» a la compra y se cierra y abre la app sin conexión
- **THEN** «Leche» sigue en «Por comprar»

#### Scenario: Aviso al cambiar la lista
- **WHEN** el usuario añade, marca, borra o vacía productos de la compra
- **THEN** quedan cambios pendientes de sincronizar

#### Scenario: Vaciar es una sola escritura
- **WHEN** el usuario vacía 3 productos comprados
- **THEN** los 3 quedan como baja a la vez y se recibe un solo aviso de cambio local

#### Scenario: Guardado de la sincronización
- **WHEN** la sincronización guarda la lista de la compra fusionada
- **THEN** no se recibe ningún aviso de cambio local

### Requirement: Máximo de productos de la compra
El dispositivo SHALL guardar como máximo 500 productos de la compra, contando las bajas aún no purgadas. Un alta por encima del máximo MUST rechazarse sin guardar nada.

#### Scenario: Alta por encima del máximo
- **WHEN** hay 500 productos de la compra guardados y se añade otro
- **THEN** no se guarda y se recibe un error de lista llena

### Requirement: Migración a la versión 4
Al abrir una base de datos de la versión 1, 2 o 3, la app SHALL añadir el almacén de la lista de la compra sin perder productos, fotos ni plazos.

#### Scenario: Migrar desde la versión 3
- **WHEN** se abre una base de datos de la versión 3 con productos, fotos y plazos
- **THEN** se conservan y se pueden guardar productos de la compra
