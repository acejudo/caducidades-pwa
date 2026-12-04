// Lectura de respuestas HTTP con tope de tamaño, para Drive y Claude. Sin DOM: se prueba
// en Node (tests/drive.test.js y tests/claude.test.js).

// Lee el cuerpo de la respuesta por partes y corta en cuanto pasa de `maximo` bytes, aunque
// Drive no indique el tamaño o indique uno menor (drive-sync, "Tamaño máximo del archivo de
// Drive" y "Descarga de fotos"; claude-client). Si ya lo indica la cabecera, no se lee nada.
export async function leerHasta(respuesta, maximo, crearError) {
  if (Number(respuesta.headers.get('content-length')) > maximo) {
    respuesta.body?.cancel().catch(() => {});
    throw crearError();
  }
  if (!respuesta.body) return new Uint8Array(0);
  if (typeof respuesta.body.getReader !== 'function') {
    // Navegador sin lectura por partes: se lee entero y se comprueba después.
    const entero = new Uint8Array(await respuesta.arrayBuffer());
    if (entero.byteLength > maximo) throw crearError();
    return entero;
  }
  const lector = respuesta.body.getReader();
  const trozos = [];
  let total = 0;
  for (;;) {
    const { done, value } = await lector.read();
    if (done) break;
    total += value.byteLength;
    if (total > maximo) {
      lector.cancel().catch(() => {});
      throw crearError();
    }
    trozos.push(value);
  }
  const datos = new Uint8Array(total);
  let posicion = 0;
  for (const trozo of trozos) {
    datos.set(trozo, posicion);
    posicion += trozo.byteLength;
  }
  return datos;
}
