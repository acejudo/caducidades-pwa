// Pantallas Nuevo producto y Editar producto (un único formulario).
// Spec: openspec/specs/product-form. No importa ui.js, auth.js ni config.js, para poder
// probarse sin config.local.js (tests/navegador/formulario.test.js).

import {
  obtenerProducto, crearProducto, actualizarProducto, eliminarProducto, guardarFoto, obtenerFoto, ErrorLimiteProductos,
  listarPlazos, guardarPlazo,
} from './storage.js';
import { CATEGORIAS, UNIDADES, NOTAS_MAX, PRODUCTOS_MAX, CANTIDAD_MAX, PLAZOS, TIENDAS } from './constantes.js';
import {
  ErrorValidacion, fechaLocal, esFechaValida, sumarPlazo, diasRestantes, textoRelativo, nivelUrgencia,
} from './productos.js';
import { ICONOS } from './iconos.js';
import { volver, reemplazar } from './router.js';
import { confirmar as confirmarDialogo } from './dialogo.js';
import { el, icono } from './utils.js';
import { leerBorrador, guardarBorrador, descartarBorrador } from './borradores.js';
import { fotoDeProducto, sugerirFoto } from './fotos.js';
import { plazoDeProducto, proponerFecha } from './plazos.js';
import { validarPlazo, diasEntre, buscarAprendido } from './aprendidos.js';
import { clavePorDefecto } from './clave-claude.js';
import { crearClienteClaude, ErrorClaude, MENSAJES_CLAUDE } from './claude.js';
import {
  INSTRUCCIONES as INSTRUCCIONES_SUGERENCIA, ESQUEMA as ESQUEMA_SUGERENCIA, MAX_TOKENS as MAX_TOKENS_SUGERENCIA,
  validarSugerencia, aPlazos,
} from './sugerencia.js';
import { tiendaPorDefecto } from './ultima-tienda.js';
import { pintarFoto } from './fotos-reales.js';
import { mostrarAviso, conIndicadorDeCarga } from './feedback.js';

// Las pruebas lo importan desde aquí.
export { descartarBorradores } from './borradores.js';

const SIN_FOTO = Object.freeze({ tipo: 'ninguna', valor: null });

// Valores del formulario de alta (como texto, tal cual van en los controles).
const VALORES_ALTA = Object.freeze({
  nombre: '',
  fechaCompra: '',
  tienda: '',
  fechaCaducidad: '',
  cantidad: '1',
  unidad: 'ud',
  categoria: 'Nevera',
  notas: '',
});

function valoresDeProducto(producto) {
  return {
    nombre: producto.nombre,
    fechaCompra: producto.fechaCompra ?? '',
    tienda: producto.tienda ?? '',
    fechaCaducidad: producto.fechaCaducidad,
    cantidad: String(producto.cantidad).replace('.', ','),
    unidad: producto.unidad,
    categoria: producto.categoria,
    notas: producto.notas ?? '',
  };
}

// Cantidad escrita (con coma o punto) como número; NaN si no es un número.
function leerCantidad(texto) {
  const limpio = texto.trim().replace(',', '.');
  return limpio === '' ? Number.NaN : Number(limpio);
}

function escribirCantidad(numero) {
  return String(Math.round(numero * 100) / 100).replace('.', ',');
}

// Botones − y +: + suma 1 (o pone 1 si no hay un número) y queda desactivado si pasaría de
// CANTIDAD_MAX; − resta 1 y queda desactivado en 1 o menos (design.md §2).
function activarCantidad({ cantidad }, { restar, sumar }) {
  const actualizar = () => {
    const n = leerCantidad(cantidad.value);
    restar.disabled = !(n > 1);
    sumar.disabled = Number.isFinite(n) && n + 1 > CANTIDAD_MAX;
  };
  const cambiar = (delta) => {
    const n = leerCantidad(cantidad.value);
    cantidad.value = escribirCantidad(Number.isFinite(n) ? n + delta : 1);
    cantidad.dispatchEvent(new Event('input', { bubbles: true }));
  };
  sumar.addEventListener('click', () => cambiar(1));
  restar.addEventListener('click', () => cambiar(-1));
  cantidad.addEventListener('input', actualizar);
  actualizar();
}

// Botón ✕ junto a la fecha de compra: la deja vacía y pasa el foco al campo; desactivado
// con el campo vacío (product-form, "Quitar la fecha de compra"). Devuelve la función que
// actualiza su estado, para llamarla tras aplicar un borrador.
function activarQuitarFecha({ fechaCompra }, { quitarFecha }) {
  const actualizar = () => { quitarFecha.disabled = !fechaCompra.value; };
  quitarFecha.addEventListener('click', () => {
    fechaCompra.value = '';
    fechaCompra.dispatchEvent(new Event('input', { bubbles: true }));
    fechaCompra.dispatchEvent(new Event('change', { bubbles: true }));
    fechaCompra.focus();
  });
  fechaCompra.addEventListener('input', actualizar);
  fechaCompra.addEventListener('change', actualizar);
  actualizar();
  return actualizar;
}

