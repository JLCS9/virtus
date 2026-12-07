// Cuentas de DEMOSTRACIÓN del portal y «Cambiar de cuenta».
//
// Para enseñar el producto (p. ej. a un colegio) y revisar cada rol tal como lo vería esa persona, hay cuentas
// reales de demostración en Supabase, una por rol. Desde Perfil → Configuración → «Sesión y cuenta», el equipo
// (Álvaro y Luis, los de la tabla admin_users) puede «Cambiar de cuenta» a cualquiera de ellas sin contraseña:
//   1. El front guarda la sesión actual en este navegador (para poder volver).
//   2. POST /api/demo/entrar { cuenta } con el token del equipo: el servidor comprueba que quien llama está en
//      admin_users (o que ya está en una cuenta de demo) y genera un enlace de acceso de un solo uso SOLO para las
//      cuentas de demo de la lista (api/cuentasDemo.mjs). Nunca para otras cuentas.
//   3. El front lo canjea (verifyOtp) y el portal pasa a ser esa cuenta, con todo: Hoy, Camino, Formación y su
//      panel. Arriba sale un aviso con «Volver a mi cuenta», que recupera la sesión guardada.
// Las cuentas las crea scripts/crear-cuentas-demo.mjs (lo ejecuta Infra o Álvaro, nunca una sesión de Claude).
//
// Cada cuenta lleva en app_metadata.demo su clave: con ella los paneles de Colaborador y Organización saben qué
// persona enseñar mientras esos paneles usan datos de ejemplo (aún no hay tablas en la base de datos).
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/**
 * Las cuentas de demostración. `colaborador`: id del perfil de ejemplo en colaboradores/datosEjemplo.js.
 * `organizacion`: id del perfil de ejemplo en organizaciones/datosEjemplo.js (PERFILES_ORG).
 */
export const CUENTAS_DEMO = [
  { clave: 'amigo', grupo: 'Colaboradores', etiqueta: 'Amigo', nombre: 'Marta', apellidos: 'Gil Romero', colaborador: 'amigo' },
  { clave: 'embajador', grupo: 'Colaboradores', etiqueta: 'Embajador', nombre: 'Pablo', apellidos: 'Serrano Vega', colaborador: 'embajador' },
  { clave: 'formador', grupo: 'Colaboradores', etiqueta: 'Formador', nombre: 'Elena', apellidos: 'Vidal Castro', colaborador: 'formador' },
  { clave: 'delmar', grupo: 'Organizaciones', etiqueta: 'Director de Delmar y formador', nombre: 'Rodrigo', apellidos: 'Minakata', colaborador: 'formador-director', organizacion: 'dir-delmar' },
  { clave: 'aravaca-direccion', grupo: 'Organizaciones', etiqueta: 'Demo Aravaca · Directora del colegio', nombre: 'Carmen', apellidos: 'Navarro', organizacion: 'dir-colegio' },
  { clave: 'aravaca-lider', grupo: 'Organizaciones', etiqueta: 'Demo Aravaca · Líder de grupo', nombre: 'Javier', apellidos: 'Prieto', organizacion: 'lider-colegio' },
  { clave: 'aravaca-alumno', grupo: 'Organizaciones', etiqueta: 'Demo Aravaca · Alumno', nombre: 'Lucía', apellidos: 'Martín', organizacion: 'alumno-colegio' },
  // Usuarios particulares: los cinco escenarios de producto (lib/escenarios.js; Álvaro, 26-nov-2026).
  { clave: 'particular-completo', grupo: 'Usuarios particulares', etiqueta: 'Formación completa y app', nombre: 'Ana', apellidos: 'Ruiz Molina', formacion: 'completa' },
  { clave: 'particular-formacion', grupo: 'Usuarios particulares', etiqueta: 'Formación completa, sin app', nombre: 'Clara', apellidos: 'Vega Romero', formacion: 'completa' },
  { clave: 'particular-cursos', grupo: 'Usuarios particulares', etiqueta: 'Cursos sueltos (1 y 2) y app', nombre: 'Diego', apellidos: 'Ortega Lozano', formacion: 'cursos', cursos: ['curso-1', 'curso-2'] },
  { clave: 'particular-sueltos', grupo: 'Usuarios particulares', etiqueta: 'Cursos sueltos (1 y 2), sin app', nombre: 'Tomás', apellidos: 'Gil Prieto', formacion: 'cursos', cursos: ['curso-1', 'curso-2'] },
  { clave: 'particular-app', grupo: 'Usuarios particulares', etiqueta: 'Solo app', nombre: 'Sofía', apellidos: 'Castro Vidal', formacion: 'ninguna' },
];

