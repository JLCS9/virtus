// Lo que antes era la página «Tu plan» (/app/camino/plan), ahora arriba de Camino: el ciclo (la virtud que
// trabajan tus retos), tus hábitos de la semana y tu entorno. Debajo va el historial de reflexiones.
// El entorno es UN enlace entero a «Tu entorno» (/app/personas): aquí el mapa solo se mira.
// Solo pinta: los datos llegan por props (reflexion/Historial.jsx los pide; en la página de prueba, de ejemplo).
import { LocalLink as Link, useT } from '../../i18n';
import { resumenEntornoClaves } from '../../lib/personas.js';
import { LeyendaMapa, MapaPersonas } from '../personas/comun';
import { FONT_BODY, INK, NAVY, parrafo, tarjeta, titulo } from '../tokens';
import HabitosCamino from './HabitosCamino';
import PersonaNueva from './PersonaNueva';
import VirtudActual from './VirtudActual';

/** La frase que resume el mapa, en el idioma de la cuenta (portal.entorno.resumen). */
function textoResumen(r, t) {
  if (!r) return null;
  const k = (x, v) => t('portal.entorno.resumen.' + x, v);
  const mayus = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  if (r.global) return k('global', { T1: k('plural.' + r.global) });
  const [a, b] = r.grupos;
  const vars = { G1: mayus(k('en_grupo.' + a.g)), T1: k('plural.' + a.temp) };
  if (!b) return k('uno', vars);
  return k('dos', { ...vars, g2: k('en_grupo.' + b.g), T2: k('plural.' + b.temp) });
}

function Entorno({ personas, miPrimario, a }) {
  const { t } = useT();
  const resumen = textoResumen(resumenEntornoClaves(personas), t);
  return (
    <Link to={a} data-guia="entorno" className="vl-plan-entorno" aria-labelledby="vl-plan-entorno" style={{ ...tarjeta, display: 'block', textDecoration: 'none', color: 'inherit', padding: '20px 22px' }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <span id="vl-plan-entorno" style={titulo(24)}>{t('camino.pagina.entorno.titulo')}</span>
        <span style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
          {t('portal.historial.entorno.ver')}
          <svg className="vl-plan-flecha" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 5l7 7-7 7" /></svg>
        </span>
      </span>
      {personas.length > 0 ? (
        <>
          {/* El mapa solo se mira: pulsar en cualquier sitio abre «Tu entorno». */}
          <span aria-hidden style={{ display: 'block', width: '100%', maxWidth: 520, margin: '8px auto 0', pointerEvents: 'none' }}>
            <MapaPersonas personas={personas} miPrimario={miPrimario} leyenda={false} />
          </span>
          <span style={{ display: 'block', pointerEvents: 'none' }}><LeyendaMapa personas={personas} style={{ fontSize: 16, display: 'flex', flexWrap: 'wrap', gap: '6px 18px', margin: '12px 0 0' }} /></span>
          {resumen && <span style={{ ...parrafo, display: 'block', fontSize: 18, lineHeight: 1.5, color: INK, margin: '14px 0 0', textAlign: 'center', textWrap: 'balance' }}>{resumen}</span>}
        </>
      ) : <span style={{ ...parrafo, display: 'block', fontSize: 18, color: INK, margin: '10px 0 0' }}>{t('camino.pagina.entorno.primera')}</span>}
    </Link>
  );
}

/**
 * `ciclo`, `virtud`, `dia`, `terminado`: el ciclo en curso (sin ciclo no se pinta su tarjeta ni los hábitos).
 * `aElegir`: adónde lleva «Elegir la siguiente virtud» cuando el ciclo ha terminado (Hoy, que es donde se elige).
 * `habitos`: { hoy, dias, habitos, marcas, userId, config, onCambio } (se crean y se editan aquí mismo). `personas` y `miPrimario`: para el mapa. `aEntorno`: adónde lleva.
 */
export default function PlanResumen({ ciclo = null, virtud = null, dia = 0, terminado = false, valores = null, habitos = null, personas = [], miPrimario = null, aEntorno = '/app/personas', aElegir = '/app', entorno = null }) {
  const { t } = useT();
  return (
    <div style={{ display: 'grid', gap: 14 }}>
      <style>{`
        .vl-plan-entorno { transition: transform 180ms ease, box-shadow 180ms ease; }
        .vl-plan-entorno:hover { transform: translateY(-2px); }
        .vl-plan-flecha { transition: transform 180ms ease; }
        .vl-plan-entorno:hover .vl-plan-flecha { transform: translateX(3px); }
        .vl-plan-entorno:focus-visible { outline: 3px solid rgba(165,139,38,0.6); outline-offset: 3px; }
        @media (prefers-reduced-motion: reduce) { .vl-plan-entorno, .vl-plan-flecha { transition: none; transform: none !important; } }
      `}</style>
      {ciclo && virtud && <VirtudActual ciclo={ciclo} virtud={virtud} dia={dia} terminado={terminado} valores={valores} sinLeccion rotulo={t('portal.historial.ciclo')}
                                       estado={terminado ? <Link to={aElegir} style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: '#fff', minHeight: 44, display: 'inline-flex', alignItems: 'center' }}>{t('portal.hoy.fin_ciclo.elegir')}</Link> : null} />}
      {ciclo && habitos && <HabitosCamino ciclo={ciclo} hoy={habitos.hoy} dias={habitos.dias} habitos={habitos.habitos} marcas={habitos.marcas} userId={habitos.userId} config={habitos.config} onCambio={habitos.onCambio} />}
      <Entorno personas={personas} miPrimario={miPrimario} a={aEntorno} />
      {entorno && <PersonaNueva user={entorno.user} menor={entorno.menor} onCambio={entorno.onCambio} />}
    </div>
  );
}
