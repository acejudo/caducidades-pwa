# app-navigation

## ADDED Requirements

### Requirement: Atrás en el modo selección
Con el modo selección del Listado activo, Atrás SHALL salir del modo sin cambiar de pantalla ni eliminar nada. Salir del modo de cualquier forma MUST NOT dejar pasos de más en el historial: el siguiente Atrás hace lo mismo que si el modo no se hubiera abierto.

#### Scenario: Atrás sale del modo selección
- **WHEN** el usuario tiene 3 productos marcados y pulsa Atrás
- **THEN** sigue en el Listado, fuera del modo selección y con todos los productos

#### Scenario: Atrás después de cancelar
- **WHEN** el usuario entra en el modo selección, pulsa "Cancelar" y después Atrás
- **THEN** la app hace lo mismo que si no hubiera entrado en el modo

#### Scenario: Salir a otra pantalla con el modo activo
- **WHEN** el usuario abre Ajustes con el modo selección activo, vuelve al Listado y pulsa Atrás otra vez
- **THEN** al volver ve el Listado normal, sin nada marcado, y ese Atrás no se queda sin efecto por el modo anterior

#### Scenario: Recargar con el modo activo
- **WHEN** la app se recarga con el modo selección activo
- **THEN** se abre el Listado normal, sin nada marcado y sin un paso de más en el historial
