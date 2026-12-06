import { useEffect, useRef, useState } from 'react';
import { useSearchParams, useOutletContext } from 'react-router-dom';
import { LocalLink as Link, useT } from '../i18n';
import {
  UMBRAL_VISTA, buscarLeccion, continuar, duracionCurso, formatoDuracion, progresoCurso, resumenGlobal, urlVimeo,
} from './cursos.js';
import { pasosDelUsuario, modulosCompletados } from './flujoModulo';
import { useModuloProgreso } from './useModulo';
// Los 7 cursos vienen de la base de datos, solo con su estructura (formacion/contenidoCursos.js).
import { useIndiceCursos } from './contenidoCursos';
import { INK, LINE, MUTED, NAVY, PAPER, FONT_SLAB, FONT_BODY, GOLD_REF, GOLD_REF_DK, GOLD_REF_LT, barraFondo, botonContorno, botonPrimario, botonSobreClaro, eyebrow, heroFondo, parrafo, tarjeta, titulo } from '../app/tokens';
import { IconoCertificado, IconoCheck, IconoChevron, IconoFlecha, IconoPlay } from '../app/Iconos';
import { useCatalogo, useProgreso } from './useFormacion';
import PlanPersonal from './PlanPersonal';
import FlujoCertificado, { claveCertificadoVisto, fechaFinFormacion } from './Certificado';
import { useCursosBloqueados, CursoBloqueadoCard } from './cursosBloqueados';
import { useLlaves } from '../account/useLlaves';
import { diasHasta, puedeRenovar } from '../lib/vencimiento';
import { useVenceFormacion } from './EtiquetaVence';
import { esColaborador } from '../app/colaboradores/acceso';
import InvitacionColaborar from '../app/colaborar/InvitacionColaborar';


import img01 from '../assets/formacion/escultura-01-atleta.webp';
import img07 from '../assets/formacion/escultura-07-hercules.webp';
import img09 from '../assets/formacion/escultura-09-apolo-bn.jpg';
import img10 from '../assets/formacion/escultura-10-ojo-macro.webp';
import img11 from '../assets/formacion/escultura-11-zeus-bronce.webp';
import img12 from '../assets/formacion/escultura-12-fragmento-museo.webp';
import img13 from '../assets/formacion/escultura-13-coliseo.webp';

import cuadro01 from '../assets/formacion/cuadro-01-caminante-friedrich.jpg';
import cuadro02 from '../assets/formacion/cuadro-02-templo-lorrain.jpg';
import cuadro03 from '../assets/formacion/cuadro-03-pastoral-cuyp.jpg';
import cuadro04 from '../assets/formacion/cuadro-04-niagara-cole.jpg';
import cuadro05 from '../assets/formacion/cuadro-05-veleros-heade.jpg';
import cuadro06 from '../assets/formacion/cuadro-06-valle-cropsey.jpg';
import cuadro07 from '../assets/formacion/cuadro-07-rio-corot.webp';
import cuadro08 from '../assets/formacion/cuadro-08-fel-c1.webp';
import cuadro09 from '../assets/formacion/cuadro-09-fel-c2.webp';
import cuadro10 from '../assets/formacion/cuadro-10-mel-c3.webp';

const PORTADAS_A = { 1: img01, 2: img12, 3: img10, 4: img11, 5: img09, 6: img13, 7: img07 };
const PORTADAS_B = { 1: cuadro09, 2: cuadro10, 3: cuadro03, 4: cuadro08, 5: cuadro05, 6: cuadro07, 7: cuadro01 };
const PORTADAS = PORTADAS_A;
const PORTADA_POS = { 5: '20%', 7: '20%' };
const PORTADA_POS_B = { 1: 'bottom', 2: 'bottom', 4: 'left bottom' };
const PORTADA_ESCALA_B = { 1: 1.5, 3: 1.1, 4: 1.3 };
const PORTADA_BRILLO_B = { 4: 1.12, 5: 0.92 };
const PORTADA_NOBRILLO_B = new Set([6]);
function portada(numero) { return PORTADAS[numero] ?? img01; }

function progresoModuloCards(pasos, completados) {
  return modulosCompletados(pasos, completados);
}

function Anillo({ valor, tam = 84 }) {
  const { t } = useT();
  const r = (tam - 10) / 2;
  const c = 2 * Math.PI * r;
  const sw = tam < 60 ? 3.5 : 5;
  const fs = tam < 60 ? 12 : 22;
  return (
    <svg width={tam} height={tam} viewBox={`0 0 ${tam} ${tam}`} role="img" aria-label={t('portal.formacion.completado_pct', { n: valor })}>
      <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke="rgba(27,42,74,0.10)" strokeWidth={sw} />
      <circle cx={tam / 2} cy={tam / 2} r={r} fill="none" stroke={GOLD_REF_DK} strokeWidth={sw} strokeLinecap="round"
              strokeDasharray={`${(c * valor) / 100} ${c}`} transform={`rotate(-90 ${tam / 2} ${tam / 2})`} style={{ transition: 'stroke-dasharray 600ms ease' }} />
      <text x="50%" y="50%" textAnchor="middle" dominantBaseline="central" fontFamily={FONT_SLAB} fontSize={fs} fontWeight="700" fill={NAVY}>{valor}%</text>
    </svg>
  );
}

