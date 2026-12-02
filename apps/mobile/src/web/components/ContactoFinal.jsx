import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { C, SLAB, SANS, RADIO, contenedor, eyebrow, titulo } from '../tienda/estilo';
import { useEntrada } from '../tienda/Secciones';

// Cierre de la home: a la izquierda el título y el correo de contacto; a la derecha, el formulario.
//
// El formulario envía al mismo sitio que el del pop-up de contacto (`/api/submit-contact`, que
// solo exige nombre y email): avisa por correo al equipo y lo guarda en `formularios_web`.
// El correo es el general de la web (`common.contact_email`).
export async function enviar(datos) {
  const url = process.env.EXPO_PUBLIC_SUBMIT_CONTACT_URL;
  // Sin URL (desarrollo) se da por enviado, igual que hace el pop-up.
  if (!url) return true;
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos),
    });
    return res.ok;
  } catch (err) {
    console.error('[contacto] error al enviar:', err);
    return false;
  }
}

const campo = {
  display: 'block', width: '100%', boxSizing: 'border-box', padding: '14px 16px',
  border: `1px solid ${C.line}`, borderRadius: 12, background: '#fff',
  fontFamily: SANS, fontSize: 17, color: C.pizarra, outline: 'none',
};
const etiqueta = { display: 'block', marginBottom: 6, fontFamily: SANS, fontSize: 15, fontWeight: 600, color: C.blueDeep };

function Casilla({ marcada, alCambiar, obligatoria, children }) {
  return (
    <label style={{
      display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer',
      fontFamily: SANS, fontSize: 15, lineHeight: 1.5, color: C.pizarra,
    }}>
      <input type="checkbox" required={obligatoria} checked={marcada} onChange={(e) => alCambiar(e.target.checked)}
             style={{ marginTop: 3, flexShrink: 0, width: 18, height: 18, accentColor: C.gold }} />
      <span>{children}</span>
    </label>
  );
}

// También se usa para pedir la presentación completa (Formación para empresas): `motivo` viaja al
// servidor (cambia el asunto del aviso al equipo), `conOrganizacion` añade el campo de empresa o
// institución y `textoBoton` cambia el texto del botón.
export function FormularioContacto({ t, dosCol, motivo, conOrganizacion = false, etiquetaOrganizacion, textoBoton }) {
  const [f, setF] = useState({ nombre: '', apellidos: '', email: '', organizacion: '', mensaje: '', rgpd: false, comercial: false });
  const [estado, setEstado] = useState('listo'); // listo | enviando | hecho | error
  const pon = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const alEnviar = async (e) => {
    e.preventDefault();
    setEstado('enviando');
    const ok = await enviar({
      nombre: f.nombre, apellidos: f.apellidos, email: f.email, mensaje: f.mensaje, comercial: f.comercial,
      ...(conOrganizacion ? { centro: f.organizacion } : null),
      ...(motivo ? { motivo } : null),
    });
    setEstado(ok ? 'hecho' : 'error');
  };

  if (estado === 'hecho') {
    return (
      <div role="status" style={{ padding: '12px 0' }}>
        <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke={C.gold} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
        </svg>
        <h3 style={{ margin: '16px 0 8px', fontFamily: SLAB, fontWeight: 700, fontSize: 24, color: C.blueDeep }}>{t('home.form_sent_title')}</h3>
        <p style={{ margin: 0, fontFamily: SANS, fontSize: 17, lineHeight: 1.6, color: C.pizarra }}>{t('home.form_sent_text')}</p>
      </div>
    );
  }

  return (
    <form onSubmit={alEnviar} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'grid', gridTemplateColumns: dosCol ? '1fr 1fr' : '1fr', gap: 16 }}>
        <label>
          <span style={etiqueta}>{t('home.form_nombre')} *</span>
          <input type="text" required autoComplete="given-name" value={f.nombre} onChange={pon('nombre')} style={campo} />
        </label>
        <label>
          <span style={etiqueta}>{t('home.form_apellidos')}</span>
          <input type="text" autoComplete="family-name" value={f.apellidos} onChange={pon('apellidos')} style={campo} />
        </label>
      </div>
      <label>
        <span style={etiqueta}>Email *</span>
        <input type="email" required autoComplete="email" value={f.email} onChange={pon('email')} style={campo} />
      </label>
      {conOrganizacion && (
        <label>
          <span style={etiqueta}>{etiquetaOrganizacion} *</span>
          <input type="text" required autoComplete="organization" value={f.organizacion} onChange={pon('organizacion')} style={campo} />
        </label>
      )}
      <label>
        <span style={etiqueta}>{t('home.form_mensaje')}</span>
        <textarea rows={4} value={f.mensaje} onChange={pon('mensaje')} style={{ ...campo, resize: 'vertical' }} />
      </label>
      <Casilla obligatoria marcada={f.rgpd} alCambiar={(v) => setF((p) => ({ ...p, rgpd: v }))}>
        {t('home.form_rgpd')}
      </Casilla>
      <Casilla marcada={f.comercial} alCambiar={(v) => setF((p) => ({ ...p, comercial: v }))}>
        {t('home.form_newsletter')}
      </Casilla>
      {estado === 'error' && (
        <p role="alert" style={{ margin: 0, fontFamily: SANS, fontSize: 16, color: '#991b1b' }}>{t('home.form_error')}</p>
      )}
      <div>
        <button type="submit" disabled={estado === 'enviando'} className="vl-boton-form" style={{
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
          padding: '16px 32px', border: 0, borderRadius: RADIO, cursor: 'pointer',
          background: C.gold, color: '#fff', fontFamily: SANS, fontWeight: 600, fontSize: 16,
          opacity: estado === 'enviando' ? 0.6 : 1,
        }}>
          {textoBoton || t('home.form_submit')}
        </button>
      </div>
    </form>
  );
}

