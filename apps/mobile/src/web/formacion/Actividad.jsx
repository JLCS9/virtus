import { __tx, __txp } from '../app-i18n/frases.js';
// Componentes interactivos para las actividades entre vídeos del módulo.
// Quiz, Define, Desliza, Identifica — todos comparten el mismo shell (título + barra progreso).
import { Children, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { NAVY, MUTED, GOLD_REF, GOLD_REF_DK, GOLD_REF_LT, LINE, PAPER, FONT_SLAB, FONT_BODY, BEIGE, TEMP_COLORS, SUCCESS_BG, SUCCESS, SUCCESS_DK, ERROR_BG, ERROR, ERROR_DK, WARNING_BG, WARNING, WARNING_DK, barraFondo, eyebrow, tarjeta, tarjetaCentrada, botonContorno } from '../app/tokens';
import { IconoCheck } from '../app/Iconos';
import { supabase } from '../account/supabase';
import diagramaVirtudesES from './diagrama-virtudes.png';
import diagramaCOL from './diagrama-COL.png';
import diagramaMEL from './diagrama-MEL.png';
import diagramaSAN from './diagrama-SAN.png';
import diagramaFLE from './diagrama-FLE.png';
import diagramaTemperamentosImg from './diagrama-magnanimidad-temperamentos.jpg';
import ruedaTemperamentosES from './diagrama-temperamentos.webp';
// Diagramas con texto, por idioma (oficiales de Havard). Sin versión en un idioma → el español.
import diagramaVirtudesEN from './diagramas/diagrama-virtudes-en.webp';
import diagramaVirtudesFR from './diagramas/diagrama-virtudes-fr.webp';
import diagramaCOLen from './diagramas/diagrama-COL-en.webp';
import diagramaMELen from './diagramas/diagrama-MEL-en.webp';
import diagramaSANen from './diagramas/diagrama-SAN-en.webp';
import diagramaFLEen from './diagramas/diagrama-FLE-en.webp';
import diagramaCOLfr from './diagramas/diagrama-COL-fr.webp';
import diagramaMELfr from './diagramas/diagrama-MEL-fr.webp';
import diagramaSANfr from './diagramas/diagrama-SAN-fr.webp';
import diagramaFLEfr from './diagramas/diagrama-FLE-fr.webp';
import ruedaTemperamentosEN from './diagramas/rueda-temperamentos-en.webp';
import ruedaTemperamentosFR from './diagramas/rueda-temperamentos-fr.webp';
import piramideHumildadImg from './piramide-humildad.png';
import piramideLVCompletaImg from './piramide-lv-completa.png';
import retratoCOL from './assets/retrato-COL.jpg';
import retratoMEL from './assets/retrato-MEL.jpg';
import retratoSAN from './assets/retrato-SAN.jpg';
import retratoFLE from './assets/retrato-FLE.jpg';
import retratoTEMP from './assets/retrato-TEMP.jpg';
import retratoCaracter from './assets/retrato-caracter.jpg';
import retratoPrudencia from './assets/retrato-prudencia.jpg';
import retratoFortaleza from './assets/retrato-fortaleza.jpg';
import retratoDominio from './assets/retrato-dominio.jpg';
import retratoJusticia from './assets/retrato-justicia.jpg';
import retratoMagnanimidad from './assets/retrato-magnanimidad.jpg';
import piramidaImg from '../assets/piramida ES.webp';
import piramideViciosImg from './piramide-virtudes-vicios.png';
import piramideLVImg from './piramide-liderazgo-virtuoso.png';
import diagramaMotivacionImg from '../assets/formacion/c3-diagrama-motivacion.webp';
import { subirArriba } from './subirArriba.js';
import { etiquetaModulo } from './flujoModulo';
import { BotonesPaso } from './navPaso.jsx';
import { useT, tx, perezoso, idiomaActual } from '../i18n';
import diagramaHumildadTempImg from './diagrama-humildad-temperamentos.webp';
import { PREGUNTAS, TEMPS, NO_SE, GRUPOS as GRUPOS_PERSONA } from '../lib/personas';
import CHARACTER_TEST from '../data/character-test.json';
import CHARACTER_SUPPORT from '../data/character-support-text.json';
import { scoreCharacter } from '../lib/characterScoring';
import { useCursoCompleto } from './contenidoCursos';
import HEART_TEST from '../data/heart-test.json';
import HEART_SUPPORT from '../data/heart-support-text.json';
import { scoreHeart, HEART_DISORDER_CODES } from '../lib/heartScoring';
import { saveCharacterResultIfLoggedIn, saveHeartResultIfLoggedIn } from '../account/account';
import heartFaceR from '../assets/heart-disorder-R.webp';
import heartFaceVR from '../assets/heart-disorder-VR.webp';
import heartFaceVM from '../assets/heart-disorder-VM.webp';
import heartFaceVI from '../assets/heart-disorder-VI.webp';
import heartFaceVC from '../assets/heart-disorder-VC.webp';
import heartFaceSV from '../assets/heart-disorder-SV.webp';
import heartFaceSI from '../assets/heart-disorder-SI.webp';
import heartFaceSC from '../assets/heart-disorder-SC.webp';
import c5CuerpoAlmaImg from '../assets/formacion/c5-cuerpo-alma-espiritu-v2.webp';
import c5TrianguloImg from '../assets/formacion/c5-triangulo-blanco-v2.webp';
import c5RuedaImg from '../assets/formacion/c5-rueda-temperamentos-es.webp';
import c5RuedaEN from './diagramas/c5-rueda-temperamentos-en.webp';
import c5RuedaFR from './diagramas/c5-rueda-temperamentos-fr.webp';
import c5IdeologicoImg from '../assets/formacion/c5-ideologico-estatua.webp';
import img_piramide_lv_completa_en from './diagramas/piramide-lv-completa-en.webp';
import img_piramide_lv_completa_fr from './diagramas/piramide-lv-completa-fr.webp';
import img_piramide_virtudes_vicios_en from './diagramas/piramide-virtudes-vicios-en.webp';
import img_piramide_virtudes_vicios_fr from './diagramas/piramide-virtudes-vicios-fr.webp';
import img_magnanimidad_temperamentos_en from './diagramas/magnanimidad-temperamentos-en.webp';
import img_magnanimidad_temperamentos_fr from './diagramas/magnanimidad-temperamentos-fr.webp';
import img_piramide_humildad_en from './diagramas/piramide-humildad-en.webp';
import img_piramide_humildad_fr from './diagramas/piramide-humildad-fr.webp';
import img_humildad_temperamentos_en from './diagramas/humildad-temperamentos-en.webp';
import img_humildad_temperamentos_fr from './diagramas/humildad-temperamentos-fr.webp';
import img_motivacion_en from './diagramas/motivacion-en.webp';
import img_motivacion_fr from './diagramas/motivacion-fr.webp';
import img_c5_cuerpo_alma_espiritu_en from './diagramas/c5-cuerpo-alma-espiritu-en.webp';
import img_c5_cuerpo_alma_espiritu_fr from './diagramas/c5-cuerpo-alma-espiritu-fr.webp';
import img_c5_triangulo_blanco_en from './diagramas/c5-triangulo-blanco-en.webp';
import img_c5_triangulo_blanco_fr from './diagramas/c5-triangulo-blanco-fr.webp';
import faceP from '../assets/Pastorelle.webp';
import faceC from '../assets/Courage.webp';
import faceS from '../assets/Judith.webp';
import faceJ from '../assets/Judith.webp';
import faceM from '../assets/Paul.webp';
import faceH from '../assets/Jean.webp';

const DIAGRAMA_TEMP_ES = { COL: diagramaCOL, MEL: diagramaMEL, SAN: diagramaSAN, FLE: diagramaFLE };
const DIAGRAMA_TEMP_IDIOMA = {
  en: { COL: diagramaCOLen, MEL: diagramaMELen, SAN: diagramaSANen, FLE: diagramaFLEen },
  fr: { COL: diagramaCOLfr, MEL: diagramaMELfr, SAN: diagramaSANfr, FLE: diagramaFLEfr }
};
const DIAGRAMA_TEMP = perezoso(() => DIAGRAMA_TEMP_IDIOMA[idiomaActual()] ?? DIAGRAMA_TEMP_ES);
// Imágenes sueltas con texto: el diagrama de las virtudes y la rueda de los temperamentos.
const IMG_IDIOMA = perezoso(() => ({
  virtudes: { en: diagramaVirtudesEN, fr: diagramaVirtudesFR }[idiomaActual()] ?? diagramaVirtudesES,
  rueda: { en: ruedaTemperamentosEN, fr: ruedaTemperamentosFR }[idiomaActual()] ?? ruedaTemperamentosES
}));

const IconoLupa = () =>
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <circle cx="10.5" cy="10.5" r="7" /><path d="m21 21-5.2-5.2" />
  </svg>;

const TEMP_SUBTITULO = perezoso(() => ({ COL: tx('portal.ej.tempsubtitulo.la_accion'), MEL: tx('portal.ej.tempsubtitulo.las_ideas'), SAN: tx('portal.ej.tempsubtitulo.las_personas'), FLE: tx('portal.ej.tempsubtitulo.la_paz') }));
const RETRATO_TEMP = { COL: retratoCOL, MEL: retratoMEL, SAN: retratoSAN, FLE: retratoFLE };
// Retrato de cada concepto de «Definiciones». El contenido lo indica con `retrato` (un código que no
// depende del idioma); el nombre en español queda solo como respaldo para contenido sin marcar.
const RETRATO_CONCEPTO = { temperamento: retratoTEMP, COL: retratoCOL, MEL: retratoMEL, SAN: retratoSAN, FLE: retratoFLE, caracter: retratoCaracter, prudencia: retratoPrudencia, fortaleza: retratoFortaleza, dominio: retratoDominio, justicia: retratoJusticia, magnanimidad: retratoMagnanimidad };
const CONCEPTO_A_RETRATO = { 'Temperamento': retratoTEMP, 'Temperamento colérico': retratoCOL, 'Temperamento melancólico': retratoMEL, 'Temperamento sanguíneo': retratoSAN, 'Temperamento flemático': retratoFLE, 'Carácter': retratoCaracter, 'Prudencia': retratoPrudencia, 'Fortaleza': retratoFortaleza, 'Dominio de sí': retratoDominio, 'Justicia': retratoJusticia, 'Magnanimidad': retratoMagnanimidad };

const TEMP_NOMBRE = perezoso(() => ({ COL: tx('portal.ej.comun.colerico'), MEL: tx('portal.ej.comun.melancolico'), SAN: tx('portal.ej.comun.sanguineo'), FLE: tx('portal.ej.comun.flematico') }));

if (typeof document !== 'undefined' && !document.getElementById('autoguardado-css')) {
  const s = document.createElement('style');
  s.id = 'autoguardado-css';
  s.textContent = '@keyframes fadeInCheck{from{opacity:0;transform:scale(0.8)}to{opacity:1;transform:scale(1)}}@keyframes vlChipIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:translateY(0)}}.vl-chip-anim{animation:vlChipIn 450ms ease both}';
  document.head.appendChild(s);
}

// Cajas informativas: hasta 2 en columna; 3 o más se muestran en slider para no alargar la página.
function CajaInfo({ c }) {
  if (c.nodo) return c.nodo; // contenido propio (p. ej. ficha de temperamento con retrato)
  return (
    <div style={{ padding: '16px 18px', background: c.fondo, borderLeft: c.borde }}>
      <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color: c.colorEtiqueta, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{c.etiqueta}</div>
      <div style={{ fontFamily: FONT_BODY, fontSize: 17, color: c.color, lineHeight: 1.6 }}>{c.texto}</div>
    </div>);

}

function BloqueCajas({ cajas, slider = false }) {
  const lista = cajas.filter(Boolean);
  const [idx, setIdx] = useState(0);
  const refs = useRef([]);
  const [alto, setAlto] = useState(null);
  const actual = Math.min(idx, Math.max(0, lista.length - 1));
  useEffect(() => {
    const el = refs.current[actual];
    if (!el) return;
    const medir = () => setAlto(el.offsetHeight);
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [actual, lista.length]);
  if (lista.length === 0) return null;
  if (lista.length < (slider ? 2 : 3)) {
    return <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 20 }}>{lista.map((c, i) => <CajaInfo key={i} c={c} />)}</div>;
  }
  const flecha = (dir, disabled, onClick) =>
  <button type="button" onClick={onClick} disabled={disabled} aria-label={dir < 0 ? tx('portal.curso.anterior') : tx('portal.curso.siguiente')} style={{ background: 'none', border: 'none', padding: 4, cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.3 : 1 }}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={NAVY} strokeWidth="2"><polyline points={dir < 0 ? '15 18 9 12 15 6' : '9 18 15 12 9 6'} /></svg>
    </button>;

  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {lista.map((c, i) =>
          <button key={i} type="button" onClick={() => setIdx(i)} style={{
            fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, cursor: 'pointer', borderRadius: 20, padding: '6px 14px',
            border: `1px solid ${i === actual ? NAVY : LINE}`, background: i === actual ? NAVY : 'transparent', color: i === actual ? '#fff' : NAVY
          }}>{c.etiqueta}</button>
          )}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>{actual + 1}/{lista.length}</span>
          {flecha(-1, actual === 0, () => setIdx(actual - 1))}
          {flecha(1, actual === lista.length - 1, () => setIdx(actual + 1))}
        </div>
      </div>
      <div className="vl-slider-ventana" style={{ overflow: 'hidden', height: alto ?? 'auto', transition: 'height 350ms cubic-bezier(.4,0,.2,1)' }}>
        <div className="vl-slider-pista" style={{ display: 'flex', alignItems: 'flex-start', transform: `translateX(-${actual * 100}%)`, transition: 'transform 450ms cubic-bezier(.4,0,.2,1)' }}>
          {lista.map((c, i) =>
          <div key={i} ref={(el) => {refs.current[i] = el;}} aria-hidden={i !== actual || undefined} style={{ flex: '0 0 100%', minWidth: 0 }}>
              <CajaInfo c={c} />
            </div>
          )}
        </div>
      </div>
    </div>);

}

// Hueco invisible (antes de los botones) = enunciado más largo del ejercicio − enunciado actual.
// Así el texto va pegado a su respuesta y el botón no cambia de sitio entre preguntas.
// Con `nodos` se miden bloques completos (p. ej. título + preguntas guía) en lugar de textos sueltos.
function EspacioIgualado({ textos, actual, style, nodos }) {
  const ref = useRef(null);
  const [alturas, setAlturas] = useState([]);
  const clave = textos.join('\u0001');
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const medir = () => setAlturas([...el.children].map((c) => c.offsetHeight));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [clave]);
  const max = alturas.length ? Math.max(...alturas) : 0;
  const extra = Math.max(0, max - (alturas[actual] ?? max));
  return (
    <>
      <div ref={ref} aria-hidden style={{ position: 'absolute', left: 22, right: 22, top: 0, visibility: 'hidden', pointerEvents: 'none' }}>
        {nodos ? nodos.map((n, i) => <div key={i}>{n}</div>) : textos.map((t, i) => <p key={i} style={{ ...style, margin: 0 }}>{t}</p>)}
      </div>
      <div aria-hidden style={{ height: extra, flexShrink: 0 }} />
    </>);

}

// Fila de opciones (chips) que nunca deja una opción sola en una línea: reparte las opciones en el
// menor número de líneas con al menos dos en cada una. Si no puede, al menos la última lleva dos;
// si las opciones solo caben de una en una (pantalla muy estrecha), las deja como caigan.
// Se recalcula al cambiar el ancho o el contenido (p. ej. el ✓ de una opción marcada).
function repartoOpciones(anchos, gap, total) {
  const n = anchos.length;
  // Margen de seguridad: el navegador redondea anchos y no queremos rozar el borde.
  const cabe = (i, j) => anchos.slice(i, j).reduce((s, w) => s + w, 0) + gap * (j - i - 1) <= total - 4;
  const probar = (minimo) => {
    // mejor[i] = { filas, cortes } para colocar las opciones i..n-1
    const mejor = Array(n + 1).fill(null);
    mejor[n] = { filas: 0, cortes: [] };
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = n; j > i; j -= 1) {// de la línea más llena a la menos
        if (!cabe(i, j) || !mejor[j]) continue;
        if (j - i < minimo(j === n)) continue;
        const cand = { filas: mejor[j].filas + 1, cortes: j < n ? [j, ...mejor[j].cortes] : [] };
        if (!mejor[i] || cand.filas < mejor[i].filas) mejor[i] = cand;
      }
    }
    return mejor[0];
  };
  const r = probar(() => 2) || probar((ultima) => ultima ? 2 : 1);
  return r ? r.cortes : null;
}

function FilaOpciones({ children, gap = 12, style }) {
  const ref = useRef(null);
  const [cortes, setCortes] = useState(null);
  const [, setMedida] = useState(0);
  const items = Children.toArray(children);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const opciones = [...el.querySelectorAll(':scope > div > *')];
    if (opciones.length < 3) {if (cortes) setCortes(null);return;}
    // Ancho con decimales (offsetWidth redondea y una fila «justa» acababa partida).
    const anchos = opciones.map((o) => o.getBoundingClientRect().width);
    const nuevos = repartoOpciones(anchos, gap, el.getBoundingClientRect().width);
    if (JSON.stringify(nuevos) !== JSON.stringify(cortes)) setCortes(nuevos);
  });
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    let ancho = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (Math.abs(el.clientWidth - ancho) > 1) {ancho = el.clientWidth;setMedida((m) => m + 1);}
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // Cada línea es su propio bloque: así el hueco entre líneas es siempre el mismo.
  const limites = [0, ...(cortes || []), items.length];
  const filas = limites.slice(0, -1).map((desde, k) => items.slice(desde, limites[k + 1]));
  return (
    // Ocupa siempre todo el ancho: si se ajustara a su contenido, la medida se retroalimentaría.
    <div ref={ref} style={{ ...style, display: 'flex', flexDirection: 'column', gap, width: '100%', minWidth: 0, boxSizing: 'border-box' }}>
      {filas.map((fila, k) =>
      <div key={k} className="vl-fila-opciones" style={{ display: 'flex', flexWrap: 'wrap', gap }}>{fila}</div>
      )}
      {/* Las opciones no se encogen: así su ancho medido es el real. */}
      <style>{'.vl-fila-opciones > * { flex-shrink: 0; max-width: 100%; }'}</style>
    </div>);

}

// Sincroniza las respuestas a medias con la BD (vía onBorrador) y las recupera al volver.
function useBorrador({ valor, borrador, onBorrador, estaVacio, hidratar }) {
  const hidratado = useRef(false);
  const clave = JSON.stringify(valor);
  const ultimaEnviada = useRef(clave);
  useEffect(() => {
    if (hidratado.current || !borrador) return;
    hidratado.current = true;
    if (estaVacio()) hidratar(borrador);
  }, [borrador]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (clave === ultimaEnviada.current) return;
    ultimaEnviada.current = clave;
    onBorrador?.(valor);
  }, [clave]); // eslint-disable-line react-hooks/exhaustive-deps
}

function useAutoguardado(guardarFn, datos, delay = 500) {
  const [guardados, setGuardados] = useState({});
  const timerRef = useRef(null);
  const guardarRef = useRef(guardarFn);
  guardarRef.current = guardarFn;
  const datosRef = useRef(datos);
  datosRef.current = datos;
  const savedStrRef = useRef(JSON.stringify(datos));

  const datosStr = useMemo(() => JSON.stringify(datos), [datos]);

  useEffect(() => {
    if (datosStr === savedStrRef.current) return;
    let prev;
    try {prev = JSON.parse(savedStrRef.current);} catch {prev = null;}
    const cambiados = [];
    if (typeof datos === 'object' && datos !== null && !Array.isArray(datos)) {
      for (const k of Object.keys(datos)) {
        if (JSON.stringify(datos[k]) !== JSON.stringify(prev?.[k])) cambiados.push(k);
      }
    } else if (Array.isArray(datos)) {
      datos.forEach((v, i) => {if (v !== prev?.[i]) cambiados.push(String(i));});
    }
    if (cambiados.length === 0) return;
    cambiados.forEach((k) => setGuardados((g) => {const n = { ...g };delete n[k];return n;}));
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      guardarRef.current(datosRef.current);
      savedStrRef.current = JSON.stringify(datosRef.current);
      cambiados.forEach((k) => setGuardados((g) => ({ ...g, [k]: Date.now() })));
      timerRef.current = null;
    }, delay);
  }, [datosStr, delay]);

  useEffect(() => () => {if (timerRef.current) clearTimeout(timerRef.current);}, []);

  return guardados;
}

function CheckGuardado({ campo, guardados }) {
  const ts = guardados[campo];
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (!ts) {setVisible(false);return;}
    setVisible(true);
    const t = setTimeout(() => setVisible(false), 5000);
    return () => clearTimeout(t);
  }, [ts]);
  if (!visible) return null;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      fontFamily: FONT_BODY, fontSize: 12, color: MUTED, fontWeight: 600,
      animation: 'fadeInCheck 300ms ease forwards'
    }}>
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 7l3 3 5-5" stroke={MUTED} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
      {tx('portal.ej.checkguardado.guardado')}
    </span>);

}

// `accion` (opcional): enlace en la misma línea que el título, con su mismo estilo y subrayado.
export function Shell({ titulo, actual, total, children, accion }) {
  const pct = total > 0 ? Math.round(actual / total * 100) : 0;
  // Publica el alto de la cabecera (etiqueta, barra, «1 de N») en --vl-cab-shell: la caja de debajo
  // lo descuenta de su alto mínimo (ver .vl-split-contenido en AppShell).
  const raizRef = useRef(null);
  const cabRef = useRef(null);
  useLayoutEffect(() => {
    const cab = cabRef.current;const raiz = raizRef.current;
    if (!cab || !raiz) return undefined;
    const publicar = () => raiz.style.setProperty('--vl-cab-shell', `${cab.offsetHeight}px`);
    publicar();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(publicar);
    ro.observe(cab);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={raizRef} className="vl-shell">
      <div ref={cabRef} className="vl-shell-cab">
      {accion ?
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ ...eyebrow, fontSize: 13 }}>{titulo}</div>
          <button type="button" onClick={accion.onClick} style={{
            ...eyebrow, fontSize: 13, lineHeight: 'normal', background: 'none', border: 'none', padding: 0, cursor: 'pointer',
            textDecoration: 'underline', textDecorationThickness: 1, textUnderlineOffset: 2
          }}>{accion.texto}</button>
        </div> :

        <div style={{ ...eyebrow, fontSize: 13 }}>{titulo}</div>
        }
      <div style={{ ...barraFondo, margin: '12px 0 8px', height: 7 }}>
        <div style={{ height: '100%', width: `${pct}%`, background: GOLD_REF_DK, transition: 'width 400ms ease' }} />
      </div>
      <div className="vl-shell-cuenta" style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, paddingBottom: 28 }}>{actual} {tx('portal.ej.comun.de')} {total}</div>
      </div>
      {children}
    </div>);

}

function BotonOpcion({ texto, seleccionada, correcta, revelada, onClick }) {
  let bg = PAPER;
  let border = `1.5px solid ${LINE}`;
  let color = NAVY;
  if (revelada && correcta) {bg = SUCCESS_BG;border = `1.5px solid ${SUCCESS}`;color = SUCCESS_DK;} else
  if (revelada && seleccionada && !correcta) {bg = ERROR_BG;border = `1.5px solid ${ERROR}`;color = ERROR_DK;} else
  if (seleccionada) {bg = 'rgba(165,139,38,0.10)';border = `1.5px solid ${GOLD_REF}`;}

  return (
    <button type="button" onClick={onClick} disabled={revelada} style={{
      fontFamily: FONT_BODY, fontSize: 20, lineHeight: 1.55, color, background: bg,
      border, borderRadius: 0, padding: '20px 26px', cursor: revelada ? 'default' : 'pointer',
      width: '100%', textAlign: 'left', transition: 'all 150ms ease'
    }}>
      {texto}
    </button>);

}

/* ─── QUIZ ─── */

// Orden al azar (respuestas de una pregunta o preguntas de un cuestionario). Cada orden es igual de
// probable, para que no haya pistas por la posición; solo se evita repetir exactamente el orden del
// intento anterior (se recuerda en el navegador). «Todas las respuestas…» va siempre al final.
function shuffleIndices(n, opciones, clave, ultimaFija = false) {
  // La opción que va siempre la última («Todas las anteriores»…): la marca el contenido con `ultima_fija`
  // en la pregunta (la última del array). El texto es solo un respaldo para contenido sin marcar.
  const porTexto = opciones ? opciones.findIndex((o) => typeof o === 'string' && /^(Todas las|Todas son|All of|Toutes les|Toutes sont|Все )/i.test(o)) : -1;
  const todasIdx = ultimaFija ? n - 1 : porTexto;
  const base = Array.from({ length: n }, (_, i) => i).filter((i) => i !== todasIdx);
  let previo = null;
  try {previo = clave ? JSON.parse(localStorage.getItem(`vl-orden:${clave}`)) : null;} catch {}
  const barajar = () => {
    const a = [...base];
    for (let i = a.length - 1; i > 0; i--) {const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]];}
    if (todasIdx >= 0) a.push(todasIdx);
    return a;
  };
  const igual = (a) => Array.isArray(previo) && previo.length === a.length && a.every((v, k) => v === previo[k]);
  let orden = barajar();
  for (let intento = 0; intento < 20 && base.length >= 2 && igual(orden); intento++) orden = barajar();
  try {if (clave) localStorage.setItem(`vl-orden:${clave}`, JSON.stringify(orden));} catch {}
  return orden;
}

const CARATULA_TEXTOS = perezoso(() => ({
  quiz: { icono: '?', tipo: tx('portal.ej.comun.cuestionario'), desc: tx('portal.ej.caratulatextos.responde_a_unas_preguntas_para') },
  define: { icono: '✦', tipo: tx('portal.ej.comun.definiciones_y_conceptos'), desc: tx('portal.ej.caratulatextos.selecciona_todas_las_palabras_que') },
  desliza: { icono: '↔', tipo: tx('portal.ej.comun.identifica_temperamentos'), desc: tx('portal.ej.caratulatextos.lee_cada_escena_y_asocia') },
  identifica: { icono: '◉', tipo: tx('portal.ej.caratulatextos.diagrama_de_virtudes'), desc: tx('portal.ej.caratulatextos.reflexiona_sobre_las_virtudes_y') },
  test_profundo: { icono: '◇', tipo: tx('portal.ej.caratulatextos.autoexamen_profundo'), desc: tx('portal.ej.caratulatextos.reflexiona_con_sinceridad_sobre_estas') },
  retos_temperamento: { icono: '✶', tipo: tx('portal.ej.caratulatextos.los_retos_de_mi_temperamento'), desc: tx('portal.ej.caratulatextos.descubre_que_aspectos_de_las') },
  test_caracter: { icono: '◈', tipo: tx('portal.ej.comun.test_de_caracter'), desc: tx('portal.ej.caratulatextos.evalua_tu_nivel_actual_en') },
  test_corazon: { icono: '♡', tipo: tx('portal.ej.comun.test_del_corazon'), desc: tx('portal.ej.caratulatextos.evalua_la_libertad_de_tu') },
  reflexion_piramide: { icono: '△', tipo: tx('portal.ej.comun.reflexion'), desc: tx('portal.ej.caratulatextos.observa_el_diagrama_y_reflexiona') },
  temperamento_magnanimidad: { icono: '✶', tipo: tx('portal.ej.comun.tu_temperamento'), desc: tx('portal.ej.caratulatextos.descubre_como_tu_temperamento_puede') },
  armonia_temperamento: { icono: '✶', tipo: tx('portal.ej.caratulatextos.armonia_espiritual_y_temperamento'), desc: tx('portal.ej.caratulatextos.descubre_hacia_que_facultad_te') },
  circulo_personas: { icono: '?', tipo: tx('portal.ej.caratulatextos.conoces_a_alguien_asi'), desc: tx('portal.ej.caratulatextos.mientras_escuchabas_la_formacion_o') },
  objetivos_corazon: { icono: '♡', tipo: tx('portal.ej.caratulatextos.tu_perfil_del_corazon'), desc: tx('portal.ej.caratulatextos.proyecto_final_del_curso_a') },
  proyecto_mision: { icono: '✦', tipo: tx('portal.ej.caratulatextos.plan_para_descubrir_tu_mision'), desc: tx('portal.ej.caratulatextos.este_es_el_ejercicio_mas') }
}));

function Caratula({ paso, tipo, onEmpezar, modulo }) {
  const { t } = useT();
  const txt = CARATULA_TEXTOS[tipo] ?? { icono: '●', tipo: tx('portal.ej.comun.ejercicio'), desc: '' };
  const desc = paso.caratula_desc || txt.desc;
  return (
    <div>
      <div style={tarjetaCentrada}>
        <div style={{ textAlign: 'center', padding: '0 0 10px' }}>
          <span style={{
            display: 'inline-grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%',
            background: BEIGE, border: `2px solid ${GOLD_REF}`,
            fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: GOLD_REF_DK
          }}>{txt.icono}</span>
        </div>
        {modulo != null &&
        <div style={{ textAlign: 'center', marginTop: 16 }}>
            <div style={{ ...eyebrow, display: 'inline-block' }}>{etiquetaModulo(modulo, t)}</div>
          </div>
        }
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: NAVY, margin: '12px 0 14px', textAlign: 'center', lineHeight: 1.3, textWrap: 'balance' }}>
          {paso.caratula_titulo || txt.tipo}
        </h2>
        <div style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, lineHeight: 1.7, textAlign: 'center', maxWidth: 560, margin: '0 auto 8px', textWrap: 'pretty' }}>
          {desc.split('\n\n').map((p, i) =>
          <p key={i} style={{ margin: i === 0 ? 0 : '12px 0 0' }}>{p}</p>
          )}
        </div>
        {/* «Empezar» va en la caja del módulo, como el resto de botones (navPaso.jsx). */}
        <BotonesPaso style={{ display: 'flex', justifyContent: 'center', marginTop: 28, marginBottom: 0 }}>
          <button type="button" onClick={onEmpezar} style={{
            fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 48px', cursor: 'pointer'
          }}>
            {tx('portal.ej.caratula.empezar')}
          </button>
        </BotonesPaso>
      </div>
    </div>);

}

function Conclusion({ titulo, aciertos, total, onReintentar, onContinuar, nota, requiereAprobado }) {
  const pct = total > 0 ? Math.round(aciertos / total * 100) : 0;
  const perfecto = pct === 100;
  const bueno = pct >= 70;
  const aprobado = pct >= 70;
  const bloqueado = requiereAprobado && !aprobado;

  return (
    <div>
      <div style={tarjetaCentrada}>
        <div style={{ textAlign: 'center', padding: '0 0 8px' }}>
          <span style={{
            display: 'inline-grid', placeItems: 'center', width: 72, height: 72, borderRadius: '50%',
            background: perfecto ? SUCCESS_BG : bueno ? WARNING_BG : ERROR_BG,
            border: `2px solid ${perfecto ? SUCCESS : bueno ? WARNING : ERROR}`,
            fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700,
            color: perfecto ? SUCCESS_DK : bueno ? WARNING_DK : ERROR_DK
          }}>
            {pct}%
          </span>
        </div>
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '14px 0 8px', textAlign: 'center', lineHeight: 1.3 }}>
          {perfecto ? tx('portal.ej.conclusion.perfecto') : bueno ? tx('portal.ej.conclusion.buen_trabajo') : tx('portal.ej.conclusion.sigue_practicando')}
        </h2>
        <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, lineHeight: 1.6, textAlign: 'center', margin: '0 auto 6px', maxWidth: 480 }}>
          {tx('portal.ej.conclusion.has_acertado')} <strong style={{ color: NAVY }}>{aciertos} {tx('portal.ej.comun.de')} {total}</strong> {tx('portal.ej.conclusion.en')} {titulo}.
        </p>
        {bloqueado &&
        <p style={{ fontFamily: FONT_BODY, fontSize: 15, color: ERROR_DK, textAlign: 'center', margin: '8px 0 0', lineHeight: 1.5 }}>
            {tx('portal.ej.conclusion.necesitas_al_menos_un_70')}
          </p>
        }
        {!perfecto && !bloqueado &&
        <p style={{ fontFamily: FONT_BODY, fontSize: 15, color: MUTED, textAlign: 'center', margin: '8px 0 0', lineHeight: 1.5 }}>
            {tx('portal.ej.conclusion.puedes_volver_a_intentarlo_para')}
          </p>
        }
        {nota &&
        <p style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textAlign: 'center', margin: '8px 0 0', fontStyle: 'italic' }}>
            {nota}
          </p>
        }
        <div style={{ display: 'flex', justifyContent: 'center', gap: 14, marginTop: 28, marginBottom: 8, flexWrap: 'wrap' }}>
          {!perfecto &&
          <button type="button" onClick={onReintentar} style={{
            fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600, color: bloqueado ? '#fff' : NAVY,
            background: bloqueado ? GOLD_REF : BEIGE, border: bloqueado ? 'none' : `1.5px solid ${LINE}`, borderRadius: 0,
            padding: bloqueado ? '18px 40px' : '16px 32px', cursor: 'pointer'
          }}>
              {tx('portal.ej.conclusion.reintentar')}
            </button>
          }
          {!bloqueado &&
          <button type="button" onClick={onContinuar} style={{
            fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 48px', cursor: 'pointer'
          }}>
              {tx('portal.ej.comun.continuar')}
            </button>
          }
        </div>
      </div>
    </div>);

}

