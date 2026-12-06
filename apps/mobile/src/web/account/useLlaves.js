// Las llaves de acceso de la cuenta (mis_accesos(), ver lib/accesos.js), con caché: AppShell, Formación y los
// paneles las comparten (una sola petición). → { productos: string[] | null, hasta, listo }.
// productos es null mientras carga o si no se pudieron leer.
import { supabase } from './supabase';
import { useDatos } from './useDatos';

async function leerLlaves() {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('mis_accesos');
  if (error) return null;
  return Array.isArray(data) ? data : [];
}

// hasta: { producto → 'AAAA-MM-DD' | null } (null = sin fecha de fin). Si una llave está dos veces, la fecha más lejana.
export function useLlaves(userId) {
  const { datos, listo } = useDatos(userId ? `accesos:${userId}` : null, leerLlaves);
  const productos = datos ? datos.map((f) => f.producto) : null;
  const hasta = {};
  for (const f of datos || []) {
    const prev = hasta[f.producto];
    hasta[f.producto] = prev === null || f.hasta === null || f.hasta === undefined ? null : (prev && prev > f.hasta ? prev : f.hasta);
  }
  return { productos, hasta, listo };
}
