// Pantalla Listado: productos ordenados por caducidad, con su urgencia.
// Spec: openspec/specs/product-list. No importa ui.js, auth.js ni config.js, para poder
// probarse sin config.local.js (tests/navegador/listado.test.js).

import { listarProductos, eliminarProducto, eliminarProductos, obtenerFoto as obtenerFotoGuardada } from './storage.js';
import {
  diasRestantes, nivelUrgencia, textoRelativo, filtrarPorEstado, resumirUrgentes, FILTROS,
  contarPorFiltro, agruparPorSeccion, buscarPorNombre,
} from './productos.js';
import { avisosPorDefecto, avisoCerrado, cerrarAviso, crearAvisoCaducidad } from './avisos.js';
import { crearAvisoSincronizacion } from './estado-sincronizacion.js';
import { mostrarAviso, conIndicadorDeCarga } from './feedback.js';
import { formatearFechaCorta, formatearCantidad } from './formato.js';
import { pintarFoto } from './fotos-reales.js';
import { ICONOS } from './iconos.js';
import { activarDeslizar } from './deslizar.js';
import { activarPulsacionLarga } from './pulsacion.js';
import { crearPestanasInicio, crearAccesoAjustes } from './pestanas-inicio.js';
import { confirmar as confirmarDialogo } from './dialogo.js';
import { alternar, alternarGrupo, grupoCompleto, soloVisibles } from './seleccion.js';
import { abrirCapa as abrirCapaHistorial } from './router.js';
import { el, icono, vaciar } from './utils.js';

// Último filtro elegido: se conserva al navegar dentro de la app y vuelve a "Todas" al
// recargar (design.md §7).
let filtroActivo = 'todas';

// Solo para las pruebas: vuelve al filtro por defecto.
export function reiniciarFiltro() {
  filtroActivo = 'todas';
}

const SIN_RESULTADOS = {
  pronto: 'No hay productos que caduquen esta semana',
  caducadas: 'No hay productos caducados',
};

function estadoVacio(titulo, texto = null) {
  return el('div', { class: 'listado__vacio' },
    icono(ICONOS.vacio),
    el('p', { class: 'listado__vacio-titulo', text: titulo }),
    texto && el('p', { class: 'listado__vacio-texto', text: texto }),
  );
}

// La imagen del catálogo, la foto real o, si no hay ninguna que mostrar, el icono
// genérico (la foto real se pinta en cuanto se lee). La imagen es decorativa: el nombre
// del producto va al lado.
function fotoDeFila(producto, obtenerFoto) {
  const contenedor = el('span', { class: 'fila-producto__foto' });
  pintarFoto(contenedor, producto, { obtenerFoto, ancho: 44, alto: 44 });
  return contenedor;
}

// "1 ud" es lo habitual: solo se muestra la cantidad cuando es otra.
const cantidadVisible = (producto) => !(producto.cantidad === 1 && producto.unidad === 'ud');

// Lo que muestra una fila, igual en el listado normal y en el modo selección. La urgencia
// la marca el color del tiempo relativo, que siempre va escrito.
function datosDeFila(producto, hoy, obtenerFoto) {
  const dias = diasRestantes(producto.fechaCaducidad, hoy);
  return [
    fotoDeFila(producto, obtenerFoto),
    el('span', { class: 'fila-producto__cuerpo' },
      el('span', { class: 'fila-producto__nombre', text: producto.nombre }),
      el('span', { class: 'fila-producto__caducidad' },
        el('span', { class: `fila-producto__relativo urgencia-texto--${nivelUrgencia(dias)}`, text: textoRelativo(dias) }),
        el('span', { class: 'fila-producto__separador', 'aria-hidden': 'true', text: ' · ' }),
        el('span', { class: 'fila-producto__fecha', text: formatearFechaCorta(producto.fechaCaducidad, hoy) }),
      ),
    ),
    cantidadVisible(producto) && el('span', {
      class: 'fila-producto__cantidad',
      text: formatearCantidad(producto.cantidad, producto.unidad),
    }),
  ];
}

