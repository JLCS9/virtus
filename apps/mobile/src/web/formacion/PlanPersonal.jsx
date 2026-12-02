// Dos vistas de Formación que salen de la barra blanca (Álvaro, 26-nov-2026):
//   · modo 'cuadernos' → «Tus cuadernos»: los ejercicios de cada curso, por cuadernos (antes se llamaba «Plan de
//     crecimiento personal»). Sin los tests que pasan al plan.
//   · modo 'crecimiento' → «Plan de crecimiento personal»: solo los ejercicios de reflexión sobre uno mismo
//     (formacion/planCrecimiento.js), por curso.
// Las pestañas son píldoras (Pildoras.jsx), como en el resto del portal.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLocalPath, tx, perezoso } from '../i18n';
import { pasosDelUsuario } from './flujoModulo';
import { useModuloProgreso } from './useModulo';
import { VistaCuaderno } from './Modulo';
import { useCursoCompleto } from './contenidoCursos';
import { PASOS_DEL_PLAN, PLAN_CRECIMIENTO } from './planCrecimiento';
import Pildoras from './Pildoras';
import { MUTED, NAVY, GOLD_REF_DK, FONT_SLAB, FONT_BODY, eyebrow, tarjeta, titulo, parrafo } from '../app/tokens';

const CURSOS_CFG = perezoso(() => [
  { label: 'Cuaderno 1', cursoId: 'curso1', cursoNum: 1, data: true },
  { label: 'Cuaderno 2', cursoId: 'curso2', cursoNum: 2, data: true },
  { label: 'Cuaderno 3', cursoId: 'curso3', cursoNum: 3, data: true },
  { label: 'Cuaderno 4', cursoId: 'curso4', cursoNum: 4, data: true },
  { label: 'Cuaderno 5', cursoId: 'curso5', cursoNum: 5, data: true },
  { label: 'Cuaderno 6', cursoId: null, cursoNum: 6, data: null },
].map((c) => ({ ...c, label: tx('portal.formacion.cuaderno_n', { n: c.cursoNum }) })));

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
function TabCuaderno({ userId, cursoId, cursoNum, irAlEjercicio, solo = null }) {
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
    />
  );
}

export default function PlanPersonal({ userId, onVolver, modo = 'cuadernos' }) {
  const m = MODOS[modo] ?? MODOS.cuadernos;
  const [tab, setTab] = useState(0);
  const navigate = useNavigate();
  const localPath = useLocalPath();
  const cfg = m.pestanas[tab] ?? m.pestanas[0];

  const irAlEjercicio = (cursoNum, pasoId) => navigate(localPath(`/app/formacion/curso-${cursoNum}`) + (pasoId ? `#${pasoId}` : ''));

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      <button type="button" onClick={onVolver} style={{
        fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: GOLD_REF_DK,
        background: 'none', border: 'none', padding: 0, cursor: 'pointer', marginBottom: 16,
        display: 'inline-flex', alignItems: 'center', gap: 6,
      }}>
        {tx('portal.formacion.volver')}
      </button>
      <div style={eyebrow}>{tx('portal.formacion.cta.tu_formacion')}</div>
      <h1 style={{ ...titulo(24), margin: '8px 0 6px' }}>{m.titulo}</h1>
      <p style={{ ...parrafo, margin: '0 0 16px' }}>{m.texto}</p>

      <div style={{ marginBottom: 20 }}>
        <Pildoras etiqueta={m.titulo} activa={tab} onCambiar={setTab}
                  opciones={m.pestanas.map((p, i) => ({ id: i, titulo: p.label }))} />
      </div>

      {cfg.data ? (
        <TabCuaderno
          key={`${modo}-${cfg.cursoId}`}
          userId={userId}
          cursoId={cfg.cursoId}
          cursoNum={cfg.cursoNum}
          irAlEjercicio={irAlEjercicio}
          solo={cfg.solo ?? null}
        />
      ) : (
        <TabProximamente />
      )}
    </div>
  );
}
