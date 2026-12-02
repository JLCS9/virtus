// Panel de ORGANIZACIONES (clientes B2B: colegios, universidades, empresas). Lógica pura, sin React ni red.
//
// Organizaciones y colaboradores son DOS MUNDOS distintos (reunión con Luis, 24-nov-2026):
//   · Colaboradores (amigo, embajador, formador): la red de Virtuous Leadership. Un formador tiene su grupo.
//   · Organizaciones: un cliente con jerarquía, y un responsable en cada capa.
//
//   Organización (capa 1, p. ej. Delmar)        → la dirige un DIRECTOR de organización
//     └─ Centro (Jalisco 1, Jalisco 2…)         → lo dirige un DIRECTOR de centro
//          └─ Grupo                             → lo lleva un LÍDER de grupo
//               └─ Alumnos
//
//   Un centro puede entrar SOLO, sin organización encima (p. ej. un colegio: 1 director, 10 grupos con su líder
//   y 70 alumnos). Entonces el árbol empieza en el centro.
//
// Qué ve cada uno:
//   · Alumno: nada de este panel. Solo la app (Hoy, Camino, Formación), con los módulos bloqueados según el
//     calendario de su organización.
//   · Líder de grupo: lo del alumno + el progreso de SU grupo, persona a persona (nombre y avance; nunca los
//     resultados de sus tests).
//   · Director (de centro o de organización): vista de pájaro de todo lo que cuelga de él: progreso por grupo y,
//     al abrir un grupo, el avance de cada persona (nombre y progreso, como el líder). Los informes de temperamento
//     y carácter van SIEMPRE EN MEDIAS: nunca ve el resultado de los tests de una persona concreta.
//     Además: estándares (subir y descargar documentos) y el calendario de desbloqueo (el único que puede
//     cambiar fechas, además de Admin). Si además lleva un grupo (caso Rodrigo), también es líder de ese grupo.
//
// Anonimato: un informe de medias sobre un grupo de 2 personas deja adivinar a cada una. Por eso los informes
// solo salen con al menos MIN_ANONIMATO personas que hayan hecho el test; si no, «aún no hay datos suficientes».

import { CHALLENGE_VIRTUE } from '../account/challengeVirtues.js';

export const MIN_ANONIMATO = 5;
export const DIAS_ACTIVO = 30;

export const ETIQUETA_ROL_ORG = {
  director_org: 'Dirección de la organización',
  director_centro: 'Dirección del centro',
  lider: 'Líder de grupo',
  alumno: 'Alumno',
};

// ── Recorrer el árbol ──
// Un nodo: { id, nombre, tipo: 'organizacion'|'centro', director: {id,nombre}|null, centros?: [...], grupos?: [...] }
// Un grupo: { id, nombre, lider: {id,nombre}|null, alumnos: [alumno] }
// Un alumno: { id, nombre, apellidos, pasos: [hechos por curso], ultimaActividad, temperamento: 'COL-SAN'|null,
//              caracter: { magnanimidad: 0-100, … }|null }

/** Todos los grupos que cuelgan de un nodo (organización o centro), con el centro al que pertenecen. */
export function gruposDe(nodo) {
  if (!nodo) return [];
  const propios = (nodo.grupos ?? []).map((g) => ({ ...g, centro: nodo.tipo === 'centro' ? { id: nodo.id, nombre: nodo.nombre } : null }));
  return [...propios, ...(nodo.centros ?? []).flatMap(gruposDe)];
}

export const alumnosDe = (nodo) => gruposDe(nodo).flatMap((g) => g.alumnos);

/** Busca un nodo (organización, centro o grupo) por id dentro del árbol. */
export function buscar(nodo, id) {
  if (!nodo) return null;
  if (nodo.id === id) return nodo;
  for (const g of nodo.grupos ?? []) if (g.id === id) return g;
  for (const c of nodo.centros ?? []) { const r = buscar(c, id); if (r) return r; }
  return null;
}

/**
 * Los roles de una persona dentro de un árbol. Puede tener varios a la vez (director que además lleva un grupo):
 * { director: nodo|null (el más alto que dirige), lidera: [grupos], alumnoEn: grupo|null, principal }.
 * `principal` es el que manda en el panel: director_org > director_centro > lider > alumno.
 */
