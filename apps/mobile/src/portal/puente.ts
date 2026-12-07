// Lo primero que se carga en el portal (antes que el código de la web): la ruta en curso que el código de la web
// lee como si fuera la URL del navegador (`window.__vlRuta()`, ver scripts/sync-web.mjs). Así el idioma
// (`idiomaActual()`) se sabe desde el primer momento, también en lo que se calcula al cargar.
import { idiomaGuardado } from '../web/app-i18n/idioma.js';

const CLAVE_RUTA = 'vl-app-ruta';

declare global {
  interface Window {
    __vlRuta?: () => string;
    __vlAbrirWeb?: (url: string) => void;
  }
}

function rutaGuardada(): string | null {
  try {
    return sessionStorage.getItem(CLAVE_RUTA);
  } catch {
    return null;
  }
}

// Pantalla completa en el móvil: la vista web va de borde a borde (ver app/portal.tsx) y el portal deja sitio a
// la muesca y a la barra de inicio con env(safe-area-inset-*), como en Safari con viewport-fit=cover. El fondo
// de la página es el del portal desde el primer momento: sin franjas blancas mientras carga o al recargar.
if (typeof document !== 'undefined') {
  const meta = document.querySelector('meta[name="viewport"]') ?? document.head.appendChild(document.createElement('meta'));
  meta.setAttribute('name', 'viewport');
  meta.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
  const estilo = document.createElement('style');
  estilo.id = 'vl-app-movil';
  estilo.textContent = `
    html, body { background: var(--vl-beige, #F4F1EA); margin: 0; min-height: 100%; -webkit-text-size-adjust: 100%;
      -webkit-tap-highlight-color: transparent; }
    html.vl-oscuro, html.vl-oscuro body { background: #0A0A0A; }
    #root { min-height: 100vh; }
    /* El marco del portal (AppShell): bajo la barra de estado y por encima de la barra de inicio. */
    :root { --vl-st: env(safe-area-inset-top, 0px); --vl-sb: env(safe-area-inset-bottom, 0px);
      /* Alto útil: la pantalla sin la barra de estado ni la de inicio. Lo usan las pantallas que se ajustan al alto
         (onboarding, hojas de reflexión): ver ALTO_UTIL en scripts/sync-web.mjs. */
      --vl-alto: calc(100vh - var(--vl-st) - var(--vl-sb)); }
    @supports (height: 100dvh) { :root { --vl-alto: calc(100dvh - var(--vl-st) - var(--vl-sb)); } }
    #root .vl-app { padding-top: var(--vl-st); padding-bottom: var(--vl-sb); }

    /* Retoques para el móvil (la web los da por buenos en un ordenador):
       · Formación: «Formación · Descubre…» y «Curso 1» van uno debajo del otro, no apretados en dos columnas. */
    @media (max-width: 767px) {
      .vl-app .vl-ancho[style*="grid-template-columns: repeat(2, 1fr)"] { grid-template-columns: minmax(0, 1fr) !important; gap: 16px !important; }
    }
    /* · Pestañas que se deslizan (Mi cuenta: Mi perfil, Configuración, Mis resultados, Mis notas, Pagos…): sin
         barra de scroll, con un fundido a la derecha que avisa de que hay más y sin cortar la última. */
    .vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"] {
      scrollbar-width: none; -webkit-overflow-scrolling: touch; scroll-snap-type: x proximity; scroll-padding: 0 24px;
      -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 36px), transparent);
      mask-image: linear-gradient(to right, #000 calc(100% - 36px), transparent);
    }
    .vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"]::-webkit-scrollbar { display: none; }
    .vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"] > * { flex-shrink: 0; scroll-snap-align: start; }
    .vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"]::after { content: ''; flex: 0 0 28px; }

    /* ── Uso con el dedo (la web está pensada también para ratón) ──
       · Sin retardo ni zoom por doble toque, sin el menú de «copiar enlace» al mantener pulsado un botón y sin
         seleccionar el texto de botones y pestañas al tocarlos. El texto de las páginas sí se puede seleccionar. */
    .vl-app a, .vl-app button, .vl-app label, .vl-app summary, .vl-app [role="button"] { touch-action: manipulation; -webkit-touch-callout: none; }
    .vl-app button, .vl-app nav, .vl-app [data-tab] { -webkit-user-select: none; user-select: none; }
    /* · En pantallas táctiles el «hover» se queda pegado tras tocar: el botón no se queda levantado ni invertido;
         solo se hunde mientras se pulsa. */
    @media (hover: none) {
      .vl-app button:not(:disabled):hover { transform: none; }
      .vl-app button:not(:disabled):active { transform: scale(0.975); }
    }
    /* · Sin barras de scroll (en el móvil ocupan sitio y no se usan). */
    @media (pointer: coarse) {
      html { scrollbar-width: none; }
      html::-webkit-scrollbar, .vl-app ::-webkit-scrollbar { display: none; }
    }

    /* ── Espacio en el móvil ── */
    @media (max-width: 767px) {
      /* · Cabecera (logo y cuenta): una franja de 44 px pegada a la barra de estado, con el logo y la cuenta
           alineados al mismo margen que las tarjetas. La página empieza justo debajo: en Hoy, la semana queda a
           4 px de la cabecera (la web la sube 16 px; aquí ya no hay hueco que recuperar). */
      #root .vl-app { --vl-pad: 16px; }
      #root .vl-app .vl-header { padding: 2px var(--vl-pad) 2px !important; min-height: 44px; gap: 10px !important; }
      #root .vl-app .vl-header .vl-logo { width: 32px; height: 32px; }
      #root .vl-app .vl-header .vl-mi-cuenta { padding: 3px !important; }
      #root .vl-app .vl-main { padding-top: 12px !important; }
      #root .vl-app .vl-hoy-arriba > :nth-child(2) { margin-top: -8px !important; }
      html { scroll-padding-top: calc(12px + var(--vl-st)); }
      /* · Onboarding: menos aire arriba y abajo de cada paso, para que quepa entero con su botón a la vista. */
      #root .vl-app .vl-onb-paso { padding-top: 8px !important; padding-bottom: 8px !important; }
      #root .vl-app div:has(> .vl-onb-paso) { padding-top: 0 !important; padding-bottom: 8px !important; }
      /* · Recorrido de primer uso: la tarjeta que explica cada paso respeta la barra de estado y la de inicio. */
      .vl-guia-tarjeta[style*="top: 16px"] { top: calc(12px + var(--vl-st)) !important; }
      .vl-guia-tarjeta[style*="bottom: 16px"] { bottom: calc(12px + var(--vl-sb)) !important; }
      /* · Ventanas centradas (añadir persona, lista de hábitos…): nunca más altas que la pantalla útil; si no
           caben, se desliza por dentro, sin arrastrar la página de detrás. */
      .vl-app [style*="position: fixed"][style*="translate(-50%, -50%)"] {
        max-height: calc(100dvh - var(--vl-st) - var(--vl-sb) - 24px) !important;
        overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
      }
      /* · Capas a pantalla completa con scroll (certificado, ampliar una imagen…): el scroll se queda dentro. */
      .vl-app [style*="position: fixed"][style*="overflow-y: auto"] { overscroll-behavior: contain; }
      /* · Botón de cerrar de esas capas: por debajo de la barra de estado, no detrás de ella. */
      .vl-app [style*="position: fixed"][style*="top: 12px"] { top: calc(12px + var(--vl-st)) !important; }
    }
    /* · Barra de pestañas en móviles estrechos (iPhone SE, mini): las pestañas se reparten el ancho y la barra
         nunca se sale de la pantalla. */
    @media (max-width: 400px) {
      .vl-app nav > div:has(> [data-tab]) { max-width: calc(100vw - 20px); gap: 2px !important; }
      .vl-app nav [data-tab] { min-width: 0 !important; flex: 1 1 auto; padding-left: 10px !important; padding-right: 10px !important; white-space: nowrap; }
    }
  `;
  document.head.appendChild(estilo);
}

let ruta = rutaGuardada() ?? `/${idiomaGuardado()}/app`;
if (typeof window !== 'undefined') window.__vlRuta = () => ruta;

export const rutaAlCargar = ruta;
/** El idioma con el que se cargó el código (el de los datos calculados al cargar). */
export const idiomaAlCargar = ruta.split('/')[1] || 'es';

export function ponerRuta(nueva: string) {
  ruta = nueva;
}

/** Antes de recargar el portal: volver a la misma pantalla. */
export function recordarRuta(nueva: string) {
  try {
    sessionStorage.setItem(CLAVE_RUTA, nueva);
  } catch {
    /* sin almacenamiento */
  }
}