export function Quiz({ paso, onComplete, modulo }) {
  const { t } = useT();
  const { preguntas } = paso;
  const [fase, setFase] = useState('caratula');
  const [idx, setIdx] = useState(0);
  const [seleccion, setSeleccion] = useState(null);
  const [revelada, setRevelada] = useState(false);
  const [aciertos, setAciertos] = useState(0);
  const [verRueda, setVerRueda] = useState(false);
  const ordenRef = useRef({});
  const respuestasRef = useRef([]);
  // Las preguntas también salen en orden al azar en cada intento (para no aprenderse la secuencia).
  // `orden_fijo` en el paso: las preguntas dependen unas de otras y salen en su orden (las respuestas sí se barajan).
  const barajarPreguntas = () => paso.orden_fijo ? preguntas.map((_, i) => i) : shuffleIndices(preguntas.length, null, `${paso.id}:preguntas`);
  const [ordenPreguntas, setOrdenPreguntas] = useState(barajarPreguntas);

  if (fase === 'caratula') return <Caratula paso={paso} tipo="quiz" modulo={modulo} onEmpezar={() => setFase('ejercicio')} />;

  if (fase === 'conclusion') return <Conclusion
    titulo={tx('portal.ej.quiz.cuestionario')} aciertos={aciertos} total={preguntas.length} requiereAprobado
    onReintentar={() => {setFase('ejercicio');setIdx(0);setSeleccion(null);setRevelada(false);setAciertos(0);ordenRef.current = {};respuestasRef.current = [];setOrdenPreguntas(barajarPreguntas());}}
    onContinuar={() => onComplete({ aciertos, total: preguntas.length })} />;


  const preguntaIdx = ordenPreguntas[idx] ?? idx; // índice en el contenido
  const preg = preguntas[preguntaIdx];
  if (!ordenRef.current[idx]) ordenRef.current[idx] = shuffleIndices(preg.opciones.length, preg.opciones, `${paso.id}:${preguntaIdx}`, !!preg.ultima_fija);
  const orden = ordenRef.current[idx];

  function elegir(originalIdx) {
    if (revelada) return;
    setSeleccion(originalIdx);
    setRevelada(true);
    respuestasRef.current[idx] = originalIdx;
    if (originalIdx === preg.correcta) setAciertos((a) => a + 1);
  }

  function avanzar() {
    if (idx + 1 < preguntas.length) {
      const next = idx + 1;
      setIdx(next);
      const prev = respuestasRef.current[next];
      if (prev != null) {
        setSeleccion(prev);
        setRevelada(true);
      } else {
        setSeleccion(null);
        setRevelada(false);
      }
    } else {
      setFase('conclusion');
    }
  }

  function retroceder() {
    const prev = idx - 1;
    setIdx(prev);
    setSeleccion(respuestasRef.current[prev]);
    setRevelada(true);
  }

  return (
    <Shell titulo={tx('portal.ej.comun.cuestionario')} actual={idx + 1} total={preguntas.length}>
      <div className="vl-pag-pregunta vl-pag-pregunta--quiz" style={tarjeta}>
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, margin: '0 0 16px', lineHeight: 1.5 }}>
          {tx('portal.ej.quiz.responde_las_siguientes_preguntas_del')}
        </p>
        <p style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 ' + (preg.contexto ? '10px' : '24px'), lineHeight: 1.4 }}>
          {preg.texto}
        </p>
        {preg.contexto &&
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.55, margin: '0 0 24px', fontStyle: 'italic' }}>
            {preg.contexto}
          </p>
        }
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {orden.map((origIdx) =>
          <BotonOpcion key={origIdx} texto={preg.opciones[origIdx]} seleccionada={seleccion === origIdx}
          correcta={origIdx === preg.correcta} revelada={revelada} onClick={() => elegir(origIdx)} />
          )}
        </div>
        {preg.rueda &&
        <div style={{ marginTop: 20 }}>
            <button type="button" onClick={() => setVerRueda(true)} style={{
            background: 'none', border: 'none', padding: 0, cursor: 'pointer',
            fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
            display: 'flex', alignItems: 'center', gap: 5,
            textDecoration: 'underline', textUnderlineOffset: 3
          }}>
              <IconoLupa />
              {t('portal.curso.ver_rueda')}
            </button>
            {verRueda && <Lightbox transparente src={IMG_IDIOMA.rueda} alt={t('portal.curso.rueda')} onClose={() => setVerRueda(false)} />}
          </div>
        }
        {/* Los botones se ven siempre; «Siguiente» está desactivado hasta responder. */}
        {
        <BotonesPaso className="vl-pag-nav" style={{ marginTop: 22, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {idx > 0 ?
          <button type="button" onClick={retroceder} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY,
            background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
          }}>
                {tx('portal.ej.comun.anterior')}
              </button> :
          <span />}
            <button type="button" onClick={avanzar} disabled={!revelada} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
            background: revelada ? GOLD_REF : LINE, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: revelada ? 'pointer' : 'default'
          }}>
              {idx + 1 < preguntas.length ? tx('portal.ej.comun.siguiente') : tx('portal.ej.comun.completar')}
            </button>
          </BotonesPaso>
        }
      </div>
    </Shell>);

}

/* ─── DEFINE (word pools) ─── */

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {const j = Math.floor(Math.random() * (i + 1));[a[i], a[j]] = [a[j], a[i]];}
  return a;
}

export function Define({ paso, onComplete, modulo }) {
  const { conceptos } = paso;
  const totalPalabras = conceptos.reduce((sum, c) => sum + c.correctas.length, 0);
  const [fase, setFase] = useState('caratula');
  const [idx, setIdx] = useState(0);
  const [seleccionadas, setSeleccionadas] = useState(new Set());
  const [revelado, setRevelado] = useState(false);
  const [aciertos, setAciertos] = useState(0);
  const poolRef = useRef(null);
  const historialRef = useRef([]);
  const [viendo, setViendo] = useState(null);

  if (fase === 'caratula') return <Caratula paso={paso} tipo="define" modulo={modulo} onEmpezar={() => setFase('ejercicio')} />;

  if (fase === 'conclusion') return <Conclusion
    titulo={tx('portal.ej.define.definiciones')} aciertos={aciertos} total={totalPalabras} requiereAprobado
    nota={tx('portal.ej.define.para_conseguir_la_maxima_puntuacion')}
    onReintentar={() => {setFase('ejercicio');setIdx(0);setSeleccionadas(new Set());setRevelado(false);setAciertos(0);poolRef.current = null;historialRef.current = [];setViendo(null);}}
    onContinuar={() => onComplete({ aciertos, total: totalPalabras })} />;


  if (viendo !== null) {
    const h = historialRef.current[viendo];
    const cpt = conceptos[viendo];
    const correctasH = new Set(cpt.correctas);
    const bien = [...h.seleccionadas].filter((p) => correctasH.has(p)).length;
    const mal = [...h.seleccionadas].filter((p) => !correctasH.has(p)).length;
    const perfecto = bien === cpt.correctas.length && mal === 0;
    const faltantesH = cpt.correctas.filter((p) => !h.seleccionadas.has(p));
    return (
      <Shell titulo={tx('portal.ej.comun.definiciones_y_conceptos')} actual={viendo + 1} total={conceptos.length}>
        <div style={tarjeta}>
          <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: MUTED, margin: '0 0 4px' }}>
            {tx('portal.ej.define.selecciona_todas_las_palabras_que')}
          </p>
          <p style={{ fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: NAVY, margin: '0 0 22px' }}>
            {cpt.concepto}
          </p>
          <FilaOpciones>
            {h.pool.map((p) => {
              const sel = h.seleccionadas.has(p);
              const esCorrecta = correctasH.has(p);
              let bg = BEIGE;let border = `1.5px solid ${LINE}`;let color = NAVY;
              if (esCorrecta && sel) {bg = SUCCESS_BG;border = `1.5px solid ${SUCCESS}`;color = SUCCESS_DK;} else
              if (esCorrecta && !sel) {bg = WARNING_BG;border = `1.5px dashed ${WARNING}`;color = WARNING_DK;} else
              if (sel && !esCorrecta) {bg = ERROR_BG;border = `1.5px solid ${ERROR}`;color = ERROR_DK;}
              return (
                <button key={p} type="button" disabled style={{
                  fontFamily: FONT_BODY, fontSize: 20, fontWeight: 500, color, background: bg,
                  border, borderRadius: 0, padding: '14px 22px', cursor: 'default', transition: 'all 150ms ease'
                }}>{p}</button>);

            })}
          </FilaOpciones>
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, margin: '18px 0 8px', color: perfecto ? SUCCESS_DK : WARNING_DK }}>
            {perfecto ? tx('portal.ej.define.correcto') : faltantesH.length > 0 ?
            <>{tx('portal.ej.define.te_ha_faltado')} <strong>{faltantesH.join(', ')}</strong>.</> :
            tx('portal.ej.define.has_marcado_alguna_palabra_de')}
          </p>
          {cpt.definicion &&
          <div style={{ padding: '16px 20px', background: BEIGE, borderLeft: `3px solid ${GOLD_REF}`, lineHeight: 1.6 }}>
              <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{tx('portal.ej.define.definicion')}</div>
              <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: NAVY, margin: 0 }}><strong>{cpt.concepto}{tx('portal.ej.comun.dos_puntos')}</strong> {cpt.definicion}</p>
            </div>
          }
          <BotonesPaso style={{ marginTop: 22, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {viendo > 0 ?
            <button type="button" onClick={() => setViendo(viendo - 1)} style={{
              background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer',
              fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY
            }}>{tx('portal.ej.comun.anterior')}</button> :
            <span />}
            <button type="button" onClick={() => setViendo(null)} style={{
              fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
              background: GOLD_REF, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
            }}>
              {tx('portal.ej.define.volver_a_la_pregunta_actual')}
            </button>
          </BotonesPaso>
        </div>
      </Shell>);

  }

  const concepto = conceptos[idx];
  if (!poolRef.current || poolRef.current._idx !== idx) {
    poolRef.current = shuffle([...concepto.correctas, ...concepto.distractores]);
    poolRef.current._idx = idx;
  }
  const pool = poolRef.current;
  const correctasSet = new Set(concepto.correctas);

  function toggle(palabra) {
    if (revelado) return;
    setSeleccionadas((prev) => {
      const next = new Set(prev);
      next.has(palabra) ? next.delete(palabra) : next.add(palabra);
      return next;
    });
  }

  function comprobar() {
    setRevelado(true);
    const bien = [...seleccionadas].filter((p) => correctasSet.has(p)).length;
    const mal = [...seleccionadas].filter((p) => !correctasSet.has(p)).length;
    setAciertos((a) => a + Math.max(0, bien - mal));
    historialRef.current[idx] = { seleccionadas: new Set(seleccionadas), pool: [...pool] };
  }

  function avanzar() {
    if (idx + 1 < conceptos.length) {
      setIdx((i) => i + 1);
      setSeleccionadas(new Set());
      setRevelado(false);
      poolRef.current = null;
    } else {
      setFase('conclusion');
    }
  }

  const feedbackActual = revelado ? (() => {
    const bien = [...seleccionadas].filter((p) => correctasSet.has(p)).length;
    const mal = [...seleccionadas].filter((p) => !correctasSet.has(p)).length;
    const perfecto = bien === concepto.correctas.length && mal === 0;
    const faltantes = concepto.correctas.filter((p) => !seleccionadas.has(p));
    const erroneas = [...seleccionadas].filter((p) => !correctasSet.has(p));
    return { perfecto, faltantes, erroneas };
  })() : null;

  return (
    <Shell titulo={tx('portal.ej.comun.definiciones_y_conceptos')} actual={idx + 1} total={conceptos.length}>
      <div style={tarjeta}>
        {(() => {
          const ret = RETRATO_CONCEPTO[concepto.retrato] ?? CONCEPTO_A_RETRATO[concepto.concepto];
          return (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'clamp(14px, 4vw, 22px)', alignItems: 'center', marginBottom: 22 }}>
              {ret && <img src={ret} alt={concepto.concepto} style={{ width: 'clamp(96px, 28vw, 150px)', height: 'clamp(96px, 28vw, 150px)', objectFit: 'cover', mixBlendMode: 'multiply', flexShrink: 0, borderRadius: 6 }} />}
              <div style={{ flex: '1 1 160px', minWidth: 0 }}>
                <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: MUTED, margin: '0 0 4px' }}>
                  {tx('portal.ej.define.selecciona_todas_las_palabras_que')}
                </p>
                <p style={{ fontFamily: FONT_SLAB, fontSize: 'clamp(22px, 6vw, 28px)', fontWeight: 700, color: NAVY, margin: 0, overflowWrap: 'anywhere' }}>
                  {concepto.concepto}
                </p>
              </div>
            </div>);

        })()}
        <FilaOpciones>
          {pool.map((p) => {
            const sel = seleccionadas.has(p);
            const esCorrecta = correctasSet.has(p);
            // Marcada: azul marino con letra blanca y ✓, para que se distinga a simple vista.
            let bg = sel ? NAVY : BEIGE;
            let border = sel ? `1.5px solid ${NAVY}` : `1.5px solid ${LINE}`;
            let color = sel ? '#fff' : NAVY;
            if (revelado && esCorrecta && sel) {bg = SUCCESS_BG;border = `1.5px solid ${SUCCESS}`;color = SUCCESS_DK;} else
            if (revelado && esCorrecta && !sel) {bg = WARNING_BG;border = `1.5px dashed ${WARNING}`;color = WARNING_DK;} else
            if (revelado && sel && !esCorrecta) {bg = ERROR_BG;border = `1.5px solid ${ERROR}`;color = ERROR_DK;}
            return (
              <button key={p} type="button" onClick={() => toggle(p)} disabled={revelado} style={{
                fontFamily: FONT_BODY, fontSize: 20, fontWeight: 500, color, background: bg,
                border, borderRadius: 0, padding: '14px 22px', cursor: revelado ? 'default' : 'pointer',
                transition: 'all 150ms ease',
                boxShadow: sel && !revelado ? '0 4px 12px rgba(15,29,56,0.22)' : 'none'
              }}>
                {sel && !revelado && <span aria-hidden style={{ marginRight: 8 }}>✓</span>}
                {p}
              </button>);

          })}
        </FilaOpciones>
        {feedbackActual &&
        <div style={{ margin: '18px 0 8px' }}>
            <p style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, margin: '0 0 6px', color: feedbackActual.perfecto ? SUCCESS_DK : WARNING_DK }}>
              {feedbackActual.perfecto ? tx('portal.ej.define.correcto') : feedbackActual.faltantes.length > 0 ?
            <>{tx('portal.ej.define.te_ha_faltado')} <strong>{feedbackActual.faltantes.join(', ')}</strong>.</> :
            null}
            </p>
            {feedbackActual.erroneas.length > 0 &&
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, margin: 0, color: ERROR_DK }}>
                {tx('portal.ej.define.te_has_equivocado_en')} {feedbackActual.erroneas.map((e, i) =>
            <span key={e}>{i > 0 && ', '}<strong>{e}</strong></span>
            )}
                {' — '}{tx('portal.ej.define.no')} {feedbackActual.erroneas.length === 1 ? tx('portal.ej.define.es_una_definicion') : tx('portal.ej.define.son_definiciones')} {tx('portal.ej.define.de_concepto')} {concepto.concepto}.
              </p>
          }
          </div>
        }
        {revelado && concepto.definicion &&
        <div style={{ padding: '16px 20px', background: BEIGE, borderLeft: `3px solid ${GOLD_REF}`, lineHeight: 1.6, marginTop: 14 }}>
            <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{tx('portal.ej.define.definicion')}</div>
            <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: NAVY, margin: 0 }}><strong>{concepto.concepto}{tx('portal.ej.comun.dos_puntos')}</strong> {concepto.definicion}</p>
          </div>
        }
        {!revelado &&
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, margin: '22px 0 0', fontStyle: 'italic' }}>
            {tx('portal.ej.define.para_conseguir_la_maxima_puntuacion_2')}
          </p>
        }
        <BotonesPaso style={{ marginTop: 22, display: 'flex', justifyContent: revelado ? 'space-between' : 'flex-end', alignItems: 'center', gap: 16 }}>
          {revelado && idx > 0 ?
          <button type="button" onClick={() => setViendo(idx - 1)} style={{
            background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer',
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY
          }}>{tx('portal.ej.comun.anterior')}</button> :
          revelado ? <span /> : null}
          {!revelado &&
          <button type="button" onClick={comprobar} disabled={seleccionadas.size === 0} style={{
            fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
            background: seleccionadas.size > 0 ? GOLD_REF : LINE, border: 'none', borderRadius: 0,
            padding: '17px 38px', cursor: seleccionadas.size > 0 ? 'pointer' : 'default',
            flexShrink: 0
          }}>
              {tx('portal.ej.define.comprobar')}
            </button>
          }
          {revelado &&
          <button type="button" onClick={avanzar} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
          }}>
              {idx + 1 < conceptos.length ? tx('portal.ej.comun.siguiente') : tx('portal.ej.comun.completar')}
            </button>
          }
        </BotonesPaso>
      </div>
    </Shell>);

}

/* ─── DESLIZA (swipe) ─── */

export function Desliza({ paso, onComplete, modulo }) {
  const { escenas } = paso;
  const [fase, setFase] = useState('caratula');
  const [idx, setIdx] = useState(0);
  const [seleccion, setSeleccion] = useState(null);
  const [revelada, setRevelada] = useState(false);
  const [aciertos, setAciertos] = useState(0);
  const [ordenEscenas] = useState(() => escenas.map((e) => shuffle([...e.opciones])));
  // Las escenas salen en orden al azar en cada intento (en el contenido van por temperamento).
  const barajarEscenas = () => shuffleIndices(escenas.length, null, `${paso.id}:escenas`);
  const [ordenCasos, setOrdenCasos] = useState(barajarEscenas);

  if (fase === 'caratula') return <Caratula paso={paso} tipo="desliza" modulo={modulo} onEmpezar={() => setFase('ejercicio')} />;

  if (fase === 'conclusion') return <Conclusion
    titulo={paso.titulo} aciertos={aciertos} total={escenas.length}
    onReintentar={() => {setFase('ejercicio');setIdx(0);setSeleccion(null);setRevelada(false);setAciertos(0);setOrdenCasos(barajarEscenas());}}
    onContinuar={() => onComplete({ aciertos, total: escenas.length })} />;


  const escenaIdx = ordenCasos[idx] ?? idx; // índice en el contenido
  const escena = escenas[escenaIdx];

  function elegir(temp) {
    if (revelada) return;
    setSeleccion(temp);
    setRevelada(true);
    if (temp === escena.respuesta) setAciertos((a) => a + 1);
  }

  function avanzar() {
    if (idx + 1 < escenas.length) {
      setIdx((i) => i + 1);
      setSeleccion(null);
      setRevelada(false);
    } else {
      setFase('conclusion');
    }
  }

  return (
    <Shell titulo={tx('portal.ej.comun.identifica_temperamentos')} actual={idx + 1} total={escenas.length}>
      <div className="vl-pag" style={{ ...tarjeta, position: 'relative' }}>
        <p style={{ fontFamily: FONT_BODY, fontSize: 22, color: NAVY, lineHeight: 1.6, margin: '0 0 24px', fontStyle: 'italic' }}>
          {tx('portal.ej.comun.comilla_abre')}{escena.texto}{tx('portal.ej.comun.comilla_cierra')}
        </p>
        <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: MUTED, margin: '0 0 16px' }}>
          {tx('portal.ej.desliza.que_temperamento_describe_esta_escena')}
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
          {ordenEscenas[escenaIdx].map((t) => {
            const sel = seleccion === t;
            const esCorrecto = t === escena.respuesta;
            let bg = BEIGE;
            let borderColor = LINE;
            let color = NAVY;
            if (revelada && esCorrecto) {bg = SUCCESS_BG;borderColor = SUCCESS;color = SUCCESS_DK;} else
            if (revelada && sel && !esCorrecto) {bg = ERROR_BG;borderColor = ERROR;color = ERROR_DK;} else
            if (sel) {bg = 'rgba(165,139,38,0.10)';borderColor = GOLD_REF;}
            return (
              <button key={t} type="button" onClick={() => elegir(t)} disabled={revelada} style={{
                fontFamily: FONT_SLAB, fontSize: 'clamp(17px, 4.6vw, 22px)', fontWeight: 700, color, background: bg,
                borderTop: `1.5px solid ${borderColor}`, borderRight: `1.5px solid ${borderColor}`,
                borderBottom: `1.5px solid ${borderColor}`, borderLeft: `4px solid ${TEMP_COLORS[t] ?? LINE}`,
                borderRadius: 0, padding: 'clamp(16px, 4vw, 24px) clamp(8px, 3vw, 20px)', minWidth: 0, overflowWrap: 'anywhere', cursor: revelada ? 'default' : 'pointer',
                textAlign: 'center', transition: 'all 150ms ease'
              }}>
                {TEMP_NOMBRE[t]}
              </button>);

          })}
        </div>
        {/* Escena más larga reservada: el botón no se mueve entre escenas; siempre visible, activo tras responder. */}
        <EspacioIgualado textos={escenas.map((e) => `${tx('portal.ej.comun.comilla_abre')}${e.texto}${tx('portal.ej.comun.comilla_cierra')}`)} actual={idx} style={{ fontFamily: FONT_BODY, fontSize: 22, lineHeight: 1.6, fontStyle: 'italic' }} />
        <BotonesPaso style={{ marginTop: 'auto', paddingTop: 24, display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" onClick={avanzar} disabled={!revelada} style={{
            ...ESTILO_BTN_SIG, background: revelada ? GOLD_REF : LINE, cursor: revelada ? 'pointer' : 'default'
          }}>
            {idx + 1 < escenas.length ? tx('portal.ej.comun.siguiente') : tx('portal.ej.comun.completar')}
          </button>
        </BotonesPaso>
      </div>
    </Shell>);

}

/* ─── IDENTIFICA (diagrama + reflexión virtudes) ─── */

// `transparente`: imágenes sin fondo (p. ej. la rueda de los temperamentos). Se ven más pequeñas,
// sin recuadro blanco ni sombra, y con «Cerrar» siempre a la vista.
export function Lightbox({ src, alt, onClose, transparente = false }) {
  const [zoomed, setZoomed] = useState(false);
  // Varias imágenes (src es una lista): se ven juntas, una al lado de otra (una debajo de otra en móvil).
  if (Array.isArray(src) && src.length > 1) {
    return createPortal(
      <div style={{ position: 'fixed', inset: 0, zIndex: 9999, background: 'rgba(15,29,56,0.78)', overflowY: 'auto', display: 'grid', placeItems: 'center', padding: '56px 16px 24px', boxSizing: 'border-box' }}
      onClick={(e) => {if (e.target === e.currentTarget) onClose();}}>
        <button type="button" onClick={onClose} aria-label={tx('portal.curso.cerrar')} style={{
          position: 'fixed', top: 12, right: 16, background: NAVY, border: 'none', borderRadius: 0,
          fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: PAPER, cursor: 'pointer', padding: '8px 16px',
          lineHeight: 1, letterSpacing: '0.06em', textTransform: 'uppercase', zIndex: 10000
        }}>{tx('portal.curso.cerrar')}</button>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 16, maxWidth: 'min(1500px, 100%)' }}
        onClick={(e) => {if (e.target === e.currentTarget) onClose();}}>
          {src.map((una, i) =>
          <img key={i} src={una} alt={alt} style={{ flex: '1 1 420px', minWidth: 0, maxWidth: '100%', maxHeight: '82vh', objectFit: 'contain', background: '#fff', display: 'block' }} />
          )}
        </div>
      </div>,
      document.body
    );
  }
  if (Array.isArray(src)) src = src[0];

  return createPortal(
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      display: 'grid', placeItems: 'center',
      background: zoomed ? 'rgba(15,29,56,0.92)' : 'rgba(15,29,56,0.55)',
      transition: 'background 300ms ease'
    }} onClick={(e) => {if (e.target === e.currentTarget) {zoomed ? setZoomed(false) : onClose();}}}>
      <div style={{
        position: 'relative',
        maxWidth: zoomed ? '98vw' : 'min(1400px, 95vw)',
        maxHeight: zoomed ? '98vh' : '95vh',
        overflow: zoomed ? 'auto' : 'visible',
        transition: 'max-width 300ms ease, max-height 300ms ease',
        ...(transparente && !zoomed ? { width: 'fit-content' } : {})
      }}>
        <button type="button" onClick={onClose} aria-label={tx('portal.ej.lightbox.cerrar')} style={{
          position: zoomed ? 'fixed' : 'absolute', top: zoomed ? 12 : -44, right: zoomed ? 16 : 0,
          background: zoomed ? NAVY : 'none', border: 'none', borderRadius: 0,
          fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: PAPER,
          cursor: 'pointer', padding: '8px 16px', lineHeight: 1, letterSpacing: '0.06em',
          textTransform: 'uppercase', zIndex: 10000
        }}>{tx('portal.ej.lightbox.cerrar')}</button>
        <img src={src} alt={alt} onClick={() => setZoomed(!zoomed)} style={{
          width: zoomed ? 'max(1600px, 95vw)' : '100%',
          maxWidth: zoomed ? 'none' : '100%',
          maxHeight: zoomed ? 'none' : '95vh',
          display: 'block', cursor: zoomed ? 'zoom-out' : 'zoom-in',
          boxShadow: zoomed || transparente ? 'none' : '0 12px 40px rgba(15,29,56,0.30)',
          transition: 'width 300ms ease',
          background: transparente ? 'transparent' : '#fff',
          ...(transparente && !zoomed ? { width: 'auto', maxHeight: 'min(70vh, 640px)', maxWidth: '90vw' } : {})
        }} />
      </div>
    </div>,
    document.body
  );
}

export function Identifica({ paso, onComplete, modulo, guardado, borrador, onBorrador }) {
  const { t } = useT();
  const { virtudes, enunciado, enunciadoCorto } = paso;
  const total = virtudes.length + 1;
  const [fase, setFase] = useState('caratula');
  const [slide, setSlide] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  // Recupera lo ya contestado (guardado completo) para poder repasarlo y editarlo.
  const [respuestas, setRespuestas] = useState(() =>
  virtudes.map((v, i) => {
    const g = guardado?.respuestas?.[i];
    if (!g) return { facil: null, ejemploFacil: '', ejemploDificil: '' };
    return { facil: g.facil === v.pasivo ? 'pasivo' : g.facil === v.activo ? 'activo' : null, ejemploFacil: g.ejemploFacil ?? '', ejemploDificil: g.ejemploDificil ?? '' };
  })
  );
  const [ejemploAbierto, setEjemploAbierto] = useState({});
  useBorrador({
    valor: { respuestas },
    borrador, onBorrador,
    estaVacio: () => !respuestas.some((r) => r.facil || r.ejemploFacil.trim() || r.ejemploDificil.trim()),
    hidratar: (b) => {if (Array.isArray(b.respuestas) && b.respuestas.length === virtudes.length && b.respuestas[0] && 'ejemploFacil' in b.respuestas[0]) setRespuestas(b.respuestas);}
  });

  if (fase === 'caratula') return <Caratula paso={paso} tipo="identifica" modulo={modulo} onEmpezar={() => setFase('ejercicio')} />;

  function elegirFacil(vIdx, aspecto) {
    setRespuestas((prev) => {
      const n = [...prev];
      n[vIdx] = { ...n[vIdx], facil: aspecto };
      return n;
    });
  }

  function escribir(vIdx, campo, valor) {
    setRespuestas((prev) => {
      const n = [...prev];
      n[vIdx] = { ...n[vIdx], [campo]: valor };
      return n;
    });
  }

  function retroceder() {
    setSlide((s) => Math.max(0, s - 1));
    setEjemploAbierto({});
    subirArriba();
  }

  function avanzar() {
    if (slide < total - 1) {
      setSlide((s) => s + 1);
      setEjemploAbierto({});
      subirArriba();
    } else {
      onComplete({ respuestas: respuestas.map((r, i) => ({
          virtud: virtudes[i].nombre,
          facil: r.facil === 'pasivo' ? virtudes[i].pasivo : virtudes[i].activo,
          dificil: r.facil === 'pasivo' ? virtudes[i].activo : virtudes[i].pasivo,
          ejemploFacil: r.ejemploFacil,
          ejemploDificil: r.ejemploDificil
        })) });
    }
  }

  if (slide === 0) {
    return (
      <Shell titulo={paso.titulo} actual={1} total={total}>
        <div className="vl-pag" style={tarjeta}>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 14px', lineHeight: 1.3 }}>
            {t('portal.curso.diagrama_virtudes')}
          </h2>
          {/* Entrada: enlaza con el vídeo antes de enseñar el diagrama. */}
          <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.7, margin: '0 0 18px' }}>
            {enunciado.split('\n\n')[0]}
          </p>
          <div style={{ marginBottom: 18, textAlign: 'center' }}>
            <div style={{ cursor: 'zoom-in' }} onClick={() => setLightbox(true)}>
              <img src={IMG_IDIOMA.virtudes} alt={tx('portal.ej.identifica.diagrama_de_las_6_virtudes')} style={{ width: '100%', height: 'auto', display: 'block' }} />
            </div>
            <button type="button" onClick={() => setLightbox(true)} style={{ ...ESTILO_LINK_DIAGRAMA, marginTop: 10 }}>
              <IconoLupa /> {tx('portal.ej.identifica.ver_diagrama')}
            </button>
          </div>
          {lightbox && <Lightbox src={IMG_IDIOMA.virtudes} alt={tx('portal.ej.identifica.diagrama_de_las_6_virtudes')} onClose={() => setLightbox(false)} />}
          <div style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.7 }}>
            {enunciado.split('\n\n').slice(1).map((p, i) =>
            <p key={i} style={{ margin: i === 0 ? '0 0 14px' : '14px 0 0' }}>{p}</p>
            )}
          </div>
          <BotonesPaso style={{ marginTop: 'auto', paddingTop: 28, display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" onClick={avanzar} style={{
              fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
              background: GOLD_REF, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
            }}>
              {tx('portal.ej.comun.siguiente')}
            </button>
          </BotonesPaso>
        </div>
      </Shell>);

  }

  const vIdx = slide - 1;
  const v = virtudes[vIdx];
  const r = respuestas[vIdx];
  const dificil = r.facil ? r.facil === 'pasivo' ? 'activo' : 'pasivo' : null;
  const listo = r.facil && r.ejemploFacil.trim() && r.ejemploDificil.trim();

  function aspBtn(aspecto, label) {
    const esFacil = r.facil === aspecto;
    const esDificil = dificil === aspecto;
    let bg = PAPER;
    let border = `1.5px solid ${LINE}`;
    let badge = null;
    if (esFacil) {bg = SUCCESS_BG;border = `1.5px solid ${SUCCESS}`;badge = '+';} else
    if (esDificil) {bg = WARNING_BG;border = `1.5px solid ${WARNING}`;badge = '−';}
    return (
      <button type="button" onClick={() => elegirFacil(vIdx, aspecto)} style={{
        fontFamily: FONT_BODY, fontSize: 19, lineHeight: 1.5, color: NAVY, background: bg,
        border, borderRadius: 0, padding: '18px 22px', cursor: 'pointer',
        width: '100%', textAlign: 'left', transition: 'all 150ms ease', position: 'relative'
      }}>
        <span style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: 4 }}>
          {aspecto === 'pasivo' ? tx('portal.ej.comun.aspecto_pasivo') : tx('portal.ej.comun.aspecto_activo')}
        </span>
        {label}
        {badge &&
        <span style={{
          position: 'absolute', top: 8, right: 12,
          fontFamily: FONT_SLAB, fontSize: 18, fontWeight: 700,
          color: esFacil ? SUCCESS : WARNING
        }}>{badge}</span>
        }
      </button>);

  }

  return (
    <Shell titulo={paso.titulo} actual={slide + 1} total={total}>
      <div className="vl-pag" style={{ ...tarjeta }}>
        <p style={{ fontFamily: FONT_BODY, fontSize: 19, color: NAVY, margin: '0 0 10px', lineHeight: 1.6 }}>
          {enunciadoCorto}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
          <h3 style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: GOLD_REF_DK, margin: 0 }}>
            {v.nombre}
          </h3>
          <button type="button" onClick={() => setLightbox(true)} style={{
            background: 'none', border: 'none', padding: 0, cursor: 'pointer',
            fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
            display: 'flex', alignItems: 'center', gap: 5,
            textDecoration: 'underline', textUnderlineOffset: 3
          }}>
            <IconoLupa />
            {tx('portal.ej.identifica.ver_diagrama')}
          </button>
        </div>
        {lightbox && <Lightbox src={IMG_IDIOMA.virtudes} alt={tx('portal.ej.identifica.diagrama_de_las_6_virtudes')} onClose={() => setLightbox(false)} />}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 12, marginBottom: 20 }}>
          <div>
            {aspBtn('pasivo', v.pasivo)}
            {v.ejemploPasivo &&
            <button type="button" onClick={() => setEjemploAbierto((prev) => ({ ...prev, pasivo: !prev.pasivo }))} style={{
              background: 'none', border: 'none', padding: '8px 0 0', cursor: 'pointer',
              fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
              display: 'flex', alignItems: 'center', gap: 5,
              textDecoration: 'underline', textUnderlineOffset: 3
            }}>
                <IconoLupa />
                {tx('portal.ej.comun.ver_ejemplo')}
              </button>
            }
            {ejemploAbierto.pasivo && v.ejemploPasivo &&
            <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.6, margin: '6px 0 0', padding: '10px 14px', background: BEIGE, borderLeft: `2px solid ${GOLD_REF}` }}>
                {v.ejemploPasivo}
              </p>
            }
          </div>
          <div>
            {aspBtn('activo', v.activo)}
            {v.ejemploActivo &&
            <button type="button" onClick={() => setEjemploAbierto((prev) => ({ ...prev, activo: !prev.activo }))} style={{
              background: 'none', border: 'none', padding: '8px 0 0', cursor: 'pointer',
              fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
              display: 'flex', alignItems: 'center', gap: 5,
              textDecoration: 'underline', textUnderlineOffset: 3
            }}>
                <IconoLupa />
                {tx('portal.ej.comun.ver_ejemplo')}
              </button>
            }
            {ejemploAbierto.activo && v.ejemploActivo &&
            <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.6, margin: '6px 0 0', padding: '10px 14px', background: BEIGE, borderLeft: `2px solid ${GOLD_REF}` }}>
                {v.ejemploActivo}
              </p>
            }
          </div>
        </div>
        {/* Las dos respuestas están siempre visibles (no cambia la altura al elegir); se activan al marcar el aspecto fácil. */}
        {
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, opacity: r.facil ? 1 : 0.55, transition: 'opacity 200ms ease' }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ ...ESTILO_ENUNCIADO, fontSize: 19, margin: 0, color: SUCCESS_DK }}>
                {tx('portal.ej.identifica.me_resulta_facil')}{r.facil ? `: ${r.facil === 'pasivo' ? v.pasivo : v.activo}` : ''}
              </span>
              <textarea value={r.ejemploFacil} onChange={(e) => escribir(vIdx, 'ejemploFacil', e.target.value)} disabled={!r.facil}
            placeholder={r.facil ? tx('portal.ej.identifica.escribe_un_ejemplo_de_tu') : tx('portal.ej.identifica.primero_elige_el_aspecto_que')} style={{ ...ESTILO_RESPUESTA, minHeight: 90 }} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ ...ESTILO_ENUNCIADO, fontSize: 19, margin: 0, color: WARNING_DK }}>
                {tx('portal.ej.identifica.me_resulta_dificil')}{dificil ? `: ${dificil === 'pasivo' ? v.pasivo : v.activo}` : ''}
              </span>
              <textarea value={r.ejemploDificil} onChange={(e) => escribir(vIdx, 'ejemploDificil', e.target.value)} disabled={!r.facil}
            placeholder={r.facil ? tx('portal.ej.identifica.escribe_un_ejemplo_de_tu') : tx('portal.ej.identifica.primero_elige_el_aspecto_que')} style={{ ...ESTILO_RESPUESTA, minHeight: 90 }} />
            </label>
          </div>
        }
        <BotonesPaso style={{ marginTop: 'auto', paddingTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" onClick={retroceder} style={ESTILO_BTN_ANT}>{tx('portal.ej.comun.anterior')}</button>
          <button type="button" onClick={avanzar} disabled={!listo} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
            background: listo ? GOLD_REF : LINE, border: 'none', borderRadius: 0,
            padding: '14px 36px', cursor: listo ? 'pointer' : 'default'
          }}>
            {slide < total - 1 ? tx('portal.ej.comun.siguiente') : tx('portal.ej.comun.completar')}
          </button>
        </BotonesPaso>
      </div>
    </Shell>);

}

/* ─── TEST PROFUNDO (preguntas abiertas) ─── */

