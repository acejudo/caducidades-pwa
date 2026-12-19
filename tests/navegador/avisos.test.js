// Pruebas de src/js/avisos.js: preferencia de avisos y sección de Ajustes. Spec: expiry-alerts.
import { prueba, antesDeCada, igual, igualProfundo, verdadero } from './runner.js';

const avisos = await import('../../src/js/avisos.js').catch((error) => {
  console.error('No se pudo cargar avisos.js', error);
  return {};
});

const CLAVE = 'caducidades-pruebas.avisos';

const zona = document.createElement('div');
zona.id = 'zona-avisos';
zona.style.cssText = 'position:absolute; left:-10000px; top:0; width:390px;';
document.body.append(zona);

antesDeCada(() => {
  try { window.localStorage.removeItem(CLAVE); } catch { /* sin almacenamiento */ }
  zona.replaceChildren();
});

function sinTextoSuelto(raiz) {
  for (const nodo of raiz.childNodes) {
    verdadero(nodo.nodeType !== Node.TEXT_NODE, `texto suelto: "${nodo.textContent}"`);
  }
  verdadero(!/\b(false|null|undefined)\b/.test(raiz.textContent), 'texto false/null/undefined');
}

// ---------- Preferencia ----------

prueba('Valor por defecto', () => {
  igual(avisos.preferenciaAvisos({ clave: CLAVE }).activado(), true);
});

prueba('Preferencia conservada', () => {
  avisos.preferenciaAvisos({ clave: CLAVE }).activar(false);
  igual(avisos.preferenciaAvisos({ clave: CLAVE }).activado(), false, 'una instancia nueva lee lo guardado');
  avisos.preferenciaAvisos({ clave: CLAVE }).activar(true);
  igual(avisos.preferenciaAvisos({ clave: CLAVE }).activado(), true);
});

prueba('Valor de la versión anterior', () => {
  // La clave y el formato son los del aviso del Listado.
  window.localStorage.setItem(CLAVE, '{"activado":false}');
  igual(avisos.preferenciaAvisos({ clave: CLAVE }).activado(), false);
});

prueba('un valor guardado que no se entiende cuenta como activado', () => {
  window.localStorage.setItem(CLAVE, '{roto');
  igual(avisos.preferenciaAvisos({ clave: CLAVE }).activado(), true);
  window.localStorage.setItem(CLAVE, '"no"');
  igual(avisos.preferenciaAvisos({ clave: CLAVE }).activado(), true);
});

prueba('Almacenamiento bloqueado', () => {
  const bloqueado = {
    getItem() { throw new DOMException('bloqueado', 'SecurityError'); },
    setItem() { throw new DOMException('bloqueado', 'SecurityError'); },
  };
  const errores = [];
  const original = console.error;
  console.error = (...args) => errores.push(args);
  try {
    const preferencia = avisos.preferenciaAvisos({ clave: CLAVE, almacenamiento: () => bloqueado });
    igual(preferencia.activado(), true);
    preferencia.activar(false);
    igual(preferencia.activado(), false, 'se mantiene en memoria');
  } finally {
    console.error = original;
  }
  igual(errores.length, 0, 'sin errores en la consola');
});

prueba('sin localStorage accesible (el acceso lanza) también funciona', () => {
  const preferencia = avisos.preferenciaAvisos({ clave: CLAVE, almacenamiento: () => { throw new Error('sin acceso'); } });
  igual(preferencia.activado(), true);
  preferencia.activar(false);
  igual(preferencia.activado(), false);
});

prueba('avisosPorDefecto es una preferencia compartida', () => {
  verdadero(typeof avisos.avisosPorDefecto?.activado === 'function', 'falta avisosPorDefecto');
  verdadero(typeof avisos.avisosPorDefecto.activar === 'function');
});

// ---------- Sección de Ajustes ----------

function preferenciaFalsa(valor) {
  const cambios = [];
  return { cambios, activado: () => valor, activar: (nuevo) => { valor = nuevo; cambios.push(nuevo); } };
}

prueba('la sección "Avisos" tiene el interruptor activado por defecto', () => {
  const preferencia = preferenciaFalsa(true);
  const { elemento } = avisos.crearSeccionAvisos({ preferencia });
  zona.append(elemento);
  verdadero(elemento.querySelector('h2')?.textContent.includes('Avisos'), 'falta el título');
  const interruptor = elemento.querySelector('input[role="switch"]');
  verdadero(interruptor, 'falta el interruptor');
  igual(interruptor.type, 'checkbox');
  igual(interruptor.checked, true);
  const etiqueta = interruptor.closest('label') ?? elemento.querySelector(`label[for="${interruptor.id}"]`);
  verdadero(etiqueta?.textContent.includes('Preguntar por los caducados'), 'falta la etiqueta');
  sinTextoSuelto(elemento);
});

prueba('el interruptor refleja una preferencia desactivada', () => {
  const { elemento } = avisos.crearSeccionAvisos({ preferencia: preferenciaFalsa(false) });
  igual(elemento.querySelector('input[role="switch"]').checked, false);
});

prueba('Desactivar los avisos guarda la preferencia', () => {
  const preferencia = preferenciaFalsa(true);
  const { elemento } = avisos.crearSeccionAvisos({ preferencia });
  zona.append(elemento);
  const interruptor = elemento.querySelector('input[role="switch"]');
  interruptor.click();
  igualProfundo(preferencia.cambios, [false]);
  interruptor.click();
  igualProfundo(preferencia.cambios, [false, true]);
});
