// El nuevo Hoy (cuaderno de reflexión). Solo pinta: los datos llegan por props (HoyNuevo.jsx los lee; en
// desarrollo, HoyPrueba.jsx pone unos de ejemplo). De arriba abajo:
//   1. la semana, de lunes a domingo, con los días que tienen reflexión (los demás, con el número del día)
//      (la misión ya no está aquí: vive en Camino, encima de las reflexiones; ver PantallaHistorial.jsx)
//   3. el reto de hoy con su cita, y el panel grande para empezar a escribir (con la reflexión hecha, el panel no sale)
//   4. los hábitos de la persona, con su casilla de hoy (llegan ya montados en `habitos`)
//   (orden desde el 6-dic-2026: semana → el bloque del día, que une reto, cita y la reflexión y es todo él el botón → virtudes → hábitos)
import { LocalLink as Link, useT } from '../../i18n';
import { VIRTUDES_HOY } from '../../lib/hoyNuevo.js';
import { Carga } from '../Esqueleto';
import { useEffect, useState } from 'react';
import { cerrarGuia, guiaPendiente, irAPaso, primerPaso } from '../../lib/primerUso.js';
import { track } from '../../lib/track.js';
import { FraseInicial } from './GuiaPrimerUso';
import { BLANCO, SOBRE_NAVY, FONT_BODY, FONT_SLAB, GOLD_REF, INK, LINE, LOCALES_FECHA, MUTED, NAVY, PAPER, RADIO_PILL, botonPrimario, parrafo, rotulo, tarjeta, titulo } from '../tokens';

const trazo = { width: 26, height: 26, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true };
const ICONOS = {
  humildad: <svg {...trazo}><path d="M12 21v-9" /><path d="M12 12c0-3.5-2.5-6-6.5-6 0 3.500 2.500 6 6.500 6z" /><path d="M12 15c0-2.800 2-4.800 5.500-4.800 0 2.800-2 4.800-5.500 4.800z" /><path d="M7 21h10" /></svg>,
  magnanimidad: <svg {...trazo}><path d="M3 20l6-11 4 6 2.500-3.500L21 20z" /><path d="M9 4v2M6.500 5l1 1M11.500 5l-1 1" /></svg>,
  prudencia: <svg {...trazo}><circle cx="12" cy="12" r="9" /><path d="M15.500 8.500l-2 5-5 2 2-5z" /></svg>,
  fortaleza: <svg {...trazo}><path d="M12 3l7 3v5.500c0 4.300-2.900 7.700-7 9.500-4.100-1.800-7-5.200-7-9.500V6z" /></svg>,
  dominio_de_si: <svg {...trazo}><circle cx="12" cy="12" r="9" /><path d="M12 3v18" /><path d="M12 7a5 5 0 010 10" /></svg>,
  justicia: <svg {...trazo}><path d="M12 4v16M7 20h10M5 7h14" /><path d="M5 7l-2.500 6a2.500 2.500 0 005 0zM19 7l-2.500 6a2.500 2.500 0 005 0z" /></svg>,
};
const Check = ({ tam = 16 }) => <svg width={tam} height={tam} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.500 4.500L19 7.500" /></svg>;

// La misión, debajo de la semana, en su propia tarjeta (con un filo dorado: es lo que da sentido a lo demás).
// Compacta, y TODO el bloque es el enlace (no hay botón): con la frase escrita, la frase y debajo «Reflexionar
// sobre mi misión»; el lápiz para corregirla es un enlace aparte, encima. Sin frase todavía: por qué sesión del
// descubrimiento va (`sesion`: { n, total, etapa }) y «Empezar» / «Continuar».
const marcoMision = { ...tarjeta, position: 'relative', overflow: 'hidden', padding: 0, borderTop: `3px solid ${GOLD_REF}` };
const enlaceMision = { display: 'grid', justifyItems: 'center', gap: 8, padding: '16px 48px 14px', textAlign: 'center', textDecoration: 'none', color: NAVY };
const accionMision = { fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, display: 'inline-flex', alignItems: 'center', gap: 4 };
const Flecha = () => <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 5l7 7-7 7" /></svg>;

