// Camino como historial: los días de la persona, por meses, del más reciente al más antiguo. Cada día junta
// lo que escribió y lo que marcó con «me gusta», y se abre entero para leer (/app/camino/dia/:fecha, PantallaDia).
// Solo pinta: los datos llegan por props (Historial.jsx los pide; HistorialPrueba.jsx los inventa).
import citas from '../../app-i18n/camino-biblioteca.js';
import retos from '../../app-i18n/biblioteca-retos.js';
import { citaPorId, retoPorId } from '../../lib/citas.js';
import { useState } from 'react';
import { useGustan } from '../../account/gustan';
import { useSession } from '../../account/useSession';
import { LocalLink as Link, useT } from '../../i18n';
import { etiquetasDe, tieneEtiqueta } from '../../lib/etiquetas.js';
import { historialPorDias } from '../../lib/reflexion.js';
import { claveDeVirtud } from './PantallaDia';
import { FONT_BODY, FONT_SLAB, INK, LINE, LOCALES_FECHA, MUTED, NAVY, PAPER, RADIO_PILL, botonContorno, botonSobreClaro, parrafo, rotulo, tarjeta, titulo } from '../tokens';

const fechaDe = (iso) => new Date(`${iso.slice(0, 10)}T12:00:00`);
const mayuscula = (x) => x.charAt(0).toLocaleUpperCase() + x.slice(1);

