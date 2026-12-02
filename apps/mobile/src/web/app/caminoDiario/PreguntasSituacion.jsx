// Las tres preguntas de situación, de un toque cada una: a qué se dedica, si tiene personas a su cargo y
// con quién vive. Con ellas se filtran los retos (lib/opcionesReto.js). Se guardan en la cuenta al
// responder la última. Sirve en Hoy (a quien aún no las ha respondido), en la bienvenida y en el perfil.
import { useState } from 'react';
import { guardarSituacion } from '../../account/caminoDiario';
import { useT } from '../../i18n';
import { CONVIVENCIAS, OCUPACIONES } from '../../lib/opcionesReto.js';
import { FONT_BODY, MUTED, parrafo } from '../tokens';
import { Opcion, Opciones, Pantalla, Puntos } from '../camino/ui';

// Solo quien estudia o trabaja puede tener personas a su cargo ahí: a los demás no se les pregunta.
const preguntaDirige = (ocupacion) => ['estudio', 'trabajo'].includes(ocupacion);

export default function PreguntasSituacion({ userId, inicial = null, onTerminado }) {
  const { t } = useT();
  const [paso, setPaso] = useState('ocupacion'); // 'ocupacion' · 'dirige' · 'convivencia'
  const [r, setR] = useState({ ocupacion: inicial?.ocupacion ?? null, dirige_personas: inicial?.dirige_personas ?? null });
  const [estado, setEstado] = useState(null); // null · 'guardando' · 'error'

  const pasos = preguntaDirige(r.ocupacion) ? ['ocupacion', 'dirige', 'convivencia'] : ['ocupacion', 'convivencia'];
  const guardando = estado === 'guardando';

  function elegirOcupacion(ocupacion) {
    setR({ ocupacion, dirige_personas: preguntaDirige(ocupacion) ? r.dirige_personas : false });
    setPaso(preguntaDirige(ocupacion) ? 'dirige' : 'convivencia');
  }

  async function terminar(convivencia) {
    setEstado('guardando');
    try {
      await guardarSituacion(userId, { ocupacion: r.ocupacion, dirige_personas: r.dirige_personas === true, convivencia });
    } catch {
      setEstado('error');
      return;
    }
    setEstado(null);
    onTerminado();
  }

  const atras = paso === 'ocupacion' ? null : () => setPaso(pasos[pasos.indexOf(paso) - 1]);
  const pregunta = t(`camino.situacion.${paso}.pregunta`);

  return (
    <Pantalla etiqueta={t('camino.situacion.eyebrow')} pregunta={pregunta}>
      {paso === 'ocupacion' && <p style={{ ...parrafo, margin: '-6px 0 18px' }}>{t('camino.situacion.intro')}</p>}
      <Puntos total={pasos.length} actual={pasos.indexOf(paso)} />
      <div role="group" aria-label={pregunta} style={{ marginTop: 16 }}>
        {paso === 'ocupacion' && (
          <Opciones>
            {OCUPACIONES.map((o) => (
              <Opcion key={o} activa={r.ocupacion === o} onClick={() => elegirOcupacion(o)}>{t(`camino.situacion.ocupacion.opciones.${o}`)}</Opcion>
            ))}
          </Opciones>
        )}
        {paso === 'dirige' && (
          <Opciones columnas={2}>
            {[true, false].map((v) => (
              <Opcion key={String(v)} activa={r.dirige_personas === v} onClick={() => { setR({ ...r, dirige_personas: v }); setPaso('convivencia'); }}>
                {t(`camino.situacion.dirige.${v ? 'si' : 'no'}`)}
              </Opcion>
            ))}
          </Opciones>
        )}
        {paso === 'convivencia' && (
          <Opciones>
            {CONVIVENCIAS.map((c) => (
              <Opcion key={c} activa={inicial?.convivencia === c} disabled={guardando} onClick={() => terminar(c)}>{t(`camino.situacion.convivencia.opciones.${c}`)}</Opcion>
            ))}
          </Opciones>
        )}
      </div>
      {estado === 'error' && <p role="alert" style={{ ...parrafo, color: '#9b1c1c', marginTop: 14 }}>{t('camino.error_guardar')}</p>}
      {atras && (
        <button type="button" onClick={atras} disabled={guardando} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, color: MUTED, padding: '14px 4px 0' }}>
          {t('camino.situacion.atras')}
        </button>
      )}
    </Pantalla>
  );
}
