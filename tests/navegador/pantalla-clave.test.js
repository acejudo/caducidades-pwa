// Pruebas de la pantalla Clave de Claude (src/js/pantalla-clave.js).
// Spec: claude-client ("Guardar la clave", "Borrar la clave" y "Probar la clave").
import { prueba, antesDeCada, igual, verdadero } from './runner.js';

const { crearPantallaClave } = await import('../../src/js/pantalla-clave.js').catch(() => ({}));
const { ErrorClaude } = await import('../../src/js/claude.js').catch(() => ({}));

const CLAVE = `sk-ant-api03-${'k'.repeat(40)}`;
const zona = document.createElement('div');
zona.style.cssText = 'position:absolute; left:-10000px; top:0; width:360px;';
document.body.append(zona);
zona.addEventListener('submit', (e) => e.preventDefault());

let guardada;
let recordar;
let pruebas;
let respuestaPrueba;
let confirmaciones;
let respuesta;

function claveFalsa() {
  return {
    leer: () => guardada,
    guardar: (v) => {
      const limpia = String(v).trim();
      if (!/^sk-ant-\S+$/.test(limpia)) throw new Error('formato');
      guardada = limpia;
      return { recordada: recordar };
    },
    borrar: () => { guardada = null; },
  };
}

antesDeCada(() => {
  zona.replaceChildren();
  guardada = null;
  recordar = true;
  pruebas = 0;
  respuestaPrueba = () => Promise.resolve();
  confirmaciones = [];
  respuesta = true;
});

function montar() {
  const { elemento } = crearPantallaClave({
    clave: claveFalsa(),
    cliente: { probar: () => { pruebas += 1; return respuestaPrueba(); } },
    confirmar: async (d) => { confirmaciones.push(d); return respuesta; },
  });
  zona.replaceChildren(elemento);
  return elemento;
}
const texto = (n) => n.textContent.replace(/\s+/g, ' ').trim();
const boton = (raiz, t) => [...raiz.querySelectorAll('button')].find((b) => b.textContent.trim() === t) ?? null;
const campo = (raiz) => raiz.querySelector('input[name="clave"]');
async function esperarA(condicion) {
  const limite = Date.now() + 2000;
  while (!condicion()) {
    if (Date.now() > limite) throw new Error('la condición no se cumplió a tiempo');
    await new Promise((r) => setTimeout(r, 10));
  }
}
function guardarClave(raiz, valor) {
  campo(raiz).value = valor;
  boton(raiz, 'Guardar clave').click();
}

prueba('pantalla sin clave', async () => {
  const raiz = montar();
  igual(campo(raiz).type, 'password');
  igual(campo(raiz).getAttribute('autocomplete'), 'off');
  verdadero(raiz.querySelector('label[for="campo-clave"]'), 'campo con etiqueta');
  igual(boton(raiz, 'Probar clave'), null);
  igual(boton(raiz, 'Borrar clave'), null);
  verdadero(texto(raiz).includes('No hay ninguna clave guardada'));
  verdadero(!/\b(false|null|undefined)\b/.test(texto(raiz)));
});

prueba('Guardar una clave', async () => {
  const raiz = montar();
  guardarClave(raiz, `  ${CLAVE}  `);
  igual(guardada, CLAVE);
  igual(campo(raiz).value, '');
  verdadero(texto(raiz).includes('Hay una clave guardada en este dispositivo'));
  verdadero(boton(raiz, 'Probar clave') && boton(raiz, 'Borrar clave'));
});

prueba('Clave con formato incorrecto', async () => {
  guardada = CLAVE;
  const raiz = montar();
  for (const mala of ['', 'hola', 'sk-ant- con espacio']) {
    guardarClave(raiz, mala);
    verdadero(texto(raiz).includes('La clave no tiene el formato esperado'), mala);
    igual(campo(raiz).value, mala);
    igual(campo(raiz).getAttribute('aria-invalid'), 'true');
  }
  igual(guardada, CLAVE);
});

prueba('Clave no mostrada', async () => {
  guardada = CLAVE;
  const raiz = montar();
  verdadero(!raiz.outerHTML.includes(CLAVE));
  igual(campo(raiz).value, '');
});

prueba('Sin almacenamiento para la clave', async () => {
  recordar = false;
  const raiz = montar();
  guardarClave(raiz, CLAVE);
  verdadero(texto(raiz).includes('La clave no se podrá recordar al cerrar la app'));
});

prueba('Borrar confirmado', async () => {
  guardada = CLAVE;
  const raiz = montar();
  boton(raiz, 'Borrar clave').click();
  await esperarA(() => guardada === null);
  igual(confirmaciones[0].peligro, true);
  igual(boton(raiz, 'Probar clave'), null);
  igual(boton(raiz, 'Borrar clave'), null);
});

prueba('Borrar cancelado', async () => {
  guardada = CLAVE;
  respuesta = false;
  const raiz = montar();
  boton(raiz, 'Borrar clave').click();
  await esperarA(() => confirmaciones.length === 1);
  await new Promise((r) => setTimeout(r, 20));
  igual(guardada, CLAVE);
});

prueba('Clave que funciona', async () => {
  guardada = CLAVE;
  const raiz = montar();
  boton(raiz, 'Probar clave').click();
  await esperarA(() => texto(raiz).includes('La clave funciona'));
});

prueba('la prueba muestra el error', async () => {
  guardada = CLAVE;
  respuestaPrueba = () => Promise.reject(new ErrorClaude('saldo'));
  const raiz = montar();
  boton(raiz, 'Probar clave').click();
  await esperarA(() => texto(raiz).includes('Se ha acabado el saldo o el límite de gasto de la clave.'));
  respuestaPrueba = () => Promise.reject(new Error('raro'));
  boton(raiz, 'Probar clave').click();
  await esperarA(() => texto(raiz).includes('Claude no pudo atender la petición.'));
});

prueba('Doble pulsación', async () => {
  guardada = CLAVE;
  let terminar;
  respuestaPrueba = () => new Promise((r) => { terminar = r; });
  const raiz = montar();
  const probar = boton(raiz, 'Probar clave');
  probar.click();
  igual(probar.textContent, 'Probando…');
  igual(probar.disabled, true);
  probar.click();
  igual(pruebas, 1);
  terminar();
  await esperarA(() => texto(raiz).includes('La clave funciona'));
  igual(boton(raiz, 'Probar clave').disabled, false);
});

prueba('Abrir la pantalla', async () => {
  guardada = CLAVE;
  const raiz = montar();
  guardarClave(raiz, CLAVE);
  await new Promise((r) => setTimeout(r, 20));
  igual(pruebas, 0);
});
