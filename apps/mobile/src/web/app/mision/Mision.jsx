// «Tu misión»: por dónde va el descubrimiento (cinco etapas), el borrador de misión y el cuaderno, que la
// persona puede leer, corregir, exportar y borrar. Lo que hay aquí es lo que ella confirmó al cerrar cada
// sesión; se guarda cifrado en el servidor (api/magna.mjs). Las sesiones están en Sesion.jsx.
import { useState } from 'react';
import { LocalLink as Link, useT } from '../../i18n';
import { borrarCuaderno, borrarEntrada, exportarCuaderno, guardarEntrada } from '../../account/magna';
import { etapaQueToca, misionDe, progresoDeMision } from '../../lib/mision.js';
import { FONT_BODY, FONT_SLAB, GOLD_REF, INK, LINE, MUTED, NAVY, PAPER, botonContorno, botonSobreClaro, eyebrow, fechaLarga, parrafo, rotulo, tarjeta, titulo } from '../tokens';
import { EsqueletoPagina } from '../Esqueleto';
import { useMision } from './useMision';

const campo = { fontFamily: FONT_BODY, fontSize: 18, lineHeight: 1.5, color: INK, background: '#fff', border: `1px solid ${LINE}`, borderRadius: 12, padding: '12px 14px', width: '100%', boxSizing: 'border-box', resize: 'vertical' };
const enlace = { fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, background: 'none', border: 'none', padding: 0, cursor: 'pointer', textDecoration: 'underline' };
const aviso = { ...parrafo, color: '#9b1c1c', marginTop: 10 };

function Etapas({ entradas }) {
  const { t } = useT();
  return (
    <ol style={{ listStyle: 'none', padding: 0, margin: '14px 0 0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
      {progresoDeMision(entradas).map(({ id, estado }, i) => (
        <li key={id} aria-current={estado === 'actual' ? 'step' : undefined}
            style={{ borderRadius: 14, padding: '10px 12px', border: `1px solid ${estado === 'actual' ? GOLD_REF : LINE}`, background: estado === 'hecha' ? 'rgba(27,42,74,0.05)' : '#fff' }}>
          <div style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>{t(`portal.mision.estado.${estado}`, { n: i + 1 })}</div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: estado === 'pendiente' ? MUTED : INK }}>{t(`portal.mision.etapas.${id}`)}</div>
        </li>
      ))}
    </ol>
  );
}

