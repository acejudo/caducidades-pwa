// Pruebas de la pantalla Listado (src/js/listado.js). Spec: product-list.
// Montan la pantalla con un "hoy" fijo y productos guardados en la base de datos de
// pruebas, y comprueban el DOM.
import { prueba, antesDeCada, igual, igualProfundo, verdadero } from './runner.js';

// Imports tolerantes: si un módulo aún no existe, cada prueba falla por separado (rojo).
const storage = await import('../../src/js/storage.js').catch(() => ({}));
const listado = await import('../../src/js/listado.js').catch((error) => {
  console.error('No se pudo cargar listado.js', error);
  return {};
});

const fotos = await import('../../src/js/fotos.js').catch(() => ({}));

const BD_PRUEBAS = 'caducidades-pruebas';
const HOY_FIJO = new Date(2026, 10, 17, 10, 0); // 17 nov 2026, hora local

// Fecha YYYY-MM-DD a `dias` de `base`.
function dentroDe(dias, base = HOY_FIJO) {
  const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function borrarBaseDeDatos(nombre) {
  return new Promise((resolver, rechazar) => {
    const peticion = indexedDB.deleteDatabase(nombre);
    peticion.onsuccess = () => resolver();
    peticion.onerror = () => rechazar(peticion.error);
    peticion.onblocked = () => rechazar(new Error(`No se pudo borrar ${nombre}: hay una conexión abierta`));
  });
}

// Zona oculta del documento donde se monta la pantalla en cada prueba.
const zona = document.createElement('div');
zona.id = 'zona-pruebas';
zona.hidden = true;
document.body.append(zona);

async function montar(opciones = {}) {
  zona.replaceChildren();
  const pantalla = listado.crearPantallaListado({ hoy: () => HOY_FIJO, ...opciones });
  zona.append(pantalla.elemento);
  await pantalla.cargado;
  return pantalla.elemento;
}

const tarjetas = (raiz) => [...raiz.querySelectorAll('.lista-productos a.fila-producto')];
const texto = (nodo, selector) => nodo.querySelector(selector)?.textContent.trim() ?? null;
const nombres = (raiz) => tarjetas(raiz).map((t) => texto(t, '.fila-producto__nombre'));

antesDeCada(async () => {
  storage.usarBaseDeDatos(BD_PRUEBAS);
  await borrarBaseDeDatos(BD_PRUEBAS);
  listado.reiniciarFiltro();
  zona.replaceChildren();
});

// ---------- Lista y tarjetas ----------

prueba('Orden del listado', async () => {
  await storage.crearProducto({ nombre: 'Queso', fechaCaducidad: dentroDe(10) });
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  await storage.crearProducto({ nombre: 'Yogur', fechaCaducidad: dentroDe(-1) });
  igualProfundo(nombres(await montar()), ['Yogur', 'Leche', 'Queso']);
});

prueba('Productos eliminados', async () => {
  const borrado = await storage.crearProducto({ nombre: 'Pollo', fechaCaducidad: dentroDe(2) });
  await storage.crearProducto({ nombre: 'Arroz', fechaCaducidad: dentroDe(30) });
  await storage.eliminarProducto(borrado.id);
  igualProfundo(nombres(await montar()), ['Arroz']);
});

prueba('Tarjeta completa', async () => {
  await storage.crearProducto({ nombre: 'Leche entera', fechaCaducidad: '2026-11-20', cantidad: 2, unidad: 'ud' });
  const [fila] = tarjetas(await montar());
  igual(texto(fila, '.fila-producto__nombre'), 'Leche entera');
  igual(texto(fila, '.fila-producto__relativo'), 'En 3 días');
  igual(texto(fila, '.fila-producto__fecha'), '20 nov');
  igual(texto(fila, '.fila-producto__cantidad'), '2 ud');
  verdadero(!/Caduca el|Cantidad:/.test(fila.textContent), 'sin "Caduca el" ni "Cantidad:"');
  // Se lee en el orden visual, con el separador oculto a los lectores de pantalla.
  igual(fila.querySelector('.fila-producto__separador')?.getAttribute('aria-hidden'), 'true');
});

prueba('Cantidad de una unidad', async () => {
  await storage.crearProducto({ nombre: 'Pan', fechaCaducidad: dentroDe(3), cantidad: 1, unidad: 'ud' });
  igual(tarjetas(await montar())[0].querySelector('.fila-producto__cantidad'), null);
});

prueba('Cantidad decimal', async () => {
  await storage.crearProducto({ nombre: 'Harina', fechaCaducidad: dentroDe(40), cantidad: 0.5, unidad: 'kg' });
  igual(texto(tarjetas(await montar())[0], '.fila-producto__cantidad'), '0,5 kg');
});

prueba('una unidad distinta de ud sí muestra la cantidad', async () => {
  await storage.crearProducto({ nombre: 'Agua', fechaCaducidad: dentroDe(40), cantidad: 1, unidad: 'pack' });
  igual(texto(tarjetas(await montar())[0], '.fila-producto__cantidad'), '1 pack');
});

prueba('Fecha de otro año', async () => {
  await storage.crearProducto({ nombre: 'Arroz', fechaCaducidad: '2027-01-30' });
  const raiz = await montar({ hoy: () => new Date(2026, 10, 25, 10) });
  igual(texto(tarjetas(raiz)[0], '.fila-producto__fecha'), '30 ene 2027');
});

prueba('la fila no deja texto suelto', async () => {
  await storage.crearProducto({ nombre: 'Pan', fechaCaducidad: dentroDe(3) });
  await storage.crearProducto({ nombre: 'Harina', fechaCaducidad: dentroDe(40), cantidad: 0.5, unidad: 'kg' });
  const raiz = await montar();
  verdadero(!/\b(false|null|undefined)\b/.test(raiz.textContent), 'texto false/null/undefined');
});

prueba('Producto sin foto', async () => {
  await storage.crearProducto({ nombre: 'Pan', fechaCaducidad: dentroDe(1) });
  const foto = tarjetas(await montar())[0].querySelector('.fila-producto__foto');
  verdadero(foto, 'falta la zona de foto');
  verdadero(foto.querySelector('svg'), 'falta el icono genérico');
  igual(foto.querySelector('img'), null);
});

prueba('Producto con foto predeterminada', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(1), foto: { tipo: 'predeterminada', valor: 'leche' } });
  const foto = tarjetas(await montar())[0].querySelector('.fila-producto__foto');
  igual(foto.querySelector('img')?.getAttribute('src'), fotos.urlFoto?.('leche'));
  igual(foto.querySelector('img').getAttribute('alt'), '', 'decorativa: el nombre va al lado');
  igual(foto.querySelector('svg'), null, 'sin icono genérico');
});

