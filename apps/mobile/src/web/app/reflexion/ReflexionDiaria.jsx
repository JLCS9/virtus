// La reflexión diaria con los datos de la persona (/app/reflexion/diaria): el reto de hoy, los retos base
// entre los que el servidor elegirá y personalizará el de mañana (los de su casilla, en su idioma) y los
// hábitos por repasar.
import { guardarDia, marcarHabito } from '../../account/caminoDiario';
import retos from '../../app-i18n/biblioteca-retos.js';
import idiomas from '../../data/retos-base-idiomas.json';
import { useT } from '../../i18n';
import { habitosPorRepasar } from '../../lib/habitos.js';
import { candidatosBase, retoDelDia } from '../../lib/retoBase.js';
import { useHoy } from '../caminoDiario/useHoy';
import { EsqueletoPagina } from '../Esqueleto';
import { useTemperamentoClave } from '../useTemperamentoClave';
import FlujoDiario from './FlujoDiario';
import { useDiaria, useReto } from './useDiaria';

export default function ReflexionDiaria() {
  const { lang } = useT();
  const { fila, clave } = useTemperamentoClave();
  const hoy = useHoy(clave);
  const { camino } = hoy;
  const diaria = useDiaria(camino?.userId, camino?.hoy);
  const candidatos = candidatosBase({ biblioteca: retos, idiomas, ciclo: hoy.ciclo ?? null, lang });
  // El reto de hoy ya preparado (o el que se prepara ahora, si se entra aquí sin pasar por Hoy): la pregunta
  // del día parte de él, así que se espera a tenerlo.
  const preparado = useReto({ userId: camino?.userId, fecha: camino?.hoy, diaria, candidatos, activo: !hoy.cargando && !camino?.diaDeHoy?.texto });
  if (fila === undefined || hoy.cargando || preparado.cargando) return <EsqueletoPagina />;

  const fecha = camino.hoy;
  const reto = retoDelDia({ dia: camino.diaDeHoy, sellado: preparado.sellado, biblioteca: retos, idiomas, lang });
  return (
    <FlujoDiario
      fecha={fecha}
      reto={reto?.id ? reto : null}
      candidatos={candidatos}
      habitos={habitosPorRepasar(camino.habitos ?? [], camino.marcas ?? [], fecha).map((h) => ({ id: h.id, texto: h.texto }))}
      onHabito={(id, si) => (si ? marcarHabito(camino.userId, id, fecha).then(camino.recargar) : null)}
      onGuardada={diaria.recargar}
      // «¿Hiciste tu reto?»: una vez al día, antes de la hoja, y no si la reflexión de hoy ya está escrita.
      preguntarReto={!diaria.dias.includes(fecha)}
      cumplido={camino.diaDeHoy?.cumplido ?? null}
      onCumplido={(valor) => guardarDia(camino.userId, fecha, { cumplido: valor, virtud: hoy.ciclo?.virtud ?? null, casilla: hoy.ciclo?.casilla ?? null }).then(camino.recargar)}
    />
  );
}
