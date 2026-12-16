// Lógica pura de la sincronización con Drive: leer y escribir el archivo, fusionar,
// purgar y el texto del estado. Specs: openspec/specs/drive-sync y sync-status.
// Sin DOM, sin red ni almacenamiento: se prueba en Node (tests/sincronizacion.test.js).

import { normalizarProducto, validarProducto, esNombreFotoReal, esIdProducto } from './productos.js';
import {
  PRODUCTOS_MAX, MARGEN_FUTURO_MS, ARCHIVO_MAX_BYTES, PLAZOS_MAX, PLAZOS_MAX_BYTES, COMPRA_MAX, COMPRA_MAX_BYTES,
} from './constantes.js';
import { idPlazo, validarPlazo } from './aprendidos.js';
import { articuloDelArchivo } from './compra.js';
import { buscarFoto } from './fotos.js';

export const VERSION_ARCHIVO = 1;
// Las bajas con más días que estos se quitan del dispositivo y del archivo.
export const DIAS_PURGA = 90;
const MS_POR_DIA = 86_400_000;

export class ErrorArchivoNoValido extends Error {
  constructor(mensaje, causa) {
    super(mensaje);
    this.name = 'ErrorArchivoNoValido';
    this.causa = causa;
  }
}

// La lista que se iba a guardar y subir supera PRODUCTOS_MAX o ARCHIVO_MAX_BYTES.
export class ErrorListaLlena extends Error {
  constructor() {
    super('La lista supera el máximo de productos o de tamaño');
    this.name = 'ErrorListaLlena';
  }
}

// Fecha y hora ISO 8601 completa y con zona: el mismo instante en cualquier dispositivo
// (drive-sync, "Contenido no válido en Drive").
const FECHA_HORA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:\d{2})$/;
const esFechaHora = (valor) => typeof valor === 'string' && FECHA_HORA.test(valor) && !Number.isNaN(Date.parse(valor));

// Producto del archivo listo para guardar, o null si no cumple el modelo. Un `actualizado`
// demasiado en el futuro se recorta a `ahora` y se marca con `corregido`: si no, esa
// versión ganaría siempre y una baja no se purgaría nunca (drive-sync, "Fechas de
// modificación en el futuro").
function productoDelArchivo(datos, ahora) {
  if (!datos || typeof datos !== 'object') return null;
  const { id, eliminado, actualizado } = datos;
  if (!esIdProducto(id) || typeof eliminado !== 'boolean' || !esFechaHora(actualizado)) return null;
  const campos = normalizarProducto(datos);
  // Una foto predeterminada que no está en el catálogo deja el producto sin foto, en vez
  // de descartarlo (drive-sync, "Foto predeterminada desconocida en el archivo").
  const fotoDesconocida = campos.foto.tipo === 'predeterminada' && !buscarFoto(campos.foto.valor);
  if (fotoDesconocida) campos.foto = { tipo: 'ninguna', valor: null };
  if (Object.keys(validarProducto(campos)).length > 0) return null;
  const futuro = Date.parse(actualizado) > ahora.getTime() + MARGEN_FUTURO_MS;
  return {
    producto: { id, ...campos, eliminado, actualizado: futuro ? ahora.toISOString() : actualizado },
    corregido: futuro || fotoDesconocida,
  };
}

// Texto de caducidades.json → { productos, descartados, corregidos }. Lanza
// ErrorArchivoNoValido si no es un JSON con el formato de SPEC §4.2 o si tiene más de
// PRODUCTOS_MAX productos; los productos no válidos se descartan. Si `corregidos` es
// mayor que 0, hay que subir el archivo aunque la fusión no cambie nada.
export function leerArchivo(texto, ahora = new Date()) {
  let archivo;
  try {
    archivo = JSON.parse(texto);
  } catch (causa) {
    throw new ErrorArchivoNoValido('El archivo de Drive no es JSON', causa);
  }
  if (!archivo || typeof archivo !== 'object' || Array.isArray(archivo)
    || archivo.version !== VERSION_ARCHIVO || !Array.isArray(archivo.productos)) {
    throw new ErrorArchivoNoValido('El archivo de Drive no tiene el formato esperado');
  }
  if (archivo.productos.length > PRODUCTOS_MAX) {
    throw new ErrorArchivoNoValido(`El archivo de Drive tiene más de ${PRODUCTOS_MAX} productos`);
  }
  const leidos = archivo.productos.map((datos) => productoDelArchivo(datos, ahora)).filter(Boolean);
  return {
    productos: leidos.map((l) => l.producto),
    descartados: archivo.productos.length - leidos.length,
    corregidos: leidos.filter((l) => l.corregido).length,
  };
}

