# user-auth

## ADDED Requirements

### Requirement: Clave de Claude al terminar la sesión
Cuando la sesión del dispositivo termina, la app SHALL borrar la clave de Claude, también de las demás ventanas abiertas y sin conexión.

#### Scenario: Clave al cerrar sesión
- **WHEN** el usuario cierra sesión, con o sin conexión
- **THEN** la clave deja de estar en el dispositivo

#### Scenario: Clave en otra ventana
- **WHEN** la sesión se cierra en otra ventana
- **THEN** esta ventana tampoco conserva la clave

#### Scenario: Sesión que deja de estar autorizada
- **WHEN** al abrir la app la cuenta recordada ya no está autorizada
- **THEN** la clave se borra con la sesión
