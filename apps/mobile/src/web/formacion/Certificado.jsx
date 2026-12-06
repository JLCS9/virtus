// Certificado oficial al completar la formación (Álvaro, 3-dic-2026, «Bloque B»).
//
// Flujo: al llegar al 100 % (y al pulsar «Ver tu certificado») se abre esta ventana.
//   1. Si aún no ha respondido la encuesta: aviso («para obtener tu certificado, rellena este formulario»).
//   2. Encuesta en dos pasos con barra de progreso (mismo lenguaje que la bienvenida /app/bienvenida:
//      tarjeta redondeada, opciones en píldora que se vuelven doradas, botón dorado, entrada en cascada).
//   3. El certificado entra «a lo grande»: velo, destello dorado con rayos, sello que cae, diploma que se despliega
//      y chispas doradas. Con «reducir movimiento» aparece sin animación.
// Sin LinkedIn ni página pública de verificación, de momento.
//
// La encuesta se guarda en formacion_encuesta (una por usuario; Admin la lee). Si la tabla aún no existe o falla
// la red, queda también en el navegador para no bloquear el certificado.
import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { supabase } from '../account/supabase';
import { tx, idiomaActual } from '../i18n';
import {
  NAVY, MUTED, PAPER, LINE, BEIGE, GOLD_REF, GOLD_REF_DK, GOLD_REF_LT, FONT_SLAB, FONT_BODY,
  RADIO_TARJETA, RADIO_PILL, RADIO_CAMPO, SOMBRA_XL, botonPrimario, eyebrow, heroFondo, LOCALES_FECHA,
} from '../app/tokens';
import { NAVY as NAVY_FIJO } from '../theme';
import { botonCompartir, SITIO } from '../app/personas/CompartirTest';
// Una plantilla por idioma: certificado-plantilla-{es,en,fr,ru}.webp. Si falta la de un idioma, la inglesa.
const PLANTILLAS = Object.fromEntries(Object.entries(((c) => Object.fromEntries(c.keys().map((k) => ['../assets/formacion/' + k.replace(/^\.\//, ''), c(k)])))(require.context('../assets/formacion', false, /^\.\/certificado\-plantilla\-.*\.(webp)$/)))
  .map(([ruta, url]) => [ruta.match(/plantilla-(\w+)\.webp$/)[1], url]));
export const plantillaDe = (idioma) => PLANTILLAS[idioma] ?? PLANTILLAS.en;

const claveEncuesta = (u) => `vl-encuesta-formacion:${u}`;
const claveFecha = (u) => `vl-formacion-completada:${u}`;
export const claveCertificadoVisto = (u) => `vl-certificado-visto:${u}`;

function leerLS(k) { try { return localStorage.getItem(k); } catch { return null; } }
function escribirLS(k, v) { try { localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } }

/** Fecha en que la cuenta completó la formación: la primera vez que se ve al 100 % (se recuerda). */
export function fechaFinFormacion(userId) {
  const k = claveFecha(userId);
  let f = leerLS(k);
  if (!f) { f = new Date().toISOString(); escribirLS(k, f); }
  return f;
}

/** ¿Ha completado la formación? (se apunta la fecha la primera vez que el listado la ve al 100 %). */
export function formacionCompletada(userId) {
  return Boolean(userId && leerLS(claveFecha(userId))) || leerLS('vl-dev-formacion-completa') === '1';
}

// Dibuja el certificado (plantilla + nombre + fecha + id) a la resolución de la plantilla. → canvas
async function dibujarCertificado(nombre, fecha, certId = null, idioma = idiomaActual()) {
  const img = new Image();
  img.src = plantillaDe(idioma);
  await img.decode();
  const W = img.naturalWidth, H = img.naturalHeight;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0, W, H);
  g.fillStyle = NAVY_FIJO; // el certificado es una imagen: siempre el azul de la marca, no el del tema  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `${Math.round(W * 0.03)}px 'Times New Roman', Times, serif`;
  g.fillText(nombre || '', W / 2, H * (0.396 + 0.046), W * 0.56);
  g.font = `${Math.round(W * 0.022)}px 'Times New Roman', Times, serif`;
  g.fillText(fechaCorta(fecha), W / 2, H * 0.652 + W * 0.011);
  if (certId) {
    g.globalAlpha = 0.8;
    g.font = `${Math.round(W * 0.0115)}px 'Times New Roman', Times, serif`;
    g.fillText(`${tx('portal.formacion.verificar.id')}: ${certId}`, W / 2, H * 0.896 + W * 0.006);
    g.globalAlpha = 1;
  }
  return c;
}

const nombreArchivo = (nombre) => `certificado-virtuous-leadership${nombre ? `-${nombre.toLowerCase().replace(/\s+/g, '-')}` : ''}.png`;

/** El certificado como fichero PNG (para compartirlo con la hoja de compartir del sistema). */
export async function archivoCertificado(nombre, fecha, certId = null, idioma = idiomaActual()) {
  const c = await dibujarCertificado(nombre, fecha, certId, idioma);
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/png'));
  return blob ? new File([blob], nombreArchivo(nombre), { type: 'image/png' }) : null;
}

// Descarga el certificado como imagen.
export async function descargarCertificado(nombre, fecha, certId = null, idioma = idiomaActual()) {
  const c = await dibujarCertificado(nombre, fecha, certId, idioma);
  const url = c.toDataURL('image/png');
  const a = document.createElement('a');
  a.href = url; a.download = nombreArchivo(nombre);
  document.body.appendChild(a); a.click(); a.remove();
}

const fechaCorta = (fecha) => new Date(fecha).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });

async function encuestaHecha(userId) {
  if (leerLS(claveEncuesta(userId))) return true;
  if (!supabase) return false;
  try {
    const { data, error } = await supabase.from('formacion_encuesta').select('user_id').eq('user_id', userId).maybeSingle();
    return !error && Boolean(data);
  } catch { return false; }
}

async function guardarEncuesta(userId, respuestas) {
  escribirLS(claveEncuesta(userId), JSON.stringify({ respuestas, fecha: new Date().toISOString() }));
  if (!supabase) return;
  try {
    await supabase.from('formacion_encuesta').upsert(
      { user_id: userId, respuestas, idioma: idiomaActual() },
      { onConflict: 'user_id' },
    );
  } catch { /* queda en el navegador */ }
}

async function nombreDe(userId) {
  if (!supabase) return '';
  try {
    const { data } = await supabase.from('profiles').select('first_name, last_name').eq('id', userId).maybeSingle();
    return [data?.first_name, data?.last_name].filter(Boolean).join(' ').trim();
  } catch { return ''; }
}

// Formulario final de evaluación (Álvaro, 3-dic): las 15 preguntas que ya se usaban para expedir el certificado,
// en 5 pasos. Textos en portal.formacion.encuesta.qN. Obligatorias las de escala y opción; los textos, opcionales.
// La 9 solo aparece si en la 8 se responde «Sí». Las respuestas se guardan con la clave qN.
const PASOS = [
  { titulo: 'paso_contenido', preguntas: [
    { id: 'q1', tipo: 'estrellas', obligatoria: true },
    { id: 'q2', tipo: 'texto' },
    { id: 'q3', tipo: 'texto' },
  ] },
  { titulo: 'paso_impacto', preguntas: [
    { id: 'q4', tipo: 'escala', obligatoria: true },
    { id: 'q5', tipo: 'texto' },
    { id: 'q6', tipo: 'texto' },
  ] },
  { titulo: 'paso_plataforma', preguntas: [
    { id: 'q7', tipo: 'escala', obligatoria: true },
    { id: 'q8', tipo: 'opcion', opciones: ['si', 'no'], obligatoria: true },
    { id: 'q9', tipo: 'texto', si: (r) => r.q8 === 'si' },
    { id: 'q10', tipo: 'opcion', opciones: ['ordenador', 'tablet', 'movil', 'varios'], obligatoria: true },
  ] },
  // Sin preguntas de cuadernos (Álvaro, 5-dic): están integrados en los cursos. q11 y q12 quitadas; q13 pasa al final.
  { titulo: 'paso_final', preguntas: [
    { id: 'q13', tipo: 'texto' },
    { id: 'q14', tipo: 'escala', obligatoria: true },
    { id: 'q15', tipo: 'opcion', opciones: ['si', 'no'], obligatoria: true },
  ] },
];

const botonSiguiente = { ...botonPrimario, fontSize: 18, padding: '16px 34px' };
const botonAnterior = {
  fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: MUTED, background: 'none',
  border: `1px solid ${LINE}`, borderRadius: RADIO_PILL, padding: '14px 24px', cursor: 'pointer',
};

// Opción en píldora: sin color y, elegida, en dorado (como en la bienvenida).
function Opcion({ activa, onClick, children, estilo }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activa} className="vl-enc-opcion" style={{
      fontFamily: FONT_BODY, fontSize: 17, fontWeight: 400, padding: '10px 18px', cursor: 'pointer', borderRadius: RADIO_PILL,
      color: activa ? '#fff' : NAVY, background: activa ? GOLD_REF : 'none', border: `1px solid ${activa ? GOLD_REF : LINE}`,
      ...estilo,
    }}>{children}</button>
  );
}

function Pregunta({ p, valor, poner }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
      <div style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 600, color: NAVY, lineHeight: 1.3, textWrap: 'balance' }}>
        {tx(`portal.formacion.encuesta.${p.id}`)}
        {!p.obligatoria && <span style={{ fontFamily: FONT_BODY, fontWeight: 400, fontSize: 16, color: MUTED }}> · {tx('portal.formacion.encuesta.opcional')}</span>}
      </div>
      {p.tipo === 'estrellas' && (
        <div style={{ display: 'flex', gap: 4 }} role="radiogroup">
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={valor === n} aria-label={String(n)} onClick={() => poner(n)}
              className="vl-enc-estrella"
              style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, fontSize: 38, lineHeight: 1, color: (valor ?? 0) >= n ? GOLD_REF : `${LINE}` }}>★</button>
          ))}
        </div>
      )}
      {p.tipo === 'escala' && (
        <div style={{ width: '100%' }}>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'center' }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Opcion key={n} activa={valor === n} onClick={() => poner(n)} estilo={{ width: 48, height: 48, padding: 0 }}>{n}</Opcion>
            ))}
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', maxWidth: 296, margin: '8px auto 0', fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>
            <span>{tx('portal.formacion.encuesta.escala_poco')}</span><span>{tx('portal.formacion.encuesta.escala_mucho')}</span>
          </div>
        </div>
      )}
      {p.tipo === 'opcion' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
          {p.opciones.map((o) => (
            <Opcion key={o} activa={valor === o} onClick={() => poner(o)}>{tx(`portal.formacion.encuesta.op_${o}`)}</Opcion>
          ))}
        </div>
      )}
      {p.tipo === 'texto' && (
        <textarea value={valor ?? ''} onChange={(e) => poner(e.target.value)} rows={3}
          style={{ width: '100%', boxSizing: 'border-box', padding: '14px 16px', border: `1px solid ${LINE}`, borderRadius: RADIO_CAMPO,
            fontFamily: FONT_BODY, fontSize: 18, color: NAVY, lineHeight: 1.5, resize: 'vertical', background: PAPER, outline: 'none' }} />
      )}
    </div>
  );
}

