// Todos tus hábitos: los de la lista (con su avance), los adquiridos y los retirados. «Añadir hábito»
// abre un popup. Solo pinta y guarda; las reglas (límite, estados) están en lib/habitos.js.
import { useState } from 'react';
import { actualizarHabito, crearHabito } from '../../account/caminoDiario';
import { useT } from '../../i18n';
import { DIAS_HABITO, DIAS_HABITO_RECOMENDADO, avance, decision, diaDeHabito, fechasDe, puedeAnadir, tieneCasilla } from '../../lib/habitos.js';
import RuedaDias from './RuedaDias';
import { FONT_BODY, GOLD_REF, INK, LINE, MUTED, NAVY, PAPER, botonContorno, botonSobreClaro, eyebrow, parrafo, tarjeta, titulo } from '../tokens';
import { resumenDeHabito } from './HabitosHoy';

const campo = { fontFamily: FONT_BODY, fontSize: 18, color: INK, background: '#fff', border: `1px solid ${LINE}`, borderRadius: 12, padding: '12px 14px', minHeight: 48, width: '100%', boxSizing: 'border-box' };

// Un hábito nuevo: qué quiere desarrollar y cuántos días quiere trabajarlo (la rueda; recomendado, 60; el último
// valor es «Sin fin»). Ya no se pregunta a qué virtud pertenece.
export function ModalNuevoHabito({ t, userId, hoy, onHecho, onCerrar }) {
  const [texto, setTexto] = useState('');
  const [dias, setDias] = useState(DIAS_HABITO_RECOMENDADO);
  const [error, setError] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const k = (x) => t(`portal.historial.habitos.nuevo.${x}`);

  const guardar = async () => {
    if (!texto.trim() || guardando) return;
    setGuardando(true);
    setError(false);
    try {
      await crearHabito(userId, { texto, dias, hoy });
      onHecho();
    } catch {
      setError(true);
      setGuardando(false);
    }
  };
  const rotuloCampo = { fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY, margin: 0 };

  return (
    <>
      <div onClick={onCerrar} style={{ position: 'fixed', inset: 0, background: 'rgba(27,42,74,0.35)', zIndex: 900 }} />
      <div role="dialog" aria-modal="true" aria-labelledby="vl-habito-nuevo" style={{
        position: 'fixed', left: '50%', top: '50%', transform: 'translate(-50%, -50%)',
        background: PAPER, borderRadius: 16, padding: '26px 24px 22px', width: 'min(420px, calc(100vw - 32px))', maxHeight: 'calc(100dvh - 32px)', overflowY: 'auto', boxSizing: 'border-box',
        boxShadow: '0 12px 40px rgba(27,42,74,0.18)', zIndex: 901,
      }}>
        <h2 id="vl-habito-nuevo" style={{ ...titulo(26), margin: '0 0 16px' }}>{k('titulo')}</h2>
        <div style={{ display: 'grid', gap: 10 }}>
          <label htmlFor="vl-habito-texto" style={rotuloCampo}>{k('que')}</label>
          <input id="vl-habito-texto" type="text" maxLength={200} value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus
                 placeholder={k('ejemplo')} style={campo}
                 onKeyDown={(e) => { if (e.key === 'Enter') guardar(); }} />
          <p style={{ ...rotuloCampo, marginTop: 12 }}>{k('cuanto')}</p>
          <RuedaDias valor={dias} onCambio={setDias} opciones={DIAS_HABITO} recomendado={DIAS_HABITO_RECOMENDADO}
                     textos={{ dias: k('dias'), sin_fin: k('sin_fin'), recomendado: t('portal.historial.habitos.nuevo.recomendado', { n: DIAS_HABITO_RECOMENDADO }), etiqueta: k('cuanto') }} />
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', marginTop: 20 }}>
          <button type="button" onClick={onCerrar} style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: MUTED, background: 'none', border: 'none', padding: '10px 14px', minHeight: 44, cursor: 'pointer' }}>
            {t('portal.historial.habitos.cancelar')}
          </button>
          <button type="button" disabled={!texto.trim() || guardando} onClick={guardar}
                  style={{ ...botonSobreClaro, opacity: texto.trim() && !guardando ? 1 : 0.5, cursor: texto.trim() && !guardando ? 'pointer' : 'default', fontSize: 18, padding: '12px 24px', minHeight: 48 }}>
            {k('crear')}
          </button>
        </div>
        {error && <p role="alert" style={{ ...parrafo, fontSize: 16, color: '#9b1c1c', marginTop: 10 }}>{t('camino.error_guardar')}</p>}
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

