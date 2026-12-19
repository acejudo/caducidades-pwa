// Pruebas de la pantalla Compra (src/js/pantalla-compra.js). Spec: shopping-list.
import { prueba, antesDeCada, igual, igualProfundo, verdadero } from './runner.js';

const storage = await import('../../src/js/storage.js').catch(() => ({}));
const compra = await import('../../src/js/compra.js').catch(() => ({}));
const { crearPantallaCompra } = await import('../../src/js/pantalla-compra.js').catch(() => ({}));
const { ocultarAvisos } = await import('../../src/js/feedback.js').catch(() => ({}));

const BD_PRUEBAS = 'caducidades-pruebas';
const ANA = Object.freeze({ email: 'ana@example.com', nombre: 'Ana' });
const LUIS = Object.freeze({ email: 'luis.perez@example.com', nombre: 'Luis' });

// Fuera de la pantalla y no oculta: así reciben el foco y se pueden medir.
const zona = document.createElement('div');
zona.style.cssText = 'position:absolute; left:-10000px; top:0; width:390px;';
document.body.append(zona);
zona.addEventListener('submit', (e) => e.preventDefault());
zona.addEventListener('click', (e) => { if (e.target.closest('a')) e.preventDefault(); });

let confirmaciones;
let respuesta;
let avisos;

