// Las pantallas de la misión que no son una hoja: la apertura de un capítulo del cuaderno, su cierre (la
// persona responde a la pregunta del capítulo; la IA solo le pone delante un resumen de lo que escribió), escribir la frase de la misión (o releerla en la revisión del mes, o editarla) y el
// cierre de cada una. Como la hoja de reflexión: una pregunta y sitio para escribir, sin cajas; lo demás (lo que
// escribió, el resumen, las ideas, los criterios) queda plegado en enlaces discretos. Solo se guarda lo que la persona confirma, con PUT /api/magna/cuaderno/<tipo>.
import { useLayoutEffect, useRef, useState } from 'react';
import { LocalLink as Link, useT } from '../../i18n';
import { guardarEntrada } from '../../account/magna';
import { useTemaReflexion } from '../../account/temaReflexion';
import { FONT_BODY, FONT_SLAB, botonContorno, botonSobreClaro, parrafo, rotulo, titulo } from '../tokens';
import { ESTILOS, Lienzo } from './Reflexion';

const V = (k) => `var(--h-${k})`;
export const MAX_MISION = 200;
const principal = { ...botonSobreClaro, background: V('principal'), color: V('sobrePrincipal'), border: 'none', cursor: 'pointer' };
const secundario = { ...botonContorno, color: V('titulo'), border: `1px solid ${V('borde')}`, background: 'transparent', cursor: 'pointer' };
const texto = { ...parrafo, fontSize: 18, color: V('tinta') };
const suave = { ...parrafo, color: V('suave') };
const pie = { fontFamily: FONT_BODY, fontSize: 16, color: V('suave'), margin: 0 };
const lectura = { fontFamily: FONT_SLAB, fontSize: 20, lineHeight: 1.6, color: V('titulo'), margin: 0, whiteSpace: 'pre-wrap' };
// Un enlace discreto: lo que despliega no ocupa sitio hasta que se pide.
const enlace = { fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: V('suave'), cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', background: 'none', border: 'none', padding: 0, textDecoration: 'underline', textUnderlineOffset: 4 };
const plegado = { margin: '4px 0 12px', paddingLeft: 16, borderLeft: `2px solid ${V('linea')}`, borderRadius: 0, display: 'grid', gap: 12 };

// El sitio para escribir, sin caja, como en la hoja de reflexión (clase vl-hoja): crece con lo escrito.
function Hoja({ valor, onCambio, etiquetadoPor, placeholder, minimo = 160, maximo = 1200, estilo = null, unaLinea = false }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.max(el.scrollHeight, minimo)}px`;
  }, [valor, minimo]);
  return <textarea ref={ref} className="vl-hoja" value={valor} rows={1} maxLength={maximo} aria-labelledby={etiquetadoPor} placeholder={placeholder} onChange={(e) => onCambio(unaLinea ? e.target.value.replace(/\n/g, ' ') : e.target.value)} style={estilo ?? undefined} />;
}

function Marco({ ficha, salirA, children }) {
  const { t } = useT();
  const [tema] = useTemaReflexion();
  return (
    <Lienzo tema={tema} claseDentro="vl-entra" dentro={{ display: 'grid', gap: 18, paddingBottom: 48 }}>
      <style>{ESTILOS}</style>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, minHeight: 44 }}>
        <span style={{ ...rotulo, color: V('suave') }}>{ficha}</span>
        <Link to={salirA} aria-label={t('portal.reflexion.cerrar')} title={t('portal.reflexion.cerrar')} style={{ width: 44, height: 44, borderRadius: '50%', display: 'grid', placeItems: 'center', color: V('titulo'), background: V('boton'), border: `1px solid ${V('borde')}`, flex: 'none' }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </Link>
      </div>
      {children}
    </Lienzo>
  );
}

// Guardar una entrada del cuaderno desde un botón: { guardar(tipo, texto), ocupado, fallo }.
function useGuardar(alGuardar) {
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState(false);
  // El filtro de la misión (servidor): 'no_es_mision' (no se guarda) | 'parece_objetivo' (se puede guardar igualmente).
  const [filtro, setFiltro] = useState(null); // { motivo, texto }
  async function guardar(tipo, valor, opciones) {
    if (ocupado) return;
    setOcupado(true);
    setFallo(false);
    setFiltro(null);
    try { await guardarEntrada(tipo, valor.trim(), opciones); alGuardar(valor.trim()); }
    catch (e) { if (FILTRO.includes(e?.codigo)) setFiltro({ motivo: e.codigo, texto: valor.trim() }); else setFallo(true); }
    finally { setOcupado(false); }
  }
  return { guardar, ocupado, fallo, filtro };
}
const FILTRO = ['no_es_mision', 'parece_objetivo'];

/** Lo que dice el filtro de la misión, bajo el campo. `actual`: lo que hay escrito ahora (si cambia, el aviso se va). */
function AvisoFiltro({ filtro, actual, ocupado, onAunAsi }) {
  const { t } = useT();
  if (!filtro || filtro.texto !== actual.trim()) return null;
  const k = `portal.mision.sesiones.filtro.${filtro.motivo}`;
  return (
    <div role="alert" style={{ border: `1px solid ${V('borde')}`, borderRadius: 14, padding: '14px 16px', display: 'grid', gap: 8 }}>
      <p style={{ ...texto, margin: 0, fontWeight: 600, color: V('titulo') }}>{t(`${k}.titulo`)}</p>
      <p style={{ ...texto, margin: 0 }}>{t(`${k}.texto`)}</p>
      {filtro.motivo === 'parece_objetivo' && (
        <button type="button" disabled={ocupado} onClick={onAunAsi} style={{ justifySelf: 'start', minHeight: 44, padding: 0, background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 16, fontWeight: 600, color: V('titulo'), textDecoration: 'underline', textUnderlineOffset: 4 }}>{t(`${k}.aun_asi`)}</button>
      )}
    </div>
  );
}

/**
 * Lo primero que se ve de la misión, antes del cuaderno: para qué sirve y un renglón para escribirla ya, si la
 * persona la sabe. «Todavía no la sé» (lo normal) lleva al cuaderno, que la descubre paso a paso (`onNoSe`).
 * `onHecho(frase)`: ya está guardada. Sin ejemplos de misión: aquí mandan sus palabras.
 */
export function PrimeraMision({ salirA, onHecho, onNoSe }) {
  const { t } = useT();
  const [valor, setValor] = useState('');
  const { guardar, ocupado, fallo, filtro } = useGuardar(onHecho);
  const vale = valor.trim().length >= 8;
  const k = 'portal.mision.sesiones.primera';
  return (
    <Marco ficha={t('portal.mision.titulo')} salirA={salirA}>
      <div>
        <p style={{ ...lectura, fontSize: 22 }}>{t(`${k}.entrada`)}</p>
        <p style={{ ...texto, marginTop: 14 }}>{t(`${k}.texto`)}</p>
      </div>
      <div data-guia="mision-frase">
        <h1 id="vl-mision-frase" style={{ ...titulo(34), color: V('titulo') }}>{t(`${k}.titulo`)}</h1>
        <p style={{ ...suave, fontSize: 18, margin: '10px 0 14px' }}>{t(`${k}.ayuda`)}</p>
        <Hoja valor={valor} onCambio={setValor} etiquetadoPor="vl-mision-frase" placeholder={t('portal.mision.sesiones.formular.campo')} minimo={96} maximo={MAX_MISION} unaLinea estilo={{ fontFamily: FONT_SLAB, fontSize: 22, lineHeight: 1.5 }} />
      </div>
      {fallo && <p role="alert" style={suave}>{t('portal.mision.sesiones.no_guardado')}</p>}
      <AvisoFiltro filtro={filtro} actual={valor} ocupado={ocupado} onAunAsi={() => guardar('mision', valor, { aunAsi: true })} />
      <div style={{ display: 'grid', gap: 12, justifyItems: 'stretch' }}>
        <button type="button" disabled={!vale || ocupado} aria-busy={ocupado} onClick={() => guardar('mision', valor)} style={{ ...principal, fontSize: 18, padding: '14px 26px', opacity: vale ? 1 : 0.45 }}>
          {ocupado ? t('portal.mision.guardando') : t('portal.mision.sesiones.formular.guardar')}
        </button>
        <button type="button" disabled={ocupado} onClick={onNoSe} style={{ ...secundario, fontSize: 18, padding: '14px 26px' }}>{t(`${k}.no_se`)}</button>
        <p style={{ ...pie, textAlign: 'center' }}>{t(`${k}.no_se_nota`)}</p>
      </div>
    </Marco>
  );
}

/** El cierre de una pantalla: `titulo`, lo guardado o el encargo (`cuerpo`) y hasta dos salidas. */
export function Hecho({ ficha, cabecera, rotuloCuerpo = null, cuerpo = null, nota = null, onSeguir = null, salirA }) {
  const { t } = useT();
  return (
    <Marco ficha={ficha} salirA={salirA}>
      <div role="status" style={{ display: 'grid', gap: 18, justifyItems: 'center', textAlign: 'center', paddingTop: 32 }}>
        <span aria-hidden style={{ width: 64, height: 64, borderRadius: '50%', background: V('principal'), color: V('sobrePrincipal'), display: 'grid', placeItems: 'center' }}>
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        </span>
        <h1 style={{ ...titulo(34), color: V('titulo') }}>{cabecera}</h1>
        {cuerpo && (
          <div style={{ maxWidth: 520 }}>
            {rotuloCuerpo && <p style={{ ...rotulo, color: V('suave'), marginBottom: 6 }}>{rotuloCuerpo}</p>}
            <p style={{ fontFamily: FONT_SLAB, fontSize: 20, lineHeight: 1.5, color: V('titulo'), margin: 0, whiteSpace: 'pre-wrap', textWrap: 'balance' }}>{cuerpo}</p>
          </div>
        )}
        {nota && <p style={{ ...suave, maxWidth: 520 }}>{nota}</p>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, justifyContent: 'center', marginTop: 6 }}>
          {onSeguir && <button type="button" onClick={onSeguir} style={secundario}>{t('portal.mision.sesiones.hecho.seguir')}</button>}
          <Link to={salirA} style={principal}>{t('portal.reflexion.listo')}</Link>
        </div>
      </div>
    </Marco>
  );
}

/** Lo que se lee al empezar un capítulo: su nombre y la lectura del curso. */
export function Apertura({ ficha, capitulo, lectura: leer, salirA, onEmpezar }) {
  const { t } = useT();
  return (
    <Marco ficha={ficha} salirA={salirA}>
      <div style={{ display: 'grid', gap: 22, paddingTop: 40 }}>
        <h1 style={{ ...titulo(34), color: V('titulo') }}>{capitulo}</h1>
        <p style={lectura}>{leer}</p>
        <div><button type="button" onClick={onEmpezar} style={principal}>{t('portal.mision.sesiones.empezar')}</button></div>
      </div>
    </Marco>
  );
}

/**
 * El cierre de un capítulo: su pregunta y sitio para responder. `paso`: { etapa, pregunta, ayuda, propuesta,
 * dicho: [{ pregunta, texto }] }. Lo que escribió y el resumen de la IA (`propuesta`) quedan plegados; el
 * resumen solo entra en la hoja si ella lo pide. `onHecho()`: ya está guardado.
 */
export function ResumenSesion({ paso, ficha, salirA, onHecho }) {
  const { t } = useT();
  const [valor, setValor] = useState('');
  const { guardar, ocupado, fallo } = useGuardar(onHecho);
  const vale = valor.trim().length >= 10;
  const k = 'portal.mision.sesiones.resumen';
  return (
    <Marco ficha={ficha} salirA={salirA}>
      <div>
        <h1 id="vl-mision-cierre" style={{ ...titulo(34), color: V('titulo') }}>{paso.pregunta ?? t(`${k}.titulo`)}</h1>
        {paso.ayuda && <p style={{ ...suave, fontSize: 18, marginTop: 10 }}>{paso.ayuda}</p>}
      </div>
      <Hoja valor={valor} onCambio={setValor} etiquetadoPor="vl-mision-cierre" placeholder={t('portal.reflexion.escribe')} />
      <div>
        {paso.dicho?.length > 0 && (
          <details>
            <summary style={enlace}>{t(`${k}.escrito`)}</summary>
            <dl style={plegado}>
              {paso.dicho.map((d, i) => (
                <div key={i}>
                  <dt style={pie}>{d.pregunta}</dt>
                  <dd style={{ ...texto, margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{d.texto}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
        {paso.propuesta && (
          <details>
            <summary style={enlace}>{t(`${k}.ver_resumen`)}</summary>
            <div style={plegado}>
              <p style={{ ...texto, margin: 0, whiteSpace: 'pre-wrap' }}>{paso.propuesta}</p>
              <p style={pie}>{t(`${k}.ia`)}</p>
              {!valor.trim() && <button type="button" onClick={() => setValor(paso.propuesta)} style={{ ...enlace, color: V('titulo') }}>{t(`${k}.usar`)}</button>}
            </div>
          </details>
        )}
      </div>
      {fallo && <p role="alert" style={suave}>{t('portal.mision.sesiones.no_guardado')}</p>}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" disabled={!vale || ocupado} aria-busy={ocupado} onClick={() => guardar(paso.etapa, valor)} style={{ ...principal, opacity: vale ? 1 : 0.45 }}>
          {ocupado ? t('portal.mision.guardando') : t(`${k}.guardar`)}
        </button>
      </div>
    </Marco>
  );
}

/**
 * Escribir la frase: la pregunta y un renglón. `modo`: 'formular' (plegados: sus tres capítulos, unas ideas hechas
 * con sus palabras y cómo se formula una misión, con las cuatro `pruebas`), 'revisar' (revisión del mes: puede
 * quedarse igual) o 'editar'. `onHecho(frase)`: ya está guardada.
 */
export function FormularMision({ modo = 'formular', ficha, salirA, resumenes = [], formulaciones = [], lectura: leer = null, pruebas = [], actual = '', onHecho }) {
  const { t } = useT();
  const [valor, setValor] = useState(modo === 'formular' ? '' : actual ?? '');
  const { guardar, ocupado, fallo, filtro } = useGuardar(onHecho);
  const vale = valor.trim().length >= 8;
  const k = `portal.mision.sesiones.${modo}`;
  const f = 'portal.mision.sesiones.formular';
  return (
    <Marco ficha={ficha} salirA={salirA}>
      <div>
        <h1 id="vl-mision-frase" style={{ ...titulo(34), color: V('titulo') }}>{t(`${k}.titulo`)}</h1>
        <p style={{ ...suave, fontSize: 18, marginTop: 10 }}>{t(`${k}.ayuda`)}</p>
      </div>
      <Hoja valor={valor} onCambio={setValor} etiquetadoPor="vl-mision-frase" placeholder={t(`${f}.campo`)} minimo={96} maximo={MAX_MISION} unaLinea estilo={{ fontFamily: FONT_SLAB, fontSize: 22, lineHeight: 1.5 }} />
      <div>
        {resumenes.length > 0 && (
          <details>
            <summary style={enlace}>{t(`${f}.resumenes`)}</summary>
            <dl style={plegado}>
              {resumenes.map((r) => (
                <div key={r.etapa}>
                  <dt style={pie}>{t(`portal.mision.capitulos.${r.etapa}`)}</dt>
                  <dd style={{ ...texto, margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{r.texto}</dd>
                </div>
              ))}
            </dl>
          </details>
        )}
        {formulaciones.length > 0 && (
          <details>
            <summary style={enlace}>{t(`${f}.ideas`)}</summary>
            <div style={plegado}>
              {formulaciones.map((x) => <p key={x} style={{ ...lectura, fontSize: 18 }}>{x}</p>)}
              <p style={pie}>{t(`${f}.ia`)}</p>
            </div>
          </details>
        )}
        {(leer || pruebas.length > 0) && (
          <details>
            <summary style={enlace}>{t(`${f}.criterios`)}</summary>
            <div style={plegado}>
              {leer && <p style={{ ...texto, margin: 0, whiteSpace: 'pre-wrap' }}>{leer}</p>}
              {pruebas.length > 0 && <ul style={{ margin: 0, paddingLeft: 22, display: 'grid', gap: 6 }}>{pruebas.map((x) => <li key={x} style={texto}>{x}</li>)}</ul>}
            </div>
          </details>
        )}
      </div>
      {fallo && <p role="alert" style={suave}>{t('portal.mision.sesiones.no_guardado')}</p>}
      <AvisoFiltro filtro={filtro} actual={valor} ocupado={ocupado} onAunAsi={() => guardar('mision', valor, { aunAsi: true })} />
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10 }}>
        {modo === 'revisar' && <button type="button" disabled={ocupado} onClick={() => guardar('mision', actual)} style={secundario}>{t('portal.mision.sesiones.revisar.igual')}</button>}
        <button type="button" disabled={!vale || ocupado} aria-busy={ocupado} onClick={() => guardar('mision', valor)} style={{ ...principal, opacity: vale ? 1 : 0.45 }}>
          {ocupado ? t('portal.mision.guardando') : t(`${f}.guardar`)}
        </button>
      </div>
    </Marco>
  );
}