/** `sinMarco`: dentro de una ventana (Camino), sin la tarjeta alrededor. */
export default function ListaHabitos({ habitos, marcas, hoy, userId, config, onCambio, sinMarco = false }) {
  const { t } = useT();
  const [error, setError] = useState(false);
  const [modal, setModal] = useState(false);
  const [ocultos, setOcultos] = useState(leerOcultos);
  const [editando, setEditando] = useState(null); // { id, texto }: el hábito cuyo texto se está cambiando
  const guardarTexto = () => {
    const texto = editando?.texto.trim();
    if (!texto) return;
    const { id } = editando;
    setEditando(null);
    guardar(() => actualizarHabito(id, { texto }));
  };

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
    <li key={h.id} style={{ borderTop: `1px solid ${LINE}`, padding: '12px 0', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
      <div style={{ minWidth: 0, flex: '1 1 240px' }}>
        {editando?.id === h.id ? (
          <div style={{ display: 'grid', gap: 8 }}>
            <input type="text" maxLength={200} value={editando.texto} autoFocus aria-label={t('portal.historial.habitos.texto')}
                   onChange={(e) => setEditando({ id: h.id, texto: e.target.value })} onKeyDown={(e) => { if (e.key === 'Enter') guardarTexto(); if (e.key === 'Escape') setEditando(null); }} style={campo} />
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="button" onClick={guardarTexto} disabled={!editando.texto.trim()} style={{ ...botonSobreClaro, fontSize: 16, padding: '8px 18px', minHeight: 44, opacity: editando.texto.trim() ? 1 : 0.5 }}>{t('portal.historial.habitos.guardar')}</button>
              <button type="button" onClick={() => setEditando(null)} style={{ ...botonContorno, border: 'none', fontSize: 16, minHeight: 44 }}>{t('portal.historial.habitos.cancelar')}</button>
            </div>
          </div>
        ) : <div style={{ fontFamily: FONT_BODY, fontSize: 18, lineHeight: 1.4, color: INK }}>{h.texto}</div>}
        <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED }}>
          {/* Sin la virtud (ya no se elige): por qué día va, si tiene días fijados, y cómo va. */}
          {[diaDeHabito(h, hoy) && t('portal.historial.habitos.dia', diaDeHabito(h, hoy)), resumenDeHabito(t, h, avance(h, fechasDe(marcas, h.id), hoy, config))].filter(Boolean).join(' · ')}
        </div>
      </div>
      {boton && editando?.id !== h.id && <div style={{ flexShrink: 0 }}>{boton}</div>}
    </li>
  );
  const lista = (items, boton) => (
    <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0 }}>{items.map((h) => fila(h, boton?.(h)))}</ul>
  );

  return (
    <section style={sinMarco ? { padding: '0 22px 22px' } : tarjeta} aria-label={t('camino.pagina.habitos.titulo')}>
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
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => setEditando({ id: h.id, texto: h.texto })} style={{ ...botonContorno, minHeight: 44 }}>{t('portal.historial.habitos.cambiar')}</button>
          <button type="button" onClick={() => guardar(() => actualizarHabito(h.id, decision('dejar', hoy)))} style={{ ...botonContorno, minHeight: 44 }}>
            {t('camino.pagina.habitos.dejar')}
          </button>
        </div>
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
