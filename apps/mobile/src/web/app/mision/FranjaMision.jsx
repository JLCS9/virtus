// «Tu misión» en la pestaña Camino: una sola línea que lleva a la página de la misión. Enseña el borrador
// si ya existe y, si no, por qué etapa va. Es deliberadamente baja: Camino cabe en una pantalla sin
// desplazarse y esta franja le quita poco alto. Sin Magna activado, no sale.
import { LocalLink as Link, useT } from '../../i18n';
import { ETAPAS_MISION, etapaQueToca, misionDe } from '../../lib/mision.js';
import { FONT_BODY, FONT_SLAB, INK, NAVY, rotulo, tarjeta } from '../tokens';
import { useMision } from './useMision';

export default function FranjaMision() {
  const { t } = useT();
  const mision = useMision();
  if (!mision.disponible) return null;
  const borrador = misionDe(mision.entradas);
  const toca = etapaQueToca(mision.entradas);
  const n = toca ? ETAPAS_MISION.findIndex((e) => e.id === toca) + 1 : ETAPAS_MISION.length;
  return (
    <Link to="/app/mision" className="vl-franja-mision" aria-label={t('portal.mision.titulo')}
          style={{ ...tarjeta, padding: '12px 22px', display: 'flex', alignItems: 'baseline', gap: '4px 14px', flexWrap: 'wrap', textDecoration: 'none' }}>
      <span style={rotulo}>{t('portal.mision.titulo')}</span>
      {borrador
        ? <span style={{ fontFamily: FONT_SLAB, fontSize: 18, fontWeight: 600, color: NAVY, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: '1 1 240px' }}>«{borrador}»</span>
        : <span style={{ fontFamily: FONT_BODY, fontSize: 16, color: INK, flex: '1 1 240px' }}>{t('portal.mision.franja.etapa', { n, total: ETAPAS_MISION.length, etapa: t(`portal.mision.etapas.${toca}`) })}</span>}
      <span style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY }}>{t('portal.mision.franja.ver')}</span>
    </Link>
  );
}
