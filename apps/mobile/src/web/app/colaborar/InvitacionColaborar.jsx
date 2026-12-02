// Caja de Formación (Álvaro, 30-nov-2026): «¿Te gustaría colaborar con nosotros?» y un enlace a /app/colaborar.
// Va debajo del progreso, solo para quien aún no es colaborador. Fichero aparte para no cargar la página entera.
import { LocalLink as Link, useT } from '../../i18n';
import { IconoFlecha } from '../Iconos';
import { botonPrimario, eyebrow, parrafo, tarjeta, titulo } from '../tokens';

/** Caja de Formación: «¿Te gustaría colaborar con nosotros?» y un enlace a la página. */
export default function InvitacionColaborar() {
  const { t } = useT();
  return (
    <section className="vl-ancho" style={{ ...tarjeta, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
      <div style={{ minWidth: 0, flex: '1 1 320px' }}>
        <div style={eyebrow}>{t('portal.formacion.colaborar.eyebrow')}</div>
        <h2 style={{ ...titulo(26), margin: '6px 0 4px' }}>{t('portal.formacion.colaborar.titulo')}</h2>
        <p style={{ ...parrafo, margin: 0 }}>{t('portal.formacion.colaborar.texto')}</p>
      </div>
      <Link to="/app/colaborar" style={{ ...botonPrimario, whiteSpace: 'nowrap' }}>
        {t('portal.formacion.colaborar.boton')} <IconoFlecha width={18} height={18} />
      </Link>
    </section>
  );
}