antesDeCada(async () => {
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  ocultarAvisos?.();
  zona.replaceChildren();
  confirmaciones = [];
  respuesta = true;
  avisos = [];
  storage.usarBaseDeDatos(BD_PRUEBAS);
  await new Promise((resolver, rechazar) => {
    const p = indexedDB.deleteDatabase(BD_PRUEBAS);
    p.onsuccess = () => resolver();
    p.onerror = () => rechazar(p.error);
  });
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

let pantallaActual;
async function montar(opciones = {}) {
  await cargarEstilosApp();
  pantallaActual = crearPantallaCompra({
    sesion: ANA,
    confirmar: async (datos) => { confirmaciones.push(datos); return respuesta; },
    avisar: (t) => avisos.push(t),
    ...opciones,
  });
  zona.replaceChildren(pantallaActual.elemento);
  await pantallaActual.cargado;
  return pantallaActual.elemento;
}

const texto = (n) => (n?.textContent ?? '').replace(/\s+/g, ' ').trim();
const seccion = (raiz, cual) => raiz.querySelector(`.compra__seccion--${cual}`);
const filas = (raiz, cual) => [...(seccion(raiz, cual)?.querySelectorAll('.articulo') ?? [])];
const nombres = (raiz, cual) => filas(raiz, cual).map((f) => texto(f.querySelector('.articulo__nombre')));
const filaDe = (raiz, nombre) => [...raiz.querySelectorAll('.articulo')].find((f) => texto(f.querySelector('.articulo__nombre')) === nombre);
const boton = (raiz, t) => [...raiz.querySelectorAll('button')].find((b) => texto(b) === t);
const campo = (raiz, nombre) => raiz.querySelector(`.compra__form [name="${nombre}"]`);
const sinTextoSuelto = (raiz) => verdadero(!/\b(false|null|undefined)\b/.test(raiz.textContent), 'texto false/null/undefined');
const esperar = (ms) => new Promise((r) => setTimeout(r, ms));
async function esperarA(condicion) {
  const limite = Date.now() + 2000;
  while (!condicion()) {
    if (Date.now() > limite) throw new Error('la condición no se cumplió a tiempo');
    await esperar(10);
  }
}

// Escribe y envía el formulario; espera a que termine el guardado.
async function anadir(raiz, nombre, cantidad = '') {
  campo(raiz, 'nombre').value = nombre;
  campo(raiz, 'cantidad').value = cantidad;
  raiz.querySelector('.compra__form').requestSubmit();
  await pantallaActual.ocupado();
}
async function tocarFila(raiz, nombre) {
  filaDe(raiz, nombre).click();
  await pantallaActual.ocupado();
}

const guardar = (a) => storage.guardarArticulo(a);
const articulo = (nombre, sesion = ANA, ahora = new Date(), cantidad = '') => compra.nuevoArticulo({ nombre, cantidad }, sesion, ahora);
const haceMin = (n) => new Date(Date.now() - n * 60000);

// ---------- Añadir ----------

prueba('Añadir con cantidad', async () => {
  await guardar(articulo('Leche', ANA, haceMin(5)));
  const raiz = await montar();
  await anadir(raiz, 'Huevos', '1 docena');
  igualProfundo(nombres(raiz, 'pendientes'), ['Huevos', 'Leche']);
  igual(texto(filaDe(raiz, 'Huevos').querySelector('.articulo__cantidad')), '1 docena');
  igual(campo(raiz, 'nombre').value, '');
  igual(campo(raiz, 'cantidad').value, '');
  igual(document.activeElement, campo(raiz, 'nombre'), 'el foco vuelve al nombre');
  igualProfundo((await storage.listarCompra()).map((a) => a.nombre).sort(), ['Huevos', 'Leche']);
  sinTextoSuelto(raiz);
});

prueba('Añadir con Intro', async () => {
  const raiz = await montar();
  verdadero(campo(raiz, 'nombre').form === raiz.querySelector('.compra__form'), 'el nombre está en el formulario');
  verdadero(raiz.querySelector('.compra__form button[type="submit"]')?.getAttribute('aria-label') === 'Añadir');
  await anadir(raiz, 'Pan');
  igualProfundo(nombres(raiz, 'pendientes'), ['Pan']);
  igual(filaDe(raiz, 'Pan').querySelector('.articulo__cantidad'), null);
});

prueba('Nombre vacío', async () => {
  const raiz = await montar();
  await anadir(raiz, '   ', '2');
  igualProfundo(await storage.listarCompra(), []);
  igual(filas(raiz, 'pendientes').length, 0);
});

// ---------- Repetidos ----------

prueba('Repetido en Por comprar', async () => {
  await guardar(articulo('Leche'));
  const raiz = await montar();
  await anadir(raiz, 'leche', '2');
  igualProfundo(avisos, ['Ya está en la lista']);
  igualProfundo(nombres(raiz, 'pendientes'), ['Leche']);
  igual((await storage.listarCompra()).length, 1);
  igual(campo(raiz, 'nombre').value, 'leche', 'no borra lo escrito');
});

prueba('Repetido con tildes', async () => {
  await guardar(articulo('Plátanos'));
  const raiz = await montar();
  await anadir(raiz, 'platanos');
  igualProfundo(avisos, ['Ya está en la lista']);
  igual((await storage.listarCompra()).length, 1);
});

prueba('Repetido en Comprado', async () => {
  await guardar(compra.comprar(articulo('Café', LUIS, haceMin(10)), haceMin(9)));
  await guardar(articulo('Leche', ANA, haceMin(5)));
  const raiz = await montar();
  await anadir(raiz, 'Café', '2');
  igualProfundo(nombres(raiz, 'pendientes'), ['Café', 'Leche']);
  igual(seccion(raiz, 'comprados'), null, 'ya no hay comprados');
  igual(texto(filaDe(raiz, 'Café').querySelector('.articulo__cantidad')), '2');
  igual(texto(filaDe(raiz, 'Café').querySelector('.articulo__autor')), 'Añadido por ti');
  igual((await storage.listarCompra()).length, 2, 'no aparece dos veces');
  igualProfundo(avisos, []);
});

// ---------- Secciones ----------

prueba('Orden de las secciones', async () => {
  await guardar(articulo('Leche', ANA, haceMin(10)));
  await guardar(articulo('Huevos', ANA, haceMin(9)));
  await guardar(compra.comprar(articulo('Pan', ANA, haceMin(20)), haceMin(8)));
  await guardar(compra.comprar(articulo('Café', ANA, haceMin(20)), haceMin(7)));
  const raiz = await montar();
  igualProfundo(nombres(raiz, 'pendientes'), ['Huevos', 'Leche']);
  igualProfundo(nombres(raiz, 'comprados'), ['Café', 'Pan']);
  igual(texto(seccion(raiz, 'pendientes').querySelector('h2')), 'Por comprar · 2');
  verdadero(texto(seccion(raiz, 'comprados').querySelector('h2')).startsWith('Comprado · 2'));
  igual(getComputedStyle(filaDe(raiz, 'Pan').querySelector('.articulo__nombre')).textDecorationLine, 'line-through');
  sinTextoSuelto(raiz);
});

prueba('Sin comprados', async () => {
  await guardar(articulo('Leche'));
  const raiz = await montar();
  igual(seccion(raiz, 'comprados'), null);
  igual(boton(raiz, 'Vaciar'), undefined);
});

prueba('Nombre con etiquetas', async () => {
  await guardar(articulo('<b>Leche</b>'));
  const raiz = await montar();
  igualProfundo(nombres(raiz, 'pendientes'), ['<b>Leche</b>']);
  igual(raiz.querySelector('.compra__seccion b'), null);
});

prueba('Añadido por otra persona', async () => {
  await guardar(articulo('Huevos', LUIS, haceMin(2)));
  await guardar(articulo('Leche', ANA, haceMin(1)));
  const raiz = await montar();
  igual(texto(filaDe(raiz, 'Huevos').querySelector('.articulo__autor')), 'Añadido por luis.perez');
  igual(texto(filaDe(raiz, 'Leche').querySelector('.articulo__autor')), 'Añadido por ti');
});

// ---------- Marcar ----------

prueba('Comprar', async () => {
  await guardar(compra.comprar(articulo('Pan', ANA, haceMin(20)), haceMin(8)));
  await guardar(articulo('Leche'));
  const raiz = await montar();
  await tocarFila(raiz, 'Leche');
  igualProfundo(nombres(raiz, 'pendientes'), []);
  igualProfundo(nombres(raiz, 'comprados'), ['Leche', 'Pan']);
  verdadero(texto(seccion(raiz, 'comprados').querySelector('h2')).startsWith('Comprado · 2'));
  verdadero((await storage.listarCompra()).find((a) => a.nombre === 'Leche').comprado, 'guardado como comprado');
});

prueba('Deshacer una compra', async () => {
  await guardar(articulo('Huevos', ANA, haceMin(1)));
  await guardar(compra.comprar(articulo('Leche', ANA, haceMin(5)), haceMin(2)));
  const raiz = await montar();
  await tocarFila(raiz, 'Leche');
  igualProfundo(nombres(raiz, 'pendientes'), ['Huevos', 'Leche'], 'vuelve a su sitio según cuándo se añadió');
  igual(seccion(raiz, 'comprados'), null);
  igual((await storage.listarCompra()).find((a) => a.nombre === 'Leche').comprado, null);
});

prueba('Casilla accesible', async () => {
  await guardar(articulo('Huevos'));
  await guardar(compra.comprar(articulo('Leche')));
  const raiz = await montar();
  const leche = filaDe(raiz, 'Leche');
  igual(leche.getAttribute('role'), 'checkbox');
  igual(leche.getAttribute('aria-checked'), 'true');
  igual(filaDe(raiz, 'Huevos').getAttribute('aria-checked'), 'false');
  verdadero(leche.getBoundingClientRect().height >= 44, 'zona táctil mínima');
});

// ---------- Borrar y vaciar ----------

function puntero(objetivo, tipo, x, y) {
  objetivo.dispatchEvent(new PointerEvent(tipo, {
    bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: 'touch', clientX: x, clientY: y,
  }));
}
function deslizar(objetivo, dx) {
  const caja = objetivo.getBoundingClientRect();
  const x = caja.right - 20;
  const y = caja.top + caja.height / 2;
  puntero(objetivo, 'pointerdown', x, y);
  for (let i = 1; i <= 6; i += 1) puntero(objetivo, 'pointermove', x + (dx * i) / 6, y);
  puntero(objetivo, 'pointerup', x + dx, y);
}

prueba('Borrar deslizando', async () => {
  await guardar(articulo('Leche', ANA, haceMin(2)));
  await guardar(articulo('Tomates', ANA, haceMin(1)));
  const raiz = await montar();
  const fila = filaDe(raiz, 'Tomates');
  deslizar(fila, -150);
  verdadero(fila.closest('.tarjeta-deslizable').classList.contains('tarjeta-deslizable--abierta'), 'queda abierta');
  // El clic que sigue al gesto no la marca como comprada.
  fila.click();
  await pantallaActual.ocupado();
  igual((await storage.listarCompra()).find((a) => a.nombre === 'Tomates').comprado, null);
  fila.closest('.tarjeta-deslizable').querySelector('.tarjeta__eliminar').click();
  await pantallaActual.ocupado();
  igualProfundo(nombres(raiz, 'pendientes'), ['Leche']);
  igualProfundo(avisos, ['Eliminado de la lista']);
  igualProfundo(confirmaciones, [], 'sin confirmación');
  igualProfundo((await storage.listarCompra()).map((a) => a.nombre), ['Leche']);
});

prueba('Vaciar', async () => {
  for (const n of ['Pan', 'Café', 'Sal']) await guardar(compra.comprar(articulo(n)));
  await guardar(articulo('Leche'));
  await guardar(articulo('Huevos'));
  const raiz = await montar();
  boton(raiz, 'Vaciar').click();
  await pantallaActual.ocupado();
  igual(confirmaciones.length, 1);
  igual(confirmaciones[0].titulo, '¿Vaciar lo comprado?');
  igual(seccion(raiz, 'comprados'), null);
  igual(nombres(raiz, 'pendientes').length, 2);
  igual((await storage.listarCompra()).length, 2);
});

prueba('Cancelar el vaciado', async () => {
  for (const n of ['Pan', 'Café', 'Sal']) await guardar(compra.comprar(articulo(n)));
  respuesta = false;
  const raiz = await montar();
  boton(raiz, 'Vaciar').click();
  await pantallaActual.ocupado();
  igual(nombres(raiz, 'comprados').length, 3);
  igual((await storage.listarCompra()).length, 3);
});

// ---------- Estados ----------

prueba('Primera vez', async () => {
  const raiz = await montar();
  verdadero(texto(raiz).includes('La lista está vacía'));
  verdadero(texto(raiz).includes('Añade lo que haga falta comprar'));
  igual(campo(raiz, 'nombre').placeholder, 'Añadir algo…');
  igual(seccion(raiz, 'pendientes'), null);
  sinTextoSuelto(raiz);
});

prueba('Añadir con la lista llena', async () => {
  const muchos = Array.from({ length: 500 }, (_, i) => ({ ...articulo(`n${i}`), eliminado: true }));
  await storage.guardarCompraSincronizada(muchos);
  const raiz = await montar();
  await anadir(raiz, 'Leche');
  verdadero(texto(raiz).includes('La lista de la compra está llena. Vacía lo comprado.'));
  igual(campo(raiz, 'nombre').value, 'Leche');
});

prueba('Fallo al marcar', async () => {
  await guardar(articulo('Leche'));
  const raiz = await montar({
    almacen: { ...storage, guardarArticulo: async () => { throw new storage.ErrorAlmacenamiento('roto'); } },
  });
  await tocarFila(raiz, 'Leche');
  igualProfundo(nombres(raiz, 'pendientes'), ['Leche']);
  verdadero(texto(raiz).includes('No se pudo guardar el cambio. Inténtalo de nuevo.'));
});

prueba('Llega un producto del otro móvil', async () => {
  const suscriptores = new Set();
  const sincronizador = {
    estado: () => ({ fase: 'inactivo', enLinea: true }),
    suscribir: (fn) => { suscriptores.add(fn); return () => suscriptores.delete(fn); },
  };
  const avisar = (estado) => suscriptores.forEach((fn) => fn(estado));
  const raiz = await montar({ sincronizador });
  campo(raiz, 'nombre').value = 'Pa';
  campo(raiz, 'nombre').focus();
  avisar({ fase: 'sincronizando', enLinea: true });
  await storage.guardarCompraSincronizada([articulo('Huevos', LUIS)]);
  avisar({ fase: 'inactivo', enLinea: true });
  await esperarA(() => nombres(raiz, 'pendientes').includes('Huevos'));
  igual(campo(raiz, 'nombre').value, 'Pa', 'no pierde lo escrito');
  igual(document.activeElement, campo(raiz, 'nombre'), 'ni el foco');
  zona.replaceChildren();
  avisar({ fase: 'sincronizando', enLinea: true });
  avisar({ fase: 'inactivo', enLinea: true });
  igual(suscriptores.size, 0, 'deja de escuchar al salir de la pantalla');
});

// ---------- Pestañas y cabecera (app-navigation) ----------

const pestanasDe = (raiz) => [...raiz.querySelectorAll('.pestanas-inicio a')];

prueba('Volver a Caducidades', async () => {
  const raiz = await montar();
  const [, caducidades, compraPestana] = pestanasDe(raiz);
  igual(caducidades.getAttribute('href'), '#/listado');
  igual(compraPestana.getAttribute('aria-current'), 'page');
  igual(caducidades.hasAttribute('aria-current'), false);
  igual(raiz.firstElementChild, raiz.querySelector('.pestanas-inicio'), 'van arriba del todo');
});

prueba('Contador', async () => {
  for (const n of ['Leche', 'Pan', 'Sal', 'Café']) await guardar(articulo(n));
  for (const n of ['Huevos', 'Té']) await guardar(compra.comprar(articulo(n)));
  const raiz = await montar();
  igual(texto(pestanasDe(raiz)[2]), 'Compra · 4');
});

prueba('Contador al marcar', async () => {
  await guardar(articulo('Leche'));
  await guardar(articulo('Pan'));
  const raiz = await montar();
  igual(texto(pestanasDe(raiz)[2]), 'Compra · 2');
  await tocarFila(raiz, 'Leche');
  igual(texto(pestanasDe(raiz)[2]), 'Compra · 1');
  await anadir(raiz, 'Sal');
  igual(texto(pestanasDe(raiz)[2]), 'Compra · 2');
});

prueba('Abrir Ajustes desde Compra', async () => {
  await montar();
  const accion = pantallaActual.accionCabecera;
  igual(accion?.getAttribute('href'), '#/ajustes');
  igual(accion.getAttribute('aria-label'), 'Ajustes');
});
