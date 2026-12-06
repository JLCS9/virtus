// La contemplación de la mañana (de 3 a 5 minutos), antes de elegir el reto. Es la pauta de
// docs/magna/contenidos-havard.es.md, 4.4 (variante sin dimensión espiritual): leer despacio la frase del
// día y quedarse en silencio · «¿Qué grandeza o qué bien te muestra?» · recordar la misión (solo si la
// persona ya tiene una guardada) · «¿Cómo responderás hoy?», que enlaza con el reto. No guarda nada y no
// pide escribir: se responde por dentro. Se puede saltar.
import { useState } from 'react';
import { useT } from '../../i18n';
import { misionDe } from '../../lib/mision.js';
import { FONT_BODY, FONT_SLAB, GOLD_REF, INK, MUTED, NAVY, botonSobreClaro, eyebrow, parrafo, tarjeta, titulo } from '../tokens';
import { useMision } from '../mision/useMision';

const pregunta = { ...titulo(28), margin: '14px 0 8px' };
const lectura = { fontFamily: FONT_BODY, fontSize: 20, lineHeight: 1.5, color: INK, margin: 0 };

function Cita({ cita, grande = false }) {
  const { t } = useT();
  return (
    <figure style={{ margin: grande ? '18px 0 0' : '14px 0 0', padding: '0 0 0 16px', borderLeft: `3px solid ${GOLD_REF}` }}>
      <blockquote style={{ margin: 0, fontFamily: FONT_SLAB, fontSize: grande ? 26 : 20, lineHeight: 1.4, fontWeight: 500, color: NAVY, textWrap: 'pretty' }}>«{cita.texto}»</blockquote>
      <figcaption style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, marginTop: 10 }}>
        {cita.origen === 'citado' ? t('camino.manana.cita_citado', { autor: cita.autor }) : cita.autor}
      </figcaption>
    </figure>
  );
}

/** `propositoDeAyer` es lo que se propuso anoche en el examen (o null); `alTerminar` pasa al reto. */
export default function Contemplacion({ cita, propositoDeAyer = null, alTerminar }) {
  const { t } = useT();
  const mision = misionDe(useMision().entradas);
  const pasos = ['leer', 'bien', ...(mision ? ['mision'] : []), 'responder'];
  const [i, setI] = useState(0);
  const paso = pasos[i];
  const siguiente = () => (i < pasos.length - 1 ? setI(i + 1) : alTerminar());

  return (
    <section style={tarjeta} aria-label={t('camino.contemplacion.eyebrow')}>
      <div style={eyebrow}>{t('camino.contemplacion.eyebrow')}</div>

      <div aria-live="polite">
        {paso === 'leer' && (
          <>
            <h2 style={pregunta}>{t('camino.contemplacion.leer')}</h2>
            <Cita cita={cita} grande />
            <p style={{ ...lectura, marginTop: 22 }}>{t('camino.contemplacion.silencio')}</p>
          </>
        )}
        {paso === 'bien' && (
          <>
            <Cita cita={cita} />
            <h2 style={{ ...pregunta, marginTop: 22 }}>{t('camino.contemplacion.bien')}</h2>
            <p style={parrafo}>{t('camino.contemplacion.por_dentro')}</p>
          </>
        )}
        {paso === 'mision' && (
          <>
            <h2 style={pregunta}>{t('camino.contemplacion.mision')}</h2>
            <p style={{ ...lectura, whiteSpace: 'pre-wrap' }}>{mision}</p>
          </>
        )}
        {paso === 'responder' && (
          <>
            <h2 style={pregunta}>{t('camino.contemplacion.responder')}</h2>
            <p style={parrafo}>{t('camino.contemplacion.responder_ayuda')}</p>
            {propositoDeAyer && (
              <p style={{ ...lectura, fontSize: 18, background: 'rgba(27,42,74,0.05)', borderRadius: 12, padding: '12px 14px', marginTop: 14 }}>
                <span style={{ color: MUTED }}>{t('camino.contemplacion.anoche')}</span> {propositoDeAyer}
              </p>
            )}
          </>
        )}
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '12px 20px', marginTop: 22 }}>
        <button type="button" onClick={siguiente} style={botonSobreClaro}>
          {t(paso === 'responder' ? 'camino.contemplacion.al_reto' : 'camino.guiado.siguiente')}
        </button>
        {paso !== 'responder' && (
          <button type="button" onClick={alTerminar} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, color: MUTED, textDecoration: 'underline' }}>
            {t('camino.contemplacion.saltar')}
          </button>
        )}
      </div>
    </section>
  );
}
