# Caducidades

PWA privada para controlar las fechas de caducidad de los alimentos. Ver [docs/SPEC.md](docs/SPEC.md) (funcionalidad) y [docs/DESIGN.md](docs/DESIGN.md) (diseño).

HTML, CSS y JavaScript vanilla con módulos ES: no hay dependencias ni paso de *build*.

## Arrancar en local

1. Genera la configuración local (solo la primera vez, o si cambian el Client ID o los emails):

   ```bash
   node scripts/generar-config-local.mjs --client-id "<ID>.apps.googleusercontent.com" --emails "uno@gmail.com,otra@gmail.com"
   ```

   Esto crea `src/js/config.local.js` con el Client ID y los **hashes SHA-256** de los emails autorizados. El archivo está en `.gitignore`: no se sube a git. Sin él la app muestra "Falta la configuración".

2. Sirve la carpeta `src/`:

   ```bash
   python -m http.server 8080 -d src
   ```

3. Abre <http://localhost:8080/>. El Service Worker y el login solo funcionan en `localhost` o por HTTPS. Abrir `src/index.html` con doble clic (`file://`) no sirve.

Mientras desarrollas, marca *Update on reload* en DevTools → *Application → Service Workers* para no ver versiones antiguas cacheadas.

**Si regeneras `config.local.js`**, el Service Worker puede seguir sirviendo la versión anterior desde su caché (Google responde entonces `Error 401: invalid_client`). Borra la caché en DevTools → *Application → Storage → Clear site data* y recarga.

## Pruebas

El proyecto se desarrolla con TDD: primero la prueba que falla y después el código. Las pruebas están en `tests/` y no usan dependencias. No hace falta `npm install`. Solo las pruebas de `auth.js` en el navegador (`tests/navegador/auth.test.js`) necesitan `config.local.js`, como la propia app. No tocan tu sesión ni Google: usan almacenamiento y Google falsos.

```bash
npm test                 # lógica pura (tests/*.test.js) con node --test
npm run test:navegador   # código que necesita el navegador (IndexedDB), en Chrome o Edge headless
```

- **Requisitos:** Node 22 o superior, y Chrome o Edge instalado para `test:navegador`. Si el script no encuentra el navegador, indica su ruta en la variable `CHROME` (PowerShell: `$env:CHROME = "C:\ruta\a\chrome.exe"`).
- **A mano en el navegador:** sirve la **raíz** del repo (no `src/`) con `python -m http.server 8080` y abre <http://localhost:8080/tests/navegador/>. La página muestra cada prueba y el resumen.
- Las pruebas de navegador usan la base de datos IndexedDB `caducidades-pruebas`, nunca `caducidades`, así que no tocan los productos de tu app en local.

## Datos en el dispositivo

Los productos se guardan en IndexedDB (base de datos `caducidades`), así que la app funciona sin conexión. Son una lista común a todas las personas autorizadas, y cerrar sesión no los borra. **Usa la app instalada en la pantalla de inicio**: Safari puede borrar los datos de las webs que no se visitan en 7 días, pero no los de las apps instaladas. Cuando llegue la sincronización, Drive será además la copia de seguridad.

## Estructura

Solo `src/` se publica en GitHub Pages; el resto es documentación y herramientas.

