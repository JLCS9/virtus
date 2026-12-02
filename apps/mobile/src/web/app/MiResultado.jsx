import { LocalLink as Link, useT } from '../i18n';
import { CHALLENGE_VIRTUE } from '../account/challengeVirtues';
import { INK, MUTED, NAVY, TEMP_COLORS, FONT_SLAB, FONT_BODY, GOLD_REF, botonContorno, eyebrow, parrafo, tarjeta, titulo } from './tokens';
import { EsqueletoTarjeta } from './Esqueleto';

export default function MiResultado({ fila, clave }) {
  const { t } = useT();
  if (fila === undefined) return <EsqueletoTarjeta alto={300} />;
  if (!clave) {
    return (
      <section style={tarjeta}>
        <div style={eyebrow}>{t('portal.miperfil.resultado.eyebrow')}</div>
        <p style={{ ...parrafo, margin: '10px 0 16px' }}>{t('portal.miperfil.resultado.vacio')}</p>
        <Link to="/tests/temperamento" style={botonContorno}>{t('portal.miperfil.resultado.hacer')}</Link>
      </section>
    );
  }

  const perfil = t(`result.profiles.${clave}`);
  const partes = clave.split('-');
  const color1 = TEMP_COLORS[partes[0]];
  const color2 = partes[1] ? TEMP_COLORS[partes[1]] : null;
  const desafio = t(`result.challenge_defs.${CHALLENGE_VIRTUE[clave]}`);
  const nombres = partes.map((p) => t(`temperaments.${p}`)?.name).filter(Boolean);

  return (
    <section style={tarjeta} aria-label={t('portal.miperfil.resultado.aria')}>
      <div style={eyebrow}>{t('portal.miperfil.resultado.eyebrow')}</div>
      <h2 style={{ ...titulo(30), margin: '10px 0 6px', letterSpacing: '-0.005em' }}>{perfil?.name ?? clave}</h2>
      <div style={{ display: 'flex', gap: 6, alignItems: 'center', margin: '4px 0 16px', flexWrap: 'wrap' }}>
        {nombres.map((n, i) => (
          <span key={n} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: INK, padding: '5px 12px 5px 10px', borderRadius: 999, background: 'rgba(27,42,74,0.06)' }}>
            <span style={{ width: 9, height: 9, borderRadius: '50%', background: i === 0 ? color1 : color2 }} />
            {n}
          </span>
        ))}
      </div>
      <div style={{ display: 'flex', height: 4, borderRadius: 999, overflow: 'hidden', maxWidth: 160, marginBottom: 20 }} aria-hidden>
        <div style={{ flex: 1, background: color1 }} />{color2 && <div style={{ flex: 1, background: color2 }} />}
      </div>

      {desafio?.name && (
        <div style={{ borderLeft: `3px solid ${GOLD_REF}`, paddingLeft: 14, marginBottom: 18 }}>
          <div style={{ ...eyebrow, color: MUTED }}>{t('portal.miperfil.resultado.desafio')}</div>
          <div style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, margin: '4px 0 4px' }}>{desafio.name}</div>
          <p style={{ ...parrafo, fontSize: 14.5 }}>{desafio.def}</p>
        </div>
      )}

      {[[t('portal.miperfil.resultado.fortaleza'), perfil?.fortaleza], [t('portal.miperfil.resultado.debilidad'), perfil?.debilidad]].map(([titulillo, texto]) => texto && (
        <details key={titulillo} style={{ borderTop: '1px solid rgba(27,42,74,0.10)', padding: '12px 0' }}>
          <summary style={{ cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY, listStyle: 'none' }}>{titulillo}</summary>
          <p style={{ ...parrafo, marginTop: 10, fontSize: 14.5 }}>{texto}</p>
        </details>
      ))}
      <div style={{ marginTop: 6 }}>
        <Link to="/tests/temperamento/gracias" style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, fontWeight: 600 }}>{t('portal.miperfil.resultado.completo')}</Link>
      </div>
    </section>
  );
}
