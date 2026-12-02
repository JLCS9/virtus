import { __tx, __txp } from '../app-i18n/frases.js';
// Asistente / chat en vivo con Virtuous Leadership (converflow.ai).
//
// Se abre desde la cabecera del portal: un «?» a la izquierda de «Mi cuenta» (BotonAyuda, misma medida que el carrito y
// «Mi cuenta»). Al pulsarlo aparece la ventana del chat (VentanaChatVL) abajo del todo, a la derecha; se cierra con la ✕ de su
// cabecera, con el mismo «?» o con Escape. No hay icono flotante.
//   · Quién lo ve: las cuentas con panel de Colaborador u Organización (AppShell decide; ver tieneAyuda).
//   · El iframe de converflow se carga la primera vez que se abre (no antes) y luego se queda, para no perder la
//     conversación al cerrarlo y volverlo a abrir.
//   · abrirChatVL() lo abre desde cualquier sitio (p. ej. «Conversación» en Estándares de Organización).
//   · Lo de dentro del iframe (burbujas, colores) es de converflow: desde aquí no se le pueden cambiar los estilos.
// Estilos: los del portal (tokens.js): azul marino con degradado, dorado y las sombras de las tarjetas.
import { useEffect, useRef, useState } from 'react';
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
  @keyframes vlChatEntra { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
  @media (prefers-reduced-motion: reduce) { .vl-chat-ventana { animation: none; } }
`;

const IconoCerrar = () =>
<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>;


/** El «?» de la cabecera: abre y cierra el asistente. Misma medida que el carrito y «Mi cuenta» (botonCabecera). */
export function BotonAyuda() {
  const [abierto, setAbierto] = useState(false);
  useEffect(() => {
    const cambio = (e) => setAbierto(Boolean(e.detail));
    window.addEventListener(ESTADO, cambio);
    return () => window.removeEventListener(ESTADO, cambio);
  }, []);
  return (
    <button type="button" className="vl-boton-cabecera" onClick={alternarChatVL} aria-expanded={abierto}
    aria-label={abierto ? __tx("Cerrar el asistente") : __tx("¿Tienes una duda? Abre el asistente")} title={__tx("¿Tienes una duda?")}
    style={{ ...botonCabecera, fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 20, lineHeight: 1,
      ...(abierto ? { background: NAVY, color: '#fff' } : {}) }}>
      ?
    </button>);

}

/** La ventana del asistente (se monta una vez en el portal; se abre con BotonAyuda o abrirChatVL). */
export default function VentanaChatVL() {
  const [abierto, setAbierto] = useState(false);
  const [cargado, setCargado] = useState(false);
  const iframe = useRef(null);

  useEffect(() => {
    const abrir = () => {setCargado(true);setAbierto(true);};
    const alternar = () => {setCargado(true);setAbierto((a) => !a);};
    window.addEventListener(ABRIR, abrir);
    window.addEventListener(ALTERNAR, alternar);
    return () => {window.removeEventListener(ABRIR, abrir);window.removeEventListener(ALTERNAR, alternar);};
  }, []);

  // El «?» de la cabecera se pinta activo mientras está abierto. Escape lo cierra.
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(ESTADO, { detail: abierto }));
    if (!abierto) return undefined;
    const t = setTimeout(() => {try {iframe.current?.contentWindow?.focus();} catch {/* otro origen */}}, 150);
    const tecla = (e) => {if (e.key === 'Escape') setAbierto(false);};
    window.addEventListener('keydown', tecla);
    return () => {clearTimeout(t);window.removeEventListener('keydown', tecla);};
  }, [abierto]);

  // Al salir del portal (se desmonta), el «?» vuelve a su estado normal.
  useEffect(() => () => window.dispatchEvent(new CustomEvent(ESTADO, { detail: false })), []);

  return (
    <>
      <style>{CSS}</style>
      {cargado && <div className="vl-chat-ventana" role="dialog" aria-label={__tx("Asistente de Virtuous Leadership")} hidden={!abierto}>
        <header style={{ background: heroFondo, color: '#fff', padding: '14px 14px 14px 20px', display: 'flex', alignItems: 'center', gap: 12, flexShrink: 0 }}>
          <span aria-hidden style={{ width: 8, height: 8, borderRadius: '50%', background: GOLD_REF, boxShadow: '0 0 0 4px rgba(255,255,255,0.12)', flexShrink: 0 }} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 18, lineHeight: 1.2 }}>Virtuous Leadership</div>
            <div style={{ fontFamily: FONT_BODY, fontSize: 14, opacity: 0.8 }}>{__tx(__tx("¿Tienes una duda? Escríbenos"))}</div>
          </div>
          <button type="button" onClick={() => setAbierto(false)} aria-label={__tx("Cerrar el asistente")}
          style={{ background: 'rgba(255,255,255,0.12)', border: 'none', color: '#fff', width: 36, height: 36, borderRadius: '50%', cursor: 'pointer', display: 'grid', placeItems: 'center', padding: 0 }}>
            <IconoCerrar />
          </button>
        </header>
        <iframe ref={iframe} src={URL_CHAT} title={__tx("Chat en vivo")} style={{ flex: 1, width: '100%', border: 0, background: '#fff', display: 'block' }} />
      </div>}
    </>);

}
