# drive-sync

## ADDED Requirements

### Requirement: Archivo de plazos
Los plazos aprendidos SHALL sincronizarse en `plazos.json`, en la carpeta de la lista, después de la lista y las fotos. MUST usarse el más antiguo cuyo dueño pase la misma comprobación que la lista; los demás no se leen ni se escriben. Si no existe y hay plazos que compartir, se crea. Si no se conoce la carpeta, los plazos quedan solo en el dispositivo, sin error.

#### Scenario: Compartir un plazo
- **WHEN** un dispositivo aprende un plazo y los dos sincronizan
- **THEN** el otro también lo propone

#### Scenario: Sin plazos que compartir
- **WHEN** no hay plazos en el dispositivo ni archivo en Drive
- **THEN** no se crea nada

#### Scenario: Archivo de otra cuenta
- **WHEN** el único `plazos.json` de la carpeta es de una cuenta no autorizada
- **THEN** no se lee ni se escribe, y se crea uno propio si hay plazos

#### Scenario: Sin carpeta conocida
- **WHEN** Drive no indica la carpeta de la lista
- **THEN** la sincronización termina bien y los plazos siguen en el dispositivo

### Requirement: Fusión de plazos
Los plazos SHALL fusionarse por nombre y sitio con las mismas reglas que los productos: gana la modificación más reciente, las bajas se propagan y se purgan a los 90 días, y las fechas futuras se corrigen. Si el archivo cambia entre la lectura y la escritura, MUST volver a fusionarse.

#### Scenario: Plazo cambiado en los dos
- **WHEN** los dos dispositivos cambian el mismo plazo
- **THEN** queda el cambio más reciente en ambos

#### Scenario: Baja de un plazo
- **WHEN** un dispositivo borra un plazo y los dos sincronizan
- **THEN** desaparece en el otro

### Requirement: Límites del archivo de plazos
El archivo de plazos SHALL tener como máximo 500 plazos y 512 KB, al leer y al escribir. Los plazos no válidos MUST ignorarse. Un archivo no válido o demasiado grande MUST dejarse sin cambios y mostrar "El archivo de plazos en Drive no es válido.".

#### Scenario: Un plazo no válido en Drive
- **WHEN** el archivo tiene un plazo con 5000 días y otros válidos
- **THEN** se ignora ese y se usan los demás

#### Scenario: Archivo de plazos dañado
- **WHEN** el archivo no es JSON o pasa de 512 KB
- **THEN** no cambian ni los plazos del dispositivo ni el archivo, y se muestra el mensaje

#### Scenario: Plazos juntos por encima del máximo
- **WHEN** al fusionar resultan más de 500 plazos
- **THEN** no se guarda ni se sube nada de los plazos, y se muestra "Hay demasiados plazos aprendidos."

### Requirement: Fallo al sincronizar los plazos
Un fallo con los plazos SHALL mostrar un error y dejar cambios pendientes, sin deshacer la lista ni las fotos ya sincronizadas ni buscar otra lista.

#### Scenario: Fallo solo en los plazos
- **WHEN** la lista y las fotos se sincronizan, pero los plazos no
- **THEN** los productos quedan al día, se ve un error y siguen los cambios pendientes
