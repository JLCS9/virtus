// Portal VL — fuente única de verdad del diseño.
// Colores: re-exportados de theme.js (compartidos con la web).
// Fuentes, radios, sombras, escalas: los valores del portal
// (Roboto Slab / Roboto, esquinas redondeadas, pill buttons).

// ─── Colores ────────────────────────────────────────────────────
// Los colores base del portal son VARIABLES con el valor de theme.js como reserva: `var(--vl-navy, #1B2A4A)`.
// En claro nadie define las variables y todo se ve como siempre; el modo oscuro (AppShell, «Modo oscuro»)
// las redefine y cambia el portal entero sin tocar cada pantalla. Por eso estas constantes NO son un color
// en hexadecimal: no se les puede pegar un sufijo de transparencia (`${LINE}55`) ni pasarlas a un <canvas>.
// Para eso, importar el valor fijo de '../theme'.
import * as T from '../theme';

const v = (nombre, claro) => `var(--vl-${nombre}, ${claro})`;
export const NAVY = v('navy', T.NAVY);
export const NAVY_SOFT = v('navy-soft', T.NAVY_SOFT);
export const NAVY_DEEP = v('navy-deep', T.NAVY_DEEP);
export const BEIGE = v('beige', T.BEIGE);
export const PAPER = v('papel', T.PAPER);
export const INK = v('tinta', T.INK);
export const MUTED = v('suave', T.MUTED);
export const LINE = v('linea', T.LINE);
export const SUCCESS_BG = v('exito-fondo', T.SUCCESS_BG);
export const ERROR_BG = v('error-fondo', T.ERROR_BG);
export const WARNING_BG = v('aviso-fondo', T.WARNING_BG);
export const SUCCESS_DK = v('exito-texto', T.SUCCESS_DK);
export const ERROR_DK = v('error-texto', T.ERROR_DK);
export const WARNING_DK = v('aviso-texto', T.WARNING_DK);
/** Blanco de tarjetas y campos, y el texto que va sobre un relleno azul marino. */
export const BLANCO = v('blanco', '#fff');
export const SOBRE_NAVY = v('sobre', '#fff');
export {
  GOLD, GOLD_SOFT, GOLD_DEEP,
  GOLD_REF, GOLD_REF_LT, GOLD_REF_DK,
  SUCCESS, ERROR, WARNING,
  TEMP_COLORS,
} from '../theme';
const { GOLD_REF, GOLD_REF_DK } = T;

// ─── Fuentes ────────────────────────────────────────────────────
export const FONT_SLAB = "'Roboto Slab', Georgia, serif";
export const FONT_BODY = "'Roboto', system-ui, sans-serif";

// ─── Radios ─────────────────────────────────────────────────────
export const RADIO_PILL    = 999;
export const RADIO_TARJETA = 20;
export const RADIO_BLOQUE  = 14;
export const RADIO_CAMPO   = 12;

// ─── Sombras ────────────────────────────────────────────────────
export const SOMBRA_SM   = '0 1px 2px rgba(20,32,60,0.03), 0 6px 24px rgba(20,32,60,0.05)';
export const SOMBRA_MD   = '0 2px 4px rgba(20,32,60,0.04), 0 10px 30px rgba(20,32,60,0.08)';
export const SOMBRA_LG   = '0 8px 24px rgba(15,29,56,0.22)';
export const SOMBRA_XL   = '0 18px 40px rgba(15,29,56,0.28)';
export const SOMBRA_GOLD = '0 4px 12px rgba(165,139,38,0.22)';
export const SOMBRA_NAVY = '0 4px 12px rgba(27,42,74,0.18)';

// ─── Escala de spacing ──────────────────────────────────────────
export const SP = { 2: 4, 4: 8, 6: 12, 8: 16, 12: 24, 18: 36 };

// ─── Escala de line-height ──────────────────────────────────────
export const LH_TIGHT   = 1;
export const LH_TITULO  = 1.18;
export const LH_COMPACT = 1.45;
export const LH_CUERPO  = 1.6;
export const LH_LECTURA = 1.75;

