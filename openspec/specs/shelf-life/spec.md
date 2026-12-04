# shelf-life Specification

## Purpose
Define qué sitio y qué plazo de caducidad se proponen para un producto a partir de su nombre.

## Requirements

### Requirement: Reconocer el producto por el nombre
En la tabla fija, el producto SHALL reconocerse con la misma regla que la sugerencia de foto de `product-photos`. Un nombre sin sugerencia de foto ni plazo aprendido MUST NOT proponer ni sitio ni fecha.

#### Scenario: Palabra dentro del nombre
- **WHEN** el nombre es "Pechuga de pollo"
- **THEN** se reconoce como Pollo: sitio habitual Nevera y 2 días en ella

#### Scenario: Nombre desconocido
- **WHEN** el nombre es "Kiwi", "Genérico", está vacío o solo tiene espacios
- **THEN** no se propone nada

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

### Requirement: Sitio habitual y plazos
Los plazos SHALL ser días desde la compra, por sitio. El primer sitio es el habitual:
- Nevera: Yogur 21, Leche 7 (Despensa 90), Queso 21, Huevos 28, Mantequilla 60 (Congelador 180), Pollo 2 (Congelador 180), Carne 3 (Congelador 180), Salmón 2 (Congelador 90), Embutido 14, Manzana 30 (Despensa 14), Tomate 7 (Despensa 5), Lechuga 5, Zanahoria 21, Zumo 5 (Despensa 180).
- Despensa: Plátano 5, Pan 3 (Congelador 90), Arroz 365, Pasta 365, Conserva 730.

#### Scenario: Tabla completa
- **WHEN** se consulta cada foto del catálogo salvo Genérico
- **THEN** tiene un sitio habitual con plazo y los valores de la tabla

#### Scenario: Sitio sin plazo
- **WHEN** se consulta Pan en Nevera, o cualquier producto en Otros
- **THEN** no hay plazo

### Requirement: Prioridad de lo aprendido
El sitio propuesto SHALL ser el del plazo aprendido que gana en `learned-shelf-life` y, si ese nombre tiene varios, el más reciente; si no hay ninguno, el habitual de la tabla fija. Los días de un sitio MUST ser los aprendidos para ese nombre y sitio o, si no los hay, los de la tabla fija.

#### Scenario: Aprendido antes que la tabla
- **WHEN** se ha aprendido "Pollo" con 4 días en Nevera
- **THEN** "Pollo" propone Nevera y 4 días

#### Scenario: Sitio no aprendido
- **WHEN** además el usuario elige Congelador
- **THEN** se proponen los 180 días de la tabla

#### Scenario: Varios sitios aprendidos
- **WHEN** se ha aprendido "Tofu" en Nevera y, después, en Congelador
- **THEN** se propone Congelador
