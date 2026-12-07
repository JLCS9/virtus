// Lo que Hoy y la reflexión diaria necesitan del Camino: los datos de la persona (ciclo, días, hábitos…) y la
// cita del día. El reto lo decide el servidor (api/magnaReto.mjs; ver lib/retoBase.js y reflexion/useDiaria.js).
// (Hasta dic-2026 aquí vivía también el Hoy anterior: elegir entorno, aceptar el reto y el examen de la noche.)
import antigua from '../../app-i18n/camino-biblioteca.js';
import { citaDeVirtud } from '../../lib/diaCamino.js';
import { tipoDe } from '../../lib/metas.js';
import { useCaminoDiario } from '../useCaminoDiario';

// Las citas siguen en la biblioteca antigua (se eligen por el tema, que es la virtud).
const CITAS = antigua.citas;

/** `tempClave`: el temperamento ('SAN-COL'). Devuelve { camino, cargando, error, sinContenido, ciclo, cita }. */
export function useHoy(tempClave) {
  const camino = useCaminoDiario();
  const { ciclo } = camino;
  const sinContenido = !tipoDe(tempClave) || !ciclo;
  const base = { camino, cargando: camino.cargando, error: camino.error, sinContenido };
  if (camino.cargando || camino.error || sinContenido) return { ...base, ciclo: null, cita: null };
  return { ...base, ciclo, cita: citaDeVirtud({ citas: CITAS, virtud: ciclo.virtud, dias: camino.dias, fecha: camino.hoy }) };
}
