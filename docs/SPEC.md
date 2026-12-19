# Caducidades – Especificación del Proyecto

## 1. Objetivo

Aplicación web progresiva (PWA) sencilla para controlar las fechas de caducidad de los alimentos.  
Uso **privado** para un grupo reducido de personas autorizadas (por ejemplo, el desarrollador y su pareja). El número de usuarios no está limitado: lo define la lista blanca de emails.  
No se publicará en ninguna tienda de aplicaciones.

---

## 2. Plataforma y Requisitos Técnicos

- **Tipo**: Progressive Web App (PWA)
- **Compatibilidad**: Android (Chrome) e iOS (Safari)
- **Instalable**: Sí (se puede añadir a la pantalla de inicio)
- **Funcionamiento offline**: Sí (con los datos almacenados localmente)
- **Sincronización**: Google Drive
- **Autenticación**: Google Sign-In **restringido** (solo emails autorizados)
- **Idioma de la interfaz**: Español
- **Despliegue previsto**: GitHub Pages (u otra plataforma estática con HTTPS)

---

## 3. Funcionalidades Principales

| Funcionalidad                    | Descripción                                                                 |
|----------------------------------|-----------------------------------------------------------------------------|
| Alta de producto                 | Crear un nuevo producto con todos sus datos                                 |
| Modificación de producto         | Editar cualquier campo de un producto existente                             |
| Baja de producto                 | Eliminar un producto                                                        |
| Hoy                              | Página de inicio: qué caduca en los próximos días y pregunta por lo ya caducado |
| Listado                          | Mostrar todos los productos ordenados por fecha de caducidad (más próximos primero) |
| Indicadores de urgencia          | Colores visuales según proximidad a la caducidad                            |
| Fotos predeterminadas            | Galería de imágenes genéricas de productos habituales                       |
| Foto real (opcional)             | Posibilidad de hacer una foto o elegir de la galería del dispositivo        |
| Fecha de compra                  | Campo opcional                                                              |
| Sincronización                   | Sincronizar datos con Google Drive                                          |
| Modo offline                     | La app funciona sin conexión usando datos locales                           |
| Lista de la compra               | Lista compartida donde cada uno apunta lo que hay que comprar y lo tacha al comprarlo |
| **Autenticación restringida**    | Login obligatorio con Google. Solo emails autorizados pueden entrar         |

---

## 4. Modelo de Datos

### 4.1 Estructura de un Producto

```json
{
  "id": "string (UUID generado por la app; no cambia nunca)",
  "nombre": "string (obligatorio, 1-100 caracteres)",
  "fechaCompra": "string | null (YYYY-MM-DD, opcional)",
  "fechaCaducidad": "string (YYYY-MM-DD, obligatorio)",
  "cantidad": "number (> 0, admite decimales)",
  "unidad": "string (ud, pack, kg, etc.)",
  "categoria": "string (Nevera | Congelador | Despensa | Otros)",
  "foto": {
    "tipo": "predeterminada | real | ninguna",
    "valor": "string | null (id de foto predeterminada o nombre de archivo en Drive; null si no hay foto)"
  },
  "notas": "string | null (opcional)",
  "tienda": "string | null (opcional, hasta 40 caracteres)",
  "eliminado": "boolean (marca de borrado; los eliminados no se muestran)",
  "actualizado": "string (ISO 8601 en UTC; se renueva en cada alta, edición y baja)"
}
```

**Valores por defecto** al crear un producto (si no se indican): `fechaCompra: null`, `cantidad: 1`, `unidad: "ud"`, `categoria: "Nevera"`, `foto: { "tipo": "ninguna", "valor": null }`, `notas: null`, `tienda: null`. Los textos se guardan sin espacios al principio ni al final, y un texto opcional vacío se guarda como `null`.

**Bajas:** eliminar un producto no borra su registro, sino que lo marca con `eliminado: true` y un `actualizado` nuevo. Así la sincronización (§7) propaga la baja a los demás dispositivos en lugar de volver a subir el producto borrado.

### 4.2 Archivo de sincronización en Google Drive

- Nombre del archivo: `caducidades.json`
- Ubicación: Carpeta compartida llamada `Caducidades` (o similar)
- Estructura del archivo:

```json
{
  "version": 1,
  "ultimaActualizacion": "2026-10-19T18:30:00Z",
  "productos": [
    { ...producto1 },
    { ...producto2 }
  ]
}
```