prueba('Id desconocido', async () => {
  await storage.crearProducto({ nombre: 'Kiwi', fechaCaducidad: dentroDe(1), foto: { tipo: 'predeterminada', valor: 'kiwi' } });
  const foto = tarjetas(await montar())[0].querySelector('.fila-producto__foto');
  igual(foto.querySelector('img'), null, 'sin imagen');
  verdadero(foto.querySelector('svg'), 'icono genérico');
});

prueba('Nombre con marcado', async () => {
  await storage.crearProducto({ nombre: '<b>Pan</b>', fechaCaducidad: dentroDe(1) });
  const nombre = tarjetas(await montar())[0].querySelector('.fila-producto__nombre');
  igual(nombre.textContent, '<b>Pan</b>');
  igual(nombre.querySelector('b'), null, 'no se interpreta como HTML');
});

prueba('Colores por nivel', async () => {
  await storage.crearProducto({ nombre: 'A', fechaCaducidad: dentroDe(-3) });
  await storage.crearProducto({ nombre: 'B', fechaCaducidad: dentroDe(2) });
  await storage.crearProducto({ nombre: 'C', fechaCaducidad: dentroDe(5) });
  await storage.crearProducto({ nombre: 'D', fechaCaducidad: dentroDe(12) });
  const lista = tarjetas(await montar());
  const relativo = (t) => t.querySelector('.fila-producto__relativo');
  const nivel = (t) => [...relativo(t).classList].find((c) => c.startsWith('urgencia-texto--'));
  igualProfundo(lista.map(nivel), ['urgencia-texto--rojo', 'urgencia-texto--rojo', 'urgencia-texto--naranja', 'urgencia-texto--verde']);
  igualProfundo(lista.map((t) => relativo(t).textContent.trim()), ['Hace 3 días', 'En 2 días', 'En 5 días', 'En 12 días']);
  // Sin borde ni etiqueta de color en la fila.
  verdadero(lista.every((t) => ![...t.classList].some((c) => c.startsWith('urgencia--'))), 'la fila no lleva urgencia--*');
  verdadero(lista.every((t) => !t.querySelector('.badge')), 'sin .badge');
});

prueba('Abrir el detalle', async () => {
  const p = await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  igual(tarjetas(await montar())[0].getAttribute('href'), `#/producto/${p.id}`);
  // El id se codifica en la URL.
  const raro = { ...p, id: 'a b/c' };
  const raiz = await montar({ listar: async () => [raro] });
  igual(tarjetas(raiz)[0].getAttribute('href'), '#/producto/a%20b%2Fc');
});

const menuAnadir = () => document.querySelector('dialog.menu-anadir');
async function abrirMenu() {
  const raiz = await montar();
  const fab = raiz.querySelector('button.fab');
  verdadero(fab, 'falta el botón Añadir');
  fab.click();
  return { raiz, fab };
}
function cerrarMenus() {
  document.querySelectorAll('dialog.menu-anadir').forEach((d) => { if (d.open) d.close(); d.remove(); });
}

prueba('Añadir producto', async () => {
  try {
    const { fab } = await abrirMenu();
    igual(fab.textContent.trim(), 'Añadir', 'texto visible');
    igual(fab.getAttribute('aria-haspopup'), 'dialog');
    verdadero(fab.querySelector('svg'), 'icono +');
    verdadero(menuAnadir()?.open, 'abre el menú');
    const producto = [...menuAnadir().querySelectorAll('a')].find((a) => a.textContent.trim() === 'Producto');
    igual(producto?.getAttribute('href'), '#/producto/nuevo');
    producto.addEventListener('click', (e) => e.preventDefault());
    producto.click();
    igual(menuAnadir(), null, 'se cierra al elegir');
  } finally {
    cerrarMenus();
  }
});

prueba('Añadir desde ticket', async () => {
  try {
    await abrirMenu();
    const ticket = [...menuAnadir().querySelectorAll('a')].find((a) => a.textContent.trim() === 'Desde ticket');
    igual(ticket?.getAttribute('href'), '#/ticket');
  } finally {
    cerrarMenus();
  }
});

prueba('Cerrar el menú', async () => {
  try {
    const { fab } = await abrirMenu();
    menuAnadir().dispatchEvent(new Event('cancel', { cancelable: true }));
    igual(menuAnadir(), null);
    fab.click();
    menuAnadir().click(); // un toque en el fondo
    igual(menuAnadir(), null);
  } finally {
    cerrarMenus();
  }
});

// ---------- Filtros ----------

const pestanas = (raiz) => [...raiz.querySelectorAll('[role="tablist"] [role="tab"]')];
const nombrePestana = (p) => p.querySelector('.pestana__nombre')?.textContent.trim() ?? null;
const pestanaActiva = (raiz) => pestanas(raiz).filter((p) => p.getAttribute('aria-selected') === 'true').map(nombrePestana);
const pulsar = (raiz, textoPestana) => pestanas(raiz).find((p) => nombrePestana(p) === textoPestana).click();
const secciones = (raiz) => [...raiz.querySelectorAll('.listado__seccion')].map((seccion) => [
  seccion.querySelector('.listado__seccion-titulo')?.textContent.trim() ?? null,
  seccion.querySelector('.listado__seccion-contador')?.textContent.trim() ?? null,
  [...seccion.querySelectorAll('.fila-producto__nombre')].map((n) => n.textContent.trim()),
]);

async function crearConDias(...dias) {
  for (const n of dias) await storage.crearProducto({ nombre: `En ${n}`, fechaCaducidad: dentroDe(n) });
}

prueba('pestañas accesibles con Todos por defecto', async () => {
  await crearConDias(1);
  const raiz = await montar();
  verdadero(raiz.querySelector('[role="tablist"]'), 'falta la lista de pestañas');
  igualProfundo(pestanas(raiz).map(nombrePestana), ['Todos', 'Caducados', 'Esta semana']);
  igualProfundo(pestanaActiva(raiz), ['Todos']);
  verdadero(raiz.querySelector('[role="tabpanel"] .lista-productos'), 'la lista va en el panel');
});

prueba('Filtro Pronto', async () => {
  await crearConDias(-1, 0, 7, 8);
  const raiz = await montar();
  pulsar(raiz, 'Esta semana');
  igualProfundo(pestanaActiva(raiz), ['Esta semana']);
  igualProfundo(nombres(raiz), ['En 0', 'En 7']);
});

prueba('Filtro Caducadas', async () => {
  await crearConDias(-3, -1, 0, 5);
  const raiz = await montar();
  pulsar(raiz, 'Caducados');
  igualProfundo(nombres(raiz), ['En -3', 'En -1']);
  pulsar(raiz, 'Todos');
  igualProfundo(nombres(raiz), ['En -3', 'En -1', 'En 0', 'En 5']);
});

prueba('Filtro conservado', async () => {
  await crearConDias(-1, 2, 9);
  pulsar(await montar(), 'Esta semana');
  // Volver a Listado = montar la pantalla de nuevo.
  const raiz = await montar();
  igualProfundo(pestanaActiva(raiz), ['Esta semana']);
  igualProfundo(nombres(raiz), ['En 2']);
});

