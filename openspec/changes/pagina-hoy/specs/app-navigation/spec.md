# Spec Delta

## ADDED Requirements

### Requirement: Ruta de Hoy
La app SHALL ofrecer, con sesión, la pantalla Hoy en `#/hoy`, con el título «Caducidades» y sin flecha de volver.

#### Scenario: Acceso directo a Hoy
- **WHEN** el usuario abre la app con la URL `#/hoy` y tiene sesión
- **THEN** se muestra la pantalla Hoy

#### Scenario: Hoy sin sesión
- **WHEN** se abre `#/hoy` sin sesión
- **THEN** se muestra Login

### Requirement: Apertura de la app instalada
La app instalada SHALL abrirse en Hoy, también si se instaló con una versión que empezaba en Listado. Recargar la app, navegar por ella o abrir la dirección de Listado en el navegador MUST NOT cambiar de pantalla por esta regla.

#### Scenario: Instalada antes del cambio
- **WHEN** la app se instaló cuando empezaba en Listado y el usuario la abre desde su icono
- **THEN** se muestra Hoy, y Atrás no lleva a Listado

#### Scenario: Recargar en Listado
- **WHEN** el usuario está en Listado con la app instalada y la recarga
- **THEN** sigue en Listado

#### Scenario: Listado desde el navegador
- **WHEN** el usuario abre la dirección de Listado en una pestaña del navegador
- **THEN** se muestra Listado

## MODIFIED Requirements

### Requirement: Rutas de pantalla
La app SHALL ofrecer una ruta direccionable en la URL para cada pantalla de `docs/SPEC.md` §5: Login, Hoy, Listado, Nuevo producto, Detalle de producto (con id), Editar producto (con id), Elegir foto y Ajustes. Elegir foto MUST tener una ruta por formulario de origen (Nuevo producto, y Editar producto con id). Al entrar en una ruta, la app MUST mostrar la pantalla correspondiente con su título en español, aunque su contenido aún sea un marcador vacío.

#### Scenario: Acceso directo a una ruta
- **WHEN** el usuario abre la app con la URL de la pantalla Ajustes
- **THEN** se muestra la pantalla Ajustes con el título "Ajustes"

#### Scenario: Ruta con parámetro
- **WHEN** el usuario navega al detalle del producto con id `abc123`
- **THEN** se muestra la pantalla Detalle y esta recibe el id `abc123`

#### Scenario: Elegir foto de una edición
- **WHEN** el usuario navega a Elegir foto de Editar producto `abc123`
- **THEN** se muestra Elegir foto con el título "Elegir foto" y esta sabe que su formulario de origen es la edición de `abc123`

#### Scenario: Ruta antigua de Elegir foto
- **WHEN** el usuario abre la ruta `/elegir-foto`
- **THEN** se trata como una ruta inexistente y se muestra Hoy

### Requirement: Ruta por defecto y rutas desconocidas
Si la URL no indica ruta, la app SHALL mostrar Hoy. Si la ruta no existe, la app SHALL redirigir a Hoy sin dejar la ruta inválida en el historial.

#### Scenario: Apertura sin ruta
- **WHEN** el usuario abre la URL raíz de la app
- **THEN** se muestra la pantalla Hoy

#### Scenario: Ruta inexistente
- **WHEN** el usuario abre una ruta que no existe
- **THEN** se muestra Hoy y la URL pasa a ser la de Hoy

### Requirement: Flecha de volver en pantallas secundarias
Las pantallas Nuevo producto, Detalle, Editar producto, Elegir foto y Ajustes SHALL mostrar en la cabecera una flecha de volver. Al pulsarla, la app MUST volver a la pantalla anterior de la propia app; si no hay ninguna (se entró directamente por URL), MUST ir a la pantalla padre de la ruta. La pantalla padre de Elegir foto MUST ser su formulario de origen, y la de Ajustes, Listado. Hoy, Listado, Compra y Login MUST NOT mostrar la flecha.

#### Scenario: Volver tras navegar dentro de la app
- **WHEN** el usuario va de Listado a Detalle y pulsa la flecha de volver
- **THEN** se muestra Listado

#### Scenario: Volver tras entrar directamente por URL
- **WHEN** el usuario abre la app directamente en Editar producto `abc123` y pulsa la flecha de volver
- **THEN** se muestra el Detalle del producto `abc123`

#### Scenario: Volver de Elegir foto tras entrar por URL
- **WHEN** el usuario abre la app directamente en Elegir foto de Editar producto `abc123` y pulsa la flecha de volver
- **THEN** se muestra Editar producto `abc123`

#### Scenario: Volver de Ajustes
- **WHEN** el usuario abre la app directamente en Ajustes y pulsa la flecha de volver
- **THEN** se muestra Listado

#### Scenario: Sin flecha en pantallas principales
- **WHEN** se muestra Hoy, Listado, Compra o Login
- **THEN** la cabecera no tiene flecha de volver

