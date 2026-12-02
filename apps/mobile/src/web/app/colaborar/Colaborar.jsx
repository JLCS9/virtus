// «Colabora con nosotros» dentro del portal (Álvaro, 30-nov-2026).
//   · La caja que lo anuncia en Formación está en InvitacionColaborar.jsx (aparte, para no cargar esta página allí).
//   · Colaborar (página /app/colaborar): los tres niveles del Programa de Colaboradores (los mismos textos que
//     /colabora de la web) con lo que le falta a la cuenta para cada uno, como un camino de requisitos que se van
//     marcando (lib/colaborar.js). Cuando un nivel está desbloqueado, «Quiero ser …» avisa al equipo con el mismo
//     formulario de contacto de la web (motivo colabora_<nivel>), con sus datos de la cuenta: sin rellenar nada.
import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { LocalLink as Link, useT } from '../../i18n';
import { supabase } from '../../account/supabase';
import { useLlaves } from '../../account/useLlaves';
import { enviar } from '../../components/ContactoFinal';
import { selloDe } from '../../equipo/personas';
import { useCursosHechos } from '../../formacion/useCursosHechos';
import { nivelesColaborar, fraseAmigo, TOTAL_CURSOS } from '../../lib/colaborar.js';
import { esColaborador } from '../colaboradores/acceso';
import { IconoCandado, IconoCheck, IconoFlecha } from '../Iconos';
import {
  FONT_BODY, FONT_SLAB, GOLD_REF, GOLD_REF_DK, INK, LINE, MUTED, NAVY, PAPER,
  barraFondo, botonPrimario, eyebrow, heroFondo, parrafo, tarjeta, titulo,
} from '../tokens';

/** Barra de progreso dorada (la misma de las tarjetas del portal). */
function Barra({ valor, meta, claro = false }) {
  const pct = meta ? Math.round((Math.min(valor, meta) / meta) * 100) : 0;
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={meta} aria-valuenow={valor}
      style={{ ...barraFondo, background: claro ? 'rgba(255,255,255,0.18)' : barraFondo.background }}>
      <div style={{ width: `${pct}%`, height: '100%', background: GOLD_REF, borderRadius: 'inherit', transition: 'width 600ms ease' }} />
    </div>
  );
}

/** Insignia del nivel: el sello de embajador y formador; el Amigo, un círculo con el icono de compartir. */
function Insignia({ clave, tam = 56, apagada = false }) {
  const sello = selloDe(clave);
  const estilo = { flex: '0 0 auto', width: tam, height: tam, borderRadius: '50%', filter: apagada ? 'grayscale(1)' : 'none', opacity: apagada ? 0.55 : 1 };
  if (sello) return <img src={sello} alt="" width={tam} height={tam} style={{ ...estilo, display: 'block' }} />;
  return (
    <span aria-hidden="true" style={{ ...estilo, boxSizing: 'border-box', border: `2px solid ${GOLD_REF}`, color: GOLD_REF_DK, display: 'grid', placeItems: 'center' }}>
      <svg width={tam * 0.42} height={tam * 0.42} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" />
        <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
      </svg>
    </span>
  );
}

/** Un requisito: círculo marcado (hecho) o vacío, el texto y, si tiene cuenta (3 de 7), su barra. */
function Requisito({ r }) {
  return (
    <li style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}>
      <span aria-hidden style={{
        flex: '0 0 auto', width: 24, height: 24, marginTop: 1, borderRadius: '50%', boxSizing: 'border-box', display: 'grid', placeItems: 'center',
        background: r.hecho ? GOLD_REF : 'transparent', border: `2px solid ${r.hecho ? GOLD_REF : 'rgba(27,42,74,0.25)'}`, color: '#fff',
      }}>{r.hecho && <IconoCheck width={14} height={14} />}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.45, color: r.hecho ? MUTED : INK, textDecoration: r.hecho ? 'line-through' : 'none' }}>
          {r.texto}<span className="vl-sr">{r.hecho ? ' (hecho)' : ' (pendiente)'}</span>
        </div>
        {r.meta && !r.hecho && (
          <div style={{ marginTop: 8, display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1 }}><Barra valor={r.valor} meta={r.meta} /></div>
            <span style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: NAVY, whiteSpace: 'nowrap' }}>{r.valor} de {r.meta}</span>
          </div>
        )}
      </div>
    </li>
  );
}

