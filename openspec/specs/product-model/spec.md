# product-model Specification

## Purpose

Define qué es un producto en Caducidades (sus campos, valores por defecto y reglas de validación) y las reglas de dominio sobre su caducidad: días restantes, nivel de urgencia, texto de caducidad y orden del listado.

## Requirements

### Requirement: Campos de un producto
Un producto SHALL tener los campos de `docs/SPEC.md` §4.1: `id`, `nombre`, `fechaCompra`, `fechaCaducidad`, `cantidad`, `unidad`, `categoria`, `foto` (`tipo` y `valor`), `notas`, `tienda` y `actualizado`, más `eliminado` (booleano). Las fechas MUST guardarse como texto `YYYY-MM-DD` y `actualizado` como fecha y hora ISO 8601 en UTC.

#### Scenario: Producto completo
- **WHEN** se crea un producto con todos los campos rellenos
- **THEN** el producto guardado conserva cada valor y tiene además `id`, `actualizado` y `eliminado: false`

### Requirement: Valores por defecto
Al crear un producto, los campos opcionales que no se indiquen SHALL tomar estos valores: `fechaCompra: null`, `cantidad: 1`, `unidad: 'ud'`, `categoria: 'Nevera'`, `foto: { tipo: 'ninguna', valor: null }`, `notas: null` y `tienda: null`.

#### Scenario: Alta mínima
- **WHEN** se crea un producto indicando solo el nombre "Yogur" y la fecha de caducidad
- **THEN** el producto tiene cantidad 1, unidad "ud", categoría "Nevera", sin fecha de compra, sin notas, sin tienda y con foto de tipo "ninguna"

### Requirement: Normalización de texto
Antes de validar, los campos de texto SHALL normalizarse quitando los espacios del principio y del final. Un texto opcional (`notas`, `fechaCompra`) que quede vacío MUST guardarse como `null`.

#### Scenario: Espacios sobrantes
- **WHEN** se crea un producto con nombre "  Leche  " y notas "   "
- **THEN** el nombre guardado es "Leche" y las notas son `null`

### Requirement: Validación de un producto
Un producto MUST NOT guardarse si algún campo no es válido. El error SHALL indicar cada campo incorrecto con un mensaje en español. Reglas:
- `nombre` obligatorio, de 1 a 100 caracteres.
- `fechaCaducidad` obligatoria.
- Las fechas deben ser días reales del calendario.
- `cantidad`: número mayor que 0 y de 9999 como máximo, con decimales.
- `unidad` no vacía y de 20 caracteres como máximo.
- `categoria` de la lista.
- `notas`, si se indican, de 1000 caracteres como máximo.
- `foto.tipo` válido.
- Si `foto.tipo` es `real`, `foto.valor` MUST ser un nombre de foto válido: un UUID en minúsculas seguido de `.webp` o `.jpg`.

Las longitudes se miden después de recortar los espacios sobrantes.

#### Scenario: Faltan los obligatorios
- **WHEN** se intenta crear un producto sin nombre y sin fecha de caducidad
- **THEN** no se guarda nada y el error indica los campos `nombre` y `fechaCaducidad`, cada uno con su mensaje en español

#### Scenario: Fecha inexistente
- **WHEN** se intenta guardar un producto con fecha de caducidad "2026-02-30"
- **THEN** no se guarda y el error indica el campo `fechaCaducidad`

#### Scenario: Cantidad no válida
- **WHEN** se intenta guardar un producto con cantidad 0 o con un texto en lugar de un número
- **THEN** no se guarda y el error indica el campo `cantidad`

#### Scenario: Categoría desconocida
- **WHEN** se intenta guardar un producto con la categoría "Garaje"
- **THEN** no se guarda y el error indica el campo `categoria`

#### Scenario: Cantidad decimal
- **WHEN** se crea un producto con cantidad 0.5 y unidad "kg"
- **THEN** se guarda con cantidad 0.5

#### Scenario: Cantidad en el máximo
- **WHEN** se crea un producto con cantidad 9999 o con cantidad 9998.5
- **THEN** se guarda con esa cantidad

#### Scenario: Cantidad por encima del máximo
- **WHEN** se intenta guardar un producto con cantidad 10000 o con cantidad 9999.5
- **THEN** no se guarda y el error indica el campo `cantidad` con un mensaje en español que dice el máximo

#### Scenario: Nombre de foto real válido
- **WHEN** se crea un producto con `foto: { tipo: "real", valor: "3f2b8c1e-9a4d-4e6f-8b2a-1c5d7e9f0a3b.webp" }`
- **THEN** se guarda con esa foto

#### Scenario: Nombre de foto real no válido
- **WHEN** se intenta guardar un producto con foto real de valor "../caducidades.json", "foto.png" o "ABC.webp"
- **THEN** no se guarda y el error indica el campo `foto`

#### Scenario: Notas demasiado largas
- **WHEN** se intenta guardar un producto con unas notas de 1001 caracteres
- **THEN** no se guarda y el error indica el campo `notas` con un mensaje en español que dice el máximo

#### Scenario: Notas en el límite
- **WHEN** se crea un producto con unas notas de 1000 caracteres
- **THEN** se guarda con esas notas

#### Scenario: Unidad demasiado larga
- **WHEN** se intenta guardar un producto con una unidad de 21 caracteres
- **THEN** no se guarda y el error indica el campo `unidad`

### Requirement: Identificador único
Cada producto nuevo SHALL recibir un identificador único generado por la app, que MUST NOT cambiar durante la vida del producto. El identificador no lo elige el usuario.