prueba('Contadores', async () => {
  await crearConDias(-3, -1, 0, 5, 20);
  const raiz = await montar();
  igualProfundo(pestanas(raiz).map((p) => p.textContent.trim()), ['Todos · 5', 'Caducados · 2', 'Esta semana · 2']);
  igualProfundo(pestanas(raiz).map((p) => p.querySelector('.pestana__contador')?.textContent.trim()), ['5', '2', '2']);
  // Los contadores no cambian al elegir otro filtro.
  pulsar(raiz, 'Caducados');
  igualProfundo(pestanas(raiz).map((p) => p.textContent.trim()), ['Todos · 5', 'Caducados · 2', 'Esta semana · 2']);
});

prueba('Tres secciones', async () => {
  const hoy = new Date(2026, 10, 25, 10);
  for (const n of [-20, -1, 0, 4, 9, 60]) {
    await storage.crearProducto({ nombre: `En ${n}`, fechaCaducidad: dentroDe(n, hoy) });
  }
  const raiz = await montar({ hoy: () => hoy });
  igualProfundo(secciones(raiz), [
    ['Caducados', '2', ['En -20', 'En -1']],
    ['Esta semana', '2', ['En 0', 'En 4']],
    ['Más adelante', '2', ['En 9', 'En 60']],
  ]);
  // Cada sección es una <section> con su <h2>, que la etiqueta.
  for (const seccion of raiz.querySelectorAll('.listado__seccion')) {
    igual(seccion.tagName, 'SECTION');
    const titulo = seccion.querySelector('h2');
    verdadero(titulo && titulo.id, 'falta el h2 con id');
    igual(seccion.getAttribute('aria-labelledby'), titulo.id);
  }
});

prueba('Sección vacía oculta', async () => {
  await crearConDias(2, 30);
  const raiz = await montar();
  igualProfundo(secciones(raiz).map(([titulo]) => titulo), ['Esta semana', 'Más adelante']);
});

prueba('Una sección con un filtro', async () => {
  await crearConDias(-2, 3, 30);
  const raiz = await montar();
  pulsar(raiz, 'Caducados');
  igualProfundo(secciones(raiz), [['Caducados', '1', ['En -2']]]);
});

prueba('Esta semana sin resultados', async () => {
  await crearConDias(-2, 30);
  const raiz = await montar();
  pulsar(raiz, 'Esta semana');
  igual(texto(raiz, '.listado__vacio-titulo'), 'No hay productos que caduquen esta semana');
});

prueba('cambiar de filtro no vuelve a leer el almacenamiento', async () => {
  let lecturas = 0;
  const p = await storage.crearProducto({ nombre: 'A', fechaCaducidad: dentroDe(1) });
  const raiz = await montar({ listar: async () => { lecturas += 1; return [p]; } });
  pulsar(raiz, 'Caducados');
  pulsar(raiz, 'Esta semana');
  igual(lecturas, 1);
});

// ---------- Búsqueda ----------

const buscador = (raiz) => raiz.querySelector('input[type="search"]');
function buscar(raiz, valor) {
  const campo = buscador(raiz);
  campo.value = valor;
  campo.dispatchEvent(new Event('input', { bubbles: true }));
}

prueba('el buscador tiene el nombre accesible "Buscar producto"', async () => {
  await crearConDias(1);
  const campo = buscador(await montar());
  verdadero(campo, 'falta el buscador');
  igual(campo.getAttribute('aria-label'), 'Buscar producto');
  igual(campo.closest('.listado__buscador')?.hidden, false);
});

prueba('Buscar sin acentos', async () => {
  for (const nombre of ['Plátano', 'Pan', 'Leche']) {
    await storage.crearProducto({ nombre, fechaCaducidad: dentroDe(3) });
  }
  const raiz = await montar();
  buscar(raiz, 'PLATANO');
  igualProfundo(nombres(raiz), ['Plátano']);
  buscar(raiz, '');
  igualProfundo(nombres(raiz).length, 3, 'con el buscador vacío se ven todos');
});

prueba('Búsqueda y filtro', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(-2) });
  await storage.crearProducto({ nombre: 'Leche de avena', fechaCaducidad: dentroDe(20) });
  await storage.crearProducto({ nombre: 'Pan', fechaCaducidad: dentroDe(-1) });
  const raiz = await montar();
  pulsar(raiz, 'Caducados');
  buscar(raiz, 'leche');
  igualProfundo(nombres(raiz), ['Leche']);
});

prueba('Sin coincidencias', async () => {
  await crearConDias(1, 2);
  const raiz = await montar();
  buscar(raiz, '<b>zzz</b>');
  igual(texto(raiz, '.listado__vacio-titulo'), 'Ningún producto coincide con «<b>zzz</b>»');
  igual(raiz.querySelector('.listado__vacio b'), null, 'el texto no se interpreta como HTML');
  buscar(raiz, 'zzz');
  igual(texto(raiz, '.listado__vacio-titulo'), 'Ningún producto coincide con «zzz»');
  verdadero(raiz.querySelector('.fab'), 'el botón Añadir sigue visible');
  igual(raiz.querySelector('.listado__buscador').hidden, false, 'el buscador sigue visible');
});

prueba('Contadores con búsqueda', async () => {
  for (const nombre of ['Yogur', 'Queso', 'Jamón']) {
    await storage.crearProducto({ nombre, fechaCaducidad: dentroDe(-1) });
  }
  const raiz = await montar();
  buscar(raiz, 'yog');
  igualProfundo(nombres(raiz), ['Yogur']);
  const caducados = pestanas(raiz).find((p) => nombrePestana(p) === 'Caducados');
  igual(caducados.textContent.trim(), 'Caducados · 3');
});

prueba('Búsqueda vacía al volver', async () => {
  await crearConDias(-1, 3);
  let raiz = await montar();
  buscar(raiz, 'En 3');
  igualProfundo(nombres(raiz), ['En 3']);
  raiz = await montar(); // vuelve a Listado desde otra pantalla
  igual(buscador(raiz).value, '');
  igualProfundo(nombres(raiz), ['En -1', 'En 3']);
});

prueba('buscar no vuelve a leer el almacenamiento', async () => {
  let lecturas = 0;
  const p = await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(1) });
  const raiz = await montar({ listar: async () => { lecturas += 1; return [p]; } });
  buscar(raiz, 'le');
  buscar(raiz, 'x');
  igual(lecturas, 1);
});

// ---------- Estados vacíos y de error ----------

async function esperarA(condicion, ms = 2000) {
  const limite = Date.now() + ms;
  while (!condicion()) {
    if (Date.now() > limite) throw new Error('la condición no se cumplió a tiempo');
    await new Promise((r) => setTimeout(r, 10));
  }
}

