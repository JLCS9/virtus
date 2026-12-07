// Onboarding de Magna (dic-2026): cinco pantallas, una idea y un botón en cada una, hasta el primer reto.
//   temperamento (¿te reconoces?) → [elegir, solo si no se reconoce] → virtud → cómo acompaña Magna →
//   espacio privado → tu momento del día. Sin test de temperamento, una sola pantalla que lleva a hacerlo.
// Solo pinta: los datos, guardar el temperamento elegido y terminar llegan por props (Bienvenida.jsx los da
// con la sesión; BienvenidaPrueba.jsx, con datos de ejemplo). El orden de pantallas está en lib/bienvenida.js.
// Todos los textos en i18n (`portal.bienvenida.*` y, lo oficial de cada perfil, `result.*`), en los 4 idiomas.
// Colores solo de tokens.js, para que el modo oscuro funcione sin casos aparte.
import { useEffect, useState } from 'react';
import { LocalLink, useT } from '../../i18n';
import { pasosDe, pasoVecino, SECUNDARIOS, TEMPERAMENTOS } from '../../lib/bienvenida.js';
import { HORAS_SUGERIDAS, MOMENTOS, horaValida, textoZona } from '../../lib/preferencias.js';
import { registrar } from '../../account/eventos.js';
import { IconoCamino, IconoCandado, IconoCitas, IconoHoy } from '../Iconos';
import { BEIGE, ERROR_DK, FONT_BODY, FONT_SLAB, GOLD_REF, INK, LH_COMPACT, LH_CUERPO, LH_TITULO, LINE, LS_TITULO, MUTED, NAVY, PAPER, RADIO_CAMPO, RADIO_PILL, SOMBRA_SM, TEMP_COLORS, barraFondo, botonContorno, botonSobreClaro, eyebrow, rotulo, tarjeta } from '../tokens';

// Diseño según docs/portal/GUIA-PORTAL.md (§4) y tokens.js: los bloques del portal (`tarjeta`, `rotulo`,
// `botonSobreClaro` para la acción principal, `botonContorno` para la secundaria, `barraFondo`) y sus escalas
// de interlineado; los tamaños y los huecos verticales también miran el alto de la pantalla (vh), para que en un
// ordenador cada paso quepa sin desplazarse; el dorado queda para lo elegido y lo que está en curso. Lo único propio del onboarding es el
// tamaño: un «héroe» por pantalla (el temperamento, la virtud), títulos grandes y lectura a 19 px o más (público
// mayor), adaptado al ancho con clamp().
const GOLD_TEXTO = eyebrow.color; // el dorado para texto, que el modo oscuro aclara
const titulo = { fontFamily: FONT_SLAB, fontSize: 'clamp(28px, min(5.6vw, 4.6vh), 44px)', fontWeight: 700, color: NAVY, lineHeight: LH_TITULO, letterSpacing: LS_TITULO, margin: '14px 0 16px', textWrap: 'balance' };
const heroe = { ...titulo, fontSize: 'clamp(40px, min(10.5vw, 7vh), 72px)', lineHeight: 1.04, margin: 'clamp(6px, calc((var(--vl-alto, 100dvh) - 560px) * 0.053), 18px) 0 8px' };
const texto = { fontFamily: FONT_BODY, fontSize: 'clamp(18px, min(2.3vw, 2.5vh), 22px)', lineHeight: LH_CUERPO, color: INK, margin: '0 auto', maxWidth: 600, textWrap: 'pretty' };
const suave = { ...texto, color: MUTED };
const nota = { fontFamily: FONT_BODY, fontSize: 16, lineHeight: LH_COMPACT, color: MUTED, margin: 0 };
const subtitulo = { fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, lineHeight: 1.25, letterSpacing: LS_TITULO, margin: 0 };
const caja = { ...tarjeta, textAlign: 'left', minWidth: 0 };
const botonGrande = { ...botonSobreClaro, fontSize: 20, padding: '18px 44px' };
const botonSegundo = { ...botonContorno, fontSize: 19, fontWeight: 500, padding: '17px 32px' };
const enlace = { fontFamily: FONT_BODY, fontSize: 16, color: MUTED, background: 'none', border: 'none', padding: '8px 10px', cursor: 'pointer', textDecoration: 'underline' };
const tinte = (color, pct = 14) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;
// Blanco que el modo oscuro no invierte (su hoja de estilos cambia el `#fff` escrito a mano): va sobre un color.
const SOBRE_COLOR = 'rgba(255, 255, 255, 0.98)';

