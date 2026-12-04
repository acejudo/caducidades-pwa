// Pantalla Ajustes: sincronización, avisos, cuenta y "Cerrar sesión".
// Specs: ui-theme ("Ajustes en una sola pantalla"), sync-status, expiry-alerts y user-auth.
// No importa ui.js, auth.js ni config.js: la sesión, el sincronizador, la preferencia de
// avisos y el cierre de sesión llegan como dependencias (tests/navegador/ajustes.test.js).

import { el, icono } from './utils.js';
import { ICONOS } from './iconos.js';
import { listarPlazos as listarPlazosGuardados } from './storage.js';
import { clavePorDefecto } from './clave-claude.js';
import { crearSeccionSincronizacion } from './estado-sincronizacion.js';
import { crearSeccionAvisos, avisosPorDefecto } from './avisos.js';

export function crearPantallaAjustes({
  sesion = null,
  sincronizador,
  preferenciaAvisos = avisosPorDefecto,
  listarPlazos = listarPlazosGuardados,
  clave = clavePorDefecto,
  alCerrarSesion = () => {},
} = {}) {
  const textoPlazos = el('span', { text: 'Plazos aprendidos' });
  const cargado = listarPlazos().then(
    (plazos) => { textoPlazos.textContent = `Plazos aprendidos (${plazos.length})`; },
    (error) => console.warn('No se pudieron leer los plazos aprendidos:', error),
  );
  const elemento = el('section', { class: 'ajustes' },
    crearSeccionSincronizacion({ sincronizador }).elemento,
    crearSeccionAvisos({ preferencia: preferenciaAvisos }).elemento,
    el('nav', { class: 'ajustes-filas', 'aria-label': 'Más ajustes' },
      el('a', { href: '#/ajustes/plazos', class: 'ajustes-fila' }, textoPlazos, icono(ICONOS.siguiente)),
      el('a', { href: '#/ajustes/clave', class: 'ajustes-fila' },
        el('span', { text: 'Clave de Claude' }),
        el('span', { class: 'ajustes-fila__valor' },
          el('span', { text: clave.leer() ? 'Guardada' : 'Sin clave' }), icono(ICONOS.siguiente)))),
    el('section', { class: 'cuenta' },
      el('h2', { class: 'cuenta__titulo', text: 'Cuenta' }),
      el('p', { class: 'cuenta__nombre', text: sesion?.nombre ?? '' }),
      el('p', { class: 'cuenta__email', text: sesion?.email ?? '' }),
    ),
    el('button', {
      type: 'button',
      class: 'btn btn--peligro btn--bloque',
      text: 'Cerrar sesión',
      onClick: alCerrarSesion,
    }),
  );
  return { elemento, cargado };
}
