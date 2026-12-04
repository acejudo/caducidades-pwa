// Pruebas de las pantallas Nuevo/Editar producto (src/js/formulario.js). Spec: product-form.
// Montan el formulario con el almacenamiento real (base de datos de pruebas), una
// navegación falsa que registra las llamadas y una confirmación falsa configurable.
import { prueba, antesDeCada, igual, igualProfundo, verdadero } from './runner.js';

const storage = await import('../../src/js/storage.js').catch(() => ({}));
const formulario = await import('../../src/js/formulario.js').catch((error) => {
  console.error('No se pudo cargar formulario.js', error);
  return {};
});

const borradores = await import('../../src/js/borradores.js').catch(() => ({}));
const fotos = await import('../../src/js/fotos.js').catch(() => ({}));
const dialogo = await import('../../src/js/dialogo.js').catch(() => ({}));
const productos = await import('../../src/js/productos.js').catch(() => ({}));
const claude = await import('../../src/js/claude.js').catch(() => ({}));

const BD_PRUEBAS = 'caducidades-pruebas';
const CAMPOS = ['nombre', 'fechaCompra', 'tienda', 'fechaCaducidad', 'categoria', 'cantidad', 'notas'];

function borrarBaseDeDatos(nombre) {
  return new Promise((resolver, rechazar) => {
    const peticion = indexedDB.deleteDatabase(nombre);
    peticion.onsuccess = () => resolver();
    peticion.onerror = () => rechazar(peticion.error);
    peticion.onblocked = () => rechazar(new Error(`No se pudo borrar ${nombre}: hay una conexión abierta`));
  });
}

const zona = document.createElement('div');
zona.id = 'zona-formulario';
// Fuera de la pantalla pero no oculta: un elemento oculto no puede recibir el foco.
zona.style.cssText = 'position:absolute; left:-10000px; top:0; width:390px;';
document.body.append(zona);

// Red de seguridad: un envío no interceptado recargaría la página de pruebas. Se anota
// si el propio formulario lo evitó (en la app real, si no, recargaría la página).
let enviosSinInterceptar = 0;
zona.addEventListener('submit', (evento) => {
  if (!evento.defaultPrevented) enviosSinInterceptar += 1;
  evento.preventDefault();
});

// Los enlaces (zona de foto) no deben cambiar la URL de la página de pruebas; el
// formulario ya ha reaccionado al clic cuando el evento llega aquí.
zona.addEventListener('click', (evento) => {
  if (evento.target.closest('a')) evento.preventDefault();
});

// Estado de cada montaje: llamadas de navegación y respuestas de la confirmación falsa.
let navegaciones;
// Última tienda falsa, como la de ultima-tienda.js.
let ultimaTienda;
function crearUltimaTienda() {
  let tienda = null;
  return { leer: () => tienda, guardar: (valor) => { tienda = valor || null; } };
}
let confirmaciones;
let respuestaConfirmar;

// "Hoy" fijo para el alta: la fecha de compra viene rellena con él.
const HOY = new Date(2026, 10, 25, 12);

// Última pantalla montada: su papelera (`accionCabecera`) se monta también en la zona, como
// haría la cabecera de la app, para poder pulsarla y darle el foco.
let pantallaActual = null;
const papelera = () => pantallaActual?.accionCabecera ?? null;
// Lo que hace la flecha de volver de la cabecera antes de salir (app-navigation, "Volver
// con cambios sin guardar"): ui.js llama a `antesDeVolver` y solo vuelve si da true.
const volverConFlecha = async () => {
  if (typeof pantallaActual?.antesDeVolver !== 'function') throw new Error('la pantalla no tiene antesDeVolver');
  return pantallaActual.antesDeVolver();
};

async function montar(opciones = {}) {
  zona.replaceChildren();
  const pantalla = formulario.crearPantallaFormulario({
    hoy: () => HOY,
    ultimaTienda,
    navegacion: {
      volver: () => navegaciones.push(['volver']),
      reemplazar: (path) => navegaciones.push(['reemplazar', path]),
    },
    confirmar: async (datos) => { confirmaciones.push(datos); return respuestaConfirmar; },
    ...opciones,
  });
  pantallaActual = pantalla;
  zona.append(...[pantalla.accionCabecera, pantalla.elemento].filter(Boolean));
  await pantalla.cargado;
  return pantalla.elemento;
}

const control = (raiz, nombre) => raiz.querySelector(`[name="${nombre}"]`);
// Valor de un campo tal como lo lee el formulario (la categoría son radios).
const valor = (raiz, nombre) => raiz.querySelector('form').elements[nombre]?.value;
const boton = (raiz, texto) => [...raiz.querySelectorAll('button')].find((b) => b.textContent.trim() === texto) ?? null;
function escribir(raiz, nombre, valor) {
  const c = control(raiz, nombre);
  c.value = valor;
  c.dispatchEvent(new Event('input', { bubbles: true }));
  c.dispatchEvent(new Event('change', { bubbles: true }));
}
async function esperarA(condicion, ms = 2000) {
  const limite = Date.now() + ms;
  while (!condicion()) {
    if (Date.now() > limite) throw new Error('la condición no se cumplió a tiempo');
    await new Promise((r) => setTimeout(r, 10));
  }
}
function dentroDe(dias) {
  const d = new Date();
  d.setDate(d.getDate() + dias);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const COMPLETO = Object.freeze({
  nombre: 'Salmón ahumado',
  fechaCompra: '2026-11-08',
  fechaCaducidad: '2026-11-30',
  cantidad: 2,
  unidad: 'pack',
  categoria: 'Congelador',
  foto: { tipo: 'predeterminada', valor: 'salmon' },
  notas: 'Para el viernes',
});

antesDeCada(async () => {
  storage.usarBaseDeDatos(BD_PRUEBAS);
  await borrarBaseDeDatos(BD_PRUEBAS);
  formulario.descartarBorradores?.();
  navegaciones = [];
  ultimaTienda = crearUltimaTienda();
  confirmaciones = [];
  respuestaConfirmar = true;
  enviosSinInterceptar = 0;
  zona.replaceChildren();
});

// ---------- Campos y valores iniciales ----------

prueba('Formulario de alta vacío', async () => {
  const raiz = await montar();
  const campos = [...raiz.querySelectorAll('.campo')].map((c) => c.dataset.campo);
  igualProfundo(campos, CAMPOS, 'orden de los campos');
  const foto = raiz.querySelector('a.miniatura-foto');
  verdadero(foto, 'falta la zona de foto');
  igual(foto.getAttribute('href'), '#/producto/nuevo/foto');
  verdadero(foto.compareDocumentPosition(raiz.querySelector('.campo')) & Node.DOCUMENT_POSITION_FOLLOWING, 'la foto va primero');
  igualProfundo(
    ['nombre', 'fechaCompra', 'fechaCaducidad', 'notas', 'cantidad', 'unidad', 'categoria'].map((n) => valor(raiz, n)),
    ['', '2026-11-25', '', '', '1', 'ud', 'Nevera'],
    'la fecha de compra viene con la de hoy',
  );
  igualProfundo([...control(raiz, 'unidad').options].map((o) => o.value), ['ud', 'pack', 'kg', 'g', 'l', 'ml']);
  igualProfundo(radios(raiz).map((o) => o.value), ['Nevera', 'Congelador', 'Despensa', 'Otros']);
  igualProfundo(radios(raiz).filter((o) => o.checked).map((o) => o.value), ['Nevera'], '"Nevera" seleccionada');
  verdadero(botonNotas(raiz) && !botonNotas(raiz).hidden, 'falta "Añadir notas"');
  igual(campoNotas(raiz)?.hidden, true, 'las notas plegadas');
  igual(control(raiz, 'fechaCaducidad').type, 'date');
  igual(control(raiz, 'cantidad').getAttribute('inputmode'), 'decimal');
  // Obligatorios con * y opcionales con "(opcional)".
  const marca = (campo, selector) => raiz.querySelector(`.campo[data-campo="${campo}"] ${selector}`);
  verdadero(marca('nombre', '.campo__obligatorio') && marca('fechaCaducidad', '.campo__obligatorio'), 'faltan los *');
  igual(marca('fechaCompra', '.campo__opcional')?.textContent.trim(), '(opcional)');
  igual(botonNotas(raiz)?.querySelector('.campo__opcional')?.textContent.trim(), '(opcional)');
  verdadero(boton(raiz, 'Guardar'), 'falta Guardar');
  igual(boton(raiz, 'Cancelar'), null, 'sin Cancelar');
  igual(boton(raiz, 'Eliminar'), null, 'sin Eliminar en el alta');
  igual(papelera(), null, 'sin papelera en el alta');
  // Cada control tiene etiqueta accesible.
  for (const n of [...CAMPOS, 'unidad']) {
    const c = control(raiz, n);
    verdadero(c.labels?.length > 0 || c.getAttribute('aria-label'), `${n} sin etiqueta`);
  }
});

prueba('Formulario de edición relleno', async () => {
  const p = await storage.crearProducto({ ...COMPLETO });
  const raiz = await montar({ id: p.id });
  igualProfundo(
    ['nombre', 'fechaCompra', 'fechaCaducidad', 'cantidad', 'unidad', 'categoria', 'notas'].map((n) => valor(raiz, n)),
    ['Salmón ahumado', '2026-11-08', '2026-11-30', '2', 'pack', 'Congelador', 'Para el viernes'],
  );
  verdadero(boton(raiz, 'Guardar'), 'falta Guardar');
  igual(boton(raiz, 'Cancelar'), null, 'sin Cancelar');
  igual(boton(raiz, 'Eliminar'), null, 'Eliminar ya no está en el formulario');
  const p2 = papelera();
  verdadero(p2 instanceof HTMLButtonElement, 'falta la papelera de la cabecera');
  igual(p2.getAttribute('aria-label'), 'Eliminar producto');
  igual(p2.type, 'button');
  igual(p2.hidden, false, 'visible con el producto cargado');
  verdadero(p2.querySelector('svg'), 'con icono');
  igual(p2.textContent.trim(), '', 'sin texto suelto');
});

// ---------- Dónde lo guardas ----------

const radios = (raiz) => [...raiz.querySelectorAll('input[type="radio"][name="categoria"]')];
const radio = (raiz, texto) => radios(raiz).find((o) => o.value === texto);

prueba('"Dónde lo guardas" con cuatro opciones a la vista', async () => {
  const raiz = await montar();
  const grupo = raiz.querySelector('fieldset[data-campo="categoria"]');
  verdadero(grupo, 'falta el fieldset');
  igual(grupo.querySelector('legend')?.textContent.trim(), 'Dónde lo guardas');
  igual(raiz.querySelector('select[name="categoria"]'), null, 'sin desplegable');
  igual(radios(raiz).length, 4);
  for (const o of radios(raiz)) {
    igual(o.labels?.[0]?.textContent.trim(), o.value, `${o.value} con su etiqueta visible`);
    igual(o.closest('fieldset'), grupo);
  }
});

prueba('Elegir dónde se guarda', async () => {
  const raiz = await montar();
  radio(raiz, 'Congelador').labels[0].click();
  igual(valor(raiz, 'categoria'), 'Congelador');
  escribir(raiz, 'nombre', 'Guisantes');
  escribir(raiz, 'fechaCaducidad', dentroDe(90));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  const [p] = await storage.listarProductos();
  igual(p.categoria, 'Congelador');
});

prueba('la ubicación del producto aparece marcada en la edición', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, categoria: 'Despensa' });
  const raiz = await montar({ id: p.id });
  igual(radio(raiz, 'Despensa').checked, true);
  igual(radios(raiz).filter((o) => o.checked).length, 1);
});

prueba('cambiar dónde se guarda cuenta como cambio', async () => {
  const raiz = await montar();
  radio(raiz, 'Otros').click();
  respuestaConfirmar = false;
  igual(await volverConFlecha(), false);
  igual(confirmaciones.length, 1);
});

prueba('error de la ubicación: se enfoca la primera opción', async () => {
  const falla = async () => {
    throw new productos.ErrorValidacion({ categoria: 'La categoría debe ser una de: Nevera, Congelador, Despensa u Otros' });
  };
  const raiz = await montar({ almacen: { crearProducto: falla } });
  escribir(raiz, 'nombre', 'Sal');
  escribir(raiz, 'fechaCaducidad', dentroDe(300));
  guardar(raiz).click();
  await esperarA(() => visible(errorDe(raiz, 'categoria')));
  igual(document.activeElement, radios(raiz)[0], 'el foco va a la primera opción');
  igual(radios(raiz)[0].getAttribute('aria-invalid'), 'true');
  escribir(raiz, 'nombre', 'Sal gorda');
  igual(visible(errorDe(raiz, 'categoria')), true, 'otro campo no lo quita');
  radio(raiz, 'Despensa').click();
  igual(visible(errorDe(raiz, 'categoria')), false, 'elegir otra opción lo quita');
  igual(radios(raiz)[0].hasAttribute('aria-invalid'), false);
});