### 4.3 Fotos reales (opcionales)

- Se hacen con la cámara o se eligen de la galería del dispositivo. Antes de guardarlas se reducen a 1024 px en el lado mayor y se comprimen en WebP (o JPEG si el navegador no genera WebP).
- En el dispositivo se guardan como imagen en IndexedDB, para verlas sin conexión.
- En Drive se almacenan en la subcarpeta `fotos/` de la carpeta de la lista (`Caducidades/fotos/`).
- Nombre del archivo: un UUID nuevo por foto, `<uuid>.webp` (o `.jpg`). Es el `foto.valor` del producto. Cambiar la foto crea un archivo nuevo, y así los otros dispositivos saben que tienen que descargarlo.
- Solo se suben cuando el usuario elige hacer una foto real. Las fotos que ya no usa ningún producto se borran pasado un día, del dispositivo y de Drive (a la papelera).

### 4.4 Fotos predeterminadas

- Van incluidas dentro de la propia aplicación (no se suben a Drive)
- Se identifican por un `id` simple (`yogur`, `leche`, `pollo`, `queso`, `huevos`, `salmon`, `manzana`, `platano`, `tomate`, `pan`, `arroz`, `generico`, etc.)

### 4.5 Plazos aprendidos

- Al guardar un alta con una fecha de caducidad puesta por el usuario, la app aprende los días que dura ese nombre en ese sitio, y los propone en las siguientes altas antes que la tabla fija. Como máximo, 500 plazos.
- Se guardan en el dispositivo y se comparten por Drive en `plazos.json`, en la carpeta de la lista.

### 4.6 Lista de la compra

- Cada artículo tiene nombre (1 a 100 caracteres), cantidad opcional en texto libre (hasta 20 caracteres), el email de quien lo añadió, la fecha en que se añadió y la fecha en que se compró (vacía si falta por comprar), además de `eliminado` y `actualizado` como los productos. Como máximo, 500 artículos contando las bajas.
- Se guarda en el dispositivo y se comparte por Drive en `compra.json`, en la carpeta de la lista.

---

## 5. Pantallas de la Aplicación

### 5.0 Pantalla de Login (nueva)

- Se muestra obligatoriamente al abrir la app si no hay sesión válida
- Botón “Entrar con Google”
- Si el email no está en la lista de emails autorizados → se muestra mensaje “Acceso denegado” y se cierra la sesión
- Solo después de un login exitoso con email autorizado se muestra el resto de la aplicación

### 5.0 bis Hoy (página de inicio)

- Ruta `#/hoy`. Es la que se abre al entrar, también en la app ya instalada. Cabecera con título “Caducidades”, icono de sincronización e icono de **Ajustes**, sin flecha
- Arriba, las pestañas del inicio: **Hoy**, **Caducidades** (el Listado) y **Compra · N** (lo que falta por comprar)
- **Pregunta por los caducados** (si hay productos con fecha anterior a hoy por los que no se ha respondido hoy):
  - Salen marcados, los más antiguos primero; se desmarcan los que se quieren conservar
  - “Eliminar (N)” elimina los marcados con una sola confirmación, y lo que se deja sin marcar queda conservado
  - “Los conservo” no elimina nada. En su lugar queda una línea con “Mañana vuelvo a preguntar” y “Revisar”. Lo conservado se guarda solo en ese dispositivo
  - Con más de 4, se ven 4 y “Ver los N demás”; nunca se elimina lo que no se ve
- **Tira de 7 días** desde hoy, con cuántos productos caducan cada día y el color de su urgencia. Tocar un día muestra solo ese día (otro toque lo quita) y las flechas pasan de semana
- Productos agrupados por día, con foto, nombre y sitio. Tocar uno abre su Detalle
- Si no caduca nada: “Nada caduca esta semana” y cuál es lo siguiente
- Mismo botón flotante “Añadir” que el Listado

### 5.1 Listado

