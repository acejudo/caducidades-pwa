// Lector de PNG mínimo para las pruebas de los iconos (logo-nevera, design.md §4). Puro,
// sin dependencias: solo node:zlib. Admite lo que genera Chrome: 8 bits por canal, RGB o
// RGBA, sin entrelazado. Cualquier otro formato lanza un error en vez de dar píxeles falsos.
import { inflateSync } from 'node:zlib';

const FIRMA = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CANALES = { 2: 3, 6: 4 }; // tipo de color → canales (RGB, RGBA)

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

// → { ancho, alto, pixel(x, y) → [r, g, b, a] }
export function leerPng(buffer) {
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(FIRMA)) throw new Error('No es un PNG');
  let pos = 8;
  let cabecera = null;
  const datos = [];
  while (pos + 8 <= buffer.length) {
    const largo = buffer.readUInt32BE(pos);
    const tipo = buffer.toString('ascii', pos + 4, pos + 8);
    const contenido = buffer.subarray(pos + 8, pos + 8 + largo);
    if (tipo === 'IHDR') cabecera = contenido;
    else if (tipo === 'IDAT') datos.push(contenido);
    else if (tipo === 'IEND') break;
    pos += 12 + largo;
  }
  if (!cabecera) throw new Error('PNG sin cabecera IHDR');
  const ancho = cabecera.readUInt32BE(0);
  const alto = cabecera.readUInt32BE(4);
  const [bits, tipoColor, , , entrelazado] = cabecera.subarray(8, 13);
  if (bits !== 8) throw new Error(`PNG de ${bits} bits por canal: solo se admiten 8 bits`);
  const canales = CANALES[tipoColor];
  if (!canales) throw new Error(`Tipo de color ${tipoColor} no admitido: solo RGB o RGBA`);
  if (entrelazado) throw new Error('PNG entrelazado: no se admite');

  const crudo = inflateSync(Buffer.concat(datos));
  const porFila = ancho * canales;
  const pixeles = Buffer.alloc(porFila * alto);
  for (let y = 0; y < alto; y += 1) {
    const filtro = crudo[y * (porFila + 1)];
    const origen = y * (porFila + 1) + 1;
    const fila = y * porFila;
    for (let i = 0; i < porFila; i += 1) {
      const a = i >= canales ? pixeles[fila + i - canales] : 0;
      const b = y > 0 ? pixeles[fila - porFila + i] : 0;
      const c = i >= canales && y > 0 ? pixeles[fila - porFila + i - canales] : 0;
      const prediccion = [0, a, b, (a + b) >> 1, paeth(a, b, c)][filtro];
      if (prediccion === undefined) throw new Error(`Filtro de fila ${filtro} no válido`);
      pixeles[fila + i] = (crudo[origen + i] + prediccion) & 0xFF;
    }
  }
  return {
    ancho,
    alto,
    pixel(x, y) {
      const i = y * porFila + x * canales;
      const [r, g, b] = pixeles.subarray(i, i + 3);
      return [r, g, b, canales === 4 ? pixeles[i + 3] : 255];
    },
  };
}