const TEST_PROF_KEY = (pasoId) => `vl-test-profundo:${pasoId}`;
function leerTestProf(pasoId, total) {
  try {const d = JSON.parse(localStorage.getItem(TEST_PROF_KEY(pasoId)));return Array.isArray(d) && d.length === total ? d : Array(total).fill('');} catch {return Array(total).fill('');}
}

function SelectorCirculoOro({ user, seleccionados, onToggle, onExplicar, preguntaRazon }) {
  const [personas, setPersonas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [anadiendo, setAnadiendo] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState('');
  const [nuevoGrupo, setNuevoGrupo] = useState(null);
  const [editando, setEditando] = useState(null);
  useEffect(() => {
    if (!user?.id) {setCargando(false);return;}
    import('../account/personas').then((m) => m.listarPersonas()).then((p) => setPersonas(p ?? [])).catch(() => {}).finally(() => setCargando(false));
  }, [user?.id]);

  if (cargando) return <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED }}>{tx('portal.ej.pantallas.cargando_circulo')}</p>;

  async function agregarNuevo() {
    const n = nuevoNombre.trim();
    if (!n || !nuevoGrupo) return;
    setNuevoNombre('');
    setNuevoGrupo(null);
    setAnadiendo(false);
    // La ficha se crea primero para seleccionar ya con su id real (si no, el círculo guardaría un id
    // provisional que no corresponde a ninguna persona).
    let persona = null;
    if (user?.id) {
      try {
        const m = await import('../account/personas');
        persona = await m.crearPersona(user.id, { nombre: n, grupo: nuevoGrupo }, null);
      } catch {/* sin conexión: se queda solo en este ejercicio */}
    }
    const id = persona?.id ?? `nuevo_${Date.now()}`;
    setPersonas((prev) => [...prev, persona ?? { id, nombre: n, primario: null, estado: 'sin_estimar' }]);
    onToggle(id, n);
  }

  function aceptarRazon(id, valor) {
    onExplicar(id, valor);
    setEditando(null);
  }

  return (
    <div style={{ marginBottom: 16 }}>
      <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: NAVY, margin: '0 0 10px', lineHeight: 1.5 }}>
        {tx('portal.ej.pantallas.selecciona_1')} <strong>{tx('portal.ej.pantallas.selecciona_2')} <span style={SUBRAYADO_ORO}>{tx('portal.ej.pantallas.selecciona_3')}</span></strong>
      </p>
      <FilaOpciones gap={8} style={{ marginBottom: 10 }}>
        {personas.map((p) => {
          const entry = seleccionados[p.id];
          const activo = entry?.activo;
          return (
            <button key={p.id} type="button" onClick={() => {
              if (activo && entry?.razon) {setEditando(p.id);return;}
              onToggle(p.id, p.nombre);
            }} style={{
              fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600,
              color: activo ? PAPER : NAVY, background: activo ? NAVY : BEIGE,
              border: `1.5px solid ${activo ? NAVY : LINE}`, borderRadius: 0,
              padding: '9px 16px', cursor: 'pointer', transition: 'all 150ms',
              display: 'inline-flex', alignItems: 'center', gap: 8
            }}>
              {p.nombre}
              {activo && entry?.razon && <span style={{ color: PAPER, opacity: 0.7, display: 'inline-flex' }}><IconoLapiz /></span>}
            </button>);

        })}
        {anadiendo ?
        <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
            <input
            autoFocus
            type="text"
            value={nuevoNombre}
            maxLength={40}
            onChange={(e) => setNuevoNombre(e.target.value)}
            onKeyDown={(e) => {if (e.key === 'Enter') agregarNuevo();if (e.key === 'Escape') {setAnadiendo(false);setNuevoNombre('');setNuevoGrupo(null);}}}
            placeholder={tx('portal.ej.pantallas.nombre_ph')}
            style={{
              fontFamily: FONT_BODY, fontSize: 16, color: NAVY, background: PAPER,
              border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '9px 12px',
              width: 140, outline: 'none'
            }} />
          
            {GRUPOS_PERSONA.map(([g, texto]) =>
          <button key={g} type="button" onClick={() => setNuevoGrupo(g)} style={{
            fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600,
            color: nuevoGrupo === g ? PAPER : NAVY, background: nuevoGrupo === g ? NAVY : 'transparent',
            border: `1.5px solid ${nuevoGrupo === g ? NAVY : LINE}`, borderRadius: 0, padding: '8px 12px', cursor: 'pointer'
          }}>
                {texto}
              </button>
          )}
            <button type="button" onClick={agregarNuevo} disabled={!nuevoNombre.trim() || !nuevoGrupo} style={{
            fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600,
            color: PAPER, background: nuevoNombre.trim() && nuevoGrupo ? GOLD_REF : LINE,
            border: 'none', borderRadius: 0, padding: '9px 14px', cursor: nuevoNombre.trim() && nuevoGrupo ? 'pointer' : 'default'
          }}>
              {tx('portal.ej.pantallas.anadir')}
            </button>
          </span> :

        <button type="button" onClick={() => setAnadiendo(true)} style={{
          fontFamily: FONT_BODY, fontSize: 20, fontWeight: 400,
          color: MUTED, background: 'transparent',
          border: `1.5px dashed ${LINE}`, borderRadius: 0,
          padding: '6px 16px', cursor: 'pointer', lineHeight: 1
        }}>
            +
          </button>
        }
      </FilaOpciones>
      {Object.entries(seleccionados).filter(([id, v]) => v.activo && (!v.razon || editando === id)).map(([id, v]) =>
      <div key={id} style={{ marginTop: 8, padding: '12px 14px', background: BEIGE, border: `1px solid ${LINE}`, borderRadius: 0 }}>
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: NAVY, margin: '0 0 8px', fontWeight: 600 }}>
            {(preguntaRazon ?? tx('portal.ej.pantallas.por_que_magnanimo')).replace('{nombre}', v.nombre)}
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <input
            autoFocus
            type="text"
            defaultValue={v.razon || ''}
            placeholder={tx('portal.ej.pantallas.escribe_brevemente')}
            onKeyDown={(e) => {if (e.key === 'Enter') aceptarRazon(id, e.target.value);}}
            ref={(el) => {if (el) el._ref = id;}}
            style={{
              fontFamily: FONT_BODY, fontSize: 16, color: NAVY, background: PAPER,
              border: `1px solid ${LINE}`, borderRadius: 0, padding: '10px 14px',
              flex: 1, outline: 'none'
            }} />
          
            <button type="button" onClick={(e) => {
            const input = e.currentTarget.previousElementSibling;
            aceptarRazon(id, input?.value || '');
          }} style={{
            fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600,
            color: PAPER, background: GOLD_REF, border: 'none', borderRadius: 0,
            padding: '10px 18px', cursor: 'pointer'
          }}>
              {tx('portal.ej.pantallas.aceptar')}
            </button>
          </div>
        </div>
      )}
    </div>);

}

const SUBRAYADO_ORO = { textDecoration: 'underline', textDecorationColor: GOLD_REF, textDecorationThickness: 2, textUnderlineOffset: 3 };

function RenderTextoRico(texto) {
  const partes = texto.split(/(\*\*__[^_]+__\*\*|\*\*[^*]+\*\*|__[^_]+__)/g);
  return partes.flatMap((parte, i) => {
    if (parte.startsWith('**__') && parte.endsWith('__**')) return [<strong key={i} style={{ fontWeight: 700, textDecoration: 'underline', textDecorationColor: GOLD_REF, textDecorationThickness: 2, textUnderlineOffset: 3 }}>{parte.slice(4, -4)}</strong>];
    if (parte.startsWith('**') && parte.endsWith('**')) return [<strong key={i} style={{ fontWeight: 700 }}>{parte.slice(2, -2)}</strong>];
    if (parte.startsWith('__') && parte.endsWith('__')) return [<span key={i} style={{ textDecoration: 'underline', textDecorationColor: GOLD_REF, textDecorationThickness: 2, textUnderlineOffset: 3 }}>{parte.slice(2, -2)}</span>];
    const lineas = parte.split('\n');
    if (lineas.length === 1) return [parte];
    return lineas.flatMap((l, li) => li === 0 ? [l] : [<br key={`${i}-br${li}`} />, l]);
  });
}

function CarruselCitas({ items }) {
  const [idx, setIdx] = useState(0);
  const trackRef = useRef(null);
  return (
    <div>
      <div style={{ overflow: 'hidden' }}>
        <div ref={trackRef} style={{
          display: 'flex', transition: 'transform 400ms cubic-bezier(.4,0,.2,1)',
          transform: `translateX(-${idx * 100}%)`
        }}>
          {items.map((it, i) =>
          <div key={i} style={{ minWidth: '100%', flexShrink: 0 }}>
              <div style={{
              display: 'flex', gap: 14, padding: '16px 20px', background: BEIGE,
              borderLeft: `3px solid ${GOLD_REF}`
            }}>
                <span style={{ fontFamily: 'Georgia, serif', fontSize: 40, lineHeight: 1, color: GOLD_REF, flexShrink: 0, marginTop: -4 }}>"</span>
                <p style={{ fontFamily: FONT_BODY, fontSize: 20, fontStyle: 'italic', color: NAVY, lineHeight: 1.65, margin: 0 }}>
                  {RenderTextoRico(it.cita)}
                </p>
              </div>
              {it.etiqueta &&
            <div style={{ textAlign: 'center', marginTop: 10, fontFamily: FONT_SLAB, fontSize: 15, fontWeight: 700, color: GOLD_REF_DK, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  {it.etiqueta}
                </div>
            }
            </div>
          )}
        </div>
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12, marginTop: 14 }}>
        <button type="button" onClick={() => setIdx((i) => Math.max(0, i - 1))} disabled={idx === 0} style={{
          background: 'none', border: 'none', padding: '4px 8px', cursor: idx === 0 ? 'default' : 'pointer',
          fontFamily: FONT_BODY, fontSize: 18, fontWeight: 700, color: idx === 0 ? LINE : GOLD_REF_DK
        }}>‹</button>
        {items.map((_, i) =>
        <button key={i} type="button" onClick={() => setIdx(i)} style={{
          width: i === idx ? 24 : 8, height: 8, borderRadius: 4,
          background: i === idx ? GOLD_REF : LINE,
          border: 'none', padding: 0, cursor: 'pointer',
          transition: 'all 300ms ease'
        }} />
        )}
        <button type="button" onClick={() => setIdx((i) => Math.min(items.length - 1, i + 1))} disabled={idx === items.length - 1} style={{
          background: 'none', border: 'none', padding: '4px 8px', cursor: idx === items.length - 1 ? 'default' : 'pointer',
          fontFamily: FONT_BODY, fontSize: 18, fontWeight: 700, color: idx === items.length - 1 ? LINE : GOLD_REF_DK
        }}>›</button>
      </div>
    </div>);

}

export function renderElementoSlide(item, i, { setLightboxSrc }) {
  if (typeof item === 'string') {
    return <p key={i} style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: 0 }}>{RenderTextoRico(item)}</p>;
  }
  if (item.cita) {
    return (
      <div key={i} style={{ display: 'flex', gap: 14, padding: '16px 20px', background: BEIGE, borderLeft: `3px solid ${GOLD_REF}` }}>
        <span style={{ fontFamily: 'Georgia, serif', fontSize: 40, lineHeight: 1, color: GOLD_REF, flexShrink: 0, marginTop: -4 }}>"</span>
        <p style={{ fontFamily: FONT_BODY, fontSize: 20, fontStyle: 'italic', color: NAVY, lineHeight: 1.65, margin: 0 }}>{RenderTextoRico(item.cita)}</p>
      </div>);

  }
  if (item.enfasis) {
    return <p key={i} style={{ fontFamily: FONT_SLAB, fontSize: item.grande ? 24 : 20, fontWeight: 700, color: NAVY, lineHeight: item.grande ? 1.4 : 1.6, margin: 0, textWrap: 'balance' }}>{RenderTextoRico(item.enfasis)}</p>;
  }
  if (item.titulo_pagina || item.subtitulo_pagina) return null;
  if (item.etiqueta) {
    return <div key={i} style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color: GOLD_REF_DK, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '6px 0 -6px' }}>{item.etiqueta}</div>;
  }
  if (item.checks) {
    return (
      <ul key={i} style={{ listStyle: 'none', margin: '4px 0 10px', padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {item.checks.map((t, ci) =>
        <li key={ci} style={{ display: 'flex', gap: 12, alignItems: 'flex-start', fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75 }}>
            <IconoCheck width={20} height={20} style={{ color: GOLD_REF, flex: '0 0 20px', marginTop: 7 }} />
            <span>{RenderTextoRico(t)}</span>
          </li>
        )}
      </ul>);

  }
  if (item.destacado) {
    return <p key={i} style={{ fontFamily: FONT_SLAB, fontSize: 'clamp(26px, 3vw, 34px)', fontWeight: 700, color: NAVY, lineHeight: 1.3, margin: '8px 0 12px', textWrap: 'balance' }}>{RenderTextoRico(item.destacado)}</p>;
  }
  if (item.carrusel) {
    return <CarruselCitas key={i} items={item.carrusel} />;
  }
  if (item.chips) {
    return (
      <FilaOpciones key={i} gap={10} style={{ margin: '4px 0 8px' }}>
        {item.chips.map((t, ci) =>
        <span key={t} className="vl-chip-anim" style={{
          animationDelay: `${ci * 160}ms`,
          fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
          background: 'rgba(165,139,38,0.08)', borderRadius: 20,
          padding: '8px 18px', display: 'inline-block',
          letterSpacing: '0.01em'
        }}>
            {t}
          </span>
        )}
      </FilaOpciones>);

  }
  if (item.caja) {
    return (
      <div key={i} style={{ padding: '20px 24px', background: BEIGE, border: `1.5px solid ${LINE}`, borderLeft: `3px solid ${GOLD_REF}` }}>
        <p style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, lineHeight: 1.55, margin: 0 }}>{RenderTextoRico(item.caja)}</p>
      </div>);

  }
  // Imagen a la izquierda y texto a la derecha, centrado en vertical respecto a la imagen (se apilan en móvil).
  if (item.columnas) {
    const c = item.columnas;
    const src = REFLEXION_IMAGENES[c.imagen];
    const imgSrc = Array.isArray(src) ? src[0] : src;
    return (
      <div key={i} className="vl-columnas" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 28, alignItems: 'center', margin: '20px 0 30px' }}>
        {imgSrc &&
        // «Ver diagrama» va colgado bajo la imagen (absoluto) para que el centro de la imagen y el del texto coincidan.
        <div style={{ position: 'relative', textAlign: 'center' }}>
            <img src={imgSrc} alt={c.imagen} style={{ width: '100%', maxWidth: 360, height: 'auto', display: 'block', margin: '0 auto' }} />
            <button type="button" onClick={() => setLightboxSrc(imgSrc)} style={{
            position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', whiteSpace: 'nowrap',
            background: 'none', border: 'none', padding: 0, cursor: 'pointer',
            fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: GOLD_REF_DK,
            display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 8,
            textDecoration: 'underline', textUnderlineOffset: 3
          }}>
              <IconoLupa /> {tx('portal.ej.pantallas.ver_diagrama')}
            </button>
          </div>
        }
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          {(c.textos ?? []).map((t, ti) => renderElementoSlide(t, ti, { setLightboxSrc }))}
        </div>
      </div>);

  }
  if (item.imagen) {
    const src = REFLEXION_IMAGENES[item.imagen];
    const imgSrc = Array.isArray(src) ? src[0] : src;
    if (!imgSrc) return null;
    if (item.pie) {
      return (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <img src={imgSrc} alt={item.pie} style={{ width: 48, height: 48, objectFit: 'cover', flexShrink: 0 }} />
          <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED, fontStyle: 'italic', lineHeight: 1.5 }}>{item.pie}</span>
        </div>);

    }
    return (
      <div key={i} style={{ textAlign: 'center', margin: '16px 0 4px' }}>
        <img src={imgSrc} alt={item.imagen} style={{ maxWidth: '100%', maxHeight: 360, height: 'auto', display: 'block', margin: '0 auto' }} />
        <button type="button" onClick={() => setLightboxSrc(imgSrc)} style={{
          background: 'none', border: 'none', padding: 0, cursor: 'pointer',
          fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: GOLD_REF_DK,
          display: 'inline-flex', alignItems: 'center', gap: 5, marginTop: 8,
          textDecoration: 'underline', textUnderlineOffset: 3
        }}>
          <IconoLupa /> {tx('portal.ej.pantallas.ver_diagrama')}
        </button>
      </div>);

  }
  return null;
}

export { REFLEXION_IMAGENES };

function SlideLectura({ slide, actual, total, onSiguiente, onAnterior, visible = true, titulo, todas }) {
  const todosItems = Array.isArray(slide) ? slide : [slide];
  // Página de un personaje (imagen con pie como primer elemento): foto a la izquierda, título y personaje a la derecha.
  const esRetrato = (it) => Boolean(it?.imagen && it?.pie);
  const retrato = esRetrato(todosItems[0]) ? todosItems[0] : null;
  const items = retrato ? todosItems.slice(1) : todosItems;
  const esUltima = actual === total;
  const [lightboxSrc, setLightboxSrc] = useState(null);
  const tituloPagina = items.find((i) => i?.titulo_pagina)?.titulo_pagina;
  // Mide todas las páginas de la lectura (ocultas) para reservar la altura de la más larga:
  // el botón no se mueve entre páginas y el contenido corto queda centrado.
  const medidorRef = useRef(null);
  const [altoCuerpo, setAltoCuerpo] = useState(0);
  const subRef = useRef(null);
  const [altoSub, setAltoSub] = useState(0);
  useEffect(() => {
    const el = subRef.current;
    if (!el) {setAltoSub(0);return;}
    const cs = getComputedStyle(el);
    setAltoSub(el.offsetHeight + parseFloat(cs.marginBottom) - 6);
  }, [slide]);
  const paginas = todas ?? [slide];
  useEffect(() => {
    const el = medidorRef.current;
    if (!el) return;
    const medir = () => setAltoCuerpo(Math.max(0, ...[...el.children].map((c) => c.offsetHeight)));
    medir();
    const ro = new ResizeObserver(medir);
    [...el.children].forEach((c) => ro.observe(c));
    return () => ro.disconnect();
  }, [paginas]);
  const subtituloPagina = items.find((i) => i?.subtitulo_pagina)?.subtitulo_pagina;
  return (
    <Shell titulo={tx('portal.ej.pantallas.lectura')} actual={actual} total={total}>
      <div className="vl-pag" style={{ ...tarjeta, position: 'relative' }}>
        <div ref={medidorRef} aria-hidden style={{ position: 'absolute', left: 22, right: 22, top: 0, visibility: 'hidden', pointerEvents: 'none' }}>
          {paginas.map((pg, n) =>
          <div key={n} style={{ position: 'absolute', left: 0, right: 0, top: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {(Array.isArray(pg) ? pg : [pg]).filter((it, k) => !(k === 0 && esRetrato(it))).map((item, i) => renderElementoSlide(item, i, { setLightboxSrc: () => {} }))}
            </div>
          )}
        </div>
        {retrato ? (() => {
          const src = REFLEXION_IMAGENES[retrato.imagen];
          const imgSrc = Array.isArray(src) ? src[0] : src;
          return (
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(110px, 170px) minmax(0, 1fr)', gap: 10, alignItems: 'center', marginBottom: 20 }}>
              {imgSrc ? <img src={imgSrc} alt={retrato.pie} style={{ width: '100%', height: 'auto', display: 'block', mixBlendMode: 'multiply' }} /> : <span />}
              <div style={{ minWidth: 0 }}>
                <h2 style={{ fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: NAVY, margin: '0 0 10px', textWrap: 'balance' }}>
                  {tituloPagina || titulo || tx('portal.ej.pantallas.lectura_cuaderno')}
                </h2>
                <p style={{ fontFamily: FONT_BODY, fontSize: 20, color: GOLD_REF_DK, fontWeight: 600, lineHeight: 1.5, margin: 0, textWrap: 'balance' }}>{retrato.pie}</p>
              </div>
            </div>);

        })() :
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: subtituloPagina ? '0 0 6px' : '0 0 12px', textWrap: 'balance' }}>
            {tituloPagina || titulo || tx('portal.ej.pantallas.lectura_cuaderno')}
          </h2>
        }
        {subtituloPagina &&
        <p ref={subRef} style={{ fontFamily: FONT_BODY, fontSize: 18, color: MUTED, lineHeight: 1.5, margin: '0 0 16px' }}>{RenderTextoRico(subtituloPagina)}</p>
        }

        <div className="vl-pag-cuerpo" style={{
          opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(12px)',
          transition: 'opacity 300ms ease, transform 300ms ease',
          display: 'flex', flexDirection: 'column', gap: 14 // NORMA: cada página mide lo suyo (sin reservar el alto de la más larga)
        }}>
          {items.map((item, i) => renderElementoSlide(item, i, { setLightboxSrc }))}
        </div>

        {lightboxSrc && <Lightbox src={lightboxSrc} alt={tx('portal.ej.comun.diagrama')} onClose={() => setLightboxSrc(null)} />}

        <BotonesPaso style={{ display: 'flex', justifyContent: actual > 1 ? 'space-between' : 'flex-end', marginTop: 32 }}>
          {actual > 1 &&
          <button type="button" onClick={onAnterior} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY,
            background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
          }}>{tx('portal.ej.comun.anterior')}</button>
          }
          <button type="button" onClick={onSiguiente} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
          }}>{esUltima ? tx('portal.ej.comun.continuar') : tx('portal.ej.comun.siguiente')}</button>
        </BotonesPaso>
      </div>
    </Shell>);

}

export function Lectura({ paso, onComplete }) {
  const lecturas = paso.lecturas ?? [];
  const total = lecturas.length;
  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  function siguiente() {
    if (idx >= total - 1) {
      onComplete({});
    } else {
      setVisible(false);
      setTimeout(() => {setIdx((i) => i + 1);setVisible(true);subirArriba();}, 300);
    }
  }
  function anterior() {
    setVisible(false);
    setTimeout(() => {setIdx((i) => Math.max(0, i - 1));setVisible(true);subirArriba();}, 300);
  }

  return (
    <div>
      {/* «Tu tendencia» se muestra ahora bajo el vídeo del módulo (PasoVideo). */}
      <SlideLectura
        slide={lecturas[idx]}
        todas={lecturas}
        actual={idx + 1}
        total={total}
        onSiguiente={siguiente}
        onAnterior={anterior}
        visible={visible}
        titulo={paso.titulo} />
      
    </div>);

}

const DISORDER_ORDER = ['R', 'VR', 'VM', 'VI', 'VC', 'SV', 'SI', 'SC'];

export function ObjetivosCorazon({ paso, onComplete, completados, guardado, irA }) {
  // Resultado del Test del corazón: el del paso del test o, si no está, el último guardado en la cuenta.
  const [resultadoCuenta, setResultadoCuenta] = useState(null);
  const [buscando, setBuscando] = useState(!completados?.[paso.paso_test]?.scoreResult);
  useEffect(() => {
    if (completados?.[paso.paso_test]?.scoreResult) return;
    let vivo = true;
    (async () => {
      try {
        const { data } = await supabase.from('test_results').select('result').
        eq('kind', 'heart').order('taken_at', { ascending: false }).limit(1).maybeSingle();
        if (vivo) setResultadoCuenta(resultadoCorazonGuardado(data?.result));
      } catch {}
      if (vivo) setBuscando(false);
    })();
    return () => {vivo = false;};
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const testResult = completados?.[paso.paso_test]?.scoreResult ?? resultadoCuenta;
  const disorders = testResult?.disorders;
  const cuantas = paso.cuantas || 2;
  // Ya hecho → resumen con sus respuestas y «Editar» (como el plan de misión); si no, carátula.
  const yaHecho = Boolean(guardado?.completado || Array.isArray(guardado?.codigos));
  const [fase, setFase] = useState(yaHecho ? 'indice' : -1);
  const [pantalla, setPantalla] = useState(0);
  const [objetivos, setObjetivos] = useState(() => ({ ...(guardado?.objetivos || {}) }));
  const [ejemploAbierto, setEjemploAbierto] = useState({});

  const topCodes = (() => {
    if (!disorders) return [];
    return Object.entries(disorders).
    sort((a, b) => {
      const diff = (b[1].pct ?? 0) - (a[1].pct ?? 0);
      if (diff !== 0) return diff;
      return DISORDER_ORDER.indexOf(a[0]) - DISORDER_ORDER.indexOf(b[0]);
    }).
    slice(0, cuantas).
    map(([code]) => code);
  })();

  function ir(n) {setPantalla(n);subirArriba();}
  function terminar() {
    const obj = {};
    topCodes.forEach((c) => {obj[c] = objetivos[c] ?? '';});
    const datos = { codigos: topCodes, objetivos: obj, completado: true, scoreResult: testResult };
    if (yaHecho) {
      onComplete(datos, { avanzar: false });
      setFase('indice');
      subirArriba();
      return;
    }
    onComplete(datos);
  }

  if (buscando) return null;

  const tarjetaFija = { ...tarjeta };
  const h2 = { fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 16px', textWrap: 'balance' };
  const btnAnt = { fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY, background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer' };
  const btnSig = (ok = true) => ({ fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff', background: ok ? GOLD_REF : LINE, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: ok ? 'pointer' : 'default' });
  const nav = (anterior, siguiente, textoSig = tx('portal.ej.comun.siguiente'), ok = true) =>
  <BotonesPaso style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 28 }}>
      {anterior ? <button type="button" onClick={anterior} style={btnAnt}>{tx('portal.ej.comun.anterior')}</button> : <span />}
      <button type="button" onClick={siguiente} disabled={!ok} style={btnSig(ok)}>{textoSig}</button>
    </BotonesPaso>;


  if (!disorders) {
    return (
      <div style={tarjetaCentrada}>
        <h2 style={{ ...h2, textAlign: 'center' }}>{tx('portal.ej.pantallas.haz_test_corazon')}</h2>
        <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: MUTED, lineHeight: 1.6, textAlign: 'center', margin: '0 auto 24px', maxWidth: 520 }}>{tx('portal.ej.pantallas.necesitas_test')}</p>
        <div style={{ display: 'flex', justifyContent: 'center' }}>
          <button type="button" onClick={() => {
            const lang = window.__vlRuta().split('/')[1] || 'es';
            window.__vlAbrirWeb(`/${lang}/tests/corazon-libre?volver=${encodeURIComponent(window.__vlRuta())}`);
          }} style={{ ...btnSig(), fontSize: 19, padding: '18px 48px' }}>{tx('portal.ej.pantallas.hacer_test')}</button>
        </div>
      </div>);

  }

  if (fase === -1) {
    return <Caratula paso={paso} tipo="objetivos_corazon" onEmpezar={() => {setFase(0);ir(0);}} />;
  }

  if (fase === 'indice') {
    const codigos = Array.isArray(guardado?.codigos) && guardado.codigos.length ? guardado.codigos : topCodes;
    return (
      <div style={tarjetaCentrada}>
        <div style={{ textAlign: 'center', padding: '0 0 10px' }}>
          <span style={{
            display: 'inline-grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%',
            background: SUCCESS_BG, border: `2px solid ${SUCCESS}`,
            fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: SUCCESS_DK
          }}>✓</span>
        </div>
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '16px 0 8px', textAlign: 'center' }}>{tx('portal.ej.pantallas.proyecto_completado')}</h2>
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.6, textAlign: 'center', maxWidth: 480, margin: '0 auto 24px' }}>
          {tx('portal.ej.pantallas.tus_objetivos_editar')}
        </p>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {codigos.map((code, k) => {
            const ficha = paso.fichas?.[code];
            const nombre = ficha?.nombre_test || ficha?.nombre || code;
            const texto = (objetivos[code] ?? '').trim();
            return (
              <div key={code} style={{ display: 'flex', alignItems: 'flex-start', gap: 16, padding: '16px 0', borderTop: k > 0 ? `1px solid ${LINE}` : 'none' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontFamily: FONT_SLAB, fontSize: 17, fontWeight: 700, color: NAVY }}>{tx('portal.ej.pantallas.objetivos_para', { nombre: nombre.toLowerCase() })}</div>
                  <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: texto ? NAVY : MUTED, fontStyle: texto ? 'normal' : 'italic', lineHeight: 1.6, margin: '6px 0 0', whiteSpace: 'pre-line' }}>
                    {texto || tx('portal.ej.pantallas.sin_objetivos')}
                  </p>
                </div>
                <button type="button" onClick={() => {setFase(0);ir(topCodes.indexOf(code) + 1 || k + 1);}} style={{
                  flexShrink: 0, fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: GOLD_REF_DK,
                  background: 'none', border: `1px solid ${GOLD_REF}`, borderRadius: 0, padding: '6px 16px', cursor: 'pointer'
                }}>{tx('portal.ej.pantallas.editar')}</button>
              </div>);

          })}
        </div>
        {/* Repetir el Test del corazón (en la web, y vuelve aquí al terminar). */}
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 22 }}>
          <button type="button" onClick={() => {
            const lang = window.__vlRuta().split('/')[1] || 'es';
            window.__vlAbrirWeb(`/${lang}/tests/corazon-libre?volver=${encodeURIComponent(window.__vlRuta())}`);
          }} style={btnAnt}>{tx('portal.curso.repetir_test_corazon')}</button>
        </div>
      </div>);

  }

  const total = 1 + topCodes.length;
  // Cabecera de cada enfermedad: retrato a la izquierda; nombre, personaje y resultado a la derecha (como en las lecturas).
  const cabecera = (code) => {
    const ficha = paso.fichas?.[code];
    const src = REFLEXION_IMAGENES[ficha?.imagen];
    const imgSrc = Array.isArray(src) ? src[0] : src;
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(100px, 140px) minmax(0, 1fr)', gap: 10, alignItems: 'center', marginBottom: 16 }}>
        {imgSrc ? <img src={imgSrc} alt={ficha?.pie || ''} style={{ width: '100%', height: 'auto', display: 'block', mixBlendMode: 'multiply' }} /> : <span />}
        <div style={{ minWidth: 0 }}>
          <h2 style={{ ...h2, fontSize: 28, margin: '0 0 8px' }}>{ficha?.nombre_test || ficha?.nombre}</h2>
          {ficha?.pie && <p style={{ fontFamily: FONT_BODY, fontSize: 20, color: GOLD_REF_DK, fontWeight: 600, lineHeight: 1.5, margin: '0 0 10px', textWrap: 'balance' }}>{ficha.pie}</p>}
          <span style={{ display: 'inline-block', fontFamily: FONT_BODY, fontSize: 16, color: NAVY, background: BEIGE, padding: '6px 14px', borderLeft: `3px solid ${GOLD_REF}` }}>
            {tx('portal.ej.pantallas.tu_resultado')} <strong>{Math.round(disorders[code]?.pct ?? 0)} %</strong>
          </span>
        </div>
      </div>);

  };

  let contenido;
  if (pantalla === 0) {
    contenido =
    <div className="vl-pag" style={tarjetaFija}>
        <h2 style={h2}>{tx('portal.ej.pantallas.tus_objetivos')}</h2>
        <p style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: '0 0 20px' }}>{paso.texto_intro}</p>
        {paso.ayuda_objetivos && <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.65, margin: '0 0 20px', padding: '14px 18px', background: BEIGE, borderLeft: `3px solid ${GOLD_REF}` }}>{paso.ayuda_objetivos}</p>}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {topCodes.map((code) => {
          const ficha = paso.fichas?.[code];
          const src = REFLEXION_IMAGENES[ficha?.imagen];
          const imgSrc = Array.isArray(src) ? src[0] : src;
          return (
            <div key={code} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 18px', background: BEIGE, borderLeft: `3px solid ${GOLD_REF}` }}>
                {imgSrc && <img src={imgSrc} alt="" style={{ width: 56, height: 56, objectFit: 'cover', mixBlendMode: 'multiply', flexShrink: 0 }} />}
                <div style={{ flex: 1, minWidth: 0, fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY }}>{ficha?.nombre_test || ficha?.nombre}</div>
                <div style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: GOLD_REF_DK }}>{Math.round(disorders[code]?.pct ?? 0)} %</div>
              </div>);

        })}
        </div>
        {nav(null, () => ir(1))}
      </div>;

  } else {
    const code = topCodes[pantalla - 1];
    const ficha = paso.fichas?.[code];
    const textoObj = objetivos[code] ?? '';
    const esUltima = pantalla === topCodes.length;
    contenido =
    <div className="vl-pag" style={tarjetaFija}>
        {cabecera(code)}
        {ficha?.havard && <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.65, margin: '0 0 14px' }}>{ficha.havard}</p>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[{ enfasis: tx('portal.ej.pantallas.sintoma') }, { cita: ficha?.sintoma }].map((it, k) => renderElementoSlide(it, k, { setLightboxSrc: () => {} }))}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {[{ enfasis: tx('portal.ej.pantallas.remedio') }, `**${ficha?.remedio ?? ''}**`].map((it, k) => renderElementoSlide(it, k, { setLightboxSrc: () => {} }))}
          </div>
        </div>
        <p style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, margin: '22px 0 10px' }}>{tx('portal.ej.pantallas.mis_objetivos')}</p>
        <textarea
        key={code}
        value={textoObj}
        onChange={(e) => setObjetivos((prev) => ({ ...prev, [code]: e.target.value }))}
        placeholder={paso.placeholder}
        style={{
          fontFamily: FONT_BODY, fontSize: 18, color: NAVY, width: '100%', minHeight: 110,
          padding: '16px 18px', border: `1px solid ${LINE}`, borderRadius: 0,
          background: BEIGE, resize: 'vertical', lineHeight: 1.6, boxSizing: 'border-box', outline: 'none'
        }} />
      
        {ficha?.ejemplos?.length > 0 &&
      <>
            <button type="button" onClick={() => setEjemploAbierto((prev) => ({ ...prev, [code]: !prev[code] }))} style={{
          alignSelf: 'flex-start', background: 'none', border: 'none', padding: 0, marginTop: 8, cursor: 'pointer',
          fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
          display: 'flex', alignItems: 'center', gap: 5, textDecoration: 'underline', textUnderlineOffset: 3
        }}>
              <IconoLupa />
              {ejemploAbierto[code] ? tx('portal.ej.pantallas.ocultar_ejemplos') : tx('portal.ej.pantallas.ver_ejemplos')}
            </button>
            {ejemploAbierto[code] &&
        <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: '12px 16px', background: BEIGE, borderLeft: `2px solid ${GOLD_REF}`, display: 'flex', flexDirection: 'column', gap: 8 }}>
                {ficha.ejemplos.map((e, k) =>
          <li key={k} style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, lineHeight: 1.6 }}>{tx('portal.ej.comun.comilla_abre')}{e}{tx('portal.ej.comun.comilla_cierra')}</li>
          )}
              </ul>
        }
          </>
      }
        {nav(() => ir(pantalla - 1), esUltima ? terminar : () => ir(pantalla + 1), esUltima ? yaHecho ? tx('portal.ej.pantallas.guardar_cambios') : tx('portal.ej.comun.continuar') : tx('portal.ej.comun.siguiente'), Boolean(textoObj.trim()))}
      </div>;

  }

  return (
    <Shell titulo={paso.titulo} actual={pantalla + 1} total={total}>
      {contenido}
    </Shell>);

}

