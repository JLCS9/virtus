// Los hábitos en Camino: la semana (HabitosSemana) y, aquí mismo, crear uno nuevo y editar los que hay
// (antes estaba en Mi cuenta). «Añadir» abre la ventana de un hábito nuevo; «Editar» (o pulsar un hábito), la
// lista entera: cambiar el texto, dejarlo, recuperar uno retirado. Solo pinta y llama a lo que ya guardaba.
import { useState } from 'react';
import { useT } from '../../i18n';
import { puedeAnadir } from '../../lib/habitos.js';
import { EVENTO_SIGUE } from '../../lib/primerUso.js';
import { MUTED, PAPER } from '../tokens';
import HabitosSemana from './HabitosSemana';
import ListaHabitos, { ModalNuevoHabito } from './ListaHabitos';

// El recorrido de primer uso se aparta mientras se crea el primer hábito: al cerrar la ventana, vuelve.
const avisarAlRecorrido = () => { try { window.dispatchEvent(new Event(EVENTO_SIGUE)); } catch { /* sin ventana */ } };

export default function HabitosCamino({ ciclo, hoy, dias, habitos, marcas, userId, config, onCambio }) {
  const { t } = useT();
  const [nuevo, setNuevo] = useState(false);
  const [lista, setLista] = useState(false);
  const cerrarNuevo = () => { setNuevo(false); avisarAlRecorrido(); };
  return (
    <>
      <HabitosSemana ciclo={ciclo} hoy={hoy} dias={dias} habitos={habitos} marcas={marcas}
                     onAnadir={() => setNuevo(true)} onGestionar={() => setLista(true)} cabe={config ? puedeAnadir(habitos, config) : true} />
      {nuevo && <ModalNuevoHabito t={t} userId={userId} hoy={hoy} onHecho={() => { cerrarNuevo(); onCambio?.(); }} onCerrar={cerrarNuevo} />}
      {lista && (
        <>
          <div onClick={() => setLista(false)} style={{ position: 'fixed', inset: 0, background: 'rgba(27,42,74,0.35)', zIndex: 900 }} />
          <div role="dialog" aria-modal="true" aria-label={t('portal.historial.habitos.editar')}
               style={{ position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%)', width: 'min(560px, calc(100vw - 24px))', maxHeight: 'calc(100dvh - 48px)', overflowY: 'auto', background: PAPER, borderRadius: 20, boxShadow: '0 12px 40px rgba(27,42,74,0.18)', zIndex: 901 }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '10px 10px 0' }}>
              <button type="button" onClick={() => setLista(false)} aria-label={t('portal.reflexion.cerrar')} title={t('portal.reflexion.cerrar')}
                      style={{ width: 44, height: 44, borderRadius: '50%', border: 'none', background: 'rgba(27,42,74,0.06)', color: MUTED, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
              </button>
            </div>
            <ListaHabitos habitos={habitos} marcas={marcas} hoy={hoy} userId={userId} config={config} onCambio={onCambio} sinMarco />
          </div>
        </>
      )}
    </>
  );
}
