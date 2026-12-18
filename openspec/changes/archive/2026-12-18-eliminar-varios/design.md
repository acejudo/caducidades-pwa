# Diseño

## Context

- `listado.js` repinta toda la lista en `pintar()` (filtro, búsqueda, vuelta a primer plano). Cada fila es un enlace `.tarjeta` dentro de `.tarjeta-deslizable`, que es donde `deslizar.js` escucha por delegación.
- `storage.js` ya da de baja varios artículos de la compra en una transacción (`borrarArticulos`). Para productos solo existe `eliminarProducto(id)`.
- `router.js` usa el hash y guarda `profundidad` en `history.state`. Solo reacciona a `hashchange`, que no salta si cambia la entrada del historial pero no la dirección.
- Motivación en `proposal.md`; requisitos en `specs/`.

## Goals / Non-Goals

**Goals:**
- Reutilizar lo que hay: confirmación, aviso breve, casilla de Compra y patrón de la barra fija del ticket.
- Que el listado normal no cambie, salvo por el botón «Seleccionar».

**Non-Goals:**
- Una ruta propia para el modo selección.
- Un sistema genérico de acciones en bloque.

## Decisions

### 1. Lógica de la selección en un módulo puro
`src/js/seleccion.js`, sin DOM, trabaja con un `Set` de ids y devuelve siempre uno nuevo: `alternar(seleccion, id)`, `alternarGrupo(seleccion, ids)` (marca todos, o los desmarca si ya lo estaban), `grupoCompleto(seleccion, ids)` y `soloVisibles(seleccion, ids)`. Así se prueba en Node. Alternativa descartada: guardar la marca en cada producto, que mezcla estado de pantalla con datos.

### 2. La fila en modo selección es otro elemento
Es un `button` con `role="checkbox"` y `aria-checked`, como en Compra, con las clases `tarjeta fila-producto`, la casilla a la izquierda y **sin** el contenedor `.tarjeta-deslizable`. Sin ese contenedor, `deslizar.js` no actúa y no hay que tocarlo. El cuerpo (foto, nombre, caducidad y cantidad) se extrae a una función que comparten las dos filas. Alternativa descartada: conservar el enlace y cancelar el clic, porque el lector de pantalla seguiría anunciando un enlace y la pulsación larga abriría el menú del navegador.

La casilla reutiliza el estilo de `.articulo__casilla`, llevado a una clase común (`casilla`) que usan Compra y Listado.

### 3. Marcar no repinta la lista
Al marcar se actualizan `aria-checked` y la casilla de las filas afectadas, el texto de los botones de sección y la barra. Así no se pierde el foco ni parpadean las fotos. `pintar()` completo solo se usa al entrar, al salir y al cambiar de filtro o de búsqueda. En él se aplica `soloVisibles` antes de crear las filas, así que la regla se cumple también al volver a primer plano.

### 4. Barra y controles
- «Seleccionar» va en una fila con el buscador, con texto y 48 px de alto. Se oculta en el modo y el buscador ocupa el ancho.
- La barra (`.seleccion__barra`) es fija, con «Cancelar» y «Eliminar (N)» a partes iguales, `--color-peligro` y el error encima (`role="alert"`). El número se anuncia con un texto `.solo-lectores` y `role="status"` («3 seleccionados»).
- El Listado lleva la clase `listado--seleccion`, que oculta «Añadir» y reserva abajo el alto de la barra.
- El botón de sección va junto al `h2`, no dentro, para no alterar el nombre del encabezado.
- Foco: al entrar, a «Cancelar»; al salir, a «Seleccionar», o a «Añadir» si la lista queda vacía.

### 5. Baja en una transacción
`eliminarProductos(ids)` en `storage.js`. Su cuerpo se comparte con `borrarArticulos` en una función interna que recibe el almacén, y `eliminarProducto(id)` pasa a llamarla con un solo id. Alternativa descartada: llamar a `eliminarProducto` en un bucle, que puede dejar la limpieza a medias y avisa a la sincronización una vez por producto.

### 6. Atrás con una entrada propia en el historial
`router.js` exporta `abrirCapa(alCerrar)`, que devuelve `cerrar()`:
- Al abrir, `history.pushState({ profundidad, capa: true }, '')` sobre la misma dirección.
- Atrás dispara `popstate` sin `hashchange`: se llama a `alCerrar` y el router no repinta.
- `cerrar()` (Cancelar o tras eliminar) hace `history.back()`, para no dejar la entrada sobrante, y sale por el mismo camino.
- Si se navega a otra pantalla, la capa se olvida sin llamar a `history.back()`. Al **volver** a una entrada con `capa: true`, o al recargar en ella, el router muestra la pantalla normal y retrocede un paso para descartarla.

`profundidad` no cambia en la capa, porque no es otra pantalla, y `volver()` sigue funcionando igual. El Listado recibe `abrirCapa` como dependencia. Alternativas descartadas: una ruta `#/listado/seleccion`, que permitiría abrir el modo con un enlace y repintaría la pantalla perdiendo la búsqueda; o ignorar Atrás, que sacaría al usuario de la app a mitad de la limpieza.

### 7. Mantener pulsado
`src/js/pulsacion.js` exporta `activarPulsacionLarga(contenedor, { selector, alPulsar })`, por delegación como `deslizar.js`. Es una segunda entrada: el botón «Seleccionar» se mantiene porque se ve y funciona con teclado.
- Espera 500 ms desde `pointerdown`, solo con dedo o lápiz. Moverse más del umbral de `deslizar.js`, levantar el dedo o `pointercancel` (el navegador desplaza la lista) la anulan.
- Android avisa de la pulsación larga con `contextmenu`: con el dedo puesto se cancela, para que no salga el menú del enlace, y se entra en el modo en ese momento. El botón derecho del ratón no cambia. En iOS, que no lo emite, lo evita `-webkit-touch-callout: none`. El enlace lleva `draggable="false"`.
- El clic que pueda llegar al levantar el dedo se descarta hasta el siguiente toque.
- Entrar repinta la lista con el dedo puesto: `deslizador.cerrar()` olvida también el gesto a medias.
- Las cabeceras crecen al entrar; se compensa desplazando la página lo que se haya movido la fila. El foco va a la fila marcada.

### 8. Estrategia de pruebas
- **Node:** `seleccion.js`, `seleccion.js` en `SHELL_FILES`.
- **Navegador:** `eliminarProductos` con IndexedDB real; el modo selección con `abrirCapa`, `confirmar`, `eliminarVarios` y `avisar` sustituidos; foco y medidas a 360 px con los estilos cargados; `abrirCapa` con el historial real dentro de un `iframe` del mismo origen creado por la prueba, para no mover el historial de la página de pruebas.
- **Captura:** recorrido a 360 y 390 px con `captura-app.mjs`.
- **Manual:** botón o gesto Atrás en el móvil instalado.

## Risks / Trade-offs

- [Borrar muchos productos por error] → Confirmación con el número, solo se marca lo visible y nada empieza marcado.
- [Atrás se comporta distinto en la app instalada] → Prueba manual en Android. El navegador puede saltarse entradas creadas sin un gesto del usuario, pero esta nace siempre de un toque.
- [Retroceder solo al volver a una entrada de capa puede encadenar navegaciones] → Se hace una única vez por llegada y se prueba con salida a Ajustes y con recarga.
- [La fila del buscador queda justa a 360 px] → Prueba de medidas; «Buscar producto» tiene que leerse entero.
- [Un producto marcado se elimina en otro dispositivo] → La baja ignora los ya eliminados.