// Una entrada del cuaderno: se lee, se corrige en el sitio o se borra (con confirmación).
function Entrada({ entrada, onCambio }) {
  const { t, lang } = useT();
  const [texto, setTexto] = useState(null); // null = leyendo; texto = corrigiendo
  const [borrando, setBorrando] = useState(false);
  const [estado, setEstado] = useState(null); // null · 'guardando' · 'error' · 'no_es_mision' · 'parece_objetivo' (filtro de la misión)

  async function hacer(accion) {
    setEstado('guardando');
    try { await accion(); } catch (e) { setEstado(['no_es_mision', 'parece_objetivo'].includes(e?.codigo) ? e.codigo : 'error'); return; }
    setEstado(null); setTexto(null); setBorrando(false);
    onCambio();
  }

  return (
    <article style={{ borderTop: `1px solid ${LINE}`, padding: '16px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <h3 style={{ ...titulo(22) }}>{t(`portal.mision.entradas.${entrada.tipo}`)}</h3>
        <span style={{ fontFamily: FONT_BODY, fontSize: 14, color: MUTED }}>{fechaLarga(new Date(entrada.fecha), lang)}</span>
      </div>
      {texto === null ? (
        <>
          <p style={{ ...parrafo, color: INK, fontSize: 18, margin: '8px 0 10px', whiteSpace: 'pre-wrap' }}>{entrada.texto}</p>
          {borrando ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
              <span style={parrafo}>{t('portal.mision.cuaderno.confirmar_borrar')}</span>
              <button type="button" disabled={estado === 'guardando'} onClick={() => hacer(() => borrarEntrada(entrada.tipo))} style={{ ...botonContorno, color: '#9b1c1c' }}>{t('portal.mision.cuaderno.si_borrar')}</button>
              <button type="button" onClick={() => setBorrando(false)} style={enlace}>{t('portal.mision.cuaderno.cancelar')}</button>
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 18 }}>
              <button type="button" onClick={() => setTexto(entrada.texto)} style={enlace}>{t('portal.mision.cuaderno.corregir')}</button>
              <button type="button" onClick={() => setBorrando(true)} style={{ ...enlace, color: MUTED }}>{t('portal.mision.cuaderno.borrar')}</button>
            </div>
          )}
        </>
      ) : (
        <>
          <textarea value={texto} onChange={(e) => setTexto(e.target.value)} maxLength={2000} rows={4} aria-label={t(`portal.mision.entradas.${entrada.tipo}`)} style={{ ...campo, marginTop: 8 }} />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 12, alignItems: 'center' }}>
            <button type="button" disabled={estado === 'guardando' || !texto.trim()} onClick={() => hacer(() => guardarEntrada(entrada.tipo, texto))} style={{ ...botonSobreClaro, opacity: texto.trim() ? 1 : 0.5 }}>
              {estado === 'guardando' ? t('portal.mision.guardando') : t('portal.mision.cuaderno.guardar')}
            </button>
            <button type="button" onClick={() => { setTexto(null); setEstado(null); }} style={enlace}>{t('portal.mision.cuaderno.cancelar')}</button>
          </div>
        </>
      )}
      {estado === 'error' && <p role="alert" style={aviso}>{t('portal.mision.errores.general')}</p>}
      {(estado === 'no_es_mision' || estado === 'parece_objetivo') && (
        <p role="alert" style={aviso}>
          {t(`portal.mision.sesiones.filtro.${estado}.titulo`)} {t(`portal.mision.sesiones.filtro.${estado}.texto`)}{' '}
          {estado === 'parece_objetivo' && <button type="button" onClick={() => hacer(() => guardarEntrada(entrada.tipo, texto, { aunAsi: true }))} style={enlace}>{t('portal.mision.sesiones.filtro.parece_objetivo.aun_asi')}</button>}
        </p>
      )}
    </article>
  );
}