prueba('opciones de ubicación con el tamaño táctil mínimo y en una fila', async () => {
  try {
    const raiz = await montarEnMovil();
    const cajas = radios(raiz).map((o) => o.labels[0].getBoundingClientRect());
    igual(cajas.length, 4);
    for (const caja of cajas) verdadero(caja.height >= 44, `una opción mide ${Math.round(caja.height)} px`);
    verdadero(cajas.every((c) => Math.abs(c.top - cajas[0].top) <= 1), 'en una fila');
    const anchos = cajas.map((c) => Math.round(c.width));
    verdadero(Math.max(...anchos) - Math.min(...anchos) <= 1, `partes iguales: ${anchos.join(', ')}`);
  } finally {
    zonaMovilFormulario.replaceChildren();
  }
});

// ---------- Notas plegadas ----------

const botonNotas = (raiz) => raiz.querySelector('button.campo-plegado');
const campoNotas = (raiz) => raiz.querySelector('.campo[data-campo="notas"]');

prueba('Alta con las notas plegadas', async () => {
  const raiz = await montar();
  const b = botonNotas(raiz);
  verdadero(b, 'falta "Añadir notas"');
  verdadero(b.textContent.includes('Añadir notas'));
  igual(b.type, 'button');
  igual(b.getAttribute('aria-expanded'), 'false');
  igual(b.getAttribute('aria-controls'), campoNotas(raiz).id);
  igual(campoNotas(raiz).hidden, true, 'no se ve el campo Notas');
});

prueba('Desplegar las notas', async () => {
  const raiz = await montar();
  botonNotas(raiz).click();
  igual(campoNotas(raiz).hidden, false, 'se ve el campo');
  igual(botonNotas(raiz)?.hidden ?? true, true, 'el botón desaparece');
  igual(document.activeElement, control(raiz, 'notas'), 'el foco pasa a las notas');
  escribir(raiz, 'notas', 'Abrir y agitar');
  escribir(raiz, 'nombre', 'Zumo');
  escribir(raiz, 'fechaCaducidad', dentroDe(4));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  const [p] = await storage.listarProductos();
  igual(p.notas, 'Abrir y agitar');
});

prueba('Edición con notas', async () => {
  const p = await storage.crearProducto({ ...COMPLETO });
  const raiz = await montar({ id: p.id });
  igual(campoNotas(raiz).hidden, false, 'desplegadas');
  igual(control(raiz, 'notas').value, 'Para el viernes');
  igual(botonNotas(raiz)?.hidden ?? true, true, 'sin "Añadir notas"');
});

prueba('edición sin notas: plegadas', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, notas: null });
  const raiz = await montar({ id: p.id });
  igual(campoNotas(raiz).hidden, true);
});

prueba('un borrador con notas vuelve desplegado', async () => {
  let raiz = await montar();
  botonNotas(raiz).click();
  escribir(raiz, 'notas', 'Para la cena');
  zonaFoto(raiz).click();
  raiz = await montar();
  igual(campoNotas(raiz).hidden, false);
  igual(control(raiz, 'notas').value, 'Para la cena');
});

prueba('desplegar las notas no cuenta como cambio', async () => {
  const raiz = await montar();
  botonNotas(raiz).click();
  igual(await volverConFlecha(), true);
  igual(confirmaciones.length, 0, 'no pregunta');
});

prueba('el formulario no deja texto suelto', async () => {
  const raiz = await montar();
  const form = raiz.querySelector('form');
  const sueltos = [...form.querySelectorAll('*')].flatMap((n) => [...n.childNodes])
    .filter((n) => n.nodeType === Node.TEXT_NODE && /\b(false|null|undefined)\b/.test(n.textContent));
  igual(sueltos.length, 0, `texto suelto: ${sueltos.map((n) => n.textContent).join(', ')}`);
});

prueba('Papelera solo en la edición', async () => {
  await montar();
  igual(papelera(), null, 'en el alta no hay papelera');
  await montar({ id: 'no-existe' });
  verdadero(papelera(), 'la edición crea la papelera');
  igual(papelera().hidden, true, 'oculta si el producto no existe');
});

prueba('Unidad fuera de la lista', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, unidad: 'bote' });
  const raiz = await montar({ id: p.id });
  igual(control(raiz, 'unidad').value, 'bote');
  verdadero([...control(raiz, 'unidad').options].some((o) => o.value === 'bote'), 'falta la opción');
});

// ---------- Fecha de compra y tienda (campo-tienda) ----------

const quitarFecha = (raiz) => raiz.querySelector('button[aria-label="Quitar fecha de compra"]');
const opcionesTienda = (raiz) => [...(control(raiz, 'tienda')?.options ?? [])].map((o) => o.textContent);

async function guardarYEsperar(raiz) {
  navegaciones = [];
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
}
async function guardarAlta(raiz) {
  escribir(raiz, 'nombre', 'Kiwi');
  escribir(raiz, 'fechaCaducidad', dentroDe(5));
  await guardarYEsperar(raiz);
}

prueba('botón para quitar la fecha de compra', async () => {
  const raiz = await montar();
  const quitar = quitarFecha(raiz);
  verdadero(quitar, 'falta "Quitar fecha de compra"');
  igual(quitar.type, 'button');
  igual(quitar.disabled, false, 'activo con la fecha de hoy');
  verdadero(quitar.querySelector('svg'), 'con icono');
  igual(quitar.textContent.trim(), '', 'sin texto suelto');
  igual(quitar.closest('.campo')?.dataset.campo, 'fechaCompra', 'en el campo Fecha de compra');
});

prueba('Edición sin fecha de compra', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, fechaCompra: null });
  const raiz = await montar({ id: p.id });
  igual(control(raiz, 'fechaCompra').value, '', 'no se rellena con hoy');
  igual(quitarFecha(raiz).disabled, true);
});

prueba('Alta sin fecha de compra', async () => {
  const raiz = await montar();
  quitarFecha(raiz).click();
  igual(control(raiz, 'fechaCompra').value, '');
  igual(document.activeElement, control(raiz, 'fechaCompra'), 'el foco pasa al campo');
  igual(quitarFecha(raiz).disabled, true, 'desactivado con el campo vacío');
  escribir(raiz, 'nombre', 'Yogur');
  escribir(raiz, 'fechaCaducidad', dentroDe(5));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  const [guardado] = await storage.listarProductos();
  igual(guardado.fechaCompra, null);
});

prueba('Volver a elegir una fecha', async () => {
  const raiz = await montar();
  quitarFecha(raiz).click();
  escribir(raiz, 'fechaCompra', '2026-11-20');
  igual(quitarFecha(raiz).disabled, false, 'vuelve a estar activo');
  escribir(raiz, 'nombre', 'Yogur');
  escribir(raiz, 'fechaCaducidad', dentroDe(5));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  const [guardado] = await storage.listarProductos();
  igual(guardado.fechaCompra, '2026-11-20');
});

prueba('Fecha vaciada en el borrador', async () => {
  let raiz = await montar();
  quitarFecha(raiz).click();
  raiz.querySelector('a.miniatura-foto').click();
  raiz = await montar(); // volver al formulario
  igual(control(raiz, 'fechaCompra').value, '', 'sigue vacía');
  igual(quitarFecha(raiz).disabled, true);
});

prueba('desplegable de tienda', async () => {
  const raiz = await montar();
  igualProfundo(opcionesTienda(raiz), ['Sin tienda', 'Mercadona', 'Lidl', 'Carrefour', 'Dia', 'Alcampo', 'Otra']);
  igual(control(raiz, 'tienda').value, '');
  igual(raiz.querySelector('label[for="campo-tienda"]')?.textContent, 'Tienda');
});

prueba('Guardar con tienda', async () => {
  const raiz = await montar();
  escribir(raiz, 'tienda', 'Lidl');
  await guardarAlta(raiz);
  igual((await storage.listarProductos())[0].tienda, 'Lidl');
});

prueba('Quitar la tienda', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, tienda: 'Lidl' });
  const raiz = await montar({ id: p.id });
  igual(control(raiz, 'tienda')?.value, 'Lidl');
  escribir(raiz, 'tienda', '');
  await guardarYEsperar(raiz);
  igual((await storage.obtenerProducto(p.id)).tienda, null);
});

prueba('Editar una tienda fuera de la lista', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, tienda: 'Frutería Pepa' });
  const raiz = await montar({ id: p.id });
  igual(control(raiz, 'tienda')?.value, 'Frutería Pepa');
  await guardarYEsperar(raiz);
  igual((await storage.obtenerProducto(p.id)).tienda, 'Frutería Pepa');
});

prueba('Tienda en el borrador', async () => {
  let raiz = await montar();
  escribir(raiz, 'tienda', 'Dia');
  raiz.querySelector('a.miniatura-foto').click();
  raiz = await montar();
  igual(control(raiz, 'tienda').value, 'Dia');
});

prueba('Fila a 360 px', async () => {
  const ancho = zonaMovilFormulario.style.width;
  try {
    const raiz = await montarEnMovil({ hoy: () => HOY });
    zonaMovilFormulario.style.width = '360px';
    const fecha = control(raiz, 'fechaCompra').getBoundingClientRect();
    const tienda = control(raiz, 'tienda').getBoundingClientRect();
    igual(Math.round(tienda.top), Math.round(fecha.top), 'en la misma fila');
    verdadero(tienda.left > fecha.right, 'a la derecha');
    for (const n of ['fechaCompra', 'tienda']) {
      const campo = raiz.querySelector(`.campo[data-campo="${n}"]`);
      const etiqueta = campo.querySelector('label');
      verdadero(etiqueta.getBoundingClientRect().height < 30, `${n}: etiqueta en una línea`);
      verdadero(etiqueta.scrollWidth <= campo.clientWidth, `${n}: etiqueta sin cortar`);
      if (n === 'fechaCompra') continue; // se mide en la prueba de la ✕
      const natural = control(raiz, n).cloneNode(true);
      natural.style.cssText = 'position:absolute; width:max-content';
      campo.append(natural);
      const justo = natural.getBoundingClientRect().width;
      natural.remove();
      const real = control(raiz, n).getBoundingClientRect().width;
      verdadero(real >= justo, `${n}: mide ${real} px y necesita ${justo}`);
    }
    const fila = raiz.querySelector('.formulario__compra');
    verdadero(fila.scrollWidth <= fila.clientWidth, 'sin desbordar');
    verdadero(tienda.right <= raiz.querySelector('form').getBoundingClientRect().right + 1, 'dentro del formulario');
    const alto = (n) => raiz.querySelector(`.campo[data-campo="${n}"]`).getBoundingClientRect().height;
    igual(alto('tienda'), alto('fechaCompra'));
    verdadero(Math.abs(alto('fechaCompra') - alto('nombre')) <= 1, 'no más alta que un campo');
  } finally {
    zonaMovilFormulario.style.width = ancho;
    zonaMovilFormulario.replaceChildren();
  }
});

prueba('la ✕ va fuera de la fecha de compra, antes de la tienda, sin cortarla', async () => {
  const ancho = zonaMovilFormulario.style.width;
  try {
    const raiz = await montarEnMovil({ hoy: () => HOY });
    zonaMovilFormulario.style.width = '360px';
    const campo = control(raiz, 'fechaCompra');
    const fecha = campo.getBoundingClientRect();
    const quitar = quitarFecha(raiz).getBoundingClientRect();
    const tienda = control(raiz, 'tienda').getBoundingClientRect();
    verdadero(quitar.left >= fecha.right - 1 && quitar.right <= tienda.left, 'entre la fecha y la tienda');
    verdadero(quitar.top >= fecha.top - 1 && quitar.bottom <= fecha.bottom + 1, 'en la misma fila');
    verdadero(quitar.width >= 44 && quitar.height >= 44, 'tamaño táctil');
    const estilo = getComputedStyle(campo);
    const lienzo = document.createElement('canvas').getContext('2d');
    lienzo.font = estilo.font;
    const hueco = fecha.width - parseFloat(estilo.paddingLeft) - parseFloat(estilo.paddingRight) - 2;
    // Texto más el icono del calendario (20 px), con un 10 % de margen por la letra del móvil.
    const necesita = lienzo.measureText('03/12/2026').width * 1.1 + 20;
    verdadero(hueco >= necesita, `quedan ${hueco} px y necesita ${necesita}`);
  } finally {
    zonaMovilFormulario.style.width = ancho;
    zonaMovilFormulario.replaceChildren();
  }
});