prueba('Sin productos', async () => {
  const raiz = await montar();
  const vacio = raiz.querySelector('.listado__vacio');
  verdadero(vacio, 'falta el estado vacío');
  igual(texto(vacio, '.listado__vacio-titulo'), 'Todavía no hay productos');
  igual(texto(vacio, '.listado__vacio-texto'), 'Pulsa «Añadir» para guardar el primero');
  verdadero(vacio.querySelector('svg'), 'falta el icono');
  igual(raiz.querySelector('[role="tablist"]').hidden, true, 'las pestañas se ocultan');
  igual(raiz.querySelector('.listado__buscador')?.hidden, true, 'el buscador se oculta');
  verdadero(raiz.querySelector('.fab'), 'el botón + sigue visible');
  igual(raiz.querySelector('.lista-productos'), null);
});

prueba('Filtro sin resultados', async () => {
  await storage.crearProducto({ nombre: 'Arroz', fechaCaducidad: dentroDe(40) });
  const raiz = await montar();
  pulsar(raiz, 'Caducados');
  igual(texto(raiz, '.listado__vacio-titulo'), 'No hay productos caducados');
  igual(raiz.querySelector('[role="tablist"]').hidden, false, 'las pestañas siguen visibles');
  igual(raiz.querySelector('.lista-productos'), null);
  pulsar(raiz, 'Esta semana');
  igual(texto(raiz, '.listado__vacio-titulo'), 'No hay productos que caduquen esta semana');
  pulsar(raiz, 'Todos');
  igualProfundo(nombres(raiz), ['Arroz']);
  igual(raiz.querySelector('.listado__vacio'), null);
});

prueba('Almacenamiento no disponible', async () => {
  const fallo = async () => { throw new storage.ErrorAlmacenamiento('No se pudo abrir el almacenamiento local'); };
  const raiz = await montar({ listar: fallo });
  const error = raiz.querySelector('.listado__error');
  verdadero(error, 'falta el estado de error');
  igual(texto(error, '.listado__error-titulo'), 'No se pudieron cargar los productos');
  const boton = error.querySelector('button');
  igual(boton?.textContent.trim(), 'Reintentar');
  verdadero(raiz.querySelector('.fab'), 'el botón Añadir sigue visible');
  igual(raiz.querySelector('[role="tabpanel"]').hasAttribute('aria-busy'), false, 'deja de estar ocupado');
  const pantalla = listado.crearPantallaListado({ hoy: () => HOY_FIJO, listar: fallo });
  await pantalla.cargado;
  igual(pantalla.accionCabecera?.getAttribute('href'), '#/ajustes', 'el acceso a Ajustes sigue presente');
});

prueba('Reintento correcto', async () => {
  const p = await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  let intentos = 0;
  const listar = async () => {
    intentos += 1;
    if (intentos === 1) throw new storage.ErrorAlmacenamiento('fallo temporal');
    return [p];
  };
  const raiz = await montar({ listar });
  raiz.querySelector('.listado__error button').click();
  await esperarA(() => raiz.querySelector('.lista-productos'));
  igualProfundo(nombres(raiz), ['Leche']);
  igual(raiz.querySelector('.listado__error'), null);
  igual(raiz.querySelector('[role="tablist"]').hidden, false);
  igual(intentos, 2);
});

// ---------- Días restantes actualizados ----------

function simularVuelta() {
  Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
  try {
    document.dispatchEvent(new Event('visibilitychange'));
  } finally {
    delete document.visibilityState; // vuelve al valor real del prototipo
  }
}

prueba('La app vuelve al día siguiente', async () => {
  const p = await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(1) });
  let fecha = HOY_FIJO;
  let lecturas = 0;
  const raiz = await montar({ hoy: () => fecha, listar: async () => { lecturas += 1; return [p]; } });
  igual(texto(raiz, '.fila-producto__relativo'), 'Mañana');
  fecha = new Date(2026, 10, 18, 8, 0); // al día siguiente
  simularVuelta();
  igual(texto(raiz, '.fila-producto__relativo'), 'Hoy');
  igual(lecturas, 1, 'no vuelve a leer el almacenamiento');
});

prueba('fuera del documento no pinta y suelta el listener', async () => {
  const p = await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(1) });
  let llamadasHoy = 0;
  const raiz = await montar({ hoy: () => { llamadasHoy += 1; return HOY_FIJO; }, listar: async () => [p] });
  const antes = llamadasHoy;
  zona.replaceChildren(); // se navega a otra pantalla
  simularVuelta();
  igual(llamadasHoy, antes, 'no pinta con la sección fuera del documento');
  zona.append(raiz); // aunque volviera a estar en el documento, el listener ya no existe
  simularVuelta();
  igual(llamadasHoy, antes, 'el listener se ha quitado');
});

prueba('volver a primer plano mientras carga no muestra el estado vacío', async () => {
  let soltar;
  const pendiente = new Promise((r) => { soltar = r; });
  const pantalla = listado.crearPantallaListado({ hoy: () => HOY_FIJO, listar: () => pendiente });
  zona.replaceChildren(pantalla.elemento);
  simularVuelta();
  igual(pantalla.elemento.querySelector('.listado__vacio'), null);
  soltar([]);
  await pantalla.cargado;
  verdadero(pantalla.elemento.querySelector('.listado__vacio'), 'al terminar sí muestra el estado vacío');
});

// ---------- Deslizar para eliminar ----------
// Necesitan los estilos reales (posición del botón y transform) y una zona con
// dimensiones: fuera de la pantalla, no `hidden`.

const zonaGestos = document.createElement('div');
zonaGestos.id = 'zona-gestos';
zonaGestos.style.cssText = 'position:absolute; left:-10000px; top:0; width:390px;';
document.body.append(zonaGestos);
// Red de seguridad: un clic en una tarjeta no debe cambiar la URL de la página de pruebas.
zonaGestos.addEventListener('click', (evento) => {
  if (evento.target.closest('a')) evento.preventDefault();
});

async function cargarEstilosApp() {
  if (document.querySelector('link[data-estilos-app]')) return;
  const enlace = document.createElement('link');
  enlace.rel = 'stylesheet';
  enlace.href = '../../src/css/styles.css';
  enlace.dataset.estilosApp = '';
  const cargado = new Promise((resolver, rechazar) => { enlace.onload = resolver; enlace.onerror = rechazar; });
  document.head.append(enlace);
  await cargado;
}

let confirmacionesGesto;
let respuestaGesto;
let eliminados;

async function montarConGestos(opciones = {}) {
  await cargarEstilosApp();
  zonaGestos.replaceChildren();
  confirmacionesGesto = [];
  respuestaGesto = true;
  eliminados = [];
  const pantalla = listado.crearPantallaListado({
    hoy: () => HOY_FIJO,
    confirmar: async (datos) => { confirmacionesGesto.push(datos); return respuestaGesto; },
    eliminar: async (id) => { eliminados.push(id); return storage.eliminarProducto(id); },
    ...opciones,
  });
  zonaGestos.append(pantalla.elemento);
  await pantalla.cargado;
  return pantalla.elemento;
}

