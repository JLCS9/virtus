import { useSession } from '../account/useSession';
import { usePermisos } from '../account/cuentasDemo';
import NotFound from '../pages/NotFound';

// Interruptor de la web nueva (home, Formación, Personas, Tests, tienda, checkout, fichas…).
// Hasta nuevo aviso SOLO la ven los admins del panel (Álvaro, 7-dic): rpc mis_permisos → admin. Sin lista fija en el
// código. Todo lo demás —visitantes sin sesión, clientes, suscriptores y testers de la beta— ve la web de producción
// tal cual; si la rpc falla, también. Para publicarla para todos basta con que `useVistaNueva` devuelva true.
//
// Devuelve `undefined` mientras se comprueban la sesión y los permisos.
//
// Solo en desarrollo: `?vista=actual` o `?vista=nueva` fuerza una de las dos (se recuerda en la
// pestaña) para poder revisar la web pública sin cerrar sesión; `?vista=` lo quita.
const CLAVE = 'vl-vista';

function forzadaEnDesarrollo() {
  if (!(process.env.NODE_ENV !== 'production') || typeof window === 'undefined') return null;
  try {
    const p = new URLSearchParams(window.__vlBusqueda());
    if (p.has('vista')) {
      const v = p.get('vista');
      if (v === 'actual' || v === 'nueva') sessionStorage.setItem(CLAVE, v);
      else sessionStorage.removeItem(CLAVE);
    }
    return sessionStorage.getItem(CLAVE);
  } catch {
    return null;
  }
}

export function useVistaNueva() {
  const session = useSession();
  const permisos = usePermisos(session?.user ?? null);
  const forzada = forzadaEnDesarrollo();
  if (forzada) return forzada === 'nueva';
  if (session === undefined) return undefined;
  if (!session) return false;
  if (permisos === undefined) return undefined;
  return permisos.admin === true;
}

// La versión nueva o la de producción, según quién mire. Mientras se comprueba no pinta nada,
// para que nadie vea una versión y salte a la otra.
export function SegunVista({ nueva, actual }) {
  const vista = useVistaNueva();
  if (vista === undefined) return null;
  return vista ? nueva : actual;
}

// Páginas que no existen en producción: quien no está en la lista ve el 404 de siempre.
export function SoloSuscriptores({ children }) {
  return <SegunVista nueva={children} actual={<NotFound />} />;
}
