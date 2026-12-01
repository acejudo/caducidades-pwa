## ADDED Requirements

### Requirement: Logo de la app
El logo de la app SHALL ser una nevera blanca sobre fondo azul degradado. Todos sus iconos (el de la pestaña del navegador, los de 192 y 512 px del manifest, el *maskable* y el `apple-touch-icon` de 180 px) MUST mostrar ese mismo logo, salir de un único dibujo vectorial y ocupar el cuadro entero, sin marco, esquinas transparentes ni fondo de otro color. El dibujo MUST quedar dentro de la zona segura de los iconos *maskable*.

#### Scenario: Mismo logo en todos los iconos
- **WHEN** se abre la app en el navegador y se instala en la pantalla de inicio de Android o iOS
- **THEN** la pestaña, el icono de la app instalada y el de la pantalla de inicio de iOS muestran la nevera sobre fondo azul

#### Scenario: Icono a sangre
- **WHEN** se revisan los PNG de los iconos
- **THEN** cada uno tiene el tamaño indicado en el manifest o en la página principal y sus esquinas son del azul del fondo, opacas

#### Scenario: Recorte circular en Android
- **WHEN** Android recorta el icono *maskable* en círculo (la zona segura: un círculo centrado con el 80 % del lado)
- **THEN** la nevera se ve entera: fuera de ese círculo solo hay fondo azul

#### Scenario: Regenerar los iconos
- **WHEN** se cambia el dibujo vectorial del logo y se regeneran los iconos
- **THEN** los cuatro PNG se rehacen desde ese dibujo, con los mismos nombres y tamaños
