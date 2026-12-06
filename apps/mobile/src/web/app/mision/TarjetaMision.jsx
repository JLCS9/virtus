// La invitación a una sesión de descubrimiento, en Hoy. Solo sale si el servidor tiene Magna activado, el
// portal está en español (el guion solo existe en español), queda alguna etapa y han pasado unos días
// desde la última sesión (una o dos por semana). Se puede dejar para otro día sin más: no hay cuenta atrás.
import { LocalLink as Link, useT } from '../../i18n';
import { etapaQueToca, tocaInvitar } from '../../lib/mision.js';
import { botonSobreClaro, eyebrow, parrafo, tarjeta, titulo } from '../tokens';
import { useMision } from './useMision';

export default function TarjetaMision() {
  const { t, lang } = useT();
  const mision = useMision();
  if (lang !== 'es' || !mision.disponible || !tocaInvitar(mision.entradas)) return null;
  const etapa = etapaQueToca(mision.entradas);
  return (
    <section style={{ ...tarjeta, gridColumn: '1 / -1' }} aria-labelledby="vl-tarjeta-mision">
      <div style={eyebrow}>{t('portal.mision.tarjeta.rotulo')}</div>
      <h2 id="vl-tarjeta-mision" style={{ ...titulo(26), margin: '8px 0 6px' }}>{t(`portal.mision.tarjeta.titulo.${etapa}`)}</h2>
      <p style={{ ...parrafo, marginBottom: 16 }}>{t('portal.mision.tarjeta.texto')}</p>
      <Link to="/app/mision" style={botonSobreClaro}>{t('portal.mision.tarjeta.boton')}</Link>
    </section>
  );
}
