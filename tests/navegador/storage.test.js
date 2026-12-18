// Pruebas de src/js/storage.js (necesitan IndexedDB, por eso corren en el navegador).
// Spec: product-storage. Usan siempre la base de datos BD_PRUEBAS, nunca la real.
import { prueba, antesDeCada, igual, igualProfundo, verdadero, rechaza } from './runner.js';

// Import tolerante: si el módulo aún no está listo, cada prueba falla por separado (rojo).
const storage = await import('../../src/js/storage.js').catch((error) => {
  console.error('No se pudo cargar storage.js', error);
  return {};
});

const { ErrorValidacion } = await import('../../src/js/productos.js').catch(() => ({}));

const BD_PRUEBAS = 'caducidades-pruebas';
const MINIMO = Object.freeze({ nombre: 'Yogur', fechaCaducidad: '2026-11-20' });

function borrarBaseDeDatos(nombre) {
  return new Promise((resolver, rechazar) => {
    const peticion = indexedDB.deleteDatabase(nombre);
    peticion.onsuccess = () => resolver();
    peticion.onerror = () => rechazar(peticion.error);
    peticion.onblocked = () => rechazar(new Error(`No se pudo borrar ${nombre}: hay una conexión abierta`));
  });
}

// Abre la base de datos de pruebas directamente (sin storage.js) para inspeccionarla.
function abrirDirecto() {
  return new Promise((resolver, rechazar) => {
    const peticion = indexedDB.open(BD_PRUEBAS);
    peticion.onsuccess = () => resolver(peticion.result);
    peticion.onerror = () => rechazar(peticion.error);
  });
}

// Escribe o lee un registro tal cual en la base de datos de pruebas (sin storage.js).
async function conAlmacenDirecto(modo, operacion) {
  storage.usarBaseDeDatos(BD_PRUEBAS);
  const bd = await abrirDirecto();
  try {
    return await new Promise((resolver, rechazar) => {
      const transaccion = bd.transaction('productos', modo);
      let resultado;
      const solicitud = operacion(transaccion.objectStore('productos'));
      solicitud.onsuccess = () => { resultado = solicitud.result; };
      transaccion.oncomplete = () => resolver(resultado);
      transaccion.onabort = () => rechazar(transaccion.error);
    });
  } finally {
    bd.close();
  }
}
const escribirDirecto = (registro) => conAlmacenDirecto('readwrite', (almacen) => almacen.put(registro));
const leerDirecto = (id) => conAlmacenDirecto('readonly', (almacen) => almacen.get(id));

antesDeCada(async () => {
  storage.usarBaseDeDatos(BD_PRUEBAS); // cierra la conexión anterior
  await borrarBaseDeDatos(BD_PRUEBAS);
});

// ---------- Apertura y errores ----------

prueba('Sin productos', async () => {
  igualProfundo(await storage.listarProductos(), []);
});

prueba('tras la primera operación existe el almacén productos', async () => {
  await storage.listarProductos();
  storage.usarBaseDeDatos(BD_PRUEBAS); // suelta la conexión de storage.js
  const bd = await abrirDirecto();
  try {
    igual(bd.version, 4, 'versión');
    verdadero(bd.objectStoreNames.contains('productos'), 'falta el almacén productos');
    verdadero(bd.objectStoreNames.contains('fotos'), 'falta el almacén fotos');
    verdadero(bd.objectStoreNames.contains('compra'), 'falta el almacén compra');
  } finally {
    bd.close();
  }
});

prueba('Navegador sin almacenamiento', async () => {
  storage.usarBaseDeDatos(BD_PRUEBAS);
  indexedDB.open = () => { throw new DOMException('Almacenamiento bloqueado', 'SecurityError'); };
  try {
    const error = await rechaza(storage.listarProductos(), storage.ErrorAlmacenamiento);
    verdadero(error.causa instanceof DOMException, 'el error conserva la causa');
  } finally {
    delete indexedDB.open;
  }
  // Con el almacenamiento disponible de nuevo, la siguiente operación funciona.
  igualProfundo(await storage.listarProductos(), []);
});

prueba('fallo asíncrono al abrir la base de datos', async () => {
  storage.usarBaseDeDatos(BD_PRUEBAS);
  indexedDB.open = () => {
    const peticionFalsa = { error: new DOMException('Sin espacio', 'QuotaExceededError') };
    setTimeout(() => peticionFalsa.onerror?.({ target: peticionFalsa }));
    return peticionFalsa;
  };
  try {
    await rechaza(storage.listarProductos(), storage.ErrorAlmacenamiento);
  } finally {
    delete indexedDB.open;
  }
  igualProfundo(await storage.listarProductos(), []);
});

