// Camino: arriba el plan de la persona (ciclo, hábitos y entorno) y debajo su historial de reflexiones, con
// sus datos (el historial lo pide a la API de Magna).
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
import PlanResumen from '../caminoDiario/PlanResumen';
import { useCaminoDiario } from '../useCaminoDiario';
import { useCaracter } from '../useCaracter';
import { usePersonas } from '../usePersonas';
import { useTemperamentoClave } from '../useTemperamentoClave';
import { avanceDelCiclo, virtudDeHabito } from '../../lib/diaCamino.js';
import { diferenciaDias } from '../../lib/camino.js';
import { fechaDelCamino } from '../../lib/hoyGuiado.js';
import bibliotecaCamino from '../../app-i18n/camino-biblioteca.js';

// Arriba de Camino: el ciclo, los hábitos y el entorno de la persona (lo que antes era /app/camino/plan).
// Mientras llegan sus datos no se pinta nada: el historial no espera por ellos.
function Plan() {
  const camino = useCaminoDiario();
  const personas = usePersonas();
  const { fila, clave } = useTemperamentoClave();
  const caracter = useCaracter();
  if (camino.error || camino.cargando || personas.cargando || fila === undefined || caracter.fila === undefined) return null;
  const { ciclo } = camino;
  const virtud = ciclo ? virtudDeHabito(ciclo.virtud) : null;
  const dia = ciclo ? Math.max(1, Math.min(ciclo.dias, diferenciaDias(ciclo.inicio, camino.hoy) + 1)) : 0;
  return (
    <PlanResumen ciclo={ciclo} virtud={virtud} dia={dia} terminado={avanceDelCiclo(ciclo, camino.hoy).terminado} valores={caracter.resultado?.valores ?? null}
                 habitos={{ hoy: camino.hoy, dias: camino.dias, habitos: camino.habitos, marcas: camino.marcas, userId: camino.userId, config: camino.configHabitos, onCambio: camino.recargar }} personas={personas.lista} miPrimario={clave}
                 entorno={{ user: { id: camino.userId }, menor: personas.menor, onCambio: personas.recargar }} />
  );
}

// Lo mismo con datos de ejemplo, para la página de prueba (sin sesión).
function PlanDeEjemplo() {
  const hoy = fechaDelCamino(new Date());
  const hace = (n) => new Date(Date.parse(`${hoy}T12:00:00`) - n * 86400000).toISOString().slice(0, 10);
  const gente = [['Marta', 'familia', 'MEL'], ['Pablo', 'familia', 'SAN'], ['Lucía', 'amigos', 'SAN'], ['Íñigo', 'amigos', 'COL'], ['Carmen', 'trabajo', 'FLE'], ['Javier', 'trabajo', 'COL'], ['Elena', 'trabajo', null]]
    .map(([nombre, grupo, primario], i) => ({ id: `p${i}`, nombre: `(Ej.) ${nombre}`, grupo, primario, secundario: null, estado: primario ? 'estimado' : 'sin_estimar' }));
  return (
    <PlanResumen ciclo={{ virtud: 'humildad', inicio: hace(11), dias: 30, motivo: 'temperamento' }} virtud="humildad" dia={12} aEntorno="/camino-prueba"
                 habitos={{ hoy, dias: [1, 2, 3].map((n) => ({ fecha: hace(n), opcion: 'A', cumplido: n === 2 ? 'no' : 'si' })), habitos: [{ id: 'h1', texto: '(Ejemplo) Preguntar antes de opinar', virtud: 'humildad', estado: 'activo', alta_en: hace(20) }], marcas: [1, 3].map((n) => ({ habito_id: 'h1', fecha: hace(n) })), userId: 'demo', config: bibliotecaCamino.habitos }}
                 personas={gente} miPrimario="SAN-COL" entorno={{ user: { id: 'prueba' }, menor: false }} />
  );
}



export default function Historial({ suelta = false }) {
  const session = useSession();
  useModoOscuro(suelta);
  const mision = useMision();
  const quien = suelta ? 'demo' : session?.user?.id;
  const { datos } = useDatos(quien ? `historial:${quien}` : null, () => historialReflexiones().catch(() => ({ error: true })));
  const pantalla = !datos
    ? <EsqueletoPagina />
    : <PantallaHistorial reflexiones={datos.reflexiones ?? []} resumenes={datos.dias ?? {}} retos={datos.retos ?? {}} error={Boolean(datos.error)} mision={{ disponible: mision.disponible, texto: misionDe(mision.entradas) }} aMision={suelta ? '/reflexion-mision-prueba' : undefined} aDiaria={suelta ? '/reflexion-diaria-prueba' : undefined} plan={suelta ? <PlanDeEjemplo /> : <Plan />} aDia={suelta ? (f) => `/camino-dia-prueba/${f}` : undefined} />;
  if (!suelta) return pantalla;
  return (
    <div className="vl-app" style={{ minHeight: '100vh', background: `radial-gradient(1100px 520px at 50% -8%, var(--vl-velo, #fff) 0%, rgba(255,255,255,0) 70%), ${BEIGE}`, fontFamily: FONT_BODY, paddingBottom: 60 }}>
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;600&family=Roboto+Slab:wght@500;600&display=swap" />
      <style>{`${CSS_OSCURO} .vl-app * { box-sizing: border-box; }`}</style>
      <main style={{ padding: '28px clamp(18px, 4vw, 56px) 0' }}>{pantalla}</main>
    </div>
  );
}
