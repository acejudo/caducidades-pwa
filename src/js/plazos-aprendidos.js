// Pantalla Plazos aprendidos: ver, añadir, editar y borrar.
// Spec: learned-shelf-life ("Pantalla Plazos aprendidos"). No importa ui.js, auth.js ni
// config.js (tests/navegador/plazos-aprendidos.test.js).

import { listarPlazos, guardarPlazo, borrarPlazo, ErrorLimitePlazos } from './storage.js';
import { validarPlazo } from './aprendidos.js';
import { CATEGORIAS, PLAZOS_MAX } from './constantes.js';
import { NOMBRE_MAX } from './productos.js';
import { confirmar as confirmarDialogo } from './dialogo.js';
import { ICONOS } from './iconos.js';
import { el, icono } from './utils.js';

const ORIGEN = Object.freeze({ tu: 'Tú', claude: 'Claude' });
const colador = new Intl.Collator('es', { sensitivity: 'base' });
const ordenar = (plazos) => [...plazos].sort((a, b) => colador.compare(a.nombre, b.nombre) || colador.compare(a.sitio, b.sitio));
const textoDias = (dias) => (dias === 1 ? '1 día' : `${dias} días`);

function campo(nombre, etiqueta, control) {
  return el('div', { class: 'campo' },
    el('label', { class: 'campo__etiqueta', for: control.id, text: etiqueta }),
    control,
    el('p', { class: 'campo__error', id: `error-plazo-${nombre}`, hidden: true }));
}

// Diálogo para añadir (sin `plazo`) o editar. `guardar(datos)` y `borrar()` devuelven una
// promesa; el diálogo se cierra si se cumple (`borrar`, si da true).
function abrirDialogo({ plazo = null, guardar, borrar }) {
  const anterior = document.activeElement;
  const nombre = plazo ? null : el('input', {
    type: 'text', name: 'nombre', id: 'plazo-nombre', class: 'campo__control', maxlength: NOMBRE_MAX, autocomplete: 'off',
    'aria-describedby': 'error-plazo-nombre',
  });
  const sitio = el('select', { name: 'sitio', id: 'plazo-sitio', class: 'campo__control' },
    CATEGORIAS.map((c) => el('option', { value: c, text: c })));
  const dias = el('input', {
    type: 'text', name: 'dias', id: 'plazo-dias', class: 'campo__control', inputmode: 'numeric', autocomplete: 'off',
    'aria-describedby': 'error-plazo-dias',
  });
  if (plazo) {
    sitio.value = plazo.sitio;
    dias.value = String(plazo.dias);
  }
  const aviso = el('p', { class: 'formulario__aviso', role: 'alert', hidden: true });
  const botonBorrar = plazo && el('button', { type: 'button', class: 'btn btn--bloque btn--peligro', text: 'Borrar' });
  const botonCancelar = el('button', { type: 'button', class: 'btn btn--bloque btn--secundario', text: 'Cancelar' });
  const form = el('form', { class: 'dialogo-plazo__campos', novalidate: true },
    nombre && campo('nombre', 'Nombre', nombre),
    campo('sitio', 'Dónde lo guardas', sitio),
    campo('dias', 'Días que dura', dias),
    aviso,
    el('div', { class: 'dialogo__acciones' },
      el('button', { type: 'submit', class: 'btn btn--bloque btn--primario', text: 'Guardar' }),
      botonBorrar,
      botonCancelar));
  const dialogo = el('dialog', { class: 'dialogo dialogo-plazo', 'aria-labelledby': 'plazo-titulo' },
    el('h2', { id: 'plazo-titulo', class: 'dialogo__titulo', text: plazo ? plazo.nombre : 'Añadir plazo' }),
    form);

  const cerrar = () => {
    if (dialogo.open) dialogo.close();
    dialogo.remove();
    if (anterior instanceof HTMLElement && anterior.isConnected) anterior.focus();
  };
  dialogo.addEventListener('cancel', (evento) => {
    evento.preventDefault();
    cerrar();
  });
  botonCancelar.addEventListener('click', cerrar);

  let ocupado = false;
  const hacer = async (operacion) => {
    if (ocupado) return;
    ocupado = true;
    aviso.hidden = true;
    try {
      if ((await operacion()) !== false) cerrar();
    } catch (error) {
      if (!(error instanceof ErrorLimitePlazos)) console.error('No se pudo cambiar el plazo:', error);
      aviso.textContent = error instanceof ErrorLimitePlazos
        ? `Has llegado al máximo de ${PLAZOS_MAX} plazos`
        : 'No se pudo guardar el cambio. Inténtalo de nuevo.';
      aviso.hidden = false;
    }
    ocupado = false;
  };

  form.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const escrito = dias.value.trim();
    const datos = {
      nombre: plazo ? plazo.nombre : nombre.value.trim(),
      sitio: sitio.value,
      dias: /^\d+$/.test(escrito) ? Number(escrito) : Number.NaN,
      origen: 'tu',
    };
    const errores = validarPlazo(datos);
    const controles = { ...(nombre && { nombre }), sitio, dias };
    for (const [clave, control] of Object.entries(controles)) {
      const mensaje = form.querySelector(`#error-plazo-${clave}`);
      mensaje.textContent = errores[clave] ?? '';
      mensaje.hidden = !errores[clave];
      control.toggleAttribute('aria-invalid', false);
      if (errores[clave]) control.setAttribute('aria-invalid', 'true');
    }
    const primero = Object.keys(controles).find((clave) => errores[clave]);
    if (primero) controles[primero].focus();
    else hacer(() => guardar(datos));
  });
  botonBorrar?.addEventListener('click', () => hacer(borrar));

  document.body.append(dialogo);
  dialogo.showModal();
  (nombre ?? dias).focus();
}