const dosLineas = { overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' };
/** De qué va una reflexión, en corto: «Reflexión diaria», «Humildad», «Tu misión», «Reflexión libre». */
function temaDe(r, t) {
  if (r.virtud === 'libre') return t('portal.reflexion.libre.titulo');
  if (r.virtud === 'mision') return t('portal.mision.titulo');
  if (r.flujo === 'virtud' && r.virtud) return t(claveDeVirtud(r.virtud));
  return t('portal.historial.diaria');
}

// Un día, resumido: la fecha, cuánto hay, de qué escribió y dos líneas de lo que escribió. Todo el bloque es
// el enlace al día, donde se lee entero.
function Dia({ d, a }) {
  const { t, lang } = useT();
  const fecha = fechaDe(d.fecha).toLocaleDateString(LOCALES_FECHA[lang] || 'es-ES', { weekday: 'long', day: 'numeric' });
  const n = d.reflexiones.length;
  const g = d.gustan.length;
  const resumen = [
    n > 0 && (n === 1 ? t('portal.historial.dia.reflexion') : t('portal.historial.dia.reflexiones', { n })),
    g > 0 && (g === 1 ? t('portal.historial.dia.gusta') : t('portal.historial.dia.gustan', { n: g })),
  ].filter(Boolean).join(' · ');
  // El día de un vistazo: de qué escribió (sin repetir) y el principio de lo primero que escribió (la diaria va
  // delante). Las preguntas, las notas y el resto se leen dentro del día.
  const temas = [...new Set(d.reflexiones.map((r) => temaDe(r, t)))];
  // Con resumen del día (lo escribe la IA: api/magnaDias.mjs), va el resumen; si no, el principio de lo escrito.
  const extracto = d.resumen || d.reflexiones.map((r) => r.extracto).find(Boolean);
  return (
    <li>
      <Link to={a(d.fecha)} className="vl-dia" style={{ ...tarjeta, display: 'grid', gridTemplateColumns: '1fr auto', gap: 14, alignItems: 'center', textDecoration: 'none' }}>
        <span style={{ display: 'grid', gap: 10, minWidth: 0 }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
            <span style={{ ...titulo(25), lineHeight: 1.25 }}>{mayuscula(fecha)}</span>
            <span style={parrafo}>{resumen}</span>
          </span>
          {temas.length > 0 && <span style={rotulo}>{temas.join(' · ')}</span>}
          {extracto && <span style={{ ...parrafo, fontSize: 18, color: INK, ...(d.resumen ? null : dosLineas) }}>{extracto}</span>}
          {!extracto && d.gustan[0] && <span style={{ ...parrafo, fontSize: 17, fontStyle: 'italic', ...dosLineas }}>♥ {d.gustan[0].tipo === 'cita' ? `«${d.gustan[0].texto}»` : d.gustan[0].texto}</span>}
        </span>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={NAVY} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 5l7 7-7 7" /></svg>
      </Link>
    </li>
  );
}

// Aparcadas, sin montar: la reflexión desplegable (`Hoja`) y la lista de «me gusta» (`Guardado`) de la versión
// anterior. Ahora todo se lee dentro de cada día.
function Hoja({ r }) {
  const { t, lang } = useT();
  const [abierta, setAbierta] = useState(false);
  const dia = fechaDe(r.fecha).toLocaleDateString(LOCALES_FECHA[lang] || 'es-ES', { weekday: 'long', day: 'numeric' });
  // Las de misión se guardan como las de virtud, con virtud 'mision' y la etapa en `aspecto`.
  const clase = r.virtud === 'mision'
    ? [t('portal.mision.titulo'), r.aspecto && t(`portal.mision.etapas.${r.aspecto}`)].filter(Boolean).join(' · ')
    : r.flujo === 'virtud' && r.virtud
      ? [t(claveDeVirtud(r.virtud)), r.aspecto && t(`portal.reflexion.aspectos.${r.aspecto}`)].filter(Boolean).join(' · ')
      : t('portal.historial.diaria');
  // Si se escribió a partir de una cita (Citas por virtud), se enseña encima de la pregunta.
  const cita = r.flujo === 'virtud' ? citaPorId(citas, r.ref) : null;
  // Lo mismo si fue a partir de un reto de la biblioteca (tarjeta del sol). Solo esas: en una pregunta de la IA
  // `ref` es el reto que le sirvió de guía, que no se enseña; y las de misión usan `ref` para otra cosa.
  const reto = !cita && r.flujo === 'virtud' && r.virtud !== 'mision' && r.origen === 'reserva' ? retoPorId(retos, r.ref) : null;
  return (
    <li style={{ ...tarjeta, display: 'grid', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <span style={rotulo}>{clase}</span>
        <span style={parrafo}>{mayuscula(dia)}</span>
      </div>
      {cita && <p style={{ ...parrafo, fontSize: 17, fontStyle: 'italic' }}>«{cita.texto}»{cita.autor ? ` ${cita.autor}` : ''}</p>}
      {reto && <p style={{ ...parrafo, fontSize: 17, fontStyle: 'italic' }}>{reto.texto}</p>}
      <h3 style={{ ...titulo(25), lineHeight: 1.3 }}>{r.pregunta}</h3>
      {r.etiquetas?.length > 0 && (
        <ul aria-label={t('portal.reflexion.etiquetas.titulo')} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {r.etiquetas.map((e) => <li key={e} style={{ fontFamily: FONT_BODY, fontSize: 16, color: NAVY, padding: '2px 12px', borderRadius: RADIO_PILL, border: `1px solid ${LINE}` }}>{e}</li>)}
        </ul>
      )}
      {abierta ? (
        <div style={{ display: 'grid', gap: 14 }}>
          {(r.bloques ?? []).map((b, i) => (b.tipo === 'nota'
            ? (
              <aside key={i} style={{ borderLeft: `2px solid ${LINE}`, borderRadius: 0, paddingLeft: 16 }}>
                <p style={{ fontFamily: FONT_SLAB, fontSize: 18, lineHeight: 1.6, color: NAVY, margin: 0, whiteSpace: 'pre-wrap' }}>{b.valor}</p>
                {b.origen === 'ia' && <p style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, margin: '4px 0 0' }}>{t('portal.historial.nota_ia')}</p>}
              </aside>
            )
            : <p key={i} style={{ fontFamily: FONT_BODY, fontSize: 18, lineHeight: 1.7, color: INK, margin: 0, whiteSpace: 'pre-wrap' }}>{b.valor}</p>))}
        </div>
      ) : <p style={{ ...parrafo, fontSize: 18, color: INK }}>{r.extracto}</p>}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <span style={parrafo}>{r.palabras === 1 ? t('portal.historial.palabra') : t('portal.historial.palabras', { n: r.palabras ?? 0 })}</span>
        <button type="button" aria-expanded={abierta} onClick={() => setAbierta((a) => !a)}
                style={{ minHeight: 44, padding: '0 4px', background: 'none', border: 'none', cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, textDecoration: 'underline', textUnderlineOffset: 4 }}>
          {t(abierta ? 'portal.historial.plegar' : 'portal.historial.leer')}
        </button>
      </div>
    </li>
  );
}

// Lo que la persona marcó con el corazón en Citas por virtud (se guarda en este dispositivo: account/gustan.js).
// Lo más reciente, primero; el corazón lo quita y «Escribe» lleva a esa virtud.
// La misión de la persona (antes estaba en Hoy): con borrador, el texto y un enlace para seguir
// trabajándola; sin borrador, solo el botón «Descubre tu misión». Los textos siguen en `portal.hoy.mision`.
function Mision({ texto, a }) {
  const { t } = useT();
  if (!texto) return <div><Link to={a} style={{ ...botonContorno, width: '100%', justifyContent: 'center', textAlign: 'center' }}>{t('portal.hoy.mision.descubre')}</Link></div>;
  return (
    <section aria-labelledby="vl-camino-mision" style={{ borderLeft: `2px solid ${LINE}`, borderRadius: 0, paddingLeft: 16 }}>
      <h2 id="vl-camino-mision" style={rotulo}>{t('portal.hoy.mision.rotulo')}</h2>
      <p style={{ fontFamily: FONT_SLAB, fontSize: 18, lineHeight: 1.55, color: NAVY, margin: '6px 0 8px', whiteSpace: 'pre-wrap' }}>{texto}</p>
      <Link to={a} style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, textUnderlineOffset: 3 }}>{t('portal.hoy.mision.trabajar')}</Link>
    </section>
  );
}

