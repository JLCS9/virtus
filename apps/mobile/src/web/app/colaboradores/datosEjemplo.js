// DATOS DE EJEMPLO del panel de colaboradores, para montar la estructura en local antes de que existan las
// tablas (colaboradores, grupos, licencias_alumnos). Las organizaciones tienen los suyos en organizaciones/datosEjemplo.js. Calcados de los casos reales de la guía
// visual (Sidney, Wilfried, Ryan, Rodrigo, Alexandru, Justen); los ALUMNOS son ficticios.
// Deterministas: misma semilla → mismos datos. Cuando haya tablas, esto se sustituye por account/colaboradores.js.

// Pasos de cada curso (contados en src/data/cursoN.json a 23-nov-2026).
export const CURSOS = [
  { id: 'curso1', titulo: 'Del temperamento al carácter', pasos: 42 },
  { id: 'curso2', titulo: 'Practicando la magnanimidad', pasos: 24 },
  { id: 'curso3', titulo: 'Practicar la humildad', pasos: 33 },
  { id: 'curso4', titulo: 'Las 4 virtudes fundamentales', pasos: 36 },
  { id: 'curso5', titulo: 'Corazón, intelecto y voluntad', pasos: 23 },
  { id: 'curso6', titulo: 'Descubre tu misión', pasos: 15 },
  { id: 'curso7', titulo: 'La educación del corazón', pasos: 8 },
];

const NOMBRES = ['Lucía', 'Pablo', 'Marta', 'Javier', 'Elena', 'Andrés', 'Carmen', 'Diego', 'Isabel', 'Tomás', 'Paula', 'Jorge', 'Clara', 'Álvaro', 'Rocío', 'Miguel', 'Teresa', 'Raúl', 'Inés', 'Hugo', 'Sofía', 'Mario', 'Laura', 'Íñigo'];
const APELLIDOS = ['García', 'Martín', 'Ruiz', 'Navarro', 'Ortega', 'Serrano', 'Molina', 'Romero', 'Castro', 'Vidal', 'Gil', 'Herrero', 'Lozano', 'Prieto', 'Campos', 'Vega'];

// Generador pseudoaleatorio con semilla (mulberry32).
function azar(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const HOY = new Date('2026-11-23');
const fecha = (diasAtras) => new Date(HOY.getTime() - diasAtras * 86400000).toISOString().slice(0, 10);

/** n alumnos ficticios con progreso variado (algunos sin empezar, alguno completo). */
// `abiertos`: cuántos cursos tiene abiertos el calendario (nadie puede ir más allá).
function alumnos(prefijo, n, semilla, { avance = 0.5, abiertos = CURSOS.length } = {}) {
  const r = azar(semilla);
  return Array.from({ length: n }, (_, i) => {
    const nombre = NOMBRES[Math.floor(r() * NOMBRES.length)];
    const apellidos = `${APELLIDOS[Math.floor(r() * APELLIDOS.length)]} ${APELLIDOS[Math.floor(r() * APELLIDOS.length)]}`;
    const nivel = r() < 0.15 ? 0 : r() < 0.1 ? 1 : Math.min(1, r() * avance * 2);
    let resto = Math.round(CURSOS.reduce((s, c) => s + c.pasos, 0) * nivel);
    const pasos = CURSOS.map((c, k) => { const h = k < abiertos ? Math.min(c.pasos, resto) : 0; resto -= h; return h; });
    const total = pasos.reduce((s, p) => s + p, 0);
    const empezo = 20 + Math.floor(r() * 50);
    const historial = total === 0 ? [] : [0.15, 0.4, 0.7, 1].map((f, k) => ({
      fecha: fecha(Math.max(0, Math.round(empezo * (1 - f)) + (k === 3 ? Math.floor(r() * 40) : 0))),
      pasos: Math.round(total * f),
    })).sort((x, y) => x.fecha.localeCompare(y.fecha));
    return {
      id: `${prefijo}-${i + 1}`,
      nombre, apellidos,
      email: `${nombre}.${apellidos.split(' ')[0]}`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '') + `${i + 1}@ejemplo.com`,
      pasos,
      ultimaActividad: historial.length ? historial[historial.length - 1].fecha : null,
      historial,
    };
  });
}

const grupoRodrigo = { id: 'rodrigo-propio', nombre: 'Grupo de Rodrigo', lider: 'Rodrigo Minakata', propio: true, alumnos: alumnos('rod', 6, 11, { avance: 0.7, abiertos: 6 }) };

// Calendario de desbloqueo de ejemplo (lo fija Admin al empezar). Quien no tiene, ve todos los cursos abiertos.
// Un curso al mes desde junio: a 24-nov están abiertos del 1 al 6 y el 7 se abre el 15 de diciembre.
export const CALENDARIO_EJEMPLO = [
  { curso: 'curso1', modulo: null, fecha: '2026-06-15' },
  { curso: 'curso2', modulo: null, fecha: '2026-07-15' },
  { curso: 'curso3', modulo: null, fecha: '2026-08-15' },
  { curso: 'curso4', modulo: null, fecha: '2026-09-15' },
  { curso: 'curso5', modulo: null, fecha: '2026-10-15' },
  { curso: 'curso6', modulo: null, fecha: '2026-11-15' },
  { curso: 'curso7', modulo: null, fecha: '2026-12-15' },
];

