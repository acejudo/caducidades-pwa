# app-navigation

## ADDED Requirements

### Requirement: Ruta de Plazos aprendidos
La app SHALL ofrecer, con sesión, la pantalla "Plazos aprendidos" en `#/ajustes/plazos`, con flecha de volver a Ajustes.

#### Scenario: Abrir y volver
- **WHEN** el usuario toca "Plazos aprendidos" en Ajustes y después la flecha
- **THEN** ve la pantalla y vuelve a Ajustes

#### Scenario: Plazos sin sesión
- **WHEN** se abre `#/ajustes/plazos` sin sesión
- **THEN** se muestra Login
