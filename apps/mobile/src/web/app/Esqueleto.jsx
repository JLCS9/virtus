import { __tx, __txp } from '../app-i18n/frases.js';
// Lo que se ve mientras llegan el código o los datos de una pantalla. Con la caché solo se ve la primera vez.
// `Esqueleto` (una barra gris con brillo, CSS en AppShell) queda para huecos pequeños dentro de una tarjeta.

export function Esqueleto({ alto = 120, ancho = '100%', style }) {
  return <div aria-hidden className="vl-esqueleto" style={{ height: alto, width: ancho, ...style }} />;
}

// La animación de carga: tres puntos que suben y bajan, centrados en el hueco. Es lo ÚNICO que se enseña mientras
// carga una página o un bloque (decisión de producto, 7-dic-2026): nada de tarjetas grises que imitan el
// contenido, que parecían «otros componentes» antes de los de verdad. Lleva su propio CSS para funcionar
// también fuera del portal (pantallas sueltas de prueba). Con «reducir movimiento», los puntos se quedan quietos.
const CSS_CARGA = `
  @keyframes vl-carga { 0%, 80%, 100% { opacity: .25; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-6px); } }
  .vl-carga i { width: 10px; height: 10px; border-radius: 50%; background: currentColor; animation: vl-carga 1.2s ease-in-out infinite; }
  .vl-carga i:nth-child(2) { animation-delay: .15s; }
  .vl-carga i:nth-child(3) { animation-delay: .3s; }
  @media (prefers-reduced-motion: reduce) { .vl-carga i { animation: none; opacity: .6; } }
`;

export function Carga({ alto = 200, style }) {
  return (
    <div role="status" aria-busy="true" aria-label={__tx("Cargando")} style={{ minHeight: alto, display: 'grid', placeItems: 'center', ...style }}>
      <style>{CSS_CARGA}</style>
      <span className="vl-carga" aria-hidden style={{ display: 'inline-flex', gap: 8, color: 'var(--vl-navy, #1B2A4A)' }}><i /><i /><i /></span>
    </div>);

}

/** El hueco de un bloque mientras carga: la animación, con el alto que tendrá el bloque para que la página no salte. */
export function EsqueletoTarjeta({ alto = 260, style }) {
  return <Carga alto={alto} style={style} />;
}

/** El hueco de una página entera mientras carga su código o sus datos: la animación, centrada. */
export function EsqueletoPagina() {
  return <Carga alto="55vh" />;
}