/** Los perfiles de ejemplo, uno por tipo de panel. */
export const PERFILES_EJEMPLO = [
  {
    id: 'amigo', nombre: 'Alexandru', apellidos: 'Andrei', roles: ['amigo'],
    cupon: 'ALEXANDRU_AMIGO', descuento: 10,
    acercados: [{ nombre: 'Marta', pct: 64, desde: '2026-09-14' }, { nombre: 'Jorge', pct: 12, desde: '2026-10-02' }, { nombre: 'Inés', pct: 0, desde: '2026-11-18' }, { nombre: 'Pablo', pct: 100, desde: '2026-06-30' }],
  },
  {
    id: 'amigo-casi', nombre: 'Justen', apellidos: 'Augustine', roles: ['amigo'],
    cupon: 'JUSTEN_AMIGO', descuento: 10,
    acercados: [
      ['Lucía', 100, '2026-05-02'], ['Pablo', 88, '2026-06-11'], ['Elena', 73, '2026-07-20'], ['Diego', 45, '2026-08-03'],
      ['Carmen', 31, '2026-09-09'], ['Hugo', 18, '2026-10-01'], ['Sofía', 6, '2026-10-28'], ['Raúl', 0, '2026-11-15'], ['Clara', 0, '2026-11-21'],
    ].map(([nombre, pct, desde]) => ({ nombre, pct, desde })),
  },
  {
    id: 'embajador', nombre: 'Sidney', apellidos: 'Blunsdon', roles: ['embajador'],
    cupon: 'SIDNEY_AMBASSADOR', descuento: 10, licencias: 5, ventasCupon: 3, renovaciones: 2, fichaPublica: true,
    ficha: { pais: 'Australia', desde: '2025-03-01', bio: 'Acompaña a directivos y equipos que quieren liderar desde el carácter. Comparte la formación de Liderazgo Virtuoso en su entorno profesional.' },
    grupos: [{ id: 'sidney-g1', nombre: 'Grupo de Sidney', lider: 'Sidney Blunsdon', propio: true, alumnos: alumnos('sid', 4, 21) }],
  },
  {
    id: 'embajador-multigrupo', nombre: 'Wilfried', apellidos: 'Kouakou', roles: ['embajador'],
    cupon: 'WILFRIED_AMBASSADEUR', descuento: 10, licencias: 46, ventasCupon: 0, renovaciones: 4, calendario: CALENDARIO_EJEMPLO,
    grupos: [
      { id: 'wil-g1', nombre: 'Côte d’Ivoire · 2025', lider: 'Wilfried Kouakou', propio: true, alumnos: alumnos('wil1', 18, 31, { abiertos: 6 }) },
      { id: 'wil-g2', nombre: 'Côte d’Ivoire · Groupe 1 2026', lider: 'Wilfried Kouakou', alumnos: alumnos('wil2', 3, 32, { abiertos: 6 }) },
      { id: 'wil-g3', nombre: 'Côte d’Ivoire · Groupe 2 2026', lider: 'Wilfried Kouakou', alumnos: alumnos('wil3', 2, 33, { abiertos: 6 }) },
    ],
  },
  {
    id: 'formador', nombre: 'Ryan', apellidos: 'Hartberg', roles: ['formador'],
    cupon: 'RYAN_TRAINER', descuento: 10, licencias: 0, ventasCupon: 7, renovaciones: 0, renovacionAcreditacion: '2027-03-15', fichaPublica: true,
    ficha: { pais: 'Estados Unidos', desde: '2025-01-15', bio: 'Formador certificado en Liderazgo Virtuoso. Imparte la formación a equipos de empresa y a grupos abiertos.', email: 'ryan@virtuousleadership.com' },
    grupos: [],
  },
  {
    // Rodrigo es formador colaborador (aquí: su grupo, su cupón, su cuota) y además director de Delmar, que se ve en
    // el panel de organización. `dirige` solo sirve para enseñarle el acceso a ese otro panel.
    id: 'formador-director', nombre: 'Rodrigo', apellidos: 'Minakata', roles: ['formador'], dirige: { id: 'delmar', nombre: 'Delmar International School' }, calendario: CALENDARIO_EJEMPLO,
    cupon: 'RODRIGO_DELMAR', descuento: 10, licencias: 104, ventasCupon: 12, renovaciones: 6, renovacionAcreditacion: '2027-01-10', fichaPublica: true,
    ficha: { pais: 'México', desde: '2024-09-01', bio: 'Dirige el programa de Liderazgo Virtuoso en Delmar International School y forma a su claustro.' },
    grupos: [grupoRodrigo],
  },
];

/** Emails de ejemplo que ya tienen la formación (para probar el bloqueo del alta). */
export const EMAILS_CON_FORMACION = ['ya.tiene@ejemplo.com'];

/** Emails de ejemplo que ya tienen cuenta en el portal pero no la formación: se añaden sin correo nuevo. */
export const EMAILS_CON_CUENTA = ['ya.cuenta@ejemplo.com'];
