// El nuevo Hoy con los datos de la persona. Solo lee: el reto de hoy y la cita salen de lo que ya calcula
// el Camino diario (useHoy), la semana de sus días, y la misión de su cuaderno de Magna. Lo único que guarda
// son las casillas de los hábitos (HabitosHoy).
import { useT } from '../../i18n';
import retos from '../../app-i18n/biblioteca-retos.js';
import { retoDeHoy, conReflexion, semanaCon, semanaDeReflexiones } from '../../lib/hoyNuevo.js';
import HabitosHoy from '../caminoDiario/HabitosHoy';
import { useHoy } from '../caminoDiario/useHoy';
import { EsqueletoPagina } from '../Esqueleto';
import { parrafo, tarjeta } from '../tokens';
import { useTemperamentoClave } from '../useTemperamentoClave';
import { useDiaria } from '../reflexion/useDiaria';
import { misionDe, sesionDeMision } from '../../lib/mision.js';
import { useMision } from '../mision/useMision';
import PantallaHoy from './PantallaHoy';

export default function HoyNuevo() {
  const { t } = useT();
  const { fila, clave } = useTemperamentoClave();
  const hoy = useHoy(clave);
  const mision = useMision();
  const diaria = useDiaria(hoy.camino?.userId, hoy.camino?.hoy);
  if (fila === undefined || hoy.cargando) return <EsqueletoPagina />;
  if (hoy.error) return <section style={tarjeta}><p role="alert" style={parrafo}>{t('camino.error_cargar')}</p></section>;
  const { camino } = hoy;
  return (
    <PantallaHoy
      semana={semanaCon(semanaDeReflexiones({ dias: camino.dias, hoy: camino.hoy }), diaria.dias)}
      reto={retoDeHoy({ dia: camino.diaDeHoy, entornos: hoy.entornos, sugerido: hoy.sugerido, sellado: diaria.sellado, biblioteca: retos })?.texto ?? null}
      cita={hoy.cita}
      mision={{ disponible: mision.disponible, texto: misionDe(mision.entradas), sesion: sesionDeMision(mision.entradas) }}
      virtudActual={camino.ciclo?.virtud === 'dominio' ? 'dominio_de_si' : camino.ciclo?.virtud ?? null}
      habitos={<HabitosHoy habitos={camino.habitos} marcas={camino.marcas} hoy={camino.hoy} userId={camino.userId} config={camino.configHabitos} onCambio={camino.recargar} ciclo={camino.ciclo} />}
      reflexionHecha={conReflexion(camino.diaDeHoy) || diaria.dias.includes(camino.hoy)}
    />
  );
}
