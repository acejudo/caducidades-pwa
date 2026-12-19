// Interfaz: cabecera, navegación inferior y pantallas, y la instancia de la
// sincronización con Drive que usa la app.

import { el, icono, vaciar } from './utils.js';
import { ICONOS } from './iconos.js';
import { crearPantallaHoy } from './hoy.js';
import { crearPantallaListado } from './listado.js';
import { crearPantallaFormulario } from './formulario.js';
import { crearPantallaElegirFoto } from './elegir-foto.js';
import { crearPantallaDetalle } from './detalle.js';
import { volver, reemplazar, RUTA_POR_DEFECTO } from './router.js';
import {
  sesionActual, iniciarSesion, cerrarSesion, cargarGoogle, tokenVigente, renovarToken, olvidarToken, esEmailAutorizado,
  vigilarOtrasVentanas,
} from './auth.js';
import { crearSincronizador } from './sincronizador.js';
import { crearBotonSincronizacion } from './estado-sincronizacion.js';
import { avisosPorDefecto } from './avisos.js';
import { crearPantallaAjustes } from './ajustes.js';
import { crearPantallaPlazos } from './plazos-aprendidos.js';
import { crearPantallaClave } from './pantalla-clave.js';
import { crearPantallaTique } from './leer-tique.js';
import { crearPantallaCompra } from './pantalla-compra.js';

// ---------- Sincronización con Drive ----------

export const sincronizador = crearSincronizador({
  auth: { sesionActual, tokenVigente, renovarToken, olvidarToken, esEmailAutorizado },
});

let sincronizacionIniciada = false;

// Con sesión: empieza a escuchar cambios y la red, y sincroniza si hay token vigente.
export function iniciarSincronizacion() {
  if (sincronizacionIniciada) return;
  sincronizacionIniciada = true;
  sincronizador.iniciar();
}

function detenerSincronizacion() {
  sincronizador.detener();
  sincronizacionIniciada = false;
}

// Otra ventana de la app ha cerrado sesión o cambiado de cuenta: auth.js ya ha olvidado el
// token de esta. Sin sesión, esta ventana deja de sincronizar y pasa a Login (user-auth,
// "Cierre de sesión en todas las ventanas").
vigilarOtrasVentanas({
  alCambiarSesion: (sesion) => {
    if (sesion) return;
    detenerSincronizacion();
    reemplazar('/login');
  },
});

// Sin token vigente, el toque para sincronizar abre la ventana de Google: se precarga
// para que el navegador no la bloquee (design.md §6).
sincronizador.suscribir((estado) => {
  if (estado.enLinea && !estado.tokenVigente && sesionActual()) cargarGoogle().catch(() => {});
});

const $app = () => document.getElementById('app');
const $cabecera = () => document.getElementById('cabecera');
const $contenido = () => document.getElementById('contenido');

// Pinta la pantalla del destino devuelto por el router.
export function mostrar({ ruta, path, params }) {
  // Una pantalla devuelve su elemento o { elemento, accionCabecera, antesDeVolver }: la
  // acción (el acceso a Ajustes del inicio o la papelera de Editar producto) va a la
  // derecha, y `antesDeVolver` decide si la flecha puede salir (app-navigation, "Volver
  // con cambios sin guardar").
  const resultado = ruta.render({ params });
  const { elemento, accionCabecera = null, antesDeVolver = null } = resultado instanceof Node ? { elemento: resultado } : resultado;
  pintarCabecera(ruta, accionCabecera, antesDeVolver);
  // Ajustes ajusta su margen inferior para caber sin scroll (ui-theme, "Ajustes en una sola pantalla").
  $app().classList.toggle('app--ajustes', path === '/ajustes');
  vaciar($contenido());
  $contenido().append(elemento);
  document.title = `${ruta.titulo} · Caducidades`;
  window.scrollTo(0, 0);
}

// La flecha vuelve solo si la pantalla lo permite (si no da `antesDeVolver`, siempre). Si
// no deja salir, el foco vuelve a la flecha: un toque no siempre la enfoca, y el diálogo
// devuelve el foco a lo que lo tenía al abrirse.
async function volverSiSePuede(antesDeVolver, flecha) {
  if (antesDeVolver && !(await antesDeVolver())) {
    if (flecha.isConnected) flecha.focus();
    return;
  }
  volver();
}

function pintarCabecera(ruta, accionCabecera, antesDeVolver) {
  const visible = ruta.mostrarCabecera !== false;
  $cabecera().hidden = !visible;
  $app().classList.toggle('app--sin-cabecera', !visible);
  vaciar($cabecera());
  if (!visible) return;
  if (ruta.padre) {
    $cabecera().append(
      el('button', { type: 'button', class: 'cabecera__volver', 'aria-label': 'Volver', onClick: (evento) => volverSiSePuede(antesDeVolver, evento.currentTarget) },
        icono(ICONOS.volver)),
    );
  }
  $cabecera().append(el('h1', { class: 'cabecera__titulo', text: ruta.titulo }));
  if (ruta.mostrarSincronizacion) {
    $cabecera().append(crearBotonSincronizacion({ sincronizador }).elemento);
  }
  if (accionCabecera) $cabecera().append(accionCabecera);
}

