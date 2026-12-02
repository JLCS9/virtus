// El reto de hoy. Si aún no está elegido, la persona elige primero el entorno y entonces ve su reto para ese
// entorno; aceptarlo es definitivo y el texto se guarda tal cual. Ya elegido, primero el reto (el foco) y debajo, más pequeña, la cita de la virtud de la meta.
import { useState } from 'react';
import { useT } from '../../i18n';
import { esRetoNuevo } from '../../lib/diaCamino.js';
import { FICHA } from '../../lib/personas.js';
import { useNombresTemp } from '../personas/comun';
import ConQuien from './ConQuien';
import QueEs from './QueEs';
import { FONT_BODY, FONT_SLAB, GOLD_REF, GOLD_REF_DK, INK, LINE, MUTED, NAVY, PAPER, eyebrow, parrafo, tarjeta, titulo } from '../tokens';

/** La etiqueta del reto elegido: su ámbito (retos nuevos) o su forma (días de la biblioteca antigua). */
export function etiquetaDeOpcion(t, dia) {
  return esRetoNuevo(dia) ? t(`camino.ambitos.${dia.opcion}`) : t(`camino.manana.opciones.${dia.opcion}`);
}

/**
 * Elegir el reto en dos pasos: primero el entorno (un toque) y entonces el reto concreto que le toca en ese
 * entorno, con «Acepto este reto» o «Cambiar de entorno». Aceptar es definitivo. `entornos` es
 * [{ ambito, opcion }]; `sugerido`, el entorno que dijo anoche (va primero y marcado). `onElegir(opcion,
 * vistas)` devuelve una promesa; la capa de datos ignora un segundo clic mientras se guarda.
 */
export function ElegirReto({ entornos, sugerido = null, linea = null, onElegir, onGuardado, dark = false }) {
  const { t } = useT();
  const [ambito, setAmbito] = useState(null); // el entorno elegido, o null si aún está eligiendo
  const [vistas, setVistas] = useState([]); // los retos que ha llegado a ver
  const [estado, setEstado] = useState(null); // null · 'guardando' · 'error'
  const guardando = estado === 'guardando';
  const orden = [...entornos].sort((a, b) => (b.ambito === sugerido) - (a.ambito === sugerido));
  const actual = entornos.find((x) => x.ambito === ambito)?.opcion ?? null;

  function ver(x) {
    setEstado(null);
    setAmbito(x.ambito);
    setVistas((v) => (v.some((o) => o.id === x.opcion.id) ? v : [...v, x.opcion]));
  }
  async function aceptar() {
    setEstado('guardando');
    try {
      await onElegir(actual, vistas);
    } catch {
      setEstado('error');
      return;
    }
    onGuardado?.();
  }

  const texto = dark ? PAPER : INK;
  const borde = dark ? 'rgba(255,255,255,0.22)' : LINE;
  const boton = {
    fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, minHeight: 52, padding: '12px 16px', borderRadius: 14, cursor: 'pointer',
    textAlign: 'left', color: texto, background: dark ? 'rgba(255,255,255,0.07)' : '#fff', border: `1px solid ${borde}`, touchAction: 'manipulation',
  };

  if (!actual) {
    const suave = dark ? { color: 'rgba(255,255,255,0.65)' } : null;
    return (
      <>
      <h2 style={{ ...titulo(30), margin: '14px 0 4px', ...(dark && { color: PAPER }) }}>{t('camino.manana.elegir_titulo')} <QueEs clave="reto" dark={dark} /></h2>
      <p style={{ ...parrafo, marginBottom: 14, ...suave }}>
        {t('camino.manana.elegir_ayuda')}{linea ? ` ${t('camino.manana.linea', { linea })}` : ''}
      </p>
      <div role="group" aria-label={t('camino.manana.elegir_titulo')} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
        {orden.map((x) => (
          <button key={x.ambito} type="button" onClick={() => ver(x)} style={boton}>
            {t(`camino.ambitos.${x.ambito}`)}
            {x.ambito === sugerido && (
              <span style={{ display: 'block', fontSize: 16, fontWeight: 400, color: dark ? 'rgba(255,255,255,0.65)' : MUTED, marginTop: 2 }}>{t('camino.manana.sugerido')}</span>
            )}
          </button>
        ))}
      </div>
      </>
    );
  }

  return (
    <div aria-live="polite" style={{ marginTop: 16 }}>
      <div style={{ fontFamily: FONT_BODY, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: dark ? GOLD_REF : GOLD_REF_DK, marginBottom: 6 }}>{t(`camino.ambitos.${ambito}`)}</div>
      <p style={{ fontFamily: FONT_SLAB, fontSize: 24, lineHeight: 1.4, fontWeight: 600, color: dark ? PAPER : NAVY, margin: 0, textWrap: 'pretty' }}>{actual.texto}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
        <button type="button" disabled={guardando} onClick={aceptar} style={{ ...boton, textAlign: 'center', borderRadius: 999, padding: '12px 24px', color: dark ? NAVY : PAPER, background: dark ? PAPER : NAVY, border: 'none' }}>
          {guardando ? t('camino.noche.guardando') : t('camino.manana.aceptar')}
        </button>
        {entornos.length > 1 && (
          <button type="button" disabled={guardando} onClick={() => setAmbito(null)} style={{ ...boton, textAlign: 'center', borderRadius: 999, padding: '12px 24px', fontWeight: 400, background: 'none' }}>
            {t('camino.manana.cambiar')}
          </button>
        )}
      </div>
      {estado === 'error' && <p role="alert" style={{ ...parrafo, fontSize: 16, color: dark ? '#fca5a5' : '#9b1c1c', marginTop: 14 }}>{t('camino.error_guardar')}</p>}
    </div>
  );
}

