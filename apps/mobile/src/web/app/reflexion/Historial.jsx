// Camino como historial de reflexiones, con los datos de la persona (los pide a la API de Magna).
// `suelta` (solo desarrollo): sin sesión y con el marco del portal imitado, para /es/camino-prueba?magna=demo.
import { historialReflexiones } from '../../account/magna';
import { useDatos } from '../../account/useDatos';
import { useSession } from '../../account/useSession';
import { EsqueletoPagina } from '../Esqueleto';
import { BEIGE, FONT_BODY } from '../tokens';
import { CSS_OSCURO, useModoOscuro } from '../modoOscuro';
import { misionDe } from '../../lib/mision.js';
import { useMision } from '../mision/useMision';
import PantallaHistorial from './PantallaHistorial';

export default function Historial({ suelta = false }) {
  const session = useSession();
  useModoOscuro(suelta);
  const mision = useMision();
  const quien = suelta ? 'demo' : session?.user?.id;
  const { datos } = useDatos(quien ? `historial:${quien}` : null, () => historialReflexiones().catch(() => ({ error: true })));
  const pantalla = !datos
    ? <EsqueletoPagina />
    : <PantallaHistorial reflexiones={datos.reflexiones ?? []} resumenes={datos.dias ?? {}} error={Boolean(datos.error)} mision={{ disponible: mision.disponible, texto: misionDe(mision.entradas) }} aMision={suelta ? '/reflexion-mision-prueba' : undefined} aDiaria={suelta ? '/reflexion-diaria-prueba' : undefined} aPlan={suelta ? null : undefined} aDia={suelta ? (f) => `/camino-dia-prueba/${f}` : undefined} />;
  if (!suelta) return pantalla;
  return (
    <div className="vl-app" style={{ minHeight: '100vh', background: `radial-gradient(1100px 520px at 50% -8%, var(--vl-velo, #fff) 0%, rgba(255,255,255,0) 70%), ${BEIGE}`, fontFamily: FONT_BODY, paddingBottom: 60 }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600&family=Roboto+Slab:wght@500;600&display=swap" />
      <style>{`${CSS_OSCURO} .vl-app * { box-sizing: border-box; }`}</style>
      <main style={{ padding: '28px clamp(18px, 4vw, 56px) 0' }}>{pantalla}</main>
    </div>
  );
}
