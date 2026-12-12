// Pantalla de aviso dentro del lienzo de la hoja: «preparando tu pregunta», «no disponible», «ya la has hecho».
import { LocalLink as Link, useT } from '../../i18n';
import { useTemaReflexion } from '../../account/temaReflexion';
import { FONT_BODY, FONT_SLAB, RADIO_PILL } from '../tokens';
import { ESTILOS, Lienzo } from './Reflexion';

/** `onReintentar`: si se da, además de «Volver» hay un botón para intentarlo otra vez (cuando algo no cargó). */
export default function Aviso({ titulo = null, texto, salirA, ocupado = false, onReintentar = null }) {
  const { t } = useT();
  const [tema] = useTemaReflexion();
  return (
    <Lienzo tema={tema} role="status" aria-busy={ocupado} dentro={{ minHeight: 'calc(var(--vl-alto, 100dvh) - 120px)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', gap: 16 }}>
      <style>{ESTILOS}</style>
      {ocupado && <span aria-hidden className="vl-hoja-aro" style={{ marginBottom: 8 }}><span /></span>}
      {titulo && <h1 style={{ fontFamily: FONT_SLAB, fontSize: 28, lineHeight: 1.3, fontWeight: 600, color: 'var(--h-titulo)', margin: 0 }}>{titulo}</h1>}
      <p className={ocupado ? 'vl-hoja-brillo' : undefined} style={{ fontFamily: FONT_BODY, fontSize: 18, lineHeight: 1.6, color: ocupado ? undefined : 'var(--h-suave)', margin: 0, maxWidth: 460 }}>{texto}</p>
      {!ocupado && onReintentar && <button type="button" onClick={onReintentar} style={{ fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600, minHeight: 48, padding: '0 26px', display: 'inline-flex', alignItems: 'center', borderRadius: RADIO_PILL, background: 'var(--h-principal)', color: 'var(--h-sobrePrincipal)', border: 'none', cursor: 'pointer', marginTop: 8 }}>{t('portal.reflexion.reintentar')}</button>}
      {!ocupado && <Link to={salirA} style={{ fontFamily: FONT_BODY, fontSize: 17, fontWeight: 600, textDecoration: 'none', minHeight: 48, padding: '0 26px', display: 'inline-flex', alignItems: 'center', borderRadius: RADIO_PILL, background: 'var(--h-principal)', color: 'var(--h-sobrePrincipal)', marginTop: 8 }}>{t('portal.reflexion.volver')}</Link>}
    </Lienzo>
  );
}
