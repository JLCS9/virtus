// Lógica pura del nuevo Hoy (el del cuaderno de reflexión): la semana con sus reflexiones, el reto que se
// enseña y el orden de las seis virtudes. Sin React ni datos: se prueba en hoyNuevo.test.js.
import { sumarDias } from './camino.js';
import { inicioSemana } from './habitos.js';

/** Las seis virtudes, en los dos grupos en que se enseñan: las del corazón a un lado, las cardinales al otro. */
export const VIRTUDES_HOY = {
  corazon: ['humildad', 'magnanimidad'],
  cardinales: ['prudencia', 'fortaleza', 'dominio_de_si', 'justicia'],
};

/** ¿Tiene ese día su reflexión diaria hecha? (hoy por hoy, el examen de la noche cerrado). */
export const conReflexion = (dia) => Boolean(dia?.examen_en);

/**
 * La semana en curso, de lunes a domingo: [{ fecha, hecho, esHoy, futuro }]. `dias` son las filas de
 * `camino_dia`; `hoy`, la fecha del Camino ('YYYY-MM-DD').
 */
export function semanaDeReflexiones({ dias = [], hoy }) {
  const hechos = new Set(dias.filter(conReflexion).map((d) => d.fecha));
  const lunes = inicioSemana(hoy);
  return Array.from({ length: 7 }, (_, i) => {
    const fecha = sumarDias(lunes, i);
    return { fecha, hecho: hechos.has(fecha), esHoy: fecha === hoy, futuro: fecha > hoy };
  });
}

/**
 * El reto que se enseña hoy: el que ya tiene el día y, si aún no hay ninguno (quien empieza), el de la
 * biblioteca para su virtud-desafío, en el entorno que dijo la víspera o en el primero disponible.
 */
export function retoDeHoy({ dia = null, entornos = [], sugerido = null, sellado = null, biblioteca = null }) {
  if (dia?.texto) return { id: dia.reto_id ?? null, texto: dia.texto };
  // El que se preparó anoche a partir de su reflexión (no se le dice de dónde sale).
  const delSello = sellado?.reto_id && biblioteca ? varianteDe(biblioteca, sellado.reto_id) : null;
  if (delSello) return { id: delSello.id, texto: delSello.texto };
  const opcion = (entornos.find((e) => e.ambito === sugerido) ?? entornos[0])?.opcion;
  return opcion ? { id: opcion.id, texto: opcion.texto } : null;
}

/** La variante de la biblioteca con ese id ('HUM-COL-05-PRO'), o null. */
export function varianteDe(biblioteca, id) {
  for (const casilla of biblioteca?.casillas ?? []) for (const reto of casilla.retos ?? []) {
    const v = (reto.variantes ?? []).find((x) => x.id === id);
    if (v) return { id: v.id, texto: v.texto, aspecto: reto.aspecto, ambito: v.ambito };
  }
  return null;
}

/** La virtud tal como la llama la biblioteca de retos ('dominio_de_si' → 'dominio'), o null si no es una de las seis. */
export function virtudDeBiblioteca(virtud) {
  const id = virtud === 'dominio_de_si' ? 'dominio' : virtud;
  return [...VIRTUDES_HOY.corazon, ...VIRTUDES_HOY.cardinales].includes(virtud) ? id : null;
}

/**
 * El material de una virtud para un temperamento ('COL'…): los retos base de su casilla, como guía del
 * terreno para la pregunta. [{ id, aspecto, texto }] (sin la fuente, que es interna).
 */
export function materialDeVirtud(biblioteca, virtud, temperamento) {
  const codigo = biblioteca?.virtudes?.find((v) => v.id === virtud)?.codigo;
  const casilla = biblioteca?.casillas?.find((c) => c.id === `${codigo}-${temperamento}`);
  return (casilla?.retos ?? []).map((r) => ({ id: r.id, aspecto: r.aspecto, texto: r.texto_base }));
}

/** Los retos entre los que se elegirá el de mañana: uno por entorno, como mucho cinco. */
export const candidatosDe = (entornos = []) => entornos.slice(0, 5).map(({ opcion }) => ({ id: opcion.id, aspecto: opcion.aspecto ?? '', texto: opcion.texto }));

/** La semana, contando también los días que la API da por hechos (reflexión diaria guardada). */
export const semanaCon = (semana, fechas = []) => semana.map((d) => ({ ...d, hecho: d.hecho || fechas.includes(d.fecha) }));
