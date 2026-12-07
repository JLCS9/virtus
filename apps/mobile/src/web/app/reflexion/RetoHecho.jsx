// Antes de la reflexión del día: «¿Hiciste tu reto?», con tres respuestas (sí, a medias, no). Va en el lienzo
// de la hoja (variables --h-*). Solo pinta: quien la usa guarda la respuesta (FlujoDiario → ReflexionDiaria).
import { useState } from 'react';
import { LocalLink as Link, useT } from '../../i18n';
import { useTemaReflexion } from '../../account/temaReflexion';
import { CUMPLIDOS } from '../../lib/diaCamino.js';
import { FONT_BODY, FONT_SLAB, RADIO_PILL } from '../tokens';
import { ESTILOS, Lienzo } from './Reflexion';

const boton = {
  fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, minHeight: 56, width: '100%', padding: '0 28px', borderRadius: RADIO_PILL, cursor: 'pointer',
  background: 'var(--h-boton)', color: 'var(--h-titulo)', border: '1px solid var(--h-borde)',
};

/** `reto`: el texto del reto de hoy. `onResponder(valor)`: 'si' | 'a_medias' | 'no'; puede ser asíncrono. */
export default function RetoHecho({ reto, onResponder, salirA = '/app' }) {
  const { t } = useT();
  const [tema] = useTemaReflexion();
  const [ocupado, setOcupado] = useState(false);
  async function responder(valor) {
    if (ocupado) return;
    setOcupado(true);
    await onResponder(valor);
  }
  return (
    <Lienzo tema={tema} dentro={{ minHeight: 'calc(var(--vl-alto, 100dvh) - 120px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 18 }}>
      <style>{ESTILOS}</style>
      <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: 'var(--h-suave)', margin: 0 }}>{t('portal.hoy.reto.rotulo')}</p>
      <p style={{ fontFamily: FONT_BODY, fontSize: 20, lineHeight: 1.55, color: 'var(--h-tinta)', margin: 0, maxWidth: 520, textWrap: 'balance' }}>{reto}</p>
      <h1 style={{ fontFamily: FONT_SLAB, fontSize: 28, lineHeight: 1.3, fontWeight: 600, color: 'var(--h-titulo)', margin: '10px 0 0' }}>{t('portal.reflexion.reto_hecho.pregunta')}</h1>
      <div role="group" aria-label={t('portal.reflexion.reto_hecho.pregunta')} style={{ display: 'grid', gap: 10, width: '100%', maxWidth: 320 }}>
        {CUMPLIDOS.map((valor) => (
          <button key={valor} type="button" disabled={ocupado} onClick={() => responder(valor)} style={boton}>{t(`portal.reflexion.reto_hecho.${valor}`)}</button>
        ))}
      </div>
      <p style={{ fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.5, color: 'var(--h-suave)', margin: 0, maxWidth: 420 }}>{t('portal.reflexion.reto_hecho.nota')}</p>
      <Link to={salirA} style={{ fontFamily: FONT_BODY, fontSize: 16, color: 'var(--h-suave)', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>{t('portal.reflexion.volver')}</Link>
    </Lienzo>
  );
}
