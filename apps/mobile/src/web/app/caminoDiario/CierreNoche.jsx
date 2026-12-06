// El examen de la noche (unos tres minutos), con los pasos del examen de Havard (docs/magna/
// contenidos-havard.es.md, 4.2, variante sin dimensión espiritual): 1 silencio · 2 lo vivido · 3 lo que
// faltó (y cómo fue el reto) · 4 mañana · cierre. Cada paso se guarda al pulsar «Siguiente»; por dónde va
// lo dice pasoDeNoche() (lib/diaCamino.js). Entre el paso 3 y el 4 se pregunta con quién vivió el reto y se
// repasan los hábitos de uno en uno. El reto de mañana NO se elige aquí: se ofrece por la mañana, con el
// ámbito que diga ahora en primer lugar. Un día sin examen no rompe nada. Al terminar, tras un reto hecho
// o a medias, se ofrece convertirlo en hábito.
import { useState } from 'react';
import { admiteProposito, crearHabito, guardarDia, marcarHabito } from '../../account/caminoDiario';
import { useT } from '../../i18n';
import { AMBITOS, CUMPLIDOS, PASOS_EXAMEN, camposDeCierre, camposDeFalto, camposDeVivido, pasoDeNoche } from '../../lib/diaCamino.js';
import { habitosPorRepasar } from '../../lib/habitos.js';
import { FONT_BODY, INK, LINE, MUTED, NAVY, PAPER, botonContorno, botonSobreClaro, eyebrow, parrafo, tarjeta, titulo } from '../tokens';
import { IconoCheck } from '../Iconos';
import ConQuien from './ConQuien';

const seccion = { ...tarjeta, flex: 1, display: 'flex', flexDirection: 'column' };
const toque = { fontFamily: FONT_BODY, fontSize: 18, fontWeight: 600, color: INK, background: PAPER, border: `1px solid ${LINE}`, borderRadius: 12, padding: '12px 12px', minHeight: 48, cursor: 'pointer' };
const campo = { fontFamily: FONT_BODY, fontSize: 18, color: INK, background: '#fff', border: `1px solid ${LINE}`, borderRadius: 12, padding: '12px 14px', width: '100%', boxSizing: 'border-box', resize: 'vertical' };

/**
 * `hoyState` es lo que devuelve useHoy (día, hábitos, hábito que se ofrece…). `directo` abre el
 * cierre sin la pantalla previa (flujo guiado); `alTerminar` pinta un «Listo» en la pantalla final.
 */
