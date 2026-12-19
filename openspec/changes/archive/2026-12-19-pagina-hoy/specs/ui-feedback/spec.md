# Spec Delta

## MODIFIED Requirements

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