const CLAVE_ORIGINAL = 'vl-cuenta-original';

// «Equipo en la App» (Álvaro, 7-dic): los permisos viven solo en la base (admin_users + usuario_permisos, desde
// Admin › ficha de usuario › Permisos). rpc mis_permisos → equipo_app. Se pide una vez por sesión y se guarda en
// memoria. Si la rpc falla, sin permisos de equipo: esas opciones se ocultan y no se rompe nada. Sin lista fija.
const permisos = new Map(); // userId → { admin, equipo_app } (si la rpc falla: los dos en false)
const oyentes = new Set();
const pidiendo = new Set();
export async function cargarPermisos(user) {
  if (!user?.id || permisos.has(user.id) || pidiendo.has(user.id)) return;
  pidiendo.add(user.id);
  let p = { admin: false, equipo_app: false };
  try {
    if (supabase) {
      const { data, error } = await supabase.rpc('mis_permisos');
      if (!error && data) p = { admin: data.admin === true, equipo_app: data.equipo_app === true };
    }
  } catch { /* sin rpc: sin permisos */ } finally { pidiendo.delete(user.id); }
  permisos.set(user.id, p);
  oyentes.forEach((f) => f());
}
/** Los permisos de quien ha iniciado sesión: undefined mientras llegan. Vuelve a pintar cuando llegan. */
export function usePermisos(user) {
  const [, setN] = useState(0);
  useEffect(() => {
    const f = () => setN((n) => n + 1);
    oyentes.add(f);
    cargarPermisos(user);
    return () => { oyentes.delete(f); };
  }, [user?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return user?.id ? permisos.get(user.id) : undefined;
}
export const esEquipo = (user) => Boolean(user && (permisos.get(user.id)?.equipo_app === true));
/** La cuenta de demo con la que se ha entrado (o null si es una cuenta normal). */
export const demoDe = (user) => CUENTAS_DEMO.find((c) => c.clave === user?.app_metadata?.demo) ?? null;

function leerOriginal() {
  try { return JSON.parse(localStorage.getItem(CLAVE_ORIGINAL) || 'null'); } catch { return null; }
}

/** ¿Puede cambiar de cuenta? El equipo, o quien ya está en una demo y entró desde una cuenta del equipo. */
export const puedeCambiarDeCuenta = (user) => esEquipo(user) || Boolean(demoDe(user) && leerOriginal());

/** Entra en una cuenta de demostración. Guarda la sesión actual (solo la primera vez) para volver luego. */
export async function entrarComo(clave) {
  if (!supabase) throw new Error('sin_supabase');
  const { data } = await supabase.auth.getSession();
  const sesion = data.session;
  if (!sesion) throw new Error('sin_sesion');
  // Si ya estamos en una demo, la sesión a la que volver es la del equipo, no la de esta demo.
  if (!demoDe(sesion.user)) {
    try { localStorage.setItem(CLAVE_ORIGINAL, JSON.stringify({ access_token: sesion.access_token, refresh_token: sesion.refresh_token })); } catch { /* sin almacenamiento */ }
  }
  const res = await fetch('/api/demo/entrar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sesion.access_token}` },
    body: JSON.stringify({ cuenta: clave }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.token_hash) throw new Error(json.error || `http_${res.status}`);
  const { error } = await supabase.auth.verifyOtp({ token_hash: json.token_hash, type: 'magiclink' });
  if (error) throw error;
}

/** Vuelve a la cuenta del equipo desde la que se entró en la demo. Si no se puede, cierra sesión. */
export async function volverAMiCuenta() {
  const original = leerOriginal();
  try { localStorage.removeItem(CLAVE_ORIGINAL); } catch { /* sin almacenamiento */ }
  if (original?.refresh_token) {
    const { error } = await supabase.auth.setSession(original);
    if (!error) return true;
  }
  await supabase.auth.signOut({ scope: 'local' });
  return false;
}
