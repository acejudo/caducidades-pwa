# Propuesta: plazos-por-producto

## Why

En cada alta hay que pensar y poner la fecha de caducidad y el sitio, aunque el producto sea de los de siempre. La app ya reconoce muchos productos por su nombre para sugerir la foto: puede sugerir también dónde se guardan y cuánto duran.

## What Changes

- Una tabla fija dice, para cada foto predeterminada salvo Genérico, su sitio habitual y cuántos días dura en cada sitio.
- En Nuevo producto, al escribir el nombre, la app propone el sitio y la fecha de caducidad.
- La app nunca cambia un sitio o una fecha puestos por el usuario.
- Una fecha propuesta se ve como "Estimada · En 2 días". Esa marca no se guarda.
- Algunos nombres no proponen nada, porque el alimento dura algo muy distinto ("Arroz con leche", "Caldo de pollo", "Tomate frito").
- Un botón ✕ junto a la fecha de caducidad, en el alta y en la edición, quita la fecha. En el alta, quitar una fecha puesta por el usuario vuelve a mostrar la propuesta, si la hay.
- La edición no propone nada.

## Capabilities

### New Capabilities

- `shelf-life`: sitio habitual y plazo de un producto según su nombre.

### Modified Capabilities

- `product-form`: sitio y fecha propuestos en el alta, y botón para quitar la fecha de caducidad.

## Impact

- Código: `constantes.js` (tabla y excepciones), módulo nuevo y puro `plazos.js`, `formulario.js`, `borradores.js` (comentario) y `SHELL_FILES` de `sw.js`.
- Sin cambios en el modelo, el almacenamiento, la sincronización ni la CSP.
- Documentación: `docs/SPEC.md` y `docs/DESIGN.md`.