- Cabecera con título “Caducidades”, icono de estado de sincronización e icono de **Ajustes**
- Arriba, las pestañas del inicio, con **Caducidades** seleccionada
- Buscador “Buscar producto”: filtra por nombre mientras se escribe, sin distinguir mayúsculas ni acentos, junto con el filtro activo. No se conserva al salir del Listado
- Filtros con contador: Todos · N | Caducados · N | Esta semana · N (hoy y los próximos 7 días). Los contadores no dependen de la búsqueda
- Lista agrupada en secciones con su cabecera y su número de productos: **Caducados**, **Esta semana** y **Más adelante** (solo las que tienen productos), ordenada por `fechaCaducidad` ascendente dentro de cada una
- Cada producto es una fila compacta de dos líneas:
  - Foto (predeterminada o real)
  - Nombre
  - Tiempo relativo con el color de su urgencia (“Hace 4 días”, “Ayer”, “Hoy”, “Mañana”, “En 7 días”) y fecha corta (“21 nov”, o “30 ene 2027” si es de otro año)
  - Cantidad a la derecha, solo si no es “1 ud”
- Botón flotante “Añadir” (icono + y texto), que abre un menú: “Producto” (Nuevo producto) o “Desde ticket” (Leer ticket); la lista deja hueco al final para que no tape la última fila
- Al pulsar un producto → va a Detalle
- Deslizar (swipe) → opción de eliminar
- **Modo selección**, con el botón “Seleccionar” junto al buscador o manteniendo pulsado un producto (que queda marcado), para eliminar varios productos a la vez:
  - Cada fila es una casilla; tocarla la marca o la desmarca. Sin deslizar, sin Detalle y sin “Añadir”
  - Cada sección tiene “Todos” (o “Ninguno”, si ya están todos marcados)
  - Se puede buscar y filtrar; lo que deja de verse se desmarca
  - Barra inferior con “Cancelar” y “Eliminar (N)”, con una sola confirmación. Se eliminan todos o, si falla, ninguno
  - Atrás sale del modo sin eliminar nada
- Sin barra de navegación inferior

**Colores de urgencia:**
- Rojo: caducado o caduca en 0-2 días
- Naranja: caduca en 3-7 días
- Verde: más de 7 días

### 5.2 Nuevo Producto / Editar Producto

Campos (en este orden):

1. En una misma fila, la miniatura de la foto (toca para elegir predeterminada o hacer foto real) y el Nombre (obligatorio). Al escribir el nombre, si no se ha elegido foto a mano, se pone la ilustración que corresponde ("Pechuga de pollo" → Pollo); nunca sustituye una foto elegida ni una foto real
2. Fecha de compra (opcional; en el alta viene con la fecha de hoy y una ✕ al lado la vacía) y, en la misma fila, Tienda (en el alta, la última guardada en ese dispositivo)
3. Fecha de caducidad (obligatorio), con un botón ✕ para quitarla, los plazos rápidos "+3 días", "+1 semana", "+2 semanas" y "+1 mes" y, junto a la etiqueta, cuánto falta ("En 7 días"). En el alta, la app propone el sitio y la fecha según el nombre ("Estimada · En 2 días") mientras el usuario no los toque. Si no conoce el producto, hay clave de Claude y conexión, junto a la etiqueta aparece "Sugerir con Claude": envía solo el nombre y propone el sitio y la fecha que sugiere Claude, que se aprenden al guardar
4. Dónde lo guardas: Nevera / Congelador / Despensa / Otros, las cuatro a la vista (es la categoría del producto)
5. Cantidad + unidad
6. Notas (opcional), plegadas tras "Añadir notas"; se ven desplegadas si ya hay notas

Botones:
- Guardar, a todo el ancho y fijo abajo
- Para salir sin guardar, la flecha de volver de la cabecera: si hay cambios, pregunta "¿Descartar los cambios?"
- Eliminar (solo en modo edición): icono de papelera en la cabecera, a la derecha del título

En un móvil de 390×740 el alta y la edición caben enteras sin hacer scroll.

### 5.3 Elegir Foto Predeterminada

- Cabecera: “Elegir foto”
- Arriba, en una fila: “Hacer foto” y “Galería”
- Barra de búsqueda
- Cuadrícula de 4 columnas con nombre debajo, que empieza por la casilla “Sin foto” (siempre visible, aunque la búsqueda no encuentre nada)
- La foto seleccionada se marca visualmente; “Sin foto” solo si se eligió

### 5.4 Detalle del Producto

- Foto grande
- Nombre
- Fecha de caducidad + días restantes
- Fecha de compra (si existe)
- Tienda (si existe)
- Cantidad y categoría
- Notas
- Botones: Editar | Eliminar

