// Pruebas de la pantalla Plazos aprendidos (src/js/plazos-aprendidos.js).
// Spec: learned-shelf-life, "Pantalla Plazos aprendidos".
import { prueba, antesDeCada, igual, igualProfundo, verdadero } from './runner.js';

const storage = await import('../../src/js/storage.js').catch(() => ({}));
const { crearPantallaPlazos } = await import('../../src/js/plazos-aprendidos.js').catch(() => ({}));

const BD_PRUEBAS = 'caducidades-pruebas';
const zona = document.createElement('div');
zona.style.cssText = 'position:absolute; left:-10000px; top:0; width:360px;';
document.body.append(zona);
zona.addEventListener('submit', (e) => e.preventDefault());

let confirmaciones;
let respuesta;

antesDeCada(async () => {
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  zona.replaceChildren();
  confirmaciones = [];
  respuesta = true;
  storage.usarBaseDeDatos(BD_PRUEBAS);
  await new Promise((resolver, rechazar) => {
    const p = indexedDB.deleteDatabase(BD_PRUEBAS);
    p.onsuccess = () => resolver();
    p.onerror = () => rechazar(p.error);
  });
});

async function montar(almacen = {}) {
  const pantalla = crearPantallaPlazos({
    almacen, confirmar: async (datos) => { confirmaciones.push(datos); return respuesta; },
  });
  zona.replaceChildren(pantalla.elemento);
  await pantalla.cargado;
  return pantalla.elemento;
}
const texto = (n) => n.textContent.replace(/\s+/g, ' ').trim();
const filas = (raiz) => [...raiz.querySelectorAll('.plazo-aprendido')];
const boton = (raiz, t) => [...raiz.querySelectorAll('button')].find((b) => b.textContent.trim() === t);
const dialogo = () => document.querySelector('dialog.dialogo-plazo');
const campo = (nombre) => dialogo().querySelector(`[name="${nombre}"]`);
const error = (nombre) => dialogo().querySelector(`#error-plazo-${nombre}`);
async function esperarA(condicion) {
  const limite = Date.now() + 2000;
  while (!condicion()) {
    if (Date.now() > limite) throw new Error('la condición no se cumplió a tiempo');
    await new Promise((r) => setTimeout(r, 10));
  }
}
const aprender = (nombre, sitio, dias, origen = 'tu') => storage.guardarPlazo({ nombre, sitio, dias, origen });
const guardados = async () => (await storage.listarPlazos()).map((p) => `${p.nombre}|${p.sitio}|${p.dias}|${p.origen}`);

// Cierra el diálogo pase lo que pase: abierto dejaría inerte la página.
function conDialogo(fn) {
  return async () => {
    try { await fn(); } finally { document.querySelectorAll('dialog').forEach((d) => { if (d.open) d.close(); d.remove(); }); }
  };
}

prueba('Lista ordenada', async () => {
  await aprender('Tofu', 'Nevera', 7);
  await aprender('Ñoquis', 'Nevera', 7);
  await aprender('Hummus', 'Nevera', 1, 'claude');
  const raiz = await montar();
  igualProfundo(filas(raiz).map(texto), ['Hummus Nevera · 1 día · Claude', 'Ñoquis Nevera · 7 días · Tú', 'Tofu Nevera · 7 días · Tú']);
});

prueba('Sin plazos', async () => {
  const raiz = await montar();
  verdadero(texto(raiz).includes('Aún no hay plazos aprendidos'));
  verdadero(boton(raiz, 'Añadir plazo'));
  verdadero(!/\b(false|null|undefined)\b/.test(texto(raiz)));
});

prueba('Textos como texto', async () => {
  await aprender('<b>Tofu</b>', 'Nevera', 7);
  const raiz = await montar();
  verdadero(texto(raiz).includes('<b>Tofu</b>'));
  igual(raiz.querySelector('b'), null);
});

