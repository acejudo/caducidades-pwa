// Pruebas de la pantalla Leer ticket (src/js/leer-tique.js) con un cliente de Claude falso,
// una compresión falsa y el almacenamiento real de pruebas. Spec: receipt-import (y
// learned-shelf-life, "Aprender del ticket").
import { prueba, antesDeCada, igual, igualProfundo, verdadero } from './runner.js';

const storage = await import('../../src/js/storage.js').catch(() => ({}));
const { crearPantallaTique } = await import('../../src/js/leer-tique.js').catch(() => ({}));
const { ErrorClaude } = await import('../../src/js/claude.js').catch(() => ({}));

const BD_PRUEBAS = 'caducidades-pruebas';
const HOY = new Date(2026, 11, 4, 12);
const zona = document.createElement('div');
zona.style.cssText = 'position:absolute; left:-10000px; top:0; width:360px;';
document.body.append(zona);
zona.addEventListener('submit', (e) => e.preventDefault());
zona.addEventListener('click', (e) => { if (e.target.closest('a')) e.preventDefault(); });

const linea = (nombre, cambios = {}) => ({ nombre, cantidad: 1, unidad: 'ud', esAlimento: true, sitio: 'Nevera', dias: 7, ...cambios });
const TIQUE = Object.freeze({
  esTique: true,
  tienda: 'MERCADONA',
  fechaCompra: '2026-12-03',
  lineas: [
    linea('Yogur de limón'),
    linea('Hummus', { dias: 5 }),
    linea('Bolsa de plástico', { esAlimento: false, sitio: null, dias: null }),
    linea('Pechuga de pollo asada', { cantidad: 3, dias: 4 }),
  ],
});

let clave;
let peticiones;
let responder;
let compresiones;
let navegaciones;
let avisos;
let confirmaciones;
let respuestaConfirmar;
let pantalla;

antesDeCada(async () => {
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  zona.replaceChildren();
  storage.usarBaseDeDatos(BD_PRUEBAS);
  await new Promise((resolver, rechazar) => {
    const p = indexedDB.deleteDatabase(BD_PRUEBAS);
    p.onsuccess = () => resolver();
    p.onerror = () => rechazar(p.error);
  });
  clave = 'sk-ant-falsa';
  peticiones = [];
  responder = async () => structuredClone(TIQUE);
  compresiones = [];
  navegaciones = [];
  avisos = [];
  confirmaciones = [];
  respuestaConfirmar = true;
});

async function montar(opciones = {}) {
  pantalla = crearPantallaTique({
    clave: { leer: () => clave },
    cliente: { pedirJson: (datos) => { peticiones.push(datos); return responder(datos); } },
    comprimir: async (archivo, op) => { compresiones.push(op); return { blob: new Blob(['jpg'], { type: 'image/jpeg' }), ancho: 2000, alto: 1500 }; },
    navegacion: { reemplazar: (p) => navegaciones.push(p) },
    confirmar: async (d) => { confirmaciones.push(d); return respuestaConfirmar; },
    avisar: (t) => avisos.push(t),
    hoy: () => HOY,
    ...opciones,
  });
  zona.replaceChildren(pantalla.elemento);
  await pantalla.cargado;
  return pantalla.elemento;
}

const texto = (n) => n.textContent.replace(/\s+/g, ' ').trim();
const boton = (raiz, t) => [...raiz.querySelectorAll('button')].find((b) => b.textContent.trim() === t) ?? null;
const filas = (raiz) => [...raiz.querySelectorAll('.fila-tique')];
const de = (fila, nombre) => fila.querySelector(`[name="${nombre}"]`);
const anadir = (raiz) => raiz.querySelector('.tique__anadir');
async function esperarA(condicion, ms = 2000) {
  const limite = Date.now() + ms;
  while (!condicion()) {
    if (Date.now() > limite) throw new Error('la condición no se cumplió a tiempo');
    await new Promise((r) => setTimeout(r, 10));
  }
}
function elegirFoto(raiz, origen = 'galeria') {
  const input = raiz.querySelector(`input[type="file"][data-origen="${origen}"]`);
  const datos = new DataTransfer();
  datos.items.add(new File(['x'], 'ticket.jpg', { type: 'image/jpeg' }));
  input.files = datos.files;
  input.dispatchEvent(new Event('change', { bubbles: true }));
}
async function revision() {
  const raiz = await montar();
  elegirFoto(raiz);
  await esperarA(() => filas(raiz).length > 0);
  return raiz;
}
function cambiar(control, valor) {
  control.value = valor;
  control.dispatchEvent(new Event('input', { bubbles: true }));
  control.dispatchEvent(new Event('change', { bubbles: true }));
}
const guardados = async () => (await storage.listarProductos()).map((p) => `${p.nombre}|${p.cantidad}|${p.categoria}|${p.fechaCaducidad}|${p.fechaCompra}|${p.tienda}`).sort();
const plazos = async () => (await storage.listarPlazos()).map((p) => `${p.nombre}|${p.sitio}|${p.dias}|${p.origen}`).sort();

