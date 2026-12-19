// Pestañas del inicio, «Hoy», «Caducidades» y «Compra · N», y el acceso a Ajustes de la
// cabecera de esas tres pantallas. Spec: app-navigation ("Pestañas del inicio" y "Acceso a Ajustes").
// Son enlaces y no role="tab": cada una cambia de ruta en lugar de mostrar un panel.

import { listarCompra } from './storage.js';
import { ICONOS } from './iconos.js';
import { el, icono } from './utils.js';

const contarPorDefecto = async () => (await listarCompra()).filter((a) => !a.comprado).length;

// `actual`: 'hoy' | 'caducidades' | 'compra'. Con `contarPendientes` lee el número al crearse; si
// falla, la pestaña dice «Compra» sin número. Devuelve { elemento, cargado, actualizar(n) }.
export function crearPestanasInicio({ actual, contarPendientes = contarPorDefecto } = {}) {
  const contador = el('span', { class: 'pestanas-inicio__contador', hidden: true });
  const pestana = (clave, href, ...hijos) => el('a', {
    href, class: 'pestanas-inicio__pestana', 'aria-current': clave === actual ? 'page' : null,
  }, ...hijos);
  const elemento = el('nav', { class: 'pestanas-inicio', 'aria-label': 'Inicio' },
    pestana('hoy', '#/hoy', 'Hoy'),
    pestana('caducidades', '#/listado', 'Caducidades'),
    // En un solo span: el contenedor flexible se comería el espacio de « · N».
    pestana('compra', '#/compra', el('span', {}, 'Compra', contador)),
  );

  function actualizar(n) {
    contador.textContent = ` · ${n}`;
    contador.hidden = false;
  }

  const cargado = contarPendientes
    ? contarPendientes().then(actualizar, (error) => console.error('No se pudo contar la lista de la compra:', error))
    : Promise.resolve();
  return { elemento, cargado, actualizar };
}

// Acceso a Ajustes en la cabecera, detrás del estado de sincronización.
export function crearAccesoAjustes() {
  return el('a', { href: '#/ajustes', class: 'cabecera__accion', 'aria-label': 'Ajustes' }, icono(ICONOS.ajustes));
}
