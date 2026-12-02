// DATOS DE EJEMPLO del panel de organizaciones, para montar la estructura en local (y para la demo a colegios)
// antes de que existan las tablas. Todas las PERSONAS son ficticias. Deterministas: misma semilla, mismos datos.
//
// Tres casos (reunión con Luis, 24-nov-2026). Los grupos se llaman «Grupo 1, 2…» y se distinguen por su líder.
//   · Un COLEGIO que entra solo (sin organización encima): 1 directora, 10 grupos de profesores con su líder y
//     70 alumnos (80 personas). El árbol empieza en el centro.
//   · DELMAR: un colegio cuyo director (Rodrigo) además forma a un grupo.
//   · JALISCO: una ORGANIZACIÓN con cuatro centros, cada uno con su director y sus grupos. (Delmar y Jalisco son
//     cosas distintas: no mezclar.)
import { CURSOS } from '../colaboradores/datosEjemplo';

export { CURSOS };

const NOMBRES = ['Lucía', 'Pablo', 'Marta', 'Javier', 'Elena', 'Andrés', 'Carmen', 'Diego', 'Isabel', 'Tomás', 'Paula', 'Jorge', 'Clara', 'Álvaro', 'Rocío', 'Miguel', 'Teresa', 'Raúl', 'Inés', 'Hugo', 'Sofía', 'Mario', 'Laura', 'Íñigo', 'Beatriz', 'Gonzalo', 'Nuria', 'Fernando'];
const APELLIDOS = ['García', 'Martín', 'Ruiz', 'Navarro', 'Ortega', 'Serrano', 'Molina', 'Romero', 'Castro', 'Vidal', 'Gil', 'Herrero', 'Lozano', 'Prieto', 'Campos', 'Vega', 'Sanz', 'Iglesias'];
const PERFILES_TEMP = ['FLE-MEL', 'MEL-FLE', 'FLE-SAN', 'MEL-COL', 'SAN-COL', 'COL-SAN', 'SAN-FLE', 'COL-MEL', 'FLE', 'MEL', 'SAN', 'COL'];
// Peso de cada perfil: un claustro con más flemáticos y melancólicos (es lo habitual en docentes).
const PESOS_TEMP = [16, 14, 9, 8, 7, 5, 6, 4, 6, 5, 3, 2];
const VIRTUDES = ['magnanimidad', 'humildad', 'prudencia', 'fortaleza', 'dominio', 'justicia'];
const BASE_VIRTUD = { magnanimidad: 58, humildad: 66, prudencia: 71, fortaleza: 60, dominio: 55, justicia: 74 };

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
const elegir = (r, xs) => xs[Math.floor(r() * xs.length)];
function elegirPeso(r, xs, pesos) {
  let x = r() * pesos.reduce((s, p) => s + p, 0);
  for (let i = 0; i < xs.length; i += 1) { x -= pesos[i]; if (x <= 0) return xs[i]; }
  return xs[xs.length - 1];
}

const HOY = new Date('2026-11-24');
const fecha = (diasAtras) => new Date(HOY.getTime() - diasAtras * 86400000).toISOString().slice(0, 10);
const persona = (r, id) => ({ id, nombre: `${elegir(r, NOMBRES)} ${elegir(r, APELLIDOS)}` });

