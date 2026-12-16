# sync-status

## MODIFIED Requirements

### Requirement: Icono de estado en la cabecera
La cabecera del Listado y la de Compra SHALL mostrar a la derecha del título un botón con un icono de sincronización que refleja el estado: girando mientras sincroniza, con una marca de aviso si hay cambios pendientes, hay que tocar o hubo un error, y tachado sin conexión. Su nombre accesible MUST incluir el texto del estado. Al pulsarlo MUST sincronizar a petición según `drive-sync`. Sin conexión o mientras sincroniza, MUST estar desactivado.

#### Scenario: Pulsar el icono
- **WHEN** el estado es "Toca para sincronizar" y el usuario pulsa el icono
- **THEN** se renueva el token, el icono gira mientras sincroniza y al terminar el estado es "Sincronizado"

#### Scenario: Icono en Compra
- **WHEN** el usuario está en Compra con cambios pendientes y pulsa el icono
- **THEN** se sincroniza a petición igual que desde el Listado

#### Scenario: Nombre accesible
- **WHEN** hay cambios pendientes
- **THEN** el lector de pantalla anuncia el botón como "Sincronizar: Cambios pendientes"

#### Scenario: Sin conexión
- **WHEN** no hay conexión
- **THEN** el icono aparece tachado y desactivado