function Miniatura({ leccion, ancho = 132 }) {
  return (
    <div style={{ position: 'relative', flex: `0 0 ${ancho}px`, aspectRatio: '16 / 9', borderRadius: 0, overflow: 'hidden', background: 'rgba(27,42,74,0.14)' }}>
      {leccion.miniatura && <img src={leccion.miniatura} alt="" loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
      <span style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', color: PAPER, background: 'rgba(15,29,56,0.28)' }}><IconoPlay width={26} height={26} /></span>
    </div>
  );
}

export function Reproductor({ leccion, onProgreso, inicio = 0 }) {
  const ref = useRef(null);
  const aviso = useRef(onProgreso);
  aviso.current = onProgreso;

  useEffect(() => {
    function alMensaje(ev) {
      if (ev.origin !== 'https://player.vimeo.com' || ev.source !== ref.current?.contentWindow) return;
      let d = ev.data;
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch { return; } }
      if (d?.event === 'playProgress') aviso.current(Number(d.data?.percent) || 0, Number(d.data?.seconds) || 0);
      else if (d?.event === 'finish') aviso.current(1);
    }
    window.addEventListener('message', alMensaje);
    return () => window.removeEventListener('message', alMensaje);
  }, []);

  function suscribir() {
    const w = ref.current?.contentWindow;
    if (!w) return;
    for (const value of ['playProgress', 'finish']) w.postMessage(JSON.stringify({ method: 'addEventListener', value }), 'https://player.vimeo.com');
  }

  return (
    <div style={{ position: 'relative', width: '100%', aspectRatio: '16 / 9', borderRadius: 0, overflow: 'hidden', background: NAVY, boxShadow: '0 8px 24px rgba(15,29,56,0.22)' }}>
      <iframe ref={ref} key={leccion.id} src={urlVimeo(leccion.vimeoId) + (inicio > 0 ? `#t=${Math.round(inicio)}s` : '')} onLoad={suscribir} title={leccion.titulo}
              allow="autoplay; fullscreen; picture-in-picture" allowFullScreen
              style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none' }} />
    </div>
  );
}

function VistaLeccion({ cursos, encontrada, progreso, volver, ir }) {
  const { t } = useT();
  const { curso, leccion } = encontrada;
  const vista = Boolean(progreso.vistas[leccion.id]);
  useEffect(() => { progreso.abrir(leccion.id); }, [leccion.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const i = curso.lecciones.findIndex((l) => l.id === leccion.id);
  const siguienteDelCurso = curso.lecciones[i + 1];
  const siguienteCurso = cursos[cursos.findIndex((c) => c.id === curso.id) + 1];
  const siguiente = siguienteDelCurso ?? siguienteCurso?.lecciones[0] ?? null;
  const cursoAnterior = cursos[cursos.findIndex((c) => c.id === curso.id) - 1];
  const anterior = curso.lecciones[i - 1] ?? (cursoAnterior ? cursoAnterior.lecciones[cursoAnterior.lecciones.length - 1] : null);

  function avanzar() {
    if (!vista) progreso.marcarVista(leccion.id);
    if (siguiente) ir(siguiente.id);
  }

  return (
    <div className="vl-leccion" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <style>{`@media (min-width: 1100px) { .vl-leccion { display: grid !important; grid-template-columns: minmax(0, 2.2fr) minmax(300px, 1fr); gap: 24px !important; align-items: start; } .vl-leccion > button { grid-column: 1 / -1; } }`}</style>
      <button type="button" onClick={volver} style={{ alignSelf: 'flex-start', background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: NAVY, fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600 }}>{t('portal.formacion.volver')}</button>
      <Reproductor leccion={leccion} onProgreso={(f) => { if (f >= UMBRAL_VISTA) progreso.marcarVista(leccion.id); }} />
      <section style={tarjeta}>
        <div style={eyebrow}>{t('portal.formacion.curso_n', { n: curso.numero })} · {curso.titulo}</div>
        <h1 style={{ ...titulo(28), margin: '10px 0 6px' }}>{leccion.titulo}</h1>
        <p style={{ ...parrafo, fontSize: 14 }}>{formatoDuracion(leccion.duracion)}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 18 }}>
          {anterior && (
            <button type="button" onClick={() => ir(anterior.id)} style={botonSobreClaro}>{t('portal.formacion.anterior')}</button>
          )}
          {siguiente ? (
            <button type="button" onClick={avanzar} style={botonPrimario}>
              {vista ? t('portal.formacion.siguiente_modulo') : t('portal.formacion.marcar_y_seguir')} <IconoFlecha width={18} height={18} />
            </button>
          ) : (
            <button type="button" onClick={() => { if (!vista) progreso.marcarVista(leccion.id); }} style={vista ? botonContorno : botonPrimario}>
              {vista ? t('portal.formacion.completada') : t('portal.formacion.marcar_vista')}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}

function VistaCurso({ curso, progreso, volver, irALeccion }) {
  const { t } = useT();
  const p = progresoCurso(curso, progreso.vistas);
  const sig = curso.lecciones.find((l) => !progreso.vistas[l.id]) ?? curso.lecciones[0];

  return (
    <div style={{ maxWidth: 680, margin: '0 auto' }}>
      <button type="button" onClick={volver} style={{ alignSelf: 'flex-start', background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: NAVY, fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, marginBottom: 14 }}>{t('portal.formacion.volver')}</button>
      <div style={eyebrow}>{t('portal.formacion.curso_n', { n: curso.numero })}</div>
      <h1 style={{ ...titulo(30), margin: '8px 0 6px' }}>{curso.titulo}</h1>
      <p style={{ ...parrafo, marginBottom: 20 }}>{t('portal.formacion.modulos_n', { n: curso.lecciones.length })} · {formatoDuracion(duracionCurso(curso))}</p>

      <section style={{ ...tarjeta, display: 'flex', alignItems: 'center', gap: 18, marginBottom: 18 }} aria-label={t('portal.formacion.tu_progreso')}>
        <Anillo valor={p.porcentaje} />
        <div>
          <div style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY }}>{t('portal.formacion.vistas_de', { hechas: p.hechas, total: p.total })}</div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, marginTop: 2 }}>
            {p.completo ? t('portal.formacion.curso_completado') : t('portal.formacion.en_progreso')}
          </div>
        </div>
      </section>

      {sig && (
        <section style={{ background: heroFondo, color: PAPER, borderRadius: 0, padding: 18, marginBottom: 18, boxShadow: '0 8px 24px rgba(15,29,56,0.22)' }}>
          <div style={{ ...eyebrow, color: GOLD_REF_LT, marginBottom: 8 }}>
            {p.hechas > 0 ? t('portal.formacion.cta.continua') : t('portal.formacion.empieza_aqui')}
          </div>
          <button type="button" onClick={() => irALeccion(sig.id)} style={{
            all: 'unset', boxSizing: 'border-box', width: '100%', cursor: 'pointer',
            display: 'flex', gap: 14, alignItems: 'center',
          }}>
            <span style={{
              flex: '0 0 48px', height: 48, borderRadius: '50%', display: 'grid', placeItems: 'center',
              background: 'rgba(255,255,255,0.15)',
            }}>
              <IconoPlay width={22} height={22} />
            </span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: FONT_SLAB, fontSize: 19, fontWeight: 600, lineHeight: 1.2 }}>{sig.titulo}</div>
              <div style={{ fontFamily: FONT_BODY, fontSize: 12, opacity: 0.72, marginTop: 4 }}>{formatoDuracion(sig.duracion)}</div>
            </div>
          </button>
        </section>
      )}

      <div style={{ ...tarjeta, padding: 0, overflow: 'hidden' }}>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {curso.lecciones.map((l, idx) => {
            const vista = Boolean(progreso.vistas[l.id]);
            return (
              <li key={l.id} style={{ borderBottom: idx < curso.lecciones.length - 1 ? `1px solid ${LINE}` : 'none' }}>
                <button type="button" onClick={() => irALeccion(l.id)} style={{
                  all: 'unset', boxSizing: 'border-box', width: '100%', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: 12, padding: '14px 18px',
                }}>
                  <span style={{
                    flex: '0 0 28px', height: 28, borderRadius: '50%', display: 'grid', placeItems: 'center',
                    border: vista ? 'none' : `1.5px solid ${LINE}`,
                    background: vista ? GOLD_REF : 'transparent', color: vista ? '#fff' : NAVY,
                    fontFamily: FONT_SLAB, fontSize: 13, fontWeight: 700,
                  }}>
                    {vista ? <IconoCheck width={14} height={14} /> : idx + 1}
                  </span>
                  <span style={{ flex: 1, minWidth: 0, fontFamily: FONT_BODY, fontSize: 14.5, color: NAVY, fontWeight: vista ? 400 : 500 }}>
                    {l.titulo}
                  </span>
                  <span style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED }}>{formatoDuracion(l.duracion)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

function Portada({ src, alt = '', alto = 260, pos = 'center', brillo = false, escala }) {
  return (
    <div style={{ width: '100%', height: alto, overflow: 'hidden', position: 'relative' }}>
      <img src={src} alt={alt} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: pos, display: 'block', filter: brillo ? `brightness(${typeof brillo === 'number' ? brillo : 1.25})` : 'none', transform: escala ? `scale(${escala})` : undefined, transformOrigin: escala ? pos : undefined }} />
      <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, transparent 40%, rgba(15,29,56,0.45) 100%)' }} />
    </div>
  );
}

