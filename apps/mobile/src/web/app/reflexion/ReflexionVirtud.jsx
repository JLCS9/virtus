// La reflexión de una virtud con los datos de la persona (/app/reflexion/virtud/:virtud): el material de la
// biblioteca para esa virtud y su temperamento principal.
import { Navigate, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { useLocalPath, useT } from '../../i18n';
import retos from '../../app-i18n/biblioteca-retos.js';
import { useCitas } from '../../account/citas';
import { citaPorId, retoPorId } from '../../lib/citas.js';
import { fechaDelCamino } from '../../lib/hoyGuiado.js';
import { materialDeVirtud, virtudDeBiblioteca } from '../../lib/hoyNuevo.js';
import { tipoDe } from '../../lib/metas.js';
import { EsqueletoPagina } from '../Esqueleto';
import { useTemperamentoClave } from '../useTemperamentoClave';
import FlujoVirtud from './FlujoVirtud';

export default function ReflexionVirtud() {
  const { t } = useT();
  const lp = useLocalPath();
  const { virtud: ruta } = useParams();
  const [parametros] = useSearchParams();
  const { state } = useLocation();
  // Si se llega desde una tarjeta de Citas por virtud, la hoja la lleva arriba, se abre al instante y al
  // salir se vuelve a las citas. La cita y el reto llegan por su id; la pregunta de la IA, con su texto.
  const { citas, listo: citasListas } = useCitas(); // la cita llega por su id: hay que tener la biblioteca
  const cita = citaPorId(citas, parametros.get('cita'));
  const reto = cita ? null : retoPorId(retos, parametros.get('reto'));
  const idea = !cita && !reto && typeof state?.idea?.pregunta === 'string' ? state.idea : null;
  const semilla = cita ? { tipo: 'cita', ...cita, ...(typeof state?.pregunta === 'string' && state.pregunta.trim() ? { pregunta: state.pregunta.trim() } : {}) } : reto ? { tipo: 'reto', ...reto } : idea ? { tipo: 'idea', pregunta: idea.pregunta, subtexto: idea.subtexto ?? '' } : null;
  const { fila, clave } = useTemperamentoClave();
  const virtud = virtudDeBiblioteca(ruta);
  if (!virtud) return <Navigate to={lp('/app')} replace />;
  if (fila === undefined || (parametros.get('cita') && !citasListas)) return <EsqueletoPagina />;
  return (
    <FlujoVirtud
      fecha={fechaDelCamino(new Date())} virtud={virtud} nombre={t(`portal.hoy.virtudes.${ruta}`)}
      material={materialDeVirtud(retos, virtud, tipoDe(clave)?.dominante)}
      semilla={semilla} salirA={semilla ? `/app/citas/${ruta}` : '/app'}
    />
  );
}
