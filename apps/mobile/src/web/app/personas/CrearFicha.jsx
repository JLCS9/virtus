// «Descubre el temperamento de X»: crear la ficha (o rehacer el test de una que ya existe), las 8
// preguntas, el desempate si hace falta y el resultado. Al guardar, la ficha aparece en Mis personas.
//
// Modo integrado (prop `integrado`): para el onboarding. Sin tarjeta, sin «Salir», solo nombre + grupo,
// sin pantalla de intro. El padre (Bienvenida) pone el eyebrow y «Saltar esta persona».
import { useEffect, useRef, useState } from 'react';
import { crearPersona, guardarEstimacion } from '../../account/personas';
import { useT } from '../../i18n';
import {
  AVATARES, DESEMPATE, GRUPOS, NO_SE, PREGUNTAS, PREGUNTAS_CORTO, PREGUNTAS_CORTO_IDX, RELACIONES, gruposPara,
  necesitaDesempate, necesitaDesempateCorto, ordenAleatorio, puntuar, puntuarCorto,
} from '../../lib/personas.js';
import { FONT_BODY, FONT_SLAB, GOLD_REF, INK, LINE, MUTED, NAVY, PAPER, TEMP_COLORS, botonPrimario, parrafo } from '../tokens';
import { Continuar, useTemperamento } from '../camino/Juegos';
import { Opcion, Opciones, Pantalla, Puntos } from '../camino/ui';
import { FichaContenido, useNombresTemp } from './comun';
import CompartirTest from './CompartirTest';

const titular = { fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: INK, margin: '16px 0 18px' };
const etiquetaCampo = { display: 'block', fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: INK, margin: '18px 0 8px' };
const ROJO = '#9C3A3A';

// ─── Integrado: variantes para encajar en el onboarding (sin tarjeta, centrado) ───

const hOnb = { fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, color: NAVY, lineHeight: 1.3, margin: '0 0 20px', textAlign: 'center', textWrap: 'balance' };
const ctaOnb = { ...botonPrimario, fontSize: 18, padding: '16px 36px' };

function BotonOnb({ disabled, onClick, children }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'center', marginTop: 32 }}>
      <button type="button" disabled={disabled} onClick={onClick}
              style={{ ...ctaOnb, opacity: disabled ? 0.45 : 1, cursor: disabled ? 'default' : 'pointer' }}>
        {children}
      </button>
    </div>
  );
}

// ─── Datos completos (portal) ───

function Datos({ estadoVida, todosLosGrupos, menor, inicial, onListo, onSalir }) {
  const { t } = useT(); const c = (k, v) => t('portal.entorno.crear.' + k, v); const e = (k) => t('portal.entorno.editar.' + k);
  const [d, setD] = useState(inicial ?? { nombre: '', grupo: null, relacion: null, avatar: null, estrella: false, me_cuesta: false });
  const valido = d.nombre.trim().length > 0 && d.grupo;
  const chipActivo = (activo) => ({
    fontFamily: FONT_BODY, fontSize: 14, borderRadius: 999, padding: '8px 13px', cursor: 'pointer',
    border: `1px solid ${activo ? '#1B2A4A' : LINE}`, background: activo ? '#1B2A4A' : '#FBF8F1', color: activo ? '#FBF8F1' : INK,
  });
  return (
    <Pantalla etiqueta={c('crear_ficha')} onVolver={onSalir} pie={<Continuar disabled={!valido} onClick={() => onListo({ ...d, nombre: d.nombre.trim() })} />}>
      <h2 style={titular}>{c('de_quien')}</h2>
      <label htmlFor="ficha-nombre" style={{ ...etiquetaCampo, marginTop: 0 }}>{e('nombre')}</label>
      <input id="ficha-nombre" value={d.nombre} maxLength={40} autoComplete="off" onChange={(e) => setD({ ...d, nombre: e.target.value })}
             style={{ width: '100%', fontFamily: FONT_BODY, fontSize: 17, padding: '12px 14px', borderRadius: 12, border: `1px solid ${LINE}`, color: INK, background: '#fff' }} />
      <p style={{ ...parrafo, fontSize: 12.5, marginTop: 6 }}>{c('sin_apellidos')}</p>

      <span style={etiquetaCampo}>{e('grupo')}</span>
      <Opciones columnas={2}>
        {(todosLosGrupos ? GRUPOS : gruposPara(estadoVida)).map(([g]) => <Opcion key={g} compacta activa={d.grupo === g} onClick={() => setD({ ...d, grupo: g })}>{t('portal.entorno.grupo.' + g)}</Opcion>)}
      </Opciones>

      <span style={etiquetaCampo}>{e('relacion')} <span style={{ fontWeight: 400, color: MUTED }}>{e('opcional')}</span></span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {RELACIONES.map((r) => <button key={r} type="button" style={chipActivo(d.relacion === r)} onClick={() => setD({ ...d, relacion: d.relacion === r ? null : r })}>{t('portal.entorno.relacion.' + r)}</button>)}
      </div>

      <span style={etiquetaCampo}>{e('avatar')} <span style={{ fontWeight: 400, color: MUTED }}>{e('avatar_nota')}</span></span>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {AVATARES.map((a) => <button key={a} type="button" aria-label={`Avatar ${a}`} style={{ ...chipActivo(d.avatar === a), fontSize: 20, padding: '6px 10px' }} onClick={() => setD({ ...d, avatar: d.avatar === a ? null : a })}>{a}</button>)}
      </div>

      <span style={etiquetaCampo}>{c('solo_para_ti')} <span style={{ fontWeight: 400, color: MUTED }}>{c('nunca')}</span></span>
      <div style={{ display: 'grid', gap: 8 }}>
        <Opcion activa={d.estrella} onClick={() => setD({ ...d, estrella: !d.estrella })}>{c('estrella')}</Opcion>
        {!menor && <Opcion activa={d.me_cuesta} onClick={() => setD({ ...d, me_cuesta: !d.me_cuesta })}>{c('me_cuesta')}</Opcion>}
      </div>
    </Pantalla>
  );
}