// Texto del archivo con todos los productos (también los eliminados), ordenados por id
// para que el contenido no dependa del orden de llegada. Compacto, sin sangría: ocupa
// menos y la lectura acepta igual los archivos antiguos con sangría.
export function crearArchivo(productos, ahora = new Date()) {
  const ordenados = [...productos].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return JSON.stringify({
    version: VERSION_ARCHIVO,
    ultimaActualizacion: ahora.toISOString(),
    productos: ordenados,
  });
}

// Texto del archivo listo para guardar y subir, con los mismos límites que se exigen al
// leerlo: si la lista los supera, lanza ErrorListaLlena y no se escribe nada (drive-sync,
// "Tamaño máximo del archivo de Drive").
export function prepararArchivo(productos, ahora = new Date()) {
  if (productos.length > PRODUCTOS_MAX) throw new ErrorListaLlena();
  const texto = crearArchivo(productos, ahora);
  if (new TextEncoder().encode(texto).byteLength > ARCHIVO_MAX_BYTES) throw new ErrorListaLlena();
  return texto;
}

// Versión que gana entre dos del mismo producto: el `actualizado` más reciente. Si
// empatan, la eliminada y, si ninguna lo está, la remota (resultado determinista).
function ganadora(local, remoto) {
  const diferencia = Date.parse(local.actualizado) - Date.parse(remoto.actualizado);
  if (diferencia !== 0) return diferencia > 0 ? local : remoto;
  if (local.eliminado !== remoto.eliminado) return local.eliminado ? local : remoto;
  return remoto;
}

// Une las dos listas por id con last-write-wins. No modifica las entradas.
export function fusionar(locales, remotos) {
  const resultado = new Map(locales.map((p) => [p.id, p]));
  for (const remoto of remotos) {
    const local = resultado.get(remoto.id);
    resultado.set(remoto.id, local ? ganadora(local, remoto) : remoto);
  }
  return [...resultado.values()];
}

// Quita las bajas de más de `dias` días.
export function purgar(productos, ahora = new Date(), dias = DIAS_PURGA) {
  const limite = ahora.getTime() - dias * MS_POR_DIA;
  return productos.filter((p) => !(p.eliminado && Date.parse(p.actualizado) < limite));
}

// Huella de una lista: qué versión de cada producto contiene. Cada versión se escribe como
// una tupla JSON, que escapa sus textos: dos listas distintas nunca dan la misma huella
// (drive-sync, "Detección de cambios en la lista").
function huella(productos) {
  return `[${productos.map((p) => JSON.stringify([p.id, p.actualizado, p.eliminado])).sort().join(',')}]`;
}

// Qué hay que hacer en una sincronización: el resultado de fusionar y purgar, si cambia
// lo guardado en el dispositivo, si hay que subirlo a Drive y qué ids se han purgado.
export function planificar(locales, remotos, ahora = new Date()) {
  const fusionados = fusionar(locales, remotos);
  const resultado = purgar(fusionados, ahora);
  const quedan = new Set(resultado.map((p) => p.id));
  const idsPurgados = fusionados.filter((p) => !quedan.has(p.id)).map((p) => p.id).sort();
  const final = huella(resultado);
  return {
    resultado,
    idsPurgados,
    cambiaLocal: final !== huella(locales),
    hayQueSubir: final !== huella(remotos),
  };
}

// ---------- Fotos reales (fotos-reales, design.md §6) ----------

// Margen antes de borrar una foto sin usar: así no se borra una foto recién hecha que otro
// dispositivo aún no ha anotado en la lista.
export const MARGEN_FOTOS_MS = MS_POR_DIA;

const porNombre = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

