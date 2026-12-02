// Las llaves de acceso de la cuenta (mis_accesos(), ver lib/accesos.js), con caché: AppShell, Formación y los
// paneles las comparten (una sola petición). → { productos: string[] | null, listo }.
// productos es null mientras carga o si no se pudieron leer.
import { supabase } from './supabase';
import { useDatos } from './useDatos';

async function leerLlaves() {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('mis_accesos');
  if (error) return null;
  return Array.isArray(data) ? data.map((f) => f.producto) : [];
}

export function useLlaves(userId) {
  const { datos, listo } = useDatos(userId ? `accesos:${userId}` : null, leerLlaves);
  return { productos: datos ?? null, listo };
}
