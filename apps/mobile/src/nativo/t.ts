// Textos de la web: los mismos diccionarios (src/i18n/{es,en,fr,ru}.js) con el mismo `t('a.b.c', {n})`, en el
// idioma de la cuenta (o del móvil antes de entrar). Lo que falta en un idioma cae al español, como en la web.
import en from '@/web/i18n/en.js';
import es from '@/web/i18n/es.js';
import fr from '@/web/i18n/fr.js';
import ru from '@/web/i18n/ru.js';

import { idiomaActual } from './idioma';

type Dict = Record<string, unknown>;
const DICTS: Record<string, Dict> = { es, en, fr, ru };

const buscar = (dict: Dict, clave: string) =>
  clave.split('.').reduce<unknown>((o, k) => (o && typeof o === 'object' ? (o as Dict)[k] : undefined), dict);

export function t(clave: string, vars?: Record<string, string | number>): any {
  const valor = buscar(DICTS[idiomaActual()] ?? es, clave) ?? buscar(es, clave);
  if (typeof valor === 'string' && vars) return valor.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`));
  return valor ?? clave;
}

// Textos propios de las pantallas nativas (no existen en la web).
const PROPIOS: Record<string, Record<string, string>> = {
  es: {
    'sin_acceso.eyebrow': 'Tu cuenta',
    'sin_acceso.titulo': 'Tu acceso a la app aún no está activo',
    'sin_acceso.texto': 'Mientras tanto, puedes ver tu resultado del test de temperamento en la web.',
    'sin_acceso.ver': 'Ver mi resultado',
    'sin_acceso.salir': 'Salir',
    'sin_acceso.reintentar': 'Volver a comprobar',
  },
  en: {
    'sin_acceso.eyebrow': 'Your account',
    'sin_acceso.titulo': 'Your access to the app is not active yet',
    'sin_acceso.texto': 'In the meantime, you can see your temperament test result on the website.',
    'sin_acceso.ver': 'See my result',
    'sin_acceso.salir': 'Sign out',
    'sin_acceso.reintentar': 'Check again',
  },
  fr: {
    'sin_acceso.eyebrow': 'Votre compte',
    'sin_acceso.titulo': "Votre accès à l'app n'est pas encore actif",
    'sin_acceso.texto': 'En attendant, vous pouvez voir le résultat de votre test de tempérament sur le site.',
    'sin_acceso.ver': 'Voir mon résultat',
    'sin_acceso.salir': 'Se déconnecter',
    'sin_acceso.reintentar': 'Vérifier à nouveau',
  },
};

export const tApp = (clave: string): string => PROPIOS[idiomaActual()]?.[clave] ?? PROPIOS.es[clave] ?? clave;
