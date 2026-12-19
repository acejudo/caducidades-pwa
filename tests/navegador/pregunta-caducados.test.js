// Pruebas de la pregunta por los caducados (src/js/pregunta-caducados.js): lo conservado en
// este móvil y el bloque de la página Hoy. Spec: expiry-alerts.
import { prueba, antesDeCada, igual, igualProfundo, verdadero } from './runner.js';

const modulo = await import('../../src/js/pregunta-caducados.js').catch((error) => {
  console.error('No se pudo cargar pregunta-caducados.js', error);
  return {};
});

const CLAVE = 'caducidades-pruebas.conservados';
const HOY = new Date(2026, 11, 19, 10, 0); // 19 dic 2026
const MANANA = new Date(2026, 11, 20, 8, 0);

const zona = document.createElement('div');
zona.style.cssText = 'position:absolute; left:-10000px; top:0; width:360px;';
document.body.append(zona);

// Los ids de los productos tienen forma de UUID: uno fijo por número.
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const producto = (n, nombre, fechaCaducidad) => ({ id: id(n), nombre, fechaCaducidad, categoria: 'Nevera', foto: { tipo: 'ninguna', valor: null }, eliminado: false });
const YOGUR = producto(1, 'Yogur', '2026-12-15');
const LECHE = producto(2, 'Leche', '2026-12-17');
const JAMON = producto(3, 'Jamón', '2026-12-18');
const PAN_HOY = producto(4, 'Pan', '2026-12-19');
const TRES = [JAMON, PAN_HOY, YOGUR, LECHE]; // sin ordenar
const doce = () => Array.from({ length: 12 }, (_, i) => producto(i + 1, `P${i + 1}`, `2026-12-${String(i + 1).padStart(2, '0')}`));

const memoria = (opciones = {}) => modulo.memoriaConservados({ clave: CLAVE, ...opciones });

let confirmaciones;
let eliminados;
let avisos;
let respuesta;

antesDeCada(() => {
  window.localStorage.removeItem(CLAVE);
  zona.replaceChildren();
  confirmaciones = [];
  eliminados = [];
  avisos = [];
  respuesta = true;
});

// Monta la pregunta como lo hace Hoy: al eliminar, quita los productos y la actualiza.
function montar(productos, opciones = {}) {
  zona.replaceChildren();
  let lista = productos;
  const pregunta = modulo.crearPreguntaCaducados({
    conservados: memoria(),
    confirmar: async (datos) => { confirmaciones.push(datos); return respuesta; },
    eliminar: async (ids) => { eliminados.push(ids); },
    avisar: (texto) => avisos.push(texto),
    alEliminar: (ids) => {
      lista = lista.filter((p) => !ids.includes(p.id));
      pregunta.actualizar(lista, HOY);
    },
    ...opciones,
  });
  zona.append(pregunta.elemento);
  pregunta.actualizar(productos, HOY);
  return pregunta;
}

const $ = (selector) => zona.querySelector(selector);
const visible = (nodo) => Boolean(nodo && nodo.getClientRects().length > 0);
const bloque = () => $('.pregunta__bloque');
const linea = () => $('.pregunta__conservados');
const titulo = () => $('.pregunta__titulo')?.textContent.trim();
const casillas = () => [...zona.querySelectorAll('[role="checkbox"]')];
const nombres = () => casillas().map((c) => c.querySelector('.pregunta__nombre').textContent);
const marcados = () => casillas().filter((c) => c.getAttribute('aria-checked') === 'true').map((c) => c.querySelector('.pregunta__nombre').textContent);
const casilla = (nombre) => casillas().find((c) => c.querySelector('.pregunta__nombre').textContent === nombre);
const boton = (texto) => [...zona.querySelectorAll('button')].find((b) => visible(b) && b.textContent.trim().startsWith(texto));
const turno = () => new Promise((r) => setTimeout(r, 0));

function sinTextoSuelto() {
  verdadero(!/\b(false|null|undefined)\b/.test(zona.textContent), 'texto false/null/undefined');
}

// ---------- Lo conservado ----------

prueba('Reabrir el mismo día', () => {
  memoria().guardar([YOGUR.id, LECHE.id], HOY);
  igualProfundo([...memoria().leer(new Date(2026, 11, 19, 23, 59))], [YOGUR.id, LECHE.id]);
  montar([YOGUR, LECHE]);
  igual(visible(bloque()), false, 'no vuelve a preguntar');
});

prueba('Preguntar al día siguiente', () => {
  memoria().guardar([YOGUR.id, LECHE.id, JAMON.id], HOY);
  igual(memoria().leer(MANANA).size, 0);
  const pregunta = montar([YOGUR, LECHE, JAMON]);
  pregunta.actualizar([YOGUR, LECHE, JAMON], MANANA);
  igual(visible(bloque()), true);
  igualProfundo(marcados(), ['Yogur', 'Leche', 'Jamón']);
});