// ---------- Alta y lectura ----------

prueba('Alta válida', async () => {
  const antes = Date.now();
  const p = await storage.crearProducto({ ...MINIMO, cantidad: '2', notas: ' natural ' });
  verdadero(typeof p.id === 'string' && p.id.length > 0, 'tiene id');
  verdadero(Date.parse(p.actualizado) >= antes - 1, 'actualizado es la hora de la operación');
  igual(p.eliminado, false);
  igual(p.cantidad, 2);
  igual(p.notas, 'natural');
  igualProfundo(await storage.obtenerProducto(p.id), p);
});

prueba('Alta no válida', async () => {
  await storage.crearProducto({ ...MINIMO });
  const error = await rechaza(storage.crearProducto({ fechaCaducidad: '2026-11-20' }), ErrorValidacion);
  igualProfundo(Object.keys(error.campos), ['nombre']);
  igual((await storage.listarProductos()).length, 1, 'el número de productos no cambia');
});

prueba('Producto existente', async () => {
  const a = await storage.crearProducto({ ...MINIMO, nombre: 'Leche' });
  const b = await storage.crearProducto({ ...MINIMO, nombre: 'Queso' });
  igualProfundo(await storage.obtenerProducto(a.id), a);
  igualProfundo(await storage.obtenerProducto(b.id), b);
});

prueba('Id desconocido o eliminado', async () => {
  igual(await storage.obtenerProducto('no-existe'), null);
  const p = await storage.crearProducto({ ...MINIMO });
  await escribirDirecto({ ...p, eliminado: true });
  igual(await storage.obtenerProducto(p.id), null);
});

prueba('Lista ordenada', async () => {
  await storage.crearProducto({ nombre: 'Queso', fechaCaducidad: '2026-11-25' });
  await storage.crearProducto({ nombre: 'Pollo', fechaCaducidad: '2026-11-10' });
  const borrado = await storage.crearProducto({ nombre: 'Huevos', fechaCaducidad: '2026-11-01' });
  await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: '2026-11-15' });
  await escribirDirecto({ ...borrado, eliminado: true });
  const nombres = (await storage.listarProductos()).map((p) => p.nombre);
  igualProfundo(nombres, ['Pollo', 'Leche', 'Queso']);
});

// ---------- Edición y baja ----------

prueba('Edición parcial', async () => {
  const p = await storage.crearProducto({ ...MINIMO, notas: 'natural' });
  const editado = await storage.actualizarProducto(p.id, { cantidad: 3 });
  igual(editado.cantidad, 3);
  igualProfundo({ ...editado, cantidad: p.cantidad, actualizado: p.actualizado }, p, 'el resto no cambia');
  verdadero(editado.actualizado > p.actualizado, 'actualizado es posterior al anterior');
  igualProfundo(await storage.obtenerProducto(p.id), editado);
});

prueba('Edición no válida', async () => {
  const p = await storage.crearProducto({ ...MINIMO });
  const error = await rechaza(storage.actualizarProducto(p.id, { nombre: '  ' }), ErrorValidacion);
  igualProfundo(Object.keys(error.campos), ['nombre']);
  igualProfundo(await storage.obtenerProducto(p.id), p, 'el producto guardado no cambia');
});

prueba('Producto inexistente', async () => {
  const error = await rechaza(storage.actualizarProducto('no-existe', { cantidad: 2 }), storage.ErrorNoEncontrado);
  igual(error.message, 'El producto no existe');
  igual(error.id, 'no-existe');
  const p = await storage.crearProducto({ ...MINIMO });
  await escribirDirecto({ ...p, eliminado: true });
  await rechaza(storage.actualizarProducto(p.id, { cantidad: 2 }), storage.ErrorNoEncontrado, 'eliminado');
  igual((await leerDirecto(p.id)).cantidad, 1, 'el eliminado no cambia');
});

prueba('Eliminar', async () => {
  const p = await storage.crearProducto({ ...MINIMO });
  const otro = await storage.crearProducto({ ...MINIMO, nombre: 'Leche' });
  igual(await storage.eliminarProducto(p.id), undefined);
  igualProfundo((await storage.listarProductos()).map((x) => x.id), [otro.id]);
  igual(await storage.obtenerProducto(p.id), null);
  const registro = await leerDirecto(p.id);
  igual(registro.eliminado, true, 'el registro interno se conserva marcado');
  verdadero(registro.actualizado > p.actualizado, 'con un actualizado nuevo');
  igualProfundo({ ...registro, eliminado: false, actualizado: p.actualizado }, p, 'sin cambiar el resto');
});

