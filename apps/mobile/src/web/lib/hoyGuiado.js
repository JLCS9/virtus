// Hoy guiado: qué te falta hacer hoy y en qué orden, para enseñártelo de uno en uno hasta que estés al día.
// Lógica pura, sin React ni red.
//
// Los pasos, en orden: 'ciclo' (el ciclo ha cumplido su plazo: mini-test y siguiente meta), 'situacion' (las tres preguntas de situación, si aún no las ha respondido), 'frase'
// (la frase del día), 'reto' (elegir el reto, si no lo eligió anoche) y 'examen' (el cierre de la noche).
//
// Reglas del día y del examen (decisión de producto, 20-nov-2026):
//  · El día del Camino acaba a la 01:00, no a medianoche: entre las 00:00 y las 00:59 sigue siendo «ayer»
//    (se puede terminar el reto y hacer el examen de ese día).
//  · El examen se abre 2 horas antes de la hora de reflexión elegida en sus horarios; antes está cerrado.
//    En el flujo guiado cuenta como pendiente a partir de la hora de reflexión.
//  · Un examen empezado (con «¿Lo has hecho?» ya respondido) no se corta a la 01:00: se puede terminar
//    hasta las 05:00 (PRORROGA_EXAMEN), y mientras tanto el día sigue siendo el del examen.
import { fechaLocal, sumarDias } from './camino.js';
import { pasoDeNoche } from './diaCamino.js';

export const HORA_EXAMEN_POR_DEFECTO = '21:30';

/** 'HH:MM' (o 'HH:MM:SS', como lo da Postgres) → minutos desde medianoche; null si no es una hora. */
export function aMinutos(hora) {
  const m = /^([01]\d|2[0-3]):([0-5]\d)/.exec(String(hora ?? ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

export const FIN_DEL_DIA = 60;        // minutos tras la medianoche: el día del Camino acaba a la 01:00
export const ABRE_ANTES = 120;        // el examen se abre 2 h antes de la hora de reflexión
export const PRORROGA_EXAMEN = 240;   // un examen empezado se puede terminar hasta 4 h después de la 01:00

const DIA = 24 * 60;
const minutosDe = (d) => d.getHours() * 60 + d.getMinutes();
// Minutos dentro del día del Camino: 0 = 01:00 … 1439 = 00:59 del día siguiente.
const enDiaCamino = (min) => (min - FIN_DEL_DIA + DIA) % DIA;
const horaDeReflexion = (hora) => aMinutos(hora) ?? aMinutos(HORA_EXAMEN_POR_DEFECTO);

/** La fecha del Camino ('YYYY-MM-DD') para un momento: hasta la 01:00 sigue siendo la del día anterior. */
export function fechaDelCamino(ahora = new Date()) {
  return fechaLocal(new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate(), ahora.getHours(), ahora.getMinutes() - FIN_DEL_DIA));
}

/**
 * El día que se está viviendo: el del Camino o, si el examen de ayer está empezado y sin terminar, ayer
 * (hasta FIN_DEL_DIA + PRORROGA_EXAMEN). Así un examen a medias no desaparece al cambiar de día.
 */
export function diaVigente(ahora, dias = []) {
  const hoy = fechaDelCamino(ahora);
  const min = minutosDe(ahora);
  if (min < FIN_DEL_DIA || min >= FIN_DEL_DIA + PRORROGA_EXAMEN) return hoy;
  const ayer = sumarDias(hoy, -1);
  const fila = dias.find((d) => d.fecha === ayer);
  const empezado = Boolean(fila?.opcion && !fila.examen_en && (fila.cumplido || fila.reflexion));
  return empezado ? ayer : hoy;
}

/** ¿Ya es hora del examen (cuenta como pendiente)? A partir de la hora de reflexión, hasta la 01:00. */
export function examenToca(ahora, hora = HORA_EXAMEN_POR_DEFECTO) {
  return enDiaCamino(minutosDe(ahora)) >= enDiaCamino(horaDeReflexion(hora));
}

/** ¿Está abierto el examen? Desde 2 h antes de la hora de reflexión, hasta la 01:00. */
export function examenAbierto(ahora, hora = HORA_EXAMEN_POR_DEFECTO) {
  const abre = Math.max(0, enDiaCamino(horaDeReflexion(hora)) - ABRE_ANTES);
  return enDiaCamino(minutosDe(ahora)) >= abre;
}

/**
 * ¿Hay que enseñar el examen como cerrado? Solo si el reto está aceptado y el examen aún no ha empezado
 * (`pasoDeNoche` = 'cumplido') y todavía no es su hora (`abierto` = examenAbierto o prórroga). Un examen ya
 * empezado o hecho nunca se cierra.
 */
export const examenCerrado = (diaDeHoy, abierto) => pasoDeNoche(diaDeHoy) === 'cumplido' && !abierto;

/** A qué hora se abre el examen, 'HH:MM' (para avisar: «Tu examen se abre a las 19:30»). */
export function horaApertura(hora = HORA_EXAMEN_POR_DEFECTO) {
  const abre = (Math.max(0, enDiaCamino(horaDeReflexion(hora)) - ABRE_ANTES) + FIN_DEL_DIA) % DIA;
  const p = (n) => String(n).padStart(2, '0');
  return `${p(Math.floor(abre / 60))}:${p(abre % 60)}`;
}

/**
 * Los pasos que faltan hoy, en orden. Sin contenido que enseñar no hay pasos.
 *  · ciclo       si su ciclo ha cumplido el plazo y aún no ha pasado al siguiente.
 *  · situacion   si aún no ha respondido las preguntas de situación (sin ellas no se pueden filtrar los retos).
 *  · frase, reto si aún no ha elegido el reto de hoy (la frase solo si hay una que enseñar).
 *  · examen      si ya toca y no lo ha hecho.
 */
export function pasosDeHoy({ hayContenido, cicloTerminado = false, situacionPendiente = false, hayCita = true, retoAceptado, examenHecho, examenToca: toca }) {
  if (!hayContenido) return [];
  const pasos = [];
  if (cicloTerminado) pasos.push('ciclo');
  if (situacionPendiente) pasos.push('situacion');
  if (!retoAceptado) {
    if (hayCita) pasos.push('frase');
    pasos.push('reto');
  }
  if (toca && !examenHecho) pasos.push('examen');
  return pasos;
}

/** El paso que toca ahora: el primero que falta, saltando la frase si ya se ha leído. null = al día. */
export function pasoActual(pasos, { fraseVista = false } = {}) {
  return pasos.find((p) => !(p === 'frase' && fraseVista)) ?? null;
}
