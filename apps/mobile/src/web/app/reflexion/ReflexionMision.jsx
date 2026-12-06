// La misión dentro del portal: /app/reflexion/mision (lo que toca) y /app/reflexion/mision?editar=1 (corregir la frase).
import { useSearchParams } from 'react-router-dom';
import { fechaDelCamino } from '../../lib/hoyGuiado.js';
import { misionDe } from '../../lib/mision.js';
import { useMision } from '../mision/useMision';
import Aviso from './Aviso';
import { useT } from '../../i18n';
import FlujoMision from './FlujoMision';

export default function ReflexionMision() {
  const { t } = useT();
  const mision = useMision();
  const [params] = useSearchParams();
  const actual = misionDe(mision.entradas);
  // Para editar hace falta tener delante la misión actual.
  const editar = params.get('editar') === '1';
  if (editar && mision.cargando) return <Aviso texto={t('portal.reflexion.preparando_virtud')} salirA="/app" ocupado />;
  return <FlujoMision fecha={fechaDelCamino(new Date())} onGuardado={() => mision.recargar()} editar={editar && Boolean(actual)} misionActual={actual} />;
}
