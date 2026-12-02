// Perfil → «Mi perfil» (la pestaña principal de «Mi cuenta»): quién eres y cómo vas. Tu test de temperamento,
// tu mapa de carácter, tus hábitos (crear, ajustar, dejar) y el historial de retos. Antes vivían en la
// pestaña Camino; allí queda solo lo del ciclo en curso. Con `?seccion=habitos` baja hasta los hábitos
// (así llegan los enlaces del resumen del ciclo). Sin lógica propia: solo monta las secciones.
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { fetchCharacterRows } from '../../account/account';
import { useDatos } from '../../account/useDatos';
import { LocalLink as Link, useT } from '../../i18n';
import { sugerirTestCompleto } from '../../lib/miniTest.js';
import { EsqueletoPagina } from '../Esqueleto';
import MapaCaracter from '../MapaCaracter';
import MiResultado from '../MiResultado';
import Historial from '../caminoDiario/Historial';
import ListaHabitos from '../caminoDiario/ListaHabitos';
import { botonContorno, parrafo, tarjeta } from '../tokens';
import { useCaminoDiario } from '../useCaminoDiario';
import { useTemperamentoClave } from '../useTemperamentoClave';

// `sinApp` (escenario solo formación, lib/escenarios.js): sin hábitos ni historial de retos, que son de la app.
export default function MiPerfil({ sinApp = false }) {
  const { t } = useT();
  const camino = useCaminoDiario();
  const { fila, clave } = useTemperamentoClave();
  const [params] = useSearchParams();
  const seccion = params.get('seccion');
  // El test completo se puede repetir cuando se quiera; a los seis meses del último, se sugiere.
  const filasCaracter = useDatos(camino.userId ? `caracter-filas:${camino.userId}` : null, fetchCharacterRows);
  const listo = !camino.cargando && fila !== undefined;

  useEffect(() => {
    if (!listo || !seccion) return;
    const quieto = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    document.getElementById(`vl-perfil-${seccion}`)?.scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'start' });
  }, [listo, seccion]);

  if (camino.error) return <section style={tarjeta}><p role="alert" style={parrafo}>{t('camino.error_cargar')}</p></section>;
  if (!listo) return <EsqueletoPagina />;

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 14 }}>
      <style>{`
        .vl-perfil-dos { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
        @media (min-width: 860px) { .vl-perfil-dos { grid-template-columns: 1fr 1fr; gap: 18px; align-items: stretch; } }
        .vl-perfil-ancla { scroll-margin-top: 16px; display: grid; }
      `}</style>
      <div className="vl-perfil-dos">
        <MiResultado fila={fila} clave={clave} />
        <MapaCaracter tempClave={clave} />
      </div>
      {sugerirTestCompleto(filasCaracter.datos ?? []) && (
        <section style={{ ...tarjeta, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14 }}>
          <p style={{ ...parrafo, margin: 0, flex: '1 1 280px' }}>{t('camino.test_completo.texto')}</p>
          <Link to="/tests/caracter?desde=portal" style={{ ...botonContorno, textDecoration: 'none' }}>{t('camino.test_completo.enlace')}</Link>
        </section>
      )}
      {!sinApp && <div className="vl-perfil-dos">
        <div id="vl-perfil-habitos" className="vl-perfil-ancla">
          <ListaHabitos
            habitos={camino.habitos} marcas={camino.marcas} hoy={camino.hoy} userId={camino.userId}
            config={camino.configHabitos} onCambio={camino.recargar}
          />
        </div>
        <div id="vl-perfil-historial" className="vl-perfil-ancla">
          <Historial dias={camino.dias.filter((d) => d.fecha <= camino.hoy)} />
        </div>
      </div>}
    </div>
  );
}
