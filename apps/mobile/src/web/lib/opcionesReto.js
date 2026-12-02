// Motor diario de los retos. Lógica pura, sin React ni red.
//
// La app usa `retosPorAmbito`: la persona elige el entorno y ve un reto para ese entorno. `opcionesDelDia`
// (tres opciones a la vez) es el motor anterior; se conserva con sus pruebas por si se vuelve a esa forma.
//
// Reglas (encargo «metas y retos», cambio 5, y LÉEME de la biblioteca 2.0.0):
//  1. Candidatas: las variantes de la casilla (y del aspecto, si lo hay) cuyo ámbito está disponible
//     para la persona y cuyas condiciones cumple todas.
//  2. Siempre tres retos base distintos; tres ámbitos distintos cuando se pueda (si no, se repite uno).
//  3. Si la persona dijo cómo es su día, la primera opción es de ese ámbito.
//  4. Primero las variantes que llevan más tiempo sin ofrecerse; las nunca vistas, antes.
//  5. No se ofrece un reto base elegido en los últimos DIAS_SIN_REPETIR días, salvo que no haya alternativa.
//  6. Dos variantes del mismo reto en el mismo ámbito: si cumple la condicionada, solo esa.

import { diferenciaDias } from './camino.js';
import { retosDeLaMeta } from './metas.js';

export const NUM_OPCIONES = 3;
export const DIAS_SIN_REPETIR = 7;

// Las respuestas de situación de la bienvenida. Los ids son los que se guardan en la cuenta.
export const OCUPACIONES = ['estudio', 'trabajo', 'casa', 'jubilado', 'busca_trabajo'];
export const CONVIVENCIAS = ['padres', 'solo', 'pareja', 'pareja_hijos', 'hijos', 'otros'];

/** Las condiciones de la biblioteca que cumple una persona: { ocupacion, dirige_personas, convivencia }. */
export function condicionesDe(situacion = {}) {
  const c = new Set();
  if (situacion?.dirige_personas === true) c.add('dirige_personas');
  if (['pareja_hijos', 'hijos'].includes(situacion?.convivencia)) c.add('tiene_hijos');
  if (['pareja', 'pareja_hijos'].includes(situacion?.convivencia)) c.add('vive_en_pareja');
  return c;
}

/** Los ámbitos que se le pueden ofrecer: el profesional, solo a quien estudia o trabaja. */
export function ambitosDisponibles(biblioteca, situacion = {}) {
  return biblioteca.ambitos
    .filter((a) => !a.requiere_ocupacion || a.requiere_ocupacion.includes(situacion?.ocupacion))
    .map((a) => a.id);
}

/** Las variantes de un reto base que valen para la persona (reglas 1 y 6). */
export function variantesValidas(reto, { ambitos, condiciones }) {
  const validas = reto.variantes.filter((v) => ambitos.includes(v.ambito) && v.condiciones.every((k) => condiciones.has(k)));
  const conCondicion = new Set(validas.filter((v) => v.condiciones.length).map((v) => v.ambito));
  return validas.filter((v) => v.condiciones.length || !conCondicion.has(v.ambito));
}

/**
 * Las opciones para el día `fecha`.
 *   meta       { casilla, aspecto } (metas.js → metaPara).
 *   situacion  { ocupacion, dirige_personas, convivencia }.
 *   historial  días anteriores: [{ fecha, ofrecidas: [idVariante…], elegida: idVariante | null }].
 *   ambito     el ámbito del día que indicó la persona, o null.
 * Devuelve [{ id, reto, ambito, texto, aspecto }], la del ámbito indicado primero. Menos de tres solo si
 * la casilla no da para más (no pasa con el contenido actual). [] si no existe la casilla.
 */
