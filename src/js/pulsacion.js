// Mantener pulsado con el dedo (product-list, "Mantener pulsado para seleccionar").
// Escucha por delegación, así que vale aunque la lista se vuelva a pintar.

import { ejeDelGesto } from './deslizar.js';

const ESPERA_MS = 500;

// Llama a `alPulsar(nodo)` al mantener el dedo sobre un nodo de `contenedor` que cumpla
// `selector`, sin moverlo. El ratón queda fuera: tiene su botón derecho y arrastra enlaces.
export function activarPulsacionLarga(contenedor, { selector, alPulsar }) {
  let pulsacion = null; // { nodo, x0, y0, temporizador }
  let ignorarClic = false; // el que llega al levantar el dedo tras una pulsación larga

  function anular() {
    clearTimeout(pulsacion?.temporizador);
    pulsacion = null;
  }

  function cumplir() {
    const { nodo } = pulsacion;
    anular();
    if (!nodo.isConnected) return; // la lista se volvió a pintar
    ignorarClic = true;
    alPulsar(nodo);
  }

  contenedor.addEventListener('pointerdown', (evento) => {
    anular(); // también con un segundo dedo
    ignorarClic = false;
    const nodo = evento.target.closest(selector);
    if (!nodo || !evento.isPrimary || evento.pointerType === 'mouse') return;
    pulsacion = { nodo, x0: evento.clientX, y0: evento.clientY, temporizador: setTimeout(cumplir, ESPERA_MS) };
  });

  contenedor.addEventListener('pointermove', (evento) => {
    if (pulsacion && ejeDelGesto(evento.clientX - pulsacion.x0, evento.clientY - pulsacion.y0)) anular();
  });
  contenedor.addEventListener('pointerup', anular);
  contenedor.addEventListener('pointercancel', anular); // el navegador desplaza la lista

  // Android avisa así de su propia pulsación larga, para abrir el menú del enlace.
  contenedor.addEventListener('contextmenu', (evento) => {
    if (pulsacion) {
      evento.preventDefault();
      cumplir();
    } else if (ignorarClic) {
      evento.preventDefault(); // la nuestra se cumplió antes y el dedo sigue puesto
    }
  });

  // `detail` es 0 en los clics de teclado, que no vienen de levantar el dedo.
  contenedor.addEventListener('click', (evento) => {
    if (!ignorarClic || evento.detail === 0) return;
    ignorarClic = false;
    evento.preventDefault();
    evento.stopPropagation();
  }, true);
}