prueba('Eliminar dos veces', async () => {
  const p = await storage.crearProducto({ ...MINIMO });
  await storage.eliminarProducto(p.id);
  const primero = await leerDirecto(p.id);
  await storage.eliminarProducto(p.id);
  igualProfundo(await leerDirecto(p.id), primero, 'su actualizado no cambia');
  await storage.eliminarProducto('no-existe');
  igual(await leerDirecto('no-existe'), undefined, 'no se crea ningún registro');
});

prueba('Valor de entrada ignorado', async () => {
  const viejo = '2000-01-01T00:00:00.000Z';
  const antes = Date.now();
  const p = await storage.crearProducto({ ...MINIMO, actualizado: viejo, eliminado: true, id: 'mio' });
  verdadero(Date.parse(p.actualizado) >= antes - 1, 'alta: actualizado es la hora de la operación');
  igual(p.eliminado, false);
  verdadero(p.id !== 'mio', 'el id no lo elige la entrada');
  const editado = await storage.actualizarProducto(p.id, { actualizado: viejo, notas: 'abierto' });
  verdadero(editado.actualizado > p.actualizado, 'edición: actualizado es la hora de la operación');
  igual((await leerDirecto(p.id)).actualizado, editado.actualizado);
});

// ---------- Persistencia y datos compartidos ----------

prueba('Reapertura', async () => {
  const p = await storage.crearProducto({ ...MINIMO, notas: 'abierto el lunes' });
  storage.usarBaseDeDatos(BD_PRUEBAS); // cierra la conexión: la siguiente lectura reabre
  igualProfundo(await storage.obtenerProducto(p.id), p);
  igualProfundo(await storage.listarProductos(), [p]);
});

prueba('Cerrar sesión y volver a entrar', async () => {
  // auth.js no debe conocer el almacenamiento de productos.
  const fuente = await (await fetch('../../src/js/auth.js')).text();
  verdadero(!/indexedDB|storage\.js|deleteDatabase/.test(fuente), 'auth.js no toca los productos');

  const a = await storage.crearProducto({ ...MINIMO, nombre: 'Leche' });
  const b = await storage.crearProducto({ ...MINIMO, nombre: 'Queso' });

  // Si existe config.local.js se prueba además el cierre de sesión real. Se guarda y
  // restaura la sesión del origen para no cerrar la de desarrollo al abrir la página a mano.
  const auth = await import('../../src/js/auth.js').catch(() => null);
  if (auth) {
    const sesionPrevia = localStorage.getItem('caducidades.sesion');
    localStorage.setItem('caducidades.sesion', JSON.stringify({ email: 'prueba@example.com', nombre: 'Prueba', desde: new Date().toISOString() }));
    try {
      auth.cerrarSesion();
      igual(auth.sesionActual(), null, 'la sesión se ha cerrado');
    } finally {
      if (sesionPrevia === null) localStorage.removeItem('caducidades.sesion');
      else localStorage.setItem('caducidades.sesion', sesionPrevia);
    }
  }

  storage.usarBaseDeDatos(BD_PRUEBAS); // volver a entrar: conexión nueva
  igualProfundo((await storage.listarProductos()).map((p) => p.id), [a.id, b.id]);
});

// ---------- Sincronización con Drive ----------

function remoto(id, cambios = {}) {
  return {
    id,
    nombre: `Remoto ${id}`,
    fechaCompra: null,
    fechaCaducidad: '2026-11-30',
    cantidad: 1,
    unidad: 'ud',
    categoria: 'Nevera',
    foto: { tipo: 'ninguna', valor: null },
    notas: null,
    eliminado: false,
    actualizado: '2026-11-01T10:00:00.000Z',
    ...cambios,
  };
}

// Anota los avisos de cambio local hasta que se llama a la función devuelta.
function escucharCambios() {
  const avisos = [];
  const oyente = (evento) => avisos.push(evento.type);
  storage.cambiosLocales.addEventListener('cambio', oyente);
  return { avisos, dejar: () => storage.cambiosLocales.removeEventListener('cambio', oyente) };
}

prueba('listarTodos incluye los eliminados', async () => {
  const leche = await storage.crearProducto({ nombre: 'Leche', fechaCaducidad: '2026-11-20' });
  const pan = await storage.crearProducto({ nombre: 'Pan', fechaCaducidad: '2026-11-21' });
  await storage.eliminarProducto(pan.id);
  const todos = await storage.listarTodos();
  igualProfundo(todos.map((p) => p.id).sort(), [leche.id, pan.id].sort());
  igual(todos.find((p) => p.id === pan.id).eliminado, true);
});

