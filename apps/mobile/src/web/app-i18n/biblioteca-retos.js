// PROPIO DE LA APP. La biblioteca de retos en el idioma del portal (inglés y francés, de
// scripts/retos-idiomas.py; español y ruso, la de la web). Mismos ids en todas.
import es from '../data/biblioteca-retos.json';
import en from './biblioteca-retos.en.json';
import fr from './biblioteca-retos.fr.json';
import { perezoso } from '../i18n';
import { idiomaApp } from './idioma.js';

const POR_IDIOMA = { es, en, fr };
export default perezoso(() => POR_IDIOMA[idiomaApp()] ?? es);
