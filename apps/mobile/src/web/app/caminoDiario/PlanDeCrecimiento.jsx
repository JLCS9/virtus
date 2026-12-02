// «Tu plan de crecimiento personal»: los tres pasos para que el portal se ajuste a la persona, que ya no se
// piden en la bienvenida — medir su carácter (el test), elegir sus primeros hábitos y añadir a su gente
// cercana —. Se enseña en Hoy mientras falte alguno; hecho todo, desaparece. «Más adelante» lo esconde en
// este navegador. Cada paso se hace desde aquí mismo: el test (sin formulario, vuelve al portal), un hábito
// nuevo (el mismo popup de la pestaña Camino) y una persona nueva (el test corto de «Tu entorno»).
import { useState } from 'react';
import { LocalLink as Link, useT } from '../../i18n';
import { tieneCasilla } from '../../lib/habitos.js';
import { FONT_BODY, GOLD_REF, INK, LINE, MUTED, NAVY, PAPER, botonContorno, eyebrow, parrafo, tarjeta, titulo } from '../tokens';
import { IconoCheck } from '../Iconos';
import { useCaracter } from '../useCaracter';
import { usePersonas } from '../usePersonas';
import { ModalNuevoHabito } from './ListaHabitos';
import QueEs from './QueEs';

/** Cuántas personas cercanas pide el plan. */
export const PERSONAS_DEL_PLAN = 3;

function Paso({ hecho, titulo: nombre, detalle, children }) {
  return (
    <li style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', borderTop: `1px solid ${LINE}`, padding: '14px 0' }}>
      <span aria-hidden style={{
        flex: '0 0 28px', width: 28, height: 28, borderRadius: '50%', display: 'grid', placeItems: 'center', boxSizing: 'border-box',
        background: hecho ? GOLD_REF : PAPER, border: `2px solid ${hecho ? GOLD_REF : LINE}`, color: '#fff',
      }}>{hecho && <IconoCheck width={16} height={16} />}</span>
      <div style={{ flex: '1 1 220px', minWidth: 0, fontFamily: FONT_BODY }}>
        <div style={{ fontSize: 18, fontWeight: 600, color: hecho ? MUTED : NAVY }}>{nombre}</div>
        <div style={{ fontSize: 16, color: MUTED }}>{detalle}</div>
      </div>
      {!hecho && children}
    </li>
  );
}

export default function PlanDeCrecimiento({ camino }) {
  const { t } = useT();
  const caracter = useCaracter();
  const personas = usePersonas();
  const [modal, setModal] = useState(false);
  const clave = `vl-plan-luego:${camino.userId}`;
  const [oculto, setOculto] = useState(() => { try { return localStorage.getItem(clave) === '1'; } catch { return false; } });

  if (caracter.fila === undefined || personas.cargando) return null; // aún cargando: no se pinta a medias
  const conTest = Boolean(caracter.fila);
  const nHabitos = camino.habitos.filter(tieneCasilla).length;
  const nPersonas = personas.lista.length;
  const hechos = [conTest, nHabitos > 0, nPersonas >= PERSONAS_DEL_PLAN].filter(Boolean).length;
  if (hechos === 3 || oculto) return null;

  const luego = () => { try { localStorage.setItem(clave, '1'); } catch { /* sin almacenamiento */ } setOculto(true); };
  const accion = { ...botonContorno, textDecoration: 'none' };

  return (
    <section style={{ ...tarjeta, gridColumn: '1 / -1' }} aria-label={t('camino.plan.titulo')}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={eyebrow}>{t('camino.plan.eyebrow')}</div><QueEs clave="plan" /></div>
        <span style={{ fontFamily: FONT_BODY, fontSize: 16, color: MUTED }}>{t('camino.plan.progreso', { n: hechos, total: 3 })}</span>
      </div>
      <h2 style={{ ...titulo(26), margin: '10px 0 6px' }}>{t('camino.plan.titulo')}</h2>
      <p style={{ ...parrafo, margin: '0 0 12px', color: INK }}>{t('camino.plan.texto')}</p>

      <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
        <Paso hecho={conTest} titulo={t('camino.plan.caracter.titulo')} detalle={t(conTest ? 'camino.plan.caracter.hecho' : 'camino.plan.caracter.detalle')}>
          <Link to="/tests/caracter?desde=portal" style={accion}>{t('camino.plan.caracter.accion')}</Link>
        </Paso>
        <Paso hecho={nHabitos > 0} titulo={t('camino.plan.habitos.titulo')} detalle={t(nHabitos > 0 ? 'camino.plan.habitos.hecho' : 'camino.plan.habitos.detalle', { n: nHabitos })}>
          <button type="button" onClick={() => setModal(true)} style={accion}>{t('camino.plan.habitos.accion')}</button>
        </Paso>
        <Paso hecho={nPersonas >= PERSONAS_DEL_PLAN} titulo={t('camino.plan.personas.titulo')} detalle={t('camino.plan.personas.detalle', { n: nPersonas, total: PERSONAS_DEL_PLAN })}>
          <Link to="/app/personas/nueva" style={accion}>{t('camino.plan.personas.accion')}</Link>
        </Paso>
      </ul>

      <div style={{ borderTop: `1px solid ${LINE}`, paddingTop: 12 }}>
        <button type="button" onClick={luego} style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, color: MUTED, textDecoration: 'underline' }}>
          {t('camino.plan.luego')}
        </button>
      </div>

      {modal && (
        <ModalNuevoHabito t={t} userId={camino.userId} hoy={camino.hoy}
          onHecho={() => { setModal(false); camino.recargar(); }} onCerrar={() => setModal(false)} />
      )}
    </section>
  );
}
