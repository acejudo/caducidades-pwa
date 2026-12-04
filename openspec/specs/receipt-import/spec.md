# receipt-import Specification

## Purpose
Define cómo la app lee la foto de un ticket con Claude y añade sus productos tras revisarlos.

## Requirements

### Requirement: Foto del ticket
La pantalla "Leer ticket" SHALL ofrecer "Hacer foto" y "Galería". Sin clave de Claude MUST explicar que hace falta y enlazar a la pantalla de la clave. La foto MUST reducirse a 2000 px en el lado mayor y MUST NOT guardarse en el dispositivo ni en Drive: solo se envía a Claude.

#### Scenario: Sin clave
- **WHEN** se abre "Leer ticket" sin clave guardada
- **THEN** se ve "Para leer tickets hace falta la clave de Claude" y un enlace a "Clave de Claude", sin botones de foto

#### Scenario: Elegir la foto
- **WHEN** el usuario elige una foto de 4000×3000 px
- **THEN** se envía una imagen de 2000×1500 px como mucho y no se guarda ninguna foto

### Requirement: Leer el ticket
Con la foto elegida, la app SHALL mostrar "Leyendo el ticket…" y pedir a Claude un JSON con: si es un ticket, la tienda, la fecha de compra y, por línea, nombre legible en español, cantidad, unidad, si es alimento, sitio y días. Las líneas que no son productos (total, impuestos, pago) MUST NOT incluirse. Salir mientras lee MUST descartar la respuesta.

#### Scenario: Lectura correcta
- **WHEN** Claude devuelve un ticket válido
- **THEN** se muestra la revisión con sus productos

#### Scenario: Salir mientras lee
- **WHEN** el usuario sale antes de que llegue la respuesta
- **THEN** la respuesta no cambia nada

### Requirement: Validar la respuesta
La respuesta SHALL validarse antes de usarla: como mucho 60 líneas. Una línea sin nombre válido (1 a 100 caracteres) MUST descartarse. Una cantidad no válida pasa a 1; una unidad desconocida, a "ud"; y un sitio o unos días no válidos (enteros de 1 a 1095), a ninguno. La tienda MUST tener 40 caracteres como máximo y la fecha, existir y no ser posterior a hoy; si no, quedan vacías.

#### Scenario: Valores no válidos
- **WHEN** una línea trae cantidad 0, unidad "caja", sitio "Garaje" y 5000 días, y otra no trae nombre
- **THEN** la primera queda con 1 ud, sin sitio ni días, y la segunda se descarta

#### Scenario: Demasiadas líneas o forma no válida
- **WHEN** la respuesta tiene 61 líneas o no tiene la forma pedida
- **THEN** se ve "Claude no ha dado una respuesta válida. Inténtalo de nuevo."

#### Scenario: No es un ticket
- **WHEN** Claude indica que la foto no es un ticket, o no hay ningún alimento
- **THEN** se ve "No se ha podido leer ningún alimento. Prueba con otra foto más nítida." con "Hacer foto" y "Galería"

#### Scenario: Tienda y fecha
- **WHEN** la tienda tiene 41 caracteres o la fecha es posterior a hoy
- **THEN** la tienda queda en "Sin tienda" y la fecha de compra, en hoy

### Requirement: Líneas del ticket
Las líneas que no son alimento SHALL quitarse y contarse: "1 línea omitida" o "N líneas omitidas". Las líneas con el mismo nombre (sin mayúsculas, acentos ni plural final) y la misma unidad MUST juntarse sumando la cantidad. Los productos a peso cuentan como 1 ud.

#### Scenario: Ejemplo de ticket
- **WHEN** Claude lee "Pechuga de pollo asada" (3 ud), "Plátano" (1 ud), "Bolsa de plástico" y "Pañuelos" (no alimentos) y dos veces "Yogur de limón" (1 ud)
- **THEN** la revisión muestra "Pechuga de pollo asada" 3 ud, "Plátano" 1 ud y "Yogur de limón" 2 ud, y "2 líneas omitidas"

### Requirement: Sitio y fecha de cada línea
Cada línea SHALL tomar sitio y días de `shelf-life` y `learned-shelf-life`, usando el nombre legible; si no hay nada, los de Claude. La fecha de caducidad MUST ser la de compra más esos días. Sin días, la fecha queda vacía.

