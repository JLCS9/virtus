// Reglas del carrito de la tienda (puro, sin React ni navegador).
//
// Regla de producto (Álvaro, 24-nov-2026): en el carrito va O la Formación completa O cursos
// sueltos, nunca las dos cosas (la formación ya incluye los 7 cursos: sería pagar dos veces).
// Manda lo último que se añade:
//   · añadir la Formación completa quita los cursos sueltos;
//   · añadir un curso suelto quita la Formación completa.
// Lo quitado se devuelve para poder avisar.

export const ID_FORMACION = 'formacion';
export const esCursoSuelto = (id) => /^curso-\d+$/.test(String(id));

/** → { items, quitados: [ids], aviso: null | 'formacion' | 'sueltos' } */
export function agregarAlCarrito(items, productoId) {
  const prev = Array.isArray(items) ? items : [];
  if (prev.some((i) => i.productoId === productoId)) return { items: prev, quitados: [], aviso: null };

  let quedan = prev;
  let aviso = null;
  if (productoId === ID_FORMACION) {
    quedan = prev.filter((i) => !esCursoSuelto(i.productoId));
    if (quedan.length < prev.length) aviso = 'formacion';
  } else if (esCursoSuelto(productoId)) {
    quedan = prev.filter((i) => i.productoId !== ID_FORMACION);
    if (quedan.length < prev.length) aviso = 'sueltos';
  }
  const quitados = prev.filter((i) => !quedan.includes(i)).map((i) => i.productoId);
  return { items: [...quedan, { productoId, cantidad: 1 }], quitados, aviso };
}

/** Un carrito guardado de antes de la regla puede traer las dos cosas: se queda la formación. */
export function normalizarCarrito(items) {
  const lista = Array.isArray(items) ? items.filter((i) => i && i.productoId) : [];
  if (!lista.some((i) => i.productoId === ID_FORMACION)) return lista;
  return lista.filter((i) => !esCursoSuelto(i.productoId));
}