const trazo = { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const IconoLuna = (p) => <svg {...trazo} {...p}><path d="M20 14.2A8 8 0 0 1 9.8 4 7.2 7.2 0 1 0 20 14.2z" /></svg>;

// Círculo con un icono: el elemento visual de cada pantalla.
function Sello({ lado = 64, children }) {
  return (
    <span aria-hidden style={{ width: lado, height: lado, borderRadius: '50%', flex: 'none', display: 'inline-grid', placeItems: 'center', background: tinte(NAVY, 8), color: NAVY }}>
      {children}
    </span>
  );
}

// Disco de un temperamento: su color y su inicial (en el idioma de la cuenta).
function Disco({ temp, lado = 44, borde = false }) {
  const { t } = useT();
  return (
    <span aria-hidden style={{ width: lado, height: lado, borderRadius: '50%', flex: 'none', display: 'inline-grid', placeItems: 'center', boxSizing: 'border-box',
      background: TEMP_COLORS[temp], color: SOBRE_COLOR, fontFamily: FONT_SLAB, fontWeight: 700, fontSize: lado * 0.44, lineHeight: 1, border: borde ? `4px solid ${BEIGE}` : 'none' }}>
      {String(t(`portal.bienvenida.temp.nombre.${temp}`)).charAt(0)}
    </span>
  );
}

function Opcion({ activa, onClick, children, ancho = 92 }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activa} className="vl-onb-opcion" style={{
      fontFamily: FONT_BODY, fontSize: 19, minWidth: ancho, padding: '12px 18px', cursor: 'pointer', borderRadius: RADIO_PILL,
      color: activa ? SOBRE_COLOR : NAVY, background: activa ? GOLD_REF : 'none', border: `1px solid ${activa ? GOLD_REF : LINE}`,
    }}>{children}</button>
  );
}

/* ─── 1. Tu temperamento ─── */

function ListaRasgos({ rotulo: nombre, fuerte = false, items }) {
  // Las dos columnas se distinguen de un vistazo: lo fuerte, en dorado y con ✓; lo que cuesta, en gris y con raya.
  const color = fuerte ? GOLD_TEXTO : MUTED;
  return (
    <div style={caja}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <span aria-hidden style={{ width: 30, height: 30, borderRadius: '50%', display: 'grid', placeItems: 'center', background: fuerte ? tinte(GOLD_REF, 18) : tinte(MUTED, 14), color, fontFamily: FONT_BODY, fontWeight: 700, fontSize: 17 }}>{fuerte ? '✓' : '–'}</span>
        <span style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 700, letterSpacing: '0.03em', color }}>{nombre}</span>
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
        {items.map((x) => <li key={x} style={{ fontFamily: FONT_BODY, fontSize: 19, lineHeight: 1.4, color: INK }}>{x}</li>)}
      </ul>
    </div>
  );
}