const tarjetaDe = (raiz, nombre) => tarjetas(raiz).find((t) => texto(t, '.fila-producto__nombre') === nombre);
const contenedorDe = (tarjeta) => tarjeta.closest('.tarjeta-deslizable');
const abierta = (tarjeta) => contenedorDe(tarjeta).classList.contains('tarjeta-deslizable--abierta');
const botonEliminar = (tarjeta) => contenedorDe(tarjeta).querySelector('.tarjeta__eliminar');
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

function puntero(tarjeta, tipo, x, y) {
  tarjeta.dispatchEvent(new PointerEvent(tipo, {
    bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: x, clientY: y,
  }));
}

// Arrastra el dedo `dx`, `dy` px desde la derecha de la tarjeta, en varios pasos.
function deslizarTarjeta(tarjeta, dx, dy = 0) {
  const caja = tarjeta.getBoundingClientRect();
  const x = caja.right - 20;
  const y = caja.top + caja.height / 2;
  puntero(tarjeta, 'pointerdown', x, y);
  for (let i = 1; i <= 6; i += 1) puntero(tarjeta, 'pointermove', x + (dx * i) / 6, y + (dy * i) / 6);
  puntero(tarjeta, 'pointerup', x + dx, y + dy);
}

// Un toque: sin movimiento y con el clic que lo sigue. Devuelve si el clic llegó a la
// tarjeta ya cancelado (es decir, si no habría abierto el Detalle).
function tocar(tarjeta) {
  const caja = tarjeta.getBoundingClientRect();
  puntero(tarjeta, 'pointerdown', caja.left + 30, caja.top + 10);
  puntero(tarjeta, 'pointerup', caja.left + 30, caja.top + 10);
  return clicCancelado(tarjeta);
}

function clicCancelado(tarjeta) {
  let cancelado = null;
  const anotar = (evento) => { cancelado = evento.defaultPrevented; };
  tarjeta.addEventListener('click', anotar);
  tarjeta.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  tarjeta.removeEventListener('click', anotar);
  return cancelado;
}

prueba('Deslizar lo suficiente', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const raiz = await montarConGestos();
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -150);
  verdadero(abierta(tarjeta), 'la tarjeta queda abierta');
  await esperar(350); // fin de la transición
  const boton = botonEliminar(tarjeta);
  igual(boton?.textContent.trim(), 'Eliminar');
  const cajaTarjeta = tarjeta.getBoundingClientRect();
  const cajaBoton = boton.getBoundingClientRect();
  verdadero(cajaBoton.width >= 80, `el botón mide ${cajaBoton.width}px`);
  verdadero(cajaTarjeta.right <= cajaBoton.left + 1, 'el botón queda a la vista, a la derecha de la tarjeta');
});

prueba('Deslizar poco', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const raiz = await montarConGestos();
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -30);
  igual(abierta(tarjeta), false);
  await esperar(350);
  const contenedor = contenedorDe(tarjeta).getBoundingClientRect();
  verdadero(Math.abs(tarjeta.getBoundingClientRect().right - contenedor.right) <= 1, 'vuelve a su sitio');
});

prueba('Gesto vertical', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const raiz = await montarConGestos();
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -40, 120);
  igual(abierta(tarjeta), false);
  igual(tarjeta.style.transform || 'none', 'none', 'la tarjeta no se mueve');
  igual(getComputedStyle(tarjeta).touchAction, 'pan-y', 'el navegador sigue desplazando en vertical');
});

prueba('Tocar una tarjeta abierta', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const raiz = await montarConGestos();
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -150);
  verdadero(abierta(tarjeta));
  igual(tocar(tarjeta), true, 'el clic se cancela: no abre el Detalle');
  igual(abierta(tarjeta), false, 'la tarjeta se cierra');
});

prueba('un toque en una tarjeta cerrada abre el Detalle', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const raiz = await montarConGestos();
  igual(tocar(tarjetaDe(raiz, 'Leche')), false, 'el clic llega a la tarjeta');
});

prueba('el clic tras deslizar no abre el Detalle', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const raiz = await montarConGestos();
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -30); // no llega a abrirse, pero fue un gesto horizontal
  igual(clicCancelado(tarjeta), true);
  igual(clicCancelado(tarjeta), false, 'solo se cancela el clic que sigue al gesto');
});

prueba('Una sola abierta', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  await storage.crearProducto({ nombre: 'Queso', fechaCaducidad: dentroDe(9) });
  const raiz = await montarConGestos();
  const seccionDe = (nombre) => tarjetaDe(raiz, nombre).closest('.listado__seccion');
  verdadero(seccionDe('Leche') && seccionDe('Leche') !== seccionDe('Queso'), 'Leche y Queso van en secciones distintas');
  deslizarTarjeta(tarjetaDe(raiz, 'Leche'), -150);
  deslizarTarjeta(tarjetaDe(raiz, 'Queso'), -150);
  igual(abierta(tarjetaDe(raiz, 'Leche')), false, 'Leche se cierra');
  igual(abierta(tarjetaDe(raiz, 'Queso')), true, 'Queso queda abierta');
});

prueba('el botón Eliminar no se alcanza con el tabulador', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const raiz = await montarConGestos();
  const boton = botonEliminar(tarjetaDe(raiz, 'Leche'));
  igual(boton.getAttribute('tabindex'), '-1');
  igual(boton.getAttribute('aria-hidden'), 'true');
});

prueba('Eliminar confirmado', async () => {
  const leche = await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  await storage.crearProducto({ nombre: 'Queso', fechaCaducidad: dentroDe(9) });
  const raiz = await montarConGestos();
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -150);
  botonEliminar(tarjeta).click();
  await esperarA(() => !tarjetaDe(raiz, 'Leche'));
  igual(confirmacionesGesto[0].titulo, '¿Eliminar «Leche»?', 'la confirmación nombra el producto');
  igual(confirmacionesGesto[0].peligro, true);
  igualProfundo(eliminados, [leche.id]);
  igual(await storage.obtenerProducto(leche.id), null, 'eliminado del almacenamiento');
  igualProfundo(nombres(raiz), ['Queso']);
});

prueba('Eliminar el último producto', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const raiz = await montarConGestos();
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -150);
  botonEliminar(tarjeta).click();
  await esperarA(() => raiz.querySelector('.listado__vacio'));
  igual(texto(raiz, '.listado__vacio-titulo'), 'Todavía no hay productos');
});