prueba('Producto recibido de Drive', async () => {
  await storage.guardarSincronizados([remoto('r1', { actualizado: '2026-11-01T10:00:00.000Z' })]);
  const guardado = await storage.obtenerProducto('r1');
  igual(guardado?.actualizado, '2026-11-01T10:00:00.000Z', 'conserva actualizado');
  igualProfundo(guardado, remoto('r1'));
});

prueba('guardarSincronizados no pisa un producto local más reciente', async () => {
  const local = await storage.crearProducto({ nombre: 'Editado ahora', fechaCaducidad: '2026-11-20' });
  // Una sincronización que empezó antes trae una versión antigua del mismo producto.
  await storage.guardarSincronizados([remoto(local.id, { nombre: 'Versión antigua', actualizado: '2026-11-01T10:00:00.000Z' })]);
  igual((await storage.obtenerProducto(local.id)).nombre, 'Editado ahora');
});

prueba('guardarSincronizados aplica bajas y borra los ids purgados', async () => {
  await storage.guardarSincronizados([remoto('a'), remoto('b'), remoto('viejo', { eliminado: true })]);
  await storage.guardarSincronizados(
    [remoto('a'), remoto('b', { eliminado: true, actualizado: '2026-11-02T10:00:00.000Z' })],
    ['viejo'],
  );
  igualProfundo((await storage.listarProductos()).map((p) => p.id), ['a']);
  igual(await leerDirecto('viejo'), undefined, 'purgado del almacenamiento');
  igual((await leerDirecto('b')).eliminado, true, 'la baja se guarda');
});

prueba('guardarSincronizados no borra un purgado que vuelve a estar vivo', async () => {
  await storage.listarProductos(); // crea la base de datos
  await escribirDirecto(remoto('p', { nombre: 'Vivo', actualizado: '2026-11-12T10:00:00.000Z' }));
  await storage.guardarSincronizados([], ['p']);
  igual((await storage.obtenerProducto('p'))?.nombre, 'Vivo');
});

prueba('Alta avisa', async () => {
  const { avisos, dejar } = escucharCambios();
  try {
    const p = await storage.crearProducto({ ...MINIMO });
    igual(avisos.length, 1, 'alta');
    await storage.actualizarProducto(p.id, { cantidad: 3 });
    igual(avisos.length, 2, 'actualización');
    await storage.eliminarProducto(p.id);
    igual(avisos.length, 3, 'baja');
  } finally {
    dejar();
  }
});

prueba('Escritura fallida', async () => {
  const p = await storage.crearProducto({ ...MINIMO });
  const { avisos, dejar } = escucharCambios();
  try {
    await rechaza(storage.actualizarProducto(p.id, { nombre: '' }), ErrorValidacion);
    await rechaza(storage.crearProducto({ nombre: '' }), ErrorValidacion);
    await storage.eliminarProducto('no-existe');
    igual(avisos.length, 0);
  } finally {
    dejar();
  }
});

prueba('Guardado de la sincronización', async () => {
  const { avisos, dejar } = escucharCambios();
  try {
    await storage.guardarSincronizados([remoto('r1')]);
    igual(avisos.length, 0);
  } finally {
    dejar();
  }
});

// ---------- Fotos reales (fotos-reales) ----------

const FOTO = '3f2b8c1e-9a4d-4e6f-8b2a-1c5d7e9f0a3b.webp';

// Crea a mano una base de datos de la versión 1 (solo el almacén productos), como la de
// un dispositivo que aún no tiene la app nueva.
function crearBaseV1(registros) {
  return new Promise((resolver, rechazar) => {
    const peticion = indexedDB.open(BD_PRUEBAS, 1);
    peticion.onupgradeneeded = () => {
      const almacen = peticion.result.createObjectStore('productos', { keyPath: 'id' });
      for (const registro of registros) almacen.put(registro);
    };
    peticion.onsuccess = () => {
      peticion.result.close();
      resolver();
    };
    peticion.onerror = () => rechazar(peticion.error);
  });
}

prueba('Dispositivo con datos de la versión 1', async () => {
  storage.usarBaseDeDatos(BD_PRUEBAS);
  const leche = { ...remoto('v1-leche'), nombre: 'Leche' };
  const pan = { ...remoto('v1-pan'), nombre: 'Pan', eliminado: true };
  await crearBaseV1([leche, pan]);

  const activos = await storage.listarProductos();
  igualProfundo(activos.map((p) => p.nombre), ['Leche']);
  const todos = await storage.listarTodos();
  igualProfundo(todos.map((p) => p.id).sort(), ['v1-leche', 'v1-pan']);
  verdadero(todos.find((p) => p.id === 'v1-pan').eliminado, 'el eliminado se conserva');

  await storage.guardarFoto(FOTO, new Blob(['x'], { type: 'image/webp' }));
  verdadero(await storage.obtenerFoto(FOTO), 'se pueden guardar fotos');
});