// ─── Datos ligeros (onboarding): solo nombre + grupo ───

function DatosLigero({ todosLosGrupos, estadoVida, grupo: grupoFijo, nombreInicial = '', onNombre, onListo }) {
  const { t } = useT(); const c = (k, v) => t('portal.entorno.crear.' + k, v); const e = (k) => t('portal.entorno.editar.' + k);
  const [d, setD] = useState({ nombre: nombreInicial, grupo: grupoFijo || null });
  const valido = d.nombre.trim().length > 0 && (grupoFijo || d.grupo);
  return (
    <div>
      {!grupoFijo && <h2 style={hOnb}>{c('de_quien')}</h2>}
      <div style={{ maxWidth: 380, margin: '0 auto', textAlign: 'left' }}>
        <label htmlFor="ficha-nombre-int" style={etiquetaCampo}>{e('nombre')}</label>
        <input id="ficha-nombre-int" value={d.nombre} maxLength={40} autoComplete="off"
               onChange={(e) => { setD({ ...d, nombre: e.target.value }); onNombre?.(e.target.value); }}
               style={{ width: '100%', fontFamily: FONT_BODY, fontSize: 18, padding: '14px 16px', borderRadius: 0, border: `1px solid ${LINE}`, color: INK, background: '#fff', boxSizing: 'border-box' }} />
        <p style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, margin: '6px 0 0' }}>{c('sin_apellidos')}</p>
        {!grupoFijo && <span style={{ ...etiquetaCampo, marginTop: 22 }}>{e('grupo')}</span>}
      </div>
      {!grupoFijo && (
        <div style={{ maxWidth: 380, margin: '0 auto' }}>
          <Opciones columnas={2}>
            {(todosLosGrupos ? GRUPOS : gruposPara(estadoVida)).map(([g]) => (
              <Opcion key={g} compacta activa={d.grupo === g} onClick={() => setD({ ...d, grupo: g })}>{t('portal.entorno.grupo.' + g)}</Opcion>
            ))}
          </Opciones>
        </div>
      )}
      <BotonOnb disabled={!valido} onClick={() => onListo({ ...d, nombre: d.nombre.trim(), grupo: grupoFijo || d.grupo, relacion: null, avatar: null, estrella: false, me_cuesta: false })}>
        {c('continuar_flecha')}
      </BotonOnb>
    </div>
  );
}

/**
 * persona: si existe, se rehace su test (sin pedir los datos). Si no, se crea la ficha al guardar.
 * corto: test de 4 preguntas en vez de 8.
 * compartir: al llegar al resultado la ficha se guarda sola y debajo se ofrece compartir el test con
 *   esa persona para que verifique su temperamento; «Continuar» llama a onHecho.
 * integrado: modo onboarding — sin tarjeta, sin «Salir», solo nombre + grupo, sin intro.
 */
