// Pestaña «Camino»: responde a UNA sola pregunta, «¿cómo voy en mi plan de crecimiento personal?», y en
// escritorio cabe en una pantalla, sin scroll. Arriba, tu virtud actual (el día del ciclo y la lección por la
// que seguir) y tus hábitos de esta semana. Abajo, los dos dibujos, grandes: tu carácter (las seis virtudes, con
// la del ciclo resaltada) y, más ancho, el mapa de tu entorno, que invita a añadir personas y a compartir el test.
// El reto del día vive solo en Hoy: aquí queda un enlace discreto en la tarjeta de la virtud.
// El historial y la gestión de hábitos están en Mi cuenta → «Mi perfil».
// Sin lógica propia: solo monta las secciones.
import { useLayoutEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LocalLink as Link, useT } from '../i18n';
import { avanceDelCiclo, virtudDeHabito } from '../lib/diaCamino.js';
import { diferenciaDias } from '../lib/camino.js';
import { FONT_BODY, botonSobreClaro, parrafo, tarjeta } from './tokens';
import { HUECO_BARRA } from './AppShell';
import { EsqueletoPagina } from './Esqueleto';
import { usePersonas } from './usePersonas';
import { useCaminoDiario } from './useCaminoDiario';
import { useCaracter } from './useCaracter';
import { useTemperamentoClave } from './useTemperamentoClave';
import HabitosSemana from './caminoDiario/HabitosSemana';
import MapaEntorno from './caminoDiario/MapaEntorno';
import TuCaracter from './caminoDiario/TuCaracter';
import VirtudActual from './caminoDiario/VirtudActual';
import FranjaMision from './mision/FranjaMision';

/** La única mención al reto del día: un enlace discreto a Hoy, donde se elige y se revisa. Sin reproches. */
function EstadoDelReto({ dia, terminado }) {
  const { t } = useT();
  const estado = terminado ? 'fin' : !dia?.opcion ? 'sin_elegir' : dia.cumplido ?? 'aceptado';
  return (
    <Link to="/app" style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: '#fff', textDecoration: 'underline', textUnderlineOffset: 3, whiteSpace: 'nowrap' }}>
      {t(`camino.pagina.estado.${estado}`)} →
    </Link>
  );
}

const MIN_ABAJO = 284; // por debajo de esto los dos dibujos no se leen: la página pasa a tener scroll

/**
 * En escritorio, la altura de la fila de los dos dibujos: lo que queda hasta el final de la pantalla (así la
 * página cabe sin scroll) y nunca menos de MIN_ABAJO (con muchos hábitos la página crece y se desplaza, pero
 * nada queda tapado por la barra). Se vuelve a medir cuando cambia el tamaño de lo de arriba o de la ventana.
 * null en pantallas estrechas: ahí cada bloque mide lo que mida su contenido.
 */
function useAltoAbajo(listo) {
  const abajo = useRef(null);
  const [alto, setAlto] = useState(null);
  useLayoutEffect(() => {
    const medir = () => {
      if (!abajo.current || window.innerWidth < 1100) { setAlto(null); return; }
      const arriba = abajo.current.getBoundingClientRect().top + window.scrollY;
      setAlto(Math.max(MIN_ABAJO, Math.round(window.innerHeight - arriba - HUECO_BARRA)));
    };
    medir();
    window.addEventListener('resize', medir);
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
    if (ro && abajo.current?.previousElementSibling) ro.observe(abajo.current.previousElementSibling);
    if (ro) ro.observe(document.body);
    return () => { window.removeEventListener('resize', medir); ro?.disconnect(); };
  }, [listo]);
  return [abajo, alto];
}

