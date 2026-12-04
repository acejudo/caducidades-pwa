// Pantalla Leer ticket: foto, lectura con Claude, revisión y alta de los productos.
// Spec: receipt-import (y learned-shelf-life, "Aprender del ticket"). No importa ui.js,
// auth.js ni config.js (tests/navegador/leer-tique.test.js). La foto solo vive en memoria.

import { crearProductos, listarPlazos, guardarPlazo, ErrorLimiteProductos } from './storage.js';
import { clavePorDefecto } from './clave-claude.js';
import { crearClienteClaude, ErrorClaude, MENSAJES_CLAUDE } from './claude.js';
import { comprimirFoto, pintarFoto } from './fotos-reales.js';
import { sugerirFoto } from './fotos.js';
import {
  ESQUEMA, INSTRUCCIONES, MAX_TOKENS, validarLectura, proponerLinea, textoOmitidas,
} from './tique.js';
import { validarPlazo, diasEntre } from './aprendidos.js';
import { validarProducto, normalizarProducto, fechaLocal, sumarPlazo } from './productos.js';
import { CATEGORIAS, UNIDADES, TIENDAS, PRODUCTOS_MAX } from './constantes.js';
import { confirmar as confirmarDialogo } from './dialogo.js';
import { mostrarAviso } from './feedback.js';
import { reemplazar } from './router.js';
import { ICONOS } from './iconos.js';
import { el, icono } from './utils.js';

const LADO_TIQUE = 2000;
const LADO_MINIATURA = 44;

// Foto predeterminada que sugiere el nombre, o sin foto (receipt-import, "Foto de cada línea").
function fotoPara(nombre) {
  const sugerida = sugerirFoto(nombre);
  return sugerida ? { tipo: 'predeterminada', valor: sugerida.id } : { tipo: 'ninguna', valor: null };
}
const SIN_ALIMENTOS = 'No se ha podido leer ningún alimento. Prueba con otra foto más nítida.';

// Contenido de un Blob en base64, sin el prefijo "data:…;base64,".
function aBase64(blob) {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader();
    lector.onload = () => resolver(String(lector.result).split(',')[1] ?? '');
    lector.onerror = () => rechazar(lector.error);
    lector.readAsDataURL(blob);
  });
}

function opciones(lista, actual, vacia = null) {
  const valores = !actual || lista.includes(actual) ? lista : [...lista, actual];
  return [vacia && el('option', { value: '', text: vacia }), ...valores.map((v) => el('option', { value: v, text: v }))].filter(Boolean);
}

