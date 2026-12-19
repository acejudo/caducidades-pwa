# today-page Specification

## Purpose
Define la página «Hoy», la primera que se ve al abrir la app: qué caduca en los próximos días, en una tira de 7 días y en una lista agrupada por día. La pregunta por los productos ya caducados, que también se muestra aquí, se define en `expiry-alerts`.

## Requirements

### Requirement: Contenido de Hoy
Hoy SHALL mostrar, de arriba abajo, las pestañas del inicio, la pregunta por los caducados de `expiry-alerts` (si procede), la tira de 7 días y los productos agrupados por día. MUST usar los productos no eliminados guardados en el dispositivo y funcionar sin conexión. Los productos ya caducados MUST NOT aparecer en la tira ni en la lista por días.

#### Scenario: Página con caducados y próximos
- **WHEN** hay un producto que caducó ayer, uno que caduca hoy y otro dentro de 3 días
- **THEN** el de ayer sale solo en la pregunta, y los otros dos en la lista por días

#### Scenario: Hoy sin conexión
- **WHEN** el usuario abre la app en modo avión
- **THEN** Hoy muestra los productos guardados en el dispositivo

### Requirement: Tira de 7 días
Hoy SHALL mostrar 7 días seguidos, empezando por el actual, con el título «Próximos 7 días». Cada día MUST mostrar la inicial del día de la semana, su número y, si caduca algo, cuántos productos, con los colores de su nivel de urgencia de `product-model`. El día actual MUST distinguirse de los demás. El nombre accesible de cada día MUST incluir la fecha y cuántos productos caducan.

#### Scenario: Días y contadores
- **WHEN** hoy es sábado 2026-12-19 y caducan 2 productos hoy y 2 el martes 22
- **THEN** la tira va del 19 al 25, con un 2 en el 19 y en el 22, y los demás días sin número

#### Scenario: Color de cada día
- **WHEN** caducan productos dentro de 2 y de 5 días
- **THEN** el contador del primero es rojo y el del segundo, naranja

#### Scenario: Día para lectores de pantalla
- **WHEN** el martes 22 de diciembre caducan 2 productos
- **THEN** su botón se anuncia con esa fecha y «2 productos», y un día sin productos, con «nada caduca»

#### Scenario: Tira en un móvil estrecho
- **WHEN** Hoy se ve a 360 px de ancho
- **THEN** los 7 días caben en una fila sin cortes ni desplazamiento lateral, cada uno de al menos 44 px de alto

### Requirement: Cambiar de semana
Hoy SHALL tener los botones «Semana anterior» y «Semana siguiente», que mueven la tira 7 días y muestran todos los productos de esa semana. Fuera de la primera semana, el título MUST indicar el tramo. «Semana anterior» MUST estar desactivado en la primera semana, y «Semana siguiente», si no caduca nada después de la semana visible.

#### Scenario: Semana siguiente
- **WHEN** hoy es 2026-12-19, hay productos que caducan después del 25 y el usuario pulsa «Semana siguiente»
- **THEN** el título dice «Del 26 dic al 1 ene» y la lista muestra los productos de esos días

#### Scenario: Sin más semanas
- **WHEN** el último producto caduca dentro de la semana visible
- **THEN** «Semana siguiente» está desactivado

#### Scenario: No se va al pasado
- **WHEN** se ve la semana que empieza hoy
- **THEN** «Semana anterior» está desactivado

### Requirement: Elegir un día
Tocar un día de la tira SHALL mostrar solo los productos de ese día y marcarlo como elegido, también para los lectores de pantalla. Tocarlo otra vez, o cambiar de semana, MUST volver a mostrar la semana entera.

#### Scenario: Ver un solo día
- **WHEN** el usuario toca el martes 22, en el que caducan «Lechuga» y «Salmón»
- **THEN** ese día queda elegido y la lista muestra solo esos dos productos

#### Scenario: Quitar el día elegido
- **WHEN** el martes 22 está elegido y el usuario lo vuelve a tocar
- **THEN** se muestran otra vez los productos de toda la semana

#### Scenario: Día elegido sin productos
- **WHEN** el usuario toca un jueves en el que no caduca nada
- **THEN** se muestra «Nada caduca el jueves»

### Requirement: Productos agrupados por día
Los productos de la semana visible, o del día elegido, SHALL agruparse por su día de caducidad, en orden, sin mostrar los días vacíos. Cada grupo MUST llevar el texto relativo de `product-model`, con el color de su urgencia, y la fecha. Cada fila MUST mostrar la foto (o el icono genérico), el nombre, como texto y nunca como HTML, y el sitio donde se guarda.

