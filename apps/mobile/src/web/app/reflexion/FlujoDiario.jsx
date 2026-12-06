// La reflexión diaria, de principio a fin: pide la pregunta del día, abre la hoja, guarda lo escrito y,
// antes del «¡Bien hecho!», repasa los hábitos de uno en uno. Los datos de la persona (reto, candidatos
// para mañana, hábitos) llegan por props: ReflexionDiaria.jsx los lee; en desarrollo, la pantalla de prueba.
import { useEffect, useState } from 'react';
import { useT } from '../../i18n';
import { cerrarDiaria, empezarDiaria } from '../../account/magna';
import HabitosUnoAUno from './HabitosUnoAUno';
import Aviso from './Aviso';
import Reflexion from './Reflexion';

/**
 * `fecha`: el día de la persona. `reto`: { id, texto } | null (el de hoy). `candidatos`: [{ id, aspecto, texto }]
 * para el reto de mañana. `habitos`: [{ id, texto }] por repasar. `onHabito(id, si)`. `onGuardada()`.
 */
export default function FlujoDiario({ fecha, reto = null, candidatos = [], habitos = [], onHabito = null, onGuardada = null, salirA = '/app' }) {
  const { t } = useT();
  const [hoja, setHoja] = useState(null); // { pregunta, subtexto, hecha } | { error }
  useEffect(() => {
    let vivo = true;
    empezarDiaria({ fecha, reto }).then((r) => { if (vivo) setHoja(r); }).catch(() => { if (vivo) setHoja({ error: true }); });
    return () => { vivo = false; };
    // La hoja se abre una vez por día: el reto no cambia mientras se escribe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha]);

  if (!hoja) return <Aviso texto={t('portal.reflexion.preparando')} salirA={salirA} ocupado />;
  if (hoja.error) return <Aviso texto={t('portal.reflexion.no_disponible')} salirA={salirA} />;
  if (hoja.hecha) return <Aviso titulo={t('portal.reflexion.ya_hecha.titulo')} texto={t('portal.reflexion.ya_hecha.texto')} salirA={salirA} />;

  return (
    <Reflexion
      contexto={reto?.texto ? `${t('portal.hoy.reto.rotulo')}: ${reto.texto}` : null}
      paraNota={{ reto: reto?.texto ?? null }}
      pregunta={hoja.pregunta} subtexto={hoja.subtexto} salirA={salirA}
      onTerminar={async (c) => {
        const r = await cerrarDiaria({ fecha, bloques: c.bloques, segundos: c.segundos, candidatos });
        onGuardada?.();
        return r;
      }}
      intermedio={habitos.length ? (seguir) => <HabitosUnoAUno habitos={habitos} onResponder={onHabito} onFin={seguir} /> : null}
    />
  );
}
