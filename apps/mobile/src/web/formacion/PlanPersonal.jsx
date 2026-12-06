// Dos vistas de Formación que salen de la barra blanca (Álvaro, 26-nov-2026):
//   · modo 'cuadernos' → «Tus cuadernos»: los ejercicios de cada curso, por cuadernos (antes se llamaba «Plan de
//     crecimiento personal»). Sin los tests que pasan al plan.
//   · modo 'crecimiento' → «Plan de crecimiento personal»: solo los ejercicios de reflexión sobre uno mismo
//     (formacion/planCrecimiento.js), por curso.
// Las pestañas son píldoras (Pildoras.jsx), como en el resto del portal.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLocalPath, tx, perezoso, idiomaActual } from '../i18n';
import { pasosDelUsuario } from './flujoModulo';
import { useModuloProgreso } from './useModulo';
import { VistaCuaderno } from './Modulo';
import { useCursoCompleto, useIndiceCursos } from './contenidoCursos';
import { useLikes, minutoDe, fijarInicio } from './useLikes';
import { etiquetaModulo, moduloDelPaso } from './flujoModulo';
import { PASOS_DEL_PLAN, PLAN_CRECIMIENTO } from './planCrecimiento';
import Pildoras from './Pildoras';
import FlujoCertificado, { formacionCompletada, plantillaDe } from './Certificado';
import EtiquetaVence, { useVenceFormacion } from './EtiquetaVence';
import { MUTED, NAVY, GOLD_REF, GOLD_REF_DK, LINE, FONT_SLAB, FONT_BODY, eyebrow, tarjeta, titulo, parrafo, botonPrimario, RADIO_PILL } from '../app/tokens';

// «Mi formación» (Álvaro, 3-dic): Curso 1…7 (ejercicios, notas y, debajo, los vídeos favoritos de ese curso)
// y «Certificado».
const CURSOS_CFG = perezoso(() => [1, 2, 3, 4, 5, 6, 7]
  .map((n) => ({ label: tx('portal.formacion.curso_n', { n }), cursoId: `curso${n}`, cursoNum: n, data: true, favoritos: true }))
  .concat([{ label: tx('portal.formacion.certificado.pestana'), certificado: true }]));

const MODOS = perezoso(() => ({
  cuadernos: {
    titulo: tx('portal.formacion.cuadernos'),
    texto: tx('portal.formacion.cuadernos_texto'),
    pestanas: CURSOS_CFG,
  },
  crecimiento: {
    titulo: tx('portal.formacion.plan_crecimiento'),
    texto: tx('portal.formacion.plan_texto'),
    pestanas: PLAN_CRECIMIENTO.map((c) => ({ label: tx('portal.formacion.curso_n', { n: c.curso }), cursoId: `curso${c.curso}`, cursoNum: c.curso, data: true, solo: new Set(c.pasos) })),
  },
}));

function TabProximamente() {
  return (
    <div style={{ ...tarjeta, textAlign: 'center', padding: '40px 24px' }}>
      <div style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY, marginBottom: 8 }}>{tx('portal.formacion.proximamente')}</div>
      <p style={{ ...parrafo, color: MUTED }}>{tx('portal.formacion.cuaderno_proximamente')}</p>
    </div>
  );
}

// El curso se pide a la base de datos (entero si la cuenta lo tiene). `solo`: solo esos pasos (el plan); si no, todos
// menos los del plan.
function TabCuaderno({ userId, cursoId, cursoNum, irAlEjercicio, solo = null, favoritos = false }) {
  const { curso: data } = useCursoCompleto(cursoNum);
  const progreso = useModuloProgreso(userId, cursoId, cursoNum);
  const pasos = pasosDelUsuario(data, null);
  const irA = irAlEjercicio ? (pasoId) => irAlEjercicio(cursoNum, pasoId) : null;

  return (
    <VistaCuaderno
      pasos={pasos}
      completados={progreso.completados}
      onIrA={irA}
      onEditar={irA}
      userId={userId}
      cursoId={cursoId}
      temperamento={null}
      soloIds={solo}
      excluirIds={solo ? null : PASOS_DEL_PLAN}
      sinNotas={Boolean(solo)}
      pasosNotas={data?.pasos?.filter((p) => p.tipo !== 'noop') ?? null}
      pestanaExtra={favoritos && irAlEjercicio ? { id: 'favoritos', titulo: tx('portal.formacion.favoritos'), contenido: <TabFavoritos userId={userId} irAlEjercicio={irAlEjercicio} cursoNum={cursoNum} /> } : null}
    />
  );
}

