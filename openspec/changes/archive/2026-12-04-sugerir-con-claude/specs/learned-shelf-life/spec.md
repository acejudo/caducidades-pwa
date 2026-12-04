# learned-shelf-life

## MODIFIED Requirements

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