// Plazos rápidos bajo la fecha de caducidad (product-form, "Plazos rápidos de caducidad";
// design.md §4): cada botón pone hoy + su plazo y lanza input y change (así se limpia el
// error y se guarda en el borrador). Está marcado el plazo que da la fecha actual, y junto
// a la etiqueta se ve cuánto falta, con el color de su urgencia, y "Estimada" si la fecha es
// la propuesta. Devuelve la función que lo actualiza, para llamarla al proponer una fecha.
function activarPlazos({ fechaCaducidad }, { plazos, ayudaCaducidad: ayuda, botones }, hoy, esEstimada) {
  const actualizar = () => {
    const valor = fechaCaducidad.value;
    botones.quitarCaducidad.disabled = !valor;
    const base = fechaLocal(hoy());
    plazos.forEach((boton, i) => {
      boton.setAttribute('aria-pressed', String(Boolean(valor) && sumarPlazo(base, PLAZOS[i]) === valor));
    });
    const valida = esFechaValida(valor);
    const dias = valida ? diasRestantes(valor, hoy()) : null;
    ayuda.textContent = valida ? `${esEstimada() ? 'Estimada · ' : ''}${textoRelativo(dias)}` : '';
    for (const nivel of ['rojo', 'naranja', 'verde']) {
      ayuda.classList.toggle(`urgencia-texto--${nivel}`, valida && nivelUrgencia(dias) === nivel);
    }
  };
  plazos.forEach((boton, i) => boton.addEventListener('click', () => {
    fechaCaducidad.value = sumarPlazo(fechaLocal(hoy()), PLAZOS[i]);
    fechaCaducidad.dispatchEvent(new Event('input', { bubbles: true }));
    fechaCaducidad.dispatchEvent(new Event('change', { bubbles: true }));
  }));
  fechaCaducidad.addEventListener('input', actualizar);
  fechaCaducidad.addEventListener('change', actualizar);
  actualizar();
  return actualizar;
}

// Notas plegadas (product-form, "Notas plegadas"; design.md §6): "Añadir notas" muestra el
// campo y le pasa el foco. Con notas escritas (la edición o un borrador) ya se ve
// desplegado. Plegar o desplegar no cambia ningún valor, así que no cuenta como cambio.
function activarNotas({ notas }, { boton, zona }) {
  const desplegar = () => {
    zona.hidden = false;
    boton.hidden = true;
    boton.setAttribute('aria-expanded', 'true');
  };
  boton.addEventListener('click', () => {
    desplegar();
    notas.focus();
  });
  if (notas.value.trim()) desplegar();
  else zona.hidden = true;
}

function opciones(lista, actual) {
  // Una unidad guardada que no está en la lista se añade para no perderla.
  const valores = lista.includes(actual) || !actual ? lista : [...lista, actual];
  return valores.map((valor) => el('option', { value: valor, text: valor }));
}

// `ayuda`: un texto que va en la línea de la etiqueta, a la derecha (el "En 7 días" de la
// fecha de caducidad); fuera del <label> para no cambiar el nombre del campo.
function campo(nombre, etiqueta, contenido, { obligatorio = false, opcional = false, ayuda = null, id = null } = {}) {
  const label = el('label', { class: 'campo__etiqueta', for: `campo-${nombre}` },
    etiqueta,
    obligatorio && el('span', { class: 'campo__obligatorio', 'aria-hidden': 'true', text: ' *' }),
    opcional && el('span', { class: 'campo__opcional', text: ' (opcional)' }));
  return el('div', { class: 'campo', 'data-campo': nombre, id },
    ayuda ? el('div', { class: 'campo__cabecera' }, label, ayuda) : label,
    contenido,
    el('p', { class: 'campo__error', id: `error-${nombre}`, hidden: true }),
  );
}

// Miniatura de la foto, a la izquierda del Nombre (product-form, "Zona de foto"): la foto
// actual, o la cámara si no hay ninguna, con una insignia de cámara. Es un enlace a Elegir
// foto; como solo tiene imágenes, su nombre accesible va en aria-label e incluye el de la
// foto. `repintar(foto, imagen)` la cambia sin rehacer el formulario (la sugerencia por el
// nombre) y devuelve una promesa que se resuelve cuando la foto real ya se ve.
const LADO_MINIATURA = 72;

function nombreDeMiniatura(actual) {
  if (!actual) return 'Elegir foto';
  return `Cambiar foto: ${actual.tipo === 'real' ? 'tu foto' : actual.nombre}`;
}

