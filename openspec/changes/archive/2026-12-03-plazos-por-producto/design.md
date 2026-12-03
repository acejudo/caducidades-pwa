# Design

## Context

`sugerirFoto(nombre)` (`fotos.js`, puro) ya reconoce el producto. `fotos.js` importa `productos.js`, así que la lógica nueva no puede ir en `productos.js` sin crear un ciclo. El formulario recuerda quién eligió la foto con `fotoElegida`, también en el borrador: aquí se sigue el mismo patrón.

## Goals / Non-Goals

**Goals:** una función pura que otras pantallas puedan reutilizar.

**Non-Goals:** aprender plazos nuevos, editar la tabla desde la app y leer tiques. Van en otros cambios.

## Decisions

### 1. Datos en `constantes.js`
`PLAZOS_PRODUCTO` va por id de foto: `{ pollo: { sitio: 'Nevera', dias: { Nevera: 2, Congelador: 180 } } }`. `sitio` es explícito para no depender del orden de las claves. `SIN_PLAZO` guarda las excepciones en singular y masculino. Todo congelado.

### 2. Módulo `plazos.js`
- `plazoDeProducto(nombre)` → `{ sitio, dias }` o `null`.
- `proponerFecha(nombre, sitio, desde)` → fecha `YYYY-MM-DD` o `null`, con `sumarPlazo`.

Las excepciones se comparan por palabras enteras: se simplifica el nombre, se quita la "s" final y una "a" final se prueba también como "o". "con leche" se busca como dos palabras seguidas.

Alternativa descartada: cambiar `sugerirFoto`. La foto sí acierta en "Caldo de pollo"; lo que falla es la fecha.

### 3. Quién puso cada valor
`sitioElegido` y `fechaElegida` empiezan en `false` en el alta. El sitio se marca con `click` y `change` de los radios (`click` salta aunque la opción ya esté marcada). La fecha, con sus eventos `input` y `change`, que también lanzan los plazos rápidos.

La app escribe la propuesta **sin lanzar eventos**, así no se marca a sí misma como elegida. Después llama a la función de actualizar que devuelve `activarPlazos` y a `limpiarError`.

### 4. Borrador
Se añaden `sitioElegido` y `fechaElegida`. Elegir foto ya conserva el resto del borrador. Al volver no se recalcula nada hasta el siguiente cambio.

### 5. Quitar la fecha de caducidad
Se reutilizan `.campo__fila` y `.campo__quitar`. En el alta, si la fecha era del usuario, `fechaElegida` pasa a `false` y se vuelve a proponer sin lanzar eventos. Si era la estimada, se vacía como si la vaciara el usuario (con eventos): volver a proponerla haría parecer que el botón no funciona.

Alternativa descartada: vaciarla siempre. Obligaría a salir del formulario para recuperar la propuesta.

### 6. Estrategia de pruebas
- **Node:** tabla, excepciones y cálculo de fechas; `plazos.js` en `SHELL_FILES`.
- **Navegador:** propuestas, marca "Estimada", borrador y ancho a 360 px.
- **Manual:** un alta en el móvil instalado.

## Risks / Trade-offs

- [Una estimación puede no coincidir con el envase] → se marca "Estimada" y se cambia con un toque.
- [La lista de excepciones no cubre todo] → la fecha se ve antes de guardar; la lista se amplía en un solo sitio.
- [Pruebas actuales que esperan una fecha vacía con nombres como "Leche"] → se cambia el nombre de la prueba por uno desconocido, sin relajar lo que comprueba.
