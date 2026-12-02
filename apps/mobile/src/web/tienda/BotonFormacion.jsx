import CTA from '../components/CTA';
import { RADIO } from './estilo';
import { useSession } from '../account/useSession';
import { useAcceso } from '../account/useAcceso';

// A dónde lleva «Comenzar la formación»: al portal si la cuenta ya tiene la formación activa;
// si no, directo al pago (sin carrito).
export function useDestinoFormacion() {
  const session = useSession();
  const acceso = useAcceso(Boolean(session));
  return session && acceso ? '/app' : '/tienda/pago';
}

export default function BotonFormacion({ children, style, ...resto }) {
  const to = useDestinoFormacion();
  return <CTA to={to} variant="primary" style={{ borderRadius: RADIO, ...style }} {...resto}>{children}</CTA>;
}
