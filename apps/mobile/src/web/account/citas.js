// La biblioteca de citas, que vive en la base de datos y se lee por la API (api/magnaCitas.mjs): las del idioma
// de la cuenta y, de las espirituales, solo si la persona tiene activada esa dimensión (lo decide el servidor).
// Se piden una vez por visita y se comparten entre pantallas (useDatos).
import { citasBiblioteca } from './magna';
import { useDatos } from './useDatos';
import { useSession } from './useSession';

const NINGUNA = [];

/** { citas: [{ id, virtud, texto, autor }], listo }. `listo`: ya se sabe lo que hay (aunque sea nada). */
export function useCitas() {
  const sesion = useSession();
  const userId = sesion?.user?.id ?? null;
  const r = useDatos(userId ? `citas:${userId}` : null, () => citasBiblioteca().catch(() => ({ disponible: false, citas: [] })));
  const citas = Array.isArray(r.datos?.citas) ? r.datos.citas : NINGUNA;
  return { citas, listo: sesion === null || r.listo || Boolean(r.error) };
}