prueba('Sin clave', async () => {
  clave = null;
  const raiz = await montar();
  verdadero(texto(raiz).includes('Para leer tickets hace falta la clave de Claude'));
  igual(raiz.querySelector('a[href="#/ajustes/clave"]')?.textContent.trim(), 'Clave de Claude');
  igual(boton(raiz, 'Hacer foto'), null);
  igual(boton(raiz, 'Galería'), null);
});

prueba('inicio con clave', async () => {
  const raiz = await montar();
  verdadero(boton(raiz, 'Hacer foto') && boton(raiz, 'Galería'));
  igual(raiz.querySelector('input[data-origen="camara"]').getAttribute('capture'), 'environment');
  igual(raiz.querySelector('input[data-origen="galeria"]').hasAttribute('capture'), false);
  verdadero(!/\b(false|null|undefined)\b/.test(texto(raiz)));
});

prueba('Abrir y volver del ticket', async () => {
  await montar();
  igual(await pantalla.antesDeVolver(), true);
  igual(confirmaciones.length, 0);
});

prueba('Elegir la foto', async () => {
  const raiz = await montar();
  elegirFoto(raiz, 'camara');
  await esperarA(() => peticiones.length === 1);
  igualProfundo(compresiones, [{ ladoMaximo: 2000 }]);
  const [{ contenido, esquema, maxTokens, sistema }] = peticiones;
  igual(contenido[0].tipo, 'imagen');
  igual(contenido[0].mediaType, 'image/jpeg');
  igual(contenido[0].datos, btoa('jpg'));
  verdadero(esquema && maxTokens === 4000 && sistema.length > 100);
  await esperarA(() => filas(raiz).length > 0);
  igual((await storage.listarFotos()).length, 0, 'no se guarda ninguna foto');
});

prueba('Lectura correcta', async () => {
  let soltar;
  responder = () => new Promise((r) => { soltar = () => r(structuredClone(TIQUE)); });
  const raiz = await montar();
  elegirFoto(raiz);
  await esperarA(() => peticiones.length === 1);
  verdadero(texto(raiz).includes('Leyendo el ticket…'));
  soltar();
  await esperarA(() => filas(raiz).length === 3);
  igualProfundo(filas(raiz).map((f) => de(f, 'nombre').value), ['Yogur de limón', 'Hummus', 'Pechuga de pollo asada']);
  verdadero(texto(raiz).includes('1 línea omitida'));
  igual(raiz.querySelector('[name="tienda"]').value, 'Mercadona');
  igual(raiz.querySelector('[name="fechaCompra"]').value, '2026-12-03');
});

prueba('Salir mientras lee', async () => {
  let soltar;
  responder = () => new Promise((r) => { soltar = () => r(structuredClone(TIQUE)); });
  const raiz = await montar();
  elegirFoto(raiz);
  await esperarA(() => peticiones.length === 1);
  igual(await pantalla.antesDeVolver(), true);
  soltar();
  await new Promise((r) => setTimeout(r, 30));
  igual(filas(raiz).length, 0);
});

prueba('No es un ticket', async () => {
  responder = async () => ({ ...structuredClone(TIQUE), esTique: false });
  const raiz = await montar();
  elegirFoto(raiz);
  await esperarA(() => texto(raiz).includes('No se ha podido leer ningún alimento. Prueba con otra foto más nítida.'));
  verdadero(boton(raiz, 'Hacer foto') && boton(raiz, 'Galería'));
});

prueba('Demasiadas líneas o forma no válida', async () => {
  responder = async () => ({ lineas: 'no' });
  const raiz = await montar();
  elegirFoto(raiz);
  await esperarA(() => texto(raiz).includes('Claude no ha dado una respuesta válida. Inténtalo de nuevo.'));
});

prueba('Reintentar', async () => {
  let primera = true;
  responder = async () => {
    if (primera) { primera = false; throw new ErrorClaude('tiempo'); }
    return structuredClone(TIQUE);
  };
  const raiz = await montar();
  elegirFoto(raiz);
  await esperarA(() => texto(raiz).includes('Claude ha tardado demasiado. Inténtalo de nuevo.'));
  verdadero(boton(raiz, 'Hacer foto') && boton(raiz, 'Galería'));
  boton(raiz, 'Reintentar').click();
  await esperarA(() => filas(raiz).length === 3);
  igual(compresiones.length, 1, 'la misma foto, sin volver a prepararla');
  igual(peticiones[1].contenido[0].datos, peticiones[0].contenido[0].datos);
});