#### Scenario: Volver a Hoy
- **WHEN** el usuario va de Hoy a Ajustes y pulsa la flecha de volver
- **THEN** se muestra Hoy

### Requirement: Recorrido completo tocando
Todas las pantallas de la sesión SHALL ser accesibles tocando, sin escribir URLs: las pestañas del inicio llevan a Hoy, Listado y Compra; Hoy y Listado ofrecen un botón flotante "Añadir" que abre Nuevo producto, un icono "Ajustes" en la cabecera que abre Ajustes y cada producto de sus listas abre su Detalle; Detalle ofrece un botón "Editar" que abre Editar producto; Nuevo y Editar ofrecen una zona de foto que abre Elegir foto. Login se muestra solo cuando no hay sesión y se alcanza mediante "Cerrar sesión" en Ajustes.

#### Scenario: Del listado al alta
- **WHEN** el usuario pulsa el botón "Añadir" en Listado
- **THEN** se muestra Nuevo producto

#### Scenario: Del listado a Ajustes
- **WHEN** el usuario pulsa el icono "Ajustes" en la cabecera de Listado
- **THEN** se muestra Ajustes

#### Scenario: Del listado a editar
- **WHEN** hay al menos un producto guardado y el usuario lo pulsa en Listado y después pulsa "Editar" en Detalle
- **THEN** se muestra Editar producto con el id de ese producto

#### Scenario: Elegir foto desde el formulario
- **WHEN** el usuario pulsa la zona de foto en Nuevo producto
- **THEN** se muestra Elegir foto y, al pulsar volver, regresa a Nuevo producto

#### Scenario: App instalada sin barra de direcciones
- **WHEN** un usuario con sesión y al menos un producto guardado usa la app instalada a pantalla completa
- **THEN** puede llegar a todas las pantallas de la sesión solo tocando elementos de la interfaz

### Requirement: Direcciones con codificación no válida
Una dirección cuya ruta contiene una secuencia de escape no válida (por ejemplo, un `%` que no va seguido de dos dígitos hexadecimales) SHALL tratarse como una ruta inexistente. La app MUST NOT quedarse en blanco ni lanzar un error sin capturar.

#### Scenario: Porcentaje mal formado
- **WHEN** el usuario abre `#/producto/%E0%A4%A` o `#/producto/100%`
- **THEN** se muestra Hoy y la URL pasa a ser la de Hoy

### Requirement: Acceso a Ajustes
La cabecera de Hoy, la de Listado y la de Compra SHALL mostrar, a la derecha y detrás del estado de sincronización, un botón con el icono de ajustes y el nombre accesible "Ajustes", con el tamaño táctil mínimo, que abre Ajustes. Ninguna pantalla MUST mostrar una barra de navegación inferior.

#### Scenario: Abrir Ajustes desde el Listado
- **WHEN** el usuario pulsa el icono "Ajustes" en la cabecera de Listado
- **THEN** se muestra la pantalla Ajustes

#### Scenario: Abrir Ajustes desde Compra
- **WHEN** el usuario pulsa el icono "Ajustes" en la cabecera de Compra y después la flecha de volver
- **THEN** se muestra Ajustes y después vuelve a Compra

#### Scenario: Sin barra inferior
- **WHEN** se muestra cualquier pantalla de la app
- **THEN** no hay barra de navegación inferior

#### Scenario: Abrir Ajustes desde Hoy
- **WHEN** el usuario pulsa el icono "Ajustes" en la cabecera de Hoy y después la flecha de volver
- **THEN** se muestra Ajustes y después vuelve a Hoy

### Requirement: Pestañas del inicio
Hoy, Listado y Compra SHALL mostrar arriba tres pestañas, en este orden: «Hoy», «Caducidades» y «Compra · N», donde N es el número de productos por comprar. La pestaña de la pantalla actual MUST verse seleccionada y anunciarse así. Tocar otra MUST abrir su pantalla. Las tres MUST caber en una fila, sin cortes, a 360 px de ancho.

#### Scenario: Ir a Compra
- **WHEN** el usuario está en el Listado y toca «Compra · 6»
- **THEN** se muestra Compra con su pestaña seleccionada

#### Scenario: Volver a Caducidades
- **WHEN** el usuario está en Compra y toca «Caducidades»
- **THEN** se muestra el Listado

#### Scenario: Contador
- **WHEN** hay 4 productos por comprar y 2 comprados
- **THEN** la pestaña dice «Compra · 4» en las tres pantallas

#### Scenario: Contador al marcar
- **WHEN** el usuario está en Compra y marca un producto como comprado
- **THEN** el contador de la pestaña baja en uno

#### Scenario: Ir a Hoy
- **WHEN** el usuario está en el Listado y toca «Hoy»
- **THEN** se muestra Hoy con su pestaña seleccionada

#### Scenario: Pestañas en un móvil estrecho
- **WHEN** hay 100 productos por comprar y se ve el inicio a 360 px de ancho
- **THEN** las tres pestañas se leen enteras en una fila, con el tamaño táctil mínimo
