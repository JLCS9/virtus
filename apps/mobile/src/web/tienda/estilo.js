import { NAVY, NAVY_SOFT, NAVY_DEEP, GOLD, GOLD_SOFT, GOLD_DEEP, PAPER, INK, MUTED, LINE, FONT_SLAB, FONT_BODY, ANCHO_CAJA } from '../theme';

// Estilo compartido por las secciones de la página de Formación.
export const SLAB = FONT_SLAB;
export const SANS = FONT_BODY;

export const C = {
  blueDeep: NAVY,
  blueSoft: NAVY_SOFT,
  blueNight: NAVY_DEEP,
  gold: GOLD,
  goldLight: GOLD_SOFT,
  goldDark: GOLD_DEEP,
  cream: PAPER,
  pizarra: INK,
  plomo: MUTED,
  line: LINE,
  page: '#f5f6f9',
};

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

export const PAD_Y = 'clamp(72px,9vw,128px)';

// EL redondeo de la web pública (home, Formación, Personas, Tests…). Uno solo, siempre el mismo:
//   · cajas, tarjetas, fotos y paneles: RADIO, sin cambiarlo por tamaño ni por móvil/escritorio;
//   · piezas pequeñas (etiquetas de texto, pastillas, botones redondos): también RADIO, que en
//     algo tan bajo se ve como una pastilla.
// No escribir números sueltos de borderRadius en estas páginas (home incluida). Quedan fuera, a
// propósito, los círculos (50%), el móvil dibujado de la sección de la app, las tarjetas del
// anillo de cursos (se escalan con su tamaño) y los campos de formulario.
export const RADIO = 28;

export const contenedor = {
  boxSizing: 'border-box', maxWidth: ANCHO_CAJA, margin: '0 auto',
  padding: '0 clamp(20px,4vw,48px)',
};

// Mismo margen lateral que `contenedor`, en píxeles, para lo que va a sangre.
export const ladoContenedor = (w) => Math.max(0, (w - ANCHO_CAJA) / 2) + clamp(w * 0.04, 20, 48);

export const eyebrow = (color) => ({
  display: 'block', fontFamily: SANS, fontWeight: 600, fontSize: 14,
  letterSpacing: '0.16em', textTransform: 'uppercase', color,
});

export const titulo = (color) => ({
  margin: 0, fontFamily: SLAB, fontWeight: 700,
  fontSize: 'clamp(28px,3.2vw,42px)', lineHeight: 1.12, letterSpacing: '-0.01em',
  color, textWrap: 'balance',
});

// El H1 de página (el de Formación). Todas las páginas menos la home usan este, para que midan lo mismo.
export const tituloPagina = (color, movil = false) => ({
  margin: 0, fontFamily: SLAB, fontWeight: 700,
  fontSize: movil ? 'clamp(28px,8vw,38px)' : 'clamp(38px,4.7vw,62px)',
  lineHeight: 1.08, letterSpacing: '-0.01em', color, textWrap: 'balance',
});

export const tarjetaAzul = `linear-gradient(160deg, ${NAVY_SOFT}, ${NAVY})`;

/* ═══ Sistema tipográfico de la web nueva (home, Formación, Personas, Tests, tienda y las páginas
   para empresas y para centros). Una sola escala; no escribir tamaños sueltos:
     H1 de página ........ tituloPagina()            Slab 700 · 62 (home: su hero, 58)
     H2 de sección ....... titulo()                  Slab 700 · 42
     H3 de tarjeta ....... subtitulo()               Slab 700 · 22
     H3 destacado ........ subtitulo(color, true)    Slab 700 · 28 (tarjeta ancha o azul principal)
     Etiqueta (H4) ....... eyebrow()                 Sans 600 · 14 · mayúsculas, 0.16em
     Entradilla .......... TEXTO.entradilla          Sans 400 · 18 · 1.6 (debajo de un H2)
     Texto ............... TEXTO.cuerpo              Sans 400 · 17 · 1.6 (tarjetas y bloques)
     Texto secundario .... TEXTO.secundario          Sans 400 · 16 · 1.6 (testimonios, notas)
     Botón ............... BOTON                     Sans 600 · 16 · 16×32 · RADIO
   Espacio vertical entre secciones: PAD_Y. Redondeo: RADIO. Contenedor: contenedor. */
export const subtitulo = (color, destacado = false) => ({
  margin: 0, fontFamily: SLAB, fontWeight: 700,
  fontSize: destacado ? 'clamp(24px,2.2vw,28px)' : 22, lineHeight: destacado ? 1.2 : 1.25,
  color, textWrap: 'balance',
});

export const TEXTO = {
  entradilla: { fontFamily: SANS, fontSize: 18, lineHeight: 1.6 },
  cuerpo: { fontFamily: SANS, fontSize: 17, lineHeight: 1.6 },
  secundario: { fontFamily: SANS, fontSize: 16, lineHeight: 1.6 },
};

export const BOTON = {
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 10,
  fontFamily: SANS, fontWeight: 600, fontSize: 16, padding: '16px 32px', borderRadius: RADIO,
  textDecoration: 'none', cursor: 'pointer',
};
