# app-navigation

## ADDED Requirements

### Requirement: Ruta de Compra
La app SHALL ofrecer, con sesión, la pantalla Compra en `#/compra`, con el título «Compra» y sin flecha de volver.

#### Scenario: Acceso directo a Compra
- **WHEN** el usuario abre la app con la URL `#/compra` y tiene sesión
- **THEN** se muestra la pantalla Compra con el título «Compra»

#### Scenario: Compra sin sesión
- **WHEN** se abre `#/compra` sin sesión
- **THEN** se muestra Login

### Requirement: Pestañas del inicio
Listado y Compra SHALL mostrar arriba dos pestañas, «Caducidades» y «Compra · N», donde N es el número de productos por comprar. La pestaña de la pantalla actual MUST verse seleccionada y anunciarse así. Tocar la otra MUST abrir su pantalla.

#### Scenario: Ir a Compra
- **WHEN** el usuario está en el Listado y toca «Compra · 6»
- **THEN** se muestra Compra con su pestaña seleccionada

#### Scenario: Volver a Caducidades
- **WHEN** el usuario está en Compra y toca «Caducidades»
- **THEN** se muestra el Listado

#### Scenario: Contador
- **WHEN** hay 4 productos por comprar y 2 comprados
- **THEN** la pestaña dice «Compra · 4» en las dos pantallas

#### Scenario: Contador al marcar
- **WHEN** el usuario está en Compra y marca un producto como comprado
- **THEN** el contador de la pestaña baja en uno

## MODIFIED Requirements

### Requirement: Acceso a Ajustes
La cabecera de Listado y la de Compra SHALL mostrar, a la derecha y detrás del estado de sincronización, un botón con el icono de ajustes y el nombre accesible "Ajustes", con el tamaño táctil mínimo, que abre Ajustes. Ninguna pantalla MUST mostrar una barra de navegación inferior.

#### Scenario: Abrir Ajustes desde el Listado
- **WHEN** el usuario pulsa el icono "Ajustes" en la cabecera de Listado
- **THEN** se muestra la pantalla Ajustes

#### Scenario: Abrir Ajustes desde Compra
- **WHEN** el usuario pulsa el icono "Ajustes" en la cabecera de Compra y después la flecha de volver
- **THEN** se muestra Ajustes y después vuelve a Compra

#### Scenario: Sin barra inferior
- **WHEN** se muestra cualquier pantalla de la app
- **THEN** no hay barra de navegación inferior