// Carátula antes del formulario: mismo diseño que las carátulas de los ejercicios del curso (Actividad.jsx, Caratula).
function Aviso({ onEmpezar }) {
  return (
    <div className="vl-enc-paso" style={{ textAlign: 'center', padding: '8px 0 4px' }}>
      <div style={{ padding: '0 0 10px' }}>
        <span style={{
          display: 'inline-grid', placeItems: 'center', width: 64, height: 64, borderRadius: '50%',
          background: BEIGE, border: `2px solid ${GOLD_REF}`,
          fontFamily: FONT_SLAB, fontSize: 22, fontWeight: 700, color: GOLD_REF_DK,
        }}>VL</span>
      </div>
      <div style={{ marginTop: 16 }}><div style={{ ...eyebrow, display: 'inline-block' }}>{tx('portal.formacion.encuesta.eyebrow')}</div></div>
      <h2 style={{ fontFamily: FONT_SLAB, fontSize: 28, fontWeight: 700, color: NAVY, margin: '12px 0 14px', lineHeight: 1.3, textWrap: 'balance' }}>
        {tx('portal.formacion.encuesta.aviso_titulo')}
      </h2>
      <div style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, lineHeight: 1.7, maxWidth: 560, margin: '0 auto 8px', textWrap: 'pretty' }}>
        {tx('portal.formacion.encuesta.aviso_texto').split('\n\n').map((t, i) => (
          <p key={i} style={{ margin: i === 0 ? 0 : '12px 0 0' }}>{t}</p>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', marginTop: 28 }}>
        <button type="button" onClick={onEmpezar} style={{
          fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: '#fff',
          background: GOLD_REF, border: 'none', borderRadius: RADIO_PILL, padding: '18px 48px', cursor: 'pointer',
        }}>
          {tx('portal.formacion.encuesta.empezar')}
        </button>
      </div>
    </div>
  );
}

// Una pregunta por pantalla (Álvaro, 3-dic): en las de opción, escala y estrellas, al elegir se pasa sola a la
// siguiente; las de texto llevan «Siguiente». Todas obligatorias (la 9 solo si en la 8 se dijo «Sí»).
const PREGUNTAS = PASOS.flatMap((g) => g.preguntas.map((p) => ({ ...p, seccion: g.titulo })));
const AUTO = new Set(['estrellas', 'escala', 'opcion']);

function Encuesta({ onEnviar }) {
  const [r, setR] = useState({});
  const [i, setI] = useState(0);
  const [enviando, setEnviando] = useState(false);
  const espera = useRef(null);
  const lista = PREGUNTAS.filter((p) => !p.si || p.si(r));
  const p = lista[Math.min(i, lista.length - 1)];
  const ultima = i >= lista.length - 1;
  const respondida = (q, resp = r) => resp[q.id] != null && String(resp[q.id]).trim() !== '';

  useEffect(() => () => clearTimeout(espera.current), []);

  const enviar = async (resp) => {
    setEnviando(true);
    const final = { ...resp };
    if (final.q8 !== 'si') delete final.q9;
    await onEnviar(final);
  };
  const siguiente = () => { if (respondida(p)) setI((n) => n + 1); };
  const elegir = (v) => {
    const nuevo = { ...r, [p.id]: v };
    setR(nuevo);
    clearTimeout(espera.current);
    // Las de elegir pasan solas a la siguiente (con una pausa para ver la elección); la última no: se envía con el botón.
    const nuevaLista = PREGUNTAS.filter((q) => !q.si || q.si(nuevo));
    if (AUTO.has(p.tipo) && i < nuevaLista.length - 1) espera.current = setTimeout(() => setI((n) => n + 1), 380);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <div style={{ flex: 1, height: 3, borderRadius: 2, background: LINE, overflow: 'hidden' }}>
          <div style={{ height: '100%', width: `${((i + 1) / lista.length) * 100}%`, background: GOLD_REF, transition: 'width 600ms cubic-bezier(.22,.61,.36,1)' }} />
        </div>
        <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED, whiteSpace: 'nowrap' }}>{tx('portal.formacion.encuesta.pregunta_n', { n: i + 1, total: lista.length })}</span>
      </div>
      <div key={p.id} className="vl-enc-paso" style={{ display: 'flex', flexDirection: 'column', gap: 18, textAlign: 'center', minHeight: 200, justifyContent: 'center' }}>
        <div style={eyebrow}>{tx(`portal.formacion.encuesta.${p.seccion}`)}</div>
        <Pregunta p={{ ...p, obligatoria: true }} valor={r[p.id]} poner={(v) => (p.tipo === 'texto' ? setR({ ...r, [p.id]: v }) : elegir(v))} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap', minHeight: 54 }}>
        {i > 0 && <button type="button" onClick={() => { clearTimeout(espera.current); setI(i - 1); }} style={botonAnterior}>← {tx('portal.formacion.encuesta.anterior')}</button>}
        {(ultima || !AUTO.has(p.tipo)) && (
          <button type="button" className="vl-enc-cta" disabled={!respondida(p) || enviando} onClick={() => (ultima ? enviar(r) : siguiente())}
            style={{ ...botonSiguiente, ...(respondida(p) ? {} : { background: 'rgba(27,42,74,0.14)', color: MUTED, boxShadow: 'none', cursor: 'default' }) }}>
            {ultima ? tx('portal.formacion.encuesta.enviar') : tx('portal.formacion.encuesta.siguiente')} <span className="vl-enc-flecha" aria-hidden>→</span>
          </button>
        )}
      </div>
    </div>
  );
}

