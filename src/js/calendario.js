// Días y semanas de la página Hoy: lógica pura. Spec: today-page. Los días se cuentan desde
// hoy (0 es hoy) con diasRestantes y sumarPlazo, que trabajan en UTC: el cambio de hora no
// influye. Los productos ya caducados quedan siempre fuera.

import { diasRestantes, fechaLocal, nivelUrgencia, ordenarPorCaducidad, sumarPlazo } from './productos.js';
import { formatearFechaCorta } from './formato.js';

export const DIAS_SEMANA = 7;

const INICIALES = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const NOMBRES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

const fechaA = (hoy, dias) => sumarPlazo(fechaLocal(hoy), { dias });
const indiceDia = (fecha) => new Date(`${fecha}T00:00:00Z`).getUTCDay();
const productosTexto = (n) => (n === 0 ? 'nada caduca' : `${n} ${n === 1 ? 'producto' : 'productos'}`);

export function diaDeLaSemana(fecha) {
  return NOMBRES[indiceDia(fecha)];
}

// '2026-12-28' → 'lunes 28 dic', con el año si no es el de `hoy`.
export function fechaConDia(fecha, hoy) {
  return `${diaDeLaSemana(fecha)} ${formatearFechaCorta(fecha, hoy)}`;
}

// Los 7 días de la semana `semana` (0 es la que empieza hoy).
export function semanaDesde(productos, hoy, semana) {
  const cuentas = new Map();
  for (const { eliminado, fechaCaducidad } of productos) {
    if (!eliminado) cuentas.set(fechaCaducidad, (cuentas.get(fechaCaducidad) ?? 0) + 1);
  }
  return Array.from({ length: DIAS_SEMANA }, (_, i) => {
    const dias = semana * DIAS_SEMANA + i;
    const fecha = fechaA(hoy, dias);
    const [, mes, numero] = fecha.split('-').map(Number);
    const cuenta = cuentas.get(fecha) ?? 0;
    return {
      dias,
      fecha,
      numero,
      inicial: INICIALES[indiceDia(fecha)],
      cuenta,
      nivel: nivelUrgencia(dias),
      etiqueta: `${diaDeLaSemana(fecha)}, ${numero} de ${MESES[mes - 1]}: ${productosTexto(cuenta)}`,
    };
  });
}

export function tituloSemana(hoy, semana) {
  if (semana === 0) return `Próximos ${DIAS_SEMANA} días`;
  const inicio = semana * DIAS_SEMANA;
  const corta = (dias) => formatearFechaCorta(fechaA(hoy, dias), hoy);
  // El título es un tramo de 7 días: el año sobra aunque termine en el siguiente.
  const sinAnio = (texto) => texto.replace(/ \d{4}$/, '');
  return `Del ${sinAnio(corta(inicio))} al ${sinAnio(corta(inicio + DIAS_SEMANA - 1))}`;
}

// [{ dias, fecha, productos }] de los días `desde`..`hasta` en los que caduca algo, en orden.
export function gruposPorDia(productos, hoy, desde, hasta) {
  const grupos = new Map();
  for (const producto of ordenarPorCaducidad(productos.filter((p) => !p.eliminado))) {
    const dias = diasRestantes(producto.fechaCaducidad, hoy);
    if (dias < Math.max(0, desde) || dias > hasta) continue;
    if (!grupos.has(dias)) grupos.set(dias, { dias, fecha: producto.fechaCaducidad, productos: [] });
    grupos.get(dias).productos.push(producto);
  }
  return [...grupos.values()];
}

// Lo primero que caduca después del día `despuesDe` (y no antes de hoy), o null.
export function siguienteProducto(productos, hoy, despuesDe) {
  return ordenarPorCaducidad(productos.filter((p) => !p.eliminado))
    .find((p) => diasRestantes(p.fechaCaducidad, hoy) > Math.max(-1, despuesDe)) ?? null;
}
