# Diseño

## Context

Motivación en `proposal.md`. Lo que condiciona el diseño:

- El inicio son dos pantallas con ruta propia (`#/listado` y `#/compra`) y pestañas que son enlaces (`pestanas-inicio.js`). `RUTA_POR_DEFECTO`, el guardián de `app.js`, el login de `ui.js` y `start_url` apuntan a `/listado`.
- `avisos.js` reúne la preferencia de Ajustes (`caducidades.avisos`) y el aviso rojo, que usa `resumirUrgentes` de `productos.js`.
- `eliminarProductos` (`storage.js`) ya da de baja varios productos en una sola transacción con un solo aviso de cambio.
- El menú de «Añadir» es una función interna de `listado.js`.
- Al terminar una sincronización, Compra relee los datos suscribiéndose al sincronizador.

## Goals / Non-Goals

**Goals:**
- Reutilizar lo que ya hay (baja de varios, urgencias, casilla, confirmación, menú de «Añadir») sin duplicarlo.
- Que la lógica de días y semanas sea pura y se pruebe en Node.

**Non-Goals:**
- Cambiar a dónde se vuelve al guardar o eliminar un producto: sigue siendo el Listado.
- Cambiar la flecha de Ajustes o de Nuevo producto: vuelven por el historial, y su pantalla padre (solo al entrar por URL) sigue siendo el Listado.
- Cambiar los datos de los productos o los archivos de Drive.

## Decisions

### 1. Días y semanas en `calendario.js` (puro)

Trabaja con días restantes (`diasRestantes`), no con objetos `Date` sueltos, para que no influya el cambio de hora:

- `semanaDesde(productos, hoy, semana)` → los 7 días, cada uno con `{ dias, fecha, cuenta, nivel }`.
- `gruposPorDia(productos, hoy, desde, hasta)` → `[{ dias, fecha, productos }]`, sin días vacíos y en el orden de `compararPorCaducidad`.
- `siguienteProducto(productos, hoy, despuesDe)` → el primero que caduca después, o `null`. Sirve para «Lo siguiente» y para desactivar «Semana siguiente».
- Los textos de fecha (título de la semana, «el lunes 28 dic», nombre accesible), con el año si no es el actual, como `formatearFechaCorta`.

*Alternativa:* ampliar `productos.js`. Se descarta porque ya es grande y esto solo lo usa Hoy.

### 2. La pantalla `hoy.js`

Sigue el patrón `crearPantallaHoy({ dependencias }) → { elemento, cargado, accionCabecera }`. Compone las pestañas, `crearAvisoSincronizacion`, la pregunta, la tira, la lista y «Añadir».

- La semana y el día elegidos viven en variables del módulo, como `filtroActivo` en el Listado, con `reiniciarHoy()` para las pruebas. Junto a ellos se guarda la fecha en que se eligieron: si al pintar es otro día, se descartan.
- Los días son botones con `aria-pressed`. Al elegir uno se actualizan la tira y la lista sin recrear los botones, para no perder el foco.
- Se recalcula con `visibilitychange`, como el Listado, y se relee al terminar una sincronización, como Compra. Si se está confirmando o eliminando, el repintado espera a que termine.
- `abrirMenuAnadir` sale de `listado.js` a `menu-anadir.js`, junto con el botón flotante. El Listado y Hoy usan el mismo.

### 3. La pregunta en `pregunta-caducados.js`

Un componente que recibe los caducados y devuelve `{ elemento, actualizar }`; `hoy.js` le pasa los productos y la fecha.

- Guarda los **desmarcados**, no los marcados. Así, lo que aparece después (al pulsar «Ver los N demás» o al sincronizar) sale marcado, sin perder lo que el usuario había quitado.
- Los ids que se van a eliminar se fijan al pulsar «Eliminar (N)». Si llega algo durante la confirmación, no entra en esa baja.
- Tras eliminar, los visibles sin marcar pasan a conservados. Los que no se veían no: se sigue preguntando por ellos, cuatro cada vez.
- El error va dentro del bloque, junto a los botones. Los textos del aviso breve y de la confirmación son los del modo selección.
- Al desaparecer la pregunta, el foco pasa a «Revisar» o, si no hay nada conservado, al título de la semana.

