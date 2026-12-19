// Pregunta diaria por los productos caducados, en la página Hoy, y lo conservado en este
// móvil. Spec: expiry-alerts. Necesita el DOM: se prueba en
// tests/navegador/pregunta-caducados.test.js. No importa ui.js, auth.js ni config.js.

import { eliminarProductos, obtenerFoto as obtenerFotoGuardada } from './storage.js';
import { diasRestantes, esIdProducto, fechaLocal, ordenarPorCaducidad, textoRelativo } from './productos.js';
import { alternar } from './seleccion.js';
import { confirmar as confirmarDialogo } from './dialogo.js';
import { mostrarAviso } from './feedback.js';
import { pintarFoto } from './fotos-reales.js';
import { ICONOS } from './iconos.js';
import { el, icono } from './utils.js';

const CLAVE = 'caducidades.conservados';
const VISIBLES_MAX = 4;

// ---------- Lo conservado ----------

// { leer(hoy), guardar(ids, hoy) }, guardado en localStorage como {"fecha", "ids"}. Solo vale
// para su día: al siguiente, leer() da un conjunto vacío y se vuelve a preguntar. Si el
// almacenamiento no está disponible, lo recuerda en memoria y nunca lanza.
export function memoriaConservados({ clave = CLAVE, almacenamiento = () => window.localStorage } = {}) {
  let enMemoria = null;

  function leerGuardado() {
    try {
      return JSON.parse(almacenamiento().getItem(clave));
    } catch {
      return null;
    }
  }

  return {
    leer(hoy) {
      const datos = enMemoria ?? leerGuardado();
      if (datos?.fecha !== fechaLocal(hoy) || !Array.isArray(datos.ids)) return new Set();
      return new Set(datos.ids.filter(esIdProducto));
    },
    guardar(ids, hoy) {
      enMemoria = { fecha: fechaLocal(hoy), ids: [...ids] };
      try {
        almacenamiento().setItem(clave, JSON.stringify(enMemoria));
      } catch {
        // Sin almacenamiento: vale con la memoria mientras la app esté abierta.
      }
    },
  };
}

// La que usa la app.
export const conservadosPorDefecto = memoriaConservados();

// ---------- El bloque de Hoy ----------

const textoTitulo = (n) => (n === 1 ? '1 producto caducado. ¿Lo eliminamos?' : `${n} caducados. ¿Los eliminamos?`);
const textoConservados = (n) => `${n === 1 ? '1 caducado conservado' : `${n} caducados conservados`}. Mañana vuelvo a preguntar.`;

