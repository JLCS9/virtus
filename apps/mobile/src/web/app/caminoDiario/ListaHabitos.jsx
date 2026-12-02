// Todos tus hábitos: los de la lista (con su avance), los adquiridos y los retirados. «Añadir hábito»
// abre un popup. Solo pinta y guarda; las reglas (límite, estados) están en lib/habitos.js.
import { useState } from 'react';
import { actualizarHabito, crearHabito } from '../../account/caminoDiario';
import { useT } from '../../i18n';
import { VIRTUDES_HABITO, avance, decision, fechasDe, puedeAnadir, tieneCasilla } from '../../lib/habitos.js';
import { FONT_BODY, GOLD_REF, INK, LINE, MUTED, NAVY, PAPER, botonContorno, botonSobreClaro, eyebrow, parrafo, tarjeta, titulo } from '../tokens';
import { resumenDeHabito } from './HabitosHoy';

const campo = { fontFamily: FONT_BODY, fontSize: 16, color: INK, background: '#fff', border: `1px solid ${LINE}`, borderRadius: 12, padding: '12px 14px', minHeight: 48, width: '100%', boxSizing: 'border-box' };

export function ModalNuevoHabito({ t, userId, hoy, onHecho, onCerrar }) {
  const [texto, setTexto] = useState('');
  const [virtud, setVirtud] = useState(VIRTUDES_HABITO[0]);
  const [error, setError] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const guardar = async () => {
    if (!texto.trim() || guardando) return;
    setGuardando(true);
    setError(false);
    try {
      await crearHabito(userId, { texto, virtud, hoy });
      onHecho();
    } catch {
      setError(true);
      setGuardando(false);
    }
  };

  return (
    <>
      <div onClick={onCerrar} style={{ position: 'fixed', inset: 0, background: 'rgba(27,42,74,0.35)', zIndex: 900 }} />
      <div role="dialog" aria-label={t('camino.pagina.habitos.nuevo')} style={{
        position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
        background: PAPER, borderRadius: 16, padding: '28px 24px 24px', width: 'min(400px, calc(100vw - 32px))',
        boxShadow: '0 12px 40px rgba(27,42,74,0.18)', zIndex: 901,
      }}>
        <div style={{ fontFamily: FONT_BODY, fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: MUTED, marginBottom: 14 }}>
          {t('camino.pagina.habitos.nuevo')}
        </div>
        <div style={{ display: 'grid', gap: 14 }}>
          <input type="text" maxLength={200} value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus
                 placeholder={t('camino.pagina.habitos.nuevo_texto')} style={campo}
                 onKeyDown={(e) => { if (e.key === 'Enter') guardar(); }} />
          <label style={{ display: 'grid', gap: 6, fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>
            {t('camino.pagina.habitos.nuevo_virtud')}
            <select value={virtud} onChange={(e) => setVirtud(e.target.value)} style={campo}>
              {VIRTUDES_HABITO.map((v) => <option key={v} value={v}>{t(`camino.habitos.virtudes.${v}`)}</option>)}
            </select>
          </label>
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
          <button type="button" onClick={onCerrar} style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: MUTED, background: 'none', border: 'none', padding: '8px 14px', cursor: 'pointer' }}>
            {t('camino.pagina.variables.cancelar')}
          </button>
          <button type="button" disabled={!texto.trim() || guardando} onClick={guardar}
                  style={{ ...botonSobreClaro, opacity: texto.trim() && !guardando ? 1 : 0.5, cursor: texto.trim() && !guardando ? 'pointer' : 'default', fontSize: 14, padding: '8px 18px' }}>
            {t('camino.pagina.habitos.anadir')}
          </button>
        </div>
        {error && <p role="alert" style={{ ...parrafo, fontSize: 14, color: '#9b1c1c', marginTop: 10 }}>{t('camino.error_guardar')}</p>}
      </div>
    </>
  );
}

function leerOcultos() {
  try { return new Set(JSON.parse(localStorage.getItem('vl-habitos-ocultos') || '[]')); } catch { return new Set(); }
}
function guardarOcultos(set) {
  try { localStorage.setItem('vl-habitos-ocultos', JSON.stringify([...set])); } catch { /* noop */ }
}

