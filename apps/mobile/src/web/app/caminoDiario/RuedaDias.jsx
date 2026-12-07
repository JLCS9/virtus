// La rueda para elegir cuántos días se quiere trabajar un hábito: una columna que gira (se arrastra, se pulsa un
// número o se usan las flechas) y deja el elegido en el centro, grande. El último valor es «Sin fin» (null).
// Solo pinta: los valores y el recomendado vienen de lib/habitos.js.
import { useEffect, useRef } from 'react';
import { FONT_BODY, FONT_SLAB, GOLD_REF, MUTED, NAVY } from '../tokens';

const ALTO = 52; // alto de cada valor
const VISIBLES = 3;

/** `valor`: días o null (sin fin). `opciones`: [n, …, null]. `recomendado`: el que lleva la marca. `textos`: { dias, sin_fin, recomendado, etiqueta }. */
export default function RuedaDias({ valor, onCambio, opciones, recomendado, textos }) {
  const caja = useRef(null);
  const quieto = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const indice = Math.max(0, opciones.indexOf(valor));
  const llevar = (i, suave = true) => caja.current?.scrollTo({ top: i * ALTO, behavior: suave && !quieto ? 'smooth' : 'auto' });
  // Al abrir, la rueda ya está en su valor.
  useEffect(() => { llevar(indice, false); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  const alGirar = () => {
    const i = Math.min(opciones.length - 1, Math.max(0, Math.round((caja.current?.scrollTop ?? 0) / ALTO)));
    if (opciones[i] !== valor) onCambio(opciones[i]);
  };
  const tecla = (e) => {
    const paso = { ArrowDown: 1, ArrowUp: -1, PageDown: 3, PageUp: -3 }[e.key];
    const i = e.key === 'Home' ? 0 : e.key === 'End' ? opciones.length - 1 : paso ? Math.min(opciones.length - 1, Math.max(0, indice + paso)) : null;
    if (i === null) return;
    e.preventDefault();
    onCambio(opciones[i]);
    llevar(i);
  };
  const nombre = (v) => (v === null ? textos.sin_fin : `${v} ${textos.dias}`);

  return (
    <>
    <div style={{ position: 'relative', height: ALTO * VISIBLES, userSelect: 'none' }}>
      <style>{`
        .vl-rueda { scrollbar-width: none; scroll-snap-type: y mandatory; overscroll-behavior: contain; }
        .vl-rueda::-webkit-scrollbar { display: none; }
        .vl-rueda:focus-visible { outline: 3px solid rgba(165,139,38,0.6); outline-offset: 2px; border-radius: 16px; }
        .vl-rueda-valor { transition: transform 220ms cubic-bezier(.22,.61,.36,1), opacity 220ms ease, color 220ms ease; }
        @media (prefers-reduced-motion: reduce) { .vl-rueda-valor { transition: none; } }
      `}</style>
      {/* La ventana del centro: dos rayas finas entre las que queda el valor elegido. */}
      <div aria-hidden style={{ position: 'absolute', left: '18%', right: '18%', top: ALTO, height: ALTO, borderTop: `1.5px solid ${GOLD_REF}`, borderBottom: `1.5px solid ${GOLD_REF}`, pointerEvents: 'none' }} />
      <div ref={caja} className="vl-rueda" role="spinbutton" tabIndex={0} aria-label={textos.etiqueta} aria-valuenow={valor ?? 0} aria-valuetext={nombre(valor)}
           onScroll={alGirar} onKeyDown={tecla}
           style={{ height: '100%', overflowY: 'auto', padding: `${ALTO}px 0`, boxSizing: 'border-box',
             WebkitMaskImage: 'linear-gradient(transparent, #000 34%, #000 66%, transparent)', maskImage: 'linear-gradient(transparent, #000 34%, #000 66%, transparent)' }}>
        {opciones.map((v, i) => {
          const elegido = i === indice;
          return (
            <div key={String(v)} onClick={() => { onCambio(v); llevar(i); }}
                 style={{ height: ALTO, scrollSnapAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, cursor: 'pointer' }}>
              <span className="vl-rueda-valor" style={{ fontFamily: FONT_SLAB, fontWeight: 700, fontSize: 30, lineHeight: 1, color: elegido ? NAVY : MUTED, opacity: elegido ? 1 : 0.55, transform: elegido ? 'scale(1)' : 'scale(0.72)', display: 'inline-flex', alignItems: 'baseline', gap: 8 }}>
                {v === null ? textos.sin_fin : v}
                {v !== null && <span style={{ fontFamily: FONT_BODY, fontWeight: 500, fontSize: 18 }}>{textos.dias}</span>}
              </span>
            </div>
          );
        })}
      </div>
    </div>
    {/* Debajo, fija: cuál es el recomendado (se oscurece cuando es el elegido). */}
    <p style={{ fontFamily: FONT_BODY, fontSize: 16, color: valor === recomendado ? NAVY : MUTED, textAlign: 'center', margin: '2px 0 0', transition: quieto ? 'none' : 'color 200ms ease' }}>{textos.recomendado}</p>
    </>
  );
}
