// Asistente / chat en vivo con Virtuous Leadership (converflow.ai).
//
// Se abre desde la cabecera del portal: un «?» a la izquierda de «Mi cuenta» (BotonAyuda, misma medida que el carrito y
// «Mi cuenta»). Al pulsarlo aparece la ventana del chat (VentanaChatVL) abajo del todo, a la derecha; se cierra con la ✕ de su
// cabecera, con el mismo «?» o con Escape. No hay icono flotante.
//   · Quién lo ve: TODO el portal (Álvaro, 5-dic; antes solo Colaborador u Organización). Al pasar el ratón por el «?»
//     sale un aviso: «Si tienes cualquier pregunta, escríbenos». En el checkout de la web se abre con un enlace.
//   · El iframe de converflow se carga la primera vez que se abre (no antes) y luego se queda, para no perder la
//     conversación al cerrarlo y volverlo a abrir.
//   · abrirChatVL() lo abre desde cualquier sitio (p. ej. «Conversación» en Estándares de Organización).
//   · Lo de dentro del iframe (burbujas, colores) es de converflow: desde aquí no se le pueden cambiar los estilos.
// Estilos: los del portal (tokens.js): azul marino con degradado, dorado y las sombras de las tarjetas.
import { useEffect, useRef, useState } from 'react';
import { useT } from '../i18n';
import { FONT_BODY, FONT_SLAB, GOLD_REF, NAVY, RADIO_TARJETA, SOMBRA_MD, botonCabecera, heroFondo } from './tokens';

const URL_CHAT = 'https://app.converflow.ai/widget/cmwwf588j01jkqx01iopfi8cv';
const ABRIR = 'vl-chat-abrir';
const ALTERNAR = 'vl-chat-alternar';
const ESTADO = 'vl-chat-estado';

/** Abre el asistente. */
export const abrirChatVL = () => window.dispatchEvent(new Event(ABRIR));
const alternarChatVL = () => window.dispatchEvent(new Event(ALTERNAR));

const CSS = `
  .vl-chat-ventana { position: fixed; z-index: 1000; right: max(16px, env(safe-area-inset-right, 0px));
    bottom: max(16px, env(safe-area-inset-bottom, 0px)); width: 380px; max-width: calc(100vw - 32px);
    height: 580px; max-height: calc(100vh - 120px); border-radius: ${RADIO_TARJETA}px; overflow: hidden; background: #fff;
    box-shadow: ${SOMBRA_MD}, 0 18px 48px rgba(20,32,60,0.18); display: flex; flex-direction: column;
    animation: vlChatEntra 220ms cubic-bezier(.2,.7,.2,1); }
  .vl-chat-ventana[hidden] { display: none; }
  .vl-ayuda { position: relative; display: inline-flex; }
  .vl-ayuda-tip { position: absolute; top: calc(100% + 10px); right: 0; z-index: 60; width: max-content; max-width: 240px;
    padding: 10px 14px; border-radius: 12px; background: ${NAVY}; color: #fff; font-family: ${FONT_BODY.replace(/"/g, "'")};
    font-size: 14px; line-height: 1.4; box-shadow: ${SOMBRA_MD}; opacity: 0; transform: translateY(-4px);
    pointer-events: none; transition: opacity 160ms, transform 160ms; }
  .vl-ayuda-tip::before { content: ''; position: absolute; top: -6px; right: 16px; width: 12px; height: 12px; background: ${NAVY}; transform: rotate(45deg); }
  .vl-ayuda:hover .vl-ayuda-tip, .vl-ayuda:focus-within .vl-ayuda-tip { opacity: 1; transform: none; }
  .vl-ayuda[data-abierto="1"] .vl-ayuda-tip { opacity: 0; }
  @keyframes vlChatEntra { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .vl-chat-ventana { animation: none; } }
`;

const IconoCerrar = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

/** El «?» de la cabecera: abre y cierra el asistente. Misma medida que el carrito y «Mi cuenta» (botonCabecera). */
export function BotonAyuda() {
  const { t } = useT();
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    const cambio = (e) => setAbierto(Boolean(e.detail));
    window.addEventListener(ESTADO, cambio);
    return () => window.removeEventListener(ESTADO, cambio);
  }, []);
  return (
    <span className="vl-ayuda" data-abierto={abierto ? '1' : '0'}>
      <style>{CSS}</style>
      <button type="button" className="vl-boton-cabecera" onClick={alternarChatVL} aria-expanded={abierto}
              aria-label={abierto ? t('portal.ayuda_chat.cerrar') : t('portal.ayuda_chat.abrir')} aria-describedby="vl-ayuda-tip"
              style={{ ...botonCabecera, fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 20, lineHeight: 1,
                       ...(abierto ? { background: NAVY, color: '#fff' } : {}) }}>
        ?
      </button>
      <span id="vl-ayuda-tip" role="tooltip" className="vl-ayuda-tip">{t('portal.ayuda_chat.tooltip')}</span>
    </span>
  );
}

/** La ventana del asistente (se monta una vez en el portal; se abre con BotonAyuda o abrirChatVL). */
export default function VentanaChatVL() {
  const { t } = useT();
  const [abierto, setAbierto] = useState(false);
  const [cargado, setCargado] = useState(false);
  const iframe = useRef(null);

  useEffect(() => {
    const abrir = () => { setCargado(true); setAbierto(true); };
    const alternar = () => { setCargado(true); setAbierto((a) => !a); };
    window.addEventListener(ABRIR, abrir);
    window.addEventListener(ALTERNAR, alternar);
    return () => { window.removeEventListener(ABRIR, abrir); window.removeEventListener(ALTERNAR, alternar); };
  }, []);

  // El «?» de la cabecera se pinta activo mientras está abierto. Escape lo cierra.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(ESTADO, { detail: abierto }));
    if (!abierto) return undefined;
    const t = setTimeout(() => { try { iframe.current?.contentWindow?.focus(); } catch { /* otro origen */ } }, 150);
    const tecla = (e) => { if (e.key === 'Escape') setAbierto(false); };
    window.addEventListener('keydown', tecla);
    return () => { clearTimeout(t); window.removeEventListener('keydown', tecla); };
  }, [abierto]);

  // Al salir del portal (se desmonta), el «?» vuelve a su estado normal.
  useEffect(() => () => window.dispatchEvent(new CustomEvent(ESTADO, { detail: false })), []);

  return (
    <>
      <style>{CSS}</style>
      {cargado && (<div className="vl-chat-ventana" role="dialog" aria-label={t('portal.ayuda_chat.ventana')} hidden={!abierto}>
        <header style={{ background: heroFondo, color: '#fff', padding: '14px 14px 14px 20px', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <span aria-hidden style={{ width: 8, height: 8, borderRadius: '50%', background: GOLD_REF, boxShadow: '0 0 0 4px rgba(255,255,255,0.12)', flexShrink: 0 }} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 18, lineHeight: 1.2 }}>Virtuous Leadership</div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 14, opacity: 0.8 }}>{t('portal.ayuda_chat.subtitulo')}</div>
          </div>
          <button type="button" onClick={() => setAbierto(false)} aria-label={t('portal.ayuda_chat.cerrar')}
                  style={{ background: 'rgba(255,255,255,0.12)', border: 'none', color: '#fff', width: 36, height: 36, borderRadius: '50%', cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 0 }}>
            <IconoCerrar />
          </button>
        </header>
        <iframe ref={iframe} src={URL_CHAT} title={t('portal.ayuda_chat.chat')} style={{ flex: 1, width: '100%', border: 0, background: '#fff', display: 'block' }} />
      </div>)}
    </>
  );
}
