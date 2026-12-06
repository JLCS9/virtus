// La reflexión diaria con los datos de la persona (/app/reflexion/diaria): el reto de hoy, los retos entre
// los que se elegirá el de mañana (los calcula el portal con la biblioteca) y los hábitos por repasar.
import { marcarHabito } from '../../account/caminoDiario';
import retos from '../../app-i18n/biblioteca-retos.js';
import { sumarDias } from '../../lib/camino.js';
import { entornosPara } from '../../lib/diaCamino.js';
import { habitosPorRepasar } from '../../lib/habitos.js';
import { candidatosDe, retoDeHoy } from '../../lib/hoyNuevo.js';
import { useHoy } from '../caminoDiario/useHoy';
import { EsqueletoPagina } from '../Esqueleto';
import { useTemperamentoClave } from '../useTemperamentoClave';
import FlujoDiario from './FlujoDiario';
import { useDiaria } from './useDiaria';

export default function ReflexionDiaria() {
  const { fila, clave } = useTemperamentoClave();
  const hoy = useHoy(clave);
  const { camino } = hoy;
  const diaria = useDiaria(camino?.userId, camino?.hoy);
  if (fila === undefined || hoy.cargando) return <EsqueletoPagina />;

  const fecha = camino.hoy;
  const reto = retoDeHoy({ dia: camino.diaDeHoy, entornos: hoy.entornos, sugerido: hoy.sugerido, sellado: diaria.sellado, biblioteca: retos });
  const manana = entornosPara({ biblioteca: retos, ciclo: hoy.ciclo, situacion: camino.situacion ?? {}, dias: camino.dias ?? [], fecha: sumarDias(fecha, 1) }).lista;
  return (
    <FlujoDiario
      fecha={fecha}
      reto={reto?.id ? reto : null}
      candidatos={candidatosDe(manana)}
      habitos={habitosPorRepasar(camino.habitos ?? [], camino.marcas ?? [], fecha).map((h) => ({ id: h.id, texto: h.texto }))}
      onHabito={(id, si) => (si ? marcarHabito(camino.userId, id, fecha).then(camino.recargar) : null)}
      onGuardada={diaria.recargar}
    />
  );
}
