// Almacenamiento local de productos en IndexedDB, disponible sin conexión.
// Spec: openspec/specs/product-storage. Importa solo módulos sin datos sensibles
// (nunca config.js), para poder probarse sin config.local.js.

import {
  ErrorValidacion, aplicarCambios, esIdProducto, marcarEliminado, nuevoProducto, ordenarPorCaducidad,
} from './productos.js';
import { idPlazo, nuevoPlazo } from './aprendidos.js';
import { validarArticulo } from './compra.js';
import { fusionar } from './sincronizacion.js';
import { PRODUCTOS_MAX, PLAZOS_MAX, COMPRA_MAX } from './constantes.js';

const VERSION = 4;
const ALMACEN = 'productos';
const ALMACEN_FOTOS = 'fotos'; // fotos reales { nombre, blob, subida, creada } (v2)
const ALMACEN_PLAZOS = 'plazos'; // plazos aprendidos (v3)
const ALMACEN_COMPRA = 'compra'; // lista de la compra (v4)

let nombreBaseDeDatos = 'caducidades';
let conexion = null; // Promise<IDBDatabase> de la conexión abierta (o abriéndose)
let baseDeDatosAbierta = null; // IDBDatabase, para poder cerrarla de forma síncrona
let persistenciaPedida = false;

export class ErrorAlmacenamiento extends Error {
  constructor(mensaje, causa) {
    super(mensaje);
    this.name = 'ErrorAlmacenamiento';
    this.causa = causa;
  }
}

// El dispositivo ya tiene PRODUCTOS_MAX productos (bajas sin purgar incluidas).
export class ErrorLimiteProductos extends Error {
  constructor() {
    super(`No se pueden guardar más de ${PRODUCTOS_MAX} productos`);
    this.name = 'ErrorLimiteProductos';
  }
}

// El dispositivo ya tiene PLAZOS_MAX plazos (bajas sin purgar incluidas).
export class ErrorLimitePlazos extends Error {
  constructor() {
    super(`No se pueden guardar más de ${PLAZOS_MAX} plazos`);
    this.name = 'ErrorLimitePlazos';
  }
}

// El dispositivo ya tiene COMPRA_MAX artículos de la compra (bajas sin purgar incluidas).
export class ErrorLimiteCompra extends Error {
  constructor() {
    super(`No se pueden guardar más de ${COMPRA_MAX} artículos de la compra`);
    this.name = 'ErrorLimiteCompra';
  }
}

export class ErrorNoEncontrado extends Error {
  constructor(id) {
    super('El producto no existe');
    this.name = 'ErrorNoEncontrado';
    this.id = id;
  }
}

// Cierra la conexión actual y hace que las siguientes operaciones usen `nombre`.
// Solo para las pruebas (base de datos 'caducidades-pruebas'); la app no la llama.
export function usarBaseDeDatos(nombre) {
  baseDeDatosAbierta?.close();
  baseDeDatosAbierta = null;
  conexion = null;
  nombreBaseDeDatos = nombre;
}

// ---------- Conexión ----------

// Cambios de esquema por versión: cada versión nueva añade su `case` sin `break`, para
// que una base de datos antigua aplique todos los pasos pendientes sin perder datos.
function migrar(bd, versionAnterior) {
  switch (versionAnterior) {
    case 0:
      bd.createObjectStore(ALMACEN, { keyPath: 'id' });
    // falls through
    case 1:
      bd.createObjectStore(ALMACEN_FOTOS, { keyPath: 'nombre' });
    // falls through
    case 2:
      bd.createObjectStore(ALMACEN_PLAZOS, { keyPath: 'id' });
    // falls through
    case 3:
      bd.createObjectStore(ALMACEN_COMPRA, { keyPath: 'id' });
    // falls through
    default:
  }
}

function pedirPersistencia() {
  if (persistenciaPedida) return;
  persistenciaPedida = true;
  // Mejora posible: reduce el riesgo de que el navegador borre los datos. No se espera.
  globalThis.navigator?.storage?.persist?.().catch(() => {});
}

