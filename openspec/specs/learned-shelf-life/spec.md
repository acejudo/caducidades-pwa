# learned-shelf-life Specification

## Purpose
Define cómo la app aprende cuánto dura cada producto, cómo se consultan y corrigen esos plazos y cómo se comparten entre dispositivos.

## Requirements

### Requirement: Plazo aprendido
Un plazo aprendido SHALL tener nombre (1 a 100 caracteres), sitio (una categoría de producto), días (entero de 1 a 1095), origen ("tu" o "claude"), marca de baja y fecha de modificación. MUST haber uno por nombre y sitio. Dos nombres son el mismo si coinciden sin mayúsculas, acentos, signos ni la "s" final de las palabras de más de tres letras.

#### Scenario: Mismo nombre
- **WHEN** se aprende "Salmón ahumado" y después "SALMONES AHUMADOS" o "salmon ahumados" en Nevera
- **THEN** "salmon ahumados" sustituye el plazo del primero, y "SALMONES AHUMADOS" queda como otro nombre

#### Scenario: Valores no válidos
- **WHEN** se intenta guardar un plazo sin nombre, con un sitio desconocido o con 0, 1096 o 2,5 días
- **THEN** no se guarda

### Requirement: Aprender al guardar un alta
Tras guardar un producto nuevo con una fecha de caducidad puesta por el usuario, la app SHALL guardar sin preguntar el plazo de ese nombre y sitio: días de la compra (u hoy, si está vacía) a la caducidad, con origen "tu". Si los días no son válidos, MUST NOT aprender. La edición MUST NOT enseñar nada, ni la fecha estimada sin tocar, salvo si viene de una sugerencia de Claude: entonces se aprende con origen "claude". Un fallo al aprender MUST NOT impedir guardar el producto.

#### Scenario: Aprender un producto nuevo
- **WHEN** hoy es 2026-12-03 y el usuario guarda "Salmón ahumado" en Nevera con caducidad 10/12/2026
- **THEN** el siguiente alta de "Salmón ahumado" propone Nevera y 7 días

#### Scenario: Corregir lo aprendido
- **WHEN** después guarda otro "Salmón ahumado" poniendo una fecha a 10 días
- **THEN** el plazo pasa a 10 días

#### Scenario: Fecha estimada sin tocar
- **WHEN** el usuario guarda "Pollo" con la fecha estimada
- **THEN** no se aprende nada

#### Scenario: La edición no enseña
- **WHEN** el usuario cambia la fecha de un producto ya guardado
- **THEN** no se aprende nada

#### Scenario: Fecha fuera de rango
- **WHEN** la caducidad es el día de la compra, anterior, o más de 1095 días después
- **THEN** el producto se guarda y no se aprende nada

#### Scenario: Fallo al aprender
- **WHEN** el producto se guarda pero el plazo no se puede guardar
- **THEN** la app vuelve al Listado como siempre

#### Scenario: Sugerencia de Claude sin tocar
- **WHEN** el usuario guarda "Hummus" con la fecha estimada que sugirió Claude
- **THEN** se aprende "Hummus" con origen "claude", y el siguiente alta lo propone sin preguntar

### Requirement: Reconocer lo aprendido
Un plazo aprendido SHALL valer para un nombre que contenga todas sus palabras seguidas y enteras. Gana el de más palabras y, si empatan, el más reciente. Si el nombre contiene una excepción de `shelf-life` que no está en lo aprendido, ese plazo MUST NOT usarse.

#### Scenario: Nombre más largo
- **WHEN** se ha aprendido "Salmón ahumado" y el nombre es "Salmón ahumado Norge"
- **THEN** se usa su plazo

#### Scenario: Gana el más concreto
- **WHEN** se han aprendido "Yogur" y "Yogur griego" y el nombre es "Yogur griego natural"
- **THEN** se usa "Yogur griego"

#### Scenario: Solo palabras enteras y seguidas
- **WHEN** se ha aprendido "Pan" y el nombre es "Panceta", o se ha aprendido "Queso fresco" y el nombre es "Queso muy fresco"
- **THEN** no se usa

#### Scenario: Excepción que no se ha aprendido
- **WHEN** se han aprendido "Arroz" y "Leche" y el nombre es "Arroz con leche"
- **THEN** no se propone nada

#### Scenario: Excepción aprendida
- **WHEN** se ha aprendido "Arroz con leche" con 5 días en Nevera
- **THEN** "Arroz con leche casero" propone Nevera y 5 días

### Requirement: Pantalla Plazos aprendidos
La pantalla SHALL mostrar los plazos por nombre, cada uno con su sitio, días y origen ("Tú" o "Claude"), y MUST permitir añadir, editar el sitio y los días, y borrar con confirmación. Un valor no válido MUST mostrar un mensaje en español sin perder lo escrito. Los nombres se muestran siempre como texto. Añadir un nombre y sitio que ya existen MUST actualizar ese plazo.

#### Scenario: Lista ordenada
- **WHEN** hay plazos de "Tofu" y "Ñoquis"
- **THEN** se ve "Ñoquis" antes que "Tofu", con "Nevera · 7 días · Tú"

#### Scenario: Sin plazos
- **WHEN** no se ha aprendido nada
- **THEN** se ve "Aún no hay plazos aprendidos" y el botón "Añadir plazo"

#### Scenario: Añadir un plazo
- **WHEN** el usuario añade "Salmón ahumado", Nevera, 7 días
- **THEN** aparece en la lista y el alta lo propone

#### Scenario: Editar un plazo
- **WHEN** el usuario cambia un plazo de Nevera y 7 días a Congelador y 90 días
- **THEN** queda solo el de Congelador, con origen "Tú"

#### Scenario: Borrar un plazo
- **WHEN** el usuario borra un plazo y confirma
- **THEN** desaparece y el alta deja de proponerlo

#### Scenario: Datos incorrectos
- **WHEN** el usuario guarda sin nombre o con 0 días
- **THEN** ve el mensaje del campo y lo escrito sigue ahí

#### Scenario: Error al cargar los plazos
- **WHEN** no se pueden leer los plazos
- **THEN** ve "No se pudieron cargar los plazos" y un botón "Reintentar"

### Requirement: Máximo de plazos
Un dispositivo SHALL guardar como máximo 500 plazos, contando las bajas no purgadas. Con el máximo, aprender MUST NOT guardar nombres nuevos y añadir MUST mostrar "Has llegado al máximo de 500 plazos". Actualizar los existentes sigue permitido.

#### Scenario: Plazos al máximo
- **WHEN** hay 500 plazos y el usuario guarda un producto nuevo con una fecha puesta a mano
- **THEN** el producto se guarda y los plazos no cambian

### Requirement: Aprender del ticket
Al añadir los productos de un ticket, la app SHALL guardar el plazo de cada uno: con origen "tu" si el usuario cambió su fecha o su sitio, y con origen "claude" si se usó lo que sugirió Claude. Si se usó un plazo aprendido o de la tabla sin cambios, MUST NOT aprender nada. Un fallo al aprender MUST NOT impedir añadir los productos.

#### Scenario: Plazo de Claude
- **WHEN** se añade "Hummus" con la Nevera y los 7 días que sugirió Claude
- **THEN** se aprende "Hummus", Nevera, 7 días, origen "claude"

#### Scenario: Corregido en la revisión
- **WHEN** el usuario cambia su fecha a 10 días antes de añadirlo
- **THEN** se aprende con 10 días y origen "tu"

#### Scenario: Plazo ya conocido
- **WHEN** se añade "Yogur de limón" con la fecha de la tabla
- **THEN** no se aprende nada
