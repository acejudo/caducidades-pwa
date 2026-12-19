# Caducidades – Guía de Diseño (UI Guide)

**Versión:** 1.0  
**Fecha:** 20 de octubre de 2026  
**Estado:** Guía visual oficial del proyecto

Este documento define el estilo visual y la estructura de las pantallas de la aplicación **Caducidades**.  
Las imágenes generadas durante la fase de diseño (mockups) son la referencia visual principal.  
Cualquier implementación debe respetar este documento y las capturas de pantalla asociadas.

---

## 1. Estilo General

- **Estilo**: Moderno, limpio y minimalista
- **Inspiración**: Diseño tipo iOS / Material Design suave
- **Fondo principal**: Blanco (`#FFFFFF`)
- **Bordes**: Redondeados (8–16 px)
- **Sombras**: Suaves y sutiles
- **Espaciado**: Generoso y aireado
- **Idioma de la interfaz**: Español
- **Logo**: nevera blanca (con un pez, una hoja y una manzana en la ventana del congelador) sobre fondo azul degradado (`#6CB6FA` → `#2F73EA`). A sangre, sin marco propio, y con la nevera dentro de la zona segura de los iconos *maskable* para que se vea entera con cualquier forma del lanzador. El origen es `src/img/icons/icon.svg`

### Principios de diseño
- Claridad primero: la información más importante (fecha de caducidad) debe destacar
- Poco ruido visual
- Feedback visual claro (colores de urgencia, estados de botones, etc.)
- Experiencia táctil agradable (botones grandes, zonas de toque amplias)

---

## 2. Paleta de Colores

### Colores principales
| Uso                        | Color          | Código aproximado |
|---------------------------|----------------|-------------------|
| Primario (botones, acentos) | Azul           | `#2563EB` / `#3B82F6` |
| Fondo                     | Blanco         | `#FFFFFF`         |
| Texto principal           | Negro suave    | `#111827`         |
| Texto secundario          | Gris           | `#6B7280`         |
| Bordes / divisores        | Gris claro     | `#E5E7EB`         |
| Fondo de inputs           | Gris muy claro | `#F9FAFB`         |

### Colores de urgencia (muy importantes)
| Estado                     | Color     | Uso                              |
|---------------------------|-----------|----------------------------------|
| Caducado o 0-2 días       | Rojo      | `#EF4444` o similar              |
| 3-7 días                  | Naranja   | `#F97316` o similar              |
| Más de 7 días             | Verde     | `#22C55E` o similar              |

Estos colores se usan en:
- Barra lateral o borde izquierdo de cada producto en el listado
- Badges de “Caduca en X días” / “¡Caducado!”
- Indicadores visuales en el detalle del producto

---

## 3. Tipografía

- **Fuente principal**: Sans-serif moderna del sistema  
  (San Francisco en iOS, Roboto / system-ui en Android)
- **Títulos de pantalla**: Negrita, tamaño grande
- **Nombre de producto**: Semi-bold
- **Fechas y metadatos**: Regular o medium, tamaño más pequeño
- **Botones**: Medium / Semi-bold

Jerarquía clara:
1. Título de pantalla
2. Nombre del producto
3. Fecha de caducidad / días restantes
4. Información secundaria (cantidad, categoría, notas)

---

## 4. Componentes Reutilizables

### 4.1 Botones
- **Primario**: Fondo azul, texto blanco, bordes muy redondeados, altura generosa
- **Secundario / Cancelar**: Fondo blanco o gris claro, borde sutil
- **Peligro (Eliminar)**: Fondo rojo o texto rojo
- **Flotante (“Añadir”)**: Píldora azul con icono + y texto, esquina inferior derecha. Abre un menú con “Producto” y “Desde ticket”

### 4.2 Filas de producto (Listado)
- Filas compactas de dos líneas (al menos 64 px), agrupadas por sección en una tarjeta blanca con borde y sombra suaves y separadores finos
- Foto cuadrada redondeada de 44 px a la izquierda
- Nombre en una línea (con puntos suspensivos si no cabe) y, debajo, tiempo relativo · fecha corta
- La urgencia la marca el color del tiempo relativo (tonos de texto rojo, naranja o verde, siempre con su texto): sin barra lateral ni badge
- Cantidad a la derecha en tamaño pequeño, solo si no es “1 ud”