// Ventana con un formulario (web nueva), con el mismo aspecto que el bloque de contacto de la home:
// caja blanca redondeada, etiqueta, título, texto y el formulario (sin fondo gris). La usan el
// «Contacto» de la cabecera y «Reciba la presentación completa» de Formación para empresas.
export function VentanaFormulario({ abierta, onCerrar, etiqueta, titulo: tit, texto, children }) {
  const caja = useRef(null);
  const cerrar = useRef(onCerrar);
  cerrar.current = onCerrar;
  const ancho = typeof window !== 'undefined' ? window.innerWidth : 1024;
  // Solo al abrir: bloquea el scroll, pone el foco en la ventana y Escape la cierra.
  useEffect(() => {
    if (!abierta) return undefined;
    const previo = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const alTeclear = (e) => { if (e.key === 'Escape') cerrar.current(); };
    window.addEventListener('keydown', alTeclear);
    caja.current?.focus();
    return () => { document.body.style.overflow = previo; window.removeEventListener('keydown', alTeclear); };
  }, [abierta]);
  if (!abierta) return null;
  return createPortal(
    <div className="vl-ventana-fondo" onMouseDown={(e) => { if (e.target === e.currentTarget) onCerrar(); }} style={{
      position: 'fixed', inset: 0, zIndex: 200, background: 'rgba(10,18,34,0.55)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(12px,2vw,24px)', boxSizing: 'border-box',
    }}>
      <div ref={caja} role="dialog" aria-modal="true" aria-label={tit} tabIndex={-1} className="vl-ventana-caja" style={{
        position: 'relative', width: 'min(680px, 100%)', maxHeight: '100%', overflowY: 'auto', boxSizing: 'border-box', outline: 'none',
        background: '#fff', borderRadius: RADIO, padding: ancho < 640 ? 22 : 'clamp(28px,3.4vw,44px)',
        boxShadow: '0 30px 70px -30px rgba(10,18,34,0.55)',
      }}>
        <button type="button" onClick={onCerrar} aria-label="Cerrar" className="vl-ventana-x" style={{
          position: 'absolute', top: 18, right: 18, width: 38, height: 38, borderRadius: '50%', border: `1px solid ${C.line}`,
          background: '#fff', color: C.blueDeep, cursor: 'pointer', display: 'grid', placeItems: 'center',
        }}>
          <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5L5 15" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
        </button>
        {etiqueta && <span style={{ ...eyebrow(C.goldDark), marginBottom: 10, paddingRight: 48 }}>{etiqueta}</span>}
        <h2 style={{ ...titulo(C.blueDeep), fontSize: 'clamp(26px,2.6vw,34px)', paddingRight: 48 }}>{tit}</h2>
        {texto && <p style={{ margin: '12px 0 0', fontFamily: SANS, fontSize: 17, lineHeight: 1.6, color: C.pizarra }}>{texto}</p>}
        <div id="contacto-ventana" style={{ marginTop: 24 }}>
          {children}
        </div>
      </div>
      <style>{`
        @keyframes vl-ventana-entra { from { opacity: 0; transform: translateY(10px) scale(.98); } to { opacity: 1; transform: none; } }
        @keyframes vl-ventana-fondo { from { opacity: 0; } to { opacity: 1; } }
        .vl-ventana-fondo { animation: vl-ventana-fondo .2s ease both; }
        .vl-ventana-caja { animation: vl-ventana-entra .28s cubic-bezier(.22,.61,.36,1) both; }
        .vl-ventana-x { transition: background .2s ease, color .2s ease, border-color .2s ease; }
        .vl-ventana-x:hover { background: ${C.blueDeep}; color: #fff; border-color: ${C.blueDeep}; }
        .vl-boton-form { transition: background .2s ease; }
        .vl-boton-form:hover:not(:disabled) { background: ${C.goldLight} !important; }
        #contacto-ventana input:focus-visible, #contacto-ventana textarea:focus-visible { outline: 2px solid ${C.gold}; outline-offset: 1px; }
        @media (prefers-reduced-motion: reduce) { .vl-ventana-fondo, .vl-ventana-caja { animation: none; } }
      `}</style>
    </div>,
    document.body,
  );
}