// Última tienda: una falsa por prueba, para no tocar la del navegador.

prueba('Siguiente alta', async () => {
  let raiz = await montar();
  escribir(raiz, 'tienda', 'Lidl');
  await guardarAlta(raiz);
  raiz = await montar();
  igual(control(raiz, 'tienda').value, 'Lidl');
});

prueba('Sin tienda también se recuerda', async () => {
  ultimaTienda.guardar('Lidl');
  let raiz = await montar();
  igual(control(raiz, 'tienda').value, 'Lidl');
  escribir(raiz, 'tienda', '');
  await guardarAlta(raiz);
  raiz = await montar();
  igual(control(raiz, 'tienda').value, '');
});

prueba('Salir sin guardar o editar', async () => {
  ultimaTienda.guardar('Lidl');
  let raiz = await montar();
  escribir(raiz, 'tienda', 'Dia');
  await volverConFlecha();
  igual(ultimaTienda.leer(), 'Lidl', 'descartar no la cambia');
  const p = await storage.crearProducto(COMPLETO);
  raiz = await montar({ id: p.id });
  igual(control(raiz, 'tienda').value, '', 'la edición no la propone');
  escribir(raiz, 'tienda', 'Alcampo');
  await guardarYEsperar(raiz);
  igual(ultimaTienda.leer(), 'Lidl', 'editar no la cambia');
});

prueba('Salir con la tienda puesta', async () => {
  ultimaTienda.guardar('Lidl');
  const raiz = await montar();
  igual(control(raiz, 'tienda').value, 'Lidl');
  igual(await volverConFlecha(), true);
  igual(confirmaciones.length, 0);
});

prueba('Cancelar el alta sin tocar nada', async () => {
  const raiz = await montar();
  igual(control(raiz, 'fechaCompra').value, '2026-11-25');
  igual(await volverConFlecha(), true, 'deja volver');
  igual(confirmaciones.length, 0, 'no pregunta aunque la fecha venga rellena');
});

// ---------- Plazos rápidos de caducidad ----------

const plazos = (raiz) => [...raiz.querySelectorAll('button.plazo')];
const plazo = (raiz, texto) => plazos(raiz).find((b) => b.textContent.trim() === texto) ?? null;
const ayudaFecha = (raiz) => raiz.querySelector('#ayuda-fechaCaducidad');
const pulsados = (raiz) => plazos(raiz).filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent.trim());

prueba('plazos rápidos bajo la fecha de caducidad', async () => {
  const raiz = await montar();
  igualProfundo(plazos(raiz).map((b) => b.textContent.trim()), ['+3 días', '+1 semana', '+2 semanas', '+1 mes']);
  for (const b of plazos(raiz)) {
    igual(b.type, 'button', `${b.textContent} no envía el formulario`);
    igual(b.getAttribute('aria-pressed'), 'false');
  }
  igual(plazos(raiz)[0].closest('.campo')?.dataset.campo, 'fechaCaducidad', 'en el campo Fecha de caducidad');
  verdadero(control(raiz, 'fechaCaducidad').compareDocumentPosition(plazos(raiz)[0]) & Node.DOCUMENT_POSITION_FOLLOWING, 'debajo de la fecha');
  igual(ayudaFecha(raiz)?.textContent, '', 'sin fecha, sin texto relativo');
});

prueba('Una semana', async () => {
  const raiz = await montar();
  plazo(raiz, '+1 semana').click();
  igual(control(raiz, 'fechaCaducidad').value, '2026-12-02');
  igualProfundo(pulsados(raiz), ['+1 semana']);
  igual(ayudaFecha(raiz)?.textContent, 'En 7 días');
  verdadero(ayudaFecha(raiz).classList.contains('urgencia-texto--naranja'), 'con el color de su urgencia');
  igual(enviosSinInterceptar, 0, 'no envía el formulario');
  igual(navegaciones.length, 0);
  igual((await storage.listarProductos()).length, 0, 'no guarda');
});

prueba('Un mes desde el día 31', async () => {
  const raiz = await montar({ hoy: () => new Date(2027, 0, 31, 12) });
  plazo(raiz, '+1 mes').click();
  igual(control(raiz, 'fechaCaducidad').value, '2027-02-28');
  igualProfundo(pulsados(raiz), ['+1 mes']);
});

prueba('Plazo y error', async () => {
  const raiz = await montar();
  guardar(raiz).click();
  await esperarA(() => visible(errorDe(raiz, 'fechaCaducidad')));
  igual(errorDe(raiz, 'fechaCaducidad').textContent, 'La fecha de caducidad es obligatoria');
  const describe = () => (control(raiz, 'fechaCaducidad').getAttribute('aria-describedby') ?? '').split(' ');
  verdadero(describe().includes('error-fechaCaducidad') && describe().includes('ayuda-fechaCaducidad'), `aria-describedby: ${describe().join(' ')}`);
  plazo(raiz, '+3 días').click();
  igual(visible(errorDe(raiz, 'fechaCaducidad')), false, 'desaparece el error');
  igual(control(raiz, 'fechaCaducidad').hasAttribute('aria-invalid'), false);
  igualProfundo(describe(), ['ayuda-fechaCaducidad'], 'queda solo la ayuda');
  igual(control(raiz, 'fechaCaducidad').value, '2026-11-28');
});

prueba('Fecha elegida a mano', async () => {
  const raiz = await montar();
  plazo(raiz, '+2 semanas').click();
  igualProfundo(pulsados(raiz), ['+2 semanas']);
  escribir(raiz, 'fechaCaducidad', '2026-12-20');
  igualProfundo(pulsados(raiz), [], 'ningún plazo marcado');
  igual(ayudaFecha(raiz)?.textContent, 'En 25 días');
  verdadero(ayudaFecha(raiz).classList.contains('urgencia-texto--verde'));
  escribir(raiz, 'fechaCaducidad', '2026-11-26');
  igual(ayudaFecha(raiz).textContent, 'Mañana');
  verdadero(ayudaFecha(raiz).classList.contains('urgencia-texto--rojo') && !ayudaFecha(raiz).classList.contains('urgencia-texto--verde'));
  escribir(raiz, 'fechaCaducidad', '');
  igual(ayudaFecha(raiz).textContent, '', 'vacía sin fecha');
});

prueba('la ayuda de la fecha en la edición', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, fechaCaducidad: '2026-11-28' });
  const raiz = await montar({ id: p.id });
  igual(ayudaFecha(raiz)?.textContent, 'En 3 días');
  igualProfundo(pulsados(raiz), ['+3 días']);
  verdadero((control(raiz, 'fechaCaducidad').getAttribute('aria-describedby') ?? '').includes('ayuda-fechaCaducidad'));
  igual(ayudaFecha(raiz).closest('.campo__etiqueta, .campo__cabecera') !== null, true, 'junto a la etiqueta');
});

prueba('plazos con el tamaño táctil mínimo', async () => {
  try {
    const raiz = await montarEnMovil({ hoy: () => HOY });
    const cajas = plazos(raiz).map((b) => b.getBoundingClientRect());
    igual(cajas.length, 4);
    for (const caja of cajas) verdadero(caja.height >= 44, `un plazo mide ${Math.round(caja.height)} px`);
    verdadero(cajas.every((c) => Math.abs(c.top - cajas[0].top) <= 1), 'en una fila');
  } finally {
    zonaMovilFormulario.replaceChildren();
  }
});

// ---------- Sitio y fecha propuestos en el alta (plazos-por-producto) ----------

const HOY_PLAZOS = () => new Date(2026, 11, 3, 12);
const montarAlta = () => montar({ hoy: HOY_PLAZOS });
const caducidad = (raiz) => control(raiz, 'fechaCaducidad').value;
const tocarSitio = (raiz, sitio) => raiz.querySelector(`input[name="categoria"][value="${sitio}"]`).click();

prueba('Sitio habitual', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Arroz');
  igual(valor(raiz, 'categoria'), 'Despensa');
});

prueba('Nombre sin propuesta', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Arroz');
  igual(valor(raiz, 'categoria'), 'Despensa');
  escribir(raiz, 'nombre', 'Kiwi');
  igual(valor(raiz, 'categoria'), 'Nevera');
  igual(caducidad(raiz), '');
});

prueba('Sitio elegido a mano', async () => {
  const raiz = await montarAlta();
  tocarSitio(raiz, 'Nevera');
  escribir(raiz, 'nombre', 'Arroz');
  igual(valor(raiz, 'categoria'), 'Nevera');
});

prueba('La edición no propone', async () => {
  const p = await storage.crearProducto(COMPLETO);
  const raiz = await montar({ id: p.id, hoy: HOY_PLAZOS });
  escribir(raiz, 'nombre', 'Arroz');
  igual(valor(raiz, 'categoria'), 'Congelador');
  igual(caducidad(raiz), '2026-11-30');
  verdadero(!ayudaFecha(raiz).textContent.includes('Estimada'));
});

prueba('Fecha según el nombre', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Pechuga de pollo');
  igual(caducidad(raiz), '2026-12-05');
});

prueba('Cambiar el sitio', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Pechuga de pollo');
  tocarSitio(raiz, 'Congelador');
  igual(caducidad(raiz), '2027-06-01');
});

prueba('Cambiar la fecha de compra', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Pollo');
  escribir(raiz, 'fechaCompra', '2026-12-02');
  igual(caducidad(raiz), '2026-12-04');
  quitarFecha(raiz).click();
  igual(caducidad(raiz), '2026-12-05');
});

prueba('Sin plazo en el sitio', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Pan');
  igual(caducidad(raiz), '2026-12-06');
  tocarSitio(raiz, 'Nevera');
  igual(caducidad(raiz), '');
  igual(ayudaFecha(raiz).textContent, '');
});

prueba('Fecha del usuario', async () => {
  let raiz = await montarAlta();
  plazo(raiz, '+1 semana').click();
  escribir(raiz, 'nombre', 'Pollo');
  tocarSitio(raiz, 'Congelador');
  igual(caducidad(raiz), '2026-12-10');
  raiz = await montarAlta();
  escribir(raiz, 'fechaCaducidad', '2026-12-20');
  escribir(raiz, 'nombre', 'Pollo');
  igual(caducidad(raiz), '2026-12-20');
  igual(ayudaFecha(raiz).textContent, 'En 17 días');
});

prueba('Fecha vaciada por el usuario', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Pollo');
  igual(caducidad(raiz), '2026-12-05');
  escribir(raiz, 'fechaCaducidad', '');
  escribir(raiz, 'nombre', 'Arroz');
  igual(caducidad(raiz), '');
});

prueba('Propuesta y error', async () => {
  const raiz = await montarAlta();
  guardar(raiz).click();
  await esperarA(() => visible(errorDe(raiz, 'fechaCaducidad')));
  escribir(raiz, 'nombre', 'Pollo');
  igual(visible(errorDe(raiz, 'fechaCaducidad')), false);
  igual(control(raiz, 'fechaCaducidad').hasAttribute('aria-invalid'), false);
});

prueba('Marca de estimada', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Pollo');
  igual(ayudaFecha(raiz).textContent, 'Estimada · En 2 días');
  plazo(raiz, '+3 días').click();
  igual(ayudaFecha(raiz).textContent, 'En 3 días');
});

prueba('La marca no se guarda', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Pollo');
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  const [p] = await storage.listarProductos();
  igual(p.fechaCaducidad, '2026-12-05');
  igualProfundo(Object.keys(p).sort(), ['actualizado', 'cantidad', 'categoria', 'eliminado', 'fechaCaducidad', 'fechaCompra', 'foto', 'id', 'nombre', 'notas', 'tienda', 'unidad']);
});

prueba('Volver con una propuesta', async () => {
  let raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Pollo');
  raiz.querySelector('a.miniatura-foto').click();
  raiz = await montarAlta();
  igual(ayudaFecha(raiz).textContent, 'Estimada · En 2 días');
  escribir(raiz, 'nombre', 'Arroz');
  igual(valor(raiz, 'categoria'), 'Despensa');
  igual(caducidad(raiz), '2027-12-03');
});