function CursoCard({ curso, vistas, portadas, brillo, posiciones, escalas, noBrillo, brilloMap }) {
  const { t } = useT();
  const p = progresoCurso(curso, vistas);
  const imgs = portadas || PORTADAS;
  const img = imgs[curso.numero] ?? img01;
  const posMap = posiciones || PORTADA_POS;
  const pos = posMap[curso.numero];
  const esc = escalas?.[curso.numero];
  const customBrillo = brilloMap?.[curso.numero];
  const useBrillo = customBrillo ?? (brillo && !noBrillo?.has(curso.numero));
  return (
    <section style={{ ...tarjeta, padding: 0, overflow: 'hidden' }}>
      <Link to={`/app/formacion/curso-${curso.numero}`} style={{ textDecoration: 'none', display: 'block', cursor: 'pointer' }}>
        <Portada src={img} pos={pos} brillo={useBrillo} escala={esc} />
        <div style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{
              flex: '0 0 36px', height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center',
              background: p.completo ? GOLD_REF : 'rgba(27,42,74,0.08)', color: NAVY, fontFamily: FONT_SLAB, fontSize: 17, fontWeight: 700,
            }}>
              {p.completo ? <IconoCheck width={18} height={18} /> : curso.numero}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: FONT_SLAB, fontSize: 19, fontWeight: 700, color: NAVY, lineHeight: 1.2 }}>{curso.titulo}</div>
              <div style={{ fontFamily: FONT_BODY, fontSize: 12.5, color: MUTED, marginTop: 3 }}>{t('portal.formacion.modulos_n', { n: curso.lecciones.length })} · {formatoDuracion(duracionCurso(curso))}</div>
            </div>
            <IconoFlecha style={{ color: MUTED, flex: '0 0 24px' }} />
          </div>
          <div style={{ ...barraFondo, marginTop: 14 }} aria-hidden><div style={{ width: `${p.porcentaje}%`, height: '100%', background: GOLD_REF_DK, borderRadius: 0, transition: 'width 500ms ease' }} /></div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED, marginTop: 6 }}>{t('portal.formacion.vistas_de', { hechas: p.hechas, total: p.total })}</div>
        </div>
      </Link>
    </section>
  );
}

// Títulos de los 7 cursos en el idioma del portal (i18n portal.formacion.cursos).
const tituloCurso = (t, n) => t(`portal.formacion.cursos.${n}`);

