import { __tx, __txp } from '../app-i18n/frases.js';
// Pestañas en píldora de Formación («Tus cuadernos», «Plan de crecimiento personal», y Ejercicios / Bloc de notas).
// Mismo aspecto que las pestañas de los paneles del portal (Colaborador, Organización): píldoras sueltas y la activa
// con el velo dorado. Sustituyen a las de subrayado, que con el redondeo del portal quedaban mal.
import { FONT_BODY, MUTED, NAVY } from '../app/tokens';

const VELO = 'rgba(165,139,38,0.12)';
const BORDE_VELO = 'rgba(165,139,38,0.35)';

export default function Pildoras({ opciones, activa, onCambiar, etiqueta = __tx("Apartados") }) {
  return (
    <nav role="tablist" aria-label={etiqueta} style={{ display: 'flex', gap: 8, overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: 2 }}>
      {opciones.map((o) => {
        const sel = o.id === activa;
        return (
          <button key={o.id} type="button" role="tab" aria-selected={sel} onClick={() => onCambiar(o.id)}
          style={{
            fontFamily: FONT_BODY, fontSize: 16, fontWeight: sel ? 700 : 500, whiteSpace: 'nowrap', cursor: 'pointer',
            padding: '9px 18px', borderRadius: 999, border: `1px solid ${sel ? BORDE_VELO : 'rgba(27,42,74,0.08)'}`,
            background: sel ? VELO : '#fff', color: sel ? NAVY : MUTED,
            transition: 'background-color 200ms ease, color 200ms ease, border-color 200ms ease'
          }}>
            {o.titulo}
          </button>);

      })}
    </nav>);

}