### 4.3 Inputs y formularios
- Campos con fondo gris muy claro o blanco con borde
- Labels encima del campo
- Placeholder en gris
- Campos obligatorios marcados con asterisco (`*`)
- Campos opcionales indicados con “(opcional)”
- Opciones cortas y fijas (Dónde lo guardas) como control segmentado a la vista, no como desplegable
- Atajos (plazos rápidos) como píldoras bajo el campo; la marcada, en azul suave con borde azul
- Un texto de ayuda breve puede ir a la derecha de la etiqueta, en la misma línea (“En 7 días”, con el color de su urgencia)
- Campos opcionales poco usados, plegados tras una fila “Añadir …” con borde discontinuo

### 4.4 Navegación
- Sin barra de navegación inferior: el inicio son tres pantallas, Hoy, Listado y Compra, que se cambian con las pestañas de arriba
- Pestañas del inicio: control segmentado a todo el ancho (fondo gris claro, la actual en blanco con sombra suave), con “Hoy”, “Caducidades” y “Compra · N”, cada una de al menos 44 px de alto
- Ajustes se abre con un icono en la cabecera de Hoy, del Listado o de Compra y las pantallas secundarias vuelven con la flecha de la cabecera

---

## 5. Descripción de Pantallas

### 5.0 Login
- Centrada vertical y horizontalmente
- Título “Caducidades”
- Texto breve de instrucción
- Botón grande “Entrar con Google”
- Fondo limpio (blanco o gris muy suave)

### 5.0 bis Hoy (página de inicio)
- Cabecera como la del Listado y pestañas del inicio (ver 4.4) con Hoy seleccionada
- Pregunta por los caducados: bloque en rojo suave con el título en rojo oscuro y, dentro, una tarjeta blanca con una fila por producto: casilla de 22 px, foto, nombre y hace cuánto caducó. Debajo, “Los conservo” (secundario) y “Eliminar (N)” (peligro) a partes iguales
- Tras conservar: una línea en gris claro con “Revisar” en azul a la derecha
- Tira de 7 días: título y flechas en una fila, y siete columnas iguales con inicial, número y contador (píldora con el color suave de su urgencia). Hoy, con fondo azul suave y borde azul; el día elegido, oscuro con texto blanco
- Lista por días: cabecera con el tiempo relativo en el color de su urgencia y la fecha en gris; filas como las del Listado, de una línea y con el sitio a la derecha
- Sin caducidades: tarjeta en verde suave

### 5.1 Listado
- Cabecera con título + icono de sincronización + icono de Ajustes
- Pestañas del inicio (ver 4.4), arriba del buscador
- Buscador “Buscar producto”
- Filtros en píldoras con contador (Todos · N / Caducados · N / Esta semana · N): la activa, oscura con texto blanco
- Secciones “Caducados”, “Esta semana” y “Más adelante”, con el título en mayúsculas pequeñas de su color y el contador
- Filas compactas (ver 4.2): unos 8 productos por pantalla a 390×844 sin avisos (las pestañas del inicio ocupan unos 60 px)
- Botón flotante “Añadir” en la esquina inferior derecha, con un degradado del fondo debajo que suaviza el corte de la lista
- “Seleccionar”, texto azul a la derecha del buscador. En el modo selección: casilla de 22 px a la izquierda de cada fila (la misma que en Compra), “Todos”/“Ninguno” en azul a la derecha de cada cabecera de sección y, en lugar de “Añadir”, una barra fija abajo con “Cancelar” (secundario) y “Eliminar (N)” (peligro) a partes iguales

### 5.2 Nuevo Producto / Editar Producto
- Cabecera con flecha de volver + título; en modo edición, icono de papelera (Eliminar) a la derecha
- Formulario vertical limpio:
  - Primera fila: miniatura cuadrada de 72 px a la izquierda (la foto, o una cámara con borde discontinuo si no hay) con una insignia azul de cámara, y el Nombre a la derecha. Al escribir el nombre se pone sola la ilustración que corresponde
  - Fecha de compra (opcional), con la fecha de hoy en el alta y una ✕ al lado para vaciarla, y Tienda (130 px) en la misma fila
  - Fecha de caducidad (*), con su ✕ en la misma fila, con “En N días” a la derecha de la etiqueta (“Estimada · En N días” si la fecha del alta es la propuesta por el nombre); en su lugar, con un producto desconocido, el enlace “Sugerir con Claude” en azul, que pasa a “Preguntando…” mientras espera y debajo los plazos “+3 días”, “+1 semana”, “+2 semanas” y “+1 mes”
  - Dónde lo guardas: control segmentado de cuatro partes iguales (Nevera, Congelador, Despensa, Otros)
  - Cantidad + unidad
  - “Añadir notas (opcional)”, que despliega las Notas
- “Guardar” fijo abajo, a todo el ancho; se sale sin guardar con la flecha de volver
- En un móvil de 390×740 el alta y la edición caben enteras sin hacer scroll

