// Preferencias de trabajo diario y avisos del usuario (public.preferencias_notificaciones, RLS: solo
// las propias). Es la misma tabla que lee la app móvil: no guardes copias en otro sitio.
import { supabase } from './supabase';
import { ZONA_POR_DEFECTO, normalizar, sonValidas, zonaDelDispositivo } from '../lib/preferencias.js';

export class PreferenciasError extends Error {}

// Lo de siempre y lo añadido en dic-2026 (cita de mediodía e interruptor por aviso:
// supabase-migraciones/20261217_avisos_por_momento.sql). Mientras esas columnas no existan se guarda lo de
// siempre y lo nuevo no se recuerda.
const BASE = ['hora_reto', 'hora_reflexion', 'dia_formacion', 'hora_formacion', 'zona_horaria', 'avisos_email', 'avisos_push'];
const NUEVOS = ['hora_cita', 'aviso_reto', 'aviso_cita', 'aviso_reflexion'];
const solo = (obj, campos) => Object.fromEntries(campos.filter((c) => obj[c] !== undefined).map((c) => [c, obj[c]]));
// 42703 (Postgres) o PGRST204 (PostgREST): la columna no existe.
const faltaColumna = (error) => error?.code === '42703' || error?.code === 'PGRST204';

/** { preferencias, configurado }: `configurado` es false si aún no hay fila (se devuelven las de por defecto). */
export async function leerPreferencias() {
  const { data, error } = await supabase.from('preferencias_notificaciones').select('*').maybeSingle();
  if (error) throw new PreferenciasError(error.message);
  return { preferencias: normalizar(data, zonaDelDispositivo()), configurado: Boolean(data) };
}

/** Guarda (crea o actualiza) las preferencias. Devuelve las guardadas, ya normalizadas. */
export async function guardarPreferencias(userId, preferencias) {
  if (!sonValidas(preferencias)) throw new PreferenciasError('preferencias no válidas');
  const guardar = (campos, zona) => supabase.from('preferencias_notificaciones')
    .upsert({ user_id: userId, ...solo(preferencias, campos), zona_horaria: zona }, { onConflict: 'user_id' })
    .select('*').single();
  let campos = [...BASE, ...NUEVOS];
  let zona = preferencias.zona_horaria;
  let { data, error } = await guardar(campos, zona);
  if (faltaColumna(error)) { campos = BASE; ({ data, error } = await guardar(campos, zona)); }
  // 22023: la base de datos no conoce esa zona (la da el navegador; puede ser un alias raro). Antes
  // que dejar al usuario sin poder guardar, se guarda con la zona por defecto.
  if (error?.code === '22023' && zona !== ZONA_POR_DEFECTO) { zona = ZONA_POR_DEFECTO; ({ data, error } = await guardar(campos, zona)); }
  if (error) throw new PreferenciasError(error.message);
  // Lo que la tabla aún no guarda se conserva al menos en pantalla.
  return normalizar({ ...solo(preferencias, NUEVOS), ...data });
}