prueba('Guardar y leer una foto', async () => {
  const blob = new Blob([new Uint8Array([1, 2, 3, 4, 5])], { type: 'image/webp' });
  await storage.guardarFoto(FOTO, blob);
  storage.usarBaseDeDatos(BD_PRUEBAS); // como cerrar y volver a abrir la app
  const leida = await storage.obtenerFoto(FOTO);
  igual(leida.type, 'image/webp');
  igual(leida.size, 5);
  igualProfundo([...new Uint8Array(await leida.arrayBuffer())], [1, 2, 3, 4, 5]);
});

prueba('Foto que no existe', async () => {
  igual(await storage.obtenerFoto(FOTO), null);
});

prueba('Marcar como subida', async () => {
  const blob = new Blob(['abc'], { type: 'image/jpeg' });
  await storage.guardarFoto(FOTO, blob);
  let [foto] = await storage.listarFotos();
  igual(foto.subida, false, 'recién guardada no está subida');
  await storage.marcarFotoSubida(FOTO);
  [foto] = await storage.listarFotos();
  igual(foto.subida, true);
  igual((await storage.obtenerFoto(FOTO)).size, 3, 'la imagen no cambia');
});

prueba('listarFotos devuelve nombre, subida y creada, sin la imagen', async () => {
  await storage.guardarFoto(FOTO, new Blob(['a'], { type: 'image/webp' }), { subida: true });
  const fotos = await storage.listarFotos();
  igual(fotos.length, 1);
  igualProfundo(Object.keys(fotos[0]).sort(), ['creada', 'nombre', 'subida']);
  igual(fotos[0].subida, true);
  verdadero(!Number.isNaN(Date.parse(fotos[0].creada)), 'creada es una fecha');
});

prueba('borrarFoto quita la foto', async () => {
  await storage.guardarFoto(FOTO, new Blob(['a'], { type: 'image/webp' }));
  await storage.borrarFoto(FOTO);
  igual(await storage.obtenerFoto(FOTO), null);
  igualProfundo(await storage.listarFotos(), []);
});

prueba('guardarFoto no avisa de cambio local', async () => {
  const { avisos, dejar } = escucharCambios();
  try {
    await storage.guardarFoto(FOTO, new Blob(['a'], { type: 'image/webp' }));
    igual(avisos.length, 0);
  } finally {
    dejar();
  }
});

// ---------- Máximo de productos (endurecimiento-seguridad) ----------

// Escribe `n` registros válidos de golpe (bajas incluidas si `eliminados`), sin storage.js.
async function llenarDirecto(n, { eliminados = 0 } = {}) {
  await storage.listarProductos(); // crea la base de datos con su esquema
  const bd = await abrirDirecto();
  try {
    await new Promise((resolver, rechazar) => {
      const transaccion = bd.transaction('productos', 'readwrite');
      const almacen = transaccion.objectStore('productos');
      for (let i = 0; i < n; i += 1) {
        almacen.put({
          id: `relleno-${i}`, nombre: `Producto ${i}`, fechaCompra: null, fechaCaducidad: '2026-11-20',
          cantidad: 1, unidad: 'ud', categoria: 'Nevera', foto: { tipo: 'ninguna', valor: null }, notas: null,
          eliminado: i < eliminados, actualizado: '2026-11-10T10:00:00.000Z',
        });
      }
      transaccion.oncomplete = () => resolver();
      transaccion.onabort = () => rechazar(transaccion.error);
    });
  } finally {
    bd.close();
  }
}

async function contarDirecto() {
  return conAlmacenDirecto('readonly', (almacen) => almacen.count());
}

prueba('Alta con el máximo alcanzado', async () => {
  await llenarDirecto(2000, { eliminados: 5 });
  await rechaza(storage.crearProducto({ ...MINIMO }), storage.ErrorLimiteProductos);
  igual(await contarDirecto(), 2000, 'el número de productos no cambia');
});

prueba('alta con 1999 productos: se guarda', async () => {
  await llenarDirecto(1999);
  await storage.crearProducto({ ...MINIMO });
  igual(await contarDirecto(), 2000);
});

prueba('Edición con el máximo alcanzado', async () => {
  await llenarDirecto(2000);
  const editado = await storage.actualizarProducto('relleno-7', { cantidad: 3 });
  igual(editado.cantidad, 3);
  await storage.eliminarProducto('relleno-8');
  igual((await leerDirecto('relleno-8')).eliminado, true);
});