export function ArmoniaTemperamento({ paso, temperamento, onComplete, guardado }) {
  // Siempre arranca en la carátula, también si ya se hizo (se puede repasar y cambiar la respuesta).
  const [fase, setFase] = useState(-1);
  const [activo, setActivo] = useState(temperamento?.primary || null);
  const [elegido, setElegido] = useState(guardado?.facultad ?? null);
  const [lightboxSrc, setLightboxSrc] = useState(null);

  const temps = paso.temperamentos || {};
  const p = temperamento?.primary;
  const s = temperamento?.secondary;
  const ruedaImg = REFLEXION_IMAGENES[paso.rueda];
  // Pantallas: 0 rueda · 1 tu temperamento (solo si hay test) · 2 pregunta
  const pantallas = p ? [0, 1, 2] : [0, 2];
  const total = pantallas.length;
  const actual = Math.max(0, pantallas.indexOf(fase)) + 1;

  function ir(f) {setFase(f);subirArriba();}
  function terminar() {onComplete({ facultad: elegido, temperamento: p });}

  if (fase === -1) {
    return <Caratula paso={paso} tipo="armonia_temperamento" onEmpezar={() => ir(0)} />;
  }

  const tarjetaFija = { ...tarjeta };
  const h2 = { fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 16px', textWrap: 'balance' };
  const btnAnt = { fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY, background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer' };
  const btnSig = (ok = true) => ({ fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff', background: ok ? GOLD_REF : LINE, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: ok ? 'pointer' : 'default' });
  const nav = (anterior, siguiente, textoSig = tx('portal.ej.comun.siguiente'), ok = true) =>
  <BotonesPaso style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 28 }}>
      {anterior ? <button type="button" onClick={anterior} style={btnAnt}>{tx('portal.ej.comun.anterior')}</button> : <span />}
      <button type="button" onClick={siguiente} disabled={!ok} style={btnSig(ok)}>{textoSig}</button>
    </BotonesPaso>;


  let contenido = null;
  if (fase === 0) {
    const info = activo ? temps[activo] : null;
    contenido =
    <div className="vl-pag" style={tarjetaFija}>
        <h2 style={h2}>{tx('portal.ej.pantallas.cuatro_temperamentos')}</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 28, alignItems: 'center', margin: '28px 0 44px' }}>
          <div style={{ position: 'relative' }}>
            {/* Rueda «de pizza»: cada cuarto es una capa recortada; el temperamento activo se separa del círculo
               y crece un poco con sombra, los demás se quedan en su sitio (sin oscurecerlos). */}
            <div style={{ position: 'relative', maxWidth: 380, margin: '0 auto', aspectRatio: '1 / 1' }}>
              {[['COL', '0 0, 50% 0, 50% 50%, 0 50%', -1, -1], ['MEL', '50% 0, 100% 0, 100% 50%, 50% 50%', 1, -1], ['SAN', '0 50%, 50% 50%, 50% 100%, 0 100%', -1, 1], ['FLE', '50% 50%, 100% 50%, 100% 100%, 50% 100%', 1, 1]].map(([code, poly, dx, dy]) => {
              const on = activo === code;
              return (
                <div key={code} style={{
                  position: 'absolute', inset: 0, pointerEvents: 'none',
                  transform: on ? `translate(${dx * 3}%, ${dy * 3}%) scale(1.03)` : 'scale(0.97)',
                  filter: on ? 'drop-shadow(0 10px 18px rgba(0,0,0,0.28))' : 'none',
                  transition: 'transform 450ms cubic-bezier(.34,1.4,.64,1), filter 450ms ease',
                  zIndex: on ? 2 : 1
                }}>
                    <img src={ruedaImg} alt="" style={{ width: '100%', height: '100%', display: 'block', clipPath: `polygon(${poly})` }} />
                  </div>);

            })}
              <div style={{ position: 'absolute', inset: 0, display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', zIndex: 3 }}>
                {['COL', 'MEL', 'SAN', 'FLE'].map((code) =>
              <button key={code} type="button" aria-label={temps[code]?.nombre || code}
              onMouseEnter={() => setActivo(code)} onFocus={() => setActivo(code)} onClick={() => setActivo(code)}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', borderRadius: 0, position: 'relative' }}>
                    {code === p && <span style={{
                  position: 'absolute', top: '50%', left: '50%',
                  transform: activo === code ? `translate(calc(-50% + ${code === 'COL' || code === 'SAN' ? -8 : 8}px), calc(-50% + ${code === 'COL' || code === 'MEL' ? -8 : 8}px))` : 'translate(-50%, -50%)',
                  transition: 'transform 450ms cubic-bezier(.34,1.4,.64,1)',
                  fontFamily: FONT_BODY, fontSize: 12, fontWeight: 700, color: '#fff',
                  background: TEMP_COLORS[code] || GOLD_REF, borderRadius: 12, padding: '3px 10px',
                  textTransform: 'uppercase', letterSpacing: '0.08em', pointerEvents: 'none'
                }}>{tx('portal.ej.pantallas.tu')}</span>}
                  </button>
              )}
              </div>
            </div>
            <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, textAlign: 'center', marginTop: 24 }}>
              <button type="button" onClick={() => setLightboxSrc(ruedaImg)} style={{
              background: 'none', border: 'none', padding: 0, cursor: 'pointer',
              fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: GOLD_REF_DK,
              display: 'inline-flex', alignItems: 'center', gap: 5, textDecoration: 'underline', textUnderlineOffset: 3
            }}><IconoLupa /> {tx('portal.ej.pantallas.ampliar_imagen')}</button>
            </div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
            {paso.texto_inicial?.map((t, k) =>
          <p key={k} style={{ fontFamily: FONT_BODY, fontSize: 19, color: NAVY, lineHeight: 1.65, margin: 0 }}>{t}</p>
          )}
            {info ?
          <div style={{ padding: '14px 18px', background: BEIGE, borderLeft: `3px solid ${TEMP_COLORS[activo] || GOLD_REF}` }}>
                <div style={{ fontFamily: FONT_SLAB, fontSize: 21, fontWeight: 700, color: TEMP_COLORS[activo] || NAVY }}>{info.nombre}</div>
                <p style={{ fontFamily: FONT_BODY, fontSize: 17, fontStyle: 'italic', color: NAVY, lineHeight: 1.6, margin: '6px 0' }}>«{info.frase}»</p>
                <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, margin: 0 }}>{tx('portal.ej.pantallas.tendencia')} <strong style={{ color: NAVY }}>{info.tendencia}</strong></p>
              </div> :

          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, margin: 0 }}>{paso.instruccion_rueda}</p>
          }
          </div>
        </div>
        {lightboxSrc && <Lightbox transparente src={lightboxSrc} alt={tx('portal.curso.rueda')} onClose={() => setLightboxSrc(null)} />}
        {nav(null, () => ir(p ? 1 : 2))}
      </div>;

  } else if (fase === 1 && p) {
    contenido =
    <div className="vl-pag" style={tarjetaFija}>
        <h2 style={h2}>{tx('portal.ej.comun.tu_temperamento')}</h2>
        <BloqueCajas slider cajas={[[p, tx('portal.ej.comun.temperamento_primario')], [s, tx('portal.ej.comun.temperamento_secundario')]].filter(([t]) => t && temps[t]).map(([t, rol]) => {
        const it = temps[t];
        return {
          etiqueta: `${rol.replace('Temperamento ', '').replace(/^./, (m) => m.toUpperCase())}: ${it.nombre}`,
          nodo:
          <div style={{ display: 'flex', gap: 20, alignItems: 'center', padding: '18px 20px', background: BEIGE, borderLeft: `3px solid ${TEMP_COLORS[t] ?? LINE}` }}>
                {RETRATO_TEMP[t] && <img src={RETRATO_TEMP[t]} alt={it.nombre} style={{ width: 96, height: 96, objectFit: 'cover', mixBlendMode: 'multiply', borderRadius: 4, flexShrink: 0 }} />}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{rol}</div>
                  <div style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, marginTop: 4 }}>{it.nombre}</div>
                  <div style={{ fontFamily: FONT_BODY, fontSize: 19, color: NAVY, marginTop: 6, lineHeight: 1.45 }}>{it.criatura}</div>
                  <div style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, marginTop: 6 }}>{tx('portal.ej.pantallas.tendencia')} <strong style={{ color: NAVY }}>{it.tendencia}</strong></div>
                </div>
              </div>

        };
      })} />
        {paso.cita_tendencia &&
      <p style={{ fontFamily: FONT_BODY, fontSize: 19, fontStyle: 'italic', color: NAVY, lineHeight: 1.6, margin: '0 0 14px' }}>«{paso.cita_tendencia}»</p>
      }
        {paso.texto_cultura &&
      <p style={{ fontFamily: FONT_BODY, fontSize: 19, color: NAVY, lineHeight: 1.7, margin: 0 }}>{paso.texto_cultura}</p>
      }
        {nav(() => ir(0), () => ir(2))}
      </div>;

  } else {
    contenido =
    <div className="vl-pag" style={tarjetaFija}>
        <h2 style={h2}>{paso.pregunta}</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {(paso.opciones || []).map((op) =>
        <BotonOpcion key={op.valor} texto={op.texto} seleccionada={elegido === op.valor} onClick={() => setElegido(op.valor)} />
        )}
        </div>
        {nav(() => ir(p ? 1 : 0), terminar, tx('portal.ej.comun.continuar'), Boolean(elegido))}
      </div>;

  }

  return (
    <Shell titulo={paso.titulo} actual={actual} total={total}>
      {contenido}
    </Shell>);

}

export function TestProfundo({ paso, onComplete, modulo, user, borrador, onBorrador }) {
  const rawPreguntas = paso.preguntas ?? [];
  const preguntas = rawPreguntas.map((p) => typeof p === 'string' ? { texto: p } : p);
  const total = preguntas.length || paso.num_preguntas;
  const lecturas = paso.lecturas ?? [];
  const [fase, setFase] = useState(lecturas.length > 0 ? 'lectura' : 'caratula');
  const [lecturaIdx, setLecturaIdx] = useState(0);
  const [lecturaVisible, setLecturaVisible] = useState(true);
  const [idx, setIdx] = useState(0);
  const [respuestas, setRespuestas] = useState(() => leerTestProf(paso.id, total));
  const [circuloData, setCirculoData] = useState({});
  // Modo «señales» (paso.modo === 'senales'): cada afirmación se valora con un toque (lo vivo / a veces / me
  // cuesta) y las metas se escriben al final, en una sola página, solo para las señales que cuestan.
  // `valoraciones[i]` guarda el código; `respuestas[i]` guarda la meta escrita para esa señal.
  const esSenales = paso.modo === 'senales';
  const [valoraciones, setValoraciones] = useState(() => Array(total).fill(null));
  useBorrador({
    valor: { respuestas, circulo: circuloData, valoraciones },
    borrador, onBorrador,
    estaVacio: () => !respuestas.some((t) => typeof t === 'string' && t.trim()) && Object.keys(circuloData).length === 0 && !valoraciones.some(Boolean),
    hidratar: (b) => {
      if (Array.isArray(b.respuestas) && b.respuestas.length === total) setRespuestas(b.respuestas);
      if (b.circulo && typeof b.circulo === 'object') setCirculoData(b.circulo);
      if (Array.isArray(b.valoraciones) && b.valoraciones.length === total) setValoraciones(b.valoraciones);
    }
  });
  const [ejemploAbierto, setEjemploAbierto] = useState({});
  const guardarTestCb = useCallback((d) => {try {localStorage.setItem(TEST_PROF_KEY(paso.id), JSON.stringify(d));} catch {}}, [paso.id]);
  const guardados = useAutoguardado(guardarTestCb, respuestas);

  if (fase === 'caratula') return <Caratula paso={paso} tipo="test_profundo" modulo={modulo} onEmpezar={() => setFase('ejercicio')} />;

  if (fase === 'lectura') {
    return (
      <SlideLectura
        slide={lecturas[lecturaIdx]}
        todas={lecturas}
        actual={lecturaIdx + 1}
        total={lecturas.length}
        visible={lecturaVisible}
        titulo={paso.titulo_lectura || paso.titulo}
        onSiguiente={() => {
          setLecturaVisible(false);
          setTimeout(() => {
            if (lecturaIdx + 1 < lecturas.length) {
              setLecturaIdx((i) => i + 1);
            } else {
              setFase('ejercicio');
            }
            setLecturaVisible(true);
            subirArriba();
          }, 300);
        }}
        onAnterior={() => {
          if (lecturaIdx > 0) {
            setLecturaVisible(false);
            setTimeout(() => {
              setLecturaIdx((i) => i - 1);
              setLecturaVisible(true);
              subirArriba();
            }, 300);
          }
        }} />);


  }

  const preg = preguntas[idx];

  function avanzar() {
    if (idx + 1 < total) {
      setIdx((i) => i + 1);
      subirArriba();
    } else {
      setFase('cierre');
      subirArriba();
    }
  }

  function togglePersona(id, nombre) {
    setCirculoData((prev) => {
      const entry = prev[`${idx}:${id}`];
      return { ...prev, [`${idx}:${id}`]: entry?.activo ? { ...entry, activo: false } : { activo: true, nombre, razon: '' } };
    });
  }

  function explicarPersona(id, razon) {
    setCirculoData((prev) => ({ ...prev, [`${idx}:${id}`]: { ...prev[`${idx}:${id}`], razon } }));
  }

  const seleccionadosIdx = {};
  for (const [k, v] of Object.entries(circuloData)) {
    if (k.startsWith(`${idx}:`)) seleccionadosIdx[k.split(':')[1]] = v;
  }

  if (fase === 'cierre') {
    return (
      <div>
        <div style={tarjetaCentrada}>
          <div style={{ textAlign: 'center', padding: '0 0 10px' }}>
            <span style={{
              display: 'inline-grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%',
              background: SUCCESS_BG, border: `2px solid ${SUCCESS}`,
              fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: SUCCESS_DK
            }}>✓</span>
          </div>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '16px 0 12px', textAlign: 'center' }}>
            {tx('portal.ej.testprofundo.autoexamen_completado')}
          </h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.7, textAlign: 'center', maxWidth: 480, margin: '0 auto 28px' }}>
            {tx('portal.ej.testprofundo.gracias_por_tomarte_el_tiempo')}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button type="button" onClick={() => onComplete(esSenales ? { respuestas, circulo: circuloData, valoraciones } : { respuestas, circulo: circuloData })} style={{
              fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
              background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 48px', cursor: 'pointer'
            }}>
              {tx('portal.ej.comun.continuar')}
            </button>
          </div>
        </div>
      </div>);

  }

  if (esSenales) {
    const OPCIONES = [['vivo', tx('portal.curso.senal_vivo')], ['a_veces', tx('portal.curso.senal_a_veces')], ['cuesta', tx('portal.curso.senal_cuesta')]];
    const estiloAnt = { fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY, background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer' };
    const estiloSig = (puede) => ({ fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff', background: puede ? GOLD_REF : LINE, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: puede ? 'pointer' : 'default' });
    const ir = (n) => {setIdx(n);subirArriba();};

    // Última página: las metas.
    if (idx >= total) {
      const metas = paso.metas ?? {};
      const orden = { cuesta: 0, a_veces: 1 };
      const pendientes = preguntas.map((_, i) => i).filter((i) => valoraciones[i] && valoraciones[i] !== 'vivo').
      sort((x, y) => orden[valoraciones[x]] - orden[valoraciones[y]] || x - y);
      const lista = pendientes.length ? pendientes : preguntas.map((_, i) => i);
      const hayMeta = lista.some((i) => respuestas[i]?.trim());
      const etiqueta = Object.fromEntries(OPCIONES);
      return (
        <Shell titulo={paso.titulo} actual={total + 1} total={total + 1}>
          <div className="vl-pag-pregunta" style={{ ...tarjeta, position: 'relative' }}>
            <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 12px', textWrap: 'balance' }}>{metas.titulo}</h2>
            <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.65, margin: '0 0 24px' }}>
              {pendientes.length ? metas.descripcion : metas.descripcion_todas ?? metas.descripcion}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
              {lista.map((i) =>
              <div key={i}>
                  {pendientes.length > 0 &&
                <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color: valoraciones[i] === 'cuesta' ? ERROR_DK : WARNING_DK, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 4 }}>
                      {etiqueta[valoraciones[i]]}
                    </div>
                }
                  <label style={ESTILO_ENUNCIADO}>{preguntas[i].texto}</label>
                  <textarea
                  value={respuestas[i] ?? ''}
                  onChange={(e) => setRespuestas((prev) => {const n = [...prev];n[i] = e.target.value;return n;})}
                  placeholder={metas.placeholder}
                  rows={2}
                  style={ESTILO_RESPUESTA} />
                
                  <EjemploColapsable texto={preguntas[i].ejemplo} abierto={ejemploAbierto[i]} onToggle={() => setEjemploAbierto((prev) => ({ ...prev, [i]: !prev[i] }))} />
                </div>
              )}
            </div>
            <BotonesPaso className="vl-pag-nav" style={{ marginTop: 24, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button type="button" onClick={() => ir(total - 1)} style={estiloAnt}>{tx('portal.ej.comun.anterior')}</button>
              <button type="button" disabled={!hayMeta} onClick={() => {setFase('cierre');subirArriba();}} style={estiloSig(hayMeta)}>{tx('portal.ej.comun.completar')}</button>
            </BotonesPaso>
          </div>
        </Shell>);

    }

    // Una señal por página: se valora con un toque.
    const valor = valoraciones[idx];
    return (
      <Shell titulo={paso.titulo} actual={idx + 1} total={total + 1}>
        <div className="vl-pag-pregunta" style={{ ...tarjeta, position: 'relative' }}>
          {paso.sub_enunciado &&
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.5, margin: '0 0 16px' }}>{paso.sub_enunciado}</p>
          }
          <p style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, margin: '0 0 22px', lineHeight: 1.45 }}>{preg.texto}</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {OPCIONES.map(([codigo, texto]) =>
            <BotonOpcion key={codigo} texto={texto} seleccionada={valor === codigo} revelada={false}
            onClick={() => setValoraciones((prev) => {const n = [...prev];n[idx] = codigo;return n;})} />
            )}
          </div>
          <EspacioIgualado textos={preguntas.map((q) => q.texto)} actual={idx} style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, margin: '0 0 22px', lineHeight: 1.45 }} />
          <BotonesPaso className="vl-pag-nav" style={{ marginTop: 22, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            {idx > 0 ? <button type="button" onClick={() => ir(idx - 1)} style={estiloAnt}>{tx('portal.ej.comun.anterior')}</button> : <span />}
            <button type="button" disabled={!valor} onClick={() => ir(idx + 1)} style={estiloSig(!!valor)}>{tx('portal.ej.comun.siguiente')}</button>
          </BotonesPaso>
        </div>
      </Shell>);

  }

  return (
    <Shell titulo={paso.titulo} actual={idx + 1} total={total}>
      <div className="vl-pag-pregunta" style={{ ...tarjeta, position: 'relative' }}>
        <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED, margin: '0 0 12px', lineHeight: 1.5, textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>
          {paso.titulo_lectura || paso.titulo}
        </p>
        <p style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, margin: '0 0 20px', lineHeight: 1.45 }}>{preg.texto ?? tx('portal.ej.frases.pregunta_n', { n: idx + 1 })}</p>
        {preg.circulo_oro && user &&
        <SelectorCirculoOro user={user} seleccionados={seleccionadosIdx} onToggle={togglePersona} onExplicar={explicarPersona} preguntaRazon={preg.circulo_pregunta} />
        }
        {preg.circulo_oro &&
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: NAVY, margin: '0 0 8px', lineHeight: 1.5 }}>
            {tx('portal.ej.testprofundo.anade_a_aquellas')} <strong>{tx('portal.ej.testprofundo.personas_que_admiras')} <span style={SUBRAYADO_ORO}>{tx('portal.ej.testprofundo.y_no_son_de_tu')}</span></strong>
          </p>
        }
        {paso.sub_enunciado &&
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.6, margin: '-8px 0 16px' }}>
            {paso.sub_enunciado}
          </p>
        }
        {/* `pregunta_visible`: la pregunta de cada afirmación va fija encima de la caja, no como pista que desaparece. */}
        {paso.pregunta_visible && preg.placeholder &&
        <label htmlFor={`vl-test-${idx}`} style={{ ...ESTILO_ENUNCIADO, fontSize: 18 }}>{preg.placeholder}</label>
        }
        <textarea
          key={idx}
          id={`vl-test-${idx}`}
          autoFocus
          value={respuestas[idx]}
          onChange={(e) => setRespuestas((prev) => {const n = [...prev];n[idx] = e.target.value;return n;})}
          placeholder={preg.placeholder_texto ?? (paso.pregunta_visible ? null : preg.placeholder) ?? tx('portal.ej.testprofundo.escribe_tu_reflexion')}
          style={{
            fontFamily: FONT_BODY, fontSize: 18, color: NAVY, background: BEIGE,
            border: `1px solid ${LINE}`, borderRadius: 0, padding: '16px 18px',
            width: '100%', minHeight: 160, resize: 'vertical', outline: 'none'
          }} />
        
        <div style={{ display: 'flex', justifyContent: 'flex-end', minHeight: 20, marginTop: 6 }}>
          <CheckGuardado campo={String(idx)} guardados={guardados} />
        </div>
        {!preg.ejemplo && preguntas.some((q) => q.ejemplo) &&
        <div aria-hidden style={{ visibility: 'hidden', fontFamily: FONT_BODY, fontSize: 16, padding: '0 0 8px', lineHeight: 'normal' }}>{tx('portal.ej.comun.ver_ejemplo')}</div>
        }
        {preg.ejemplo &&
        <>
            <button type="button" onClick={() => setEjemploAbierto((prev) => ({ ...prev, [idx]: !prev[idx] }))} style={{
            background: 'none', border: 'none', padding: '0 0 8px', cursor: 'pointer',
            fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
            display: 'flex', alignItems: 'center', gap: 5,
            textDecoration: 'underline', textUnderlineOffset: 3
          }}>
              <IconoLupa />
              {tx('portal.ej.comun.ver_ejemplo')}
            </button>
            {ejemploAbierto[idx] &&
          <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, lineHeight: 1.6, margin: '0 0 12px', padding: '10px 14px', background: BEIGE, borderLeft: `2px solid ${GOLD_REF}` }}>
                {preg.ejemplo}
              </p>
          }
          </>
        }
        <EspacioIgualado textos={preguntas.map((q, i) => q.texto ?? tx('portal.ej.frases.pregunta_n', { n: i + 1 }))} actual={idx} style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, margin: '0 0 20px', lineHeight: 1.45 }} />
        <BotonesPaso className="vl-pag-nav" style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {idx > 0 ?
          <button type="button" onClick={() => {setIdx((i) => i - 1);subirArriba();}} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY,
            background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0,
            padding: '14px 36px', cursor: 'pointer'
          }}>
              {tx('portal.ej.comun.anterior')}
            </button> :
          <span />}
          {(() => {
            const hayTexto = !!respuestas[idx]?.trim();
            const hayCirculo = preg.circulo_oro && Object.values(seleccionadosIdx).some((v) => v.activo);
            const puede = hayTexto || hayCirculo;
            return (
              <button type="button" onClick={avanzar} disabled={!puede} style={{
                fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
                background: puede ? GOLD_REF : LINE, border: 'none', borderRadius: 0,
                padding: '14px 36px', cursor: puede ? 'pointer' : 'default'
              }}>
                {idx + 1 < total ? tx('portal.ej.comun.siguiente') : tx('portal.ej.comun.completar')}
              </button>);

          })()}
        </BotonesPaso>
      </div>
    </Shell>);

}

/* ─── REFLEXIÓN PIRÁMIDE (imagen + preguntas abiertas) ─── */

const REFLEXION_IMAGENES_BASE = {
  'piramide-lv': [piramideViciosImg, piramideLVImg],
  'piramide-humildad': [piramideHumildadImg, piramideLVCompletaImg],
  'magnanimidad-temperamentos': diagramaTemperamentosImg,
  'humildad-temperamentos': diagramaHumildadTempImg,
  'diagrama-motivacion': diagramaMotivacionImg,
  'c5-cuerpo-alma-espiritu': c5CuerpoAlmaImg,
  'c5-triangulo-blanco': c5TrianguloImg,
  'c5-rueda-temperamentos': c5RuedaImg,
  'c5-R': heartFaceR,
  'c5-VR': heartFaceVR,
  'c5-VM': heartFaceVM,
  'c5-VC': heartFaceVC,
  'c5-SV': heartFaceSV,
  'c5-SI': heartFaceSI,
  'c5-SC': heartFaceSC,
  'c5-VI': c5IdeologicoImg
};
// Diagramas con texto: versión del idioma de la cuenta (si no hay, la española).
const REFLEXION_IMAGENES_IDIOMA = {
  en: {
    'piramide-lv': [img_piramide_virtudes_vicios_en, img_piramide_lv_completa_en],
    'piramide-humildad': [img_piramide_humildad_en, img_piramide_lv_completa_en],
    'magnanimidad-temperamentos': img_magnanimidad_temperamentos_en,
    'humildad-temperamentos': img_humildad_temperamentos_en,
    'diagrama-motivacion': img_motivacion_en,
    'c5-cuerpo-alma-espiritu': img_c5_cuerpo_alma_espiritu_en,
    'c5-triangulo-blanco': img_c5_triangulo_blanco_en,
    'c5-rueda-temperamentos': c5RuedaEN
  },
  fr: {
    'piramide-lv': [img_piramide_virtudes_vicios_fr, img_piramide_lv_completa_fr],
    'piramide-humildad': [img_piramide_humildad_fr, img_piramide_lv_completa_fr],
    'magnanimidad-temperamentos': img_magnanimidad_temperamentos_fr,
    'humildad-temperamentos': img_humildad_temperamentos_fr,
    'diagrama-motivacion': img_motivacion_fr,
    'c5-cuerpo-alma-espiritu': img_c5_cuerpo_alma_espiritu_fr,
    'c5-triangulo-blanco': img_c5_triangulo_blanco_fr,
    'c5-rueda-temperamentos': c5RuedaFR
  }
};
const REFLEXION_IMAGENES = perezoso(() => ({ ...REFLEXION_IMAGENES_BASE, ...(REFLEXION_IMAGENES_IDIOMA[idiomaActual()] ?? {}) }));


const REFLEXION_KEY = (pasoId) => `vl-reflexion:${pasoId}`;
function leerReflexion(pasoId, total) {
  try {const d = JSON.parse(localStorage.getItem(REFLEXION_KEY(pasoId)));return Array.isArray(d) && d.length === total ? d : Array(total).fill('');} catch {return Array(total).fill('');}
}

export function ReflexionPiramide({ paso, onComplete, modulo, borrador, onBorrador }) {
  const preguntas = paso.preguntas ?? [];
  const totalSlides = preguntas.length + 1;
  const [fase, setFase] = useState('caratula');
  const [slide, setSlide] = useState(0);
  const [respuestas, setRespuestas] = useState(() => leerReflexion(paso.id, preguntas.length));
  useBorrador({
    valor: { respuestas },
    borrador, onBorrador,
    estaVacio: () => !respuestas.some((t) => typeof t === 'string' && t.trim()),
    hidratar: (b) => {if (Array.isArray(b.respuestas) && b.respuestas.length === preguntas.length) setRespuestas(b.respuestas);}
  });
  const guardarReflCb = useCallback((d) => {try {localStorage.setItem(REFLEXION_KEY(paso.id), JSON.stringify(d));} catch {}}, [paso.id]);
  const guardados = useAutoguardado(guardarReflCb, respuestas);
  const [lbSrc, setLbSrc] = useState(null);
  const [ejemploAb, setEjemploAb] = useState({});

  const imgEntry = REFLEXION_IMAGENES[paso.imagen] ?? null;
  const imgs = Array.isArray(imgEntry) ? imgEntry : imgEntry ? [imgEntry] : [];

  if (fase === 'caratula') return <Caratula paso={paso} tipo="reflexion_piramide" modulo={modulo} onEmpezar={() => setFase('ejercicio')} />;

  function avanzar() {
    if (slide + 1 < totalSlides) {
      setSlide((s) => s + 1);
      subirArriba();
    } else {
      setFase('cierre');
      subirArriba();
    }
  }

  if (fase === 'cierre') {
    return (
      <div>
        <div style={tarjetaCentrada}>
          <div style={{ textAlign: 'center', padding: '0 0 10px' }}>
            <span style={{
              display: 'inline-grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%',
              background: SUCCESS_BG, border: `2px solid ${SUCCESS}`,
              fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: SUCCESS_DK
            }}>✓</span>
          </div>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '16px 0 12px', textAlign: 'center' }}>
            {tx('portal.ej.pantallas.reflexion_completada')}
          </h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.7, textAlign: 'center', maxWidth: 480, margin: '0 auto 28px' }}>
            {tx('portal.ej.pantallas.reflexion_guardada')}
          </p>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <button type="button" onClick={() => onComplete({ respuestas })} style={{
              fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
              background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 48px', cursor: 'pointer'
            }}>
              {tx('portal.ej.comun.continuar')}
            </button>
          </div>
        </div>
      </div>);

  }

  if (slide === 0) {
    return (
      <Shell titulo={paso.titulo} actual={1} total={totalSlides}>
        <div className="vl-pag" style={tarjeta}>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 12px', textWrap: 'balance' }}>
            {paso.enunciado}
          </h2>
          <div className="vl-pag-cuerpo" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {imgs.length > 0 &&
            <>
              <div style={{ display: 'flex', gap: 16, marginTop: 16 }}>
                {imgs.map((src, i) =>
                <div key={i} style={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
                    <div style={{ cursor: 'zoom-in' }} onClick={() => setLbSrc(src)}>
                      <img src={src} alt={paso.enunciado} style={{ width: '100%', height: 'auto', mixBlendMode: 'multiply' }} />
                    </div>
                    <button type="button" onClick={() => setLbSrc(src)} style={{
                    background: 'none', border: 'none', padding: 0, cursor: 'pointer', marginTop: 8,
                    fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: GOLD_REF_DK,
                    display: 'inline-flex', alignItems: 'center', gap: 5,
                    textDecoration: 'underline', textUnderlineOffset: 3
                  }}>
                      <IconoLupa />
                      {tx('portal.curso.ampliar_diagrama')}
                    </button>
                  </div>
                )}
              </div>
            </>
            }
          {paso.descripcion && paso.descripcion.split('\n\n').map((p, i) =>
            <p key={i} style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: 0, textWrap: 'pretty' }}>{RenderTextoRico(p)}</p>
            )}
          </div>
          {lbSrc && <Lightbox src={lbSrc} alt={paso.enunciado} onClose={() => setLbSrc(null)} />}
          <BotonesPaso style={{ marginTop: 32, display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" onClick={avanzar} style={{
              fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
              background: GOLD_REF, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
            }}>
              {tx('portal.ej.comun.siguiente')}
            </button>
          </BotonesPaso>
        </div>
      </Shell>);

  }

  const qIdx = slide - 1;
  return (
    <Shell titulo={paso.titulo} actual={slide + 1} total={totalSlides}>
      <div className="vl-pag-pregunta" style={{ ...tarjeta, position: 'relative' }}>
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, margin: '0 0 16px', lineHeight: 1.5 }}>
          {tx('portal.ej.pantallas.tomate_momento')}
        </p>
        <p style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, margin: imgs.length > 0 ? '0 0 12px' : '0 0 20px', lineHeight: 1.45 }}>{preguntas[qIdx]}</p>
        {/* Los diagramas sobre los que se pregunta, a mano en cada pregunta: un enlace que los abre todos en grande. */}
        {imgs.length > 0 &&
        <div style={{ margin: '0 0 18px' }}>
            <button type="button" onClick={() => setLbSrc(imgs)} style={ESTILO_LINK_DIAGRAMA}>
              <IconoLupa /> {tx(imgs.length > 1 ? 'portal.curso.ampliar_diagramas' : 'portal.curso.ampliar_diagrama')}
            </button>
          </div>
        }
        {lbSrc && <Lightbox src={lbSrc} alt={paso.enunciado} onClose={() => setLbSrc(null)} />}
        <textarea
          key={qIdx}
          autoFocus
          value={respuestas[qIdx]}
          onChange={(e) => setRespuestas((prev) => {const n = [...prev];n[qIdx] = e.target.value;return n;})}
          placeholder={tx('portal.ej.pantallas.escribe_reflexion')}
          style={{
            fontFamily: FONT_BODY, fontSize: 18, color: NAVY, background: BEIGE,
            border: `1px solid ${LINE}`, borderRadius: 0, padding: '16px 18px',
            width: '100%', boxSizing: 'border-box', minHeight: 140, resize: 'vertical', outline: 'none'
          }} />
        
        {paso.ejemplos?.[qIdx] ?
        <EjemploColapsable texto={paso.ejemplos[qIdx]} abierto={ejemploAb[qIdx]} onToggle={() => setEjemploAb((prev) => ({ ...prev, [qIdx]: !prev[qIdx] }))} /> :
        paso.ejemplos?.some(Boolean) && <div aria-hidden style={{ visibility: 'hidden' }}><EjemploColapsable texto="·" abierto={false} onToggle={() => {}} /></div>}
        <div style={{ display: 'flex', justifyContent: 'flex-end', minHeight: 20, marginTop: 6 }}>
          <CheckGuardado campo={String(qIdx)} guardados={guardados} />
        </div>
        <EspacioIgualado textos={preguntas} actual={qIdx} style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, margin: '0 0 20px', lineHeight: 1.45 }} />
        <BotonesPaso className="vl-pag-nav" style={{ marginTop: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <button type="button" onClick={() => {setSlide((s) => s - 1);subirArriba();}} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY,
            background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0,
            padding: '14px 36px', cursor: 'pointer'
          }}>
            {tx('portal.ej.comun.anterior')}
          </button>
          <button type="button" onClick={avanzar} disabled={!respuestas[qIdx]?.trim()} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
            background: respuestas[qIdx]?.trim() ? GOLD_REF : LINE, border: 'none', borderRadius: 0,
            padding: '14px 36px', cursor: respuestas[qIdx]?.trim() ? 'pointer' : 'default'
          }}>
            {slide + 1 < totalSlides ? tx('portal.ej.comun.siguiente') : tx('portal.ej.comun.completar')}
          </button>
        </BotonesPaso>
      </div>
    </Shell>);

}

/* ─── TEMPERAMENTO × MAGNANIMIDAD ─── */

