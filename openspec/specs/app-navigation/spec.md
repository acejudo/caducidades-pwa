# app-navigation Specification

## Purpose

Define cómo se navega entre las pantallas de Caducidades: qué rutas existen, cuál se muestra por defecto, qué ocurre con las rutas desconocidas y cómo se podrá restringir el acceso a pantallas cuando exista la autenticación.

## Requirements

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

### Requirement: Navegación sin recarga e historial
Cambiar de pantalla MUST NOT recargar la página. Los botones Atrás y Adelante del navegador o del sistema SHALL recorrer las pantallas visitadas.

#### Scenario: Botón atrás
- **WHEN** el usuario va de Listado a Ajustes y pulsa el botón Atrás del dispositivo
- **THEN** vuelve a mostrarse Listado sin recargar la página

### Requirement: Ruta por defecto y rutas desconocidas
Si la URL no indica ruta, la app SHALL mostrar Hoy. Si la ruta no existe, la app SHALL redirigir a Hoy sin dejar la ruta inválida en el historial.

#### Scenario: Apertura sin ruta
- **WHEN** el usuario abre la URL raíz de la app
- **THEN** se muestra la pantalla Hoy

#### Scenario: Ruta inexistente
- **WHEN** el usuario abre una ruta que no existe
- **THEN** se muestra Hoy y la URL pasa a ser la de Hoy

### Requirement: Restricción de acceso a rutas
La navegación SHALL ofrecer un punto de control que decida, antes de mostrar cada pantalla, si se permite el acceso o se redirige a otra ruta. La autenticación (capacidad `user-auth`) usa este control. La ruta a la que redirige MUST ser una que el propio control permita, para que nunca se produzca un bucle de redirecciones.

#### Scenario: Sin autenticación configurada
- **WHEN** no hay ningún control registrado y el usuario navega a cualquier ruta válida
- **THEN** la pantalla se muestra sin redirección

#### Scenario: Control que redirige
- **WHEN** hay registrado un control que niega el acceso a Listado y redirige a Login
- **THEN** navegar a Listado muestra la pantalla Login

#### Scenario: Sin bucles de redirección
- **WHEN** el control redirige a Login a un usuario sin sesión
- **THEN** se muestra Login de forma estable, sin redirecciones sucesivas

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
Todas las pantallas de la sesión SHALL ser accesibles tocando, sin escribir URLs: las pestañas del inicio llevan a Hoy, Listado y Compra; en Hoy y Listado, "Añadir" abre Nuevo producto, el icono "Ajustes" de la cabecera abre Ajustes y cada producto abre su Detalle; en Detalle, "Editar" abre Editar producto; en Nuevo y Editar, la zona de foto abre Elegir foto. Login se muestra solo cuando no hay sesión y se alcanza mediante "Cerrar sesión" en Ajustes.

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

### Requirement: Volver con cambios sin guardar
Antes de que la flecha de volver de la cabecera deje una pantalla, la app SHALL dejar que esa pantalla lo confirme. Si la pantalla no lo permite (por ejemplo, el usuario decide seguir editando), la app MUST seguir en ella sin cambiar de ruta. Las pantallas que no piden confirmación vuelven directamente, como hasta ahora.

#### Scenario: Pantalla que no deja salir
- **WHEN** el usuario pulsa la flecha de volver en Nuevo producto con un nombre escrito y elige seguir editando
- **THEN** sigue en Nuevo producto y la ruta no cambia

#### Scenario: Pantalla sin confirmación
- **WHEN** el usuario pulsa la flecha de volver en Detalle
- **THEN** vuelve a la pantalla anterior sin ninguna pregunta

### Requirement: Ruta de Plazos aprendidos
La app SHALL ofrecer, con sesión, la pantalla "Plazos aprendidos" en `#/ajustes/plazos`, con flecha de volver a Ajustes.

#### Scenario: Abrir y volver
- **WHEN** el usuario toca "Plazos aprendidos" en Ajustes y después la flecha
- **THEN** ve la pantalla y vuelve a Ajustes

#### Scenario: Plazos sin sesión
- **WHEN** se abre `#/ajustes/plazos` sin sesión
- **THEN** se muestra Login

### Requirement: Ruta de Clave de Claude
La app SHALL ofrecer, con sesión, la pantalla "Clave de Claude" en `#/ajustes/clave`, con flecha de volver a Ajustes.

#### Scenario: Abrir y volver de la clave
- **WHEN** el usuario toca "Clave de Claude" en Ajustes y después la flecha
- **THEN** ve la pantalla y vuelve a Ajustes

### Requirement: Ruta de Leer ticket
La app SHALL ofrecer, con sesión, la pantalla "Leer ticket" en `#/ticket`, con flecha de volver al Listado.

#### Scenario: Abrir y volver del ticket
- **WHEN** el usuario abre "Leer ticket" y pulsa la flecha sin haber leído nada
- **THEN** vuelve al Listado sin preguntar

### Requirement: Ruta de Compra
La app SHALL ofrecer, con sesión, la pantalla Compra en `#/compra`, con el título «Compra» y sin flecha de volver.

#### Scenario: Acceso directo a Compra
- **WHEN** el usuario abre la app con la URL `#/compra` y tiene sesión
- **THEN** se muestra la pantalla Compra con el título «Compra»

#### Scenario: Compra sin sesión
- **WHEN** se abre `#/compra` sin sesión
- **THEN** se muestra Login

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

### Requirement: Atrás en el modo selección
Con el modo selección del Listado activo, Atrás SHALL salir del modo sin cambiar de pantalla ni eliminar nada. Salir del modo de cualquier forma MUST NOT dejar pasos de más en el historial: el siguiente Atrás hace lo mismo que si el modo no se hubiera abierto.

#### Scenario: Atrás sale del modo selección
- **WHEN** el usuario tiene 3 productos marcados y pulsa Atrás
- **THEN** sigue en el Listado, fuera del modo selección y con todos los productos

#### Scenario: Atrás después de cancelar
- **WHEN** el usuario entra en el modo selección, pulsa "Cancelar" y después Atrás
- **THEN** la app hace lo mismo que si no hubiera entrado en el modo

#### Scenario: Salir a otra pantalla con el modo activo
- **WHEN** el usuario abre Ajustes con el modo selección activo, vuelve al Listado y pulsa Atrás otra vez
- **THEN** al volver ve el Listado normal, sin nada marcado, y ese Atrás no se queda sin efecto por el modo anterior

#### Scenario: Recargar con el modo activo
- **WHEN** la app se recarga con el modo selección activo
- **THEN** se abre el Listado normal, sin nada marcado y sin un paso de más en el historial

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