function CtaFormacion({ prog, cursoNum = 1, todosCompletos = false, ultimoCompletoNum = 0, siguienteCursoNum = 0, soloSueltos = false, cursosHechos = 0, sinCursos = false, camino = null, onCertificado = null }) {
  const { t } = useT();
  // Sin ningún curso comprado (solo la app): a ver la introducción del primero.
  if (sinCursos) {
    return (
      <Link to="/app/formacion/curso-1" style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'center', flex: 1, minWidth: 0 }}>
        <section style={{ background: heroFondo, borderRadius: 0, padding: '28px 24px 26px', display: 'flex', flexDirection: 'column', gap: 12, height: '100%', boxSizing: 'border-box', justifyContent: 'center' }}>
          <div style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: GOLD_REF_LT }}>{t('portal.formacion.eyebrow')}</div>
          <div style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 600, color: PAPER, lineHeight: 1.22 }}>{t('portal.formacion.cta.descubre_titulo')}</div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: 'rgba(255,255,255,0.80)', lineHeight: 1.5 }}>{t('portal.formacion.cta.descubre_texto')}</div>
        </section>
      </Link>
    );
  }
  // Con cursos sueltos, haber terminado los suyos NO es haber completado la formación: se dice cuántos de 7.
  if (todosCompletos && soloSueltos) {
    const faltan = 7 - cursosHechos;
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', flex: 1, minWidth: 0 }}>
        <section style={{ background: heroFondo, borderRadius: 0, padding: '28px 24px 26px', display: 'flex', flexDirection: 'column', gap: 12, height: '100%', boxSizing: 'border-box', justifyContent: 'center' }}>
          <div style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: GOLD_REF_LT }}>{t('portal.formacion.cta.tu_formacion')}</div>
          <div style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 600, color: PAPER, lineHeight: 1.22 }}>{t('portal.formacion.cta.completados_de', { n: cursosHechos })}</div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: 'rgba(255,255,255,0.80)', lineHeight: 1.5 }}>{faltan === 1 ? t('portal.formacion.cta.falta_uno') : t('portal.formacion.cta.faltan', { n: faltan })} {t('portal.formacion.cta.entra_cualquiera')}</div>
        </section>
      </div>
    );
  }
  if (todosCompletos) {
    return (
      <div style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'center', flex: 1, minWidth: 0 }}>
        <section style={{ background: heroFondo, borderRadius: 0, padding: '28px 24px 26px', display: 'flex', flexDirection: 'column', gap: 12, height: '100%', boxSizing: 'border-box', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 600, color: PAPER, lineHeight: 1.22 }}>{t('portal.formacion.cta.completada')}</div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 14.5, color: 'rgba(255,255,255,0.80)', lineHeight: 1.5 }}>{soloSueltos ? t('portal.formacion.cta.completada_sueltos') : t('portal.formacion.cta.completada_todos')}</div>
          {onCertificado && (
            <button type="button" onClick={onCertificado} style={{ alignSelf: 'flex-start', marginTop: 4, fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: PAPER, background: GOLD_REF, border: 'none', padding: '16px 28px', borderRadius: 0, cursor: 'pointer', whiteSpace: 'nowrap' }}>
              {t('portal.formacion.certificado.ver')} →
            </button>
          )}
        </section>
      </div>
    );
  }

  if (ultimoCompletoNum > 0 && !prog.completo && prog.hechos === 0) {
    return (
      <Link to={`/app/formacion/curso-${siguienteCursoNum || cursoNum}`} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'center', flex: 1, minWidth: 0 }}>
        <section style={{ background: heroFondo, borderRadius: 0, padding: '28px 24px 26px', display: 'flex', flexDirection: 'column', gap: 12, height: '100%', boxSizing: 'border-box', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
          <div style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: GOLD_REF_LT }}>{t('portal.formacion.curso_n', { n: ultimoCompletoNum })}</div>
          <div style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 600, color: PAPER, lineHeight: 1.22 }}>{t('portal.formacion.cta.curso_completado', { n: ultimoCompletoNum })}</div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 14.5, color: 'rgba(255,255,255,0.80)', lineHeight: 1.5 }}>{t('portal.formacion.cta.curso_completado_texto', { n: ultimoCompletoNum })}</div>
          <span style={{ alignSelf: 'flex-start', marginTop: 4, fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: PAPER, background: GOLD_REF, padding: '16px 28px', borderRadius: 0, display: 'inline-flex', alignItems: 'center', gap: 9 }}>
            {t('portal.formacion.cta.siguiente_curso')} →
          </span>
        </section>
      </Link>
    );
  }

  const empezado = prog.hechos > 0;
  const ctaTitulo = empezado ? t('portal.formacion.cta.continua') : t('portal.formacion.cta.comienza');
  const ctaTexto = empezado
    ? (prog.total - prog.hechos === 1 ? t('portal.formacion.cta.queda_un_modulo') : t('portal.formacion.cta.quedan_modulos', { n: prog.total - prog.hechos }))
    : t('portal.formacion.cta.comienza_texto');
  const ctaBoton = empezado ? t('portal.formacion.cta.continuar') : t('portal.formacion.cta.empezar');

  return (
    <Link to={`/app/formacion/curso-${cursoNum}`} style={{ textDecoration: 'none', display: 'flex', flexDirection: 'column', justifyContent: 'center', flex: 1, minWidth: 0 }}>
      <section style={{ background: heroFondo, borderRadius: 0, padding: '28px 24px 26px', display: 'flex', flexDirection: 'column', gap: 12, height: '100%', boxSizing: 'border-box', justifyContent: 'center', position: 'relative', overflow: 'hidden' }}>
        <div style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: GOLD_REF_LT }}>{t('portal.formacion.curso_n', { n: cursoNum })}</div>
        <div style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 600, color: PAPER, lineHeight: 1.22 }}>{ctaTitulo}</div>
        <div style={{ fontFamily: FONT_BODY, fontSize: 14.5, color: 'rgba(255,255,255,0.80)', lineHeight: 1.5 }}>{ctaTexto}</div>
        <span style={{ alignSelf: 'flex-start', marginTop: 4, fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: PAPER, background: GOLD_REF, padding: '16px 28px', borderRadius: 0, display: 'inline-flex', alignItems: 'center', gap: 9 }}>
          {ctaBoton} →
        </span>
      </section>
    </Link>
  );
}