export function TemperamentoMagnanimidad({ paso, temperamento, onComplete, guardado, borrador, onBorrador }) {
  const yaHecho = Boolean(guardado);
  const [fase, setFase] = useState(-1);
  const [textoFuerte, setTextoFuerte] = useState(guardado?.textoFuerte ?? '');
  const [textoDebil, setTextoDebil] = useState(guardado?.textoDebil ?? '');
  const [textoFuerteSec, setTextoFuerteSec] = useState(guardado?.textoFuerteSec ?? '');
  const [textoDebilSec, setTextoDebilSec] = useState(guardado?.textoDebilSec ?? '');
  useBorrador({
    valor: { textoFuerte, textoDebil, textoFuerteSec, textoDebilSec },
    borrador, onBorrador,
    estaVacio: () => !guardado && ![textoFuerte, textoDebil, textoFuerteSec, textoDebilSec].some((t) => t.trim()),
    hidratar: (b) => {
      setTextoFuerte(b.textoFuerte ?? '');setTextoDebil(b.textoDebil ?? '');
      setTextoFuerteSec(b.textoFuerteSec ?? '');setTextoDebilSec(b.textoDebilSec ?? '');
    }
  });
  const [lbSrc, setLbSrc] = useState(null);
  const [ejemploAb, setEjemploAb] = useState({});

  const p = temperamento?.primary;
  const s = temperamento?.secondary;
  const perfil = s ? `${p}-${s}` : p;
  const img = REFLEXION_IMAGENES[paso.imagen] ?? null;
  const sinergia = paso.sinergias_secundario?.[perfil];
  const reto = paso.reto_por_temperamento?.[p];

  // El temperamento y su obstáculo, en línea (dos columnas de la misma altura; en móvil, uno debajo del otro).
  const filaTemperamento = (codigo, etiqueta) => codigo && RETRATO_TEMP[codigo] &&
  <div className="vl-temp-obst" style={{ display: 'grid', gap: 16, alignItems: 'stretch', marginBottom: 20 }}>
      <style>{`.vl-temp-obst { grid-template-columns: 1fr; } @media (min-width: 640px) { .vl-temp-obst { grid-template-columns: 1fr 1fr; } } .vl-temp-obst > .vl-temp-obst-caja { display: flex; } .vl-temp-obst > .vl-temp-obst-caja > * { flex: 1; margin: 0 !important; }`}</style>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '14px 16px', background: BEIGE, borderLeft: `3px solid ${TEMP_COLORS[codigo] ?? LINE}` }}>
        <img src={RETRATO_TEMP[codigo]} alt={TEMP_NOMBRE[codigo]} style={{ width: 60, height: 60, objectFit: 'cover', mixBlendMode: 'multiply', borderRadius: 4, flexShrink: 0 }} />
        <div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{etiqueta}</div>
          <div style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY, marginTop: 4 }}>{TEMP_NOMBRE[codigo]}</div>
        </div>
      </div>
      {paso.obstaculos?.[codigo] &&
    <div className="vl-temp-obst-caja">
          <CajaInfo c={{ etiqueta: tx('portal.ej.pantallas.obstaculo'), texto: paso.obstaculos[codigo], fondo: ERROR_BG, borde: `3px solid ${ERROR}`, colorEtiqueta: ERROR_DK, color: ERROR_DK }} />
        </div>
    }
    </div>;


  if (fase === -1) {
    return <Caratula paso={paso} tipo="temperamento_magnanimidad" onEmpezar={() => {setFase(0);subirArriba();}} />;
  }

  if (fase === 0) {
    return (
      <div>
        <div style={tarjeta}>
          <div style={eyebrow}>{tx('portal.ej.pantallas.paso1_dominante')}</div>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, margin: '8px 0 14px' }}>
            {paso.enunciado}
          </h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.65, margin: '0 0 20px' }}>
            {paso.descripcion}
          </p>

          {img &&
          <div style={{ marginBottom: 20, textAlign: 'center' }}>
              <button type="button" onClick={() => setLbSrc(img)} style={{
              display: 'block', width: '100%', background: 'none', border: 'none', padding: 0, cursor: 'pointer'
            }}>
                <img src={img} alt={paso.enunciado} style={{ width: '100%', height: 'auto', display: 'block', mixBlendMode: 'multiply' }} />
              </button>
              <div style={{ marginTop: 8 }}>
                <button type="button" onClick={() => setLbSrc(img)} style={{
                background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
                display: 'inline-flex', alignItems: 'center', gap: 5,
                textDecoration: 'underline', textUnderlineOffset: 3
              }}>
                  <IconoLupa />
                  {tx('portal.curso.ampliar_diagrama')}
                </button>
              </div>
            </div>
          }

          {lbSrc && <Lightbox src={lbSrc} alt={paso.enunciado} onClose={() => setLbSrc(null)} />}

          {filaTemperamento(p, tx('portal.ej.pantallas.tu_dominante'))}

          <div style={{ marginBottom: 20 }}>
            <label style={ESTILO_ENUNCIADO}>
              {paso.pregunta_fuerte}
            </label>
            <textarea
              value={textoFuerte}
              onChange={(e) => setTextoFuerte(e.target.value)}
              placeholder={tx('portal.ej.pantallas.fuertes_ph')}
              rows={3}
              style={ESTILO_RESPUESTA} />
            
            <EjemploColapsable texto={paso.ejemplos_fuerte?.[p]} abierto={ejemploAb.fuerte} onToggle={() => setEjemploAb((prev) => ({ ...prev, fuerte: !prev.fuerte }))} />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={ESTILO_ENUNCIADO}>
              {paso.pregunta_debil}
            </label>
            <textarea
              value={textoDebil}
              onChange={(e) => setTextoDebil(e.target.value)}
              placeholder={tx('portal.ej.pantallas.debiles_ph')}
              rows={3}
              style={ESTILO_RESPUESTA} />
            
            <EjemploColapsable texto={paso.ejemplos_debil?.[p]} abierto={ejemploAb.debil} onToggle={() => setEjemploAb((prev) => ({ ...prev, debil: !prev.debil }))} />
          </div>

          <BotonesPaso style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="button" onClick={() => {setLbSrc(null);setFase(1);subirArriba();}} style={{
              fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
              background: GOLD_REF, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
            }}>
              {tx('portal.ej.comun.siguiente')}
            </button>
          </BotonesPaso>
        </div>
      </div>);

  }

  if (fase === 1) {
    return (
      <div>
        <div style={tarjeta}>
          <div style={eyebrow}>{tx('portal.ej.pantallas.paso2_secundario')}</div>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, margin: '8px 0 14px' }}>
            {tx('portal.ej.pantallas.secundario_y', { virtud: /humildad|humility|humilité/.test(paso.titulo?.toLowerCase() ?? '') ? tx('portal.ej.pantallas.virtud_humildad') : tx('portal.ej.pantallas.virtud_magnanimidad') })}
          </h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.65, margin: '0 0 20px' }}>
            {paso.descripcion}
          </p>

          {img &&
          <div style={{ marginBottom: 20, textAlign: 'center' }}>
              <button type="button" onClick={() => setLbSrc(img)} style={{ display: 'block', width: '100%', background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
                <img src={img} alt={paso.enunciado} style={{ width: '100%', height: 'auto', display: 'block', mixBlendMode: 'multiply' }} />
              </button>
              <div style={{ marginTop: 8 }}>
                <button type="button" onClick={() => setLbSrc(img)} style={{
                background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
                display: 'inline-flex', alignItems: 'center', gap: 5,
                textDecoration: 'underline', textUnderlineOffset: 3
              }}>
                  <IconoLupa />
                  {tx('portal.curso.ampliar_diagrama')}
                </button>
              </div>
            </div>
          }

          {lbSrc && <Lightbox src={lbSrc} alt={paso.enunciado} onClose={() => setLbSrc(null)} />}

          {filaTemperamento(s, tx('portal.ej.pantallas.tu_secundario'))}

          <div style={{ marginBottom: 20 }}>
            <label style={ESTILO_ENUNCIADO}>
              {paso.pregunta_fuerte_sec}
            </label>
            <textarea
              value={textoFuerteSec}
              onChange={(e) => setTextoFuerteSec(e.target.value)}
              placeholder={tx('portal.ej.pantallas.fuertes_sec_ph')}
              rows={3}
              style={ESTILO_RESPUESTA} />
            
            <EjemploColapsable texto={paso.ejemplos_fuerte?.[s]} abierto={ejemploAb.fuerteSec} onToggle={() => setEjemploAb((prev) => ({ ...prev, fuerteSec: !prev.fuerteSec }))} />
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={ESTILO_ENUNCIADO}>
              {paso.pregunta_debil_sec}
            </label>
            <textarea
              value={textoDebilSec}
              onChange={(e) => setTextoDebilSec(e.target.value)}
              placeholder={tx('portal.ej.pantallas.debiles_sec_ph')}
              rows={3}
              style={ESTILO_RESPUESTA} />
            
            <EjemploColapsable texto={paso.ejemplos_debil?.[s]} abierto={ejemploAb.debilSec} onToggle={() => setEjemploAb((prev) => ({ ...prev, debilSec: !prev.debilSec }))} />
          </div>

          <BloqueCajas cajas={[
          sinergia && { etiqueta: tx('portal.ej.pantallas.sinergia'), texto: sinergia, fondo: SUCCESS_BG, borde: `3px solid ${SUCCESS}`, colorEtiqueta: SUCCESS_DK, color: SUCCESS_DK },
          reto && { etiqueta: tx('portal.ej.pantallas.tu_reto'), texto: reto, fondo: BEIGE, borde: `4px solid ${TEMP_COLORS[p] ?? GOLD_REF}`, colorEtiqueta: MUTED, color: NAVY }]
          } />

          <BotonesPaso style={{ display: 'flex', justifyContent: 'space-between', marginTop: 24 }}>
            <button type="button" onClick={() => {setFase(0);subirArriba();}} style={{
              fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY,
              background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
            }}>
              {tx('portal.ej.comun.anterior')}
            </button>
            <button type="button" onClick={() => onComplete({ visto: true, textoFuerte, textoDebil, textoFuerteSec, textoDebilSec })} style={{
              fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
              background: GOLD_REF, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
            }}>
              {tx('portal.ej.comun.siguiente')}
            </button>
          </BotonesPaso>
        </div>
      </div>);

  }

  return null;
}

/* ─── CIERRE / SÍNTESIS ─── */

function TempCard({ codigo, tipo, onVerDiagrama }) {
  return (
    <div style={{ padding: 16, background: BEIGE, borderLeft: `3px solid ${TEMP_COLORS[codigo] ?? LINE}` }}>
      <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{tx('portal.ej.comun.temperamento')} {tipo}</div>
      <div style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, marginTop: 4 }}>
        {TEMP_NOMBRE[codigo] ?? '—'}
      </div>
      {TEMP_SUBTITULO[codigo] && <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, marginTop: 2, fontStyle: 'italic' }}>{TEMP_SUBTITULO[codigo]}</div>}
      {DIAGRAMA_TEMP[codigo] &&
      <button type="button" onClick={() => onVerDiagrama(DIAGRAMA_TEMP[codigo])} style={{
        background: 'none', border: 'none', padding: 0, marginTop: 10, cursor: 'pointer',
        fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
        display: 'flex', alignItems: 'center', gap: 5,
        textDecoration: 'underline', textUnderlineOffset: 3
      }}>
          <IconoLupa />
          {tx('portal.ej.tempcard.ver_diagrama_del_temperamento')}
        </button>
      }
    </div>);

}

export function TemperamentoPerfil({ paso, temperamento, onComplete }) {
  const [lbSrc, setLbSrc] = useState(null);
  const p = temperamento?.primary;
  const s = temperamento?.secondary;

  return (
    <Shell titulo={paso.titulo || tx('portal.ej.comun.tu_temperamento')} actual={1} total={1}>
      <div className="vl-pag" style={tarjeta}>
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 12px' }}>{tx('portal.ej.temperamentoperfil.tu_combinacion_de_temperamentos')}</h2>
        <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.65, margin: '0 0 20px' }}>
          {tx('portal.ej.temperamentoperfil.segun_los_resultados_de_tu')}
        </p>
        {/* Cada temperamento es una columna: su ficha y, debajo, el enlace a su diagrama. */}
        <div style={{ display: 'grid', gridTemplateColumns: s ? 'repeat(auto-fit, minmax(240px, 1fr))' : '1fr', gap: 12, marginBottom: 24 }}>
          {[[p, tx('portal.ej.comun.temperamento_primario')], [s, tx('portal.ej.comun.temperamento_secundario')]].filter(([c]) => c).map(([c, etiqueta]) =>
          <div key={c} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
              <FichaTemperamento codigo={c} etiqueta={etiqueta} grande />
              {DIAGRAMA_TEMP[c] &&
            <button type="button" onClick={() => setLbSrc(DIAGRAMA_TEMP[c])} style={{ ...ESTILO_LINK_DIAGRAMA, alignSelf: 'flex-start' }}>
                  <IconoLupa /> {tx('portal.ej.comun.ver_diagrama_de')} {TEMP_NOMBRE[c]}
                </button>
            }
            </div>
          )}
        </div>
        {lbSrc && <Lightbox src={lbSrc} alt={tx('portal.ej.comun.diagrama_de_temperamento')} onClose={() => setLbSrc(null)} />}

        <p style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY, margin: '0 0 6px' }}>{tx('portal.ej.temperamentoperfil.como_leer_los_diagramas')}</p>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {[
          { signo: '+', texto: tx('portal.ej.temperamentoperfil.tu_temperamento_te_facilita_este') },
          { signo: '−', texto: tx('portal.ej.temperamentoperfil.tu_temperamento_te_lo_dificulta') },
          { signo: '+/−', texto: tx('portal.ej.temperamentoperfil.te_facilita_una_parte_y') }].
          map((item) =>
          <div key={item.signo} style={{ display: 'flex', alignItems: 'baseline', gap: 16, padding: '10px 0', borderBottom: `1px solid ${LINE}` }}>
              <span style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, flex: '0 0 48px', textAlign: 'center' }}>{item.signo}</span>
              <span style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.5 }}>{item.texto}</span>
            </div>
          )}
        </div>

        <BotonesPaso style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 'auto', paddingTop: 28 }}>
          <button type="button" onClick={() => onComplete({ visto: true })} style={ESTILO_BTN_SIG}>{tx('portal.ej.comun.continuar')}</button>
        </BotonesPaso>
      </div>
    </Shell>);

}

function EjemploColapsable({ texto, abierto, onToggle }) {
  if (!texto) return null;
  return (
    <div style={{ marginTop: 6 }}>
      <button type="button" onClick={onToggle} style={{
        background: 'none', border: 'none', padding: 0, cursor: 'pointer',
        fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
        display: 'flex', alignItems: 'center', gap: 5,
        textDecoration: 'underline', textUnderlineOffset: 3
      }}>
        <IconoLupa />
        {tx('portal.ej.comun.ver_ejemplo')}
      </button>
      {abierto &&
      <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, lineHeight: 1.6, margin: '6px 0 0', paddingLeft: 16, borderLeft: `2px solid ${LINE}`, fontStyle: 'italic' }}>
          {texto}
        </p>
      }
    </div>);

}

/* ─── RETOS DEL TEMPERAMENTO (cuaderno sección 4) ─── */


// Estilos comunes de los ejercicios de escritura (curso 1): enunciado 20px, respuesta 18px, ayudas ≥16px.
const ESTILO_ENUNCIADO = { fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY, display: 'block', margin: '0 0 10px', lineHeight: 1.45 };
const ESTILO_RESPUESTA = {
  width: '100%', padding: '16px 18px', boxSizing: 'border-box', border: `1px solid ${LINE}`, borderRadius: 0, outline: 'none',
  fontFamily: FONT_BODY, fontSize: 18, color: NAVY, background: BEIGE, resize: 'vertical', lineHeight: 1.6, minHeight: 120
};
const ESTILO_BTN_ANT = { fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY, background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer' };
const ESTILO_BTN_SIG = { fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff', background: GOLD_REF, border: 'none', borderRadius: 0, padding: '14px 36px', cursor: 'pointer' };
const ESTILO_LINK_DIAGRAMA = {
  background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
  display: 'inline-flex', alignItems: 'center', gap: 5, textDecoration: 'underline', textUnderlineOffset: 3
};

function FichaTemperamento({ codigo, etiqueta, grande = false }) {
  if (!codigo) return null;
  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'center', padding: '14px 18px', background: BEIGE, borderLeft: `3px solid ${TEMP_COLORS[codigo] ?? LINE}` }}>
      {RETRATO_TEMP[codigo] && <img src={RETRATO_TEMP[codigo]} alt={TEMP_NOMBRE[codigo]} style={{ width: grande ? 88 : 64, height: grande ? 88 : 64, objectFit: 'cover', mixBlendMode: 'multiply', borderRadius: 4, flexShrink: 0 }} />}
      <div>
        <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{etiqueta}</div>
        <div style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, marginTop: 4 }}>{TEMP_NOMBRE[codigo]}</div>
      </div>
    </div>);

}

export function RetosTemperamento({ paso, temperamento, onComplete, guardado, borrador, onBorrador }) {
  const { t } = useT();
  const [fase, setFase] = useState(-1);
  const [textoFacilita, setTextoFacilita] = useState(guardado?.textoFacilita ?? '');
  const [textoDificulta, setTextoDificulta] = useState(guardado?.textoDificulta ?? '');
  const [textoDefectos, setTextoDefectos] = useState(guardado?.textoDefectos ?? '');
  const [lbSrc, setLbSrc] = useState(null);
  const [ejemploAbierto, setEjemploAbierto] = useState({});
  useBorrador({
    valor: { textoFacilita, textoDificulta, textoDefectos },
    borrador, onBorrador,
    estaVacio: () => ![textoFacilita, textoDificulta, textoDefectos].some((t) => t.trim()),
    hidratar: (b) => {
      if (b.textoFacilita) setTextoFacilita(b.textoFacilita);
      if (b.textoDificulta) setTextoDificulta(b.textoDificulta);
      if (b.textoDefectos) setTextoDefectos(b.textoDefectos);
    }
  });

  const p = temperamento?.primary;
  const s = temperamento?.secondary;
  const perfil = s ? `${p}-${s}` : p;
  const virtudDesafio = paso.virtud_desafio_map?.[perfil] ?? paso.virtud_desafio_map?.[p] ?? '—';
  const fd = paso.facilita_dificulta?.[p];
  const compensa = paso.secundario_compensa?.[perfil];

  function ir(f) {setLbSrc(null);setFase(f);subirArriba();}

  if (fase === -1) {
    return <Caratula paso={paso} tipo="retos_temperamento" onEmpezar={() => ir(0)} />;
  }

  // Cada página mide lo que su contenido (antes tenían un alto mínimo de casi toda la pantalla y quedaba hueco).
  const tarjetaFija = { ...tarjeta, display: 'flex', flexDirection: 'column' };
  const h2 = { fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 12px', textWrap: 'balance' };
  const intro = { fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.65, margin: '0 0 18px' };
  const nav = (anterior, siguiente, texto = tx('portal.ej.comun.siguiente')) =>
  <BotonesPaso style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 28 }}>
      {anterior ? <button type="button" onClick={anterior} style={ESTILO_BTN_ANT}>{tx('portal.ej.comun.anterior')}</button> : <span />}
      <button type="button" onClick={siguiente} style={ESTILO_BTN_SIG}>{texto}</button>
    </BotonesPaso>;


  const enlaceDiagrama = (codigo) => DIAGRAMA_TEMP[codigo] &&
  <button type="button" onClick={() => setLbSrc(DIAGRAMA_TEMP[codigo])} style={{ ...ESTILO_LINK_DIAGRAMA, alignSelf: 'flex-start' }}>
      <IconoLupa /> {tx('portal.ej.comun.ver_diagrama_de')} {TEMP_NOMBRE[codigo]}
    </button>;

  // Columna de un temperamento: su ficha y, debajo, el enlace a su diagrama.
  const columnaTemp = (codigo, etiqueta) =>
  <div key={codigo} style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>
      <FichaTemperamento codigo={codigo} etiqueta={etiqueta} />
      {enlaceDiagrama(codigo)}
    </div>;

  const dosColumnas = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginBottom: 20, alignItems: 'start' };

  let contenido;
  const cajaFD = (tipo) => tipo === 'facilita' ?
  <div style={{ padding: '16px 18px', background: SUCCESS_BG, borderLeft: `3px solid ${SUCCESS}` }}>
      <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color: SUCCESS_DK, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{tx('portal.ej.retostemperamento.favorece')}</div>
      <div style={{ fontFamily: FONT_BODY, fontSize: 18, color: SUCCESS_DK, lineHeight: 1.55 }}>{fd.facilita}</div>
    </div> :

  <div style={{ padding: '16px 18px', background: ERROR_BG, borderLeft: `3px solid ${ERROR}` }}>
      <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color: ERROR_DK, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>{tx('portal.ej.comun.dificulta')}</div>
      <div style={{ fontFamily: FONT_BODY, fontSize: 18, color: ERROR_DK, lineHeight: 1.55 }}>{fd.dificulta}</div>
    </div>;

  if (fase === 0 || fase === 1) {
    const facilita = fase === 0;
    contenido =
    <div className="vl-pag" style={tarjetaFija}>
        <h2 style={h2}>{facilita ? tx('portal.ej.retostemperamento.lo_que_tu_temperamento_te') : tx('portal.ej.retostemperamento.lo_que_tu_temperamento_te_2')}</h2>
        <p style={intro}>{tx('portal.ej.retostemperamento.tu_temperamento_primario_favorece_la')}</p>
        {/* En línea: tu temperamento (con su diagrama) y lo que favorece o dificulta. */}
        {/* Rejilla 2×2: arriba las dos cajas a la misma altura; debajo, el diagrama bajo tu temperamento. */}
        <div className="vl-retos-fd" style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
          <style>{`.vl-retos-fd { grid-template-columns: 1fr; } @media (min-width: 640px) { .vl-retos-fd { grid-template-columns: 1fr 1fr; } .vl-retos-fd > .vl-retos-enlace { grid-row: 2; grid-column: 1; } }`}</style>
          <FichaTemperamento codigo={p} etiqueta={tx('portal.ej.retostemperamento.tu_temperamento_primario')} />
          {fd && cajaFD(facilita ? 'facilita' : 'dificulta')}
          {DIAGRAMA_TEMP[p] && <div className="vl-retos-enlace">{enlaceDiagrama(p)}</div>}
        </div>
        <div>
          <label style={ESTILO_ENUNCIADO}>{facilita ? tx('portal.ej.comun.lo_que_mi_temperamento_me') : tx('portal.ej.retostemperamento.lo_que_mi_temperamento_me')}</label>
          {facilita ?
        <textarea key="f" value={textoFacilita} onChange={(e) => setTextoFacilita(e.target.value)} placeholder={tx('portal.ej.comun.reflexiona')} style={ESTILO_RESPUESTA} /> :

        <textarea key="d" value={textoDificulta} onChange={(e) => setTextoDificulta(e.target.value)} placeholder={tx('portal.ej.comun.reflexiona')} style={ESTILO_RESPUESTA} />
        }
          <EjemploColapsable
          texto={facilita ? paso.ejemplos_facilita?.[p] : paso.ejemplos_dificulta?.[p]}
          abierto={ejemploAbierto[facilita ? 'facilita' : 'dificulta']}
          onToggle={() => setEjemploAbierto((prev) => ({ ...prev, [facilita ? 'facilita' : 'dificulta']: !prev[facilita ? 'facilita' : 'dificulta'] }))} />
        
        </div>
        {nav(facilita ? null : () => ir(0), () => ir(fase + 1))}
      </div>;

  } else if (fase === 2) {
    contenido =
    <div className="vl-pag" style={{ ...tarjeta, display: 'flex', flexDirection: 'column' }}>
        <h2 style={h2}>{tx('portal.ej.comun.tu_virtud_desafio')}</h2>
        <p style={intro}>{tx('portal.ej.retostemperamento.cada_temperamento_tiene_una_virtud')}</p>
        <div className="vl-pag-cuerpo" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ padding: '16px 20px', background: BEIGE, borderLeft: `4px solid ${TEMP_COLORS[p] ?? GOLD_REF}` }}>
            <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 4 }}>{tx('portal.ej.comun.tu_virtud_desafio')}</div>
            <div style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY }}>{virtudDesafio}</div>
          </div>
          <p style={{ ...intro, margin: 0 }}>
            {paso.virtud_desafio_desc?.[virtudDesafio] ?? t('portal.curso.virtud_desafio_generica')}
          </p>
        </div>
        {nav(() => ir(1), () => ir(3))}
      </div>;

  } else {
    contenido =
    <div className="vl-pag" style={tarjetaFija}>
        <h2 style={h2}>{tx('portal.ej.retostemperamento.tu_temperamento_secundario')}</h2>
        <p style={intro}>{tx('portal.ej.retostemperamento.tu_temperamento_secundario_puede_compensar')}</p>
        {s &&
      <div style={dosColumnas}>
            {columnaTemp(p, t('portal.curso.primario'))}
            {columnaTemp(s, t('portal.curso.secundario'))}
          </div>
      }
        {compensa &&
      <div style={{ padding: '16px 20px', background: SUCCESS_BG, borderLeft: `3px solid ${SUCCESS}`, marginBottom: 16 }}>
            <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: SUCCESS_DK, lineHeight: 1.6, margin: 0 }}>
              {tx('portal.ej.retostemperamento.como')} {TEMP_NOMBRE[p]}/{TEMP_NOMBRE[s]}, {compensa}.
            </p>
          </div>
      }
        <div>
          <label style={ESTILO_ENUNCIADO}>{tx('portal.ej.retostemperamento.que_defectos_de_tu_temperamento')}</label>
          <textarea value={textoDefectos} onChange={(e) => setTextoDefectos(e.target.value)} placeholder={tx('portal.ej.comun.reflexiona')} style={ESTILO_RESPUESTA} />
          <EjemploColapsable texto={paso.ejemplos_defectos?.[perfil]} abierto={ejemploAbierto.defectos} onToggle={() => setEjemploAbierto((prev) => ({ ...prev, defectos: !prev.defectos }))} />
        </div>
        {nav(() => ir(2), () => onComplete({ visto: true, textoFacilita, textoDificulta, textoDefectos }), tx('portal.ej.comun.continuar'))}
      </div>;

  }

  return (
    <Shell titulo={paso.titulo} actual={fase + 1} total={4}>
      {contenido}
      {lbSrc && <Lightbox src={lbSrc} alt={tx('portal.ej.comun.diagrama_de_temperamento')} onClose={() => setLbSrc(null)} />}
    </Shell>);

}

/* ─── CÍRCULO DE PERSONAS ─── */

const GRUPOS_SIMPLE = perezoso(() => [
['familia', tx('portal.ej.grupossimple.familia')],
['amigos', tx('portal.ej.grupossimple.amigos')],
['trabajo', tx('portal.ej.grupossimple.trabajo_estudios')],
['otros', tx('portal.ej.grupossimple.otros')]]
);

const MINI_PREGUNTAS_IDX = [0, 1, 2, 3, 5, 7];

const DIAG_IMPOSIBLE = new Set(['COL-FLE', 'FLE-COL', 'MEL-SAN', 'SAN-MEL']);

