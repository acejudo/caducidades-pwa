// Pruebas de la página Hoy (src/js/hoy.js). Specs: today-page, sync-status y ui-feedback.
// La pregunta por los caducados tiene las suyas en pregunta-caducados.test.js.
import { prueba, antesDeCada, igual, igualProfundo, verdadero } from './runner.js';

const storage = await import('../../src/js/storage.js').catch(() => ({}));
const modPregunta = await import('../../src/js/pregunta-caducados.js').catch(() => ({}));
const modulo = await import('../../src/js/hoy.js').catch((error) => {
  console.error('No se pudo cargar hoy.js', error);
  return {};
});

const BD_PRUEBAS = 'caducidades-pruebas';
const CLAVE = 'caducidades-pruebas.conservados';
const HOY = new Date(2026, 11, 19, 10, 0); // sábado 19 dic 2026

const zona = document.createElement('div');
zona.style.cssText = 'position:absolute; left:-10000px; top:0; width:328px;'; // 360 px menos los márgenes
document.body.append(zona);
zona.addEventListener('click', (e) => e.target.closest('a') && e.preventDefault());

async function cargarEstilos() {
  if (document.querySelector('link[data-estilos-app]')) return;
  const enlace = document.createElement('link');
  enlace.rel = 'stylesheet';
  enlace.href = '../../src/css/styles.css';
  enlace.dataset.estilosApp = '';
  const cargado = new Promise((resolver, rechazar) => { enlace.onload = resolver; enlace.onerror = rechazar; });
  document.head.append(enlace);
  await cargado;
}

antesDeCada(async () => {
  storage.usarBaseDeDatos(BD_PRUEBAS);
  await new Promise((resolver, rechazar) => {
    const peticion = indexedDB.deleteDatabase(BD_PRUEBAS);
    peticion.onsuccess = resolver;
    peticion.onerror = () => rechazar(peticion.error);
    peticion.onblocked = () => rechazar(new Error('hay una conexión abierta'));
  });
  window.localStorage.removeItem(CLAVE);
  modulo.reiniciarHoy?.();
  zona.replaceChildren();
  await cargarEstilos();
});

const crear = (nombre, fechaCaducidad, extra = {}) => storage.crearProducto({ nombre, fechaCaducidad, ...extra });

async function semanaDePrueba() {
  await crear('Huevos', '2026-12-19');
  await crear('Queso fresco', '2026-12-20');
  await crear('Lechuga', '2026-12-22');
  await crear('Salmón', '2026-12-22');
  await crear('Pan de molde', '2026-12-24', { categoria: 'Despensa' });
  await crear('Mantequilla', '2026-12-28');
}

let pantalla;

function crearPantalla(opciones = {}) {
  zona.replaceChildren();
  pantalla = modulo.crearPantallaHoy({
    hoy: () => HOY,
    preferencia: { activado: () => true },
    conservados: modPregunta.memoriaConservados({ clave: CLAVE }),
    confirmar: async () => true,
    avisar: () => {},
    ...opciones,
  });
  zona.append(pantalla.elemento);
  return pantalla;
}

async function montar(opciones) {
  await crearPantalla(opciones).cargado;
  return pantalla.elemento;
}

const texto = (nodo) => nodo?.textContent.trim() ?? null;
const visible = (nodo) => Boolean(nodo && nodo.getClientRects().length > 0);
const $ = (selector) => zona.querySelector(selector);
const dias = () => [...zona.querySelectorAll('.tira__dia')];
const cuentas = () => dias().map((d) => texto(d.querySelector('.tira__cuenta')));
const dia = (numero) => dias().find((d) => texto(d.querySelector('.tira__numero')) === String(numero));
const elegidos = () => dias().filter((d) => d.getAttribute('aria-pressed') === 'true');
const grupos = () => [...zona.querySelectorAll('.hoy__grupo')].map((g) => [
  texto(g.querySelector('.hoy__cuando')), texto(g.querySelector('.hoy__fecha')),
  [...g.querySelectorAll('.fila-producto__nombre')].map(texto),
]);
const nombres = () => [...zona.querySelectorAll('.hoy__grupo .fila-producto__nombre')].map(texto);
const flecha = (nombre) => $(`button[aria-label="${nombre}"]`);
const titulo = () => texto($('.tira__titulo'));