// Exportar y borrar todo: los dos derechos de la persona sobre su cuaderno.
function TusDatos({ onCambio }) {
  const { t } = useT();
  const [paso, setPaso] = useState(null); // null · 'confirmar' · 'borrando' · 'error'

  async function exportar() {
    try {
      const datos = await exportarCuaderno();
      const url = URL.createObjectURL(new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' }));
      const a = Object.assign(document.createElement('a'), { href: url, download: 'mi-cuaderno.json' });
      document.body.appendChild(a); a.click(); a.remove();
      URL.revokeObjectURL(url);
    } catch { setPaso('error'); }
  }
  async function borrar() {
    setPaso('borrando');
    try { await borrarCuaderno(); } catch { setPaso('error'); return; }
    setPaso(null);
    onCambio();
  }

  return (
    <section style={tarjeta} aria-labelledby="vl-mision-datos">
      <h2 id="vl-mision-datos" style={titulo(24)}>{t('portal.mision.datos.titulo')}</h2>
      <p style={{ ...parrafo, margin: '8px 0 16px' }}>{t('portal.mision.datos.texto')}</p>
      {paso === 'confirmar' || paso === 'borrando' ? (
        <div>
          <p style={{ ...parrafo, color: INK, marginBottom: 12 }}>{t('portal.mision.datos.confirmar')}</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
            <button type="button" disabled={paso === 'borrando'} onClick={borrar} style={{ ...botonContorno, color: '#9b1c1c' }}>{t('portal.mision.datos.si_borrar')}</button>
            <button type="button" onClick={() => setPaso(null)} style={enlace}>{t('portal.mision.cuaderno.cancelar')}</button>
          </div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
          <button type="button" onClick={exportar} style={botonContorno}>{t('portal.mision.datos.exportar')}</button>
          <button type="button" onClick={() => setPaso('confirmar')} style={{ ...botonContorno, color: '#9b1c1c' }}>{t('portal.mision.datos.borrar')}</button>
        </div>
      )}
      {paso === 'error' && <p role="alert" style={aviso}>{t('portal.mision.errores.general')}</p>}
    </section>
  );
}

export default function Mision() {
  const { t, lang } = useT();
  const mision = useMision();
  if (mision.cargando) return <EsqueletoPagina />;

  if (!mision.disponible) {
    return (
      <section style={tarjeta}>
        <h1 style={titulo(30)}>{t('portal.mision.titulo')}</h1>
        <p style={{ ...parrafo, marginTop: 10 }}>{t('portal.mision.no_disponible')}</p>
      </section>
    );
  }

  const borrador = misionDe(mision.entradas);
  const toca = etapaQueToca(mision.entradas);
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <section style={{ ...tarjeta, background: NAVY, border: 'none', color: PAPER }} aria-labelledby="vl-mision">
        <div style={{ ...rotulo, color: 'rgba(255,255,255,0.72)' }}>{t('portal.mision.rotulo')}</div>
        <h1 id="vl-mision" style={{ ...titulo(32), color: PAPER, margin: '6px 0 10px' }}>{t('portal.mision.titulo')}</h1>
        {borrador
          ? <p style={{ fontFamily: FONT_SLAB, fontSize: 24, lineHeight: 1.4, fontWeight: 600, color: PAPER, margin: 0 }}>«{borrador}»</p>
          : <p style={{ ...parrafo, color: PAPER }}>{t('portal.mision.sin_borrador')}</p>}
        <p style={{ ...parrafo, color: 'rgba(255,255,255,0.72)', marginTop: 10 }}>{t(borrador ? 'portal.mision.madura' : 'portal.mision.poco_a_poco')}</p>
      </section>

      <section style={tarjeta} aria-labelledby="vl-mision-etapas">
        <div style={eyebrow}>{t('portal.mision.camino')}</div>
        <h2 id="vl-mision-etapas" style={{ ...titulo(24), marginTop: 6 }}>{toca ? t('portal.mision.toca', { etapa: t(`portal.mision.etapas.${toca}`) }) : t('portal.mision.completo')}</h2>
        <Etapas entradas={mision.entradas} />
        {toca && lang === 'es' && (
          <div style={{ marginTop: 18 }}>
            <p style={{ ...parrafo, marginBottom: 14 }}>{t('portal.mision.sesion.antes')}</p>
            <Link to="/app/reflexion/mision" style={botonSobreClaro}>{t(mision.entradas.length ? 'portal.mision.seguir' : 'portal.mision.empezar')}</Link>
          </div>
        )}
        {toca && lang !== 'es' && <p style={{ ...parrafo, marginTop: 16 }}>{t('portal.mision.solo_espanol')}</p>}
      </section>

      <section style={tarjeta} aria-labelledby="vl-mision-cuaderno">
        <h2 id="vl-mision-cuaderno" style={titulo(24)}>{t('portal.mision.cuaderno.titulo')}</h2>
        <p style={{ ...parrafo, margin: '8px 0 6px' }}>{t('portal.mision.cuaderno.texto')}</p>
        {mision.entradas.length
          ? mision.entradas.map((e) => <Entrada key={e.tipo} entrada={e} onCambio={mision.recargar} />)
          : <p style={{ ...parrafo, borderTop: `1px solid ${LINE}`, paddingTop: 16, marginTop: 10 }}>{t('portal.mision.cuaderno.vacio')}</p>}
      </section>

      {mision.entradas.length > 0 && <TusDatos onCambio={mision.recargar} />}
      <p style={{ ...parrafo, textAlign: 'center' }}>{t('portal.mision.limite')}</p>
    </div>
  );
}