```
src/                    # la app (lo que se publica)
  index.html            # shell: cabecera, contenido y navegación inferior
  manifest.json         # Web App Manifest (rutas relativas para GitHub Pages)
  sw.js                 # Service Worker: caché del shell y modo sin conexión
  css/styles.css        # reset, tokens de DESIGN.md, layout y componentes
  js/app.js             # arranque: Service Worker, rutas y control de acceso
  js/router.js          # router por hash (#/hoy, #/listado, #/producto/:id…)
  js/ui.js              # cabecera, navegación y pantallas (las no implementadas son marcadores)
  js/hoy.js             # página Hoy: tira de 7 días y productos por día
  js/calendario.js      # días y semanas de Hoy (lógica pura)
  js/pregunta-caducados.js  # pregunta diaria por los caducados y lo conservado en el dispositivo
  js/menu-anadir.js     # botón "Añadir" y su menú, comunes a Hoy y al Listado
  js/listado.js         # pantalla Listado: tarjetas, filtros Todas/Pronto/Caducadas y estados vacíos
  js/formulario.js      # pantallas Nuevo y Editar producto: campos, foto sugerida, plazos, validación, guardar, volver sin guardar y eliminar
  js/dialogo.js         # diálogo de confirmación (<dialog>) reutilizable
  js/iconos.js          # iconos SVG de Lucide (licencia ISC) incrustados
  js/auth.js            # Google Sign-In restringido: sesión, token y lista blanca
  js/config.js          # configuración (Drive) y reexporta constantes y config.local.js
  js/constantes.js      # urgencia, categorías y unidades (sin datos sensibles)
  js/productos.js       # modelo de producto: validación, días restantes, urgencia, orden y filtros
  js/formato.js         # fechas ("20 nov 2026") y cantidades ("0,5 kg") en español
  js/config.local.js          # (no está en git) Client ID y hashes de los emails
  js/config.local.example.js  # plantilla de config.local.js
  js/storage.js         # almacenamiento local de productos y fotos reales en IndexedDB (sin conexión)
  js/drive.js           # cliente de Google Drive API (lista y fotos)
  js/fotos-reales.js    # compresión de las fotos de la cámara o la galería y pintado de la foto de un producto
  js/avisos.js          # interruptor de Ajustes de la pregunta por los caducados (preferencia por dispositivo)
  js/plazos.js          # sitio y plazo propuestos por el nombre: lo aprendido y la tabla fija
  js/aprendidos.js      # plazos aprendidos: validación, nombres equivalentes y cuál vale para un nombre
  js/plazos-aprendidos.js  # pantalla Plazos aprendidos (Ajustes)
  js/ultima-tienda.js   # última tienda usada en el alta, por dispositivo
  js/lectura.js         # lectura de respuestas HTTP con tope de tamaño (Drive y Claude)
  js/claude.js          # cliente de la API de Claude (peticiones JSON con esquema y errores en español)
  js/clave-claude.js    # clave de Claude guardada en el dispositivo
  js/pantalla-clave.js  # pantalla Clave de Claude (Ajustes)
  js/tique.js           # lectura de un ticket: instrucciones, esquema, validación y propuestas por línea
  js/leer-tique.js      # pantalla Leer ticket: foto, lectura, revisión y alta de varios productos
  js/sugerencia.js      # "Sugerir con Claude" en el alta: instrucciones, esquema y validación
  js/utils.js           # utilidades de DOM
  img/icons/            # icono de la app (icon.svg es el origen de los PNG)
  img/predeterminadas/  # fotos predeterminadas de productos
docs/
  SPEC.md               # especificación funcional
  DESIGN.md             # guía de diseño
  design/               # mockups de referencia
openspec/               # specs y cambios (OpenSpec)
tests/                  # pruebas (TDD): *.test.js con node --test y navegador/ con IndexedDB
package.json            # solo los comandos npm test y npm run test:navegador (sin dependencias)
scripts/generar-config-local.mjs  # genera src/js/config.local.js
scripts/probar-navegador.mjs      # ejecuta las pruebas de navegador en Chrome/Edge headless
scripts/captura-app.mjs           # captura la app a tamaño móvil con sesión simulada (ver CLAUDE.md)
scripts/generar-iconos.mjs        # genera los PNG del icono desde src/img/icons/icon.svg
scripts/lib/                      # utilidades de los scripts: rutas seguras, DevTools por tubería, navegador, iconos y lector de PNG
.github/workflows/pages.yml       # despliegue en GitHub Pages
```

## Autenticación

- Solo pueden entrar los emails autorizados. La app guarda sus hashes SHA-256, nunca los emails en texto.
- Tras un login válido, la sesión (email y nombre) se recuerda en el dispositivo y la app abre directamente, también sin conexión, hasta pulsar **Cerrar sesión** en Ajustes.
- El token de Google Drive dura ~1 hora y no se guarda al cerrar la app.
- La app pide acceso completo a Google Drive (`.../auth/drive`) para poder usar una carpeta `Caducidades` que otra cuenta autorizada te haya compartido. Solo consulta `caducidades.json` y esa carpeta. El acceso se retira en <https://myaccount.google.com/permissions>.

