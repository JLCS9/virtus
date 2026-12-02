// Panel de organización con los datos REALES de la cuenta: mi_organizacion() (supabase-migraciones/
// 20261125_mi_organizacion_y_altas.sql) devuelve el árbol de su organización (centros, grupos, personas y su
// progreso, calendario), recortado a lo que le toca ver (director, líder o alumno). Misma forma que los árboles de
// ejemplo (app/organizaciones/datosEjemplo.js), así el panel pinta igual una cuenta real que una de demostración.
//   → { org: { usuario, arbol } | null, listo, recargar }   org null = no está en ninguna organización.
import { supabase } from './supabase';
import { useDatos } from './useDatos';

export function useMiOrganizacion(userId) {
  const { datos, listo, error, recargar } = useDatos(userId ? `organizacion:${userId}` : null, async () => {
    if (!supabase) return null;
    const { data, error: e } = await supabase.rpc('mi_organizacion');
    if (e) throw e;
    return data ?? null;
  });
  const org = listo && datos?.arbol ? datos : null;
  // Si falla la lectura, se da por terminada (sin organización): el panel enseña el aviso de vacío.
  return { org, listo: listo || Boolean(error), recargar };
}

const claveFecha = (e) => `${e.curso}|${e.modulo ?? 0}`;

/**
 * Guarda el calendario que ha cambiado el director (guardar_calendario, una llamada por fecha cambiada; una fecha
 * quitada se borra). La base de datos comprueba que dirige ese nodo y avisa a Virtuous Leadership.
 */
export async function guardarCalendarioNodo(nodoId, antes, despues) {
  const viejo = new Map((antes ?? []).map((e) => [claveFecha(e), e]));
  const nuevo = new Map((despues ?? []).map((e) => [claveFecha(e), e]));
  const cambios = [];
  for (const [k, e] of nuevo) if (viejo.get(k)?.fecha !== e.fecha) cambios.push(e);
  for (const [k, e] of viejo) if (!nuevo.has(k)) cambios.push({ ...e, fecha: null });
  for (const e of cambios) {
    const { error } = await supabase.rpc('guardar_calendario', {
      p_org: nodoId, p_grupo: null, p_curso: e.curso, p_modulo: e.modulo ?? null, p_fecha: e.fecha,
    });
    if (error) throw error;
  }
  return cambios.length;
}
