// MODELO DE PRECIOS de Virtuous Leadership (Álvaro, 25-nov-2026). Lógica pura, sin React ni red.
//
//   Formación completa (los 7 cursos) ...... 299 € pago único
//     · con la suscripción de la app ........ 199 € (descuento de suscriptor; no se anuncia antes: primero se
//                                             compra la app y luego se le avisa de que tiene la formación a 199 €)
//   App (capa de pago: retos, hábitos…) ..... 8,99 €/mes
//     · pago anual ........................... 6,99 €/mes (2 € menos al mes) → 83,88 € al año
//   Curso suelto (con su cuaderno) .......... 49,99 €
//
// Lo que da cada compra (llaves de acceso, ver lib/accesos.js):
//   · Formación completa → plataforma, formación y los 7 cursos.
//   · Curso suelto       → plataforma, formación y ese curso (+ la capa gratuita de la app).
//   · App                → plataforma y la capa de pago de la app.
// La capa GRATUITA de la app (plan de crecimiento personal y mapear tu entorno) es para cualquier cuenta con
// plataforma; la de PAGO (retos, hábitos, el trabajo diario) necesita la suscripción.
//
// Los precios de catálogo los manda el panel de Admin (tienda_productos, que la web aplica con tienda/catalogo.js).
// Aquí solo queda lo que el catálogo no expresa: el precio de suscriptor de la formación (199 €), que también aplica
// la base de datos al crear el pedido (_precio_para).

export const PRECIOS = {
  formacion: 299,
  formacionConApp: 199,
  appMes: 8.99,
  appAnualPorMes: 6.99,
  curso: 49.99,
};

export const precioAppAnual = () => Math.round(PRECIOS.appAnualPorMes * 12 * 100) / 100;

/** ¿Tiene la suscripción de la app? Por sus llaves (mis_accesos → productos). */
export const tieneApp = (productos) => Array.isArray(productos) && productos.includes('app');

/**
 * Precio de la formación completa para esta cuenta. → { precio, antes }
 * `antes`: el precio sin descuento, para tacharlo (solo si tiene descuento).
 */
// `base`: el precio del catálogo (panel de Admin, tienda_productos → tienda/catalogo.js). Si no llega, el del modelo.
export function precioFormacion(productos, base = PRECIOS.formacion) {
  const normal = Number(base) > 0 ? Number(base) : PRECIOS.formacion;
  return tieneApp(productos) && PRECIOS.formacionConApp < normal
    ? { precio: PRECIOS.formacionConApp, antes: normal }
    : { precio: normal, antes: null };
}
