// Botones de navegación de un ejercicio (Anterior, Siguiente, Continuar, Comprobar…).
//
// NORMA de Formación: los ejercicios no tienen alto fijo y sus botones van en la tarjeta del
// módulo de la columna derecha, como en los vídeos. Así el botón no se mueve al pasar de página y
// el contenido mide lo que tiene que medir.
//
// La pantalla del curso (Modulo.jsx) pone un hueco en esa tarjeta y lo comparte con
// <RanuraNavPaso.Provider>. Cada ejercicio envuelve sus botones en <BotonesPaso>:
//   · en escritorio (≥ 1100 px, columna al lado) se pintan dentro de ese hueco, con el estilo de los
//     botones de la tarjeta del vídeo: «← …» azul marino, «Saltar…» en contorno y el resto dorado.
//     Un botón desactivado se ve gris y no se puede pulsar, hasta que se pueda avanzar;
//   · en móvil (la columna va debajo) o si no hay hueco, se quedan donde estaban, con su estilo.
import { Children, cloneElement, createContext, isValidElement, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { botonPrimario, botonSobreClaro, botonContorno } from '../app/tokens';

export const RanuraNavPaso = createContext(null);

const ESCRITORIO = '(min-width: 1100px)';

function useEscritorio() {
  const [es, setEs] = useState(() => typeof window !== 'undefined' && window.matchMedia(ESCRITORIO).matches);
  useEffect(() => {
    const mq = window.matchMedia(ESCRITORIO);
    const cambio = () => setEs(mq.matches);
    mq.addEventListener?.('change', cambio);
    return () => mq.removeEventListener?.('change', cambio);
  }, []);
  return es;
}

// Tamaño de los botones de la tarjeta del módulo: grandes y fáciles de pulsar (público mayor),
// cerca de «Empezar» de la portada. Lo usan también los botones del vídeo (Modulo.jsx).
// Más pequeños en tablet y móvil para que «Ver el vídeo», «Visto y seguir»… no salten de línea.
export const TAM_BOTON_TARJETA = { fontSize: 'clamp(15px, 1.25vw, 18px)', padding: '13px clamp(12px, 1.4vw, 20px)' };

// Fila de botones de la tarjeta: siempre en una línea (nunca baja un botón a la de abajo). Si un
// texto no cabe en una columna estrecha, se parte dentro de su botón.
export const FILA_BOTONES_TARJETA = { display: 'flex', flexWrap: 'nowrap', gap: 8, alignItems: 'stretch' };
export const BOTON_EN_FILA = { flex: '0 1 auto', minWidth: 0, whiteSpace: 'nowrap', lineHeight: 1.2, textAlign: 'center' };
// «← Anterior» y similares son cortos: nunca se parten ni se encogen.
export const BOTON_CORTO = { flexShrink: 0, whiteSpace: 'nowrap' };

const DESACTIVADO = { background: 'rgba(27,42,74,0.08)', color: 'rgba(27,42,74,0.38)', border: 'none', boxShadow: 'none', cursor: 'default' };

function textoDe(nodo) {
  if (nodo == null || typeof nodo === 'boolean') return '';
  if (typeof nodo === 'string' || typeof nodo === 'number') return String(nodo);
  if (Array.isArray(nodo)) return nodo.map(textoDe).join('');
  if (isValidElement(nodo)) return textoDe(nodo.props.children);
  return '';
}

function estiloBoton(texto, desactivado) {
  const t = texto.trim();
  const tipo = t.startsWith('←') ? botonSobreClaro : /^(Saltar|Terminar|Skip|Finish|Passer|Terminer|Пропустить|Завершить)/.test(t) ? botonContorno : botonPrimario;
  const base = { ...tipo, ...TAM_BOTON_TARJETA, ...BOTON_EN_FILA, ...(t.startsWith('←') ? BOTON_CORTO : {}) };
  return desactivado ? { ...base, ...DESACTIVADO } : base;
}

// Recorre los hijos y da a cada <button> el estilo de la tarjeta; los contenedores intermedios
// (p. ej. un <div> que agrupa dos botones) se conservan.
function aTarjeta(hijos) {
  return Children.map(hijos, (h) => {
    if (!isValidElement(h)) return h;
    // Los ejercicios ponen un <span /> vacío en lugar de «Anterior» para empujar «Siguiente» a la
    // derecha. En la tarjeta sobra: sumado al hueco entre botones, dejaba un espacio a la izquierda.
    if (h.type === 'span' && h.props.children == null) return null;
    if (h.type === 'button') {
      return cloneElement(h, { style: estiloBoton(textoDe(h.props.children), h.props.disabled) });
    }
    if (h.props?.children != null) {
      const { style } = h.props;
      return cloneElement(h, { style: style ? { ...style, ...FILA_BOTONES_TARJETA, minWidth: 0 } : style }, aTarjeta(h.props.children));
    }
    return h;
  });
}

/** Envuelve los botones de navegación. `style` es su colocación cuando se quedan en el contenido. */
export function BotonesPaso({ children, style, className }) {
  const ranura = useContext(RanuraNavPaso);
  // En todas las pantallas: la caja del módulo va arriba en móvil y tablet (AppShell.jsx).
  if (ranura) {
    return createPortal(
      <div style={FILA_BOTONES_TARJETA}>{aTarjeta(children)}</div>,
      ranura,
    );
  }
  return <div className={className} style={style}>{children}</div>;
}