// ---------- Plazos aprendidos ----------

const TOFU = Object.freeze({ nombre: 'Tofu', sitio: 'Nevera', dias: 7, origen: 'tu' });

prueba('Plazo conservado', async () => {
  await storage.guardarPlazo(TOFU);
  storage.usarBaseDeDatos(BD_PRUEBAS); // como cerrar y volver a abrir la app
  const [p] = await storage.listarPlazos();
  igual(p.nombre, 'Tofu');
  igual(p.dias, 7);
});

prueba('el mismo nombre y sitio se actualiza', async () => {
  await storage.guardarPlazo(TOFU);
  await storage.guardarPlazo({ ...TOFU, nombre: 'tofus', dias: 9 });
  igualProfundo((await storage.listarPlazos()).map((p) => p.dias), [9]);
});

prueba('cambiar el sitio sustituye el plazo', async () => {
  const p = await storage.guardarPlazo(TOFU);
  await storage.guardarPlazo({ ...TOFU, sitio: 'Congelador', dias: 90 }, { sustituye: p.id });
  igualProfundo((await storage.listarPlazos()).map((x) => `${x.sitio} ${x.dias}`), ['Congelador 90']);
  igual((await storage.listarTodosLosPlazos()).length, 2, 'el anterior queda como baja');
});

prueba('Aviso al cambiar un plazo', async () => {
  const { avisos, dejar } = escucharCambios();
  try {
    const p = await storage.guardarPlazo(TOFU);
    igual(avisos.length, 1);
    await storage.borrarPlazo(p.id);
    igual(avisos.length, 2);
    igualProfundo(await storage.listarPlazos(), []);
    igual((await storage.listarTodosLosPlazos())[0].eliminado, true);
    await storage.guardarPlazosSincronizados([{ ...p, dias: 5, actualizado: '2099-01-01T00:00:00.000Z' }]);
    igual(avisos.length, 2, 'lo de Drive no avisa');
    igual((await storage.listarPlazos())[0].dias, 5);
  } finally {
    dejar();
  }
});

prueba('lo que llega de Drive no pisa un cambio más reciente', async () => {
  const p = await storage.guardarPlazo(TOFU);
  await storage.guardarPlazosSincronizados([{ ...p, dias: 2, actualizado: '2020-01-01T00:00:00.000Z' }]);
  igual((await storage.listarPlazos())[0].dias, 7);
});

prueba('las bajas purgadas se quitan', async () => {
  const p = await storage.guardarPlazo(TOFU);
  await storage.borrarPlazo(p.id);
  await storage.guardarPlazosSincronizados([], [p.id]);
  igualProfundo(await storage.listarTodosLosPlazos(), []);
});

prueba('Migrar desde la versión 2', async () => {
  storage.usarBaseDeDatos(BD_PRUEBAS);
  await new Promise((resolver, rechazar) => {
    const peticion = indexedDB.open(BD_PRUEBAS, 2);
    peticion.onupgradeneeded = () => {
      peticion.result.createObjectStore('productos', { keyPath: 'id' }).put({ ...remoto('v2-leche'), nombre: 'Leche' });
      peticion.result.createObjectStore('fotos', { keyPath: 'nombre' })
        .put({ nombre: FOTO, blob: new Blob(['x'], { type: 'image/webp' }), subida: true, creada: '2026-11-10T10:00:00.000Z' });
    };
    peticion.onsuccess = () => { peticion.result.close(); resolver(); };
    peticion.onerror = () => rechazar(peticion.error);
  });
  igualProfundo((await storage.listarProductos()).map((p) => p.nombre), ['Leche']);
  verdadero(await storage.obtenerFoto(FOTO), 'conserva la foto');
  await storage.guardarPlazo(TOFU);
  igual((await storage.listarPlazos()).length, 1);
});

prueba('Plazos al máximo en el dispositivo', async () => {
  const muchos = Array.from({ length: 499 }, (_, i) => ({
    ...TOFU, id: `n${i}|Nevera`, nombre: `n${i}`, eliminado: i < 5, actualizado: '2026-11-10T10:00:00.000Z',
  }));
  await storage.guardarPlazosSincronizados(muchos);
  await storage.guardarPlazo(TOFU);
  await rechaza(storage.guardarPlazo({ ...TOFU, nombre: 'Seitán' }), storage.ErrorLimitePlazos);
  await storage.guardarPlazo({ ...TOFU, dias: 8 });
  igual((await storage.listarTodosLosPlazos()).length, 500);
});

// ---------- Alta de varios productos (importar-ticket) ----------

