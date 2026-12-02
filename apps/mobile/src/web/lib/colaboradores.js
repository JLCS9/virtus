// Panel de colaboradores (pestaña «Grupos» del portal): qué ve cada rol y los cálculos de licencias, cuota y
// progreso del grupo. Lógica pura, sin React ni red. Las reglas salen de la guía visual del panel (nov-2026);
// los números que pueden cambiar están en REGLAS para tocarlos en un solo sitio.
//
// Roles de COLABORADOR (se combinan; manda el de más nivel): amigo, embajador, formador.
// El DIRECTOR ya no es un rol de colaborador: es el responsable de una ORGANIZACIÓN (colegio, empresa…) y tiene su
// propio panel (lib/organizaciones.js, /app/organizacion). Una persona puede ser las dos cosas a la vez (Rodrigo:
// formador colaborador y director de Delmar): en cada panel ve solo lo de ese mundo.

export const REGLAS = {
  objetivoAmigo: 10,          // ventas para poder pasar a Embajador (el cambio lo hace el admin a mano)
  creditoPorVenta: 20,        // € por compra con su cupón (Formador)
  creditoPorRenovacion: 25,   // € por renovación de un alumno suyo (Embajador y Formador)
  topeCuotaFormador: 1000,    // la cuota del Embajador no tiene tope
  avisoPocasLicencias: 2,     // con 2 o menos disponibles, aviso amarillo
  diasActivo: 30,             // «activo» = ha avanzado en los últimos 30 días
};

export const ETIQUETA_TIPO = {
  amigo: 'Amigo',
  embajador: 'Embajador',
  formador: 'Formador',
};

/** El tipo de panel según los roles: el de más nivel. 'director' se ignora (es de organizaciones). */
export function tipoDePanel(roles = []) {
  const r = new Set(roles);
  for (const t of ['formador', 'embajador', 'amigo']) if (r.has(t)) return t;
  return null;
}

// Bloques de cada panel, en el orden en que se enseñan (guía visual).
const BLOQUES_FORMADOR = ['cuota', 'codigo', 'mat_imparticion', 'licencias', 'alta', 'alumnos', 'perfil', 'mat_comercial'];
export const BLOQUES = {
  amigo: ['codigo', 'acercados', 'materiales'],
  embajador: ['intro', 'licencias', 'alta', 'alumnos', 'cuota', 'codigo', 'materiales', 'perfil'],
  formador: BLOQUES_FORMADOR,
};

/**
 * Los bloques que ve un colaborador: los de su tipo, menos los que el admin le haya ocultado. Un Embajador
 * con varios grupos (caso Wilfried) ve además la supervisión de grupos.
 */
export function bloquesVisibles(tipo, { ocultos = [], multigrupo = false } = {}) {
  const base = [...(BLOQUES[tipo] ?? [])];
  if (tipo === 'embajador' && multigrupo) base.push('grupos');
  const fuera = new Set(ocultos);
  return base.filter((b) => !fuera.has(b));
}

/** Licencias: { total, usadas, disponibles, estado } — estado 'sin' (0), 'pocas' (≤2) u 'ok'. */
export function estadoLicencias(total = 0, usadas = 0) {
  const disponibles = Math.max(0, total - usadas);
  const estado = disponibles === 0 ? 'sin' : disponibles <= REGLAS.avisoPocasLicencias ? 'pocas' : 'ok';
  return { total, usadas, disponibles, estado, sobrepasado: usadas > total };
}

/**
 * Cuota anual en € (es un cálculo, no un cobro):
 *  · Embajador: renovaciones × 25, sin tope.
 *  · Formador: ventas con cupón × 20 + renovaciones × 25, con tope de 1.000.
 *  · Amigo: no tiene cuota (null).
 */
