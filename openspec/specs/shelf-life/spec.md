# shelf-life Specification

## Purpose
Define qué sitio y qué plazo de caducidad se proponen para un producto a partir de su nombre.

## Requirements

### Requirement: Reconocer el producto por el nombre
El producto SHALL reconocerse con la misma regla que la sugerencia de foto de `product-photos`. Un nombre sin sugerencia de foto MUST NOT proponer ni sitio ni fecha.

#### Scenario: Palabra dentro del nombre
- **WHEN** el nombre es "Pechuga de pollo"
- **THEN** se reconoce como Pollo: sitio habitual Nevera y 2 días en ella

#### Scenario: Nombre desconocido
- **WHEN** el nombre es "Kiwi", "Genérico", está vacío o solo tiene espacios
- **THEN** no se propone nada

### Requirement: Nombres que no proponen nada
Un nombre SHALL NOT proponer nada si contiene "con leche" o alguna de estas palabras: ahumado, caldo, concentrado, condensado, crema, croqueta, diente, fresco, frito, helado, molde, polvo, rallado, salsa, seco, sopa, tostado, triturado. MUST valer también en femenino y plural, sin distinguir mayúsculas ni acentos, y solo con palabras enteras. La foto se sugiere igual.

#### Scenario: Platos y derivados
- **WHEN** el nombre es "Arroz con leche", "Caldo de pollo", "TOMATES FRITOS", "Leche condensada" o "Salmón ahumado"
- **THEN** no se propone nada, y la sugerencia de foto no cambia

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
