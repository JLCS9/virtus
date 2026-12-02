// Vista previa de un curso NO comprado (compra dentro de la app, 24-nov-2026).
//
// Quien compra cursos sueltos (o solo tiene la app) puede entrar en un curso que no tiene: lo ve con aspecto de
// bloqueado y SOLO EL PRIMER VÍDEO del curso queda abierto para probarlo (decisión de Álvaro, 24-nov: ni los
// ejercicios de la introducción ni sus otros vídeos). El resto, el plan y las conclusiones salen con candado, y en
// la columna de la izquierda se ofrece adquirir el curso.
// Puro (sin React): lo usan Modulo.jsx y sus pruebas.

/** ¿Es este paso de la introducción? En algunos JSON `modulo` viene como texto ('0'). */
export const esDeIntroduccion = (paso) => paso?.modulo != null && paso.modulo !== '' && Number(paso.modulo) === 0 && !paso.proyecto_final;

/** Ids de los pasos abiertos en la vista previa: solo el primer vídeo del curso. */
export function pasosAbiertos(pasos = []) {
  const primero = pasos.find((p) => p.tipo === 'video' && !p.proyecto_final);
  return new Set(primero ? [primero.id] : []);
}

/**
 * ¿Se puede ir a este paso? Sin vista previa (curso comprado), siempre. En vista previa, solo si es de la
 * introducción.
 */
export const puedeAbrir = (pasoId, abiertos) => !abiertos || abiertos.has(pasoId);

/** El paso abierto (el primer vídeo), para «Ver el primer vídeo»; null si no hay vista previa. */
export const primerPasoAbierto = (pasos = [], abiertos) => pasos.find((p) => abiertos?.has(p.id)) ?? null;

// ── Calendario de desbloqueo (lo aplica el servidor: formacion_curso) ──
// El curso que entrega la base de datos trae `cerrado_hasta` (todo el curso cerrado hasta esa fecha) o
// `modulos_cerrados: [{ modulo, hasta }]`. Esos pasos llegan sin contenido: aquí se dice cuáles son y qué texto poner.

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const legible = (iso) => {
  const [, m, d] = String(iso).split('-').map(Number);
  return `${d} de ${MESES[m - 1]}`;
};

/** «Se abre el 15 de diciembre» si este paso está cerrado por fecha; null si no. */
export function cierrePorFecha(curso, paso) {
  if (!curso || !paso) return null;
  if (curso.cerrado_hasta) return `Se abre el ${legible(curso.cerrado_hasta)}`;
  const m = paso.modulo != null && /^\d+$/.test(String(paso.modulo)) ? Number(paso.modulo) : null;
  const cierre = m == null ? null : (curso.modulos_cerrados ?? []).find((c) => Number(c.modulo) === m);
  return cierre ? `Se abre el ${legible(cierre.hasta)}` : null;
}

/**
 * Pasos que se pueden abrir según el calendario (Set de ids), o null si no hay nada cerrado por fecha. Se usa como
 * `abiertos` (igual que la vista previa), así el resto del curso no cambia.
 */
export function abiertosPorCalendario(curso, pasos = []) {
  if (!curso?.cerrado_hasta && !(curso?.modulos_cerrados ?? []).length) return null;
  return new Set(pasos.filter((p) => !cierrePorFecha(curso, p)).map((p) => p.id));
}
