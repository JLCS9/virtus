// La reflexión diaria, de principio a fin: pide la pregunta del día, abre la hoja, guarda lo escrito y,
// antes del «¡Bien hecho!», repasa los hábitos de uno en uno. Los datos de la persona (reto, candidatos
// para mañana, hábitos) llegan por props: ReflexionDiaria.jsx los lee; en desarrollo, la pantalla de prueba.
import { useEffect, useState } from 'react';
import { useT } from '../../i18n';
import { cerrarDiaria, empezarDiaria } from '../../account/magna';
import HabitosUnoAUno from './HabitosUnoAUno';
import RetoHecho from './RetoHecho';
import Aviso from './Aviso';
import Reflexion from './Reflexion';

/**
 * `fecha`: el día de la persona. `reto`: { id, texto } | null (el de hoy). `candidatos`: [{ id, aspecto, texto }]
 * para el reto de mañana. `habitos`: [{ id, texto }] por repasar. `onHabito(id, si)`. `onGuardada()`.
 * `preguntarReto`: antes de la hoja se pregunta «¿Hiciste tu reto?» (si hay reto); `cumplido` es lo que ya
 * respondió hoy, si lo hizo. `onCumplido(valor)` guarda la respuesta (si falla, se sigue igual).
 */
export default function FlujoDiario({ fecha, reto = null, candidatos = [], habitos = [], onHabito = null, onGuardada = null, salirA = '/app', preguntarReto = false, cumplido: yaRespondido = null, onCumplido = null }) {
  const { t } = useT();
  const [hoja, setHoja] = useState(null); // { pregunta, subtexto, hecha } | { error }
  // Lo que se pregunta se decide al entrar: guardar la respuesta no debe volver a enseñar la pregunta.
  const [pendiente, setPendiente] = useState(() => Boolean(preguntarReto && reto?.texto && !yaRespondido));
  const [cumplido, setCumplido] = useState(yaRespondido);
  // Los hábitos por repasar se fijan al entrar: al marcar uno, los datos se recargan y la lista se acorta; si
  // cambiara a mitad del repaso, se saltaría hábitos o dejaría la pantalla en blanco.
  const [porRepasar] = useState(habitos);
  const [intento, setIntento] = useState(0); // «Reintentar» si la hoja no se pudo abrir
  useEffect(() => {
    if (pendiente) return undefined;
    let vivo = true;
    empezarDiaria({ fecha, reto, cumplido }).then((r) => { if (vivo) setHoja(r); }).catch(() => { if (vivo) setHoja({ error: true }); });
    return () => { vivo = false; };
    // La hoja se abre una vez por día: el reto no cambia mientras se escribe.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha, pendiente, intento]);

  if (pendiente) {
    return (
      <RetoHecho reto={reto.texto} salirA={salirA} onResponder={async (valor) => {
        try { await onCumplido?.(valor); } catch { /* si no se pudo guardar, la reflexión sigue */ }
        setCumplido(valor);
        setPendiente(false);
      }} />
    );
  }
  if (!hoja) return <Aviso texto={t('portal.reflexion.preparando')} salirA={salirA} ocupado />;
  if (hoja.error) return <Aviso texto={t('portal.reflexion.no_disponible')} salirA={salirA} onReintentar={() => { setHoja(null); setIntento((n) => n + 1); }} />;
  if (hoja.hecha) return <Aviso titulo={t('portal.reflexion.ya_hecha.titulo')} texto={t('portal.reflexion.ya_hecha.texto')} salirA={salirA} />;

  return (
    <Reflexion
      contexto={reto?.texto ? `${t('portal.hoy.reto.rotulo')}: ${reto.texto}` : null}
      paraNota={{ reto: reto?.texto ?? null }}
      medir={{ flujo: 'diaria', ref: reto?.id ?? null }}
      pregunta={hoja.pregunta} subtexto={hoja.subtexto} salirA={salirA}
      onTerminar={async (c) => {
        const r = await cerrarDiaria({ fecha, bloques: c.bloques, segundos: c.segundos, candidatos });
        onGuardada?.();
        return r;
      }}
      intermedio={porRepasar.length ? (seguir) => <HabitosUnoAUno habitos={porRepasar} onResponder={onHabito} onFin={seguir} /> : null}
    />
  );
}
