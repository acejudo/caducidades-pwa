// Catálogo de fotos predeterminadas y cómo se muestra la foto de un producto.
// Spec: openspec/specs/product-photos. Puro (sin DOM ni config.js): se prueba en Node.

import { esNombreFotoReal } from './productos.js';
import { simplificar } from './formato.js';

// Orden de la cuadrícula de Elegir foto; "Genérico" siempre al final.
export const FOTOS_PREDETERMINADAS = Object.freeze([
  ['yogur', 'Yogur'],
  ['leche', 'Leche'],
  ['queso', 'Queso'],
  ['huevos', 'Huevos'],
  ['mantequilla', 'Mantequilla'],
  ['pollo', 'Pollo'],
  ['carne', 'Carne'],
  ['salmon', 'Salmón'],
  ['embutido', 'Embutido'],
  ['manzana', 'Manzana'],
  ['platano', 'Plátano'],
  ['tomate', 'Tomate'],
  ['lechuga', 'Lechuga'],
  ['zanahoria', 'Zanahoria'],
  ['pan', 'Pan'],
  ['arroz', 'Arroz'],
  ['pasta', 'Pasta'],
  ['conserva', 'Conserva'],
  ['zumo', 'Zumo'],
  ['generico', 'Genérico'],
].map(([id, nombre]) => Object.freeze({ id, nombre })));

const POR_ID = new Map(FOTOS_PREDETERMINADAS.map((foto) => [foto.id, foto]));

export function buscarFoto(id) {
  return POR_ID.get(id) ?? null;
}

// URL del SVG, relativa a este módulo: vale igual desde index.html que desde las pruebas.
export function urlFoto(id) {
  return new URL(`../img/predeterminadas/${id}.svg`, import.meta.url).href;
}

// Fotos cuyo nombre contiene `texto` (sin distinguir mayúsculas ni acentos), en el
// orden del catálogo. Con un texto vacío, todas.
export function filtrarFotos(texto = '') {
  const buscado = simplificar(texto);
  return FOTOS_PREDETERMINADAS.filter((foto) => simplificar(foto.nombre).includes(buscado));
}

// Foto del catálogo que sugiere el nombre de un producto (product-photos, "Sugerencia
// de foto por el nombre"): la de la primera palabra igual al nombre de una foto, tal
// cual o sin una "s" o "es" final, sin distinguir mayúsculas ni acentos. Solo palabras
// enteras ("Panceta" no sugiere Pan) y nunca "Genérico". null si no hay ninguna.
const SUGERIBLES = new Map(FOTOS_PREDETERMINADAS
  .filter((foto) => foto.id !== 'generico')
  .map((foto) => [simplificar(foto.nombre), foto]));

export function sugerirFoto(nombre = '') {
  const palabras = simplificar(nombre).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  for (const palabra of palabras) {
    const foto = SUGERIBLES.get(palabra) ?? SUGERIBLES.get(palabra.replace(/s$/, ''))
      ?? SUGERIBLES.get(palabra.replace(/es$/, ''));
    if (foto) return foto;
  }
  return null;
}

// Qué foto mostrar de un producto:
// - { tipo: 'predeterminada', id, nombre, url } si es una del catálogo;
// - { tipo: 'real', nombre } si es una foto real con nombre válido (la imagen se lee del
//   almacenamiento local; fotos-reales.js la pinta);
// - null en cualquier otro caso (sin foto o id/nombre desconocido): icono genérico.
export function fotoDeProducto(producto) {
  const { tipo, valor } = producto?.foto ?? {};
  if (tipo === 'real') return esNombreFotoReal(valor) ? { tipo: 'real', nombre: valor } : null;
  if (tipo !== 'predeterminada') return null;
  const foto = buscarFoto(valor);
  return foto && { tipo: 'predeterminada', ...foto, url: urlFoto(foto.id) };
}