prueba('Volver con valores del usuario', async () => {
  let raiz = await montarAlta();
  tocarSitio(raiz, 'Congelador');
  plazo(raiz, '+1 semana').click();
  raiz.querySelector('a.miniatura-foto').click();
  raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Arroz');
  igual(valor(raiz, 'categoria'), 'Congelador');
  igual(caducidad(raiz), '2026-12-10');
});

prueba('la fecha estimada cabe en una línea a 360 px', async () => {
  const ancho = zonaMovilFormulario.style.width;
  try {
    const raiz = await montarEnMovil({ hoy: HOY_PLAZOS });
    zonaMovilFormulario.style.width = '360px';
    escribir(raiz, 'nombre', 'Conserva');
    igual(ayudaFecha(raiz).textContent, 'Estimada · En 730 días');
    const alto = parseFloat(getComputedStyle(ayudaFecha(raiz)).lineHeight) || 24;
    for (const nodo of [ayudaFecha(raiz), raiz.querySelector('label[for="campo-fechaCaducidad"]')]) {
      verdadero(nodo.getBoundingClientRect().height <= alto * 1.5, `mide ${nodo.getBoundingClientRect().height} px`);
    }
  } finally {
    zonaMovilFormulario.style.width = ancho;
    zonaMovilFormulario.replaceChildren();
  }
});

// ---------- Quitar la fecha de caducidad (plazos-por-producto) ----------

const quitarCaducidad = (raiz) => raiz.querySelector('button[aria-label="Quitar fecha de caducidad"]');

prueba('Quitar una fecha puesta a mano sin propuesta', async () => {
  const raiz = await montarAlta();
  igual(quitarCaducidad(raiz)?.type, 'button');
  igual(quitarCaducidad(raiz).disabled, true, 'desactivado sin fecha');
  escribir(raiz, 'fechaCaducidad', '2027-06-18');
  igual(quitarCaducidad(raiz).disabled, false);
  escribir(raiz, 'nombre', 'Arroz con leche');
  igual(caducidad(raiz), '2027-06-18');
  quitarCaducidad(raiz).click();
  igual(caducidad(raiz), '');
  igual(quitarCaducidad(raiz).disabled, true);
  igual(ayudaFecha(raiz).textContent, '');
  igual(document.activeElement, control(raiz, 'fechaCaducidad'), 'el foco pasa al campo');
  escribir(raiz, 'nombre', 'Pollo');
  igual(caducidad(raiz), '2026-12-05');
  igual(quitarCaducidad(raiz).disabled, false, 'se activa con la propuesta');
});

prueba('Quitar una fecha puesta a mano con propuesta', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Pollo');
  plazo(raiz, '+1 semana').click();
  quitarCaducidad(raiz).click();
  igual(caducidad(raiz), '2026-12-05');
  igual(ayudaFecha(raiz).textContent, 'Estimada · En 2 días');
  tocarSitio(raiz, 'Congelador');
  igual(caducidad(raiz), '2027-06-01', 'vuelve a seguir al sitio');
});

prueba('Quitar la fecha estimada', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Pollo');
  quitarCaducidad(raiz).click();
  igual(caducidad(raiz), '');
  escribir(raiz, 'nombre', 'Arroz');
  igual(caducidad(raiz), '');
});

prueba('Quitar la fecha en la edición', async () => {
  const p = await storage.crearProducto(COMPLETO);
  const raiz = await montar({ id: p.id, hoy: HOY_PLAZOS });
  quitarCaducidad(raiz).click();
  igual(caducidad(raiz), '');
  guardar(raiz).click();
  await esperarA(() => visible(errorDe(raiz, 'fechaCaducidad')));
  igual(errorDe(raiz, 'fechaCaducidad').textContent, 'La fecha de caducidad es obligatoria');
  igual((await storage.obtenerProducto(p.id)).fechaCaducidad, '2026-11-30');
});

prueba('Quitar la fecha tras volver de Elegir foto', async () => {
  let raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Pollo');
  raiz.querySelector('a.miniatura-foto').click();
  raiz = await montarAlta();
  igual(quitarCaducidad(raiz)?.disabled, false, 'activo con la fecha recuperada');
});

prueba('Misma fila que la fecha de caducidad', async () => {
  const ancho = zonaMovilFormulario.style.width;
  try {
    const raiz = await montarEnMovil({ hoy: HOY_PLAZOS });
    zonaMovilFormulario.style.width = '360px';
    const fecha = control(raiz, 'fechaCaducidad').getBoundingClientRect();
    const quitar = quitarCaducidad(raiz).getBoundingClientRect();
    verdadero(quitar.left >= fecha.right && quitar.top < fecha.bottom && quitar.bottom > fecha.top, 'en la misma fila');
    verdadero(quitar.width >= 44 && quitar.height >= 44, 'tamaño táctil');
    igual(control(raiz, 'fechaCaducidad').closest('.campo__fila').getBoundingClientRect().height,
      control(raiz, 'fechaCompra').getBoundingClientRect().height);
  } finally {
    zonaMovilFormulario.style.width = ancho;
    zonaMovilFormulario.replaceChildren();
  }
});

// ---------- Aprender al guardar un alta (plazos-aprendidos) ----------

async function altaConFecha(nombre, fecha, opciones = {}) {
  const raiz = await montar({ hoy: HOY_PLAZOS, ...opciones });
  escribir(raiz, 'nombre', nombre);
  if (fecha) escribir(raiz, 'fechaCaducidad', fecha);
  await guardarYEsperar(raiz);
}
const plazosGuardados = async () => (await storage.listarPlazos()).map((p) => `${p.nombre}|${p.sitio}|${p.dias}|${p.origen}`);

prueba('Aprender un producto nuevo', async () => {
  await altaConFecha('Salmón ahumado', '2026-12-10');
  igualProfundo(await plazosGuardados(), ['Salmón ahumado|Nevera|7|tu']);
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Salmón ahumado Norge');
  igual(valor(raiz, 'categoria'), 'Nevera');
  igual(caducidad(raiz), '2026-12-10');
  igual(ayudaFecha(raiz).textContent, 'Estimada · En 7 días');
});

prueba('Corregir lo aprendido', async () => {
  await altaConFecha('Salmón ahumado', '2026-12-10');
  await altaConFecha('Salmón ahumado', '2026-12-13');
  igualProfundo(await plazosGuardados(), ['Salmón ahumado|Nevera|10|tu']);
});

prueba('se cuenta desde la fecha de compra', async () => {
  const raiz = await montarAlta();
  escribir(raiz, 'nombre', 'Tofu');
  escribir(raiz, 'fechaCompra', '2026-12-01');
  escribir(raiz, 'fechaCaducidad', '2026-12-10');
  await guardarYEsperar(raiz);
  igualProfundo(await plazosGuardados(), ['Tofu|Nevera|9|tu']);
});

prueba('Fecha estimada sin tocar', async () => {
  await altaConFecha('Pollo', null);
  igualProfundo(await plazosGuardados(), []);
});

prueba('La edición no enseña', async () => {
  const p = await storage.crearProducto(COMPLETO);
  const raiz = await montar({ id: p.id, hoy: HOY_PLAZOS });
  escribir(raiz, 'fechaCaducidad', '2026-12-20');
  await guardarYEsperar(raiz);
  igualProfundo(await plazosGuardados(), []);
});

prueba('Fecha fuera de rango', async () => {
  for (const fecha of ['2026-12-03', '2026-12-01', '2031-01-01']) await altaConFecha('Tofu', fecha);
  igualProfundo(await plazosGuardados(), []);
  igual((await storage.listarProductos()).length, 3, 'los productos sí se guardan');
});

prueba('Fallo al aprender', async () => {
  await altaConFecha('Tofu', '2026-12-10', { almacen: { guardarPlazo: async () => { throw new Error('sin espacio'); } } });
  igualProfundo(navegaciones, [['volver']]);
  igual((await storage.listarProductos()).length, 1);
});

prueba('sin poder leer los plazos, vale la tabla fija', async () => {
  const raiz = await montar({ hoy: HOY_PLAZOS, almacen: { listarPlazos: async () => { throw new Error('fallo'); } } });
  escribir(raiz, 'nombre', 'Pollo');
  igual(caducidad(raiz), '2026-12-05');
});

// ---------- Sugerir con Claude (sugerir-con-claude) ----------

const HOY_SUGERENCIA = () => new Date(2026, 11, 4, 12);
const SUGERENCIA = Object.freeze({ esAlimento: true, sitio: 'Nevera', dias: { Nevera: 7, Congelador: 60, Despensa: null, Otros: null } });
let peticionesClaude;
let responderClaude;
let conClave;
let red;

function montarConClaude(opciones = {}) {
  peticionesClaude = peticionesClaude ?? [];
  return montar({
    hoy: HOY_SUGERENCIA,
    claveClaude: { leer: () => (conClave ? 'sk-ant-falsa' : null) },
    clienteClaude: { pedirJson: (datos) => { peticionesClaude.push(datos); return responderClaude(datos); } },
    red,
    ...opciones,
  });
}
function prepararClaude() {
  peticionesClaude = [];
  responderClaude = async () => structuredClone(SUGERENCIA);
  conClave = true;
  let enLinea = true;
  red = { enLinea: () => enLinea, objetivo: new EventTarget(), poner(v) { enLinea = v; this.objetivo.dispatchEvent(new Event(v ? 'online' : 'offline')); } };
}
const sugerir = (raiz) => [...raiz.querySelectorAll('button')].find((b) => /^(Sugerir con Claude|Preguntando…)$/.test(b.textContent.trim())) ?? null;
const visibleSugerir = (raiz) => Boolean(sugerir(raiz) && !sugerir(raiz).hidden);
const mensajeSugerencia = (raiz) => raiz.querySelector('.sugerencia__mensaje')?.textContent ?? '';

prueba('Producto desconocido', async () => {
  prepararClaude();
  const raiz = await montarConClaude();
  igual(visibleSugerir(raiz), false, 'sin nombre no se ve');
  escribir(raiz, 'nombre', 'Hummus');
  igual(visibleSugerir(raiz), true);
  igual(sugerir(raiz).type, 'button');
  verdadero(sugerir(raiz).closest('.campo__cabecera'), 'en la línea de la etiqueta');
  igual(peticionesClaude.length, 0, 'no pregunta solo');
});

prueba('Producto conocido', async () => {
  prepararClaude();
  await storage.guardarPlazo({ nombre: 'Tofu', sitio: 'Nevera', dias: 5, origen: 'tu' });
  const raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Pollo');
  igual(visibleSugerir(raiz), false);
  escribir(raiz, 'nombre', 'Tofu casero');
  igual(visibleSugerir(raiz), false, 'aprendido');
});

prueba('Sin clave, sin conexión o con fecha puesta', async () => {
  prepararClaude();
  conClave = false;
  let raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  igual(visibleSugerir(raiz), false, 'sin clave');
  conClave = true;
  raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  red.poner(false);
  igual(visibleSugerir(raiz), false, 'sin conexión');
  red.poner(true);
  igual(visibleSugerir(raiz), true, 'vuelve con la conexión');
  plazo(raiz, '+1 semana').click();
  igual(visibleSugerir(raiz), false, 'con fecha del usuario');
});

prueba('Edición', async () => {
  prepararClaude();
  const p = await storage.crearProducto({ ...COMPLETO, nombre: 'Hummus' });
  const raiz = await montarConClaude({ id: p.id });
  igual(visibleSugerir(raiz), false);
});

prueba('Solo el nombre', async () => {
  prepararClaude();
  const raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  escribir(raiz, 'notas', 'secreto');
  sugerir(raiz).click();
  await esperarA(() => peticionesClaude.length === 1);
  const enviado = JSON.stringify(peticionesClaude[0].contenido);
  verdadero(enviado.includes('Hummus') && !enviado.includes('secreto') && !enviado.includes('2026'), enviado);
  igual(peticionesClaude[0].maxTokens, 300);
});

prueba('Doble pulsación de la sugerencia', async () => {
  prepararClaude();
  let soltar;
  responderClaude = () => new Promise((r) => { soltar = () => r(structuredClone(SUGERENCIA)); });
  const raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  const boton = sugerir(raiz);
  boton.click();
  igual(boton.textContent.trim(), 'Preguntando…');
  igual(boton.disabled, true);
  boton.click();
  igual(peticionesClaude.length, 1);
  soltar();
  await esperarA(() => caducidad(raiz) !== '');
});

