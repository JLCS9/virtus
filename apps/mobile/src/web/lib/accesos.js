// Las «llaves» de acceso de una cuenta (tabla public.accesos de Admin → mis_accesos(); decisión de Álvaro,
// 25-nov-2026). Cada parte del portal tiene la suya:
//   plataforma → entrar al portal (lo comprueba PortalGuard por suscripciones_retos, que Admin sincroniza)
//   app        → Camino y Hoy
//   formacion  → la zona de Formación (sin cursos dados, la ve cerrada)
//   colaborador / organizacion → sus vistas
//   cursos     → la formación completa (los 7 cursos) · curso-1 … curso-7 → cursos sueltos
// Puro: lo usan app/AppShell.jsx, tienda/useCursosComprados.js y sus pruebas (accesos.test.js).
const CURSO = /^curso-\d+$/;

/**
 * Qué cursos tiene → { completa, comprados: Set }. null si no se sabe (no se pudieron leer las llaves): fuera se
 * decide qué hacer (por prudencia, todo abierto).
 */
export function accesoDesde(productos) {
  if (!Array.isArray(productos)) return null;
  if (productos.includes('cursos')) return { completa: true, comprados: new Set() };
  return { completa: false, comprados: new Set(productos.filter((p) => CURSO.test(p))) };
}

/**
 * Qué partes del portal enseñar → { app, formacion, colaborador, organizacion }. Sin llaves leídas (null), lo de
 * siempre: Camino, Hoy y Formación, sin las vistas de colaborador ni de organización.
 */
export function partesPermitidas(productos) {
  if (!Array.isArray(productos)) return { app: true, formacion: true, colaborador: false, organizacion: false };
  const t = new Set(productos);
  return { app: t.has('app'), formacion: t.has('formacion'), colaborador: t.has('colaborador'), organizacion: t.has('organizacion') };
}

/** La parte del portal a la que pertenece una ruta ('/app', '/app/camino' → app; '/app/formacion…' → formacion…). */
export function parteDeRuta(ruta) {
  if (ruta === '/app' || ruta === '/app/' || ruta.startsWith('/app/camino') || ruta.startsWith('/app/reflexion') || ruta.startsWith('/app/citas')) return 'app';
  if (ruta.startsWith('/app/formacion') || ruta.startsWith('/app/pago')) return 'formacion';
  if (ruta.startsWith('/app/colaboradores')) return 'colaborador';
  if (ruta.startsWith('/app/organizacion')) return 'organizacion';
  return null; // perfil, personas, carácter, horarios, bienvenida…: no dependen de una llave
}

/**
 * Productos de una compra que la cuenta YA tiene (5-dic: no se vende dos veces lo mismo). La formación completa
 * ('cursos') cubre la formación y los 7 cursos. Misma regla que api/pagos.mjs (yaComprados) y la BD (_ya_tiene).
 */
export function repetidosEnCompra(productos, llaves) {
  if (!Array.isArray(llaves)) return [];
  const t = new Set(llaves);
  return (productos || []).filter((p) => (p === 'formacion' ? t.has('cursos') : CURSO.test(p) ? t.has('cursos') || t.has(p) : /^app-(mensual|anual)$/.test(p) ? t.has('app') : false));
}