/**
 * El camino de la formación (Álvaro, 26/27-nov): una bolita por curso unidas por una línea. Los cursos hechos, bolita
 * llena y línea entera; los que faltan, bolita vacía y línea apagada, para que se vea lo que queda. Para TODAS las
 * cuentas (transversal). hechos: [true, true, false, …] (los 7 cursos).
 *   · abajo: debajo del botón de la tarjeta azul («Empezar ahora» / «Continuar»).
 *   · claro: sobre la tarjeta blanca del progreso («N de M módulos»).
 */
// Vuelve (Álvaro, 30-nov tarde): encima del botón de la tarjeta azul (al final si la variante no tiene botón), en todas sus variantes y en los 4 idiomas.
// Animación (Álvaro, 5-dic): al entrar, el camino se va llenando despacio, curso a curso, hasta donde llegas. Cada curso
// llena su bolita (un aro que se cierra) y la línea hacia el siguiente según su avance; completo, la bolita queda dorada.
// progreso: 0..1 por curso. certificado: null (no se pinta) o true/false (formación completa).
const PASO_CAMINO = 450; // ms por curso
function CaminoCursos({ progreso, certificado = null }) {
  const { t } = useT();
  const [listo, setListo] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => setListo(true)); return () => cancelAnimationFrame(id); }, []);
  const quieto = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const tr = (prop, ms, i, extra = 0) => (quieto ? 'none' : `${prop} ${ms}ms ease ${i * PASO_CAMINO + extra}ms`);
  const n = progreso.filter((p) => p >= 1).length;
  const vacia = 'rgba(27,42,74,0.28)';
  const C = 2 * Math.PI * 9;
  const ultimo = progreso.length - 1;
  return (
    <div role="img" aria-label={t('portal.formacion.cta.completados_de', { n })} style={{ display: 'flex', alignItems: 'center', width: '100%' }}>
      {progreso.map((bruto, i) => {
        const p = listo ? Math.max(0, Math.min(1, bruto)) : 0;
        const hecho = p >= 1;
        const conLinea = i < ultimo || certificado !== null;
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', flex: conLinea ? '1 1 0' : '0 0 auto', minWidth: 0 }}>
            <span title={t('portal.formacion.curso_n', { n: i + 1 })} style={{
              position: 'relative', flex: '0 0 auto', width: 22, height: 22, borderRadius: '50%', display: 'grid', placeItems: 'center',
              background: hecho ? GOLD_REF : 'transparent', transition: tr('background-color', 250, i, PASO_CAMINO * 0.5),
              color: hecho ? '#fff' : MUTED, fontFamily: FONT_BODY, fontSize: 11, fontWeight: 700,
            }}>
              <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden style={{ position: 'absolute', inset: 0, transform: 'rotate(-90deg)' }}>
                <circle cx="11" cy="11" r="9" fill="none" stroke={vacia} strokeWidth="2" />
                <circle cx="11" cy="11" r="9" fill="none" stroke={GOLD_REF} strokeWidth="2" strokeDasharray={C}
                  strokeDashoffset={C * (1 - Math.min(1, p * 2))} style={{ transition: tr('stroke-dashoffset', PASO_CAMINO * 0.5, i) }} />
              </svg>
              <span style={{ position: 'relative' }}>{i + 1}</span>
            </span>
            {conLinea && (
              <span aria-hidden style={{ position: 'relative', flex: 1, height: 2, margin: '0 4px', backgroundImage: `linear-gradient(90deg, ${vacia} 50%, transparent 50%)`, backgroundSize: '6px 2px' }}>
                <span style={{ position: 'absolute', inset: 0, background: GOLD_REF, transformOrigin: 'left',
                  transform: `scaleX(${i < ultimo ? Math.max(0, p * 2 - 1) : (listo && certificado ? 1 : 0)})`,
                  transition: tr('transform', PASO_CAMINO * 0.5, i, PASO_CAMINO * 0.5) }} />
              </span>
            )}
          </div>
        );
      })}
      {/* Tras el curso 7, el certificado (Álvaro, 5-dic): dorado cuando la formación está completa. */}
      {certificado !== null && (
        <span title={t('portal.formacion.certificado.titulo_oficial')} style={{
          flex: '0 0 auto', width: 30, height: 30, borderRadius: '50%', boxSizing: 'border-box', display: 'grid', placeItems: 'center',
          background: listo && certificado ? GOLD_REF : 'transparent', border: `2px solid ${listo && certificado ? GOLD_REF : vacia}`, color: listo && certificado ? '#fff' : MUTED,
          transition: quieto ? 'none' : `background-color 300ms ease ${progreso.length * PASO_CAMINO}ms, border-color 300ms ease ${progreso.length * PASO_CAMINO}ms, color 300ms ease ${progreso.length * PASO_CAMINO}ms`,
        }}><IconoCertificado width={18} height={18} /></span>
      )}
    </div>
  );
}