function Guardado() {
  const { t } = useT();
  const sesion = useSession();
  const [lista, alternar] = useGustan(sesion?.user?.id);
  if (!lista.length) return null;
  return (
    <section aria-labelledby="vl-guardado" style={{ display: 'grid', gap: 12 }}>
      <h2 id="vl-guardado" style={{ ...rotulo, textTransform: 'none', letterSpacing: 0, fontSize: 16 }}>{t('portal.historial.guardado.titulo')}</h2>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
        {[...lista].reverse().map((g) => (
          <li key={g.k} style={{ ...tarjeta, display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'start' }}>
            <div style={{ display: 'grid', gap: 8 }}>
              <span style={rotulo}>{[g.virtud && t(claveDeVirtud(g.virtud)), t(`portal.citas.tipos.${g.tipo}`)].filter(Boolean).join(' · ')}</span>
              <p style={{ fontFamily: FONT_SLAB, fontSize: 20, lineHeight: 1.45, color: NAVY, margin: 0 }}>{g.tipo === 'cita' ? `«${g.texto}»` : g.texto}</p>
              {g.autor && <p style={parrafo}>{g.autor}</p>}
              {g.virtud && <Link to={`/app/citas/${g.virtud}`} style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, textUnderlineOffset: 4, display: 'inline-flex', alignItems: 'center', minHeight: 44, justifySelf: 'start' }}>{t('portal.citas.escribe')}</Link>}
            </div>
            <button type="button" onClick={() => alternar({ k: g.k })} aria-label={t('portal.historial.guardado.quitar')} title={t('portal.historial.guardado.quitar')}
                    style={{ width: 48, height: 48, display: 'grid', placeItems: 'center', background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: NAVY }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden><path d="M12 20.500s-7.500-4.600-7.500-10.200A4.300 4.300 0 0112 7.600a4.300 4.300 0 017.500 2.700c0 5.600-7.500 10.200-7.500 10.200z" /></svg>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** `aPlan`: la pantalla anterior de Camino (virtud del ciclo, hábitos, carácter y entorno); null la esconde.
 * `mision`: { disponible, texto } (texto null = aún sin borrador); va encima de lo guardado y de las reflexiones.
 * `reflexiones`: lo que devuelve la API. `resumenes`: { fecha: texto }, el resumen de cada día (IA). `error`: no se pudo cargar. `aDiaria`: adónde lleva «Escribir la de hoy». */
export default function PantallaHistorial({ reflexiones = [], resumenes = {}, error = false, mision = null, aMision = '/app/reflexion/mision', aDiaria = '/app/reflexion/diaria', aPlan = '/app/camino/plan', aDia = (fecha) => `/app/camino/dia/${fecha}` }) {
  const { t, lang } = useT();
  // Filtro por etiqueta (las de la persona: las que aparecen en sus reflexiones). null = todas.
  const [filtro, setFiltro] = useState(null);
  const etiquetas = etiquetasDe(reflexiones);
  const activo = filtro && tieneEtiqueta(etiquetas, filtro) ? filtro : null;
  // Los «me gusta» viven en este dispositivo (account/gustan.js); con un filtro puesto solo cuentan las reflexiones.
  const sesion = useSession();
  const [gustan] = useGustan(sesion?.user?.id);
  const meses = activo ? historialPorDias(reflexiones.filter((r) => tieneEtiqueta(r.etiquetas ?? [], activo)), [], resumenes) : historialPorDias(reflexiones, gustan, resumenes);
  const ficha = (puesta) => ({ minHeight: 44, padding: '0 16px', borderRadius: RADIO_PILL, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, background: puesta ? NAVY : 'transparent', color: puesta ? PAPER : NAVY, border: `1px solid ${puesta ? NAVY : 'rgba(27,42,74,0.22)'}` });
  const nombreDeMes = (mes) => fechaDe(`${mes}-01`).toLocaleDateString(LOCALES_FECHA[lang] || 'es-ES', { month: 'long', year: 'numeric' });
  return (
    <section style={{ maxWidth: 720, margin: '0 auto', display: 'grid', gap: 22 }} aria-labelledby="vl-historial">
      <header>
        <h1 id="vl-historial" style={titulo(36)}>{t('portal.historial.titulo')}</h1>
        {meses.length > 0 && <p style={{ ...parrafo, marginTop: 6 }}>{t('portal.historial.intro')}</p>}
        {aPlan && <p style={{ margin: '10px 0 0' }}><Link to={aPlan} style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, textUnderlineOffset: 4, display: 'inline-flex', alignItems: 'center', minHeight: 44 }}>{t('portal.historial.plan')}</Link></p>}
      </header>
      {mision?.disponible && <Mision texto={mision.texto} a={aMision} />}
      {etiquetas.length > 0 && (
        <div role="group" aria-label={t('portal.historial.etiquetas.filtro')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          <button type="button" aria-pressed={!activo} onClick={() => setFiltro(null)} style={ficha(!activo)}>{t('portal.historial.etiquetas.todas')}</button>
          {etiquetas.map((e) => <button key={e} type="button" aria-pressed={activo === e} onClick={() => setFiltro(activo === e ? null : e)} style={ficha(activo === e)}>{e}</button>)}
        </div>
      )}
      {error && <p role="alert" style={{ ...tarjeta, ...parrafo }}>{t('portal.historial.error')}</p>}
      {!error && meses.length === 0 && (
        <div style={{ ...tarjeta, display: 'grid', gap: 12, justifyItems: 'start' }}>
          <h2 style={titulo(26)}>{t('portal.historial.vacio_titulo')}</h2>
          <p style={{ ...parrafo, fontSize: 18 }}>{t('portal.historial.vacio')}</p>
          <Link to={aDiaria} style={botonSobreClaro}>{t('portal.historial.empezar')}</Link>
        </div>
      )}
      {meses.map((m) => (
        <section key={m.mes} aria-label={nombreDeMes(m.mes)} style={{ display: 'grid', gap: 12 }}>
          <h2 style={{ ...rotulo, textTransform: 'none', letterSpacing: 0, fontSize: 16 }}>{mayuscula(nombreDeMes(m.mes))}</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
            {m.dias.map((d) => <Dia key={d.fecha} d={d} a={aDia} />)}
          </ul>
        </section>
      ))}
    </section>
  );
}