prueba('Sugerencia aplicada', async () => {
  prepararClaude();
  const raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  tocarSitio(raiz, 'Nevera'); // el usuario elige Nevera: el sitio se respeta igual
  sugerir(raiz).click();
  await esperarA(() => caducidad(raiz) !== '');
  igual(valor(raiz, 'categoria'), 'Nevera');
  igual(caducidad(raiz), '2026-12-11');
  igual(ayudaFecha(raiz).textContent, 'Estimada · En 7 días');
  igual(visibleSugerir(raiz), false);
  tocarSitio(raiz, 'Congelador');
  igual(caducidad(raiz), '2027-02-02');
});

prueba('la sugerencia pone el sitio si no lo eligió el usuario', async () => {
  prepararClaude();
  responderClaude = async () => ({ ...structuredClone(SUGERENCIA), sitio: 'Congelador' });
  const raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  sugerir(raiz).click();
  await esperarA(() => caducidad(raiz) !== '');
  igual(valor(raiz, 'categoria'), 'Congelador');
  igual(caducidad(raiz), '2027-02-02');
});

prueba('Sitio elegido antes', async () => {
  prepararClaude();
  const raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  tocarSitio(raiz, 'Despensa');
  sugerir(raiz).click();
  await esperarA(() => peticionesClaude.length === 1);
  await new Promise((r) => setTimeout(r, 20));
  igual(valor(raiz, 'categoria'), 'Despensa');
  igual(caducidad(raiz), '');
  tocarSitio(raiz, 'Nevera');
  igual(caducidad(raiz), '2026-12-11');
});

prueba('No es un alimento', async () => {
  prepararClaude();
  responderClaude = async () => ({ esAlimento: false, sitio: null, dias: { Nevera: null, Congelador: null, Despensa: null, Otros: null } });
  const raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  sugerir(raiz).click();
  await esperarA(() => mensajeSugerencia(raiz) === 'Claude no sabe cuánto dura este producto.');
  igual(caducidad(raiz), '');
  igual(valor(raiz, 'categoria'), 'Nevera');
  igual(visibleSugerir(raiz), true, 'se puede volver a intentar');
});

prueba('Error al pedir la sugerencia', async () => {
  prepararClaude();
  responderClaude = async () => { throw new claude.ErrorClaude('saldo'); };
  const raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  sugerir(raiz).click();
  await esperarA(() => mensajeSugerencia(raiz) === 'Se ha acabado el saldo o el límite de gasto de la clave.');
  igual(control(raiz, 'nombre').value, 'Hummus');
  igual(caducidad(raiz), '');
  igual(sugerir(raiz).disabled, false);
  escribir(raiz, 'nombre', 'Hummus casero');
  igual(mensajeSugerencia(raiz), '', 'el mensaje desaparece al cambiar el nombre');
});

prueba('Sugerencia y borrador', async () => {
  prepararClaude();
  let raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  sugerir(raiz).click();
  await esperarA(() => caducidad(raiz) !== '');
  raiz.querySelector('a.miniatura-foto').click();
  raiz = await montarConClaude();
  igual(ayudaFecha(raiz).textContent, 'Estimada · En 7 días');
  tocarSitio(raiz, 'Congelador');
  igual(caducidad(raiz), '2027-02-02');
});

prueba('Sugerencia de Claude sin tocar', async () => {
  prepararClaude();
  let raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  sugerir(raiz).click();
  await esperarA(() => caducidad(raiz) !== '');
  await guardarYEsperar(raiz);
  igualProfundo(await plazosGuardados(), ['Hummus|Nevera|7|claude']);
  raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  igual(caducidad(raiz), '2026-12-11');
  igual(visibleSugerir(raiz), false);
});

prueba('la sugerencia corregida se aprende como del usuario', async () => {
  prepararClaude();
  const raiz = await montarConClaude();
  escribir(raiz, 'nombre', 'Hummus');
  sugerir(raiz).click();
  await esperarA(() => caducidad(raiz) !== '');
  plazo(raiz, '+3 días').click();
  await guardarYEsperar(raiz);
  igualProfundo(await plazosGuardados(), ['Hummus|Nevera|3|tu']);
});

prueba('Alta con la sugerencia sin scroll', async () => {
  prepararClaude();
  const ancho = zonaMovilFormulario.style.width;
  try {
    for (const px of ['390px', '360px']) {
      const raiz = await montarEnMovil({
        hoy: HOY_SUGERENCIA, claveClaude: { leer: () => 'sk-ant-falsa' },
        clienteClaude: { pedirJson: async () => structuredClone(SUGERENCIA) }, red,
      });
      zonaMovilFormulario.style.width = px;
      escribir(raiz, 'nombre', 'Hummus');
      const boton = sugerir(raiz);
      verdadero(boton && !boton.hidden, 'se ve');
      const alto = raiz.querySelector('form').getBoundingClientRect().height;
      verdadero(alto <= ALTO_DISPONIBLE, `${px}: el formulario mide ${Math.round(alto)} px`);
      const etiqueta = raiz.querySelector('label[for="campo-fechaCaducidad"]').getBoundingClientRect();
      const b = boton.getBoundingClientRect();
      verdadero(Math.abs((b.top + b.bottom) / 2 - (etiqueta.top + etiqueta.bottom) / 2) <= 4, `${px}: en la línea de la etiqueta`);
      verdadero(b.height >= 44 && b.left >= etiqueta.right, `${px}: tamaño táctil y a la derecha`);
      verdadero(etiqueta.height < 30, `${px}: la etiqueta en una línea`);
    }
  } finally {
    zonaMovilFormulario.style.width = ancho;
    zonaMovilFormulario.replaceChildren();
  }
});

// ---------- Botones de cantidad ----------

const restar = (raiz) => raiz.querySelector('[data-accion="restar"]');
const sumar = (raiz) => raiz.querySelector('[data-accion="sumar"]');

prueba('Sumar y restar', async () => {
  const raiz = await montar();
  sumar(raiz).click();
  sumar(raiz).click();
  restar(raiz).click();
  igual(control(raiz, 'cantidad').value, '2');
});

prueba('Mínimo', async () => {
  const raiz = await montar();
  igual(restar(raiz).disabled, true, 'con 1');
  sumar(raiz).click();
  igual(restar(raiz).disabled, false, 'con 2');
  restar(raiz).click();
  igual(restar(raiz).disabled, true, 'de vuelta a 1');
  escribir(raiz, 'cantidad', '0,5');
  igual(restar(raiz).disabled, true, 'con 0,5');
  sumar(raiz).click();
  igual(control(raiz, 'cantidad').value, '1,5', 'suma conservando la coma');
  igual(restar(raiz).disabled, false, 'con 1,5');
});

prueba('Máximo', async () => {
  const raiz = await montar();
  escribir(raiz, 'cantidad', '9999');
  igual(sumar(raiz).disabled, true, 'con 9999');
  restar(raiz).click();
  igual(control(raiz, 'cantidad').value, '9998');
  igual(sumar(raiz).disabled, false, 'con 9998');
  escribir(raiz, 'cantidad', '9998,5');
  igual(sumar(raiz).disabled, true, 'con 9998,5');
  restar(raiz).click();
  igual(sumar(raiz).disabled, false, 'con 9997,5');
  escribir(raiz, 'cantidad', 'abc');
  igual(sumar(raiz).disabled, false, 'con un texto no válido');
});

prueba('botones de cantidad accesibles', async () => {
  const raiz = await montar();
  igual(restar(raiz).getAttribute('aria-label'), 'Restar uno');
  igual(sumar(raiz).getAttribute('aria-label'), 'Sumar uno');
  igual(restar(raiz).type, 'button');
  igual(sumar(raiz).type, 'button');
});

// ---------- Guardar y validación ----------

const guardar = (raiz) => boton(raiz, 'Guardar') ?? raiz.querySelector('button[type="submit"]');
const errorDe = (raiz, campo) => raiz.querySelector(`#error-${campo}`);
const visible = (nodo) => nodo && !nodo.hidden;

prueba('Alta correcta', async () => {
  const raiz = await montar();
  escribir(raiz, 'nombre', 'Yogur');
  escribir(raiz, 'fechaCaducidad', dentroDe(5));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  igualProfundo(navegaciones, [['volver']]);
  igual(enviosSinInterceptar, 0, 'el formulario no recarga la página');
  const lista = await storage.listarProductos();
  igualProfundo(lista.map((p) => [p.nombre, p.fechaCaducidad, p.cantidad, p.unidad, p.categoria]), [['Yogur', dentroDe(5), 1, 'ud', 'Nevera']]);
  igual(lista[0].fechaCompra, '2026-11-25', 'con la fecha de compra de hoy');
});

prueba('Edición correcta', async () => {
  const p = await storage.crearProducto({ ...COMPLETO });
  const raiz = await montar({ id: p.id });
  escribir(raiz, 'cantidad', '3');
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  igualProfundo(navegaciones, [['reemplazar', '/listado']]);
  const guardado = await storage.obtenerProducto(p.id);
  igual(guardado.cantidad, 3);
  igual(guardado.id, p.id);
  igualProfundo(guardado.foto, { tipo: 'predeterminada', valor: 'salmon' }, 'la foto no cambia');
  igual((await storage.listarProductos()).length, 1);
});

prueba('Cantidad decimal escrita', async () => {
  const raiz = await montar();
  escribir(raiz, 'nombre', 'Harina');
  escribir(raiz, 'fechaCaducidad', dentroDe(60));
  escribir(raiz, 'cantidad', '0,5');
  escribir(raiz, 'unidad', 'kg');
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  const [p] = await storage.listarProductos();
  igual(p.cantidad, 0.5);
  igual(p.unidad, 'kg');
});

prueba('Unidad fuera de la lista: se conserva al guardar', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, unidad: 'bote' });
  const raiz = await montar({ id: p.id });
  escribir(raiz, 'notas', 'abierto');
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  igual((await storage.obtenerProducto(p.id)).unidad, 'bote');
});

prueba('Doble pulsación', async () => {
  const raiz = await montar();
  escribir(raiz, 'nombre', 'Pan');
  escribir(raiz, 'fechaCaducidad', dentroDe(2));
  guardar(raiz).click();
  igual(guardar(raiz).disabled, true, 'desactivado mientras guarda');
  igual(guardar(raiz).textContent.trim(), 'Guardando…');
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  await new Promise((r) => setTimeout(r, 100));
  igual((await storage.listarProductos()).length, 1);
  igual(navegaciones.length, 1);
});

prueba('Guardar sin obligatorios', async () => {
  const raiz = await montar();
  guardar(raiz).click();
  await esperarA(() => visible(errorDe(raiz, 'nombre')));
  igual(errorDe(raiz, 'nombre').textContent, 'El nombre es obligatorio');
  igual(errorDe(raiz, 'fechaCaducidad').textContent, 'La fecha de caducidad es obligatoria');
  for (const campo of ['nombre', 'fechaCaducidad']) {
    igual(control(raiz, campo).getAttribute('aria-invalid'), 'true', campo);
    verdadero((control(raiz, campo).getAttribute('aria-describedby') ?? '').split(' ').includes(`error-${campo}`), campo);
  }
  const enfocado = document.activeElement;
  igual(`${enfocado?.tagName}[${enfocado?.name ?? enfocado?.className}]`, 'INPUT[nombre]', 'el foco va a Nombre');
  igual(visible(errorDe(raiz, 'fechaCompra')), false);
  igual((await storage.listarProductos()).length, 0, 'no se guarda nada');
  igual(navegaciones.length, 0, 'no se navega');
  igual(guardar(raiz).disabled, false);
});

prueba('Cantidad escrita por encima del máximo', async () => {
  const raiz = await montar();
  escribir(raiz, 'nombre', 'Leche');
  escribir(raiz, 'fechaCaducidad', '2026-12-01');
  escribir(raiz, 'cantidad', '10000');
  guardar(raiz).click();
  await esperarA(() => visible(errorDe(raiz, 'cantidad')));
  igual(errorDe(raiz, 'cantidad').textContent, 'La cantidad no puede ser mayor que 9999');
  igual(control(raiz, 'cantidad').getAttribute('aria-invalid'), 'true');
  const enfocado = document.activeElement;
  igual(`${enfocado?.tagName}[${enfocado?.name ?? enfocado?.className}]`, 'INPUT[cantidad]', 'el foco va a la cantidad');
  igual((await storage.listarProductos()).length, 0, 'no se guarda nada');
  igual(navegaciones.length, 0, 'no se navega');
});

prueba('Corregir un campo', async () => {
  const raiz = await montar();
  guardar(raiz).click();
  await esperarA(() => visible(errorDe(raiz, 'nombre')));
  escribir(raiz, 'nombre', 'Kiwi');
  igual(visible(errorDe(raiz, 'nombre')), false, 'desaparece el del nombre');
  igual(control(raiz, 'nombre').hasAttribute('aria-invalid'), false);
  igual(visible(errorDe(raiz, 'fechaCaducidad')), true, 'sigue el de la fecha');
});

