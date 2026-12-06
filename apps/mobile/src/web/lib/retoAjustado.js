// El reto del día ajustado por el modelo de lenguaje propio. Lógica pura, sin React ni red: la usan el
// worker (que pide el ajuste y lo comprueba antes de guardarlo) y el portal (que lo vuelve a comprobar
// antes de enseñarlo).
//
// El modelo NO crea ni elige retos. Recibe una variante de la biblioteca, ya elegida por
// lib/opcionesReto.js, y como mucho la ajusta a la situación de la persona («en tu trabajo» en lugar de
// «en tu trabajo o tus estudios»). Lo normal es que la devuelva igual. Si lo que devuelve no pasa
// `falloDeAjuste`, no se guarda ni se enseña: se usa la variante tal cual. Medido el 5-12-2026 con
// Gemma 4 E4B: cuatro de cinco casos bien, y el quinto (se le pasó el propósito de ayer y sustituyó el
// reto) lo detecta la comprobación. Por eso el propósito no se le pasa.

/** Cambia al tocar el prompt: se guarda con cada ajuste para saber qué versión lo escribió. */
export const VERSION_PROMPT = 'reto-1';

export const PROMPT_RETO = `Ajustas un reto diario ya aprobado a la situación de una persona. No creas retos nuevos.

# QUÉ DEVUELVES
Solo el reto, en una o dos frases, con el mismo tono (de tú, en imperativo). 40 palabras como máximo. Sin comillas, sin explicación, nada antes ni después.

# REGLAS
- Si no hay nada que ajustar, devuelve el reto exactamente igual. Es lo normal.
- Solo puedes concretar con lo que aparece en SITUACIÓN: por ejemplo, dejar "tu trabajo" si la persona trabaja y no estudia.
- No cambies lo que hay que hacer, ni cuánto, ni cuándo.
- No añadas personas con nombre, lugares, hechos ni motivos ("para…", "porque…").
- Sin elogios ni consejos. No menciones a Dios ni la religión.`;

const OCUPACION = { estudio: 'estudia', trabajo: 'trabaja', casa: 'cuida de su casa o su familia', jubilado: 'está jubilada', busca_trabajo: 'busca trabajo' };
const CONVIVENCIA = { padres: 'sus padres', solo: 'nadie (vive sola)', pareja: 'su pareja', pareja_hijos: 'su pareja y sus hijos', hijos: 'sus hijos', otros: 'otras personas' };

/** La situación de la persona (fila de situacion_personal) como líneas para el prompt. Sin datos: []. */
export function lineasDeSituacion(situacion) {
  if (!situacion) return [];
  const lineas = [];
  if (OCUPACION[situacion.ocupacion]) lineas.push(`ocupación: ${OCUPACION[situacion.ocupacion]}`);
  if (['estudio', 'trabajo'].includes(situacion.ocupacion)) lineas.push(`tiene personas a su cargo: ${situacion.dirige_personas ? 'sí' : 'no'}`);
  if (CONVIVENCIA[situacion.convivencia]) lineas.push(`vive con: ${CONVIVENCIA[situacion.convivencia]}`);
  return lineas;
}

/** El mensaje que se envía al modelo para ajustar `texto`. */
export function peticionDeAjuste({ texto, situacion }) {
  const lineas = lineasDeSituacion(situacion);
  return `RETO\n${texto}\n\nSITUACIÓN\n${lineas.join('\n') || '(sin datos)'}`;
}

const sinAcentos = (x) => String(x).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const palabrasClave = (x) => new Set(sinAcentos(x).split(/[^a-zñ]+/).filter((w) => w.length > 4));
const MOTIVO = /\bpara (que|vencer|cumplir|lograr|mejorar|conseguir)\b|\bporque\b|\bya que\b/i;

/** Lo que devolvió el modelo, sin comillas ni espacios alrededor. */
export const limpiarAjuste = (texto) => String(texto ?? '').trim().replace(/^["«“]+|["»”]+$/g, '').trim();

/**
 * Por qué no vale un ajuste (texto corto, para el registro), o null si vale. 'igual' no es un fallo del
 * modelo: significa que no hay nada que guardar.
 */
export function falloDeAjuste({ original, ajustado, situacion = null }) {
  const reto = limpiarAjuste(ajustado);
  if (!reto) return 'vacio';
  if (reto === String(original).trim()) return 'igual';
  if (reto.length > 500) return 'largo';
  const palabras = reto.split(/\s+/).filter(Boolean);
  if (palabras.length > 40) return 'largo';
  if (/[{}[\]<>]/.test(reto)) return 'llaves';
  if (/[?¿]/.test(reto) && !/[?¿]/.test(original)) return 'pregunta';
  if ((reto.match(/[.!…]+(\s|$)/g) || []).length > Math.max(2, (String(original).match(/[.!…]+(\s|$)/g) || []).length)) return 'frases';
  // Nombres propios: una mayúscula que no abre frase y que no estaba en el reto original.
  const enOriginal = new Set([...String(original).matchAll(/\p{Lu}\p{Ll}+/gu)].map((m) => m[0]));
  const propios = [...reto.matchAll(/(?<![.!¡¿…]\s)(?<!^)\b\p{Lu}\p{Ll}+/gu)].map((m) => m[0]).filter((w) => !enOriginal.has(w));
  if (propios.length) return 'nombres';
  // ¿Sigue siendo el mismo reto? Debe conservar la mayoría de sus palabras y no añadir contenido.
  const antes = palabrasClave(original);
  const ahora = palabrasClave(reto);
  const conserva = [...antes].filter((w) => ahora.has(w)).length / (antes.size || 1);
  if (conserva < 0.6) return 'otro_reto';
  const deSituacion = sinAcentos(lineasDeSituacion(situacion).join(' '));
  const nuevas = [...ahora].filter((w) => !antes.has(w) && !deSituacion.includes(w));
  if (nuevas.length > 3) return 'anade';
  if (MOTIVO.test(reto) && !MOTIVO.test(original)) return 'motivo';
  if (/\bdios\b|rezar|oraci[oó]n|\brezo\b/i.test(reto) && !/\bdios\b|rezar|oraci[oó]n|\brezo\b/i.test(original)) return 'religioso';
  return null;
}

/**
 * El texto que se enseña para una opción del día: el ajuste guardado para esa variante si sigue valiendo
 * (misma variante, mismo texto original y pasa las comprobaciones), o el de la biblioteca.
 * `ajustes`: filas de camino_reto_ajustado [{ fecha, reto_id, original, texto }].
 */
export function textoDeOpcion(opcion, { ajustes = [], fecha, situacion = null } = {}) {
  const fila = ajustes.find((a) => a.fecha === fecha && a.reto_id === opcion.id);
  if (!fila || fila.original !== opcion.texto) return opcion.texto;
  return falloDeAjuste({ original: opcion.texto, ajustado: fila.texto, situacion }) ? opcion.texto : limpiarAjuste(fila.texto);
}