// Crea la pantalla. Devuelve { elemento, cargado } como las demás.
export function crearPantallaPlazos({ almacen: almacenInyectado = {}, confirmar = confirmarDialogo } = {}) {
  const almacen = { listarPlazos, guardarPlazo, borrarPlazo, ...almacenInyectado };
  const elemento = el('section', { class: 'plazos-aprendidos' });

  function fila(plazo) {
    return el('li', {}, el('button', { type: 'button', class: 'plazo-aprendido', onClick: () => editar(plazo) },
      el('span', { class: 'plazo-aprendido__nombre', text: plazo.nombre }), ' ',
      el('span', { class: 'plazo-aprendido__datos', text: `${plazo.sitio} · ${textoDias(plazo.dias)} · ${ORIGEN[plazo.origen] ?? ''}` })));
  }

  function pintar(plazos) {
    elemento.replaceChildren(
      el('button', { type: 'button', class: 'btn btn--primario btn--bloque', onClick: anadir },
        icono(ICONOS.mas), el('span', { text: 'Añadir plazo' })),
      plazos.length > 0
        ? el('ul', { class: 'plazos-aprendidos__lista' }, ordenar(plazos).map(fila))
        : el('p', { class: 'plazos-aprendidos__vacio', text: 'Aún no hay plazos aprendidos' }));
  }

  async function cargar() {
    try {
      pintar(await almacen.listarPlazos());
    } catch (error) {
      console.error('No se pudieron cargar los plazos:', error);
      elemento.replaceChildren(el('div', { class: 'formulario__estado', role: 'alert' },
        el('p', { class: 'formulario__estado-titulo', text: 'No se pudieron cargar los plazos' }),
        el('button', { type: 'button', class: 'btn btn--secundario', text: 'Reintentar', onClick: cargar })));
    }
  }

  function anadir() {
    abrirDialogo({
      guardar: async (datos) => {
        await almacen.guardarPlazo(datos);
        await cargar();
      },
    });
  }

  function editar(plazo) {
    abrirDialogo({
      plazo,
      guardar: async (datos) => {
        await almacen.guardarPlazo(datos, { sustituye: plazo.id });
        await cargar();
      },
      borrar: async () => {
        const seguro = await confirmar({
          titulo: `¿Borrar el plazo de «${plazo.nombre}»?`,
          mensaje: 'La app dejará de proponerlo.',
          aceptar: 'Borrar',
          peligro: true,
        });
        if (!seguro) return false;
        await almacen.borrarPlazo(plazo.id);
        await cargar();
        return true;
      },
    });
  }

  return { elemento, cargado: cargar() };
}
