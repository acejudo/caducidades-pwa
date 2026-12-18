// Selección de varios productos en el Listado: lógica pura sobre un Set de ids.
// Spec: product-list ("Modo selección"). Cada función devuelve un Set nuevo y no modifica
// el que recibe.

export function alternar(seleccion, id) {
  const nueva = new Set(seleccion);
  if (!nueva.delete(id)) nueva.add(id);
  return nueva;
}

// Un grupo vacío no cuenta como completo.
export function grupoCompleto(seleccion, ids) {
  return ids.length > 0 && ids.every((id) => seleccion.has(id));
}

// Marca todo el grupo o, si ya lo estaba entero, lo desmarca. El resto no cambia.
export function alternarGrupo(seleccion, ids) {
  const nueva = new Set(seleccion);
  const completo = grupoCompleto(seleccion, ids);
  for (const id of ids) {
    if (completo) nueva.delete(id);
    else nueva.add(id);
  }
  return nueva;
}

// Quita de la selección lo que no está a la vista.
export function soloVisibles(seleccion, idsVisibles) {
  return new Set(idsVisibles.filter((id) => seleccion.has(id)));
}
