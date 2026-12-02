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
