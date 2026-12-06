// Qué parte de la formación tiene la cuenta.
//
//   useAccesoFormacion() → { completa, comprados }
//     · completa: tiene la Formación completa (los 7 cursos).
//     · comprados: los cursos sueltos que tiene ('curso-1' … 'curso-7'), si no tiene la completa.
//   useCursosComprados() → los comprados (para no volver a ofrecérselos en la tienda).
//
// FUENTE: la tabla de accesos (public.accesos, de Admin: 20261125_admin_accesos.sql), con la función
// mis_accesos() → [{ producto: 'app' | 'formacion' | 'curso-N', desde, hasta, origen }] vigentes de la cuenta.
// Admin da y quita accesos desde su panel; las compras de la tienda los escribirán cuando haya pasarela.
//   · 'cursos'  → formación completa (los 7 cursos).
//   · 'curso-N' → solo esos cursos; el resto se ve bloqueado (con la vista previa y la compra).
//   · sin cursos → toda la formación bloqueada.
// Por prudencia, mientras carga o si no se pueden leer las llaves, todo abierto.
// Solo en desarrollo: `?comprados=1,7` simula que la cuenta tiene el curso 1 y el 7; `?comprados=` lo quita.
import { useSession } from '../account/useSession';
import { useLlaves } from '../account/useLlaves';
import { accesoDesde, repetidosEnCompra } from '../lib/accesos.js';

const CLAVE = 'vl-comprados';

function simuladosEnDesarrollo() {
  if (!(process.env.NODE_ENV !== 'production') || typeof window === 'undefined') return [];
  try {
    const p = new URLSearchParams(window.location.search);
    if (p.has('comprados')) {
      const v = p.get('comprados');
      if (v) sessionStorage.setItem(CLAVE, v);
      else sessionStorage.removeItem(CLAVE);
    }
    return (sessionStorage.getItem(CLAVE) || '').split(',').map((n) => n.trim()).filter(Boolean).map((n) => `curso-${n}`);
  } catch {
    return [];
  }
}

export function useAccesoFormacion() {
  const session = useSession();
  const { productos } = useLlaves(session?.user?.id ?? null);

  const simulados = simuladosEnDesarrollo();
  if (simulados.length) return { completa: false, comprados: new Set(simulados) };

  // SOLO EN DESARROLLO, con VITE_CONTENIDO_LOCAL=1 (revisión de contenido desde los ficheros locales): todos los
  // cursos abiertos, para poder revisar un curso que la cuenta no tiene. En producción Vite elimina esta línea.
  if ((process.env.NODE_ENV !== 'production') && process.env.EXPO_PUBLIC_CONTENIDO_LOCAL === '1') return { completa: true, comprados: new Set() };

  // Mientras carga o si no se pudieron leer las llaves: todo abierto (no se cierra a nadie por un fallo).
  return accesoDesde(productos) ?? { completa: true, comprados: new Set() };
}

export function useCursosComprados() {
  return useAccesoFormacion().comprados;
}

/** Qué productos de esta compra ya tiene la cuenta → { listo, repetidos }. Sin sesión o sin llaves: nada repetido. */
export function useYaComprados(productos) {
  const session = useSession();
  const { productos: llaves, listo } = useLlaves(session?.user?.id ?? null);
  return { listo: Boolean(session && listo && llaves), repetidos: repetidosEnCompra(productos, llaves) };
}