### 5.6 Leer ticket

- Una sola foto del ticket (cámara o galería). Se reduce, se envía a Claude y no se guarda.
- Claude devuelve la tienda, la fecha y cada línea con un nombre legible, la cantidad, la unidad, si es alimento, el sitio y los días. Lo que no es alimento no aparece ("N líneas omitidas"), los productos a peso cuentan como 1 ud y las líneas repetidas se juntan.
- Sitio y fecha de cada producto: primero lo aprendido y la tabla fija, aplicados al nombre legible; si no hay nada, lo que sugiere Claude.
- Revisión: tienda y fecha de compra arriba y una fila por producto, marcada y editable, con la foto que sugiere su nombre (con la que se guarda). "Añadir N productos" los guarda a la vez y aprende los plazos.

### 5.7 Compra (lista de la compra)

- Ruta `#/compra`. Cabecera con título “Compra”, icono de sincronización e icono de Ajustes, y las mismas pestañas del inicio con **Compra** seleccionada.
- Arriba, “Añadir algo…”, una cantidad opcional y el botón +. Si el nombre ya está en “Por comprar” (sin distinguir mayúsculas, tildes ni espacios repetidos) no se añade y se avisa “Ya está en la lista”; si solo está en “Comprado”, vuelve a “Por comprar”.
- Dos secciones: **Por comprar · N** (lo último añadido arriba, con “Añadido por ti” o la parte del email de la otra persona antes de la @) y **Comprado · N** (tachado, lo último comprado arriba).
- Tocar un artículo lo pasa a “Comprado” y tocarlo otra vez lo devuelve. Deslizar muestra “Eliminar”, que lo borra sin preguntar. “Vaciar” borra lo comprado tras confirmar.
- Funciona sin conexión. Con la pantalla abierta, lo que llega al sincronizar se ve sin salir de ella.

### 5.5 Ajustes

- Estado de sincronización con Google Drive
- Cuenta de Google conectada (email)
- Botón “Sincronizar ahora”
- Opción "Preguntar por los caducados" (activada por defecto, guardada en cada dispositivo): decide si Hoy pregunta cada día por los productos caducados. Todo ocurre **dentro de la app**: sin notificaciones del sistema ni permisos, porque una PWA sin servidor de *push* no puede avisar con la app cerrada.
- Fila **Plazos aprendidos (N)**: abre la pantalla para verlos, añadirlos, editarlos y borrarlos
- Fila **Clave de Claude** ("Guardada" o "Sin clave"): abre la pantalla para guardar, probar y borrar la clave de la API de Claude. La clave se guarda solo en ese dispositivo, solo se envía a Claude y se borra al cerrar sesión
- Botón **Cerrar sesión**

Se abre con el icono de la cabecera de Hoy, del Listado o de Compra, y la flecha vuelve a la pantalla anterior. En un móvil de 390×740 Ajustes cabe entero sin hacer scroll.

---

## 6. Autenticación y Seguridad

### 6.1 Google Sign-In restringido

- Login **obligatorio** con Google Identity Services
- Scope necesario: `https://www.googleapis.com/auth/drive` (acceso completo a Drive). Con `drive.file` cada cuenta solo vería los archivos que la app creó para ella, y la segunda cuenta no podría usar la carpeta `Caducidades` compartida. La app solo consulta `caducidades.json` y esa carpeta.
- Lista blanca de emails autorizados (hardcodeada en el código):
  - Solo los emails definidos en la lista podrán acceder (tantos como se configuren)
  - Si un usuario inicia sesión con un email no autorizado → se muestra “Acceso denegado” y se cierra la sesión automáticamente

### 6.2 Flujo de autenticación

1. Al abrir la app se muestra la pantalla de Login
2. El usuario pulsa “Entrar con Google”
3. Se obtiene el token de acceso
4. Se consulta el email del usuario (`/oauth2/v3/userinfo`)
5. Se comprueba si el email está en la lista de permitidos
6. Si está permitido → se guarda la sesión y se muestra la aplicación
7. Si no está permitido → mensaje de acceso denegado + logout

### 6.3 Cerrar sesión

- Desde la pantalla de Ajustes
- Revoca el token y vuelve a la pantalla de Login

### 6.4 Notas de seguridad