function Temperamento({ d, onSi, onNo }) {
  const { t } = useT();
  const rasgos = t(`portal.bienvenida.rasgos.${d.clave}`);
  return (
    <>
      {/* El principal manda (disco grande y nombre de héroe); el secundario es un matiz: disco pequeño y una línea. */}
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <span style={{ position: 'relative', display: 'inline-block', filter: `drop-shadow(0 10px 24px ${tinte(TEMP_COLORS[d.primario], 35)})` }}>
          <Disco temp={d.primario} lado={108} />
          {d.secundario && <span style={{ position: 'absolute', right: -14, bottom: -6, display: 'inline-flex' }}><Disco temp={d.secundario} lado={48} borde /></span>}
        </span>
      </div>
      <div style={{ ...rotulo, marginTop: 'clamp(9px, calc((var(--vl-alto, 100dvh) - 560px) * 0.076), 26px)' }}>{t('portal.bienvenida.temp.rotulo')}</div>
      <h2 style={{ ...heroe, margin: '8px 0 6px' }}>{t(`portal.bienvenida.temp.nombre.${d.primario}`)}</h2>
      {d.secundario && <p style={{ ...suave, fontSize: 20 }}>{t(`portal.bienvenida.temp.secundario.${d.secundario}`)}</p>}
      <p style={{ ...texto, marginTop: 18 }}>{t(`portal.bienvenida.temp.foco.${d.primario}`)}</p>
      {rasgos?.fuertes && (
        <div className="vl-onb-rejilla" style={{ display: 'grid', gap: 16, maxWidth: 680, width: '100%', margin: 'clamp(10px, calc((var(--vl-alto, 100dvh) - 560px) * 0.088), 30px) auto 0' }}>
          <ListaRasgos rotulo={t('portal.bienvenida.temp.fuertes')} fuerte items={rasgos.fuertes} />
          <ListaRasgos rotulo={t('portal.bienvenida.temp.cuesta')} items={rasgos.cuesta} />
        </div>
      )}
      <p style={{ ...suave, fontSize: 18, marginTop: 'clamp(7px, calc((var(--vl-alto, 100dvh) - 560px) * 0.059), 20px)' }}>{t('portal.bienvenida.temp.puente')}</p>
      <p style={{ ...subtitulo, fontSize: 'clamp(24px, 4vw, 30px)', margin: 'clamp(13px, calc((var(--vl-alto, 100dvh) - 560px) * 0.106), 36px) 0 18px' }}>{t('portal.bienvenida.temp.pregunta')}</p>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
        <button type="button" className="vl-onb-cta" onClick={onSi} style={botonGrande}>{t('portal.bienvenida.temp.si')}</button>
        <button type="button" className="vl-onb-opcion" onClick={onNo} style={botonSegundo}>{t('portal.bienvenida.temp.no')}</button>
      </div>
      {d.manual && <p style={{ ...nota, marginTop: 16 }}>{t('portal.bienvenida.temp.elegido')}</p>}
    </>
  );
}

/* ─── 1b. Elegir el temperamento a mano ─── */

// Dos pasos, una decisión en cada uno y sin botón de confirmar: se elige tocando la tarjeta. Primero el
// principal (2 × 2); después el secundario (sus dos posibles o ninguno), que guarda y vuelve al resultado.
function Tarjeta({ temp = null, titulo: nombre, texto: detalle, activa, onClick, disabled }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={activa} className="vl-onb-opcion vl-onb-tarjeta"
            style={{ ...caja, padding: '22px clamp(12px, 3.4vw, 22px)', width: '100%', height: '100%', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-start', cursor: disabled ? 'default' : 'pointer',
              borderColor: activa ? GOLD_REF : LINE, boxShadow: activa ? `0 0 0 2px ${GOLD_REF}, ${SOMBRA_SM}` : SOMBRA_SM }}>
      {temp ? <Disco temp={temp} lado={52} />
        : <span aria-hidden style={{ width: 52, height: 52, borderRadius: '50%', display: 'inline-block', boxSizing: 'border-box', border: `2px dashed ${LINE}` }} />}
      <span style={{ ...subtitulo, fontSize: 'clamp(18px, 4.8vw, 24px)', display: 'block', marginTop: 12 }}>{nombre}</span>
      <span style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 17, lineHeight: 1.45, color: MUTED, marginTop: 6 }}>{detalle}</span>
    </button>
  );
}

