import { __tx, __txp } from '../../app-i18n/frases.js';
import { useState } from 'react';
import biblioteca from '../../app-i18n/camino-biblioteca.js';
import { useT } from '../../i18n';
import { diaIso, fechaCorta, sumarDias } from '../../lib/camino.js';
import { esRetoNuevo } from '../../lib/diaCamino.js';
import { BEIGE, FONT_BODY, FONT_SLAB, GOLD_REF, INK, LINE, MUTED, NAVY, PAPER, eyebrow, parrafo, tarjeta, titulo } from '../tokens';

// Solo para los días de la biblioteca antigua (su consigna). Los retos nuevos guardan su texto en el día.
const RETOS = Object.fromEntries(biblioteca.retos.map((r) => [r.id, r]));
const mayus = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function lunesDeEstaSemana(fecha) {
  const iso = diaIso(fecha);
  return sumarDias(fecha, 1 - iso);
}

function etiquetaSemana(lunes) {
  const domingo = sumarDias(lunes, 6);
  const [, ml, dl] = lunes.split('-').map(Number);
  const [, md, dd] = domingo.split('-').map(Number);
  const meses = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  if (ml === md) return __txp("{} – {} de {}", [dl, dd, meses[ml - 1]]);
  return `${dl} ${meses[ml - 1]} – ${dd} ${meses[md - 1]}`;
}

function diasDeLaSemana(vividos, lunes) {
  const domingo = sumarDias(lunes, 6);
  return vividos.filter((d) => d.fecha >= lunes && d.fecha <= domingo);
}

function semanasConDatos(vividos, hoy) {
  if (!vividos.length) return [];
  const primera = lunesDeEstaSemana(vividos[vividos.length - 1].fecha);
  const ultima = lunesDeEstaSemana(hoy);
  const semanas = [];
  let cursor = ultima;
  while (cursor >= primera) {
    semanas.push(cursor);
    cursor = sumarDias(cursor, -7);
  }
  return semanas;
}

function FlechaNav({ direccion, disabled, onClick }) {
  const esIzq = direccion === 'izq';
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-label={esIzq ? __tx("Semana anterior") : __tx("Semana siguiente")}
    style={{
      width: 34, height: 34, borderRadius: '50%', border: 'none', flexShrink: 0,
      background: disabled ? 'transparent' : 'rgba(27,42,74,0.06)',
      color: disabled ? LINE : NAVY,
      cursor: disabled ? 'default' : 'pointer',
      display: 'grid', placeItems: 'center',
      opacity: disabled ? 0.25 : 1,
      transition: 'all 150ms ease'
    }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        {esIzq ? <path d="m15 18-6-6 6-6" /> : <path d="m9 18 6-6-6-6" />}
      </svg>
    </button>);

}

function DiaReto({ d, t }) {
  const reto = RETOS[d.reto_id];
  return (
    <li style={{ background: BEIGE, borderRadius: 12, padding: '14px 16px', display: 'grid', gap: 4 }}>
      <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: MUTED }}>{mayus(fechaCorta(d.fecha))}</div>
      {reto ?
      <div style={{ fontFamily: FONT_SLAB, fontSize: 16, fontWeight: 700, color: NAVY, lineHeight: 1.4 }}>{reto.consigna}</div> :
      esRetoNuevo(d) && <div style={{ fontFamily: FONT_BODY, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: GOLD_REF }}>{t(`camino.ambitos.${d.opcion}`)}</div>}
      {d.texto && <div style={{ fontFamily: FONT_BODY, fontSize: reto ? 14 : 16, lineHeight: 1.5, color: INK }}>{d.texto}</div>}
      <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: d.cumplido ? GOLD_REF : MUTED, fontWeight: d.cumplido ? 600 : 400, marginTop: 2 }}>
        {d.cumplido ? t(`camino.noche.cumplidos.${d.cumplido}`) : t('camino.pagina.historial.sin_examen')}
      </div>
      {[d.reflexion, d.vivido, d.falto].filter(Boolean).map((texto, i) =>
      <div key={i} style={{ fontFamily: FONT_BODY, fontSize: 14, lineHeight: 1.5, color: MUTED, fontStyle: 'italic', marginTop: 2 }}>«{texto}»</div>
      )}
    </li>);

}