export function opcionesDelDia({ biblioteca, meta, situacion = {}, historial = [], fecha, ambito = null }) {
  const casilla = meta && retosDeLaMeta(biblioteca, meta);
  if (!casilla) return [];
  const filtro = { ambitos: ambitosDisponibles(biblioteca, situacion), condiciones: condicionesDe(situacion) };
  const previos = historial.filter((d) => d.fecha < fecha);

  // Última vez que se ofreció cada variante y que se eligió cada reto base.
  const ofrecida = {};
  const elegido = {};
  for (const d of previos) {
    for (const id of d.ofrecidas ?? []) if (!(ofrecida[id] > d.fecha)) ofrecida[id] = d.fecha;
    const base = d.elegida && baseDe(d.elegida);
    if (base && !(elegido[base] > d.fecha)) elegido[base] = d.fecha;
  }

  let retos = casilla.retos
    .map((r) => ({ reto: r, variantes: variantesValidas(r, filtro) }))
    .filter((x) => x.variantes.length);

  // Regla 5: fuera los elegidos hace poco; si no quedan tres, vuelven los que llevan más sin elegirse.
  const reciente = (x) => elegido[x.reto.id] && diferenciaDias(elegido[x.reto.id], fecha) <= DIAS_SIN_REPETIR;
  const libres = retos.filter((x) => !reciente(x));
  if (libres.length < NUM_OPCIONES) {
    const vuelven = retos.filter(reciente).sort((a, b) => (elegido[a.reto.id] < elegido[b.reto.id] ? -1 : 1));
    retos = [...libres, ...vuelven.slice(0, NUM_OPCIONES - libres.length)];
  } else {
    retos = libres;
  }

  // Regla 4: puesto de cada variante, de la que más tiempo lleva sin ofrecerse a la más reciente.
  const todas = retos.flatMap((x) => x.variantes.map((v) => ({ id: v.id, reto: x.reto.id, ambito: v.ambito, texto: v.texto, aspecto: x.reto.aspecto })));
  todas.sort((a, b) => (ofrecida[a.id] ?? '').localeCompare(ofrecida[b.id] ?? ''));
  todas.forEach((v, i) => { v.puesto = i; });

  // Reglas 2 y 3: entre todos los tríos de retos base distintos, el que tiene el ámbito indicado, más
  // ámbitos distintos y, a igualdad, las variantes menos vistas. Son pocas (≤ 27): se prueban todos.
  const n = Math.min(NUM_OPCIONES, retos.length);
  let mejor = null;
  const probar = (trio, desde) => {
    if (trio.length === n) {
      const nota = [
        ambito && trio.some((v) => v.ambito === ambito) ? 1 : 0,
        new Set(trio.map((v) => v.ambito)).size,
        -trio.reduce((s, v) => s + v.puesto, 0),
      ];
      if (!mejor || esMejor(nota, mejor.nota)) mejor = { trio: [...trio], nota };
      return;
    }
    for (let i = desde; i < todas.length; i++) {
      if (trio.some((v) => v.reto === todas[i].reto)) continue;
      trio.push(todas[i]);
      probar(trio, i + 1);
      trio.pop();
    }
  };
  probar([], 0);
  if (!mejor) return [];

  return mejor.trio
    .sort((a, b) => (b.ambito === ambito) - (a.ambito === ambito) || a.puesto - b.puesto)
    .map(({ puesto, ...v }) => v);
}

/**
 * Un reto por entorno: la persona elige primero el entorno (ámbito) y entonces ve SU reto para ese entorno.
 * Devuelve [{ ambito, opcion }] con los ámbitos que tienen reto para ella, en el orden de la biblioteca
 * (profesional, familiar, social, personal). `opcion` es { id, reto, ambito, texto, aspecto }.
 * En cada ámbito, entre las variantes que le valen (reglas 1 y 6):
 *   · no sale un reto base elegido en los últimos DIAS_SIN_REPETIR días, salvo que en ese ámbito no haya
 *     otro (entonces, el que lleva más tiempo sin elegirse);
 *   · va primero la variante que lleva más tiempo sin enseñarse (las nunca vistas, antes); a igualdad, el
 *     orden de la biblioteca.
 * `historial`: [{ fecha, ofrecidas: [idVariante…] (las que llegó a ver), elegida: idVariante | null }].
 */
export function retosPorAmbito({ biblioteca, meta, situacion = {}, historial = [], fecha }) {
  const casilla = meta && retosDeLaMeta(biblioteca, meta);
  if (!casilla) return [];
  const filtro = { ambitos: ambitosDisponibles(biblioteca, situacion), condiciones: condicionesDe(situacion) };

  const vista = {};   // variante → última fecha en que se enseñó
  const elegido = {}; // reto base → última fecha en que se eligió
  for (const d of historial.filter((x) => x.fecha < fecha)) {
    for (const id of d.ofrecidas ?? []) if (!(vista[id] > d.fecha)) vista[id] = d.fecha;
    const base = d.elegida && baseDe(d.elegida);
    if (base && !(elegido[base] > d.fecha)) elegido[base] = d.fecha;
  }
  const reciente = (base) => Boolean(elegido[base]) && diferenciaDias(elegido[base], fecha) <= DIAS_SIN_REPETIR;

  const variantes = casilla.retos.flatMap((r) => variantesValidas(r, filtro)
    .map((v) => ({ id: v.id, reto: r.id, ambito: v.ambito, texto: v.texto, aspecto: r.aspecto })));

  return filtro.ambitos.flatMap((ambito) => {
    const delAmbito = variantes.filter((v) => v.ambito === ambito);
    if (!delAmbito.length) return [];
    const libres = delAmbito.filter((v) => !reciente(v.reto));
    // sort es estable: a igualdad se conserva el orden de la biblioteca.
    const opcion = libres.length
      ? [...libres].sort((a, b) => (vista[a.id] ?? '').localeCompare(vista[b.id] ?? ''))[0]
      : [...delAmbito].sort((a, b) => elegido[a.reto].localeCompare(elegido[b.reto]))[0];
    return [{ ambito, opcion }];
  });
}

/** 'FOR-SAN-03-FAM2' → 'FOR-SAN-03'. */
export const baseDe = (idVariante) => String(idVariante).split('-').slice(0, 3).join('-');

const esMejor = (a, b) => {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
};