// Chispas doradas que salen del centro cuando aparece el diploma.
const CHISPAS = Array.from({ length: 28 }, (_, i) => {
  const ang = (i / 28) * Math.PI * 2 + (i % 2 ? 0.1 : -0.1);
  const dist = 220 + (i * 37) % 180;
  return { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist, t: 4 + (i * 5) % 6, d: 900 + (i * 53) % 500, r: (i * 47) % 360 };
});

// Plantilla oficial del certificado (PDF de ejemplo de Álvaro, 3-dic): todo es imagen salvo el nombre y la fecha
// de expedición, que se ponen encima en su sitio (franja blanca y bajo «Issued as of today»). Por ahora solo hay
// plantilla en inglés.
export function Diploma({ nombre, fecha, certId = null, idioma = idiomaActual() }) {
  const fechaTexto = fechaCorta(fecha);
  const serif = "'Times New Roman', Times, 'FreeSerif', serif";
  return (
    <div className="vl-cert-diploma vl-siempre-claro" style={{
      position: 'relative', width: '100%', aspectRatio: '2200 / 1700', maxWidth: '100%', containerType: 'inline-size',
      borderRadius: 6, overflow: 'hidden', boxShadow: SOMBRA_XL,
      background: `#fdfde8 url(${plantillaDe(idioma)}) center / cover no-repeat`,
    }}>
      <div className="vl-cert-nombre" style={{
        position: 'absolute', left: '21%', right: '21%', top: '39.6%', height: '9.2%', display: 'grid', placeItems: 'center',
        fontFamily: serif, fontSize: 'clamp(14px, 3cqw, 40px)', color: NAVY, textAlign: 'center', lineHeight: 1.1,
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
      }}>{nombre || '—'}</div>
      <div className="vl-cert-fecha" style={{
        position: 'absolute', left: 0, right: 0, top: '65.2%', textAlign: 'center',
        fontFamily: serif, fontSize: 'clamp(11px, 2.2cqw, 30px)', color: NAVY,
      }}>{fechaTexto}</div>
      {certId && (
        <div className="vl-cert-fecha" style={{
          position: 'absolute', left: 0, right: 0, top: '89.6%', textAlign: 'center',
          fontFamily: serif, fontSize: 'clamp(8px, 1.15cqw, 15px)', color: NAVY, opacity: 0.8, letterSpacing: '0.02em',
        }}>{tx('portal.formacion.verificar.id')}: {certId}</div>
      )}
    </div>
  );
}

