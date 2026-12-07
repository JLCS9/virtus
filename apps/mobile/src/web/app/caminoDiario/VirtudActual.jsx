// «Tu virtud actual»: el bloque protagonista de la pestaña Camino. Dice en qué ciclo estás y en qué día
// («Ciclo de humildad · Día 3 de 30»), qué es esa virtud, por qué la trabajas ahora, cuánto llevas del
// ciclo (la barra) y UN solo botón: la lección concreta por la que seguir en la formación de esa virtud.
// Si la cuenta no tiene ese curso, el botón lleva a la página del curso (allí puede verlo y desbloquearlo).
import { Link as EnlaceRuta } from 'react-router-dom';
import { LocalLink as Link, useLocalPath, useT } from '../../i18n';
import { cursoDeVirtud, siguienteDeVirtud } from '../../lib/cursoDeVirtud.js';
import { useCursosBloqueados } from '../../formacion/cursosBloqueados';
import { useCatalogo } from '../../formacion/useFormacion';
import { useModuloProgreso } from '../../formacion/useModulo';
import { useIndiceCursos } from '../../formacion/contenidoCursos';
import { TEXTO_VIRTUD } from '../MapaCaracter';
import { Esqueleto } from '../Esqueleto';
import { FONT_BODY, GOLD_REF, NAVY, PAPER, barraFondo, botonPrimario, parrafo, rotulo, tarjeta, titulo } from '../tokens';

// La tarjeta es azul marino (la protagonista de la página, como el reto en Hoy). Sobre ella: el botón principal
// (claro) solo cuando la lección es tuya; si el curso no lo tienes, un botón secundario y un texto honesto.
const SUAVE = 'rgba(255,255,255,0.72)';
const principal = { ...botonPrimario, color: NAVY, background: PAPER, boxShadow: 'none' };
const secundario = { ...botonPrimario, color: PAPER, background: 'transparent', border: '1px solid rgba(255,255,255,0.45)', boxShadow: 'none' };

const CURSOS_DE_VIRTUD = new Set([2, 3, 4]);

/**
 * La estructura del curso (de la base de datos: formacion/contenidoCursos.js; para elegir la lección siguiente basta
 * con ella, sin el contenido). null mientras llega.
 */
function useCurso(numero) {
  const { cursos, listo } = useIndiceCursos();
  if (!CURSOS_DE_VIRTUD.has(numero) || !listo) return null;
  const curso = cursos[numero - 1];
  return curso?.pasos?.length ? curso : null;
}

/** El único botón del bloque: la lección concreta (o la página del curso si no lo tiene). */
function BotonLeccion({ virtud, nombre, userId, temperamento }) {
  const { t } = useT();
  const lp = useLocalPath();
  const numero = cursoDeVirtud(virtud);
  const datos = useCurso(numero);
  const progreso = useModuloProgreso(userId, `curso${numero}`, numero);
  const catalogo = useCatalogo();
  const bloqueo = useCursosBloqueados().estado(numero);
  const nota = { ...parrafo, fontSize: 16, margin: '10px 0 0', color: SUAVE };
  const curso = `/app/formacion/curso-${numero}`;

  if (bloqueo.motivo === 'calendario') return <p style={nota}>{t('camino.pagina.virtud.cerrado', { texto: bloqueo.texto })}</p>;
  if (bloqueo.motivo === 'compra') {
    return (
      <>
        <Link to={curso} style={secundario}>{t('camino.pagina.virtud.ver_curso')}</Link>
        <p style={nota}>{t('camino.pagina.virtud.ver_curso_nota', { virtud: nombre.toLowerCase() })}</p>
      </>
    );
  }
  if (!datos || progreso.cargando) return <Esqueleto alto={44} ancho={280} style={{ borderRadius: 999, opacity: 0.25 }} />;

  const sig = siguienteDeVirtud({ virtud, datos, completados: progreso.completados, temperamento });
  if (!sig) return null;
  if (sig.completo) {
    return (
      <>
        <Link to={curso} style={secundario}>{t('camino.pagina.virtud.repasar', { virtud: nombre })}</Link>
        <p style={nota}>{t('camino.pagina.virtud.repasar_nota')}</p>
      </>
    );
  }

  // Los minutos, solo si el paso es un vídeo y el catálogo trae su duración.
  const segundos = sig.paso.vimeoId
    ? catalogo.cursos?.flatMap((c) => c.lecciones ?? []).find((l) => String(l.vimeoId) === String(sig.paso.vimeoId))?.duracion
    : null;
  const minutos = segundos ? t('camino.pagina.virtud.minutos', { n: Math.max(1, Math.round(segundos / 60)) }) : '';
  const donde = sig.introduccion ? t('camino.pagina.virtud.introduccion')
    : sig.modulo ? t('camino.pagina.virtud.modulo', { n: sig.modulo }) : t('camino.pagina.virtud.curso');
  return (
    <>
      <EnlaceRuta to={{ pathname: lp(curso), hash: `#${sig.paso.id}` }} style={principal} title={sig.paso.titulo}>
        {t(sig.empezado ? 'camino.pagina.virtud.continuar' : 'camino.pagina.virtud.empezar', { virtud: nombre, donde })}{minutos}
      </EnlaceRuta>
    </>
  );
}

