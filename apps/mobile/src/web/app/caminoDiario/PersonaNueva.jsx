// Añadir a una persona sin salir de Camino: la ventana que abre el recorrido de primer uso («Añadir a la primera
// persona»). Es el mismo flujo que cuando se nombra a alguien en una reflexión (reflexion/EntornoMencionado):
// nombre y grupo → ya está en tu entorno → el test de temperamento, que es opcional. Al cerrarla, el recorrido
// sigue donde estaba.
import { useEffect, useState } from 'react';
import { useT } from '../../i18n';
import { EVENTO_PERSONA, EVENTO_SIGUE } from '../../lib/primerUso.js';
import EntornoMencionado from '../reflexion/EntornoMencionado';
import { MUTED, PAPER } from '../tokens';

/** `user`: { id }. `menor`: de usePersonas. `onCambio()`: hay ficha nueva (para refrescar el mapa). */
export default function PersonaNueva({ user, menor, onCambio }) {
  const { t } = useT();
  const [abierta, setAbierta] = useState(false);
  useEffect(() => {
    const abrir = () => setAbierta(true);
    window.addEventListener(EVENTO_PERSONA, abrir);
    return () => window.removeEventListener(EVENTO_PERSONA, abrir);
  }, []);
  if (!abierta) return null;
  const cerrar = () => { setAbierta(false); try { window.dispatchEvent(new Event(EVENTO_SIGUE)); } catch { /* sin ventana */ } };
  return (
    <>
      <div onClick={cerrar} style={{ position: 'fixed', inset: 0, background: 'rgba(27,42,74,0.35)', zIndex: 900 }} />
      <div role="dialog" aria-modal="true" aria-label={t('portal.hoy.guia.entorno.boton')}
           style={{ position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 'min(560px, calc(100vw - 24px))', maxHeight: 'calc(100dvh - 32px)', overflowY: 'auto', boxSizing: 'border-box', background: PAPER, borderRadius: 20, boxShadow: '0 12px 40px rgba(27,42,74,0.18)', zIndex: 901 }}>
        <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '10px 10px 0' }}>
          <button type="button" onClick={cerrar} aria-label={t('portal.reflexion.cerrar')} title={t('portal.reflexion.cerrar')}
                  style={{ width: 44, height: 44, borderRadius: '50%', border: 'none', background: 'rgba(27,42,74,0.06)', color: MUTED, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div style={{ padding: '4px 22px 26px' }}>
          <EntornoMencionado nueva user={user} menor={menor} onAnadida={onCambio} onFin={cerrar} />
        </div>
      </div>
    </>
  );
}