export default function CrearFicha({ user, estadoVida, todosLosGrupos = false, menor, persona = null, corto = false, compartir = false, integrado = false, grupo = null, local = false, borrador = null, onBorrador, onHecho, onSalir }) {
  const preguntas = corto ? PREGUNTAS_CORTO : PREGUNTAS;
  const puntua = corto ? puntuarCorto : puntuar;
  const hayEmpate = corto ? necesitaDesempateCorto : necesitaDesempate;
  const temp = useTemperamento();
  const nombres = useNombresTemp();
  const { t } = useT(); const c = (k, v) => t('portal.entorno.crear.' + k, v);
  const textoPregunta = (i) => t('portal.entorno.preguntas')?.[corto ? PREGUNTAS_CORTO_IDX[i] : i];
  // borrador: lo que llevaba hecho (onboarding), para seguir donde lo dejó si sale o vuelve atrás.
  const [orden] = useState(() => borrador?.orden ?? ordenAleatorio());
  const [datos, setDatos] = useState(borrador?.datos ?? (persona ? { nombre: persona.nombre } : null));
  const [paso, setPaso] = useState(borrador?.paso ?? (persona ? (integrado ? 0 : 'intro') : 'datos'));
  const [respuestas, setRespuestas] = useState(borrador?.respuestas ?? []);
  const [desempate, setDesempate] = useState(borrador?.desempate ?? {});
  const [nombreEscrito, setNombreEscrito] = useState(borrador?.nombreEscrito ?? '');
  useEffect(() => {
    onBorrador?.({ orden, datos, paso, respuestas, desempate, nombreEscrito });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orden, datos, paso, respuestas, desempate, nombreEscrito]);
  const [estado, setEstado] = useState(null); // null · 'guardando' · 'error'
  const [guardada, setGuardada] = useState(null);
  const guardadoIniciado = useRef(false);

  useEffect(() => {
    if (!compartir || paso !== 'resultado' || guardadoIniciado.current) return;
    guardadoIniciado.current = true;
    guardar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [compartir, paso]);

  const nombre = datos?.nombre ?? '';
  const etiqueta = c('etiqueta', { nombre });

  // ─── Datos ───
  if (paso === 'datos') {
    if (integrado) {
      return <DatosLigero todosLosGrupos={todosLosGrupos} estadoVida={estadoVida} grupo={grupo} nombreInicial={nombreEscrito} onNombre={setNombreEscrito}
                          onListo={(d) => { setDatos(d); setPaso(0); }} />;
    }
    return <Datos estadoVida={estadoVida} todosLosGrupos={todosLosGrupos} menor={menor} onSalir={onSalir}
                  inicial={grupo ? { nombre: '', grupo, relacion: null, avatar: null, estrella: false, me_cuesta: false } : undefined} onListo={(d) => { setDatos(d); setPaso('intro'); }} />;
  }

  // ─── Intro (integrado la salta: datos va directo a pregunta 0) ───
  if (paso === 'intro') {
    if (integrado) { setPaso(0); return null; }
    return (
      <Pantalla etiqueta={etiqueta} onVolver={onSalir} pie={<Continuar onClick={() => setPaso(0)}>{c('empezar', { n: preguntas.length })}</Continuar>}>
        <p style={{ fontFamily: FONT_SLAB, fontSize: 24, lineHeight: 1.32, color: INK, margin: '14px 0 0' }}>{c('intro', { nombre })}</p>
        <p style={{ ...parrafo, fontSize: 16, margin: '12px 0 0' }}>{c('son_n', { n: preguntas.length })}</p>
      </Pantalla>
    );
  }

  // ─── Preguntas ───
  if (typeof paso === 'number') {
    const tp = textoPregunta(paso);
    const pregunta = tp?.p ?? preguntas[paso][0];
    const opciones = tp ?? preguntas[paso][1];
    const responder = (r) => {
      const nuevas = [...respuestas.slice(0, paso), r];
      setRespuestas(nuevas);
      setTimeout(() => {
        if (paso + 1 < preguntas.length) setPaso(paso + 1);
        else setPaso(hayEmpate(nuevas) ? 'rapidez' : 'resultado');
      }, 160);
    };

    if (integrado) {
      return (
        <div style={{ textAlign: 'center' }}>
          <div style={{ marginBottom: 10 }}><Puntos total={preguntas.length} actual={paso} /></div>
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, margin: '0 0 16px' }}>{c('pregunta_n', { i: paso + 1, n: preguntas.length })}</p>
          <p style={{ fontFamily: FONT_BODY, fontSize: 15, color: MUTED, margin: '0 0 4px', letterSpacing: '0.02em' }}>{nombre}…</p>
          <h2 style={{ ...hOnb, margin: '0 0 28px' }}>{pregunta}</h2>
          <div style={{ maxWidth: 480, margin: '0 auto' }}>
            <div style={{ display: 'grid', gap: 10 }}>
              {orden[paso].map((k) => {
                const activa = respuestas[paso] === k;
                return (
                  <button key={k} type="button" onClick={() => responder(k)} style={{
                    fontFamily: FONT_BODY, fontSize: 18, fontWeight: 400, lineHeight: 1.5, padding: '14px 20px', cursor: 'pointer', textAlign: 'left', border: `1px solid ${activa ? GOLD_REF : LINE}`, background: activa ? GOLD_REF : PAPER, color: activa ? '#fff' : INK, transition: 'all 160ms ease',
                  }}>{opciones[k]}</button>
                );
              })}
              <button type="button" onClick={() => responder(NO_SE)} style={{
                fontFamily: FONT_BODY, fontSize: 18, fontWeight: 400, lineHeight: 1.5, padding: '14px 20px', cursor: 'pointer', textAlign: 'left', border: `1px solid ${respuestas[paso] === NO_SE ? GOLD_REF : LINE}`, background: respuestas[paso] === NO_SE ? GOLD_REF : PAPER, color: respuestas[paso] === NO_SE ? '#fff' : MUTED, transition: 'all 160ms ease',
              }}>{c('no_se')}</button>
            </div>
          </div>
          {paso > 0 && (
            <div style={{ marginTop: 20 }}>
              <button type="button" onClick={() => setPaso(paso - 1)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 15, color: MUTED, padding: '6px 10px', opacity: 0.6, transition: 'opacity 180ms ease' }}
                      onMouseOver={(e) => { e.currentTarget.style.opacity = '1'; }}
                      onMouseOut={(e) => { e.currentTarget.style.opacity = '0.6'; }}>
                {c('atras')}
              </button>
            </div>
          )}
        </div>
      );
    }

    const atras = paso > 0 ? <button type="button" onClick={() => setPaso(paso - 1)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 14, color: INK, padding: 0 }}>{c('atras')}</button> : null;
    return (
      <Pantalla etiqueta={etiqueta} onVolver={onSalir} pie={atras}>
        <Puntos total={preguntas.length} actual={paso} />
        <p style={{ ...parrafo, fontSize: 16, margin: '6px 0 0' }}>{c('pregunta_n', { i: paso + 1, n: preguntas.length })}</p>
        <p style={{ ...parrafo, fontSize: 16, margin: '12px 0 0' }}>{nombre}…</p>
        <h2 style={{ ...titular, marginTop: 4 }}>{pregunta}</h2>
        <Opciones>
          {orden[paso].map((k) => <Opcion key={k} activa={respuestas[paso] === k} onClick={() => responder(k)}>{opciones[k]}</Opcion>)}
          <Opcion activa={respuestas[paso] === NO_SE} onClick={() => responder(NO_SE)}><span style={{ color: MUTED }}>{c('no_se')}</span></Opcion>
        </Opciones>
      </Pantalla>
    );
  }

  // ─── Desempate ───
  if (paso === 'rapidez' || paso === 'duracion') {
    const qd = t('portal.entorno.desempate.' + paso);
    const q = { pregunta: (n) => (qd?.pregunta ? t('portal.entorno.desempate.' + paso + '.pregunta', { nombre: n }) : DESEMPATE[paso].pregunta(n)), opciones: DESEMPATE[paso].opciones.map(([v, x]) => [v, qd?.[v] ?? x]) };
    // El desempate tiene su propio contador (1 de 2, 2 de 2): son preguntas aparte de las del test.
    const nDesempate = paso === 'rapidez' ? 1 : 2;
    const avisoDesempate = c('empate', { i: nDesempate });

    if (integrado) {
      return (
        <div style={{ textAlign: 'center' }}>
          <div style={{ marginBottom: 10 }}><Puntos total={2} actual={nDesempate - 1} /></div>
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED, margin: '0 0 12px' }}>{avisoDesempate}</p>
          <h2 style={{ ...hOnb, margin: '0 0 28px' }}>{q.pregunta(nombre)}</h2>
          <div style={{ maxWidth: 480, margin: '0 auto' }}>
            <div style={{ display: 'grid', gap: 10 }}>
              {q.opciones.map(([v, texto]) => (
                <button key={v} type="button" onClick={() => { setDesempate((x) => ({ ...x, [paso]: v })); setTimeout(() => setPaso(paso === 'rapidez' ? 'duracion' : 'resultado'), 160); }} style={{
                  fontFamily: FONT_BODY, fontSize: 18, fontWeight: 400, lineHeight: 1.5, padding: '14px 20px', cursor: 'pointer', textAlign: 'left', border: `1px solid ${LINE}`, background: PAPER, color: INK, transition: 'all 160ms ease',
                }}>{texto}</button>
              ))}
              <button type="button" onClick={() => setPaso(paso === 'rapidez' ? 'duracion' : 'resultado')} style={{
                fontFamily: FONT_BODY, fontSize: 18, fontWeight: 400, lineHeight: 1.5, padding: '14px 20px', cursor: 'pointer', textAlign: 'left', border: `1px solid ${LINE}`, background: PAPER, color: MUTED, transition: 'all 160ms ease',
              }}>{c('no_se')}</button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <Pantalla etiqueta={etiqueta} onVolver={onSalir}>
        <Puntos total={2} actual={nDesempate - 1} />
        <p style={{ ...parrafo, fontSize: 16, margin: '6px 0 0' }}>{avisoDesempate}</p>
        <h2 style={titular}>{q.pregunta(nombre)}</h2>
        <Opciones>
          {q.opciones.map(([v, texto]) => (
            <Opcion key={v} onClick={() => { setDesempate((x) => ({ ...x, [paso]: v })); setTimeout(() => setPaso(paso === 'rapidez' ? 'duracion' : 'resultado'), 160); }}>{texto}</Opcion>
          ))}
          <Opcion onClick={() => setPaso(paso === 'rapidez' ? 'duracion' : 'resultado')}><span style={{ color: MUTED }}>{c('no_se')}</span></Opcion>
        </Opciones>
      </Pantalla>
    );
  }

  // ─── Resultado ───
  const r = puntua(respuestas, desempate);
  async function guardar() {
    const estimacion = { respuestas, desempate: Object.keys(desempate).length ? desempate : null, ...r };
    // local (onboarding): no se sube nada aquí; el onboarding crea las fichas al terminar.
    if (local) { onHecho({ datos, estimacion }); return; }
    setEstado('guardando');
    try {
      let ficha;
      if (persona) {
        await guardarEstimacion(user.id, persona.id, estimacion);
        ficha = { ...persona, primario: r.primario, secundario: r.secundario, confianza: r.confianza, puntos: r.puntos };
      } else {
        ficha = await crearPersona(user.id, datos, estimacion);
      }
      if (compartir) { setGuardada(ficha); setEstado(null); } else onHecho(ficha);
    } catch {
      setEstado('error');
    }
  }

  const aviso = estado === 'error' && <p role="alert" style={{ ...parrafo, color: ROJO, marginBottom: 12 }}>{c('error_guardar')}</p>;

  // Resultado integrado: centrado, sin tarjeta, sin FichaContenido (se ve después en la ficha completa).
  if (integrado) {
    if (!r.primario) {
      return (
        <div style={{ textAlign: 'center' }}>
          <h2 style={{ ...hOnb, margin: '0 0 14px' }}>{c('sin_datos')}</h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: MUTED, lineHeight: 1.65, margin: '0 0 24px', maxWidth: 440, marginLeft: 'auto', marginRight: 'auto' }}>
            {c('sin_resultado', { nombre })} {c('sin_temp_guardada')}
          </p>
          {compartir && guardada && <CompartirTest user={user} persona={guardada} />}
          {aviso}
          <BotonOnb disabled={estado === 'guardando'} onClick={compartir && guardada ? () => onHecho(guardada) : guardar}>
            {estado === 'guardando' ? c('guardando') : (compartir && guardada) || local ? c('continuar_flecha') : estado === 'error' ? c('reintentar') : c('guardar_flecha')}
          </BotonOnb>
        </div>
      );
    }

    return (
      <div style={{ textAlign: 'center' }}>
        <div style={{ width: 48, height: 48, borderRadius: '50%', background: TEMP_COLORS[r.primario], margin: '0 auto 12px', display: 'grid', placeItems: 'center' }}>
          <span style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: '#fff' }}>{r.primario.charAt(0)}</span>
        </div>
        <div style={{ fontFamily: FONT_SLAB, fontSize: 30, fontWeight: 700, color: TEMP_COLORS[r.primario], lineHeight: 1.2, margin: '0 0 2px' }}>{nombres[r.primario]}</div>
        {r.secundario && <div style={{ fontFamily: FONT_BODY, fontSize: 15, color: MUTED, margin: '0 0 4px' }}>{c('secundario', { temp: nombres[r.secundario].toLowerCase() })}</div>}
        <div style={{ height: 20 }} />
        <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: INK, lineHeight: 1.65, margin: '0 auto 14px', maxWidth: 480 }}>
          {c('estimacion', { nombre, temp: t('portal.entorno.temp_persona.' + r.primario) })}
        </p>
        <p style={{ fontFamily: FONT_BODY, fontSize: 18, color: MUTED, lineHeight: 1.65, margin: '0 auto 24px', maxWidth: 480 }}>
          {c('enviar_despues', { nombre })}
        </p>
        {compartir && guardada && <CompartirTest user={user} persona={guardada} />}
        {aviso}
        <BotonOnb disabled={estado === 'guardando'} onClick={compartir && guardada ? () => onHecho(guardada) : guardar}>
          {estado === 'guardando' ? c('guardando') : (compartir && guardada) || local ? c('continuar_flecha') : estado === 'error' ? c('reintentar') : c('guardar_flecha')}
        </BotonOnb>
      </div>
    );
  }

  // Resultado normal (con tarjeta).
  const pie = compartir ? (
    <>
      {aviso}
      {guardada
        ? <Continuar onClick={() => onHecho(guardada)}>{c('continuar')}</Continuar>
        : <Continuar disabled={estado === 'guardando'} onClick={guardar}>{estado === 'error' ? c('reintentar') : c('guardando')}</Continuar>}
    </>
  ) : (
    <>
      {aviso}
      <Continuar disabled={estado === 'guardando'} onClick={guardar}>{estado === 'guardando' ? c('guardando') : c('guardar_ficha')}</Continuar>
    </>
  );

  if (!r.primario) {
    return (
      <Pantalla etiqueta={etiqueta} pie={pie}>
        <p style={{ fontFamily: FONT_SLAB, fontSize: 24, lineHeight: 1.32, color: INK, margin: '14px 0 10px' }}>{c('sin_resultado', { nombre })}</p>
        <p style={parrafo}>{c('sin_temp_largo')}</p>
        {compartir && guardada && <CompartirTest user={user} persona={guardada} />}
      </Pantalla>
    );
  }
  return (
    <Pantalla etiqueta={etiqueta} pie={pie}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '12px 0 4px' }}>
        <span style={{ width: 14, height: 14, borderRadius: '50%', background: TEMP_COLORS[r.primario] }} />
        <span style={{ fontFamily: FONT_SLAB, fontSize: 30, fontWeight: 700, color: TEMP_COLORS[r.primario] }}>{nombres[r.primario]}</span>
        {r.secundario && <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>{c('secundario_corto', { temp: nombres[r.secundario].toLowerCase() })}</span>}
      </div>
      <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: MUTED, marginBottom: 12 }}>{t('portal.entorno.confianza.' + r.confianza)}</div>
      <p style={{ ...parrafo, color: INK, fontSize: 16, marginBottom: 14 }}>{c('resultado', { nombre, temp: nombres[r.primario].toLowerCase(), lema: t('portal.entorno.ficha.' + r.primario + '.lema') })}</p>
      {compartir && guardada && <CompartirTest user={user} persona={guardada} />}
      <FichaContenido persona={{ nombre, primario: r.primario }} miPrimario={temp?.primario} />
      {!compartir && <p style={{ ...parrafo, fontSize: 13.5, marginTop: 12 }}>{c('solo_confirmar', { nombre })}</p>}
    </Pantalla>
  );
}
