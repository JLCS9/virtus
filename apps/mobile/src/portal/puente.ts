// Lo primero que se carga en el portal (antes que el código de la web): la ruta en curso que el código de la web
// lee como si fuera la URL del navegador (`window.__vlRuta()`, ver scripts/sync-web.mjs). Así el idioma
// (`idiomaActual()`) se sabe desde el primer momento, también en lo que se calcula al cargar.
import { propsAlCargar } from './almacen'; // antes que nada: lo de abajo ya lee del almacenamiento
import { idiomaGuardado } from '../web/app-i18n/idioma.js';

const CLAVE_RUTA = 'vl-app-ruta';

declare global {
  interface Window {
    __vlRuta?: () => string;
    __vlBusqueda?: () => string;
    __vlTeclado?: () => number;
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
    /* En el móvil la vista web coloca la raíz como una fila flexible: sin un ancho expreso, una pantalla con poco
       contenido (una espera, «¡Bien hecho!», un paso del onboarding) se encogía al ancho de su texto y quedaba
       pegada a la izquierda en vez de centrada. Todo el marco ocupa siempre el ancho de la pantalla. */
    html, body, #root { width: 100%; }
    #root > *, #root :has(> .vl-app), #root .vl-app { width: 100%; min-width: 100%; max-width: 100%; box-sizing: border-box; flex: 1 1 100%; }
    :root { --vl-teclado: 0px; }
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
    /* · Pestañas de Mi cuenta (Mi perfil, Configuración, Mis resultados, Mis notas, Pagos): una fila de pastillas
         que se desliza con el dedo, sin imanes ni saltos. Todas con la misma letra (la activa no cambia de ancho y
         la fila no se mueve al elegirla); la activa se marca con la pastilla dorada del menú. Sin barra de scroll,
         con un fundido a la derecha que avisa de que hay más y sin cortar la última. */
    .vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"] {
      scrollbar-width: none; -webkit-overflow-scrolling: touch; overscroll-behavior-x: contain; touch-action: pan-x;
      gap: 8px !important; border-bottom: none !important; padding: 2px 0 4px; margin-bottom: 16px !important;
      -webkit-mask-image: linear-gradient(to right, #000 calc(100% - 36px), transparent);
      mask-image: linear-gradient(to right, #000 calc(100% - 36px), transparent);
    }
    .vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"]::-webkit-scrollbar { display: none; }
    .vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"] > button {
      flex-shrink: 0; margin-bottom: 0 !important; min-height: 40px; padding: 0 16px !important; border-radius: 999px !important;
      border: 1px solid var(--vl-linea, #D8D2C2) !important; font-size: 14px !important; font-weight: 600 !important;
      color: var(--vl-suave, #6B6B6B) !important; transition: background-color 160ms ease, color 160ms ease !important;
    }
    .vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"] > button[style*="font-weight: 700"] { background: rgba(165,139,38,0.2) !important; border-color: transparent !important; color: var(--vl-navy, #1B2A4A) !important; }
    html.vl-oscuro .vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"] > button { border-color: rgba(255,255,255,0.16) !important; color: rgba(255,255,255,0.66) !important; }
    html.vl-oscuro .vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"] > button[style*="font-weight: 700"] { background: rgba(201,171,66,0.24) !important; border-color: transparent !important; color: #fff !important; }
    .vl-app [style*="overflow-x: auto"][style*="border-bottom: 2px solid"]::after { content: ''; flex: 0 0 28px; }
    /* · Campos de texto: nunca más anchos que la pantalla y con letra de 16 px como mínimo (con menos, iOS acerca
         la página al tocar el campo y todo queda desplazado hacia un lado). */
    @media (max-width: 767px) {
      #root .vl-app :is(input:not([type="checkbox"]):not([type="radio"]):not([type="range"]), textarea, select) { font-size: max(16px, 1em) !important; max-width: 100%; min-width: 0; box-sizing: border-box; }
    }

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
      /* Lo que se toca y es un enlace (tarjetas, filas, virtudes) también responde al dedo. */
      .vl-app a[href]:active { opacity: 0.72; }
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
      /* · Hoja de reflexión: los botones (profundizar, enviar) van dentro de la página, justo después de lo escrito,
           y bajan con el texto. Nunca flotan sobre él ni dependen de dónde esté el teclado. */
      #root .vl-app div:has(> div > [data-guia="hoja-botones"]) {
        position: static !important; padding: 14px 0 0 !important; background: none !important; pointer-events: auto !important;
      }
      #root .vl-app [data-guia="hoja-botones"] { scroll-margin-bottom: 16px; }
      /* · Onboarding: menos aire arriba y abajo de cada paso, para que quepa entero con su botón a la vista. */
      #root .vl-app .vl-onb-paso { padding-top: 8px !important; padding-bottom: 8px !important; }
      #root .vl-app div:has(> .vl-onb-paso) { padding-top: 0 !important; padding-bottom: 8px !important; }
      /* · Recorrido de primer uso: la tarjeta que explica cada paso respeta la barra de estado y la de inicio. */
      .vl-guia-tarjeta[style*="top: 16px"] { top: calc(12px + var(--vl-st)) !important; }
      .vl-guia-tarjeta[style*="bottom: 16px"] { bottom: calc(12px + var(--vl-sb)) !important; }
      /* · Ventanas centradas (añadir persona, lista de hábitos, hábito nuevo…): se centran en la pantalla útil (bajo
           la barra de estado y por encima de la barra de inicio o del teclado) y nunca son más altas que ella; si no
           caben, se desliza por dentro, sin arrastrar la página de detrás. */
      .vl-app [style*="position: fixed"][style*="translate(-50%, -50%)"] {
        transform: none !important; left: 0 !important; right: 0 !important; margin: auto !important;
        top: calc(var(--vl-st) + 12px) !important; bottom: calc(max(var(--vl-sb), var(--vl-teclado)) + 12px) !important;
        height: fit-content; max-width: calc(100vw - 24px);
        max-height: calc(100dvh - var(--vl-st) - max(var(--vl-sb), var(--vl-teclado)) - 24px) !important;
        overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
      }
      /* · «Nuevo hábito» abierto desde la lista de hábitos (Editar): por encima de ella, con su velo. En la web
           las dos ventanas tienen la misma capa y la nueva quedaba detrás de la lista. */
      .vl-app [role="dialog"][aria-labelledby="vl-habito-nuevo"] { z-index: 921 !important; }
      .vl-app div:has(+ [role="dialog"][aria-labelledby="vl-habito-nuevo"]) { z-index: 920 !important; }
      /* · Capas a pantalla completa con scroll (certificado, ampliar una imagen…): el scroll se queda dentro. */
      .vl-app [style*="position: fixed"][style*="overflow-y: auto"] { overscroll-behavior: contain; }
      /* · Botón de cerrar de esas capas: por debajo de la barra de estado, no detrás de ella. */
      .vl-app [style*="position: fixed"][style*="top: 12px"] { top: calc(12px + var(--vl-st)) !important; }
    }
    /* · Menú de abajo: una píldora redondeada que flota pegada al borde inferior, sobre un fundido con el color de
         la página (el contenido se apaga detrás y el menú se hace uno con el final de la pantalla). Las pestañas
         se reparten el ancho por igual, sea cual sea su número y el tamaño del móvil. La pestaña en curso se marca
         con una pastilla dorada tras el icono (la de la web se mide en píxeles y se descuadra). Con el teclado
         abierto, el menú se quita de en medio. */
    @media (max-width: 767px) {
      #root .vl-app { --vl-menu-abajo: max(10px, calc(var(--vl-sb) - 14px)); }
      #root .vl-app nav:has([data-tab]) { bottom: var(--vl-menu-abajo) !important; gap: 8px !important; padding: 0 14px; box-sizing: border-box; }
      #root .vl-app nav:has([data-tab])::before {
        content: ''; position: absolute; z-index: -1; left: 0; right: 0; top: -22px; bottom: calc(-1 * var(--vl-menu-abajo)); pointer-events: none;
        background: linear-gradient(to bottom, rgba(244,241,234,0), var(--vl-beige, #F4F1EA) 62%);
      }
      html.vl-oscuro #root .vl-app nav:has([data-tab])::before { background: linear-gradient(to bottom, rgba(10,10,10,0), #0A0A0A 62%); }
      #root .vl-app nav > div:has(> [data-tab]) {
        width: 100%; max-width: 440px; box-sizing: border-box; border-radius: 30px !important; gap: 0 !important; padding: 6px !important;
      }
      #root .vl-app nav > div:has(> [data-tab]) > span[aria-hidden] { display: none !important; }
      #root .vl-app nav [data-tab] {
        flex: 1 1 0; min-width: 0 !important; padding: 6px 2px 5px !important; gap: 3px !important; border-radius: 24px !important;
        font-size: 11px !important; line-height: 1.2; letter-spacing: 0 !important; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
      }
      #root .vl-app nav [data-tab] svg { position: relative; z-index: 1; flex: none; }
      /* La pestaña en la que se está: icono y texto destacados juntos, dentro de la misma pastilla dorada. */
      #root .vl-app nav [data-tab][aria-current="page"] { background: rgba(165,139,38,0.2) !important; color: var(--vl-navy, #1B2A4A) !important; font-weight: 700 !important; }
      html.vl-oscuro #root .vl-app nav [data-tab][aria-current="page"] { background: rgba(201,171,66,0.24) !important; color: #fff !important; }
      /* El final de cada página deja sitio al menú (su alto + lo que flota + un respiro). */
      #root .vl-app:has(nav [data-tab]) { padding-bottom: calc(78px + var(--vl-menu-abajo)) !important; }
      /* La web ya deja su propio hueco para el menú en la caja de fuera (HUECO_BARRA): sumado al de arriba, al
         final de cada página (bajo las virtudes de Hoy, por ejemplo) quedaba un espacio vacío de más. */
      #root div:has(> .vl-app) { padding-bottom: 0 !important; }
      /* Android: el menú flota por encima de la barra de navegación del sistema entera (la de tres botones es
         más alta que la raya de inicio del iPhone, donde el menú puede bajar un poco dentro de la zona segura). */
      html.vl-android #root .vl-app { --vl-menu-abajo: calc(var(--vl-sb) + 8px); }
      html.vl-con-teclado #root .vl-app nav:has([data-tab]) { display: none !important; }
    }

    /* ── Una sola animación de carga, siempre en el centro de la pantalla ──
       La web pone sus tres puntos en el centro de cada hueco (la página, cada tarjeta): en el móvil se veían a
       distintas alturas y saltando de una a otra al cambiar de pantalla. Aquí los de la web no se pintan (su hueco
       sí se respeta, para que la página no salte) y la app enseña los suyos, fijos en el centro, mientras haya
       algo cargando a la vista. */
    .vl-carga { visibility: hidden !important; }
    @keyframes vl-app-carga { 0%, 80%, 100% { opacity: .25; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-6px); } }
    #vl-app-carga { position: fixed; left: 50%; top: 50%; transform: translate(-50%, -50%); z-index: 2000; display: flex; gap: 8px;
      color: var(--vl-navy, #1B2A4A); pointer-events: none; opacity: 0; transition: opacity 160ms ease; }
    #vl-app-carga[data-visible="true"] { opacity: 1; }
    #vl-app-carga i { width: 10px; height: 10px; border-radius: 50%; background: currentColor; animation: vl-app-carga 1.2s ease-in-out infinite; }
    #vl-app-carga i:nth-child(2) { animation-delay: .15s; }
    #vl-app-carga i:nth-child(3) { animation-delay: .3s; }
    html.vl-oscuro #vl-app-carga { color: #E9E4D6; }
    /* Con una ventana de la app encima (el dato que falta), la animación no se pinta sobre ella. */
    body:has(.vl-dato) #vl-app-carga { display: none; }
    @media (prefers-reduced-motion: reduce) { #vl-app-carga i { animation: none; opacity: .6; } }
    /* Cada pantalla entra con un fundido corto, sin desplazarse: el cambio de página se ve limpio. */
    @keyframes vl-app-entra { from { opacity: 0; } to { opacity: 1; } }
    @media (max-width: 767px) {
      #root .vl-app .vl-main { animation: vl-app-entra 200ms ease both !important; }
    }
    /* Arrastrar la pantalla de lado cambia de pestaña (deslizarEntrePestanas en PortalWeb): el navegador se queda
       con el desplazamiento vertical y deja el horizontal al gesto, que así responde desde el primer píxel. */
    @media (max-width: 767px) { #root .vl-app .vl-main { touch-action: pan-y; } }
    @media (prefers-reduced-motion: reduce) { #root .vl-app .vl-main { animation: none !important; } }
    /* Modo oscuro: una casilla marcada (relleno azul marino, que en oscuro pasa a blanco) lleva el tic en blanco
       y no se veía; va en negro. Solo las casillas pequeñas: los paneles grandes siguen con su contenido claro. */
    html.vl-oscuro .vl-app span[style*="background: var(--vl-navy"] > svg > [stroke="#fff"] { stroke: #0A0A0A; }
    /* · el aro de «hoy» alrededor de una casilla llevaba un cerco blanco: en oscuro, del color de la tarjeta;
       · el punto de los días que no tocan era azul marino sobre negro: en oscuro, gris claro. */
    html.vl-oscuro .vl-app span[style*="box-shadow: rgb(255, 255, 255) 0px 0px 0px 2px"] { box-shadow: 0 0 0 2px #141414, 0 0 0 4px #C9AB42 !important; }
    html.vl-oscuro .vl-app span[style*="background: rgba(27, 42, 74, 0.22)"] { background: rgba(255, 255, 255, 0.28) !important; }

    /* ── Onboarding en el móvil: cada paso, en una pantalla ── */
    @media (max-width: 767px) {
      /* · Tamaños de móvil: el héroe (temperamento, virtud) y la lectura, más contenidos. */
      #root .vl-app .vl-onb-paso h2 { margin-top: 6px !important; margin-bottom: 10px !important; }
      #root .vl-app .vl-onb-paso > p { font-size: 16px !important; line-height: 1.45 !important; }
      #root .vl-app .vl-onb-paso > p[style*="margin-top: 18px"] { margin-top: 10px !important; }
      /* · Tu temperamento: los puntos fuertes y «lo que te cuesta» se deslizan con el dedo (se ve asomar la
           segunda tarjeta), en vez de ir una debajo de otra. */
      #root .vl-app .vl-onb-rejilla {
        display: flex !important; align-items: stretch; gap: 10px !important; overflow-x: auto; overscroll-behavior-x: contain;
        scroll-snap-type: x mandatory; -webkit-overflow-scrolling: touch; scrollbar-width: none;
        width: auto !important; max-width: none !important; box-sizing: border-box;
        margin-left: calc(-1 * var(--vl-pad)) !important; margin-right: calc(-1 * var(--vl-pad)) !important;
        padding: 2px var(--vl-pad) 8px; scroll-padding: 0 var(--vl-pad);
      }
      #root .vl-app .vl-onb-rejilla::-webkit-scrollbar { display: none; }
      #root .vl-app .vl-onb-rejilla > * { flex: 0 0 86%; box-sizing: border-box; scroll-snap-align: start; padding: 14px 16px !important; animation: none !important; }
      #root .vl-app .vl-onb-rejilla > * > div:first-child { margin-bottom: 8px !important; }
      #root .vl-app .vl-onb-rejilla ul { gap: 4px !important; }
      #root .vl-app .vl-onb-rejilla li { font-size: 16px !important; line-height: 1.35 !important; }
      /* · Botones del onboarding: a lo ancho, cómodos para el pulgar, sin comerse media pantalla. */
      #root .vl-app .vl-onb-paso .vl-onb-cta, #root .vl-app .vl-onb-paso button.vl-onb-opcion:not(.vl-onb-tarjeta):not([aria-pressed]) { font-size: 17px !important; padding: 14px 22px !important; }
      /* · Cómo te acompaña Magna: filas más compactas. */
      #root .vl-app .vl-onb-paso ol.vl-onb-serie { padding: 4px 18px !important; }
      #root .vl-app .vl-onb-paso ol.vl-onb-serie > li { gap: 14px !important; padding: 14px 0 !important; }
      #root .vl-app .vl-onb-paso ol.vl-onb-serie > li > span { width: 48px !important; height: 48px !important; }
      #root .vl-app .vl-onb-paso ol.vl-onb-serie > li > span svg { width: 24px; height: 24px; }
      #root .vl-app .vl-onb-paso ol.vl-onb-serie > li > div > div:first-child { font-size: 21px !important; }
      #root .vl-app .vl-onb-paso ol.vl-onb-serie > li > div > div:last-child { font-size: 16px !important; line-height: 1.4 !important; }
    }

    /* ── Los tests, dentro de la app ── */
    .vl-test { position: relative; min-height: var(--vl-alto); }
    #root .vl-test { padding-bottom: var(--vl-sb); }
    /* Las cajas del resultado completo venían con esquinas en pico (estilo de la web pública): aquí, redondeadas
       como las tarjetas del resto de la app. Vale para cualquier caja con borde o vídeo sin radio propio. */
    #root .vl-test div[style*="border: 1px solid"]:not([style*="border-radius"]) { border-radius: 20px; }
    #root .vl-test .vl-vimeo-wrap { border-radius: 20px; overflow: hidden; }
    #root .vl-test :is(a, button)[style*="border-radius: 2px"], #root .vl-test :is(a, button)[style*="border-radius: 4px"] { border-radius: 999px !important; }
    #root .vl-test :is(input, textarea)[style*="border-radius: 2px"] { border-radius: 12px !important; }
    /* Los tests y el resultado, en modo oscuro (sus colores ya son variables: ver temaApp en scripts/sync-web.mjs).
       Quedan dos cosas escritas a mano: el resplandor blanco del fondo y las láminas pensadas para fondo blanco
       (se funden con «multiply»), que en oscuro van sobre su propia tarjeta blanca. */
    html.vl-oscuro .vl-test [style*="radial-gradient(1100px 520px"] { background: #0A0A0A !important; }
    html.vl-oscuro .vl-test img[style*="mix-blend-mode: multiply"], html.vl-oscuro .vl-test img[src*="HRW-"] { mix-blend-mode: normal !important; background: #fff; border-radius: 16px; padding: 10px; box-sizing: border-box; }
    .vl-test-salir { position: fixed; top: calc(8px + var(--vl-st)); right: 12px; z-index: 60; width: 40px; height: 40px; padding: 0;
      display: grid; place-items: center; border-radius: 50%; border: 1px solid var(--vl-linea, rgba(27,42,74,0.12));
      background: var(--vl-cristal, rgba(255,255,255,0.86)); color: var(--vl-navy, #1B2A4A); cursor: pointer;
      -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); }
  `;
  document.head.appendChild(estilo);
  // Aspecto por defecto de la app: oscuro, salvo que se haya elegido «claro» (ver PARCHES en scripts/sync-web.mjs).
  // Se pone ya, antes de que pinte el portal, para que no haya un destello en claro al abrir.
  try {
    if (localStorage.getItem('vl-reflexion-tema') !== 'claro') document.documentElement.classList.add('vl-oscuro');
  } catch { /* sin almacenamiento: lo pone el portal al montarse */ }

  // La animación de carga de la app (ver el CSS de arriba): visible mientras el portal aún no ha pintado nada o
  // haya en pantalla algún hueco de carga de la web (`.vl-carga`).
  const carga = document.createElement('div');
  carga.id = 'vl-app-carga';
  carga.setAttribute('aria-hidden', 'true');
  carga.dataset.visible = 'true';
  carga.innerHTML = '<i></i><i></i><i></i>';
  const montar = () => document.body?.appendChild(carga);
  if (document.body) montar();
  else document.addEventListener('DOMContentLoaded', montar);
  const aLaVista = (el: Element) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
  };
  let pendiente = 0;
  const revisar = () => {
    pendiente = 0;
    const raiz = document.getElementById('root');
    const vacio = !raiz || raiz.childElementCount === 0;
    const cargando = vacio || [...document.querySelectorAll('.vl-carga')].some(aLaVista);
    if (carga.dataset.visible !== String(cargando)) carga.dataset.visible = String(cargando);
  };
  const pedirRevision = () => {
    if (!pendiente) pendiente = requestAnimationFrame(revisar);
  };
  const observar = () => new MutationObserver(pedirRevision).observe(document.body, { childList: true, subtree: true });
  if (document.body) observar();
  else document.addEventListener('DOMContentLoaded', observar);
  window.addEventListener('scroll', pedirRevision, { passive: true });
  window.addEventListener('resize', pedirRevision, { passive: true });
}

// El idioma con el que nace el código: el de la cuenta, que el lado nativo ya sabe al abrir el portal (llega
// antes que el código). Antes se partía del recordado en el almacenamiento y, si no coincidía con el de la cuenta,
// se recargaba; donde el almacenamiento no se conserva (Android) eso podía repetirse sin fin.
const IDIOMAS_APP = ['es', 'en', 'fr', 'ru'];
const deLaCuenta = propsAlCargar().idioma;
const idiomaInicial = typeof deLaCuenta === 'string' && IDIOMAS_APP.includes(deLaCuenta) ? deLaCuenta : idiomaGuardado();
// La pantalla en la que estaba: la de antes de recargar o, si la app se cerró hace poco, la que guardó el lado nativo.
const deAntes = propsAlCargar().rutaInicial;
const guardada = rutaGuardada() ?? (typeof deAntes === 'string' ? deAntes : null);
let ruta = guardada?.startsWith(`/${idiomaInicial}/`) ? guardada : `/${idiomaInicial}/app`;
let busqueda = '';
if (typeof window !== 'undefined') {
  window.__vlRuta = () => ruta;
  // Los parámetros de la dirección (`?desde=portal&volver=…`): los del router del portal, no los de la vista web.
  window.__vlBusqueda = () => busqueda;
}

export const rutaAlCargar = ruta;
/** El idioma con el que se cargó el código (el de los datos calculados al cargar). */
export const idiomaAlCargar = ruta.split('/')[1] || 'es';

export function ponerRuta(nueva: string, parametros = '') {
  ruta = nueva;
  busqueda = parametros;
}

/**
 * ¿Ya se recargó la página para ponerla en este idioma? La primera vez dice que no y lo deja anotado donde
 * sobrevive a la recarga (el almacenamiento de la sesión y, por si no se conserva, la dirección de la página).
 */
export function yaRecargadoPara(idioma: string): boolean {
  const CLAVE = 'vl-app-recarga';
  const marca = `#vl-idioma=${idioma}`;
  try {
    if (sessionStorage.getItem(CLAVE) === idioma || window.location.hash === marca) return true;
    sessionStorage.setItem(CLAVE, idioma);
    window.history.replaceState(null, '', marca);
    return false;
  } catch {
    return true; // sin dónde anotarlo no se puede saber: mejor no recargar que recargar sin fin
  }
}

/** Antes de recargar el portal: volver a la misma pantalla. */
export function recordarRuta(nueva: string) {
  try {
    sessionStorage.setItem(CLAVE_RUTA, nueva);
  } catch {
    /* sin almacenamiento */
  }
}
