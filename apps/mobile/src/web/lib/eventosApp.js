// Eventos de la App (Magna) para medir la beta (D4 / Álvaro, 7-dic-2026). Se guardan en public.eventos_app
// (account/eventos.js) y van también al dataLayer. Módulo puro: sin React ni Supabase.
//
// PRIVACIDAD: nunca texto escrito por la persona ni el texto de las preguntas de la IA. Solo ids, flujo,
// capítulo y contadores. El contexto no pasa de 2 KB.

export const MAX_CONTEXTO = 2000;

/** Hash corto y estable (FNV-1a, 32 bits, en base 36) para identificar una idea de la IA sin guardar su texto. */
export function hashCorto(texto) {
  let h = 0x811c9dc5;
  for (const ch of String(texto ?? '')) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(36);
}

/** De una tarjeta de Citas: { tipo, ref, origen }. 'catalogo' | 'ia_generada' | 'ia_cita_adaptada'. */
export function datosDeTarjeta(t) {
  if (!t || t.tipo === 'definicion') return null;
  if (t.tipo === 'cita') return { tipo: 'cita', ref: t.cita?.id ?? null, origen: t.paraTi ? 'ia_cita_adaptada' : 'catalogo' };
  if (t.tipo === 'reto') return { tipo: 'reto', ref: t.reto?.id ?? null, origen: 'catalogo' };
  if (t.tipo === 'idea' && t.idea) return { tipo: 'idea', ref: `idea-${hashCorto(t.idea.pregunta)}`, origen: 'ia_generada' };
  return null;
}

/** Quita lo vacío y descarta contextos de más de 2 KB (se guarda el evento sin contexto). */
export function limpiarContexto(contexto) {
  const limpio = {};
  for (const [k, v] of Object.entries(contexto ?? {})) if (v !== undefined && v !== null && v !== '') limpio[k] = v;
  try { return JSON.stringify(limpio).length <= MAX_CONTEXTO ? limpio : {}; } catch { return {}; }
}

/** Id de una reflexión para enlazar sus eventos (empezar → profundizar → siguiente → cerrar). */
export function nuevoIdReflexion() {
  try { if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID(); } catch { /* sin crypto */ }
  return `r-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Nombre corto y fijo de cada pantalla de la App (app_pantalla), sin ids: la primera parte de la ruta tras /app.
const PANTALLAS = {
  '': 'hoy', camino: 'camino', citas: 'citas', reflexion: 'reflexion', personas: 'entorno', formacion: 'formacion',
  caracter: 'caracter', perfil: 'perfil', 'mi-perfil': 'mi_perfil', horarios: 'horarios', mision: 'mision',
  bienvenida: 'bienvenida', colaboradores: 'colaboradores', colaborar: 'colaborar', organizacion: 'organizacion', pago: 'pago',
};
export function pantallaDeRuta(pathname) {
  const m = String(pathname ?? '').match(/\/app(?:\/([^/?#]*))?/);
  if (!m) return null;
  return PANTALLAS[m[1] ?? ''] ?? 'otra';
}

/** Segundos de un tramo de app_sesion: entre 1 y 60 (null si no hay nada que contar). */
export function segundosDeTramo(desde, hasta) {
  const s = Math.round((hasta - desde) / 1000);
  return s >= 1 ? Math.min(60, s) : null;
}
