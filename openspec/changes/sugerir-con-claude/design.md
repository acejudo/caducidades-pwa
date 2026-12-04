# Design

## Context

El alta ya propone sitio y fecha con `plazoDeProducto(nombre, aprendidos)`, y marca "Estimada" mientras el usuario no toca la fecha. `claude.js` hace peticiones JSON y `clave-claude.js` guarda la clave.

## Goals / Non-Goals

**Goals:** reutilizar el mecanismo de propuestas, sin un camino aparte.

**Non-Goals:** sugerir en la edición o en Leer ticket, y llamar sin pulsar.

## Decisions

### 1. Petición
`sugerencia.js`, puro: `INSTRUCCIONES`, `ESQUEMA` (`{ esAlimento, sitio (enum|null), dias: { Nevera, Congelador, Despensa, Otros } (integer|null) }`), `MAX_TOKENS` = 300 y `validarSugerencia(objeto)` → `{ sitio, dias }` o `null`. El nombre va en un bloque de texto propio.

### 2. Aplicar
`aPlazos(nombre, sugerencia, ahora)` convierte la sugerencia en plazos con origen "claude", uno por sitio con días. El formulario los añade a su lista en memoria de `aprendidos` y vuelve a proponer: el sitio, los días por sitio y "Estimada" salen solos. No se guardan hasta guardar el producto.

Alternativa descartada: guardarlos al recibir la respuesta. Se aprendería un producto que el usuario quizá no llega a guardar.

### 3. Aprender
Al guardar, si la fecha no la tocó el usuario y la propuesta viene de esos plazos en memoria, se guarda con `guardarPlazo` el del sitio elegido, con origen "claude". Si la tocó, se aprende como hasta ahora, con origen "tu".

### 4. Botón
Va en `.campo__cabecera`, a la derecha, donde está "Estimada · …", que solo se ve con fecha. Tiene alto táctil mínimo con margen negativo, para no crecer la línea. La conexión se vigila con los eventos `online` y `offline` mientras la pantalla está montada.

### 5. Borrador
Los plazos en memoria de la sugerencia se guardan en el borrador (`sugeridos`).

### 6. Estrategia de pruebas
- **Node:** esquema, validación, `aPlazos` y `SHELL_FILES`.
- **Navegador:** formulario con un cliente falso: cuándo se ve, petición, doble pulsación, aplicar, errores, borrador, aprender y alto a 390×740 y 360 px.
- **Manual:** sugerencia real en el móvil.

## Risks / Trade-offs

- [Claude se equivoca de plazo] → se ve como "Estimada" y se corrige; la corrección se aprende.
- [Nombres poco claros] → "Claude no sabe cuánto dura este producto."; se pone la fecha a mano.