prueba('un error inesperado se muestra con un mensaje general', async () => {
  responder = async () => { throw new Error('raro'); };
  const raiz = await montar();
  elegirFoto(raiz);
  await esperarA(() => texto(raiz).includes('Claude no pudo atender la petición.'));
});

prueba('Revisión inicial', async () => {
  const raiz = await revision();
  verdadero(filas(raiz).every((f) => de(f, 'marcado').checked));
  igual(anadir(raiz).textContent.trim(), 'Añadir 3 productos');
  const [yogur, hummus, pollo] = filas(raiz);
  igual(de(yogur, 'sitio').value, 'Nevera');
  igual(de(yogur, 'fechaCaducidad').value, '2026-12-24', 'la tabla antes que Claude');
  igual(de(hummus, 'fechaCaducidad').value, '2026-12-08', 'lo de Claude');
  igual(de(pollo, 'cantidad').value, '3');
  igual(de(pollo, 'fechaCaducidad').value, '2026-12-07', 'asado: lo de Claude');
});

prueba('Desmarcar', async () => {
  const raiz = await revision();
  de(filas(raiz)[0], 'marcado').click();
  igual(anadir(raiz).textContent.trim(), 'Añadir 2 productos');
  filas(raiz).slice(1).forEach((f) => de(f, 'marcado').click());
  igual(anadir(raiz).disabled, true);
});

prueba('Cambiar la fecha de compra', async () => {
  const raiz = await revision();
  cambiar(de(filas(raiz)[1], 'fechaCaducidad'), '2026-12-20');
  cambiar(raiz.querySelector('[name="fechaCompra"]'), '2026-12-02');
  igual(de(filas(raiz)[0], 'fechaCaducidad').value, '2026-12-23');
  igual(de(filas(raiz)[1], 'fechaCaducidad').value, '2026-12-20', 'la tocada no cambia');
  igual(de(filas(raiz)[2], 'fechaCaducidad').value, '2026-12-06');
});

prueba('Añadir', async () => {
  const raiz = await revision();
  anadir(raiz).click();
  await esperarA(() => navegaciones.length === 1);
  igualProfundo(navegaciones, ['/listado']);
  igualProfundo(avisos, ['3 productos añadidos']);
  igualProfundo(await guardados(), [
    'Hummus|1|Nevera|2026-12-08|2026-12-03|Mercadona',
    'Pechuga de pollo asada|3|Nevera|2026-12-07|2026-12-03|Mercadona',
    'Yogur de limón|1|Nevera|2026-12-24|2026-12-03|Mercadona',
  ]);
});

prueba('solo se añaden las marcadas, con lo editado', async () => {
  const raiz = await revision();
  de(filas(raiz)[0], 'marcado').click();
  cambiar(de(filas(raiz)[1], 'nombre'), 'Hummus clásico');
  cambiar(raiz.querySelector('[name="tienda"]'), '');
  anadir(raiz).click();
  await esperarA(() => navegaciones.length === 1);
  igualProfundo(avisos, ['2 productos añadidos']);
  igualProfundo((await guardados()).map((g) => g.split('|')[0]), ['Hummus clásico', 'Pechuga de pollo asada']);
  verdadero((await guardados()).every((g) => g.endsWith('|null')), 'sin tienda');
});

prueba('Producto sin fecha', async () => {
  const raiz = await revision();
  cambiar(de(filas(raiz)[1], 'fechaCaducidad'), '');
  anadir(raiz).click();
  await esperarA(() => texto(filas(raiz)[1]).includes('La fecha de caducidad es obligatoria'));
  igual(document.activeElement, de(filas(raiz)[1], 'fechaCaducidad'));
  igualProfundo(await guardados(), []);
  igual(navegaciones.length, 0);
});

prueba('Fallo al guardar', async () => {
  for (const fallo of [new Error('sin espacio'), new storage.ErrorLimiteProductos()]) {
    const raiz = await montar({ almacen: { crearProductos: async () => { throw fallo; } } });
    elegirFoto(raiz);
    await esperarA(() => filas(raiz).length === 3);
    anadir(raiz).click();
    await esperarA(() => raiz.querySelector('.tique__aviso:not([hidden])'));
    verdadero(/No se pudieron añadir los productos|máximo de 2000 productos/.test(texto(raiz.querySelector('.tique__aviso'))));
    igual(filas(raiz).length, 3, 'la revisión sigue');
    igual(anadir(raiz).disabled, false);
  }
});

prueba('Plazo de Claude', async () => {
  const raiz = await revision();
  anadir(raiz).click();
  await esperarA(() => navegaciones.length === 1);
  igualProfundo(await plazos(), ['Hummus|Nevera|5|claude', 'Pechuga de pollo asada|Nevera|4|claude']);
});