export function cuotaAnual(tipo, { ventasCupon = 0, renovaciones = 0 } = {}) {
  if (tipo === 'embajador') {
    const importe = renovaciones * REGLAS.creditoPorRenovacion;
    return { importe, tope: null, alcanzado: false };
  }
  if (tipo === 'formador') {
    const bruto = ventasCupon * REGLAS.creditoPorVenta + renovaciones * REGLAS.creditoPorRenovacion;
    const importe = Math.min(REGLAS.topeCuotaFormador, bruto);
    return { importe, tope: REGLAS.topeCuotaFormador, alcanzado: bruto >= REGLAS.topeCuotaFormador };
  }
  return null;
}

/** Objetivo del Amigo: ventas pagadas con su cupón frente a las 10 para ser Embajador. */
export function objetivoAmigo(ventas = 0) {
  const meta = REGLAS.objetivoAmigo;
  return { ventas, meta, pct: Math.min(100, Math.round((ventas / meta) * 100)), alcanzado: ventas >= meta };
}

// ── Progreso de alumnos ──
// Un alumno: { id, nombre, apellidos, email, pasos: [hechos por curso], ultimaActividad: 'YYYY-MM-DD',
//              historial: [{ fecha, pasos }] }  ·  cursos: [{ id, titulo, pasos: total }]

const DIA = 86400000;
const totalPasos = (cursos) => cursos.reduce((s, c) => s + c.pasos, 0);

/** Progreso de un alumno: pasos hechos / totales (%), cursos completos y pasos. */
export function progresoAlumno(alumno, cursos) {
  const total = totalPasos(cursos);
  const hechos = cursos.reduce((s, c, i) => s + Math.min(c.pasos, alumno.pasos?.[i] ?? 0), 0);
  const cursosCompletos = cursos.filter((c, i) => (alumno.pasos?.[i] ?? 0) >= c.pasos).length;
  return { hechos, total, pct: total ? Math.round((hechos / total) * 100) : 0, cursosCompletos, cursos: cursos.length };
}

/** Las 4 cifras del grupo: alumnos, activos (30 días), completados (todos los cursos) y sin empezar. */
export function kpisGrupo(alumnos, cursos, hoy = new Date()) {
  let activos = 0; let completados = 0; let sinEmpezar = 0;
  for (const a of alumnos) {
    const p = progresoAlumno(a, cursos);
    if (p.hechos === 0) sinEmpezar += 1;
    if (p.cursosCompletos === cursos.length) completados += 1;
    if (a.ultimaActividad && hoy - new Date(a.ultimaActividad) <= REGLAS.diasActivo * DIA) activos += 1;
  }
  return { total: alumnos.length, activos, completados, sinEmpezar };
}

/** Avance por curso: cuántos alumnos han completado cada curso. */
export function avancePorCurso(alumnos, cursos) {
  return cursos.map((c, i) => ({
    id: c.id, titulo: c.titulo,
    completados: alumnos.filter((a) => (a.pasos?.[i] ?? 0) >= c.pasos).length,
    total: alumnos.length,
  }));
}

/**
 * Progresión del grupo: progreso medio (%) por día. Cada alumno trae `historial` con sus pasos totales hechos
 * en fechas concretas; entre fechas se mantiene el último valor conocido.
 */
export function progresionGrupo(alumnos, cursos) {
  const total = totalPasos(cursos);
  if (!alumnos.length || !total) return [];
  const fechas = [...new Set(alumnos.flatMap((a) => (a.historial ?? []).map((h) => h.fecha)))].sort();
  return fechas.map((fecha) => {
    const suma = alumnos.reduce((s, a) => {
      const previos = (a.historial ?? []).filter((h) => h.fecha <= fecha);
      return s + (previos.length ? previos[previos.length - 1].pasos : 0);
    }, 0);
    return { fecha, pct: Math.round((suma / (alumnos.length * total)) * 100) };
  });
}

/** Resumen de varios grupos (embajador o formador con más de uno): alumnos únicos de todos, sin duplicar. */
export function alumnosUnicos(grupos) {
  const vistos = new Map();
  for (const g of grupos) for (const a of g.alumnos) if (!vistos.has(a.id)) vistos.set(a.id, a);
  return [...vistos.values()];
}

/** Progreso medio de un grupo (%). */
export function progresoMedio(alumnos, cursos) {
  if (!alumnos.length) return 0;
  return Math.round(alumnos.reduce((s, a) => s + progresoAlumno(a, cursos).pct, 0) / alumnos.length);
}

