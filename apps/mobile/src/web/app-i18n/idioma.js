// PROPIO DE LA APP. Idioma en el que corre el portal dentro de la app: el de la ruta (/en/app…), que el guardia
// del portal fija con el idioma de la cuenta (profiles.locale). Se recuerda en el dispositivo para que los datos
// que se calculan al cargar (retos, citas…) nazcan ya en ese idioma (ver src/portal/PortalWeb.tsx).
export const IDIOMAS = ['es', 'en', 'fr', 'ru'];
const CLAVE = 'vl-app-idioma';

const valido = (i) => (IDIOMAS.includes(i) ? i : null);
const deRuta = () => {
  try {
    return valido(String(window.__vlRuta?.() ?? '').split('/')[1]);
  } catch {
    return null;
  }
};

/** Idioma recordado en el dispositivo ('es' si no hay). */
export function idiomaGuardado() {
  try {
    return valido(globalThis.localStorage?.getItem(CLAVE)) ?? 'es';
  } catch {
    return 'es';
  }
}

export function recordarIdioma(idioma) {
  try {
    if (valido(idioma)) globalThis.localStorage?.setItem(CLAVE, idioma);
  } catch {
    /* sin almacenamiento: se queda en memoria */
  }
}

/** El idioma en curso: el de la ruta del portal o, antes de que haya ruta, el recordado. */
export const idiomaApp = () => deRuta() ?? idiomaGuardado();
