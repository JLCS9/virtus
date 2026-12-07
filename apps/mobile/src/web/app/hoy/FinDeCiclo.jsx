// Fin de ciclo: pasados los días de su ciclo, la persona elige la virtud del siguiente (dic-2026: la elige
// ella; antes la decidía la regla de las metas). Se enseña en Hoy en lugar del día hasta que elige.
// Solo pinta: las opciones llegan hechas (lib/diaCamino.js: opcionesDeCiclo) y guardar es cosa de quien la usa.
import { useState } from 'react';
import { useT } from '../../i18n';
import { virtudDeHabito } from '../../lib/diaCamino.js';
import { FONT_BODY, GOLD_REF, INK, LINE, MUTED, NAVY, PAPER, botonSobreClaro, parrafo, rotulo, tarjeta, titulo } from '../tokens';

/**
 * `virtud`: la del ciclo que termina. `dias`: lo que dura el siguiente. `opciones`: [{ virtud, pct, sugerida,
 * actual }]. `onElegir(virtud)`: asíncrono; si falla, se avisa y se puede repetir.
 */
export default function FinDeCiclo({ virtud, dias, opciones, onElegir }) {
  const { t } = useT();
  const nombre = (v) => t(`portal.hoy.virtudes.${virtudDeHabito(v)}`);
  const [elegida, setElegida] = useState(() => opciones.find((o) => o.sugerida)?.virtud ?? null);
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState(false);

  async function empezar() {
    if (!elegida || ocupado) return;
    setOcupado(true);
    setError(false);
    try { await onElegir(elegida); } catch { setError(true); setOcupado(false); }
  }

  return (
    <section className="vl-entra" aria-labelledby="vl-fin-ciclo" style={{ ...tarjeta, maxWidth: 640, margin: '0 auto', padding: '26px 24px 24px' }}>
      <div style={rotulo}>{t('portal.hoy.fin_ciclo.rotulo')}</div>
      <h1 id="vl-fin-ciclo" style={{ ...titulo(30), margin: '6px 0 8px' }}>{t('portal.hoy.fin_ciclo.titulo', { virtud: nombre(virtud).toLowerCase() })}</h1>
      <p style={{ ...parrafo, fontSize: 20, lineHeight: 1.5, color: INK, margin: '0 0 18px' }}>{t('portal.hoy.fin_ciclo.texto', { dias })}</p>

      <div role="radiogroup" aria-labelledby="vl-fin-ciclo" style={{ display: 'grid', gap: 10 }}>
        {opciones.map((o) => {
          const marcada = o.virtud === elegida;
          const notas = [o.sugerida && t('portal.hoy.fin_ciclo.sugerida'), o.actual && t('portal.hoy.fin_ciclo.repetir'), o.pct != null && t('portal.hoy.fin_ciclo.pct', { n: o.pct })].filter(Boolean);
          return (
            <button key={o.virtud} type="button" role="radio" aria-checked={marcada} disabled={ocupado} onClick={() => setElegida(o.virtud)}
                    style={{ display: 'flex', alignItems: 'center', gap: 14, textAlign: 'left', minHeight: 64, padding: '10px 16px', borderRadius: 14, cursor: 'pointer',
                             background: marcada ? NAVY : PAPER, color: marcada ? PAPER : NAVY, border: `1.5px solid ${marcada ? NAVY : LINE}`, fontFamily: FONT_BODY }}>
              <span aria-hidden style={{ flex: 'none', width: 22, height: 22, borderRadius: '50%', border: `2px solid ${marcada ? GOLD_REF : LINE}`, display: 'grid', placeItems: 'center' }}>
                {marcada && <span style={{ width: 10, height: 10, borderRadius: '50%', background: GOLD_REF }} />}
              </span>
              <span style={{ display: 'grid', gap: 2 }}>
                <span style={{ fontSize: 20, fontWeight: 600 }}>{nombre(o.virtud)}</span>
                {notas.length > 0 && <span style={{ fontSize: 16, color: marcada ? 'rgba(255,255,255,0.78)' : MUTED }}>{notas.join(' · ')}</span>}
              </span>
            </button>
          );
        })}
      </div>

      {error && <p role="alert" style={{ ...parrafo, fontSize: 18, color: '#9B2C2C', margin: '14px 0 0' }}>{t('portal.hoy.fin_ciclo.error')}</p>}
      <button type="button" disabled={!elegida || ocupado} onClick={empezar}
              style={{ ...botonSobreClaro, fontSize: 18, minHeight: 52, width: '100%', justifyContent: 'center', marginTop: 18, opacity: !elegida || ocupado ? 0.55 : 1, cursor: !elegida || ocupado ? 'default' : 'pointer' }}>
        {elegida ? t('portal.hoy.fin_ciclo.empezar', { virtud: nombre(elegida).toLowerCase() }) : t('portal.hoy.fin_ciclo.elige')}
      </button>
    </section>
  );
}
