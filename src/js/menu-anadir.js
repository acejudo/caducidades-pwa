// Botón flotante "Añadir" y su menú, comunes al Listado y a Hoy. Specs: product-list
// ("Navegación desde el listado") y today-page ("Abrir y añadir desde Hoy").

import { ICONOS } from './iconos.js';
import { el, icono } from './utils.js';

// Menú de "Añadir": "Producto" o "Desde ticket". Se cierra al elegir, con Escape o tocando fuera.
function abrirMenuAnadir(evento) {
  const origen = evento.currentTarget;
  const opcion = (href, texto, svg) => el('a', { href, class: 'menu-anadir__opcion' }, icono(svg), el('span', { text: texto }));
  const dialogo = el('dialog', { class: 'dialogo menu-anadir', 'aria-label': 'Añadir' },
    el('nav', { class: 'menu-anadir__opciones' },
      opcion('#/producto/nuevo', 'Producto', ICONOS.mas),
      opcion('#/ticket', 'Desde ticket', ICONOS.camara)));
  const cerrar = () => {
    if (dialogo.open) dialogo.close();
    dialogo.remove();
  };
  dialogo.addEventListener('cancel', (e) => {
    e.preventDefault();
    cerrar();
    if (origen.isConnected) origen.focus();
  });
  dialogo.addEventListener('click', (e) => {
    const fuera = e.target === dialogo;
    if (!fuera && !e.target.closest('a')) return;
    cerrar();
    if (fuera && origen.isConnected) origen.focus();
  });
  document.body.append(dialogo);
  dialogo.showModal();
}

export function crearBotonAnadir() {
  return el('button', { type: 'button', class: 'fab', 'aria-haspopup': 'dialog', onClick: abrirMenuAnadir },
    icono(ICONOS.mas), el('span', { class: 'fab__texto', text: 'Añadir' }));
}