function Elegir({ d, rutaTest, guardando, error, onConfirmar, onVolver }) {
  const { t } = useT();
  const [primario, setPrimario] = useState(null); // null = aún en el primer paso
  const rejilla = { display: 'grid', gap: 14, width: '100%', margin: 'clamp(10px, calc((var(--vl-alto, 100dvh) - 560px) * 0.082), 28px) auto 0' };
  if (!primario) {
    return (
      <>
        <div style={rotulo}>{t('portal.bienvenida.elegir.rotulo')}</div>
        <h2 style={titulo}>{t('portal.bienvenida.elegir.principal')}</h2>
        <p style={suave}>{t('portal.bienvenida.elegir.texto')}</p>
        {/* Los cuatro en 2 × 2, también en el móvil. */}
        <div className="vl-onb-serie" style={{ ...rejilla, gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', maxWidth: 640 }}>
          {TEMPERAMENTOS.map((x) => (
            <Tarjeta key={x} temp={x} activa={x === d.primario} onClick={() => setPrimario(x)}
                     titulo={t(`portal.bienvenida.temp.nombre.${x}`)} texto={t(`portal.bienvenida.elegir.def.${x}`)} />
          ))}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 6, marginTop: 'clamp(8px, calc((var(--vl-alto, 100dvh) - 560px) * 0.071), 24px)' }}>
          <LocalLink to={rutaTest} style={enlace}>{t('portal.bienvenida.elegir.repetir')}</LocalLink>
          <button type="button" onClick={onVolver} style={enlace}>{t('portal.bienvenida.elegir.volver')}</button>
        </div>
      </>
    );
  }
  const actual = primario === d.primario ? d.secundario ?? null : undefined;
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'center' }}><Disco temp={primario} lado={64} /></div>
      <div style={{ ...rotulo, marginTop: 16 }}>{t(`portal.bienvenida.temp.nombre.${primario}`)}</div>
      <h2 style={titulo}>{t('portal.bienvenida.elegir.secundario')}</h2>
      <p style={suave}>{t('portal.bienvenida.elegir.sec_texto')}</p>
      <div className="vl-onb-serie vl-onb-tres" style={{ ...rejilla, maxWidth: 760 }}>
        {SECUNDARIOS[primario].map((x) => (
          <Tarjeta key={x} temp={x} activa={actual === x} disabled={guardando} onClick={() => onConfirmar(primario, x)}
                   titulo={t(`portal.bienvenida.temp.nombre.${x}`)} texto={t(`portal.bienvenida.elegir.def.${x}`)} />
        ))}
        <Tarjeta activa={actual === null} disabled={guardando} onClick={() => onConfirmar(primario, null)}
                 titulo={t('portal.bienvenida.elegir.ninguno')} texto={t('portal.bienvenida.elegir.ninguno_texto')} />
      </div>
      {guardando && <p style={{ ...nota, marginTop: 16 }}>{t('portal.bienvenida.comun.guardando')}</p>}
      {error && <p role="alert" style={{ ...nota, color: ERROR_DK, marginTop: 16 }}>{t('portal.bienvenida.comun.error')}</p>}
      <div style={{ marginTop: 'clamp(8px, calc((var(--vl-alto, 100dvh) - 560px) * 0.071), 24px)' }}>
        <button type="button" onClick={() => setPrimario(null)} className="vl-onb-anterior" style={{ ...enlace, textDecoration: 'none' }}>← {t('portal.bienvenida.elegir.cambiar')}</button>
      </div>
    </>
  );
}

/* ─── 2. Tu virtud ─── */

function Virtud({ d }) {
  const { t } = useT();
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'center' }}><Sello lado={84}><IconoCamino width={38} height={38} /></Sello></div>
      <div style={{ ...rotulo, marginTop: 'clamp(8px, calc((var(--vl-alto, 100dvh) - 560px) * 0.065), 22px)' }}>{t('portal.bienvenida.virtud.rotulo')}</div>
      <p style={{ ...suave, margin: '14px auto 0' }}>{t('portal.bienvenida.virtud.entrada')}</p>
      <h2 style={{ ...heroe, fontSize: 'clamp(40px, 8.6vw, 64px)', margin: '8px 0 24px' }}>{d.virtud.nombre}</h2>
      <p style={texto}>{d.virtud.porCaracter ? t('portal.bienvenida.virtud.por_caracter') : d.virtud.texto}</p>
      <p style={{ ...subtitulo, fontSize: 'clamp(22px, 3.6vw, 26px)', marginTop: 'clamp(10px, calc((var(--vl-alto, 100dvh) - 560px) * 0.082), 28px)' }}>{t('portal.bienvenida.virtud.cierre')}</p>
    </>
  );
}

/* ─── 3. Cómo te acompaña Magna ─── */

const ICONOS_MAGNA = [IconoHoy, IconoCitas, IconoLuna];

