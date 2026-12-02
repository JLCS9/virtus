// PROPIO DE LA APP. Los textos de «los retos de tu temperamento» (bienvenida) en el idioma del portal.
import es from '../data/retosTemperamento.json';
import en from './retosTemperamento.en.json';
import fr from './retosTemperamento.fr.json';
import { perezoso } from '../i18n';
import { idiomaApp } from './idioma.js';

const POR_IDIOMA = { es, en, fr };
export default perezoso(() => POR_IDIOMA[idiomaApp()] ?? es);
