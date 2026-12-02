import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LocalLink as Link, useT } from '../i18n';
import { fetchLatestCharacter, fetchLatestTemperament } from '../account/account';
import { claveTemperamento, extremos, resultadoCaracter, VIRTUDES, etapa } from '../lib/virtudes.js';
import { INK, LINE, MUTED, NAVY, FONT_BODY, FONT_SLAB, GOLD_REF, botonSobreClaro, eyebrow, parrafo, tarjeta, titulo, LOCALES_FECHA } from './tokens';
import { VirtudesRadar, VirtudesBarras } from './Radar';
import { TEXTO_VIRTUD, notaTemperamento } from './MapaCaracter';

const DEMO = { self: { magnanimidad: 72, humildad: 55, prudencia: 63, fortaleza: 48, dominio: 60, justicia: 70 } };

export default function ResultadoCaracter() {
  const { t, lang } = useT();
  const c = (k, v) => t('portal.miperfil.caracter.' + k, v);
  const d = (k) => c('detalle.' + k);
  const pct = lang === 'en' ? '%' : '\u00a0%';
  const [params] = useSearchParams();
  const [fila, setFila] = useState(undefined);
  const [tempClave, setTempClave] = useState(null);

  useEffect(() => {
    let vivo = true;
    fetchLatestCharacter().then((r) => { if (vivo) setFila(r ?? null); }).catch(() => { if (vivo) setFila(null); });
    fetchLatestTemperament().then((r) => { if (vivo) setTempClave(claveTemperamento(r?.result)); }).catch(() => {});
    return () => { vivo = false; };
  }, []);

  const demo = (process.env.NODE_ENV !== 'production') && params.has('demo');
  if (fila === undefined && !demo) return null;

  const resultado = resultadoCaracter(demo ? DEMO : fila?.result);

  if (!resultado) {
    return (
      <div style={{ maxWidth: 900 }}>
        <Link to="/app/mi-perfil" style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY, textDecoration: 'none' }}>{d('volver')}</Link>
        <section style={{ ...tarjeta, marginTop: 14 }}>
          <div style={eyebrow}>{c('mapa')}</div>
          <h1 style={{ ...titulo(28), margin: '10px 0 8px' }}>{d('vacio_titulo')}</h1>
          <p style={{ ...parrafo, marginBottom: 18 }}>{d('vacio_texto')}</p>
          <Link to="/tests/caracter?desde=portal" style={botonSobreClaro}>{c('hacer')}</Link>
        </section>
      </div>
    );
  }

  const { valores } = resultado;
  const { mayor, menor } = extremos(valores);
  const fecha = fila?.taken_at ? new Date(fila.taken_at).toLocaleDateString(LOCALES_FECHA[lang] ?? 'es-ES', { day: 'numeric', month: 'long' }) : null;
  const textoMayor = TEXTO_VIRTUD[mayor.clave];
  const textoMenor = TEXTO_VIRTUD[menor.clave];
  const notaMayor = notaTemperamento(tempClave, mayor.clave, 'mayor');
  const notaMenor = notaTemperamento(tempClave, menor.clave, 'menor');

  return (
    <div style={{ maxWidth: 900 }}>
      <Link to="/app/mi-perfil" style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY, textDecoration: 'none' }}>{d('volver')}</Link>

      <section style={{ ...tarjeta, marginTop: 14 }}>
        <div style={eyebrow}>{c('mapa')}{fecha ? ` · ${fecha}` : ''}</div>
        <h1 style={{ ...titulo(30), margin: '10px 0 16px' }}>{d('titulo')}</h1>

        <div className="vl-caracter-detalle-grid">
          <style>{`
            .vl-caracter-detalle-grid { }
            @media (min-width: 760px) {
              .vl-caracter-detalle-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 28px; align-items: start; }
            }
          `}</style>

          <div>
            <VirtudesRadar valores={valores} />
          </div>

          <div>
            <VirtudesBarras valores={valores} />
          </div>
        </div>
      </section>

      <section style={{ ...tarjeta, marginTop: 18 }}>
        <div style={eyebrow}>{d('resumen')}</div>

        <div style={{ marginTop: 14, borderLeft: `3px solid ${GOLD_REF}`, paddingLeft: 14 }}>
          <p style={{ fontFamily: FONT_BODY, fontSize: 15, color: INK, margin: '0 0 4px', lineHeight: 1.5 }}>
            {c('mas_fuerte')} <strong style={{ color: NAVY }}>{t('portal.cuenta.virtud.' + mayor.clave)}</strong> ({Math.round(mayor.valor)}{pct})
          </p>
          <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED, margin: 0, lineHeight: 1.5 }}>
            {notaMayor || textoMayor?.bien}
          </p>
        </div>

        <div style={{ marginTop: 18, borderLeft: `3px solid ${LINE}`, paddingLeft: 14 }}>
          <p style={{ fontFamily: FONT_BODY, fontSize: 15, color: INK, margin: '0 0 4px', lineHeight: 1.5 }}>
            {c('cultivar')} <strong style={{ color: NAVY }}>{t('portal.cuenta.virtud.' + menor.clave)}</strong> ({Math.round(menor.valor)}{pct})
          </p>
          <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED, margin: 0, lineHeight: 1.5 }}>
            {notaMenor || textoMenor?.cultivar}
          </p>
        </div>
      </section>

      <section style={{ ...tarjeta, marginTop: 18 }}>
        <div style={eyebrow}>{d('en_detalle')}</div>

        {VIRTUDES.map((v) => {
          const valor = Math.round(valores[v.clave]);
          const e = etapa(valor);
          const texto = TEXTO_VIRTUD[v.clave];
          const esMayor = v.clave === mayor.clave;
          const esMenor = v.clave === menor.clave;

          return (
            <div key={v.clave} style={{ borderTop: `1px solid ${LINE}`, padding: '18px 0 4px', marginTop: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 6 }}>
                <h3 style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY, margin: 0, display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                  {t('portal.cuenta.virtud.' + v.clave)}
                  {esMayor && <span style={{ fontFamily: FONT_BODY, fontSize: 12, fontWeight: 600, color: GOLD_REF, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{d('punto_fuerte')}</span>}
                  {esMenor && <span style={{ fontFamily: FONT_BODY, fontSize: 12, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.08em' }}>{d('para_cultivar')}</span>}
                </h3>
                <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>{c('etapa.' + e.clave)} · {valor}{pct}</span>
              </div>

              <div style={{ height: 6, borderRadius: 999, background: 'rgba(27,42,74,0.09)', overflow: 'hidden', marginTop: 10 }}>
                <div style={{ width: `${valor}%`, height: '100%', background: v.color, transition: 'width 600ms ease' }} />
              </div>

              <p style={{ fontFamily: FONT_BODY, fontSize: 14.5, color: INK, lineHeight: 1.55, margin: '12px 0 0' }}>
                {valor >= 40 ? texto?.bien : texto?.cultivar}
              </p>
            </div>
          );
        })}
      </section>
    </div>
  );
}
