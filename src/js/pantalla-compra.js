// Pantalla Compra: la lista de la compra compartida. Spec: openspec/specs/shopping-list.
// No importa ui.js, auth.js ni config.js: recibe la sesión y el sincronizador, y se prueba
// en tests/navegador/pantalla-compra.test.js.

import { listarCompra, guardarArticulo, borrarArticulos, ErrorLimiteCompra } from './storage.js';
import { validarArticulo, nuevoArticulo, comprar, devolver, reanadir, separar, buscarRepetido, autor } from './compra.js';
import { COMPRA_NOMBRE_MAX, COMPRA_CANTIDAD_MAX } from './constantes.js';
import { mostrarAviso } from './feedback.js';
import { activarDeslizar } from './deslizar.js';
import { crearPestanasInicio, crearAccesoAjustes } from './pestanas-inicio.js';
import { confirmar as confirmarDialogo } from './dialogo.js';
import { ICONOS } from './iconos.js';
import { el, icono } from './utils.js';

export const MENSAJES_COMPRA = Object.freeze({
  repetido: 'Ya está en la lista',
  eliminado: 'Eliminado de la lista',
  llena: 'La lista de la compra está llena. Vacía lo comprado.',
  guardar: 'No se pudo guardar el cambio. Inténtalo de nuevo.',
  cargar: 'No se pudo cargar la lista de la compra.',
});