prueba('Eliminar cancelado', async () => {
  const leche = await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const raiz = await montarConGestos();
  respuestaGesto = false;
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -150);
  botonEliminar(tarjeta).click();
  await esperarA(() => confirmacionesGesto.length > 0);
  await esperar(50);
  igual(abierta(tarjetaDe(raiz, 'Leche')), false, 'la tarjeta se cierra');
  igualProfundo(nombres(raiz), ['Leche']);
  igual(eliminados.length, 0);
  verdadero(await storage.obtenerProducto(leche.id), 'sigue guardado');
});

prueba('Fallo al eliminar', async () => {
  const leche = await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const raiz = await montarConGestos({ eliminar: async () => { throw new storage.ErrorAlmacenamiento('sin espacio'); } });
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -150);
  botonEliminar(tarjeta).click();
  const aviso = () => raiz.querySelector('.listado__aviso');
  await esperarA(() => aviso() && !aviso().hidden);
  igual(aviso().textContent, 'No se pudo eliminar el producto. Inténtalo de nuevo.');
  igual(aviso().getAttribute('role'), 'alert');
  igualProfundo(nombres(raiz), ['Leche']);
  verdadero(await storage.obtenerProducto(leche.id));
});

// ---------- Fotos reales (fotos-reales) ----------

const FOTO_REAL = '3f2b8c1e-9a4d-4e6f-8b2a-1c5d7e9f0a3b.webp';

async function imagenReal() {
  const lienzo = document.createElement('canvas');
  lienzo.width = 8;
  lienzo.height = 8;
  lienzo.getContext('2d').fillRect(0, 0, 8, 8);
  return new Promise((resolver) => lienzo.toBlob(resolver, 'image/webp'));
}

async function esperarHasta(condicion, ms = 2000) {
  const limite = Date.now() + ms;
  while (!condicion()) {
    if (Date.now() > limite) throw new Error('la condición no se cumplió a tiempo');
    await new Promise((r) => setTimeout(r, 10));
  }
}

async function sinErroresEnConsola(fn) {
  const errores = [];
  const original = console.error;
  console.error = (...args) => errores.push(args);
  try {
    await fn();
  } finally {
    console.error = original;
  }
  igual(errores.length, 0, 'hubo errores en la consola');
}

prueba('Foto real en el dispositivo', async () => {
  await storage.guardarFoto(FOTO_REAL, await imagenReal(), { subida: true });
  await storage.crearProducto({ nombre: 'Tarta', fechaCaducidad: dentroDe(1), foto: { tipo: 'real', valor: FOTO_REAL } });
  const foto = tarjetas(await montar())[0].querySelector('.fila-producto__foto');
  await esperarHasta(() => foto.querySelector('img')?.getAttribute('src')?.startsWith('blob:'));
  igual(foto.querySelector('img').getAttribute('alt'), '', 'decorativa: el nombre va al lado');
  igual(foto.querySelector('svg'), null, 'sin icono genérico');
});

prueba('Foto real todavía no disponible', async () => {
  await sinErroresEnConsola(async () => {
    await storage.crearProducto({ nombre: 'Tarta', fechaCaducidad: dentroDe(1), foto: { tipo: 'real', valor: FOTO_REAL } });
    const foto = tarjetas(await montar())[0].querySelector('.fila-producto__foto');
    await new Promise((r) => setTimeout(r, 50));
    igual(foto.querySelector('img'), null, 'sin imagen');
    verdadero(foto.querySelector('svg'), 'icono genérico');
  });
});

// ---------- Aviso de caducidad (expiry-alerts) ----------

const modAvisos = await import('../../src/js/avisos.js').catch(() => ({}));

// Avisos activados (o no) con el cierre real del módulo, que dura hasta reiniciarAvisos
// (una apertura nueva de la app).
function avisosDePrueba({ activado = true } = {}) {
  return { activado: () => activado, cerrado: modAvisos.avisoCerrado, cerrar: modAvisos.cerrarAviso };
}

async function montarConAviso(opciones = {}) {
  return montar({ avisos: avisosDePrueba(), ...opciones });
}

const avisoDe = (raiz) => raiz.querySelector('.aviso-caducidad');
const avisoVisible = (raiz) => Boolean(avisoDe(raiz) && !avisoDe(raiz).hidden);
const textoAviso = (raiz) => avisoDe(raiz)?.querySelector('.aviso-caducidad__texto')?.textContent.trim() ?? null;
const filtroActivo = (raiz) => raiz.querySelector('[role="tab"][aria-selected="true"] .pestana__nombre')?.textContent.trim();

prueba('Aviso: Solo próximos', async () => {
  modAvisos.reiniciarAvisos();
  await crearConDias(0, 1, 2, 9);
  const raiz = await montarConAviso();
  verdadero(avisoVisible(raiz), 'falta el aviso');
  igual(textoAviso(raiz), '3 productos a punto de caducar');
  const pestanas = raiz.querySelector('[role="tablist"]');
  verdadero(pestanas.compareDocumentPosition(avisoDe(raiz)) & Node.DOCUMENT_POSITION_FOLLOWING, 'el aviso va después de las pestañas');
  verdadero(avisoDe(raiz).compareDocumentPosition(raiz.querySelector('.lista-productos')) & Node.DOCUMENT_POSITION_FOLLOWING, 'y antes de la lista');
});

prueba('Aviso: Caducados y próximos', async () => {
  modAvisos.reiniciarAvisos();
  await crearConDias(-2, -1, 0, 5);
  const raiz = await montarConAviso();
  igual(textoAviso(raiz), '2 productos caducados y 1 a punto de caducar');
});

prueba('Aviso: Nada urgente', async () => {
  modAvisos.reiniciarAvisos();
  await crearConDias(3, 10);
  const raiz = await montarConAviso();
  igual(avisoVisible(raiz), false);
});

prueba('Aviso: Listado vacío', async () => {
  modAvisos.reiniciarAvisos();
  const raiz = await montarConAviso();
  igual(avisoVisible(raiz), false);
  verdadero(raiz.querySelector('.listado__vacio'), 'se ve el estado vacío');
});

prueba('Tocar el aviso: Con caducados', async () => {
  modAvisos.reiniciarAvisos();
  await crearConDias(-1, 0, 1, 8);
  const raiz = await montarConAviso();
  avisoDe(raiz).querySelector('.aviso-caducidad__ver').click();
  igual(filtroActivo(raiz), 'Caducados');
  igualProfundo(nombres(raiz), ['En -1']);
});

prueba('Tocar el aviso: Solo próximos', async () => {
  modAvisos.reiniciarAvisos();
  await crearConDias(1, 8);
  const raiz = await montarConAviso();
  avisoDe(raiz).querySelector('.aviso-caducidad__ver').click();
  igual(filtroActivo(raiz), 'Esta semana');
});

