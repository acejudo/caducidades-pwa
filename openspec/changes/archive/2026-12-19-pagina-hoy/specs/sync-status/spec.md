# Spec Delta

## MODIFIED Requirements

### Requirement: Icono de estado en la cabecera
La cabecera de Hoy, la del Listado y la de Compra SHALL mostrar a la derecha del título un botón con un icono de sincronización que refleja el estado: girando mientras sincroniza, con una marca de aviso si hay cambios pendientes, hay que tocar o hubo un error, y tachado sin conexión. Su nombre accesible MUST incluir el texto del estado. Al pulsarlo MUST sincronizar a petición según `drive-sync`. Sin conexión o mientras sincroniza, MUST estar desactivado.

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

#### Scenario: Icono en Hoy
- **WHEN** el usuario está en Hoy con cambios pendientes y pulsa el icono
- **THEN** se sincroniza a petición igual que desde el Listado

### Requirement: Aviso de cambios sin sincronizar
Si hay cambios pendientes, no hay token vigente y hay conexión, Hoy y el Listado SHALL mostrar, debajo de las pestañas del inicio y antes de los productos, el aviso "Hay cambios sin sincronizar. Toca para sincronizar". Al tocarlo MUST sincronizar a petición según `drive-sync`, que es la única forma de abrir la ventana de Google. El aviso MUST NOT mostrarse mientras se sincroniza ni cuando deja de haber cambios pendientes.

#### Scenario: Abrir la app con cambios pendientes
- **WHEN** el usuario abre la app al día siguiente, con conexión, sin token vigente y con un alta que no se llegó a subir
- **THEN** Hoy y el Listado muestran "Hay cambios sin sincronizar. Toca para sincronizar"

#### Scenario: Tocar el aviso
- **WHEN** el usuario toca el aviso y la sincronización termina bien
- **THEN** se renueva el token, se sincroniza y el aviso desaparece

#### Scenario: Sin cambios pendientes
- **WHEN** no hay cambios pendientes y no hay token vigente
- **THEN** no se muestra el aviso; solo el icono de la cabecera indica "Toca para sincronizar"

#### Scenario: Sin conexión
- **WHEN** hay cambios pendientes y no hay conexión
- **THEN** no se muestra el aviso, porque no se puede sincronizar

#### Scenario: Sin ventana de Google por su cuenta
- **WHEN** se muestra el aviso y el usuario no lo toca
- **THEN** la app no abre la ventana de Google ni intenta renovar el token
