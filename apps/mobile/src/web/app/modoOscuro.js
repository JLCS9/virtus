// Modo oscuro del portal (Mi cuenta → Configuración; se recuerda en el dispositivo: account/temaReflexion.js).
// `useModoOscuro()` pone la clase `vl-oscuro` en <html> mientras la pantalla está montada, y `CSS_OSCURO` es
// la hoja de estilos que le da sentido. Los usa AppShell (todo el portal) y las páginas sueltas de desarrollo.
import { useEffect } from 'react';
import { useTemaReflexion } from '../account/temaReflexion';

/** `activo: false` no toca nada (para una pantalla que a veces va dentro del portal, que ya lo aplica). */
export function useModoOscuro(activo = true) {
  const [tema] = useTemaReflexion();
  useEffect(() => {
    if (!activo) return undefined;
    document.documentElement.classList.toggle('vl-oscuro', tema === 'oscuro');
    return () => document.documentElement.classList.remove('vl-oscuro');
  }, [tema, activo]);
  return tema;
}

export const CSS_OSCURO = `
/* ───── Modo oscuro (Mi cuenta → Configuración) ─────
   Blanco y negro, con el dorado como único acento. Los colores del portal son variables (tokens.js):
   aquí se redefinen. Lo que sigue son los casos que no pasan por tokens.js:
     · blancos escritos a mano ('#fff') como fondo o como texto sobre azul marino;
     · los paneles grandes en azul marino (degradado o <section>), que pasan a gris muy oscuro con su
       contenido tal cual estaba (texto claro);
     · colores en atributos de SVG.
   Un relleno azul marino pequeño (botón, marca, barra) pasa a blanco con el texto en negro. */
html.vl-oscuro { background: #0A0A0A; color-scheme: dark;
  --vl-navy: #F2F2F2; --vl-navy-soft: #D6D6D6; --vl-navy-deep: #E4E4E4;
  --vl-beige: #0A0A0A; --vl-papel: #161616; --vl-blanco: #141414; --vl-sobre: #0A0A0A;
  --vl-tinta: #EDEDED; --vl-suave: #A6A6A6; --vl-linea: #2E2E2E; --vl-rotulo: #9C9C9C;
  --vl-borde: #262626; --vl-borde-fuerte: #4A4A4A; --vl-velado: rgba(255,255,255,0.07); --vl-velado-fuerte: rgba(255,255,255,0.12);
  --vl-dorado-texto: #C9AB42; --vl-velo: transparent;
  --vl-cristal: rgba(24,24,24,0.86); --vl-cristal-sombra: 0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.08) inset;
  --vl-exito-fondo: #0F2A1F; --vl-exito-texto: #7FD9B0; --vl-error-fondo: #2E1414; --vl-error-texto: #F2A0A0;
  --vl-aviso-fondo: #2E2210; --vl-aviso-texto: #F0C27A; }
html.vl-oscuro body { background: #0A0A0A; }
html.vl-oscuro .vl-app [style*="background: rgb(255, 255, 255)"], html.vl-oscuro .vl-app [style*="background-color: rgb(255, 255, 255)"],
html.vl-oscuro .vl-app [style*="background: white"] { background: var(--vl-blanco) !important; }
html.vl-oscuro .vl-app [style^="color: rgb(255, 255, 255)"], html.vl-oscuro .vl-app [style*="; color: rgb(255, 255, 255)"],
html.vl-oscuro .vl-app [style^="color: white"], html.vl-oscuro .vl-app [style*="; color: white"] { color: var(--vl-sobre) !important; }
html.vl-oscuro .vl-app [style*="gradient(135deg, var(--vl-navy"],
html.vl-oscuro .vl-app :is(section, aside, header)[style*="background: var(--vl-navy"],
html.vl-oscuro .vl-app [data-panel-marino] {
  --vl-navy: #161616; --vl-navy-deep: #101010; --vl-navy-soft: #222; --vl-sobre: #F2F2F2; --vl-papel: #F2F2F2; --vl-beige: #E6E6E6;
  --vl-blanco: #F2F2F2; --vl-tinta: #161616; --vl-suave: #9A9A9A; --vl-linea: #3A3A3A;
  box-shadow: inset 0 0 0 1px #2A2A2A !important; }
html.vl-oscuro .vl-app :is([fill*="--vl-navy,"]) { fill: var(--vl-navy); }
html.vl-oscuro .vl-app :is([stroke*="--vl-navy,"]) { stroke: var(--vl-navy); }
html.vl-oscuro .vl-app :is([fill*="--vl-tinta,"]) { fill: var(--vl-tinta); }
html.vl-oscuro .vl-app :is([stroke*="--vl-tinta,"]) { stroke: var(--vl-tinta); }
html.vl-oscuro .vl-app :is([fill*="--vl-suave,"]) { fill: var(--vl-suave); }
html.vl-oscuro .vl-app :is([stroke*="--vl-suave,"]) { stroke: var(--vl-suave); }
html.vl-oscuro .vl-app :is([fill*="--vl-linea,"]) { fill: var(--vl-linea); }
html.vl-oscuro .vl-app :is([stroke*="--vl-linea,"]) { stroke: var(--vl-linea); }
html.vl-oscuro .vl-app :is([fill*="--vl-papel,"], [fill*="--vl-beige,"]) { fill: var(--vl-papel); }
html.vl-oscuro .vl-app :is([stroke*="--vl-papel,"], [stroke*="--vl-beige,"]) { stroke: var(--vl-papel); }
/* El mapa de personas (personas/comun.jsx) lleva colores fijos en sus atributos: aquí, su versión en oscuro. */
html.vl-oscuro .vl-app .vl-mapa circle[fill="#fff"] { fill: #141414; }
html.vl-oscuro .vl-app .vl-mapa circle[stroke="#fff"] { stroke: #141414; }
html.vl-oscuro .vl-app .vl-mapa text[stroke="#F8F8FA"] { stroke: #141414; }
html.vl-oscuro .vl-app .vl-mapa text[fill="#555B66"] { fill: #9C9C9C; }
html.vl-oscuro .vl-app .vl-mapa [stroke="#1B2A4A"] { stroke: #F2F2F2; }
html.vl-oscuro .vl-app .vl-mapa stop { stop-color: #FFFFFF; }
html.vl-oscuro .vl-app .vl-mapa circle[fill*="--vl-navy,"] { fill: #3A3A3A; }
html.vl-oscuro .vl-app .vl-mapa text[fill*="--vl-papel,"] { fill: #FFFFFF; }
html.vl-oscuro .vl-app .vl-mapa-libre:hover circle, html.vl-oscuro .vl-app .vl-mapa-libre:focus-visible circle { fill: #222; }
html.vl-oscuro .vl-app path[fill*="--vl-navy,"] + path[stroke="#fff"] { stroke: #0A0A0A; }
/* Lo que es una imagen con texto encima (el diploma) conserva los colores de la marca. */
html.vl-oscuro .vl-app .vl-siempre-claro { --vl-navy: #1B2A4A; --vl-tinta: #22262E; --vl-suave: #6B6B6B; --vl-papel: #FBF8F1; --vl-blanco: #fff; --vl-sobre: #fff; }
`;
