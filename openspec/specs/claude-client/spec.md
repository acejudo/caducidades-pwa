# claude-client Specification

## Purpose
Define cómo se guarda la clave de Claude en el dispositivo y cómo la app hace peticiones a la API de Claude.

## Requirements

### Requirement: Guardar la clave
La pantalla "Clave de Claude" SHALL tener un campo oculto como contraseña y el botón "Guardar clave". Una clave MUST empezar por "sk-ant-", tener como máximo 200 caracteres y no contener espacios ni caracteres que no sean ASCII; los espacios de los extremos se quitan. Una clave guardada MUST NOT volver a mostrarse: se ve "Hay una clave guardada en este dispositivo".

#### Scenario: Guardar una clave
- **WHEN** el usuario pega una clave con espacios en los extremos y pulsa "Guardar clave"
- **THEN** se guarda sin ellos, el campo queda vacío y se ve "Hay una clave guardada en este dispositivo"

#### Scenario: Clave con formato incorrecto
- **WHEN** el usuario pulsa "Guardar clave" con el campo vacío, con "hola" o con una clave que contiene un espacio
- **THEN** se ve "La clave no tiene el formato esperado", lo escrito sigue ahí y la clave anterior no cambia

#### Scenario: Clave no mostrada
- **WHEN** se abre la pantalla con una clave guardada
- **THEN** la clave no aparece en ningún texto, campo ni atributo

#### Scenario: Sin almacenamiento para la clave
- **WHEN** el dispositivo no permite guardar datos
- **THEN** la clave vale mientras la app esté abierta y se ve "La clave no se podrá recordar al cerrar la app"

### Requirement: Solo en el dispositivo
La clave SHALL guardarse solo en el dispositivo. MUST NOT enviarse a otro sitio que la API de Claude, ni incluirse en los datos de Drive, la consola o los mensajes de error.

#### Scenario: Destino de la clave
- **WHEN** la app hace una petición con la clave
- **THEN** va en una cabecera a `https://api.anthropic.com/v1/messages`, nunca en la dirección ni en el cuerpo, y sin seguir redirecciones

#### Scenario: Error sin clave
- **WHEN** una petición falla, aunque la respuesta repita la clave
- **THEN** ni el mensaje ni lo anotado en la consola la contienen

### Requirement: Borrar la clave
La pantalla SHALL ofrecer "Borrar clave", con confirmación, solo si hay una guardada.

#### Scenario: Borrar confirmado
- **WHEN** el usuario pulsa "Borrar clave" y confirma
- **THEN** la clave deja de estar en el dispositivo y desaparecen "Probar clave" y "Borrar clave"

#### Scenario: Borrar cancelado
- **WHEN** el usuario no confirma
- **THEN** la clave sigue guardada

### Requirement: Probar la clave
Con una clave guardada, "Probar clave" SHALL hacer una petición mínima y mostrar "La clave funciona" o el error. Mientras espera MUST mostrar "Probando…" y no admitir otra pulsación. MUST NOT probarse sola.

#### Scenario: Clave que funciona
- **WHEN** el usuario pulsa "Probar clave" y la API responde bien
- **THEN** se ve "La clave funciona"

#### Scenario: Doble pulsación
- **WHEN** pulsa dos veces seguidas
- **THEN** se hace una sola petición

#### Scenario: Abrir la pantalla
- **WHEN** se abre la pantalla o se guarda una clave
- **THEN** no se hace ninguna petición

### Requirement: Petición con respuesta JSON
El cliente SHALL enviar instrucciones, contenido (texto e imágenes) y un esquema JSON, con el modelo Claude Haiku 5.5, y devolver el objeto recibido. MUST rechazar una respuesta que no sea JSON, esté cortada, sea una negativa o pase de 256 KB. Quien lo use MUST validar el contenido.

#### Scenario: Respuesta correcta
- **WHEN** la API devuelve un JSON
- **THEN** el cliente devuelve el objeto, ignorando los bloques que no son texto

#### Scenario: Respuesta no válida
- **WHEN** la respuesta no es JSON, está cortada, es una negativa, no tiene texto o pasa de 256 KB
- **THEN** falla con "Claude no ha dado una respuesta válida. Inténtalo de nuevo."

### Requirement: Errores de Claude
Cada fallo SHALL tener un mensaje en español. El cliente MUST esperar 60 segundos como máximo y MUST NOT reintentar por su cuenta.

#### Scenario: Sin clave
- **WHEN** se hace una petición sin clave guardada
- **THEN** falla con "Falta la clave de Claude. Añádela en Ajustes." y no se conecta

#### Scenario: Sin conexión con Claude
- **WHEN** no hay conexión
- **THEN** falla con "No se pudo conectar con Claude. Comprueba la conexión."

#### Scenario: Clave no válida
- **WHEN** la API responde 401 o 403
- **THEN** falla con "Claude no acepta la clave. Revísala en Ajustes."

#### Scenario: Saldo o límite de gasto
- **WHEN** la API responde 402, o un 400 o 429 por saldo o límite de gasto
- **THEN** falla con "Se ha acabado el saldo o el límite de gasto de la clave."

#### Scenario: Demasiadas peticiones o servicio ocupado
- **WHEN** la API responde otro 429, o un 5xx
- **THEN** falla con "Claude está ocupado. Inténtalo dentro de un momento."

#### Scenario: Tiempo agotado
- **WHEN** la API tarda más de 60 segundos, aunque ya haya empezado a responder
- **THEN** se corta y falla con "Claude ha tardado demasiado. Inténtalo de nuevo."

#### Scenario: Otro error de Claude
- **WHEN** la API responde con otro error
- **THEN** falla con "Claude no pudo atender la petición."
