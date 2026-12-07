// PROPIO DE LA APP. Los pocos textos que la app cambia a propósito respecto a la web (aquí manda la app).
// Cada clave es la ruta del texto en el diccionario (los números son posiciones de una lista).
// Lo aplica scripts/sync-web.mjs al final de i18n/{es,en,fr,ru}.js.
const AJUSTES = {
  es: {
    'portal.bienvenida.virtud.rotulo': 'Tu virtud desafío',
    'portal.bienvenida.magna.pasos.1.texto': 'Citas y contenido para descubrir las virtudes.',
  },
  en: {
    'portal.bienvenida.virtud.rotulo': 'Your challenge virtue',
    'portal.bienvenida.magna.pasos.1.texto': 'Quotes and content to discover the virtues.',
  },
  fr: {
    'portal.bienvenida.virtud.rotulo': 'Votre vertu-défi',
    'portal.bienvenida.magna.pasos.1.texto': 'Des citations et du contenu pour découvrir les vertus.',
  },
  ru: {
    'portal.bienvenida.virtud.rotulo': 'Ваша добродетель-вызов',
    'portal.bienvenida.magna.pasos.1.texto': 'Цитаты и материалы, чтобы открыть добродетели.',
  },
};

const copia = (v) => (Array.isArray(v) ? [...v] : { ...v });

export function ajustar(diccionario, idioma) {
  const fuera = { ...diccionario };
  for (const [ruta, valor] of Object.entries(AJUSTES[idioma] ?? {})) {
    const partes = ruta.split('.');
    let nodo = fuera;
    let existe = true;
    for (const parte of partes.slice(0, -1)) {
      if (nodo[parte] == null || typeof nodo[parte] !== 'object') { existe = false; break; }
      nodo = nodo[parte] = copia(nodo[parte]);
    }
    // Si la web quita ese texto, el ajuste ya no pinta nada: se deja pasar sin romper.
    if (existe) nodo[partes[partes.length - 1]] = valor;
  }
  return fuera;
}