export function Mision({ texto, sesion = null, a }) {
  const { t } = useT();
  if (!texto) {
    if (!sesion) return null;
    return (
      <section className="vl-hoy-mision" data-guia="mision" aria-labelledby="vl-hoy-mision" style={marcoMision}>
        <Link to={a} style={enlaceMision}>
          <h2 id="vl-hoy-mision" style={{ ...titulo(24), margin: 0 }}>{t('portal.hoy.mision.descubre')}</h2>
          <span aria-hidden style={{ display: 'flex', gap: 6 }}>
            {Array.from({ length: sesion.total }, (_, i) => (
              <span key={i} style={{ width: 34, height: 6, borderRadius: 3, background: i + 1 < sesion.n ? NAVY : i + 1 === sesion.n ? GOLD_REF : LINE }} />
            ))}
          </span>
          <span style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED }}>{t('portal.hoy.mision.sesion', { n: sesion.n, total: sesion.total, etapa: t(`portal.mision.capitulos.${sesion.etapa}`) })}</span>
          <span style={accionMision}>{t(sesion.n === 1 ? 'portal.hoy.mision.empezar' : 'portal.hoy.mision.continuar')}<Flecha /></span>
        </Link>
      </section>
    );
  }
  return (
    <section className="vl-hoy-mision" data-guia="mision" aria-labelledby="vl-hoy-mision" style={marcoMision}>
      <Link to={a} style={enlaceMision}>
        <h2 id="vl-hoy-mision" style={{ ...rotulo, margin: 0 }}>{t('portal.hoy.mision.rotulo')}</h2>
        <span style={{ fontFamily: FONT_SLAB, fontSize: 20, lineHeight: 1.4, fontWeight: 500, color: NAVY, whiteSpace: 'pre-wrap', textWrap: 'balance', maxWidth: 560 }}>{texto}</span>
        <span style={accionMision}>{t('portal.hoy.mision.trabajar')}<Flecha /></span>
      </Link>
      <Link to={`${a}?editar=1`} aria-label={t('portal.hoy.mision.editar')} title={t('portal.hoy.mision.editar')} style={{ position: 'absolute', top: 2, right: 2, width: 44, height: 44, display: 'grid', placeItems: 'center', color: MUTED }}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 20h4L19 9l-4-4L4 16v4z" /><path d="M13.500 6.500l4 4" /></svg>
      </Link>
    </section>
  );
}

function Semana({ semana }) {
  const { t, lang } = useT();
  const letras = t('portal.hoy.letras');
  const largo = (fecha) => new Date(`${fecha}T12:00:00`).toLocaleDateString(LOCALES_FECHA[lang] || 'es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  return (
    <ol className="vl-hoy-semana" data-guia="semana" aria-label={t('portal.hoy.semana')} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 6 }}>
      {semana.map((d, i) => (
        <li key={d.fecha} style={{ display: 'grid', justifyItems: 'center', gap: 6 }}>
          <span aria-hidden style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: d.esHoy ? NAVY : MUTED }}>{letras[i]}</span>
          <span aria-hidden style={{ width: '100%', maxWidth: 40, aspectRatio: '1', boxSizing: 'border-box', borderRadius: '50%', display: 'grid', placeItems: 'center',
            background: d.hecho ? NAVY : 'transparent', color: '#fff',
            border: d.hecho ? `2px solid ${NAVY}` : d.esHoy ? `2px solid ${GOLD_REF}` : `1.5px ${d.futuro ? 'dashed' : 'solid'} ${LINE}` }}>
            {d.hecho ? <Check /> : <span style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: d.esHoy ? 700 : 500, color: d.esHoy ? NAVY : MUTED }}>{Number(d.fecha.slice(8, 10))}</span>}
          </span>
          <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
            {largo(d.fecha)}: {t(d.hecho ? 'portal.hoy.dia_hecho' : d.esHoy ? 'portal.hoy.dia_hoy' : d.futuro ? 'portal.hoy.dia_futuro' : 'portal.hoy.dia_sin')}
          </span>
        </li>
      ))}
    </ol>
  );
}

