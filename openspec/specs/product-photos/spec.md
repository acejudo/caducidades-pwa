# product-photos Specification

## Purpose

Define las fotos de los productos: el catálogo de fotos predeterminadas incluido en la app, cómo se muestra la foto de un producto en cualquier pantalla y la pantalla Elegir foto, con la que el formulario asigna o quita la foto.

## Requirements

### Requirement: Catálogo de fotos predeterminadas
La app SHALL incluir un catálogo de fotos predeterminadas, cada una con un id simple (minúsculas, sin acentos ni espacios, único) y un nombre en español. El catálogo MUST contener al menos los ids de `docs/SPEC.md` §4.4: `yogur`, `leche`, `pollo`, `queso`, `huevos`, `salmon`, `manzana`, `platano`, `tomate`, `pan`, `arroz` y `generico`.

#### Scenario: Ids de la SPEC
- **WHEN** se consulta el catálogo
- **THEN** contiene los doce ids de la SPEC, sin ids repetidos

#### Scenario: Nombres en español
- **WHEN** se consultan las fotos `salmon`, `platano` y `generico`
- **THEN** sus nombres son "Salmón", "Plátano" y "Genérico"

### Requirement: Fotos predeterminadas sin conexión
Las fotos predeterminadas SHALL ir dentro de la propia app (nunca se descargan de Drive ni de otro servicio) y MUST estar disponibles sin conexión desde la primera carga completa de la app.

#### Scenario: Abrir Elegir foto sin conexión
- **WHEN** la app ya se cargó una vez con conexión, el dispositivo pasa a modo avión y el usuario abre Elegir foto
- **THEN** se ven todas las imágenes del catálogo

### Requirement: Foto de un producto
Allí donde la app muestre la foto de un producto (Listado, Detalle y zona de foto del formulario), SHALL mostrar la imagen del catálogo si la foto es predeterminada y su id existe en el catálogo, y la foto real si es de tipo `real` y está guardada en el dispositivo. En cualquier otro caso (sin foto, id desconocido o foto real que aún no está en el dispositivo) MUST mostrar el icono genérico de producto, sin errores.

#### Scenario: Foto predeterminada conocida
- **WHEN** un producto tiene `foto: { tipo: "predeterminada", valor: "leche" }`
- **THEN** su tarjeta del Listado y su Detalle muestran la imagen de "Leche"

#### Scenario: Id desconocido
- **WHEN** un producto tiene `foto: { tipo: "predeterminada", valor: "kiwi" }` y "kiwi" no está en el catálogo
- **THEN** se muestra el icono genérico de producto y no aparece ningún error en la consola

#### Scenario: Foto real en el dispositivo
- **WHEN** un producto tiene una foto real que está guardada en el dispositivo
- **THEN** su tarjeta del Listado y su Detalle muestran esa foto

#### Scenario: Foto real todavía no disponible
- **WHEN** un producto tiene una foto real que aún no se ha descargado al dispositivo
- **THEN** se muestra el icono genérico de producto y no aparece ningún error en la consola

### Requirement: Pantalla Elegir foto
Elegir foto SHALL mostrar, de arriba abajo:
- una fila con los botones "Hacer foto" y "Galería";
- un buscador ("Buscar producto…");
- una cuadrícula de 4 columnas que empieza con la casilla "Sin foto" y sigue con todas las fotos del catálogo, cada una con su nombre debajo, y "Genérico" en último lugar.

La foto que tiene ahora el formulario de origen MUST verse marcada (borde de color y *check*) y anunciarse como seleccionada a los lectores de pantalla. "Sin foto" se marca solo si el usuario la eligió antes.

#### Scenario: Cuadrícula completa
- **WHEN** el usuario abre Elegir foto desde Nuevo producto
- **THEN** ve "Sin foto" en la primera casilla, todas las fotos del catálogo con su nombre, "Genérico" al final, cuatro casillas por fila y ninguna marcada

#### Scenario: Foto actual marcada
- **WHEN** el formulario de origen tiene la foto "Queso" y el usuario abre Elegir foto
- **THEN** "Queso" aparece marcada y ninguna otra

#### Scenario: Botones arriba
- **WHEN** el usuario abre Elegir foto
- **THEN** "Hacer foto" y "Galería" están en una fila por encima del buscador

### Requirement: Elegir una foto
Al pulsar una foto de la cuadrícula, la app SHALL asignarla al formulario de origen (el alta o la edición de ese producto) y volver a él, conservando lo que se había escrito. La foto MUST NOT guardarse en el producto hasta que se pulse "Guardar" en el formulario.

#### Scenario: Elegir desde Nuevo producto
- **WHEN** el usuario escribe "Pollo" en Nuevo producto, pulsa la zona de foto y elige "Pollo"
- **THEN** vuelve a Nuevo producto con "Pollo" en el nombre y la imagen de "Pollo" en la zona de foto

#### Scenario: Elegir desde la edición
- **WHEN** el usuario abre Elegir foto desde Editar producto de `abc` y elige "Huevos"
- **THEN** vuelve a Editar producto de `abc` con la imagen de "Huevos" y el producto guardado aún no ha cambiado

#### Scenario: Entrada directa por URL
- **WHEN** el usuario abre directamente Elegir foto de Nuevo producto y elige "Pan"
- **THEN** se muestra Nuevo producto con la imagen de "Pan" en la zona de foto