function Revelacion({ nombre, fecha, certId }) {
  return (
    <div className="vl-cert-escena" style={{ position: 'relative' }}>
      {/* Destello y rayos dorados detrás del diploma. */}
      <div aria-hidden className="vl-cert-rayos" />
      <div aria-hidden className="vl-cert-halo" />
      <div aria-hidden className="vl-cert-onda" />
      <div aria-hidden style={{ position: 'absolute', left: '50%', top: '50%', width: 0, height: 0, zIndex: 3, pointerEvents: 'none' }}>
        {CHISPAS.map((c, i) => (
          <span key={i} className="vl-cert-chispa" style={{
            '--x': `${c.x}px`, '--y': `${c.y}px`, '--r': `${c.r}deg`, width: c.t, height: c.t, animationDuration: `${c.d}ms`,
            background: i % 3 ? GOLD_REF : GOLD_REF_LT,
          }} />
        ))}
      </div>
      <div className="vl-cert-despliega" style={{ position: 'relative', zIndex: 2 }}>
        <Diploma nombre={nombre} fecha={fecha} certId={certId} />
      </div>
    </div>
  );
}

const CSS = `
  @keyframes vlEncSube { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
  @keyframes vlEncCaja { 0% { opacity: 0; transform: translateY(24px) scale(.96); } 100% { opacity: 1; transform: none; } }
  .vl-enc-caja { animation: vlEncCaja 520ms cubic-bezier(.22,.61,.36,1) both; }
  .vl-enc-paso > * { animation: vlEncSube 560ms cubic-bezier(.22,.61,.36,1) backwards; }
  ${Array.from({ length: 8 }, (_, i) => `.vl-enc-paso > :nth-child(${i + 1}) { animation-delay: ${100 + i * 120}ms; }`).join('\n  ')}
  .vl-enc-opcion { transition: background 180ms ease, color 180ms ease, border-color 180ms ease; }
  .vl-enc-opcion[aria-pressed="false"]:hover { border-color: ${NAVY} !important; }
  .vl-enc-estrella { transition: transform 160ms ease, color 160ms ease; }
  .vl-enc-estrella:hover { transform: scale(1.15); }
  .vl-enc-cta .vl-enc-flecha { display: inline-block; transition: transform 220ms cubic-bezier(.22,.61,.36,1); }
  .vl-enc-cta:not(:disabled):hover .vl-enc-flecha { transform: translateX(5px); }
  .vl-enc-cta:not(:disabled):hover { background: ${GOLD_REF_DK} !important; }

  @keyframes vlCertVelo { from { opacity: 0; } to { opacity: 1; } }
  @keyframes vlCertHalo { 0% { opacity: 0; transform: translate(-50%,-50%) scale(.2); } 35% { opacity: 1; } 100% { opacity: .55; transform: translate(-50%,-50%) scale(1); } }
  @keyframes vlCertRayos { from { opacity: 0; transform: translate(-50%,-50%) rotate(0deg) scale(.4); } 30% { opacity: .9; } to { opacity: .45; transform: translate(-50%,-50%) rotate(40deg) scale(1); } }
  @keyframes vlCertGira { from { transform: translate(-50%,-50%) rotate(40deg); } to { transform: translate(-50%,-50%) rotate(400deg); } }
  @keyframes vlCertOnda { 0% { opacity: .9; transform: translate(-50%,-50%) scale(.1); } 100% { opacity: 0; transform: translate(-50%,-50%) scale(2.6); } }
  @keyframes vlCertZoom { 0% { opacity: 0; transform: scale(.25); filter: blur(10px); } 55% { opacity: 1; transform: scale(1.05); filter: blur(0); } 75% { transform: scale(.985); } 100% { opacity: 1; transform: none; } }
  @keyframes vlCertBarra { from { opacity: 0; transform: translateY(-8px); } to { opacity: 1; transform: none; } }
  @keyframes vlCertSello { 0% { opacity: 0; transform: translateY(-140px) scale(2.2) rotate(-25deg); } 65% { opacity: 1; transform: translateY(0) scale(.9) rotate(4deg); } 82% { transform: scale(1.08); } 100% { transform: none; } }
  @keyframes vlCertChispa { 0% { opacity: 0; transform: translate(-50%,-50%) rotate(var(--r)) scale(.3); } 15% { opacity: 1; } 100% { opacity: 0; transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y))) rotate(calc(var(--r) + 180deg)) scale(1); } }
  @keyframes vlCertBrillo { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
  @keyframes vlCertTexto { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
  @keyframes vlCertLinea { from { transform: scaleX(0); } to { transform: scaleX(1); } }
  @keyframes vlCertNombre { 0% { opacity: 0; letter-spacing: .4em; filter: blur(6px); } 100% { opacity: 1; letter-spacing: normal; filter: none; } }
  @keyframes vlCertLetras { from { opacity: 0; letter-spacing: .6em; } to { opacity: 1; letter-spacing: .18em; } }

  .vl-cert-velo { animation: vlCertVelo 500ms ease both; }
  .vl-cert-halo { position: absolute; left: 50%; top: 50%; width: 900px; height: 900px; border-radius: 50%; z-index: 0; pointer-events: none;
    background: radial-gradient(circle, rgba(226,200,110,0.55) 0%, rgba(201,168,76,0.18) 35%, transparent 65%);
    animation: vlCertHalo 1400ms cubic-bezier(.22,.61,.36,1) 150ms both; }
  .vl-cert-rayos { position: absolute; left: 50%; top: 50%; width: 1200px; height: 1200px; z-index: 0; pointer-events: none; border-radius: 50%;
    background: repeating-conic-gradient(from 0deg, rgba(226,200,110,0.22) 0deg 4deg, transparent 4deg 18deg);
    -webkit-mask: radial-gradient(circle, #000 0%, transparent 60%); mask: radial-gradient(circle, #000 0%, transparent 60%);
    animation: vlCertRayos 1600ms cubic-bezier(.22,.61,.36,1) 200ms both, vlCertGira 60s linear 1800ms infinite; }
  .vl-cert-onda { position: absolute; left: 50%; top: 50%; width: 400px; height: 400px; border-radius: 50%; z-index: 1; pointer-events: none;
    border: 2px solid rgba(226,200,110,0.8); animation: vlCertOnda 1300ms cubic-bezier(.22,.61,.36,1) 1150ms both; }
  .vl-cert-chispa { position: absolute; left: 0; top: 0; border-radius: 2px; opacity: 0;
    animation-name: vlCertChispa; animation-timing-function: cubic-bezier(.15,.7,.3,1); animation-delay: 1150ms; animation-fill-mode: both; }
  .vl-cert-enhorabuena { animation: vlCertLetras 1100ms cubic-bezier(.22,.61,.36,1) 250ms both; }
  .vl-cert-despliega { transform-origin: 50% 50%; animation: vlCertZoom 1000ms cubic-bezier(.2,.8,.2,1) 350ms both; }
  @keyframes vlCertSale { from { opacity: 1; transform: none; filter: blur(0); } to { opacity: 0; transform: scale(.82); filter: blur(6px); } }
  @keyframes vlVeloSale { from { opacity: 1; } to { opacity: 0; } }
  .vl-cert-cerrando { animation: vlVeloSale 480ms ease 80ms both !important; pointer-events: none; }
  .vl-cert-cerrando .vl-cert-fila, .vl-cert-cerrando .vl-enc-caja { animation: vlCertSale 420ms cubic-bezier(.4,0,.6,1) both !important; }
  .vl-cert-fila { display: flex; align-items: center; gap: 24px; }
  .vl-cert-iconos { flex-direction: column; }
  @media (max-width: 700px) { .vl-cert-fila { flex-direction: column; } .vl-cert-iconos { flex-direction: row; } }
  .vl-cert-barra { animation: vlCertBarra 500ms ease 1800ms both; }
  .vl-cert-nombre { animation: vlCertNombre 1100ms cubic-bezier(.22,.61,.36,1) 1350ms backwards; }
  .vl-cert-fecha { animation: vlCertTexto 700ms cubic-bezier(.22,.61,.36,1) 1900ms backwards; }
  .vl-cert-diploma::after { content: ''; position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(110deg, transparent 35%, rgba(255,255,255,0.65) 50%, transparent 65%); background-size: 200% 100%;
    animation: vlCertBrillo 1800ms ease 2300ms both; }

  @media (prefers-reduced-motion: reduce) {
    .vl-enc-caja, .vl-enc-paso > *, .vl-cert-velo, .vl-cert-halo, .vl-cert-rayos, .vl-cert-onda, .vl-cert-chispa, .vl-cert-barra,
    .vl-cert-despliega, .vl-cert-nombre, .vl-cert-fecha, .vl-cert-diploma::after { animation: none !important; }
    .vl-cert-chispa, .vl-cert-onda { display: none; }
    .vl-cert-halo, .vl-cert-rayos { transform: translate(-50%,-50%); opacity: .5; }
  }
`;