function miniaturaDeFoto(href, { obtenerFoto: leerFoto }) {
  const marco = el('span', { class: 'miniatura-foto__imagen' });
  const zona = el('a', { href, class: 'miniatura-foto' },
    marco,
    el('span', { class: 'miniatura-foto__insignia', 'aria-hidden': 'true' }, icono(ICONOS.camara)));
  function repintar(foto, imagen = null) {
    const actual = fotoDeProducto({ foto });
    zona.setAttribute('aria-label', nombreDeMiniatura(actual));
    zona.classList.toggle('miniatura-foto--vacia', !actual);
    return pintarFoto(marco, { foto }, {
      imagen,
      obtenerFoto: leerFoto,
      ancho: LADO_MINIATURA,
      alto: LADO_MINIATURA,
      generico: actual ? ICONOS.producto : ICONOS.camara,
    });
  }
  return { zona, repintar };
}

function construirFormulario(valores, { edicion, hrefFoto, foto, imagen, obtenerFoto: leerFoto }) {
  const control = (tag, nombre, attrs = {}) => el(tag, { id: `campo-${nombre}`, name: nombre, class: 'campo__control', ...attrs });

  const nombre = control('input', 'nombre', {
    type: 'text', autocomplete: 'off', enterkeyhint: 'next', placeholder: 'Ej. Leche, Yogur, Pollo', required: true,
  });
  const fechaCompra = control('input', 'fechaCompra', { type: 'date' });
  const quitarFecha = el('button', { type: 'button', class: 'campo__quitar', 'aria-label': 'Quitar fecha de compra' },
    icono(ICONOS.cerrar));
  const tienda = control('select', 'tienda', {});
  tienda.append(el('option', { value: '', text: 'Sin tienda' }), ...opciones(TIENDAS, valores.tienda));
  const fechaCaducidad = control('input', 'fechaCaducidad', {
    type: 'date', required: true, 'aria-describedby': DESCRIPCION_BASE.fechaCaducidad,
  });
  const quitarCaducidad = el('button', { type: 'button', class: 'campo__quitar', 'aria-label': 'Quitar fecha de caducidad' },
    icono(ICONOS.cerrar));
  const ayudaCaducidad = el('span', { class: 'campo__ayuda', id: DESCRIPCION_BASE.fechaCaducidad });
  // claude-suggestion: en la línea de la etiqueta, oculto hasta que se pueda usar.
  const sugerir = el('button', { type: 'button', class: 'sugerir', hidden: true, text: 'Sugerir con Claude' });
  const mensajeSugerencia = el('p', { class: 'sugerencia__mensaje', role: 'status' });
  const plazos = PLAZOS.map((plazo) => el('button', {
    type: 'button', class: 'plazo', 'aria-pressed': 'false', text: plazo.texto,
  }));
  const cantidad = control('input', 'cantidad', { type: 'text', inputmode: 'decimal', autocomplete: 'off', class: 'campo__control cantidad__valor' });
  const unidad = el('select', { name: 'unidad', class: 'campo__control cantidad__unidad', 'aria-label': 'Unidad' },
    opciones(UNIDADES, valores.unidad));
  // "Dónde lo guardas": un radio por categoría, a la vista como un control segmentado.
  const ubicacion = el('fieldset', { class: 'campo segmentado', 'data-campo': 'categoria' },
    el('legend', { class: 'campo__etiqueta', text: 'Dónde lo guardas' }),
    el('div', { class: 'segmentado__opciones' },
      CATEGORIAS.map((valor, i) => el('label', { class: 'segmentado__opcion' },
        el('input', {
          type: 'radio', name: 'categoria', value: valor, class: 'segmentado__radio', id: i === 0 ? 'campo-categoria' : null,
        }),
        el('span', { text: valor })))),
    el('p', { class: 'campo__error', id: 'error-categoria', hidden: true }));
  const notas = control('textarea', 'notas', { rows: 2, maxlength: NOTAS_MAX, placeholder: 'Añade cualquier detalle útil…' });
  // Notas plegadas tras "Añadir notas (opcional)" (design.md §6).
  const zonaNotas = campo('notas', 'Notas', notas, { opcional: true, id: 'campo-notas-zona' });
  const botonNotas = el('button', {
    type: 'button', class: 'campo-plegado', 'aria-expanded': 'false', 'aria-controls': zonaNotas.id,
  }, icono(ICONOS.mas), el('span', {}, 'Añadir notas', el('span', { class: 'campo__opcional', text: ' (opcional)' })));

  const restar = el('button', { type: 'button', class: 'cantidad__boton', 'data-accion': 'restar', 'aria-label': 'Restar uno', text: '−' });
  const sumar = el('button', { type: 'button', class: 'cantidad__boton', 'data-accion': 'sumar', 'aria-label': 'Sumar uno', text: '+' });

  // En la fila fija, solo "Guardar", a todo el ancho: se vuelve sin guardar con la flecha.
  const guardar = el('button', { type: 'submit', class: 'btn btn--primario btn--bloque formulario__guardar', text: 'Guardar' });
  const aviso = el('p', { class: 'formulario__aviso', role: 'alert', hidden: true });

  const miniatura = miniaturaDeFoto(hrefFoto, { obtenerFoto: leerFoto });
  const pintada = miniatura.repintar(foto, imagen);

  const form = el('form', { class: 'formulario', novalidate: true },
    el('div', { class: 'formulario__cabeza' },
      miniatura.zona,
      campo('nombre', 'Nombre', nombre, { obligatorio: true })),
    el('div', { class: 'formulario__compra' },
      campo('fechaCompra', 'Fecha de compra', el('div', { class: 'campo__fila' }, fechaCompra, quitarFecha), { opcional: true }),
      campo('tienda', 'Tienda', tienda)),
    campo('fechaCaducidad', 'Fecha de caducidad', [el('div', { class: 'campo__fila' }, fechaCaducidad, quitarCaducidad), el('div', { class: 'plazos' }, plazos), mensajeSugerencia],
      { obligatorio: true, ayuda: el('span', { class: 'campo__cabecera-fin' }, ayudaCaducidad, sugerir) }),
    ubicacion,
    campo('cantidad', 'Cantidad', el('div', { class: 'cantidad' },
      el('div', { class: 'cantidad__grupo' }, restar, cantidad, sumar), unidad)),
    botonNotas,
    zonaNotas,
    // Guardar queda fijo abajo. Eliminar es la papelera de la cabecera
    // (`accionCabecera`), para que la edición quepa sin scroll.
    el('div', { class: 'formulario__acciones' }, aviso, guardar),
  );

  // La categoría son radios: su RadioNodeList tiene `.value` de lectura y escritura, así
  // que se trata como cualquier otro control (design.md §5).
  const controles = { nombre, fechaCompra, tienda, fechaCaducidad, cantidad, unidad, categoria: form.elements.categoria, notas };
  for (const [clave, c] of Object.entries(controles)) c.value = valores[clave];

  return {
    form,
    controles,
    botones: { restar, sumar, quitarFecha, quitarCaducidad, guardar },
    plazos,
    ayudaCaducidad,
    sugerir,
    mensajeSugerencia,
    notasPlegadas: { boton: botonNotas, zona: zonaNotas },
    aviso,
    miniatura,
    pintada,
  };
}