function ModuloCursoCard({ cursoNum, titulo, completados, jsonData, portadas, brillo, posiciones, escalas, bloqueo }) {
  const { t } = useT();
  if (bloqueo?.motivo) {
    return <CursoBloqueadoCard cursoNum={cursoNum} titulo={titulo} img={(portadas || PORTADAS)[cursoNum] ?? img01} pos={(posiciones || PORTADA_POS)[cursoNum]} estado={bloqueo} />;
  }
  const pasos = pasosDelUsuario(jsonData, null);
  const prog = progresoModuloCards(pasos, completados);
  const imgs = portadas || PORTADAS;
  const img = imgs[cursoNum] ?? img01;
  const posMap = posiciones || PORTADA_POS;
  const pos = posMap[cursoNum];
  const esc = escalas?.[cursoNum];

  return (
    <section className="vl-curso-card" style={{ ...tarjeta, padding: 0, overflow: 'hidden', flex: 1, minWidth: 0 }}>
      <Link to={`/app/formacion/curso-${cursoNum}`} style={{ textDecoration: 'none', display: 'block', cursor: 'pointer' }}>
        <Portada src={img} pos={pos} brillo={brillo} escala={esc} />
        <div style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <span style={{
              flex: '0 0 36px', height: 36, borderRadius: '50%', display: 'grid', placeItems: 'center',
              background: prog.completo ? GOLD_REF : 'rgba(27,42,74,0.08)', color: prog.completo ? '#fff' : NAVY, fontFamily: FONT_SLAB, fontSize: 17, fontWeight: 700,
            }}>
              {prog.completo ? (
                <>
                  <span className="vl-curso-num">{cursoNum}</span>
                  <IconoCheck className="vl-curso-check" width={18} height={18} />
                </>
              ) : cursoNum}
            </span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontFamily: FONT_SLAB, fontSize: 19, fontWeight: 700, color: NAVY, lineHeight: 1.2 }}>{titulo}</div>
              <div style={{ fontFamily: FONT_BODY, fontSize: 12.5, color: MUTED, marginTop: 3 }}>{t('portal.formacion.modulos_de', { hechos: prog.hechos, total: prog.total })}</div>
            </div>
            <IconoFlecha style={{ color: MUTED, flex: '0 0 24px' }} />
          </div>
          <div style={{ ...barraFondo, marginTop: 14 }} aria-hidden><div style={{ width: `${prog.porcentaje}%`, height: '100%', background: GOLD_REF_DK, borderRadius: 0, transition: 'width 500ms ease' }} /></div>
        </div>
      </Link>
    </section>
  );
}