// ── Alta de alumno ──

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Valida el formulario de alta. Devuelve { ok, errores: { campo: texto } }. Reglas:
 *  · sin licencias libres no hay alta (cada alta gasta una);
 *  · nombre, apellidos y un correo válido, escrito dos veces igual;
 *  · `emailsEnTusGrupos`: ya es alumno tuyo → no se gasta otra licencia;
 *  · `emailsConFormacion`: ya tiene la formación por otra vía (bloqueado).
 */
export function validarAlta({ nombre = '', apellidos = '', email = '', confirmar = '' }, { disponibles = 0, emailsConFormacion = [], emailsEnTusGrupos = [] } = {}) {
  const errores = {};
  const e = email.trim().toLowerCase();
  if (disponibles <= 0) errores.general = 'No te quedan licencias disponibles.';
  if (!nombre.trim()) errores.nombre = 'Escribe el nombre.';
  if (!apellidos.trim()) errores.apellidos = 'Escribe los apellidos.';
  if (!EMAIL.test(e)) errores.email = 'Escribe un correo válido.';
  else if (confirmar.trim().toLowerCase() !== e) errores.confirmar = 'Los dos correos no coinciden.';
  else if (emailsEnTusGrupos.map((x) => x.toLowerCase()).includes(e)) errores.email = 'Esta persona ya es alumna de tus grupos.';
  else if (emailsConFormacion.map((x) => x.toLowerCase()).includes(e)) errores.email = 'Esta persona ya tiene la formación.';
  return { ok: Object.keys(errores).length === 0, errores };
}

// ── Materiales ──

// 'director' y 'lider' = el director y el líder de grupo de una organización (los usa el panel de organización).
export const MATERIALES = [
  { id: 'dossier', titulo: 'Dossier de la formación', formato: 'PDF', tipos: ['amigo', 'embajador', 'formador'], grupo: 'comercial' },
  { id: 'presentacion', titulo: 'Presentación del programa LV®', formato: 'PDF', tipos: ['embajador', 'formador', 'lider'], grupo: 'comercial' },
  { id: 'kit', titulo: 'Kit para compartir', formato: 'ZIP', tipos: ['amigo', 'embajador', 'formador', 'director'], grupo: 'comercial' },
  { id: 'diagramas', titulo: 'Diagramas de Liderazgo Virtuoso', formato: 'PDF', tipos: ['formador', 'lider'], grupo: 'imparticion' },
  { id: 'contribucion', titulo: 'La contribución científica', formato: 'PDF', tipos: ['formador', 'director', 'lider'], grupo: 'imparticion' },
];

/** Materiales que puede descargar un tipo de panel, opcionalmente filtrados por grupo. */
export const materialesDe = (tipo, grupo) => MATERIALES.filter((m) => m.tipos.includes(tipo) && (!grupo || m.grupo === grupo));

/**
 * En qué curso va cada alumno: cuántos hay sin empezar, en cada curso (el primero que no ha completado) y con todo
 * completado. Devuelve [{ clave: 'sin' | 'c1'…'cN' | 'fin', n }] en ese orden.
 */
/** Etapa de un alumno: 'sin' (no ha empezado), 'cN' (el primer curso que no ha terminado) o 'fin' (todos hechos). */
export function etapaAlumno(alumno, cursos) {
  if (progresoAlumno(alumno, cursos).hechos === 0) return 'sin';
  const i = cursos.findIndex((c, k) => (alumno.pasos?.[k] ?? 0) < c.pasos);
  return i === -1 ? 'fin' : `c${i + 1}`;
}

export function distribucionPorCurso(alumnos, cursos) {
  const claves = ['sin', ...cursos.map((_, i) => `c${i + 1}`), 'fin'];
  const cuenta = Object.fromEntries(claves.map((c) => [c, 0]));
  for (const a of alumnos) cuenta[etapaAlumno(a, cursos)] += 1;
  return claves.map((clave) => ({ clave, n: cuenta[clave] }));
}