export default function CierreNoche({ hoyState, directo = false, alTerminar }) {
  const { t } = useT();
  const { camino, ciclo, habito, conQuien } = hoyState;
  // Respuesta inmediata: lo que se pulsa se aplica al momento sobre la fila del día (`parche`) y se guarda por
  // detrás. Si el guardado falla, se deshace y se avisa. Así los botones no esperan a la red.
  const [parche, setParche] = useState({});
  const dia = camino.diaDeHoy ? { ...camino.diaDeHoy, ...parche } : null;
  const conProposito = admiteProposito();
  const paso = pasoDeNoche(dia);
  const [abierta, setAbierta] = useState(directo);
  // Paso 1, el silencio. No guarda nada: se enseña al abrir el examen, antes de la primera pregunta; quien
  // vuelve a un examen a medias sigue donde lo dejó.
  const [enSilencio, setEnSilencio] = useState(true);
  const [proposito, setProposito] = useState('');
  const [cumplido, setCumplido] = useState(dia?.cumplido ?? null); // «¿Hiciste tu reto?» (se guarda con el paso 3)
  const [ambito, setAmbito] = useState(null); // «¿Cómo es tu día de mañana?» (se guarda con el paso 4)
  const [pista, setPista] = useState(false); // la ayuda plegable del paso 3
  const [vivido, setVivido] = useState(dia?.vivido ?? '');
  const [falto, setFalto] = useState(dia?.falto ?? '');
  const [estado, setEstado] = useState(null); // null · 'guardando' · 'error'
  const [sinHabito, setSinHabito] = useState(false); // «Ahora no» (solo mientras dura la pantalla)
  // Repaso de hábitos: los ya respondidos en esta visita (sí o no). Se pregunta por los que siguen sin marcar
  // hoy y no están aquí; si se recarga a medias, se vuelve a preguntar por los que quedaron en «no».
  const [repasados, setRepasados] = useState([]);
  const [sinPersona, setSinPersona] = useState(false); // «Con nadie en concreto» (solo en esta visita)

  if (!paso) return null;
  const guardando = estado === 'guardando';
  const error = estado === 'error' && <p role="alert" style={{ ...parrafo, color: '#9b1c1c', marginTop: 14 }}>{t('camino.error_guardar')}</p>;
  const virtud = dia.virtud ?? ciclo.virtud;
  // Tras el paso 3 y antes del 4: el siguiente hábito por el que preguntar, o null.
  const porRepasar = paso === 'manana' ? habitosPorRepasar(camino.habitos, camino.marcas, camino.hoy).filter((h) => !repasados.includes(h.id)) : [];
  // «¿Con quién lo has vivido?»: solo si lo hizo (sí o a medias), el reto era con otras personas y por la
  // mañana no eligió a nadie. Se puede saltar («Con nadie en concreto»), y entonces no se vuelve a preguntar
  // en esta visita.
  const preguntarConQuien = paso === 'manana' && Boolean(conQuien) && !dia.persona_id && !sinPersona && ['si', 'a_medias'].includes(dia.cumplido);
  const habitoEnRepaso = preguntarConQuien ? null : porRepasar[0] ?? null;

  async function guardar(campos) {
    setEstado(null);
    setParche((p) => ({ ...p, ...campos }));
    try {
      await guardarDia(camino.userId, camino.hoy, campos);
    } catch {
      setParche((p) => Object.fromEntries(Object.entries(p).filter(([k]) => !(k in campos))));
      setEstado('error');
      return false;
    }
    camino.recargar();
    return true;
  }

  // «Sí» marca el hábito de hoy; «No» no guarda nada (la casilla sigue en la pantalla de Hoy).
  async function responderHabito(hecho) {
    const { id } = habitoEnRepaso;
    setEstado(null);
    setRepasados((r) => [...r, id]); // pasa al siguiente al momento
    if (!hecho) return;
    try {
      await marcarHabito(camino.userId, id, camino.hoy);
    } catch {
      setRepasados((r) => r.filter((x) => x !== id)); // no se guardó: se vuelve a preguntar
      setEstado('error');
      return;
    }
    camino.recargar();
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
    camino.recargar();
  }

  // «Paso 2 de 4 · Lo vivido»: sitúa a la persona en el examen.
  const cabecera = (clave) => (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '4px 12px', flexWrap: 'wrap' }}>
      <div style={eyebrow}>{t('camino.noche.eyebrow')}</div>
      {clave && (
        <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED }}>
          {t('camino.noche.paso', { n: PASOS_EXAMEN.indexOf(clave) + 1, total: PASOS_EXAMEN.length, nombre: t(`camino.noche.pasos.${clave}`) })}
        </div>
      )}
    </div>
  );
  const elegible = (activo) => ({ ...toque, ...(activo && { background: NAVY, color: PAPER, borderColor: NAVY }) });

  if (paso === 'hecho') {
    return (
      <section style={seccion} aria-label={t('camino.noche.eyebrow')}>
        {cabecera(null)}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '10px 0 8px' }}>
          <span style={{ width: 32, height: 32, borderRadius: '50%', background: NAVY, color: PAPER, display: 'grid', placeItems: 'center', flex: 'none' }}><IconoCheck width={18} height={18} /></span>
          <h2 style={{ ...titulo(26) }}>{t('camino.noche.cierre_titulo')}</h2>
        </div>
        <p style={{ ...parrafo, fontSize: 18, color: INK }}>{t('camino.noche.cierre_texto')}</p>
        {habito && !sinHabito && (
          <div style={{ borderTop: `1px solid ${LINE}`, marginTop: 18, paddingTop: 16 }}>
            <h3 style={{ ...titulo(22), marginBottom: 8 }}>{t('camino.habitos.ofrecer.pregunta')}</h3>
            <p style={{ ...parrafo, color: INK, marginBottom: 6 }}>«{habito.texto}»</p>
            <p style={{ ...parrafo, marginBottom: 14 }}>{t('camino.habitos.ofrecer.ayuda')}</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              <button type="button" disabled={guardando} onClick={anadirHabito} style={botonSobreClaro}>{t('camino.habitos.ofrecer.si')}</button>
              <button type="button" onClick={() => setSinHabito(true)} style={botonContorno}>{t('camino.habitos.ofrecer.no')}</button>
            </div>
            {error}
          </div>
        )}
        {alTerminar && <div style={{ marginTop: 18 }}><button type="button" onClick={alTerminar} style={botonSobreClaro}>{t('camino.guiado.listo')}</button></div>}
      </section>
    );
  }

  const sinEmpezar = paso === 'vivido' && !dia.cumplido; // aún no ha respondido nada
  if (sinEmpezar && !abierta) {
    return (
      <section style={seccion} aria-label={t('camino.noche.eyebrow')}>
        {cabecera(null)}
        <h2 style={{ ...titulo(26), margin: '10px 0 6px' }}>{t('camino.noche.empezar_titulo')}</h2>
        <p style={{ ...parrafo, marginBottom: 16 }}>{t('camino.noche.empezar_texto')}</p>
        <div><button type="button" style={botonSobreClaro} onClick={() => setAbierta(true)}>{t('camino.noche.empezar')}</button></div>
      </section>
    );
  }

  if (sinEmpezar && enSilencio) {
    return (
      <section style={seccion} aria-label={t('camino.noche.eyebrow')}>
        {cabecera('silencio')}
        <h2 style={{ ...titulo(28), margin: '14px 0 8px' }}>{t('camino.noche.silencio_titulo')}</h2>
        <p style={{ fontFamily: FONT_BODY, fontSize: 20, lineHeight: 1.5, color: INK, margin: '0 0 20px' }}>{t('camino.noche.silencio_texto')}</p>
        <div><button type="button" style={botonSobreClaro} onClick={() => setEnSilencio(false)}>{t('camino.noche.siguiente')}</button></div>
      </section>
    );
  }

  return (
    <section style={seccion} aria-label={t('camino.noche.eyebrow')}>
      {cabecera(paso === 'manana' && (preguntarConQuien || habitoEnRepaso) ? 'falto' : paso)}

      {paso === 'vivido' && (
        <>
          <label>
            <span style={{ ...titulo(28), display: 'block', margin: '14px 0 4px' }}>{t(`camino.noche.vivido.${virtud}`)}</span>
            <span style={{ ...parrafo, display: 'block', marginBottom: 12 }}>{t('camino.noche.vivido_ayuda')}</span>
            <textarea value={vivido} onChange={(e) => setVivido(e.target.value)} maxLength={500} rows={3} style={campo} />
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 18 }}>
            <button type="button" disabled={guardando} onClick={() => guardar(camposDeVivido(vivido))} style={botonSobreClaro}>{t('camino.noche.siguiente')}</button>
            {!vivido.trim() && <button type="button" disabled={guardando} onClick={() => guardar(camposDeVivido(''))} style={botonContorno}>{t('camino.noche.saltar')}</button>}
          </div>
          {error}
        </>
      )}

      {paso === 'falto' && (
        <>
          <label>
            <span style={{ ...titulo(28), display: 'block', margin: '14px 0 4px' }}>{t('camino.noche.falto')}</span>
            <span style={{ ...parrafo, display: 'block', marginBottom: 12 }}>{t('camino.noche.falto_ayuda')}</span>
            <textarea value={falto} onChange={(e) => setFalto(e.target.value)} maxLength={500} rows={3} style={campo} />
          </label>
          <button type="button" aria-expanded={pista} onClick={() => setPista((v) => !v)} style={{ background: 'none', border: 'none', padding: '10px 0 0', cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, color: MUTED, textDecoration: 'underline', textAlign: 'left' }}>
            {t('camino.noche.falto_pista_titulo')}
          </button>
          {pista && <p style={{ ...parrafo, color: INK, background: 'rgba(27,42,74,0.05)', borderRadius: 12, padding: '10px 14px', margin: '8px 0 0' }}>{t('camino.noche.falto_pista')}</p>}

          <h3 style={{ ...titulo(22), margin: '22px 0 6px' }}>{t('camino.noche.reto_pregunta')}</h3>
          {dia.texto && <p style={{ ...parrafo, color: INK, margin: '0 0 12px' }}>«{dia.texto}»</p>}
          <div role="group" aria-label={t('camino.noche.reto_pregunta')} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
            {CUMPLIDOS.map((c) => (
              <button key={c} type="button" aria-pressed={cumplido === c} disabled={guardando} onClick={() => setCumplido(c)} style={elegible(cumplido === c)}>{t(`camino.noche.cumplidos.${c}`)}</button>
            ))}
          </div>
          <div style={{ marginTop: 18 }}>
            <button type="button" disabled={guardando || !cumplido} onClick={() => guardar(camposDeFalto(cumplido, falto))} style={{ ...botonSobreClaro, opacity: cumplido ? 1 : 0.5 }}>{t('camino.noche.siguiente')}</button>
          </div>
          {error}
        </>
      )}

      {preguntarConQuien && (
        <>
          <h2 style={{ ...titulo(28), margin: '14px 0 14px' }}>{t('camino.con_quien.pregunta_noche')}</h2>
          <ConQuien conQuien={conQuien} textoNadie={t('camino.con_quien.nadie')} onNadie={() => setSinPersona(true)} />
        </>
      )}

      {habitoEnRepaso && (
        <>
          <p style={{ ...parrafo, margin: '14px 0 0' }}>{t('camino.noche.habito_progreso', { n: repasados.length + 1, total: repasados.length + porRepasar.length })}</p>
          <h2 style={{ ...titulo(28), margin: '4px 0 8px' }}>{t('camino.noche.habito_pregunta')}</h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 20, lineHeight: 1.5, color: INK, margin: '0 0 16px' }}>«{habitoEnRepaso.texto}»</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
            <button type="button" disabled={guardando} onClick={() => responderHabito(true)} style={toque}>{t('camino.noche.habito_si')}</button>
            <button type="button" disabled={guardando} onClick={() => responderHabito(false)} style={toque}>{t('camino.noche.habito_no')}</button>
          </div>
          {error}
        </>
      )}

      {paso === 'manana' && !preguntarConQuien && !habitoEnRepaso && (
        <>
          {conProposito && (
            <label>
              <span style={{ ...titulo(28), display: 'block', margin: '14px 0 4px' }}>{t('camino.noche.proposito_pregunta')}</span>
              <span style={{ ...parrafo, display: 'block', marginBottom: 12 }}>{t('camino.noche.proposito_ayuda')}</span>
              <textarea value={proposito} onChange={(e) => setProposito(e.target.value)} maxLength={280} rows={2} style={campo} />
            </label>
          )}
          {conProposito
            ? <h3 style={{ ...titulo(22), margin: '22px 0 4px' }}>{t('camino.noche.manana_pregunta')}</h3>
            : <h2 style={{ ...titulo(28), margin: '14px 0 4px' }}>{t('camino.noche.manana_pregunta')}</h2>}
          <p style={{ ...parrafo, marginBottom: 12 }}>{t('camino.noche.manana_ayuda')}</p>
          <div role="group" aria-label={t('camino.noche.manana_pregunta')} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            {AMBITOS.map((a) => (
              <button key={a} type="button" aria-pressed={ambito === a} disabled={guardando} onClick={() => setAmbito(a)} style={elegible(ambito === a)}>{t(`camino.noche.dias_manana.${a}`)}</button>
            ))}
          </div>
          <div style={{ marginTop: 18 }}>
            <button type="button" disabled={guardando || !ambito} onClick={() => guardar(camposDeCierre(ambito, proposito, { conProposito }))} style={{ ...botonSobreClaro, opacity: ambito ? 1 : 0.5 }}>
              {guardando ? t('camino.noche.guardando') : t('camino.noche.terminar')}
            </button>
          </div>
          {error}
        </>
      )}
    </section>
  );
}
