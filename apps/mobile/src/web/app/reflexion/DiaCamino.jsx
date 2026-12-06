// Un día del Camino dentro del portal: /app/camino/dia/:fecha. Lee las reflexiones de la persona (la misma
// petición y caché que Camino) y sus «me gusta» de este dispositivo, y enseña lo de ese día, solo para leer.
import { Navigate, useParams } from 'react-router-dom';
import { historialReflexiones } from '../../account/magna';
import { useGustan } from '../../account/gustan';
import { useDatos } from '../../account/useDatos';
import { useSession } from '../../account/useSession';
import { useLocalPath } from '../../i18n';
import { diaDelCamino } from '../../lib/reflexion.js';
import { EsqueletoPagina } from '../Esqueleto';
import PantallaDia from './PantallaDia';

/** `suelta` (solo desarrollo): sin sesión, para /es/camino-dia-prueba/:fecha?magna=demo. */
export default function DiaCamino({ suelta = false }) {
  const { fecha } = useParams();
  const lp = useLocalPath();
  const session = useSession();
  const quien = suelta ? 'demo' : session?.user?.id;
  const { datos } = useDatos(quien ? `historial:${quien}` : null, () => historialReflexiones().catch(() => ({ error: true })));
  const [gustan, alternar] = useGustan(session?.user?.id);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha ?? '')) return <Navigate to={lp(suelta ? '/camino-prueba' : '/app/camino')} replace />;
  if (!datos) return <EsqueletoPagina />;
  return <PantallaDia dia={diaDelCamino(fecha, datos.reflexiones ?? [], gustan, datos.dias ?? {})} error={Boolean(datos.error)} onQuitar={(k) => alternar({ k })} salirA={suelta ? '/camino-prueba' : undefined} />;
}