// Devuelve { elemento, actualizar(productos, ahora) }; con `productos` a null se oculta.
// `alEliminar(ids)` avisa de los ya eliminados, y `alTerminar()`, de que no queda nada en
// el bloque que pueda recibir el foco.
export function crearPreguntaCaducados({
  conservados = conservadosPorDefecto,
  eliminar = eliminarProductos,
  confirmar = confirmarDialogo,
  avisar = mostrarAviso,
  obtenerFoto = obtenerFotoGuardada,
  alEliminar = () => {},
  alTerminar = () => {},
} = {}) {
  let productos = [];
  let hoy = new Date();
  let caducados = []; // todos, los más antiguos primero
  let preguntados = []; // por los que falta responder hoy
  // Se guardan los desmarcados: lo que aparece después sale marcado.
  let desmarcados = new Set();
  let verTodos = false;
  let ocupada = false; // desde que se pide la confirmación hasta que termina la baja
  let casillas = new Map(); // id → casilla

  const titulo = el('h2', { class: 'pregunta__titulo', id: 'pregunta-titulo', tabindex: '-1' });
  const lista = el('ul', { class: 'lista-productos pregunta__lista' });
  const botonVerMas = el('button', { type: 'button', class: 'pregunta__ver-mas', onClick: mostrarTodos });
  const error = el('p', { class: 'pregunta__error', role: 'alert', hidden: true });
  const botonEliminar = el('button', { type: 'button', class: 'btn btn--peligro', onClick: eliminarMarcados });
  const bloque = el('section', { class: 'pregunta__bloque', 'aria-labelledby': 'pregunta-titulo', hidden: true },
    el('div', { class: 'pregunta__cabecera' },
      titulo,
      el('p', { class: 'pregunta__ayuda', text: 'Desmarca lo que aún quieras conservar' })),
    lista, botonVerMas, error,
    el('div', { class: 'pregunta__acciones' },
      el('button', { type: 'button', class: 'btn btn--secundario', text: 'Los conservo', onClick: conservarTodos }),
      botonEliminar));

  const textoLinea = el('p', { class: 'pregunta__conservados-texto' });
  const botonRevisar = el('button', { type: 'button', class: 'pregunta__revisar', text: 'Revisar', onClick: revisar });
  const linea = el('div', { class: 'pregunta__conservados', hidden: true }, textoLinea, botonRevisar);
  const elemento = el('div', { class: 'pregunta', hidden: true }, bloque, linea);

  const visibles = () => (verTodos ? preguntados : preguntados.slice(0, VISIBLES_MAX));
  const marcados = () => visibles().filter((p) => !desmarcados.has(p.id));

  function fila(producto) {
    const foto = el('span', { class: 'fila-producto__foto' });
    pintarFoto(foto, producto, { obtenerFoto, ancho: 44, alto: 44 });
    const casilla = el('button', {
      type: 'button', role: 'checkbox', class: 'pregunta__fila', onClick: () => cambiar(producto.id),
    },
    el('span', { class: 'casilla', 'aria-hidden': 'true' }, icono(ICONOS.check)),
    foto,
    el('span', { class: 'pregunta__nombre', text: producto.nombre }),
    el('span', { class: 'pregunta__cuando', text: textoRelativo(diasRestantes(producto.fechaCaducidad, hoy)) }));
    casillas.set(producto.id, casilla);
    return el('li', {}, casilla);
  }

  // Marcar solo actualiza las casillas y el botón: repintar la lista perdería el foco.
  function pintarMarcas() {
    for (const [id, casilla] of casillas) casilla.setAttribute('aria-checked', String(!desmarcados.has(id)));
    const n = marcados().length;
    botonEliminar.textContent = `Eliminar (${n})`;
    botonEliminar.disabled = n === 0;
  }

  function pintar() {
    const guardados = conservados.leer(hoy);
    caducados = ordenarPorCaducidad(productos.filter((p) => !p.eliminado && diasRestantes(p.fechaCaducidad, hoy) < 0));
    preguntados = caducados.filter((p) => !guardados.has(p.id));
    const enfocada = [...casillas].find(([, casilla]) => casilla === document.activeElement)?.[0];
    casillas = new Map();

    const pregunta = preguntados.length > 0;
    elemento.hidden = caducados.length === 0;
    bloque.hidden = !pregunta;
    linea.hidden = pregunta || caducados.length === 0;
    textoLinea.textContent = linea.hidden ? '' : textoConservados(caducados.length);
    titulo.textContent = pregunta ? textoTitulo(preguntados.length) : '';
    lista.replaceChildren(...visibles().map(fila));
    const ocultos = preguntados.length - visibles().length;
    botonVerMas.hidden = ocultos === 0;
    botonVerMas.textContent = ocultos === 1 ? 'Ver 1 más' : `Ver los ${ocultos} demás`;
    pintarMarcas();
    casillas.get(enfocada)?.focus({ preventScroll: true });
  }

  // El botón pulsado puede haber desaparecido: el foco pasa a lo que queda.
  function recolocarFoco() {
    if (!bloque.hidden) titulo.focus({ preventScroll: true });
    else if (!linea.hidden) botonRevisar.focus({ preventScroll: true });
    else alTerminar();
  }

  function cambiar(id) {
    if (ocupada) return;
    desmarcados = alternar(desmarcados, id);
    error.hidden = true;
    pintarMarcas();
  }

  function mostrarTodos() {
    if (ocupada) return;
    const primero = preguntados[VISIBLES_MAX].id;
    verTodos = true;
    pintar();
    casillas.get(primero).focus({ preventScroll: true });
  }

  function conservar(ids) {
    conservados.guardar([...conservados.leer(hoy), ...ids], hoy);
  }

  function reiniciar() {
    desmarcados = new Set();
    verTodos = false;
    error.hidden = true;
  }

  function conservarTodos() {
    if (ocupada) return;
    conservar(preguntados.map((p) => p.id));
    reiniciar();
    pintar();
    recolocarFoco();
  }

  // Vuelve a quedar todo por responder.
  function revisar() {
    conservados.guardar([], hoy);
    pintar();
    recolocarFoco();
  }

  async function eliminarMarcados() {
    const elegidos = marcados();
    if (ocupada || elegidos.length === 0) return;
    ocupada = true;
    const ids = elegidos.map((p) => p.id);
    const sinMarcar = visibles().map((p) => p.id).filter((id) => desmarcados.has(id));
    const uno = ids.length === 1;
    let hecho = false;
    try {
      const aceptado = await confirmar({
        titulo: uno ? `¿Eliminar «${elegidos[0].nombre}»?` : `¿Eliminar ${ids.length} productos?`,
        mensaje: uno ? 'Dejará de aparecer en la lista.' : 'Dejarán de aparecer en la lista.',
        aceptar: 'Eliminar',
        peligro: true,
      });
      if (!aceptado) return;
      error.hidden = true;
      bloque.classList.add('pregunta__bloque--eliminando');
      await eliminar(ids);
      hecho = true;
    } catch (fallo) {
      console.error('No se pudieron eliminar los productos:', fallo);
      error.textContent = 'No se pudieron eliminar los productos. Inténtalo de nuevo.';
      error.hidden = false;
    } finally {
      ocupada = false;
      bloque.classList.remove('pregunta__bloque--eliminando');
      if (!hecho) pintar(); // lo que haya llegado mientras tanto
    }
    if (!hecho) return;
    avisar(uno ? 'Producto eliminado' : `${ids.length} productos eliminados`);
    conservar(sinMarcar);
    reiniciar();
    productos = productos.filter((p) => !ids.includes(p.id));
    alEliminar(ids);
    pintar();
    if (elemento.isConnected) recolocarFoco();
  }

  // Si se está confirmando o eliminando, lo nuevo se pinta al terminar: la pregunta no
  // cambia debajo de la confirmación.
  function actualizar(nuevos, ahora) {
    productos = nuevos ?? [];
    hoy = ahora;
    if (!ocupada) pintar();
  }

  return { elemento, actualizar };
}
