// Lo que Hoy y la reflexión diaria necesitan del Camino: los datos de la persona (ciclo, días, hábitos…) y la
// cita del día. El reto lo decide el servidor (api/magnaReto.mjs; ver lib/retoBase.js y reflexion/useDiaria.js).
// (Hasta dic-2026 aquí vivía también el Hoy anterior: elegir entorno, aceptar el reto y el examen de la noche.)
import { useCitas } from '../../account/citas';
import { citaDeVirtud } from '../../lib/diaCamino.js';
import { tipoDe } from '../../lib/metas.js';
import { useCaminoDiario } from '../useCaminoDiario';

/** `tempClave`: el temperamento ('SAN-COL'). Devuelve { camino, cargando, error, sinContenido, ciclo, cita }. */
export function useHoy(tempClave) {
  const camino = useCaminoDiario();
  const { citas } = useCitas(); // de la base de datos, en el idioma de la cuenta
  const { ciclo } = camino;
  const sinContenido = !tipoDe(tempClave) || !ciclo;
  const base = { camino, cargando: camino.cargando, error: camino.error, sinContenido };
  if (camino.cargando || camino.error || sinContenido) return { ...base, ciclo: null, cita: null };
  return { ...base, ciclo, cita: citaDeVirtud({ citas, virtud: ciclo.virtud, dias: camino.dias, fecha: camino.hoy }) };
}
