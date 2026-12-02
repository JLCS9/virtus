// Mini-test de fin de ciclo: solo el bloque de preguntas de la virtud trabajada, con el mismo cálculo que
// el test de carácter completo (characterScoring.js). Lógica pura, sin React ni red.
//
// Cómo se puntúa: igual que el test completo, pero contando solo las preguntas del bloque de la virtud
// (P1…P8, C1…C10, etc.) y sus pesos en los dos aspectos de ESA virtud. El denominador de cada aspecto es la
// suma de esos pesos. Dos consecuencias, las dos buscadas:
//   · Prudencia: en el test completo la pregunta C1 (fortaleza) suma 0,1 a deliberación (denominador 5,1).
//     En el mini-test de prudencia C1 no se pregunta, así que prudencia se calcula solo con sus ocho
//     preguntas (denominador 5). El porcentaje puede diferir en décimas del que daría el test completo.
//   · Fortaleza: su mini-test sí incluye C1, pero solo se actualiza la fortaleza; la prudencia no se toca.
// En las otras cuatro virtudes el resultado es idéntico al del test completo con las mismas respuestas.

import { VIRTUDES } from './virtudes.js';

/** Cada cuántos meses se sugiere repetir el test de carácter completo. */
export const MESES_TEST_COMPLETO = 6;

const codigoDe = (virtud) => VIRTUDES.find((v) => v.clave === virtud)?.codigo ?? null;
const dos = (x) => Math.round(x * 100) / 100;

/** Las preguntas del bloque de una virtud, en el orden del test: [{ code, text, weights }]. */
export function preguntasDeVirtud(test, virtud) {
  const codigo = codigoDe(virtud);
  if (!codigo) return [];
  return test.questions.filter((q) => new RegExp(`^${codigo}\\d+$`).test(q.code));
}

/**
 * Puntúa el mini-test. `respuestas` va en el orden de `preguntasDeVirtud` (valores −1 … +1; lo que falte o
 * no sea un número cuenta 0). Devuelve { global, passive, active } en 0–100 con dos decimales, o null si
 * la virtud no existe.
 */
export function puntuarMiniTest(test, virtud, respuestas = []) {
  const v = test.virtues.find((x) => x.code === codigoDe(virtud));
  if (!v) return null;
  const ip = test.facets.findIndex((f) => f.key === v.passive_facet);
  const ia = test.facets.findIndex((f) => f.key === v.active_facet);
  let crudoP = 0; let crudoA = 0; let denomP = 0; let denomA = 0;
  preguntasDeVirtud(test, virtud).forEach((q, i) => {
    const r = typeof respuestas[i] === 'number' && Number.isFinite(respuestas[i]) ? respuestas[i] : 0;
    crudoP += r * q.weights[ip]; denomP += q.weights[ip];
    crudoA += r * q.weights[ia]; denomA += q.weights[ia];
  });
  const pct = (crudo, denom) => (denom ? dos(((crudo / denom + 1) / 2) * 100) : null);
  return { global: pct(crudoP + crudoA, denomP + denomA), passive: pct(crudoP, denomP), active: pct(crudoA, denomA) };
}

/**
 * El resultado que se guarda tras el mini-test (fila nueva de test_results, kind 'character'): las otras
 * cinco virtudes copiadas del último resultado y la trabajada con sus valores nuevos, más la marca de que es
 * parcial y de qué virtud. `anterior` es {valores, facetas} (resultadoCaracter() del último resultado).
 */
export function resultadoParcial(anterior, virtud, puntuacion) {
  if (!anterior?.valores || !puntuacion || !codigoDe(virtud)) return null;
  const self = Object.fromEntries(VIRTUDES.map((v) => [v.clave, Math.round(anterior.valores[v.clave])]));
  self[virtud] = Math.round(puntuacion.global);
  return {
    self,
    facets: { ...(anterior.facetas ?? {}), [virtud]: { passive: puntuacion.passive, active: puntuacion.active } },
    parcial: { virtud },
  };
}

// ───────────── Test completo ─────────────

/** ¿La fila de test_results es un test completo? (las de mini-test llevan `result.parcial`). */
export const esCompleto = (fila) => Boolean(fila?.result) && !fila.result.parcial;

/** El último test completo entre las filas (de la más reciente a la más antigua), o null. */
export const ultimoCompleto = (filas = []) => filas.find(esCompleto) ?? null;

/** ¿Toca sugerir repetir el test completo? Si el último tiene más de MESES_TEST_COMPLETO meses. */
export function sugerirTestCompleto(filas, ahora = new Date()) {
  const ultimo = ultimoCompleto(filas);
  if (!ultimo?.taken_at) return false;
  const limite = new Date(ultimo.taken_at);
  limite.setMonth(limite.getMonth() + MESES_TEST_COMPLETO);
  return ahora >= limite;
}