// Nombres de las fotos reales válidas de los productos (de todos, o solo de los activos).
function nombresDeFotos(productos, { soloActivos }) {
  const nombres = new Set();
  for (const p of productos) {
    if (soloActivos && p.eliminado) continue;
    if (p.foto?.tipo === 'real' && esNombreFotoReal(p.foto.valor)) nombres.add(p.foto.valor);
  }
  return nombres;
}

// Qué hacer con las fotos al sincronizar:
// - productos: el resultado fusionado de la lista (también los eliminados);
// - locales: [{ nombre, subida, creada }] del dispositivo;
// - remotas: [{ id, name, createdTime, ownedByMe }] de la carpeta de fotos de Drive.
// Devuelve { subir, marcarSubidas, descargar: [{ nombre, id }], borrarLocales,
// borrarRemotas: [id] }. Solo se tocan archivos con nombre de foto real válido, y en Drive
// solo se borran los de la propia cuenta.
export function planificarFotos({ productos, locales = [], remotas = [], ahora = new Date() }) {
  const activas = nombresDeFotos(productos, { soloActivos: true });
  const usadas = nombresDeFotos(productos, { soloActivos: false });
  const limite = ahora.getTime() - MARGEN_FOTOS_MS;
  const antigua = (fecha) => Date.parse(fecha) < limite;

  const remotasPorNombre = new Map();
  for (const remota of remotas) {
    if (esNombreFotoReal(remota.name) && !remotasPorNombre.has(remota.name)) remotasPorNombre.set(remota.name, remota);
  }
  const localesPorNombre = new Map(locales.filter((l) => esNombreFotoReal(l.nombre)).map((l) => [l.nombre, l]));

  const pendientes = [...localesPorNombre.values()].filter((l) => !l.subida);
  return {
    subir: pendientes.filter((l) => activas.has(l.nombre) && !remotasPorNombre.has(l.nombre)).map((l) => l.nombre).sort(porNombre),
    marcarSubidas: pendientes.filter((l) => remotasPorNombre.has(l.nombre)).map((l) => l.nombre).sort(porNombre),
    descargar: [...activas].filter((n) => !localesPorNombre.has(n) && remotasPorNombre.has(n)).sort(porNombre)
      .map((nombre) => ({ nombre, id: remotasPorNombre.get(nombre).id })),
    borrarLocales: [...localesPorNombre.values()].filter((l) => !usadas.has(l.nombre) && antigua(l.creada))
      .map((l) => l.nombre).sort(porNombre),
    borrarRemotas: [...remotasPorNombre.values()]
      .filter((r) => !usadas.has(r.name) && r.ownedByMe === true && antigua(r.createdTime))
      .sort((a, b) => porNombre(a.name, b.name)).map((r) => r.id),
  };
}

// Texto del estado de sincronización (sync-status), por orden de prioridad.
export function textoEstado({ enLinea, fase, pendiente, tokenVigente }) {
  if (!enLinea) return 'Sin conexión';
  if (fase === 'sincronizando') return 'Sincronizando…';
  if (fase === 'error') return 'Error al sincronizar';
  if (!tokenVigente) return 'Toca para sincronizar';
  if (pendiente) return 'Cambios pendientes';
  return 'Sincronizado';
}

// Si el Listado debe mostrar "Hay cambios sin sincronizar. Toca para sincronizar"
// (sync-status): hay cambios pendientes, hay conexión, no hay token para sincronizar sola y
// no se está sincronizando. Tras un error también, para poder reintentar con un toque.
export function avisoPendiente({ enLinea, fase, pendiente, tokenVigente }) {
  return Boolean(enLinea && pendiente && !tokenVigente && fase !== 'sincronizando');
}

// ---------- Plazos aprendidos (plazos-aprendidos, design.md §6) ----------

export class ErrorPlazosNoValidos extends Error {
  constructor(causa) {
    super('El archivo de plazos de Drive no es válido');
    this.name = 'ErrorPlazosNoValidos';
    this.causa = causa;
  }
}

// Los plazos que se iban a guardar y subir superan PLAZOS_MAX o PLAZOS_MAX_BYTES.
export class ErrorPlazosLlenos extends Error {
  constructor() {
    super('Hay demasiados plazos aprendidos');
    this.name = 'ErrorPlazosLlenos';
  }
}