/** n alumnos con progreso, temperamento y carácter (casi todos han hecho los tests). */
// `abiertos`: cursos que ya ha abierto el calendario (nadie va más allá).
function alumnos(prefijo, n, semilla, { avance = 0.35, sesgo = 0, abiertos = 3 } = {}) {
  const r = azar(semilla);
  const total = CURSOS.slice(0, abiertos).reduce((s, c) => s + c.pasos, 0);
  return Array.from({ length: n }, (_, i) => {
    const nombre = elegir(r, NOMBRES);
    const apellidos = `${elegir(r, APELLIDOS)} ${elegir(r, APELLIDOS)}`;
    const nivel = r() < 0.12 ? 0 : Math.min(1, r() * avance * 2);
    let resto = Math.round(total * nivel);
    const pasos = CURSOS.map((c, k) => { const h = k < abiertos ? Math.min(c.pasos, resto) : 0; resto -= h; return h; });
    const hecho = pasos.reduce((s, p) => s + p, 0);
    const caracter = r() < 0.88 ? Object.fromEntries(VIRTUDES.map((v) => [v, Math.max(8, Math.min(97, Math.round(BASE_VIRTUD[v] + sesgo + (r() - 0.5) * 34)))])) : null;
    return {
      id: `${prefijo}-${i + 1}`,
      nombre, apellidos,
      email: `${nombre}.${apellidos.split(' ')[0]}${i + 1}@ejemplo.com`.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''),
      pasos,
      ultimaActividad: hecho ? fecha(Math.floor(r() * 55)) : null,
      temperamento: r() < 0.93 ? elegirPeso(r, PERFILES_TEMP, PESOS_TEMP) : null,
      caracter,
    };
  });
}

/** n grupos con su líder (un profesor más) y sus alumnos. */
function grupos(prefijo, nombres, porGrupo, semilla, opciones) {
  const r = azar(semilla);
  return nombres.map((nombre, i) => ({
    id: `${prefijo}-g${i + 1}`,
    nombre,
    lider: persona(r, `${prefijo}-lider${i + 1}`),
    alumnos: alumnos(`${prefijo}${i + 1}`, typeof porGrupo === 'function' ? porGrupo(i) : porGrupo, semilla + i * 13, opciones?.(i)),
  }));
}

// Calendario que acuerda Admin con el cliente al empezar (un curso al mes).
const CALENDARIO_CURSO = [
  { curso: 'curso1', modulo: null, fecha: '2026-09-15' },
  { curso: 'curso2', modulo: null, fecha: '2026-10-15' },
  { curso: 'curso3', modulo: null, fecha: '2026-11-15' },
  { curso: 'curso4', modulo: null, fecha: '2026-12-15' },
  { curso: 'curso5', modulo: null, fecha: '2027-01-15' },
  { curso: 'curso6', modulo: null, fecha: '2027-02-15' },
  { curso: 'curso7', modulo: null, fecha: '2027-03-15' },
];

const nombresGrupos = (n) => Array.from({ length: n }, (_, i) => `Grupo ${i + 1}`);

// ── Caso 1: un colegio que entra solo ──
export const COLEGIO = {
  id: 'colegio', nombre: 'Colegio Internacional Aravaca', tipo: 'centro',
  director: { id: 'dir-colegio', nombre: 'Carmen Navarro' },
  licencias: 85,
  calendario: CALENDARIO_CURSO,
  grupos: grupos('col', nombresGrupos(10), 7, 101, (i) => ({ avance: 0.22 + (i % 4) * 0.06, sesgo: (i % 3) - 1 })),
};

// ── Caso 2: un colegio cuyo director además forma a un grupo (Delmar, Rodrigo) ──
export const DELMAR = {
  id: 'delmar', nombre: 'Delmar International School', tipo: 'centro',
  director: { id: 'rodrigo', nombre: 'Rodrigo Minakata' },
  licencias: 60,
  calendario: CALENDARIO_CURSO,
  grupos: [
    // Rodrigo dirige el colegio y además lleva su propio grupo.
    { id: 'delmar-rodrigo', nombre: 'Equipo directivo', lider: { id: 'rodrigo', nombre: 'Rodrigo Minakata' }, alumnos: alumnos('rod', 6, 11, { avance: 0.7, sesgo: 6 }) },
    ...grupos('delmar', nombresGrupos(4), (i) => 6 + (i % 3) * 2, 71, () => ({ avance: 0.35 })),
  ],
};