prueba('Alta de varios', async () => {
  const { avisos, dejar } = escucharCambios();
  try {
    const creados = await storage.crearProductos([
      { ...MINIMO, nombre: 'Uno' }, { ...MINIMO, nombre: 'Dos' }, { ...MINIMO, nombre: 'Tres', tienda: 'Dia' },
    ]);
    igual(creados.length, 3);
    igualProfundo((await storage.listarProductos()).map((p) => p.nombre).sort(), ['Dos', 'Tres', 'Uno']);
    igual(avisos.length, 1, 'un único aviso');
  } finally {
    dejar();
  }
});

prueba('Uno no válido', async () => {
  await rechaza(storage.crearProductos([{ ...MINIMO, nombre: 'Uno' }, { ...MINIMO, nombre: '' }]), Error);
  igual((await storage.listarProductos()).length, 0);
  await llenarDirecto(1999);
  await rechaza(storage.crearProductos([{ ...MINIMO }, { ...MINIMO }]), storage.ErrorLimiteProductos);
  igual(await contarDirecto(), 1999);
});

// ---------- Lista de la compra (lista-compra) ----------

const compra = await import('../../src/js/compra.js').catch(() => ({}));
const ANA = Object.freeze({ email: 'ana@example.com' });
const articulo = (nombre, cambios = {}) => ({ ...compra.nuevoArticulo({ nombre }, ANA), ...cambios });

prueba('Lista conservada', async () => {
  await storage.guardarArticulo(articulo('Leche'));
  storage.usarBaseDeDatos(BD_PRUEBAS); // como cerrar y volver a abrir la app
  const lista = await storage.listarCompra();
  igualProfundo(lista.map((a) => a.nombre), ['Leche']);
  igual(lista[0].comprado, null);
});

prueba('Aviso al cambiar la lista', async () => {
  const { avisos, dejar } = escucharCambios();
  try {
    const leche = articulo('Leche');
    await storage.guardarArticulo(leche);
    igual(avisos.length, 1, 'alta');
    await storage.guardarArticulo(compra.comprar(leche));
    igual(avisos.length, 2, 'compra');
    await storage.borrarArticulos([leche.id]);
    igual(avisos.length, 3, 'baja');
    igualProfundo(await storage.listarCompra(), []);
    igual((await storage.listarTodaLaCompra())[0].eliminado, true, 'queda como baja');
    await storage.borrarArticulos([leche.id]);
    igual(avisos.length, 3, 'borrar lo ya borrado no avisa');
  } finally {
    dejar();
  }
});

prueba('guardarArticulo rechaza un artículo no válido', async () => {
  await rechaza(storage.guardarArticulo({ ...articulo('Leche'), nombre: '' }), ErrorValidacion);
  await rechaza(storage.guardarArticulo({ ...articulo('Leche'), id: 'x' }), ErrorValidacion);
  igualProfundo(await storage.listarTodaLaCompra(), []);
});

prueba('Vaciar es una sola escritura', async () => {
  const comprados = ['Pan', 'Café', 'Sal'].map((n) => compra.comprar(articulo(n)));
  const pendiente = articulo('Leche');
  for (const a of [...comprados, pendiente]) await storage.guardarArticulo(a);
  const { avisos, dejar } = escucharCambios();
  try {
    await storage.borrarArticulos(comprados.map((a) => a.id));
    igual(avisos.length, 1);
    igualProfundo((await storage.listarCompra()).map((a) => a.nombre), ['Leche']);
    igual((await storage.listarTodaLaCompra()).filter((a) => a.eliminado).length, 3);
  } finally {
    dejar();
  }
});

prueba('Guardado de la sincronización (compra)', async () => {
  const leche = articulo('Leche');
  await storage.guardarArticulo(leche);
  const { avisos, dejar } = escucharCambios();
  try {
    await storage.guardarCompraSincronizada([
      { ...leche, cantidad: '3', actualizado: '2099-01-01T00:00:00.000Z' }, articulo('Huevos'),
    ]);
    igual(avisos.length, 0);
    const lista = await storage.listarCompra();
    igual(lista.length, 2);
    igual(lista.find((a) => a.id === leche.id).cantidad, '3');
    await storage.guardarCompraSincronizada([{ ...leche, cantidad: '9', actualizado: '2020-01-01T00:00:00.000Z' }]);
    igual((await storage.listarCompra()).find((a) => a.id === leche.id).cantidad, '3', 'lo antiguo no pisa');
    await storage.borrarArticulos([leche.id]);
    await storage.guardarCompraSincronizada([], [leche.id]);
    igual((await storage.listarTodaLaCompra()).length, 1, 'la baja purgada se quita');
  } finally {
    dejar();
  }
});

