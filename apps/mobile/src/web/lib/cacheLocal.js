// «Vaciar caché y recargar» (Perfil → Configuración, solo el equipo). Antes hacía localStorage.clear(), que también
// borraba la sesión de Supabase (te echaba al login), el «Volver a mi cuenta» de las cuentas de demo y el progreso de
// las lecciones sueltas (vl-formacion:…, que solo vive en el navegador). Ahora borra solo lo que es caché.
// Puro: recibe la lista de claves y devuelve las que se borran (lo prueba cacheLocal.test.js).

/** Claves que NUNCA se borran: sesión de Supabase, vuelta a la cuenta del equipo y progreso que solo está aquí. */
const CONSERVAR = [/^sb-/, /^vl-cuenta-original$/, /^vl-formacion:/, /^vl-ver-como$/];

export const esConservable = (clave) => CONSERVAR.some((re) => re.test(clave));

/** De todas las claves de un almacén, las que se pueden borrar. */
export const clavesABorrar = (claves) => (claves ?? []).filter((c) => typeof c === 'string' && !esConservable(c));

/** Borra la caché de un Storage (localStorage o sessionStorage) sin tocar lo conservable. Devuelve cuántas borró. */
export function vaciarAlmacen(almacen) {
  if (!almacen) return 0;
  const claves = [];
  for (let i = 0; i < almacen.length; i++) claves.push(almacen.key(i));
  const borrar = clavesABorrar(claves);
  borrar.forEach((c) => almacen.removeItem(c));
  return borrar.length;
}