export function CirculoPersonas({ paso, user, onComplete }) {
  const [fase, setFase] = useState('intro');
  const [nombre, setNombre] = useState('');
  const [grupo, setGrupo] = useState(null);
  const [respuestas, setRespuestas] = useState([]);
  const [preguntaIdx, setPreguntaIdx] = useState(0);
  const [notas, setNotas] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [personas, setPersonas] = useState([]);
  const [copiado, setCopiado] = useState(false);
  const temp = paso.temperamento_tema;

  const [ordenOpciones] = useState(() =>
  MINI_PREGUNTAS_IDX.map(() => {
    const o = [...TEMPS];
    for (let i = o.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [o[i], o[j]] = [o[j], o[i]];
    }
    return o;
  })
  );

  if (fase === 'intro') {
    return <Caratula paso={paso} tipo="circulo_personas" onEmpezar={() => setFase('datos')} />;
  }

  function calcularResultado() {
    const puntos = { COL: 0, MEL: 0, SAN: 0, FLE: 0 };
    for (const r of respuestas) if (puntos[r] !== undefined) puntos[r] += 1;
    const resto = TEMPS.filter((k) => k !== temp).sort((a, b) => puntos[b] - puntos[a]);
    let secundario = puntos[resto[0]] >= 2 ? resto[0] : null;
    const noSe = respuestas.filter((r) => r === NO_SE).length;
    const confianza = noSe <= 1 ? 'media' : 'baja';
    const imposible = secundario && DIAG_IMPOSIBLE.has(`${temp}-${secundario}`);
    if (imposible) secundario = null;
    return { puntos, secundario, confianza, imposible, indeterminado: !secundario && !imposible };
  }

  function responder(tempCode) {
    const nuevas = [...respuestas, tempCode];
    setRespuestas(nuevas);
    if (preguntaIdx < MINI_PREGUNTAS_IDX.length - 1) {
      setPreguntaIdx(preguntaIdx + 1);
    } else {
      setFase('resumen');
    }
  }

  function retrocederPregunta() {
    if (preguntaIdx > 0) {
      setRespuestas(respuestas.slice(0, -1));
      setPreguntaIdx(preguntaIdx - 1);
    } else {
      setFase('datos');
      setRespuestas([]);
      setPreguntaIdx(0);
    }
  }

  async function guardar() {
    const n = nombre.trim();
    if (!n || !grupo || !user?.id) return;
    setGuardando(true);
    try {
      const { puntos, secundario, confianza } = calcularResultado();
      const { crearPersona, anotarObservacion } = await import('../account/personas');
      const estimacion = { primario: temp, secundario, confianza, puntos, respuestas };
      const persona = await crearPersona(user.id, { nombre: n, grupo }, estimacion);
      if (notas.trim() && persona?.id) {
        // 'otro': la tabla solo admite las situaciones de la ficha (no hay una propia de la formación).
        await anotarObservacion(user.id, persona.id, {
          situacion: 'otro', palabra: null, temperamento: null, linea: notas.trim().slice(0, 280)
        });
      }
      setPersonas((prev) => [...prev, { nombre: n, grupo, primario: temp, secundario }]);
      setNombre('');
      setGrupo(null);
      setRespuestas([]);
      setPreguntaIdx(0);
      setNotas('');
      setFase('datos');
    } catch (err) {
      console.error('Error al guardar persona:', err);
    } finally {
      setGuardando(false);
    }
  }

  const preguntaActual = fase === 'test' ? PREGUNTAS[MINI_PREGUNTAS_IDX[preguntaIdx]] : null;
  const resultado = fase === 'resumen' ? calcularResultado() : null;

  const pasoShell = fase === 'datos' || fase === 'listado' ? 1 : fase === 'test' ? 2 : 3;
  return (
    <Shell titulo={paso.titulo} actual={pasoShell} total={3}>
      <div className="vl-pag" style={{ ...tarjeta }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
          {RETRATO_TEMP[temp] && <img src={RETRATO_TEMP[temp]} alt={TEMP_NOMBRE[temp]} style={{ width: 64, height: 64, objectFit: 'cover', mixBlendMode: 'multiply', borderRadius: 4, flexShrink: 0 }} />}
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: 0 }}>
            {fase === 'test' ? tx('portal.ej.frases.como_reacciona', { nombre: nombre.trim() }) : fase === 'resumen' ? tx('portal.ej.frases.resultado_estimado', { nombre: nombre.trim() }) : tx('portal.ej.frases.conoces_a_algun', { temperamento: (TEMP_NOMBRE[temp] || '').toLowerCase() })}
          </h2>
        </div>

        {/* ── FASE DATOS ── */}
        {fase === 'datos' && <>
          <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: MUTED, lineHeight: 1.65, margin: '0 0 8px' }}>
            {paso.pregunta}
          </p>
          <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: NAVY, lineHeight: 1.5, margin: '0 0 22px', fontStyle: 'italic' }}>
            {TEMP_NOMBRE[temp]}{tx('portal.ej.comun.dos_puntos')} {paso.descripcion_temp}
          </p>

          {personas.length > 0 &&
          <div style={{ marginBottom: 18 }}>
              <div style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>
                {tx('portal.ej.circulopersonas.personas_anadidas')}
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {personas.map((p, i) => {
                const pendiente = p.grupo === 'pendiente';
                return (
                  <span key={i} style={{
                    fontFamily: FONT_BODY, fontSize: 17, padding: '6px 14px',
                    background: pendiente ? BEIGE : SUCCESS_BG,
                    border: `1px solid ${pendiente ? GOLD_REF : SUCCESS}`,
                    color: pendiente ? NAVY : SUCCESS_DK
                  }}>
                      {p.nombre}{p.secundario ? ` · ${TEMP_NOMBRE[p.secundario]}` : ''}
                      {pendiente && <span style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, marginLeft: 6 }}>{tx('portal.ej.circulopersonas.pendiente')}</span>}
                    </span>);

              })}
              </div>
            </div>
          }

          <div style={{ marginBottom: 14 }}>
            <label style={ESTILO_ENUNCIADO}>
              {tx('portal.ej.circulopersonas.nombre_o_apodo')}
            </label>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder={tx('portal.ej.circulopersonas.ej_maria_mi_jefe_el')}
              maxLength={40}
              autoComplete="off"
              style={{
                width: '100%', padding: '14px 18px', boxSizing: 'border-box', outline: 'none',
                border: `1px solid ${LINE}`, fontFamily: FONT_BODY, fontSize: 18, color: NAVY,
                background: BEIGE
              }} />
            
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={ESTILO_ENUNCIADO}>
              {tx('portal.ej.circulopersonas.de_que_entorno')}
            </label>
            <FilaOpciones gap={8}>
              {GRUPOS_SIMPLE.map(([key, label]) =>
              <button key={key} type="button" onClick={() => setGrupo(grupo === key ? null : key)} style={{
                fontFamily: FONT_BODY, fontSize: 17, padding: '8px 16px',
                border: `1.5px solid ${grupo === key ? NAVY : LINE}`,
                background: grupo === key ? NAVY : PAPER,
                color: grupo === key ? PAPER : NAVY,
                borderRadius: 0, cursor: 'pointer', transition: 'all 150ms ease'
              }}>
                  {label}
                </button>
              )}
            </FilaOpciones>
          </div>

          <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, lineHeight: 1.6, margin: '0 0 6px', fontStyle: 'italic' }}>
            {tx('portal.ej.circulopersonas.a_continuacion_haras_un_breve')} {nombre.trim() || tx('portal.ej.circulopersonas.esa_persona')}.
          </p>

          <BotonesPaso style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginTop: 'auto', paddingTop: 24 }}>
            {/* Solo «Saltar» si aún no hay nadie: «Terminar» y «Siguiente» parecían lo mismo. */}
            {personas.length === 0 ?
            <button type="button" onClick={() => onComplete({ personas: 0 })} style={ESTILO_BTN_ANT}>
                {tx('portal.ej.circulopersonas.saltar_este_paso')}
              </button> :
            <span />}
            <button type="button" onClick={() => {setFase('test');setPreguntaIdx(0);setRespuestas([]);}} disabled={!nombre.trim() || !grupo} style={{
              ...ESTILO_BTN_SIG,
              background: nombre.trim() && grupo ? GOLD_REF : LINE,
              cursor: nombre.trim() && grupo ? 'pointer' : 'default'
            }}>
              {tx('portal.ej.comun.siguiente')}
            </button>
          </BotonesPaso>
        </>}

        {/* ── FASE LISTADO ── */}
        {fase === 'listado' && <>
          <h3 style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, margin: '0 0 6px', textAlign: 'center' }}>
            {tx('portal.ej.circulopersonas.personas_anadidas')}
          </h3>
          <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, textAlign: 'center', margin: '0 0 20px' }}>
            {personas.length === 1 ? tx('portal.ej.circulopersonas.1_persona') : tx('portal.ej.circulopersonas.n_personas', { n: personas.length })}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 24 }}>
            {personas.map((p, i) => {
              const grupoLabel = GRUPOS_SIMPLE.find(([k]) => k === p.grupo)?.[1] ?? p.grupo;
              return (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: 14,
                  padding: '14px 18px', background: PAPER,
                  borderLeft: `4px solid ${TEMP_COLORS[p.primario] ?? GOLD_REF}`,
                  border: `1px solid ${LINE}`, borderLeftWidth: 4, borderLeftColor: TEMP_COLORS[p.primario] ?? GOLD_REF
                }}>
                  <span style={{
                    display: 'inline-grid', placeItems: 'center', width: 38, height: 38, borderRadius: '50%',
                    background: TEMP_COLORS[p.primario] ? `${TEMP_COLORS[p.primario]}22` : BEIGE,
                    fontFamily: FONT_SLAB, fontSize: 16, fontWeight: 700, color: TEMP_COLORS[p.primario] ?? NAVY,
                    flexShrink: 0
                  }}>
                    {i + 1}
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY }}>
                      {p.nombre}
                    </div>
                    <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, marginTop: 2 }}>
                      {grupoLabel} · {TEMP_NOMBRE[p.primario]}{p.secundario ? ` / ${TEMP_NOMBRE[p.secundario]}` : ''}
                    </div>
                  </div>
                </div>);

            })}
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => setFase('datos')} style={{
              fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY,
              background: PAPER, border: `1.5px solid ${LINE}`, borderRadius: 0,
              padding: '14px 24px', cursor: 'pointer', flex: 1, minWidth: 160
            }}>
              {tx('portal.ej.circulopersonas.anadir_otra_persona')}
            </button>
            <button type="button" onClick={() => onComplete({ personas: personas.length })} style={{
              fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
              background: GOLD_REF, border: 'none', borderRadius: 0,
              padding: '14px 36px', cursor: 'pointer', flex: 1, minWidth: 160
            }}>
              {tx('portal.ej.comun.continuar')}
            </button>
          </div>
        </>}

        {/* ── FASE TEST (6 preguntas) ── */}
        {fase === 'test' && preguntaActual && <>
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, margin: '0 0 6px' }}>
            {tx('portal.ej.circulopersonas.piensa_en_como_reacciona')} {nombre.trim()}{tx('portal.ej.circulopersonas.no_en_como_es_por')}
          </p>
          <div style={{ ...barraFondo, margin: '12px 0 8px', height: 6 }}>
            <div style={{ height: '100%', width: `${Math.round((preguntaIdx + 1) / MINI_PREGUNTAS_IDX.length * 100)}%`, background: GOLD_REF_DK, transition: 'width 400ms ease' }} />
          </div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, marginBottom: 22 }}>
            {tx('portal.ej.circulopersonas.pregunta')} {preguntaIdx + 1} {tx('portal.ej.comun.de')} {MINI_PREGUNTAS_IDX.length}
          </div>

          <p style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: NAVY, margin: '0 0 18px', lineHeight: 1.45 }}>
            {tx(`portal.ej.minitest.p${MINI_PREGUNTAS_IDX[preguntaIdx]}.q`)}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 16 }}>
            {ordenOpciones[preguntaIdx].map((tKey) =>
            <button key={tKey} type="button" onClick={() => responder(tKey)} style={{
              fontFamily: FONT_BODY, fontSize: 18, padding: '14px 18px', textAlign: 'left',
              border: `1.5px solid ${LINE}`, background: PAPER, color: NAVY,
              borderRadius: 0, cursor: 'pointer', transition: 'all 150ms ease', lineHeight: 1.45
            }}
            onMouseEnter={(e) => {e.currentTarget.style.borderColor = GOLD_REF;e.currentTarget.style.background = '#fffbf0';}}
            onMouseLeave={(e) => {e.currentTarget.style.borderColor = LINE;e.currentTarget.style.background = PAPER;}}>
              
                {tx(`portal.ej.minitest.p${MINI_PREGUNTAS_IDX[preguntaIdx]}.${tKey}`)}
              </button>
            )}
            <button type="button" onClick={() => responder(NO_SE)} style={{
              fontFamily: FONT_BODY, fontSize: 17, padding: '10px 18px', textAlign: 'center',
              border: `1px dashed ${LINE}`, background: 'transparent', color: MUTED,
              borderRadius: 0, cursor: 'pointer', fontStyle: 'italic'
            }}>
              {tx('portal.ej.circulopersonas.no_lo_se')}
            </button>
          </div>

          <BotonesPaso style={{ marginTop: 'auto', paddingTop: 20 }}>
            <button type="button" onClick={retrocederPregunta} style={ESTILO_BTN_ANT}>{tx('portal.ej.comun.anterior')}</button>
          </BotonesPaso>
        </>}

        {/* ── FASE RESUMEN + NOTAS ── */}
        {fase === 'resumen' && resultado && (() => {
          const sinResultado = resultado.imposible || !resultado.secundario;
          const urlTest = 'https://virtuousleadership.com/es/tests/temperamento?utm_source=portal&utm_medium=referral&utm_campaign=conoces_alguien';
          const textoWa = tx('portal.ej.frases.invitacion_whatsapp', { url: urlTest });
          const urlWa = `https://wa.me/?text=${encodeURIComponent(textoWa)}`;
          return <>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginBottom: 14 }}>
            <FichaTemperamento codigo={temp} etiqueta={tx('portal.ej.comun.primario')} />
            {resultado.secundario ? <FichaTemperamento codigo={resultado.secundario} etiqueta={tx('portal.ej.circulopersonas.secundario_estimado')} /> :
              <div style={{ padding: '14px 18px', background: BEIGE, borderLeft: `3px solid ${LINE}` }}>
                <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{tx('portal.ej.comun.secundario')}</div>
                <div style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: MUTED, marginTop: 4 }}>{tx('portal.ej.circulopersonas.no_determinado')}</div>
              </div>
              }
          </div>

          {sinResultado ?
            <div style={{ padding: '16px 20px', background: WARNING_BG, border: `1px solid ${GOLD_REF_LT}`, marginBottom: 20 }}>
              <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: NAVY, margin: '0 0 6px', lineHeight: 1.6 }}>
                {resultado.imposible ?
                tx('portal.ej.frases.combinacion_imposible', { temperamento: TEMP_NOMBRE[temp] }) :
                tx('portal.ej.circulopersonas.las_respuestas_no_son_suficientes')}
              </p>
              <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, margin: 0, lineHeight: 1.5 }}>
                {tx('portal.ej.circulopersonas.lo_mejor_es_que')} {nombre.trim()} {tx('portal.ej.circulopersonas.haga_el_test_de_temperamento')}
              </p>
            </div> :

            <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED, fontStyle: 'italic', margin: '0 0 18px' }}>
              {tx('portal.ej.circulopersonas.es_una_estimacion_tuya_solo')} {nombre.trim()} {tx('portal.ej.circulopersonas.puede_confirmarlo_haciendo_el_test')}
            </p>
            }

          {/* ── COMPARTIR TEST ── */}
          <div style={{ borderTop: `1px solid ${LINE}`, margin: '0 0 20px', paddingTop: 16 }}>
            <p style={{ fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600, color: NAVY, margin: '0 0 10px' }}>
              {tx('portal.ej.circulopersonas.invita_a')} {nombre.trim()} {tx('portal.ej.circulopersonas.a_hacer_el_test_completo')}
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button type="button" onClick={() => {navigator.clipboard.writeText(urlTest).then(() => {setCopiado(true);setTimeout(() => setCopiado(false), 2000);});}} style={{
                  fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600, padding: '10px 20px',
                  border: `1.5px solid ${NAVY}`, background: copiado ? NAVY : PAPER,
                  color: copiado ? PAPER : NAVY, borderRadius: 0, cursor: 'pointer',
                  transition: 'all 150ms ease', minWidth: 140
                }}>
                {copiado ? tx('portal.ej.circulopersonas.enlace_copiado') : tx('portal.ej.circulopersonas.copiar_enlace')}
              </button>
              <a href={urlWa} target="_blank" rel="noopener noreferrer" style={{
                  fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600, padding: '10px 20px',
                  border: `1.5px solid #25d366`, background: '#25d366', color: '#fff',
                  borderRadius: 0, textDecoration: 'none', textAlign: 'center', minWidth: 140,
                  display: 'inline-block'
                }}>
                {tx('portal.ej.circulopersonas.compartir_por_whatsapp')}
              </a>
            </div>
          </div>

          <div style={{ marginBottom: 20 }}>
            <label style={ESTILO_ENUNCIADO}>
              {tx('portal.ej.circulopersonas.notas_sobre')} {nombre.trim()} <span style={{ fontWeight: 400, color: MUTED }}>{tx('portal.ej.circulopersonas.opcional')}</span>
            </label>
            <textarea
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder={tx('portal.ej.circulopersonas.observaciones_como_le_tratas_lo')}
                rows={3}
                style={{
                  width: '100%', padding: '16px 18px', boxSizing: 'border-box', outline: 'none',
                  border: `1px solid ${LINE}`, fontFamily: FONT_BODY, fontSize: 18, color: NAVY,
                  background: BEIGE, resize: 'vertical', minHeight: 100, lineHeight: 1.6
                }} />
              
          </div>

          <BotonesPaso style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button type="button" onClick={() => {setFase('test');setRespuestas(respuestas.slice(0, -1));setPreguntaIdx(MINI_PREGUNTAS_IDX.length - 1);}} style={ESTILO_BTN_ANT}>
              {tx('portal.ej.comun.anterior')}
            </button>
            <button type="button" onClick={guardar} disabled={guardando} style={{
                fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600,
                color: '#fff', background: GOLD_REF,
                border: 'none', borderRadius: 0, padding: '14px 36px', cursor: 'pointer',
                transition: 'all 150ms ease', marginLeft: 'auto'
              }}>
              {guardando ? tx('portal.ej.circulopersonas.guardando') : tx('portal.ej.circulopersonas.guardar_persona')}
            </button>
          </BotonesPaso>
        </>;
        })()}
      </div>
    </Shell>);

}

/* ─── CONCLUSIÓN DE MÓDULO ─── */

export function ConclusionModulo({ paso, completados, pendientes = [], onContinuar, onVolver, irA }) {
  const aprendizajes = paso.aprendizajes ?? [];
  const ejercicios = paso.ejercicios_evaluables ?? [];
  const hayPendientes = pendientes.length > 0;

  const scores = ejercicios.map((e) => {
    const id = typeof e === 'string' ? e : e.id;
    const label = typeof e === 'string' ? '' : e.label ?? '';
    const c = completados[id];
    if (!c || typeof c.aciertos !== 'number') return null;
    return { id, label, aciertos: c.aciertos, total: c.total };
  }).filter(Boolean);

  const hayEvaluables = scores.length > 0;
  const todosACero = hayEvaluables && scores.every((s) => s.aciertos === 0);
  const bloqueado = todosACero || hayPendientes;

  const ETIQUETAS = {
    video: tx('portal.ej.comun.video'), quiz: tx('portal.ej.comun.cuestionario'), define: tx('portal.ej.comun.definiciones'), desliza: tx('portal.ej.conclusionmodulo.desliza'),
    identifica: tx('portal.ej.conclusionmodulo.identifica'), test_profundo: tx('portal.ej.conclusionmodulo.test'), reflexion_piramide: tx('portal.ej.comun.reflexion'),
    temperamento_magnanimidad: tx('portal.ej.comun.temperamento'), temperamento_perfil: tx('portal.ej.conclusionmodulo.tu_perfil'),
    retos_temperamento: tx('portal.ej.comun.retos'), circulo_personas: tx('portal.ej.conclusionmodulo.circulo_de_personas'),
    reflexion_guiada: tx('portal.ej.comun.reflexion'), plan_crecimiento: tx('portal.ej.comun.plan_de_crecimiento'),
    test_caracter: tx('portal.ej.comun.test_de_caracter'), test_corazon: tx('portal.ej.comun.test_del_corazon')
  };

  return (
    <div>
      <div style={tarjetaCentrada}>
        <div style={{ textAlign: 'center', padding: '0 0 10px' }}>
          <span style={{
            display: 'inline-grid', placeItems: 'center', width: 72, height: 72, borderRadius: '50%',
            background: bloqueado ? ERROR_BG : SUCCESS_BG,
            border: `2px solid ${bloqueado ? ERROR : SUCCESS}`,
            fontFamily: FONT_SLAB, fontSize: 32, fontWeight: 700,
            color: bloqueado ? ERROR_DK : SUCCESS_DK
          }}>
            {bloqueado ? '✗' : '✓'}
          </span>
        </div>

        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '14px 0 6px', textAlign: 'center', lineHeight: 1.3 }}>
          {hayPendientes ?
          tx('portal.ej.conclusionmodulo.todavia_no_has_completado_todos') :
          todosACero ? tx('portal.ej.conclusionmodulo.modulo_no_superado') : paso.modulo_completado || tx('portal.ej.frases.modulo_n_completado', { n: paso.modulo_numero + 1 })}
        </h2>
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, textAlign: 'center', margin: '0 0 20px' }}>
          {paso.modulo_titulo}
        </p>

        {hayPendientes &&
        <div style={{ padding: '16px 20px', background: ERROR_BG, borderLeft: `3px solid ${ERROR}`, marginBottom: 20, lineHeight: 1.6 }}>
            <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color: ERROR_DK, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
              {tx('portal.ej.conclusionmodulo.debes_finalizar_los_siguientes_pasos')}
            </div>
            <ul style={{ margin: 0, paddingLeft: 0, listStyle: 'none' }}>
              {pendientes.map((p) =>
            <li key={p.id} style={{ marginBottom: 8 }}>
                  <button type="button" onClick={() => irA && irA(p.id)} style={{
                background: 'none', border: 'none', padding: '6px 0', cursor: 'pointer',
                fontFamily: FONT_BODY, fontSize: 16, color: GOLD_REF_DK, fontWeight: 600,
                textDecoration: 'underline', textAlign: 'left'
              }}>
                    {ETIQUETAS[p.tipo] ?? p.tipo}{tx('portal.ej.comun.dos_puntos')} {p.titulo}
                  </button>
                </li>
            )}
            </ul>
          </div>
        }

        {!hayPendientes && (() => {
          const items = [];
          scores.forEach((s) => {
            const pct = s.total > 0 ? Math.round(s.aciertos / s.total * 100) : 0;
            const ok = pct > 0;
            items.push(
              <div key={s.id} style={{ padding: '18px 20px', background: PAPER, border: `1px solid ${LINE}`, textAlign: 'center' }}>
                <div style={{ fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: ok ? pct >= 70 ? SUCCESS_DK : WARNING_DK : ERROR_DK }}>
                  {s.aciertos} {tx('portal.ej.comun.de')} {s.total}
                </div>
                {s.label &&
                <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, marginTop: 4 }}>
                    {s.label}
                  </div>
                }
              </div>
            );
          });
          ejercicios.forEach((e) => {
            const id = typeof e === 'string' ? e : e.id;
            const label = typeof e === 'string' ? '' : e.label ?? '';
            const c = completados[id];
            if (!c || typeof c.aciertos === 'number') return;
            items.push(
              <div key={id} style={{ padding: '18px 20px', background: PAPER, border: `1px solid ${LINE}`, textAlign: 'center' }}>
                <span style={{ display: 'inline-grid', placeItems: 'center', width: 36, height: 36, borderRadius: '50%', background: SUCCESS_BG, border: `2px solid ${SUCCESS}`, fontFamily: FONT_SLAB, fontSize: 18, fontWeight: 700, color: SUCCESS_DK }}>✓</span>
                {label &&
                <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, marginTop: 8 }}>{label}</div>
                }
              </div>
            );
          });
          if (items.length === 0) return null;
          return (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 20 }}>
              {items}
            </div>);

        })()}

        {!hayPendientes && !bloqueado && aprendizajes.length > 0 &&
        <div style={{ padding: '16px 20px', background: BEIGE, borderLeft: `3px solid ${GOLD_REF}`, marginBottom: 20, lineHeight: 1.6 }}>
            <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
              {tx('portal.ej.conclusionmodulo.en_este_modulo_has_aprendido')}
            </div>
            <ul style={{ margin: 0, paddingLeft: 20 }}>
              {aprendizajes.map((a, i) =>
            <li key={i} style={{ fontFamily: FONT_BODY, fontSize: 16, color: NAVY, marginBottom: 6 }}>{a}</li>
            )}
            </ul>
          </div>
        }

        {!hayPendientes && todosACero &&
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: ERROR_DK, textAlign: 'center', margin: '0 0 8px', lineHeight: 1.5 }}>
            {tx('portal.ej.conclusionmodulo.necesitas_aprobar_los_cuestionarios_para')}
          </p>
        }

        <BotonesPaso style={{ display: 'flex', justifyContent: 'center', gap: 14, marginTop: 24, marginBottom: 8, flexWrap: 'wrap' }}>
          {bloqueado ?
          <button type="button" onClick={onVolver} style={{
            fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600, color: NAVY,
            background: BEIGE, border: `1.5px solid ${LINE}`, borderRadius: 0,
            padding: '16px 32px', cursor: 'pointer'
          }}>
              {tx('portal.ej.conclusionmodulo.volver_al_modulo')}
            </button> :

          <button type="button" onClick={() => onContinuar({ completado: true })} style={{
            fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 48px', cursor: 'pointer'
          }}>
              {tx('portal.ej.conclusionmodulo.siguiente_modulo')}
            </button>
          }
        </BotonesPaso>
      </div>
    </div>);

}

export function ReflexionGuiada({ paso, temperamento, onComplete }) {
  const raw = paso.parrafos ?? [];
  const parrafos = raw.reduce((acc, p) => {
    if (p.tipo === 'generico') {
      acc.push(p.texto);
    } else if (p.tipo === 'condicional' && p.variantes) {
      const texto = p.variantes[temperamento?.primary];
      if (texto) acc.push(texto);
    }
    return acc;
  }, []);

  const paginas = parrafos.length <= 2 ?
  parrafos.map((t) => [t]) :
  [[parrafos[0], parrafos[1]], parrafos.slice(2)];

  const [idx, setIdx] = useState(0);
  const [visible, setVisible] = useState(true);

  function siguiente() {
    setVisible(false);
    setTimeout(() => {
      if (idx < paginas.length - 1) {
        setIdx(idx + 1);
        setVisible(true);
        subirArriba();
      } else {
        onComplete({});
      }
    }, 300);
  }

  if (!paginas.length) {
    onComplete({});
    return null;
  }

  const pag = paginas[idx];
  const esUltima = idx === paginas.length - 1;

  return (
    <Shell titulo={tx('portal.ej.comun.reflexion')} actual={idx + 1} total={paginas.length}>
      <div className="vl-pag" style={tarjeta}>
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 12px' }}>
          {tx('portal.ej.reflexionguiada.reflexion_guiada')}
        </h2>

        <div className="vl-pag-cuerpo" style={{
          opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(12px)',
          transition: 'opacity 300ms ease, transform 300ms ease',
          display: 'flex', flexDirection: 'column', gap: 14
        }}>
          {pag.map((texto, i) =>
          <p key={i} style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: 0 }}>
              {texto}
            </p>
          )}
        </div>

        <BotonesPaso style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 32 }}>
          <button type="button" onClick={siguiente} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0,
            padding: '14px 36px', cursor: 'pointer'
          }}>
            {esUltima ? tx('portal.ej.comun.continuar') : tx('portal.ej.comun.siguiente')}
          </button>
        </BotonesPaso>
      </div>
    </Shell>);

}

/* ─── TEST DE CARÁCTER (E2) — embebido en formación ─── */

const CHAR_VIRTUE_ORDER = ['P', 'C', 'S', 'J', 'M', 'H'];
const CHAR_FACES = { P: faceP, C: faceC, S: faceS, J: faceJ, M: faceM, H: faceH };
const CHAR_COLORS = {
  P: { color: '#5B8C5A' }, C: { color: '#C0392B' }, S: { color: '#2980B9' },
  J: { color: '#8E44AD' }, M: { color: '#D4A017' }, H: { color: '#16A085' }
};

const { order: CHAR_CANONICAL, groups: CHAR_GROUPS } = (() => {
  const groups = Object.fromEntries(CHAR_VIRTUE_ORDER.map((v) => [v, []]));
  CHARACTER_TEST.questions.forEach((q, i) => {
    const v = q.code && q.code[0];
    if (groups[v]) groups[v].push(i);else
    groups[CHAR_VIRTUE_ORDER[0]].push(i);
  });
  const order = [];
  for (const v of CHAR_VIRTUE_ORDER) order.push(...groups[v]);
  return { order, groups };
})();

const CHAR_CUMULATIVE = (() => {
  const cum = [];
  let acc = 0;
  for (const v of CHAR_VIRTUE_ORDER) {
    acc += CHAR_GROUPS[v].length;
    cum.push(acc);
  }
  return cum;
})();

function resolveCharSupport(supportObj, key) {
  const entry = supportObj?.[key];
  if (!entry) return '';
  return entry[idiomaActual()] || entry.es || entry.en || '';
}

function CharMilestoneModal({ virtueCode, pct, onContinue }) {
  const face = CHAR_FACES[virtueCode];
  const c = CHAR_COLORS[virtueCode];
  const virtueName = resolveCharSupport(CHARACTER_SUPPORT.labels, `chResult${virtueCode}`);

  return (
    <div role="dialog" aria-modal="true" style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(27, 42, 74, 0.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
    }}>
      <div style={{
        background: PAPER, maxWidth: 440, width: '100%', borderRadius: 4,
        borderTop: `4px solid ${c.color}`,
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
        padding: '32px 28px', textAlign: 'center'
      }}>
        <div style={{ ...eyebrow, marginBottom: 4 }}>{tx('portal.ej.charmilestonemodal.virtud_completada')}</div>
        <div style={{
          margin: '4px auto 20px', width: 120, height: 120, borderRadius: '50%',
          border: `3px solid ${c.color}`, overflow: 'hidden', background: BEIGE
        }}>
          <img src={face} alt={virtueName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <h3 style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, margin: '0 0 8px' }}>
          {virtueName}
        </h3>
        <div style={{ fontFamily: FONT_SLAB, fontSize: 48, fontWeight: 600, color: c.color, lineHeight: 1, margin: '12px 0 20px' }}>
          {Math.round(pct)}%
        </div>
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.5, margin: '0 0 24px' }}>
          {tx('portal.ej.charmilestonemodal.esta_puntuacion_refleja_tu_estado')}
        </p>
        <button onClick={onContinue} style={{
          fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
          background: GOLD_REF, border: 'none', borderRadius: 0, padding: '14px 36px',
          cursor: 'pointer', width: '100%'
        }}>
          {tx('portal.ej.charmilestonemodal.continuar')}
        </button>
      </div>
    </div>);

}

function CharResultSummary({ scoreResult, onContinue }) {
  return (
    <div>
      <div style={tarjetaCentrada}>
        <div style={{ textAlign: 'center', padding: '0 0 8px' }}>
          <span style={{
            display: 'inline-grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%',
            background: BEIGE, border: `2px solid ${GOLD_REF}`,
            fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: GOLD_REF_DK
          }}>&#x2726;</span>
        </div>
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '14px 0 8px', textAlign: 'center' }}>
          {tx('portal.ej.charresultsummary.tu_perfil_de_caracter')}
        </h2>
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, textAlign: 'center', margin: '0 0 24px', lineHeight: 1.6 }}>
          {tx('portal.ej.charresultsummary.aqui_tienes_tu_resultado_en')}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12, marginBottom: 24 }}>
          {CHAR_VIRTUE_ORDER.map((code) => {
            const s = scoreResult[code];
            const c = CHAR_COLORS[code];
            const virtueName = resolveCharSupport(CHARACTER_SUPPORT.labels, s.virtue_label_key);
            return (
              <div key={code} style={{
                background: PAPER, border: `1px solid ${LINE}`, borderTop: `3px solid ${c.color}`,
                padding: '18px 14px', textAlign: 'center'
              }}>
                <div style={{ fontFamily: FONT_SLAB, fontSize: 32, fontWeight: 600, color: c.color, lineHeight: 1 }}>
                  {Math.round(s.global ?? 0)}%
                </div>
                <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: NAVY, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: 8, fontWeight: 600 }}>
                  {virtueName}
                </div>
              </div>);

          })}
        </div>

        {CHAR_VIRTUE_ORDER.map((code) => {
          const s = scoreResult[code];
          const c = CHAR_COLORS[code];
          const face = CHAR_FACES[code];
          const virtueName = resolveCharSupport(CHARACTER_SUPPORT.labels, s.virtue_label_key);
          const passiveName = resolveCharSupport(CHARACTER_SUPPORT.labels, s.passive_facet_key);
          const activeName = resolveCharSupport(CHARACTER_SUPPORT.labels, s.active_facet_key);
          return (
            <div key={code} style={{
              background: PAPER, border: `1px solid ${LINE}`, borderLeft: `4px solid ${c.color}`,
              marginBottom: 12, padding: '16px 20px',
              display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap'
            }}>
              <div style={{
                width: 48, height: 48, borderRadius: '50%', overflow: 'hidden', flexShrink: 0,
                border: `2px solid ${c.color}`, background: BEIGE
              }}>
                <img src={face} alt={virtueName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              </div>
              <div style={{ flex: '1 1 140px', minWidth: 120 }}>
                <div style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY }}>{virtueName}</div>
              </div>
              <div style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 600, color: c.color }}>
                {Math.round(s.global ?? 0)}%
              </div>
              <div style={{ width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <div style={{ padding: '8px 12px', background: BEIGE }}>
                  <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{tx('portal.ej.comun.aspecto_pasivo')}</div>
                  <div style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, fontWeight: 500 }}>{passiveName} — {Math.round(s.passive ?? 0)}%</div>
                </div>
                <div style={{ padding: '8px 12px', background: BEIGE }}>
                  <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{tx('portal.ej.comun.aspecto_activo')}</div>
                  <div style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, fontWeight: 500 }}>{activeName} — {Math.round(s.active ?? 0)}%</div>
                </div>
              </div>
            </div>);

        })}

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24, marginBottom: 0 }}>
          <button type="button" onClick={onContinue} style={{
            fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 48px', cursor: 'pointer'
          }}>
            {tx('portal.ej.comun.continuar')}
          </button>
        </div>
      </div>
    </div>);

}

export function TestCaracterFormacion({ paso, onComplete }) {
  const [fase, setFase] = useState('caratula');
  const [answers, setAnswers] = useState([]);
  const [idx, setIdx] = useState(0);
  const [milestone, setMilestone] = useState(null);

  const scoreResult = useMemo(() => {
    if (fase !== 'resultado') return null;
    const canonical = new Array(CHARACTER_TEST.questions.length).fill(0);
    for (let i = 0; i < CHAR_CANONICAL.length; i++) {
      canonical[CHAR_CANONICAL[i]] = answers[i] ?? 0;
    }
    return scoreCharacter(canonical, CHARACTER_TEST);
  }, [fase, answers]);

  // Mismo resultado que la web y la app: se guarda en test_results (kind 'character') y alimenta la gráfica del perfil.
  const guardadoRef = useRef(false);
  useEffect(() => {
    if (!scoreResult || guardadoRef.current) return;
    guardadoRef.current = true;
    void saveCharacterResultIfLoggedIn(scoreResult);
  }, [scoreResult]);

  function handleStart() {
    setAnswers([]);
    setIdx(0);
    setMilestone(null);
    setFase('preguntas');
  }

  function handleAnswer(value) {
    const next = [...answers];
    next[idx] = value;
    setAnswers(next);

    const total = CHAR_CANONICAL.length;
    const nextIdx = idx + 1;

    const cutoffIdx = CHAR_CUMULATIVE.indexOf(nextIdx);
    if (cutoffIdx >= 0 && cutoffIdx < CHAR_CUMULATIVE.length - 1) {
      const virtueCode = CHAR_VIRTUE_ORDER[cutoffIdx];
      const canonical = new Array(CHARACTER_TEST.questions.length).fill(0);
      for (let i = 0; i < next.length; i++) {
        canonical[CHAR_CANONICAL[i]] = next[i] ?? 0;
      }
      const res = scoreCharacter(canonical, CHARACTER_TEST);
      const pct = res?.[virtueCode]?.global ?? 0;
      setMilestone({ virtueCode, pct });
      return;
    }

    if (nextIdx < total) {
      setIdx(nextIdx);
    } else {
      setFase('resultado');
      const canonical = new Array(CHARACTER_TEST.questions.length).fill(0);
      for (let i = 0; i < next.length; i++) {
        canonical[CHAR_CANONICAL[i]] = next[i] ?? 0;
      }
      const result = scoreCharacter(canonical, CHARACTER_TEST);
      void saveCharacterResultIfLoggedIn(result);
    }
  }

  function handleMilestoneContinue() {
    setMilestone(null);
    setIdx(idx + 1);
  }

  function handleBack() {
    if (idx > 0 && !milestone) setIdx(idx - 1);
  }

  if (fase === 'caratula') {
    return (
      <Caratula
        paso={{ ...paso, descripcion: paso.descripcion }}
        tipo="test_caracter"
        modulo={null}
        onEmpezar={handleStart} />);


  }

  if (fase === 'resultado' && scoreResult) {
    return <CharResultSummary scoreResult={scoreResult} onContinue={() => onComplete({ scoreResult })} />;
  }

  const itemIdx = CHAR_CANONICAL[idx];
  const item = CHARACTER_TEST.questions[itemIdx];
  const text = item.text?.[idiomaActual()] || item.text?.es || item.text?.en || '';
  const total = CHAR_CANONICAL.length;
  const pct = total > 0 ? Math.round((idx + 1) / total * 100) : 0;

  const LIKERT = [
  { key: 'sa', value: 1, label: tx('portal.ej.testcaracterformacion.totalmente_de_acuerdo') },
  { key: 'a', value: 0.5, label: tx('portal.ej.testcaracterformacion.de_acuerdo') },
  { key: 'n', value: 0, label: tx('portal.ej.testcaracterformacion.neutral') },
  { key: 'd', value: -0.5, label: tx('portal.ej.testcaracterformacion.en_desacuerdo') },
  { key: 'sd', value: -1, label: tx('portal.ej.testcaracterformacion.totalmente_en_desacuerdo') }];


  return (
    <>
      <Shell titulo={tx('portal.ej.comun.test_de_caracter')} actual={idx + 1} total={total}>
        <div style={tarjeta}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED }}>{idx + 1} {tx('portal.ej.comun.de')} {total}</span>
            <button
              type="button"
              disabled={idx === 0 || !!milestone}
              onClick={handleBack}
              style={{
                background: 'none', border: 'none', padding: 0,
                fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
                cursor: idx > 0 && !milestone ? 'pointer' : 'default',
                opacity: idx > 0 && !milestone ? 1 : 0.3
              }}>
              
              {tx('portal.ej.comun.anterior')}
            </button>
          </div>

          <p style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 500, color: NAVY, margin: '20px 0 24px', lineHeight: 1.45 }}>
            {text}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {LIKERT.map((opt) =>
            <button
              key={opt.key}
              type="button"
              onClick={() => handleAnswer(opt.value)}
              style={{
                fontFamily: FONT_BODY, fontSize: 17, lineHeight: 1.5,
                padding: '16px 20px', border: `1.5px solid ${LINE}`,
                background: PAPER, color: NAVY, borderRadius: 0,
                cursor: 'pointer', textAlign: 'left',
                transition: 'all 160ms ease'
              }}
              onMouseOver={(e) => {e.currentTarget.style.background = GOLD_REF;e.currentTarget.style.color = '#fff';e.currentTarget.style.borderColor = GOLD_REF;}}
              onMouseOut={(e) => {e.currentTarget.style.background = PAPER;e.currentTarget.style.color = NAVY;e.currentTarget.style.borderColor = LINE;}}>
              
                {opt.label}
              </button>
            )}
          </div>
        </div>
      </Shell>
      {milestone &&
      <CharMilestoneModal
        virtueCode={milestone.virtueCode}
        pct={milestone.pct}
        onContinue={handleMilestoneContinue} />

      }
    </>);

}

