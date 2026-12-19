// Pruebas de las capas del router (src/js/router.js) con el historial real, dentro de un
// iframe. Spec: app-navigation ("Atrás en el modo selección").
import { prueba, antesDeCada, igual, igualProfundo, verdadero } from './runner.js';

antesDeCada(() => {}); // sin el gancho de los archivos anteriores

async function hasta(condicion, que) {
  const limite = Date.now() + 2000;
  while (!condicion()) {
    if (Date.now() > limite) throw new Error(`no ocurrió: ${que}`);
    await new Promise((r) => setTimeout(r, 10));
  }
}

// Compra → Listado, con el router en marcha. `fn` recibe la ventana del iframe.
async function conRouter(fn) {
  const marco = document.createElement('iframe');
  Object.assign(marco.style, { position: 'absolute', left: '-10000px' });
  marco.src = './router-marco.html#/compra';
  document.body.append(marco);
  const v = marco.contentWindow;
  try {
    await hasta(() => v.router, 'carga del router');
    verdadero(typeof v.router.abrirCapa === 'function', 'router.js exporta abrirCapa');
    v.router.navegar('/listado');
    await hasta(() => v.pantallas.at(-1) === '/listado', 'Listado');
    await fn(v);
  } finally {
    marco.remove();
  }
}

const abrir = (v) => v.router.abrirCapa(() => { v.cierres += 1; });
const enCapa = (v) => Boolean(v.history.state?.capa);

// Un solo Atrás lleva a la pantalla anterior: no quedan pasos de más.
async function atrasLlevaACompra(v) {
  v.history.back();
  await hasta(() => v.location.hash === '#/compra' && v.pantallas.at(-1) === '/compra', 'Atrás lleva a Compra');
}

prueba('Atrás sale del modo selección', () => conRouter(async (v) => {
  abrir(v);
  igual(v.location.hash, '#/listado', 'la dirección no cambia');
  v.history.back();
  await hasta(() => v.cierres === 1, 'se cierra la capa');
  igual(v.location.hash, '#/listado');
  igualProfundo([...v.pantallas], ['/compra', '/listado'], 'no repinta la pantalla');
  await atrasLlevaACompra(v);
  igual(v.cierres, 1);
}));

prueba('Atrás después de cancelar', () => conRouter(async (v) => {
  const cerrar = abrir(v);
  cerrar();
  cerrar(); // repetir no retrocede dos veces
  await hasta(() => v.cierres === 1 && !enCapa(v), 'se cierra la capa');
  igual(v.location.hash, '#/listado');
  await atrasLlevaACompra(v);
}));

prueba('Salir a otra pantalla con el modo activo', () => conRouter(async (v) => {
  const cerrar = abrir(v);
  v.router.navegar('/ajustes');
  await hasta(() => v.pantallas.at(-1) === '/ajustes', 'Ajustes');
  cerrar(); // la capa ya no existe: no hace nada
  v.router.volver();
  await hasta(() => v.pantallas.at(-1) === '/listado' && !enCapa(v), 'Listado sin la capa');
  igual(v.cierres, 0, 'la pantalla anterior no recibe el cierre');
  await atrasLlevaACompra(v);
}));

prueba('Recargar con el modo activo', () => conRouter(async (v) => {
  abrir(v);
  v.router = null;
  v.location.reload();
  await hasta(() => v.router && v.pantallas?.at(-1) === '/listado' && !enCapa(v), 'Listado tras recargar');
  await atrasLlevaACompra(v);
}));

prueba('Adelante no vuelve a una capa cerrada', () => conRouter(async (v) => {
  abrir(v);
  v.history.back();
  await hasta(() => v.cierres === 1, 'se cierra la capa');
  let llegadas = 0;
  v.addEventListener('popstate', () => { llegadas += 1; });
  v.history.forward();
  await hasta(() => llegadas === 2 && !enCapa(v), 'descarta la capa');
  await atrasLlevaACompra(v);
}));

prueba('volver() sigue igual tras una capa', () => conRouter(async (v) => {
  abrir(v)();
  await hasta(() => v.cierres === 1, 'se cierra la capa');
  v.router.navegar('/ajustes');
  await hasta(() => v.pantallas.at(-1) === '/ajustes', 'Ajustes');
  igual(v.history.state.profundidad, 2, 'la capa no cuenta como pantalla');
  v.router.volver();
  await hasta(() => v.pantallas.at(-1) === '/listado', 'Listado');
}));

prueba('Instalada antes del cambio: Atrás no lleva a Listado', async () => {
  const marco = document.createElement('iframe');
  Object.assign(marco.style, { position: 'absolute', left: '-10000px' });
  marco.src = './router-marco.html?instalada#/listado';
  document.body.append(marco);
  const v = marco.contentWindow;
  try {
    await hasta(() => v.router, 'carga del router');
    igualProfundo([...v.pantallas], ['/hoy'], 'no llega a pintar Listado');
    igual(v.location.hash, '#/hoy');
    v.router.navegar('/listado');
    await hasta(() => v.pantallas.at(-1) === '/listado', 'Listado');
    v.router = null;
    v.location.reload();
    await hasta(() => v.router, 'recarga');
    igual(v.pantallas.at(-1), '/listado', 'al recargar sigue en Listado');
    v.history.back();
    await hasta(() => v.pantallas.at(-1) === '/hoy', 'Atrás vuelve a Hoy');
  } finally {
    marco.remove();
  }
});
