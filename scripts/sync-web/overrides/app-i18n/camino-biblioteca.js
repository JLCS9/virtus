// PROPIO DE LA APP. La biblioteca antigua del Camino (de ella salen las citas del día y los números de los
// hábitos) con las citas traducidas (citas.json). Lo demás, como en la web.
import es from '../data/camino-biblioteca.json';
import citas from './citas.json';
import { perezoso } from '../i18n';
import { idiomaApp } from './idioma.js';

const cache = {};
function enIdioma(idioma) {
  if (idioma === 'es' || idioma === 'ru') return es;
  cache[idioma] ??= {
    ...es,
    citas: es.citas.map((c) => ({ ...c, ...(citas[c.id]?.[idioma] ?? {}) })),
  };
  return cache[idioma];
}

export default perezoso(() => enIdioma(idiomaApp()));