export function crearPantallaTique({
  clave = clavePorDefecto,
  cliente = crearClienteClaude({ clave: () => clave.leer() }),
  almacen: almacenInyectado = {},
  comprimir = comprimirFoto,
  navegacion = { reemplazar },
  confirmar = confirmarDialogo,
  avisar = mostrarAviso,
  hoy = () => new Date(),
} = {}) {
  const almacen = { crearProductos, listarPlazos, guardarPlazo, ...almacenInyectado };
  const elemento = el('section', { class: 'ticket' });
  let lectura = 0; // número de la lectura en curso: una respuesta antigua se ignora
  let foto = null; // { mediaType, datos } de la última foto, para reintentar
  let filas = []; // filas de la revisión
  let enRevision = false;

  // ---------- Inicio, lectura y errores ----------

  function botonesFoto() {
    const entrada = (origen, conCamara) => el('input', {
      type: 'file', accept: 'image/*', capture: conCamara ? 'environment' : null, hidden: true, 'data-origen': origen,
      onChange: (e) => {
        const [archivo] = e.currentTarget.files ?? [];
        e.currentTarget.value = '';
        if (archivo) leerArchivo(archivo);
      },
    });
    const camara = entrada('camara', true);
    const galeria = entrada('galeria', false);
    return el('div', { class: 'tique__botones' },
      el('button', { type: 'button', class: 'btn btn--primario', onClick: () => camara.click() }, icono(ICONOS.camara), el('span', { text: 'Hacer foto' })),
      el('button', { type: 'button', class: 'btn btn--secundario', onClick: () => galeria.click() }, icono(ICONOS.imagen), el('span', { text: 'Galería' })),
      camara, galeria);
  }

  function pintarInicio(mensaje = null, { reintentar = false } = {}) {
    enRevision = false;
    if (!clave.leer()) {
      elemento.replaceChildren(el('div', { class: 'tique__inicio' },
        el('p', { class: 'tique__estado', text: 'Para leer tickets hace falta la clave de Claude' }),
        el('a', { href: '#/ajustes/clave', class: 'btn btn--secundario btn--bloque', text: 'Clave de Claude' })));
      return;
    }
    elemento.replaceChildren(el('div', { class: 'tique__inicio' }, ...[
      mensaje
        ? el('p', { class: 'formulario__aviso', role: 'alert', text: mensaje })
        : el('p', { class: 'tique__ayuda', text: 'Haz una foto del ticket entero, con buena luz, o elígela de la galería. La foto no se guarda: solo se envía a Claude.' }),
      reintentar && foto && el('button', { type: 'button', class: 'btn btn--primario btn--bloque', text: 'Reintentar', onClick: () => leer() }),
      botonesFoto(),
    ].filter(Boolean)));
  }

  async function leerArchivo(archivo) {
    const numero = ++lectura;
    pintarLeyendo();
    try {
      const { blob } = await comprimir(archivo, { ladoMaximo: LADO_TIQUE });
      const datos = await aBase64(blob);
      if (numero !== lectura) return;
      foto = { mediaType: blob.type || 'image/jpeg', datos };
    } catch (error) {
      console.warn('No se pudo preparar la foto del ticket:', error?.name);
      if (numero === lectura) pintarInicio('No se pudo abrir la foto. Prueba con otra.');
      return;
    }
    await leer(numero);
  }

  function pintarLeyendo() {
    enRevision = false;
    elemento.replaceChildren(el('p', { class: 'tique__estado', role: 'status', text: 'Leyendo el ticket…' }));
  }

  async function leer(numero = ++lectura) {
    pintarLeyendo();
    let lectura_;
    let aprendidos;
    try {
      const respuesta = await cliente.pedirJson({
        sistema: INSTRUCCIONES,
        contenido: [{ tipo: 'imagen', ...foto }, { tipo: 'texto', texto: 'Lee este ticket.' }],
        esquema: ESQUEMA,
        maxTokens: MAX_TOKENS,
      });
      if (numero !== lectura) return;
      lectura_ = validarLectura(respuesta, hoy());
      aprendidos = await almacen.listarPlazos().catch(() => []);
    } catch (error) {
      if (numero !== lectura) return;
      const mensaje = (error instanceof ErrorClaude && MENSAJES_CLAUDE[error.motivo]) || MENSAJES_CLAUDE.otro;
      pintarInicio(mensaje, { reintentar: true });
      return;
    }
    if (numero !== lectura) return;
    if (lectura_.lineas.length === 0) {
      pintarInicio(SIN_ALIMENTOS);
      return;
    }
    pintarRevision(lectura_, aprendidos);
  }

  // ---------- Revisión ----------

  function pintarRevision({ tienda, fechaCompra, lineas, omitidas }, aprendidos) {
    enRevision = true;
    const selectTienda = el('select', { name: 'tienda', id: 'tique-tienda', class: 'campo__control' }, opciones(TIENDAS, tienda, 'Sin tienda'));
    selectTienda.value = tienda ?? '';
    const compra = el('input', { type: 'date', name: 'fechaCompra', id: 'tique-compra', class: 'campo__control', value: fechaCompra });
    compra.value = fechaCompra;
    const aviso = el('p', { class: 'formulario__aviso tique__aviso', role: 'alert', hidden: true });
    const boton = el('button', { type: 'button', class: 'btn btn--primario btn--bloque tique__anadir' });
    const desde = () => compra.value || fechaLocal(hoy());

    filas = lineas.map((linea, i) => crearFila(linea, proponerLinea(linea, aprendidos, desde()), i, actualizarBoton));

    function actualizarBoton() {
      const n = filas.filter((f) => f.marcado.checked).length;
      boton.textContent = n === 1 ? 'Añadir 1 producto' : `Añadir ${n} productos`;
      boton.disabled = n === 0;
    }
    compra.addEventListener('change', () => {
      for (const fila of filas) {
        if (!fila.fechaTocada && fila.propuesta.dias) fila.fecha.value = sumarPlazo(desde(), { dias: fila.propuesta.dias });
      }
    });
    boton.addEventListener('click', () => guardar({ selectTienda, desde, aviso, boton }));

    elemento.replaceChildren(...[
      el('div', { class: 'tique__cabeza' },
        el('div', { class: 'campo' }, el('label', { class: 'campo__etiqueta', for: 'tique-tienda', text: 'Tienda' }), selectTienda),
        el('div', { class: 'campo' }, el('label', { class: 'campo__etiqueta', for: 'tique-compra', text: 'Fecha de compra' }), compra)),
      omitidas > 0 && el('p', { class: 'tique__omitidas', text: `${textoOmitidas(omitidas)} (no son alimentos)` }),
      el('ul', { class: 'tique__lista' }, filas.map((f) => f.elemento)),
      el('div', { class: 'tique__barra' }, aviso, boton),
    ].filter(Boolean));
    actualizarBoton();
  }

  function crearFila(linea, propuesta, i, alMarcar) {
    const id = (campo) => `tique-${i}-${campo}`;
    const marcado = el('input', { type: 'checkbox', name: 'marcado', class: 'fila-tique__marca', 'aria-label': `Añadir ${linea.nombre}` });
    marcado.checked = true;
    const nombre = el('input', { type: 'text', name: 'nombre', id: id('nombre'), class: 'campo__control', 'aria-label': 'Nombre', autocomplete: 'off' });
    nombre.value = linea.nombre;
    const cantidad = el('input', { type: 'text', name: 'cantidad', inputmode: 'decimal', class: 'campo__control', 'aria-label': 'Cantidad' });
    cantidad.value = String(linea.cantidad).replace('.', ',');
    const unidad = el('select', { name: 'unidad', class: 'campo__control', 'aria-label': 'Unidad' }, opciones(UNIDADES, linea.unidad));
    unidad.value = linea.unidad;
    const sitio = el('select', { name: 'sitio', class: 'campo__control', 'aria-label': 'Dónde lo guardas' }, opciones(CATEGORIAS, propuesta.sitio));
    sitio.value = propuesta.sitio;
    const fecha = el('input', { type: 'date', name: 'fechaCaducidad', id: id('caducidad'), class: 'campo__control', 'aria-label': 'Fecha de caducidad' });
    fecha.value = propuesta.fechaCaducidad;
    const error = el('p', { class: 'campo__error', hidden: true });
    const miniatura = el('span', { class: 'fila-tique__foto', 'aria-hidden': 'true' });
    const repintar = () => pintarFoto(miniatura, { foto: fotoPara(nombre.value) }, { ancho: LADO_MINIATURA, alto: LADO_MINIATURA });
    repintar();
    nombre.addEventListener('input', repintar);
    const elemento = el('li', { class: 'fila-tique' },
      el('div', { class: 'fila-tique__cabeza' }, marcado, miniatura, nombre),
      el('div', { class: 'fila-tique__datos' }, cantidad, unidad, sitio),
      fecha,
      error);
    const fila = { elemento, marcado, nombre, cantidad, unidad, sitio, fecha, error, propuesta, fechaTocada: false, sitioTocado: false };
    fecha.addEventListener('input', () => { fila.fechaTocada = true; });
    fecha.addEventListener('change', () => { fila.fechaTocada = true; });
    sitio.addEventListener('change', () => { fila.sitioTocado = true; });
    marcado.addEventListener('change', () => {
      elemento.classList.toggle('fila-tique--desmarcada', !marcado.checked);
      alMarcar();
    });
    return fila;
  }

  async function guardar({ selectTienda, desde, aviso, boton }) {
    if (boton.disabled) return;
    aviso.hidden = true;
    const marcadas = filas.filter((f) => f.marcado.checked);
    let primeraMala = null;
    const datos = marcadas.map((fila) => {
      const producto = normalizarProducto({
        nombre: fila.nombre.value,
        cantidad: fila.cantidad.value,
        unidad: fila.unidad.value,
        categoria: fila.sitio.value,
        fechaCaducidad: fila.fecha.value,
        fechaCompra: desde(),
        tienda: selectTienda.value,
        foto: fotoPara(fila.nombre.value),
      });
      const errores = validarProducto(producto);
      const mensajes = Object.values(errores);
      fila.error.textContent = mensajes.join(' ');
      fila.error.hidden = mensajes.length === 0;
      if (mensajes.length > 0 && !primeraMala) primeraMala = errores.fechaCaducidad ? fila.fecha : fila.nombre;
      return producto;
    });
    if (primeraMala) {
      primeraMala.focus();
      return;
    }
    boton.disabled = true;
    try {
      await almacen.crearProductos(datos);
    } catch (error) {
      if (!(error instanceof ErrorLimiteProductos)) console.error('No se pudieron añadir los productos:', error?.name);
      aviso.textContent = error instanceof ErrorLimiteProductos
        ? `Se superaría el máximo de ${PRODUCTOS_MAX} productos. Elimina alguno o desmarca productos.`
        : 'No se pudieron añadir los productos. Inténtalo de nuevo.';
      aviso.hidden = false;
      boton.disabled = false;
      return;
    }
    await aprender(marcadas, datos);
    enRevision = false;
    avisar(datos.length === 1 ? '1 producto añadido' : `${datos.length} productos añadidos`);
    navegacion.reemplazar('/listado');
  }

  // learned-shelf-life, "Aprender del ticket".
  async function aprender(marcadas, datos) {
    for (const [i, fila] of marcadas.entries()) {
      const tocada = fila.fechaTocada || fila.sitioTocado;
      if (!tocada && fila.propuesta.origen !== 'claude') continue;
      const { nombre, categoria, fechaCompra, fechaCaducidad } = datos[i];
      const plazo = { nombre, sitio: categoria, dias: diasEntre(fechaCompra, fechaCaducidad), origen: tocada ? 'tu' : 'claude' };
      if (Object.keys(validarPlazo(plazo)).length > 0) continue;
      try {
        await almacen.guardarPlazo(plazo);
      } catch (error) {
        console.warn('No se pudo aprender el plazo:', error?.name);
      }
    }
  }

  // La flecha (app-navigation, "Volver con cambios sin guardar"): en la revisión pregunta;
  // en los demás estados sale y una lectura en curso se ignora.
  async function antesDeVolver() {
    if (enRevision) {
      const descartar = await confirmar({
        titulo: '¿Descartar los cambios?',
        mensaje: 'Los productos del ticket no se añadirán.',
        aceptar: 'Descartar',
        cancelar: 'Seguir editando',
      });
      if (!descartar) return false;
    }
    lectura += 1;
    enRevision = false;
    return true;
  }

  pintarInicio();
  return { elemento, antesDeVolver, cargado: Promise.resolve() };
}