// ── LinkedIn (documento «Certificado Linkedin», Drive, 26-nov) ──
// Al pulsar el icono se pregunta antes de salir. El certificado se emite una sola vez (Infra: emitir_certificado
// devuelve siempre el mismo cert_id, aleatorio, sin datos personales) y LinkedIn recibe el título oficial en el idioma
// de la persona, la organización (558941), mes y año, y el enlace público de verificación /{lang}/verify/{certId}.
const LINKEDIN_ORG = '558941';
const IDIOMAS_VERIFICACION = new Set(['es', 'en', 'fr']);

async function emitirCertificado() {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('emitir_certificado', { p_idioma: idiomaActual() });
    if (error) return null;
    const v = Array.isArray(data) ? data[0] : data;
    return (typeof v === 'string' ? v : v?.id ?? v?.cert_id ?? v?.emitir_certificado) || null;
  } catch { return null; }
}

function urlLinkedin(certId, fecha) {
  const f = new Date(fecha);
  const lang = IDIOMAS_VERIFICACION.has(idiomaActual()) ? idiomaActual() : 'en';
  const p = {
    startTask: 'CERTIFICATION_NAME', name: tx('portal.formacion.certificado.titulo_oficial'), organizationId: LINKEDIN_ORG,
    issueYear: String(f.getFullYear()), issueMonth: String(f.getMonth() + 1),
  };
  if (certId) { p.certUrl = `${SITIO}/${lang}/verify/${certId}`; p.certId = certId; }
  return `https://www.linkedin.com/profile/add?${new URLSearchParams(p)}`;
}

