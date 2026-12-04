// Pantalla Clave de Claude: guardar, probar y borrar la clave de este dispositivo.
// Spec: claude-client. No importa ui.js, auth.js ni config.js
// (tests/navegador/pantalla-clave.test.js). La clave guardada nunca se pinta.

import { clavePorDefecto } from './clave-claude.js';
import { crearClienteClaude, ErrorClaude, MENSAJES_CLAUDE } from './claude.js';
import { confirmar as confirmarDialogo } from './dialogo.js';
import { el } from './utils.js';

export function crearPantallaClave({
  clave = clavePorDefecto,
  cliente = crearClienteClaude({ clave: () => clave.leer() }),
  confirmar = confirmarDialogo,
} = {}) {
  const estado = el('p', { class: 'clave__estado', role: 'status' });
  const campo = el('input', {
    type: 'password', id: 'campo-clave', name: 'clave', class: 'campo__control',
    autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': 'error-clave',
  });
  const error = el('p', { class: 'campo__error', id: 'error-clave', hidden: true });
  const form = el('form', { class: 'clave__form', novalidate: true },
    el('div', { class: 'campo' },
      el('label', { class: 'campo__etiqueta', for: 'campo-clave', text: 'Clave nueva' }),
      campo,
      error),
    el('button', { type: 'submit', class: 'btn btn--primario btn--bloque', text: 'Guardar clave' }));
  const probar = el('button', { type: 'button', class: 'btn btn--secundario btn--bloque', text: 'Probar clave' });
  const borrar = el('button', { type: 'button', class: 'btn btn--peligro btn--bloque', text: 'Borrar clave' });
  const resultado = el('p', { class: 'clave__resultado', role: 'status' });
  const acciones = el('div', { class: 'clave__acciones' }, probar, borrar, resultado);
  const elemento = el('section', { class: 'clave' },
    estado,
    el('p', { class: 'clave__ayuda', text: 'La clave se guarda solo en este dispositivo y se borra al cerrar sesión. Solo se envía a Claude.' }),
    form);

  function pintar() {
    const hay = Boolean(clave.leer());
    estado.textContent = hay ? 'Hay una clave guardada en este dispositivo' : 'No hay ninguna clave guardada';
    if (hay) elemento.append(acciones);
    else acciones.remove();
  }

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    let guardada;
    try {
      guardada = clave.guardar(campo.value);
    } catch {
      error.textContent = 'La clave no tiene el formato esperado';
      error.hidden = false;
      campo.setAttribute('aria-invalid', 'true');
      campo.focus();
      return;
    }
    error.hidden = true;
    campo.removeAttribute('aria-invalid');
    campo.value = '';
    resultado.textContent = guardada.recordada ? '' : 'La clave no se podrá recordar al cerrar la app';
    pintar();
  });

  let probando = false;
  probar.addEventListener('click', async () => {
    if (probando) return;
    probando = true;
    probar.disabled = true;
    probar.textContent = 'Probando…';
    resultado.textContent = '';
    try {
      await cliente.probar();
      resultado.textContent = 'La clave funciona';
    } catch (causa) {
      resultado.textContent = (causa instanceof ErrorClaude && MENSAJES_CLAUDE[causa.motivo]) || MENSAJES_CLAUDE.otro;
    }
    probando = false;
    probar.disabled = false;
    probar.textContent = 'Probar clave';
  });

  borrar.addEventListener('click', async () => {
    const seguro = await confirmar({
      titulo: '¿Borrar la clave?',
      mensaje: 'La app no podrá usar Claude hasta que pegues otra.',
      aceptar: 'Borrar',
      peligro: true,
    });
    if (!seguro) return;
    clave.borrar();
    resultado.textContent = '';
    pintar();
  });

  pintar();
  return { elemento };
}