// Orden de los campos en pantalla (para enfocar el primero con error). La unidad
// comparte campo con la cantidad.
const ORDEN_CAMPOS = ['nombre', 'fechaCompra', 'tienda', 'fechaCaducidad', 'categoria', 'cantidad', 'notas'];
const CAMPO_DE = { unidad: 'cantidad' };
// Lo que describe siempre a un control, haya error o no.
const DESCRIPCION_BASE = Object.freeze({ fechaCaducidad: 'ayuda-fechaCaducidad' });
const CONTROL_DE = { cantidad: 'cantidad' };

function leerValores(controles) {
  return Object.fromEntries(Object.entries(controles).map(([clave, c]) => [clave, c.value]));
}

// aria-describedby de un control sin error (la ayuda de la fecha) y con él (más el error).
function describirControl(c, campo, conError) {
  const ids = [DESCRIPCION_BASE[campo], conError && `error-${campo}`].filter(Boolean);
  if (ids.length) c.setAttribute('aria-describedby', ids.join(' '));
  else c.removeAttribute('aria-describedby');
}

function limpiarError(form, controles, campo) {
  const contenedor = form.querySelector(`.campo[data-campo="${campo}"]`);
  contenedor?.classList.remove('campo--error');
  const error = form.querySelector(`#error-${campo}`);
  if (error) {
    error.hidden = true;
    error.textContent = '';
  }
  for (const c of elementosDe(controles[CONTROL_DE[campo] ?? campo])) {
    c.removeAttribute('aria-invalid');
    describirControl(c, campo, false);
  }
}

// Elementos de un control: uno, o los radios de "Dónde lo guardas".
function elementosDe(control) {
  if (!control) return [];
  return control instanceof RadioNodeList ? [...control] : [control];
}