// ─── Escala de letter-spacing ───────────────────────────────────
export const LS_TITULO  = '-0.015em';
export const LS_NORMAL  = '0.01em';
export const LS_LABEL   = '0.06em';
export const LS_EYEBROW = '0.14em';

// ─── Estilos compuestos del portal ──────────────────────────────
// (los colores importados arriba via re-export; aquí se usan directamente)

export const sombra = SOMBRA_SM;

export const tarjeta = {
  background: BLANCO,
  border: `1px solid ${v('borde', 'rgba(27,42,74,0.05)')}`,
  borderRadius: RADIO_TARJETA,
  boxShadow: SOMBRA_SM,
  padding: '22px 22px',
};

export const tarjetaCentrada = {
  ...tarjeta,
  padding: '36px 24px',
  display: 'flex',
  flexDirection: 'column',
  justifyContent: 'center',
};

export const eyebrow = {
  fontFamily: FONT_BODY, fontSize: 12, fontWeight: 600, letterSpacing: LS_EYEBROW,
  textTransform: 'uppercase', color: v('dorado-texto', GOLD_REF_DK),
};

// Rótulo sobrio de un bloque: sin dorado (el dorado se reserva para «hoy / en curso») y con contraste de sobra
// sobre blanco y sobre beige. Nunca por debajo de 13 px.
export const rotulo = {
  fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, letterSpacing: '0.08em',
  textTransform: 'uppercase', color: v('rotulo', '#555B66'),
};

const ESCALA_TITULOS = 0.8;
export const titulo = (tam = 28) => ({
  fontFamily: FONT_SLAB, fontWeight: 700, color: NAVY, margin: 0,
  lineHeight: LH_TITULO, fontSize: Math.max(18, Math.round(tam * ESCALA_TITULOS)),
  letterSpacing: LS_TITULO,
});

export const parrafo = {
  fontFamily: FONT_BODY, fontSize: 16, lineHeight: LH_CUERPO, color: MUTED, margin: 0,
};

export const heroFondo = `linear-gradient(135deg, ${NAVY} 0%, ${NAVY_DEEP} 100%)`;

/**
 * Botones redondos de la cabecera del portal (carrito, ayuda «?»): misma medida y fondo que la píldora «Mi cuenta»
 * (38 px de alto: su círculo de 30 + 4 de margen), con un icono de 20 px. Al pasar el ratón o pulsar se invierten
 * (azul marino y blanco): clase vl-boton-cabecera (AppShell).
 */
export const botonCabecera = {
  position: 'relative', width: 38, height: 38, borderRadius: '50%', border: 'none', cursor: 'pointer', padding: 0,
  display: 'grid', placeItems: 'center', flexShrink: 0, background: v('velado', 'rgba(27,42,74,0.05)'), color: NAVY,
  transition: 'background 200ms ease, color 200ms ease',
};

export const botonPrimario = {
  fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, letterSpacing: LS_NORMAL, color: '#fff',
  background: GOLD_REF, border: 'none', borderRadius: RADIO_PILL, padding: '11px 22px',
  cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  gap: 9, textDecoration: 'none', boxShadow: SOMBRA_GOLD,
};

export const botonSobreClaro = {
  ...botonPrimario, color: SOBRE_NAVY, background: NAVY, boxShadow: SOMBRA_NAVY,
};

export const botonContorno = {
  ...botonPrimario, background: 'transparent', color: NAVY,
  border: `1px solid ${v('borde-fuerte', 'rgba(27,42,74,0.22)')}`, boxShadow: 'none',
};

export const barraFondo = {
  height: 6, borderRadius: RADIO_PILL, background: v('velado-fuerte', 'rgba(27,42,74,0.08)'), overflow: 'hidden',
};

// En el idioma del portal (lang: es, en, fr, ru); sin él, en español como siempre.
// Locale de Intl por idioma del portal (fechas, importes): una sola tabla para todo el portal.
export const LOCALES_FECHA = { es: 'es-ES', en: 'en-US', fr: 'fr-FR', ru: 'ru-RU' };
export function fechaLarga(d = new Date(), lang = 'es') {
  return d.toLocaleDateString(LOCALES_FECHA[lang] || 'es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
}
