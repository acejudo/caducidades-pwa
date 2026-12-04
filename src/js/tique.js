// Lectura de un ticket con Claude: qué se le pide, cómo se valida la respuesta y qué sitio
// y fecha se proponen para cada línea. Spec: receipt-import. Puro: se prueba en Node.

import { CATEGORIAS, UNIDADES, TIENDAS, TIENDA_MAX, CANTIDAD_MAX } from './constantes.js';
import { NOMBRE_MAX, esFechaValida, fechaLocal, sumarPlazo } from './productos.js';
import { idPlazo, validarPlazo } from './aprendidos.js';
import { plazoDeProducto } from './plazos.js';
import { simplificar } from './formato.js';
import { ErrorClaude } from './claude.js';

export const MAX_TOKENS = 4000;
export const LINEAS_MAX = 60;

export const INSTRUCCIONES = `Lees la foto de un ticket de compra de un supermercado español.
Devuelve solo lo que pide el esquema:
- esTique: false si la foto no es un ticket de compra o no se puede leer.
- tienda: el nombre comercial de la tienda (por ejemplo, "Mercadona"), o null.
- fechaCompra: la fecha del ticket en formato AAAA-MM-DD, o null.
- lineas: una por producto comprado, en el orden del ticket. No incluyas el total, los impuestos (IVA), la forma de pago, los descuentos ni otras líneas que no sean productos.
Para cada línea:
- nombre: el nombre del producto en español, legible y sin abreviaturas, con mayúscula inicial ("PAN M. NATURAL" → "Pan de molde natural"; "PECHUGUITA POLLO ASA" → "Pechuga de pollo asada").
- cantidad y unidad: el número de unidades que aparece delante del nombre, con unidad "ud". Los productos a peso cuentan como cantidad 1 y unidad "ud", aunque el peso aparezca en la línea siguiente.
- esAlimento: true si es comida o bebida; false para bolsas, droguería, limpieza, higiene y similares.
- sitio: dónde se suele guardar en casa (Nevera, Congelador, Despensa u Otros), o null si no es alimento.
- dias: los días que suele durar desde la compra guardado en ese sitio, como número entero, o null si no lo sabes.`;

const LINEA = {
  type: 'object',
  properties: {
    nombre: { type: 'string' },
    cantidad: { type: 'number' },
    unidad: { type: 'string', enum: [...UNIDADES] },
    esAlimento: { type: 'boolean' },
    sitio: { anyOf: [{ type: 'string', enum: [...CATEGORIAS] }, { type: 'null' }] },
    dias: { anyOf: [{ type: 'integer' }, { type: 'null' }] },
  },
  required: ['nombre', 'cantidad', 'unidad', 'esAlimento', 'sitio', 'dias'],
  additionalProperties: false,
};

export const ESQUEMA = Object.freeze({
  type: 'object',
  properties: {
    esTique: { type: 'boolean' },
    tienda: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    fechaCompra: { anyOf: [{ type: 'string' }, { type: 'null' }] },
    lineas: { type: 'array', items: LINEA },
  },
  required: ['esTique', 'tienda', 'fechaCompra', 'lineas'],
  additionalProperties: false,
});

function tiendaDe(valor) {
  const limpia = typeof valor === 'string' ? valor.trim() : '';
  if (!limpia || limpia.length > TIENDA_MAX) return null;
  return TIENDAS.find((t) => simplificar(t) === simplificar(limpia)) ?? limpia;
}

function fechaDe(valor, hoy) {
  const dia = fechaLocal(hoy);
  return esFechaValida(valor) && valor <= dia ? valor : dia;
}

// Línea válida para la revisión, o null si no tiene nombre válido.
function lineaDe(datos) {
  if (!datos || typeof datos !== 'object') return null;
  const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
  if (!nombre || nombre.length > NOMBRE_MAX) return null;
  const { cantidad, unidad, sitio, dias } = datos;
  const sitioValido = CATEGORIAS.includes(sitio) ? sitio : null;
  const plazoValido = sitioValido && Object.keys(validarPlazo({ nombre, sitio: sitioValido, dias, origen: 'claude' })).length === 0;
  return {
    nombre,
    cantidad: typeof cantidad === 'number' && Number.isFinite(cantidad) && cantidad > 0 && cantidad <= CANTIDAD_MAX ? cantidad : 1,
    unidad: UNIDADES.includes(unidad) ? unidad : 'ud',
    sitio: sitioValido,
    dias: plazoValido ? dias : null,
  };
}

// Respuesta de Claude → { tienda, fechaCompra, lineas, omitidas }. Las líneas que no son
// alimento se cuentan en `omitidas` y las repetidas (mismo nombre y unidad) se juntan.
// Lanza ErrorClaude('respuesta') si no tiene la forma pedida o pasa de LINEAS_MAX.
export function validarLectura(objeto, hoy = new Date()) {
  if (!objeto || typeof objeto !== 'object' || Array.isArray(objeto)
    || typeof objeto.esTique !== 'boolean' || !Array.isArray(objeto.lineas) || objeto.lineas.length > LINEAS_MAX) {
    throw new ErrorClaude('respuesta');
  }
  const resultado = { tienda: tiendaDe(objeto.tienda), fechaCompra: fechaDe(objeto.fechaCompra, hoy), lineas: [], omitidas: 0 };
  if (!objeto.esTique) return resultado;
  const porClave = new Map();
  for (const datos of objeto.lineas) {
    if (datos && typeof datos === 'object' && datos.esAlimento === false) {
      resultado.omitidas += 1;
      continue;
    }
    const linea = lineaDe(datos);
    if (!linea) continue;
    const clave = `${idPlazo(linea.nombre, '')}#${linea.unidad}`;
    const anterior = porClave.get(clave);
    if (anterior) anterior.cantidad = Math.min(CANTIDAD_MAX, anterior.cantidad + linea.cantidad);
    else porClave.set(clave, linea);
  }
  resultado.lineas = [...porClave.values()];
  return resultado;
}

export function textoOmitidas(n) {
  if (!n) return '';
  return n === 1 ? '1 línea omitida' : `${n} líneas omitidas`;
}

// Sitio, días y fecha de caducidad propuestos para una línea: lo aprendido y la tabla,
// con el nombre legible; si no hay nada, lo que sugirió Claude. `origen`: 'tabla' (lo
// aprendido o la tabla), 'claude' o null (sin días).
export function proponerLinea(linea, aprendidos, desde) {
  const conocido = plazoDeProducto(linea.nombre, aprendidos);
  if (conocido) {
    const dias = conocido.dias[conocido.sitio];
    return { sitio: conocido.sitio, dias, fechaCaducidad: sumarPlazo(desde, { dias }), origen: 'tabla' };
  }
  const sitio = linea.sitio ?? 'Nevera';
  if (!linea.sitio || !linea.dias) return { sitio, dias: null, fechaCaducidad: '', origen: null };
  return { sitio, dias: linea.dias, fechaCaducidad: sumarPlazo(desde, { dias: linea.dias }), origen: 'claude' };
}