// «Sí» descarga también la imagen del certificado (Álvaro, 5-dic): LinkedIn no admite imágenes por el enlace, así que
// el usuario la sube él como contenido multimedia; el aviso lo explica.
function PreguntaLinkedin({ certId: idEmitido = null, nombre, fecha, onCerrar }) {
  const [estado, setEstado] = useState('pregunta');
  async function anadir() {
    // La pestaña se abre ya (en el clic) para que el navegador no la bloquee; la dirección llega con el certId.
    const ventana = window.open('', '_blank');
    setEstado('preparando');
    const certId = idEmitido || await emitirCertificado();
    try { await descargarCertificado(nombre, fecha, certId); } catch { /* sin imagen, LinkedIn igualmente */ }
    const url = urlLinkedin(certId, fecha);
    if (ventana) { ventana.opener = null; ventana.location.href = url; } else window.location.href = url;
    onCerrar();
  }
  return (
    <div className="vl-cert-pregunta" onClick={(e) => { e.stopPropagation(); onCerrar(); }} style={{
      position: 'fixed', inset: 0, zIndex: 10002, background: 'rgba(10,18,34,0.45)', display: 'grid', placeItems: 'center', padding: 16,
    }}>
      <div className="vl-enc-caja" onClick={(e) => e.stopPropagation()} style={{
        width: '100%', maxWidth: 480, background: '#fff', borderRadius: RADIO_TARJETA, boxShadow: SOMBRA_XL,
        padding: 'clamp(28px, 4vw, 36px) clamp(20px, 4vw, 36px)', boxSizing: 'border-box', textAlign: 'center',
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, position: 'relative',
      }}>
        {/* Sin «Cancelar» (Álvaro, 5-dic): «Cerrar» encima de la caja, igual que el del certificado. */}
        <button type="button" onClick={onCerrar} style={{
          position: 'absolute', top: -44, right: 0, background: 'none', border: 'none', borderRadius: 0,
          fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: PAPER, cursor: 'pointer', padding: '8px 16px',
          lineHeight: 1, letterSpacing: '0.06em', textTransform: 'uppercase',
        }}>{tx('portal.curso.cerrar')}</button>
        <h2 style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, margin: 0, lineHeight: 1.25, textWrap: 'balance' }}>{tx('portal.formacion.certificado.linkedin_titulo')}</h2>
        <p style={{ fontFamily: FONT_BODY, fontSize: 17, color: MUTED, lineHeight: 1.6, margin: 0 }}>{tx('portal.formacion.certificado.linkedin_texto')}</p>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center', marginTop: 8 }}>
          <button type="button" className="vl-enc-cta" onClick={anadir} disabled={estado !== 'pregunta'} style={botonSiguiente}>
            {estado === 'pregunta' ? tx('portal.formacion.certificado.linkedin_si') : tx('portal.formacion.certificado.preparando')}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Ventana del certificado (con aviso y encuesta delante si aún no se ha hecho). */
