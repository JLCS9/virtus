// La meta de carácter de un ciclo: qué virtud se trabaja y de qué casilla salen los retos.
// Lógica pura, sin React ni red. Contenido: src/data/biblioteca-retos.json (24 casillas).
//
//  · Sin test de carácter, la virtud es la virtud-desafío del tipo (los 12 perfiles).
//  · Con test, la de porcentaje global más bajo; si la virtud-desafío queda a menos de MARGEN_EMPATE
//    puntos de la más baja, gana la virtud-desafío.
//  · La casilla cruza la virtud de la meta con el temperamento DOMINANTE ('HUM-COL'). El secundario
//    solo interviene cuando la meta es la propia virtud-desafío: entonces filtra por aspecto.
//
// La virtud se fija al empezar el ciclo: quien llama guarda el resultado y no vuelve a calcularlo
// hasta el ciclo siguiente.

import { CHALLENGE_VIRTUE } from '../account/challengeVirtues.js';

/** Puntos por debajo de los cuales la virtud-desafío «empata» con la más baja del test. */
export const MARGEN_EMPATE = 5;

/** Las seis virtudes con las claves de `test_results.self` y su código de casilla. El orden decide
 *  los empates exactos entre virtudes que no son la virtud-desafío. */
export const CODIGO_VIRTUD = {
  magnanimidad: 'MAG', humildad: 'HUM', prudencia: 'PRU', fortaleza: 'FOR', dominio: 'DOM', justicia: 'JUS',
};
export const VIRTUDES_META = Object.keys(CODIGO_VIRTUD);

const TEMPS = ['COL', 'MEL', 'SAN', 'FLE'];

// Cada virtud-desafío (account/challengeVirtues.js): la virtud del test a la que pertenece y el aspecto
// que recorta dentro de su casilla.
const DESAFIO = {
  humildad:             { virtud: 'humildad',     aspecto: null },
  humildad_fraterna:    { virtud: 'humildad',     aspecto: 'servir' },
  humildad_fundamental: { virtud: 'humildad',     aspecto: 'conocimiento_de_si' },
  audacia:              { virtud: 'fortaleza',    aspecto: 'audacia' },
  resistencia:          { virtud: 'fortaleza',    aspecto: 'resistencia' },
  magnanimidad:         { virtud: 'magnanimidad', aspecto: null },
};

/**
 * 'COL-SAN' → { clave, dominante: 'COL', secundario: 'SAN', desafio: 'humildad_fundamental',
 *               virtud: 'humildad', aspecto: 'conocimiento_de_si' }.
 * Puro o mixto lo decide el test de temperamento y viene en la clave ('SAN' o 'SAN-COL').
 * null si la clave no es uno de los 12 tipos.
 */
export function tipoDe(clave) {
  const desafio = CHALLENGE_VIRTUE[clave];
  if (!desafio || !DESAFIO[desafio]) return null;
  const [dominante, secundario = null] = String(clave).split('-');
  if (!TEMPS.includes(dominante)) return null;
  return { clave, dominante, secundario, desafio, ...DESAFIO[desafio] };
}

/**
 * La virtud de la meta.
 *   clave    perfil de temperamento ('SAN', 'SAN-COL').
 *   valores  porcentajes globales del último test de carácter ({ humildad: 62, … }) o null si no lo ha hecho.
 *   excluir  virtudes que no pueden salir (p. ej. la que acaba de trabajar, si salta el mini-test).
 * Devuelve { virtud, motivo: 'temperamento' | 'test', esDesafio, empate } o null si no hay tipo.
 *   empate: con test, la virtud-desafío no era la más baja pero estaba dentro del margen.
 */
export function elegirVirtud({ clave, valores = null, excluir = [] }) {
  const tipo = tipoDe(clave);
  if (!tipo) return null;

  const candidatas = VIRTUDES_META.filter((v) => !excluir.includes(v) && Number.isFinite(Number(valores?.[v])));
  if (!valores || !candidatas.length) {
    return { virtud: tipo.virtud, motivo: 'temperamento', esDesafio: true, empate: false };
  }

  // La más baja; a igualdad exacta, la primera en el orden de VIRTUDES_META.
  const masBaja = candidatas.reduce((min, v) => (Number(valores[v]) < Number(valores[min]) ? v : min));
  if (masBaja === tipo.virtud) return { virtud: masBaja, motivo: 'test', esDesafio: true, empate: false };

  const distancia = candidatas.includes(tipo.virtud) ? Number(valores[tipo.virtud]) - Number(valores[masBaja]) : Infinity;
  if (distancia < MARGEN_EMPATE) return { virtud: tipo.virtud, motivo: 'test', esDesafio: true, empate: true };
  return { virtud: masBaja, motivo: 'test', esDesafio: false, empate: false };
}

/**
 * La casilla de una virtud para un tipo: { id: 'HUM-COL', aspecto }.
 * `aspecto` solo va relleno cuando la virtud es la virtud-desafío del tipo y ese tipo recorta por aspecto.
 */
export function casillaDe({ clave, virtud }) {
  const tipo = tipoDe(clave);
  if (!tipo || !CODIGO_VIRTUD[virtud]) return null;
  return {
    id: `${CODIGO_VIRTUD[virtud]}-${tipo.dominante}`,
    aspecto: virtud === tipo.virtud ? tipo.aspecto : null,
  };
}

/** Todo junto, para fijarlo al empezar un ciclo: { virtud, motivo, esDesafio, empate, casilla, aspecto }. */
export function metaPara({ clave, valores = null, excluir = [] }) {
  const eleccion = elegirVirtud({ clave, valores, excluir });
  if (!eleccion) return null;
  const { id, aspecto } = casillaDe({ clave, virtud: eleccion.virtud });
  return { ...eleccion, casilla: id, aspecto };
}

/**
 * Los retos base de una meta: los de su casilla y, si hay filtro de aspecto, solo los de ese aspecto.
 * Devuelve { casilla, linea, retos } o null si la biblioteca no tiene la casilla.
 * Si el filtro dejara la casilla vacía (no pasa con el contenido actual), se ignora.
 */
export function retosDeLaMeta(biblioteca, { casilla, aspecto = null }) {
  const c = biblioteca?.casillas?.find((x) => x.id === casilla);
  if (!c) return null;
  const delAspecto = aspecto ? c.retos.filter((r) => r.aspecto === aspecto) : c.retos;
  return { casilla: c.id, linea: c.linea_de_trabajo, retos: delAspecto.length ? delAspecto : c.retos };
}
