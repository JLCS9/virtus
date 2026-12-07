// Etiquetas de una reflexión recién guardada (en «¡Bien hecho!»): la persona elige entre las que ya ha usado
// o crea una nueva. Son suyas (cada cuenta tiene las propias) y se guardan con cada cambio
// (api/magnaEtiquetas.mjs). Si el servidor aún no las admite, este bloque no se enseña.
// Los colores salen de las variables de la hoja (--h-*), así que vale en claro y en oscuro.
import { useEffect, useRef, useState } from 'react';
import { etiquetar, etiquetasMias } from '../../account/magna';
import { useT } from '../../i18n';
import { MAX_ETIQUETAS, MAX_LARGO, alternarEtiqueta, etiquetaLimpia, etiquetasOfrecidas, tieneEtiqueta } from '../../lib/etiquetas.js';
import { FONT_BODY, RADIO_PILL, parrafo, rotulo } from '../tokens';

const V = (k) => `var(--h-${k})`;
const ficha = (puesta) => ({
  minHeight: 44, padding: '0 16px', borderRadius: RADIO_PILL, cursor: 'pointer', fontFamily: FONT_BODY, fontSize: 16, fontWeight: 600,
  display: 'inline-flex', alignItems: 'center', gap: 6,
  background: puesta ? V('principal') : V('boton'), color: puesta ? V('sobrePrincipal') : V('titulo'), border: `1px solid ${puesta ? V('principal') : V('borde')}`,
});

export default function Etiquetas({ id }) {
  const { t } = useT();
  const [usadas, setUsadas] = useState(null); // null = cargando o no disponible
  const [puestas, setPuestas] = useState([]);
  const [nueva, setNueva] = useState('');
  const [error, setError] = useState(false);
  const ultimo = useRef(null); // lo último que la persona ha dejado puesto
  const enviando = useRef(false);

  useEffect(() => {
    let vivo = true;
    etiquetasMias().then((r) => { if (vivo && r?.disponible) setUsadas(r.etiquetas ?? []); }).catch(() => {});
    return () => { vivo = false; };
  }, []);

  // Se guarda con cada cambio; si toca varias veces seguidas, se envía lo último (nunca dos envíos a la vez).
  async function guardar(lista) {
    setPuestas(lista);
    setError(false);
    ultimo.current = lista;
    if (enviando.current) return;
    enviando.current = true;
    try {
      let enviado;
      do { enviado = ultimo.current; await etiquetar(id, enviado); } while (ultimo.current !== enviado);
    } catch { setError(true); } finally { enviando.current = false; }
  }
  const crear = (e) => {
    e.preventDefault();
    const limpia = etiquetaLimpia(nueva);
    if (!limpia) return;
    setNueva('');
    if (!tieneEtiqueta(puestas, limpia)) guardar(alternarEtiqueta(puestas, limpia));
  };

  if (!id || usadas === null) return null;
  const llena = puestas.length >= MAX_ETIQUETAS;
  return (
    <section aria-labelledby="vl-etiquetas" style={{ width: '100%', maxWidth: 520, display: 'grid', gridTemplateColumns: 'minmax(0, 1fr)', gap: 12, justifyItems: 'center', margin: '4px 0 10px' }}>
      <h2 id="vl-etiquetas" style={{ ...rotulo, color: V('suave'), margin: 0 }}>{t('portal.reflexion.etiquetas.titulo')}</h2>
      {etiquetasOfrecidas(usadas, puestas).length > 0 && (
        <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
          {etiquetasOfrecidas(usadas, puestas).map((e) => {
            const puesta = tieneEtiqueta(puestas, e);
            return (
              <li key={e.toLocaleLowerCase()}>
                <button type="button" aria-pressed={puesta} disabled={!puesta && llena} onClick={() => guardar(alternarEtiqueta(puestas, e))} style={{ ...ficha(puesta), opacity: !puesta && llena ? 0.45 : 1 }}>
                  {puesta && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12.5l4.500 4.500L19 7.500" /></svg>}
                  {e}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {!llena && (
        <form onSubmit={crear} style={{ display: 'flex', gap: 8, width: '100%', maxWidth: 380 }}>
          <input type="text" value={nueva} maxLength={MAX_LARGO} onChange={(e) => setNueva(e.target.value)} placeholder={t('portal.reflexion.etiquetas.nueva')} aria-label={t('portal.reflexion.etiquetas.nueva')} enterKeyHint="done" autoCapitalize="none"
                 style={{ flex: 1, minWidth: 0, minHeight: 48, padding: '0 16px', borderRadius: RADIO_PILL, fontFamily: FONT_BODY, fontSize: 18, color: V('tinta'), background: V('boton'), border: `1px solid ${V('borde')}` }} />
          <button type="submit" disabled={!etiquetaLimpia(nueva)} style={{ ...ficha(false), minHeight: 48, opacity: etiquetaLimpia(nueva) ? 1 : 0.45 }}>{t('portal.reflexion.etiquetas.anadir')}</button>
        </form>
      )}
      {error && <p role="alert" style={{ ...parrafo, color: V('suave'), margin: 0 }}>{t('portal.reflexion.etiquetas.error')}</p>}
    </section>
  );
}