// Crea la pantalla. Devuelve { elemento, cargado, ocupado, accionCabecera }: `cargado` es la promesa de la
// primera lectura y `ocupado()` la de la última operación pendiente (para las pruebas).
export function crearPantallaCompra({
  almacen = { listarCompra, guardarArticulo, borrarArticulos },
  sesion = null,
  ahora = () => new Date(),
  confirmar = confirmarDialogo,
  avisar = mostrarAviso,
  // El sincronizador de la app (lo pasa ui.js): al terminar una sincronización se relee.
  sincronizador = null,
} = {}) {
  // La pestaña «Compra · N» la actualiza la propia pantalla: no lee el almacén aparte.
  const pestanasInicio = crearPestanasInicio({ actual: 'compra', contarPendientes: null });
  const campoNombre = el('input', {
    name: 'nombre', class: 'compra__nombre', placeholder: 'Añadir algo…', 'aria-label': 'Qué hay que comprar',
    autocomplete: 'off', enterkeyhint: 'done', maxlength: String(COMPRA_NOMBRE_MAX),
  });
  const campoCantidad = el('input', {
    name: 'cantidad', class: 'compra__cantidad', placeholder: 'Cantidad', 'aria-label': 'Cantidad (opcional)',
    autocomplete: 'off', enterkeyhint: 'done', maxlength: String(COMPRA_CANTIDAD_MAX),
  });
  const formulario = el('form', { class: 'compra__form', novalidate: true },
    campoNombre,
    campoCantidad,
    el('button', { type: 'submit', class: 'compra__anadir', 'aria-label': 'Añadir' }, icono(ICONOS.mas)),
  );
  const aviso = el('p', { class: 'compra__aviso', role: 'alert', hidden: true });
  const contenido = el('div', { class: 'compra__contenido' });
  const elemento = el('section', { class: 'compra' }, pestanasInicio.elemento, formulario, aviso, contenido);

  let lista = [];
  let trabajo = Promise.resolve();
  const deslizador = activarDeslizar(contenido);

  // Las operaciones van en fila: nunca se pisan dos guardados de la misma pantalla.
  function enFila(operacion) {
    trabajo = trabajo.then(operacion).catch((error) => console.error('Error en la lista de la compra:', error));
    return trabajo;
  }

  function mostrarError(texto) {
    aviso.textContent = texto;
    aviso.hidden = false;
  }

  function ocultarError() {
    aviso.hidden = true;
  }

  // ---------- Pintar ----------

  function fila(articulo) {
    const comprado = Boolean(articulo.comprado);
    return el('li', {}, el('div', { class: 'tarjeta-deslizable' },
      // Solo se alcanza con el gesto, como en el Listado.
      el('button', {
        type: 'button', class: 'tarjeta__eliminar', tabindex: '-1', 'aria-hidden': 'true',
        onClick: () => enFila(() => borrar(articulo)),
      }, icono(ICONOS.eliminar), el('span', { text: 'Eliminar' })),
      el('button', {
        type: 'button',
        role: 'checkbox',
        'aria-checked': String(comprado),
        'data-id': articulo.id,
        // `tarjeta` es lo que mueve deslizar.js.
        class: `tarjeta articulo${comprado ? ' articulo--comprado' : ''}`,
        onClick: (evento) => {
          // El clic que sigue a un gesto de deslizar no marca la fila.
          if (evento.defaultPrevented) return;
          enFila(() => alternar(articulo.id));
        },
      },
      el('span', { class: 'articulo__casilla', 'aria-hidden': 'true' }, comprado && icono(ICONOS.check)),
      el('span', { class: 'articulo__cuerpo' },
        el('span', { class: 'articulo__nombre', text: articulo.nombre }),
        !comprado && el('span', { class: 'articulo__autor', text: `Añadido por ${autor(articulo.anadidoPor, sesion)}` }),
      ),
      articulo.cantidad !== '' && el('span', { class: 'articulo__cantidad', text: articulo.cantidad }),
      )));
  }

  function seccion(clave, titulo, articulos, accion = null) {
    const id = `compra-${clave}`;
    return el('section', { class: `compra__seccion compra__seccion--${clave}`, 'aria-labelledby': id },
      el('div', { class: 'compra__seccion-cabecera' },
        el('h2', { class: 'listado__seccion-cabecera compra__seccion-titulo', id },
          el('span', { text: titulo }),
          el('span', { text: ' · ' }),
          el('span', { class: 'listado__seccion-contador', text: String(articulos.length) }),
        ),
        accion,
      ),
      el('ul', { class: 'lista-productos compra__lista' }, articulos.map(fila)),
    );
  }

  function pintar() {
    const enfocada = document.activeElement?.closest?.('.articulo')?.dataset.id ?? null;
    const { porComprar, comprados } = separar(lista);
    pestanasInicio.actualizar(porComprar.length);
    if (porComprar.length === 0 && comprados.length === 0) {
      contenido.replaceChildren(el('div', { class: 'listado__vacio compra__vacio' },
        icono(ICONOS.vacio),
        el('p', { class: 'listado__vacio-titulo', text: 'La lista está vacía' }),
        el('p', { class: 'listado__vacio-texto', text: 'Añade lo que haga falta comprar' }),
      ));
      return;
    }
    contenido.replaceChildren(...[
      porComprar.length > 0 && seccion('pendientes', 'Por comprar', porComprar),
      comprados.length > 0 && seccion('comprados', 'Comprado', comprados,
        el('button', { type: 'button', class: 'compra__vaciar', text: 'Vaciar', onClick: () => enFila(vaciar) })),
    ].filter(Boolean));
    // Un toque con el teclado vuelve a pintar la fila: el foco la sigue.
    if (enfocada) contenido.querySelector(`.articulo[data-id="${CSS.escape(enfocada)}"]`)?.focus();
  }

  // ---------- Acciones ----------

  // Guarda `nuevo` y lo pone en la lista; si falla, la lista se queda como estaba.
  async function guardarCambio(nuevo) {
    const anterior = lista;
    lista = [...lista.filter((a) => a.id !== nuevo.id), nuevo];
    pintar();
    try {
      await almacen.guardarArticulo(nuevo);
      ocultarError();
      return true;
    } catch (error) {
      console.error('No se pudo guardar en la lista de la compra:', error);
      lista = anterior;
      pintar();
      mostrarError(error instanceof ErrorLimiteCompra ? MENSAJES_COMPRA.llena : MENSAJES_COMPRA.guardar);
      return false;
    }
  }

  async function anadir() {
    const nombre = campoNombre.value;
    const cantidad = campoCantidad.value;
    if (Object.keys(validarArticulo({ nombre, cantidad })).length > 0) {
      campoNombre.focus();
      return;
    }
    const repetido = buscarRepetido(nombre, lista);
    if (repetido && !repetido.comprado) {
      avisar(MENSAJES_COMPRA.repetido);
      return;
    }
    const articulo = repetido
      ? reanadir(repetido.articulo, { cantidad }, sesion, ahora())
      : nuevoArticulo({ nombre, cantidad }, sesion, ahora());
    if (!(await guardarCambio(articulo))) return;
    formulario.reset();
    campoNombre.focus();
  }

  async function alternar(id) {
    const articulo = lista.find((a) => a.id === id);
    if (!articulo) return;
    await guardarCambio(articulo.comprado ? devolver(articulo, ahora()) : comprar(articulo, ahora()));
  }

  async function quitar(ids) {
    const anterior = lista;
    lista = lista.filter((a) => !ids.includes(a.id));
    pintar();
    try {
      await almacen.borrarArticulos(ids);
      ocultarError();
      return true;
    } catch (error) {
      console.error('No se pudo borrar de la lista de la compra:', error);
      lista = anterior;
      pintar();
      mostrarError(MENSAJES_COMPRA.guardar);
      return false;
    }
  }

  async function borrar(articulo) {
    deslizador.cerrar();
    if (await quitar([articulo.id])) avisar(MENSAJES_COMPRA.eliminado);
  }

  async function vaciar() {
    const { comprados } = separar(lista);
    if (comprados.length === 0) return;
    const aceptado = await confirmar({
      titulo: '¿Vaciar lo comprado?',
      mensaje: comprados.length === 1 ? 'Se quitará 1 producto de la lista.' : `Se quitarán ${comprados.length} productos de la lista.`,
      aceptar: 'Vaciar',
      peligro: true,
    });
    if (aceptado) await quitar(comprados.map((a) => a.id));
  }

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    enFila(anadir);
  });

  // ---------- Carga y sincronización ----------

  async function cargar() {
    try {
      lista = await almacen.listarCompra();
      pintar();
    } catch (error) {
      console.error('No se pudo cargar la lista de la compra:', error);
      mostrarError(MENSAJES_COMPRA.cargar);
    }
  }

  if (sincronizador) {
    let fase = sincronizador.estado?.().fase ?? null;
    const dejar = sincronizador.suscribir((estado) => {
      if (!elemento.isConnected) {
        dejar();
        return;
      }
      const terminada = fase === 'sincronizando' && estado.fase !== 'sincronizando';
      fase = estado.fase;
      if (terminada) enFila(cargar);
    });
  }

  const cargado = enFila(cargar);
  return { elemento, cargado, ocupado: () => trabajo, accionCabecera: crearAccesoAjustes() };
}