*Alternativa:* abrir el Listado con el modo selección y los caducados marcados. Se descarta: añade un cambio de pantalla y no resuelve «Los conservo».

### 4. Lo conservado, en `localStorage`

`caducidades.conservados` guarda `{ fecha, ids }`, con la fecha local del día de la respuesta. Al leer, si la fecha no es la de hoy cuenta como vacío: así se vuelve a preguntar cada día sin programar nada. Lo que no tenga esa forma, o un id que no sea válido (`esIdProducto`), se ignora. Como `preferenciaAvisos`, recibe el almacenamiento inyectado y, si falla, usa la memoria.

Se guardan ids y no solo la fecha para poder preguntar por un caducado nuevo el mismo día.

*Alternativa:* un campo en el producto. Se descarta: marcaría cambios por sincronizar cada día y la respuesta de una persona callaría la pregunta a la otra.

### 5. Preferencia y retirada del aviso rojo

`avisos.js` conserva `preferenciaAvisos` con la misma clave y el mismo formato, así que quien lo tenía desactivado lo mantiene. Cambian el texto del interruptor y su ayuda. Se borran `crearAvisoCaducidad`, el cierre en esta apertura, `resumirUrgentes`, sus estilos y sus pruebas.

### 6. Hoy como inicio

- `RUTA_POR_DEFECTO`, el guardián, el login y `start_url` pasan a `/hoy`. El `id` del manifest no cambia, así que la app instalada sigue siendo la misma.
- Una app ya instalada puede conservar `#/listado` como dirección de inicio: en iOS no cambia, y en Android tarda en actualizarse. Para ella, antes de `iniciar`, una función pura `rutaDeApertura({ hash, estado, instalada })` devuelve `/hoy` solo si la ventana es la app instalada (`display-mode: standalone`), la dirección es la de Listado y la entrada del historial no tiene estado de la app. Una recarga sí lo tiene, y una navegación no pasa por ahí. Se sustituye la entrada, para que Atrás no lleve al Listado.

*Alternativa:* convertir `#/listado` en Hoy y dar otra dirección al Listado. Se descarta: cambiaría enlaces y pruebas de toda la app para un caso que solo ocurre al abrir.

### 7. Aspecto

Como el boceto aprobado, con los tokens actuales: bloque en `--color-urgencia-rojo-suave`, la clase `casilla`, contadores con los tokens `-suave` y `-texto`, y el día elegido en oscuro, como la píldora activa de los filtros. A 360 px, la tira reparte siete columnas iguales y las pestañas, tres.

### 8. Estrategia de pruebas

- **Node** (`npm test`): `calendario.js` (incluidos el cambio de año y el de hora), `rutaDeApertura`, rutas y guardián (`tests/navegacion.test.js`), `start_url`, `SHELL_FILES` y la ausencia de notificaciones.
- **Navegador** (`npm run test:navegador`): `hoy.js`, `pregunta-caducados.js`, lo conservado, las pestañas, Ajustes, el Listado sin aviso, el foco y las medidas a 360 px.
- **Capturas** (`captura-app.mjs`): los tres estados del boceto y una lista con más de 4 caducados.
- **Manual:** apertura de la app ya instalada, sincronización real y pregunta al día siguiente.

## Risks / Trade-offs

- [Los caducados salen marcados y se podría eliminar uno sin querer] → Hay confirmación con el número, y solo cuentan los visibles.
- [Con muchos caducados la tira queda abajo] → Se muestran 4. «Los conservo» pliega el bloque hasta el día siguiente.
- [Con la pregunta desactivada, los caducados no salen en Hoy] → Siguen en Caducidades, con su sección y su filtro. Es lo que pide quien la desactiva.
- [Cada móvil pregunta por su cuenta] → Si uno elimina, al sincronizar desaparecen en el otro. Conservar es una respuesta personal.
- [Eliminar un producto desde su Detalle, abierto en Hoy, lleva al Listado] → Se mantiene lo actual. Atrás vuelve a Hoy.

## Migration Plan

Se despliega como siempre, sin migrar datos. Las dos versiones pueden convivir, porque los archivos de Drive no cambian. Volver a la versión anterior solo deja en `localStorage` una clave que no se usa.
