// Página Hoy, la primera del inicio: la pregunta por los caducados, una tira de 7 días y lo
// que caduca cada día. Spec: today-page. No importa ui.js, auth.js ni config.js, para poder
// probarse sin config.local.js (tests/navegador/hoy.test.js).

import { listarProductos, eliminarProductos, obtenerFoto as obtenerFotoGuardada } from './storage.js';
import { fechaLocal, nivelUrgencia, textoRelativo } from './productos.js';
import {
  DIAS_SEMANA, diaDeLaSemana, fechaConDia, gruposPorDia, semanaDesde, siguienteProducto, tituloSemana,
} from './calendario.js';
import { crearPreguntaCaducados, conservadosPorDefecto } from './pregunta-caducados.js';
import { avisosPorDefecto } from './avisos.js';
import { crearAvisoSincronizacion } from './estado-sincronizacion.js';
import { crearPestanasInicio, crearAccesoAjustes } from './pestanas-inicio.js';
import { crearBotonAnadir } from './menu-anadir.js';
import { confirmar as confirmarDialogo } from './dialogo.js';
import { mostrarAviso, conIndicadorDeCarga } from './feedback.js';
import { pintarFoto } from './fotos-reales.js';
import { ICONOS } from './iconos.js';
import { el, icono, vaciar } from './utils.js';

// Semana y día elegidos (`dia`, en días desde hoy, o null): se conservan al navegar dentro de
// la app. Valen para la fecha en que se eligieron; otro día se empieza de nuevo.
let posicion = { fecha: null, semana: 0, dia: null };

// Solo para las pruebas: como si se abriera la app otra vez.
export function reiniciarHoy() {
  posicion = { fecha: null, semana: 0, dia: null };
}

