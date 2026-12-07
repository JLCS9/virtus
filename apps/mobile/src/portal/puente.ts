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
    #root .vl-app { padding-top: env(safe-area-inset-top, 0px); padding-bottom: env(safe-area-inset-bottom, 0px); }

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
