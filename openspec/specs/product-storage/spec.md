# product-storage Specification

## Purpose

Guarda los productos en el propio dispositivo para que la app funcione sin conexión, ofrece las operaciones de alta, lectura, edición y baja, y deja en cada producto la información (`actualizado` y marca de borrado) que necesitará la sincronización con Google Drive.

## Requirements

### Requirement: Persistencia local sin conexión
Los productos SHALL guardarse en el almacenamiento persistente del navegador del dispositivo. MUST seguir disponibles al recargar, al cerrar y volver a abrir la app y sin conexión, sin depender de ningún servidor.

#### Scenario: Reapertura
- **WHEN** el usuario crea un producto, cierra la app y la vuelve a abrir
- **THEN** el producto sigue disponible con los mismos datos

#### Scenario: Sin conexión
- **WHEN** el dispositivo está en modo avión y se crea, edita o elimina un producto
- **THEN** la operación se completa y se refleja en las lecturas posteriores

### Requirement: Alta de producto
Crear un producto SHALL validarlo según `product-model`, asignarle un `id` nuevo, `eliminado: false` y `actualizado` con la fecha y hora actuales, guardarlo y devolver el producto guardado. Si no es válido, MUST rechazarse con el error de validación y no guardarse nada.

#### Scenario: Alta válida
- **WHEN** se crea un producto válido
- **THEN** se devuelve con su `id` y `actualizado`, y al leerlo por ese `id` se obtienen los mismos datos

#### Scenario: Alta no válida
- **WHEN** se intenta crear un producto sin nombre
- **THEN** la operación falla con el error de validación del campo `nombre` y el número de productos no cambia

### Requirement: Lectura de todos los productos
Leer todos los productos SHALL devolver los productos no eliminados ordenados según el orden por caducidad de `product-model`. Si no hay ninguno, MUST devolver una lista vacía.

#### Scenario: Lista ordenada
- **WHEN** hay cuatro productos guardados con distintas fechas de caducidad y uno de ellos está eliminado
- **THEN** se devuelven los tres no eliminados, del más próximo al más lejano

#### Scenario: Sin productos
- **WHEN** no se ha guardado ningún producto
- **THEN** se devuelve una lista vacía, sin error

### Requirement: Lectura de un producto por id
Leer un producto por su `id` SHALL devolver ese producto. Si no existe o está eliminado, MUST devolver un resultado vacío en lugar de un error.

#### Scenario: Producto existente
- **WHEN** se lee un producto por el `id` devuelto al crearlo
- **THEN** se obtiene ese producto

#### Scenario: Id desconocido o eliminado
- **WHEN** se lee un `id` que no existe o que corresponde a un producto eliminado
- **THEN** el resultado está vacío

### Requirement: Actualización de producto
Actualizar un producto SHALL aplicar los cambios indicados sobre el producto guardado, validarlo completo según `product-model`, poner un `actualizado` nuevo y devolver el producto resultante. MUST rechazarse sin cambiar nada si el producto no existe, está eliminado o el resultado no es válido.

#### Scenario: Edición parcial
- **WHEN** se actualiza solo la cantidad de un producto a 3
- **THEN** la cantidad pasa a 3, el resto de campos no cambia y `actualizado` es posterior al anterior

#### Scenario: Edición no válida
- **WHEN** se actualiza un producto con el nombre vacío
- **THEN** la operación falla con el error de validación y el producto guardado no cambia

#### Scenario: Producto inexistente
- **WHEN** se intenta actualizar un `id` que no existe o que está eliminado
- **THEN** la operación falla indicando que el producto no existe

### Requirement: Baja con marca de borrado
Eliminar un producto SHALL marcarlo como eliminado y poner un `actualizado` nuevo, conservando el registro para la sincronización. Desde ese momento MUST NOT aparecer en ninguna lectura ni poder actualizarse. Eliminar un `id` que no existe o ya eliminado MUST NOT producir error ni cambios.

#### Scenario: Eliminar
- **WHEN** se elimina un producto existente
- **THEN** deja de aparecer en la lista y en la lectura por `id`, y su registro interno queda con `eliminado: true` y un `actualizado` nuevo

#### Scenario: Eliminar dos veces
- **WHEN** se elimina un producto que ya estaba eliminado
- **THEN** la operación termina sin error y su `actualizado` no cambia

### Requirement: Marca de tiempo en cada escritura
Toda escritura (alta, actualización y baja) SHALL poner en `actualizado` la fecha y hora actuales del dispositivo en ISO 8601 UTC. El valor de `actualizado` MUST NOT poder fijarse desde los datos de entrada. La única excepción son los productos que llegan de la sincronización con Drive (`drive-sync`): se guardan con el `actualizado` que traen, para que la fusión *last-write-wins* siga siendo correcta.

#### Scenario: Valor de entrada ignorado
- **WHEN** se crea o actualiza un producto indicando `actualizado: "2000-01-01T00:00:00.000Z"`
- **THEN** el producto guardado tiene como `actualizado` la fecha y hora de la operación