prueba('Conservar con el almacenamiento bloqueado', () => {
  const bloqueada = memoria({ almacenamiento: () => { throw new DOMException('bloqueado', 'SecurityError'); } });
  igual(bloqueada.leer(HOY).size, 0);
  const pregunta = montar([YOGUR], { conservados: bloqueada });
  boton('Los conservo').click();
  igual(visible(bloque()), false);
  pregunta.actualizar([YOGUR], HOY);
  igual(visible(bloque()), false, 'vale mientras la app esté abierta');
});

prueba('lo conservado que no se entiende cuenta como vacío', () => {
  for (const valor of ['{roto', '"x"', 'null', '{"fecha":"2026-12-19"}', '{"fecha":"2026-12-19","ids":"a"}', '{"fecha":"2026-12-19","ids":[1,null,"../x"]}']) {
    window.localStorage.setItem(CLAVE, valor);
    igual(memoria().leer(HOY).size, 0, valor);
  }
});

// ---------- La pregunta ----------

prueba('Tres caducados', () => {
  montar(TRES);
  igual(titulo(), '3 caducados. ¿Los eliminamos?');
  igualProfundo(nombres(), ['Yogur', 'Leche', 'Jamón'], 'los más antiguos primero, sin el de hoy');
  igualProfundo(marcados(), ['Yogur', 'Leche', 'Jamón']);
  verdadero(casilla('Yogur').textContent.includes('Hace 4 días'));
  verdadero(casilla('Yogur').querySelector('svg'), 'con su foto o el icono');
  verdadero(boton('Eliminar (3)'));
  igual(boton('Ver los'), undefined);
  sinTextoSuelto();
});

prueba('Un solo caducado', () => {
  montar([YOGUR]);
  igual(titulo(), '1 producto caducado. ¿Lo eliminamos?');
});

prueba('Caduca hoy', () => {
  montar([PAN_HOY]);
  igual(visible(bloque()), false);
  igual(visible(linea()), false);
});

prueba('sin productos que mostrar, la pregunta se oculta', () => {
  const pregunta = montar(TRES);
  pregunta.actualizar(null, HOY);
  igual(visible(bloque()), false);
  igual(visible(linea()), false);
});

prueba('Desmarcar un caducado', () => {
  montar(TRES);
  const leche = casilla('Leche');
  leche.focus();
  leche.click();
  igual(leche.getAttribute('aria-checked'), 'false');
  igual(document.activeElement, leche, 'no pierde el foco');
  verdadero(boton('Eliminar (2)'));
  leche.click();
  verdadero(boton('Eliminar (3)'), 'tocarlo otra vez lo marca');
});

prueba('Ningún caducado marcado', () => {
  montar(TRES);
  casillas().forEach((c) => c.click());
  igual(boton('Eliminar (0)').disabled, true);
  igual(boton('Los conservo').disabled, false);
});

prueba('Doce caducados', () => {
  montar(doce());
  igual(titulo(), '12 caducados. ¿Los eliminamos?');
  igualProfundo(nombres(), ['P1', 'P2', 'P3', 'P4']);
  verdadero(boton('Ver los 8 demás'));
  verdadero(boton('Eliminar (4)'));
});

prueba('Ver los demás: uno solo', () => {
  montar(doce().slice(0, 5));
  verdadero(boton('Ver 1 más'));
});

prueba('Ver los demás', () => {
  montar(doce());
  casilla('P2').click();
  boton('Ver los 8 demás').click();
  igual(casillas().length, 12);
  igual(casilla('P2').getAttribute('aria-checked'), 'false');
  verdadero(boton('Eliminar (11)'));
  igual(boton('Ver los'), undefined);
  igual(document.activeElement, casilla('P5'), 'el foco sigue en el primero que aparece');
});

// ---------- Conservar ----------

prueba('Conservar todos', () => {
  montar(TRES);
  boton('Los conservo').click();
  igual(visible(bloque()), false);
  verdadero(linea().textContent.includes('3 caducados conservados. Mañana vuelvo a preguntar.'));
  igualProfundo(eliminados, []);
  igual(document.activeElement, boton('Revisar'));
  sinTextoSuelto();
});

prueba('Los conservo vale también para los que no se ven', () => {
  montar(doce());
  boton('Los conservo').click();
  verdadero(linea().textContent.includes('12 caducados conservados.'));
});

prueba('Conservar no cambia los productos', () => {
  const copia = JSON.stringify(TRES);
  montar(TRES);
  boton('Los conservo').click();
  igual(JSON.stringify(TRES), copia);
  igualProfundo(eliminados, []);
});

prueba('Revisar lo conservado', () => {
  montar(TRES);
  casilla('Leche').click();
  boton('Los conservo').click();
  boton('Revisar').click();
  igual(visible(linea()), false);
  igualProfundo(marcados(), ['Yogur', 'Leche', 'Jamón']);
  igual(document.activeElement, $('.pregunta__titulo'));
});

prueba('Otro caducado el mismo día', () => {
  const pregunta = montar([YOGUR, LECHE]);
  boton('Los conservo').click();
  pregunta.actualizar([YOGUR, LECHE, JAMON], HOY);
  igualProfundo(marcados(), ['Jamón']);
  boton('Los conservo').click();
  verdadero(linea().textContent.includes('3 caducados conservados.'), 'los otros seguían conservados');
});

