# Design

## Context

`plazos.js` propone desde una tabla fija. IndexedDB está en la versión 2. La sincronización trata la lista y después las fotos, y vuelve a localizar la lista si un archivo no está disponible.

## Goals / Non-Goals

**Goals:** que lo aprendido sirva también a otros cambios (origen "claude").

**Non-Goals:** llamar a servicios externos, enseñar desde la edición y cambiar la tabla fija.

## Decisions

### 1. Datos
`aprendidos.js`, puro. `id` = palabras normalizadas + `|` + sitio, calculado siempre a partir del nombre y el sitio, nunca leído de fuera. Con un id fijo, dos dispositivos que aprenden lo mismo por separado coinciden al fusionar. Cambiar el sitio es una baja y un alta, en una transacción.

Alternativa descartada: UUID. Duplicaría los plazos.

### 2. Proponer
`plazoDeProducto(nombre, aprendidos = [])` y `proponerFecha(nombre, sitio, desde, aprendidos = [])`. Sin el último argumento se comportan como hoy. El formulario carga los plazos una vez al abrirse; si falla, usa la tabla fija.

### 3. Excepciones
Sin la regla de las excepciones, enseñar "Arroz" haría que "Arroz con leche" durase un año. Un plazo solo vale si todas las excepciones del nombre están también en lo aprendido.

### 4. Aprender
Después de `crearProducto`, si `fechaElegida`. El error se anota en consola.

### 5. Almacén
Versión 3: almacén `plazos` con clave `id`. Las escrituras del usuario emiten `cambiosLocales`; `guardarPlazosSincronizados` no.

### 6. Drive
`fusionar`, `purgar` y `planificar` solo usan `id`, `actualizado` y `eliminado`: sirven tal cual. `leerPlazos` y `prepararPlazos` son propios. `drive.leer` recibe el tope de bytes. La fase de plazos va la última y convierte `ErrorNoDisponible` en un error propio, para no relocalizar la lista.

Archivo aparte, y no dentro de `caducidades.json`: una versión anterior de la app reescribe ese archivo sin los campos que no conoce.

Si dos dispositivos crean el archivo a la vez, los dos usan después el más antiguo. Cada uno conserva sus plazos y los fusiona ahí.

### 7. Pantalla
`crearPantallaPlazos` con el patrón de las demás. Añadir y editar usan un `<dialog>` con nombre (solo al añadir), sitio y días. Borrar está en el de editar y usa `confirmar()`.

### 8. Estrategia de pruebas
- **Node:** `aprendidos.js`, `plazos.js`, lectura y preparación del archivo, cliente de Drive y `SHELL_FILES`.
- **Navegador:** migración, almacén, formulario, pantalla, Ajustes a 390×740 y sincronizador con dobles.
- **Manual:** móvil instalado y Drive real.

## Risks / Trade-offs

- [Se aprende una fecha rara] → la siguiente fecha puesta a mano la corrige, o se cambia en Ajustes.
- [Nombres muy parecidos dan varias entradas] → se borran en Ajustes; hay un máximo.
- [Plurales irregulares ("panes") cuentan como otro nombre] → aceptado: una regla simple da el mismo id en todos los dispositivos.
- [Volver a una versión anterior de la app tras la migración] → no abriría la base de datos nueva; se corrige publicando una versión posterior.