function Listado({ cursos: todosLosCursos, progreso, userId, abrirPlan }) {
  const { t } = useT();
  const cursos = todosLosCursos.filter((c) => c.numero !== 1 && c.numero !== 2 && c.numero !== 3 && c.numero !== 4 && c.numero !== 5 && c.numero !== 6 && c.numero !== 7);

  const c1Hook = useModuloProgreso(userId, 'curso1', 1);
  const c2Hook = useModuloProgreso(userId, 'curso2', 2);
  const c3Hook = useModuloProgreso(userId, 'curso3', 3);
  const c4Hook = useModuloProgreso(userId, 'curso4', 4);
  const c5Hook = useModuloProgreso(userId, 'curso5', 5);
  const c6Hook = useModuloProgreso(userId, 'curso6', 6);
  const c7Hook = useModuloProgreso(userId, 'curso7', 7);

  // Estructura de los 7 cursos (la de la base de datos; vacía mientras carga).
  const { cursos: indice } = useIndiceCursos();
  const [curso1Data, curso2Data, curso3Data, curso4Data, curso5Data, curso6Data, curso7Data] = indice;
  const c1Pasos = pasosDelUsuario(curso1Data, null);
  const c2Pasos = pasosDelUsuario(curso2Data, null);
  const c3Pasos = pasosDelUsuario(curso3Data, null);
  const c4Pasos = pasosDelUsuario(curso4Data, null);
  const c5Pasos = pasosDelUsuario(curso5Data, null);
  const c6Pasos = pasosDelUsuario(curso6Data, null);
  const c7Pasos = pasosDelUsuario(curso7Data, null);
  const c1Prog = progresoModuloCards(c1Pasos, c1Hook.completados);
  const c2Prog = progresoModuloCards(c2Pasos, c2Hook.completados);
  const c3Prog = progresoModuloCards(c3Pasos, c3Hook.completados);
  const c4Prog = progresoModuloCards(c4Pasos, c4Hook.completados);
  const c5Prog = progresoModuloCards(c5Pasos, c5Hook.completados);
  const c6Prog = progresoModuloCards(c6Pasos, c6Hook.completados);
  const c7Prog = progresoModuloCards(c7Pasos, c7Hook.completados);

  const allProgs = [
    { num: 1, prog: c1Prog, hook: c1Hook, data: curso1Data },
    { num: 2, prog: c2Prog, hook: c2Hook, data: curso2Data },
    { num: 3, prog: c3Prog, hook: c3Hook, data: curso3Data },
    { num: 4, prog: c4Prog, hook: c4Hook, data: curso4Data },
    { num: 5, prog: c5Prog, hook: c5Hook, data: curso5Data },
    { num: 6, prog: c6Prog, hook: c6Hook, data: curso6Data },
    { num: 7, prog: c7Prog, hook: c7Hook, data: curso7Data },
  ];
  // Cursos que la cuenta no puede abrir (no comprados, o aún cerrados por el calendario de su
  // organización): se pintan bloqueados y no cuentan para el progreso ni para «Continúa con…».
  const { bloqueado, estado: bloqueo } = useCursosBloqueados();
  // «¿Te gustaría colaborar con nosotros?» (Álvaro, 30-nov): debajo de los cursos, para quien aún no es colaborador.
  const { productos, listo: llavesListas } = useLlaves(userId);
  // Vencimiento de la formación completa (llave 'cursos'): solo para el botón «Renueva» (la etiqueta va en Mi formación
  // y en Mi cuenta › Pagos, Álvaro 5-dic: verla aquí cada día pesa).
  const venceFormacion = useVenceFormacion(userId);
  const renovar = puedeRenovar(diasHasta(venceFormacion));
  const verColabora = llavesListas && Array.isArray(productos) && !esColaborador(productos);
  const progsAbiertos = allProgs.filter(c => !bloqueado(c.num));
  const abiertos = progsAbiertos.length ? progsAbiertos : allProgs;
  // Solo la app, sin ningún curso: no hay «continúa con…», hay «descubre los cursos».
  const sinCursos = progsAbiertos.length === 0 && allProgs.every((c) => bloqueado(c.num) && bloqueo(c.num)?.motivo === 'compra');
  const activoCurso = abiertos.find(c => !c.prog.completo) ?? abiertos[0];
  const ultimoCompleto = [...abiertos].reverse().find(c => c.prog.completo);
  const todosCompletos = abiertos.every(c => c.prog.completo);
  const faltanCursos = abiertos.filter(c => !c.prog.completo).length;

  const resumenCursos = resumenGlobal(cursos, progreso.vistas);
  const totalLecciones = resumenCursos.total + abiertos.reduce((n, c) => n + c.prog.total, 0);
  const hechasLecciones = resumenCursos.hechas + abiertos.reduce((n, c) => n + c.prog.hechos, 0);
  const porcentaje = totalLecciones ? Math.round((hechasLecciones / totalLecciones) * 100) : 0;
  // Formación completa (los 7 cursos al 100 %): certificado. vl-dev-formacion-completa fuerza el estado para probarlo.
  let forzar = false; try { forzar = localStorage.getItem('vl-dev-formacion-completa') === '1'; } catch { /* nada */ }
  const completa = forzar || (todosCompletos && !sinCursos && abiertos.length === allProgs.length && porcentaje === 100);
  // ?encuesta=repetir: abre otra vez el aviso y la encuesta aunque ya esté respondida (para revisarla).
  const [paramsCert] = useSearchParams();
  const repetirEncuesta = paramsCert.get('encuesta') === 'repetir';
  const [verCert, setVerCert] = useState(repetirEncuesta);
  useEffect(() => {
    if (!completa || !userId) return;
    if (!forzar) fechaFinFormacion(userId);
    let visto = false; try { visto = Boolean(localStorage.getItem(claveCertificadoVisto(userId))); } catch { /* nada */ }
    if (!visto) setVerCert(true);
  }, [completa, userId]);

  return (
    <div className="vl-cols vl-cols-3">
      <style>{`
        .vl-curso-card { box-shadow: 0 4px 16px rgba(15,29,56,0.10); transition: transform 220ms ease, box-shadow 220ms ease; }
        .vl-curso-card:hover { transform: translateY(-5px); box-shadow: 0 12px 28px rgba(15,29,56,0.18); }
        .vl-curso-card .vl-curso-check { display: none; }
        .vl-curso-card:hover .vl-curso-check { display: block; }
        .vl-curso-card:hover .vl-curso-num { display: none; }
        @media (prefers-reduced-motion: reduce) { .vl-curso-card, .vl-curso-card:hover { transition: none; transform: none; } }
      `}</style>
      {/* Mi formación y Plan de crecimiento, fuera de la caja del progreso (Álvaro, 5-dic): a la derecha, alineados abajo con el subtítulo. */}
      <div className="vl-ancho" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
        <div>
          <div style={eyebrow}>{t('portal.formacion.eyebrow')}</div>
          <h1 style={{ ...titulo(32), margin: '8px 0 4px' }}>{t('portal.formacion.titulo')}</h1>
          <p style={{ ...parrafo, color: MUTED, margin: 0 }}>{t('portal.formacion.subtitulo')}</p>
        </div>
          {/* «Tus cuadernos» (los ejercicios de cada curso) y el «Plan de crecimiento personal» (los tests en los que te
            examinas; formacion/planCrecimiento.js). */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {[['cuadernos', t('portal.formacion.cuadernos')], ['crecimiento', t('portal.formacion.plan_crecimiento')]].map(([modo, texto]) => (
            <button key={modo} type="button" onClick={() => abrirPlan(modo)} style={{
              fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600,
              color: GOLD_REF_DK, background: 'none',
              border: `1.5px solid ${GOLD_REF}`, borderRadius: 0,
              padding: '10px 20px', cursor: 'pointer',
              whiteSpace: 'nowrap', letterSpacing: '0.02em',
              transition: 'border-color 200ms ease, color 200ms ease',
            }}>
              {texto}
            </button>
          ))}
          {/* Queda un mes o menos: «Renueva tu formación», directo al pago de la renovación (75 €). */}
          {renovar && (
            <Link to="/app/pago?producto=formacion-renovacion" style={{
              fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: '#fff', background: GOLD_REF_DK,
              border: `1.5px solid ${GOLD_REF_DK}`, borderRadius: 0, padding: '10px 20px', textDecoration: 'none',
              whiteSpace: 'nowrap', letterSpacing: '0.02em', display: 'inline-flex', alignItems: 'center',
            }}>
              {t('portal.formacion.vence.renovar')}
            </Link>
          )}
        </div>
      </div>

      <section className="vl-ancho" style={{ ...tarjeta, position: 'relative' }} aria-label={t('portal.formacion.tu_progreso')}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 18, flex: 1, minWidth: 0 }}>
            <div style={{ flex: '0 0 auto' }}><Anillo valor={porcentaje} /></div>
            {/* La línea de los 7 cursos va aquí (Álvaro, 5-dic), con en qué curso estás y cuántos quedan; los módulos, abajo en la tarjeta del curso. */}
            {/* Mensaje encima de la línea, los dos como un bloque centrado en vertical con el anillo (Álvaro, 5-dic). */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 240, flex: 1 }}>
              <div style={{ fontFamily: FONT_SLAB, fontSize: 19, fontWeight: 700, color: NAVY, lineHeight: 1.2 }}>
                {completa ? t('portal.formacion.certificado.completada') : todosCompletos ? t('portal.formacion.cta.completada')
                  : <>{t('portal.formacion.cta.estas_en_curso', { n: activoCurso.num })} · {faltanCursos === 1 ? t('portal.formacion.cta.falta_uno') : t('portal.formacion.cta.faltan', { n: faltanCursos })}</>}
              </div>
              <CaminoCursos progreso={allProgs.map((c) => (forzar ? 1 : (c.prog.total ? c.prog.hechos / c.prog.total : 0)))} certificado={completa} />
            </div>
          </div>
        </div>
      </section>

      <div className="vl-ancho" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 24 }}>
        <CtaFormacion prog={activoCurso.prog} cursoNum={activoCurso.num} todosCompletos={todosCompletos || completa} ultimoCompletoNum={ultimoCompleto ? ultimoCompleto.num : 0} siguienteCursoNum={activoCurso.num} soloSueltos={!completa && (abiertos.length < allProgs.length || sinCursos)} cursosHechos={progsAbiertos.filter((c) => c.prog.completo).length} sinCursos={sinCursos} camino={allProgs.map((c) => c.prog.completo)} onCertificado={completa ? () => setVerCert(true) : null} />
        {verCert && userId && <FlujoCertificado userId={userId} repetirEncuesta={repetirEncuesta} onCerrar={() => setVerCert(false)} />}
        <ModuloCursoCard cursoNum={1} titulo={tituloCurso(t, 1)} completados={c1Hook.completados} jsonData={curso1Data}
          portadas={PORTADAS_B} brillo posiciones={PORTADA_POS_B} escalas={PORTADA_ESCALA_B} bloqueo={bloqueo(1)} />
      </div>
      {allProgs.filter(c => c.num !== 1).map(c => (
        <ModuloCursoCard key={c.num} cursoNum={c.num} titulo={tituloCurso(t, c.num)} completados={c.hook.completados} jsonData={c.data}
          portadas={PORTADAS_B} brillo posiciones={PORTADA_POS_B} escalas={PORTADA_ESCALA_B} bloqueo={bloqueo(c.num)} />
      ))}
      {cursos.map((c) => (
        <CursoCard key={`b-${c.id}`} curso={c} vistas={progreso.vistas}
                   portadas={PORTADAS_B} brillo posiciones={PORTADA_POS_B} escalas={PORTADA_ESCALA_B} noBrillo={PORTADA_NOBRILLO_B} brilloMap={PORTADA_BRILLO_B} />
      ))}

      {/* «¿Te gustaría colaborar con nosotros?» debajo de los cursos (Álvaro, 30-nov tarde). */}
      {verColabora && <InvitacionColaborar />}

    </div>
  );
}

