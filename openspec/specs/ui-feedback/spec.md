# ui-feedback Specification

## Purpose
Define cómo informa la app de lo que acaba de pasar y de lo que está haciendo: los avisos breves (*toasts*) tras guardar o eliminar y los indicadores de carga mientras se leen los datos.

## Requirements

### Requirement: Aviso breve tras guardar o eliminar
Tras guardar un producto (alta o edición), la app SHALL mostrar un aviso breve "Producto guardado"; tras eliminarlo, desde cualquier pantalla, "Producto eliminado". El aviso MUST verse arriba, justo debajo de la cabecera, como una píldora centrada con un check, sin tapar el botón "Añadir"; anunciarse a los lectores de pantalla y desaparecer solo a los 3 segundos. Si llega otro aviso, MUST sustituir al anterior.

#### Scenario: Guardar un producto
- **WHEN** el usuario guarda "Yogur" en Nuevo producto
- **THEN** vuelve al Listado y se ve "Producto guardado" durante unos 3 segundos

#### Scenario: Eliminar desde el Listado
- **WHEN** el usuario elimina "Leche" deslizando su fila y confirma
- **THEN** se ve "Producto eliminado"

#### Scenario: Eliminar desde el Detalle
- **WHEN** el usuario elimina un producto desde su Detalle y confirma
- **THEN** vuelve al Listado y se ve "Producto eliminado"

#### Scenario: Error al guardar
- **WHEN** guardar falla
- **THEN** no se muestra "Producto guardado"; se mantiene el mensaje de error del formulario

#### Scenario: Dos avisos seguidos
- **WHEN** se muestra un aviso y llega otro antes de que desaparezca
- **THEN** solo se ve el último

### Requirement: Indicador de carga
Mientras se leen los productos, Hoy, el Listado, el Detalle y Editar producto SHALL mostrar "Cargando…" si la lectura tarda más de 300 ms. En lecturas más rápidas MUST NOT mostrarse, para que la pantalla no parpadee. El indicador MUST desaparecer al terminar la lectura, tanto si va bien como si falla.

#### Scenario: Lectura lenta
- **WHEN** leer los productos tarda 1 segundo al abrir el Listado
- **THEN** se ve "Cargando…" hasta que aparece la lista

#### Scenario: Lectura rápida
- **WHEN** leer los productos tarda menos de 300 ms
- **THEN** no llega a verse "Cargando…"

#### Scenario: Lectura fallida
- **WHEN** la lectura tarda y después falla
- **THEN** "Cargando…" se sustituye por el mensaje de error con "Reintentar"

#### Scenario: Lectura lenta en Hoy
- **WHEN** leer los productos tarda 1 segundo al abrir Hoy
- **THEN** se ve "Cargando…" hasta que aparece la tira de días

### Requirement: Aviso breve tras eliminar varios
Tras eliminar varios productos desde el modo selección o desde la pregunta por los caducados de Hoy, la app SHALL mostrar un solo aviso breve con el número de productos eliminados, con el mismo aspecto y duración que el de eliminar uno. Si solo se elimina uno, MUST decir "Producto eliminado".

#### Scenario: Eliminar ocho productos
- **WHEN** el usuario elimina 8 productos seleccionados
- **THEN** se ve "8 productos eliminados" una sola vez

#### Scenario: Eliminar un solo seleccionado
- **WHEN** el usuario elimina un único producto desde el modo selección
- **THEN** se ve "Producto eliminado"

#### Scenario: Eliminar caducados desde Hoy
- **WHEN** el usuario elimina 3 caducados desde Hoy
- **THEN** se ve "3 productos eliminados" una sola vez