async function esperarA(condicion) {
  const limite = Date.now() + 2000;
  while (!condicion()) {
    if (Date.now() > limite) throw new Error('no llegó a cumplirse');
    await new Promise((r) => setTimeout(r, 10));
  }
}

const volverAPrimerPlano = () => document.dispatchEvent(new Event('visibilitychange'));

// ---------- Contenido ----------

prueba('Página con caducados y próximos', async () => {
  await crear('Yogur', '2026-12-18');
  await crear('Huevos', '2026-12-19');
  await crear('Lechuga', '2026-12-22');
  const raiz = await montar();
  igual(texto($('.pregunta__nombre')), 'Yogur');
  igualProfundo(nombres(), ['Huevos', 'Lechuga']);
  igualProfundo(cuentas(), ['1', '', '', '1', '', '', '']);
  const orden = ['.pestanas-inicio', '.pregunta', '.tira', '.hoy__contenido'].map((s) => raiz.querySelector(s));
  orden.reduce((a, b) => {
    verdadero(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING, 'orden de los bloques');
    return b;
  });
  verdadero(!/\b(false|null|undefined)\b/.test(raiz.textContent), 'texto false/null/undefined');
});

prueba('Grupos de la semana en Hoy', async () => {
  await semanaDePrueba();
  await montar();
  igual(titulo(), 'Próximos 7 días');
  igualProfundo(grupos(), [
    ['Hoy', 'sábado 19 dic', ['Huevos']],
    ['Mañana', 'domingo 20 dic', ['Queso fresco']],
    ['En 3 días', 'martes 22 dic', ['Lechuga', 'Salmón']],
    ['En 5 días', 'jueves 24 dic', ['Pan de molde']],
  ]);
  verdadero($('.hoy__cuando').classList.contains('urgencia-texto--rojo'));
  verdadero(dia(24).querySelector('.tira__cuenta').classList.contains('tira__cuenta--naranja'));
  igual(dias().filter((d) => d.getAttribute('aria-current') === 'date').length, 1);
  igual(dias()[0].getAttribute('aria-current'), 'date');
  igual(dia(22).getAttribute('aria-label'), 'martes, 22 de diciembre: 2 productos');
});

prueba('Sitio de cada producto', async () => {
  await crear('Pan de molde', '2026-12-24', { categoria: 'Despensa' });
  await montar();
  igual(texto($('.hoy__sitio')), 'Despensa');
});

prueba('Nombre con marcado en Hoy', async () => {
  await crear('<b>Pan</b>', '2026-12-20');
  await montar();
  igualProfundo(nombres(), ['<b>Pan</b>']);
  igual($('.hoy__grupo b'), null);
});

// ---------- Elegir día y semana ----------

prueba('Ver un solo día', async () => {
  await semanaDePrueba();
  await montar();
  dia(22).focus();
  dia(22).click();
  igualProfundo(nombres(), ['Lechuga', 'Salmón']);
  igualProfundo(elegidos(), [dia(22)]);
  igual(document.activeElement, dia(22), 'no pierde el foco');
  igual(dias().length, 7, 'la tira sigue entera');
});

prueba('Quitar el día elegido', async () => {
  await semanaDePrueba();
  await montar();
  dia(22).click();
  dia(22).click();
  igual(nombres().length, 5);
  igual(elegidos().length, 0);
});

prueba('Día elegido sin productos', async () => {
  await semanaDePrueba();
  await montar();
  dia(23).click();
  verdadero(texto($('.hoy__vacio')).includes('Nada caduca el miércoles'));
  verdadero(texto($('.hoy__vacio')).includes('Lo siguiente: Pan de molde, el jueves 24 dic'));
});