/** Por qué toca esta virtud, con los datos del test si aclaran algo (p. ej. que no es la más baja). */
function Motivo({ ciclo, clave, valores }) {
  const { t } = useT();
  if (ciclo.motivo === 'elegida') return t('portal.hoy.fin_ciclo.motivo_elegida');
  if (ciclo.motivo === 'test') return t('camino.pagina.virtud.motivo.test');
  const mia = valores?.[clave];
  const [otra, pct] = Object.entries(valores ?? {}).filter(([k]) => k !== clave).sort((a, b) => a[1] - b[1])[0] ?? [];
  if (typeof mia === 'number' && typeof pct === 'number' && pct < mia) {
    const nombreOtra = t(`camino.habitos.virtudes.${otra === 'dominio' ? 'dominio_de_si' : otra}`).toLowerCase();
    return t('camino.pagina.virtud.motivo.temperamento_no_mas_baja', { otra: nombreOtra, pct: Math.round(pct) });
  }
  return t('camino.pagina.virtud.motivo.temperamento');
}

/** `rotulo`: otro rótulo encima del título. `sinLeccion`: sin el botón que lleva a la formación (en Camino, el ciclo solo dice qué virtud trabajan tus retos). */
export default function VirtudActual({ ciclo, virtud, dia, terminado, userId, temperamento, valores = null, estado = null, sinLeccion = false, rotulo: rotuloTexto = null }) {
  const { t } = useT();
  const nombre = t(`camino.habitos.virtudes.${virtud}`);
  const clave = virtud === 'dominio_de_si' ? 'dominio' : virtud;

  return (
    <section style={{ ...tarjeta, background: NAVY, border: 'none', color: PAPER, padding: '18px 24px 20px', height: '100%', boxSizing: 'border-box' }} aria-labelledby="vl-virtud-actual">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '4px 16px', flexWrap: 'wrap' }}>
        <div style={{ ...rotulo, color: SUAVE }}>{rotuloTexto ?? t('camino.pagina.virtud.rotulo')}</div>
        {estado}
      </div>
      <h2 id="vl-virtud-actual" style={{ ...titulo(32), color: PAPER, margin: '6px 0 8px' }}>
        {t('camino.pagina.virtud.titulo', { virtud: nombre.toLowerCase() })}
        {/* Sin «Día n de 30» (5-dic-2026: sin contadores): el plazo lo cuenta solo la barra de abajo. */}
        {terminado && <span style={{ fontWeight: 400, color: SUAVE }}>{' · '}{t('camino.pagina.virtud.completado')}</span>}
      </h2>

      <p style={{ ...parrafo, lineHeight: 1.5, color: PAPER }}>{TEXTO_VIRTUD[clave]?.cultivar}</p>
      <p style={{ ...parrafo, lineHeight: 1.5, margin: '6px 0 0', color: SUAVE }}><Motivo ciclo={ciclo} clave={clave} valores={valores} /></p>

      {/* El ciclo de 30 días, solo como barra (su texto queda para lectores de pantalla). Dorado = en curso. */}
      <div role="progressbar" aria-valuemin={0} aria-valuemax={ciclo.dias} aria-valuenow={Math.min(dia, ciclo.dias)}
           aria-label={t('camino.pagina.virtud.progreso_aria', { n: dia, total: ciclo.dias })}
           style={{ ...barraFondo, height: 8, background: 'rgba(255,255,255,0.18)', margin: sinLeccion ? '14px 0 4px' : '14px 0 16px' }}>
        <div style={{ width: `${Math.min(100, (dia / ciclo.dias) * 100)}%`, height: '100%', borderRadius: 999, background: GOLD_REF, transition: 'width 500ms ease' }} />
      </div>

      {!sinLeccion && <BotonLeccion virtud={virtud} nombre={nombre} userId={userId} temperamento={temperamento} />}
    </section>
  );
}
