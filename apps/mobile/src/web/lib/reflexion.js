// Lógica pura del cuaderno de reflexión (src/app/reflexion/Reflexion.jsx).
//
// Una hoja es una lista de bloques, en orden: { tipo: 'texto', valor } es lo que escribe la persona;
// { tipo: 'nota', valor, origen, riesgo? } es lo que añade «Profundizar». Siempre acaba en un bloque de texto.

/** Mínimo de palabras nuevas (desde la última nota) para poder pedir otra. El servidor exige lo mismo en total. */
export const MIN_PALABRAS = 5;

export const hojaVacia = () => [{ tipo: 'texto', valor: '' }];

export function contarPalabras(texto) {
  return String(texto ?? '').trim().split(/\s+/).filter(Boolean).length;
}

/** Solo lo que ha escrito la persona, con un salto entre bloques. */
export function textoDe(bloques) {
  return bloques.filter((b) => b.tipo === 'texto').map((b) => b.valor.trim()).filter(Boolean).join('\n\n');
}

export const notasDe = (bloques) => bloques.filter((b) => b.tipo === 'nota' && !b.riesgo).map((b) => b.valor);

/** Cuántas veces se puede «Profundizar» en una hoja: es un cuaderno, no una conversación (igual en api/magnaReflexion.mjs). */
export const MAX_PROFUNDIZAR = 3;
/** ¿Quedan notas por pedir en esta hoja? */
export const quedaProfundizar = (bloques) => notasDe(bloques).length < MAX_PROFUNDIZAR;

/** ¿Hay algo nuevo sobre lo que profundizar? Cuenta lo escrito después de la última nota. */
export function puedeProfundizar(bloques) {
  const ultimo = bloques[bloques.length - 1];
  return ultimo?.tipo === 'texto' && contarPalabras(ultimo.valor) >= MIN_PALABRAS;
}

/** Añade una nota al final y deja debajo un bloque vacío para seguir escribiendo. */
export function conNota(bloques, nota) {
  return [...bloques, { tipo: 'nota', ...nota }, { tipo: 'texto', valor: '' }];
}

/** Minutos enteros para enseñar al cerrar: nunca menos de 1. */
export function minutosDe(segundos) {
  return Math.max(1, Math.round((Number(segundos) || 0) / 60));
}

/** El resumen de una hoja al cerrarla. */
export function cierreDe(bloques, segundos) {
  const texto = textoDe(bloques);
  return { texto, notas: notasDe(bloques), palabras: contarPalabras(texto), segundos: Math.max(0, Math.round(segundos)), minutos: minutosDe(segundos) };
}

/**
 * Parte lo que dice el guion de la misión en lo que enseña una hoja: { contexto, pregunta, subtexto }.
 * El último párrafo es la pregunta (su primera línea) y su ayuda (el resto); lo anterior es contexto que se
 * lee antes: la frase que se está probando, o las formulaciones propuestas.
 */
export function hojaDeMision(texto) {
  const parrafos = String(texto ?? '').trim().split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const [pregunta = '', ...ayuda] = (parrafos.pop() ?? '').split('\n').map((l) => l.trim()).filter(Boolean);
  return { contexto: parrafos.join('\n\n') || null, pregunta, subtexto: ayuda.join(' ') || null };
}

/**
 * El historial agrupado por meses para Camino: [{ mes: '2026-12', reflexiones }], lo más reciente primero.
 * Cada reflexión lleva `extracto`: el principio de lo que escribió la persona (sin las notas).
 */
export function historialPorMeses(reflexiones = [], largo = 140) {
  const meses = [];
  const orden = [...reflexiones].filter((r) => /^\d{4}-\d{2}-\d{2}/.test(r?.fecha ?? '')).sort((a, b) => (a.fecha < b.fecha ? 1 : a.fecha > b.fecha ? -1 : 0));
  for (const r of orden) {
    const mes = r.fecha.slice(0, 7);
    const propio = (r.bloques ?? []).filter((b) => b.tipo !== 'nota').map((b) => String(b.valor ?? '').trim()).filter(Boolean).join(' ');
    const extracto = propio.length > largo ? `${propio.slice(0, largo).replace(/\s+\S*$/, '')}…` : propio;
    if (meses[meses.length - 1]?.mes !== mes) meses.push({ mes, reflexiones: [] });
    meses[meses.length - 1].reflexiones.push({ ...r, extracto });
  }
  return meses;
}

/**
 * El Camino por días: [{ mes: '2026-12', dias: [{ fecha, reflexiones, gustan }] }], lo más reciente primero.
 * Cada día junta todo lo de esa fecha: las reflexiones (con su `extracto`, la diaria primero y el resto en el
 * orden en que llegan) y lo que la persona marcó con «me gusta» ese día (`guardados`: lo de account/gustan.js;
 * los que no tienen fecha no entran). `resumenes`: { fecha: texto }, el resumen de cada día que escribe la IA
 * (api/magnaDias.mjs); cada día lleva el suyo en `resumen` (null si no hay). `retos`: { fecha: { reto_id, texto } },
 * el reto que tuvo cada día (api/magnaReto.mjs); cada día lleva el suyo en `reto` (null si no hay).
 */
export function historialPorDias(reflexiones = [], guardados = [], resumenes = {}, retos = {}) {
  const dias = new Map();
  const dia = (fecha) => { if (!dias.has(fecha)) dias.set(fecha, { fecha, reflexiones: [], gustan: [] }); return dias.get(fecha); };
  for (const m of historialPorMeses(reflexiones)) for (const r of m.reflexiones) dia(r.fecha.slice(0, 10)).reflexiones.push(r);
  for (const g of guardados) if (/^\d{4}-\d{2}-\d{2}/.test(g?.fecha ?? '')) dia(g.fecha.slice(0, 10)).gustan.push(g);
  const meses = [];
  for (const d of [...dias.values()].sort((a, b) => (a.fecha < b.fecha ? 1 : -1))) {
    d.reflexiones.sort((a, b) => (b.flujo === 'diaria') - (a.flujo === 'diaria'));
    d.resumen = (d.reflexiones.length && resumenes?.[d.fecha]) || null;
    d.reto = retos?.[d.fecha]?.reto_id ? retos[d.fecha] : null;
    const mes = d.fecha.slice(0, 7);
    if (meses[meses.length - 1]?.mes !== mes) meses.push({ mes, dias: [] });
    meses[meses.length - 1].dias.push(d);
  }
  return meses;
}

/** Lo de un día concreto: { fecha, reflexiones, gustan } (vacío si no hay nada). */
export function diaDelCamino(fecha, reflexiones = [], guardados = [], resumenes = {}, retos = {}) {
  for (const m of historialPorDias(reflexiones, guardados, resumenes, retos)) { const d = m.dias.find((x) => x.fecha === fecha); if (d) return d; }
  return { fecha, reflexiones: [], gustan: [], resumen: null, reto: null };
}