### 5.3 Elegir Foto Predeterminada
- Cabecera “Elegir foto”
- Arriba, “Hacer foto” (primario) y “Galería” (secundario) en una fila, mitad y mitad
- Barra de búsqueda
- Cuadrícula de 4 columnas: la primera casilla es “Sin foto” (icono genérico, borde discontinuo) y la última “Genérico”
- Cada imagen tiene el nombre debajo
- La seleccionada se marca con borde azul y check

### 5.4 Detalle del Producto
- Foto grande en la parte superior. Una foto real se muestra a todo el ancho en 4:3 y, al tocarla, se ve entera a pantalla completa sobre fondo oscuro, con una ✕ para cerrar en la esquina superior derecha
- Nombre del producto
- Fecha de caducidad destacada + badge de días restantes (con color de urgencia)
- Fecha de compra (si existe)
- Tienda (si existe), con el icono de bolsa
- Cantidad y categoría
- Notas
- Botones: “Editar” y “Eliminar”

### 5.6 Leer ticket
- Inicio: texto de ayuda y “Hacer foto” y “Galería” en una fila; sin clave, un enlace a “Clave de Claude”
- “Leyendo el ticket…” mientras Claude responde; los errores, con “Reintentar” y los botones de foto
- Revisión: tienda y fecha de compra en una fila; “N líneas omitidas”; una tarjeta por producto (casilla, miniatura de la foto sugerida y nombre; cantidad, unidad y sitio; fecha de caducidad); barra fija abajo con “Añadir N productos”

### 5.7 Compra (lista de la compra)
- Cabecera como la del Listado (título “Compra”, sincronización y Ajustes) y las pestañas del inicio con Compra seleccionada
- Fila para añadir: campo “Añadir algo…” que ocupa el resto, campo “Cantidad” de unos 90 px y botón cuadrado azul con +, los tres de 46 px de alto
- Secciones “Por comprar · N” y “Comprado · N” con el título en mayúsculas pequeñas grises, como las del Listado; “Vaciar” en azul a la derecha del título de Comprado
- Filas de al menos 56 px en una tarjeta blanca con separadores: casilla redondeada de 22 px a la izquierda, nombre en semi-bold y, debajo, “Añadido por …” en pequeño gris; la cantidad a la derecha
- Comprado: casilla azul con check blanco y nombre gris tachado
- Deslizar muestra el botón rojo “Eliminar”, como en el Listado
- Lista vacía: icono, “La lista está vacía” y “Añade lo que haga falta comprar”

### 5.5 Ajustes
- Sección de sincronización con Google Drive (nube y nombre del servicio en una fila + estado + botón “Sincronizar ahora”)
- Email de la cuenta conectada
- Toggle de notificaciones (opcional)
- Filas “Plazos aprendidos (N)” y “Clave de Claude” juntas en una tarjeta. La primera abre una pantalla con “Añadir plazo” y una lista (nombre y “Nevera · 7 días · Tú”); cada plazo se edita o borra en un diálogo. La segunda abre una pantalla con el estado, un campo de contraseña, “Guardar clave” y, si hay una, “Probar clave” y “Borrar clave”
- Botón “Cerrar sesión”
- Flecha de volver al Listado en la cabecera
- En un móvil de 390×740 cabe entero sin hacer scroll, con “Cerrar sesión” justo encima de la zona segura inferior

---

## 6. Referencias Visuales

Las siguientes imágenes generadas durante el diseño son la **referencia oficial** de cómo deben verse las pantallas:

1. **Collage de las 4 pantallas principales** (Listado, Nuevo producto, Detalle, Ajustes)
2. **Pantalla “Elegir foto”** (cuadrícula de fotos predeterminadas)
3. **Pantalla “Nuevo producto”** actualizada (con fecha de compra opcional)

Se recomienda guardar estas imágenes en una carpeta `design/` dentro del proyecto:

```
design/
├── 01-listado-y-pantallas.png
├── 02-elegir-foto.png
├── 03-nuevo-producto.png
└── README.md (opcional)
```

---

## 7. Indicaciones para la implementación (IA / desarrollo)

- Respeta los colores de urgencia exactamente como se definen
- Mantén el estilo limpio y con mucho espacio en blanco
- Los botones primarios deben ser azules y muy visibles
- La información de caducidad debe ser lo primero que se lea en cada producto
- En móvil, los elementos táctiles deben tener un tamaño mínimo cómodo (aprox. 44–48 px)
- La pantalla de Login es la primera que se muestra si no hay sesión válida

---

**Fin del documento de diseño**
