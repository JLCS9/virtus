// MODELO DE PRECIOS de Virtuous Leadership (Álvaro, 25-nov-2026; formación y app independientes desde el 5-dic).
// Lógica pura, sin React ni red.
//
//   Formación completa (los 7 cursos) ...... 299 € pago único, INCLUYE la app durante su acceso
//     (el descuento de 199 € para suscriptores de la app se quitó el 5-dic)
//   App sola (capa de pago: retos, hábitos…)  7 €/mes, NO incluye la formación
//     · pago anual ........................... 6,99 €/mes (2 € menos al mes) → 83,88 € al año
//   Curso suelto (con su cuaderno) .......... 49,99 €
//
// Lo que da cada compra (llaves de acceso, ver lib/accesos.js):
//   · Formación completa → plataforma, formación, los 7 cursos y la app.
//   · Curso suelto       → plataforma, formación y ese curso (+ la capa gratuita de la app).
//   · App                → plataforma y la capa de pago de la app.
// La capa GRATUITA de la app (plan de crecimiento personal y mapear tu entorno) es para cualquier cuenta con
// plataforma; la de PAGO (retos, hábitos, el trabajo diario) necesita la suscripción.
//
// Los precios de catálogo los manda el panel de Admin (tienda_productos, que la web aplica con tienda/catalogo.js).
// Los de aquí son solo el respaldo si el catálogo no ha cargado.

export const PRECIOS = {
  formacion: 299,
  appMes: 7,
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
  void productos; // sin descuentos por tener la app (5-dic): misma firma para no tocar a quien la llama
  return { precio: normal, antes: null };
}