prueba('Añadir un plazo', conDialogo(async () => {
  const raiz = await montar();
  boton(raiz, 'Añadir plazo').click();
  verdadero(dialogo().open);
  campo('nombre').value = 'Salmón ahumado';
  campo('sitio').value = 'Nevera';
  campo('dias').value = '7';
  boton(dialogo(), 'Guardar').click();
  await esperarA(() => filas(raiz).length === 1);
  igualProfundo(await guardados(), ['Salmón ahumado|Nevera|7|tu']);
  igual(dialogo(), null, 'se cierra');
}));

prueba('añadir uno que ya existe lo actualiza', conDialogo(async () => {
  await aprender('Tofu', 'Nevera', 7);
  const raiz = await montar();
  boton(raiz, 'Añadir plazo').click();
  campo('nombre').value = 'tofus';
  campo('dias').value = '9';
  boton(dialogo(), 'Guardar').click();
  await esperarA(() => dialogo() === null);
  igualProfundo(await guardados(), ['tofus|Nevera|9|tu']);
}));

prueba('Editar un plazo', conDialogo(async () => {
  await aprender('Tofu', 'Nevera', 7, 'claude');
  const raiz = await montar();
  filas(raiz)[0].click();
  igual(campo('nombre'), null, 'el nombre no se edita');
  igual(campo('dias').value, '7');
  campo('sitio').value = 'Congelador';
  campo('dias').value = '90';
  boton(dialogo(), 'Guardar').click();
  await esperarA(() => texto(raiz).includes('Congelador'));
  igualProfundo(await guardados(), ['Tofu|Congelador|90|tu']);
}));

prueba('Borrar un plazo', conDialogo(async () => {
  await aprender('Tofu', 'Nevera', 7);
  const raiz = await montar();
  filas(raiz)[0].click();
  respuesta = false;
  boton(dialogo(), 'Borrar').click();
  await esperarA(() => confirmaciones.length === 1);
  igual((await guardados()).length, 1, 'sin confirmar no se borra');
  respuesta = true;
  boton(dialogo(), 'Borrar').click();
  await esperarA(() => filas(raiz).length === 0);
  igualProfundo(await guardados(), []);
}));

prueba('Datos incorrectos', conDialogo(async () => {
  const raiz = await montar();
  boton(raiz, 'Añadir plazo').click();
  campo('dias').value = '0';
  boton(dialogo(), 'Guardar').click();
  await esperarA(() => !error('dias').hidden);
  igual(error('nombre').textContent, 'El nombre es obligatorio');
  igual(error('dias').textContent, 'Los días deben ser un número entero de 1 a 1095');
  igual(campo('dias').value, '0', 'lo escrito sigue ahí');
  igual(document.activeElement, campo('nombre'));
  for (const malo of ['2,5', '7 días', '1e2', '1096', '']) {
    campo('nombre').value = 'Tofu';
    campo('dias').value = malo;
    boton(dialogo(), 'Guardar').click();
    igual(error('dias').hidden, false, malo);
  }
  igualProfundo(await guardados(), []);
}));

prueba('Cancelar no guarda', conDialogo(async () => {
  const raiz = await montar();
  boton(raiz, 'Añadir plazo').click();
  campo('nombre').value = 'Tofu';
  campo('dias').value = '7';
  boton(dialogo(), 'Cancelar').click();
  igual(dialogo(), null);
  igualProfundo(await guardados(), []);
}));

prueba('Plazos al máximo al añadir', conDialogo(async () => {
  const raiz = await montar({ guardarPlazo: async () => { throw new storage.ErrorLimitePlazos(); } });
  boton(raiz, 'Añadir plazo').click();
  campo('nombre').value = 'Tofu';
  campo('dias').value = '7';
  boton(dialogo(), 'Guardar').click();
  await esperarA(() => texto(dialogo()).includes('Has llegado al máximo de 500 plazos'));
  igual(campo('nombre').value, 'Tofu');
}));

prueba('Error al cargar los plazos', async () => {
  let falla = true;
  const raiz = await montar({ listarPlazos: async () => { if (falla) throw new Error('fallo'); return []; } });
  verdadero(texto(raiz).includes('No se pudieron cargar los plazos'));
  falla = false;
  boton(raiz, 'Reintentar').click();
  await esperarA(() => texto(raiz).includes('Aún no hay plazos aprendidos'));
});
