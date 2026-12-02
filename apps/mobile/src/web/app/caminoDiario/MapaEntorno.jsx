// «Tu entorno» en la pestaña Camino, junto a los hábitos: el mapa de tus personas y, debajo, lo que lo hace
// crecer. Sin nadie elegido, la invitación: cuántas personas han confirmado su temperamento y a quién invitar
// a hacer el test (el bucle de «comparte el test», personas/CompartirTest.jsx). Al pulsar en una persona, su
// temperamento, cómo comunicarte con ella y, si aún no lo ha confirmado, el botón para invitarla.
// El mapa lo pinta MapaPersonas (personas/comun.jsx); la frase de resumen, lib/personas.js (resumenEntorno).
// Nunca se envía nada desde aquí: el enlace lo comparte el usuario. El enlace (y su invitación en la base de
// datos) solo se prepara cuando pulsa «Invitar a …».
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LocalLink as Link, useLocalPath, useT } from '../../i18n';
import { FICHA, TEXTO_GRUPO, claveCombinacion, etiquetasMapa, resumenEntornoClaves } from '../../lib/personas.js';
import CompartirTest from '../personas/CompartirTest';
import { Avatar, LeyendaMapa, MapaPersonas, Verificado, estaVerificada, useNombresTemp } from '../personas/comun';
import { BEIGE, FONT_BODY, FONT_SLAB, INK, LINE, MUTED, NAVY, TEMP_COLORS, botonContorno, parrafo, rotulo, tarjeta, titulo } from '../tokens';
import QueEs from './QueEs';

const pilaDe = (persona) => persona.nombre.trim().split(/\s+/)[0];
const caja = { background: BEIGE, borderRadius: 16, padding: '14px 18px 16px', marginTop: 14 };
const pildora = { ...botonContorno, fontSize: 16, padding: '8px 14px', background: '#fff' };

/**
 * La invitación, en una línea (no compite con el mapa): cuántas personas han hecho el test y un enlace para
 * invitar a quien falta. Al pulsarlo se elige a quién; el enlace de invitación solo se crea entonces.
 */