// El bloque del día, uno solo: el reto con su cita y, debajo, la invitación a la reflexión de hoy (o que ya
// está hecha). Todo el bloque es el botón: lleva a escribirla o, si ya está, a una reflexión libre.
function Reto({ reto, cita, hecha, aDiaria, aLibre, preparando = false, conQuien = null }) {
  const { t } = useT();
  return (
    <Link to={hecha ? aLibre : aDiaria} className="vl-hoy-panel" aria-labelledby="vl-hoy-reto vl-hoy-reflexion"
          style={{ ...tarjeta, padding: 0, overflow: 'hidden', display: 'block', textDecoration: 'none', color: 'inherit' }}>
      {(reto || cita || preparando) && (
        <div data-guia="reto" style={{ padding: tarjeta.padding ?? 22 }}>
          {/* Sin reto (no se ha podido preparar), lo que queda es la frase: no se anuncia como reto. */}
          <h2 id="vl-hoy-reto" style={rotulo}>{t(reto || preparando ? 'portal.hoy.reto.rotulo' : 'portal.hoy.guia.cita.rotulo')}</h2>
          {reto && <p style={{ fontFamily: FONT_SLAB, fontSize: 20, lineHeight: 1.5, color: NAVY, margin: '8px 0 0' }}>{reto}</p>}
          {/* Mientras el servidor prepara el reto de hoy: la animación de carga, no un reto que luego cambie. */}
          {!reto && preparando && <Carga alto={64} />}
          {/* El reto no nombra a nadie: con quién vivirlo es una idea aparte, con una ficha de «Tu entorno». */}
          {reto && conQuien && <p style={{ fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.5, color: MUTED, margin: '8px 0 0' }}>{t('portal.hoy.reto.idea', { nombre: conQuien })}</p>}
          {cita && (
            <figure style={{ margin: reto ? '16px 0 0' : '8px 0 0', paddingTop: reto ? 14 : 0, borderTop: reto ? `1px solid ${LINE}` : 'none' }}>
              <blockquote style={{ margin: 0, fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.6, fontStyle: 'italic', color: INK }}>«{cita.texto}»</blockquote>
              {cita.autor && <figcaption style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, marginTop: 6 }}>{cita.autor}</figcaption>}
            </figure>
          )}
        </div>
      )}
      {/* La misma franja en los dos casos: sin la reflexión del día, invita a hacerla; ya hecha, a una
          reflexión libre (con un aviso pequeño de que la de hoy está hecha).
          `data-panel-marino`: en modo oscuro, modoOscuro.js da a este fondo azul sus propios colores. */}
      <div id="vl-hoy-reflexion" data-guia="reflexion" data-panel-marino style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '20px 22px', background: NAVY, color: PAPER }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          {hecha && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontFamily: FONT_BODY, fontSize: 16, color: PAPER, opacity: 0.85, marginBottom: 4 }}>
              <Check tam={14} />{t('portal.hoy.panel.hecha.aviso')}
            </span>
          )}
          <span style={{ ...titulo(26), color: PAPER, display: 'block' }}>{t(hecha ? 'portal.reflexion.libre.titulo' : 'portal.hoy.panel.diaria.empezar')}</span>
        </span>
        <span aria-hidden className="vl-hoy-panel-flecha" style={{ flex: 'none', width: 48, height: 48, borderRadius: '50%', display: 'grid', placeItems: 'center', background: GOLD_REF, color: '#fff' }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
        </span>
      </div>
    </Link>
  );
}

const fichaVirtud = (oscuro) => ({
  fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, textDecoration: 'none', minHeight: 44, padding: '0 16px', borderRadius: RADIO_PILL,
  display: 'inline-flex', alignItems: 'center', color: oscuro ? PAPER : NAVY, border: `1px solid ${oscuro ? 'rgba(255,255,255,0.3)' : 'rgba(27,42,74,0.22)'}`,
});

