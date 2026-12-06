// Vencimiento del acceso a la formación (Álvaro, 5-dic). Lógica pura (con tests en vencimiento.test.js).
//   · diasHasta(hasta, hoy): días que quedan hasta la fecha de fin (incluida). null si no hay fecha (acceso indefinido).
//   · partesRestantes(dias): { anios, dias } para escribir «1 año y 20 días».
//   · intensidad(dias): de 0 (lejos, gris) a 1 (queda un mes o menos, color pleno). Sube de forma continua en el último año.
//   · puedeRenovar(dias): queda un mes o menos → sale el botón «Renueva tu formación».
export const UN_MES = 30;
const UN_ANIO = 365;
const DIA = 86400000;

const soloFecha = (v) => {
  if (!v) return null;
  const [a, m, d] = String(v).slice(0, 10).split('-').map(Number);
  if (!a || !m || !d) return null;
  return Date.UTC(a, m - 1, d);
};

export function diasHasta(hasta, hoy = new Date()) {
  const fin = soloFecha(hasta);
  if (fin === null) return null;
  const h = Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round((fin - h) / DIA);
}

export function partesRestantes(dias) {
  const d = Math.max(0, dias ?? 0);
  return { anios: Math.floor(d / UN_ANIO), dias: d % UN_ANIO };
}

export function intensidad(dias) {
  if (dias === null || dias === undefined) return 0;
  if (dias <= UN_MES) return 1;
  if (dias >= UN_ANIO) return 0;
  return Math.round(((UN_ANIO - dias) / (UN_ANIO - UN_MES)) * 100) / 100;
}

export const puedeRenovar = (dias) => dias !== null && dias !== undefined && dias <= UN_MES;