prueba('Fallo al guardar', async () => {
  const fallo = async () => { throw new storage.ErrorAlmacenamiento('sin espacio'); };
  const raiz = await montar({ almacen: { crearProducto: fallo } });
  escribir(raiz, 'nombre', 'Queso');
  escribir(raiz, 'fechaCaducidad', dentroDe(9));
  guardar(raiz).click();
  const aviso = () => raiz.querySelector('.formulario__aviso');
  await esperarA(() => visible(aviso()));
  igual(aviso().textContent, 'No se pudo guardar el producto. Inténtalo de nuevo.');
  igual(control(raiz, 'nombre').value, 'Queso', 'lo escrito sigue');
  igual(guardar(raiz).disabled, false);
  igual(guardar(raiz).textContent.trim(), 'Guardar');
  igual(navegaciones.length, 0);
});

// ---------- Cancelar y eliminar ----------

const esperarUnPoco = () => new Promise((r) => setTimeout(r, 50));

prueba('Volver sin cambios', async () => {
  const raiz = await montar();
  igual(await volverConFlecha(), true, 'deja volver');
  igual(confirmaciones.length, 0, 'no pregunta');
  igual(navegaciones.length, 0, 'quien vuelve es la flecha, no el formulario');
  igual(boton(raiz, 'Cancelar'), null, 'sin botón Cancelar');
});

prueba('Volver sin cambios en la edición', async () => {
  const p = await storage.crearProducto({ ...COMPLETO });
  await montar({ id: p.id });
  igual(await volverConFlecha(), true);
  igual(confirmaciones.length, 0, 'abrir y salir no cuenta como cambio');
});

prueba('Volver con cambios y seguir editando', async () => {
  const raiz = await montar();
  escribir(raiz, 'nombre', 'Huevos');
  respuestaConfirmar = false;
  igual(await volverConFlecha(), false, 'no deja volver');
  igual(confirmaciones[0]?.titulo, '¿Descartar los cambios?');
  igual(confirmaciones[0].aceptar, 'Descartar');
  igual(confirmaciones[0].cancelar, 'Seguir editando');
  igual(navegaciones.length, 0, 'sigue en el formulario');
  igual(control(raiz, 'nombre').value, 'Huevos');
});

prueba('Volver con cambios y descartar', async () => {
  const raiz = await montar();
  escribir(raiz, 'nombre', 'Huevos');
  respuestaConfirmar = true;
  borradores.guardarBorrador('nuevo', { valores: { nombre: 'Huevos' } });
  igual(await volverConFlecha(), true, 'deja volver');
  igual(confirmaciones.length, 1);
  igual(borradores.leerBorrador('nuevo'), null, 'se descarta el borrador');
  igual((await storage.listarProductos()).length, 0, 'no se guarda nada');
  verdadero(raiz.querySelector('form'), 'pantalla montada');
});

prueba('Eliminar confirmado', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, nombre: 'Leche' });
  const raiz = await montar({ id: p.id });
  respuestaConfirmar = true;
  verdadero(raiz, 'pantalla montada');
  papelera().click();
  await esperarA(() => navegaciones.length > 0);
  igualProfundo(navegaciones, [['reemplazar', '/listado']]);
  igual(await storage.obtenerProducto(p.id), null, 'eliminado del almacenamiento');
  igual(confirmaciones[0].titulo, '¿Eliminar «Leche»?', 'la confirmación nombra el producto');
  igual(confirmaciones[0].aceptar, 'Eliminar');
  igual(confirmaciones[0].peligro, true);
});

prueba('Eliminar cancelado', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, nombre: 'Leche' });
  // Con el diálogo real, para comprobar que el foco vuelve a la papelera.
  const raiz = await montar({ id: p.id, confirmar: dialogo.confirmar });
  try {
    papelera().focus();
    papelera().click();
    await esperarA(() => document.querySelector('dialog[open]'));
    const dialogoAbierto = document.querySelector('dialog[open]');
    [...dialogoAbierto.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Cancelar').click();
    await esperarA(() => !document.querySelector('dialog[open]'));
    await esperarUnPoco();
    igual(navegaciones.length, 0);
    verdadero(raiz.querySelector('form'), 'sigue en el formulario');
    igualProfundo(await storage.obtenerProducto(p.id), p, 'el producto no cambia');
    igual(document.activeElement, papelera(), 'el foco vuelve a la papelera');
  } finally {
    document.querySelectorAll('dialog[open]').forEach((d) => d.close());
  }
});

// ---------- Producto inexistente y borrador ----------

const textoPantalla = (raiz) => raiz.textContent.replace(/\s+/g, ' ').trim();

prueba('Editar un id desconocido', async () => {
  const raiz = await montar({ id: 'no-existe' });
  verdadero(textoPantalla(raiz).includes('Este producto no existe o se ha eliminado'), 'falta el aviso');
  const enlace = raiz.querySelector('a[href="#/listado"]');
  igual(enlace?.textContent.trim(), 'Volver al listado');
  igual(raiz.querySelector('form'), null, 'sin formulario');
});

prueba('Editar un producto eliminado', async () => {
  const p = await storage.crearProducto({ ...COMPLETO });
  await storage.eliminarProducto(p.id);
  const raiz = await montar({ id: p.id });
  verdadero(textoPantalla(raiz).includes('Este producto no existe o se ha eliminado'));
  igual(raiz.querySelector('form'), null);
});

prueba('error al cargar el producto con Reintentar', async () => {
  const p = await storage.crearProducto({ ...COMPLETO });
  let intentos = 0;
  const obtenerProducto = async (id) => {
    intentos += 1;
    if (intentos === 1) throw new storage.ErrorAlmacenamiento('fallo temporal');
    return storage.obtenerProducto(id);
  };
  const raiz = await montar({ id: p.id, almacen: { obtenerProducto } });
  verdadero(textoPantalla(raiz).includes('No se pudo cargar el producto'), 'falta el error');
  boton(raiz, 'Reintentar').click();
  await esperarA(() => raiz.querySelector('form'));
  igual(control(raiz, 'nombre').value, 'Salmón ahumado');
});

prueba('papelera tras Reintentar: una sola confirmación', async () => {
  const p = await storage.crearProducto({ ...COMPLETO });
  let intentos = 0;
  let eliminaciones = 0;
  const obtenerProducto = async (id) => {
    intentos += 1;
    if (intentos === 1) throw new storage.ErrorAlmacenamiento('fallo temporal');
    return storage.obtenerProducto(id);
  };
  const eliminarProducto = async (id) => { eliminaciones += 1; return storage.eliminarProducto(id); };
  const raiz = await montar({ id: p.id, almacen: { obtenerProducto, eliminarProducto } });
  igual(papelera().hidden, true, 'oculta mientras no hay producto');
  boton(raiz, 'Reintentar').click();
  await esperarA(() => raiz.querySelector('form'));
  igual(papelera().hidden, false);
  papelera().click();
  await esperarA(() => navegaciones.length > 0);
  igual(confirmaciones.length, 1, 'una sola confirmación');
  igual(eliminaciones, 1, 'se elimina una sola vez');
});

prueba('Ir a Elegir foto y volver', async () => {
  let raiz = await montar();
  escribir(raiz, 'nombre', 'Pollo');
  escribir(raiz, 'cantidad', '3');
  raiz.querySelector('a.miniatura-foto').click();
  raiz = await montar(); // volver al formulario
  igual(control(raiz, 'nombre').value, 'Pollo');
  igual(control(raiz, 'cantidad').value, '3');
  respuestaConfirmar = false;
  await volverConFlecha();
  igual(confirmaciones[0]?.titulo, '¿Descartar los cambios?', 'el borrador cuenta como cambios');
});

prueba('Ir a Elegir foto y volver en la edición', async () => {
  const p = await storage.crearProducto({ ...COMPLETO });
  let raiz = await montar({ id: p.id });
  escribir(raiz, 'notas', 'abierto el lunes');
  raiz.querySelector('a.miniatura-foto').click();
  raiz = await montar({ id: p.id });
  igual(control(raiz, 'notas').value, 'abierto el lunes');
  igual(control(raiz, 'nombre').value, 'Salmón ahumado');
});

prueba('Borrador descartado al guardar', async () => {
  let raiz = await montar();
  escribir(raiz, 'nombre', 'Pollo');
  raiz.querySelector('a.miniatura-foto').click();
  raiz = await montar();
  escribir(raiz, 'fechaCaducidad', dentroDe(3));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  raiz = await montar();
  igual(control(raiz, 'nombre').value, '', 'el alta vuelve a estar vacía');
});

prueba('un borrador del alta no aparece en la edición', async () => {
  const p = await storage.crearProducto({ ...COMPLETO });
  const alta = await montar();
  escribir(alta, 'nombre', 'Pollo');
  alta.querySelector('a.miniatura-foto').click();
  const raiz = await montar({ id: p.id });
  igual(control(raiz, 'nombre').value, 'Salmón ahumado');
});

// ---------- Foto ----------

const zonaFoto = (raiz) => raiz.querySelector('a.miniatura-foto');
const imagenDeZona = (raiz) => zonaFoto(raiz).querySelector('img');
const conFoto = (valor) => ({ tipo: 'predeterminada', valor });
const SIN_FOTO = Object.freeze({ tipo: 'ninguna', valor: null });

// Nombre accesible de la miniatura (va en su aria-label: el contenido es solo imagen).
const nombreDeZona = (raiz) => zonaFoto(raiz)?.getAttribute('aria-label') ?? '';
const fotoDeZona = (raiz) => imagenDeZona(raiz)?.getAttribute('src') ?? null;

prueba('Alta sin foto', async () => {
  const raiz = await montar();
  verdadero(zonaFoto(raiz), 'falta la miniatura');
  igual(imagenDeZona(raiz), null, 'sin imagen');
  verdadero(zonaFoto(raiz).querySelector('svg'), 'falta el icono de cámara');
  verdadero(nombreDeZona(raiz).startsWith('Elegir foto'), `nombre accesible: "${nombreDeZona(raiz)}"`);
  igual(zonaFoto(raiz).textContent.trim(), '', 'sin textos visibles en la miniatura');
  igual(zonaFoto(raiz).getAttribute('href'), '#/producto/nuevo/foto');
});

prueba('Edición con foto', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, foto: conFoto('yogur') });
  const raiz = await montar({ id: p.id });
  igual(fotoDeZona(raiz), fotos.urlFoto?.('yogur'));
  verdadero(nombreDeZona(raiz).startsWith('Cambiar foto'), `nombre accesible: "${nombreDeZona(raiz)}"`);
  verdadero(nombreDeZona(raiz).includes('Yogur'), 'falta el nombre de la foto');
  verdadero(zonaFoto(raiz).querySelector('.miniatura-foto__insignia svg'), 'falta la insignia de cámara');
  igual(zonaFoto(raiz).getAttribute('href'), `#/producto/${encodeURIComponent(p.id)}/editar/foto`);
});

// ---------- Foto sugerida por el nombre ----------

prueba('Sugerencia al escribir', async () => {
  const raiz = await montar();
  escribir(raiz, 'nombre', 'Pechuga de pollo');
  igual(fotoDeZona(raiz), fotos.urlFoto?.('pollo'), 'la miniatura muestra Pollo');
  verdadero(nombreDeZona(raiz).includes('Pollo'), `nombre accesible: "${nombreDeZona(raiz)}"`);
  escribir(raiz, 'fechaCaducidad', dentroDe(3));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  const [p] = await storage.listarProductos();
  igualProfundo(p.foto, conFoto('pollo'));
});

prueba('La sugerencia cambia con el nombre', async () => {
  const raiz = await montar();
  escribir(raiz, 'nombre', 'Pollo');
  igual(fotoDeZona(raiz), fotos.urlFoto?.('pollo'));
  escribir(raiz, 'nombre', 'Pan');
  igual(fotoDeZona(raiz), fotos.urlFoto?.('pan'), 'cambia a la nueva sugerencia');
  escribir(raiz, 'nombre', 'Kiwi');
  igual(imagenDeZona(raiz), null, 'sin foto');
  verdadero(zonaFoto(raiz).querySelector('svg'), 'vuelve la cámara');
  verdadero(nombreDeZona(raiz).startsWith('Elegir foto'));
});