- Al ser una PWA estática, la lista de emails está en el cliente (no es seguridad militar)
- La verificación real la realiza Google (cifrada)
- Es suficiente y adecuada para un uso privado de un grupo reducido de personas
- La URL de la app puede ser pública, pero sin uno de los emails autorizados no se puede usar

---

## 7. Sincronización con Google Drive

### Flujo básico

1. Tras el login exitoso → intentar sincronizar (descargar `caducidades.json`)
2. Se guarda una copia local (localStorage o IndexedDB)
3. Cualquier cambio (alta/edición/baja) se guarda primero en local y luego se sube a Drive
4. Si no hay conexión → se trabaja solo en local y se sincroniza cuando vuelva la conexión
5. Después de la lista se sincronizan, por este orden, la lista de la compra (`compra.json`), las fotos y los plazos aprendidos (`plazos.json`). La compra y los plazos son archivos propios en la carpeta de la lista, con las mismas comprobaciones de dueño, fusión y límites. Si falla la compra, lo que va detrás espera a la siguiente sincronización.

### Resolución de conflictos

- Se usa el campo `actualizado` (timestamp)
- En caso de conflicto, gana la versión con la fecha de actualización más reciente
- Estrategia simple (last-write-wins) suficiente al ser un grupo reducido de usuarios

---

## 8. Tecnologías Recomendadas

| Capa                  | Tecnología recomendada                          | Alternativa          |
|-----------------------|-------------------------------------------------|----------------------|
| Frontend              | HTML + CSS + JavaScript vanilla                 | React / Vue / Svelte |
| Almacenamiento local  | IndexedDB o localStorage                        | -                    |
| Autenticación         | Google Identity Services                        | -                    |
| Sincronización        | Google Drive API                                | -                    |
| PWA                   | Service Worker + Web App Manifest               | -                    |
| Iconos / UI           | Lucide Icons o similar                          | -                    |
| Fechas                | date-fns o native Date                          | -                    |

---

## 9. Estructura de Carpetas Sugerida (proyecto)

```
caducidades-pwa/
├── src/                     # La app (lo único que se publica)
│   ├── index.html
│   ├── manifest.json
│   ├── sw.js                # Service Worker
│   ├── css/
│   │   └── styles.css
│   ├── js/
│   │   ├── app.js
│   │   ├── auth.js          # Google Sign-In restringido
│   │   ├── storage.js       # Local + sincronización
│   │   ├── drive.js         # Google Drive API
│   │   ├── ui.js
│   │   └── utils.js
│   └── img/
│       └── predeterminadas/ # Fotos predeterminadas
├── docs/
│   ├── SPEC.md              # Este archivo
│   ├── DESIGN.md
│   └── design/              # Mockups
└── README.md
```

---

## 10. Criterios de Aceptación (Definition of Done)

- [x] Se muestra pantalla de Login obligatoria
- [x] Solo los emails autorizados pueden acceder
- [x] Emails no autorizados reciben “Acceso denegado”
- [x] Se puede añadir, editar y eliminar productos
- [x] El listado se ordena correctamente por fecha de caducidad
- [x] Los colores de urgencia se muestran bien
- [x] Se pueden elegir fotos predeterminadas
- [x] La fecha de compra es opcional
- [x] La app funciona sin conexión
- [ ] La sincronización con Google Drive funciona en ambos sentidos *(subida y descarga comprobadas con una cuenta; falta comprobar entre dos móviles con la segunda cuenta)*
- [x] Se puede cerrar sesión
- [ ] Se puede instalar como PWA en Android e iOS *(Android comprobado el 2026-11-21; falta iOS)*
- [x] La interfaz está completamente en español

---

## 11. Fuera de Alcance (No se implementará en la primera versión)

- Notificaciones push avanzadas
- Escáner de códigos de barras
- Múltiples usuarios con roles/permisos complejos
- Historial de productos eliminados
- Exportar a Excel/CSV
- Modo oscuro (se puede añadir después)
- Contraseña adicional del lado del cliente (opcional a futuro)

---

**Versión del documento:** 1.1  
**Fecha:** 20 de octubre de 2026  
**Estado:** Listo para empezar el desarrollo  
**Cambios en esta versión:**  
- Añadida autenticación obligatoria con Google Sign-In restringido a emails autorizados  
- Nueva pantalla de Login  
- Actualizados criterios de aceptación y estructura de carpetas
