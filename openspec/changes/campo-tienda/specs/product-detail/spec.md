# product-detail

## MODIFIED Requirements

### Requirement: Datos del detalle
Detalle SHALL mostrar, de arriba abajo: la foto del producto en grande, el nombre, la fecha de caducidad en español ("Caduca el 20 nov 2026") con el texto de caducidad de `product-model` en el color de su nivel de urgencia, la fecha de compra (solo si existe), la tienda (solo si existe), la cantidad con su unidad, la categoría y las notas (solo si existen). Los textos MUST mostrarse como texto, nunca interpretarse como HTML.

#### Scenario: Detalle completo
- **WHEN** hoy es 2026-11-17 y se abre el Detalle de "Leche entera", que caduca el 2026-11-20, comprada el 2026-11-10, con cantidad 1 "ud", categoría "Nevera" y notas "Abrir y agitar"
- **THEN** se ven "Leche entera", "Caduca el 20 nov 2026", "Caduca en 3 días" en naranja, "Comprado el 10 nov 2026", "1 ud", "Nevera" y "Abrir y agitar"

#### Scenario: Sin fecha de compra ni notas
- **WHEN** se abre el Detalle de un producto sin fecha de compra y sin notas
- **THEN** no aparecen ni la fila de fecha de compra ni la sección de notas

#### Scenario: Producto caducado
- **WHEN** se abre el Detalle de un producto que caducó ayer
- **THEN** se ve "¡Caducado!" con el color rojo de urgencia

#### Scenario: Con tienda
- **WHEN** se abre el Detalle de un producto comprado en "Lidl"
- **THEN** se ve "Lidl" justo después de la fecha de compra

#### Scenario: Sin tienda
- **WHEN** se abre el Detalle de un producto sin tienda
- **THEN** no aparece la fila de la tienda

#### Scenario: Textos con marcado
- **WHEN** un producto se llama `<b>Pan</b>` y sus notas son `<i>tostar</i>`
- **THEN** el Detalle muestra literalmente `<b>Pan</b>` y `<i>tostar</i>`, sin aplicar ningún formato