prueba('Foto elegida a mano', async () => {
  borradores.guardarBorrador('nuevo', { foto: conFoto('queso'), fotoElegida: true });
  const raiz = await montar();
  escribir(raiz, 'nombre', 'Leche');
  igual(fotoDeZona(raiz), fotos.urlFoto?.('queso'));
});

prueba('Sin foto elegida a mano', async () => {
  borradores.guardarBorrador('nuevo', { foto: { ...SIN_FOTO }, fotoElegida: true });
  const raiz = await montar();
  escribir(raiz, 'nombre', 'Leche');
  igual(imagenDeZona(raiz), null, 'sigue sin foto');
});

prueba('una foto real nunca se sustituye por una sugerencia', async () => {
  borradores.guardarBorrador('nuevo', { foto: { tipo: 'real', valor: '3f2b8c1e-9a4d-4e6f-8b2a-1c5d7e9f0a3b.webp' } });
  const raiz = await montar();
  escribir(raiz, 'nombre', 'Leche');
  verdadero(nombreDeZona(raiz).includes('tu foto'), `nombre accesible: "${nombreDeZona(raiz)}"`);
});

prueba('Edición conserva su foto', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, foto: conFoto('yogur') });
  const raiz = await montar({ id: p.id });
  escribir(raiz, 'nombre', 'Leche');
  igual(fotoDeZona(raiz), fotos.urlFoto?.('yogur'));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  igualProfundo((await storage.obtenerProducto(p.id)).foto, conFoto('yogur'));
});

prueba('Edición sin foto', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, nombre: 'Producto', foto: { ...SIN_FOTO } });
  const raiz = await montar({ id: p.id });
  igual(imagenDeZona(raiz), null);
  escribir(raiz, 'nombre', 'Huevos');
  igual(fotoDeZona(raiz), fotos.urlFoto?.('huevos'));
});

prueba('la preferencia por la foto elegida sobrevive al borrador', async () => {
  borradores.guardarBorrador('nuevo', { foto: conFoto('queso'), fotoElegida: true });
  let raiz = await montar();
  zonaFoto(raiz).click();
  igual(borradores.leerBorrador('nuevo')?.fotoElegida, true, 'el borrador la guarda');
  raiz = await montar(); // vuelve con la flecha sin elegir nada
  escribir(raiz, 'nombre', 'Leche');
  igual(fotoDeZona(raiz), fotos.urlFoto?.('queso'));
});

prueba('una sugerencia sigue siéndolo tras ir a Elegir foto y volver sin elegir', async () => {
  let raiz = await montar();
  escribir(raiz, 'nombre', 'Pollo');
  zonaFoto(raiz).click();
  igual(borradores.leerBorrador('nuevo')?.fotoElegida, false, 'no la eligió el usuario');
  raiz = await montar();
  igual(fotoDeZona(raiz), fotos.urlFoto?.('pollo'), 'conserva la sugerencia');
  escribir(raiz, 'nombre', 'Pan');
  igual(fotoDeZona(raiz), fotos.urlFoto?.('pan'), 'y sigue cambiando con el nombre');
});

prueba('miniatura en la fila del nombre', async () => {
  try {
    const raiz = await montarEnMovil();
    const miniatura = raiz.querySelector('a.miniatura-foto').getBoundingClientRect();
    const campoNombre = raiz.querySelector('.campo[data-campo="nombre"]').getBoundingClientRect();
    verdadero(Math.abs(miniatura.top - campoNombre.top) <= 1, `mismo top (${Math.round(miniatura.top)} y ${Math.round(campoNombre.top)})`);
    verdadero(miniatura.right <= campoNombre.left, 'a la izquierda del nombre');
    igual(Math.round(miniatura.width), Math.round(miniatura.height), 'cuadrada');
    verdadero(miniatura.width >= 44 && miniatura.width <= 80, `mide ${Math.round(miniatura.width)} px`);
  } finally {
    zonaMovilFormulario.replaceChildren();
  }
});

prueba('Alta con foto', async () => {
  borradores.guardarBorrador('nuevo', { foto: conFoto('yogur') });
  const raiz = await montar();
  igual(imagenDeZona(raiz)?.getAttribute('src'), fotos.urlFoto?.('yogur'), 'muestra la foto elegida');
  escribir(raiz, 'nombre', 'Yogur griego');
  escribir(raiz, 'fechaCaducidad', dentroDe(5));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  const [p] = await storage.listarProductos();
  igualProfundo(p.foto, conFoto('yogur'));
});

prueba('Cambiar la foto en la edición', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, foto: conFoto('leche') });
  borradores.guardarBorrador(`editar:${p.id}`, { foto: { ...SIN_FOTO } });
  const raiz = await montar({ id: p.id });
  igual(imagenDeZona(raiz), null, 'la zona queda sin foto');
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  igualProfundo((await storage.obtenerProducto(p.id)).foto, SIN_FOTO);
});

prueba('Edición sin tocar la foto', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, foto: conFoto('leche') });
  const raiz = await montar({ id: p.id });
  escribir(raiz, 'nombre', 'Leche sin lactosa');
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  const guardado = await storage.obtenerProducto(p.id);
  igual(guardado.nombre, 'Leche sin lactosa');
  igualProfundo(guardado.foto, conFoto('leche'));
});

prueba('Cancelar tras cambiar la foto', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, foto: conFoto('leche') });
  borradores.guardarBorrador(`editar:${p.id}`, { foto: conFoto('queso') });
  await montar({ id: p.id });
  respuestaConfirmar = false;
  igual(await volverConFlecha(), false);
  igual(confirmaciones[0]?.titulo, '¿Descartar los cambios?');
});

prueba('Volver sin elegir conserva la foto', async () => {
  borradores.guardarBorrador('nuevo', { foto: conFoto('queso') });
  let raiz = await montar();
  zonaFoto(raiz).click();
  igualProfundo(borradores.leerBorrador('nuevo')?.foto, conFoto('queso'), 'el borrador guarda la foto');
  raiz = await montar(); // vuelve con la flecha sin elegir nada
  igual(imagenDeZona(raiz)?.getAttribute('src'), fotos.urlFoto?.('queso'));
});

prueba('Borrador descartado al guardar: también sin foto', async () => {
  borradores.guardarBorrador('nuevo', { foto: conFoto('pan') });
  let raiz = await montar();
  escribir(raiz, 'nombre', 'Pan');
  escribir(raiz, 'fechaCaducidad', dentroDe(2));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  raiz = await montar();
  igual(imagenDeZona(raiz), null, 'el alta vuelve sin foto');
});

// ---------- Fotos reales (fotos-reales) ----------

const FOTO_REAL = '3f2b8c1e-9a4d-4e6f-8b2a-1c5d7e9f0a3b.webp';
const fotoReal = () => ({ tipo: 'real', valor: FOTO_REAL });

// Una imagen WebP pequeña de verdad, para que el <img> la pueda cargar.
async function imagenReal() {
  const lienzo = document.createElement('canvas');
  lienzo.width = 8;
  lienzo.height = 8;
  lienzo.getContext('2d').fillRect(0, 0, 8, 8);
  return new Promise((resolver) => lienzo.toBlob(resolver, 'image/webp'));
}

const imagenBlob = (raiz) => {
  const img = imagenDeZona(raiz);
  return img?.getAttribute('src')?.startsWith('blob:') ? img : null;
};

// Almacén real con registro del orden de las llamadas de guardado.
function almacenEspia(cambios = {}) {
  const llamadas = [];
  const espiar = (nombre, fn) => async (...args) => { llamadas.push(nombre); return fn(...args); };
  return {
    llamadas,
    almacen: {
      obtenerProducto: storage.obtenerProducto,
      crearProducto: espiar('crearProducto', cambios.crearProducto ?? storage.crearProducto),
      actualizarProducto: espiar('actualizarProducto', cambios.actualizarProducto ?? storage.actualizarProducto),
      eliminarProducto: storage.eliminarProducto,
      guardarFoto: espiar('guardarFoto', cambios.guardarFoto ?? storage.guardarFoto),
      obtenerFoto: storage.obtenerFoto,
    },
  };
}

prueba('Edición con foto real', async () => {
  await storage.guardarFoto(FOTO_REAL, await imagenReal(), { subida: true });
  const p = await storage.crearProducto({ ...COMPLETO, foto: fotoReal() });
  const raiz = await montar({ id: p.id });
  await esperarA(() => imagenBlob(raiz));
  verdadero(nombreDeZona(raiz).includes('tu foto'), `nombre accesible: "${nombreDeZona(raiz)}"`);
  verdadero(nombreDeZona(raiz).startsWith('Cambiar foto'), 'indica la acción');
});

prueba('Edición con foto real que aún no está en el dispositivo', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, foto: fotoReal() });
  const raiz = await montar({ id: p.id });
  await esperarUnPoco();
  igual(imagenDeZona(raiz), null, 'sin imagen');
  verdadero(zonaFoto(raiz).querySelector('svg'), 'icono genérico');
  verdadero(nombreDeZona(raiz).includes('tu foto'), `nombre accesible: "${nombreDeZona(raiz)}"`);
});

prueba('Alta con foto real', async () => {
  const blob = await imagenReal();
  borradores.guardarBorrador('nuevo', { foto: fotoReal(), imagen: blob });
  const { almacen, llamadas } = almacenEspia();
  const raiz = await montar({ almacen });
  await esperarA(() => imagenBlob(raiz));
  verdadero(nombreDeZona(raiz).includes('tu foto'), `nombre accesible: "${nombreDeZona(raiz)}"`);
  escribir(raiz, 'nombre', 'Tarta de queso');
  escribir(raiz, 'fechaCaducidad', dentroDe(3));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  igualProfundo(llamadas, ['guardarFoto', 'crearProducto'], 'primero la foto y después el producto');
  const [p] = await storage.listarProductos();
  igualProfundo(p.foto, fotoReal());
  igual((await storage.obtenerFoto(FOTO_REAL))?.size, blob.size, 'la foto está en el dispositivo');
  const [registro] = await storage.listarFotos();
  igual(registro.subida, false, 'aún no está en Drive');
});

prueba('Cambiar a foto real en la edición', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, foto: conFoto('leche') });
  borradores.guardarBorrador(`editar:${p.id}`, { foto: fotoReal(), imagen: await imagenReal() });
  const { almacen, llamadas } = almacenEspia();
  const raiz = await montar({ id: p.id, almacen });
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  igualProfundo(llamadas, ['guardarFoto', 'actualizarProducto']);
  igualProfundo((await storage.obtenerProducto(p.id)).foto, fotoReal());
});

prueba('Edición sin tocar una foto real', async () => {
  await storage.guardarFoto(FOTO_REAL, await imagenReal(), { subida: true });
  const p = await storage.crearProducto({ ...COMPLETO, foto: fotoReal() });
  const { almacen, llamadas } = almacenEspia();
  const raiz = await montar({ id: p.id, almacen });
  escribir(raiz, 'nombre', 'Otra cosa');
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  igualProfundo(llamadas, ['actualizarProducto'], 'no vuelve a guardar la foto');
  igualProfundo((await storage.obtenerProducto(p.id)).foto, fotoReal());
});

prueba('Cancelar con foto real', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, foto: conFoto('leche') });
  borradores.guardarBorrador(`editar:${p.id}`, { foto: fotoReal(), imagen: await imagenReal() });
  const { almacen, llamadas } = almacenEspia();
  await montar({ id: p.id, almacen });
  respuestaConfirmar = true;
  igual(await volverConFlecha(), true);
  igual(confirmaciones[0]?.titulo, '¿Descartar los cambios?');
  igualProfundo(llamadas, [], 'no guarda nada');
  igualProfundo((await storage.obtenerProducto(p.id)).foto, conFoto('leche'));
  igual(await storage.obtenerFoto(FOTO_REAL), null);
  igual(borradores.leerBorrador(`editar:${p.id}`), null, 'se descarta el borrador');
});

prueba('Fallo al guardar la foto', async () => {
  borradores.guardarBorrador('nuevo', { foto: fotoReal(), imagen: await imagenReal() });
  const { almacen, llamadas } = almacenEspia({
    guardarFoto: async () => { throw new storage.ErrorAlmacenamiento('sin espacio'); },
  });
  const raiz = await montar({ almacen });
  escribir(raiz, 'nombre', 'Queso');
  escribir(raiz, 'fechaCaducidad', dentroDe(9));
  guardar(raiz).click();
  const aviso = () => raiz.querySelector('.formulario__aviso');
  await esperarA(() => visible(aviso()));
  igual(aviso().textContent, 'No se pudo guardar el producto. Inténtalo de nuevo.');
  igualProfundo(llamadas, ['guardarFoto'], 'no se guarda el producto');
  igualProfundo(await storage.listarProductos(), []);
  igual(control(raiz, 'nombre').value, 'Queso', 'lo escrito sigue');
  verdadero(imagenBlob(raiz), 'la foto sigue');
  igual(guardar(raiz).disabled, false);
  igual(navegaciones.length, 0);
});

