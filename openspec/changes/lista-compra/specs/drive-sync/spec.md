# drive-sync

## ADDED Requirements

### Requirement: Archivo de la lista de la compra
La lista de la compra SHALL sincronizarse en `compra.json`, en la carpeta de la lista, justo después de la lista de productos y antes de las fotos y los plazos. MUST usarse el más antiguo cuyo dueño pase la misma comprobación que la lista; los demás no se leen ni se escriben. Si no existe y hay productos de la compra que compartir, se crea. Si no se conoce la carpeta, la compra queda solo en el dispositivo, sin error.

#### Scenario: Compartir un producto de la compra
- **WHEN** un dispositivo añade «Leche» a la compra y los dos sincronizan
- **THEN** el otro también la ve en «Por comprar», añadida por la otra persona

#### Scenario: Compartir una compra
- **WHEN** un dispositivo marca «Leche» como comprada y los dos sincronizan
- **THEN** el otro la ve en «Comprado»

#### Scenario: Sin compra que compartir
- **WHEN** no hay productos de la compra en el dispositivo ni archivo en Drive
- **THEN** no se crea nada

#### Scenario: Archivo de compra de otra cuenta
- **WHEN** el único `compra.json` de la carpeta es de una cuenta no autorizada
- **THEN** no se lee ni se escribe, y se crea uno propio si hay productos de la compra

#### Scenario: Compra sin carpeta conocida
- **WHEN** Drive no indica la carpeta de la lista
- **THEN** la sincronización termina bien y la compra sigue en el dispositivo

### Requirement: Fusión de la lista de la compra
Los productos de la compra SHALL fusionarse por id con las mismas reglas que los productos: gana la modificación más reciente, las bajas se propagan y se purgan a los 90 días, y las fechas futuras se corrigen. Si el archivo cambia entre la lectura y la escritura, MUST volver a fusionarse.

#### Scenario: Marcado en los dos
- **WHEN** un dispositivo marca «Pan» como comprado y después el otro lo devuelve a «Por comprar», y los dos sincronizan
- **THEN** «Pan» queda en «Por comprar» en ambos

#### Scenario: Vaciado en un dispositivo
- **WHEN** un dispositivo vacía lo comprado y los dos sincronizan
- **THEN** lo comprado desaparece también en el otro

### Requirement: Límites del archivo de la compra
El archivo de la compra SHALL tener como máximo 500 productos y 256 KB, al leer y al escribir. Los productos no válidos MUST ignorarse. Un archivo no válido o demasiado grande MUST dejarse sin cambios y mostrar "El archivo de la lista de la compra en Drive no es válido.".

#### Scenario: Un producto de la compra no válido en Drive
- **WHEN** el archivo tiene un producto con un nombre de 300 caracteres y otros válidos
- **THEN** se ignora ese y se usan los demás

#### Scenario: Archivo de la compra dañado
- **WHEN** el archivo no es JSON o pasa de 256 KB
- **THEN** no cambian ni la compra del dispositivo ni el archivo, y se muestra el mensaje

#### Scenario: Compra junta por encima del máximo
- **WHEN** al fusionar resultan más de 500 productos de la compra
- **THEN** no se guarda ni se sube nada de la compra, y se muestra "La lista de la compra está llena."

### Requirement: Fallo al sincronizar la compra
Un fallo con la lista de la compra SHALL mostrar un error y dejar cambios pendientes, sin deshacer la lista de productos ya sincronizada ni buscar otra lista. Las fotos y los plazos MUST esperar a la siguiente sincronización.

#### Scenario: Fallo solo en la compra
- **WHEN** la lista de productos se sincroniza, pero la compra no
- **THEN** los productos quedan al día, se ve un error y siguen los cambios pendientes
