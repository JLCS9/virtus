import { supabase } from './supabase';
import { track } from '../lib/track';
import { limpiarContexto } from '../lib/eventosApp.js';

// Registra un evento de la App en public.eventos_app (user_id y día los pone la BD) y en el dataLayer.
// Fire-and-forget: si falla (sin tabla, sin conexión), no pasa nada y nunca rompe la pantalla.
export function registrar(evento, contexto = {}) {
  const c = limpiarContexto(contexto);
  try { track(evento, c); } catch { /* sin dataLayer */ }
  if (!supabase) return;
  try { supabase.from('eventos_app').insert({ evento, contexto: c }).then(() => {}, () => {}); } catch { /* nada */ }
}