function Magna() {
  const { t } = useT();
  const pasos = t('portal.bienvenida.magna.pasos');
  return (
    <>
      <div style={rotulo}>{t('portal.bienvenida.magna.rotulo')}</div>
      <h2 style={titulo}>{t('portal.bienvenida.magna.titulo')}</h2>
      {/* Tres momentos del día, unidos por una línea: cada uno, su icono, un verbo y una frase. */}
      <ol className="vl-onb-serie" style={{ ...caja, listStyle: 'none', margin: 'clamp(8px, calc((var(--vl-alto, 100dvh) - 560px) * 0.065), 22px) auto 0', padding: '8px 26px', maxWidth: 600, width: '100%' }}>
        {(Array.isArray(pasos) ? pasos : []).map((p, i) => {
          const Icono = ICONOS_MAGNA[i] ?? IconoHoy;
          return (
            <li key={p.titulo} style={{ display: 'flex', alignItems: 'center', gap: 20, padding: '20px 0', borderTop: i ? `1px solid ${LINE}` : 'none' }}>
              <Sello lado={62}><Icono width={30} height={30} /></Sello>
              <div style={{ minWidth: 0 }}>
                <div style={{ ...subtitulo, fontSize: 'clamp(24px, 4.4vw, 30px)' }}>{p.titulo}</div>
                <div style={{ fontFamily: FONT_BODY, fontSize: 19, lineHeight: 1.45, color: INK, marginTop: 4 }}>{p.texto}</div>
              </div>
            </li>
          );
        })}
      </ol>
      <p style={{ ...suave, fontSize: 19, marginTop: 'clamp(8px, calc((var(--vl-alto, 100dvh) - 560px) * 0.071), 24px)' }}>{t('portal.bienvenida.magna.cierre')}</p>
    </>
  );
}

/* ─── 4. Un espacio privado ─── */

function Privado({ rutaPrivacidad }) {
  const { t } = useT();
  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'center' }}><Sello lado={104}><IconoCandado width={46} height={46} /></Sello></div>
      <div style={{ ...rotulo, marginTop: 'clamp(9px, calc((var(--vl-alto, 100dvh) - 560px) * 0.076), 26px)' }}>{t('portal.bienvenida.privado.rotulo')}</div>
      {/* La frase va en peso normal para que «privado y seguro» destaque en negrita. */}
      <h2 style={{ ...titulo, fontSize: 'clamp(30px, 6vw, 46px)', fontWeight: 400, lineHeight: 1.22, maxWidth: 680, margin: '14px auto 0' }}>
        {t('portal.bienvenida.privado.antes')}<strong style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{t('portal.bienvenida.privado.fuerte')}</strong>{t('portal.bienvenida.privado.despues')}
      </h2>
      <p style={{ ...nota, marginTop: 'clamp(9px, calc((var(--vl-alto, 100dvh) - 560px) * 0.076), 26px)' }}>
        <LocalLink to={rutaPrivacidad} target="_blank" rel="noopener noreferrer" style={{ color: MUTED, textDecoration: 'underline' }}>{t('portal.bienvenida.privado.politica')}</LocalLink>
      </p>
    </>
  );
}

/* ─── 5. Tu momento del día ─── */

// Interruptor del aviso de un momento. El dorado marca lo activado.
function Interruptor({ activo, onCambiar, etiqueta }) {
  return (
    <button type="button" role="switch" aria-checked={activo} aria-label={etiqueta} onClick={onCambiar} className="vl-onb-interruptor"
            style={{ flex: 'none', width: 58, height: 34, padding: 3, borderRadius: RADIO_PILL, border: 'none', cursor: 'pointer', boxSizing: 'border-box',
              background: activo ? GOLD_REF : tinte(MUTED, 38), transition: 'background 200ms ease' }}>
      <span aria-hidden style={{ display: 'block', width: 28, height: 28, borderRadius: '50%', background: SOBRE_COLOR, boxShadow: '0 1px 3px rgba(0,0,0,0.25)',
        transform: activo ? 'translateX(24px)' : 'none', transition: 'transform 200ms ease' }} />
    </button>
  );
}