// SIN MONTAR desde el 6-dic-2026: la reflexión del día va dentro del bloque del reto (`Reto`). Se conserva.
// eslint-disable-next-line no-unused-vars
// El panel grande: empezar la reflexión del día. Con ella hecha no se monta (6-dic-2026: sin «¿Seguimos con una
// virtud?»; quedan solo los iconos de las virtudes); la rama `hecha` se conserva por si vuelve.
function Panel({ hecha, aDiaria, aVirtud, aCamino = null }) {
  const { t } = useT();
  const k = hecha ? 'portal.hoy.panel.hecha' : 'portal.hoy.panel.diaria';
  // Un solo bloque para la reflexión del día, y él mismo dice cómo está. Hecha: lo dice, y lleva a leerla en Camino.
  if (hecha && aCamino) {
    return (
      <Link to={aCamino} className="vl-hoy-panel" style={{ ...tarjeta, textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 16 }}>
        <span aria-hidden style={{ flex: 'none', width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center', background: NAVY, color: '#fff' }}><Check tam={20} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ ...titulo(24), display: 'block' }}>{t('portal.hoy.panel.hecha.aviso')}</span>
          <span style={{ ...parrafo, display: 'block', marginTop: 4 }}>{t('portal.hoy.panel.hecha.ver')}</span>
        </span>
        <svg aria-hidden className="vl-hoy-panel-flecha" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flex: 'none', color: NAVY }}><path d="M9 5l7 7-7 7" /></svg>
      </Link>
    );
  }
  // Sin hacer: lo dice arriba, y el bloque entero es el botón (sin botón dentro); la flecha indica que se pulsa.
  if (!hecha) {
    return (
      <Link to={aDiaria} className="vl-hoy-panel" aria-label={`${t(`${k}.titulo`)}: ${t(`${k}.boton`)}`}
            style={{ ...tarjeta, background: NAVY, color: PAPER, border: 'none', padding: 'clamp(24px, 5vw, 36px)', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 18 }}>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF, marginBottom: 8 }}>{t(`${k}.estado`)}</span>
          <span style={{ ...titulo(34), color: PAPER, display: 'block' }}>{t(`${k}.titulo`)}</span>
          <span style={{ ...parrafo, fontSize: 18, color: 'rgba(255,255,255,0.82)', display: 'block', marginTop: 10 }}>{t(`${k}.texto`)}</span>
        </span>
        <span aria-hidden className="vl-hoy-panel-flecha" style={{ flex: 'none', width: 52, height: 52, borderRadius: '50%', display: 'grid', placeItems: 'center', background: GOLD_REF, color: '#fff' }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 5l7 7-7 7" /></svg>
        </span>
      </Link>
    );
  }
  return (
    <section aria-labelledby="vl-hoy-panel" style={{ ...tarjeta, background: NAVY, color: PAPER, border: 'none', padding: 'clamp(24px, 5vw, 36px)' }}>
      {hecha && <p style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: PAPER, margin: '0 0 10px' }}><Check tam={18} />{t('portal.hoy.panel.hecha.aviso')}</p>}
      <h2 id="vl-hoy-panel" style={{ ...titulo(34), color: PAPER }}>{t(`${k}.titulo`)}</h2>
      <p style={{ ...parrafo, fontSize: 18, color: 'rgba(255,255,255,0.82)', margin: '10px 0 22px' }}>{t(`${k}.texto`)}</p>
      {hecha && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          {[...VIRTUDES_HOY.corazon, ...VIRTUDES_HOY.cardinales].map((v) => <Link key={v} to={aVirtud(v)} style={fichaVirtud(true)}>{t(`portal.hoy.virtudes.${v}`)}</Link>)}
        </div>
      )}
    </section>
  );
}

// `actual`: es la virtud que la persona trabaja en este ciclo. Las seis tienen el mismo estilo; a esa solo
// va destacada.
function BotonVirtud({ virtud, actual = false, senalada = false, a = (v) => `/app/citas/${v}` }) {
  const { t } = useT();
  return (
    <Link to={a(virtud)} data-guia={senalada ? 'virtud-actual' : undefined} aria-current={actual ? 'true' : undefined} title={actual ? t('portal.hoy.citas.actual') : undefined}
          style={{ display: 'grid', justifyItems: 'center', gap: 8, textDecoration: 'none', color: NAVY, padding: '6px 2px', minWidth: 0 }}>
      <span style={{ width: 60, height: 60, borderRadius: '50%', display: 'grid', placeItems: 'center', boxSizing: 'border-box',
        background: BLANCO, color: NAVY, border: actual ? `2.5px solid ${GOLD_REF}` : `1px solid ${LINE}` }}>{ICONOS[virtud]}</span>
      <span style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 500, textAlign: 'center', lineHeight: 1.25 }}>{t(`portal.hoy.virtudes.${virtud}`)}</span>
      {actual && <span style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>{t('portal.hoy.citas.actual')}</span>}
    </Link>
  );
}

function Virtudes({ actual = null, aCitas }) {
  const { t } = useT();
  // La que señala el recorrido de primer uso: la del ciclo o, sin ciclo, la primera.
  const senalada = actual ?? VIRTUDES_HOY.corazon[0];
  return (
    <nav data-guia="virtudes" aria-labelledby="vl-hoy-virtudes">
      <h2 id="vl-hoy-virtudes" style={rotulo}>{t('portal.hoy.citas.rotulo')}</h2>
      <style>{`
        .vl-hoy-virtudes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px 6px; margin-top: 14px; }
        .vl-hoy-virtudes > div { display: contents; }
        @media (min-width: 620px) {
          .vl-hoy-virtudes { display: flex; gap: 0; align-items: flex-start; }
          .vl-hoy-virtudes > div { display: grid; gap: 8px; }
          .vl-hoy-virtudes > div:first-child { grid-template-columns: repeat(2, 1fr); flex: 2; padding-right: 20px; border-right: 1px solid ${LINE}; }
          .vl-hoy-virtudes > div:last-child { grid-template-columns: repeat(4, 1fr); flex: 4; padding-left: 20px; }
        }
      `}</style>
      <div className="vl-hoy-virtudes">
        <div>{VIRTUDES_HOY.corazon.map((v) => <BotonVirtud key={v} virtud={v} actual={v === actual} senalada={v === senalada} a={aCitas} />)}</div>
        <div>{VIRTUDES_HOY.cardinales.map((v) => <BotonVirtud key={v} virtud={v} actual={v === actual} senalada={v === senalada} a={aCitas} />)}</div>
      </div>
    </nav>
  );
}

