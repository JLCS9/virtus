// Idioma de las pantallas nativas (login, sin acceso) y de los avisos.
// Una cuenta, un idioma: el de profiles.locale (lo fija el alta, entre por donde entre). Antes de entrar, o si la
// cuenta aún no tiene, se usa el del móvil. Se recuerda en el dispositivo para arrancar ya en ese idioma.
import AsyncStorage from '@react-native-async-storage/async-storage';

import { supabase } from '@/lib/supabase';

export const IDIOMAS = ['es', 'en', 'fr', 'ru'] as const;
export type Idioma = (typeof IDIOMAS)[number];
const CLAVE = 'vl-idioma-cuenta';

export const idiomaValido = (v: unknown): Idioma | null => (IDIOMAS.includes(v as Idioma) ? (v as Idioma) : null);

export function idiomaDelMovil(): Idioma {
  try {
    return idiomaValido(Intl.DateTimeFormat().resolvedOptions().locale.slice(0, 2).toLowerCase()) ?? 'es';
  } catch {
    return 'es';
  }
}

let actual: Idioma | null = null;

/** El idioma en curso (sin esperar): el recordado de la cuenta o el del móvil. */
export const idiomaActual = (): Idioma => actual ?? idiomaDelMovil();

/** Al arrancar: el idioma de la cuenta recordado en el dispositivo, si lo hay. */
export async function cargarIdioma(): Promise<Idioma> {
  actual = idiomaValido(await AsyncStorage.getItem(CLAVE).catch(() => null));
  return idiomaActual();
}

export async function recordarIdioma(idioma: string) {
  const v = idiomaValido(idioma);
  if (!v || v === actual) return;
  actual = v;
  await AsyncStorage.setItem(CLAVE, v).catch(() => {});
}

/** Al cerrar sesión: otra cuenta puede tener otro idioma. */
export async function olvidarIdioma() {
  actual = null;
  await AsyncStorage.removeItem(CLAVE).catch(() => {});
}

/** El idioma de la cuenta (profiles.locale) · null si no tiene · undefined si no se pudo leer. */
export async function idiomaDeLaCuenta(userId: string): Promise<Idioma | null | undefined> {
  if (!supabase) return undefined;
  const { data, error } = await supabase.from('profiles').select('locale').eq('id', userId).maybeSingle();
  if (error) return undefined;
  const v = idiomaValido(data?.locale);
  if (v) await recordarIdioma(v);
  return v;
}
