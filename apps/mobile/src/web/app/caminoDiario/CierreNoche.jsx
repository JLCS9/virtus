// PROPIO DE LA APP (sustituye a src/app/caminoDiario/CierreNoche.jsx de la web; lo pone scripts/sync-web.mjs).
//
// El examen de la noche de la app: a pantalla completa, una sola cosa en cada página, muy limpio.
//   1. ¿Has logrado tu desafío de hoy?            → camino_dia.cumplido
//   2. Repaso de los hábitos, de uno en uno        → habito_marcas (solo los que siguen sin marcar hoy)
//   3. Contemplación del día y reflexión (libre)   → camino_dia.reflexion
//   4. Gratitud (escribir es opcional; «Continuar» se activa a los 10 segundos)
//                                                  → camino_dia.vivido, y se cierra el examen (examen_en)
//   5. Día cerrado (y, si el reto salió, ofrecer convertirlo en hábito)
// Cada paso se guarda al momento: un examen a medias sigue donde se quedó. Mismas props que el de la web
// (hoyState, directo, alTerminar), así que Hoy y el flujo guiado lo montan igual.
import { useEffect, useRef, useState } from 'react';
import { crearHabito, guardarDia, marcarHabito } from '../../account/caminoDiario';
import { useT } from '../../i18n';
import { CUMPLIDOS } from '../../lib/diaCamino.js';
import { habitosPorRepasar } from '../../lib/habitos.js';
import {
  BEIGE, FONT_BODY, FONT_SLAB, GOLD_REF, INK, LINE, MUTED, NAVY, PAPER,
  botonContorno, botonSobreClaro, eyebrow, parrafo, tarjeta, titulo,
} from '../tokens';
import { IconoCheck } from '../Iconos';

const ESPERA_GRATITUD = 10; // segundos antes de poder continuar
const MAX_TEXTO = 500; // CHECK de camino_dia.reflexion y .vivido

/** En qué página está el examen. `porRepasar`: hábitos que aún hay que preguntar en esta visita. */
export function pasoDelExamen(dia, porRepasar = []) {
  if (!dia?.opcion) return null;
  if (dia.examen_en) return 'hecho';
  if (!CUMPLIDOS.includes(dia.cumplido)) return 'logrado';
  if (porRepasar.length) return 'habitos';
  if (dia.reflexion == null) return 'contemplacion';
  return 'gratitud';
}

// ───────────── Piezas de la pantalla completa ─────────────

const pantalla = {
  position: 'fixed', inset: 0, zIndex: 2000, display: 'flex', flexDirection: 'column',
  background: `radial-gradient(900px 480px at 50% -10%, #fff 0%, rgba(255,255,255,0) 70%), ${BEIGE}`,
  fontFamily: FONT_BODY, color: INK,
};
const columna = { width: '100%', maxWidth: 560, margin: '0 auto', padding: '0 24px', boxSizing: 'border-box' };
const pregunta = { fontFamily: FONT_SLAB, fontSize: 30, lineHeight: 1.2, fontWeight: 700, color: NAVY, letterSpacing: '-0.015em', margin: 0 };
const ayuda = { fontFamily: FONT_BODY, fontSize: 18, lineHeight: 1.55, color: MUTED, margin: '14px 0 0' };
const opcion = {
  width: '100%', fontFamily: FONT_BODY, fontSize: 19, fontWeight: 600, color: NAVY, textAlign: 'left',
  background: PAPER, border: `1px solid ${LINE}`, borderRadius: 16, padding: '18px 20px', cursor: 'pointer', boxSizing: 'border-box',
};
const principal = { ...botonSobreClaro, width: '100%', fontSize: 17, padding: '16px 22px', boxSizing: 'border-box' };
const bloc = {
  flex: 1, width: '100%', minHeight: 180, resize: 'none', border: 'none', outline: 'none', background: 'transparent',
  fontFamily: FONT_BODY, fontSize: 20, lineHeight: 1.6, color: INK, padding: 0, margin: '22px 0 0', boxSizing: 'border-box',
};

function Puntos({ actual, total }) {
  return (
    <div aria-hidden style={{ display: 'flex', gap: 6 }}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i} style={{
          width: i === actual ? 20 : 6, height: 6, borderRadius: 999, transition: 'width 240ms ease, background 240ms ease',
          background: i <= actual ? NAVY : 'rgba(27,42,74,0.16)',
        }} />
      ))}
    </div>
  );
}

