// Los hábitos de hoy: una casilla por hábito (un solo gesto) y, si alguno está «en revisión», la
// pregunta de qué hacer con él. Solo pinta y guarda las marcas; las reglas están en lib/habitos.js.
// La casilla responde al instante: se pinta el cambio en cuanto se toca y se guarda por detrás (si falla,
// vuelve atrás y avisa). Toda la fila es pulsable, no solo el cuadradito.
import { useRef, useState } from 'react';
import { actualizarHabito, desmarcarHabito, marcarHabito } from '../../account/caminoDiario';
import { useT } from '../../i18n';
import { avance, decision, diasDelCiclo, fechasDe, resumenDelCiclo, tieneCasilla } from '../../lib/habitos.js';
import { LocalLink as Link } from '../../i18n';
import { virtudDeHabito } from '../../lib/diaCamino.js';
import { FONT_BODY, INK, LINE, MUTED, NAVY, PAPER, botonContorno, botonSobreClaro, eyebrow, parrafo, tarjeta } from '../tokens';
import { IconoCheck } from '../Iconos';
import QueEs from './QueEs';

/** «Activo · 3 esta semana», «En prueba · Prueba: 4 días más», «En revisión»… */
export function resumenDeHabito(t, habito, a) {
  const estado = t(`camino.habitos.estados.${habito.estado}`);
  if (habito.estado === 'en_prueba') return `${estado} · ${t('camino.habitos.prueba', { n: a.diasDePrueba })}`;
  if (habito.estado === 'activo') return `${estado} · ${t('camino.habitos.ventana', { n: a.ventana, total: a.objetivo })}`;
  return `${estado} · ${t('camino.habitos.semana', { n: a.semana })}`;
}

/**
 * Lo mismo, contado sobre el ciclo en curso (el único marco de tiempo de Hoy y Camino): «5 de 8 días de este
 * ciclo». `conEstado: false` omite «Activo» cuando todos los hábitos lo están (no aporta nada).
 */
function resumenEnCiclo(t, habito, fechas, hoy, ciclo, config, conEstado) {
  const estado = t(`camino.habitos.estados.${habito.estado}`);
  if (habito.estado === 'en_prueba') return `${estado} · ${t('camino.habitos.prueba', { n: avance(habito, fechas, hoy, config).diasDePrueba })}`;
  const { hechos, total } = resumenDelCiclo(diasDelCiclo({ ciclo, hoy, desde: habito.alta_en, valor: (f) => (fechas.has(f) ? 'si' : 'sin') }));
  // Hoy cuenta en el total aunque aún no esté marcado: «0 de 1» el primer día, no «0 de 0».
  const dias = t('camino.habitos.en_ciclo', { n: hechos, total: Math.max(total, hechos) + (fechas.has(hoy) ? 0 : 1) });
  return conEstado ? `${estado} · ${dias}` : dias;
}

