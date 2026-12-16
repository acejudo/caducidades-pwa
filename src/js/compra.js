// Lista de la compra: qué es un artículo, en qué sección va, cuándo se repite y quién lo
// añadió. Spec: shopping-list. Puro (sin DOM ni config.js): se prueba en Node.

import { COMPRA_NOMBRE_MAX, COMPRA_CANTIDAD_MAX, MARGEN_FUTURO_MS } from './constantes.js';
import { simplificar } from './formato.js';
import { ErrorValidacion, esIdProducto, marcaPosterior } from './productos.js';

const EMAIL_MAX = 254;
const EMAIL = /^[^\s@]+@[^\s@]+$/;
const FECHA_HORA = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

const esFechaHora = (valor) => typeof valor === 'string' && FECHA_HORA.test(valor) && !Number.isNaN(Date.parse(valor));
const esEmail = (valor) => typeof valor === 'string' && valor.length <= EMAIL_MAX && EMAIL.test(valor);
const limpiar = (valor) => (typeof valor === 'string' ? valor.trim() : valor);

// Nombre para comparar: sin mayúsculas, tildes ni espacios repetidos.
const clave = (nombre) => simplificar(String(nombre ?? '')).replace(/\s+/g, ' ');

// { campo: mensaje } con cada campo incorrecto; vacío si nombre y cantidad son válidos.
export function validarArticulo({ nombre, cantidad = '' } = {}) {
  const errores = {};
  const n = limpiar(nombre);
  if (typeof n !== 'string' || n === '') errores.nombre = 'Escribe qué hay que comprar';
  else if (n.length > COMPRA_NOMBRE_MAX) errores.nombre = `El nombre no puede tener más de ${COMPRA_NOMBRE_MAX} caracteres`;
  const c = limpiar(cantidad);
  if (typeof c !== 'string') errores.cantidad = 'La cantidad no es válida';
  else if (c.length > COMPRA_CANTIDAD_MAX) errores.cantidad = `La cantidad no puede tener más de ${COMPRA_CANTIDAD_MAX} caracteres`;
  return errores;
}

function comprobar(datos, sesion) {
  const errores = validarArticulo(datos);
  const email = typeof sesion?.email === 'string' ? sesion.email.trim().toLowerCase() : '';
  if (!esEmail(email)) errores.anadidoPor = 'Falta la sesión';
  if (Object.keys(errores).length > 0) throw new ErrorValidacion(errores);
  return email;
}

// Artículo nuevo, pendiente de comprar. Lanza ErrorValidacion.
export function nuevoArticulo({ nombre, cantidad = '' }, sesion, ahora = new Date()) {
  const anadidoPor = comprobar({ nombre, cantidad }, sesion);
  const fecha = ahora.toISOString();
  return {
    id: crypto.randomUUID(),
    nombre: nombre.trim(),
    cantidad: cantidad.trim(),
    anadidoPor,
    anadido: fecha,
    comprado: null,
    eliminado: false,
    actualizado: fecha,
  };
}

export function comprar(articulo, ahora = new Date()) {
  const actualizado = marcaPosterior(articulo.actualizado, ahora);
  return { ...articulo, comprado: actualizado, actualizado };
}

// Vuelve a «Por comprar» en su sitio: conserva la fecha en que se añadió.
export function devolver(articulo, ahora = new Date()) {
  return { ...articulo, comprado: null, actualizado: marcaPosterior(articulo.actualizado, ahora) };
}

// Un artículo comprado que se vuelve a añadir: el primero de «Por comprar», con la cantidad
// nueva y como añadido por quien lo añade ahora. Lanza ErrorValidacion.
export function reanadir(articulo, { cantidad = '' }, sesion, ahora = new Date()) {
  const anadidoPor = comprobar({ nombre: articulo.nombre, cantidad }, sesion);
  const actualizado = marcaPosterior(articulo.actualizado, ahora);
  return { ...articulo, cantidad: cantidad.trim(), anadidoPor, anadido: actualizado, comprado: null, actualizado };
}

const despues = (campo) => (a, b) => b[campo].localeCompare(a[campo]);

// { porComprar, comprados } sin bajas: lo último añadido y lo último comprado, arriba.
export function separar(lista) {
  const vivos = lista.filter((a) => !a.eliminado);
  return {
    porComprar: vivos.filter((a) => !a.comprado).sort(despues('anadido')),
    comprados: vivos.filter((a) => a.comprado).sort(despues('comprado')),
  };
}

// { articulo, comprado } con el mismo nombre (sin bajas), o null. Manda el pendiente.
export function buscarRepetido(nombre, lista) {
  const buscado = clave(nombre);
  const iguales = lista.filter((a) => !a.eliminado && clave(a.nombre) === buscado);
  const articulo = iguales.find((a) => !a.comprado) ?? iguales[0];
  return articulo ? { articulo, comprado: Boolean(articulo.comprado) } : null;
}

// «ti» si lo añadió la sesión; si no, la parte del email antes de la @.
export function autor(email, sesion) {
  if (sesion?.email && email.toLowerCase() === sesion.email.trim().toLowerCase()) return 'ti';
  return email.split('@')[0];
}

// Artículo de compra.json listo para guardar, o null si no es válido. Un `actualizado`
// demasiado en el futuro se recorta a `ahora` (drive-sync, "Fusión de la lista de la compra").
export function articuloDelArchivo(datos, ahora = new Date()) {
  if (!datos || typeof datos !== 'object') return null;
  const { id, nombre, cantidad, anadidoPor, anadido, comprado, eliminado, actualizado } = datos;
  if (!esIdProducto(id) || typeof eliminado !== 'boolean' || !esFechaHora(actualizado) || !esFechaHora(anadido)) return null;
  if (comprado !== null && !esFechaHora(comprado)) return null;
  if (!esEmail(anadidoPor) || Object.keys(validarArticulo({ nombre, cantidad })).length > 0) return null;
  const futuro = Date.parse(actualizado) > ahora.getTime() + MARGEN_FUTURO_MS;
  return {
    articulo: {
      id, nombre: nombre.trim(), cantidad: cantidad.trim(), anadidoPor: anadidoPor.toLowerCase(), anadido, comprado, eliminado,
      actualizado: futuro ? ahora.toISOString() : actualizado,
    },
    corregido: futuro,
  };
}