### Configurar Google Cloud (una sola vez)

Con tu cuenta personal en <https://console.cloud.google.com/>:

1. Crea el proyecto `Caducidades` y habilita **Google Drive API** (*APIs y servicios → Biblioteca*).
2. **Google Auth Platform**:
   - *Branding*: nombre `Caducidades` y tu email de asistencia.
   - *Público*: tipo **Externo**, estado **Prueba**. Añade los emails autorizados como **usuarios de prueba**.
   - *Acceso a datos*: permisos `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` y `.../auth/drive` (permiso restringido: con la app en estado **Prueba** no hace falta verificarla; Google muestra el aviso de "app no verificada").
   - *Clientes → Crear cliente → Aplicación web*, con estos **orígenes de JavaScript autorizados** (sin URIs de redirección):
     - `https://acejudo.github.io`
     - `http://localhost:8080`
3. Copia el **ID de cliente**.

Para añadir o quitar una persona: actualiza los usuarios de prueba en Google, el secreto `EMAILS_AUTORIZADOS` del entorno `github-pages` y tu `src/js/config.local.js`. Si un email deja de estar autorizado, su sesión guardada se borra la próxima vez que abra la app.

## Sincronización con Google Drive

- La lista se guarda en `Caducidades/caducidades.json`, en el Drive de quien la crea (formato en [docs/SPEC.md](docs/SPEC.md) §4.2).
- Se sincroniza sola mientras el token de Google está vigente: al entrar, al abrir la app, unos segundos después de cada cambio y al volver la conexión. Sin token vigente (por ejemplo, al abrir la app al día siguiente), toca el icono de la cabecera de Hoy, del Listado o de Compra, o **Sincronizar ahora** en Ajustes.
- Sin conexión se sigue trabajando en local; los cambios quedan pendientes hasta la siguiente sincronización.
- Si un producto se cambia en dos dispositivos, gana el cambio más reciente. Las bajas se purgan a los 90 días.

### Compartir la lista con otra cuenta

