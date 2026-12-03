# product-model

## ADDED Requirements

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

## MODIFIED Requirements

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
