import { supabase } from './supabase';

export async function leerPerfil(userId) {
  const [profile, tests, personas, camino, consents] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).single(),
    supabase.from('test_results').select('kind, result, taken_at').eq('user_id', userId).order('taken_at', { ascending: false }),
    supabase.from('personas').select('nombre, grupo, relacion, primario, secundario, estado, estrella, me_cuesta').eq('user_id', userId).order('creado_en'),
    supabase.from('perfil_camino').select('momentos, estado_vida, objetivo, vida_interior, ritmo, hora_manana, hora_examen, inicio').eq('user_id', userId).maybeSingle(),
    supabase.from('consents').select('purpose, granted, created_at').eq('user_id', userId).order('created_at', { ascending: false }),
  ]);

  return {
    profile: profile.data,
    tests: tests.data ?? [],
    personas: personas.data ?? [],
    camino: camino.data,
    // `consents` es un historial (cada cambio añade una fila): solo se enseña el último de cada finalidad.
    consents: (consents.data ?? []).filter((c, i, todos) => todos.findIndex((x) => x.purpose === c.purpose) === i),
  };
}

export async function cambiarPassword(oldPassword, newPassword) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) throw new Error('No session');
  const { error: authErr } = await supabase.auth.signInWithPassword({ email: user.email, password: oldPassword });
  if (authErr) throw new Error('wrong_password');
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw error;
}

export async function actualizarPerfil(userId, campos) {
  const { error } = await supabase.from('profiles').update(campos).eq('id', userId);
  if (error) throw error;
}

// Cuentas de prueba internas: las únicas que pueden vaciar sus datos para repetir el onboarding desde cero.
// La demo de Luis nunca (es la que se enseña). La base de datos repite la misma comprobación.
const CUENTAS_INTOCABLES = new Set(['luis.demo@virtuousleadership.com']);
export const esCuentaDePrueba = (email) =>
  typeof email === 'string' && email.toLowerCase().endsWith('@virtuousleadership.com') && !CUENTAS_INTOCABLES.has(email.toLowerCase());

/** Borra los datos de la cuenta de prueba (tests, personas, Camino, horarios, Formación) y el onboarding. */
export async function vaciarDatosCuentaPrueba() {
  const { data, error } = await supabase.rpc('vaciar_datos_cuenta_prueba');
  if (error) throw error;
  return data;
}

/**
 * Borra la cuenta (delete_own_account de Admin, 20261126_bajas_y_borrado.sql). Hay que confirmarlo expresamente
 * (p_confirmado) y se puede decir por qué (motivo de la lista y detalle libre, ≤ 1000 caracteres): queda un registro
 * ANÓNIMO de la baja. Los pedidos y pagos no se borran: quedan anonimizados. Después se cierra la sesión.
 */
export async function borrarCuenta({ motivo = null, detalle = null } = {}) {
  const { error } = await supabase.rpc('delete_own_account', {
    p_motivo: motivo || null,
    p_detalle: detalle?.trim() ? detalle.trim().slice(0, 1000) : null,
    p_confirmado: true,
  });
  if (error) throw error;
  await supabase.auth.signOut({ scope: 'local' });
}
