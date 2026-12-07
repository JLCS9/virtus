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


/** La semana, contando también los días que la API da por hechos (reflexión diaria guardada). */
export const semanaCon = (semana, fechas = []) => semana.map((d) => ({ ...d, hecho: d.hecho || fechas.includes(d.fecha) }));
