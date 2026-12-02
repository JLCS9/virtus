import { useEffect } from 'react';

// Hueco que deja abajo la barra inferior del portal (HUECO_BARRA en AppShell) más un respiro.
const HUECO_ABAJO = 104;
const ARRIBA_FIJA = 60; // `top` de la columna cuando se queda fija al bajar.

// La columna lateral (título del módulo, bloc de notas…) se queda fija al bajar (sticky, como el
// vídeo o el ejercicio) solo si cabe entera en pantalla. Si es más alta (p. ej. con las notas
// pasadas abiertas), se desplaza con la página: así nunca la corta la barra inferior y la página
// sigue teniendo recorrido para que el contenido de la izquierda se quede fijo mientras la
// cabecera, los textos y las barras de progreso desaparecen hacia arriba.
// Solo en escritorio (≥ 1100 px), donde la columna va al lado; en móvil va debajo.
// `deps`: lo que hace que la columna aparezca o cambie (p. ej. salir de la introducción del vídeo).
export function useColumnaLateral(ref, deps = []) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof window === 'undefined') return undefined;
    const escritorio = window.matchMedia('(min-width: 1100px)');
    let frame = 0;
    const ajustar = () => {
      frame = 0;
      if (!escritorio.matches) { el.style.position = ''; return; }
      const cabe = el.scrollHeight <= window.innerHeight - ARRIBA_FIJA - HUECO_ABAJO;
      el.style.position = cabe ? '' : 'static'; // static: ignora el `top` de la regla sticky
    };
    const pedir = () => { if (!frame) frame = requestAnimationFrame(ajustar); };
    ajustar();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(pedir) : null;
    ro?.observe(el);
    window.addEventListener('resize', pedir);
    escritorio.addEventListener?.('change', pedir);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      ro?.disconnect();
      window.removeEventListener('resize', pedir);
      escritorio.removeEventListener?.('change', pedir);
      el.style.position = '';
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ref, ...deps]);
}
