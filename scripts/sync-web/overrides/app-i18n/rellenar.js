// PROPIO DE LA APP. Completa un diccionario de la web con los textos de la app: solo añade lo que falta (lo que la
// web ya tiene traducido manda). Lo usan i18n/{es,en,fr}.js (sync-web.mjs les añade la llamada al copiarlos).
const esObjeto = (v) => v && typeof v === 'object' && !Array.isArray(v);

export function rellenar(base, ...extras) {
  const fuera = { ...base };
  for (const extra of extras) {
    for (const [k, v] of Object.entries(extra ?? {})) {
      if (esObjeto(v) && esObjeto(fuera[k])) fuera[k] = rellenar(fuera[k], v);
      else if (fuera[k] === undefined) fuera[k] = v;
    }
  }
  return fuera;
}
