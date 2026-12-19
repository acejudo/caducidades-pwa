// Router por hash (#/ruta). Las rutas se comparan en el orden en que se registran,
// así que las estáticas (`producto/nuevo`) deben ir antes que las de parámetro (`producto/:id`).
//
// Cada entrada del historial guarda en `history.state.profundidad` cuántas pantallas
// de la app hay detrás de ella. Así `volver()` sabe si `history.back()` se queda
// dentro de la app o si debe ir a la ruta padre.

export const RUTA_POR_DEFECTO = '/hoy';

const rutas = [];
let guard = null;
let alCambiar = () => {};
let profundidad = 0;
let actual = null;
let capa = null; // capa abierta sobre la pantalla actual: { alCerrar, cerrando }

export function registrar(patron, opciones) {
  const nombres = [];
  const fuente = patron
    .split('/')
    .map((parte) => {
      if (!parte.startsWith(':')) return parte.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      nombres.push(parte.slice(1));
      return '([^/]+)';
    })
    .join('/');
  rutas.push({ patron, regex: new RegExp(`^${fuente}$`), nombres, ...opciones });
}

// `fn(destino)` recibe { ruta, path, params } y devuelve true o el path al que redirigir.
export function setGuard(fn) {
  guard = fn;
}

export function navegar(path) {
  location.hash = `#${path}`;
}

export function rutaActual() {
  return actual;
}

export function volver() {
  if (!actual) return;
  if (profundidad > 0) {
    history.back();
  } else if (actual.ruta.padre) {
    reemplazar(resolver(actual.ruta.padre, actual.params));
  }
}

// Abre una capa sobre la pantalla actual (p. ej. el modo selección del Listado): añade un
// paso al historial con la misma dirección, para que Atrás la cierre y llame a `alCerrar`
// sin cambiar de pantalla. Devuelve `cerrar()`, que la cierra quitando ese paso; si la
// capa ya no está, no hace nada.
export function abrirCapa(alCerrar) {
  const propia = { alCerrar, cerrando: false };
  capa = propia;
  history.pushState({ profundidad, capa: true }, '');
  return () => {
    if (capa !== propia || propia.cerrando) return;
    propia.cerrando = true;
    history.back();
  };
}

// Pasos del historial dentro de la misma pantalla. Los cambios de dirección los atiende
// alCambiarHash, que llega después de este evento.
function alCambiarPaso() {
  if (!actual || location.hash.slice(1) !== actual.path) return;
  if (history.state?.capa) {
    descartarCapa(); // Adelante hacia una capa ya cerrada
  } else if (capa) {
    const { alCerrar } = capa;
    capa = null;
    alCerrar();
  }
}

// Al llegar a un paso de una capa que ya no está abierta (al volver a la pantalla o al
// recargar), retrocede uno: si no, el siguiente Atrás no haría nada.
function descartarCapa() {
  if (history.state?.capa && !capa) history.back();
}

// La app instalada antes de que existiera Hoy conserva #/listado como dirección de inicio
// (app-navigation, "Apertura de la app instalada"). Devuelve la ruta a la que ir, o null: solo
// al abrirla desde su icono, no al recargar (esa entrada ya tiene estado) ni en el navegador.
export function rutaDeApertura({ hash, estado, instalada }) {
  return instalada && hash === '#/listado' && estado?.profundidad == null ? RUTA_POR_DEFECTO : null;
}

// Se llama antes de `iniciar`. Sustituye la entrada del historial: Atrás no lleva a Listado.
export function abrirEnInicio({ instalada = matchMedia('(display-mode: standalone)').matches } = {}) {
  const ruta = rutaDeApertura({ hash: location.hash, estado: history.state, instalada });
  if (ruta) history.replaceState(null, '', `#${ruta}`);
}

export function iniciar(callback) {
  alCambiar = callback;
  profundidad = history.state?.profundidad ?? 0;
  history.replaceState({ ...history.state, profundidad }, '');
  window.addEventListener('popstate', alCambiarPaso);
  window.addEventListener('hashchange', alCambiarHash);
  procesar();
  descartarCapa();
}

function alCambiarHash() {
  // Entrada nueva (enlace o navegar): no trae estado. Atrás/Adelante: lo recupera.
  if (history.state?.profundidad == null) {
    profundidad += 1;
    history.replaceState({ profundidad }, '');
  } else {
    profundidad = history.state.profundidad;
  }
  procesar();
  descartarCapa();
}

function procesar() {
  capa = null; // al pintar una pantalla, la capa de la anterior se olvida
  const path = location.hash.slice(1);
  const destino = encontrar(path);
  if (!destino) {
    reemplazar(RUTA_POR_DEFECTO);
    return;
  }
  if (guard) {
    const resultado = guard(destino);
    if (resultado !== true) {
      reemplazar(resultado);
      return;
    }
  }
  actual = destino;
  alCambiar(destino);
}

// Cambia la URL sin añadir una entrada al historial y vuelve a procesar.
export function reemplazar(path) {
  history.replaceState({ profundidad }, '', `#${path}`);
  procesar();
}

// Ruta registrada que coincide con `path`, o null. Un parámetro con una secuencia de
// escape no válida (un `%` suelto) cuenta como ruta inexistente: sin esto, el URIError
// dejaba la app en blanco (app-navigation, "Direcciones con codificación no válida").
// Exportada para las pruebas.
export function encontrar(path) {
  for (const ruta of rutas) {
    const coincidencia = ruta.regex.exec(path);
    if (!coincidencia) continue;
    let params;
    try {
      params = Object.fromEntries(
        ruta.nombres.map((nombre, i) => [nombre, decodeURIComponent(coincidencia[i + 1])]),
      );
    } catch {
      continue;
    }
    return { ruta, path, params };
  }
  return null;
}

function resolver(patron, params) {
  return patron.replace(/:([^/]+)/g, (_, nombre) => encodeURIComponent(params[nombre] ?? ''));
}