prueba('Alta por encima del máximo (compra)', async () => {
  const muchos = Array.from({ length: 499 }, (_, i) => articulo(`n${i}`, { eliminado: i < 5 }));
  await storage.guardarCompraSincronizada(muchos);
  await storage.guardarArticulo(articulo('Leche'));
  await rechaza(storage.guardarArticulo(articulo('Huevos')), storage.ErrorLimiteCompra);
  // Cambiar uno que ya está sí se puede.
  await storage.guardarArticulo(compra.comprar(muchos[10]));
  igual((await storage.listarTodaLaCompra()).length, 500);
});

prueba('Migrar desde la versión 3', async () => {
  storage.usarBaseDeDatos(BD_PRUEBAS);
  await new Promise((resolver, rechazar) => {
    const peticion = indexedDB.open(BD_PRUEBAS, 3);
    peticion.onupgradeneeded = () => {
      peticion.result.createObjectStore('productos', { keyPath: 'id' }).put({ ...remoto('v3-leche'), nombre: 'Leche' });
      peticion.result.createObjectStore('fotos', { keyPath: 'nombre' })
        .put({ nombre: FOTO, blob: new Blob(['x'], { type: 'image/webp' }), subida: true, creada: '2026-11-10T10:00:00.000Z' });
      peticion.result.createObjectStore('plazos', { keyPath: 'id' })
        .put({ ...TOFU, id: 'tofu|Nevera', eliminado: false, actualizado: '2026-11-10T10:00:00.000Z' });
    };
    peticion.onsuccess = () => { peticion.result.close(); resolver(); };
    peticion.onerror = () => rechazar(peticion.error);
  });
  igualProfundo((await storage.listarProductos()).map((p) => p.nombre), ['Leche']);
  verdadero(await storage.obtenerFoto(FOTO), 'conserva la foto');
  igual((await storage.listarPlazos()).length, 1, 'conserva el plazo');
  await storage.guardarArticulo(articulo('Pan'));
  igual((await storage.listarCompra()).length, 1);
});

// ---------- Baja de varios productos (eliminar-varios) ----------

async function tresProductos() {
  const creados = [];
  for (const nombre of ['Leche', 'Pan', 'Queso']) creados.push(await storage.crearProducto({ ...MINIMO, nombre }));
  return creados;
}

prueba('Baja de varios a la vez', async () => {
  const [leche, pan] = await tresProductos();
  const { avisos, dejar } = escucharCambios();
  try {
    await storage.eliminarProductos([leche.id, pan.id]);
    igual(avisos.length, 1, 'un único aviso');
  } finally {
    dejar();
  }
  igualProfundo((await storage.listarProductos()).map((p) => p.nombre), ['Queso']);
  for (const antes of [leche, pan]) {
    const registro = await leerDirecto(antes.id);
    igual(registro.eliminado, true);
    verdadero(registro.actualizado > antes.actualizado, 'con un actualizado nuevo');
  }
});

prueba('Fallo a mitad de la baja', async () => {
  const productos = await tresProductos();
  const { avisos, dejar } = escucharCambios();
  const original = IDBObjectStore.prototype.put;
  let escrituras = 0;
  IDBObjectStore.prototype.put = function put(...args) {
    escrituras += 1;
    if (escrituras === 2) throw new Error('fallo simulado');
    return original.apply(this, args);
  };
  try {
    await rechaza(storage.eliminarProductos(productos.map((p) => p.id)), storage.ErrorAlmacenamiento);
    igual(escrituras, 2, 'falla en la segunda escritura');
    igual(avisos.length, 0);
  } finally {
    IDBObjectStore.prototype.put = original;
    dejar();
  }
  igual((await storage.listarProductos()).length, 3, 'no se elimina ninguno');
});

prueba('Productos ya eliminados', async () => {
  const [leche, pan] = await tresProductos();
  await storage.eliminarProducto(pan.id);
  const antes = await leerDirecto(pan.id);
  await storage.eliminarProductos([leche.id, pan.id, 'no-existe']);
  igualProfundo((await storage.listarProductos()).map((p) => p.nombre), ['Queso']);
  igualProfundo(await leerDirecto(pan.id), antes, 'conserva su actualizado');
  igual(await leerDirecto('no-existe'), undefined);
});

prueba('Nada que eliminar', async () => {
  const [leche] = await tresProductos();
  await storage.eliminarProducto(leche.id);
  const { avisos, dejar } = escucharCambios();
  try {
    await storage.eliminarProductos([leche.id]);
    await storage.eliminarProductos([]);
    igual(avisos.length, 0);
  } finally {
    dejar();
  }
  igual((await storage.listarProductos()).length, 2);
});
