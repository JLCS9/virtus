// ESCENARIOS DE USUARIO DEL PORTAL (Álvaro, 26-nov-2026). Lógica pura: lo usan el portal y sus pruebas, y es el
// mapa que comparten D1 (portal) y Admin (panel). Cada cuenta cae en UN escenario de producto según sus llaves
// (mis_accesos → lib/accesos.js) y, aparte, puede tener roles (colaborador, organización).
//
//   sin_acceso       sin llaves de producto (p. ej. cuentas del test; hoy no entran al portal)
//   solo_formacion   formación (completa o cursos sueltos) SIN app        → Formación + «Mi perfil»
//   solo_app         app (capa de pago) SIN formación                      → Hoy y Camino; Formación OCULTA
//   formacion_y_app  las dos                                               → todo
//
// Dentro de la formación, el ALCANCE: 'completa' (llave cursos) o 'sueltos' (curso-N), o null.
// Roles (independientes del producto): colaborador, organizacion.
//
// Qué cambia en el escenario solo_formacion (decisión de Álvaro, 26-nov):
//   · La barra lleva «Mi perfil» (tests a la izquierda y el entorno, destacado, a la derecha).
//   · En «Mi cuenta» no hay nada de la app: ni hábitos, ni historial de retos, ni horarios del reto o del examen de
//     noche, ni «tu vida ahora» (sirve para elegir retos). Se OCULTA, no se borra: vuelve en cuanto tenga la app.
//
// Escenario solo_app (Álvaro, 6-dic, sustituye a la «Formación cerrada» del 26-nov): sin ninguna llave de formación
// (ni formacion, ni cursos, ni curso-N) la pestaña Formación NO sale en la barra y /app/formacion lleva a Hoy.
// El pago (/app/pago) sigue abierto para poder comprar.
const CURSO = /^curso-\d+$/;

/** El escenario de la cuenta. productos: las llaves vigentes (null = aún no se saben → null). */
export function escenarioDe(productos) {
  if (!Array.isArray(productos)) return null;
  const t = new Set(productos);
  const formacion = t.has('formacion') || t.has('cursos') || productos.some((p) => CURSO.test(p));
  const app = t.has('app');
  const producto = formacion && app ? 'formacion_y_app' : formacion ? 'solo_formacion' : app ? 'solo_app' : 'sin_acceso';
  return {
    producto,
    alcanceFormacion: t.has('cursos') ? 'completa' : productos.some((p) => CURSO.test(p)) ? 'sueltos' : null,
    colaborador: t.has('colaborador'),
    organizacion: t.has('organizacion'),
    // Atajos que usa el portal.
    tieneApp: app,
    tieneFormacion: formacion,
    soloFormacion: producto === 'solo_formacion',
  };
}