/**
 * `revision` (opcional) es lo que toca hacer con un reto ya aceptado, para que tenga una acción clara:
 * { estado: 'cerrado', hora } (aún no se puede revisar) · { estado: 'abierto', onRevisar } (botón «Marcar
 * cómo ha ido») · { estado: 'si' | 'a_medias' | 'no' } (ya revisado). Sin `revision`, solo se avisa de que
 * esta noche se preguntará.
 * Ya revisado, el reto queda cerrado: el resultado va arriba, bien visible, y no se ofrece cambiar nada.
 * `etiquetaCiclo` («Humildad · Día 8 de 30») sitúa el reto en el ciclo.
 */
export default function RetoDeHoy({ dia, entornos = [], sugerido = null, conQuien = null, cita, linea, onElegir, onGuardado, revision = null, etiquetaCiclo = null, dark = false }) {
  const { t } = useT();
  const nombres = useNombresTemp();
  const cerrado = ['si', 'a_medias', 'no'].includes(revision?.estado);
  // Un consejo para tratar con la persona elegida, según su temperamento (de su ficha de Tu entorno).
  const con = conQuien?.actual ?? null;
  const consejo = con && FICHA[con.primario] ? { temperamento: nombres[con.primario]?.toLowerCase(), texto: FICHA[con.primario].tratar[0] } : null;
  const [cambiando, setCambiando] = useState(false); // está eligiendo otra persona
  const elegido = Boolean(dia?.opcion);
  const suave = dark ? { color: 'rgba(255,255,255,0.65)' } : null;

  return (
    <section style={{ ...tarjeta, display: 'flex', flexDirection: 'column', ...(dark && { background: NAVY, border: 'none', boxShadow: 'none' }) }} aria-label={t('camino.manana.eyebrow')}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px 12px', flexWrap: 'wrap' }}>
        <div style={{ ...eyebrow, ...(dark && { color: 'rgba(255,255,255,0.6)' }) }}>{t('camino.manana.eyebrow')}{etiquetaCiclo ? ` · ${etiquetaCiclo}` : ''}</div>
        {cerrado && (
          <span style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 700, color: dark ? NAVY : PAPER, background: dark ? PAPER : NAVY, borderRadius: 999, padding: '4px 14px' }}>
            {t(`camino.noche.cumplidos.${revision.estado}`)}
          </span>
        )}
      </div>

      {elegido ? (
        <>
          {/* Lo primero y lo más grande, el reto. */}
          <div style={{ fontFamily: FONT_BODY, fontSize: 12, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', color: dark ? GOLD_REF : GOLD_REF_DK, margin: '16px 0 6px' }}>{etiquetaDeOpcion(t, dia)}</div>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 24, lineHeight: 1.4, fontWeight: 600, color: dark ? PAPER : NAVY, margin: 0, textWrap: 'pretty' }}>{dia.texto}</h2>
          {/* Con quién quiere vivirlo: opcional. Elegida, se ve su nombre; si no, se le ofrece elegir. */}
          {conQuien && (cerrado ? (
            conQuien.actual && <p style={{ ...parrafo, margin: '12px 0 0', color: dark ? PAPER : INK }}>{t('camino.con_quien.con', { nombre: conQuien.actual.nombre })}</p>
          ) : conQuien.actual && !cambiando ? (
            <p style={{ ...parrafo, margin: '12px 0 0', color: dark ? PAPER : INK }}>
              {t('camino.con_quien.con', { nombre: conQuien.actual.nombre })}{' '}
              <button type="button" onClick={() => setCambiando(true)} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, textDecoration: 'underline', color: dark ? 'rgba(255,255,255,0.7)' : MUTED }}>
                {t('camino.con_quien.cambiar')}
              </button>
            </p>
          ) : (
            <div style={{ marginTop: 16 }}>
              <p style={{ fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: dark ? PAPER : NAVY, margin: '0 0 10px' }}>{t('camino.con_quien.pregunta_manana')}</p>
              <ConQuien conQuien={conQuien} dark={dark} alElegir={() => setCambiando(false)} />
            </div>
          ))}
          {consejo && !cerrado && !cambiando && (
            <p style={{ ...parrafo, margin: '8px 0 0', ...suave }}>{t('camino.con_quien.consejo', { nombre: con.nombre.trim().split(/\s+/)[0], temperamento: consejo.temperamento, consejo: consejo.texto })}</p>
          )}
          {cerrado ? <div style={{ height: 20 }} /> : revision?.estado === 'abierto' ? (
            <div style={{ margin: '18px 0 20px' }}>
              <button type="button" onClick={revision.onRevisar} style={{ fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, minHeight: 52, padding: '12px 26px', borderRadius: 999, cursor: 'pointer', border: 'none', color: dark ? NAVY : PAPER, background: dark ? PAPER : NAVY, touchAction: 'manipulation' }}>
                {t('camino.manana.revisar')}
              </button>
            </div>
          ) : (
            <p style={{ ...parrafo, margin: '12px 0 20px', ...suave }}>
              {revision?.estado === 'cerrado' ? t('camino.manana.revisar_luego', { hora: revision.hora })
                : revision ? t(`camino.manana.revisado.${revision.estado}`) : t('camino.manana.noche')}
            </p>
          )}
        </>
      ) : (
        <>
          <ElegirReto entornos={entornos} sugerido={sugerido} linea={linea} onElegir={onElegir} onGuardado={onGuardado} dark={dark} />
        </>
      )}

      {/* La cita acompaña, no es el foco: después del reto, más pequeña y solo cuando ya está elegido. */}
      {elegido && cita && (
        <figure style={{ margin: 0, padding: '16px 0 0', borderTop: `1px solid ${dark ? 'rgba(255,255,255,0.16)' : LINE}` }}>
          <blockquote style={{ margin: 0, fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.55, fontStyle: 'italic', color: dark ? 'rgba(255,255,255,0.8)' : INK }}>«{cita.texto}»</blockquote>
          <figcaption style={{ fontFamily: FONT_BODY, fontSize: 16, color: dark ? 'rgba(255,255,255,0.55)' : MUTED, marginTop: 6 }}>
            {cita.origen === 'citado' ? t('camino.manana.cita_citado', { autor: cita.autor }) : cita.autor}
          </figcaption>
        </figure>
      )}
    </section>
  );
}