export function crearPantallaHoy({
  listar = listarProductos,
  hoy = () => new Date(),
  preferencia = avisosPorDefecto,
  conservados = conservadosPorDefecto,
  eliminarVarios = eliminarProductos,
  confirmar = confirmarDialogo,
  avisar = mostrarAviso,
  obtenerFoto = obtenerFotoGuardada,
  // El sincronizador de la app (lo pasa ui.js): aviso de cambios y relectura al terminar.
  sincronizador = null,
  retrasoCarga,
  contarPendientes,
} = {}) {
  const pestanasInicio = crearPestanasInicio({ actual: 'hoy', contarPendientes });
  let productos = [];
  let estado = 'cargando'; // 'cargando' | 'listo' | 'error'

  const pregunta = crearPreguntaCaducados({
    conservados,
    eliminar: eliminarVarios,
    confirmar,
    avisar,
    obtenerFoto,
    alEliminar: (ids) => {
      productos = productos.filter((p) => !ids.includes(p.id));
      pintar();
    },
    alTerminar: () => (tira.hidden ? botonAnadir : titulo).focus({ preventScroll: true }),
  });

  // ---------- Tira de días ----------

  const titulo = el('h2', { class: 'tira__titulo', tabindex: '-1', 'aria-live': 'polite' });
  const flecha = (nombre, svg, paso) => el('button', {
    type: 'button', class: 'tira__flecha', 'aria-label': nombre, onClick: () => cambiarSemana(paso),
  }, icono(svg));
  const anterior = flecha('Semana anterior', ICONOS.anterior, -1);
  const siguiente = flecha('Semana siguiente', ICONOS.siguiente, 1);
  // Los siete botones son siempre los mismos: solo cambia lo que muestran, y no se pierde el foco.
  const botonesDia = Array.from({ length: DIAS_SEMANA }, (_, i) => {
    const inicial = el('span', { class: 'tira__inicial' });
    const numero = el('span', { class: 'tira__numero' });
    const cuenta = el('span', { class: 'tira__cuenta' });
    const boton = el('button', { type: 'button', class: 'tira__dia', onClick: () => elegirDia(i) }, inicial, numero, cuenta);
    return { boton, inicial, numero, cuenta };
  });
  const tira = el('section', { class: 'tira', 'aria-label': 'Días', hidden: true },
    el('div', { class: 'tira__cabecera' }, titulo, anterior, siguiente),
    el('div', { class: 'tira__dias' }, botonesDia.map(({ boton }) => boton)));

  const contenido = el('div', { class: 'hoy__contenido', 'aria-busy': 'true' });
  const botonAnadir = crearBotonAnadir();
  const elemento = el('section', { class: 'listado hoy' },
    pestanasInicio.elemento,
    sincronizador && crearAvisoSincronizacion({ sincronizador }).elemento,
    pregunta.elemento,
    tira,
    contenido,
    botonAnadir);

  function elegirDia(i) {
    const dia = posicion.semana * DIAS_SEMANA + i;
    posicion.dia = posicion.dia === dia ? null : dia;
    pintarDias(hoy());
  }

  function cambiarSemana(paso) {
    posicion.semana += paso;
    posicion.dia = null;
    pintarDias(hoy());
    // Una flecha desactivada pierde el foco: pasa a la otra.
    const [pulsada, otra] = paso > 0 ? [siguiente, anterior] : [anterior, siguiente];
    if (pulsada.disabled) otra.focus({ preventScroll: true });
  }

  function pintarTira(ahora) {
    const dias = semanaDesde(productos, ahora, posicion.semana);
    const textoTitulo = tituloSemana(ahora, posicion.semana);
    if (titulo.textContent !== textoTitulo) titulo.textContent = textoTitulo;
    anterior.disabled = posicion.semana === 0;
    siguiente.disabled = !siguienteProducto(productos, ahora, dias.at(-1).dias);
    dias.forEach((dia, i) => {
      const { boton, inicial, numero, cuenta } = botonesDia[i];
      inicial.textContent = dia.inicial;
      numero.textContent = dia.numero;
      cuenta.textContent = dia.cuenta || '';
      cuenta.className = `tira__cuenta${dia.cuenta ? ` tira__cuenta--${dia.nivel}` : ''}`;
      boton.setAttribute('aria-label', dia.etiqueta);
      boton.setAttribute('aria-pressed', String(posicion.dia === dia.dias));
      if (dia.dias === 0) boton.setAttribute('aria-current', 'date');
      else boton.removeAttribute('aria-current');
    });
  }

  // ---------- Lista por días ----------

  function fila(producto) {
    const foto = el('span', { class: 'fila-producto__foto' });
    pintarFoto(foto, producto, { obtenerFoto, ancho: 44, alto: 44 });
    return el('li', {}, el('a', {
      href: `#/producto/${encodeURIComponent(producto.id)}`, class: 'tarjeta fila-producto',
    },
    foto,
    el('span', { class: 'fila-producto__cuerpo' }, el('span', { class: 'fila-producto__nombre', text: producto.nombre })),
    el('span', { class: 'hoy__sitio', text: producto.categoria })));
  }

  function grupo({ dias, fecha, productos: delDia }, ahora) {
    return el('section', { class: 'hoy__grupo' },
      el('h3', { class: 'hoy__dia' },
        el('span', { class: `hoy__cuando urgencia-texto--${nivelUrgencia(dias)}`, text: textoRelativo(dias) }),
        ' ',
        el('span', { class: 'hoy__fecha', text: fechaConDia(fecha, ahora) })),
      el('ul', { class: 'lista-productos' }, delDia.map(fila)));
  }

  function nadaCaduca(ahora, desde, hasta) {
    let texto = posicion.semana === 0 ? 'Nada caduca esta semana' : 'Nada caduca en estos días';
    if (posicion.dia !== null) texto = `Nada caduca el ${diaDeLaSemana(semanaDesde([], ahora, posicion.semana)[desde % DIAS_SEMANA].fecha)}`;
    const proximo = siguienteProducto(productos, ahora, hasta);
    return el('div', { class: 'hoy__vacio' },
      el('p', { class: 'hoy__vacio-titulo', text: texto }),
      el('p', {
        class: 'hoy__vacio-texto',
        text: proximo
          ? `Lo siguiente: ${proximo.nombre}, el ${fechaConDia(proximo.fechaCaducidad, ahora)}`
          : 'No hay nada más por caducar',
      }));
  }

  function pintarDias(ahora) {
    pintarTira(ahora);
    const inicio = posicion.semana * DIAS_SEMANA;
    const desde = posicion.dia ?? inicio;
    const hasta = posicion.dia ?? inicio + DIAS_SEMANA - 1;
    const grupos = gruposPorDia(productos, ahora, desde, hasta);
    contenido.replaceChildren(...(grupos.length > 0
      ? grupos.map((g) => grupo(g, ahora))
      : [nadaCaduca(ahora, desde, hasta)]));
  }

  function pintar() {
    const ahora = hoy();
    const fecha = fechaLocal(ahora);
    if (posicion.fecha !== fecha) posicion = { fecha, semana: 0, dia: null };
    pregunta.actualizar(preferencia.activado() ? productos : null, ahora);
    tira.hidden = productos.length === 0;
    if (productos.length > 0) {
      pintarDias(ahora);
      return;
    }
    contenido.replaceChildren(el('div', { class: 'listado__vacio' },
      icono(ICONOS.vacio),
      el('p', { class: 'listado__vacio-titulo', text: 'Todavía no hay productos' }),
      el('p', { class: 'listado__vacio-texto', text: 'Pulsa «Añadir» para guardar el primero' })));
  }

  function pintarError() {
    pregunta.actualizar(null, hoy());
    tira.hidden = true;
    contenido.replaceChildren(el('div', { class: 'listado__error', role: 'alert' },
      el('p', { class: 'listado__error-titulo', text: 'No se pudieron cargar los productos' }),
      el('p', { class: 'listado__vacio-texto', text: 'Comprueba que el navegador permite guardar datos y vuelve a intentarlo.' }),
      el('button', { type: 'button', class: 'btn btn--secundario', text: 'Reintentar', onClick: cargar })));
  }

  // ---------- Carga ----------

  async function cargar() {
    estado = 'cargando';
    contenido.setAttribute('aria-busy', 'true');
    vaciar(contenido);
    try {
      productos = await conIndicadorDeCarga(contenido, listar(), { retraso: retrasoCarga });
      estado = 'listo';
      pintar();
    } catch (error) {
      console.error('No se pudieron cargar los productos:', error);
      estado = 'error';
      pintarError();
    } finally {
      contenido.removeAttribute('aria-busy');
    }
  }

  // Tras sincronizar: sin indicador y, si falla, se queda lo que ya se veía.
  async function releer() {
    try {
      const nuevos = await listar();
      if (estado === 'cargando') return; // ya lo pinta la carga en curso
      productos = nuevos;
      estado = 'listo';
      pintar();
    } catch (error) {
      console.error('No se pudieron releer los productos:', error);
    }
  }

  if (sincronizador) {
    let { fase } = sincronizador.estado();
    const dejar = sincronizador.suscribir((nuevo) => {
      const terminada = fase === 'sincronizando' && nuevo.fase !== 'sincronizando';
      fase = nuevo.fase;
      if (!elemento.isConnected) dejar();
      else if (terminada) releer();
    });
  }

  // Al volver a primer plano (p. ej. al día siguiente) se recalcula todo con la fecha nueva.
  // Deja de escuchar la primera vez que llega con la página ya fuera del documento.
  const escucha = new AbortController();
  document.addEventListener('visibilitychange', () => {
    if (!elemento.isConnected) escucha.abort();
    else if (document.visibilityState === 'visible' && estado === 'listo') pintar();
  }, { signal: escucha.signal });

  return {
    elemento,
    cargado: Promise.all([cargar(), pestanasInicio.cargado]).then(() => {}),
    accionCabecera: crearAccesoAjustes(),
  };
}
