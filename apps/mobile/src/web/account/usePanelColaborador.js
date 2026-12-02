// Panel de colaborador con los datos REALES de la cuenta: mi_panel_colaborador() (supabase-migraciones/
// 20261125_mi_panel_colaborador.sql) lee lo que Admin guarda en su panel (rol, licencias, cupón, grupos, alumnos y su
// progreso, calendario). Devuelve un perfil con la misma forma que los de ejemplo (app/colaboradores/datosEjemplo.js),
// así el panel pinta igual una cuenta real que una de demostración.
//   → { perfil: objeto | null, listo }   perfil null = no es colaborador (o no se pudo leer).
import { supabase } from './supabase';
import { useDatos } from './useDatos';
import { CURSOS } from '../app/colaboradores/datosEjemplo';

const TOTAL_PASOS = CURSOS.reduce((s, c) => s + c.pasos, 0);

/** De la respuesta de la base de datos al perfil que pinta el panel. */
export function perfilDesdeBD(d, userId) {
  if (!d) return null;
  return {
    ...d,
    id: `real-${userId}`,
    // El Amigo ve en qué punto va cada persona que compró con su código (porcentaje de toda la formación).
    acercados: (d.acercados ?? []).map((a) => ({ nombre: a.nombre, desde: a.desde, pct: Math.min(100, Math.round((100 * (a.pasosTotales ?? 0)) / TOTAL_PASOS)) })),
    grupos: (d.grupos ?? []).map((g) => ({
      ...g,
      lider: g.lider || `${d.nombre} ${d.apellidos}`.trim(),
      alumnos: (g.alumnos ?? []).map((a) => ({ ...a, historial: [] })),
    })),
    calendario: d.calendario ?? undefined,
  };
}

export function usePanelColaborador(userId) {
  const { datos, listo, error, recargar } = useDatos(userId ? `panel-colaborador:${userId}` : null, async () => {
    if (!supabase) return null;
    const { data, error } = await supabase.rpc('mi_panel_colaborador');
    if (error) throw error;
    return data ?? null;
  });
  // Si falla la lectura, se da por terminada (sin perfil): el panel enseña el aviso de vacío en vez de cargar sin fin.
  return { perfil: listo ? perfilDesdeBD(datos, userId) : null, listo: listo || Boolean(error), recargar };
}

const MENSAJES_ERROR = {
  sin_licencias: 'No te quedan licencias libres. Pide más en «Tu cuenta».',
  ya_tiene_formacion: 'Esa persona ya tiene la formación, así que no hace falta gastar una licencia en ella.',
  eres_tu: 'Ese es tu propio correo.',
  email_no_valido: 'Revisa el correo: no parece válido.',
  datos_no_validos: 'Revisa el nombre y el correo.',
  no_autorizado: 'Tu cuenta no puede dar altas. Si crees que es un error, escríbenos.',
  demasiadas_peticiones: 'Demasiados intentos seguidos. Espera un minuto y vuelve a probar.',
};

/**
 * Da de alta a una persona desde el panel (POST /api/colaborador/alta, ver api/altasColaborador.mjs).
 * → { mensaje } para enseñar; lanza un Error con el texto si no se pudo.
 */
export async function darDeAltaAlumno({ nombre, apellidos, email }) {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Tu sesión ha caducado. Vuelve a entrar.');

  // 1) Directo a la base de datos: si la persona ya tiene cuenta, el alta se hace aquí mismo.
  const directo = await supabase.rpc('colab_alta_por_email', { p_email: email, p_nombre: nombre, p_apellidos: apellidos });
  if (directo.error) {
    const clave = Object.keys(MENSAJES_ERROR).find((k) => String(directo.error.message || '').includes(k));
    throw new Error(MENSAJES_ERROR[clave] ?? 'No se ha podido dar de alta. Vuelve a probar en un rato.');
  }
  if (directo.data === 'ya_en_grupo') return { mensaje: `${nombre} ya estaba en tu grupo: no se ha gastado ninguna licencia.` };
  if (directo.data === 'alta') return { mensaje: `${nombre} ya tenía cuenta: le hemos abierto la formación y está en tu grupo. Entra con su contraseña de siempre.` };

  // 2) No tiene cuenta ('sin_cuenta'): el servidor la crea, le manda el correo para la contraseña y da el alta.
  let res;
  try {
    res = await fetch('/api/colaborador/alta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ nombre, apellidos, email }),
    });
  } catch {
    throw new Error('No hemos podido conectar. Revisa tu conexión y vuelve a probar.');
  }
  const json = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(MENSAJES_ERROR[json.error] ?? 'No se ha podido dar de alta. Vuelve a probar en un rato.');
  if (json.estado === 'ya_en_grupo') return { mensaje: `${nombre} ya estaba en tu grupo: no se ha gastado ninguna licencia.` };
  if (json.cuentaNueva) {
    return { mensaje: json.correo === false
      ? `${nombre} ya está dado de alta y en tu grupo. No hemos podido mandarle el correo para crear su contraseña: que entre con «¿Has olvidado tu contraseña?» y su correo.`
      : `${nombre} ya está dado de alta y en tu grupo. Le llegará un correo para crear su contraseña.` };
  }
  return { mensaje: `${nombre} ya tenía cuenta: le hemos abierto la formación y está en tu grupo. Entra con su contraseña de siempre.` };
}
