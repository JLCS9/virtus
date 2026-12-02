// Idioma de la cuenta (Álvaro, 30-nov-2026): una cuenta, un idioma. Es `profiles.locale` (lo rellena el alta con el
// idioma del test). El portal solo se ve en ese idioma: si alguien entra por /fr/app con una cuenta en inglés,
// PortalGuard le lleva a /en/app. Sin idioma guardado no se entra: primero se elige (ElegirIdioma en PortalGuard).
// Solo el equipo puede cambiarlo, desde Mi cuenta → Configuración general (Perfil.jsx).
// Si la consulta falla (red), NO se bloquea el portal: se queda en el idioma de la dirección.
import { supabase } from './supabase';
import { idiomaValido } from '../lib/idiomaCuenta.js';

let cache; // { userId, idioma }: se recuerda entre pantallas para no preguntar en cada navegación

/** Idioma de la cuenta: 'es' | 'en' | 'fr' | 'ru' · null si no tiene · 'error' si no se pudo leer. */
export async function idiomaDeLaCuenta(userId) {
  if (cache?.userId === userId) return cache.idioma;
  const { data, error } = await supabase.from('profiles').select('locale').eq('id', userId).maybeSingle();
  if (error) {
    console.warn('[idioma] no se pudo leer el idioma de la cuenta; no se bloquea el portal:', error.message);
    return 'error';
  }
  cache = { userId, idioma: idiomaValido(data?.locale) };
  return cache.idioma;
}

/** Guarda el idioma de la cuenta. Lanza si no se puede guardar. */
export async function guardarIdiomaCuenta(userId, idioma) {
  const valor = idiomaValido(idioma);
  if (!valor) throw new Error('idioma_no_valido');
  const { error } = await supabase.from('profiles').update({ locale: valor }).eq('id', userId);
  if (error) throw error;
  cache = { userId, idioma: valor };
}

/** Lo que se sabe ya, sin preguntar (undefined si aún no se ha comprobado). */
export const idiomaEnMemoria = (userId) => (cache?.userId === userId ? cache.idioma : undefined);

/** Al cerrar sesión o cambiar de cuenta. */
export const olvidarIdioma = () => { cache = undefined; };
