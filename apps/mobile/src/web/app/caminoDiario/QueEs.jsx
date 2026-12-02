// «¿Qué es esto?»: un icono «?» discreto junto al título de un bloque. Al pasar el ratón por encima (o al
// tocarlo o pulsarlo con el teclado) abre un globo con dos o tres frases que explican para qué sirve el
// bloque (el plan, el reto, el ciclo, los hábitos, tu entorno). La bienvenida es corta, así que la
// explicación vive aquí. Los textos están en i18n (camino.ayuda.<clave>.{titulo, texto}) y son propios del
// portal, PENDIENTES de revisión.
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { useT } from '../../i18n';
import { FONT_BODY, INK, LINE, MUTED, NAVY } from '../tokens';

const ANCHO = 320;  // ancho máximo del globo
const MARGEN = 16;  // separación mínima con el borde de la pantalla

export default function QueEs({ clave, dark = false, style }) {
  const { t } = useT();
  const id = useId();
  const caja = useRef(null);
  const [encima, setEncima] = useState(false); // el ratón está encima
  const [fijado, setFijado] = useState(false); // abierto con un toque o con el teclado
  const [sitio, setSitio] = useState(null); // dónde va el globo; se mide antes de pintarlo
  const abierto = encima || fijado;

  // El globo sale debajo del icono, sin salirse de la pantalla por ningún lado. Se mide ANTES de pintarlo:
  // si se pintara primero, en el móvil ensancharía la página y la medida saldría mal.
  useLayoutEffect(() => {
    if (!abierto || !caja.current) { setSitio(null); return; }
    const r = caja.current.getBoundingClientRect();
    const pantalla = document.documentElement.clientWidth;
    const width = Math.min(ANCHO, pantalla - 2 * MARGEN);
    const izquierda = Math.max(MARGEN, Math.min(r.left - 12, pantalla - MARGEN - width));
    setSitio({ left: izquierda - r.left, width });
  }, [abierto]);

  // Abierto: se cierra con Escape o al tocar fuera.
  useEffect(() => {
    if (!abierto) return undefined;
    const cerrar = () => { setFijado(false); setEncima(false); };
    const tecla = (e) => { if (e.key === 'Escape') cerrar(); };
    const fuera = (e) => { if (!caja.current?.contains(e.target)) cerrar(); };
    document.addEventListener('keydown', tecla);
    document.addEventListener('pointerdown', fuera);
    return () => { document.removeEventListener('keydown', tecla); document.removeEventListener('pointerdown', fuera); };
  }, [abierto]);

  const tono = dark ? 'rgba(255,255,255,0.75)' : MUTED;
  const activo = dark ? '#fff' : NAVY;
  return (
    <span
      ref={caja}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setEncima(true); }}
      onPointerLeave={() => setEncima(false)}
      style={{ position: 'relative', display: 'inline-flex', verticalAlign: 'middle', ...style }}
    >
      <button
        type="button" aria-label={t(`camino.ayuda.${clave}.titulo`)} aria-expanded={abierto} aria-describedby={abierto ? id : undefined}
        onClick={() => setFijado((v) => !v)}
        style={{
          width: 24, height: 24, padding: 0, borderRadius: '50%', boxSizing: 'border-box', cursor: 'help', touchAction: 'manipulation',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: FONT_BODY, fontSize: 14, fontWeight: 600, lineHeight: 1, letterSpacing: 0, textTransform: 'none',
          color: abierto ? activo : tono, background: abierto ? (dark ? 'rgba(255,255,255,0.14)' : 'rgba(27,42,74,0.08)') : 'transparent',
          border: `1.5px solid ${abierto ? activo : tono}`, boxShadow: 'none', transform: 'none', opacity: 1,
        }}
      >?</button>
      {abierto && sitio && (
        // El relleno de arriba une el icono con el globo: el ratón puede bajar hasta el texto sin que se cierre.
        <span id={id} role="tooltip" style={{ position: 'absolute', top: '100%', left: sitio.left, width: sitio.width, paddingTop: 8, zIndex: 40 }}>
          <span style={{
            display: 'block', padding: '12px 14px', borderRadius: 12, background: '#fff', border: `1px solid ${LINE}`,
            boxShadow: '0 8px 24px rgba(27,42,74,0.16)', textAlign: 'left',
            fontFamily: FONT_BODY, fontSize: 16, fontWeight: 400, lineHeight: 1.5, letterSpacing: 0, textTransform: 'none', color: INK,
          }}>
            <strong style={{ display: 'block', marginBottom: 4, color: NAVY }}>{t(`camino.ayuda.${clave}.titulo`)}</strong>
            {t(`camino.ayuda.${clave}.texto`)}
          </span>
        </span>
      )}
    </span>
  );
}