export default function Formacion() {
  const { t } = useT();
  const { user } = useOutletContext();
  const cat = useCatalogo();
  const progreso = useProgreso(user.id);
  const [params, setParams] = useSearchParams();
  const idLeccion = params.get('leccion');
  const idCurso = params.get('curso');
  const verPlan = params.get('plan');
  const abrirLeccion = (id) => setParams({ leccion: id });
  const abrirCurso = (id) => setParams({ curso: id });
  // ?plan=cuadernos → «Tus cuadernos»; ?plan=crecimiento → «Plan de crecimiento personal» (?plan=1, enlaces viejos: cuadernos).
  const abrirPlan = (modo = 'cuadernos') => setParams({ plan: modo });
  const volver = () => setParams({});
  const volverACurso = (cursoId) => setParams({ curso: cursoId });

  if (cat.cargando) {
    return <section style={tarjeta}><div style={eyebrow}>{t('portal.formacion.eyebrow')}</div><p style={{ ...parrafo, marginTop: 10 }}>{t('portal.formacion.cargando')}</p></section>;
  }
  if (cat.error) {
    return (
      <section style={tarjeta}>
        <div style={eyebrow}>{t('portal.formacion.eyebrow')}</div>
        <h1 style={{ ...titulo(26), margin: '10px 0 8px' }}>{t('portal.formacion.error_titulo')}</h1>
        <p style={{ ...parrafo, marginBottom: 16 }}>{t('portal.formacion.error_texto')}{cat.error?.detalle ? ` [${cat.error.detalle}]` : ''}</p>
        <button type="button" style={botonSobreClaro} onClick={cat.reintentar}>{t('portal.formacion.reintentar')}</button>
      </section>
    );
  }
  if (verPlan) return <PlanPersonal key={verPlan} userId={user.id} onVolver={volver} modo={verPlan === 'crecimiento' ? 'crecimiento' : 'cuadernos'} />;
  const encontrada = idLeccion ? buscarLeccion(cat.cursos, idLeccion) : null;
  if (encontrada) return <VistaLeccion cursos={cat.cursos} encontrada={encontrada} progreso={progreso} volver={() => volverACurso(encontrada.curso.id)} ir={abrirLeccion} />;
  if (idCurso) {
    const curso = cat.cursos.find((c) => c.id === idCurso);
    if (curso) return <VistaCurso curso={curso} progreso={progreso} volver={volver} irALeccion={abrirLeccion} />;
  }
  return <Listado cursos={cat.cursos} progreso={progreso} userId={user.id} abrirPlan={abrirPlan} />;
}
