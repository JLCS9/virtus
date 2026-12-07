// El nuevo Hoy con los datos de la persona. El reto de hoy lo prepara el servidor (un reto base de su casilla,
// elegido y personalizado para ella: api/magnaReto.mjs); la cita sale de lo que ya calcula el Camino diario (useHoy), la semana de sus días, y la misión de su cuaderno de Magna. Lo único que guarda
// son las casillas de los hábitos (HabitosHoy).
import { useMemo } from 'react';
import { useT } from '../../i18n';
import retos from '../../app-i18n/biblioteca-retos.js';
import idiomas from '../../data/retos-base-idiomas.json';
import { conReflexion, semanaCon, semanaDeReflexiones } from '../../lib/hoyNuevo.js';
import { candidatosBase, retoDelDia } from '../../lib/retoBase.js';
import { avanceDelCiclo, cicloElegido, opcionesDeCiclo } from '../../lib/diaCamino.js';
import { pasarDeCiclo } from '../../account/caminoDiario';
import { track } from '../../lib/track.js';
import { useCaracter } from '../useCaracter';
import FinDeCiclo from './FinDeCiclo';
import HabitosHoy from '../caminoDiario/HabitosHoy';
import { useHoy } from '../caminoDiario/useHoy';
import { EsqueletoPagina } from '../Esqueleto';
import { parrafo, tarjeta } from '../tokens';
import { useTemperamentoClave } from '../useTemperamentoClave';
import { useDiaria, useReto } from '../reflexion/useDiaria';
import { usePersonas } from '../usePersonas';
import { misionDe, sesionDeMision } from '../../lib/mision.js';
import { useMision } from '../mision/useMision';
import PantallaHoy from './PantallaHoy';

export default function HoyNuevo() {
  const { t, lang } = useT();
  const { fila, clave } = useTemperamentoClave();
  const hoy = useHoy(clave);
  const mision = useMision();
  const diaria = useDiaria(hoy.camino?.userId, hoy.camino?.hoy);
  const personas = usePersonas();
  const caracter = useCaracter();
  // Fin de ciclo: pasado su plazo, antes del día se elige la virtud del siguiente (y no se prepara reto hasta entonces).
  const finDeCiclo = Boolean(hoy.ciclo) && avanceDelCiclo(hoy.ciclo, hoy.camino?.hoy).terminado;
  // Los retos base de su casilla, en su idioma: entre ellos elige el servidor si aún no hay reto para hoy.
  const candidatos = useMemo(() => candidatosBase({ biblioteca: retos, idiomas, ciclo: hoy.ciclo ?? null, lang }), [hoy.ciclo, lang]);
  const preparado = useReto({ userId: hoy.camino?.userId, fecha: hoy.camino?.hoy, diaria, candidatos, activo: !hoy.cargando && !finDeCiclo && !hoy.camino?.diaDeHoy?.texto });
  if (fila === undefined || hoy.cargando || (finDeCiclo && caracter.fila === undefined)) return <EsqueletoPagina />;
  if (hoy.error) return <section style={tarjeta}><p role="alert" style={parrafo}>{t('camino.error_cargar')}</p></section>;
  const { camino } = hoy;
  if (finDeCiclo) {
    const valores = caracter.resultado?.valores ?? null;
    const actual = camino.ciclo;
    return (
      <FinDeCiclo
        virtud={actual.virtud} dias={actual.dias}
        opciones={opcionesDeCiclo({ clave, valores, virtudActual: actual.virtud })}
        onElegir={async (virtud) => {
          const nuevo = cicloElegido({ clave, virtud, valores, inicio: camino.hoy, duracion: actual.dias });
          if (!nuevo) throw new Error('virtud');
          const pct = Number(valores?.[actual.virtud]);
          await pasarDeCiclo(camino.userId, actual, nuevo, Number.isFinite(pct) ? Math.round(pct * 100) / 100 : null);
          track('ciclo_elegido', { virtud, anterior: actual.virtud, repite: virtud === actual.virtud });
          camino.recargar();
        }}
      />
    );
  }
  const reto = retoDelDia({ dia: camino.diaDeHoy, sellado: preparado.sellado, biblioteca: retos, idiomas, lang });
  return (
    <PantallaHoy
      semana={semanaCon(semanaDeReflexiones({ dias: camino.dias, hoy: camino.hoy }), diaria.dias)}
      reto={reto?.texto ?? null}
      preparandoReto={!reto && preparado.cargando}
      // La idea de con quién vivirlo: el nombre lo pone el portal con la ficha de «Tu entorno»; no pasa por la IA.
      conQuien={reto?.personaId ? personas.porId[reto.personaId]?.nombre ?? null : null}
      // Las citas solo existen en español: en otro idioma no se enseña ninguna (mejor que una sin traducir).
      cita={lang === 'es' ? hoy.cita : null}
      mision={{ disponible: mision.disponible, texto: misionDe(mision.entradas), sesion: sesionDeMision(mision.entradas) }}
      virtudActual={camino.ciclo?.virtud === 'dominio' ? 'dominio_de_si' : camino.ciclo?.virtud ?? null}
      habitos={<HabitosHoy habitos={camino.habitos} marcas={camino.marcas} hoy={camino.hoy} userId={camino.userId} config={camino.configHabitos} onCambio={camino.recargar} ciclo={camino.ciclo} />}
      reflexionHecha={conReflexion(camino.diaDeHoy) || diaria.dias.includes(camino.hoy)}
      // El recorrido de primer uso: lo deja pendiente el onboarding al terminar (en este navegador), una vez.
      guiaDe={camino.userId}
    />
  );
}
