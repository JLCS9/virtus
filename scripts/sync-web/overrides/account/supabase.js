// PROPIO DE LA APP (sustituye a src/account/supabase.js de la web; lo pone scripts/sync-web.mjs).
//
// Mismo proyecto de Supabase que la web, pero dentro de la app la sesión NO se guarda aquí: la
// mantiene el lado nativo (apps/mobile/src/lib/supabase.ts, que es quien la renueva) y se la pasa al
// portal con setSession (ver apps/mobile/src/portal/PortalWeb.tsx). Así hay un solo dueño del
// refresh token y no se invalidan el uno al otro.
//
// Ojo: aunque aquí la renovación automática esté apagada, el cliente renueva por su cuenta cuando se le pide la
// sesión y el token está caducado o a punto (getSession, setSession). Si lo hiciera contra el servidor, gastaría
// el refresh token del lado nativo y, al usarlo este después, el servidor daría la sesión por robada y la
// cerraría: la persona se quedaba fuera de la app al día siguiente (beta, dic-2026). Por eso esa petición no
// sale de aquí: se le pide la sesión al lado nativo (window.__vlSesionNativa), que la renueva si hace falta.
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

const RENOVAR = /\/auth\/v1\/token\?.*grant_type=refresh_token/;
const respuesta = (status, cuerpo) => new Response(JSON.stringify(cuerpo), { status, headers: { 'Content-Type': 'application/json' } });

async function pedir(entrada, init) {
  const destino = typeof entrada === 'string' ? entrada : entrada?.url ?? String(entrada);
  if (!RENOVAR.test(destino)) return fetch(entrada, init);
  const nativa = typeof window !== 'undefined' ? window.__vlSesionNativa : null;
  // Sin lado nativo (el portal abierto en un navegador, en desarrollo) se renueva como siempre.
  if (typeof nativa !== 'function') return fetch(entrada, init);
  try {
    const sesion = await nativa();
    if (sesion?.access_token && sesion?.refresh_token) return respuesta(200, sesion);
  } catch {
    /* no se pudo preguntar: abajo se responde como un fallo de red, que no cierra la sesión */
  }
  // Un 503 es para el cliente un fallo pasajero: conserva la sesión y lo intentará más tarde.
  return respuesta(503, { error: 'temporarily_unavailable', error_description: 'La sesión la renueva la app' });
}

export const supabase = url && anonKey
  ? createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'vl-portal-app' },
    global: { fetch: pedir },
  })
  : null;

export const accountsEnabled = Boolean(supabase);