prueba('Cerrar y volver al Listado', async () => {
  modAvisos.reiniciarAvisos();
  await crearConDias(-1);
  let raiz = await montarConAviso();
  avisoDe(raiz).querySelector('button[aria-label="Cerrar aviso"]').click();
  igual(avisoVisible(raiz), false, 'se cierra');
  raiz = await montarConAviso(); // vuelve al Listado desde otra pantalla
  igual(avisoVisible(raiz), false, 'sigue cerrado');
  simularVuelta();
  igual(avisoVisible(raiz), false, 'tampoco vuelve al recalcular');
});

prueba('Volver a abrir la app', async () => {
  modAvisos.reiniciarAvisos();
  await crearConDias(-1);
  let raiz = await montarConAviso();
  avisoDe(raiz).querySelector('button[aria-label="Cerrar aviso"]').click();
  modAvisos.reiniciarAvisos(); // la app se cierra y se vuelve a abrir
  raiz = await montarConAviso();
  verdadero(avisoVisible(raiz), 'el aviso vuelve');
});

prueba('Desactivar los avisos', async () => {
  modAvisos.reiniciarAvisos();
  await crearConDias(-1, 0);
  const raiz = await montar({ avisos: avisosDePrueba({ activado: false }) });
  igual(avisoVisible(raiz), false);
});

prueba('Aviso: Al día siguiente', async () => {
  modAvisos.reiniciarAvisos();
  await crearConDias(3);
  let fecha = HOY_FIJO;
  const raiz = await montarConAviso({ hoy: () => fecha });
  igual(avisoVisible(raiz), false, 'a 3 días no es urgente');
  fecha = new Date(2026, 10, 18, 8, 0);
  simularVuelta();
  verdadero(avisoVisible(raiz), 'al día siguiente sí');
  igual(textoAviso(raiz), '1 producto a punto de caducar');
});

prueba('Aviso oculto en el estado de error', async () => {
  modAvisos.reiniciarAvisos();
  const raiz = await montarConAviso({ listar: async () => { throw new storage.ErrorAlmacenamiento('fallo'); } });
  igual(avisoVisible(raiz), false);
});

prueba('Eliminar el último urgente', async () => {
  modAvisos.reiniciarAvisos();
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(1) });
  await storage.crearProducto({ nombre: 'Arroz', fechaCaducidad: dentroDe(30) });
  const raiz = await montarConGestos({ avisos: avisosDePrueba() });
  verdadero(avisoVisible(raiz), 'el aviso cuenta Leche');
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -150);
  botonEliminar(tarjeta).click();
  await esperarA(() => !tarjetaDe(raiz, 'Leche'));
  igual(avisoVisible(raiz), false, 'el aviso desaparece');
});

prueba('el Listado con aviso no deja texto suelto', async () => {
  modAvisos.reiniciarAvisos();
  await crearConDias(-1);
  const raiz = await montarConAviso();
  verdadero(!/\b(false|null|undefined)\b/.test(raiz.textContent), 'texto false/null/undefined');
});

// ---------- Aviso de cambios sin sincronizar en el Listado (pulido-final) ----------

function sincronizadorFalsoListado(inicial = {}) {
  const estado = { enLinea: true, fase: 'inactivo', pendiente: true, tokenVigente: false, ultima: null, error: null, texto: 'Toca para sincronizar', ...inicial };
  return {
    peticiones: [],
    estado: () => estado,
    suscribir: () => () => {},
    sincronizar(opciones) { this.peticiones.push(opciones); return Promise.resolve(); },
  };
}

prueba('el aviso de sincronización va antes del de caducidad', async () => {
  modAvisos.reiniciarAvisos();
  await crearConDias(-1);
  const raiz = await montarConAviso({ sincronizador: sincronizadorFalsoListado() });
  const avisoSync = raiz.querySelector('.aviso-sincronizacion');
  verdadero(avisoSync && !avisoSync.hidden, 'falta el aviso de sincronización');
  verdadero(avisoSync.compareDocumentPosition(avisoDe(raiz)) & Node.DOCUMENT_POSITION_FOLLOWING, 'va antes del de caducidad');
});

prueba('sin sincronizador no hay aviso de sincronización', async () => {
  const raiz = await montar();
  igual(raiz.querySelector('.aviso-sincronizacion'), null);
});

// ---------- Pulido: aviso corto, carga y aviso breve al eliminar (pulido-final) ----------

// Zona con el ancho útil del móvil: 390 px menos el margen lateral de la app (16 px).
const zonaMovil = document.createElement('div');
zonaMovil.style.cssText = 'position:absolute; left:-10000px; top:0; width:390px; padding:0 16px; box-sizing:border-box;';
document.body.append(zonaMovil);

// Número de líneas que ocupa el texto de un elemento (por las cajas de cada línea).
function lineasDe(elemento) {
  const rango = document.createRange();
  rango.selectNodeContents(elemento);
  return new Set([...rango.getClientRects()].map((caja) => Math.round(caja.top))).size;
}

function productoDePrueba(i, dias) {
  return { id: `p${i}`, nombre: `Producto ${i}`, fechaCaducidad: dentroDe(dias), cantidad: 1, unidad: 'ud', categoria: 'Nevera', foto: { tipo: 'ninguna', valor: null }, eliminado: false };
}

prueba('Cabe en dos líneas', async () => {
  await cargarEstilosApp();
  modAvisos.reiniciarAvisos();
  const lista = [
    ...Array.from({ length: 12 }, (_, i) => productoDePrueba(i, -1)),
    ...Array.from({ length: 10 }, (_, i) => productoDePrueba(12 + i, 1)),
  ];
  const pantalla = listado.crearPantallaListado({ hoy: () => HOY_FIJO, listar: async () => lista, avisos: avisosDePrueba() });
  zonaMovil.replaceChildren(pantalla.elemento);
  try {
    await pantalla.cargado;
    const textoAvisoMovil = pantalla.elemento.querySelector('.aviso-caducidad__texto');
    igual(textoAvisoMovil.textContent, '12 productos caducados y 10 a punto de caducar');
    const lineas = lineasDe(textoAvisoMovil);
    verdadero(lineas <= 2, `ocupa ${lineas} líneas`);
  } finally {
    zonaMovil.replaceChildren();
  }
});

prueba('Lectura lenta en el Listado', async () => {
  let terminar;
  const pendiente = new Promise((r) => { terminar = r; });
  const pantalla = listado.crearPantallaListado({ hoy: () => HOY_FIJO, listar: () => pendiente, retrasoCarga: 10 });
  zona.replaceChildren(pantalla.elemento);
  await new Promise((r) => setTimeout(r, 40));
  verdadero(pantalla.elemento.textContent.includes('Cargando…'), 'falta "Cargando…"');
  terminar([]);
  await pantalla.cargado;
  verdadero(!pantalla.elemento.textContent.includes('Cargando…'), 'se quita al terminar');
  verdadero(pantalla.elemento.querySelector('.listado__vacio'), 'pinta el resultado');
});

