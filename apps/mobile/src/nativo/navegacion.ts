// Enlaces a las páginas públicas de la web (tests, resultados…), en el idioma en curso y con los slugs de cada
// idioma (los de la web, src/i18n/routes.js). En la app se abren en el navegador.
import * as WebBrowser from 'expo-web-browser';

import { pathForLang } from '@/web/i18n/routes.js';

import { idiomaActual } from './idioma';

const SITIO = 'https://virtuousleadership.com';
const web = (ruta: string) => `${SITIO}${pathForLang(ruta, idiomaActual())}`;

export const PAGINA_WEB = {
  get testTemperamento() { return web('/tests/temperamento'); },
  get testCaracter() { return web('/tests/caracter'); },
  get testCorazon() { return web('/tests/corazon-libre'); },
  get resultadoTemperamento() { return web('/tests/temperamento/gracias'); },
  get restablecer() { return web('/restablecer'); },
  get privacidad() { return web('/politica-de-privacidad'); },
};

export const abrirWeb = (url: string) => WebBrowser.openBrowserAsync(url);