// Fila del modo selección: una casilla, sin enlace ni contenedor deslizable.
function filaSeleccionable(producto, hoy, alAlternar, obtenerFoto) {
  return el('button', {
    type: 'button',
    role: 'checkbox',
    'aria-checked': 'false',
    class: 'tarjeta fila-producto',
    onClick: () => alAlternar(producto.id),
  },
  el('span', { class: 'casilla', 'aria-hidden': 'true' }, icono(ICONOS.check)),
  datosDeFila(producto, hoy, obtenerFoto));
}

// Cada fila va dentro de un contenedor deslizable con el botón Eliminar detrás. El
// botón solo se alcanza con el gesto (tabindex -1, oculto a los lectores de pantalla):
// el Detalle ofrece la misma acción por teclado.
function fila(producto, hoy, alEliminar, obtenerFoto) {
  return el('li', {}, el('div', { class: 'tarjeta-deslizable' },
    el('button', {
      type: 'button',
      class: 'tarjeta__eliminar',
      tabindex: '-1',
      'aria-hidden': 'true',
      onClick: () => alEliminar(producto),
    }, icono(ICONOS.eliminar), el('span', { text: 'Eliminar' })),
    el('a', {
      href: `#/producto/${encodeURIComponent(producto.id)}`,
      // `tarjeta` es lo que mueve deslizar.js; el aspecto es el de `fila-producto`.
      class: 'tarjeta fila-producto',
      'data-id': producto.id,
      draggable: 'false', // mantener pulsado selecciona, no arrastra el enlace
    }, datosDeFila(producto, hoy, obtenerFoto))));
}

// Crea la pantalla. Devuelve { elemento, cargado }: `elemento` se entrega al router de
// inmediato y se rellena al leer los productos; `cargado` es la promesa de esa primera
// lectura (la usan las pruebas). Las dependencias se pueden sustituir en las pruebas.
// Menú de "Añadir" (product-list, "Navegación desde el listado"): "Producto" o "Desde
// ticket". Se cierra al elegir, con Escape o tocando fuera.
function abrirMenuAnadir(evento) {
  const origen = evento.currentTarget;
  const opcion = (href, texto, svg) => el('a', { href, class: 'menu-anadir__opcion' }, icono(svg), el('span', { text: texto }));
  const dialogo = el('dialog', { class: 'dialogo menu-anadir', 'aria-label': 'Añadir' },
    el('nav', { class: 'menu-anadir__opciones' },
      opcion('#/producto/nuevo', 'Producto', ICONOS.mas),
      opcion('#/ticket', 'Desde ticket', ICONOS.camara)));
  const cerrar = () => {
    if (dialogo.open) dialogo.close();
    dialogo.remove();
  };
  dialogo.addEventListener('cancel', (e) => {
    e.preventDefault();
    cerrar();
    if (origen.isConnected) origen.focus();
  });
  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo || e.target.closest('a')) cerrar();
  });
  document.body.append(dialogo);
  dialogo.showModal();
}