export function rolesEn(arbol, userId) {
  const dirige = [];
  const visitar = (n) => { if (n.director?.id === userId) dirige.push(n); (n.centros ?? []).forEach(visitar); };
  if (arbol) visitar(arbol);
  const director = dirige[0] ?? null; // el recorrido es de arriba abajo: el primero es el más alto
  const grupos = gruposDe(arbol);
  const lidera = grupos.filter((g) => g.lider?.id === userId);
  const alumnoEn = grupos.find((g) => g.alumnos.some((a) => a.id === userId)) ?? null;
  const principal = director ? (director.tipo === 'organizacion' ? 'director_org' : 'director_centro')
    : lidera.length ? 'lider' : alumnoEn ? 'alumno' : null;
  return { director, lidera, alumnoEn, principal };
}

// ── Progreso (en medias) ──

const totalPasos = (cursos) => cursos.reduce((s, c) => s + c.pasos, 0);
const hechos = (a) => (a.pasos ?? []).reduce((s, p) => s + p, 0);
const media = (xs) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : null);

/** % de la formación hecho por un alumno. */
export const pctAlumno = (a, cursos) => {
  const t = totalPasos(cursos);
  return t ? Math.round((hechos(a) / t) * 100) : 0;
};

/**
 * Cifras de un conjunto de alumnos, sin nombres: { personas, progresoMedio, activos, pctActivos, sinEmpezar,
 * completados }. «Activo» = ha avanzado en los últimos 30 días.
 */
export function cifras(alumnos, cursos, hoy = new Date()) {
  const n = alumnos.length;
  const limite = hoy.getTime() - DIAS_ACTIVO * 86400000;
  const pcts = alumnos.map((a) => pctAlumno(a, cursos));
  const activos = alumnos.filter((a) => a.ultimaActividad && new Date(a.ultimaActividad).getTime() >= limite).length;
  return {
    personas: n,
    progresoMedio: n ? Math.round(media(pcts)) : 0,
    activos,
    pctActivos: n ? Math.round((activos / n) * 100) : 0,
    sinEmpezar: pcts.filter((p) => p === 0).length,
    completados: pcts.filter((p) => p === 100).length,
  };
}

/** Una fila por grupo con sus cifras (para la vista de pájaro del director). Sin nombres de alumnos. */
export function tablaGrupos(nodo, cursos, hoy = new Date()) {
  return gruposDe(nodo).map((g) => ({
    id: g.id, nombre: g.nombre, lider: g.lider?.nombre ?? null, centro: g.centro?.nombre ?? null,
    ...cifras(g.alumnos, cursos, hoy),
  }));
}

/** Una fila por centro (solo si el nodo es una organización con centros). */
export function tablaCentros(nodo, cursos, hoy = new Date()) {
  return (nodo?.centros ?? []).map((c) => ({
    id: c.id, nombre: c.nombre, director: c.director?.nombre ?? null, grupos: gruposDe(c).length,
    ...cifras(alumnosDe(c), cursos, hoy),
  }));
}

// ── Informe de temperamento (por grupos, en %) ──

export const TEMPERAMENTOS = [
  { clave: 'COL', nombre: 'Colérico' },
  { clave: 'SAN', nombre: 'Sanguíneo' },
  { clave: 'MEL', nombre: 'Melancólico' },
  { clave: 'FLE', nombre: 'Flemático' },
];
const NOMBRE_TEMP = Object.fromEntries(TEMPERAMENTOS.map((t) => [t.clave, t.nombre]));
export const nombreCombinacion = (clave) => clave.split('-').map((c, i) => (i ? NOMBRE_TEMP[c].toLowerCase() : NOMBRE_TEMP[c])).join('-');

/**
 * Distribución de temperamentos de un conjunto de personas, en %.
 * { suficiente, conTest, total, dominante: [{clave, nombre, n, pct}] (por el 1.º temperamento),
 *   combinaciones: [{clave, nombre, n, pct}] (las más frecuentes, p. ej. «Flemático-melancólico») }.
 * Si hay menos de MIN_ANONIMATO con test: { suficiente: false, conTest, total }.
 */
