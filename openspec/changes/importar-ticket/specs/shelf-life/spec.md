# shelf-life

## MODIFIED Requirements

### Requirement: Nombres que no proponen nada
Un nombre SHALL NOT usar la tabla fija si contiene "con leche" o alguna de estas palabras: ahumado, asado, caldo, concentrado, condensado, crema, croqueta, diente, fresco, frito, helado, molde, pizza, polvo, rallado, salsa, seco, sopa, tostado, triturado. MUST valer también en femenino y plural, sin distinguir mayúsculas ni acentos, y solo con palabras enteras. La foto se sugiere igual.

#### Scenario: Platos y derivados
- **WHEN** el nombre es "Arroz con leche", "Caldo de pollo", "TOMATES FRITOS", "Leche condensada" o "Salmón ahumado", sin plazo aprendido
- **THEN** no se propone nada, y la sugerencia de foto no cambia

#### Scenario: Asados y pizzas
- **WHEN** el nombre es "Pechuga de pollo asada" o "Pizza de pollo y bacon", sin plazo aprendido
- **THEN** no se usa la tabla fija

#### Scenario: Solo palabras enteras
- **WHEN** el nombre es "Pollo frescor"
- **THEN** se reconoce como Pollo