prueba('Corregido en la revisión', async () => {
  const raiz = await revision();
  cambiar(de(filas(raiz)[1], 'fechaCaducidad'), '2026-12-13');
  cambiar(de(filas(raiz)[0], 'sitio'), 'Congelador');
  anadir(raiz).click();
  await esperarA(() => navegaciones.length === 1);
  igualProfundo(await plazos(), ['Hummus|Nevera|10|tu', 'Pechuga de pollo asada|Nevera|4|claude', 'Yogur de limón|Congelador|21|tu']);
});

prueba('Plazo ya conocido', async () => {
  const raiz = await revision();
  filas(raiz).slice(1).forEach((f) => de(f, 'marcado').click());
  anadir(raiz).click();
  await esperarA(() => navegaciones.length === 1);
  igualProfundo(await plazos(), []);
});

prueba('un fallo al aprender no impide añadir', async () => {
  const raiz = await montar({ almacen: { guardarPlazo: async () => { throw new Error('fallo'); } } });
  elegirFoto(raiz);
  await esperarA(() => filas(raiz).length === 3);
  anadir(raiz).click();
  await esperarA(() => navegaciones.length === 1);
  igual((await guardados()).length, 3);
});

prueba('Salir con la revisión', async () => {
  const raiz = await revision();
  respuestaConfirmar = false;
  igual(await pantalla.antesDeVolver(), false);
  igual(confirmaciones[0].titulo, '¿Descartar los cambios?');
  igual(filas(raiz).length, 3);
  respuestaConfirmar = true;
  igual(await pantalla.antesDeVolver(), true);
});

prueba('las filas no pintan texto suelto y caben a 360 px', async () => {
  const raiz = await revision();
  verdadero(!/\b(false|null|undefined)\b/.test(texto(raiz)));
  verdadero(raiz.scrollWidth <= 360, `ancho ${raiz.scrollWidth}`);
});

prueba('los botones de foto caben en una línea a 360 px', async () => {
  if (!document.querySelector('link[data-estilos-app]')) {
    const enlace = document.createElement('link');
    enlace.rel = 'stylesheet';
    enlace.href = '../../src/css/styles.css';
    enlace.dataset.estilosApp = '';
    const cargado = new Promise((r) => { enlace.onload = r; });
    document.head.append(enlace);
    await cargado;
  }
  const raiz = await montar();
  for (const t of ['Hacer foto', 'Galería']) {
    const b = boton(raiz, t);
    verdadero(b.getBoundingClientRect().height <= 60, `${t} mide ${b.getBoundingClientRect().height} px`);
    verdadero(b.scrollWidth <= b.clientWidth, `${t} no se sale`);
  }
});

// ---------- Foto de cada línea ----------

const FOTOS = { esTique: true, tienda: null, fechaCompra: '2026-12-03', lineas: [linea('Pechuga de pollo asada', { dias: 4 }), linea('Lomo adobado')] };
const miniatura = (fila) => fila.querySelector('.fila-tique__foto');
const fotoDe = (fila) => miniatura(fila)?.querySelector('img')?.getAttribute('src') ?? null;

prueba('Foto sugerida en la revisión', async () => {
  responder = async () => structuredClone(FOTOS);
  const raiz = await revision();
  const [pollo, lomo] = filas(raiz);
  verdadero(fotoDe(pollo)?.endsWith('/img/predeterminadas/pollo.svg'), fotoDe(pollo));
  igual(fotoDe(lomo), null);
  verdadero(miniatura(lomo)?.querySelector('svg'), 'icono sin foto');
  verdadero(miniatura(pollo).compareDocumentPosition(de(pollo, 'nombre')) & Node.DOCUMENT_POSITION_FOLLOWING, 'junto al nombre, antes');
});

prueba('La foto sigue al nombre', async () => {
  responder = async () => structuredClone(FOTOS);
  const raiz = await revision();
  cambiar(de(filas(raiz)[1], 'nombre'), 'Queso curado');
  verdadero(fotoDe(filas(raiz)[1])?.endsWith('/img/predeterminadas/queso.svg'));
  cambiar(de(filas(raiz)[0], 'nombre'), 'Lomo');
  igual(fotoDe(filas(raiz)[0]), null);
});

prueba('Foto guardada', async () => {
  responder = async () => structuredClone(FOTOS);
  const raiz = await revision();
  anadir(raiz).click();
  await esperarA(() => navegaciones.length === 1);
  const porNombre = Object.fromEntries((await storage.listarProductos()).map((p) => [p.nombre, p.foto]));
  igualProfundo(porNombre['Pechuga de pollo asada'], { tipo: 'predeterminada', valor: 'pollo' });
  igualProfundo(porNombre['Lomo adobado'], { tipo: 'ninguna', valor: null });
});
