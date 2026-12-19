# Spec Delta

## MODIFIED Requirements

### Requirement: Verificación contra la lista blanca
La app SHALL permitir el acceso solo si el email de Google está verificado y su hash SHA-256 (del email en minúsculas y sin espacios) coincide con uno de los hashes autorizados de la configuración. La comparación MUST hacerse sin distinguir mayúsculas.

#### Scenario: Email autorizado
- **WHEN** inicia sesión un usuario cuyo email está en la lista de autorizados
- **THEN** se guarda la sesión y se muestra Hoy

#### Scenario: Mayúsculas en el email
- **WHEN** el email autorizado es `ana@gmail.com` y Google devuelve `Ana@Gmail.com`
- **THEN** el acceso se permite

### Requirement: Sesión recordada
Tras un login autorizado, la app SHALL guardar en el dispositivo el email y el nombre del usuario. Mientras exista esa sesión, al abrir la app MUST entrar directamente sin pedir de nuevo el login, también sin conexión y aunque el token de acceso haya caducado.

#### Scenario: Reapertura
- **WHEN** un usuario autorizado cierra la app y la vuelve a abrir al día siguiente
- **THEN** se muestra Hoy sin pasar por Login

#### Scenario: Reapertura sin conexión
- **WHEN** un usuario autorizado abre la app instalada en modo avión
- **THEN** se muestra Hoy

### Requirement: Login inaccesible con sesión
Con una sesión autorizada, la ruta de Login SHALL redirigir a Hoy.

#### Scenario: Abrir Login con sesión
- **WHEN** un usuario con sesión abre la URL de Login
- **THEN** se muestra Hoy
