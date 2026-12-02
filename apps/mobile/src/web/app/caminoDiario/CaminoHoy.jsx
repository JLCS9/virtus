// La pantalla principal de Hoy cuando estás al día: el reto aceptado, el examen y tus hábitos de hoy. Lo que te
// falta por hacer no sale aquí sino en el flujo guiado (HoyGuiado). Solo monta; los datos vienen de useHoy.
import { useT } from '../../i18n';
import { examenCerrado } from '../../lib/hoyGuiado.js';
import { eyebrow, parrafo, tarjeta, titulo } from '../tokens';
import HabitosHoy from './HabitosHoy';
import CierreNoche from './CierreNoche';
import RetoDeHoy from './RetoDeHoy';

// El examen se abre 2 h antes de la hora de reflexión (lib/hoyGuiado.js: examenCerrado). Antes, en lugar del
// examen se avisa de cuándo se abre. Lo usan CaminoHoy y la pantalla principal de Hoy.
export function NocheCerrada({ abre }) {
  const { t } = useT();
  return (
    <section style={{ ...tarjeta, gridColumn: '1 / -1' }} aria-label={t('camino.noche.eyebrow')}>
      <div style={eyebrow}>{t('camino.noche.eyebrow')}</div>
      <h2 style={{ ...titulo(26), margin: '10px 0 8px' }}>{t('camino.noche.empezar_titulo')}</h2>
      <p style={{ ...parrafo, margin: 0 }}>{t('camino.noche.cerrado', { hora: abre })}</p>
    </section>
  );
}

export default function CaminoHoy({ hoy }) {
  const { t } = useT();
  const { camino } = hoy;

  if (camino.error) {
    return <section style={{ ...tarjeta, gridColumn: '1 / -1' }}><p role="alert" style={parrafo}>{t('camino.error_cargar')}</p></section>;
  }

  const habitos = (
    <HabitosHoy
      habitos={camino.habitos} marcas={camino.marcas} hoy={camino.hoy} userId={camino.userId}
      config={camino.configHabitos} onCambio={camino.recargar}
    />
  );
  if (!hoy.hayReto) return habitos;

  return (
    <>
      <RetoDeHoy
        dia={camino.diaDeHoy} entornos={hoy.entornos} sugerido={hoy.sugerido} conQuien={hoy.conQuien} cita={hoy.cita} linea={hoy.linea}
        onElegir={hoy.elegir} onGuardado={camino.recargar}
      />
      {/* El examen se abre 2 h antes de la hora de reflexión: antes, solo se avisa de cuándo (lib/hoyGuiado.js). */}
      {examenCerrado(camino.diaDeHoy, hoy.abierto) ? <NocheCerrada abre={hoy.abre} /> : <CierreNoche hoyState={hoy} />}
      {habitos}
    </>
  );
}