prueba('No se va al pasado', async () => {
  await semanaDePrueba();
  await montar();
  igual(flecha('Semana anterior').disabled, true);
  igual(flecha('Semana siguiente').disabled, false);
  dia(22).click();
  flecha('Semana siguiente').click();
  igual(titulo(), 'Del 26 dic al 1 ene');
  igual(elegidos().length, 0, 'cambiar de semana quita el día elegido');
  igualProfundo(nombres(), ['Mantequilla']);
  igual(flecha('Semana siguiente').disabled, true, 'no hay nada después');
  igual(dias().filter((d) => d.getAttribute('aria-current')).length, 0);
  flecha('Semana anterior').click();
  igual(titulo(), 'Próximos 7 días');
  igual(flecha('Semana anterior').disabled, true);
});

prueba('la flecha que se desactiva cede el foco a la otra', async () => {
  await semanaDePrueba();
  await montar();
  flecha('Semana siguiente').focus();
  flecha('Semana siguiente').click();
  igual(document.activeElement, flecha('Semana anterior'));
});

prueba('Primera semana vacía en Hoy', async () => {
  await crear('Mantequilla', '2026-12-28');
  await montar();
  verdadero(texto($('.hoy__vacio')).includes('Nada caduca esta semana'));
  verdadero(texto($('.hoy__vacio')).includes('Lo siguiente: Mantequilla, el lunes 28 dic'));
  igual(dias().length, 7);
});

prueba('Nada más por caducar en Hoy', async () => {
  await crear('Yogur', '2026-12-10');
  await montar();
  verdadero(texto($('.hoy__vacio')).includes('Nada caduca esta semana'));
  verdadero(texto($('.hoy__vacio')).includes('No hay nada más por caducar'));
});

prueba('una semana posterior vacía no dice «esta semana»', async () => {
  await crear('Arroz', '2027-01-30');
  await montar();
  flecha('Semana siguiente').click();
  verdadero(texto($('.hoy__vacio')).includes('Nada caduca en estos días'));
  verdadero(texto($('.hoy__vacio')).includes('sábado 30 ene 2027'));
});

// ---------- Abrir, añadir y cabecera ----------

prueba('Abrir el Detalle desde Hoy', async () => {
  const huevos = await crear('Huevos', '2026-12-19');
  await montar();
  igual($('.hoy__grupo a').getAttribute('href'), `#/producto/${huevos.id}`);
});

prueba('Añadir desde Hoy', async () => {
  await montar();
  try {
    $('.fab').click();
    const opciones = [...document.querySelectorAll('dialog.menu-anadir a')].map((a) => a.getAttribute('href'));
    igualProfundo(opciones, ['#/producto/nuevo', '#/ticket']);
  } finally {
    document.querySelectorAll('dialog.menu-anadir').forEach((d) => { if (d.open) d.close(); d.remove(); });
  }
});

const pestanas = () => [...zona.querySelectorAll('.pestanas-inicio a')];

prueba('Ir a Hoy', async () => {
  await montar({ contarPendientes: async () => 4 });
  igualProfundo(pestanas().map((a) => [texto(a), a.getAttribute('href'), a.getAttribute('aria-current')]), [
    ['Hoy', '#/hoy', 'page'], ['Caducidades', '#/listado', null], ['Compra · 4', '#/compra', null],
  ]);
});

prueba('Pestañas en un móvil estrecho', async () => {
  await montar({ contarPendientes: async () => 100 });
  igual(texto(pestanas()[2]), 'Compra · 100');
  igual(new Set(pestanas().map((a) => Math.round(a.getBoundingClientRect().top))).size, 1, 'una sola fila');
  for (const a of pestanas()) {
    verdadero(a.scrollWidth <= a.clientWidth, `${texto(a)} se corta`);
    verdadero(a.getBoundingClientRect().height >= 44, 'tamaño táctil');
  }
});

prueba('Abrir Ajustes desde Hoy', async () => {
  await montar();
  igual(pantalla.accionCabecera?.getAttribute('href'), '#/ajustes');
});