#### Scenario: Producto recibido de Drive
- **WHEN** la sincronización guarda en el dispositivo un producto de Drive con `actualizado: "2026-11-01T10:00:00.000Z"`
- **THEN** el producto guardado conserva ese `actualizado`

### Requirement: Almacenamiento no disponible
Si el almacenamiento local no está disponible o falla (por ejemplo, bloqueado por el navegador o sin espacio), las operaciones SHALL fallar con un error identificable como de almacenamiento, distinto del de validación, sin bloquear el resto de la app.

#### Scenario: Navegador sin almacenamiento
- **WHEN** el navegador no permite usar el almacenamiento local y se intenta leer la lista de productos
- **THEN** la operación falla con un error de almacenamiento y la app sigue respondiendo

### Requirement: Datos compartidos y conservados al cerrar sesión
Los productos del dispositivo SHALL ser una única lista común a todas las personas autorizadas, sin separarse por cuenta. Cerrar sesión MUST NOT borrar los productos guardados en el dispositivo.

#### Scenario: Cerrar sesión y volver a entrar
- **WHEN** hay productos guardados, el usuario cierra sesión y vuelve a entrar con la misma cuenta o con otra cuenta autorizada
- **THEN** se ven los mismos productos que antes de cerrar sesión, también sin conexión

### Requirement: Aviso de cambios locales
Cada alta, actualización y baja que se guarde bien SHALL avisar de que hay un cambio local, para que la sincronización lo marque como pendiente. Guardar los productos recibidos de la sincronización MUST NOT avisar.

#### Scenario: Alta avisa
- **WHEN** se crea un producto
- **THEN** se recibe un aviso de cambio local

#### Scenario: Escritura fallida
- **WHEN** una actualización falla por validación
- **THEN** no se recibe ningún aviso

#### Scenario: Guardado de la sincronización
- **WHEN** la sincronización guarda los productos fusionados
- **THEN** no se recibe ningún aviso de cambio local

### Requirement: Fotos reales en el dispositivo
El almacenamiento local SHALL guardar cada foto real como imagen binaria con su nombre, si ya está en Drive y cuándo se guardó, y MUST permitir leerla por nombre, listarlas sin cargar las imágenes y borrarla, también sin conexión. Las fotos MUST conservarse al cerrar la app y al cerrar sesión, como los productos.

#### Scenario: Guardar y leer una foto
- **WHEN** se guarda una foto con nombre `<uuid>.webp` y se cierra y se vuelve a abrir la app
- **THEN** al leer ese nombre se obtiene la misma imagen, con el mismo tipo y tamaño

#### Scenario: Foto que no existe
- **WHEN** se lee una foto que no está guardada
- **THEN** el resultado es vacío, sin error

#### Scenario: Marcar como subida
- **WHEN** una foto guardada como no subida se marca como subida
- **THEN** al listar las fotos aparece como subida y la imagen no ha cambiado

### Requirement: Migración a la versión 2
Al abrir una base de datos de la versión 1, la app SHALL actualizarla a la versión 2 añadiendo el almacén de fotos, y MUST conservar todos los productos que había, también los eliminados.

#### Scenario: Dispositivo con datos de la versión 1
- **WHEN** el dispositivo tiene una base de datos de la versión 1 con los productos "Leche" y "Pan" (este último eliminado) y se abre la app nueva
- **THEN** se siguen leyendo "Leche" y el registro eliminado de "Pan", y se pueden guardar fotos

### Requirement: Máximo de productos
El dispositivo SHALL guardar como máximo 2000 productos, contando también los que tienen marca de borrado y aún no se han purgado. Un alta que supere el máximo MUST rechazarse con un error propio, sin guardar nada. Las ediciones y las bajas de productos existentes no se ven afectadas. En el formulario, ese rechazo SHALL mostrarse con un mensaje en español que indique el máximo.

#### Scenario: Alta con el máximo alcanzado
- **WHEN** hay 2000 productos guardados (bajas sin purgar incluidas) y se intenta crear otro
- **THEN** la operación falla con el error de máximo de productos y el número de productos no cambia

#### Scenario: Edición con el máximo alcanzado
- **WHEN** hay 2000 productos guardados y se edita o se elimina uno de ellos
- **THEN** la operación se completa con normalidad

#### Scenario: Mensaje en el formulario
- **WHEN** el usuario guarda un producto nuevo y el almacenamiento lo rechaza por el máximo de productos
- **THEN** el formulario sigue abierto con lo escrito y muestra "Has llegado al máximo de 2000 productos. Elimina alguno para añadir más."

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

### Requirement: Alta de varios productos
Crear varios productos a la vez SHALL validarlos todos y guardarlos en una sola operación: o se guardan todos o ninguno. Si superarían el máximo de productos, MUST rechazarse sin guardar nada. MUST avisar una sola vez de cambio local.

#### Scenario: Alta de varios
- **WHEN** se crean 3 productos válidos a la vez
- **THEN** se guardan los 3 y hay un único aviso de cambio

#### Scenario: Uno no válido
- **WHEN** uno de los 3 no es válido, o se superaría el máximo
- **THEN** no se guarda ninguno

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
