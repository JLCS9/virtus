// Un día del Camino, para leer: todo lo que la persona escribió ese día (sus reflexiones, con las notas) y lo
// que marcó con «me gusta». Tiene el aspecto de la hoja de reflexión (mismo lienzo, misma letra), pero no se
// escribe: es solo de lectura. Solo pinta: los datos llegan por props (DiaCamino.jsx los pide).
import { useCitas } from '../../account/citas';
import retos from '../../app-i18n/biblioteca-retos.js';
import { citaPorId, retoPorId } from '../../lib/citas.js';
import idiomas from '../../data/retos-base-idiomas.json';
import { retoDelDia } from '../../lib/retoBase.js';
import { LocalLink as Link, useT } from '../../i18n';
import { useTemaReflexion } from '../../account/temaReflexion';
import { FONT_BODY, FONT_SLAB, LOCALES_FECHA, RADIO_PILL, parrafo, rotulo, titulo } from '../tokens';
import { Lienzo } from './Reflexion';

const V = (k) => `var(--h-${k})`;
const mayuscula = (x) => x.charAt(0).toLocaleUpperCase() + x.slice(1);

/** Clave del nombre de una virtud en los textos: la biblioteca de retos llama 'dominio' a 'dominio_de_si'. */
/** El texto del reto de un día del Camino ({ reto_id, texto } de la API): el personalizado o el de la biblioteca en ese idioma. */
export const textoDeReto = (reto, lang) => retoDelDia({ sellado: reto, biblioteca: retos, idiomas, lang })?.texto ?? null;
export const claveDeVirtud = (virtud) => `portal.hoy.virtudes.${virtud === 'dominio' ? 'dominio_de_si' : virtud}`;

/** De qué clase es una reflexión, para su rótulo: «Reflexión diaria», «Humildad · Servir», «Misión · Historia», «Reflexión libre». */
export function claseDe(r, t) {
  if (r.virtud === 'libre') return t('portal.reflexion.libre.titulo');
  if (r.virtud === 'mision') return [t('portal.mision.titulo'), r.aspecto && t(`portal.mision.etapas.${r.aspecto}`)].filter(Boolean).join(' · ');
  if (r.flujo === 'virtud' && r.virtud) return [t(claveDeVirtud(r.virtud)), r.aspecto && t(`portal.reflexion.aspectos.${r.aspecto}`)].filter(Boolean).join(' · ');
  return t('portal.historial.diaria');
}

function Reflexion({ r }) {
  const { t } = useT();
  // Si se escribió a partir de una cita o de un reto de la biblioteca, se enseña encima de la pregunta.
  const { citas } = useCitas();
  const cita = r.flujo === 'virtud' ? citaPorId(citas, r.ref) : null;
  const reto = !cita && r.flujo === 'virtud' && r.virtud !== 'mision' && r.virtud !== 'libre' && r.origen === 'reserva' ? retoPorId(retos, r.ref) : null;
  return (
    <article style={{ display: 'grid', gap: 14 }}>
      <p style={{ ...rotulo, color: V('suave'), margin: 0 }}>{claseDe(r, t)}</p>
      {cita && <p style={{ ...parrafo, color: V('suave'), fontSize: 18, fontStyle: 'italic' }}>«{cita.texto}»{cita.autor ? ` ${cita.autor}` : ''}</p>}
      {reto && <p style={{ ...parrafo, color: V('suave'), fontSize: 18, fontStyle: 'italic' }}>{reto.texto}</p>}
      {r.virtud !== 'libre' && <h2 style={{ ...titulo(28), color: V('titulo'), lineHeight: 1.3 }}>{r.pregunta}</h2>}
      {(r.bloques ?? []).map((b, i) => (b.tipo === 'nota'
        ? (
          <aside key={i} style={{ borderLeft: `2px solid ${V('linea')}`, borderRadius: 0, paddingLeft: 16 }}>
            <p style={{ fontFamily: FONT_SLAB, fontSize: 18, lineHeight: 1.6, color: V('titulo'), margin: 0, whiteSpace: 'pre-wrap' }}>{b.valor}</p>
          </aside>
        )
        : <p key={i} style={{ fontFamily: FONT_BODY, fontSize: 18, lineHeight: 1.75, color: V('tinta'), margin: 0, whiteSpace: 'pre-wrap' }}>{b.valor}</p>))}
      {r.etiquetas?.length > 0 && (
        <ul aria-label={t('portal.reflexion.etiquetas.titulo')} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {r.etiquetas.map((e) => <li key={e} style={{ fontFamily: FONT_BODY, fontSize: 16, color: V('titulo'), padding: '2px 12px', borderRadius: RADIO_PILL, border: `1px solid ${V('borde')}` }}>{e}</li>)}
        </ul>
      )}
    </article>
  );
}

