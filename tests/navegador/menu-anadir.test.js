// Pruebas del botón "Añadir" y su menú (src/js/menu-anadir.js), comunes al Listado y a Hoy.
// Specs: product-list ("Navegación desde el listado") y today-page.
import { prueba, antesDeCada, igual, igualProfundo, verdadero } from './runner.js';

const modulo = await import('../../src/js/menu-anadir.js').catch((error) => {
  console.error('No se pudo cargar menu-anadir.js', error);
  return {};
});

// A la vista (fuera de la pantalla) para poder recibir el foco.
const zona = document.createElement('div');
zona.style.cssText = 'position:absolute; left:-10000px; top:0; width:390px;';
document.body.append(zona);
zona.addEventListener('click', (e) => e.target.closest('a') && e.preventDefault());

antesDeCada(() => zona.replaceChildren());

const menu = () => document.querySelector('dialog.menu-anadir');

// Abre el menú con un clic en "Añadir" y lo cierra siempre al terminar.
async function conMenu(fn) {
  try {
    const boton = modulo.crearBotonAnadir();
    zona.append(boton);
    boton.focus();
    boton.click();
    verdadero(menu()?.open, 'abre el menú');
    await fn(boton);
  } finally {
    document.querySelectorAll('dialog.menu-anadir').forEach((d) => { if (d.open) d.close(); d.remove(); });
  }
}

prueba('el menú de Añadir ofrece Producto y Desde ticket', () => conMenu((boton) => {
  igual(boton.textContent.trim(), 'Añadir');
  igual(boton.getAttribute('aria-haspopup'), 'dialog');
  const opciones = [...menu().querySelectorAll('a')].map((a) => [a.textContent.trim(), a.getAttribute('href')]);
  igualProfundo(opciones, [['Producto', '#/producto/nuevo'], ['Desde ticket', '#/ticket']]);
}));

prueba('Escape cierra el menú de Añadir y devuelve el foco', () => conMenu((boton) => {
  menu().dispatchEvent(new Event('cancel', { cancelable: true }));
  igual(menu(), null);
  igual(document.activeElement, boton);
}));

prueba('tocar fuera cierra el menú de Añadir y devuelve el foco', () => conMenu((boton) => {
  menu().click(); // el fondo del diálogo
  igual(menu(), null);
  igual(document.activeElement, boton);
}));