// Plazo del archivo listo para guardar, o null si no es válido. El id no se lee: se calcula.
function plazoDelArchivo(datos, ahora) {
  if (!datos || typeof datos !== 'object') return null;
  const { nombre, sitio, dias, origen, eliminado, actualizado } = datos;
  if (typeof eliminado !== 'boolean' || !esFechaHora(actualizado)) return null;
  if (Object.keys(validarPlazo({ nombre, sitio, dias, origen })).length > 0) return null;
  const futuro = Date.parse(actualizado) > ahora.getTime() + MARGEN_FUTURO_MS;
  return {
    plazo: {
      id: idPlazo(nombre, sitio), nombre: nombre.trim(), sitio, dias, origen, eliminado,
      actualizado: futuro ? ahora.toISOString() : actualizado,
    },
    corregido: futuro,
  };
}

// Texto de plazos.json → { plazos, corregidos }. Lanza ErrorPlazosNoValidos.
export function leerPlazos(texto, ahora = new Date()) {
  let archivo;
  try {
    archivo = JSON.parse(texto);
  } catch (causa) {
    throw new ErrorPlazosNoValidos(causa);
  }
  if (archivo?.version !== VERSION_ARCHIVO || !Array.isArray(archivo.plazos) || archivo.plazos.length > PLAZOS_MAX) {
    throw new ErrorPlazosNoValidos();
  }
  const leidos = archivo.plazos.map((datos) => plazoDelArchivo(datos, ahora)).filter(Boolean);
  return { plazos: leidos.map((l) => l.plazo), corregidos: leidos.filter((l) => l.corregido).length };
}

// Texto del archivo, con los mismos límites que al leerlo. Lanza ErrorPlazosLlenos.
export function prepararPlazos(plazos, ahora = new Date()) {
  if (plazos.length > PLAZOS_MAX) throw new ErrorPlazosLlenos();
  const ordenados = [...plazos].sort((a, b) => porNombre(a.id, b.id));
  const texto = JSON.stringify({ version: VERSION_ARCHIVO, ultimaActualizacion: ahora.toISOString(), plazos: ordenados });
  if (new TextEncoder().encode(texto).byteLength > PLAZOS_MAX_BYTES) throw new ErrorPlazosLlenos();
  return texto;
}

// ---------- Lista de la compra (lista-compra, design.md §3) ----------

export class ErrorCompraNoValida extends Error {
  constructor(causa) {
    super('El archivo de la compra de Drive no es válido');
    this.name = 'ErrorCompraNoValida';
    this.causa = causa;
  }
}

// La compra que se iba a guardar y subir supera COMPRA_MAX o COMPRA_MAX_BYTES.
export class ErrorCompraLlena extends Error {
  constructor() {
    super('La lista de la compra está llena');
    this.name = 'ErrorCompraLlena';
  }
}

// Texto de compra.json → { compra, corregidos }. Lanza ErrorCompraNoValida.
export function leerCompra(texto, ahora = new Date()) {
  let archivo;
  try {
    archivo = JSON.parse(texto);
  } catch (causa) {
    throw new ErrorCompraNoValida(causa);
  }
  if (archivo?.version !== VERSION_ARCHIVO || !Array.isArray(archivo.compra) || archivo.compra.length > COMPRA_MAX) {
    throw new ErrorCompraNoValida();
  }
  const leidos = archivo.compra.map((datos) => articuloDelArchivo(datos, ahora)).filter(Boolean);
  return { compra: leidos.map((l) => l.articulo), corregidos: leidos.filter((l) => l.corregido).length };
}

// Texto del archivo, sin sangría y con los mismos límites que al leerlo. Lanza ErrorCompraLlena.
export function prepararCompra(compra, ahora = new Date()) {
  if (compra.length > COMPRA_MAX) throw new ErrorCompraLlena();
  const ordenada = [...compra].sort((a, b) => porNombre(a.id, b.id));
  const texto = JSON.stringify({ version: VERSION_ARCHIVO, ultimaActualizacion: ahora.toISOString(), compra: ordenada });
  if (new TextEncoder().encode(texto).byteLength > COMPRA_MAX_BYTES) throw new ErrorCompraLlena();
  return texto;
}