### Requirement: Sin foto
La casilla "Sin foto" SHALL quitar la foto del formulario de origen y volver a él, conservando lo escrito. MUST verse siempre, también cuando el buscador no encuentra ninguna foto.

#### Scenario: Quitar la foto
- **WHEN** el formulario de origen tiene la foto "Leche" y el usuario pulsa "Sin foto"
- **THEN** vuelve al formulario, cuya miniatura muestra el icono de cámara, sin foto

#### Scenario: Sin foto con búsqueda vacía
- **WHEN** el usuario escribe "zzz" en el buscador
- **THEN** se ve "No hay fotos que coincidan" y la casilla "Sin foto" sigue visible

### Requirement: Búsqueda de fotos
El buscador SHALL filtrar la cuadrícula mientras se escribe y mostrar las fotos cuyo nombre contenga el texto, sin distinguir mayúsculas ni acentos. Con el buscador vacío MUST verse todas. Si ninguna coincide, MUST mostrar "No hay fotos que coincidan" y "Sin foto" sigue disponible.

#### Scenario: Buscar sin acento
- **WHEN** el usuario escribe "platano"
- **THEN** la cuadrícula muestra solo "Plátano"

#### Scenario: Buscar parte del nombre
- **WHEN** el usuario escribe "LE"
- **THEN** la cuadrícula muestra "Leche" y las demás fotos cuyo nombre contiene "le", y no muestra "Pan"

#### Scenario: Sin coincidencias
- **WHEN** el usuario escribe "zzz"
- **THEN** se muestra "No hay fotos que coincidan" y el botón "Sin foto" sigue visible

### Requirement: Hacer foto o elegirla de la galería
Elegir foto SHALL ofrecer, arriba y en una misma fila, "Hacer foto", que abre la cámara del dispositivo, y "Galería" (nombre accesible "Elegir de la galería"), que abre las fotos del dispositivo. Al elegir una imagen, la app MUST asignarla como foto real al formulario de origen y volver a él, conservando lo que se había escrito, sin guardarla en el producto hasta "Guardar".

#### Scenario: Foto de la galería en Nuevo producto
- **WHEN** el usuario escribe "Pollo" en Nuevo producto, abre Elegir foto, pulsa "Galería" y elige una imagen
- **THEN** vuelve a Nuevo producto con "Pollo" en el nombre y la imagen elegida en la miniatura

#### Scenario: Cancelar la cámara
- **WHEN** el usuario pulsa "Hacer foto" y cierra la cámara sin hacer ninguna foto
- **THEN** sigue en Elegir foto y la foto del formulario no cambia

#### Scenario: Botones disponibles
- **WHEN** el usuario abre Elegir foto
- **THEN** ve "Hacer foto", "Galería" y la casilla "Sin foto" activos

### Requirement: Compresión de las fotos reales
Antes de usar una foto real, la app SHALL reducirla para que su lado mayor no pase de 1024 px (sin ampliar las pequeñas ni deformarlas) y guardarla en WebP, o en JPEG si el navegador no puede generar WebP. Si la imagen no se puede leer, MUST mostrar "No se pudo usar esta foto", seguir en Elegir foto y no cambiar la foto del formulario.

#### Scenario: Foto grande
- **WHEN** el usuario elige una imagen de 4000×3000 px
- **THEN** la foto asignada mide 1024×768 px y es WebP o JPEG

#### Scenario: Foto pequeña
- **WHEN** el usuario elige una imagen de 600×400 px
- **THEN** la foto asignada mide 600×400 px

#### Scenario: Archivo que no es una imagen
- **WHEN** el usuario elige un archivo que no se puede leer como imagen
- **THEN** se muestra "No se pudo usar esta foto", sigue en Elegir foto y la foto del formulario no cambia

### Requirement: Mientras se prepara la foto
Mientras se comprime una foto, Elegir foto SHALL indicar "Preparando foto…" y MUST ignorar otros toques en las fotos y los botones, para no asignar dos fotos ni volver dos veces.

#### Scenario: Doble elección
- **WHEN** el usuario elige una imagen de la galería y, mientras se prepara, pulsa la foto "Queso"
- **THEN** el formulario recibe solo la imagen de la galería y se vuelve una sola vez

### Requirement: Sugerencia de foto por el nombre
La app SHALL poder sugerir una foto del catálogo a partir del nombre de un producto. Una palabra del nombre coincide con una foto si, sin distinguir mayúsculas ni acentos, es igual al nombre de la foto o lo es tras quitarle una "s" o "es" final. La sugerencia MUST ser la foto de la primera palabra que coincide, en el orden del nombre, y MUST NOT ser nunca "Genérico". Si ninguna palabra coincide, no hay sugerencia. Las coincidencias parciales dentro de una palabra MUST NOT contar.

#### Scenario: Palabra dentro del nombre
- **WHEN** se pide la sugerencia para "Pechuga de pollo"
- **THEN** es la foto "Pollo"

#### Scenario: Plural y mayúsculas
- **WHEN** se pide la sugerencia para "TOMATES" y para "Salmon ahumado"
- **THEN** son las fotos "Tomate" y "Salmón"

#### Scenario: Sin coincidencias parciales
- **WHEN** se pide la sugerencia para "Panceta" y para "Lechuga"
- **THEN** "Panceta" no tiene sugerencia y "Lechuga" sugiere "Lechuga", no "Leche"

#### Scenario: Nombre sin sugerencia
- **WHEN** se pide la sugerencia para "Kiwi", para "Genérico" o para un nombre vacío
- **THEN** no hay sugerencia
