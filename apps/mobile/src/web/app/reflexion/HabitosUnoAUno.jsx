// Después de la reflexión del día: los hábitos, de uno en uno, con una sola pregunta y dos respuestas
// (Sí / No). Va dentro del lienzo de la hoja, así que toma sus colores (variables --h-*).
import { useEffect, useState } from 'react';
import { useT } from '../../i18n';
import { FONT_BODY, FONT_SLAB, RADIO_PILL } from '../tokens';

const boton = (principal) => ({
  fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, minHeight: 52, minWidth: 120, padding: '0 28px', borderRadius: RADIO_PILL, cursor: 'pointer',
  background: principal ? 'var(--h-principal)' : 'var(--h-boton)', color: principal ? 'var(--h-sobrePrincipal)' : 'var(--h-titulo)',
  border: principal ? 'none' : '1px solid var(--h-borde)',
});

/** `habitos`: [{ id, texto }]. `onResponder(id, si)` puede ser asíncrono. `onFin()` al acabar la lista. */
export default function HabitosUnoAUno({ habitos: recibidos, onResponder, onFin }) {
  const { t } = useT();
  // La lista es la que había al empezar: no cambia aunque los datos se recarguen al marcar.
  const [habitos] = useState(recibidos);
  const [i, setI] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const habito = habitos[i];
  // Sin nada que preguntar, se sigue: nunca una pantalla en blanco.
  useEffect(() => { if (!habito) onFin(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [habito]);
  if (!habito) return null;

  async function responder(si) {
    if (ocupado) return;
    setOcupado(true);
    // Marcar no debe retener a la persona: si la red tarda, se sigue a los pocos segundos (se guarda igualmente).
    try { await Promise.race([onResponder?.(habito.id, si), new Promise((ok) => setTimeout(ok, 4000))]); } catch { /* si no se pudo marcar, se sigue: se puede marcar luego en Hoy */ }
    setOcupado(false);
    if (i + 1 >= habitos.length) onFin(); else setI(i + 1);
  }

  return (
    <div key={habito.id} className="vl-entra" style={{ textAlign: 'center', display: 'grid', gap: 18, justifyItems: 'center' }}>
      <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: 'var(--h-suave)', margin: 0 }}>{t('portal.reflexion.habitos.paso', { n: i + 1, m: habitos.length })}</p>
      <h1 style={{ fontFamily: FONT_SLAB, fontSize: 28, lineHeight: 1.3, fontWeight: 600, color: 'var(--h-titulo)', margin: 0 }}>{habito.texto}</h1>
      <p style={{ fontFamily: FONT_BODY, fontSize: 20, color: 'var(--h-tinta)', margin: 0 }}>{t('portal.reflexion.habitos.pregunta')}</p>
      <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
        <button type="button" disabled={ocupado} onClick={() => responder(false)} style={boton(false)}>{t('portal.reflexion.habitos.no')}</button>
        <button type="button" disabled={ocupado} onClick={() => responder(true)} style={boton(true)}>{t('portal.reflexion.habitos.si')}</button>
      </div>
    </div>
  );
}