// Pinta los errores de validación junto a cada campo y enfoca el primero.
function mostrarErrores(form, controles, campos, aviso) {
  const porCampo = {};
  for (const [clave, mensaje] of Object.entries(campos)) {
    const campo = CAMPO_DE[clave] ?? clave;
    if (!ORDEN_CAMPOS.includes(campo)) {
      aviso.textContent = mensaje; // p. ej. la foto, que no tiene control visible
      aviso.hidden = false;
      continue;
    }
    porCampo[campo] = porCampo[campo] ? `${porCampo[campo]} ${mensaje}` : mensaje;
  }
  for (const [campo, mensaje] of Object.entries(porCampo)) {
    form.querySelector(`.campo[data-campo="${campo}"]`).classList.add('campo--error');
    const error = form.querySelector(`#error-${campo}`);
    error.textContent = mensaje;
    error.hidden = false;
    for (const c of elementosDe(controles[CONTROL_DE[campo] ?? campo])) {
      c.setAttribute('aria-invalid', 'true');
      describirControl(c, campo, true);
    }
  }
  const primero = ORDEN_CAMPOS.find((campo) => porCampo[campo]);
  if (primero) elementosDe(controles[CONTROL_DE[primero] ?? primero])[0]?.focus();
}

// Crea la pantalla. Sin `id` es Nuevo producto; con `id`, Editar producto.
// Devuelve { elemento, cargado } como el Listado. Las dependencias se pueden sustituir
// en las pruebas (design.md §1).
export function crearPantallaFormulario({
  id = null,
  almacen: almacenInyectado = {},
  navegacion = { volver, reemplazar },
  confirmar = confirmarDialogo,
  // Aviso breve tras guardar o eliminar y retraso del indicador de carga (ui-feedback).
  avisar = mostrarAviso,
  retrasoCarga,
  // Fecha de hoy para rellenar la fecha de compra del alta (product-form).
  hoy = () => new Date(),
  // Última tienda guardada en este dispositivo (product-form, "Última tienda").
  ultimaTienda = tiendaPorDefecto,
  // Sugerir con Claude (claude-suggestion): clave, cliente y estado de la red.
  claveClaude = clavePorDefecto,
  clienteClaude = crearClienteClaude({ clave: () => claveClaude.leer() }),
  red = { enLinea: () => navigator.onLine, objetivo: window },
} = {}) {
  // Las pruebas sustituyen solo las operaciones que les interesan.
  const almacen = {
    obtenerProducto, crearProducto, actualizarProducto, eliminarProducto, guardarFoto, obtenerFoto,
    listarPlazos, guardarPlazo,
    ...almacenInyectado,
  };
  const elemento = el('section', { class: 'formulario-pantalla' });
  const edicion = id !== null;

  const clave = edicion ? `editar:${id}` : 'nuevo';
  const hrefFoto = edicion ? `#/producto/${encodeURIComponent(id)}/editar/foto` : '#/producto/nuevo/foto';
  let producto = null;
  let fotoActual = SIN_FOTO;
  // Blob de una foto real elegida en Elegir foto y aún no guardada (design.md §4).
  let imagenActual = null;
  // true si la foto actual la eligió el usuario o es la guardada del producto (design.md §2).
  let fotoElegida = false;
  // true si el sitio y la fecha de caducidad los puso el usuario: el alta no los propone.
  let sitioElegido = false;
  let fechaElegida = false;
  // Plazos aprendidos, para proponer en el alta.
  let aprendidos = [];
  // Plazos que sugirió Claude en este alta: se proponen como los aprendidos, pero solo se
  // guardan al guardar el producto (design.md §2).
  let sugeridos = [];
  const conocidos = () => [...aprendidos, ...sugeridos];
  let estadoInicial = '';

  function pintarEstado(titulo, accion) {
    if (accionCabecera) accionCabecera.hidden = true;
    elemento.replaceChildren(el('div', { class: 'formulario__estado', role: 'alert' },
      el('p', { class: 'formulario__estado-titulo', text: titulo }),
      accion));
  }

  async function cargar() {
    let valores = { ...VALORES_ALTA, fechaCompra: fechaLocal(hoy()), tienda: ultimaTienda.leer() ?? '' };
    if (edicion) {
      try {
        producto = await conIndicadorDeCarga(elemento, almacen.obtenerProducto(id), { retraso: retrasoCarga });
      } catch (error) {
        console.error('No se pudo cargar el producto:', error);
        pintarEstado('No se pudo cargar el producto',
          el('button', { type: 'button', class: 'btn btn--secundario', text: 'Reintentar', onClick: cargar }));
        return;
      }
      if (!producto) {
        pintarEstado('Este producto no existe o se ha eliminado',
          el('a', { href: '#/listado', class: 'btn btn--secundario', text: 'Volver al listado' }));
        return;
      }
      valores = valoresDeProducto(producto);
    } else {
      // Sin ellos, las propuestas salen de la tabla fija.
      aprendidos = await almacen.listarPlazos().catch((error) => {
        console.warn('No se pudieron leer los plazos aprendidos:', error);
        return [];
      });
    }
    // La foto guardada (o ninguna en el alta), salvo que el borrador traiga otra: la
    // de antes de ir a Elegir foto o la elegida allí (design.md §3).
    const fotoGuardada = producto?.foto ?? SIN_FOTO;
    const borrador = leerBorrador(clave);
    descartarBorrador(clave);
    fotoActual = borrador?.foto ?? fotoGuardada;
    imagenActual = borrador?.foto ? (borrador.imagen ?? null) : null;
    // Si la foto la eligió el usuario (o es la que ya tenía el producto), el nombre no la
    // cambia (design.md §2). Un borrador con foto y sin la marca viene de Elegir foto.
    fotoElegida = borrador?.fotoElegida ?? (borrador?.foto ? true : fotoGuardada.tipo !== 'ninguna');
    // Unos valores de borrador sin la marca se tratan como del usuario: no se pierden.
    sitioElegido = edicion || (borrador?.sitioElegido ?? Boolean(borrador?.valores?.categoria));
    fechaElegida = edicion || (borrador?.fechaElegida ?? Boolean(borrador?.valores?.fechaCaducidad));
    sugeridos = borrador?.sugeridos ?? [];
    const partes = construirFormulario(valores, {
      edicion, hrefFoto, foto: fotoActual, imagen: imagenActual, obtenerFoto: almacen.obtenerFoto,
    });
    // Lo que se compara para saber si hay cambios sin guardar (design.md §5): los
    // valores y la foto guardados, así un borrador recuperado cuenta como cambios.
    estadoInicial = JSON.stringify({ valores: leerValores(partes.controles), foto: fotoGuardada });
    aplicarValores(partes.controles, borrador?.valores);
    activarCantidad(partes.controles, partes.botones);
    activarQuitarFecha(partes.controles, partes.botones);
    activarPropuestas(partes);
    activarNotas(partes.controles, partes.notasPlegadas);
    activarGuardado(partes);
    prepararVolver(partes);
    avisoActual = partes.aviso;
    activarSugerencia(partes);
    // Ir a Elegir foto guarda lo escrito para recuperarlo al volver (design.md §7).
    partes.miniatura.zona.addEventListener('click', () => guardarBorrador(clave, {
      valores: leerValores(partes.controles),
      foto: fotoActual,
      fotoElegida,
      sitioElegido,
      fechaElegida,
      sugeridos,
      ...(imagenActual && { imagen: imagenActual }),
    }));
    elemento.replaceChildren(partes.form);
    if (accionCabecera) accionCabecera.hidden = false;
    await partes.pintada;
  }

  // Foto sugerida por el nombre (product-form, "Foto sugerida por el nombre"): mientras la
  // foto no la haya elegido el usuario, cada cambio del nombre pone la ilustración que
  // sugiere, o ninguna. Nunca toca una foto real.
  function activarSugerencia({ controles, miniatura }) {
    controles.nombre.addEventListener('input', () => {
      if (fotoElegida || fotoActual.tipo === 'real') return;
      const sugerida = sugerirFoto(controles.nombre.value);
      const nueva = sugerida ? { tipo: 'predeterminada', valor: sugerida.id } : SIN_FOTO;
      if (nueva.tipo === fotoActual.tipo && nueva.valor === fotoActual.valor) return;
      fotoActual = nueva;
      imagenActual = null;
      miniatura.repintar(fotoActual);
    });
  }

  // Sitio y fecha de caducidad propuestos por el nombre en el alta (product-form, "Sitio
  // propuesto en el alta" y "Fecha de caducidad propuesta"). La propuesta se escribe sin
  // lanzar eventos: los eventos de esos campos significan que los ha tocado el usuario.
  function activarPropuestas(partes) {
    const { form, controles } = partes;
    const { nombre, fechaCompra, fechaCaducidad } = controles;
    const marcarFecha = () => { fechaElegida = true; };
    // Antes que activarPlazos, para que el texto ya no diga "Estimada".
    fechaCaducidad.addEventListener('input', marcarFecha);
    fechaCaducidad.addEventListener('change', marcarFecha);
    const actualizarPlazos = activarPlazos(controles, partes, hoy, () => !fechaElegida);

    const proponerCaducidad = () => {
      if (fechaElegida) return;
      const desde = fechaCompra.value || fechaLocal(hoy());
      fechaCaducidad.value = proponerFecha(nombre.value, controles.categoria.value, desde, conocidos()) ?? '';
      if (fechaCaducidad.value) limpiarError(form, controles, 'fechaCaducidad');
      actualizarPlazos();
    };
    // ✕ (product-form, "Quitar la fecha de caducidad"): en el alta, quitar una fecha del
    // usuario vuelve a la propuesta; quitar la estimada, o en la edición, deja el campo vacío.
    partes.botones.quitarCaducidad.addEventListener('click', () => {
      if (!edicion && fechaElegida) {
        fechaElegida = false;
        proponerCaducidad();
      } else {
        fechaCaducidad.value = '';
        fechaCaducidad.dispatchEvent(new Event('input', { bubbles: true }));
        fechaCaducidad.dispatchEvent(new Event('change', { bubbles: true }));
      }
      fechaCaducidad.focus();
    });
    if (edicion) return;

    nombre.addEventListener('input', () => {
      if (!sitioElegido) controles.categoria.value = plazoDeProducto(nombre.value, conocidos())?.sitio ?? VALORES_ALTA.categoria;
      proponerCaducidad();
    });
    const tocarSitio = () => {
      sitioElegido = true;
      proponerCaducidad();
    };
    // `click` también salta al tocar la opción que ya estaba marcada.
    for (const radio of controles.categoria) {
      radio.addEventListener('click', tocarSitio);
      radio.addEventListener('change', tocarSitio);
    }
    fechaCompra.addEventListener('input', proponerCaducidad);
    fechaCompra.addEventListener('change', proponerCaducidad);
    activarSugerirClaude(partes, proponerCaducidad);
  }

  // "Sugerir con Claude" (claude-suggestion). Solo pide al pulsar y solo envía el nombre.
  function activarSugerirClaude({ controles, sugerir, mensajeSugerencia }, proponerCaducidad) {
    const { nombre, fechaCaducidad } = controles;
    let preguntando = false;
    const actualizar = () => {
      sugerir.hidden = !nombre.value.trim() || Boolean(plazoDeProducto(nombre.value, conocidos()))
        || fechaElegida || !claveClaude.leer() || !red.enLinea();
    };
    nombre.addEventListener('input', () => {
      mensajeSugerencia.textContent = '';
      actualizar();
    });
    fechaCaducidad.addEventListener('input', actualizar);
    fechaCaducidad.addEventListener('change', actualizar);
    controles.categoria.forEach?.((radio) => radio.addEventListener('click', actualizar));
    // La red solo se escucha mientras el formulario está en la página.
    const escucha = new AbortController();
    const alCambiarRed = () => (sugerir.isConnected ? actualizar() : escucha.abort());
    red.objetivo.addEventListener('online', alCambiarRed, { signal: escucha.signal });
    red.objetivo.addEventListener('offline', alCambiarRed, { signal: escucha.signal });

    sugerir.addEventListener('click', async () => {
      if (preguntando) return;
      preguntando = true;
      sugerir.disabled = true;
      sugerir.textContent = 'Preguntando…';
      mensajeSugerencia.textContent = '';
      const nombreEnviado = nombre.value.trim();
      try {
        const respuesta = await clienteClaude.pedirJson({
          sistema: INSTRUCCIONES_SUGERENCIA,
          contenido: [{ tipo: 'texto', texto: nombreEnviado }],
          esquema: ESQUEMA_SUGERENCIA,
          maxTokens: MAX_TOKENS_SUGERENCIA,
        });
        const sugerencia = validarSugerencia(respuesta);
        if (!sugerencia) {
          mensajeSugerencia.textContent = 'Claude no sabe cuánto dura este producto.';
        } else {
          sugeridos = aPlazos(nombreEnviado, sugerencia);
          if (!sitioElegido) controles.categoria.value = sugerencia.sitio;
          proponerCaducidad();
        }
      } catch (error) {
        mensajeSugerencia.textContent = (error instanceof ErrorClaude && MENSAJES_CLAUDE[error.motivo]) || MENSAJES_CLAUDE.otro;
      }
      preguntando = false;
      sugerir.disabled = false;
      sugerir.textContent = 'Sugerir con Claude';
      actualizar();
    });
    actualizar();
  }

  function aplicarValores(controles, valores = {}) {
    for (const [campo, valor] of Object.entries(valores)) {
      if (!controles[campo]) continue;
      if (controles[campo].tagName === 'SELECT' && ![...controles[campo].options].some((o) => o.value === valor)) {
        controles[campo].append(el('option', { value: valor, text: valor }));
      }
      controles[campo].value = valor;
    }
  }

  // Lo que la flecha de volver de la cabecera pregunta antes de salir (product-form,
  // "Volver sin guardar"; design.md §7): con cambios, confirma "¿Descartar los cambios?".
  // Devuelve true si se puede salir; ui.js es quien vuelve. Sin formulario cargado (error
  // o producto inexistente) no hay nada que perder.
  let hayCambios = () => false;

  function prepararVolver({ controles }) {
    hayCambios = () => JSON.stringify({ valores: leerValores(controles), foto: fotoActual }) !== estadoInicial;
  }

  async function antesDeVolver() {
    if (hayCambios()) {
      const descartar = await confirmar({
        titulo: '¿Descartar los cambios?',
        mensaje: 'Lo que has escrito no se guardará.',
        aceptar: 'Descartar',
        cancelar: 'Seguir editando',
      });
      if (!descartar) return false;
    }
    descartarBorrador(clave);
    return true;
  }

  // Papelera de la cabecera (product-form, "Eliminar desde la edición"). Se crea y se
  // engancha una sola vez, aunque `cargar()` se repita con "Reintentar"; está oculta hasta
  // que hay un producto cargado.
  let avisoActual = null;
  const accionCabecera = edicion
    ? el('button', {
      type: 'button',
      class: 'cabecera__accion cabecera__accion--peligro',
      'aria-label': 'Eliminar producto',
      hidden: true,
    }, icono(ICONOS.eliminar))
    : null;
  accionCabecera?.addEventListener('click', async () => {
    if (!producto) return;
    const eliminarlo = await confirmar({
      titulo: `¿Eliminar «${producto.nombre}»?`,
      mensaje: 'Dejará de aparecer en la lista.',
      aceptar: 'Eliminar',
      peligro: true,
    });
    if (!eliminarlo) return;
    try {
      await almacen.eliminarProducto(id);
      descartarBorrador(clave);
      avisar('Producto eliminado');
      navegacion.reemplazar('/listado');
    } catch (error) {
      console.error('No se pudo eliminar el producto:', error);
      if (avisoActual) {
        avisoActual.textContent = 'No se pudo eliminar el producto. Inténtalo de nuevo.';
        avisoActual.hidden = false;
      }
    }
  });

  // Aprende el plazo de un alta con la fecha puesta por el usuario (learned-shelf-life,
  // "Aprender al guardar un alta"). El producto ya está guardado: un fallo no se muestra.
  // Una fecha estimada sin tocar solo se aprende si viene de una sugerencia de Claude.
  async function aprender({ nombre, fechaCompra, fechaCaducidad, categoria }) {
    const dias = diasEntre(fechaCompra || fechaLocal(hoy()), fechaCaducidad);
    const deClaude = !fechaElegida && buscarAprendido(nombre, sugeridos)?.dias[categoria] === dias;
    if (!fechaElegida && !deClaude) return;
    const plazo = { nombre, sitio: categoria, dias, origen: fechaElegida ? 'tu' : 'claude' };
    if (Object.keys(validarPlazo(plazo)).length > 0) return;
    try {
      await almacen.guardarPlazo(plazo);
    } catch (error) {
      console.warn('No se pudo aprender el plazo:', error);
    }
  }

  function activarGuardado({ form, controles, botones, aviso }) {
    let guardando = false;

    // Al corregir un campo desaparece su error.
    form.addEventListener('input', (evento) => {
      const campo = evento.target.closest('.campo')?.dataset.campo;
      if (campo) limpiarError(form, controles, campo);
    });

    form.addEventListener('submit', async (evento) => {
      evento.preventDefault();
      if (guardando) return;
      guardando = true;
      botones.guardar.disabled = true;
      botones.guardar.textContent = 'Guardando…';
      aviso.hidden = true;
      ORDEN_CAMPOS.forEach((campo) => limpiarError(form, controles, campo));

      // La foto es la de la zona de foto: en la edición, la guardada si no se eligió otra.
      const datos = { ...leerValores(controles), foto: fotoActual };
      try {
        // Una foto real nueva se guarda antes que el producto: si falla, no se guarda nada.
        // Si después falla el producto, la foto queda sin usar y la borra la limpieza.
        if (imagenActual && fotoActual.tipo === 'real') await almacen.guardarFoto(fotoActual.valor, imagenActual);
        if (edicion) {
          await almacen.actualizarProducto(id, datos);
        } else {
          await almacen.crearProducto(datos);
          ultimaTienda.guardar(datos.tienda);
          await aprender(datos);
        }
        descartarBorrador(clave);
        avisar('Producto guardado');
        if (edicion) navegacion.reemplazar('/listado');
        else navegacion.volver();
      } catch (error) {
        if (error instanceof ErrorValidacion) {
          mostrarErrores(form, controles, error.campos, aviso);
        } else if (error instanceof ErrorLimiteProductos) {
          aviso.textContent = `Has llegado al máximo de ${PRODUCTOS_MAX} productos. Elimina alguno para añadir más.`;
          aviso.hidden = false;
        } else {
          console.error('No se pudo guardar el producto:', error);
          aviso.textContent = 'No se pudo guardar el producto. Inténtalo de nuevo.';
          aviso.hidden = false;
        }
        guardando = false;
        botones.guardar.disabled = false;
        botones.guardar.textContent = 'Guardar';
      }
    });
  }

  // `accionCabecera`: la papelera que ui.js pone en la cabecera (null en el alta).
  // `antesDeVolver`: lo llama la flecha de volver de la cabecera antes de salir.
  return { elemento, cargado: cargar(), accionCabecera, antesDeVolver };
}
