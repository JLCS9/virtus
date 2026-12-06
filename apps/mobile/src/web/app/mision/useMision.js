// El cuaderno de Magna de la persona, con la caché del portal (se ve al instante al volver a la pantalla).
// `disponible: false` = el servidor no tiene Magna activado: no se enseña nada.
import { leerCuaderno } from '../../account/magna';
import { useDatos } from '../../account/useDatos';
import { useSession } from '../../account/useSession';

const VACIO = { disponible: false, entradas: [], historial_mision: [] };

export function useMision() {
  const session = useSession();
  const userId = session?.user?.id;
  const { datos, cargando, error, recargar } = useDatos(userId ? `magna:${userId}` : null, leerCuaderno);
  return { ...(datos ?? VACIO), cargando: cargando && !datos, error, recargar };
}