export default function ListaHabitos({ habitos, marcas, hoy, userId, config, onCambio }) {
  const { t } = useT();
  const [error, setError] = useState(false);
  const [modal, setModal] = useState(false);
  const [ocultos, setOcultos] = useState(leerOcultos);

  const [confirmando, setConfirmando] = useState(null); // id del retirado que se va a quitar
  // Quitar de la lista un hábito retirado: se apunta en la BD (descartado_en) y deja de salir en todos los
  // dispositivos. No borra el hábito ni sus marcas. Se apunta también aquí para que desaparezca al instante.
  const ocultarRetirado = (id) => {
    const nuevo = new Set(ocultos);
    nuevo.add(id);
    setOcultos(nuevo);
    guardarOcultos(nuevo);
    setConfirmando(null);
    guardar(() => actualizarHabito(id, { descartado_en: new Date().toISOString() }));
  };

  const enMarcha = habitos.filter(tieneCasilla);
  const adquiridos = habitos.filter((h) => h.estado === 'consolidado');
  const retirados = habitos.filter((h) => h.estado === 'retirado' && !h.descartado_en && !ocultos.has(h.id));
  const cabe = puedeAnadir(habitos, config);

  async function guardar(accion) {
    setError(false);
    try { await accion(); onCambio(); } catch { setError(true); }
  }

  const fila = (h, boton) => (
    <li key={h.id} style={{ borderTop: `1px solid ${LINE}`, padding: '10px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontFamily: FONT_BODY, fontSize: 15, lineHeight: 1.4, color: INK }}>{h.texto}</div>
        <div style={{ fontFamily: FONT_BODY, fontSize: 13.5, color: MUTED }}>
          {t(`camino.habitos.virtudes.${h.virtud}`)} · {resumenDeHabito(t, h, avance(h, fechasDe(marcas, h.id), hoy, config))}
        </div>
      </div>
      {boton && <div style={{ flexShrink: 0 }}>{boton}</div>}
    </li>
  );
  const lista = (items, boton) => (
    <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0 }}>{items.map((h) => fila(h, boton?.(h)))}</ul>
  );

  return (
    <section style={tarjeta} aria-label={t('camino.pagina.habitos.titulo')}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div style={eyebrow}>{t('camino.pagina.habitos.titulo')}</div>
        {cabe && (
          <button type="button" onClick={() => setModal(true)} style={{ ...botonContorno, fontSize: 12, padding: '5px 12px' }}>
            + {t('camino.pagina.habitos.anadir')}
          </button>
        )}
      </div>

      {enMarcha.length === 0 && adquiridos.length === 0 && retirados.length === 0 && (
        <p style={{ ...parrafo, margin: '12px 0 0' }}>{t('camino.pagina.habitos.vacio')}</p>
      )}

      {enMarcha.length > 0 && lista(enMarcha, (h) => (
        <button type="button" onClick={() => guardar(() => actualizarHabito(h.id, decision('dejar', hoy)))} style={botonContorno}>
          {t('camino.pagina.habitos.dejar')}
        </button>
      ))}

      {adquiridos.length > 0 && (
        <>
          <h3 style={{ ...titulo(22), margin: '22px 0 0' }}>{t('camino.pagina.habitos.adquiridos')}</h3>
          {lista(adquiridos)}
        </>
      )}

      {retirados.length > 0 && (
        <>
          <h3 style={{ ...titulo(22), margin: '22px 0 0' }}>{t('camino.pagina.habitos.retirados')}</h3>
          {lista(retirados, (h) => (confirmando === h.id ? (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
              <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: INK }}>{t('camino.pagina.habitos.quitar_pregunta')}</span>
              <button type="button" onClick={() => ocultarRetirado(h.id)} style={botonContorno}>{t('camino.pagina.habitos.quitar_si')}</button>
              <button type="button" onClick={() => setConfirmando(null)} style={{ ...botonContorno, border: 'none' }}>{t('camino.pagina.habitos.quitar_no')}</button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <button type="button" disabled={!cabe} onClick={() => guardar(() => actualizarHabito(h.id, decision('recuperar', hoy)))}
                      style={{ ...botonContorno, opacity: cabe ? 1 : 0.5, cursor: cabe ? 'pointer' : 'default' }}>
                {t('camino.pagina.habitos.recuperar')}
              </button>
              <button type="button" onClick={() => setConfirmando(h.id)} aria-label={t('camino.pagina.habitos.descartar')}
                      style={{ width: 34, height: 34, borderRadius: '50%', border: 'none', background: 'rgba(27,42,74,0.05)', color: MUTED, cursor: 'pointer', display: 'grid', placeItems: 'center', flexShrink: 0, transition: 'all 150ms ease' }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 6h18" /><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                </svg>
              </button>
            </div>
          )))}
        </>
      )}

      {!cabe && enMarcha.length > 0 && (
        <p style={{ ...parrafo, fontSize: 14, color: MUTED, marginTop: 12 }}>{t('camino.pagina.habitos.maximo', { max: config.max_activos })}</p>
      )}

      {error && <p role="alert" style={{ ...parrafo, fontSize: 14, color: '#9b1c1c', marginTop: 12 }}>{t('camino.error_guardar')}</p>}

      {modal && (
        <ModalNuevoHabito t={t} userId={userId} hoy={hoy}
          onHecho={() => { setModal(false); onCambio(); }}
          onCerrar={() => setModal(false)} />
      )}
    </section>
  );
}