// ---------- Estados ----------

prueba('Primera vez', async () => {
  await montar();
  verdadero(texto(pantalla.elemento).includes('Todavía no hay productos'));
  verdadero(texto(pantalla.elemento).includes('Pulsa «Añadir» para guardar el primero'));
  igual(visible($('.tira')), false);
  igual(visible($('.fab')), true);
});

prueba('Reintentar en Hoy', async () => {
  await crear('Yogur', '2026-12-18');
  await crear('Huevos', '2026-12-19');
  let falla = true;
  await montar({ listar: async () => { if (falla) throw new storage.ErrorAlmacenamiento('roto'); return storage.listarProductos(); } });
  verdadero(texto(pantalla.elemento).includes('No se pudieron cargar los productos'));
  igual(visible($('.tira')), false);
  igual(visible($('.pregunta')), false);
  igual(visible($('.pestanas-inicio')), true);
  igual(visible($('.fab')), true);
  falla = false;
  [...zona.querySelectorAll('button')].find((b) => texto(b) === 'Reintentar').click();
  await esperarA(() => visible($('.tira')));
  igualProfundo(nombres(), ['Huevos']);
  igual(visible($('.pregunta')), true);
});

prueba('Lectura lenta en Hoy', async () => {
  let resolver;
  const { cargado } = crearPantalla({ listar: () => new Promise((r) => { resolver = r; }), retrasoCarga: 10 });
  await esperarA(() => texto(pantalla.elemento).includes('Cargando…'));
  igual(visible($('.tira')), false);
  resolver([]);
  await cargado;
  igual(texto(pantalla.elemento).includes('Cargando…'), false);
});

prueba('Desactivar los avisos en Hoy', async () => {
  await crear('Yogur', '2026-12-18');
  await montar({ preferencia: { activado: () => false } });
  igual(visible($('.pregunta')), false);
  igual(visible($('.tira')), true);
});

// ---------- Al día ----------

prueba('Volver al día siguiente', async () => {
  await crear('Huevos', '2026-12-19');
  await crear('Leche', '2026-12-20');
  await crear('Zumo', '2026-12-28');
  let ahora = HOY;
  await montar({ hoy: () => ahora });
  flecha('Semana siguiente').click();
  dia(28).click();
  ahora = new Date(2026, 11, 20, 8);
  volverAPrimerPlano();
  igual(titulo(), 'Próximos 7 días');
  igual(texto(dias()[0].querySelector('.tira__numero')), '20');
  igual(elegidos().length, 0);
  igualProfundo(grupos(), [['Hoy', 'domingo 20 dic', ['Leche']]]);
  igual(texto($('.pregunta__nombre')), 'Huevos', 'lo de ayer pasa a la pregunta');
});

prueba('volver a primer plano el mismo día conserva el día elegido', async () => {
  await semanaDePrueba();
  await montar();
  dia(22).click();
  volverAPrimerPlano();
  igualProfundo(elegidos(), [dia(22)]);
});

function sincronizadorFalso(inicial = {}) {
  const suscriptores = new Set();
  let estado = { fase: 'inactivo', enLinea: true, tokenVigente: true, pendiente: false, error: null, ...inicial };
  return {
    suscriptores,
    estado: () => estado,
    suscribir: (fn) => { suscriptores.add(fn); return () => suscriptores.delete(fn); },
    sincronizar: () => {},
    pasarA(cambios) {
      estado = { ...estado, ...cambios };
      for (const fn of [...suscriptores]) fn(estado);
    },
  };
}

prueba('Llega un producto al sincronizar', async () => {
  await crear('Huevos', '2026-12-19');
  const sincronizador = sincronizadorFalso();
  await montar({ sincronizador });
  sincronizador.pasarA({ fase: 'sincronizando' });
  await crear('Queso', '2026-12-20');
  sincronizador.pasarA({ fase: 'inactivo' });
  await esperarA(() => nombres().includes('Queso'));
  igualProfundo(cuentas().slice(0, 2), ['1', '1']);
  zona.replaceChildren();
  sincronizador.pasarA({ fase: 'sincronizando' });
  sincronizador.pasarA({ fase: 'inactivo' });
  igual(sincronizador.suscriptores.size, 0, 'deja de escuchar al salir');
});

