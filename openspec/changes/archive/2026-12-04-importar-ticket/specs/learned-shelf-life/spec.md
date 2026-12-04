# learned-shelf-life

## ADDED Requirements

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
