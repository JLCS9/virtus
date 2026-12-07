// El día del Camino: cuándo empieza y cuándo acaba. Lógica pura, sin React ni red.
//  · El día acaba a la 01:00, no a medianoche: entre las 00:00 y las 00:59 sigue siendo «ayer».
//  · Un examen empezado con el Hoy anterior (filas antiguas de camino_dia) alarga su día hasta las 05:00.
// (Hasta dic-2026 aquí vivían también las horas del examen de la noche y los pasos del Hoy guiado.)
import { fechaLocal, sumarDias } from './camino.js';
import { examenEmpezado } from './diaCamino.js';

export const FIN_DEL_DIA = 60;        // minutos tras la medianoche: el día del Camino acaba a la 01:00
export const PRORROGA_EXAMEN = 240;   // un examen empezado se puede terminar hasta 4 h después de la 01:00

const minutosDe = (d) => d.getHours() * 60 + d.getMinutes();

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
  return examenEmpezado(fila) ? ayer : hoy;
}
