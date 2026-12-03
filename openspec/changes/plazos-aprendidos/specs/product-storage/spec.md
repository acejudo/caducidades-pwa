# product-storage

## ADDED Requirements

### Requirement: Plazos en el dispositivo
Los plazos aprendidos SHALL guardarse en el almacenamiento local, también sin conexión, y conservarse al cerrar sesión. Cada alta, cambio o baja hecha por el usuario MUST avisar de cambio local; lo que llega de Drive no. Borrar un plazo lo marca como baja.

#### Scenario: Plazo conservado
- **WHEN** se aprende un plazo y se cierra y abre la app
- **THEN** el plazo sigue guardado

#### Scenario: Aviso al cambiar un plazo
- **WHEN** el usuario añade, edita o borra un plazo
- **THEN** quedan cambios pendientes de sincronizar

### Requirement: Migración a la versión 3
Al abrir una base de datos de la versión 1 o 2, la app SHALL añadir el almacén de plazos sin perder productos ni fotos.

#### Scenario: Migrar desde la versión 2
- **WHEN** se abre una base de datos de la versión 2 con productos y fotos
- **THEN** se conservan y se pueden guardar plazos