// Una fila por momento, como un ajuste del teléfono: el nombre, la hora en grande con su flecha y, a la
// derecha, el interruptor del aviso. Al tocar la hora se abre debajo para elegir (tres sugeridas u otra); solo
// hay una abierta a la vez. Apagar el aviso atenúa la fila pero no quita la hora.
function Hora({ momento, rotulo: nombre, abierta, onAbrir, prefs, setPrefs }) {
  const { t } = useT();
  const campo = momento.hora;
  const activo = prefs[momento.aviso] !== false;
  const cambiar = (v) => setPrefs((x) => ({ ...x, [campo]: v }));
  const id = `onb-${campo}`;
  return (
    <div style={{ ...caja, padding: 0, overflow: 'hidden' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, paddingRight: 22 }}>
        <button type="button" onClick={onAbrir} aria-expanded={abierta} aria-controls={`${id}-panel`} className="vl-onb-fila"
                style={{ flex: 1, minWidth: 0, padding: '18px 12px 18px 24px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left', opacity: activo ? 1 : 0.5, transition: 'opacity 200ms ease' }}>
          <span style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600, color: MUTED }}>{nombre}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 2 }}>
            <span style={{ fontFamily: FONT_SLAB, fontSize: 'clamp(34px, 8vw, 42px)', fontWeight: 700, color: NAVY, lineHeight: 1.15, letterSpacing: LS_TITULO, fontVariantNumeric: 'tabular-nums' }}>{prefs[campo]}</span>
            <svg {...trazo} width={24} height={24} style={{ flex: 'none', color: MUTED, transform: abierta ? 'rotate(90deg)' : 'none', transition: 'transform 200ms ease' }}><path d="M9 5l7 7-7 7" /></svg>
          </span>
        </button>
        <Interruptor activo={activo} etiqueta={t('portal.bienvenida.momento.aviso', { momento: nombre })}
                     onCambiar={() => setPrefs((x) => ({ ...x, [momento.aviso]: !activo }))} />
      </div>
      {abierta && (
        <div id={`${id}-panel`} className="vl-onb-panel" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: '16px 24px 20px', borderTop: `1px solid ${LINE}` }}>
          {HORAS_SUGERIDAS[campo].map((h) => <Opcion key={h} ancho={80} activa={prefs[campo] === h} onClick={() => cambiar(h)}>{h}</Opcion>)}
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10, marginLeft: 'auto' }}>
            <label htmlFor={id} style={nota}>{t('portal.bienvenida.momento.otra')}</label>
            <input id={id} type="time" step={300} value={prefs[campo]} onChange={(e) => { if (horaValida(e.target.value)) cambiar(e.target.value); }}
                   style={{ fontFamily: FONT_BODY, fontSize: 18, padding: '9px 12px', borderRadius: RADIO_CAMPO, border: `1px solid ${LINE}`, color: INK, background: PAPER }} />
          </span>
        </div>
      )}
    </div>
  );
}

function Momento({ prefs, setPrefs }) {
  const { t } = useT();
  const [abierta, setAbierta] = useState(null);
  return (
    <>
      <div style={rotulo}>{t('portal.bienvenida.momento.rotulo')}</div>
      <h2 style={titulo}>{t('portal.bienvenida.momento.titulo')}</h2>
      <p style={suave}>{t('portal.bienvenida.momento.texto')}</p>
      {prefs && (
        <div style={{ display: 'grid', gap: 12, maxWidth: 520, width: '100%', margin: 'clamp(10px, calc((var(--vl-alto, 100dvh) - 560px) * 0.082), 28px) auto 0' }}>
          {MOMENTOS.map((m) => (
            <Hora key={m.id} momento={m} rotulo={t(`portal.bienvenida.momento.${m.id}`)} abierta={abierta === m.id}
                  onAbrir={() => setAbierta((x) => (x === m.id ? null : m.id))} prefs={prefs} setPrefs={setPrefs} />
          ))}
        </div>
      )}
      <p style={{ ...nota, marginTop: 'clamp(7px, calc((var(--vl-alto, 100dvh) - 560px) * 0.059), 20px)' }}>{prefs?.zona_horaria ? `${textoZona(prefs.zona_horaria)} · ` : ''}{t('portal.bienvenida.momento.nota')}</p>
    </>
  );
}

/* ─── Marco ─── */

/**
 * d: { clave, primario, secundario, manual, virtud: { nombre, texto, porCaracter } } (clave null = sin test)
 * prefs / setPrefs: los horarios (lib/preferencias.js) · onElegir(primario, secundario) → Promise (guarda el
 * temperamento elegido) · onTerminar() · guardado: null | 'guardando' | 'error' · pasoInicial: para pruebas.
 */
