// PROPIO DE LA APP. Textos que la web escribe directamente en español dentro de algunas pantallas (la bienvenida,
// el historial…). Al copiar la web, sync-web.mjs envuelve cada uno que esté en frases.json con __tx('…') (o
// __txp('… {} …', [valores]) si lleva valores dentro). Lo que no está en la tabla se queda como está.
import frases from './frases.json';
import { idiomaApp } from './idioma.js';

export function __tx(texto) {
  const idioma = idiomaApp();
  if (idioma === 'es') return texto;
  return frases[texto]?.[idioma] ?? texto;
}

export function __txp(plantilla, valores) {
  let i = 0;
  return __tx(plantilla).replace(/\{\}/g, () => String(valores[i++] ?? ''));
}
