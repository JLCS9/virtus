import { useEffect, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useOutletContext, useSearchParams } from 'react-router-dom';
import { LocalLink as Link } from '../i18n';
import { leerPerfil, cambiarPassword, actualizarPerfil, borrarCuenta, esCuentaDePrueba, vaciarDatosCuentaPrueba } from '../account/perfil';
import { olvidarDatos, useDatos } from '../account/useDatos';
import { leerSituacion } from '../account/caminoDiario';
import { useT, pathForLang, stripLangFromPath } from '../i18n';
import { guardarIdiomaCuenta, olvidarIdioma } from '../account/idiomaCuenta';
import PreguntasSituacion from './caminoDiario/PreguntasSituacion';
import MiPerfil from './perfil/MiPerfil';
import PagosFacturacion from './perfil/PagosFacturacion';
import { FotoPerfil, SelectorFoto, guardarFotoPerfil, useFotoPerfil } from './perfil/FotoPerfil';
import { recordFormConsents } from '../account/account';
import { claveTemperamento } from '../lib/virtudes.js';
import NotaTexto from '../formacion/NotaTexto';
import { supabase } from '../account/supabase';
import { olvidarAcceso } from '../account/useAcceso';
import { olvidarCatalogo } from '../formacion/useFormacion';
import { olvidarOnboarding } from '../account/onboarding';
import { TEMAS, useTemaReflexion } from '../account/temaReflexion';
import { CUENTAS_DEMO, demoDe, entrarComo, esEquipo, puedeCambiarDeCuenta, usePermisos, volverAMiCuenta } from '../account/cuentasDemo';
import { vaciarAlmacen } from '../lib/cacheLocal.js';
import { NAVY, MUTED, GOLD_REF, GOLD_REF_DK, FONT_SLAB, FONT_BODY, LINE, PAPER, BEIGE, ERROR_BG, ERROR, ERROR_DK, SUCCESS_DK, tarjeta, eyebrow, parrafo, RADIO_PILL, RADIO_BLOQUE, RADIO_CAMPO, LOCALES_FECHA } from './tokens';
import { usePreferencias } from './Horarios';
import { textoZona } from '../lib/preferencias.js';
import { olvidarCursos, useIndiceCursos } from '../formacion/contenidoCursos';
import { useLlaves } from '../account/useLlaves';
import { escenarioDe } from '../lib/escenarios.js';

// Textos en i18n (portal.cuenta.*): temperamentos, sexo, grupos, estados y pestañas se traducen por su clave.
const IDIOMAS = { es: 'Español', en: 'English', fr: 'Français', ru: 'Русский' }; // cada idioma en su lengua: no se traduce
// Locales de fecha por idioma del portal.
const LOCALE = LOCALES_FECHA;
const fechaLargaDe = (d, lang) => new Date(d).toLocaleDateString(LOCALE[lang] ?? 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

const TABS = ['perfil', 'config', 'datos', 'notas', 'pagos'];

/* ─── Primitivas ─── */

// Un solo estilo para los enlaces «Cambiar…» de las cajas de Mi cuenta (contraseña, horarios, tu vida ahora, boletín).
const ENLACE_CAMBIAR = { fontFamily: FONT_BODY, fontSize: 14, fontWeight: 400, color: GOLD_REF_DK, background: 'none', border: 'none', padding: 0, cursor: 'pointer', textDecoration: 'underline', textUnderlineOffset: 3 };

function Fila({ label, valor }) {
  if (valor == null || valor === '') return null;
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, padding: '9px 0', borderBottom: `1px solid ${LINE}` }}>
      <span style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED, flexShrink: 0 }}>{label}</span>
      <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: NAVY, textAlign: 'right', maxWidth: '65%', minWidth: 0, overflowWrap: 'anywhere' }}>{valor}</span>
    </div>
  );
}

function Lapiz({ onClick }) {
  const { t } = useT();
  return (
    <button type="button" onClick={onClick} aria-label={t('portal.cuenta.editar')} style={{
      position: 'absolute', top: 18, right: 18, background: 'none', border: 'none',
      cursor: 'pointer', color: LINE, padding: 2, borderRadius: 4,
      transition: 'color 150ms ease', opacity: 0.7,
    }}
      onMouseEnter={e => { e.currentTarget.style.color = GOLD_REF; e.currentTarget.style.opacity = '1'; }}
      onMouseLeave={e => { e.currentTarget.style.color = LINE; e.currentTarget.style.opacity = '0.7'; }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
        <path d="m15 5 4 4" />
      </svg>
    </button>
  );
}

function Seccion({ titulo, children, onEdit }) {
  return (
    <section style={{ ...tarjeta, position: 'relative', display: 'flex', flexDirection: 'column' }}>
      <div style={eyebrow}>{titulo}</div>
      {onEdit && <Lapiz onClick={onEdit} />}
      {/* Cuando la caja se estira para igualar a su vecina, el contenido va JUNTO y ARRIBA, bajo el título (ni repartido a
          los extremos ni pegado abajo). */}
      <div style={{ marginTop: 10, flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-start' }}>{children}</div>
    </section>
  );
}

function Campo({ label, tipo = 'text', value, onChange, opciones, placeholder }) {
  const base = { fontFamily: FONT_BODY, fontSize: 14, padding: '10px 12px', border: `1px solid ${LINE}`, borderRadius: RADIO_CAMPO, outline: 'none', width: '100%', background: '#fff' };
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED, fontWeight: 600 }}>{label}</span>
      {opciones ? (
        <select style={base} value={value ?? ''} onChange={e => onChange(e.target.value)}>
          {Object.entries(opciones).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
      ) : (
        <input type={tipo} style={base} value={value ?? ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
      )}
    </label>
  );
}

function CampoPwd({ label, value, onChange, visible, onToggle, placeholder }) {
  const { t } = useT();
  const base = { fontFamily: FONT_BODY, fontSize: 14, padding: '10px 40px 10px 12px', border: `1px solid ${LINE}`, borderRadius: RADIO_CAMPO, outline: 'none', width: '100%', background: '#fff' };
  return (
    <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <span style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED, fontWeight: 600 }}>{label}</span>
      <div style={{ position: 'relative' }}>
        <input type={visible ? 'text' : 'password'} style={base} value={value ?? ''} onChange={e => onChange(e.target.value)} placeholder={placeholder} />
        <button type="button" tabIndex={-1} onClick={onToggle} aria-label={visible ? t('portal.cuenta.ocultar') : t('portal.cuenta.mostrar')}
          style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: MUTED, padding: 4, display: 'flex' }}>
          {visible ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8S1 12 1 12z" /><circle cx="12" cy="12" r="3" />
            </svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
              <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
              <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" /><line x1="1" y1="1" x2="23" y2="23" />
            </svg>
          )}
        </button>
      </div>
    </label>
  );
}

/* ─── Modal overlay ─── */