function abrir() {
  if (conexion) return conexion;

  const intento = new Promise((resolver, rechazar) => {
    const peticion = indexedDB.open(nombreBaseDeDatos, VERSION); // puede lanzar: lo recoge la promesa
    peticion.onupgradeneeded = (evento) => migrar(peticion.result, evento.oldVersion);
    peticion.onsuccess = () => {
      const bd = peticion.result;
      // Otra pestaña con una versión nueva necesita actualizar: soltamos la conexión.
      bd.onversionchange = () => {
        bd.close();
        if (baseDeDatosAbierta === bd) {
          baseDeDatosAbierta = null;
          conexion = null;
        }
      };
      baseDeDatosAbierta = bd;
      resolver(bd);
    };
    peticion.onerror = () => rechazar(peticion.error);
  }).catch((causa) => {
    if (conexion === intento) conexion = null; // permite reintentar
    throw new ErrorAlmacenamiento('No se pudo abrir el almacenamiento local', causa);
  });

  conexion = intento;
  pedirPersistencia();
  return intento;
}

// ---------- Transacciones ----------

function peticion(solicitud) {
  return new Promise((resolver, rechazar) => {
    solicitud.onsuccess = () => resolver(solicitud.result);
    solicitud.onerror = () => rechazar(solicitud.error);
  });
}

function esErrorDeDominio(error) {
  return error instanceof ErrorNoEncontrado || error instanceof ErrorValidacion || error instanceof ErrorLimiteProductos
    || error instanceof ErrorLimitePlazos || error instanceof ErrorLimiteCompra;
}

// Ejecuta `operacion(almacen)` en una transacción y devuelve su resultado cuando la
// transacción se ha confirmado (oncomplete). Si la operación lanza, la transacción se
// aborta: los errores de dominio pasan tal cual y el resto se convierte en
// ErrorAlmacenamiento.
async function enTransaccion(modo, operacion, almacenes = ALMACEN) {
  const bd = await abrir();

  let transaccion;
  try {
    transaccion = bd.transaction(almacenes, modo);
  } catch (causa) {
    usarBaseDeDatos(nombreBaseDeDatos); // conexión cerrada o inválida: se reabrirá
    throw new ErrorAlmacenamiento('No se pudo acceder al almacenamiento local', causa);
  }

  const terminada = new Promise((resolver, rechazar) => {
    transaccion.oncomplete = () => resolver();
    transaccion.onabort = () => rechazar(transaccion.error);
  });
  terminada.catch(() => {}); // se gestiona abajo; evita avisos de promesa sin capturar

  let resultado;
  try {
    resultado = await operacion(transaccion.objectStore(almacenes));
  } catch (error) {
    try { transaccion.abort(); } catch { /* ya abortada */ }
    if (esErrorDeDominio(error)) throw error;
    throw new ErrorAlmacenamiento('Falló una operación del almacenamiento local', error);
  }

  try {
    await terminada;
  } catch (causa) {
    throw new ErrorAlmacenamiento('No se pudo guardar en el almacenamiento local', causa);
  }
  return resultado;
}

// ---------- API pública ----------

// Emite 'cambio' tras cada alta, actualización o baja confirmada, para que la
// sincronización marque cambios pendientes. Los guardados de la sincronización no avisan.
export const cambiosLocales = new EventTarget();

function avisarCambio() {
  cambiosLocales.dispatchEvent(new Event('cambio'));
}

// Productos no eliminados, ordenados por caducidad.
export async function listarProductos() {
  const todos = await enTransaccion('readonly', (almacen) => peticion(almacen.getAll()));
  return ordenarPorCaducidad(todos.filter((producto) => !producto.eliminado));
}

// Producto no eliminado con ese id, o null.
export async function obtenerProducto(id) {
  const producto = await enTransaccion('readonly', (almacen) => peticion(almacen.get(id)));
  return producto && !producto.eliminado ? producto : null;
}

// Valida y guarda un producto nuevo; devuelve el producto guardado. Lanza
// ErrorValidacion, ErrorLimiteProductos (no se guarda nada) o ErrorAlmacenamiento.
// El recuento incluye las bajas sin purgar: también van al archivo de Drive.
export async function crearProducto(datos) {
  const producto = nuevoProducto(datos);
  await enTransaccion('readwrite', async (almacen) => {
    if ((await peticion(almacen.count())) >= PRODUCTOS_MAX) throw new ErrorLimiteProductos();
    await peticion(almacen.add(producto));
  });
  avisarCambio();
  return producto;
}

// Valida y guarda varios productos en una sola transacción: todos o ninguno. Lanza
// ErrorValidacion, ErrorLimiteProductos o ErrorAlmacenamiento sin guardar nada. Avisa una
// sola vez de cambio local (product-storage, "Alta de varios productos").
export async function crearProductos(lista) {
  const productos = lista.map((datos) => nuevoProducto(datos));
  await enTransaccion('readwrite', async (almacen) => {
    if ((await peticion(almacen.count())) + productos.length > PRODUCTOS_MAX) throw new ErrorLimiteProductos();
    for (const producto of productos) await peticion(almacen.add(producto));
  });
  avisarCambio();
  return productos;
}

