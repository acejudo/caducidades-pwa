// Plazos aprendidos: qué es uno, cuándo son el mismo y cuál vale para un nombre.
// Spec: learned-shelf-life. Puro (sin DOM ni config.js): se prueba en Node.

import { CATEGORIAS, PLAZO_DIAS_MAX, SIN_PLAZO } from './constantes.js';
import { simplificar } from './formato.js';
import { ErrorValidacion, NOMBRE_MAX, marcaPosterior } from './productos.js';

const ORIGENES = Object.freeze(['tu', 'claude']);

// Palabras de un nombre, sin mayúsculas, acentos ni signos.
const palabras = (nombre) => simplificar(String(nombre ?? '')).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Las mismas, sin la "s" final de las de más de tres letras: dos nombres con las mismas
// palabras son el mismo.
const claves = (nombre) => palabras(nombre).map((p) => (p.length > 3 ? p.replace(/s$/, '') : p));

// Id de un plazo. Se calcula siempre, nunca se lee de fuera: dos dispositivos que aprenden
// lo mismo por separado coinciden al fusionar.
export function idPlazo(nombre, sitio) {
  return `${claves(nombre).join(' ')}|${sitio}`;
}

// { campo: mensaje } con cada campo incorrecto; vacío si el plazo es válido.
export function validarPlazo({ nombre, sitio, dias, origen } = {}) {
  const errores = {};
  const limpio = typeof nombre === 'string' ? nombre.trim() : '';
  if (claves(limpio).length === 0) errores.nombre = 'El nombre es obligatorio';
  else if (limpio.length > NOMBRE_MAX) errores.nombre = `El nombre no puede tener más de ${NOMBRE_MAX} caracteres`;
  if (!CATEGORIAS.includes(sitio)) errores.sitio = 'El sitio no es válido';
  if (!Number.isInteger(dias) || dias < 1 || dias > PLAZO_DIAS_MAX) {
    errores.dias = `Los días deben ser un número entero de 1 a ${PLAZO_DIAS_MAX}`;
  }
  if (!ORIGENES.includes(origen)) errores.origen = 'El origen no es válido';
  return errores;
}

// Plazo listo para guardar; con `anterior`, su fecha de modificación nunca retrocede. Lanza
// ErrorValidacion.
export function nuevoPlazo({ nombre, sitio, dias, origen }, ahora = new Date(), anterior = null) {
  const errores = validarPlazo({ nombre, sitio, dias, origen });
  if (Object.keys(errores).length > 0) throw new ErrorValidacion(errores);
  return {
    id: idPlazo(nombre, sitio),
    nombre: nombre.trim(),
    sitio,
    dias,
    origen,
    eliminado: false,
    actualizado: marcaPosterior(anterior?.actualizado, ahora),
  };
}

// Excepciones de SIN_PLAZO que contiene el nombre, como palabras enteras, también en plural
// o en femenino: cada palabra se prueba tal cual, sin la "s" final y con la "a" final como "o".
export function excepcionesDe(nombre) {
  const formas = palabras(nombre).map((palabra) => {
    const singular = palabra.replace(/s$/, '');
    return [palabra, singular, singular.replace(/a$/, 'o')];
  });
  return SIN_PLAZO.filter((excepcion) => {
    const partes = excepcion.split(' ');
    return formas.some((_, i) => partes.every((parte, j) => formas[i + j]?.includes(parte)));
  });
}

function contieneSeguidas(todas, buscadas) {
  return todas.some((_, i) => buscadas.every((palabra, j) => todas[i + j] === palabra));
}

// { sitio, dias: { [sitio]: días } } del plazo aprendido que vale para `nombre`, o null:
// el de más palabras y, si empatan, el más reciente. `sitio` es el último usado.
export function buscarAprendido(nombre, plazos = []) {
  const delNombre = claves(nombre);
  const excepciones = excepcionesDe(nombre);
  const candidatos = plazos
    .filter((p) => !p.eliminado)
    .map((plazo) => ({ plazo, palabras: claves(plazo.nombre) }))
    .filter((c) => contieneSeguidas(delNombre, c.palabras))
    .filter(({ plazo }) => {
      const suyas = excepcionesDe(plazo.nombre);
      return excepciones.every((e) => suyas.includes(e));
    })
    .sort((a, b) => b.palabras.length - a.palabras.length
      || Date.parse(b.plazo.actualizado) - Date.parse(a.plazo.actualizado));
  if (candidatos.length === 0) return null;
  const ganador = candidatos[0].palabras.join(' ');
  const suyos = candidatos.filter((c) => c.palabras.join(' ') === ganador).map((c) => c.plazo);
  return { sitio: suyos[0].sitio, dias: Object.fromEntries(suyos.map((p) => [p.sitio, p.dias])) };
}

// Días de calendario de `desde` a `hasta` (YYYY-MM-DD).
export function diasEntre(desde, hasta) {
  return Math.round((Date.parse(`${hasta}T00:00:00Z`) - Date.parse(`${desde}T00:00:00Z`)) / 86_400_000);
}
