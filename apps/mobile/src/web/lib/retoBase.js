// El reto del día a partir de los retos BASE de la biblioteca (7-12-2026). Lógica pura, sin React ni red.
//
// El portal ya no elige una variante por entorno: manda al servidor los retos base de la casilla de la
// persona (virtud de su ciclo × temperamento), en su idioma, y el servidor elige uno y lo personaliza
// (api/magnaReto.mjs). Aquí está lo que el portal necesita para eso y para pintar el resultado.
//
// Textos: el español sale de biblioteca-retos.json (`texto_base`); inglés y francés, de
// retos-base-idiomas.json (scripts/extract-retos-base-csv.py). No hay ruso: se enseña el español.
import { retosDeLaMeta } from './metas.js';

/** El idioma en que hay retos para una cuenta ('es' | 'en' | 'fr'). */
export const idiomaDeReto = (lang) => (lang === 'en' || lang === 'fr' ? lang : 'es');

/** 'HUM-SAN-01-PRO' → 'HUM-SAN-01'. */
export const baseDe = (id) => String(id ?? '').split('-').slice(0, 3).join('-');

function retoBase(biblioteca, id) {
  for (const c of biblioteca?.casillas ?? []) {
    const r = (c.retos ?? []).find((x) => x.id === id);
    if (r) return r;
  }
  return null;
}

/** El texto de un reto base en el idioma de la cuenta, o null si no existe. Acepta el id de una variante. */
export function textoBase(biblioteca, idiomas, id, lang = 'es') {
  const reto = retoBase(biblioteca, baseDe(id));
  if (!reto) return null;
  const idioma = idiomaDeReto(lang);
  return (idioma !== 'es' && idiomas?.[reto.id]?.[idioma]) || String(reto.texto_base ?? '').trim() || null;
}

/**
 * Los retos base entre los que el servidor elige: los de la casilla del ciclo (y de su aspecto, si lo
 * recorta), en el idioma de la cuenta. [{ id, aspecto, texto }]; [] sin ciclo o sin casilla.
 */
export function candidatosBase({ biblioteca, idiomas, ciclo, lang = 'es' }) {
  const casilla = ciclo && retosDeLaMeta(biblioteca, { casilla: ciclo.casilla, aspecto: ciclo.aspecto });
  if (!casilla) return [];
  return casilla.retos.map((r) => ({ id: r.id, aspecto: r.aspecto ?? '', texto: textoBase(biblioteca, idiomas, r.id, lang) })).filter((c) => c.texto);
}

/**
 * El reto que se enseña un día: { id, texto, personaId, personal } o null.
 *   · `dia` (fila de camino_dia) con texto: el reto que aceptó con el Hoy anterior. Se respeta.
 *   · `sellado` ({ reto_id, texto, persona_id }): el que preparó el servidor. Con `texto`, es el personalizado
 *     (`personal: true`); sin él, el reto de la biblioteca con ese id: la variante exacta si era un sello
 *     antiguo y la cuenta está en español, y si no el reto base en su idioma.
 */
export function retoDelDia({ dia = null, sellado = null, biblioteca, idiomas, lang = 'es' }) {
  if (dia?.texto) return { id: dia.reto_id ?? null, texto: dia.texto, personaId: dia.persona_id ?? null, personal: false };
  if (!sellado?.reto_id) return null;
  if (sellado.texto) return { id: sellado.reto_id, texto: sellado.texto, personaId: sellado.persona_id ?? null, personal: true };
  const variante = idiomaDeReto(lang) === 'es' ? varianteDe(biblioteca, sellado.reto_id) : null;
  const texto = variante ?? textoBase(biblioteca, idiomas, sellado.reto_id, lang);
  return texto ? { id: sellado.reto_id, texto, personaId: null, personal: false } : null;
}

function varianteDe(biblioteca, id) {
  const reto = retoBase(biblioteca, baseDe(id));
  return reto?.variantes?.find((v) => v.id === id)?.texto ?? null;
}