function PantallaCompleta({ etiqueta, punto, puntos, onCerrar, pie, children }) {
  const { t } = useT();
  // Mientras está abierta, la página de detrás no se desplaza.
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = antes; };
  }, []);
  return (
    <div role="dialog" aria-modal="true" aria-label={etiqueta} style={pantalla}>
      <div style={{ ...columna, display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 18, paddingBottom: 8, minHeight: 56 }}>
        {puntos > 1 ? <Puntos actual={punto} total={puntos} /> : <span />}
        {onCerrar && (
          <button type="button" onClick={onCerrar} aria-label={t('app.examen.cerrar')} style={{
            width: 40, height: 40, borderRadius: '50%', border: 'none', background: 'rgba(27,42,74,0.06)', color: NAVY,
            fontSize: 22, lineHeight: 1, cursor: 'pointer', display: 'grid', placeItems: 'center',
          }}>×</button>
        )}
      </div>
      <div key={punto} className="vl-entra" style={{ ...columna, flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', overflowY: 'auto', paddingTop: 12, paddingBottom: 12 }}>
        {children}
      </div>
      {pie && <div style={{ ...columna, paddingTop: 10, paddingBottom: 22 }}>{pie}</div>}
    </div>
  );
}

function Escribir({ valor, onChange, placeholder, etiqueta }) {
  return (
    <>
      <textarea value={valor} onChange={(e) => onChange(e.target.value)} maxLength={MAX_TEXTO}
                placeholder={placeholder} aria-label={etiqueta} style={bloc} />
      {valor.length > MAX_TEXTO * 0.8 && (
        <div style={{ fontSize: 13, color: MUTED, textAlign: 'right' }}>{valor.length} / {MAX_TEXTO}</div>
      )}
    </>
  );
}

/** «Continuar» que se activa a los `segundos`: una línea fina se llena mientras tanto. */
function BotonConEspera({ segundos, onClick, disabled, children }) {
  const [queda, setQueda] = useState(segundos);
  useEffect(() => {
    if (queda <= 0) return undefined;
    const id = setTimeout(() => setQueda((q) => q - 1), 1000);
    return () => clearTimeout(id);
  }, [queda]);
  const listo = queda <= 0;
  return (
    <div>
      <div aria-hidden style={{ height: 2, background: 'rgba(27,42,74,0.08)', borderRadius: 2, marginBottom: 14, overflow: 'hidden' }}>
        <div style={{ height: '100%', background: GOLD_REF, width: `${((segundos - queda) / segundos) * 100}%`, transition: 'width 1s linear' }} />
      </div>
      <button type="button" disabled={!listo || disabled} onClick={onClick}
              style={{ ...principal, opacity: listo ? 1 : 0.45, cursor: listo ? 'pointer' : 'default' }}>
        {listo ? children : `${children} · ${queda}`}
      </button>
    </div>
  );
}

// ───────────── El examen ─────────────

export default function CierreNoche({ hoyState, directo = false, alTerminar }) {
  const { t } = useT();
  const { camino, habito } = hoyState;
  // Respuesta inmediata: lo pulsado se aplica al momento sobre la fila del día y se guarda por detrás.
  const [parche, setParche] = useState({});
  const dia = camino.diaDeHoy ? { ...camino.diaDeHoy, ...parche } : null;
  const [abierta, setAbierta] = useState(directo);
  const [estado, setEstado] = useState(null); // null · 'guardando' · 'error'
  const [repasados, setRepasados] = useState([]);
  const [contemplacion, setContemplacion] = useState(dia?.reflexion ?? '');
  const [gratitud, setGratitud] = useState(dia?.vivido ?? '');
  const [sinHabito, setSinHabito] = useState(false);
  const [recienCerrado, setRecienCerrado] = useState(false); // se cerró en esta visita: se enseña el final a pantalla completa
  const habitosAlEmpezar = useRef(null);

  const porRepasar = dia && CUMPLIDOS.includes(dia.cumplido) && !dia.examen_en
    ? habitosPorRepasar(camino.habitos, camino.marcas, camino.hoy).filter((h) => !repasados.includes(h.id))
    : [];
  if (habitosAlEmpezar.current === null && dia?.cumplido && !dia.examen_en) {
    habitosAlEmpezar.current = porRepasar.length > 0;
  }
  const paso = pasoDelExamen(dia, porRepasar);
  if (!paso) return null;

  const guardando = estado === 'guardando';
  const error = estado === 'error' && <p role="alert" style={{ ...parrafo, color: '#9b1c1c', margin: '12px 0 0' }}>{t('camino.error_guardar')}</p>;

  async function guardar(campos) {
    setEstado('guardando');
    setParche((p) => ({ ...p, ...campos }));
    try {
      await guardarDia(camino.userId, camino.hoy, campos);
    } catch {
      setParche((p) => Object.fromEntries(Object.entries(p).filter(([k]) => !(k in campos))));
      setEstado('error');
      return false;
    }
    setEstado(null);
    camino.recargar();
    return true;
  }

  async function responderHabito(hecho) {
    const { id } = porRepasar[0];
    setEstado(null);
    setRepasados((r) => [...r, id]);
    if (!hecho) return;
    try {
      await marcarHabito(camino.userId, id, camino.hoy);
    } catch {
      setRepasados((r) => r.filter((x) => x !== id));
      setEstado('error');
      return;
    }
    camino.recargar();
  }

  async function cerrarExamen() {
    if (await guardar({ vivido: gratitud.trim(), examen_en: new Date().toISOString() })) setRecienCerrado(true);
  }

  async function anadirHabito() {
    setEstado('guardando');
    try {
      await crearHabito(camino.userId, { texto: habito.texto, virtud: habito.virtud, retoId: habito.retoId, hoy: camino.hoy });
    } catch {
      setEstado('error');
      return;
    }
    setEstado(null);
    setSinHabito(true);
    camino.recargar();
  }

  function terminar() {
    setRecienCerrado(false);
    setAbierta(false);
    alTerminar?.();
  }

  // Día ya cerrado y no se acaba de cerrar aquí: tarjeta breve en la página (Hoy enseña además el día cerrado).
  if (paso === 'hecho' && !recienCerrado) {
    return (
      <section style={{ ...tarjeta, flex: 1 }} aria-label={t('app.examen.eyebrow')}>
        <div style={eyebrow}>{t('app.examen.eyebrow')}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '10px 0 8px' }}>
          <span style={{ width: 32, height: 32, borderRadius: '50%', background: NAVY, color: PAPER, display: 'grid', placeItems: 'center' }}><IconoCheck width={18} height={18} /></span>
          <h2 style={{ ...titulo(26) }}>{t('app.examen.final_titulo')}</h2>
        </div>
        <p style={parrafo}>{t(`camino.noche.hecho_mensaje.${dia.cumplido}`)}</p>
        {alTerminar && <div style={{ marginTop: 18 }}><button type="button" onClick={terminar} style={botonSobreClaro}>{t('app.examen.listo')}</button></div>}
      </section>
    );
  }

  // Aún sin abrir: una tarjeta con «Empezar» en la página; el examen en sí va a pantalla completa.
  if (!abierta && !recienCerrado) {
    return (
      <section style={{ ...tarjeta, flex: 1 }} aria-label={t('app.examen.eyebrow')}>
        <div style={eyebrow}>{t('app.examen.eyebrow')}</div>
        <h2 style={{ ...titulo(26), margin: '10px 0 16px' }}>{t(dia.cumplido ? 'app.examen.seguir_titulo' : 'app.examen.empezar_titulo')}</h2>
        <button type="button" style={botonSobreClaro} onClick={() => setAbierta(true)}>{t(dia.cumplido ? 'app.examen.seguir' : 'app.examen.empezar')}</button>
      </section>
    );
  }

  const secciones = ['logrado', ...(habitosAlEmpezar.current ? ['habitos'] : []), 'contemplacion', 'gratitud', 'hecho'];
  const punto = Math.max(0, secciones.indexOf(paso));
  const comun = { etiqueta: t('app.examen.eyebrow'), punto, puntos: secciones.length, onCerrar: paso === 'hecho' ? null : () => setAbierta(false) };

  if (paso === 'logrado') {
    return (
      <PantallaCompleta {...comun}>
        {dia.texto && <p style={{ ...ayuda, margin: '0 0 18px', color: MUTED }}><span style={{ ...eyebrow, display: 'block', marginBottom: 6 }}>{t('app.examen.tu_desafio')}</span><span style={{ color: INK }}>{dia.texto}</span></p>}
        <h1 style={pregunta}>{t('app.examen.logrado_pregunta')}</h1>
        <div style={{ display: 'grid', gap: 10, marginTop: 26 }}>
          {CUMPLIDOS.map((c) => (
            <button key={c} type="button" disabled={guardando} onClick={() => guardar({ cumplido: c })} style={opcion}>{t(`app.examen.logrado.${c}`)}</button>
          ))}
        </div>
        {error}
      </PantallaCompleta>
    );
  }

  if (paso === 'habitos') {
    const h = porRepasar[0];
    const total = repasados.length + porRepasar.length;
    return (
      <PantallaCompleta {...comun}>
        <div style={{ ...eyebrow, marginBottom: 12 }}>{t('app.examen.habito_progreso', { n: repasados.length + 1, total })}</div>
        <h1 style={pregunta}>«{h.texto}»</h1>
        <p style={ayuda}>{t('app.examen.habito_pregunta')}</p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 26 }}>
          <button type="button" disabled={guardando} onClick={() => responderHabito(true)} style={{ ...opcion, textAlign: 'center' }}>{t('app.examen.habito_si')}</button>
          <button type="button" disabled={guardando} onClick={() => responderHabito(false)} style={{ ...opcion, textAlign: 'center' }}>{t('app.examen.habito_no')}</button>
        </div>
        {error}
      </PantallaCompleta>
    );
  }

  if (paso === 'contemplacion') {
    return (
      <PantallaCompleta {...comun} pie={(
        <>
          {error}
          <button type="button" disabled={guardando} onClick={() => guardar({ reflexion: contemplacion.trim() })} style={principal}>
            {guardando ? t('app.examen.guardando') : t('app.examen.continuar')}
          </button>
        </>
      )}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', paddingTop: '4vh' }}>
          <h1 style={pregunta}>{t('app.examen.contemplacion_titulo')}</h1>
          <p style={ayuda}>{t('app.examen.contemplacion_ayuda')}</p>
          <Escribir valor={contemplacion} onChange={setContemplacion} placeholder={t('app.examen.contemplacion_placeholder')} etiqueta={t('app.examen.contemplacion_titulo')} />
        </div>
      </PantallaCompleta>
    );
  }

  if (paso === 'gratitud') {
    return (
      <PantallaCompleta {...comun} pie={(
        <>
          {error}
          <BotonConEspera segundos={ESPERA_GRATITUD} disabled={guardando} onClick={cerrarExamen}>
            {guardando ? t('app.examen.guardando') : t('app.examen.terminar')}
          </BotonConEspera>
        </>
      )}>
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', paddingTop: '4vh' }}>
          <h1 style={pregunta}>{t('app.examen.gratitud_titulo')}</h1>
          <p style={ayuda}>{t('app.examen.gratitud_ayuda')}</p>
          <Escribir valor={gratitud} onChange={setGratitud} placeholder={t('app.examen.gratitud_placeholder')} etiqueta={t('app.examen.gratitud_titulo')} />
        </div>
      </PantallaCompleta>
    );
  }

  // Día cerrado en esta visita.
  return (
    <PantallaCompleta {...comun} pie={<button type="button" onClick={terminar} style={principal}>{t('app.examen.listo')}</button>}>
      <div style={{ textAlign: 'center' }}>
        <span style={{ width: 56, height: 56, borderRadius: '50%', background: NAVY, color: PAPER, display: 'inline-grid', placeItems: 'center', marginBottom: 20 }}>
          <IconoCheck width={26} height={26} />
        </span>
        <h1 style={pregunta}>{t('app.examen.final_titulo')}</h1>
        <p style={ayuda}>{t(`camino.noche.hecho_mensaje.${dia.cumplido}`)}</p>
      </div>
      {habito && !sinHabito && (
        <div style={{ borderTop: `1px solid ${LINE}`, marginTop: 28, paddingTop: 22 }}>
          <h2 style={{ ...titulo(22), marginBottom: 8 }}>{t('camino.habitos.ofrecer.pregunta')}</h2>
          <p style={{ ...parrafo, color: INK, marginBottom: 6 }}>«{habito.texto}»</p>
          <p style={{ ...parrafo, marginBottom: 14 }}>{t('camino.habitos.ofrecer.ayuda')}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <button type="button" disabled={guardando} onClick={anadirHabito} style={botonSobreClaro}>{t('camino.habitos.ofrecer.si')}</button>
            <button type="button" onClick={() => setSinHabito(true)} style={botonContorno}>{t('camino.habitos.ofrecer.no')}</button>
          </div>
          {error}
        </div>
      )}
    </PantallaCompleta>
  );
}