prueba('un fallo al releer tras sincronizar conserva lo que se ve', async () => {
  await crear('Huevos', '2026-12-19');
  let falla = false;
  const sincronizador = sincronizadorFalso();
  await montar({ sincronizador, listar: async () => { if (falla) throw new Error('roto'); return storage.listarProductos(); } });
  falla = true;
  sincronizador.pasarA({ fase: 'sincronizando' });
  sincronizador.pasarA({ fase: 'inactivo' });
  await new Promise((r) => setTimeout(r, 20));
  igualProfundo(nombres(), ['Huevos']);
});

prueba('Abrir la app con cambios pendientes en Hoy', async () => {
  await crear('Huevos', '2026-12-19');
  await montar({ sincronizador: sincronizadorFalso({ pendiente: true, tokenVigente: false }) });
  const aviso = $('.aviso-sincronizacion');
  igual(visible(aviso), true);
  verdadero(aviso.compareDocumentPosition($('.pregunta')) & Node.DOCUMENT_POSITION_FOLLOWING, 'antes de los productos');
});

prueba('Volver del Detalle', async () => {
  await semanaDePrueba();
  await montar();
  dia(22).click();
  await montar();
  igualProfundo(elegidos(), [dia(22)]);
  igualProfundo(nombres(), ['Lechuga', 'Salmón']);
  modulo.reiniciarHoy(); // la app se abre de nuevo
  await montar();
  igual(elegidos().length, 0);
});

prueba('Eliminar los caducados desde Hoy los quita de la página y del dispositivo', async () => {
  await crear('Yogur', '2026-12-15');
  await crear('Huevos', '2026-12-19');
  await montar();
  [...zona.querySelectorAll('.pregunta button')].find((b) => texto(b) === 'Eliminar (1)').click();
  await esperarA(() => !visible($('.pregunta')));
  igualProfundo((await storage.listarProductos()).map((p) => p.nombre), ['Huevos']);
  igual(document.activeElement, $('.tira__titulo'), 'el foco pasa al título de la semana');
});

prueba('eliminar el único producto deja la página vacía', async () => {
  await crear('Yogur', '2026-12-15');
  await montar();
  [...zona.querySelectorAll('.pregunta button')].find((b) => texto(b) === 'Eliminar (1)').click();
  await esperarA(() => texto(pantalla.elemento).includes('Todavía no hay productos'));
  igual(visible($('.tira')), false);
});

// ---------- Medidas a 360 px ----------

prueba('Tira en un móvil estrecho', async () => {
  await semanaDePrueba();
  await montar();
  const cajas = dias().map((d) => d.getBoundingClientRect());
  igual(new Set(cajas.map((c) => Math.round(c.top))).size, 1, 'una sola fila');
  verdadero(cajas.every((c) => c.height >= 44), 'al menos 44 px de alto');
  igual($('.tira').scrollWidth <= 328, true, 'sin desplazamiento lateral');
  for (const d of dias()) verdadero(d.scrollWidth <= d.clientWidth, 'sin cortes');
  for (const nombre of ['Semana anterior', 'Semana siguiente']) {
    const { width, height } = flecha(nombre).getBoundingClientRect();
    verdadero(width >= 44 && height >= 44, nombre);
  }
});

prueba('Última fila de Hoy visible', async () => {
  for (let i = 0; i < 14; i += 1) await crear(`P${i}`, '2026-12-21');
  await montar();
  const raiz = pantalla.elemento;
  const ultima = [...zona.querySelectorAll('.hoy__grupo li')].at(-1).getBoundingClientRect();
  const hueco = raiz.getBoundingClientRect().bottom - ultima.bottom;
  verdadero(hueco >= $('.fab').getBoundingClientRect().height + 16, `hueco de ${hueco} px`);
});