function PantallaCompleta({ vividos, hoy, t, onCerrar }) {
  const semanas = semanasConDatos(vividos, hoy);
  const [idx, setIdx] = useState(0);
  const lunes = semanas[idx];
  const diasSemana = lunes ? diasDeLaSemana(vividos, lunes) : [];
  const lunesHoy = lunesDeEstaSemana(hoy);
  const esActual = lunes === lunesHoy;

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(27,42,74,0.35)', zIndex: 900, overflowY: 'auto', display: 'grid', placeItems: 'start center', padding: '40px 16px' }}>
      <div style={{ ...tarjeta, width: '100%', maxWidth: 560, padding: '24px 22px 28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <div style={eyebrow}>{t('camino.pagina.historial.titulo')}</div>
          <button type="button" onClick={onCerrar} aria-label={__tx("Cerrar")}
          style={{ width: 32, height: 32, borderRadius: '50%', border: 'none', background: 'rgba(27,42,74,0.06)', color: NAVY, cursor: 'pointer', display: 'grid', placeItems: 'center' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>
        </div>

        {semanas.length > 1 &&
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 18 }}>
            <FlechaNav direccion="izq" disabled={idx >= semanas.length - 1} onClick={() => setIdx((i) => i + 1)} />
            <span style={{ flex: 1, textAlign: 'center', fontFamily: FONT_SLAB, fontSize: 16, fontWeight: 700, color: NAVY }}>
              {esActual ? __tx("Esta semana") : __txp("Sem. {}", [etiquetaSemana(lunes)])}
            </span>
            <FlechaNav direccion="der" disabled={idx <= 0} onClick={() => setIdx((i) => i - 1)} />
          </div>
        }

        {diasSemana.length === 0 ?
        <p style={{ ...parrafo, color: MUTED, textAlign: 'center', marginTop: 24 }}>{__tx(__tx("Sin retos esta semana."))}</p> :

        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 10 }}>
            {diasSemana.map((d) => <DiaReto key={d.fecha} d={d} t={t} />)}
          </ul>
        }

        {semanas.length > 1 &&
        <div style={{ marginTop: 20, textAlign: 'center', fontFamily: FONT_BODY, fontSize: 13, color: MUTED }}>
            {semanas.length} {semanas.length === 1 ? 'semana' : 'semanas'} {__tx(__tx("con datos"))}
        </div>
        }
      </div>
    </div>);

}

export default function Historial({ dias }) {
  const { t } = useT();
  const [abierto, setAbierto] = useState(false);

  const vividos = dias.filter((d) => d.reto_id).slice().reverse();
  const hoy = dias.length ? dias[dias.length - 1]?.fecha ?? dias[0]?.fecha : null;
  const preview = vividos.slice(0, 3);
  const hayMas = vividos.length > 3;

  return (
    <section style={{ ...tarjeta, display: 'flex', flexDirection: 'column' }} aria-label={t('camino.pagina.historial.titulo')}>
      <div style={eyebrow}>{t('camino.pagina.historial.titulo')}</div>

      {vividos.length === 0 &&
      <div style={{ background: BEIGE, borderRadius: 12, padding: '14px 16px', margin: '10px 0 0', display: 'grid', gap: 6 }}>
          <div style={{ fontFamily: FONT_SLAB, fontSize: 16, fontWeight: 700, color: NAVY, lineHeight: 1.4 }}>
            {t('camino.pagina.historial.vacio')}
          </div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED }}>{__tx(__tx("Examen ·"))} 
          {t('camino.pagina.historial.examen_pendiente')}
          </div>
        </div>
      }

      {preview.length > 0 &&
      <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'grid', gap: 8 }}>
          {preview.map((d) => <DiaReto key={d.fecha} d={d} t={t} />)}
        </ul>
      }

      {hayMas &&
      <div style={{ marginTop: 'auto' }}>
          <button type="button" onClick={() => setAbierto(true)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY, padding: '12px 0 0', display: 'block' }}>{__tx(__tx("Ver todos los retos →"))}

        </button>
        </div>
      }

      {abierto && hoy &&
      <PantallaCompleta vividos={vividos} hoy={hoy} t={t} onCerrar={() => setAbierto(false)} />
      }
    </section>);

}