prueba('Ir a Elegir foto con una foto real conserva la imagen', async () => {
  const blob = await imagenReal();
  borradores.guardarBorrador('nuevo', { valores: { nombre: 'Pizza' }, foto: fotoReal(), imagen: blob });
  let raiz = await montar();
  zonaFoto(raiz).click();
  const borrador = borradores.leerBorrador('nuevo');
  igualProfundo(borrador?.foto, fotoReal());
  igual(borrador?.imagen, blob, 'el borrador guarda la imagen');
  raiz = await montar(); // vuelve con la flecha sin elegir nada
  await esperarA(() => imagenBlob(raiz));
  igual(control(raiz, 'nombre').value, 'Pizza');
});

prueba('Cancelar tras cambiar a una foto real', async () => {
  const p = await storage.crearProducto({ ...COMPLETO, foto: conFoto('leche') });
  borradores.guardarBorrador(`editar:${p.id}`, { foto: fotoReal(), imagen: await imagenReal() });
  await montar({ id: p.id });
  respuestaConfirmar = false;
  igual(await volverConFlecha(), false);
  igual(confirmaciones[0]?.titulo, '¿Descartar los cambios?');
});

// ---------- Alta en una sola pantalla y avisos (pulido-final) ----------

// Hoja de estilos de la app, para medir (se carga una sola vez).
async function cargarEstilosFormulario() {
  if (document.querySelector('link[data-estilos-app]')) return;
  const enlace = document.createElement('link');
  enlace.rel = 'stylesheet';
  enlace.href = '../../src/css/styles.css';
  enlace.dataset.estilosApp = '';
  const cargado = new Promise((resolver, rechazar) => { enlace.onload = resolver; enlace.onerror = rechazar; });
  document.head.append(enlace);
  await cargado;
}

// Zona con el ancho útil del móvil: 390 px menos el margen lateral de la app (16 px).
const zonaMovilFormulario = document.createElement('div');
zonaMovilFormulario.style.cssText = 'position:absolute; left:-10000px; top:0; width:390px; padding:0 16px; box-sizing:border-box;';
document.body.append(zonaMovilFormulario);
zonaMovilFormulario.addEventListener('submit', (evento) => evento.preventDefault());
zonaMovilFormulario.addEventListener('click', (evento) => {
  if (evento.target.closest('a')) evento.preventDefault();
});

// Alto disponible para el formulario en una pantalla de 390×740 (un móvil con las barras
// del sistema y del navegador): pantalla menos la cabecera (56 px) y el margen superior del
// contenido (16 px). En el formulario no hay margen inferior: la fila de botones fija ya
// cierra la pantalla. Cubre también el iPhone instalado de 390×844 (691 px útiles).
const ALTO_DISPONIBLE = 740 - 56 - 16;

async function montarEnMovil(opciones = {}) {
  await cargarEstilosFormulario();
  const pantalla = formulario.crearPantallaFormulario({
    ultimaTienda,
    navegacion: { volver: () => navegaciones.push(['volver']), reemplazar: (path) => navegaciones.push(['reemplazar', path]) },
    confirmar: async (datos) => { confirmaciones.push(datos); return respuestaConfirmar; },
    ...opciones,
  });
  zonaMovilFormulario.replaceChildren(pantalla.elemento);
  await pantalla.cargado;
  return pantalla.elemento;
}

prueba('Alta sin scroll', async () => {
  try {
    const raiz = await montarEnMovil();
    const form = raiz.querySelector('form');
    const alto = form.getBoundingClientRect().height;
    verdadero(alto <= ALTO_DISPONIBLE, `el formulario mide ${Math.round(alto)} px y caben ${ALTO_DISPONIBLE}`);
    // Todo lo que debe verse está dentro de esa altura: miniatura, plazos, "Añadir notas" y "Guardar".
    const arriba = form.getBoundingClientRect().top;
    for (const [nombre, nodo] of [
      ['la miniatura', raiz.querySelector('a.miniatura-foto')],
      ['los plazos', raiz.querySelector('.plazos')],
      ['"Añadir notas"', botonNotas(raiz)],
      ['"Guardar"', guardar(raiz)],
    ]) {
      verdadero(nodo && !nodo.hidden, `falta ${nombre}`);
      const abajo = nodo.getBoundingClientRect().bottom - arriba;
      verdadero(abajo <= ALTO_DISPONIBLE, `${nombre} acaba en ${Math.round(abajo)} px`);
    }
    igual(control(raiz, 'notas').getAttribute('rows'), '2');
  } finally {
    zonaMovilFormulario.replaceChildren();
  }
});

prueba('Edición sin scroll', async () => {
  const p = await storage.crearProducto({
    ...COMPLETO,
    notas: 'Para el viernes, abrir el sábado por la mañana y guardar el resto en la nevera',
  });
  try {
    const raiz = await montarEnMovil({ id: p.id });
    const alto = raiz.querySelector('form').getBoundingClientRect().height;
    verdadero(alto <= ALTO_DISPONIBLE, `el formulario mide ${Math.round(alto)} px y caben ${ALTO_DISPONIBLE}`);
    igual(campoNotas(raiz).hidden, false, 'las notas, desplegadas');
    verdadero(raiz.querySelector('a.miniatura-foto img'), 'con su foto predeterminada');
    for (const c of raiz.querySelectorAll('button, input:not([type="radio"]), select, textarea, a.miniatura-foto')) {
      if (c.hidden || c.closest('[hidden]')) continue;
      const caja = c.getBoundingClientRect();
      verdadero(caja.height >= 44, `${c.name || c.getAttribute('aria-label') || c.textContent.trim()} mide ${Math.round(caja.height)} px`);
    }
  } finally {
    zonaMovilFormulario.replaceChildren();
  }
});

prueba('Sin alto añadido', async () => {
  try {
    const raiz = await montarEnMovil();
    const caja = (n) => raiz.querySelector(`.campo[data-campo="${n}"]`).getBoundingClientRect();
    // Fecha de caducidad lleva además los plazos: la fila de la compra no es más alta, y
    // los dos campos de fecha miden lo mismo.
    verdadero(caja('fechaCompra').height <= caja('fechaCaducidad').height, 'no más alta que Fecha de caducidad');
    igual(Math.round(control(raiz, 'fechaCompra').getBoundingClientRect().height),
      Math.round(control(raiz, 'fechaCaducidad').getBoundingClientRect().height), 'el mismo alto de campo');
  } finally {
    zonaMovilFormulario.replaceChildren();
  }
});

prueba('Botones en una fila', async () => {
  try {
    const raiz = await montarEnMovil();
    igual(boton(raiz, 'Cancelar'), null, 'sin "Cancelar"');
    const acciones = raiz.querySelector('.formulario__acciones');
    const botones = [...acciones.querySelectorAll('button')].map((b) => b.textContent.trim());
    igualProfundo(botones, ['Guardar'], 'la fila fija solo tiene "Guardar"');
    const cajaGuardar = boton(raiz, 'Guardar').getBoundingClientRect();
    const cajaForm = raiz.querySelector('form').getBoundingClientRect();
    verdadero(cajaGuardar.width >= cajaForm.width - 1, `"Guardar" a todo el ancho (${Math.round(cajaGuardar.width)} de ${Math.round(cajaForm.width)} px)`);
    verdadero(cajaGuardar.height >= 44, 'tamaño táctil mínimo');
    igual(boton(raiz, 'Guardar').type, 'submit', 'Intro en un campo sigue guardando');
  } finally {
    zonaMovilFormulario.replaceChildren();
  }
});

prueba('antesDeVolver en el alta y en la edición', async () => {
  await montar();
  igual(typeof pantallaActual.antesDeVolver, 'function', 'en el alta');
  const p = await storage.crearProducto({ ...COMPLETO });
  await montar({ id: p.id });
  igual(typeof pantallaActual.antesDeVolver, 'function', 'en la edición');
});

prueba('Eliminar al final de la edición', async () => {
  const p = await storage.crearProducto({ ...COMPLETO });
  const raiz = await montar({ id: p.id });
  // Después de Notas solo queda la fila fija de Cancelar y Guardar.
  const despues = [...raiz.querySelectorAll('button')]
    .filter((b) => control(raiz, 'notas').compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    .filter((b) => !b.closest('.formulario__acciones'));
  igualProfundo(despues.map((b) => b.textContent.trim()), [], 'ningún botón después de Notas');
  igual(boton(raiz, 'Eliminar'), null, 'Eliminar está en la cabecera');
  verdadero(papelera(), 'la papelera existe');
});

prueba('la miniatura compacta con foto predeterminada', async () => {
  borradores.guardarBorrador('nuevo', { foto: conFoto('yogur') });
  try {
    const raiz = await montarEnMovil();
    const zonaFotoMovil = raiz.querySelector('a.miniatura-foto');
    verdadero(zonaFotoMovil.getBoundingClientRect().height <= 96, 'compacta también con foto');
    verdadero(nombreDeZona(raiz).includes('Yogur'), 'con el nombre');
  } finally {
    zonaMovilFormulario.replaceChildren();
  }
});

prueba('Guardar un producto', async () => {
  const avisos = [];
  const raiz = await montar({ avisar: (texto) => avisos.push(texto) });
  escribir(raiz, 'nombre', 'Yogur');
  escribir(raiz, 'fechaCaducidad', dentroDe(5));
  guardar(raiz).click();
  await esperarA(() => navegaciones.length > 0);
  igualProfundo(avisos, ['Producto guardado']);
});

prueba('Error al guardar', async () => {
  const avisos = [];
  const fallo = async () => { throw new storage.ErrorAlmacenamiento('sin espacio'); };
  const raiz = await montar({ almacen: { crearProducto: fallo }, avisar: (texto) => avisos.push(texto) });
  escribir(raiz, 'nombre', 'Queso');
  escribir(raiz, 'fechaCaducidad', dentroDe(9));
  guardar(raiz).click();
  await esperarA(() => visible(raiz.querySelector('.formulario__aviso')));
  igualProfundo(avisos, [], 'no se avisa de guardado');
});

prueba('Producto eliminado desde la edición', async () => {
  const avisos = [];
  const p = await storage.crearProducto({ ...COMPLETO });
  await montar({ id: p.id, avisar: (texto) => avisos.push(texto) });
  respuestaConfirmar = true;
  papelera().click();
  await esperarA(() => navegaciones.length > 0);
  igualProfundo(avisos, ['Producto eliminado']);
});

prueba('Lectura lenta en Editar', async () => {
  let terminar;
  const pendiente = new Promise((r) => { terminar = r; });
  zona.replaceChildren();
  const pantalla = formulario.crearPantallaFormulario({
    id: 'lento',
    almacen: { obtenerProducto: () => pendiente },
    retrasoCarga: 10,
  });
  zona.append(pantalla.elemento);
  await new Promise((r) => setTimeout(r, 40));
  verdadero(pantalla.elemento.textContent.includes('Cargando…'), 'falta "Cargando…"');
  terminar(null);
  await pantalla.cargado;
  verdadero(!pantalla.elemento.textContent.includes('Cargando…'), 'se quita al terminar');
  verdadero(pantalla.elemento.textContent.includes('Este producto no existe'), 'pinta el resultado');
});

// ---------- Límites (endurecimiento-seguridad) ----------

prueba('Mensaje en el formulario', async () => {
  const lleno = async () => { throw new storage.ErrorLimiteProductos(); };
  const raiz = await montar({ almacen: { crearProducto: lleno } });
  escribir(raiz, 'nombre', 'Queso');
  escribir(raiz, 'fechaCaducidad', dentroDe(9));
  guardar(raiz).click();
  const aviso = () => raiz.querySelector('.formulario__aviso');
  await esperarA(() => visible(aviso()));
  igual(aviso().textContent, 'Has llegado al máximo de 2000 productos. Elimina alguno para añadir más.');
  igual(control(raiz, 'nombre').value, 'Queso', 'lo escrito se conserva');
  igual(navegaciones.length, 0, 'no se navega');
  igual(guardar(raiz).disabled, false);
});

prueba('las notas tienen un máximo de 1000 caracteres', async () => {
  const raiz = await montar();
  igual(control(raiz, 'notas').getAttribute('maxlength'), '1000');
});
