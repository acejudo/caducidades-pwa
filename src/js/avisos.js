// Preferencia de cada dispositivo que decide si Hoy pregunta por los caducados
// (pregunta-caducados.js) y la sección "Avisos" de Ajustes. Spec:
// openspec/specs/expiry-alerts. Sin notificaciones del sistema ni permisos. Necesita el
// DOM: se prueba en tests/navegador/avisos.test.js. No importa ui.js, auth.js ni config.js.

import { el } from './utils.js';

const CLAVE = 'caducidades.avisos';

// ---------- Preferencia ----------

// { activado(), activar(valor) }, guardada en localStorage como {"activado": bool}. Sin
// nada guardado (o con un valor que no se entiende) cuenta como activado. Si el
// almacenamiento no está disponible, recuerda el valor en memoria y nunca lanza.
export function preferenciaAvisos({ clave = CLAVE, almacenamiento = () => window.localStorage } = {}) {
  let enMemoria = null;

  function leerGuardado() {
    try {
      const datos = JSON.parse(almacenamiento().getItem(clave));
      return typeof datos?.activado === 'boolean' ? datos.activado : null;
    } catch {
      return null;
    }
  }

  return {
    activado() {
      return enMemoria ?? leerGuardado() ?? true;
    },
    activar(valor) {
      enMemoria = Boolean(valor);
      try {
        almacenamiento().setItem(clave, JSON.stringify({ activado: enMemoria }));
      } catch {
        // Sin almacenamiento: vale con la memoria mientras la app esté abierta.
      }
    },
  };
}

// La que comparten Hoy y Ajustes en la app.
export const avisosPorDefecto = preferenciaAvisos();

// ---------- Sección de Ajustes ----------

export function crearSeccionAvisos({ preferencia = avisosPorDefecto } = {}) {
  const interruptor = el('input', {
    type: 'checkbox',
    role: 'switch',
    id: 'ajustes-avisos-interruptor',
    class: 'interruptor',
  });
  interruptor.checked = preferencia.activado();
  interruptor.addEventListener('change', () => preferencia.activar(interruptor.checked));

  const elemento = el('section', { class: 'ajustes-avisos' },
    el('h2', { class: 'ajustes-avisos__titulo', text: 'Avisos' }),
    el('label', { class: 'ajustes-avisos__opcion', for: interruptor.id },
      el('span', { text: 'Preguntar por los caducados' }),
      interruptor),
    el('p', {
      class: 'ajustes-avisos__ayuda',
      text: 'La página Hoy pregunta cada día si quieres eliminar los productos que han caducado.',
    }),
  );

  return { elemento };
}