// ---------- Pantallas ----------

const MENSAJES_LOGIN = {
  cancelado: 'No se completó el inicio de sesión. Puedes volver a intentarlo.',
  'sin-drive': 'Hace falta permitir el acceso a Google Drive para usar Caducidades.',
  error: 'No se pudo conectar con Google. Comprueba la conexión y vuelve a intentarlo.',
};

function pantallaLogin() {
  const boton = el('button', { type: 'button', class: 'btn btn--primario btn--grande' });
  const aviso = el('p', { class: 'login__aviso', text: 'Necesitas conexión a internet para entrar.' });
  const mensaje = el('div', { class: 'login__mensaje', role: 'alert' });
  let enCurso = false;
  let reintentar = false;

  const actualizar = () => {
    const conConexion = navigator.onLine;
    aviso.hidden = conConexion;
    boton.disabled = enCurso || !conConexion;
    boton.textContent = enCurso ? 'Conectando…' : reintentar ? 'Reintentar' : 'Entrar con Google';
  };

  const mostrarMensaje = (resultado) => {
    vaciar(mensaje);
    if (resultado.motivo === 'denegado') {
      mensaje.append(
        el('strong', { text: 'Acceso denegado' }),
        el('span', { text: resultado.email
          ? `La cuenta ${resultado.email} no está autorizada para usar Caducidades.`
          : 'Esta cuenta no está autorizada para usar Caducidades.' }),
      );
    } else {
      mensaje.append(el('span', { text: MENSAJES_LOGIN[resultado.motivo] ?? MENSAJES_LOGIN.error }));
    }
  };

  boton.addEventListener('click', async () => {
    enCurso = true;
    vaciar(mensaje);
    actualizar();
    const resultado = await iniciarSesion();
    enCurso = false;
    if (resultado.ok) {
      // Token recién obtenido: la primera sincronización es automática.
      iniciarSincronizacion();
      reemplazar(RUTA_POR_DEFECTO);
      return;
    }
    reintentar = resultado.motivo === 'error';
    mostrarMensaje(resultado);
    actualizar();
  });

  // Escucha la red solo mientras la pantalla está montada.
  const escucha = new AbortController();
  const alCambiarRed = () => (boton.isConnected ? actualizar() : escucha.abort());
  window.addEventListener('online', alCambiarRed, { signal: escucha.signal });
  window.addEventListener('offline', alCambiarRed, { signal: escucha.signal });

  // Precarga Google para que el clic abra la ventana sin esperas (y sin bloqueo de popups).
  if (navigator.onLine) cargarGoogle().catch(() => {});

  actualizar();
  return el('section', { class: 'login' },
    el('h1', { class: 'login__titulo', text: 'Caducidades' }),
    el('p', { class: 'login__texto', text: 'Controla las fechas de caducidad de tus alimentos. Entra con tu cuenta de Google autorizada.' }),
    boton,
    aviso,
    mensaje,
  );
}

function pantallaAjustes() {
  return crearPantallaAjustes({
    sesion: sesionActual(),
    sincronizador,
    preferenciaAvisos: avisosPorDefecto,
    alCerrarSesion: () => {
      detenerSincronizacion();
      cerrarSesion();
      reemplazar('/login');
    },
  }).elemento;
}

export const pantallas = {
  login: pantallaLogin,

  hoy: () => {
    const { elemento, accionCabecera } = crearPantallaHoy({ sincronizador });
    return { elemento, accionCabecera };
  },

  listado: () => {
    const { elemento, accionCabecera } = crearPantallaListado({ sincronizador });
    return { elemento, accionCabecera };
  },

  nuevo: () => {
    const { elemento, antesDeVolver } = crearPantallaFormulario();
    return { elemento, antesDeVolver };
  },

  detalle: ({ params }) => crearPantallaDetalle({ id: params.id }).elemento,

  editar: ({ params }) => {
    const { elemento, accionCabecera, antesDeVolver } = crearPantallaFormulario({ id: params.id });
    return { elemento, accionCabecera, antesDeVolver };
  },

  elegirFoto: ({ params }) => crearPantallaElegirFoto({ para: params.id ? `editar:${params.id}` : 'nuevo' }).elemento,

  ajustes: pantallaAjustes,

  compra: () => {
    const { elemento, accionCabecera } = crearPantallaCompra({ sesion: sesionActual(), sincronizador });
    return { elemento, accionCabecera };
  },

  plazos: () => crearPantallaPlazos().elemento,

  clave: () => crearPantallaClave().elemento,

  ticket: () => {
    const { elemento, antesDeVolver } = crearPantallaTique();
    return { elemento, antesDeVolver };
  },
};