// ---------- Eliminar ----------

prueba('Eliminar los caducados marcados', async () => {
  montar(TRES);
  casilla('Leche').click();
  boton('Eliminar (2)').click();
  await turno();
  igual(confirmaciones.length, 1);
  igual(confirmaciones[0].titulo, '¿Eliminar 2 productos?');
  igual(confirmaciones[0].peligro, true);
  igualProfundo(eliminados, [[YOGUR.id, JAMON.id]]);
  verdadero(linea().textContent.includes('1 caducado conservado. Mañana vuelvo a preguntar.'));
  igualProfundo([...memoria().leer(HOY)], [LECHE.id]);
  igual(document.activeElement, boton('Revisar'));
});

prueba('Confirmar uno solo', async () => {
  montar(TRES);
  casilla('Leche').click();
  casilla('Jamón').click();
  boton('Eliminar (1)').click();
  await turno();
  igual(confirmaciones[0].titulo, '¿Eliminar «Yogur»?');
  igualProfundo(avisos, ['Producto eliminado']);
});

prueba('Cancelar la eliminación de caducados', async () => {
  respuesta = false;
  montar(TRES);
  casilla('Leche').click();
  boton('Eliminar (2)').click();
  await turno();
  igualProfundo(eliminados, []);
  igualProfundo(marcados(), ['Yogur', 'Jamón']);
  igual(memoria().leer(HOY).size, 0, 'nada conservado');
});

prueba('Fallo al eliminar los caducados', async () => {
  let falla = true;
  montar(TRES, { eliminar: async (ids) => { if (falla) throw new Error('roto'); eliminados.push(ids); } });
  casilla('Leche').click();
  boton('Eliminar (2)').click();
  await turno();
  const error = $('[role="alert"]');
  igual(visible(error), true);
  igual(error.textContent, 'No se pudieron eliminar los productos. Inténtalo de nuevo.');
  igualProfundo(marcados(), ['Yogur', 'Jamón']);
  igual(memoria().leer(HOY).size, 0);
  igualProfundo(avisos, []);
  falla = false;
  boton('Eliminar (2)').click();
  await turno();
  igual(eliminados.length, 1, 'se puede reintentar');
  igual(visible(error), false);
});

prueba('Eliminar solo los visibles', async () => {
  montar(doce());
  casilla('P2').click();
  boton('Eliminar (3)').click();
  await turno();
  igualProfundo(eliminados, [[id(1), id(3), id(4)]]);
  igual(titulo(), '8 caducados. ¿Los eliminamos?', 'P2 queda conservado');
  igualProfundo(marcados(), ['P5', 'P6', 'P7', 'P8']);
  igual(document.activeElement, $('.pregunta__titulo'));
});

prueba('Eliminar caducados desde Hoy', async () => {
  let terminado = 0;
  montar(TRES, { alTerminar: () => { terminado += 1; } });
  boton('Eliminar (3)').click();
  await turno();
  igualProfundo(avisos, ['3 productos eliminados']);
  igual(visible(bloque()), false);
  igual(visible(linea()), false);
  igual(terminado, 1, 'sin nada que enfocar aquí, lo decide la página');
});

prueba('un segundo toque no repite la eliminación', async () => {
  let soltar;
  montar(TRES, { eliminar: (ids) => { eliminados.push(ids); return new Promise((r) => { soltar = r; }); } });
  const eliminar = boton('Eliminar (3)');
  eliminar.click();
  eliminar.click();
  await turno();
  eliminar.click();
  casilla('Leche').click();
  boton('Los conservo').click();
  igual(confirmaciones.length, 1);
  igual(eliminados.length, 1);
  igual(casilla('Leche').getAttribute('aria-checked'), 'true', 'no responde mientras se elimina');
  igual(visible(bloque()), true);
  soltar();
  await turno();
  igual(visible(bloque()), false);
});

prueba('lo que llega durante la confirmación no se elimina', async () => {
  let responder;
  const pregunta = montar([YOGUR, LECHE], { confirmar: () => new Promise((r) => { responder = r; }), alEliminar: () => pregunta.actualizar([JAMON], HOY) });
  boton('Eliminar (2)').click();
  pregunta.actualizar([YOGUR, LECHE, JAMON], HOY);
  igualProfundo(nombres(), ['Yogur', 'Leche'], 'no cambia bajo la confirmación');
  responder(true);
  await turno();
  igualProfundo(eliminados, [[YOGUR.id, LECHE.id]]);
  igualProfundo(marcados(), ['Jamón']);
});

prueba('lo que llega durante una confirmación cancelada aparece después', async () => {
  let responder;
  const pregunta = montar([YOGUR], { confirmar: () => new Promise((r) => { responder = r; }) });
  boton('Eliminar (1)').click();
  pregunta.actualizar([YOGUR, LECHE], HOY);
  responder(false);
  await turno();
  igualProfundo(marcados(), ['Yogur', 'Leche']);
});
