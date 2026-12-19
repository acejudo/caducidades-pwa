# Spec Delta

## ADDED Requirements

### Requirement: Pregunta por los caducados
Si hay productos con la fecha de caducidad anterior a hoy por los que aún no se ha respondido hoy, la página Hoy SHALL preguntar si se eliminan, con cuántos son, el nombre, la foto y el texto relativo de cada uno, los más antiguos primero, y los botones «Los conservo» y «Eliminar (N)». Todos los que se ven MUST salir marcados, y tocar uno lo desmarca o lo marca. Sin caducados, MUST NOT mostrarse. Nunca se elimina nada sin confirmación.

#### Scenario: Tres caducados
- **WHEN** hay 3 productos caducados y se abre Hoy
- **THEN** se ve «3 caducados. ¿Los eliminamos?», los 3 marcados y «Eliminar (3)»

#### Scenario: Un solo caducado
- **WHEN** hay 1 producto caducado
- **THEN** se ve «1 producto caducado. ¿Lo eliminamos?»

#### Scenario: Caduca hoy
- **WHEN** un producto caduca hoy y no hay ninguno con fecha anterior
- **THEN** no se muestra la pregunta

#### Scenario: Desmarcar un caducado
- **WHEN** hay 3 caducados y el usuario toca «Leche»
- **THEN** «Leche» queda desmarcada, también para los lectores de pantalla, y el botón dice «Eliminar (2)»

#### Scenario: Ningún caducado marcado
- **WHEN** el usuario desmarca todos
- **THEN** «Eliminar (0)» está desactivado y «Los conservo» sigue disponible

### Requirement: Muchos caducados
Con más de 4 productos por preguntar, la pregunta SHALL mostrar los 4 primeros y un botón «Ver los N demás». Los que no se ven MUST NOT contarse en «Eliminar (N)» ni eliminarse. Al mostrarlos, MUST salir marcados sin cambiar lo que el usuario ya había marcado o desmarcado.

#### Scenario: Doce caducados
- **WHEN** hay 12 productos caducados
- **THEN** se ven 4, «Ver los 8 demás» y «Eliminar (4)»

#### Scenario: Ver los demás
- **WHEN** hay 12 caducados, el usuario desmarca uno de los 4 visibles y pulsa «Ver los 8 demás»
- **THEN** se ven los 12, el desmarcado sigue así y el botón dice «Eliminar (11)»

#### Scenario: Eliminar solo los visibles
- **WHEN** hay 12 caducados y el usuario elimina los 4 visibles
- **THEN** la pregunta sigue con los 8 restantes

### Requirement: Eliminar los caducados
«Eliminar (N)» SHALL pedir una sola confirmación con el número de productos, o con el nombre si es uno. Al confirmar, MUST eliminar los marcados según `product-storage` (todos o ninguno) y dar por conservados los que se veían sin marcar. Si no se confirma, no cambia nada. Si falla, MUST mostrar un mensaje en español y conservar la selección. Mientras se eliminan, la pregunta no responde.

#### Scenario: Eliminar los caducados marcados
- **WHEN** hay 3 caducados, el usuario desmarca uno, pulsa «Eliminar (2)» y confirma «¿Eliminar 2 productos?»
- **THEN** esos 2 dejan de existir y el tercero queda como conservado hoy

#### Scenario: Confirmar uno solo
- **WHEN** solo «Yogur» está marcado y el usuario pulsa «Eliminar (1)»
- **THEN** la confirmación dice «¿Eliminar «Yogur»?»

#### Scenario: Cancelar la eliminación de caducados
- **WHEN** el usuario pulsa «Eliminar (3)» y en la confirmación elige no eliminar
- **THEN** no se elimina ni se conserva nada, y la pregunta sigue igual

#### Scenario: Fallo al eliminar los caducados
- **WHEN** el almacenamiento falla al eliminar
- **THEN** se ve «No se pudieron eliminar los productos. Inténtalo de nuevo.», siguen todos y la selección no cambia

### Requirement: Conservar los caducados hasta mañana
«Los conservo» SHALL dar por respondidos, sin eliminar nada, todos los caducados por los que se preguntaba, también los que no se veían. En lugar de la pregunta, MUST verse una línea con cuántos se han conservado y «Mañana vuelvo a preguntar», con un botón «Revisar» que la vuelve a abrir con todos ellos. Al día siguiente MUST preguntarse otra vez por los que sigan caducados.