#### Scenario: Grupos de la semana
- **WHEN** hoy es 2026-12-19 y caducan «Huevos» hoy, «Queso fresco» mañana y «Pan de molde» el 24
- **THEN** se ven tres grupos, «Hoy», «Mañana» y «En 5 días», cada uno con su fecha y su producto

#### Scenario: Sitio de cada producto
- **WHEN** «Pan de molde» está guardado en Despensa
- **THEN** su fila dice «Pan de molde» y «Despensa»

#### Scenario: Nombre con marcado en Hoy
- **WHEN** un producto se llama `<b>Pan</b>`
- **THEN** la fila muestra ese texto tal cual, sin formato

### Requirement: Abrir y añadir desde Hoy
Tocar un producto de la lista por días SHALL abrir su Detalle. Hoy MUST tener el mismo botón flotante «Añadir» que el Listado, con el mismo menú, sin tapar la última fila al llegar al final.

#### Scenario: Abrir el Detalle desde Hoy
- **WHEN** el usuario toca «Huevos» en Hoy y después pulsa la flecha de volver
- **THEN** ve el Detalle de «Huevos» y después vuelve a Hoy

#### Scenario: Añadir desde Hoy
- **WHEN** el usuario pulsa «Añadir» en Hoy y después «Producto»
- **THEN** se muestra Nuevo producto

#### Scenario: Última fila de Hoy visible
- **WHEN** hay suficientes productos para desplazar Hoy y el usuario llega al final, a 360 px de ancho
- **THEN** la última fila queda entera por encima de «Añadir»

### Requirement: Semana sin caducidades
Si en lo que se está viendo no caduca nada, Hoy SHALL decirlo y, si hay algún producto que caduque después, MUST indicar cuál es el siguiente y su fecha. Si no hay ninguno, MUST decir «No hay nada más por caducar».

#### Scenario: Primera semana vacía
- **WHEN** hoy es 2026-12-19 y lo primero que caduca es «Mantequilla», el lunes 28
- **THEN** se ve «Nada caduca esta semana» y «Lo siguiente: Mantequilla, el lunes 28 dic»

#### Scenario: Nada más por caducar
- **WHEN** todos los productos guardados están ya caducados
- **THEN** se ve «Nada caduca esta semana» y «No hay nada más por caducar»

### Requirement: Hoy sin productos
Sin ningún producto guardado, Hoy SHALL mostrar «Todavía no hay productos» con una invitación a pulsar «Añadir», sin la tira de días.

#### Scenario: Primera vez
- **WHEN** no hay ningún producto guardado y se abre Hoy
- **THEN** se ve «Todavía no hay productos» y el botón «Añadir», sin la tira

### Requirement: Error al cargar Hoy
Si los productos no se pueden leer, Hoy SHALL mostrar «No se pudieron cargar los productos» con un botón «Reintentar», sin la tira ni la pregunta. Las pestañas, Ajustes y «Añadir» MUST seguir funcionando.

#### Scenario: Reintentar en Hoy
- **WHEN** la lectura falla, vuelve a estar disponible y el usuario pulsa «Reintentar»
- **THEN** se muestran la tira y los productos

### Requirement: Hoy al día
Hoy SHALL recalcularse con la fecha actual al volver a primer plano y mostrar lo que llega al terminar una sincronización, sin salir de la página. Si ha cambiado el día, MUST volver a la primera semana sin ningún día elegido.

#### Scenario: Volver al día siguiente
- **WHEN** Hoy quedó abierta con «Leche» en «Mañana» y el usuario vuelve a la app al día siguiente
- **THEN** la tira empieza en el nuevo día y «Leche» sale en «Hoy»

#### Scenario: Llega un producto al sincronizar
- **WHEN** Hoy está abierta y una sincronización trae un producto que caduca mañana
- **THEN** aparece en la lista y en el contador de mañana

### Requirement: Posición conservada en Hoy
La semana y el día elegidos SHALL conservarse al ir a otra pantalla y volver. Al abrir la app de nuevo, Hoy MUST empezar en la primera semana sin ningún día elegido.

#### Scenario: Volver del Detalle
- **WHEN** el usuario elige el martes 22, abre un producto y vuelve
- **THEN** el martes 22 sigue elegido