export default function FlujoCertificado({ userId, onCerrar: alCerrar, repetirEncuesta = false }) {
  // Cierre con animación de salida (el certificado se aleja y el velo se apaga) y después se desmonta.
  const [cerrando, setCerrando] = useState(false);
  const cerrandoRef = useRef(false);
  const onCerrar = () => {
    if (cerrandoRef.current) return;
    cerrandoRef.current = true;
    setCerrando(true);
    const reducir = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    setTimeout(alCerrar, reducir ? 0 : 520);
  };
  const [fase, setFase] = useState('cargando');
  const [nombre, setNombre] = useState('');
  const [preguntaLinkedin, setPreguntaLinkedin] = useState(false);
  const fecha = fechaFinFormacion(userId);

  useEffect(() => {
    let vivo = true;
    (async () => {
      const [hecha, n] = await Promise.all([encuestaHecha(userId), nombreDe(userId)]);
      if (!vivo) return;
      setNombre(n);
      setFase(hecha && !repetirEncuesta ? 'certificado' : 'aviso');
    })();
    const alPulsar = (e) => { if (e.key === 'Escape' && !document.querySelector('.vl-cert-pregunta')) onCerrar(); };
    window.addEventListener('keydown', alPulsar);
    const desbordePrevio = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { vivo = false; window.removeEventListener('keydown', alPulsar); document.body.style.overflow = desbordePrevio; };
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Expedición: al llegar al certificado se emite en la base de datos (emitir_certificado comprueba los 7 cursos y es
  // idempotente). El nombre, la fecha y el ID salen del certificado emitido; si no se puede emitir, los locales.
  const [certId, setCertId] = useState(null);
  const [fechaCert, setFechaCert] = useState(fecha);
  const [archivoCert, setArchivoCert] = useState(null);
  useEffect(() => {
    if (fase !== 'certificado' || !nombre) return undefined;
    let vivo = true;
    archivoCertificado(nombre, fechaCert, certId).then((f) => vivo && setArchivoCert(f)).catch(() => {});
    return () => { vivo = false; };
  }, [fase, nombre, fechaCert, certId]);
  useEffect(() => {
    if (fase !== 'certificado') return undefined;
    escribirLS(claveCertificadoVisto(userId), '1');
    let vivo = true;
    (async () => {
      const id = await emitirCertificado();
      if (!vivo || !id) return;
      setCertId(id);
      try {
        const { data } = await supabase.rpc('certificado_publico', { p_cert_id: id });
        const fila = Array.isArray(data) ? data[0] : data;
        if (!vivo || !fila) return;
        if (fila.nombre) setNombre(fila.nombre);
        if (fila.emitido_en) setFechaCert(fila.emitido_en);
      } catch { /* se quedan los datos locales */ }
    })();
    return () => { vivo = false; };
  }, [fase, userId]);

  const esCert = fase === 'certificado';
  // Botones de arriba a la derecha, como en las fotos y diagramas del curso (Lightbox): rectángulo azul marino,
  // texto en mayúsculas. Con el certificado: LinkedIn, WhatsApp y Descargar, y «Cerrar».
  // «Cerrar» encima de la caja, a la derecha: texto blanco sin recuadro, como en las fotos y diagramas del curso
  // (Lightbox, sin ampliar).
  const cerrar = (
    <button type="button" onClick={(e) => { e.stopPropagation(); onCerrar(); }} style={{
      position: 'absolute', top: -44, right: 0, background: 'none', border: 'none', borderRadius: 0,
      fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: PAPER, cursor: 'pointer', padding: '8px 16px',
      lineHeight: 1, letterSpacing: '0.06em', textTransform: 'uppercase', zIndex: 5,
    }}>{tx('portal.curso.cerrar')}</button>
  );
  // WhatsApp con la IMAGEN del certificado (Álvaro, 5-dic), no solo el enlace con la imagen destacada de la web:
  // donde el sistema deja compartir ficheros (móvil, Safari…) se abre su hoja de compartir con el PNG y el texto;
  // si no, el enlace de siempre. El PNG se prepara al abrir el certificado: compartir tiene que salir del clic.
  const compartirWhatsapp = async (e) => {
    const archivo = archivoCert;
    if (!archivo || !navigator.canShare?.({ files: [archivo] })) return; // sin ficheros: sigue el enlace wa.me
    e.preventDefault();
    try {
      await navigator.share({ files: [archivo], text: `${tx('portal.formacion.certificado.compartir_texto')} ${SITIO}` });
    } catch (err) {
      if (err?.name !== 'AbortError') window.open(whatsapp, '_blank', 'noopener');
    }
  };
  const whatsapp = `https://wa.me/?text=${encodeURIComponent(`${tx('portal.formacion.certificado.compartir_texto')} ${SITIO}`)}`;
  // Compartir en iconos: el botón de «Comparte el test» (CompartirTest), en redondo.
  const icono = { ...botonCompartir, width: 48, height: 48, padding: 0, borderRadius: '50%' };
  const compartir = (
    <div className="vl-cert-barra vl-cert-iconos" style={{ display: 'flex', gap: 12, justifyContent: 'center' }}>
      <button type="button" onClick={() => setPreguntaLinkedin(true)} style={icono} aria-label="LinkedIn" title="LinkedIn">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6.1V21h-4v-5.1c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z" /></svg>
      </button>
      <a href={whatsapp} onClick={compartirWhatsapp} target="_blank" rel="noopener noreferrer" style={icono} aria-label="WhatsApp" title="WhatsApp">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.8-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.4-.3z" /></svg>
      </a>
      <button type="button" onClick={() => descargarCertificado(nombre, fechaCert, certId)} style={icono} aria-label={tx('portal.formacion.certificado.descargar')} title={tx('portal.formacion.certificado.descargar')}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></svg>
      </button>
    </div>
  );

  return createPortal(
    <div role="dialog" aria-modal="true" onClick={onCerrar} className={`vl-cert-velo${cerrando ? ' vl-cert-cerrando' : ''}`} style={{
      position: 'fixed', inset: 0, zIndex: 10000, overflowY: 'auto', overflowX: 'hidden',
      background: esCert ? `radial-gradient(ellipse at center, rgba(27,42,74,0.92) 0%, rgba(8,13,26,0.97) 70%)` : 'rgba(10,18,34,0.45)',
      transition: 'background 600ms ease',
      display: 'grid', placeItems: 'center',
      padding: 'max(60px, env(safe-area-inset-top)) 16px max(16px, env(safe-area-inset-bottom))', boxSizing: 'border-box',
    }}>
      <style>{CSS}</style>
      {fase === 'cargando' && null}
      {(fase === 'aviso' || fase === 'encuesta') && (
        <div key={fase} className="vl-enc-caja" onClick={(e) => e.stopPropagation()} style={{
          position: 'relative', width: '100%', maxWidth: fase === 'aviso' ? 720 : 680, background: '#fff', borderRadius: RADIO_TARJETA,
          boxShadow: SOMBRA_XL, padding: 'clamp(28px, 4vw, 40px) clamp(20px, 4vw, 40px)', boxSizing: 'border-box',
        }}>
          {cerrar}
          {fase === 'aviso' && <Aviso onEmpezar={() => setFase('encuesta')} />}
          {fase === 'encuesta' && <Encuesta onEnviar={async (r) => { await guardarEncuesta(userId, r); setFase('certificado'); }} />}
        </div>
      )}
      {esCert && (
        <div onClick={(e) => e.stopPropagation()} style={{ position: 'relative', width: '100%', maxWidth: 'min(1070px, calc((100dvh - 100px) * 2200 / 1700 + 72px))', padding: '0 0 16px' }}>
          {cerrar}
          {/* Iconos de compartir a la derecha del certificado (debajo en pantallas estrechas). */}
          <div className="vl-cert-fila">
            <div style={{ flex: 1, minWidth: 0 }}><Revelacion nombre={nombre} fecha={fechaCert} certId={certId} /></div>
            {compartir}
          </div>
          {preguntaLinkedin && <PreguntaLinkedin certId={certId} nombre={nombre} fecha={fechaCert} onCerrar={() => setPreguntaLinkedin(false)} />}
        </div>
      )}
    </div>,
    document.body,
  );
}