function Invita({ personas, onInvitar }) {
  const { t } = useT();
  const [eligiendo, setEligiendo] = useState(false);
  const hechos = personas.filter(estaVerificada).length;
  const pendientes = personas.filter((p) => !estaVerificada(p));
  const etiquetas = etiquetasMapa(personas); // «Álvaro G.» si hay varios Álvaros
  const enlace = { background: 'none', border: 'none', padding: 0, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, textDecoration: 'underline', textUnderlineOffset: 3 };

  if (!personas.length) return <p style={{ ...parrafo, color: INK, margin: '12px 0 0' }}>{t('camino.pagina.entorno.primera')}</p>;
  return (
    <div style={{ borderTop: `1px solid ${LINE}`, marginTop: 12, paddingTop: 10 }}>
      <p style={{ fontFamily: FONT_BODY, fontSize: 16, lineHeight: 1.45, color: INK, margin: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '4px 8px' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><Verificado tam={16} />{t('camino.pagina.entorno.confirmados', { n: hechos, total: personas.length })}</span>
        {pendientes.length > 0 && (
          <button type="button" aria-expanded={eligiendo} onClick={() => setEligiendo((v) => !v)} style={enlace}>{t('camino.pagina.entorno.invitar')}</button>
        )}
      </p>
      {eligiendo && pendientes.length > 0 && (
        <div role="group" aria-label={t('camino.pagina.entorno.elegir_a_quien')} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
          {pendientes.slice(0, 8).map((p) => (
            <button key={p.id} type="button" onClick={() => { setEligiendo(false); onInvitar(p.id); }} style={pildora}>{etiquetas[p.id].nombre}</button>
          ))}
        </div>
      )}
    </div>
  );
}

function Persona({ persona, miBase, userId, invitando, onInvitar, onCerrar }) {
  const { t } = useT();
  const nombres = useNombresTemp();
  const ficha = FICHA[persona.primario];
  const pila = pilaDe(persona);
  const claveCombo = ficha ? claveCombinacion(miBase, persona.primario) : null;
  const combo = claveCombo ? t('portal.entorno.combo.' + claveCombo) : null;
  const tratar = ficha ? t('portal.entorno.tratar.' + persona.primario) : null;
  const relacion = persona.relacion ? (() => { const r = t('portal.entorno.relacion.' + persona.relacion); return r.startsWith('portal.') ? persona.relacion : r; })() : null;
  const detalle = [persona.grupo && persona.grupo !== 'pendiente' ? t('portal.cuenta.grupo.' + persona.grupo) : TEXTO_GRUPO[persona.grupo], relacion].filter(Boolean).join(' · ');
  const verificada = estaVerificada(persona);

  return (
    <div aria-live="polite" className="vl-me-persona" style={caja}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <Avatar persona={persona} tam={48} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: FONT_SLAB, fontSize: 20, fontWeight: 700, color: NAVY, overflowWrap: 'anywhere' }}>{persona.nombre}</div>
          <div style={{ fontFamily: FONT_BODY, fontSize: 16, color: INK }}>
            {ficha ? (
              <>
                <strong style={{ color: TEMP_COLORS[persona.primario] }}>{nombres[persona.primario]}</strong>
                {persona.secundario && nombres[persona.secundario] && (
                  <> {t('portal.miperfil.mapa.y')} <strong style={{ color: TEMP_COLORS[persona.secundario] }}>{nombres[persona.secundario].toLowerCase()}</strong></>
                )}
              </>
            ) : t('camino.pagina.entorno.sin_temperamento')}
            {detalle && <span style={{ color: MUTED }}> · {detalle}</span>}
          </div>
        </div>
        <button type="button" onClick={onCerrar} aria-label={t('camino.pagina.entorno.cerrar')}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: MUTED, fontSize: 24, lineHeight: 1, padding: 6 }}>×</button>
      </div>

      {verificada && (
        <p style={{ fontFamily: FONT_BODY, fontSize: 14, color: INK, margin: '12px 0 0', display: 'flex', alignItems: 'center', gap: 6 }}><Verificado tam={15} />{t('camino.pagina.entorno.confirmado')}</p>
      )}

      {ficha && (
        <>
          <div style={{ ...rotulo, margin: '16px 0 6px' }}>{t('camino.pagina.entorno.comunicarte', { nombre: pila })}</div>
          <ul style={{ ...parrafo, color: INK, paddingLeft: 20, margin: 0 }}>{(Array.isArray(tratar) ? tratar : ficha.tratar).map((x) => <li key={x}>{x}</li>)}</ul>
          {combo && (
            <>
              <div style={{ ...rotulo, margin: '16px 0 6px' }}>{t('camino.pagina.entorno.tu_y', { nombre: pila })}</div>
              <p style={{ ...parrafo, color: INK }}>{combo}</p>
            </>
          )}
        </>
      )}

      {/* El bucle: invitarla a hacer el test. El enlace se prepara solo al pedirlo. */}
      {!verificada && (invitando
        ? <div style={{ marginTop: 16 }}><CompartirTest user={{ id: userId }} persona={persona} /></div>
        : (
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px 16px', marginTop: 18 }}>
            <button type="button" onClick={onInvitar} style={pildora}>{t('camino.pagina.entorno.invitar_a', { nombre: pila })}</button>
            <Link to={`/app/personas/${persona.id}`} style={{ fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY }}>{t(ficha ? 'camino.pagina.entorno.abrir_ficha' : 'camino.pagina.entorno.descubrir')}</Link>
          </div>
        ))}
      {(verificada || invitando) && (
        <Link to={`/app/personas/${persona.id}`} style={{ display: 'inline-block', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: NAVY, marginTop: 14 }}>{t('camino.pagina.entorno.abrir_ficha')}</Link>
      )}
    </div>
  );
}