#### Scenario: Altas consecutivas
- **WHEN** se crean dos productos con los mismos datos
- **THEN** cada uno tiene un `id` distinto

#### Scenario: Id inmutable
- **WHEN** se edita un producto indicando un `id` diferente en los cambios
- **THEN** el producto conserva su `id` original

### Requirement: Días restantes
Los días restantes de un producto SHALL calcularse como la diferencia en días naturales entre su fecha de caducidad y la fecha de hoy en la zona horaria del dispositivo, sin depender de la hora del día ni de los cambios de horario de verano.

#### Scenario: Caduca hoy
- **WHEN** la fecha de caducidad es la de hoy, sea cual sea la hora actual
- **THEN** los días restantes son 0

#### Scenario: Caducado ayer
- **WHEN** la fecha de caducidad fue ayer
- **THEN** los días restantes son -1

#### Scenario: Cambio de hora
- **WHEN** hoy es 2026-03-28 y la fecha de caducidad es 2026-03-30 (el horario de verano empieza en medio)
- **THEN** los días restantes son 2

### Requirement: Nivel de urgencia
El nivel de urgencia SHALL ser `rojo` si los días restantes son 2 o menos (incluido caducado), `naranja` si están entre 3 y 7, y `verde` si son más de 7. Los límites MUST salir de una única configuración compartida, y los nombres de nivel coinciden con los colores de urgencia de `ui-theme`.

#### Scenario: Límites de los niveles
- **WHEN** se calcula el nivel para -3, 0, 2, 3, 7 y 8 días restantes
- **THEN** los niveles son rojo, rojo, rojo, naranja, naranja y verde respectivamente

### Requirement: Texto de caducidad
La app SHALL describir la caducidad de un producto en español: "¡Caducado!" si los días restantes son negativos, "Caduca hoy" si son 0, "Caduca mañana" si es 1 y "Caduca en N días" si son más.

#### Scenario: Textos
- **WHEN** se pide el texto para -1, 0, 1 y 5 días restantes
- **THEN** los textos son "¡Caducado!", "Caduca hoy", "Caduca mañana" y "Caduca en 5 días"

### Requirement: Orden por caducidad
Una lista de productos SHALL poder ordenarse por fecha de caducidad ascendente (los más próximos o ya caducados primero). Con la misma fecha, MUST ordenarse por nombre en orden alfabético español sin distinguir mayúsculas ni acentos, y después por `id`, para que el orden sea siempre el mismo.

#### Scenario: Orden del listado
- **WHEN** se ordenan "Queso" (2026-11-20), "atún" (2026-11-12) y "Arroz" (2026-11-12)
- **THEN** el orden es "Arroz", "atún", "Queso"

### Requirement: Texto relativo de caducidad
La app SHALL poder describir la caducidad de un producto en español con un texto relativo corto: "Hace N días" si los días restantes son menos de −1, "Ayer" si son −1, "Hoy" si son 0, "Mañana" si es 1 y "En N días" si son más de 1. Este texto MUST NOT sustituir al texto de caducidad, que sigue usándose donde ya se usaba.

#### Scenario: Textos relativos
- **WHEN** se pide el texto relativo para −5, −1, 0, 1 y 9 días restantes
- **THEN** los textos son "Hace 5 días", "Ayer", "Hoy", "Mañana" y "En 9 días"

### Requirement: Sección de caducidad
Cada producto SHALL pertenecer a una sección según sus días restantes: "Caducados" si son negativos, "Esta semana" si están entre 0 y el límite del nivel naranja (7, de la misma configuración compartida que la urgencia) y "Más adelante" si son más. Una lista de productos MUST poder agruparse en esas secciones, en ese orden, omitiendo las vacías y conservando el orden de los productos dentro de cada una.

#### Scenario: Límites de las secciones
- **WHEN** se calcula la sección para −1, 0, 7 y 8 días restantes
- **THEN** las secciones son "Caducados", "Esta semana", "Esta semana" y "Más adelante"

#### Scenario: Agrupar sin secciones vacías
- **WHEN** se agrupan, ya ordenados, "Yogur" (−2 días), "Leche" (3 días) y "Queso" (5 días)
- **THEN** resultan dos secciones: "Caducados" con "Yogur" y "Esta semana" con "Leche" y "Queso", en ese orden, sin "Más adelante"

### Requirement: Tienda de un producto
`tienda` SHALL ser un texto de 40 caracteres como máximo, medido tras recortar los espacios, o `null`. Un texto vacío MUST guardarse como `null`. MUST admitirse una tienda que no esté en la lista del formulario. Un producto guardado sin el campo cuenta como sin tienda. Lo que llega de Drive se valida igual.

#### Scenario: Espacios en la tienda
- **WHEN** se crea un producto con tienda "  Lidl  " y otro con tienda "   "
- **THEN** quedan con tienda "Lidl" y `null`

#### Scenario: Tienda fuera de la lista
- **WHEN** se crea un producto con tienda "Frutería Pepa"
- **THEN** se guarda con esa tienda

#### Scenario: Longitud de la tienda
- **WHEN** se intenta guardar una tienda de 40 caracteres y otra de 41
- **THEN** la primera se guarda, y la segunda no, con un error en el campo `tienda` que dice el máximo

#### Scenario: Producto anterior sin tienda
- **WHEN** se edita un producto guardado sin el campo `tienda`
- **THEN** queda con `tienda: null`

#### Scenario: Tienda en el archivo de Drive
- **WHEN** el archivo tiene un producto con tienda "Dia" y otro con una de 41 caracteres
- **THEN** el primero conserva su tienda y el segundo se ignora