export function Sintesis({ paso, temperamento, onComplete, cursoNum = 1, user, borrador, onBorrador }) {
  const map = paso.sintesis?.virtud_desafio_map ?? {};
  const p = temperamento?.primary;
  const s = temperamento?.secondary;
  const perfilSintesis = s ? `${p}-${s}` : p;
  const virtudDesafio = map[perfilSintesis] ?? map[p] ?? '';
  const [datos, setDatos] = useState({
    lo_que_facilita: '',
    lo_que_cuesta: '',
    proposito: ''
  });
  const [faseSintesis, setFaseSintesis] = useState('form');

  const [faseC3, setFaseC3] = useState('reflexion');
  const [pagRefl, setPagRefl] = useState(0);
  const [areaCrecimiento, setAreaCrecimiento] = useState(null);
  const [compromisoTexto, setCompromisoTexto] = useState('');
  useBorrador({
    valor: { datos, areaCrecimiento, compromisoTexto },
    borrador, onBorrador,
    estaVacio: () => !Object.values(datos).some((t) => t.trim()) && !areaCrecimiento && !compromisoTexto.trim(),
    hidratar: (b) => {
      if (b.datos) setDatos((prev) => ({ ...prev, ...b.datos }));
      // Síntesis ya completada: los campos vienen al primer nivel (no dentro de «datos»).
      else if (['lo_que_facilita', 'lo_que_cuesta', 'proposito'].some((k) => typeof b[k] === 'string')) {
        setDatos((prev) => ({ ...prev, lo_que_facilita: b.lo_que_facilita ?? prev.lo_que_facilita, lo_que_cuesta: b.lo_que_cuesta ?? prev.lo_que_cuesta, proposito: b.proposito ?? prev.proposito }));
      }
      if (b.areaCrecimiento) setAreaCrecimiento(b.areaCrecimiento);
      if (b.compromisoTexto) setCompromisoTexto(b.compromisoTexto);
    }
  });

  function guardar() {
    onComplete({
      temperamento_primario: temperamento?.primary,
      temperamento_secundario: temperamento?.secondary,
      virtud_desafio: virtudDesafio,
      ...datos
    });
  }

  const TEMP_NOMBRE_LOCAL = { COL: tx('portal.ej.comun.colerico'), MEL: tx('portal.ej.comun.melancolico'), SAN: tx('portal.ej.comun.sanguineo'), FLE: tx('portal.ej.comun.flematico') };

  const [verEjemploC, setVerEjemploC] = useState(false);

  /* ─── Curso 3: cierre con reflexión guiada ─── */
  if (paso.reflexion_cierre) {
    const rc = paso.reflexion_cierre;
    const nombre = user?.user_metadata?.first_name || '';
    const paginas = rc.paginas;
    const totalPags = paginas.length;

    const reemplazaNombre = (txt) => txt.replace(/\{nombre\}/g, nombre);

    const renderElemento = (elem, i) => {
      if (typeof elem === 'string') {
        const txt = reemplazaNombre(elem);
        return (
          <p key={i} style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: '0 0 12px' }}>
            {RenderTextoRico(txt)}
          </p>);

      }
      if (elem.lista) {
        return (
          <ul key={i} style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: '4px 0 12px', paddingLeft: 28 }}>
            {elem.lista.map((li, j) => <li key={j} style={{ marginBottom: 6 }}>{RenderTextoRico(reemplazaNombre(li))}</li>)}
          </ul>);

      }
      if (elem.por_temperamento) {
        const raw = elem.por_temperamento[temperamento?.primary] ?? '';
        const txt = reemplazaNombre(raw);
        const lineas = txt.split('\n').filter(Boolean);
        return (
          <div key={i}>
            {lineas.map((linea, j) =>
            <p key={j} style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: '0 0 14px' }}>
                {RenderTextoRico(linea)}
              </p>
            )}
          </div>);

      }
      return null;
    };

    // Un solo bloque «Reflexión final y tu compromiso»: misma tarjeta y misma altura en todas sus páginas.
    const tarjetaCierre = { ...tarjeta };
    const h2Cierre = { fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 14px' };

    const btnAtras = (onClick) =>
    <button type="button" onClick={onClick} style={{
      fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY,
      background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
    }}>
        {tx('portal.ej.comun.anterior')}
      </button>;


    const btnSiguiente = (onClick, disabled) =>
    <button type="button" disabled={disabled} onClick={onClick} style={{
      fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
      background: disabled ? LINE : GOLD_REF, border: 'none', borderRadius: 0, padding: '14px 36px',
      cursor: disabled ? 'default' : 'pointer'
    }}>
        {tx('portal.ej.comun.siguiente')}
      </button>;


    if (faseC3 === 'reflexion') {
      return (
        <Shell titulo={tx('portal.ej.sintesis.reflexion_final_y_tu_compromiso')} actual={pagRefl + 1} total={totalPags + 2}>
          <div className="vl-pag" style={tarjetaCierre}>
            <h2 style={h2Cierre}>{tx('portal.ej.sintesis.reflexion_final')}</h2>
            <div className="vl-pag-cuerpo" style={{ display: 'flex', flexDirection: 'column' }}>
              {paginas[pagRefl].map((elem, i) => renderElemento(elem, i))}
            </div>
            <BotonesPaso style={{ marginTop: 'auto', paddingTop: 28, display: 'flex', justifyContent: pagRefl > 0 ? 'space-between' : 'flex-end', alignItems: 'center' }}>
              {pagRefl > 0 && btnAtras(() => setPagRefl(pagRefl - 1))}
              {btnSiguiente(() => {
                if (pagRefl < totalPags - 1) setPagRefl(pagRefl + 1);else
                setFaseC3('choice');
              })}
            </BotonesPaso>
          </div>
        </Shell>);

    }

    if (faseC3 === 'choice') {
      return (
        <Shell titulo={tx('portal.ej.sintesis.reflexion_final_y_tu_compromiso')} actual={totalPags + 1} total={totalPags + 2}>
          <div className="vl-pag" style={tarjetaCierre}>
            <h2 style={h2Cierre}>{tx('portal.ej.sintesis.tu_compromiso')}</h2>
            <p style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.6, margin: '0 0 18px' }}>
              {rc.pregunta_choice.enunciado}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {rc.pregunta_choice.opciones.map((op) =>
              <button key={op.key} type="button"
              onClick={() => setAreaCrecimiento(op.key)}
              style={{
                fontFamily: FONT_BODY, fontSize: 18, color: areaCrecimiento === op.key ? '#fff' : NAVY,
                background: areaCrecimiento === op.key ? NAVY : PAPER,
                border: `1px solid ${areaCrecimiento === op.key ? NAVY : LINE}`,
                borderRadius: 0, padding: '14px 20px', cursor: 'pointer',
                textAlign: 'left', transition: 'all 200ms ease'
              }}>
                  {op.texto}
                </button>
              )}
            </div>
            <BotonesPaso style={{ marginTop: 'auto', paddingTop: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {btnAtras(() => {setFaseC3('reflexion');setPagRefl(totalPags - 1);})}
              {btnSiguiente(() => setFaseC3('compromiso'), !areaCrecimiento)}
            </BotonesPaso>
          </div>
        </Shell>);

    }

    if (faseC3 === 'compromiso') {
      const promptTexto = rc.pregunta_compromiso[areaCrecimiento] ?? '';
      const ejemploTexto = rc.ejemplo_compromiso?.[areaCrecimiento] ?? '';
      return (
        <Shell titulo={tx('portal.ej.sintesis.reflexion_final_y_tu_compromiso')} actual={totalPags + 2} total={totalPags + 2}>
          <div className="vl-pag" style={tarjetaCierre}>
            <h2 style={h2Cierre}>{tx('portal.ej.sintesis.tu_compromiso')}</h2>
            <p style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.6, margin: '0 0 18px' }}>
              {promptTexto}
            </p>
            <textarea value={compromisoTexto} onChange={(e) => setCompromisoTexto(e.target.value)}
            placeholder={tx('portal.ej.sintesis.escribe_tu_compromiso')}
            style={{
              fontFamily: FONT_BODY, fontSize: 18, padding: '16px 18px', border: `1px solid ${LINE}`,
              borderRadius: 0, outline: 'none', width: '100%', minHeight: 120, resize: 'vertical', background: '#fff'
            }} />
            {ejemploTexto &&
            <div style={{ marginTop: 16 }}>
                <button type="button" onClick={() => setVerEjemploC(!verEjemploC)} style={{
                fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
                background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: 6
              }}>
                  <IconoLupa />
                  {verEjemploC ? tx('portal.ej.sintesis.ocultar_ejemplo') : tx('portal.ej.comun.ver_ejemplo')}
                </button>
                {verEjemploC &&
              <div style={{
                marginTop: 10, padding: '14px 18px', background: BEIGE,
                borderLeft: `3px solid ${GOLD_REF}`, fontSize: 17, fontFamily: FONT_BODY,
                color: MUTED, lineHeight: 1.6, fontStyle: 'italic'
              }}>
                    {reemplazaNombre(ejemploTexto)}
                  </div>
              }
              </div>
            }
            <BotonesPaso style={{ marginTop: 'auto', paddingTop: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              {btnAtras(() => setFaseC3('choice'))}
              {btnSiguiente(() => setFaseC3('felicitacion'), !compromisoTexto.trim())}
            </BotonesPaso>
          </div>
        </Shell>);

    }

    return (
      <div>
        <div style={{ ...tarjetaCentrada, textAlign: 'center', alignItems: 'center' }}>
          <div style={{
            display: 'inline-grid', placeItems: 'center', width: 72, height: 72, borderRadius: '50%',
            background: BEIGE, border: `2px solid ${GOLD_REF}`, marginBottom: 20
          }}>
            <span style={{ fontFamily: FONT_SLAB, fontSize: 32, fontWeight: 700, color: GOLD_REF_DK, lineHeight: 1 }}>&#10003;</span>
          </div>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: NAVY, margin: '0 0 12px' }}>
            {reemplazaNombre(rc.felicitacion)}
          </h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.6, margin: '0 0 32px' }}>
            {tx('portal.ej.sintesis.tu_reflexion_y_compromiso_han')}
          </p>
          <button type="button" onClick={() => onComplete({
            area_crecimiento_humildad: areaCrecimiento,
            compromiso: compromisoTexto
          })} style={{
            fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 48px', cursor: 'pointer'
          }}>
            {tx('portal.ej.sintesis.marcar_como_completado')}
          </button>
        </div>
      </div>);

  }

  if (faseSintesis === 'felicitacion') {
    return (
      <div>
        <div style={{ ...tarjetaCentrada, textAlign: 'center', alignItems: 'center' }}>
          <div style={{
            display: 'inline-grid', placeItems: 'center', width: 72, height: 72, borderRadius: '50%',
            background: BEIGE, border: `2px solid ${GOLD_REF}`, marginBottom: 20
          }}>
            <span style={{ fontFamily: FONT_SLAB, fontSize: 32, fontWeight: 700, color: GOLD_REF_DK, lineHeight: 1 }}>&#10003;</span>
          </div>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: NAVY, margin: '0 0 12px' }}>
            {user?.user_metadata?.first_name ?
            tx('portal.ej.frases.felicidades_nombre', { nombre: user.user_metadata.first_name }) :
            tx('portal.ej.sintesis.felicidades')}
          </h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.6, margin: '0 0 32px' }}>
            {tx('portal.ej.sintesis.has_completado_el_curso')} {cursoNum}{tx('portal.ej.sintesis.tu_reflexion_y_compromiso_han_2')}
          </p>
          <button type="button" onClick={guardar} style={{
            fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 48px', cursor: 'pointer'
          }}>
            {tx('portal.ej.sintesis.marcar_como_completado')}
          </button>
        </div>
      </div>);

  }

  const campoLinea = { ...ESTILO_RESPUESTA, minHeight: 0, resize: 'none' };
  const listoSintesis = datos.lo_que_facilita.trim() && datos.lo_que_cuesta.trim() && datos.proposito.trim();
  return (
    <Shell titulo={tx('portal.ej.sintesis.mi_sintesis')} actual={1} total={1}>
      <div className="vl-pag" style={tarjeta}>
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 18px' }}>
          {tx('portal.ej.sintesis.conclusiones_del_curso')} {cursoNum}
        </h2>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 12, marginBottom: 12 }}>
          <FichaTemperamento codigo={temperamento?.primary} etiqueta={tx('portal.ej.comun.temperamento_primario')} />
          <FichaTemperamento codigo={temperamento?.secondary} etiqueta={tx('portal.ej.comun.temperamento_secundario')} />
        </div>

        <div style={{ padding: '16px 18px', background: `linear-gradient(135deg, ${BEIGE}, rgba(165,139,38,0.08))`, borderLeft: `3px solid ${GOLD_REF}`, marginBottom: 22 }}>
          <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{tx('portal.ej.comun.tu_virtud_desafio')}</div>
          <div style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: GOLD_REF_DK, marginTop: 4 }}>
            {virtudDesafio || '—'}
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <label style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={ESTILO_ENUNCIADO}>{tx('portal.ej.comun.lo_que_mi_temperamento_me')}</span>
            <input type="text" value={datos.lo_que_facilita} onChange={(e) => setDatos((d) => ({ ...d, lo_que_facilita: e.target.value }))}
            placeholder={tx('portal.ej.sintesis.una_frase')} style={campoLinea} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={ESTILO_ENUNCIADO}>{tx('portal.ej.sintesis.lo_que_mas_me_cuesta')}</span>
            <input type="text" value={datos.lo_que_cuesta} onChange={(e) => setDatos((d) => ({ ...d, lo_que_cuesta: e.target.value }))}
            placeholder={tx('portal.ej.sintesis.una_frase')} style={campoLinea} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={ESTILO_ENUNCIADO}>{tx('portal.ej.sintesis.mi_proposito_para_las_proximas')}</span>
            <textarea value={datos.proposito} onChange={(e) => setDatos((d) => ({ ...d, proposito: e.target.value }))}
            placeholder={tx('portal.ej.comun.reflexiona')} style={{ ...ESTILO_RESPUESTA, minHeight: 100 }} />
          </label>
        </div>

        <BotonesPaso style={{ marginTop: 'auto', paddingTop: 28, display: 'flex', justifyContent: 'flex-end' }}>
          <button type="button" onClick={() => setFaseSintesis('felicitacion')} disabled={!listoSintesis}
          style={{ ...ESTILO_BTN_SIG, background: listoSintesis ? GOLD_REF : LINE, cursor: listoSintesis ? 'pointer' : 'default' }}>
            {tx('portal.ej.comun.siguiente')}
          </button>
        </BotonesPaso>
      </div>
    </Shell>);

}

/* ─── TEST DEL CORAZÓN (inline en formación, curso 5) ─── */

const HEART_FACES = { R: heartFaceR, VR: heartFaceVR, VM: heartFaceVM, VI: heartFaceVI, VC: heartFaceVC, SV: heartFaceSV, SI: heartFaceSI, SC: heartFaceSC };
const HEART_STAGE_COLORS = { none: SUCCESS, stage1: WARNING, stage2: ERROR };
const HEART_STAGE_LABELS = perezoso(() => ({ none: tx('portal.ej.pantallas.sin_inclinacion'), stage1: tx('portal.ej.pantallas.cierta_inclinacion'), stage2: tx('portal.ej.pantallas.fuerte_inclinacion') }));

function resolveHeartLabel(key) {
  const entry = HEART_SUPPORT?.labels?.[key];
  if (!entry) return '';
  return entry[idiomaActual()] || entry.es || entry.en || '';
}

function HeartMilestoneModal({ disorderCode, pct, onContinue }) {
  const face = HEART_FACES[disorderCode];
  const name = resolveHeartLabel(`hResult${disorderCode}`);
  const stageColor = pct >= 66 ? HEART_STAGE_COLORS.stage2 : pct >= 33 ? HEART_STAGE_COLORS.stage1 : HEART_STAGE_COLORS.none;

  return (
    <div role="dialog" aria-modal="true" style={{
      position: 'fixed', inset: 0, zIndex: 1000,
      background: 'rgba(27, 42, 74, 0.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16
    }}>
      <div style={{
        background: PAPER, maxWidth: 440, width: '100%', borderRadius: 4,
        borderTop: `4px solid ${stageColor}`,
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
        padding: '32px 28px', textAlign: 'center'
      }}>
        <div style={{ ...eyebrow, marginBottom: 4 }}>{tx('portal.ej.pantallas.bloque_completado')}</div>
        <div style={{
          margin: '4px auto 20px', width: 120, height: 120, borderRadius: '50%',
          border: `3px solid ${stageColor}`, overflow: 'hidden', background: BEIGE
        }}>
          <img src={face} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        </div>
        <h3 style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, margin: '0 0 8px' }}>
          {name}
        </h3>
        <div style={{ fontFamily: FONT_SLAB, fontSize: 48, fontWeight: 600, color: stageColor, lineHeight: 1, margin: '12px 0 20px' }}>
          {Math.round(pct)}%
        </div>
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.5, margin: '0 0 24px' }}>
          {tx('portal.ej.pantallas.al_finalizar_test')}
        </p>
        <button type="button" onClick={onContinue} style={{
          fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
          background: GOLD_REF, border: 'none', borderRadius: 0, padding: '14px 36px',
          cursor: 'pointer', width: '100%'
        }}>
          {tx('portal.ej.pantallas.continuar_simple')}
        </button>
      </div>
    </div>);

}

function HeartResultSummary({ scoreResult, onContinue }) {
  const balanced = scoreResult.verdict === 'balanced';

  return (
    <div>
      <div style={tarjetaCentrada}>
        <div style={{ textAlign: 'center', padding: '0 0 8px' }}>
          <span style={{
            display: 'inline-grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%',
            background: balanced ? SUCCESS_BG : BEIGE, border: `2px solid ${balanced ? SUCCESS : GOLD_REF}`,
            fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: balanced ? SUCCESS_DK : GOLD_REF_DK
          }}>♡</span>
        </div>
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '14px 0 8px', textAlign: 'center' }}>
          {balanced ? tx('portal.ej.pantallas.corazon_equilibrado') : tx('portal.ej.pantallas.tu_perfil_corazon')}
        </h2>
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, textAlign: 'center', margin: '0 0 24px', lineHeight: 1.6 }}>
          {balanced ?
          tx('portal.ej.pantallas.sin_inclinaciones') :
          tx('portal.ej.pantallas.resultado_ocho')}
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, marginBottom: 24 }}>
          {HEART_DISORDER_CODES.map((code) => {
            const d = scoreResult.disorders[code];
            const stageColor = HEART_STAGE_COLORS[d.stage];
            const name = resolveHeartLabel(d.label_key);
            return (
              <div key={code} style={{
                background: PAPER, border: `1px solid ${LINE}`, borderTop: `3px solid ${stageColor}`,
                padding: '18px 14px', textAlign: 'center'
              }}>
                <div style={{
                  width: 56, height: 56, borderRadius: '50%', overflow: 'hidden', margin: '0 auto 10px',
                  border: `2px solid ${stageColor}`, background: BEIGE
                }}>
                  <img src={HEART_FACES[code]} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                </div>
                <div style={{ fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 600, color: stageColor, lineHeight: 1 }}>
                  {Math.round(d.pct)}%
                </div>
                <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: NAVY, textTransform: 'uppercase', letterSpacing: '0.06em', marginTop: 8, fontWeight: 600 }}>
                  {name}
                </div>
                <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, marginTop: 4 }}>
                  {HEART_STAGE_LABELS[d.stage]}
                </div>
              </div>);

          })}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 24, marginBottom: 0 }}>
          <button type="button" onClick={onContinue} style={{
            fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 48px', cursor: 'pointer'
          }}>
            {tx('portal.ej.comun.continuar')}
          </button>
        </div>
      </div>
    </div>);

}

// El Test del corazón se hace en la página pública del test (con los datos de la cuenta ya rellenos).
// Al volver aquí, se lee el último resultado guardado en test_results y se usa en «Mis objetivos prácticos».
function resultadoCorazonGuardado(result) {
  if (!result || typeof result !== 'object') return null;
  const disorders = {};
  for (const d of HEART_TEST.disorders) {
    const r = result[d.code];
    if (!r) return null;
    disorders[d.code] = { ...r, label_key: d.label_key };
  }
  return { disorders, verdict: result.verdict };
}

export function TestCorazonEnlace({ paso, onComplete }) {
  const [estado, setEstado] = useState({ cargando: true, resultado: null, fecha: null });
  useEffect(() => {
    let vivo = true;
    (async () => {
      try {
        const { data } = await supabase.from('test_results').select('result, taken_at').
        eq('kind', 'heart').order('taken_at', { ascending: false }).limit(1).maybeSingle();
        if (vivo) setEstado({ cargando: false, resultado: resultadoCorazonGuardado(data?.result), fecha: data?.taken_at ?? null });
      } catch {
        if (vivo) setEstado({ cargando: false, resultado: null, fecha: null });
      }
    })();
    return () => {vivo = false;};
  }, []);

  function irAlTest() {
    const lang = window.__vlRuta().split('/')[1] || 'es';
    const volver = `${window.__vlRuta()}#${paso.id}`;
    window.__vlAbrirWeb(`/${lang}/tests/corazon-libre?volver=${encodeURIComponent(volver)}`);
  }

  if (estado.cargando) return null;

  if (estado.resultado) {
    const fecha = estado.fecha ? new Date(estado.fecha).toLocaleDateString({ en: 'en-GB', fr: 'fr-FR', ru: 'ru-RU' }[idiomaActual()] ?? 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) : null;
    return (
      <div>
        <HeartResultSummary scoreResult={estado.resultado} onContinue={() => onComplete({ scoreResult: estado.resultado })} />
        <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, textAlign: 'center', margin: '14px 0 0' }}>
          {fecha ? tx('portal.ej.pantallas.resultado_del', { fecha }) + ' ' : ''}
          <button type="button" onClick={irAlTest} style={{
            background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600,
            color: GOLD_REF_DK, textDecoration: 'underline', textUnderlineOffset: 3
          }}>{tx('portal.ej.pantallas.repetir_test')}</button>
        </p>
      </div>);

  }

  return <Caratula paso={paso} tipo="test_corazon" onEmpezar={irAlTest} />;
}

export function TestCorazonFormacion({ paso, onComplete }) {
  const [fase, setFase] = useState('caratula');
  const [answers, setAnswers] = useState([]);
  const [idx, setIdx] = useState(0);
  const [milestone, setMilestone] = useState(null);

  const questions = HEART_TEST.questions;
  const total = questions.length;

  const scoreResult = useMemo(() => {
    if (fase !== 'resultado') return null;
    return scoreHeart(answers, HEART_TEST);
  }, [fase, answers]);

  function handleStart() {
    setAnswers([]);
    setIdx(0);
    setMilestone(null);
    setFase('preguntas');
  }

  function handleAnswer(value) {
    const next = [...answers];
    next[idx] = value;
    setAnswers(next);

    const nextIdx = idx + 1;

    if (nextIdx % 4 === 0 && nextIdx < total) {
      const disorderIdx = Math.floor(idx / 4);
      const disorder = HEART_TEST.disorders[disorderIdx];
      if (disorder) {
        let score = 0;
        for (let i = disorderIdx * 4; i < disorderIdx * 4 + 4; i++) {
          score += next[i] ?? 0;
        }
        const pct = Math.round(score / 16 * 100);
        setMilestone({ disorderCode: disorder.code, pct });
        return;
      }
    }

    if (nextIdx < total) {
      setIdx(nextIdx);
    } else {
      setFase('resultado');
      const result = scoreHeart(next, HEART_TEST);
      void saveHeartResultIfLoggedIn(result);
    }
  }

  function handleMilestoneContinue() {
    setMilestone(null);
    const nextIdx = idx + 1;
    if (nextIdx < total) {
      setIdx(nextIdx);
    } else {
      const result = scoreHeart(answers, HEART_TEST);
      void saveHeartResultIfLoggedIn(result);
      setFase('resultado');
    }
  }

  function handleBack() {
    if (idx > 0 && !milestone) setIdx(idx - 1);
  }

  if (fase === 'caratula') {
    return (
      <Caratula
        paso={{ ...paso, descripcion: paso.descripcion }}
        tipo="test_corazon"
        modulo={null}
        onEmpezar={handleStart} />);


  }

  if (fase === 'resultado' && scoreResult) {
    return <HeartResultSummary scoreResult={scoreResult} onContinue={() => onComplete({ scoreResult })} />;
  }

  const item = questions[idx];
  const text = item.text?.[idiomaActual()] || item.text?.es || item.text?.en || '';

  const LIKERT = [
  { key: 'sa', value: 4, label: tx('portal.ej.pantallas.totalmente_acuerdo') },
  { key: 'a', value: 3, label: tx('portal.ej.pantallas.de_acuerdo') },
  { key: 'n', value: 2, label: tx('portal.ej.pantallas.neutral') },
  { key: 'd', value: 1, label: tx('portal.ej.pantallas.en_desacuerdo') },
  { key: 'sd', value: 0, label: tx('portal.ej.pantallas.totalmente_desacuerdo') }];


  return (
    <>
      <Shell titulo={tx('portal.ej.comun.test_del_corazon')} actual={idx + 1} total={total}>
        <div style={tarjeta}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>{idx + 1} de {total}</span>
            <button
              type="button"
              disabled={idx === 0 || !!milestone}
              onClick={handleBack}
              style={{
                background: 'none', border: 'none', padding: 0,
                fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: GOLD_REF_DK,
                cursor: idx > 0 && !milestone ? 'pointer' : 'default',
                opacity: idx > 0 && !milestone ? 1 : 0.3
              }}>
              
              {tx('portal.ej.comun.anterior')}
            </button>
          </div>

          <p style={{ fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 500, color: NAVY, margin: '20px 0 24px', lineHeight: 1.45 }}>
            {text}
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {LIKERT.map((opt) =>
            <button
              key={opt.key}
              type="button"
              onClick={() => handleAnswer(opt.value)}
              style={{
                fontFamily: FONT_BODY, fontSize: 17, lineHeight: 1.5,
                padding: '16px 20px', border: `1.5px solid ${LINE}`,
                background: PAPER, color: NAVY, borderRadius: 0,
                cursor: 'pointer', textAlign: 'left',
                transition: 'all 160ms ease'
              }}
              onMouseOver={(e) => {e.currentTarget.style.background = GOLD_REF;e.currentTarget.style.color = '#fff';e.currentTarget.style.borderColor = GOLD_REF;}}
              onMouseOut={(e) => {e.currentTarget.style.background = PAPER;e.currentTarget.style.color = NAVY;e.currentTarget.style.borderColor = LINE;}}>
              
                {opt.label}
              </button>
            )}
          </div>
        </div>
      </Shell>
      {milestone &&
      <HeartMilestoneModal
        disorderCode={milestone.disorderCode}
        pct={milestone.pct}
        onContinue={handleMilestoneContinue} />

      }
    </>);

}

/* ─── PLAN DE CRECIMIENTO EN MAGNANIMIDAD ─── */

const IconoEnlace = () =>
<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flexShrink: 0 }}>
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" /><polyline points="15 3 21 3 21 9" /><line x1="10" y1="14" x2="21" y2="3" />
  </svg>;


const IconoMas = () =>
<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" />
  </svg>;


const IconoBorrar = () =>
<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
  </svg>;


function renderTextoFormateado(texto) {
  return texto.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
  part.startsWith('**') && part.endsWith('**') ?
  <strong key={i}>{part.slice(2, -2)}</strong> :
  part
  );
}

function RecursoLink({ recurso }) {
  if (!recurso) return null;
  return (
    <div style={{ marginTop: 8, marginBottom: 14 }}>
      <a href={recurso.url} target="_blank" rel="noopener noreferrer" style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
        textDecoration: 'underline', textUnderlineOffset: 3
      }}>
        <IconoLupa /> {recurso.label}
      </a>
    </div>);

}

export function PantallaTablaDinamica({ pantalla, datos, onChange }) {
  const filas = datos ?? [];
  const cols = pantalla.columnas ?? [];
  function addRow() {onChange([...filas, Object.fromEntries(cols.map((c) => [c.key, '']))]);}
  function updateCell(i, key, val) {
    const next = filas.map((f, j) => j === i ? { ...f, [key]: val } : f);
    onChange(next);
  }
  function removeRow(i) {onChange(filas.filter((_, j) => j !== i));}

  return (
    <>
      <div style={{ marginBottom: 18 }}>
        {pantalla.explicacion.split('\n\n').map((p, i) =>
        <p key={i} style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: i === 0 ? '0 0 8px' : '8px 0 0' }}>
            {renderTextoFormateado(p)}
          </p>
        )}
      </div>
      <RecursoLink recurso={pantalla.recurso} />
      {filas.map((fila, i) =>
      <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 10, alignItems: 'flex-start' }}>
          {cols.map((col) =>
        <div key={col.key} style={{ flex: 1, minWidth: 0 }}>
              {i === 0 && <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{col.label}</div>}
              <input type="text" value={fila[col.key] ?? ''} onChange={(e) => updateCell(i, col.key, e.target.value)}
          placeholder={col.placeholder} style={{
            width: '100%', boxSizing: 'border-box', fontFamily: FONT_BODY, fontSize: 18, color: NAVY,
            border: `1px solid ${LINE}`, background: '#fff', padding: '10px 12px', borderRadius: 0
          }} />
            </div>
        )}
          <button type="button" onClick={() => removeRow(i)} style={{
          background: 'none', border: 'none', cursor: 'pointer', color: MUTED, padding: 6, marginTop: i === 0 ? 20 : 0
        }} aria-label={tx('portal.ej.pantallas.eliminar')}><IconoBorrar /></button>
        </div>
      )}
      <button type="button" onClick={addRow} style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
        background: 'none', border: `1px dashed ${GOLD_REF}`, padding: '10px 18px', cursor: 'pointer', borderRadius: 0
      }}>
        <IconoMas /> {tx('portal.ej.pantallas.anadir_persona')}
      </button>
    </>);

}

export function PantallaChecklist({ pantalla, datos, onChange }) {
  const items = datos ?? [];
  function addItem() {onChange([...items, '']);}
  function updateItem(i, val) {onChange(items.map((it, j) => j === i ? val : it));}
  function removeItem(i) {onChange(items.filter((_, j) => j !== i));}

  return (
    <>
      <div style={{ marginBottom: 18 }}>
        {pantalla.explicacion.split('\n\n').map((p, i) =>
        <p key={i} style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: i === 0 ? '0 0 8px' : '8px 0 0' }}>
            {renderTextoFormateado(p)}
          </p>
        )}
      </div>
      <RecursoLink recurso={pantalla.recurso} />
      {items.map((item, i) =>
      <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center' }}>
          <span style={{ fontFamily: FONT_BODY, fontSize: 18, color: MUTED, width: 20, textAlign: 'right', flexShrink: 0 }}>{i + 1}.</span>
          <input type="text" value={item} onChange={(e) => updateItem(i, e.target.value)}
        placeholder={pantalla.placeholder} style={{
          flex: 1, fontFamily: FONT_BODY, fontSize: 18, color: NAVY,
          border: `1px solid ${LINE}`, background: '#fff', padding: '10px 12px', borderRadius: 0
        }} />
          <button type="button" onClick={() => removeItem(i)} style={{
          background: 'none', border: 'none', cursor: 'pointer', color: MUTED, padding: 6
        }} aria-label={tx('portal.ej.pantallas.eliminar')}><IconoBorrar /></button>
        </div>
      )}
      <button type="button" onClick={addItem} style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
        background: 'none', border: `1px dashed ${GOLD_REF}`, padding: '10px 18px', cursor: 'pointer', borderRadius: 0
      }}>
        <IconoMas /> {pantalla.boton_anadir ?? tx('portal.ej.pantallas.anadir_elemento')}
      </button>
    </>);

}

export function PantallaChecklistCategorias({ pantalla, datos, onChange }) {
  const items = datos ?? [];
  const cats = pantalla.categorias ?? [];
  function addItem() {onChange([...items, { text: '', categoria: cats[0] || '' }]);}
  function updateItem(i, field, val) {
    onChange(items.map((it, j) => j === i ? { ...it, [field]: val } : it));
  }
  function removeItem(i) {onChange(items.filter((_, j) => j !== i));}

  return (
    <>
      <p style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: '0 0 18px' }}>
        {pantalla.explicacion}
      </p>
      {items.map((item, i) =>
      <div key={i} style={{ display: 'flex', gap: 8, marginBottom: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          <select value={item.categoria || cats[0] || ''} onChange={(e) => updateItem(i, 'categoria', e.target.value)}
        style={{
          fontFamily: FONT_BODY, fontSize: 14, color: GOLD_REF_DK, fontWeight: 600,
          border: `1px solid ${GOLD_REF}`, background: BEIGE, padding: '8px 10px', borderRadius: 0,
          textTransform: 'uppercase', letterSpacing: '0.04em', cursor: 'pointer',
          appearance: 'auto'
        }}>
            {cats.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input type="text" value={item.text || ''} onChange={(e) => updateItem(i, 'text', e.target.value)}
        placeholder={pantalla.placeholder} style={{
          flex: 1, minWidth: 150, fontFamily: FONT_BODY, fontSize: 18, color: NAVY,
          border: `1px solid ${LINE}`, background: '#fff', padding: '10px 12px', borderRadius: 0
        }} />
          <button type="button" onClick={() => removeItem(i)} style={{
          background: 'none', border: 'none', cursor: 'pointer', color: MUTED, padding: 6
        }} aria-label={tx('portal.ej.pantallas.eliminar')}><IconoBorrar /></button>
        </div>
      )}
      <button type="button" onClick={addItem} style={{
        display: 'inline-flex', alignItems: 'center', gap: 6,
        fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
        background: 'none', border: `1px dashed ${GOLD_REF}`, padding: '10px 18px', cursor: 'pointer', borderRadius: 0
      }}>
        <IconoMas /> {tx('portal.ej.pantallas.anadir_objetivo')}
      </button>
    </>);

}

export function PantallaReflexionDoble({ pantalla, datos, onChange }) {
  const vals = datos ?? {};
  return (
    <>
      <p style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: '0 0 18px' }}>
        {pantalla.explicacion}
      </p>
      {(pantalla.preguntas ?? []).map((preg) =>
      <div key={preg.key} style={{ marginBottom: 18 }}>
          <label style={{ fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY, display: 'block', marginBottom: 6 }}>
            {preg.label}
          </label>
          <textarea value={vals[preg.key] ?? ''} onChange={(e) => onChange({ ...vals, [preg.key]: e.target.value })}
        placeholder={preg.placeholder} rows={4} style={{
          width: '100%', boxSizing: 'border-box', fontFamily: FONT_BODY, fontSize: 18, color: NAVY,
          border: `1px solid ${LINE}`, background: '#fff', padding: '12px', borderRadius: 0, resize: 'vertical'
        }} />
        </div>
      )}
    </>);

}

function EjemploSlider({ slides }) {
  const [idx, setIdx] = useState(0);
  if (!slides.length) return null;
  const cur = slides[idx];
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {slides.length > 1 &&
        <button type="button" onClick={() => setIdx((i) => (i - 1 + slides.length) % slides.length)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: MUTED, fontSize: 22, lineHeight: 1, flexShrink: 0 }}
        aria-label={tx('portal.curso.anterior')}>{'‹'}</button>
        }
        <div style={{ flex: 1, background: BEIGE, padding: '14px 18px', borderLeft: `3px solid ${cur.border}` }}>
          <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>
            {tx('portal.ej.pantallas.ejemplo_guion')} {cur.label}
          </div>
          <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: NAVY, lineHeight: 1.6, margin: 0, fontStyle: 'italic' }}>
            {cur.text}
          </p>
        </div>
        {slides.length > 1 &&
        <button type="button" onClick={() => setIdx((i) => (i + 1) % slides.length)}
        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: MUTED, fontSize: 22, lineHeight: 1, flexShrink: 0 }}
        aria-label={tx('portal.curso.siguiente')}>{'›'}</button>
        }
      </div>
      {slides.length > 1 &&
      <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 8 }}>
          {slides.map((_, i) =>
        <button key={i} type="button" onClick={() => setIdx(i)}
        style={{
          width: 8, height: 8, borderRadius: '50%', border: 'none', cursor: 'pointer', padding: 0,
          background: i === idx ? GOLD_REF : LINE
        }} aria-label={__txp("Ejemplo {}", [i + 1])} />
        )}
        </div>
      }
    </div>);

}

export function PantallaReflexionTemperamento({ pantalla, temperamento, datos, onChange }) {
  const vals = datos ?? {};
  const primary = temperamento?.primary;
  const secondary = temperamento?.secondary;
  const TEMP_LABELS = { COL: tx('portal.ej.comun.colerico'), MEL: tx('portal.ej.comun.melancolico'), SAN: tx('portal.ej.comun.sanguineo'), FLE: tx('portal.ej.comun.flematico') };
  const debilidadPri = primary && pantalla.debilidades?.[primary];
  const debilidadSec = secondary && pantalla.debilidades?.[secondary];

  return (
    <>
      {(primary || secondary) &&
      <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
          {primary &&
        <div style={{ padding: '8px 14px', background: BEIGE, borderLeft: `3px solid ${GOLD_REF}`, flex: '1 1 auto', minWidth: 120 }}>
              <div style={{ fontFamily: FONT_BODY, fontSize: 12, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{tx('portal.ej.comun.primario')}</div>
              <div style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY, marginTop: 2 }}>{TEMP_LABELS[primary] || primary}</div>
            </div>
        }
          {secondary &&
        <div style={{ padding: '8px 14px', background: BEIGE, borderLeft: `3px solid ${LINE}`, flex: '1 1 auto', minWidth: 120 }}>
              <div style={{ fontFamily: FONT_BODY, fontSize: 12, fontWeight: 700, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{tx('portal.ej.comun.secundario')}</div>
              <div style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY, marginTop: 2 }}>{TEMP_LABELS[secondary] || secondary}</div>
            </div>
        }
        </div>
      }
      <p style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: '0 0 14px' }}>
        {pantalla.explicacion}
      </p>
      <EjemploSlider slides={[
      debilidadPri && { label: TEMP_LABELS[primary] || primary, text: debilidadPri, border: GOLD_REF },
      debilidadSec && { label: TEMP_LABELS[secondary] || secondary, text: debilidadSec, border: LINE }].
      filter(Boolean)} />
      <label style={{ fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY, display: 'block', marginBottom: 6 }}>
        {pantalla.pregunta_refuerzo}
      </label>
      <textarea value={vals.refuerzo ?? ''} onChange={(e) => onChange({ ...vals, refuerzo: e.target.value })}
      placeholder={tx('portal.ej.pantallas.puntos_trabajar_ph')} rows={4} style={{
        width: '100%', boxSizing: 'border-box', fontFamily: FONT_BODY, fontSize: 18, color: NAVY,
        border: `1px solid ${LINE}`, background: '#fff', padding: '12px', borderRadius: 0, resize: 'vertical'
      }} />
    </>);

}