export default function MapaEntorno({ personas, miPrimario, userId }) {
  const { t } = useT();
  const navigate = useNavigate();
  const lp = useLocalPath();
  const [elegida, setElegida] = useState(null);
  const [invitando, setInvitando] = useState(false);
  const persona = personas.find((p) => p.id === elegida) ?? null;
  const resumen = textoResumen(resumenEntornoClaves(personas), t);
  const elegir = (id, invitar = false) => { setElegida(id); setInvitando(invitar); };

  return (
    <section className="vl-me" style={{ ...tarjeta, padding: '16px 20px' }} aria-labelledby="vl-mapa-entorno">
      <style>{`
        /* Móvil: título, mapa y, debajo, la leyenda, la frase y la invitación. Escritorio: el mapa a toda la
           altura de la tarjeta (la página cabe en una pantalla) y lo demás a su lado. La persona elegida se
           abre como una hoja sobre ese lado: no alarga la tarjeta. */
        .vl-me { display: flex; flex-direction: column; gap: 10px; }
        .vl-me-mapa { width: 100%; max-width: 440px; margin: 0 auto; order: 2; }
        .vl-me-lado { display: contents; }
        .vl-me-cabecera { order: 1; }
        .vl-me-resto { order: 3; }
        @media (min-width: 1100px) {
          .vl-me { flex-direction: row; align-items: center; gap: 20px; height: 100%; }
          .vl-me-mapa { order: 0; flex: 0 1 auto; height: 100%; width: auto; aspect-ratio: 1 / 1; max-width: min(620px, calc(100% - 250px)); margin: 0; display: flex; align-items: center; }
          .vl-me-lado { display: flex; flex-direction: column; justify-content: center; flex: 1 1 240px; min-width: 0; align-self: stretch; position: relative; }
          .vl-me-persona { position: absolute; inset: 0; overflow-y: auto; margin: 0 !important; box-shadow: 0 8px 24px rgba(15,29,56,0.18); }
        }
      `}</style>
      <div className="vl-me-mapa">
        <MapaPersonas
          personas={personas} miPrimario={miPrimario} seleccionId={elegida} leyenda={false}
          onElegirPersona={(p) => elegir(elegida === p.id ? null : p.id)}
          onAnadir={(grupo) => navigate(`${lp('/app/personas/nueva')}?grupo=${grupo}`)}
          onVerTodas={() => navigate(lp('/app/personas'))}
        />
      </div>

      <div className="vl-me-lado">
        <div className="vl-me-cabecera" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <h2 id="vl-mapa-entorno" style={titulo(24)}>{t('camino.pagina.entorno.titulo')}</h2><QueEs clave="entorno" />
          </div>
          <Link to="/app/personas/nueva" style={{ ...botonContorno, fontSize: 14, padding: '8px 16px', textDecoration: 'none' }}>+ {t('camino.pagina.entorno.anadir')}</Link>
        </div>
        <div className="vl-me-resto">
          <LeyendaMapa personas={personas} style={{ justifyContent: 'start', gridTemplateColumns: 'repeat(2, auto)', margin: '10px 0 0' }} />
          {/* La lectura del mapa, en una frase. */}
          {(resumen || personas.length > 0) && (
            <p style={{ ...parrafo, lineHeight: 1.45, color: INK, margin: '10px 0 0' }}>
              {resumen ?? t('camino.pagina.entorno.pista')}
            </p>
          )}
          <Invita personas={personas} onInvitar={(id) => elegir(id, true)} />
          {persona && <Persona persona={persona} miBase={miPrimario?.split('-')[0]} userId={userId} invitando={invitando} onInvitar={() => setInvitando(true)} onCerrar={() => elegir(null)} />}
        </div>
      </div>
    </section>
  );
}

/** La frase que resume el mapa, en el idioma de la cuenta (portal.entorno.resumen). */
function textoResumen(r, t) {
  if (!r) return null;
  const k = (x, v) => t('portal.entorno.resumen.' + x, v);
  const mayus = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  if (r.global) return k('global', { T1: k('plural.' + r.global) });
  const [a, b] = r.grupos;
  const vars = { G1: mayus(k('en_grupo.' + a.g)), T1: k('plural.' + a.temp) };
  if (!b) return k('uno', vars);
  return k('dos', { ...vars, g2: k('en_grupo.' + b.g), T2: k('plural.' + b.temp) });
}