function TarjetaNivel({ nivel, textos, onSolicitar, envio }) {
  const { desbloqueado, faltan } = nivel;
  const hecho = envio === 'hecho';
  return (
    <section style={{ ...tarjeta, display: 'flex', flexDirection: 'column', gap: 16, borderTop: `4px solid ${desbloqueado ? GOLD_REF : LINE}` }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <div style={{ minWidth: 0 }}>
          <div style={eyebrow}>{textos.etiqueta}</div>
          <h2 style={{ ...titulo(24), margin: '6px 0 0' }}>{textos.titulo}</h2>
        </div>
        <Insignia clave={nivel.clave} apagada={!desbloqueado} />
      </header>
      <p style={{ ...parrafo, margin: 0 }}>{textos.texto}</p>

      <div>
        <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#555B66', marginBottom: 12 }}>
          {desbloqueado ? 'Lo tienes todo' : `Te ${faltan === 1 ? 'falta 1 paso' : `faltan ${faltan} pasos`}`}
        </div>
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 14 }}>
          {nivel.requisitos.map((r) => <Requisito key={r.id} r={r} />)}
        </ul>
      </div>

      <div style={{ marginTop: 'auto', paddingTop: 16, borderTop: `1px solid ${LINE}` }}>
        <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED, margin: '0 0 12px' }}><strong style={{ color: NAVY }}>Incluye:</strong> {textos.incluye}</p>
        {hecho ? (
          <p role="status" style={{ fontFamily: FONT_BODY, fontSize: 16, color: NAVY, margin: 0 }}>Hemos recibido tu solicitud. Te escribiremos pronto.</p>
        ) : desbloqueado ? (
          <button type="button" onClick={onSolicitar} disabled={envio === 'enviando'} style={{ ...botonPrimario, opacity: envio === 'enviando' ? 0.6 : 1 }}>
            {envio === 'enviando' ? 'Enviando…' : `Quiero ser ${textos.nombre}`}
          </button>
        ) : (
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontFamily: FONT_BODY, fontSize: 15, fontWeight: 600, color: MUTED }}>
            <IconoCandado width={18} height={18} /> Se desbloquea al completar los pasos
          </div>
        )}
        {envio === 'error' && <p role="alert" style={{ fontFamily: FONT_BODY, fontSize: 14, color: '#991b1b', margin: '10px 0 0' }}>No se ha podido enviar. Inténtalo de nuevo.</p>}
      </div>
    </section>
  );
}

const NOMBRE = { amigo: 'Amigo', embajador: 'Embajador', formador: 'Formador' };

export default function Colaborar() {
  const { user } = useOutletContext();
  const { t } = useT();
  const { productos } = useLlaves(user.id);
  const yaColabora = Array.isArray(productos) && esColaborador(productos);
  const { cuantos, listo } = useCursosHechos(user.id);
  const niveles = nivelesColaborar({ cursos: cuantos, esAmigo: yaColabora });
  const textos = Object.fromEntries((t('colabora.niveles') || []).map((n) => [n.clave, n]));
  const [envios, setEnvios] = useState({});

  async function solicitar(clave) {
    setEnvios((e) => ({ ...e, [clave]: 'enviando' }));
    let nombre = '', apellidos = '';
    try {
      const { data } = await supabase.from('profiles').select('first_name, last_name').eq('id', user.id).maybeSingle();
      nombre = data?.first_name || ''; apellidos = data?.last_name || '';
    } catch { /* sin nombre: el correo basta */ }
    const ok = await enviar({
      nombre: nombre || user.email, apellidos, email: user.email, comercial: false, motivo: `colabora_${clave}`,
      mensaje: `Solicitud desde el portal. Cursos completados: ${cuantos} de ${TOTAL_CURSOS}.`,
    });
    setEnvios((e) => ({ ...e, [clave]: ok ? 'hecho' : 'error' }));
  }

  return (
    <div className="vl-cols vl-cols-3">
      <style>{'.vl-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }'}</style>
      <div className="vl-ancho">
        <Link to="/app/formacion" style={{ fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, color: GOLD_REF_DK, textDecoration: 'none' }}>← Formación</Link>
        <div style={{ ...eyebrow, marginTop: 14 }}>Programa de Colaboradores</div>
        <h1 style={{ ...titulo(32), margin: '8px 0 4px' }}>Colabora con nosotros</h1>
        <p style={{ ...parrafo, color: MUTED }}>Lleva el Liderazgo Virtuoso a quienes te rodean. Así vas en cada nivel.</p>
      </div>

      {/* Lo siguiente que le toca, grande y en azul: el «siguiente objetivo» del camino. */}
      <section className="vl-ancho" style={{ background: heroFondo, borderRadius: 20, padding: '26px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ fontFamily: FONT_BODY, fontSize: 13, fontWeight: 600, letterSpacing: '0.16em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.75)' }}>
          {yaColabora ? 'Ya eres colaborador' : 'Tu próximo objetivo'}
        </div>
        <div style={{ fontFamily: FONT_SLAB, fontSize: 24, fontWeight: 600, color: PAPER, lineHeight: 1.25 }}>
          {yaColabora ? 'Gracias por llevar el Liderazgo Virtuoso más lejos.' : listo ? fraseAmigo(cuantos) : 'Calculando tu progreso…'}
        </div>
        {!yaColabora && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ flex: 1 }}><Barra valor={cuantos} meta={TOTAL_CURSOS} claro /></div>
            <span style={{ fontFamily: FONT_BODY, fontSize: 15, fontWeight: 600, color: PAPER, whiteSpace: 'nowrap' }}>{cuantos} de {TOTAL_CURSOS} cursos</span>
          </div>
        )}
        <Link to={yaColabora ? '/app/colaboradores' : '/app/formacion'} style={{ ...botonPrimario, alignSelf: 'flex-start', marginTop: 4 }}>
          {yaColabora ? 'Ir a mi panel de colaborador' : 'Seguir con la formación'} <IconoFlecha width={18} height={18} />
        </Link>
      </section>

      {niveles.map((n) => (
        <TarjetaNivel key={n.clave} nivel={n} textos={{ ...(textos[n.clave] || {}), nombre: NOMBRE[n.clave] }}
          envio={envios[n.clave]} onSolicitar={() => solicitar(n.clave)} />
      ))}
    </div>
  );
}
