import { __tx, __txp } from '../app-i18n/frases.js';
import { useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useT } from '../i18n';
import { NAVY, PAPER, FONT_SLAB, FONT_BODY, parrafo, tarjeta } from './tokens';
import { IconoCheck } from './Iconos';
import DiaCerrado from './caminoDiario/DiaCerrado';
import { virtudDeHabito } from '../lib/diaCamino.js';
import HoyGuiado from './caminoDiario/HoyGuiado';
import CierreNoche from './caminoDiario/CierreNoche';
import RetoDeHoy from './caminoDiario/RetoDeHoy';
import HabitosHoy from './caminoDiario/HabitosHoy';
import { NocheCerrada } from './caminoDiario/CaminoHoy';
import { examenCerrado } from '../lib/hoyGuiado.js';
import { useTemperamentoClave } from './useTemperamentoClave';
import PlanDeCrecimiento from './caminoDiario/PlanDeCrecimiento';
import TarjetaMision from './mision/TarjetaMision';

function BannerTestOk({ onClose }) {
  return (
    <div style={{ ...tarjeta, background: NAVY, color: PAPER, display: 'flex', alignItems: 'center', gap: 14, gridColumn: '1 / -1' }}>
      <IconoCheck width={20} height={20} />
      <div style={{ flex: 1 }}>
        <div style={{ fontFamily: FONT_SLAB, fontSize: 16, fontWeight: 600 }}>{__tx(__tx("Resultado guardado"))}</div>
        <div style={{ fontFamily: FONT_BODY, fontSize: 13, opacity: 0.8, marginTop: 4 }}>{__tx(__tx("Tu test de temperamento se ha registrado. Esta es una versión interna del portal."))}</div>
      </div>
      <button type="button" onClick={onClose} style={{ background: 'none', border: 'none', color: PAPER, fontFamily: FONT_BODY, fontSize: 13, cursor: 'pointer', opacity: 0.7, padding: '4px 8px' }}>{__tx(__tx("Cerrar"))}</button>
    </div>);

}

export default function Hoy() {
  const [params, setParams] = useSearchParams();
  const [showBanner, setShowBanner] = useState(params.get('test') === 'ok');
  const { fila: tempFila, clave: tempClave } = useTemperamentoClave();
  const { t } = useT();
  // «Marcar cómo ha ido» (botón del reto): abre la revisión de la noche, que está al lado, y la acerca.
  const [revisando, setRevisando] = useState(false);
  const cierre = useRef(null);
  function revisar() {
    setRevisando(true);
    const suave = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    requestAnimationFrame(() => cierre.current?.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'center' }));
  }

  function closeBanner() {
    setShowBanner(false);
    params.delete('test');
    setParams(params, { replace: true });
  }

  return (
    <HoyGuiado tempClave={tempClave} cargandoTemperamento={tempFila === undefined}>
      {({ hoyState }) => {
        const camino = hoyState?.camino;
        const hayError = camino?.error;
        const tieneReto = Boolean(hoyState?.hayReto) && !hayError;

        const habitosEl = camino && !hayError &&
        <HabitosHoy
          habitos={camino.habitos} marcas={camino.marcas} hoy={camino.hoy}
          userId={camino.userId} config={camino.configHabitos} onCambio={camino.recargar} ciclo={camino.ciclo} />;



        // Qué toca hacer con el reto ya aceptado: esperar a la noche, revisarlo ahora, o ya está revisado.
        const diaHoy = camino?.diaDeHoy;
        const cerrado = examenCerrado(diaHoy, hoyState?.abierto);
        const revision = !diaHoy?.opcion ? null :
        diaHoy.cumplido ? { estado: diaHoy.cumplido } :
        cerrado ? { estado: 'cerrado', hora: hoyState.abre } :
        { estado: 'abierto', onRevisar: revisar };
        // Con el examen hecho, el día está cerrado: manda el resumen del día y el reto pasa a segundo plano.
        const diaCerrado = Boolean(diaHoy?.examen_en);
        // «Humildad»: sitúa el reto en el ciclo, sin contar días (5-dic-2026: sin contadores).
        const ciclo = camino?.ciclo;
        const etiquetaCiclo = ciclo ? t(`camino.habitos.virtudes.${virtudDeHabito(ciclo.virtud)}`) : null;

        return (
          <div className="vl-hoy">
            <style>{`
              .vl-hoy { display: flex; flex-direction: column; gap: 14px; }
              /* La columna del examen y los hábitos separa sus tarjetas también en móvil. */
              .vl-hoy-col { display: flex; flex-direction: column; gap: 14px; }
              @media (min-width: 860px) {
                /* Cada caja con su altura: la del reto no se estira hasta el final de los hábitos. */
                .vl-hoy { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: start; }
                .vl-hoy-col { gap: 18px; }
              }
            `}</style>

            {showBanner && <BannerTestOk onClose={closeBanner} />}

            {hayError &&
            <section style={{ ...tarjeta, gridColumn: '1 / -1' }}>
                <p role="alert" style={parrafo}>{t('camino.error_cargar')}</p>
              </section>
            }

            {tieneReto && diaCerrado &&
            <>
                <DiaCerrado hoyState={hoyState} etiquetaCiclo={etiquetaCiclo} />
                <div className="vl-hoy-col">
                  <RetoDeHoy dia={camino.diaDeHoy} conQuien={hoyState.conQuien} cita={hoyState.cita} revision={revision} />
                  {habitosEl}
                </div>
              </>
            }

            {tieneReto && !diaCerrado &&
            <>
                <RetoDeHoy
                dark dia={camino.diaDeHoy} entornos={hoyState.entornos} sugerido={hoyState.sugerido} conQuien={hoyState.conQuien} cita={hoyState.cita} linea={hoyState.linea}
                onElegir={hoyState.elegir} onGuardado={camino.recargar} revision={revision} etiquetaCiclo={etiquetaCiclo} />
              
                <div className="vl-hoy-col" ref={cierre}>
                  {/* Antes de su hora (2 h antes de la reflexión) el examen está cerrado: solo se avisa. */}
                  {cerrado ? <NocheCerrada abre={hoyState.abre} /> : <CierreNoche key={revisando ? 'abierto' : 'previa'} hoyState={hoyState} directo={revisando} />}
                  {habitosEl}
                </div>
              </>
            }

            {!tieneReto && !hayError && habitosEl}
            {/* Invitación a la sesión de descubrimiento de la misión: solo si Magna está activado y toca. */}
            <TarjetaMision />
            {camino && !hayError && <PlanDeCrecimiento camino={camino} />}
          </div>);

      }}
    </HoyGuiado>);

}
