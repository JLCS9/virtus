// «Tu carácter» en la pestaña Camino: la gráfica de tus seis virtudes, grande, con la del ciclo resaltada, y de
// dónde salen sus porcentajes. En escritorio la gráfica ocupa toda la altura de la tarjeta (la página cabe en
// una pantalla) y la letra del dibujo se ajusta a su tamaño real para leerse siempre igual.
import { LocalLink as Link, useT } from '../../i18n';
import { useAncho } from '../personas/comun';
import { VirtudesRadar } from '../Radar';
import { FONT_BODY, INK, NAVY, parrafo, tarjeta, titulo } from '../tokens';
import QueEs from './QueEs';

const fechaLegible = (iso) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
};

export default function TuCaracter({ valores, destacada, fechaTest = null }) {
  const { t } = useT();
  const [ref, ancho] = useAncho();
  const fecha = fechaLegible(fechaTest);
  // El dibujo mide 400 unidades: la letra, en unidades, para que en pantalla sean unos 13 px.
  const letra = Math.round(Math.min(24, Math.max(13, (13 * 400) / (ancho || 400))));
  const enlace = { display: 'inline-block', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, marginTop: 10 };

  return (
    <section className="vl-tc" style={{ ...tarjeta, padding: '16px 20px' }} aria-labelledby="vl-tu-caracter">
      <style>{`
        /* Móvil: el texto y, debajo, la gráfica. Escritorio: la gráfica a toda la altura y el texto al lado. */
        .vl-tc { display: flex; flex-direction: column; gap: 6px; }
        .vl-tc-dibujo { width: 100%; max-width: 400px; margin: 0 auto; }
        @media (min-width: 1100px) {
          .vl-tc { flex-direction: row-reverse; align-items: center; gap: 30px; height: 100%; }
          .vl-tc-texto { flex: 1 1 150px; min-width: 130px; }
          .vl-tc-dibujo { flex: 0 1 auto; height: 100%; width: auto; aspect-ratio: 1 / 1; max-width: min(520px, calc(100% - 170px)); margin: 0; display: flex; align-items: center; }
        }
      `}</style>
      <div className="vl-tc-texto">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <h2 id="vl-tu-caracter" style={titulo(24)}>{t('camino.pagina.virtudes.titulo')}</h2><QueEs clave="virtudes" />
        </div>
        {valores ? (
          <>
            <p style={{ ...parrafo, lineHeight: 1.45, fontSize: 14, color: INK, margin: '6px 0 0' }}>
              {t('camino.pagina.virtudes.explica', { fecha: fecha ? t('camino.pagina.virtudes.fecha', { fecha }) : '' })}
            </p>
            <Link to="/app/caracter" style={enlace}>{t('camino.pagina.virtudes.ver_test')}</Link>
          </>
        ) : (
          <>
            <p style={{ ...parrafo, lineHeight: 1.45, margin: '6px 0 0' }}>{t('camino.pagina.virtudes.sin_test')}</p>
            <Link to="/tests/caracter?desde=portal" style={enlace}>{t('camino.pagina.virtudes.hacer_test')} →</Link>
          </>
        )}
      </div>
      <div ref={ref} className="vl-tc-dibujo">
        <VirtudesRadar valores={valores} destacada={destacada} sinDatos={!valores} ancho={520} letra={letra} />
      </div>
    </section>
  );
}