export default function OnboardingMagna({ d, prefs, setPrefs, onElegir, onTerminar, guardado = null, rutaTest = '/tests/temperamento', rutaPrivacidad = '/politica-de-privacidad', pasoInicial = null }) {
  const { t } = useT();
  const [eligiendo, setEligiendo] = useState(pasoInicial === 'elegir');
  const pasos = pasosDe({ tieneTest: Boolean(d.clave), eligiendo });
  const [paso, setPaso] = useState(pasoInicial && pasos.includes(pasoInicial) ? pasoInicial : pasos[0]);
  const [dir, setDir] = useState('der');
  const [eleccion, setEleccion] = useState(null); // null · 'guardando' · 'error'
  const actual = pasos.includes(paso) ? paso : pasos[0];

  useEffect(() => { window.scrollTo(0, 0); registrar('onboarding_paso', { paso: actual }); }, [actual]);

  const ir = (destino, sentido) => { if (destino) { setDir(sentido > 0 ? 'der' : 'izq'); setPaso(destino); } };
  const avanzar = () => ir(pasoVecino(pasos, actual, 1), 1);
  const volver = () => {
    if (actual === 'elegir') { setEligiendo(false); ir('temperamento', -1); return; }
    ir(pasoVecino(pasos.filter((p) => p !== 'elegir'), actual, -1), -1);
  };
  const reconocido = () => { registrar('onboarding_temperamento', { respuesta: 'reconocido' }); setEligiendo(false); ir('virtud', 1); };
  const noReconocido = () => { registrar('onboarding_temperamento', { respuesta: 'no_reconocido' }); setEligiendo(true); ir('elegir', 1); };
  async function confirmar(primario, secundario) {
    // Si elige lo mismo que ya tenía no hay nada que guardar.
    if (primario === d.primario && (secundario ?? null) === (d.secundario ?? null)) { setEligiendo(false); ir('virtud', 1); return; }
    setEleccion('guardando');
    try {
      await onElegir(primario, secundario);
      registrar('onboarding_temperamento', { respuesta: 'cambiado' });
      setEleccion(null); setEligiendo(false); ir('temperamento', -1);
    } catch { setEleccion('error'); }
  }

  const ultimo = actual === pasos[pasos.length - 1];
  const propioBoton = actual === 'temperamento' || actual === 'elegir' || actual === 'conocerte';
  const visibles = pasos.filter((p) => p !== 'elegir');
  const avance = actual === 'elegir' ? 1 : visibles.indexOf(actual) + 1;

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: 'clamp(8px, calc((var(--vl-alto, 100dvh) - 560px) * 0.071), 24px) 0 clamp(14px, calc((var(--vl-alto, 100dvh) - 560px) * 0.118), 40px)', display: 'flex', flexDirection: 'column', minHeight: 'calc(var(--vl-alto, 100dvh) - 60px)', boxSizing: 'border-box' }}>
      <style>{`
        @keyframes vl-onb-sube { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        @keyframes vl-onb-pasa-der { from { opacity: 0; transform: translateX(24px); } to { opacity: 1; transform: none; } }
        @keyframes vl-onb-pasa-izq { from { opacity: 0; transform: translateX(-24px); } to { opacity: 1; transform: none; } }
        .vl-onb-der { animation: vl-onb-pasa-der 280ms cubic-bezier(.22,.61,.36,1) backwards; }
        .vl-onb-izq { animation: vl-onb-pasa-izq 280ms cubic-bezier(.22,.61,.36,1) backwards; }
        .vl-onb-paso > * { animation: vl-onb-sube 480ms cubic-bezier(.22,.61,.36,1) backwards; }
        ${Array.from({ length: 10 }, (_, i) => `.vl-onb-paso > :nth-child(${i + 1}) { animation-delay: ${80 + i * 90}ms; }`).join('\n')}
        .vl-onb-opcion:disabled { opacity: .6; }
        .vl-onb-rejilla { grid-template-columns: minmax(0, 1fr); }
        .vl-onb-tres { grid-template-columns: minmax(0, 1fr); }
        @media (min-width: 720px) { .vl-onb-tres { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
        .vl-onb-tarjeta { transition: transform 180ms ease, border-color 180ms ease, box-shadow 180ms ease; }
        .vl-onb-tarjeta:hover:not(:disabled) { transform: translateY(-2px); }
        @media (min-width: 640px) { .vl-onb-rejilla { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        .vl-onb-cta:hover:not(:disabled) { opacity: .9; }
        .vl-onb-interruptor:focus-visible { outline: 2px solid ${NAVY}; outline-offset: 3px; }
        .vl-onb-panel { animation: vl-onb-sube 220ms ease backwards; }
        .vl-onb-cta:disabled { opacity: .6; cursor: default; }
        .vl-onb-opcion { transition: border-color 180ms ease, background 180ms ease; }
        .vl-onb-opcion:hover { border-color: ${NAVY} !important; }
        .vl-onb-anterior { opacity: .6; transition: opacity 180ms ease; }
        .vl-onb-anterior:hover { opacity: 1; }
        @media (prefers-reduced-motion: reduce) { .vl-onb-paso > *, .vl-onb-der, .vl-onb-izq, .vl-onb-panel { animation: none; } }
      `}</style>

      <div role="progressbar" aria-valuemin={1} aria-valuemax={visibles.length} aria-valuenow={avance} style={barraFondo}>
        <div style={{ height: '100%', width: `${(avance / visibles.length) * 100}%`, borderRadius: RADIO_PILL, background: GOLD_REF, transition: 'width 600ms cubic-bezier(.22,.61,.36,1)' }} />
      </div>

      <section key={actual} className={`vl-onb-paso vl-onb-${dir}`} style={{ flex: 1, padding: 'clamp(13px, calc((var(--vl-alto, 100dvh) - 560px) * 0.106), 36px) 0', display: 'flex', flexDirection: 'column', justifyContent: 'center', textAlign: 'center' }}>
        {actual === 'conocerte' && (
          <>
            <div style={rotulo}>{t('portal.bienvenida.conocerte.rotulo')}</div>
            <h2 style={titulo}>{t('portal.bienvenida.conocerte.titulo')}</h2>
            <p style={texto}>{t('portal.bienvenida.conocerte.texto')}</p>
            <div style={{ marginTop: 'clamp(13px, calc((var(--vl-alto, 100dvh) - 560px) * 0.106), 36px)' }}>
              <LocalLink to={rutaTest} className="vl-onb-cta" style={{ ...botonGrande, textDecoration: 'none' }}>{t('portal.bienvenida.conocerte.boton')}</LocalLink>
            </div>
          </>
        )}
        {actual === 'temperamento' && <Temperamento d={d} onSi={reconocido} onNo={noReconocido} />}
        {actual === 'elegir' && <Elegir d={d} rutaTest={rutaTest} guardando={eleccion === 'guardando'} error={eleccion === 'error'} onConfirmar={confirmar} onVolver={volver} />}
        {actual === 'virtud' && <Virtud d={d} />}
        {actual === 'magna' && <Magna />}
        {actual === 'privado' && <Privado rutaPrivacidad={rutaPrivacidad} />}
        {actual === 'momento' && <Momento prefs={prefs} setPrefs={setPrefs} />}

        {!propioBoton && (
          <div style={{ marginTop: 'clamp(14px, calc((var(--vl-alto, 100dvh) - 560px) * 0.118), 40px)' }}>
            <button type="button" className="vl-onb-cta" onClick={ultimo ? onTerminar : avanzar} disabled={guardado === 'guardando' || (ultimo && !prefs)} style={botonGrande}>
              {ultimo ? (guardado === 'guardando' ? t('portal.bienvenida.comun.guardando') : t('portal.bienvenida.momento.boton'))
                : actual === 'privado' ? t('portal.bienvenida.privado.boton') : t('portal.bienvenida.comun.continuar')}
            </button>
          </div>
        )}
        {ultimo && guardado === 'error' && <p role="alert" style={{ ...nota, color: ERROR_DK, marginTop: 14 }}>{t('portal.bienvenida.comun.error')}</p>}
        {actual !== 'temperamento' && actual !== 'conocerte' && actual !== 'elegir' && (
          <div style={{ marginTop: 'clamp(8px, calc((var(--vl-alto, 100dvh) - 560px) * 0.065), 22px)' }}>
            <button type="button" onClick={volver} className="vl-onb-anterior" style={{ ...enlace, textDecoration: 'none' }}>← {t('portal.bienvenida.comun.anterior')}</button>
          </div>
        )}
      </section>
    </div>
  );
}