// Aplica `cambios` al producto guardado, lo valida y lo guarda en la misma
// transacción; devuelve el producto resultante. Lanza ErrorNoEncontrado (no existe o
// está eliminado), ErrorValidacion o ErrorAlmacenamiento, sin cambiar nada.
export async function actualizarProducto(id, cambios) {
  const resultado = await enTransaccion('readwrite', async (almacen) => {
    const guardado = await peticion(almacen.get(id));
    if (!guardado || guardado.eliminado) throw new ErrorNoEncontrado(id);
    const actualizado = aplicarCambios(guardado, cambios);
    await peticion(almacen.put(actualizado));
    return actualizado;
  });
  avisarCambio();
  return resultado;
}

// Marca el producto como eliminado (conserva el registro para la sincronización).
// Si no existe o ya estaba eliminado, no hace nada.
export async function eliminarProducto(id) {
  const eliminado = await enTransaccion('readwrite', async (almacen) => {
    const guardado = await peticion(almacen.get(id));
    if (!guardado || guardado.eliminado) return false;
    await peticion(almacen.put(marcarEliminado(guardado)));
    return true;
  });
  if (eliminado) avisarCambio();
}

// ---------- Sincronización con Drive (drive-sync) ----------

// Todos los productos, también los eliminados, sin ordenar.
export async function listarTodos() {
  return enTransaccion('readonly', (almacen) => peticion(almacen.getAll()));
}

// Guarda los productos que llegan de la sincronización con su `actualizado` original.
// Fusiona con lo guardado en la misma transacción: un cambio que el usuario haya hecho
// mientras tanto es más reciente y gana. Después borra los `idsPurgados` que sigan
// eliminados. No avisa de cambio local.
export async function guardarSincronizados(productos, idsPurgados = []) {
  await guardarFusionados(ALMACEN, productos, idsPurgados);
}

// Vale para productos, plazos y compra: solo usa id, actualizado y eliminado.
async function guardarFusionados(nombreAlmacen, registros, idsPurgados) {
  await enTransaccion('readwrite', async (almacen) => {
    const guardados = await peticion(almacen.getAll());
    const porId = new Map(guardados.map((r) => [r.id, r]));
    for (const registro of fusionar(guardados, registros)) {
      if (porId.get(registro.id) !== registro) await peticion(almacen.put(registro));
      porId.set(registro.id, registro);
    }
    for (const id of idsPurgados) {
      if (porId.get(id)?.eliminado) await peticion(almacen.delete(id));
    }
  }, nombreAlmacen);
}

// ---------- Fotos reales (fotos-reales, design.md §3) ----------

// Guarda (o reemplaza) la imagen de una foto real. No avisa de cambio local: ya lo hace
// el alta o la edición del producto que la usa.
export async function guardarFoto(nombre, blob, { subida = false } = {}) {
  const registro = { nombre, blob, subida, creada: new Date().toISOString() };
  await enTransaccion('readwrite', (almacen) => peticion(almacen.put(registro)), ALMACEN_FOTOS);
}

// La imagen (Blob) de la foto, o null si no está en el dispositivo.
export async function obtenerFoto(nombre) {
  const registro = await enTransaccion('readonly', (almacen) => peticion(almacen.get(nombre)), ALMACEN_FOTOS);
  return registro?.blob ?? null;
}

// [{ nombre, subida, creada }] de todas las fotos, sin cargar las imágenes en el
// resultado (se recorre con un cursor y se copian solo esos campos).
export async function listarFotos() {
  return enTransaccion('readonly', (almacen) => new Promise((resolver, rechazar) => {
    const fotos = [];
    const cursor = almacen.openCursor();
    cursor.onsuccess = () => {
      const actual = cursor.result;
      if (!actual) {
        resolver(fotos);
        return;
      }
      const { nombre, subida, creada } = actual.value;
      fotos.push({ nombre, subida, creada });
      actual.continue();
    };
    cursor.onerror = () => rechazar(cursor.error);
  }), ALMACEN_FOTOS);
}

export async function marcarFotoSubida(nombre) {
  await enTransaccion('readwrite', async (almacen) => {
    const registro = await peticion(almacen.get(nombre));
    if (registro && !registro.subida) await peticion(almacen.put({ ...registro, subida: true }));
  }, ALMACEN_FOTOS);
}