function Modal({ titulo, children, onClose }) {
  const { t } = useT();
  return createPortal(
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100, display: 'grid', placeItems: 'center',
      background: 'rgba(15,29,56,0.22)',
    }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={{
        background: '#fff', borderRadius: 24,
        padding: '28px 24px', width: 'min(440px, 92vw)',
        maxHeight: '85vh', overflow: 'auto', boxShadow: '0 8px 32px rgba(15,29,56,0.22)',
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
          <h3 style={{ fontFamily: FONT_SLAB, fontSize: 18, fontWeight: 700, color: NAVY, margin: 0 }}>{titulo}</h3>
          <button type="button" onClick={onClose} aria-label={t('portal.cuenta.cerrar')} style={{ background: 'none', border: 'none', fontSize: 20, color: MUTED, cursor: 'pointer', padding: 4, lineHeight: 1 }}>&times;</button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

function BtnGuardar({ onClick, guardando }) {
  const { t } = useT();
  return (
    <button type="button" onClick={onClick} disabled={guardando} style={{
      fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: '#fff',
      background: GOLD_REF, border: 'none', borderRadius: RADIO_PILL, padding: '12px 24px',
      cursor: 'pointer', opacity: guardando ? 0.6 : 1, transition: 'opacity 150ms',
    }}>
      {guardando ? t('portal.cuenta.guardando') : t('portal.cuenta.guardar')}
    </button>
  );
}

/* ─── Tab 1: Configuración ─── */

// «Caché y datos locales» y «Bienvenida» (repetir el onboarding): solo el equipo (permiso «Equipo en la App», que se da
// en Admin; esEquipo de account/cuentasDemo.js). El resto de usuarios no las ve, tampoco las cuentas de demo (Álvaro, 30-nov).
const verOtrasConfiguraciones = (user) => esEquipo(user);

// Vacía la caché del navegador SIN cerrar la sesión ni perder la vuelta a la cuenta del equipo (lib/cacheLocal.js) y
// olvida lo que el portal guarda en memoria; luego recarga.
function vaciarCacheYRecargar() {
  try { vaciarAlmacen(localStorage); vaciarAlmacen(sessionStorage); } catch { /* sin almacenamiento */ }
  olvidarAcceso(); olvidarCatalogo(); olvidarOnboarding(); olvidarIdioma(); olvidarDatos(); olvidarCursos();
  window.location.reload();
}

// Las tres respuestas de situación (situacion_personal): a qué se dedica, si tiene personas a su cargo y con
// quién vive. Filtran los retos que se le ofrecen. Se cambian aquí mismo, con las preguntas de la bienvenida.
function SeccionSituacion({ userId }) {
  const { t } = useT(); const c = (k, v) => t('portal.cuenta.' + k, v);
  const { datos, listo, error, recargar } = useDatos(`situacion:${userId}`, async () => (await leerSituacion()) ?? null);
  const [editando, setEditando] = useState(false);
  if (editando) {
    return <PreguntasSituacion userId={userId} inicial={datos} onTerminado={() => { setEditando(false); recargar(); }} />;
  }
  return (
    <section style={{ ...tarjeta, position: 'relative', display: 'flex', flexDirection: 'column' }}>
      <div style={eyebrow}>{c('situacion.titulo')}</div>
      <div style={{ marginTop: 10 }}>
        {!listo && !error && <p style={{ ...parrafo, margin: 0, fontSize: 16 }}>{c('cargando')}</p>}
        {error && <p style={{ ...parrafo, margin: 0, fontSize: 16 }}>{c('situacion.error')}</p>}
        {listo && datos && (
          <>
            <Fila label={c('situacion.dedicas')} valor={t(`camino.situacion.ocupacion.opciones.${datos.ocupacion}`)} />
            <Fila label={c('situacion.a_cargo')} valor={t(`camino.situacion.dirige.${datos.dirige_personas ? 'si' : 'no'}`)} />
            <Fila label={c('situacion.vives')} valor={t(`camino.situacion.convivencia.opciones.${datos.convivencia}`)} />
          </>
        )}
        {listo && !datos && <p style={{ ...parrafo, margin: 0, fontSize: 16 }}>{c('situacion.vacio')}</p>}
        {listo && (
          <div style={{ marginTop: 12 }}>
            <button type="button" onClick={() => setEditando(true)} style={ENLACE_CAMBIAR}>
              {datos ? c('situacion.cambiar') : c('situacion.responder')}
            </button>
          </div>
        )}
      </div>
    </section>
  );
}

// Horarios del reto, la reflexión y la formación (preferencias_notificaciones). Se editan en
// /app/horarios; aquí solo el resumen.
// Aspecto de la hoja de reflexión (claro u oscuro). Se recuerda en este dispositivo: account/temaReflexion.js.
function SeccionHoja() {
  const { t } = useT(); const c = (k) => t('portal.cuenta.hoja.' + k);
  const [tema, elegir] = useTemaReflexion();
  return (
    <section style={{ ...tarjeta, position: 'relative', display: 'flex', flexDirection: 'column' }}>
      <div style={eyebrow}>{c('titulo')}</div>
      <p style={{ ...parrafo, margin: '10px 0 14px', fontSize: 16 }}>{c('texto')}</p>
      <div role="radiogroup" aria-label={c('titulo')} style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        {TEMAS.map((op) => {
          const activo = tema === op;
          return (
            <button key={op} type="button" role="radio" aria-checked={activo} onClick={() => elegir(op)}
              style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, minHeight: 44, padding: '0 22px', cursor: 'pointer', borderRadius: RADIO_PILL,
                border: `1px solid ${activo ? NAVY : LINE}`, background: activo ? NAVY : '#fff', color: activo ? '#fff' : NAVY }}>
              {c(op)}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function SeccionHorarios({ userId }) {
  const { t } = useT(); const c = (k, v) => t('portal.cuenta.' + k, v);
  const estado = usePreferencias(userId);
  const p = estado.preferencias;
  return (
    <section style={{ ...tarjeta, position: 'relative', display: 'flex', flexDirection: 'column' }}>
      <div style={eyebrow}>{c('horarios.titulo')}</div>
      <div style={{ marginTop: 10 }}>
        {estado.cargando && <p style={{ ...parrafo, margin: 0, fontSize: 16 }}>{c('cargando')}</p>}
        {estado.error && <p style={{ ...parrafo, margin: 0, fontSize: 16 }}>{c('horarios.error')}</p>}
        {p && estado.configurado && (
          <>
            <Fila label={c('horarios.reto')} valor={c('horarios.cada_dia', { hora: p.hora_reto })} />
            <Fila label={c('horarios.reflexion')} valor={c('horarios.cada_dia', { hora: p.hora_reflexion })} />
            <Fila label={c('horarios.formacion')} valor={c('horarios.semanal', { dia: c('horarios.dias.' + p.dia_formacion), hora: p.hora_formacion })} />
            <Fila label={c('horarios.zona')} valor={textoZona(p.zona_horaria)} />
          </>
        )}
        {p && !estado.configurado && (
          <p style={{ ...parrafo, margin: 0, fontSize: 16 }}>{c('horarios.vacio')}</p>
        )}
        {p && (
          <div style={{ marginTop: 12 }}>
            <Link to="/app/horarios" style={ENLACE_CAMBIAR}>
              {estado.configurado ? c('horarios.cambiar') : c('horarios.elegir')}
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}

// Solo cuentas de prueba internas: borra sus datos (tests, personas, Camino, horarios, Formación) y el
// onboarding, para repetirlo desde cero. Lo hace la función `vaciar_datos_cuenta_prueba` de la base de datos.
function VaciarDatosCuenta() {
  const { t } = useT(); const c = (k, v) => t('portal.cuenta.' + k, v);
  const [paso, setPaso] = useState('inicio'); // inicio · confirmar · borrando · error
  async function vaciar() {
    setPaso('borrando');
    try {
      await vaciarDatosCuentaPrueba();
      // Sin cerrar la sesión (antes localStorage.clear() la borraba y te echaba al login).
      try { vaciarAlmacen(localStorage); vaciarAlmacen(sessionStorage); } catch { /* sin almacenamiento */ }
      olvidarAcceso(); olvidarCatalogo(); olvidarOnboarding(); olvidarIdioma(); olvidarDatos(); olvidarCursos();
      window.__vlAbrirWeb(window.__vlRuta().replace(/\/app\/.*$/, '/app'));
    } catch {
      setPaso('error');
    }
  }
  const boton = { fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, borderRadius: 0, padding: '9px 18px', cursor: 'pointer' };
  return (
    <div style={{ marginTop: 14, borderTop: `1px solid ${LINE}`, paddingTop: 14 }}>
      <p style={{ ...parrafo, margin: '0 0 10px', fontSize: 13 }}>
        {c('vaciar.texto')}
      </p>
      {paso === 'inicio' && (
        <button type="button" onClick={() => setPaso('confirmar')} style={{ ...boton, color: ERROR, background: 'none', border: `1.5px solid ${ERROR}`, width: '100%' }}>
          {c('vaciar.boton')}
        </button>
      )}
      {(paso === 'confirmar' || paso === 'borrando' || paso === 'error') && (
        <div style={{ background: ERROR_BG, border: `1px solid ${ERROR}`, padding: 14 }}>
          <p style={{ fontFamily: FONT_BODY, fontSize: 13, color: ERROR_DK, margin: '0 0 10px', lineHeight: 1.5 }}>
            {paso === 'error'
              ? c('vaciar.error')
              : <><strong>{c('vaciar.seguro')}</strong> {c('vaciar.aviso')}</>}
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" disabled={paso === 'borrando'} onClick={vaciar} style={{ ...boton, color: '#fff', background: ERROR, border: 'none' }}>
              {paso === 'borrando' ? c('vaciar.vaciando') : c('vaciar.si')}
            </button>
            <button type="button" disabled={paso === 'borrando'} onClick={() => setPaso('inicio')} style={{ ...boton, color: ERROR_DK, background: 'none', border: `1px solid ${ERROR}` }}>{c('cancelar')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

// «Cambiar de cuenta»: solo el equipo (y quien está en una demo entrando desde el equipo). Abre una ventana con las
// cuentas de demostración de cada rol, en tarjetas por grupo, para entrar como esa persona (ver account/cuentasDemo.js).
const COLOR_GRUPO = { Colaboradores: GOLD_REF, Organizaciones: NAVY, 'Usuarios particulares': '#3F7A56' };
const inicialesDe = (c) => `${c.nombre[0]}${c.apellidos[0]}`.toUpperCase();

// «Cancelar mi cuenta» (decisión de Álvaro, 26-nov): aviso claro, «¿Por qué te vas?» (opcional) y una casilla
// obligatoria. Llama a delete_own_account con p_confirmado (Admin, 20261126_bajas_y_borrado.sql): borra todo lo de la
// persona, deja un registro ANÓNIMO de la baja (Admin › Portal › Bajas) y conserva pedidos y pagos anonimizados.
const MOTIVOS_BAJA = ['no_lo_uso', 'no_me_aporta', 'precio', 'problemas_tecnicos', 'privacidad', 'otra_cuenta', 'temporal', 'otro'];

function VentanaBorrarCuenta({ onCerrar }) {
  const { t } = useT(); const c = (k, v) => t('portal.cuenta.' + k, v);
  const [motivo, setMotivo] = useState(null);
  const [detalle, setDetalle] = useState('');
  const [leido, setLeido] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape' && !borrando) onCerrar(); };
    const desborde = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', tecla);
    return () => { window.removeEventListener('keydown', tecla); document.body.style.overflow = desborde; };
  }, [onCerrar, borrando]);

  async function borrar() {
    if (!leido || borrando) return;
    setBorrando(true);
    setError(null);
    try {
      await borrarCuenta({ motivo, detalle });
      olvidarAcceso();
      olvidarCatalogo();
    } catch (e) {
      setError(String(e?.message || '').includes('eres_admin')
        ? c('baja.error_admin')
        : c('baja.error'));
      setBorrando(false);
    }
  }

  const texto = { fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.55, color: NAVY, margin: 0 };
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="vl-baja-titulo" className="vl-cuentas-velo"
         onClick={(e) => { if (e.target === e.currentTarget && !borrando) onCerrar(); }}
         style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(15,29,56,0.45)', backdropFilter: 'blur(3px)' }}>
      <style>{`
        @keyframes vlCuentasVelo { from { opacity: 0; } to { opacity: 1; } }
        @keyframes vlCuentasEntra { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: none; } }
        .vl-cuentas-velo { animation: vlCuentasVelo 180ms ease; }
        .vl-cuentas-caja { animation: vlCuentasEntra 260ms cubic-bezier(.2,.7,.2,1); }
        .vl-baja-motivo[aria-pressed="true"] { background: ${NAVY} !important; color: #fff !important; border-color: ${NAVY} !important; }
        @media (prefers-reduced-motion: reduce) { .vl-cuentas-velo, .vl-cuentas-caja { animation: none; } }
      `}</style>
      <div className="vl-cuentas-caja" style={{ background: PAPER, borderRadius: 24, width: 'min(560px, 100%)', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 24px 60px rgba(15,29,56,0.3)' }}>
        <header style={{ padding: '24px 26px 0', position: 'relative' }}>
          <div style={{ ...eyebrow, color: ERROR_DK }}>{c('baja.titulo')}</div>
          <h2 id="vl-baja-titulo" style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 700, color: NAVY, margin: '8px 0 0', lineHeight: 1.25 }}>{c('baja.pregunta')}</h2>
          <button type="button" onClick={onCerrar} disabled={borrando} aria-label={c('cerrar')}
                  style={{ position: 'absolute', top: 16, right: 16, width: 36, height: 36, borderRadius: '50%', border: 'none', background: 'rgba(27,42,74,0.06)', color: NAVY, fontSize: 20, cursor: 'pointer', lineHeight: 1 }}>&times;</button>
        </header>
        <div style={{ padding: '18px 26px 26px', display: 'grid', gap: 20 }}>
          {/* 1. Aviso claro */}
          <div style={{ background: ERROR_BG, border: `1px solid ${ERROR}`, borderRadius: RADIO_BLOQUE, padding: '14px 16px' }}>
            <p style={{ ...texto, color: ERROR_DK }}>
              <strong>{c('baja.se_borra')}</strong> {c('baja.se_borra_texto')} <strong>{c('baja.no_deshacer')}</strong>
            </p>
          </div>

          {/* 2. ¿Por qué te vas? (opcional) */}
          <div>
            <p style={{ ...texto, fontWeight: 600, marginBottom: 10 }}>{c('baja.por_que')} <span style={{ fontWeight: 400, color: MUTED }}>{c('baja.opcional')}</span></p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {MOTIVOS_BAJA.map((clave) => (
                <button key={clave} type="button" className="vl-baja-motivo" aria-pressed={motivo === clave}
                        onClick={() => setMotivo(motivo === clave ? null : clave)}
                        style={{ fontFamily: FONT_BODY, fontSize: 16, padding: '8px 14px', borderRadius: RADIO_PILL, border: `1px solid ${LINE}`, background: '#fff', color: NAVY, cursor: 'pointer' }}>
                  {c('baja.motivos.' + clave)}
                </button>
              ))}
            </div>
            <textarea value={detalle} onChange={(e) => setDetalle(e.target.value.slice(0, 1000))} rows={3} maxLength={1000}
                      aria-label={c('baja.algo_mas_aria')} placeholder={c('baja.algo_mas')}
                      style={{ marginTop: 12, width: '100%', boxSizing: 'border-box', fontFamily: FONT_BODY, fontSize: 18, padding: '12px 14px', borderRadius: RADIO_CAMPO, border: `1px solid ${LINE}`, resize: 'vertical', color: NAVY, background: '#fff' }} />
          </div>

          {/* 3. Casilla obligatoria */}
          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 12, cursor: 'pointer', ...texto }}>
            <input type="checkbox" checked={leido} onChange={(e) => setLeido(e.target.checked)}
                   style={{ width: 22, height: 22, marginTop: 1, accentColor: ERROR, flexShrink: 0 }} />
            {c('baja.leido')}
          </label>

          {error && <p role="alert" style={{ ...texto, color: ERROR_DK, fontWeight: 600 }}>{error}</p>}

          {/* 4. Confirmar */}
          <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button type="button" onClick={onCerrar} disabled={borrando}
                    style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, background: 'none', border: `1.5px solid ${LINE}`, borderRadius: RADIO_PILL, padding: '11px 20px', cursor: 'pointer' }}>
              {c('baja.me_quedo')}
            </button>
            <button type="button" onClick={borrar} disabled={!leido || borrando}
                    style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: '#fff', background: ERROR, border: 'none', borderRadius: RADIO_PILL, padding: '11px 20px',
                             cursor: !leido ? 'not-allowed' : borrando ? 'wait' : 'pointer', opacity: leido ? 1 : 0.45 }}>
              {borrando ? c('baja.borrando') : c('baja.borrar')}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function VentanaCuentas({ actual, entrando, error, onEntrar, onVolver, onCerrar }) {
  const { t } = useT(); const c = (k, v) => t('portal.cuenta.' + k, v); const cc = c;
  useEffect(() => {
    const tecla = (e) => { if (e.key === 'Escape') onCerrar(); };
    const desborde = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', tecla);
    return () => { window.removeEventListener('keydown', tecla); document.body.style.overflow = desborde; };
  }, [onCerrar]);
  const grupos = [...new Set(CUENTAS_DEMO.map((c) => c.grupo))];
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="vl-cuentas-titulo" className="vl-cuentas-velo"
         onClick={(e) => { if (e.target === e.currentTarget) onCerrar(); }}
         style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'grid', placeItems: 'center', padding: 16, background: 'rgba(15,29,56,0.45)', backdropFilter: 'blur(3px)' }}>
      <style>{`
        @keyframes vlCuentasVelo { from { opacity: 0; } to { opacity: 1; } }
        @keyframes vlCuentasEntra { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: none; } }
        .vl-cuentas-velo { animation: vlCuentasVelo 180ms ease; }
        .vl-cuentas-caja { animation: vlCuentasEntra 260ms cubic-bezier(.2,.7,.2,1); }
        .vl-cuenta { transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease; }
        .vl-cuenta:not(:disabled):hover { transform: translateY(-2px); box-shadow: 0 10px 26px rgba(20,32,60,0.12); border-color: rgba(165,139,38,0.55) !important; }
        .vl-cuenta:focus-visible { outline: 3px solid rgba(165,139,38,0.55); outline-offset: 2px; }
        @media (prefers-reduced-motion: reduce) { .vl-cuentas-velo, .vl-cuentas-caja { animation: none; } .vl-cuenta:hover { transform: none; } }
      `}</style>
      <div className="vl-cuentas-caja" style={{ background: PAPER, borderRadius: 24, width: 'min(760px, 100%)', maxHeight: '88vh', overflow: 'auto', boxShadow: '0 24px 60px rgba(15,29,56,0.3)' }}>
        <header style={{ background: NAVY, color: '#fff', padding: '26px 28px 24px', position: 'relative', borderRadius: '24px 24px 0 0' }}>
          <div style={{ ...eyebrow, color: GOLD_REF }}>{c('demo.eyebrow')}</div>
          <h2 id="vl-cuentas-titulo" style={{ fontFamily: FONT_SLAB, fontSize: 26, fontWeight: 700, margin: '8px 0 6px', lineHeight: 1.2 }}>{c('demo.titulo')}</h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.5, color: 'rgba(255,255,255,0.75)', margin: 0, maxWidth: 520 }}>
            {c('demo.texto')}
          </p>
          <button type="button" onClick={onCerrar} aria-label={c('cerrar')}
                  style={{ position: 'absolute', top: 16, right: 16, width: 36, height: 36, borderRadius: '50%', border: 'none', background: 'rgba(255,255,255,0.12)', color: '#fff', fontSize: 20, cursor: 'pointer', lineHeight: 1 }}>&times;</button>
        </header>
        <div style={{ padding: '22px 28px 28px', display: 'grid', gap: 22 }}>
          {error && <p role="alert" style={{ fontFamily: FONT_BODY, fontSize: 16, color: ERROR_DK, background: ERROR_BG, borderRadius: 12, padding: '10px 14px', margin: 0 }}>{error}</p>}
          {grupos.map((g) => (
            <section key={g}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <span aria-hidden style={{ width: 8, height: 8, borderRadius: '50%', background: COLOR_GRUPO[g] ?? NAVY }} />
                <span style={eyebrow}>{g}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 10 }}>
                {CUENTAS_DEMO.filter((c) => c.grupo === g).map((c) => {
                  const aqui = actual?.clave === c.clave;
                  return (
                    <button key={c.clave} type="button" className="vl-cuenta" disabled={Boolean(entrando) || aqui} onClick={() => onEntrar(c.clave)}
                            style={{ textAlign: 'left', background: aqui ? 'rgba(165,139,38,0.12)' : '#fff', border: `1px solid ${aqui ? 'rgba(165,139,38,0.55)' : LINE}`, borderRadius: 18, padding: 16, cursor: aqui ? 'default' : 'pointer', display: 'grid', gap: 12, opacity: entrando && entrando !== c.clave ? 0.55 : 1 }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                        <span aria-hidden style={{ width: 44, height: 44, borderRadius: '50%', background: COLOR_GRUPO[g] ?? NAVY, color: '#fff', display: 'grid', placeItems: 'center', fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 16, flexShrink: 0 }}>{inicialesDe(c)}</span>
                        <span style={{ minWidth: 0 }}>
                          <span style={{ display: 'block', fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 17, color: NAVY, lineHeight: 1.2 }}>{c.nombre} {c.apellidos}</span>
                          <span style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 16, color: MUTED, marginTop: 2 }}>{c.etiqueta}</span>
                        </span>
                      </span>
                      <span style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: aqui ? GOLD_REF_DK : NAVY }}>
                        {entrando === c.clave ? cc('demo.entrando') : aqui ? cc('demo.estas_aqui') : cc('demo.entrar')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}
          {actual && (
            <button type="button" onClick={onVolver} disabled={Boolean(entrando)}
                    style={{ justifySelf: 'start', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: '#fff', background: NAVY, border: 'none', borderRadius: RADIO_PILL, padding: '12px 22px', cursor: 'pointer' }}>
              {entrando === 'volver' ? c('demo.volviendo') : c('demo.volver')}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function BotonVolverACuenta() {
  const { t } = useT(); const c = (k) => t('portal.cuenta.' + k);
  const [volviendo, setVolviendo] = useState(false);
  async function volver() {
    setVolviendo(true);
    olvidarAcceso(); olvidarCatalogo(); olvidarOnboarding(); olvidarIdioma(); olvidarDatos();
    const base = window.__vlRuta().replace(/\/app\/.*$/, '/app');
    const ok = await volverAMiCuenta();
    window.__vlAbrirWeb(ok ? `${base}/perfil` : base.replace(/\/app$/, '/login'));
  }
  return (
    <button type="button" onClick={volver} disabled={volviendo} style={{
      fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY, background: 'rgba(165,139,38,0.12)',
      border: '1.5px solid rgba(165,139,38,0.35)', borderRadius: RADIO_PILL, padding: '10px 20px', cursor: 'pointer', width: '100%', marginBottom: 10,
    }}>{volviendo ? c('demo.volviendo') : c('demo.volver')}</button>
  );
}

function CambiarCuenta({ user }) {
  const { t } = useT(); const c = (k, v) => t('portal.cuenta.' + k, v);
  const [abierto, setAbierto] = useState(false);
  const [entrando, setEntrando] = useState(null);
  const [error, setError] = useState(null);
  const actual = demoDe(user);
  const base = window.__vlRuta().replace(/\/app\/.*$/, '/app');
  const limpiar = () => { olvidarAcceso(); olvidarCatalogo(); olvidarOnboarding(); olvidarIdioma(); olvidarDatos(); };
  async function entrar(clave) {
    setEntrando(clave); setError(null);
    try {
      await entrarComo(clave);
      limpiar();
      window.__vlAbrirWeb(base);
    } catch (e) {
      setEntrando(null);
      setError(e?.message === 'cuenta_no_creada' ? c('demo.no_creada') : c('demo.error'));
    }
  }
  async function volver() {
    setEntrando('volver');
    limpiar();
    const ok = await volverAMiCuenta();
    window.__vlAbrirWeb(ok ? `${base}/perfil` : base.replace(/\/app$/, '/login'));
  }
  const cerrar = useCallback(() => { if (!entrando) setAbierto(false); }, [entrando]);
  return (
    <>
      <button type="button" onClick={() => { setError(null); setAbierto(true); }} style={{
        fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY, background: 'rgba(165,139,38,0.12)',
        border: '1.5px solid rgba(165,139,38,0.35)', borderRadius: RADIO_PILL, padding: '10px 20px', cursor: 'pointer', width: '100%', marginBottom: 12,
      }}>{actual ? c('demo.cambiar_ahora', { nombre: actual.nombre }) : c('demo.cambiar')}</button>
      {abierto && <VentanaCuentas actual={actual} entrando={entrando} error={error} onEntrar={entrar} onVolver={volver} onCerrar={cerrar} />}
    </>
  );
}

function TabConfig({ user, profile, consents, onRefresh, sinApp = false }) {
  const { t } = useT(); const c = (k, v) => t('portal.cuenta.' + k, v); const cc = c;
  const [editando, setEditando] = useState(null);
  const [guardando, setGuardando] = useState(false);
  const [draft, setDraft] = useState({});
  const [pwdState, setPwdState] = useState({ old: '', pwd: '', estado: 'idle', showOld: false, showNew: false });
  const [confirmBorrar, setConfirmBorrar] = useState(false);
  const foto = useFotoPerfil(user.id);
  const [boletin, setBoletin] = useState(null); // null | 'guardando' | 'error'

  async function guardarFoto(eleccion) {
    setGuardando(true);
    try {
      await guardarFotoPerfil(user.id, eleccion);
      await foto.recargar();
      setEditando(null);
    } catch { /* sigue abierta para reintentar */ }
    setGuardando(false);
  }

  // El boletín se puede dar de alta o de baja aquí: queda una fila nueva en `consents` (historial), vía el servidor.
  const boletinActual = consents.find((c) => c.purpose === 'newsletter')?.granted ?? false;
  async function cambiarBoletin() {
    setBoletin('guardando');
    const ok = await recordFormConsents({ newsletter: !boletinActual, language: profile.locale || 'es', origen: 'portal' });
    setBoletin(ok ? null : 'error');
    if (ok) onRefresh();
  }


  function abrir(seccion, datos) {
    setDraft(datos);
    setEditando(seccion);
    setGuardando(false);
  }

  async function guardar(campos) {
    setGuardando(true);
    try {
      await actualizarPerfil(user.id, campos);
      setEditando(null);
      onRefresh();
    } catch { setGuardando(false); }
  }

  // Cambiar el idioma de la cuenta (solo el equipo): se guarda y se recarga la misma pantalla en el idioma nuevo.
  async function cambiarIdioma(idioma) {
    if (!idioma || idioma === profile.locale) { setEditando(null); return; }
    setGuardando(true);
    try {
      await guardarIdiomaCuenta(user.id, idioma);
      olvidarDatos(); olvidarCursos(); olvidarCatalogo();
      window.__vlAbrirWeb(pathForLang(stripLangFromPath(window.__vlRuta()), idioma) + window.location.search);
    } catch { setGuardando(false); }
  }

  async function guardarPwd() {
    if (!pwdState.old || pwdState.pwd.length < 6) return;
    setPwdState(s => ({ ...s, estado: 'guardando' }));
    try {
      await cambiarPassword(pwdState.old, pwdState.pwd);
      setPwdState({ old: '', pwd: '', estado: 'ok', showOld: false, showNew: false });
      setTimeout(() => { setPwdState({ old: '', pwd: '', estado: 'idle', showOld: false, showNew: false }); setEditando(null); }, 1800);
    } catch (err) {
      setPwdState(s => ({ ...s, estado: err.message === 'wrong_password' ? 'wrong' : 'error' }));
    }
  }

  async function salir() {
    olvidarAcceso();
    olvidarCatalogo();
    olvidarOnboarding(); olvidarIdioma();
    await supabase.auth.signOut({ scope: 'local' });
  }

  const grupoTitulo = { fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: MUTED, textTransform: 'uppercase', letterSpacing: '0.05em', margin: '0 0 10px' };

  return (
    <>
      {/* ── Grupo: Datos personales ── */}
      <div style={{ marginBottom: 24 }}>
        <h3 style={grupoTitulo}>{c('config.datos_personales')}</h3>
        <div className="vl-cols">
          <Seccion titulo={c('config.datos_personales')} onEdit={() => abrir('personal', {
            first_name: profile.first_name ?? '', last_name: profile.last_name ?? '',
            sex: profile.sex ?? '', birth_year: profile.birth_year ?? '', country: profile.country ?? '',
            spiritual: profile.spiritual ?? false,
          })}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0 9px', borderBottom: `1px solid ${LINE}` }}>
              <span style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED }}>{c('config.foto')}</span>
              <button type="button" onClick={() => setEditando('foto')} aria-label={c('config.cambiar_foto')} style={{
                display: 'inline-flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: GOLD_REF_DK,
              }}>
                {c('config.cambiar')} <FotoPerfil perfil={foto.datos} nombre={profile.first_name} tam={40} />
              </button>
            </div>
            <Fila label={c('config.nombre')} valor={[profile.first_name, profile.last_name].filter(Boolean).join(' ')} />
            <Fila label={c('config.sexo')} valor={profile.sex ? c('sexo.' + profile.sex) : null} />
            <Fila label={c('config.nacimiento')} valor={profile.birth_year} />
            <Fila label={c('config.pais')} valor={profile.country} />
            <Fila label={c('config.espiritual')} valor={profile.spiritual ? c('si') : c('no')} />
          </Seccion>

          <Seccion titulo={c('config.consentimientos')}>
            {consents.length > 0 ? consents.map((c, i) => (
              <Fila key={i}
                label={['cuenta', 'newsletter', 'tutor'].includes(c.purpose) ? cc('config.finalidad.' + c.purpose) : c.purpose}
                valor={c.granted ? cc('config.aceptado') : cc('config.denegado')}
              />
            )) : <p style={{ ...parrafo, margin: 0, fontSize: 13 }}>{c('config.sin_consentimientos')}</p>}
            {/* El boletín es opcional y se puede cambiar cuando quiera; el de la cuenta no (sin él no hay cuenta). */}
            <div style={{ marginTop: 12 }}>
              <button type="button" disabled={boletin === 'guardando'} onClick={cambiarBoletin} style={{ ...ENLACE_CAMBIAR, opacity: boletin === 'guardando' ? 0.6 : 1 }}>{boletinActual ? c('config.boletin_baja') : c('config.boletin_alta')}</button>
              {boletin === 'error' && <p style={{ fontFamily: FONT_BODY, fontSize: 13, color: ERROR_DK, margin: '6px 0 0' }}>{c('config.error_guardar')}</p>}
            </div>
          </Seccion>
        </div>
      </div>

      {/* ── Grupo: Configuración general ── */}
      <div style={{ marginBottom: 24 }}>
        <h3 style={grupoTitulo}>{c('config.config_general')}</h3>
        <div className="vl-cols">
          {/* El idioma es el de la cuenta (una cuenta, un idioma: account/idiomaCuenta.js). Solo lo cambian el equipo y sus
              cuentas de demo (para enseñar o revisar el portal en otro idioma). */}
          <Seccion titulo={c('config.config_general')} onEdit={esEquipo(user) || demoDe(user) ? () => abrir('general', { locale: profile.locale }) : undefined}>
            <Fila label={c('config.email')} valor={user.email} />
            <Fila label={c('config.idioma')} valor={IDIOMAS[profile.locale]} />
            <Fila label={c('config.contrasena')} valor="••••••••" />
            <div style={{ marginTop: 12 }}>
              <button type="button" onClick={() => { setPwdState({ old: '', pwd: '', estado: 'idle', showOld: false, showNew: false }); setEditando('password'); }} style={ENLACE_CAMBIAR}>{c('config.cambiar_contrasena')}</button>
            </div>
          </Seccion>

          {/* Horarios del reto y del examen de noche, y «tu vida ahora» (elige retos): solo con la app. */}
          {!sinApp && <SeccionHorarios userId={user.id} />}
          {!sinApp && <SeccionHoja />}
          {!sinApp && <SeccionSituacion userId={user.id} />}

          {/* «Sesión y cuenta» va en el mismo grupo, en filas de dos cajas (Álvaro, 2-dic). */}
          <Seccion titulo={c('config.sesion')}>
            {/* Solo el equipo (Álvaro, Luis, José). Desde una demo se vuelve con BotonDemo, abajo a la izquierda. */}
            {esEquipo(user) && <CambiarCuenta user={user} />}
            {/* Dentro de una demo, volver a la cuenta del equipo también desde aquí (además de la «D»). */}
            {demoDe(user) && puedeCambiarDeCuenta(user) && <BotonVolverACuenta />}
            <button type="button" onClick={salir} style={{
              fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY,
              background: 'none', border: `1.5px solid ${LINE}`, borderRadius: RADIO_PILL,
              padding: '10px 20px', cursor: 'pointer', width: '100%',
            }}>{c('config.cerrar_sesion')}</button>
            {/* Mismo botón que «Cerrar sesión», pero en gris claro para que se vea poco (Álvaro, 30-nov). */}
            <button type="button" onClick={() => setConfirmBorrar(true)} style={{
              marginTop: 10, fontFamily: FONT_BODY, fontSize: 14, fontWeight: 500, color: '#9AA0A8',
              background: 'none', border: '1.5px solid rgba(27,42,74,0.08)', borderRadius: RADIO_PILL,
              padding: '10px 20px', cursor: 'pointer', width: '100%',
            }}>{c('baja.titulo')}</button>
            {confirmBorrar && <VentanaBorrarCuenta onCerrar={() => setConfirmBorrar(false)} />}
          </Seccion>
        </div>
      </div>

      {/* ── «Otras configuraciones» (caché y bienvenida): solo el equipo (verOtrasConfiguraciones). Después, «Sesión y
          cuenta»: cerrar sesión y cancelar la cuenta (el mismo botón, en gris claro). ── */}
      {verOtrasConfiguraciones(user) && (
        <div style={{ marginBottom: 24 }}>
          <h3 style={grupoTitulo}>{c('config.otras')}</h3>
          <div className="vl-cols">
          <Seccion titulo={c('config.cache')}>
            <p style={{ ...parrafo, margin: '0 0 12px', fontSize: 13 }}>
              {c('config.cache_texto')}
            </p>
            <button type="button" onClick={vaciarCacheYRecargar} style={{
              fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY,
              background: 'none', border: `1.5px solid ${LINE}`, borderRadius: RADIO_PILL,
              padding: '10px 20px', cursor: 'pointer', width: '100%',
            }}>{c('config.cache_boton')}</button>
            {esCuentaDePrueba(user.email) && <VaciarDatosCuenta />}
          </Seccion>

          <Seccion titulo={c('config.bienvenida')}>
            <p style={{ ...parrafo, margin: '0 0 12px', fontSize: 13 }}>
              {c('config.bienvenida_texto')}
            </p>
            <Link to="/app/bienvenida" style={{
              fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY, textAlign: 'center', textDecoration: 'none',
              background: 'none', border: `1.5px solid ${LINE}`, borderRadius: RADIO_PILL,
              padding: '10px 20px', cursor: 'pointer', display: 'block',
            }}>{c('config.bienvenida_boton')}</Link>
          </Seccion>

          </div>
        </div>
      )}
      {/* ── Modales de edición ── */}
      {editando === 'general' && (
        <Modal titulo={c('config.config_general')} onClose={() => setEditando(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Campo label={c('config.idioma')} value={draft.locale} opciones={IDIOMAS} onChange={v => setDraft(d => ({ ...d, locale: v }))} />
            <BtnGuardar onClick={() => cambiarIdioma(draft.locale)} guardando={guardando} />
          </div>
        </Modal>
      )}

      {editando === 'personal' && (
        <Modal titulo={c('config.datos_personales')} onClose={() => setEditando(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Campo label={c('config.nombre')} value={draft.first_name} onChange={v => setDraft(d => ({ ...d, first_name: v }))} />
            <Campo label={c('config.apellidos')} value={draft.last_name} onChange={v => setDraft(d => ({ ...d, last_name: v }))} />
            <Campo label={c('config.sexo')} value={draft.sex} opciones={{ '': c('sexo.sin_indicar'), hombre: c('sexo.hombre'), mujer: c('sexo.mujer') }} onChange={v => setDraft(d => ({ ...d, sex: v }))} />
            <Campo label={c('config.nacimiento')} tipo="number" value={draft.birth_year} onChange={v => setDraft(d => ({ ...d, birth_year: v ? Number(v) : null }))} />
            <Campo label={c('config.pais')} value={draft.country} onChange={v => setDraft(d => ({ ...d, country: v }))} placeholder="ES, MX, AR…" />
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontFamily: FONT_BODY, fontSize: 13, color: NAVY, cursor: 'pointer' }}>
              <input type="checkbox" checked={draft.spiritual ?? false} onChange={e => setDraft(d => ({ ...d, spiritual: e.target.checked }))} />
              {c('config.espiritual')}
            </label>
            <BtnGuardar onClick={() => guardar({ ...draft, sex: draft.sex || null, birth_year: draft.birth_year || null, country: draft.country?.trim() || null })} guardando={guardando} />
          </div>
        </Modal>
      )}

      {editando === 'foto' && (
        <Modal titulo={c('config.foto')} onClose={() => setEditando(null)}>
          <SelectorFoto perfil={foto.datos} nombre={profile.first_name} onGuardar={guardarFoto} guardando={guardando} />
        </Modal>
      )}

      {editando === 'password' && (
        <Modal titulo={c('config.cambiar_contrasena')} onClose={() => setEditando(null)}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <CampoPwd label={c('config.pwd_actual')} value={pwdState.old} onChange={v => setPwdState(s => ({ ...s, old: v }))}
              visible={pwdState.showOld} onToggle={() => setPwdState(s => ({ ...s, showOld: !s.showOld }))} />
            <CampoPwd label={c('config.pwd_nueva')} value={pwdState.pwd} onChange={v => setPwdState(s => ({ ...s, pwd: v }))}
              visible={pwdState.showNew} onToggle={() => setPwdState(s => ({ ...s, showNew: !s.showNew }))} placeholder={c('config.pwd_minimo')} />
            <BtnGuardar onClick={guardarPwd} guardando={pwdState.estado === 'guardando'} />
            {pwdState.estado === 'ok' && <p style={{ fontFamily: FONT_BODY, fontSize: 13, color: SUCCESS_DK, margin: 0 }}>{c('config.pwd_ok')}</p>}
            {pwdState.estado === 'wrong' && <p style={{ fontFamily: FONT_BODY, fontSize: 13, color: ERROR_DK, margin: 0 }}>{c('config.pwd_mal')}</p>}
            {pwdState.estado === 'error' && <p style={{ fontFamily: FONT_BODY, fontSize: 13, color: ERROR_DK, margin: 0 }}>{c('config.pwd_error')}</p>}
          </div>
        </Modal>
      )}
    </>
  );
}

/* ─── Tab 2: Mis resultados ─── */

function BarraVirtud({ nombre, pct }) {
  return (
    <div style={{ padding: '7px 0', borderBottom: `1px solid ${LINE}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 3 }}>
        <span style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, color: NAVY }}>{nombre}</span>
        <span style={{ fontFamily: FONT_BODY, fontSize: 13, color: MUTED }}>{pct}%</span>
      </div>
      <div style={{ height: 6, borderRadius: 3, background: LINE, overflow: 'hidden' }}>
        <div style={{ height: '100%', width: `${pct}%`, background: GOLD_REF, borderRadius: 3, transition: 'width 600ms ease' }} />
      </div>
    </div>
  );
}

function SelectorHistorico({ items, idx, setIdx }) {
  const { t, lang } = useT();
  if (items.length <= 1) return null;
  const fmt = d => new Date(d).toLocaleDateString(LOCALE[lang] ?? 'es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
      <select value={idx} onChange={e => setIdx(Number(e.target.value))} style={{
        fontFamily: FONT_BODY, fontSize: 12, color: NAVY, background: BEIGE,
        border: `1px solid ${LINE}`, borderRadius: RADIO_CAMPO, padding: '4px 8px', cursor: 'pointer',
      }}>
        {items.map((it, i) => (
          <option key={i} value={i}>{fmt(it.taken_at)}{i === 0 ? ` ${t('portal.cuenta.resultados.ultimo')}` : ''}</option>
        ))}
      </select>
      <span style={{ fontFamily: FONT_BODY, fontSize: 11, color: MUTED }}>
        {items.length === 1 ? t('portal.cuenta.resultados.vez') : t('portal.cuenta.resultados.veces', { n: items.length })}
      </span>
    </div>
  );
}

function RetomarLink({ to, children }) {
  return (
    <Link to={to} style={{
      display: 'block', textAlign: 'center', marginTop: 14, fontFamily: FONT_BODY,
      fontSize: 13, fontWeight: 600, color: GOLD_REF_DK, textDecoration: 'none',
      padding: '8px 0', border: `1.5px solid ${LINE}`, borderRadius: RADIO_PILL,
      transition: 'background 150ms ease',
    }}
      onMouseEnter={e => { e.currentTarget.style.background = 'rgba(165,139,38,0.06)'; }}
      onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; }}
    >{children}</Link>
  );
}

const RENAME_PROGRESO = { curso1: 'modulo1', curso2: 'modulo2', curso3: 'modulo3', curso4: 'modulo4', curso5: 'modulo5', curso7: 'modulo7' };
const RENAME_NOTAS = { ...RENAME_PROGRESO };

function migrarClave(prefix, userId, cursoId, map) {
  const viejo = map[cursoId];
  if (!viejo) return;
  try {
    const claveVieja = `${prefix}:${userId}:${viejo}`;
    const claveNueva = `${prefix}:${userId}:${cursoId}`;
    const datos = localStorage.getItem(claveVieja);
    if (datos && !localStorage.getItem(claveNueva)) {
      localStorage.setItem(claveNueva, datos);
      localStorage.removeItem(claveVieja);
    }
  } catch {}
}

function leerSintesis(userId, cursoId) {
  migrarClave('vl-modulo', userId, cursoId, RENAME_PROGRESO);
  try {
    const bruto = JSON.parse(localStorage.getItem(`vl-modulo:${userId}:${cursoId}`));
    const cierre = bruto?.completados?.['m1-27'];
    if (!cierre || !cierre.lo_que_facilita) return null;
    return cierre;
  } catch { return null; }
}

function SeccionFormacion({ userId }) {
  const { t, lang } = useT(); const c = (k, v) => t('portal.cuenta.' + k, v);
  const temp = (k) => (['COL', 'MEL', 'SAN', 'FLE'].includes(k) ? c('temp.' + k) : k);
  const sint = leerSintesis(userId, 'curso1');
  if (!sint) return null;
  return (
    <Seccion titulo={c('resultados.formacion_c1')}>
      <Fila label={c('resultados.temp_primario')} valor={temp(sint.temperamento_primario)} />
      {sint.temperamento_secundario && <Fila label={c('resultados.temp_secundario')} valor={temp(sint.temperamento_secundario)} />}
      {sint.virtud_desafio && <Fila label={c('resultados.virtud_desafio')} valor={sint.virtud_desafio} />}
      <Fila label={c('resultados.facilita')} valor={sint.lo_que_facilita} />
      <Fila label={c('resultados.cuesta')} valor={sint.lo_que_cuesta} />
      <Fila label={c('resultados.proposito')} valor={sint.proposito} />
      {sint.fecha && <Fila label={c('resultados.fecha')} valor={fechaLargaDe(sint.fecha, lang)} />}
    </Seccion>
  );
}

function TabDatos({ tests, personas, camino, user, sinApp = false }) {
  const { t, lang } = useT(); const c = (k, v) => t('portal.cuenta.' + k, v);
  const TEMP_NOMBRE = { COL: c('temp.COL'), MEL: c('temp.MEL'), SAN: c('temp.SAN'), FLE: c('temp.FLE') };
  const tempTests = tests.filter(x => x.kind === 'temperament');
  const charTests = tests.filter(x => x.kind === 'character');
  const [tempIdx, setTempIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const tempTest = tempTests[tempIdx];
  const charTest = charTests[charIdx];
  // Formato actual de los tests: temperamento { profileKey | primario/secundario } y carácter
  // { self: { virtud: 0..100 } }. Se mantiene la lectura del formato antiguo ({ profile }, { virtues: { v: { global: 0..1 } } }).
  const r = tempTest?.result;
  const tempPerfil = claveTemperamento(r) ?? [r?.primario, r?.secundario].filter(Boolean).join('-');
  const tempPartes = tempPerfil ? tempPerfil.split('-') : [];
  const pctVirtud = (key) => {
    const res = charTest?.result;
    if (typeof res?.self?.[key] === 'number') return Math.round(res.self[key]);
    if (typeof res?.virtues?.[key]?.global === 'number') return Math.round(res.virtues[key].global * 100);
    return null;
  };
  const virtudes = charTest && ['prudencia', 'fortaleza', 'dominio', 'justicia', 'magnanimidad', 'humildad'].some((k) => pctVirtud(k) !== null);
  const nombresV = Object.fromEntries(['prudencia', 'fortaleza', 'dominio', 'justicia', 'magnanimidad', 'humildad'].map((k) => [k, c('virtud.' + k)]));

  const sinDatos = !tempTest && !charTest && personas.length === 0 && !camino;
  if (sinDatos) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 24px' }}>
        <p style={{ fontFamily: FONT_SLAB, fontSize: 18, fontWeight: 700, color: NAVY, margin: '0 0 8px' }}>{c('resultados.vacio_titulo')}</p>
        <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED, margin: 0, lineHeight: 1.6 }}>
          {c('resultados.vacio_texto')}
        </p>
      </div>
    );
  }

  return (
    <div className="vl-cols vl-cols-3">
      {/* Fila 1: Temperamento + Virtudes + Camino */}
      <Seccion titulo={c('resultados.temperamento')}>
        {tempTest ? (
          <>
            <SelectorHistorico items={tempTests} idx={tempIdx} setIdx={setTempIdx} />
            <div style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY, margin: '2px 0 10px' }}>
              {tempPartes.map(x => TEMP_NOMBRE[x.toUpperCase()] ?? x).join(' – ')}
            </div>
            {tempTest.result?.scores && (() => {
              // Solo el formato antiguo trae puntos por temperamento; el actual solo guarda el perfil
              // (los empates de la fase 1 los resuelven las fases siguientes, así que no se recalculan).
              const entries = Object.entries(tempTest.result.scores).sort((a, b) => b[1] - a[1]);
              const total = entries.reduce((s, [, v]) => s + v, 0) || 1;
              return entries.map(([k, pts]) => (
                <BarraVirtud key={k} nombre={TEMP_NOMBRE[k] ?? k} pct={Math.round(pts / total * 100)} />
              ));
            })()}
            <Fila label={c('resultados.fecha')} valor={fechaLargaDe(tempTest.taken_at, lang)} />
            <Fila label={c('resultados.veces_realizado')} valor={tempTests.length} />
            {tempTests.length > 1 && (() => {
              const perfiles = tempTests.map(tt => claveTemperamento(tt.result)).filter(Boolean);
              const mismo = perfiles.filter(p => p === perfiles[0]).length;
              return <Fila label={c('resultados.coincidencia')} valor={`${Math.round(mismo / perfiles.length * 100)}%`} />;
            })()}
          </>
        ) : (
          <p style={{ ...parrafo, margin: 0, fontSize: 13 }}>{c('resultados.sin_test')}</p>
        )}
        <RetomarLink to="/tests/temperamento">{c('resultados.repetir')}</RetomarLink>
      </Seccion>

      <Seccion titulo={c('resultados.virtudes')}>
        {charTest && virtudes ? (
          <>
            <SelectorHistorico items={charTests} idx={charIdx} setIdx={setCharIdx} />
            {Object.entries(nombresV).map(([key, nom]) => {
              const pct = pctVirtud(key);
              if (pct === null) return null;
              return <BarraVirtud key={key} nombre={nom} pct={pct} />;
            })}
            <Fila label={c('resultados.fecha')} valor={fechaLargaDe(charTest.taken_at, lang)} />
            <Fila label={c('resultados.veces_realizado')} valor={charTests.length} />
          </>
        ) : (
          <p style={{ ...parrafo, margin: 0, fontSize: 13 }}>{c('resultados.sin_test')}</p>
        )}
        <RetomarLink to="/tests/caracter?desde=portal">{c('resultados.repetir')}</RetomarLink>
      </Seccion>

      {/* Fila 2: Formación */}
      <SeccionFormacion userId={user?.id} />

      {/* Fila 3: Camino + Personas. «Tu camino» es de la app: sin ella no sale. */}
      {!sinApp && <Seccion titulo={c('resultados.camino')}>
        {camino ? (
          <>
            <Fila label={c('resultados.objetivo')} valor={camino.objetivo} />
            <Fila label={c('resultados.estado_vida')} valor={camino.estado_vida} />
            <Fila label={c('resultados.vida_interior')} valor={camino.vida_interior === 'si' ? c('si') : camino.vida_interior === 'no' ? c('no') : camino.vida_interior} />
            <Fila label={c('resultados.inicio')} valor={camino.inicio ? fechaLargaDe(camino.inicio + 'T00:00:00', lang) : null} />
            <Fila label={c('resultados.hora_manana')} valor={camino.hora_manana?.slice(0, 5)} />
            <Fila label={c('resultados.hora_examen')} valor={camino.hora_examen?.slice(0, 5)} />
          </>
        ) : (
          <p style={{ ...parrafo, margin: 0, fontSize: 13 }}>{c('resultados.sin_camino')}</p>
        )}
      </Seccion>}

      <section style={{ ...tarjeta, position: 'relative', display: 'flex', flexDirection: 'column', gridColumn: '1 / -1' }}>
        <div style={eyebrow}>{c('resultados.personas', { n: personas.length })}</div>
        <div style={{ marginTop: 10, flex: 1 }}>
          {personas.length > 0 ? (
            <div className="vl-personas-cols">
              {personas.map((p, i) => (
                <div key={i} style={{ padding: '9px 0', borderBottom: `1px solid ${LINE}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', breakInside: 'avoid' }}>
                  <div>
                    <div style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY }}>
                      {p.nombre} {p.estrella && '★'} {p.me_cuesta && '⚡'}
                    </div>
                    <div style={{ fontFamily: FONT_BODY, fontSize: 12, color: MUTED }}>
                      {p.grupo && p.grupo !== 'pendiente' ? c('grupo.' + p.grupo) : ''} {p.relacion && `· ${p.relacion}`}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {p.primario && (
                      <div style={{ fontFamily: FONT_BODY, fontSize: 13, color: NAVY }}>
                        {TEMP_NOMBRE[p.primario]}{p.secundario ? ` – ${TEMP_NOMBRE[p.secundario]}` : ''}
                      </div>
                    )}
                    <div style={{ fontFamily: FONT_BODY, fontSize: 11, color: MUTED }}>{p.estado ? c('estado.' + p.estado) : ''}</div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p style={{ ...parrafo, margin: 0, fontSize: 13 }}>{c('resultados.sin_personas')}</p>
          )}
        </div>
      </section>

    </div>
  );
}

/* ─── Tab 3: Mis notas ─── */

// Los 7 cursos; el título sale de la estructura del curso (de la base de datos: formacion/contenidoCursos.js).
const modulosDe = (indice, t) => indice.map((data, i) => ({ id: data.id, titulo: t('portal.cuenta.notas.curso', { n: i + 1, titulo: data.titulo }), data }));

const TIPO_LABEL = ['test_profundo', 'reflexion_piramide', 'identifica', 'define', 'desliza', 'retos_temperamento', 'cuestionario', 'reflexion_guiada'];

function titulosPasos(data, t) {
  const map = {};
  let modIdx = 0;
  let currentMod = '';
  for (const p of data.pasos) {
    if (p.tipo === 'video' && p.visible !== false) {
      currentMod = t('portal.cuenta.notas.mod', { n: modIdx, titulo: p.titulo });
      map[p.id] = currentMod;
      modIdx++;
    } else if (p.tipo === 'video') {
      // Vídeo oculto en el temario (segundo vídeo de un módulo): su nota va con su propio título.
      map[p.id] = currentMod ? `${currentMod} › ${p.titulo}` : p.titulo;
    } else if (currentMod) {
      const label = TIPO_LABEL.includes(p.tipo) ? t('portal.cuenta.notas.tipo.' + p.tipo) : p.tipo;
      map[p.id] = `${currentMod} › ${label}`;
    }
  }
  return map;
}

function buildTitulosGlobal(MODULOS, t) {
  const global = {};
  for (const mod of MODULOS) {
    const titulos = titulosPasos(mod.data, t);
    for (const [pasoId, titulo] of Object.entries(titulos)) {
      global[pasoId] = { titulo, modId: mod.id, modTitulo: mod.titulo };
    }
  }
  return global;
}

function TabNotas({ userId }) {
  const { t, lang } = useT(); const c = (k, v) => t('portal.cuenta.' + k, v);
  const { cursos: indice } = useIndiceCursos();
  const MODULOS = modulosDe(indice, t);
  const [notasBD, setNotasBD] = useState(null);
  const [cargando, setCargando] = useState(Boolean(supabase));

  useEffect(() => {
    if (!supabase) return;
    supabase.from('notas_formacion')
      .select('id, contenido_id, texto, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })
      .then(({ data, error }) => {
        if (error) { console.warn('[notas] Error:', error.message); setCargando(false); return; }
        const mapa = {};
        for (const r of data ?? []) {
          if (!mapa[r.contenido_id]) mapa[r.contenido_id] = [];
          mapa[r.contenido_id].push({ id: r.id, texto: r.texto, fecha: r.created_at });
        }
        setNotasBD(mapa);
        setCargando(false);
      });
  }, [userId]);

  const titulosGlobal = buildTitulosGlobal(MODULOS, t);
  const todas = [];

  if (supabase && notasBD) {
    const porCurso = {};
    for (const [pasoId, arr] of Object.entries(notasBD)) {
      if (!Array.isArray(arr) || arr.length === 0) continue;
      const info = titulosGlobal[pasoId];
      // Si el paso ya no está en el temario, la nota no se pierde: va a su curso por el prefijo (m6-… → curso6).
      const modId = info?.modId ?? `curso${/^m(\d+)-/.exec(pasoId)?.[1] ?? '?'}`;
      if (!porCurso[modId]) porCurso[modId] = [];
      porCurso[modId].push({ pasoId, titulo: info?.titulo ?? pasoId, notas: arr.slice().reverse() });
    }
    for (const mod of MODULOS) {
      if (porCurso[mod.id]?.length > 0) todas.push({ mod, entradas: porCurso[mod.id] });
    }
  } else if (!supabase) {
    for (const mod of MODULOS) {
      migrarClave('vl-notas', userId, mod.id, RENAME_NOTAS);
      const key = `vl-notas:${userId}:${mod.id}`;
      let raw;
      try { raw = localStorage.getItem(key); } catch { continue; }
      if (!raw) continue;
      let parsed;
      try { parsed = JSON.parse(raw); } catch { continue; }
      const entradas = [];
      for (const [pasoId, arr] of Object.entries(parsed)) {
        if (!Array.isArray(arr) || arr.length === 0) continue;
        const info = titulosGlobal[pasoId];
        entradas.push({ pasoId, titulo: info?.titulo ?? pasoId, notas: arr.slice().reverse() });
      }
      if (entradas.length > 0) todas.push({ mod, entradas });
    }
  }

  if (cargando) {
    return <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED, textAlign: 'center', padding: '48px 24px' }}>{c('notas.cargando')}</p>;
  }

  if (todas.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '48px 24px' }}>
        <p style={{ fontFamily: FONT_SLAB, fontSize: 18, fontWeight: 700, color: NAVY, margin: '0 0 8px' }}>{c('notas.vacio_titulo')}</p>
        <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED, margin: 0, lineHeight: 1.6 }}>
          {c('notas.vacio_texto')}
        </p>
      </div>
    );
  }

  return (
    <div>
      {todas.map(({ mod, entradas }) => (
        <div key={mod.id} style={{ marginBottom: 28 }}>
          <div style={{ ...eyebrow, marginBottom: 12 }}>{mod.titulo}</div>
          {entradas.map(({ pasoId, titulo, notas }) => (
            <div key={pasoId} style={{ ...tarjeta, marginBottom: 12 }}>
              <div style={{ fontFamily: FONT_SLAB, fontSize: 16, fontWeight: 700, color: NAVY, marginBottom: 10 }}>
                {titulo}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {notas.map((n) => (
                  <div key={n.id} style={{ padding: '12px 16px', borderLeft: `3px solid ${GOLD_REF}`, background: 'rgba(165,139,38,0.04)' }}>
                    <div style={{ fontFamily: FONT_BODY, fontSize: 11, color: MUTED, letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 4 }}>
                      {fechaLargaDe(n.fecha, lang)}
                    </div>
                    <NotaTexto texto={n.texto} style={{ fontFamily: FONT_BODY, fontSize: 15, color: NAVY, margin: 0, lineHeight: 1.6 }} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/* ─── Componente principal ─── */

// Cuenta de demo (Álvaro, 2-dic-2026): sin franjas ni botones a la vista para que se navegue como el usuario real.
// Solo en Mi cuenta sale un punto discreto abajo a la izquierda; al pulsarlo, una ventanita para volver a la cuenta
// del equipo o entrar en otra demo. Si la demo no se abrió desde una cuenta del equipo, no sale nada.
function BotonDemo({ user }) {
  const { t } = useT(); const c = (k, v) => t('portal.cuenta.' + k, v);
  const actual = demoDe(user);
  const [abierto, setAbierto] = useState(false);
  const [ventana, setVentana] = useState(false);
  const [entrando, setEntrando] = useState(null);
  const [error, setError] = useState(null);
  if (!actual || !puedeCambiarDeCuenta(user)) return null;
  const base = window.__vlRuta().replace(/\/app\/.*$/, '/app');
  const limpiar = () => { olvidarAcceso(); olvidarCatalogo(); olvidarOnboarding(); olvidarIdioma(); olvidarDatos(); };
  async function volver() {
    setEntrando('volver');
    limpiar();
    const ok = await volverAMiCuenta();
    window.__vlAbrirWeb(ok ? `${base}/perfil` : base.replace(/\/app$/, '/login'));
  }
  async function entrar(clave) {
    setEntrando(clave); setError(null);
    try { await entrarComo(clave); limpiar(); window.__vlAbrirWeb(base); }
    catch (e) { setEntrando(null); setError(e?.message === 'cuenta_no_creada' ? c('demo.no_creada') : c('demo.error')); }
  }
  return createPortal(
    <div style={{ position: 'fixed', left: 'max(14px, env(safe-area-inset-left, 0px))', bottom: 'calc(14px + env(safe-area-inset-bottom, 0px))', zIndex: 950, fontFamily: FONT_BODY }}>
      {abierto && (
        <div role="dialog" aria-label={c('demo.eyebrow')} style={{ marginBottom: 8, background: '#fff', border: `1px solid ${LINE}`, borderRadius: RADIO_BLOQUE, boxShadow: '0 8px 24px rgba(27,42,74,0.14)', padding: 14, width: 240 }}>
          <div style={{ ...eyebrow, marginBottom: 4 }}>{c('demo.eyebrow')}</div>
          <p style={{ fontSize: 14, color: NAVY, margin: '0 0 10px', lineHeight: 1.4 }}>{actual.grupo}: <strong>{actual.etiqueta}</strong></p>
          <div style={{ display: 'grid', gap: 8 }}>
            <button type="button" onClick={volver} disabled={Boolean(entrando)} style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: '#fff', background: NAVY, border: 'none', borderRadius: RADIO_PILL, padding: '9px 14px', cursor: 'pointer' }}>
              {entrando === 'volver' ? c('demo.volviendo') : c('demo.volver')}
            </button>
            <button type="button" onClick={() => { setError(null); setVentana(true); }} disabled={Boolean(entrando)} style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY, background: 'none', border: `1px solid ${LINE}`, borderRadius: RADIO_PILL, padding: '8px 14px', cursor: 'pointer' }}>
              {c('demo.cambiar')}
            </button>
          </div>
        </div>
      )}
      <button type="button" onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} aria-label={c('demo.eyebrow')} title={c('demo.eyebrow')}
              style={{ width: 30, height: 30, borderRadius: '50%', border: `1px solid ${LINE}`, background: 'rgba(255,255,255,0.85)', color: MUTED, cursor: 'pointer', opacity: abierto ? 1 : 0.55, fontSize: 13, fontWeight: 700, display: 'grid', placeItems: 'center', padding: 0 }}>
        D
      </button>
      {ventana && <VentanaCuentas actual={actual} entrando={entrando} error={error} onEntrar={entrar} onVolver={volver} onCerrar={() => { if (!entrando) setVentana(false); }} />}
    </div>,
    document.body,
  );
}

export default function Perfil() {
  const { t } = useT();
  const { user } = useOutletContext();
  usePermisos(user);
  // Escenario «solo formación» (sin app; lib/escenarios.js): se OCULTA lo de la app (hábitos, retos, horarios del reto
  // y del examen, «tu vida ahora», tu camino). No se borra: vuelve en cuanto tenga la app.
  const { productos } = useLlaves(user?.id ?? null);
  const soloFormacion = Boolean(escenarioDe(productos)?.soloFormacion);
  const [data, setData] = useState(null);
  const [cargando, setCargando] = useState(true);
  // «Mi perfil» es la principal. `?tab=config|datos|notas` abre otra (enlaces desde fuera).
  const [params] = useSearchParams();
  const pedida = params.get('tab');
  const [tab, setTab] = useState(TABS.includes(pedida) ? pedida : 'perfil');

  const cargar = useCallback(() => {
    setCargando(true);
    leerPerfil(user.id).then(d => { setData(d); setCargando(false); })
      .catch(() => setCargando(false));
  }, [user.id]);

  useEffect(() => { cargar(); }, [cargar]);

  if (cargando && !data) {
    return <p style={{ fontFamily: FONT_BODY, fontSize: 15, color: MUTED, textAlign: 'center', padding: 40 }}>{t('portal.cuenta.cargando_perfil')}</p>;
  }
  if (!data?.profile) {
    return <p style={{ fontFamily: FONT_BODY, fontSize: 15, color: MUTED, textAlign: 'center', padding: 40 }}>{t('portal.cuenta.error_perfil')}</p>;
  }

  const { profile, tests, personas, camino, consents } = data;

  return (
    <div style={{ maxWidth: 1200 }}>
      {/* Tab bar */}
      <div style={{ display: 'flex', gap: 0, borderBottom: `2px solid ${LINE}`, marginBottom: 20, overflowX: 'auto' }}>
        {TABS.map(k => (
          <button key={k} type="button" onClick={() => setTab(k)} style={{
            fontFamily: FONT_BODY, fontSize: 14, fontWeight: tab === k ? 700 : 500,
            color: tab === k ? NAVY : MUTED, background: 'none', border: 'none',
            padding: '10px 20px', cursor: 'pointer', position: 'relative', whiteSpace: 'nowrap', flex: '0 0 auto',
            borderBottom: '2px solid transparent',
            marginBottom: -2, transition: 'color 200ms ease',
          }}>
            {t('portal.cuenta.pestanas.' + k)}
          </button>
        ))}
      </div>

      <BotonDemo user={user} />
      {tab === 'perfil' && <MiPerfil sinApp={soloFormacion} />}
      {tab === 'config' && <TabConfig user={user} profile={profile} consents={consents} onRefresh={cargar} sinApp={soloFormacion} />}
      {tab === 'datos' && <TabDatos tests={tests} personas={personas} camino={camino} user={user} sinApp={soloFormacion} />}
      {tab === 'notas' && <TabNotas userId={user.id} />}
      {tab === 'pagos' && <PagosFacturacion userId={user.id} />}
    </div>
  );
}