/**
 * `dia`: { fecha, reflexiones, gustan, resumen, reto } (lib/reflexion.js: diaDelCamino). `onQuitar(k)`: quita un «me gusta».
 * `error`: no se pudieron cargar las reflexiones. `salirA`: adónde lleva la «×».
 */
export default function PantallaDia({ dia, error = false, onQuitar = null, salirA = '/app/camino' }) {
  const { t, lang } = useT();
  const [tema] = useTemaReflexion();
  const fecha = new Date(`${dia.fecha}T12:00:00`).toLocaleDateString(LOCALES_FECHA[lang] || 'es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  const vacio = !error && !dia.reflexiones.length && !dia.gustan.length;
  const reto = textoDeReto(dia.reto, lang);
  const raya = { border: 'none', borderTop: `1px solid ${V('linea')}`, margin: 0 };
  return (
    <Lienzo tema={tema} dentro={{ paddingBottom: 72, display: 'grid', gap: 28 }} aria-labelledby="vl-dia">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 }}>
        <h1 id="vl-dia" style={{ ...titulo(26), color: V('titulo') }}>{mayuscula(fecha)}</h1>
        <Link to={salirA} aria-label={t('portal.historial.dia.volver')} title={t('portal.historial.dia.volver')}
              style={{ width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center', color: V('titulo'), background: V('boton'), border: `1px solid ${V('borde')}`, flex: 'none' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </Link>
      </div>
      {dia.resumen && (
        <section aria-labelledby="vl-dia-resumen" style={{ display: 'grid', gap: 6, paddingBottom: 24, borderBottom: `1px solid ${V('linea')}` }}>
          <h2 id="vl-dia-resumen" style={{ ...rotulo, color: V('suave'), margin: 0 }}>{t('portal.historial.dia.resumen_ia')}</h2>
          <p style={{ fontFamily: FONT_SLAB, fontSize: 20, lineHeight: 1.5, color: V('titulo'), margin: 0 }}>{dia.resumen}</p>
        </section>
      )}
      {reto && (
        <section aria-labelledby="vl-dia-reto" style={{ display: 'grid', gap: 6, paddingBottom: 24, borderBottom: `1px solid ${V('linea')}` }}>
          <h2 id="vl-dia-reto" style={{ ...rotulo, color: V('suave'), margin: 0 }}>{t('portal.historial.dia.reto')}</h2>
          <p style={{ fontFamily: FONT_BODY, fontSize: 18, lineHeight: 1.6, color: V('titulo'), margin: 0 }}>{reto}</p>
        </section>
      )}
      {error && <p role="alert" style={{ ...parrafo, color: V('suave'), fontSize: 18 }}>{t('portal.historial.error')}</p>}
      {vacio && <p style={{ ...parrafo, color: V('suave'), fontSize: 18 }}>{t('portal.historial.dia.vacio')}</p>}
      {dia.reflexiones.map((r, i) => (
        <div key={r.id ?? i} style={{ display: 'grid', gap: 28 }}>
          {i > 0 && <hr style={raya} />}
          <Reflexion r={r} />
        </div>
      ))}
      {dia.gustan.length > 0 && (
        <section aria-labelledby="vl-dia-gustan" style={{ display: 'grid', gap: 16 }}>
          {dia.reflexiones.length > 0 && <hr style={raya} />}
          <h2 id="vl-dia-gustan" style={{ ...rotulo, color: V('suave'), margin: 0 }}>{t('portal.historial.dia.gustan_titulo')}</h2>
          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 20 }}>
            {dia.gustan.map((g) => (
              <li key={g.k} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'start' }}>
                <div style={{ display: 'grid', gap: 6 }}>
                  <span style={{ ...rotulo, color: V('suave') }}>{[g.virtud && t(claveDeVirtud(g.virtud)), t(`portal.citas.tipos.${g.tipo}`)].filter(Boolean).join(' · ')}</span>
                  <p style={{ fontFamily: FONT_SLAB, fontSize: 20, lineHeight: 1.5, color: V('titulo'), margin: 0 }}>{g.tipo === 'cita' ? `«${g.texto}»` : g.texto}</p>
                  {g.autor && <p style={{ ...parrafo, color: V('suave') }}>{g.autor}</p>}
                </div>
                {onQuitar && (
                  <button type="button" onClick={() => onQuitar(g.k)} aria-label={t('portal.historial.guardado.quitar')} title={t('portal.historial.guardado.quitar')}
                          style={{ width: 48, height: 48, display: 'grid', placeItems: 'center', background: 'none', border: 'none', padding: 0, cursor: 'pointer', color: V('titulo') }}>
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden><path d="M12 20.500s-7.500-4.600-7.500-10.200A4.300 4.300 0 0112 7.600a4.300 4.300 0 017.500 2.700c0 5.600-7.500 10.200-7.500 10.200z" /></svg>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </Lienzo>
  );
}