export default function HabitosHoy({ habitos, marcas, hoy, userId, config, onCambio, ciclo = null }) {
  const { t } = useT();
  const [error, setError] = useState(false);
  const [ajustando, setAjustando] = useState(null); // { id, texto }
  const visibles = habitos.filter(tieneCasilla);
  if (!visibles.length) return null;
  const todosActivos = visibles.every((h) => h.estado === 'activo');
  const virtudCiclo = ciclo ? virtudDeHabito(ciclo.virtud) : null;
  const sinHabitoDelCiclo = virtudCiclo && !visibles.some((h) => h.virtud === virtudCiclo);

  async function guardar(accion) {
    setError(false);
    try { await accion(); onCambio(); } catch { setError(true); }
  }
  // Marcar y desmarcar al instante. `deseado` es lo que el usuario ha dejado puesto en cada hábito mientras
  // se guarda; si toca varias veces seguidas, se guarda lo último (nunca dos peticiones a la vez por hábito).
  const [deseado, setDeseado] = useState({}); // { [habitoId]: true | false }
  const ultimo = useRef({});
  const enviando = useRef(new Set());
  async function alternar(h, marcado) {
    const quiere = !marcado;
    ultimo.current[h.id] = quiere;
    setDeseado((d) => ({ ...d, [h.id]: quiere }));
    setError(false);
    if (enviando.current.has(h.id)) return; // ya hay un guardado en marcha: al acabar enviará lo último
    enviando.current.add(h.id);
    try {
      let enviado;
      do {
        enviado = ultimo.current[h.id];
        await (enviado ? marcarHabito(userId, h.id, hoy) : desmarcarHabito(h.id, hoy));
      } while (ultimo.current[h.id] !== enviado);
      await onCambio();
    } catch {
      setError(true);
    } finally {
      enviando.current.delete(h.id);
      // Ya está guardado y recargado (o ha fallado): manda lo que diga la base de datos.
      setDeseado((d) => { const { [h.id]: _, ...resto } = d; return resto; });
    }
  }
  const decidir = (h, quehacer, texto) => guardar(async () => {
    await actualizarHabito(h.id, decision(quehacer, hoy, texto));
    setAjustando(null);
  });

  return (
    <section style={{ ...tarjeta, gridColumn: '1 / -1' }} aria-label={t('camino.habitos.eyebrow')}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><div style={eyebrow}>{t('camino.habitos.eyebrow')}</div><QueEs clave="habitos" /></div>
      <ul style={{ listStyle: 'none', margin: '14px 0 0', padding: 0, display: 'grid', gap: 12 }}>
        {visibles.map((h) => {
          const fechas = fechasDe(marcas, h.id);
          const marcado = deseado[h.id] ?? fechas.has(hoy);
          return (
            <li key={h.id} style={{ borderTop: `1px solid ${LINE}`, paddingTop: 12 }}>
              <button
                type="button" role="checkbox" aria-checked={marcado} aria-label={t('camino.habitos.marcar', { texto: h.texto })}
                onClick={() => alternar(h, marcado)} className="vl-habito-fila"
                style={{
                  display: 'flex', alignItems: 'center', gap: 14, width: '100%', minHeight: 48, padding: '4px 0', margin: 0,
                  background: 'none', border: 'none', borderRadius: 10, textAlign: 'left', cursor: 'pointer', touchAction: 'manipulation',
                }}
              >
                <span aria-hidden style={{
                  flex: '0 0 28px', width: 28, height: 28, borderRadius: 8, display: 'grid', placeItems: 'center', boxSizing: 'border-box',
                  border: `2px solid ${NAVY}`, background: marcado ? NAVY : PAPER, color: PAPER, transition: 'background 120ms ease',
                }}>
                  {marcado && <IconoCheck width={16} height={16} />}
                </span>
                <span style={{ minWidth: 0, display: 'block' }}>
                  <span style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.45, color: INK }}>{h.texto}</span>
                  <span style={{ display: 'block', fontFamily: FONT_BODY, fontSize: 16, color: MUTED }}>
                    {t(`camino.habitos.virtudes.${h.virtud}`)} · {ciclo ? resumenEnCiclo(t, h, fechas, hoy, ciclo, config, !todosActivos) : resumenDeHabito(t, h, avance(h, fechas, hoy, config))}
                  </span>
                </span>
              </button>

              {h.estado === 'en_revision' && (
                <div style={{ marginTop: 10, paddingLeft: 46 }}>
                  <p style={{ ...parrafo, fontSize: 16, color: INK, marginBottom: 10 }}>{t('camino.habitos.revision.pregunta')}</p>
                  {ajustando?.id === h.id ? (
                    <div style={{ display: 'grid', gap: 10 }}>
                      <input
                        type="text" maxLength={200} value={ajustando.texto} aria-label={t('camino.habitos.revision.texto')}
                        onChange={(e) => setAjustando({ id: h.id, texto: e.target.value })}
                        style={{ fontFamily: FONT_BODY, fontSize: 16, color: INK, background: '#fff', border: `1px solid ${LINE}`, borderRadius: 12, padding: '12px 14px', minHeight: 48 }}
                      />
                      <div>
                        <button type="button" disabled={!ajustando.texto.trim()} onClick={() => decidir(h, 'ajustar', ajustando.texto)} style={botonSobreClaro}>
                          {t('camino.habitos.revision.guardar')}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                      <button type="button" onClick={() => setAjustando({ id: h.id, texto: h.texto })} style={botonContorno}>{t('camino.habitos.revision.ajustar')}</button>
                      <button type="button" onClick={() => decidir(h, 'mantener')} style={botonContorno}>{t('camino.habitos.revision.mantener')}</button>
                      <button type="button" onClick={() => decidir(h, 'dejar')} style={botonContorno}>{t('camino.habitos.revision.dejar')}</button>
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {sinHabitoDelCiclo && (
        <p style={{ ...parrafo, borderTop: `1px solid ${LINE}`, marginTop: 12, paddingTop: 12 }}>
          {t('camino.habitos.sin_del_ciclo', { virtud: t(`camino.habitos.virtudes.${virtudCiclo}`).toLowerCase() })}{' '}
          <Link to="/app/perfil?seccion=habitos" style={{ color: NAVY, fontWeight: 600 }}>{t('camino.habitos.anadir_del_ciclo')}</Link>
        </p>
      )}
      {error && <p role="alert" style={{ ...parrafo, fontSize: 16, color: '#9b1c1c', marginTop: 12 }}>{t('camino.error_guardar')}</p>}
    </section>
  );
}
