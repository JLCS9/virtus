// Las pantallas de la misión que no son una hoja: el resumen de una sesión (lo propone la IA, lo corrige y lo
// confirma la persona), escribir la frase de la misión (o releerla en la revisión del mes, o editarla) y el
// cierre de cada una. Solo se guarda lo que la persona confirma, con PUT /api/magna/cuaderno/<tipo>.
import { useState } from 'react';
import { LocalLink as Link, useT } from '../../i18n';
import { guardarEntrada } from '../../account/magna';
import { useTemaReflexion } from '../../account/temaReflexion';
import { FONT_BODY, FONT_SLAB, botonContorno, botonSobreClaro, parrafo, rotulo, titulo } from '../tokens';
import { Lienzo } from './Reflexion';

const V = (k) => `var(--h-${k})`;
export const MAX_MISION = 200;
const campo = { display: 'block', width: '100%', boxSizing: 'border-box', fontFamily: FONT_BODY, fontSize: 18, lineHeight: 1.6, color: V('tinta'), background: V('boton'), border: `1px solid ${V('borde')}`, borderRadius: 12, padding: '12px 14px' };
const principal = { ...botonSobreClaro, background: V('principal'), color: V('sobrePrincipal'), border: 'none', cursor: 'pointer' };
const secundario = { ...botonContorno, color: V('titulo'), border: `1px solid ${V('borde')}`, background: 'transparent', cursor: 'pointer' };
const texto = { ...parrafo, fontSize: 18, color: V('tinta') };
const suave = { ...parrafo, color: V('suave') };
const pie = { fontFamily: FONT_BODY, fontSize: 16, color: V('suave'), margin: 0 };
const resumen = { fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600, color: V('titulo'), cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' };

function Marco({ ficha, salirA, children }) {
  const { t } = useT();
  const [tema] = useTemaReflexion();
  return (
    <Lienzo tema={tema} claseDentro="vl-entra" dentro={{ display: 'grid', gap: 18, paddingBottom: 48 }}>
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
  async function guardar(tipo, valor) {
    if (ocupado) return;
    setOcupado(true);
    setFallo(false);
    try { await guardarEntrada(tipo, valor.trim()); alGuardar(valor.trim()); } catch { setFallo(true); } finally { setOcupado(false); }
  }
  return { guardar, ocupado, fallo };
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

/** `paso`: { etapa, sesion, total, propuesta, dicho: [{ pregunta, texto }], encargo }. `onHecho()`: ya está guardado. */
export function ResumenSesion({ paso, ficha, salirA, onHecho }) {
  const { t } = useT();
  const [valor, setValor] = useState(paso.propuesta ?? '');
  const { guardar, ocupado, fallo } = useGuardar(onHecho);
  const vale = valor.trim().length >= 10;
  return (
    <Marco ficha={ficha} salirA={salirA}>
      <h1 style={{ ...titulo(34), color: V('titulo') }}>{t('portal.mision.sesiones.resumen.titulo')}</h1>
      <p style={suave}>{t(`portal.mision.sesiones.resumen.${paso.propuesta ? 'ayuda' : 'sin_propuesta'}`)}</p>
      <div>
        <textarea value={valor} onChange={(e) => setValor(e.target.value)} rows={6} maxLength={1200} aria-label={t('portal.mision.sesiones.resumen.campo')} placeholder={t('portal.mision.sesiones.resumen.campo')} style={{ ...campo, resize: 'vertical' }} />
        {paso.propuesta && <p style={{ ...pie, marginTop: 6 }}>{t('portal.mision.sesiones.resumen.ia')}</p>}
      </div>
      {paso.dicho?.length > 0 && (
        <details>
          <summary style={resumen}>{t('portal.mision.sesiones.resumen.escrito')}</summary>
          <dl style={{ margin: '8px 0 0', display: 'grid', gap: 14 }}>
            {paso.dicho.map((d, i) => (
              <div key={i}>
                <dt style={{ ...suave, fontWeight: 600 }}>{d.pregunta}</dt>
                <dd style={{ ...texto, margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{d.texto}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {fallo && <p role="alert" style={suave}>{t('portal.mision.sesiones.no_guardado')}</p>}
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        <button type="button" disabled={!vale || ocupado} aria-busy={ocupado} onClick={() => guardar(paso.etapa, valor)} style={{ ...principal, opacity: vale ? 1 : 0.45 }}>
          {ocupado ? t('portal.mision.guardando') : t('portal.mision.sesiones.resumen.guardar')}
        </button>
      </div>
    </Marco>
  );
}

/**
 * Escribir la frase. `modo`: 'formular' (cuarta sesión: con sus resúmenes y las formulaciones), 'revisar'
 * (revisión del mes: puede quedarse igual) o 'editar'. `onHecho(frase)`: ya está guardada.
 */
export function FormularMision({ modo = 'formular', ficha, salirA, resumenes = [], formulaciones = [], actual = '', onHecho }) {
  const { t } = useT();
  const [valor, setValor] = useState(modo === 'formular' ? '' : actual ?? '');
  const { guardar, ocupado, fallo } = useGuardar(onHecho);
  const vale = valor.trim().length >= 8;
  const k = `portal.mision.sesiones.${modo}`;
  return (
    <Marco ficha={ficha} salirA={salirA}>
      {resumenes.length > 0 && (
        <details>
          <summary style={resumen}>{t('portal.mision.sesiones.formular.resumenes')}</summary>
          <dl style={{ margin: '8px 0 0', display: 'grid', gap: 14 }}>
            {resumenes.map((r) => (
              <div key={r.etapa}>
                <dt style={{ ...rotulo, color: V('suave') }}>{t(`portal.mision.etapas.${r.etapa}`)}</dt>
                <dd style={{ ...texto, margin: '4px 0 0', whiteSpace: 'pre-wrap' }}>{r.texto}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}
      {formulaciones.length > 0 && (
        <aside style={{ borderLeft: `2px solid ${V('linea')}`, borderRadius: 0, paddingLeft: 16 }}>
          <p style={suave}>{t('portal.mision.sesiones.formular.propuestas')}</p>
          <ul style={{ listStyle: 'none', margin: '10px 0 0', padding: 0, display: 'grid', gap: 8 }}>
            {formulaciones.map((f) => <li key={f} style={{ fontFamily: FONT_SLAB, fontSize: 18, lineHeight: 1.5, color: V('titulo') }}>{f}</li>)}
          </ul>
          <p style={{ ...pie, marginTop: 8 }}>{t('portal.mision.sesiones.formular.ia')}</p>
        </aside>
      )}
      <h1 id="vl-mision-frase" style={{ ...titulo(modo === 'formular' ? 28 : 34), color: V('titulo') }}>{t(`${k}.titulo`)}</h1>
      <p style={suave}>{t(`${k}.ayuda`)}</p>
      <textarea value={valor} onChange={(e) => setValor(e.target.value.replace(/\n/g, ' '))} rows={2} maxLength={MAX_MISION} aria-labelledby="vl-mision-frase" placeholder={t('portal.mision.sesiones.formular.campo')} style={{ ...campo, fontFamily: FONT_SLAB, fontSize: 20, resize: 'none' }} />
      {fallo && <p role="alert" style={suave}>{t('portal.mision.sesiones.no_guardado')}</p>}
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 10 }}>
        {modo === 'revisar' && <button type="button" disabled={ocupado} onClick={() => guardar('mision', actual)} style={secundario}>{t('portal.mision.sesiones.revisar.igual')}</button>}
        <button type="button" disabled={!vale || ocupado} aria-busy={ocupado} onClick={() => guardar('mision', valor)} style={{ ...principal, opacity: vale ? 1 : 0.45 }}>
          {ocupado ? t('portal.mision.guardando') : t('portal.mision.sesiones.formular.guardar')}
        </button>
      </div>
    </Marco>
  );
}