1. La primera cuenta sincroniza y acepta **crear una lista nueva**: aparece la carpeta `Caducidades` en su Drive.
2. En [Google Drive](https://drive.google.com), comparte esa carpeta `Caducidades` con la otra cuenta como **Editor**.
3. Después, la otra cuenta toca para sincronizar. Si le pregunta si quiere crear una lista nueva, es que aún no le ha llegado la carpeta compartida: que responda **Ahora no** y lo intente cuando la vea en *Compartido conmigo*.

Si por error las dos cuentas crean su propia lista, cada dispositivo sigue usando la que recuerda. Para quedarse con una sola, la cuenta que creó la más reciente borra su carpeta `Caducidades` de Drive y la otra cuenta le comparte la suya: en la siguiente sincronización, sus dispositivos pasan a la lista que queda (la creada primero) y suben sus productos, así que no se pierde nada.

## Claude (opcional)

Leer tickets y "Sugerir con Claude" usan la API de Claude con una clave de cada persona. Sin clave, el resto de la app funciona igual.

1. En la [Claude Console](https://platform.claude.com), carga saldo (con unos pocos dólares hay para mucho) y deja la recarga automática desactivada.
2. En **Settings → Spend limits**, pon un límite mensual bajo.
3. Crea un espacio de trabajo para la app y, en **API keys**, una clave en ese espacio (una por persona, para poder retirarlas por separado). Se muestra una sola vez.
4. En la app: **Ajustes → Clave de Claude**, pégala, **Guardar clave** y **Probar clave**.

La clave se guarda solo en ese dispositivo, solo se envía a `https://api.anthropic.com/v1/messages` y se borra al cerrar sesión. Nunca la pegues en el repositorio, en un chat ni en un archivo de configuración. Si se filtra, bórrala en la Console y crea otra.

## Seguridad

- **Content-Security-Policy.** `src/index.html` solo permite scripts de la propia app y del cliente de Google Sign-In, y conexiones a las APIs de Google y a `https://api.anthropic.com/v1/messages` (`tests/csp.test.js` lo comprueba). Si una función nueva necesita otro servicio, añade su origen exacto a la directiva concreta (`connect-src`, `img-src`…). Nunca `*` ni `'unsafe-inline'`. Para ver las infracciones en local, `scripts/captura-app.mjs` las devuelve en `errores`. Es normal un aviso de estilo en línea bloqueado que viene de `accounts.google.com/gsi/client`: son los estilos del botón de Google, que la app no usa (`captura-app.mjs` lo pone aparte, en `conocidos`).
- **Token de Google.** Va ligado a la cuenta de la sesión y no sobrevive a cerrar la app. Al cerrar sesión se revoca, también en las demás ventanas abiertas de la app.
- **Datos de Drive.** Lo que llega de `caducidades.json` se valida y se acota (tamaño del archivo, número de productos, longitud de los textos y fechas) antes de guardarlo.
- **Retirar el acceso.** Quien quiera quitar a la app el permiso sobre su Drive puede hacerlo en <https://myaccount.google.com/permissions>.

### Recomendaciones para desplegar tu copia

- Activa la verificación en dos pasos en GitHub y en la cuenta de Google del proyecto de Google Cloud: quien entre en una de las dos podría publicar código o cambiar la configuración.
- Autoriza solo los orígenes de JavaScript que uses (tu dirección de publicación y `http://localhost:8080`).
- Mantén la app OAuth en estado **Prueba**, con solo los usuarios autorizados.
- Guarda `GOOGLE_CLIENT_ID` y `EMAILS_AUTORIZADOS` como secretos del entorno `github-pages` y protege la rama principal.
- Las actions del workflow van fijadas por SHA. Para actualizarlas, busca el SHA de la etiqueta nueva con `git ls-remote --tags https://github.com/actions/<action>.git` y cámbialo junto con el comentario de versión.
- Revisa de vez en cuando el historial con [gitleaks](https://github.com/gitleaks/gitleaks) sobre un clon completo.
- No subas informes de auditoría ni notas sobre el estado de tus cuentas: `docs/security/` está en `.gitignore` para eso.

## Iconos

El logo es `src/img/icons/icon.svg`, a sangre (el fondo llena el cuadro entero; las esquinas redondeadas las pone el sistema) y con el dibujo dentro de la zona segura de los iconos *maskable*: un círculo centrado con el 80 % del lado. Si cambia, hay que regenerar los PNG (192, 512, *maskable* y `apple-touch-icon`) con Chrome o Edge *headless*, sin dependencias:

```bash
node scripts/generar-iconos.mjs
npm test   # tests/iconos.test.js comprueba tamaños, esquinas, zona segura y el logo
```

Los nombres no cambian, así que no hay que tocar el manifest ni `src/sw.js`.

## Publicar en GitHub Pages

La publicación la hace el workflow [.github/workflows/pages.yml](.github/workflows/pages.yml) en cada push a `main`. El workflow genera `src/js/config.local.js` a partir de los Secrets y pone en `CACHE_VERSION` el SHA del commit, así que **ya no hay que subir la versión a mano**.

Configuración inicial (una sola vez):

1. *Settings → Pages → Build and deployment → Source:* **GitHub Actions**. Esto crea el entorno `github-pages`.
2. En *Settings → Environments → github-pages → Environment secrets → Add environment secret* (secretos del entorno, no del repositorio: solo los ve el despliegue):
   - `GOOGLE_CLIENT_ID`: el ID de cliente.
   - `EMAILS_AUTORIZADOS`: los emails separados por coma (`uno@gmail.com,otra@gmail.com`).
3. Haz push a `main` (o lanza el workflow a mano en *Actions → Publicar en GitHub Pages → Run workflow*). Si falta un Secret, el workflow falla y no publica. Si falla solo el último paso con "No artifacts named github-pages were found", suele ser puntual: *Re-run all jobs*.

Antes de cada publicación, añade a `SHELL_FILES` de [src/sw.js](src/sw.js) cualquier archivo nuevo del shell.

Después abre `https://acejudo.github.io/caducidades-pwa/` e instálala:

- **Android (Chrome):** menú ⋮ → *Instalar aplicación*.
- **iOS (Safari):** Compartir → *Añadir a pantalla de inicio*.