// Los vídeos con «me gusta», del más reciente al más antiguo: curso, módulo, vídeo, minuto y acceso directo.
function TabFavoritos({ userId, irAlEjercicio, cursoNum = null }) {
  const { likes, listo } = useLikes(userId);
  const { cursos } = useIndiceCursos();
  const lista = Object.entries(likes)
    .map(([pasoId, l]) => {
      const curso = cursos.find((c) => Number(c.curso) === Number(l.curso));
      const paso = curso?.pasos?.find((p) => p.id === pasoId);
      const mod = curso?.pasos ? moduloDelPaso(curso.pasos, pasoId) : null;
      const modulo = !mod ? '' : mod.introduccion ? tx('portal.curso.introduccion') : etiquetaModulo(mod.numero, tx);
      return { pasoId, ...l, curso: Number(l.curso), cursoTitulo: tx(`portal.formacion.cursos.${l.curso}`), paso, modulo };
    })
    .filter((f) => cursoNum == null || f.curso === Number(cursoNum))
    .sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)));

  // Filas con el mismo formato que las del cuaderno (título y, debajo, módulo · minuto).
  if (listo && !lista.length) return <p style={{ ...parrafo, color: MUTED, padding: '14px 0', margin: 0 }}>{tx('portal.formacion.favoritos_vacio')}</p>;
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {lista.map((f) => (
        <div key={f.pasoId} style={{ padding: '14px 0', borderTop: `1px solid ${LINE}`, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontFamily: FONT_SLAB, fontSize: 16, fontWeight: 600, color: NAVY, lineHeight: 1.35 }}>{f.paso?.titulo || f.cursoTitulo}</span>
            <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>{f.modulo ? `${f.modulo} · ` : ''}{tx('portal.formacion.minuto', { m: minutoDe(f.segundo) })}</span>
          </div>
          <button type="button" onClick={() => { fijarInicio(f.pasoId, f.segundo); irAlEjercicio(f.curso, f.pasoId); }} style={{
            fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: GOLD_REF_DK, background: 'none', border: 'none', padding: 4, cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
          }}>{tx('portal.formacion.ver_video')} →</button>
        </div>
      ))}
    </div>
  );
}

// «Certificado»: si la formación está completa, se ve y se comparte; si no, qué falta para obtenerlo.
function TabCertificado({ userId }) {
  const [abierto, setAbierto] = useState(false);
  const completa = formacionCompletada(userId);
  return (
    <div style={{ ...tarjeta, textAlign: 'center', padding: '40px 24px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <img src={plantillaDe(idiomaActual())} alt="" aria-hidden style={{ width: 'min(360px, 100%)', borderRadius: 6, boxShadow: '0 8px 24px rgba(15,29,56,0.18)', opacity: completa ? 1 : 0.45, filter: completa ? 'none' : 'grayscale(0.6)' }} />
      <h2 style={{ ...titulo(24), margin: '8px 0 0' }}>{completa ? tx('portal.formacion.certificado.tab_listo') : tx('portal.formacion.certificado.tab_pendiente')}</h2>
      <p style={{ ...parrafo, color: MUTED, margin: 0, maxWidth: 460 }}>{completa ? tx('portal.formacion.certificado.tab_listo_texto') : tx('portal.formacion.certificado.tab_pendiente_texto')}</p>
      {completa && (
        <button type="button" onClick={() => setAbierto(true)} style={{ ...botonPrimario, marginTop: 6 }}>{tx('portal.formacion.certificado.ver')} →</button>
      )}
      {abierto && <FlujoCertificado userId={userId} onCerrar={() => setAbierto(false)} />}
    </div>
  );
}

export default function PlanPersonal({ userId, onVolver, modo = 'cuadernos' }) {
  const m = MODOS[modo] ?? MODOS.cuadernos;
  const [tab, setTab] = useState(0);
  const navigate = useNavigate();
  const localPath = useLocalPath();
  const cfg = m.pestanas[tab] ?? m.pestanas[0];
  const vence = useVenceFormacion(userId);

  const irAlEjercicio = (cursoNum, pasoId) => navigate(localPath(`/app/formacion/curso-${cursoNum}`) + (pasoId ? `#${pasoId}` : ''));

  return (
    <div style={{ maxWidth: 960, margin: '0 auto' }}>
      <button type="button" onClick={onVolver} style={{
        fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
        background: 'none', border: 'none', padding: 0, cursor: 'pointer', marginBottom: 16,
        display: 'inline-flex', alignItems: 'center', gap: 6,
      }}>
        {tx('portal.formacion.volver')}
      </button>
      {/* Mi formación: cuándo vence, a la derecha del todo (Álvaro, 5-dic). */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <div style={eyebrow}>{tx('portal.formacion.cta.tu_formacion')}</div>
          <h1 style={{ ...titulo(24), margin: '8px 0 6px' }}>{m.titulo}</h1>
        </div>
        {modo === 'cuadernos' && <EtiquetaVence hasta={vence} style={{ marginLeft: 'auto' }} />}
      </div>
      <p style={{ ...parrafo, margin: '0 0 16px' }}>{m.texto}</p>

      <div style={{ marginBottom: 20 }}>
        <Pildoras etiqueta={m.titulo} activa={tab} onCambiar={setTab}
                  opciones={m.pestanas.map((p, i) => ({ id: i, titulo: p.label }))} llenar />
      </div>

      {cfg.certificado ? (
        <TabCertificado userId={userId} />
      ) : cfg.data ? (
        <>
        <TabCuaderno
          key={`${modo}-${cfg.cursoId}`}
          userId={userId}
          cursoId={cfg.cursoId}
          cursoNum={cfg.cursoNum}
          irAlEjercicio={irAlEjercicio}
          solo={cfg.solo ?? null}
          favoritos={Boolean(cfg.favoritos)}
        />
        </>
      ) : (
        <TabProximamente />
      )}
    </div>
  );
}
