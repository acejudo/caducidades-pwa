// Última tienda guardada en este dispositivo, para empezar con ella el siguiente alta.
// Spec: product-form, "Última tienda". No se sincroniza.

import { TIENDAS } from './constantes.js';

const CLAVE = 'caducidades.tienda';

// { leer(), guardar(tienda) }, guardada en localStorage como {"tienda": texto | null}. Sin
// nada guardado, o con una tienda que no está en la lista, leer() da null. Si el
// almacenamiento no está disponible, la recuerda en memoria y nunca lanza.
export function preferenciaTienda({ clave = CLAVE, almacenamiento = () => window.localStorage } = {}) {
  let enMemoria; // undefined: aún no se ha guardado nada en esta apertura

  function leerGuardada() {
    try {
      return JSON.parse(almacenamiento().getItem(clave))?.tienda;
    } catch {
      return null;
    }
  }

  return {
    leer() {
      const tienda = enMemoria === undefined ? leerGuardada() : enMemoria;
      return TIENDAS.includes(tienda) ? tienda : null;
    },
    guardar(tienda) {
      enMemoria = tienda || null;
      try {
        almacenamiento().setItem(clave, JSON.stringify({ tienda: enMemoria }));
      } catch {
        // Sin almacenamiento: vale con la memoria mientras la app esté abierta.
      }
    },
  };
}

// La que usa la app.
export const tiendaPorDefecto = preferenciaTienda();