export function informeTemperamento(alumnos, { minimo = MIN_ANONIMATO } = {}) {
  const claves = alumnos.map((a) => a.temperamento).filter((t) => typeof t === 'string' && /^(COL|MEL|SAN|FLE)/.test(t));
  const base = { conTest: claves.length, total: alumnos.length };
  if (claves.length < minimo) return { suficiente: false, ...base };
  const pct = (n) => Math.round((n / claves.length) * 100);
  const dominante = TEMPERAMENTOS.map((t) => {
    const n = claves.filter((c) => c.startsWith(t.clave)).length;
    return { clave: t.clave, nombre: t.nombre, n, pct: pct(n) };
  }).sort((a, b) => b.n - a.n);
  const cuenta = {};
  for (const c of claves) cuenta[c] = (cuenta[c] ?? 0) + 1;
  const combinaciones = Object.entries(cuenta)
    .map(([clave, n]) => ({ clave, nombre: nombreCombinacion(clave), n, pct: pct(n) }))
    .sort((a, b) => b.n - a.n || a.clave.localeCompare(b.clave));
  return { suficiente: true, ...base, dominante, combinaciones };
}

/**
 * Virtud-desafío más repetida en el grupo, según el perfil completo de cada uno (CHALLENGE_VIRTUE, sacado de las
 * guías personales del temperamento). { clave, n, pct } o null.
 */
export function desafioDelGrupo(alumnos, mapa = CHALLENGE_VIRTUE) {
  const cuenta = {};
  let n = 0;
  for (const a of alumnos) {
    const v = mapa[a.temperamento];
    if (!v) continue;
    const base = v.startsWith('humildad') ? 'humildad' : v; // humildad fraterna / fundamental → humildad
    cuenta[base] = (cuenta[base] ?? 0) + 1;
    n += 1;
  }
  const top = Object.entries(cuenta).sort((x, y) => y[1] - x[1])[0];
  return top ? { clave: top[0], n: top[1], pct: Math.round((top[1] / n) * 100) } : null;
}

const NOMBRE_DESAFIO = { humildad: 'la humildad', magnanimidad: 'la magnanimidad', audacia: 'la audacia', resistencia: 'la resistencia' };

/**
 * Lectura del informe de temperamento. Solo datos (qué predomina y qué virtud-desafío se repite), sin
 * interpretaciones propias: los textos de fondo los pondrá Formación desde las fuentes de Havard.
 */
export function lecturaTemperamento(inf, alumnos = []) {
  if (!inf?.suficiente) return [];
  const top = inf.dominante[0];
  const comb = inf.combinaciones[0];
  const out = [`Predomina el temperamento ${top.nombre.toLowerCase()}: lo tiene como principal el ${top.pct} % del grupo.`];
  if (comb) out.push(`El perfil más repetido es ${comb.nombre.toLowerCase()} (${comb.pct} %).`);
  const d = desafioDelGrupo(alumnos);
  if (d) out.push(`Para el ${d.pct} % la virtud-desafío es ${NOMBRE_DESAFIO[d.clave] ?? d.clave}: es la que más conviene trabajar en las sesiones de grupo.`);
  return out;
}

// ── Informe de carácter (media de las medias) ──

export const VIRTUDES_INFORME = [
  { clave: 'magnanimidad', nombre: 'Magnanimidad' },
  { clave: 'humildad', nombre: 'Humildad' },
  { clave: 'prudencia', nombre: 'Prudencia' },
  { clave: 'fortaleza', nombre: 'Fortaleza' },
  { clave: 'dominio', nombre: 'Dominio de sí' },
  { clave: 'justicia', nombre: 'Justicia' },
];

// Mismos umbrales que el test de carácter (characterScoring.js): <40 por construir, <70 en camino, ≥70 muy presente.
export const etapaVirtud = (pct) => (pct < 40 ? 'Por construir' : pct < 70 ? 'En camino' : 'Muy presente');

/**
 * Informe de carácter de un conjunto de GRUPOS: la media de las medias.
 * Primero la media de cada virtud en cada grupo; luego la media de esas medias (así un grupo grande no tapa a
 * uno pequeño). Solo cuentan los grupos con al menos MIN_ANONIMATO tests.
 * { suficiente, gruposConDatos, gruposSinDatos, personasConTest, virtudes: [{clave, nombre, que, pct, etapa}],
 *   fuerte, debil } — virtudes ordenadas de mayor a menor.
 */