export function crearPantallaListado({
  listar = listarProductos,
  hoy = () => new Date(),
  eliminar = eliminarProducto,
  // Modo selección: baja de varios a la vez y paso del historial que cierra Atrás.
  eliminarVarios = eliminarProductos,
  abrirCapa = abrirCapaHistorial,
  confirmar = confirmarDialogo,
  obtenerFoto = obtenerFotoGuardada,
  // Aviso de caducidad (expiry-alerts): preferencia y cierre en esta apertura.
  avisos = { activado: () => avisosPorDefecto.activado(), cerrado: avisoCerrado, cerrar: cerrarAviso },
  // El sincronizador de la app (lo pasa ui.js): muestra el aviso de cambios sin sincronizar.
  sincronizador = null,
  // Aviso breve tras eliminar y retraso del indicador de carga (ui-feedback).
  avisar = mostrarAviso,
  retrasoCarga,
  // Número de productos por comprar para la pestaña «Compra · N» (lista-compra).
  contarPendientes,
} = {}) {
  const pestanasInicio = crearPestanasInicio({ actual: 'caducidades', contarPendientes });
  // Cada filtro muestra su número de productos: "Caducados · 3".
  const contadores = {};
  const pestanas = FILTROS.map(({ clave, texto }) => el('button', {
    type: 'button',
    role: 'tab',
    id: `filtro-${clave}`,
    class: 'pestana',
    'aria-controls': 'listado-panel',
    onClick: () => elegirFiltro(clave),
  },
  el('span', { class: 'pestana__nombre', text: texto }),
  el('span', { class: 'pestana__separador', 'aria-hidden': 'true', text: ' · ' }),
  contadores[clave] = el('span', { class: 'pestana__contador', text: '0' }),
  ));
  const barraFiltros = el('div', { class: 'pestanas', role: 'tablist', 'aria-label': 'Filtrar productos' }, pestanas);
  // Búsqueda por nombre: filtra al escribir, sin releer el almacenamiento. El texto no se
  // conserva al salir del Listado (el filtro sí).
  const campoBusqueda = el('input', {
    type: 'search',
    class: 'buscador__campo',
    placeholder: 'Buscar producto',
    'aria-label': 'Buscar producto',
    autocomplete: 'off',
    enterkeyhint: 'search',
  });
  campoBusqueda.addEventListener('input', () => pintar());
  const zonaBusqueda = el('label', { class: 'buscador listado__buscador' }, icono(ICONOS.buscar), campoBusqueda);
  const botonSeleccionar = el('button', {
    type: 'button', class: 'listado__seleccionar', text: 'Seleccionar', hidden: true, onClick: () => entrarEnSeleccion(),
  });
  const contenido = el('div', { id: 'listado-panel', class: 'listado__contenido', role: 'tabpanel', 'aria-busy': 'true' });
  const aviso = el('p', { class: 'listado__aviso', role: 'alert', hidden: true });
  const avisoCaducidad = crearAvisoCaducidad({
    alElegirFiltro: (clave) => elegirFiltro(clave),
    alCerrar: () => {
      avisos.cerrar();
      pintar();
    },
  });
  const botonAnadir = el('button', { type: 'button', class: 'fab', 'aria-haspopup': 'dialog', onClick: abrirMenuAnadir },
    icono(ICONOS.mas), el('span', { class: 'fab__texto', text: 'Añadir' }));
  // Barra del modo selección. El error va en ella: arriba no se vería con la lista desplazada.
  const errorSeleccion = el('p', { class: 'seleccion__error', role: 'alert', hidden: true });
  const estadoSeleccion = el('span', { class: 'solo-lectores', role: 'status' });
  const botonCancelar = el('button', {
    type: 'button', class: 'btn btn--secundario seleccion__cancelar', text: 'Cancelar', onClick: () => { if (!eliminando) salirDeSeleccion(); },
  });
  const botonEliminar = el('button', {
    type: 'button', class: 'btn btn--peligro seleccion__eliminar', onClick: () => eliminarSeleccionados(),
  });
  const barra = el('div', { class: 'seleccion__barra', role: 'group', 'aria-label': 'Selección', hidden: true },
    errorSeleccion, estadoSeleccion,
    el('div', { class: 'seleccion__acciones' }, botonCancelar, botonEliminar));
  const elemento = el('section', { class: 'listado' },
    pestanasInicio.elemento,
    el('div', { class: 'listado__controles' }, zonaBusqueda, botonSeleccionar),
    barraFiltros,
    sincronizador && crearAvisoSincronizacion({ sincronizador }).elemento,
    avisoCaducidad.elemento,
    aviso,
    contenido,
    botonAnadir,
    barra,
  );
  // Acceso a Ajustes en la cabecera, detrás del estado de sincronización (app-navigation).
  const accionCabecera = crearAccesoAjustes();

  let productos = [];
  let estado = 'cargando'; // 'cargando' | 'listo' | 'error'
  const deslizador = activarDeslizar(contenido);
  activarPulsacionLarga(contenido, { selector: 'a.fila-producto', alPulsar: entrarPulsando });

  // ---------- Modo selección (product-list, "Modo selección") ----------

  let seleccionando = false;
  let seleccion = new Set(); // ids marcados: siempre a la vista
  let eliminando = false; // desde que se pide la confirmación hasta que termina la baja
  let cerrarCapa = null;
  let filasSeleccion = new Map(); // id → casilla
  let gruposSeleccion = []; // { ids, titulo, boton } de cada sección

  // Con el botón Seleccionar, sin nada marcado; al mantener pulsado, con ese producto.
  function entrarEnSeleccion(idMarcado = null) {
    deslizador.cerrar();
    aviso.hidden = true;
    seleccionando = true;
    seleccion = new Set(idMarcado === null ? [] : [idMarcado]);
    cerrarCapa = abrirCapa(salirDeSeleccion);
    pintar();
    (filasSeleccion.get(idMarcado) ?? botonCancelar).focus({ preventScroll: true });
  }

  // Al entrar crecen las cabeceras de sección: la fila se deja bajo el dedo.
  function entrarPulsando(enlace) {
    const { id } = enlace.dataset;
    const antes = enlace.getBoundingClientRect().top;
    entrarEnSeleccion(id);
    const casilla = filasSeleccion.get(id);
    if (casilla) window.scrollBy(0, casilla.getBoundingClientRect().top - antes);
  }

  // Con Cancelar, con Atrás o al terminar de eliminar.
  function salirDeSeleccion() {
    if (!seleccionando) return;
    seleccionando = false;
    seleccion = new Set();
    errorSeleccion.hidden = true;
    pintar();
    (productos.length > 0 ? botonSeleccionar : botonAnadir).focus({ preventScroll: true });
    cerrarCapa();
  }

  // Marcar solo actualiza casillas, botones y barra: repintar la lista perdería el foco.
  function cambiarSeleccion(nueva) {
    if (eliminando) return;
    seleccion = nueva;
    errorSeleccion.hidden = true;
    actualizarSeleccion();
  }

  function actualizarSeleccion() {
    elemento.classList.toggle('listado--seleccion', seleccionando);
    barra.hidden = !seleccionando;
    for (const [id, casilla] of filasSeleccion) casilla.setAttribute('aria-checked', String(seleccion.has(id)));
    for (const { ids, titulo, boton } of gruposSeleccion) {
      const accion = grupoCompleto(seleccion, ids) ? 'Ninguno' : 'Todos';
      boton.textContent = accion;
      boton.setAttribute('aria-label', `${accion}: ${titulo}`);
    }
    const n = seleccion.size;
    botonEliminar.textContent = `Eliminar (${n})`;
    botonEliminar.disabled = n === 0;
    const estadoTexto = seleccionando ? `${n} ${n === 1 ? 'seleccionado' : 'seleccionados'}` : '';
    if (estadoSeleccion.textContent !== estadoTexto) estadoSeleccion.textContent = estadoTexto;
  }

  async function eliminarSeleccionados() {
    if (eliminando || seleccion.size === 0) return;
    eliminando = true;
    const ids = [...seleccion];
    const uno = ids.length === 1;
    try {
      const aceptado = await confirmar({
        titulo: uno
          ? `¿Eliminar «${productos.find((p) => p.id === ids[0]).nombre}»?`
          : `¿Eliminar ${ids.length} productos?`,
        mensaje: uno ? 'Dejará de aparecer en la lista.' : 'Dejarán de aparecer en la lista.',
        aceptar: 'Eliminar',
        peligro: true,
      });
      if (!aceptado) return;
      errorSeleccion.hidden = true;
      elemento.classList.add('listado--eliminando');
      await eliminarVarios(ids);
      productos = productos.filter((p) => !ids.includes(p.id));
      avisar(uno ? 'Producto eliminado' : `${ids.length} productos eliminados`);
      // Si mientras tanto se salió con Atrás, solo falta repintar.
      if (seleccionando) salirDeSeleccion();
      else pintar();
    } catch (error) {
      console.error('No se pudieron eliminar los productos:', error);
      const zona = seleccionando ? errorSeleccion : aviso;
      zona.textContent = 'No se pudieron eliminar los productos. Inténtalo de nuevo.';
      zona.hidden = false;
      if (seleccionando) botonEliminar.focus({ preventScroll: true });
    } finally {
      eliminando = false;
      elemento.classList.remove('listado--eliminando');
    }
  }

  // Eliminar desde una tarjeta abierta: confirmar y quitarla de la lista sin salir.
  async function eliminarDesdeLista(producto) {
    const eliminarlo = await confirmar({
      titulo: `¿Eliminar «${producto.nombre}»?`,
      mensaje: 'Dejará de aparecer en la lista.',
      aceptar: 'Eliminar',
      peligro: true,
    });
    if (!eliminarlo) {
      deslizador.cerrar();
      return;
    }
    try {
      await eliminar(producto.id);
      avisar('Producto eliminado');
      aviso.hidden = true;
      productos = productos.filter((p) => p.id !== producto.id);
      pintar();
    } catch (error) {
      console.error('No se pudo eliminar el producto:', error);
      aviso.textContent = 'No se pudo eliminar el producto. Inténtalo de nuevo.';
      aviso.hidden = false;
      deslizador.cerrar();
    }
  }

  function marcarPestanas() {
    FILTROS.forEach(({ clave }, i) => {
      const activa = clave === filtroActivo;
      // Todas enfocables con Tab (no hay navegación con flechas).
      pestanas[i].setAttribute('aria-selected', String(activa));
    });
    contenido.setAttribute('aria-labelledby', `filtro-${filtroActivo}`);
  }

  // Cambiar de filtro solo vuelve a pintar: no relee el almacenamiento.
  function elegirFiltro(clave) {
    filtroActivo = clave;
    pintar();
  }

  function pintar() {
    filasSeleccion = new Map();
    gruposSeleccion = [];
    pintarLista();
    actualizarSeleccion();
  }

  function pintarLista() {
    const ahora = hoy();
    marcarPestanas();
    // El aviso se calcula con los mismos productos y la misma fecha que la lista.
    avisoCaducidad.actualizar(avisos.activado() && !avisos.cerrado() ? resumirUrgentes(productos, ahora) : null);
    vaciar(contenido);
    // Sin ningún producto no hay nada que filtrar ni buscar: se ocultan los dos.
    barraFiltros.hidden = productos.length === 0;
    zonaBusqueda.hidden = productos.length === 0;
    botonSeleccionar.hidden = productos.length === 0 || seleccionando;
    if (productos.length === 0) {
      contenido.append(estadoVacio('Todavía no hay productos', 'Pulsa «Añadir» para guardar el primero'));
      return;
    }
    // Los contadores cuentan todos los productos: no dependen de la búsqueda.
    const cuenta = contarPorFiltro(productos, ahora);
    for (const [clave, contador] of Object.entries(contadores)) contador.textContent = String(cuenta[clave]);
    const busqueda = campoBusqueda.value;
    const visibles = buscarPorNombre(filtrarPorEstado(productos, filtroActivo, ahora), busqueda);
    // Lo que deja de verse se desmarca: nunca se elimina nada que no esté a la vista.
    seleccion = soloVisibles(seleccion, visibles.map((p) => p.id));
    if (visibles.length === 0) {
      contenido.append(estadoVacio(busqueda.trim()
        ? `Ningún producto coincide con «${busqueda.trim()}»`
        : SIN_RESULTADOS[filtroActivo]));
      return;
    }
    // Con un filtro activo queda una sola sección, con su cabecera.
    contenido.append(...agruparPorSeccion(visibles, ahora).map(({ clave, titulo, productos: deLaSeccion }) => {
      const idTitulo = `seccion-${clave}`;
      const cabecera = el('h2', { class: 'listado__seccion-cabecera', id: idTitulo },
        el('span', { class: 'listado__seccion-titulo', text: titulo }),
        el('span', { class: 'listado__seccion-contador', text: String(deLaSeccion.length) }),
      );
      return el('section', { class: `listado__seccion listado__seccion--${clave}`, 'aria-labelledby': idTitulo },
        seleccionando
          ? el('div', { class: 'listado__seccion-fila' }, cabecera, botonDeSeccion(titulo, deLaSeccion))
          : cabecera,
        el('ul', { class: 'lista-productos' }, deLaSeccion.map((producto) => (seleccionando
          ? filaDeSeleccion(producto, ahora)
          : fila(producto, ahora, eliminarDesdeLista, obtenerFoto)))),
      );
    }));
  }

  // Marca o desmarca todos los productos visibles de la sección; el texto lo pone
  // actualizarSeleccion.
  function botonDeSeccion(titulo, deLaSeccion) {
    const ids = deLaSeccion.map((p) => p.id);
    const boton = el('button', {
      type: 'button', class: 'listado__seccion-todos', onClick: () => cambiarSeleccion(alternarGrupo(seleccion, ids)),
    });
    gruposSeleccion.push({ ids, titulo, boton });
    return boton;
  }

  function filaDeSeleccion(producto, ahora) {
    const casilla = filaSeleccionable(producto, ahora, (id) => cambiarSeleccion(alternar(seleccion, id)), obtenerFoto);
    filasSeleccion.set(producto.id, casilla);
    return el('li', {}, casilla);
  }

  function pintarError() {
    barraFiltros.hidden = true;
    zonaBusqueda.hidden = true;
    botonSeleccionar.hidden = true;
    avisoCaducidad.actualizar(null);
    vaciar(contenido);
    contenido.append(el('div', { class: 'listado__error', role: 'alert' },
      el('p', { class: 'listado__error-titulo', text: 'No se pudieron cargar los productos' }),
      el('p', { class: 'listado__vacio-texto', text: 'Comprueba que el navegador permite guardar datos y vuelve a intentarlo.' }),
      el('button', { type: 'button', class: 'btn btn--secundario', text: 'Reintentar', onClick: cargar }),
    ));
  }

  async function cargar() {
    estado = 'cargando';
    contenido.setAttribute('aria-busy', 'true');
    try {
      productos = await conIndicadorDeCarga(contenido, listar(), { retraso: retrasoCarga });
      estado = 'listo';
      pintar();
    } catch (error) {
      console.error('No se pudieron cargar los productos:', error);
      estado = 'error';
      pintarError();
    } finally {
      contenido.removeAttribute('aria-busy');
    }
  }

  // Al volver a primer plano (p. ej. al día siguiente) se recalculan días, urgencia y
  // filtros con un "hoy" nuevo, sin releer el almacenamiento. El listener se quita la
  // primera vez que llega con la sección ya fuera del documento (design.md §9).
  const escucha = new AbortController();
  document.addEventListener('visibilitychange', () => {
    if (!elemento.isConnected) {
      escucha.abort();
      return;
    }
    if (document.visibilityState === 'visible' && estado === 'listo') pintar();
  }, { signal: escucha.signal });

  marcarPestanas();
  return { elemento, cargado: Promise.all([cargar(), pestanasInicio.cargado]).then(() => {}), accionCabecera };
}