export default function CaminoDiario() {
  const { t } = useT();
  const camino = useCaminoDiario();
  const personas = usePersonas();
  const { fila, clave } = useTemperamentoClave();
  const caracter = useCaracter();
  const [params] = useSearchParams();
  const cargado = !(camino.error || camino.cargando || personas.cargando || fila === undefined || caracter.fila === undefined);
  const [abajo, alto] = useAltoAbajo(cargado);

  if (camino.error) return <section style={tarjeta}><p role="alert" style={parrafo}>{t('camino.error_cargar')}</p></section>;
  if (camino.cargando || personas.cargando || fila === undefined || caracter.fila === undefined) return <EsqueletoPagina />;

  // El ciclo es la meta de carácter guardada (camino_ciclos): su virtud y por qué se eligió.
  // Solo en desarrollo: `?avance=1` lo enseña como completado.
  const { ciclo } = camino;
  const simulado = (process.env.NODE_ENV !== 'production') && params.has('avance') ? Number(params.get('avance')) >= 1 : null;
  const terminado = simulado ?? avanceDelCiclo(ciclo, camino.hoy).terminado;
  const virtud = ciclo ? virtudDeHabito(ciclo.virtud) : null;
  const dia = ciclo ? Math.max(1, Math.min(ciclo.dias, diferenciaDias(ciclo.inicio, camino.hoy) + 1)) : 0;
  const [primary, secondary = null] = (clave ?? '').split('-');

  return (
    <div className="vl-camino" aria-label={t('camino.pagina.titulo')}>
      <style>{`
        /* Móvil: una columna (virtud, hábitos, carácter, entorno). Escritorio: todo en una pantalla, sin
           scroll: arriba el ciclo y los hábitos; abajo los dos dibujos, que se reparten la altura que queda
           (el del entorno, más ancho: tiene más información). */
        .vl-camino, .vl-camino-fila { display: grid; grid-template-columns: minmax(0, 1fr); gap: 14px; }
        @media (min-width: 1100px) {
          .vl-camino-arriba { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
          .vl-camino-abajo { grid-template-columns: minmax(0, 1fr) minmax(0, 1.6fr); grid-template-rows: minmax(0, 1fr); }
          .vl-camino-abajo > * { min-height: 0; }
        }
        /* Pantallas bajas (portátiles pequeños): para que siga cabiendo sin scroll se esconde lo accesorio
           (el motivo de la virtud, la leyenda de los hábitos y la frase del mapa). */
        @media (min-width: 1100px) and (max-height: 820px) { .vl-camino .vl-camino-extra { display: none !important; } }
      `}</style>

      {/* «Tu misión», en una línea (solo con Magna activado). Si se cambia su alto, volver a medir que Camino
          sigue cabiendo en una pantalla. */}
      <FranjaMision />
      <div className="vl-camino-fila vl-camino-arriba">
        {virtud ? (
          <VirtudActual ciclo={ciclo} virtud={virtud} dia={dia} terminado={terminado} userId={camino.userId}
                        temperamento={primary ? { primary, secondary } : null} valores={caracter.resultado?.valores ?? null}
                        estado={<EstadoDelReto dia={camino.diaDeHoy} terminado={terminado} />} />
        ) : (
          <section style={tarjeta}>
            <p style={{ ...parrafo, margin: '0 0 16px' }}>{t('camino.ciclo.sin_temperamento')}</p>
            <Link to="/tests/temperamento" style={botonSobreClaro}>{t('camino.ciclo.hacer_temperamento')}</Link>
          </section>
        )}
        {ciclo && <HabitosSemana ciclo={ciclo} hoy={camino.hoy} dias={camino.dias} habitos={camino.habitos} marcas={camino.marcas} />}
      </div>
      <div className="vl-camino-fila vl-camino-abajo" ref={abajo} style={alto ? { height: alto } : undefined}>
        <TuCaracter valores={caracter.resultado?.valores ?? null} destacada={virtud === 'dominio_de_si' ? 'dominio' : virtud} fechaTest={caracter.fila?.created_at ?? null} />
        <MapaEntorno personas={personas.lista} miPrimario={clave} userId={camino.userId} />
      </div>
    </div>
  );
}