export function informeCaracter(grupos, { minimo = MIN_ANONIMATO } = {}) {
  const mediasGrupo = [];
  let personasConTest = 0;
  let gruposSinDatos = 0;
  for (const g of grupos) {
    const conTest = g.alumnos.filter((a) => a.caracter && VIRTUDES_INFORME.every((v) => Number.isFinite(a.caracter[v.clave])));
    if (conTest.length < minimo) { gruposSinDatos += 1; continue; }
    personasConTest += conTest.length;
    mediasGrupo.push(Object.fromEntries(VIRTUDES_INFORME.map((v) => [v.clave, media(conTest.map((a) => a.caracter[v.clave]))])));
  }
  const base = { gruposConDatos: mediasGrupo.length, gruposSinDatos, personasConTest };
  if (!mediasGrupo.length) return { suficiente: false, ...base };
  const virtudes = VIRTUDES_INFORME.map((v) => {
    const pct = Math.round(media(mediasGrupo.map((m) => m[v.clave])));
    return { ...v, pct, etapa: etapaVirtud(pct) };
  }).sort((a, b) => b.pct - a.pct);
  return { suficiente: true, ...base, virtudes, fuerte: virtudes[0], debil: virtudes[virtudes.length - 1] };
}

const conArticulo = (v) => (v.clave === 'dominio' ? 'el dominio de sí' : `la ${v.nombre.toLowerCase()}`);

/**
 * Explicación del informe de carácter, solo con los datos: la más alta, la más baja y cuántas están en cada
 * tramo (los mismos tramos que ve cada persona en su resultado). El «porqué» de fondo de cada virtud lo
 * redactará Formación desde las fuentes de Havard.
 */
export function lecturaCaracter(inf) {
  if (!inf?.suficiente) return [];
  const { fuerte, debil, virtudes } = inf;
  const tramo = (t) => virtudes.filter((v) => v.etapa === t).length;
  const out = [
    `La virtud más presente es ${conArticulo(fuerte)}, con un ${fuerte.pct} % de media (${fuerte.etapa.toLowerCase()}).`,
    `La que más margen tiene es ${conArticulo(debil)}, con un ${debil.pct} % (${debil.etapa.toLowerCase()}): es un buen punto de partida para las sesiones de grupo.`,
  ];
  const partes = [['Muy presente', 'muy presentes'], ['En camino', 'en camino'], ['Por construir', 'por construir']]
    .map(([t, txt]) => [tramo(t), txt]).filter(([n]) => n > 0).map(([n, txt]) => `${n} ${txt}`);
  out.push(`De las 6 virtudes: ${partes.join(', ')}.`);
  return out;
}

// ── Calendario por capas ──

/**
 * Los calendarios que afectan a un grupo, del más cercano al más lejano: [grupo, centro, organización].
 * Se pasan a resolverCalendario (lib/calendarioDesbloqueo.js), que se queda con la capa más cercana.
 */
export function capasCalendario(arbol, grupoId) {
  const camino = [];
  const visitar = (n, ruta) => {
    const g = (n.grupos ?? []).find((x) => x.id === grupoId);
    if (g) { camino.push(g, n, ...ruta); return true; }
    return (n.centros ?? []).some((c) => visitar(c, [n, ...ruta]));
  };
  if (arbol) visitar(arbol, []);
  return camino.map((n) => n.calendario ?? null);
}

/** Licencias de la organización: cada alumno y cada líder ocupa una (todos hacen la formación). */
export function licenciasOrg(nodo) {
  const ids = new Set();
  for (const g of gruposDe(nodo)) {
    for (const a of g.alumnos) ids.add(a.id);
    if (g.lider?.id && g.lider.id !== nodo.director?.id) ids.add(g.lider.id);
  }
  return ids.size;
}

/**
 * Las filas con las que se calculan los informes de un grupo.
 *   · Datos de ejemplo: los propios alumnos (traen temperamento y carácter).
 *   · Datos reales (mi_organizacion): los tests NO vienen por persona. Cada grupo trae `tests` con dos listas
 *     anónimas y barajadas (temperamentos y carácter), solo si hay al menos 5 de cada. Aquí se convierten en filas
 *     sin nombre, tantas como personas tenga el grupo, para que los informes cuenten igual («X de Y personas»).
 *     Las dos listas no van emparejadas: la fila i no es la misma persona en una y otra.
 */
export function filasDeInforme(grupo) {
  if (!grupo.tests) return grupo.alumnos;
  const temps = grupo.tests.temperamentos ?? [];
  const cars = grupo.tests.caracteres ?? [];
  const n = Math.max(grupo.alumnos.length, temps.length, cars.length);
  return Array.from({ length: n }, (_, i) => ({ id: `${grupo.id}-anonimo-${i}`, temperamento: temps[i] ?? null, caracter: cars[i] ?? null }));
}