export function PantallaProposito({ pantalla, datos, onChange }) {
  return (
    <>
      <p style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: '0 0 18px' }}>
        {pantalla.explicacion}
      </p>
      <textarea value={datos ?? ''} onChange={(e) => onChange(e.target.value)}
      placeholder={pantalla.placeholder} rows={6} style={{
        width: '100%', boxSizing: 'border-box', fontFamily: FONT_BODY, fontSize: 18, color: NAVY,
        border: `1px solid ${LINE}`, background: '#fff', padding: '16px', borderRadius: 0, resize: 'vertical',
        lineHeight: 1.7
      }} />
      {pantalla.ejemplo &&
      <div style={{ marginTop: 14, padding: '12px 16px', background: BEIGE, borderLeft: `3px solid ${GOLD_REF}` }}>
          <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 4 }}>
            {tx('portal.ej.pantallas.ejemplo')}
          </div>
          <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: NAVY, lineHeight: 1.6, margin: 0, fontStyle: 'italic' }}>
            {pantalla.ejemplo}
          </p>
        </div>
      }
    </>);

}

function IconoLapiz() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ display: 'block' }}>
      <path d="M11.5 1.5l3 3L5 14H2v-3L11.5 1.5z" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9.5 3.5l3 3" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>);

}

function tieneContenido(dato) {
  if (!dato) return false;
  if (Array.isArray(dato)) return dato.some((d) => typeof d === 'string' ? d : d?.nombre || d?.text);
  if (typeof dato === 'object') return Object.values(dato).some((v) => v);
  if (typeof dato === 'string') return dato.trim().length > 0;
  return false;
}

export function PantallaResumen({ paso, plan, onEditar }) {
  const pantallas = paso.pantallas ?? [];
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: NAVY, lineHeight: 1.6, margin: 0 }}>
        {tx('portal.ej.pantallas.resumen_plan')}
      </p>
      {pantallas.filter((p) => p.tipo !== 'texto' && p.tipo !== 'resumen').map((pant) => {
        const dato = plan[pant.id];
        const vacio = !tieneContenido(dato);
        const pantIdx = pantallas.indexOf(pant);
        return (
          <div key={pant.id} style={{ borderTop: `1px solid ${LINE}`, paddingTop: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
              <h3 style={{ fontFamily: FONT_SLAB, fontSize: 16, fontWeight: 700, color: NAVY, margin: 0 }}>
                {pant.titulo}
              </h3>
              {onEditar &&
              <button type="button" onClick={() => onEditar(pantIdx)} title={tx('portal.ej.pantallas.editar')} style={{
                background: 'none', border: 'none', padding: 4, cursor: 'pointer', color: MUTED, flexShrink: 0
              }}>
                  <IconoLapiz />
                </button>
              }
            </div>
            {vacio ?
            <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED, lineHeight: 1.6, margin: 0, fontStyle: 'italic' }}>
                {tx('portal.ej.pantallas.sin_completar')}
              </p> :

            <>
                {pant.tipo === 'tabla_dinamica' && Array.isArray(dato) &&
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                    {dato.filter((f) => f.nombre).map((f, i) =>
                <li key={i} style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, lineHeight: 1.6, marginBottom: 4 }}>
                        <strong>{f.nombre}</strong>{f.motivo ? ` — ${f.motivo}` : ''}
                      </li>
                )}
                  </ul>
              }
                {pant.tipo === 'checklist' && Array.isArray(dato) &&
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                    {dato.filter(Boolean).map((item, i) =>
                <li key={i} style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, lineHeight: 1.6, marginBottom: 4 }}>
                        {item}
                      </li>
                )}
                  </ul>
              }
                {pant.tipo === 'checklist_categorias' && Array.isArray(dato) &&
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                    {dato.filter((d) => d.text).map((item, i) =>
                <li key={i} style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, lineHeight: 1.6, marginBottom: 4 }}>
                        <span style={{ fontFamily: FONT_BODY, fontSize: 11, color: GOLD_REF_DK, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginRight: 6 }}>{item.categoria}</span>
                        {item.text}
                      </li>
                )}
                  </ul>
              }
                {pant.tipo === 'reflexion_doble' && typeof dato === 'object' &&
              <div>
                    {Object.entries(dato).filter(([, v]) => v).map(([k, v]) =>
                <p key={k} style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, lineHeight: 1.6, margin: '0 0 4px' }}>{v}</p>
                )}
                  </div>
              }
                {pant.tipo === 'reflexion_temperamento' && typeof dato === 'object' && dato.refuerzo &&
              <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, lineHeight: 1.6, margin: 0 }}>{dato.refuerzo}</p>
              }
                {pant.tipo === 'proposito' && typeof dato === 'string' &&
              <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, lineHeight: 1.6, margin: 0, fontWeight: 600 }}>{dato}</p>
              }
              </>
            }
          </div>);

      })}
    </div>);

}

const PLAN_STORAGE_KEY = (userId) => `vl-plan:${userId}`;

// «Rehacer mi plan» (Álvaro, 1-dic-2026): vuelve a la primera pantalla del plan con lo que ya había escrito;
// al terminar se guarda el plan nuevo. Desde «Ver mi plan» (Modulo.jsx) se abre el ejercicio con este aviso.
let rehacerAlAbrir = null;
export function abrirPlanDesdeElPrincipio(pasoId) {rehacerAlAbrir = pasoId;}

export function BotonRehacerPlan({ onClick }) {
  return (
    <button type="button" onClick={onClick} style={{ ...botonContorno, fontSize: 16, padding: '9px 18px', flexShrink: 0 }}>
      {tx('portal.ej.vistaresumenplan.rehacer_mi_plan')}
    </button>);

}

export function leerPlan(userId) {
  try {return JSON.parse(localStorage.getItem(PLAN_STORAGE_KEY(userId))) ?? {};} catch {return {};}
}
export function guardarPlan(userId, data) {
  try {localStorage.setItem(PLAN_STORAGE_KEY(userId), JSON.stringify(data));} catch {}
}

export function PlanCrecimiento({ paso, temperamento, onComplete, userId: userIdProp, guardado, user, cursoNum = 2 }) {
  const userId = userIdProp ?? 'anon';
  const pantallas = paso.pantallas ?? [];
  // Plan ya completado: se abre directamente en el resumen con sus respuestas (no en la carátula).
  const iResumen = pantallas.findIndex((s) => s.tipo === 'resumen');
  const yaHecho = iResumen >= 0 && Boolean(guardado?.plan && Object.keys(guardado.plan).length > 0);
  const [rehacer] = useState(() => {
    const si = rehacerAlAbrir === paso.id;
    if (si) rehacerAlAbrir = null;
    return si;
  });
  const [idx, setIdx] = useState(yaHecho && !rehacer ? iResumen : 0);
  const [fase, setFase] = useState(yaHecho || rehacer ? 'ejercicio' : 'caratula');
  const [visible, setVisible] = useState(true);
  const [plan, setPlan] = useState(() => {
    if (guardado && typeof guardado === 'object') {
      // onComplete guarda { plan }; las pantallas leen las claves sueltas (personas, libros…).
      const { fecha, aprobado, plan: anidado, ...sueltas } = guardado;
      const rest = anidado && typeof anidado === 'object' ? { ...sueltas, ...anidado } : sueltas;
      if (Object.keys(rest).length > 0) {
        guardarPlan(userId, rest);
        return rest;
      }
    }
    let data = leerPlan(userId);
    if (userId !== 'anon' && (!data || Object.keys(data).length === 0)) {
      const legacy = leerPlan('anon');
      if (legacy && Object.keys(legacy).length > 0) {
        guardarPlan(userId, legacy);
        data = legacy;
      }
    }
    return data;
  });
  const guardarCb = useCallback((d) => guardarPlan(userId, d), [userId]);
  const guardados = useAutoguardado(guardarCb, plan);

  function actualizarPantalla(pantallaId, valor) {
    const next = { ...plan, [pantallaId]: valor };
    setPlan(next);
  }

  function siguiente() {
    guardarPlan(userId, plan);
    setVisible(false);
    setTimeout(() => {
      if (idx < pantallas.length - 1) {
        setIdx(idx + 1);
        setVisible(true);
        subirArriba();
      } else {
        setFase('felicitacion');
        subirArriba();
      }
    }, 300);
  }

  function anterior() {
    if (idx > 0) {
      setVisible(false);
      setTimeout(() => {setIdx(idx - 1);setVisible(true);subirArriba();}, 300);
    }
  }

  if (fase === 'felicitacion') {
    const nombre = user?.user_metadata?.first_name || '';
    return (
      <div>
        <div style={{ ...tarjetaCentrada, textAlign: 'center', alignItems: 'center' }}>
          <div style={{
            display: 'inline-grid', placeItems: 'center', width: 72, height: 72, borderRadius: '50%',
            background: BEIGE, border: `2px solid ${GOLD_REF}`, marginBottom: 20
          }}>
            <span style={{ fontFamily: FONT_SLAB, fontSize: 32, fontWeight: 700, color: GOLD_REF_DK, lineHeight: 1 }}>&#10003;</span>
          </div>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: NAVY, margin: '0 0 12px' }}>
            {nombre ? tx('portal.ej.pantallas.felicidades_nombre', { nombre }) : tx('portal.ej.pantallas.felicidades')}
          </h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.6, margin: '0 0 32px' }}>
            {tx('portal.ej.pantallas.plan_guardado', { n: cursoNum })}
          </p>
          <button type="button" onClick={() => onComplete({ plan })} style={{
            fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 40px', cursor: 'pointer'
          }}>
            {tx('portal.ej.pantallas.marcar_completado')}
          </button>
        </div>
      </div>);

  }

  if (fase === 'caratula') {
    return (
      <div>
        <div style={tarjetaCentrada}>
          <div style={{ textAlign: 'center', padding: '0 0 10px' }}>
            <span style={{
              display: 'inline-grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%',
              background: BEIGE, border: `2px solid ${GOLD_REF}`,
              fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: GOLD_REF_DK
            }}>✦</span>
          </div>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: NAVY, margin: '12px 0 14px', textAlign: 'center', lineHeight: 1.3, textWrap: 'balance' }}>
            {tx('portal.ej.pantallas.desarrolla_plan')}
          </h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, lineHeight: 1.7, textAlign: 'center', maxWidth: 560, margin: '0 auto 12px', textWrap: 'pretty' }}>
            {paso.descripcion}
          </p>
          {paso.nota_anual &&
          <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: GOLD_REF_DK, lineHeight: 1.6, textAlign: 'center', maxWidth: 480, margin: '0 auto 8px', fontStyle: 'italic' }}>
              {paso.nota_anual}
            </p>
          }
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 28, marginBottom: 0 }}>
            <button type="button" onClick={() => setFase('ejercicio')} style={{
              fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
              background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 48px', cursor: 'pointer'
            }}>
              {tx('portal.ej.pantallas.empezar')}
            </button>
          </div>
        </div>
      </div>);

  }

  const pant = pantallas[idx];
  if (!pant) {onComplete({ plan });return null;}

  let contenido = null;
  if (pant.tipo === 'texto') {
    contenido =
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {pant.contenido.split('\n\n').map((parrafo, i) =>
      <p key={i} style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: 0, textWrap: 'pretty' }}>
            {renderTextoFormateado(parrafo)}
          </p>
      )}
      </div>;

  } else if (pant.tipo === 'tabla_dinamica') {
    contenido = <PantallaTablaDinamica pantalla={pant} datos={plan[pant.id]} onChange={(v) => actualizarPantalla(pant.id, v)} />;
  } else if (pant.tipo === 'checklist') {
    contenido = <PantallaChecklist pantalla={pant} datos={plan[pant.id]} onChange={(v) => actualizarPantalla(pant.id, v)} />;
  } else if (pant.tipo === 'reflexion_doble') {
    contenido = <PantallaReflexionDoble pantalla={pant} datos={plan[pant.id]} onChange={(v) => actualizarPantalla(pant.id, v)} />;
  } else if (pant.tipo === 'reflexion_temperamento') {
    contenido = <PantallaReflexionTemperamento pantalla={pant} temperamento={temperamento} datos={plan[pant.id]} onChange={(v) => actualizarPantalla(pant.id, v)} />;
  } else if (pant.tipo === 'proposito') {
    contenido = <PantallaProposito pantalla={pant} datos={plan[pant.id]} onChange={(v) => actualizarPantalla(pant.id, v)} />;
  } else if (pant.tipo === 'checklist_categorias') {
    contenido = <PantallaChecklistCategorias pantalla={pant} datos={plan[pant.id]} onChange={(v) => actualizarPantalla(pant.id, v)} />;
  } else if (pant.tipo === 'resumen') {
    contenido = <PantallaResumen paso={paso} plan={plan} onEditar={(pantIdx) => {setIdx(pantIdx);subirArriba();}} />;
  }

  const esUltima = idx === pantallas.length - 1;

  return (
    <Shell titulo={tx('portal.ej.comun.plan_de_crecimiento')} actual={idx + 1} total={pantallas.length}>
      <div className="vl-pag" style={{ ...tarjeta }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', margin: '0 0 12px' }}>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: 0, textWrap: 'balance' }}>
            {pant.titulo}
          </h2>
          {pant.tipo === 'resumen' &&
          <BotonRehacerPlan onClick={() => {
            setVisible(false);
            setTimeout(() => {setIdx(0);setVisible(true);subirArriba();}, 300);
          }} />
          }
        </div>

        <div className="vl-pag-cuerpo" style={{
          opacity: visible ? 1 : 0, transform: visible ? 'translateY(0)' : 'translateY(12px)',
          transition: 'opacity 300ms ease, transform 300ms ease',
          padding: pant.tipo === 'texto' ? 0 : '12px 0 24px',
          display: pant.tipo === 'texto' ? 'flex' : 'block', flexDirection: 'column'
        }}>
          {contenido}
        </div>

        {pant.tipo !== 'texto' && pant.tipo !== 'resumen' &&
        <div style={{ display: 'flex', justifyContent: 'flex-end', minHeight: 20, marginTop: 4 }}>
            <CheckGuardado campo={pant.id} guardados={guardados} />
          </div>
        }

        <BotonesPaso style={{ display: 'flex', justifyContent: 'space-between', marginTop: pant.tipo === 'texto' ? 32 : 12 }}>
          {idx > 0 ?
          <button type="button" onClick={anterior} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY,
            background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0,
            padding: '14px 36px', cursor: 'pointer'
          }}>
              {tx('portal.ej.comun.anterior')}
            </button> :
          <span />}
          <button type="button" onClick={siguiente} style={{
            fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
            background: GOLD_REF, border: 'none', borderRadius: 0,
            padding: '14px 36px', cursor: 'pointer'
          }}>
            {esUltima ? tx('portal.ej.pantallas.finalizar_plan') : tx('portal.ej.comun.siguiente')}
          </button>
        </BotonesPaso>
      </div>
    </Shell>);

}

/* ─── PROYECTO MISIÓN (Curso 6) ─── */

const PROY_KEY = (pasoId) => `vl-proyecto-mision:${pasoId}`;

function leerProyecto(pasoId, secciones) {
  const vacio = {};
  for (const sec of secciones) vacio[sec.id] = Array(sec.preguntas.length).fill('');
  try {
    const d = JSON.parse(localStorage.getItem(PROY_KEY(pasoId)));
    if (d && typeof d === 'object' && !Array.isArray(d)) {
      for (const sec of secciones) {
        if (!Array.isArray(d[sec.id]) || d[sec.id].length !== sec.preguntas.length) {
          d[sec.id] = vacio[sec.id];
        }
      }
      return d;
    }
  } catch {}
  return vacio;
}

function contarPalabras(text) {
  if (!text || !text.trim()) return 0;
  return text.trim().split(/\s+/).length;
}

export function ProyectoMision({ paso, onComplete, temperamento, completados, guardado, volver }) {
  const secciones = paso.secciones ?? [];
  // Las preguntas del Curso 2 que se recuerdan en «Mi historia» (de la base de datos; si no tiene el curso 2, sin ellas).
  const { curso: curso2Data } = useCursoCompleto(paso.recuerdo_curso2 ? 2 : null);

  const yaCompletado = Boolean(guardado?.completado);

  const [fase, setFase] = useState(() => {
    if (yaCompletado) return 'indice';
    return 'caratula';
  });
  const [pos, setPos] = useState(0);
  const [ejemploAbierto, setEjemploAbierto] = useState({});
  const [lbProy, setLbProy] = useState(null);
  // Respuestas del Curso 2 para el recuerdo: el progreso que llega aquí es solo el de este curso.
  const [respOrigen, setRespOrigen] = useState(null);
  useEffect(() => {
    const origen = paso.recuerdo_curso2?.paso;
    if (!origen || completados?.[origen] || !supabase) return;
    let vivo = true;
    supabase.from('respuestas').select('respuesta').eq('contenido_id', origen).eq('completado', true).limit(1).maybeSingle().
    then(({ data }) => {if (vivo && data?.respuesta) setRespOrigen(data.respuesta);});
    return () => {vivo = false;};
  }, [paso.recuerdo_curso2?.paso]); // eslint-disable-line react-hooks/exhaustive-deps

  const [respuestas, setRespuestas] = useState(() => {
    if (guardado?.respuestas && typeof guardado.respuestas === 'object') {
      const r = { ...guardado.respuestas };
      for (const sec of secciones) {
        if (!Array.isArray(r[sec.id]) || r[sec.id].length !== sec.preguntas.length) {
          r[sec.id] = Array(sec.preguntas.length).fill('');
        }
      }
      return r;
    }
    return leerProyecto(paso.id, secciones);
  });

  const guardarLocalCb = useCallback((d) => {
    try {localStorage.setItem(PROY_KEY(paso.id), JSON.stringify(d));} catch {}
  }, [paso.id]);
  const guardados = useAutoguardado(guardarLocalCb, respuestas);

  const guardarSupabaseRef = useRef(null);
  guardarSupabaseRef.current = () => {
    onComplete({ respuestas, completado: yaCompletado }, { avanzar: false });
  };

  useEffect(() => {
    if (fase === 'caratula') {
      const hayDatos = secciones.some((s) => respuestas[s.id]?.some((r) => r && r.trim()));
      if (hayDatos) {
        const primera = primeraObligatoriaVacia();
        if (primera) {
          setPos(posDe(primera.secIdx, primera.pregIdx));
          setFase('flujo');
        } else {
          setFase('cierre');
        }
      }
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  function primeraObligatoriaVacia() {
    for (let si = 0; si < secciones.length; si++) {
      for (let pi = 0; pi < secciones[si].preguntas.length; pi++) {
        if (secciones[si].preguntas[pi].obligatoria && !respuestas[secciones[si].id]?.[pi]?.trim()) {
          return { secIdx: si, pregIdx: pi };
        }
      }
    }
    return null;
  }

  function todasObligatoriasLlenas() {
    for (const sec of secciones) {
      for (let pi = 0; pi < sec.preguntas.length; pi++) {
        if (sec.preguntas[pi].obligatoria && !respuestas[sec.id]?.[pi]?.trim()) return false;
      }
    }
    return true;
  }

  function guardarYSalir() {
    onComplete({ respuestas, completado: yaCompletado }, { avanzar: false });
    volver();
  }

  function guardarAlCambiarSeccion() {
    onComplete({ respuestas, completado: yaCompletado }, { avanzar: false });
  }

  const tempPrimario = temperamento?.primary;

  // Recorrido único: lecturas de cada sección, recuerdo del Curso 2 (dentro de «Mi historia») y preguntas.
  const rec = paso.recuerdo_curso2;
  const recuerdoItems = (() => {
    if (!rec) return [];
    let resps = completados?.[rec.paso]?.respuestas ?? respOrigen?.respuestas;
    if (!resps) {try {resps = JSON.parse(localStorage.getItem(`vl-test-profundo:${rec.paso}`));} catch {}}
    const pasoOrigen = curso2Data.pasos?.find((p) => p.id === rec.paso);
    return (rec.indices ?? []).
    filter((i) => typeof resps?.[i] === 'string' && resps[i].trim()).
    map((i) => ({ idx: i, resp: resps[i].trim(), enunciado: pasoOrigen?.preguntas?.[i]?.texto || '' }));
  })();
  const paginas = [];
  secciones.forEach((sec, si) => {
    (sec.lecturas ?? []).forEach((_, li) => paginas.push({ tipo: 'lectura', si, li }));
    if (sec.id === 'historia' && recuerdoItems.length > 0) paginas.push({ tipo: 'recuerdo', si });
    sec.preguntas.forEach((_, pi) => paginas.push({ tipo: 'pregunta', si, pi }));
  });
  function posDe(si, pi) {return Math.max(0, paginas.findIndex((p) => p.tipo === 'pregunta' && p.si === si && p.pi === pi));}
  function inicioSeccion(si) {return Math.max(0, paginas.findIndex((p) => p.si === si));}

  // --- Carátula ---
  if (fase === 'caratula') {
    return <Caratula paso={paso} tipo="proyecto_mision" onEmpezar={() => {
      setPos(0);
      setFase('flujo');
      subirArriba();
    }} />;
  }

  // --- Índice post-completado (editar secciones) ---
  if (fase === 'indice') {
    return (
      <div>
        <div style={tarjetaCentrada}>
          <div style={{ textAlign: 'center', padding: '0 0 10px' }}>
            <span style={{
              display: 'inline-grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%',
              background: SUCCESS_BG, border: `2px solid ${SUCCESS}`,
              fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: SUCCESS_DK
            }}>✓</span>
          </div>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '16px 0 8px', textAlign: 'center' }}>
            {tx('portal.ej.pantallas.proyecto_completado')}
          </h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 15, color: MUTED, lineHeight: 1.6, textAlign: 'center', maxWidth: 480, margin: '0 auto 24px' }}>
            {tx('portal.ej.pantallas.puedes_editar_seccion')}
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {secciones.map((sec, si) => {
              const tieneResp = respuestas[sec.id]?.some((r) => r?.trim());
              return (
                <div key={sec.id} style={{ display: 'flex', alignItems: 'center', padding: '14px 0', borderTop: si > 0 ? `1px solid ${LINE}` : 'none' }}>
                  <span style={{ flex: 1, fontFamily: FONT_SLAB, fontSize: 16, fontWeight: 700, color: NAVY }}>{sec.titulo}</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: tieneResp ? GOLD_REF_DK : MUTED, fontWeight: 600 }}>
                      {respuestas[sec.id].filter((r) => r?.trim()).length} de {sec.preguntas.length} respondida{sec.preguntas.length !== 1 ? 's' : ''}
                    </span>
                    <button type="button" onClick={() => {
                      setPos(inicioSeccion(si));
                      setFase('flujo');
                      subirArriba();
                    }} style={{
                      fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: GOLD_REF_DK,
                      background: 'none', border: `1px solid ${GOLD_REF}`, borderRadius: 0,
                      padding: '6px 16px', cursor: 'pointer'
                    }}>
                      {tx('portal.ej.pantallas.editar')}
                    </button>
                  </span>
                </div>);

            })}
          </div>
          {/* Volver a hacer el proyecto desde el principio (las respuestas se conservan para revisarlas). */}
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: 22 }}>
            <button type="button" onClick={() => {setPos(0);setFase('flujo');subirArriba();}} style={{
              fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY,
              background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
            }}>
              {tx('portal.curso.repetir_desde_principio')}
            </button>
          </div>
        </div>
      </div>);

  }

  // --- Cierre ---
  if (fase === 'cierre') {
    const declaracionSec = secciones.find((s) => s.id === 'declaracion');
    const declaracion = declaracionSec ? respuestas.declaracion?.[0] : '';
    return (
      <div>
        <div style={tarjetaCentrada}>
          <div style={{ textAlign: 'center', padding: '0 0 10px' }}>
            <span style={{
              display: 'inline-grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%',
              background: SUCCESS_BG, border: `2px solid ${SUCCESS}`,
              fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: SUCCESS_DK
            }}>✦</span>
          </div>
          <h2 style={{ fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: NAVY, margin: '16px 0 20px', textAlign: 'center' }}>
            {paso.cierre?.titulo ?? tx('portal.ej.pantallas.tu_mision')}
          </h2>
          {declaracion?.trim() &&
          <p style={{
            fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: NAVY, lineHeight: 1.4,
            textAlign: 'center', maxWidth: 540, margin: '0 auto 24px'
          }}>
              “{declaracion.trim()}”
            </p>
          }
          {paso.cierre?.texto &&
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, lineHeight: 1.7, textAlign: 'center', maxWidth: 480, margin: '0 auto 28px' }}>
              {paso.cierre.texto}
            </p>
          }
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button type="button" onClick={() => {
              setPos(paginas.length - 1);
              setFase('flujo');
              subirArriba();
            }} style={{
              fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: NAVY,
              background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '18px 36px', cursor: 'pointer'
            }}>
              {tx('portal.ej.pantallas.revisar_plan')}
            </button>
            <button type="button" onClick={() => {
              // Si el plan ya estaba terminado, solo se guardan los cambios y se vuelve al resumen (no salta de paso).
              if (yaCompletado) {
                onComplete({ respuestas, completado: true }, { avanzar: false });
                setFase('indice');
                subirArriba();
                return;
              }
              onComplete({ respuestas, completado: true });
            }} style={{
              fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
              background: GOLD_REF, border: 'none', borderRadius: 0, padding: '18px 48px', cursor: 'pointer'
            }}>
              {yaCompletado ? tx('portal.ej.pantallas.guardar_cambios') : tx('portal.ej.pantallas.completar_curso')}
            </button>
          </div>
        </div>
      </div>);

  }

  // --- Recorrido ---
  if (fase !== 'flujo' || paginas.length === 0) return null;

  const actual = Math.min(pos, paginas.length - 1);
  const pag = paginas[actual];
  const seccion = secciones[pag.si];
  const esUltima = actual === paginas.length - 1;
  const preg = pag.tipo === 'pregunta' ? seccion.preguntas[pag.pi] : null;
  const valor = preg ? respuestas[seccion.id]?.[pag.pi] ?? '' : '';
  const puede = !preg || !preg.obligatoria || valor.trim();

  function irA(nuevo) {
    if (paginas[nuevo] && paginas[nuevo].si !== pag.si) guardarAlCambiarSeccion();
    setPos(nuevo);
    subirArriba();
  }
  function siguiente() {
    if (!esUltima) {irA(actual + 1);return;}
    if (todasObligatoriasLlenas()) {setFase('cierre');subirArriba();return;}
    const p = primeraObligatoriaVacia();
    if (p) irA(posDe(p.secIdx, p.pregIdx));
  }
  function saltarSeccion() {
    const sig = paginas.findIndex((p) => p.si > pag.si);
    if (sig >= 0) irA(sig);else
    if (todasObligatoriasLlenas()) {setFase('cierre');subirArriba();}
  }

  const btnAnterior = {
    fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: NAVY,
    background: 'none', border: `1.5px solid ${LINE}`, borderRadius: 0, padding: '14px 36px', cursor: 'pointer'
  };
  const navegacion = (enPregunta) =>
  <BotonesPaso className={enPregunta ? 'vl-pag-nav' : undefined} style={{ marginTop: enPregunta ? 16 : 32, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        {actual > 0 ? <button type="button" onClick={() => irA(actual - 1)} style={btnAnterior}>{tx('portal.ej.comun.anterior')}</button> : <span />}
        {seccion.opcional && pag.tipo !== 'pregunta' || seccion.opcional && pag.pi === 0 ?
      <button type="button" onClick={saltarSeccion} style={{ ...btnAnterior, color: MUTED, padding: '14px 28px' }}>{tx('portal.ej.pantallas.saltar_paso')}</button> :
      null}
      </div>
      <button type="button" onClick={siguiente} disabled={!puede} style={{
      fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: '#fff',
      background: puede ? GOLD_REF : LINE, border: 'none', borderRadius: 0,
      padding: '14px 36px', cursor: puede ? 'pointer' : 'default'
    }}>
        {esUltima && todasObligatoriasLlenas() ? tx('portal.ej.pantallas.ver_mi_mision') : tx('portal.ej.comun.siguiente')}
      </button>
    </BotonesPaso>;


  let tarjetaPagina;
  if (pag.tipo === 'lectura') {
    const items = seccion.lecturas[pag.li];
    const lista = Array.isArray(items) ? items : [items];
    const tituloPagina = lista.find((i) => i?.titulo_pagina)?.titulo_pagina;
    tarjetaPagina =
    <div className="vl-pag" style={tarjeta}>
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 12px', textWrap: 'balance' }}>{tituloPagina || seccion.titulo}</h2>
        <div className="vl-pag-cuerpo" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {lista.map((item, i) => renderElementoSlide(item, i, { setLightboxSrc: setLbProy }))}
        </div>
        {lbProy && <Lightbox src={lbProy} alt={tx('portal.ej.comun.diagrama')} onClose={() => setLbProy(null)} />}
        {navegacion(false)}
      </div>;

  } else if (pag.tipo === 'recuerdo') {
    tarjetaPagina =
    <div className="vl-pag" style={tarjeta}>
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, margin: '0 0 12px', textWrap: 'balance' }}>{rec.titulo}</h2>
        <div className="vl-pag-cuerpo" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <p style={{ fontFamily: FONT_BODY, fontSize: 20, color: NAVY, lineHeight: 1.75, margin: 0 }}>{rec.texto}</p>
          {recuerdoItems.map(({ idx: qi, resp, enunciado }) =>
        <div key={qi} style={{ padding: '14px 18px', background: BEIGE, borderLeft: `3px solid ${GOLD_REF}` }}>
              {enunciado && <p style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 700, color: NAVY, margin: '0 0 6px', lineHeight: 1.45 }}>{enunciado}</p>}
              <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.6, margin: 0, fontStyle: 'italic' }}>«{resp}»</p>
            </div>
        )}
        </div>
        {navegacion(false)}
      </div>;

  } else {
    const claveEj = `${pag.si}:${pag.pi}`;
    const estiloTitulo = { fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, margin: 0, lineHeight: 1.45 };
    // Enunciado de la sección + tema + preguntas guía (el placeholder queda en un simple «Reflexiona…»).
    const cabecera = (q) =>
    <div style={{ marginBottom: 20 }}>
        {seccion.enunciado && <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, margin: '0 0 6px', lineHeight: 1.5 }}>{seccion.enunciado}</p>}
        <p style={estiloTitulo}>{q.texto}</p>
        {q.guia && <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: NAVY, margin: '10px 0 0', lineHeight: 1.6 }}>{q.guia}</p>}
      </div>;

    let cajasSlider = null;
    if (preg.slider === 'temperamento' && tempPrimario) {
      cajasSlider = [tempPrimario, temperamento?.secondary].filter((t) => t && seccion.temperamentos?.[t]).map((t, i) => ({
        etiqueta: `${i === 0 ? tx('portal.ej.comun.primario') : tx('portal.ej.comun.secundario')}: ${TEMP_NOMBRE[t]}`, texto: seccion.temperamentos[t],
        fondo: BEIGE, borde: `3px solid ${TEMP_COLORS[t] ?? LINE}`, colorEtiqueta: MUTED, color: NAVY
      }));
    } else if (preg.slider === 'virtudes' && seccion.virtudes?.length) {
      cajasSlider = seccion.virtudes.map((v) => ({
        etiqueta: v.nombre, texto: v.texto, fondo: BEIGE, borde: `3px solid ${GOLD_REF}`, colorEtiqueta: GOLD_REF_DK, color: NAVY
      }));
    }
    tarjetaPagina =
    <div className="vl-pag-pregunta" style={{ ...tarjeta, position: 'relative', minHeight: cajasSlider ? undefined : 'clamp(340px, calc(100vh - 400px), 470px)' }}>
        {cabecera(preg)}

        {cajasSlider && <BloqueCajas key={`cajas-${claveEj}`} cajas={cajasSlider} slider />}

        <textarea
        key={claveEj}
        autoFocus
        value={valor}
        onChange={(e) => {
          const v = e.target.value;
          setRespuestas((prev) => {
            const arr = [...(prev[seccion.id] ?? [])];
            arr[pag.pi] = v;
            return { ...prev, [seccion.id]: arr };
          });
        }}
        placeholder={preg.placeholder ?? tx('portal.ej.comun.reflexiona')}
        style={{
          fontFamily: FONT_BODY, fontSize: 18, color: NAVY, background: BEIGE,
          border: `1px solid ${LINE}`, borderRadius: 0, padding: '16px 18px',
          width: '100%', minHeight: 130, resize: 'vertical', outline: 'none'
        }} />
      

        {/* Ver ejemplo pegado a la caja, en la misma fila que el contador y el «Guardado» */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 24, marginTop: 6 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            {preg.ejemplo &&
          <button type="button" onClick={() => setEjemploAbierto((prev) => ({ ...prev, [claveEj]: !prev[claveEj] }))} style={{
            background: 'none', border: 'none', padding: 0, cursor: 'pointer',
            fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
            display: 'flex', alignItems: 'center', gap: 5,
            textDecoration: 'underline', textUnderlineOffset: 3
          }}>
                <IconoLupa />
                {ejemploAbierto[claveEj] ? tx('portal.ej.pantallas.ocultar_ejemplo') : tx('portal.ej.comun.ver_ejemplo')}
              </button>
          }
            {preg.contador_palabras && (() => {
            const n = contarPalabras(valor);
            const enRango = n >= preg.contador_palabras.min && n <= preg.contador_palabras.max;
            return (
              <span style={{ fontFamily: FONT_BODY, fontSize: 15, color: enRango ? SUCCESS_DK : MUTED }}>
                  {n} palabra{n !== 1 ? 's' : ''} · {preg.contador_palabras.texto}
                </span>);

          })()}
          </div>
          <CheckGuardado campo={`${seccion.id}:${pag.pi}`} guardados={guardados} />
        </div>
        {preg.ejemplo && ejemploAbierto[claveEj] &&
      <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, lineHeight: 1.6, margin: '10px 0 0', padding: '10px 14px', background: BEIGE, borderLeft: `2px solid ${GOLD_REF}` }}>
            {preg.ejemplo}
          </p>
      }

        <EspacioIgualado textos={seccion.preguntas.map((q) => `${q.texto}${q.guia ?? ''}`)} nodos={seccion.preguntas.map(cabecera)} actual={pag.pi} />
        {navegacion(true)}
      </div>;

  }

  return (
    <Shell titulo={`Plan · ${seccion.titulo}`} actual={actual + 1} total={paginas.length} accion={{ texto: tx('portal.ej.pantallas.guardar_salir'), onClick: guardarYSalir }}>
      {tarjetaPagina}
    </Shell>);

}