// `aire`: relleno de abajo; arriba va menos porque continúa la sección del fundador, del mismo fondo.
export default function ContactoFinal({ t, w, aire = 'clamp(72px,9vw,128px)' }) {
  const ref = useRef(null);
  const dosCol = w >= 960;
  useEntrada(ref, dosCol);
  const correo = t('common.contact_email');

  return (
    <section ref={ref} id="contacto" style={{ background: '#fff', padding: `clamp(56px,6.5vw,96px) 0 ${aire}` }}>
      <div style={{
        ...contenedor,
        display: 'grid', alignItems: 'center',
        gridTemplateColumns: dosCol ? 'minmax(0,5fr) minmax(0,6fr)' : '1fr',
        gap: dosCol ? 'clamp(40px,5vw,72px)' : 28,
      }}>
        <div data-entra="suave">
          <span style={{ ...eyebrow(C.goldDark), marginBottom: 14 }}>{t('nav.contact')}</span>
          <h2 style={titulo(C.blueDeep)}>{t('home.form_title')}</h2>
          <p style={{ margin: '16px 0 0', fontFamily: SANS, fontSize: 18, lineHeight: 1.6, color: C.pizarra, maxWidth: '44ch' }}>
            {t('home.form_subtitle')}
          </p>

          {/* El correo, por si prefieren escribir directamente */}
          <a href={`mailto:${correo}`} data-gtm="home-contact-email" className="vl-correo" style={{
            display: 'inline-flex', alignItems: 'center', gap: 14, marginTop: 28, maxWidth: '100%',
            textDecoration: 'none', color: C.blueDeep,
          }}>
            <span aria-hidden="true" style={{
              flex: '0 0 auto', width: 48, height: 48, borderRadius: '50%', background: C.page,
              display: 'grid', placeItems: 'center', color: C.gold,
            }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="M3.5 7l8.5 6 8.5-6" />
              </svg>
            </span>
            <span className="vl-correo-texto" style={{ fontFamily: SANS, fontWeight: 600, fontSize: w < 400 ? 16 : 18, overflowWrap: 'anywhere' }}>{correo}</span>
          </a>
        </div>

        {/* Sin panel gris: el formulario va directamente sobre el blanco, igual que en la ventana de contacto */}
        <div data-entra="suave">
          <FormularioContacto t={t} dosCol={w >= 560} />
        </div>
      </div>
      <style>{`
        .vl-boton-form { transition: background .2s ease; }
        .vl-boton-form:hover:not(:disabled) { background: ${C.goldLight} !important; }
        .vl-correo:hover .vl-correo-texto { text-decoration: underline; text-underline-offset: 4px; }
        .vl-correo:focus-visible { outline: 2px solid ${C.gold}; outline-offset: 4px; border-radius: 8px; }
        #contacto input:focus-visible, #contacto textarea:focus-visible { outline: 2px solid ${C.gold}; outline-offset: 1px; }
      `}</style>
    </section>
  );
}