#### Scenario: Tabla antes que Claude
- **WHEN** Claude sugiere Nevera y 10 días para "Yogur de limón"
- **THEN** se proponen Nevera y 21 días, los de la tabla

#### Scenario: Nombre legible
- **WHEN** el ticket dice "PAN M. NATURAL", Claude lo lee como "Pan de molde natural" y sugiere Despensa y 10 días
- **THEN** se proponen Despensa y 10 días, no los 3 del pan

#### Scenario: Sin días
- **WHEN** una línea no tiene días de ninguna fuente
- **THEN** su fecha de caducidad está vacía

### Requirement: Revisión
La revisión SHALL mostrar arriba la tienda (desplegable de `product-form`) y la fecha de compra, y debajo una fila por producto, marcada, con nombre, cantidad, unidad, sitio y fecha de caducidad, todo editable. Cambiar la fecha de compra MUST recalcular las fechas que el usuario no ha tocado. El botón dice "Añadir N productos", con N las filas marcadas, y queda desactivado sin ninguna.

#### Scenario: Revisión inicial
- **WHEN** se muestra la revisión con 3 productos
- **THEN** los 3 están marcados y el botón dice "Añadir 3 productos"

#### Scenario: Desmarcar
- **WHEN** el usuario desmarca uno
- **THEN** el botón dice "Añadir 2 productos"

#### Scenario: Cambiar la fecha de compra
- **WHEN** el usuario cambia la fecha de compra un día antes, tras haber cambiado a mano la caducidad de un producto
- **THEN** las demás fechas se adelantan un día y la de ese producto no cambia

### Requirement: Foto de cada línea
Cada fila de la revisión SHALL mostrar, junto al nombre, la foto que sugiere `product-photos` para su nombre o, si no hay, el icono de producto sin foto. MUST cambiar al cambiar el nombre. Al añadir, cada producto MUST guardarse con esa foto predeterminada, o sin foto.

#### Scenario: Foto sugerida en la revisión
- **WHEN** la revisión tiene "Pechuga de pollo asada" y "Lomo adobado"
- **THEN** la primera muestra la foto "Pollo" y la segunda, el icono sin foto

#### Scenario: La foto sigue al nombre
- **WHEN** el usuario cambia "Lomo adobado" por "Queso curado"
- **THEN** la fila muestra la foto "Queso"

#### Scenario: Foto guardada
- **WHEN** el usuario añade los productos
- **THEN** "Pechuga de pollo asada" se guarda con la foto predeterminada "pollo" y "Lomo adobado", sin foto

### Requirement: Añadir los productos
"Añadir N productos" SHALL validar las filas marcadas y, si alguna no es válida (por ejemplo, sin fecha de caducidad), MUST marcarla con su mensaje, enfocarla y no guardar nada. Si todas valen, MUST guardarlas a la vez con la tienda y la fecha de compra, aprender sus plazos, mostrar "N productos añadidos" y volver al Listado. Un fallo al guardar MUST mostrar un mensaje sin perder la revisión.

#### Scenario: Añadir
- **WHEN** el usuario pulsa "Añadir 3 productos" con todo válido
- **THEN** se guardan los 3 con la tienda y la fecha de compra y vuelve al Listado

#### Scenario: Producto sin fecha
- **WHEN** una fila marcada no tiene fecha de caducidad
- **THEN** se ve "La fecha de caducidad es obligatoria" en esa fila y no se guarda nada

#### Scenario: Fallo al guardar
- **WHEN** el almacenamiento falla o se supera el máximo de productos
- **THEN** se ve el mensaje y la revisión sigue igual

### Requirement: Salir de la revisión
Salir de la revisión con la flecha SHALL pedir "¿Descartar los cambios?".

#### Scenario: Salir con la revisión
- **WHEN** el usuario pulsa la flecha en la revisión y elige "Seguir editando"
- **THEN** sigue en la revisión

### Requirement: Errores al leer
Los errores de Claude SHALL mostrarse con sus mensajes de `claude-client`, con "Reintentar" (la misma foto) y "Hacer foto" y "Galería".

#### Scenario: Reintentar
- **WHEN** la lectura falla por tiempo agotado y el usuario pulsa "Reintentar"
- **THEN** se vuelve a enviar la misma foto