/**
 * `semana`: de lib/hoyNuevo.js. `mision`: { disponible, texto, sesion }: la frase o, sin ella, la sesión del descubrimiento que toca.
 * `habitos`: el bloque de hábitos ya montado (o null). `virtudActual`: la virtud del ciclo (clave de VIRTUDES_HOY), que se destaca.
 * `reto`: texto o null. `cita`: { texto, autor } o null. `reflexionHecha`: la diaria de hoy ya está escrita.
 * `guiaDe`: de quién es el recorrido de primer uso (id de usuario) o null. Si está pendiente, Hoy enseña primero la
 *  frase del día, sola; al seguir, arranca el recorrido (lo pinta el marco del portal: hoy/GuiaPrimerUso.jsx).
 */
export default function PantallaHoy({ semana, mision = null, aMision = '/app/reflexion/mision', reto, cita, reflexionHecha, preparandoReto = false, conQuien = null, virtudActual = null, habitos = null, aLibre = '/app/reflexion/libre', aDiaria = '/app/reflexion/diaria', aVirtud = (v) => `/app/reflexion/virtud/${v}`, aCitas = (v) => `/app/citas/${v}`, guiaDe = null }) {
  // El recorrido de primer uso empieza por la frase del día, sola; sin frase, directamente por el primer paso.
  const [frasePendiente, setFrasePendiente] = useState(() => guiaPendiente(guiaDe));
  const empezarRecorrido = () => { irAPaso(guiaDe, primerPaso()); setFrasePendiente(false); };
  useEffect(() => { if (frasePendiente && !cita?.texto) empezarRecorrido(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [frasePendiente, cita?.texto]);
  return (
    <div className="vl-hoy-arriba" style={{ maxWidth: 720, margin: '0 auto', display: 'grid', gap: 22 }}>
      {/* La semana sube un poco: queda pegada bajo la cabecera, en móvil y en ordenador. */}
      <style>{`
        /* Sube lo primero de la página (la semana) hasta quedar bajo la cabecera; la misión va debajo. */
        .vl-hoy-arriba > :nth-child(2) { margin-top: -16px !important; }
        @media (min-width: 960px) { .vl-hoy-arriba > :nth-child(2) { margin-top: -22px !important; } }
        .vl-hoy-panel { transition: transform 180ms ease, box-shadow 180ms ease; }
        .vl-hoy-panel:hover { transform: translateY(-2px); }
        .vl-hoy-panel:hover .vl-hoy-panel-flecha { transform: translateX(3px); }
        .vl-hoy-panel-flecha { transition: transform 180ms ease; }
        .vl-hoy-panel:focus-visible { outline: 3px solid rgba(165,139,38,0.6); outline-offset: 3px; }
        @media (prefers-reduced-motion: reduce) { .vl-hoy-panel, .vl-hoy-panel-flecha { transition: none; transform: none !important; } }
      `}</style>
      <Semana semana={semana} />
      {mision?.disponible && <Mision texto={mision.texto} sesion={mision.sesion} a={aMision} />}
      <Reto reto={reto} cita={cita} hecha={Boolean(reflexionHecha)} aDiaria={aDiaria} aLibre={aLibre} preparando={preparandoReto} conQuien={conQuien} />
      <Virtudes actual={virtudActual} aCitas={aCitas} />
      {habitos}
      {frasePendiente && cita?.texto && <FraseInicial cita={cita} onSeguir={empezarRecorrido} onSaltar={() => { track('primer_uso', { resultado: 'saltada', paso: 'cita', visita: 'hoy' }); cerrarGuia(guiaDe, 'hoy'); setFrasePendiente(false); }} />}
    </div>
  );
}