export async function borrarFoto(nombre) {
  await enTransaccion('readwrite', (almacen) => peticion(almacen.delete(nombre)), ALMACEN_FOTOS);
}

// ---------- Plazos aprendidos (plazos-aprendidos, design.md §5) ----------

// Todos los plazos, también los borrados.
export async function listarTodosLosPlazos() {
  return enTransaccion('readonly', (almacen) => peticion(almacen.getAll()), ALMACEN_PLAZOS);
}

export async function listarPlazos() {
  return (await listarTodosLosPlazos()).filter((plazo) => !plazo.eliminado);
}

// Guarda un plazo del usuario; si ya hay uno de ese nombre y sitio, lo actualiza. Con
// `sustituye` (id), da de baja ese otro en la misma transacción. Lanza ErrorValidacion,
// ErrorLimitePlazos o ErrorAlmacenamiento, sin cambiar nada.
export async function guardarPlazo(datos, { sustituye = null } = {}) {
  const guardado = await enTransaccion('readwrite', async (almacen) => {
    const anterior = await peticion(almacen.get(idPlazo(datos.nombre, datos.sitio)));
    const plazo = nuevoPlazo(datos, new Date(), anterior);
    if (!anterior && (await peticion(almacen.count())) >= PLAZOS_MAX) throw new ErrorLimitePlazos();
    await peticion(almacen.put(plazo));
    const viejo = sustituye && sustituye !== plazo.id ? await peticion(almacen.get(sustituye)) : null;
    if (viejo && !viejo.eliminado) await peticion(almacen.put(marcarEliminado(viejo)));
    return plazo;
  }, ALMACEN_PLAZOS);
  avisarCambio();
  return guardado;
}

// Marca el plazo como borrado (conserva el registro para la sincronización).
export async function borrarPlazo(id) {
  const borrado = await enTransaccion('readwrite', async (almacen) => {
    const guardado = await peticion(almacen.get(id));
    if (!guardado || guardado.eliminado) return false;
    await peticion(almacen.put(marcarEliminado(guardado)));
    return true;
  }, ALMACEN_PLAZOS);
  if (borrado) avisarCambio();
}

// Como guardarSincronizados, con los plazos. No avisa de cambio local.
export async function guardarPlazosSincronizados(plazos, idsPurgados = []) {
  await guardarFusionados(ALMACEN_PLAZOS, plazos, idsPurgados);
}

// ---------- Lista de la compra (lista-compra, design.md §2) ----------

// Todos los artículos, también los borrados.
export async function listarTodaLaCompra() {
  return enTransaccion('readonly', (almacen) => peticion(almacen.getAll()), ALMACEN_COMPRA);
}

export async function listarCompra() {
  return (await listarTodaLaCompra()).filter((articulo) => !articulo.eliminado);
}

// Guarda un artículo ya preparado por compra.js (alta o cambio). Lanza ErrorValidacion,
// ErrorLimiteCompra o ErrorAlmacenamiento, sin cambiar nada.
export async function guardarArticulo(articulo) {
  const errores = validarArticulo(articulo);
  if (!esIdProducto(articulo?.id)) errores.id = 'El id no es válido';
  if (Object.keys(errores).length > 0) throw new ErrorValidacion(errores);
  await enTransaccion('readwrite', async (almacen) => {
    const anterior = await peticion(almacen.get(articulo.id));
    if (!anterior && (await peticion(almacen.count())) >= COMPRA_MAX) throw new ErrorLimiteCompra();
    await peticion(almacen.put(articulo));
  }, ALMACEN_COMPRA);
  avisarCambio();
}

// Marca como borrados los artículos (uno al deslizar, varios al vaciar) en una sola
// transacción y con un solo aviso. Los que no existen o ya están borrados se saltan.
export async function borrarArticulos(ids) {
  const borrados = await enTransaccion('readwrite', async (almacen) => {
    let cuantos = 0;
    for (const id of ids) {
      const guardado = await peticion(almacen.get(id));
      if (!guardado || guardado.eliminado) continue;
      await peticion(almacen.put(marcarEliminado(guardado)));
      cuantos += 1;
    }
    return cuantos;
  }, ALMACEN_COMPRA);
  if (borrados > 0) avisarCambio();
}

// Como guardarSincronizados, con la compra. No avisa de cambio local.
export async function guardarCompraSincronizada(articulos, idsPurgados = []) {
  await guardarFusionados(ALMACEN_COMPRA, articulos, idsPurgados);
}
