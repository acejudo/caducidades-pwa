# claude-suggestion Specification

## Purpose
Define cómo el alta manual pide a Claude el sitio y el plazo de un producto que la app no conoce.

## Requirements

### Requirement: Cuándo se ofrece
En Nuevo producto, en la línea de la etiqueta de la fecha de caducidad, SHALL verse "Sugerir con Claude" solo si: el nombre no está vacío, no tiene plazo aprendido ni de la tabla fija, el usuario no ha puesto la fecha, hay clave de Claude y hay conexión. MUST actualizarse al cambiar esas condiciones. En Editar producto MUST NOT aparecer.

#### Scenario: Producto desconocido
- **WHEN** hay clave y conexión y el usuario escribe "Hummus"
- **THEN** se ve "Sugerir con Claude"

#### Scenario: Producto conocido
- **WHEN** escribe "Pollo", o un nombre aprendido
- **THEN** no se ve el botón

#### Scenario: Sin clave, sin conexión o con fecha puesta
- **WHEN** no hay clave, no hay conexión, o el usuario ya ha puesto la fecha
- **THEN** no se ve el botón; vuelve a verse al recuperar la conexión

#### Scenario: Edición
- **WHEN** se edita un producto llamado "Hummus"
- **THEN** no se ve el botón

### Requirement: Pedir la sugerencia
Al pulsar el botón, la app SHALL enviar a Claude solo el nombre escrito y pedir un JSON con: si es un alimento, el sitio habitual y los días que dura en cada sitio. Mientras espera, el botón MUST mostrar "Preguntando…" y no admitir otra pulsación. La llamada MUST NOT hacerse sin pulsar el botón.

#### Scenario: Solo el nombre
- **WHEN** el usuario escribe "Hummus", pone notas y pulsa el botón
- **THEN** la petición lleva "Hummus" y nada más del formulario

#### Scenario: Doble pulsación de la sugerencia
- **WHEN** pulsa dos veces seguidas
- **THEN** se hace una sola petición

### Requirement: Aplicar la sugerencia
La respuesta SHALL validarse: sitios de las categorías y días enteros de 1 a 1095; lo demás se ignora. Si no es un alimento o no hay ningún plazo válido, MUST verse "Claude no sabe cuánto dura este producto." sin cambiar nada. Si vale, el sitio se pone si el usuario no lo había elegido, y la fecha MUST proponerse como "Estimada" con los días del sitio actual, también al cambiar el sitio después. Si el sitio no tiene días, la fecha queda vacía.

#### Scenario: Sugerencia aplicada
- **WHEN** hoy es 2026-12-04 y Claude responde Nevera, con 7 días en Nevera y 60 en Congelador
- **THEN** queda Nevera y "Estimada · En 7 días", con caducidad 11/12/2026; al tocar Congelador, 02/02/2027

#### Scenario: Sitio elegido antes
- **WHEN** el usuario había elegido Despensa y Claude sugiere Nevera, sin días en Despensa
- **THEN** sigue Despensa y la fecha queda vacía

#### Scenario: No es un alimento
- **WHEN** Claude indica que no es un alimento o no da ningún plazo válido
- **THEN** se ve "Claude no sabe cuánto dura este producto." y no cambia nada

#### Scenario: Error al pedir la sugerencia
- **WHEN** falla la petición (sin conexión, clave, saldo, tiempo agotado)
- **THEN** se ve el mensaje de `claude-client` bajo la fecha y lo escrito no cambia

#### Scenario: Sugerencia y borrador
- **WHEN** el usuario aplica una sugerencia, va a Elegir foto y vuelve
- **THEN** sigue la fecha estimada, y cambiar el sitio sigue usando los días de Claude
