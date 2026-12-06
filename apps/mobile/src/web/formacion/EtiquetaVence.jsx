import { useT } from '../i18n';
import { useLlaves } from '../account/useLlaves';
import { FONT_BODY, GOLD_REF_DK, GOLD_REF_LT, MUTED } from '../app/tokens';
import { diasHasta, partesRestantes, intensidad } from '../lib/vencimiento';

// Vencimiento del acceso (Álvaro, 5-dic): etiqueta pequeña, gris lejos de la fecha; el color sube al acercarse y es
// pleno cuando queda un mes o menos. Es una etiqueta, no un botón. Sin fecha de fin (acceso indefinido): nada.
export default function EtiquetaVence({ hasta, style }) {
  const { t, lang } = useT();
  const dias = diasHasta(hasta);
  if (dias === null || dias < 0) return null;
  const plural = new Intl.PluralRules(lang);
  const unidad = (clave, n) => { const f = t(`portal.formacion.vence.${clave}`); return `${n} ${f?.[plural.select(n)] ?? f?.other ?? ''}`; };
  const { anios, dias: resto } = partesRestantes(dias);
  const tiempo = [anios ? unidad('anio', anios) : null, resto || !anios ? unidad('dia', resto) : null].filter(Boolean).join(` ${t('portal.formacion.vence.y')} `);
  const fecha = new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${String(hasta).slice(0, 10)}T12:00:00`));
  const pct = Math.round(intensidad(dias) * 100);
  return (
    <span style={{
      display: 'inline-block', fontFamily: FONT_BODY, fontSize: 12.5, fontWeight: pct >= 100 ? 600 : 500, lineHeight: 1.3,
      color: `color-mix(in srgb, ${GOLD_REF_DK} ${pct}%, ${MUTED})`,
      background: `color-mix(in srgb, ${GOLD_REF_LT} ${Math.round(pct * 0.35)}%, rgba(27,42,74,0.05))`,
      padding: '4px 10px', borderRadius: 999, whiteSpace: 'nowrap', ...style,
    }}>
      {dias === 0 ? t('portal.formacion.vence.hoy') : t('portal.formacion.vence.etiqueta', { fecha, tiempo })}
    </span>
  );
}

// Fecha de fin de la formación completa (llave 'cursos'); null si no tiene o es indefinida.
// Solo en desarrollo: ?vence=20 (o sessionStorage vl-sim-vence) simula que quedan 20 días.
export function useVenceFormacion(userId) {
  const { hasta } = useLlaves(userId);
  let sim = null;
  if ((process.env.NODE_ENV !== 'production') && typeof window !== 'undefined') {
    try {
      const p = new URLSearchParams(window.location.search);
      if (p.has('vence')) { if (p.get('vence')) sessionStorage.setItem('vl-sim-vence', p.get('vence')); else sessionStorage.removeItem('vl-sim-vence'); }
      const n = sessionStorage.getItem('vl-sim-vence');
      if (n) sim = new Date(Date.now() + Number(n) * 864e5).toISOString().slice(0, 10);
    } catch { /* nada */ }
  }
  return sim ?? hasta?.cursos ?? null;
}
