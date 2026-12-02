// Hoy, de uno en uno: mientras te falte algo por hacer, enseña SOLO eso con un «Siguiente» (el fin de
// ciclo, las preguntas de situación, elegir el reto de hoy y, cuando toca, el cierre de la noche), y cuando estás al día sale la pantalla principal. Qué falta y en qué orden lo decide lib/hoyGuiado.js; aquí solo se monta.
import { useEffect, useRef, useState } from 'react';
import { useT } from '../../i18n';
import { FONT_BODY, MUTED } from '../tokens';
import { EsqueletoTarjeta } from '../Esqueleto';
import CierreNoche from './CierreNoche';
import FinDeCiclo from './FinDeCiclo';
import PreguntasSituacion from './PreguntasSituacion';
import RetoDeHoy from './RetoDeHoy';
import { useHoy } from './useHoy';
import { pasoActual } from '../../lib/hoyGuiado.js';

/**
 * `children` es una función que recibe `{ hoyState }` (lo que devuelve useHoy) y devuelve la pantalla
 * principal; así Hoy decide cómo colocarla.
 */
export default function HoyGuiado({ tempClave, cargandoTemperamento, children }) {
  const hoy = useHoy(tempClave);
  const [enExamen, setEnExamen] = useState(false); // el examen se abrió en esta visita y aún no se ha pulsado «Listo»
  const pasosDelInicio = useRef(null); // los pasos con los que se empezó, para «Paso 2 de 3»
  const { t } = useT();

  // Al terminar el examen se queda en su pantalla de cierre hasta pulsar «Listo»: en cuanto se guarda, el paso
  // ya no figura como pendiente y, sin esto, saltaría a la pantalla principal sin enseñar el cierre.
  const actual = enExamen ? 'examen' : pasoActual(hoy.pasos);
  useEffect(() => { if (actual === 'examen' && !enExamen) setEnExamen(true); }, [actual, enExamen]);

  if (cargandoTemperamento || hoy.cargando) return <EsqueletoTarjeta alto={320} />;
  if (hoy.error || hoy.sinContenido) return children({ hoyState: hoy });

  if (!pasosDelInicio.current) pasosDelInicio.current = hoy.pasos;

  if (!actual) {
    // Sin banner de «estás al día»: repetía lo que ya dicen las tarjetas (y con el día cerrado las contradecía).
    return children({ hoyState: hoy });
  }

  const { camino, cita } = hoy;
  const lista = pasosDelInicio.current;
  const n = lista.indexOf(actual) + 1;

  return (
    <div style={{ maxWidth: 680, margin: '3vh auto 0' }}>
      {lista.length > 1 && n > 0 && (
        <p style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, letterSpacing: '0.06em', color: MUTED, margin: '0 4px 10px' }}>
          {t('camino.guiado.paso', { n, total: lista.length })}
        </p>
      )}

      {actual === 'ciclo' && <FinDeCiclo key={hoy.ciclo.id} hoyState={hoy} tempClave={tempClave} />}
      {actual === 'situacion' && <PreguntasSituacion userId={camino.userId} onTerminado={camino.recargar} />}
      {actual === 'reto' && (
        <RetoDeHoy
          dia={camino.diaDeHoy} entornos={hoy.entornos} sugerido={hoy.sugerido} conQuien={hoy.conQuien} cita={cita} linea={hoy.linea}
          onElegir={hoy.elegir} onGuardado={camino.recargar}
        />
      )}
      {actual === 'examen' && (
        <CierreNoche hoyState={hoy} directo alTerminar={() => setEnExamen(false)} />
      )}
    </div>
  );
}