#### Scenario: Conservar todos
- **WHEN** hay 3 caducados y el usuario pulsa «Los conservo»
- **THEN** siguen los 3 y se ve «3 caducados conservados. Mañana vuelvo a preguntar.»

#### Scenario: Preguntar al día siguiente
- **WHEN** ayer se conservaron 3 caducados y hoy se abre la app
- **THEN** la pregunta vuelve a salir con los 3 marcados

#### Scenario: Revisar lo conservado
- **WHEN** el usuario pulsa «Revisar»
- **THEN** vuelve a salir la pregunta con los conservados marcados

#### Scenario: Otro caducado el mismo día
- **WHEN** hoy se conservaron 2 caducados y después llega otro distinto al sincronizar
- **THEN** la pregunta sale solo por el nuevo, y los otros 2 siguen como conservados

### Requirement: Lo conservado es de cada móvil
Lo conservado SHALL guardarse solo en el dispositivo y valer para ese día, también al cerrar y volver a abrir la app. MUST NOT modificar los productos ni sincronizarse con Drive. Si no se puede guardar, MUST valer mientras la app esté abierta, sin mostrar ningún error.

#### Scenario: Reabrir el mismo día
- **WHEN** el usuario conserva los caducados, cierra la app y la abre el mismo día
- **THEN** no se vuelve a preguntar por ellos

#### Scenario: Conservar no cambia los productos
- **WHEN** el usuario pulsa «Los conservo»
- **THEN** los productos no cambian y no hay cambios pendientes de sincronizar

#### Scenario: Conservar con el almacenamiento bloqueado
- **WHEN** el navegador no deja guardar datos y el usuario pulsa «Los conservo»
- **THEN** no aparece ningún error y no se vuelve a preguntar mientras la app siga abierta

## MODIFIED Requirements

### Requirement: Preferencia de avisos en Ajustes
Ajustes SHALL incluir una sección "Avisos" con un interruptor, "Preguntar por los caducados", activado por defecto, que decide si Hoy muestra la pregunta por los caducados y la línea de lo conservado. El valor MUST guardarse en el dispositivo y conservarse al cerrar la app, al cerrar sesión y al actualizar desde una versión anterior. No se sincroniza con Drive. Si no se puede guardar, MUST seguir funcionando con el valor elegido mientras la app esté abierta.

#### Scenario: Valor por defecto
- **WHEN** el usuario abre Ajustes por primera vez
- **THEN** el interruptor "Preguntar por los caducados" está activado

#### Scenario: Desactivar los avisos
- **WHEN** el usuario desactiva el interruptor y vuelve a Hoy con productos caducados
- **THEN** no se muestra la pregunta ni la línea de lo conservado

#### Scenario: Preferencia conservada
- **WHEN** el usuario desactiva el interruptor, cierra la app y la vuelve a abrir
- **THEN** el interruptor sigue desactivado y Hoy no pregunta

#### Scenario: Almacenamiento bloqueado
- **WHEN** el navegador no deja guardar datos y el usuario desactiva el interruptor
- **THEN** no aparece ningún error y Hoy no pregunta mientras la app siga abierta

#### Scenario: Valor de la versión anterior
- **WHEN** el usuario había desactivado el aviso del Listado y se actualiza la app
- **THEN** "Preguntar por los caducados" está desactivado

## REMOVED Requirements

### Requirement: Productos urgentes
**Reason**: Solo servía para contar los productos del aviso del Listado, que desaparece.
**Migration**: Los niveles de urgencia siguen en `product-model`. Hoy muestra los caducados en la pregunta y los próximos en la tira de días.

### Requirement: Aviso en el Listado
**Reason**: Lo sustituyen la pregunta por los caducados y la tira de días de Hoy, que se ve al abrir la app.
**Migration**: Ver "Pregunta por los caducados" y la capacidad `today-page`. El Listado conserva sus secciones y filtros con contador.

### Requirement: Tocar el aviso
**Reason**: El aviso del Listado desaparece.
**Migration**: Los filtros "Caducados" y "Esta semana" del Listado siguen disponibles.

### Requirement: Cerrar el aviso
**Reason**: El aviso del Listado desaparece.
**Migration**: "Los conservo" aplaza la pregunta hasta el día siguiente.

### Requirement: Aviso actualizado
**Reason**: El aviso del Listado desaparece.
**Migration**: Ver "Hoy al día" en `today-page`.
