// Clave de Claude guardada en este dispositivo. Spec: claude-client ("Guardar la clave",
// "Solo en el dispositivo" y "Borrar la clave"). Nunca se sincroniza ni se escribe en la
// consola. Sin DOM: se prueba en Node (tests/clave-claude.test.js).

const CLAVE = 'caducidades.claveClaude';
const FORMATO = /^sk-ant-[\x21-\x7E]{1,193}$/;

export function esClaveValida(valor) {
  return typeof valor === 'string' && FORMATO.test(valor);
}

// { leer(), guardar(clave) → { recordada }, borrar() }. Si el almacenamiento no está
// disponible, la recuerda en memoria mientras la app esté abierta y nunca lanza por eso.
// guardar() lanza si la clave no tiene el formato esperado, sin cambiar la anterior.
export function preferenciaClave({ clave = CLAVE, almacenamiento = () => window.localStorage } = {}) {
  let enMemoria; // undefined: no se ha cambiado en esta apertura

  function leerGuardada() {
    try {
      return almacenamiento().getItem(clave);
    } catch {
      return null;
    }
  }

  return {
    leer() {
      const valor = enMemoria === undefined ? leerGuardada() : enMemoria;
      return esClaveValida(valor) ? valor : null;
    },
    guardar(valor) {
      const limpia = typeof valor === 'string' ? valor.trim() : '';
      if (!esClaveValida(limpia)) throw new Error('La clave no tiene el formato esperado');
      enMemoria = limpia;
      try {
        almacenamiento().setItem(clave, limpia);
        return { recordada: true };
      } catch {
        return { recordada: false };
      }
    },
    borrar() {
      enMemoria = null;
      try {
        almacenamiento().removeItem(clave);
      } catch {
        // Sin almacenamiento: basta con la memoria.
      }
    },
  };
}

// La que usa la app.
export const clavePorDefecto = preferenciaClave();