prueba('Lectura fallida en el Listado', async () => {
  let fallar;
  const pendiente = new Promise((_, rej) => { fallar = rej; });
  const pantalla = listado.crearPantallaListado({ hoy: () => HOY_FIJO, listar: () => pendiente, retrasoCarga: 10 });
  zona.replaceChildren(pantalla.elemento);
  await new Promise((r) => setTimeout(r, 40));
  fallar(new storage.ErrorAlmacenamiento('fallo'));
  await pantalla.cargado;
  verdadero(!pantalla.elemento.textContent.includes('Cargando…'), 'se quita al fallar');
  verdadero(pantalla.elemento.querySelector('.listado__error button'), 'muestra Reintentar');
});

prueba('Eliminar desde el Listado', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const avisos = [];
  const raiz = await montarConGestos({ avisar: (texto) => avisos.push(texto) });
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -150);
  botonEliminar(tarjeta).click();
  await esperarA(() => !tarjetaDe(raiz, 'Leche'));
  igualProfundo(avisos, ['Producto eliminado']);
});

prueba('Eliminar desde el Listado cancelado no avisa', async () => {
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: dentroDe(3) });
  const avisos = [];
  const raiz = await montarConGestos({ avisar: (texto) => avisos.push(texto) });
  respuestaGesto = false;
  const tarjeta = tarjetaDe(raiz, 'Leche');
  deslizarTarjeta(tarjeta, -150);
  botonEliminar(tarjeta).click();
  await esperar(50);
  igualProfundo(avisos, []);
});

// ---------- Acceso a Ajustes y botón "Añadir" (rediseno-listado) ----------

prueba('Abrir Ajustes desde el Listado', async () => {
  await cargarEstilosApp();
  const pantalla = listado.crearPantallaListado({ hoy: () => HOY_FIJO });
  await pantalla.cargado;
  const acceso = pantalla.accionCabecera;
  verdadero(acceso, 'falta el acceso a Ajustes');
  igual(acceso.tagName, 'A');
  igual(acceso.getAttribute('href'), '#/ajustes');
  igual(acceso.getAttribute('aria-label'), 'Ajustes');
  verdadero(acceso.querySelector('svg'), 'icono de ajustes');
  // Zona táctil mínima (ui-theme): al menos 44×44 px.
  zonaGestos.replaceChildren(acceso);
  const { width, height } = acceso.getBoundingClientRect();
  verdadero(width >= 44 && height >= 44, `mide ${width}×${height}`);
});

prueba('Última fila visible', async () => {
  for (let n = 0; n < 15; n += 1) {
    await storage.crearProducto({ nombre: `Producto ${n}`, fechaCaducidad: dentroDe(n * 3 - 6) });
  }
  const raiz = await montarConGestos();
  // Desplaza hasta que el final del Listado coincide con el final de la ventana.
  window.scrollBy(0, raiz.getBoundingClientRect().bottom - window.innerHeight);
  try {
    const filas = tarjetas(raiz);
    igual(filas.length, 15);
    const ultima = filas.at(-1).getBoundingClientRect();
    const fab = raiz.querySelector('.fab').getBoundingClientRect();
    verdadero(fab.height > 0, 'el botón Añadir se ve');
    verdadero(ultima.bottom <= fab.top, `la última fila acaba en ${ultima.bottom} y Añadir empieza en ${fab.top}`);
  } finally {
    window.scrollTo(0, 0);
  }
});

prueba('los filtros caben en una fila a 360 px', async () => {
  // Contadores de dos cifras en los tres filtros: "Todos · 22", "Caducados · 12", "Esta semana · 10".
  for (let n = 0; n < 12; n += 1) await storage.crearProducto({ nombre: `C${n}`, fechaCaducidad: dentroDe(-1 - n) });
  for (let n = 0; n < 10; n += 1) await storage.crearProducto({ nombre: `S${n}`, fechaCaducidad: dentroDe(n % 7) });
  const raiz = await montarConGestos();
  zonaGestos.style.width = '360px';
  try {
    const filtros = pestanas(raiz);
    igualProfundo(filtros.map((p) => p.textContent.trim()), ['Todos · 22', 'Caducados · 12', 'Esta semana · 10']);
    const arriba = filtros.map((p) => Math.round(p.getBoundingClientRect().top));
    verdadero(arriba.every((t) => t === arriba[0]), `en una fila: ${arriba.join(', ')}`);
    const derecha = filtros.at(-1).getBoundingClientRect().right;
    const limite = raiz.getBoundingClientRect().right;
    verdadero(derecha <= limite, `dentro del ancho: ${Math.round(derecha)} de ${Math.round(limite)}`);
    verdadero(filtros.every((p) => p.getBoundingClientRect().height >= 44), 'tamaño táctil mínimo');
  } finally {
    zonaGestos.style.width = '390px';
  }
});

// ---------- Pestañas del inicio (lista-compra, app-navigation) ----------

const compraMod = await import('../../src/js/compra.js').catch(() => ({}));
const pestanasDe = (raiz) => [...raiz.querySelectorAll('.pestanas-inicio a')];
const textoPestana = (a) => a.textContent.replace(/\s+/g, ' ').trim();

async function guardarCompra(pendientes, comprados = 0) {
  const sesion = { email: 'ana@example.com' };
  for (let i = 0; i < pendientes; i += 1) await storage.guardarArticulo(compraMod.nuevoArticulo({ nombre: `p${i}` }, sesion));
  for (let i = 0; i < comprados; i += 1) {
    await storage.guardarArticulo(compraMod.comprar(compraMod.nuevoArticulo({ nombre: `c${i}` }, sesion)));
  }
}

prueba('Ir a Compra', async () => {
  await guardarCompra(6);
  const raiz = await montar();
  const [caducidades, compra] = pestanasDe(raiz);
  igual(textoPestana(caducidades), 'Caducidades');
  igual(caducidades.getAttribute('aria-current'), 'page');
  igual(textoPestana(compra), 'Compra · 6');
  igual(compra.getAttribute('href'), '#/compra');
  igual(compra.hasAttribute('aria-current'), false);
  igual(raiz.querySelector('.pestanas-inicio').getAttribute('aria-label'), 'Inicio');
  igual(raiz.firstElementChild, raiz.querySelector('.pestanas-inicio'), 'van arriba del todo');
});

prueba('Contador (Listado)', async () => {
  await guardarCompra(4, 2);
  const raiz = await montar();
  igual(textoPestana(pestanasDe(raiz)[1]), 'Compra · 4');
});

prueba('pestaña sin número si falla la lectura', async () => {
  const raiz = await montar({ contarPendientes: async () => { throw new Error('roto'); } });
  igual(textoPestana(pestanasDe(raiz)[1]), 'Compra');
  verdadero(!/\b(false|null|undefined|NaN)\b/.test(raiz.textContent), 'sin texto suelto');
});
