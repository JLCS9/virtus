// «Mi perfil» del escenario SOLO FORMACIÓN (sin app; lib/escenarios.js, decisión de Álvaro, 26-nov-2026).
// Quien solo tiene la formación no tiene Hoy ni Camino: aquí ve, a todo el ancho y en dos columnas,
//   · izquierda: su test de temperamento y su test de carácter;
//   · derecha, DESTACADO: su entorno (el mapa de sus personas), que es lo que queremos que trabaje.
// Con la app esta pestaña no sale: sus tests y su entorno ya están en Camino. Solo monta piezas que ya existen
// (MiResultado, MapaCaracter, MapaEntorno).
import { EsqueletoPagina } from './Esqueleto';
import MiResultado from './MiResultado';
import MapaCaracter from './MapaCaracter';
import MapaEntorno from './caminoDiario/MapaEntorno';
import { usePersonas } from './usePersonas';
import { useTemperamentoClave } from './useTemperamentoClave';
import { useSession } from '../account/useSession';
import { eyebrow, titulo } from './tokens';
import { useT } from '../i18n';

const CSS = `
  .vl-pf { display: grid; grid-template-columns: minmax(0, 1fr); gap: 18px; }
  .vl-pf-col { display: grid; gap: 18px; align-content: start; min-width: 0; }
  /* Dos columnas solo con pantalla ancha. En tableta (iPad incluido, hasta 1366 px en horizontal) el mapa del
     entorno no cabe al lado: va debajo, a todo el ancho. */
  @media (min-width: 1400px) {
    .vl-pf { grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr); align-items: start; }
    .vl-pf-entorno { position: sticky; top: 16px; }
  }
  /* El mapa del entorno se dibuja a la altura de su caja (como en Camino): aquí le damos una altura fija. */
  @media (min-width: 1100px) { .vl-pf-mapa { height: min(620px, calc(100vh - 260px)); min-height: 460px; } }
`;

export default function PerfilFormacion() {
  const { t } = useT();
  const session = useSession();
  const personas = usePersonas();
  const { fila, clave } = useTemperamentoClave();
  if (personas.cargando || fila === undefined) return <EsqueletoPagina />;

  return (
    <div>
      <style>{CSS}</style>
      <header style={{ marginBottom: 20 }}>
        <div style={eyebrow}>{t('portal.miperfil.eyebrow')}</div>
        <h1 style={{ ...titulo(32), margin: '6px 0 0' }}>{t('portal.miperfil.titulo')}</h1>
      </header>
      <div className="vl-pf">
        <div className="vl-pf-col">
          <MiResultado fila={fila} clave={clave} />
          <MapaCaracter tempClave={clave} />
        </div>
        <div className="vl-pf-col vl-pf-entorno">
          <div className="vl-pf-mapa">
            <MapaEntorno personas={personas.lista ?? []} miPrimario={clave} userId={session?.user?.id} />
          </div>
        </div>
      </div>
    </div>
  );
}