// ── Caso 3: una organización con varios centros (Jalisco) ──
const centro = (n, semilla, nGrupos, extra = {}) => {
  const r = azar(semilla);
  return {
    id: `jalisco-c${n}`, nombre: `Centro ${n}`, tipo: 'centro',
    director: persona(r, `jalisco-dir${n}`),
    grupos: grupos(`jalisco${n}`, nombresGrupos(nGrupos), (i) => 5 + ((i + n) % 3) * 2, semilla + 5, () => ({ avance: 0.3 + n * 0.08, abiertos: extra.calendario ? 2 : 3 })),
    ...extra,
  };
};
export const JALISCO = {
  id: 'jalisco', nombre: 'Jalisco (ejemplo)', tipo: 'organizacion',
  director: { id: 'dir-jalisco', nombre: 'Fernando Castro' },
  licencias: 150,
  calendario: CALENDARIO_CURSO,
  centros: [
    centro(1, 201, 3),
    // El Centro 2 empezó más tarde: tiene su propio calendario (manda sobre el de la organización).
    centro(2, 301, 2, { calendario: [
      { curso: 'curso1', modulo: null, fecha: '2026-10-01' },
      { curso: 'curso2', modulo: null, fecha: '2026-11-01' },
      { curso: 'curso3', modulo: null, fecha: '2026-12-01' },
    ] }),
    centro(3, 401, 3),
    centro(4, 501, 2),
  ],
};

export const ORGANIZACIONES = { colegio: COLEGIO, delmar: DELMAR, jalisco: JALISCO };

// Estándares (acreditación / certificación): documentos que sube el centro y la conversación con VL.
export const ESTANDARES_EJEMPLO = {
  documentos: [
    { id: 'd1', nombre: 'Plan de formación del claustro 2026-27.pdf', subido: '2026-10-02', por: 'Dirección', estado: 'revisado' },
    { id: 'd2', nombre: 'Acta de la sesión inicial.pdf', subido: '2026-10-20', por: 'Dirección', estado: 'revisado' },
    { id: 'd3', nombre: 'Evidencias primer trimestre.pdf', subido: '2026-11-18', por: 'Dirección', estado: 'pendiente' },
  ],
  deVL: [
    { id: 'v1', nombre: 'Guía de estándares de acreditación.pdf', fecha: '2026-09-10' },
    { id: 'v2', nombre: 'Plantilla de evidencias.pdf', fecha: '2026-09-10' },
  ],
  mensajes: [
    { id: 'm1', de: 'vl', autor: 'Luis · Virtuous Leadership', fecha: '2026-10-21', texto: 'Recibida el acta, todo correcto. Para el primer trimestre necesitaremos las evidencias de las sesiones de grupo.' },
    { id: 'm2', de: 'centro', autor: 'Dirección', fecha: '2026-11-18', texto: 'Os subimos las evidencias del primer trimestre. ¿Hace falta algo más para la revisión de diciembre?' },
  ],
};

// Quién puede «ver como» (solo en local): cada rol de cada caso.
export const PERFILES_ORG = [
  { id: 'dir-colegio', org: 'colegio', usuario: 'dir-colegio', nombre: 'Carmen Navarro', rol: 'Directora del colegio' },
  { id: 'lider-colegio', org: 'colegio', usuario: 'col-lider1', nombre: COLEGIO.grupos[0].lider.nombre, rol: 'Líder del Grupo 1 del colegio' },
  { id: 'alumno-colegio', org: 'colegio', usuario: 'col1-2', nombre: `${COLEGIO.grupos[0].alumnos[1].nombre} ${COLEGIO.grupos[0].alumnos[1].apellidos}`, rol: 'Alumno del colegio' },
  { id: 'dir-delmar', org: 'delmar', usuario: 'rodrigo', nombre: 'Rodrigo Minakata', rol: 'Director de Delmar (y líder de un grupo)' },
  { id: 'dir-jalisco', org: 'jalisco', usuario: 'dir-jalisco', nombre: 'Fernando Castro', rol: 'Director de la organización Jalisco (4 centros)' },
  { id: 'dir-jalisco1', org: 'jalisco', usuario: 'jalisco-dir1', nombre: JALISCO.centros[0].director.nombre, rol: 'Director del Centro 1 de Jalisco' },
];
