// Dos piezas de fondo, muy suaves, para dar empaque a un grupo de fotos o tarjetas:
//   · FondoRadial (por defecto): un resplandor dorado detrás del grupo.
//   · RadialLateral: anillos finos centrados en el borde derecho de la página, de modo que solo se
//     ve su mitad izquierda: entran por la derecha y vuelven a salir por ella. Son cuatro, finos y
//     juntos; dos de ellos giran.
//
// Las dos van con z-index -1: el contenedor que las envuelve debe llevar `position: relative`,
// `isolation: isolate`, `overflow: hidden` y fondo propio, y lo que tengan delante no puede tapar
// con su fondo.
const DORADO = '201,171,66';

// `alcance`: hasta dónde llega hacia arriba y hacia abajo, en px. Tiene que caber dentro del
// contenedor: si este lo recorta antes de que se haya difuminado, se ve un corte recto.
// `intensidad`: multiplica la fuerza del dorado (1 = la de siempre).
export default function FondoRadial({ diametro = 1400, top = '50%', alcance = diametro / 2, intensidad = 1 }) {
  const mascara = `radial-gradient(ellipse 50% ${Math.min(50, (alcance / diametro) * 100).toFixed(2)}% at 50% 50%, #000 38%, transparent 100%)`;
  return (
    <div aria-hidden="true" style={{
      position: 'absolute', left: '50%', top, width: diametro, height: diametro,
      transform: 'translate(-50%, -50%)', zIndex: -1, pointerEvents: 'none',
      WebkitMaskImage: mascara, maskImage: mascara,
    }}>
      <div style={{
        position: 'absolute', inset: '14%', borderRadius: '50%',
        background: `radial-gradient(circle, rgba(${DORADO},${Math.min(1, 0.2 * intensidad)}) 0%, rgba(${DORADO},${Math.min(1, 0.07 * intensidad)}) 45%, rgba(${DORADO},0) 70%)`,
      }} />
    </div>
  );
}

// `top`: altura del centro dentro del contenedor (px o %). El centro siempre cae en su borde derecho.
export function RadialLateral({ diametro = 1150, top = '50%' }) {
  const mascara = 'radial-gradient(closest-side, #000 68%, transparent 100%)';
  const linea = { fill: 'none', vectorEffect: 'non-scaling-stroke' };
  return (
    <div aria-hidden="true" style={{
      position: 'absolute', left: '100%', top, width: diametro, height: diametro,
      transform: 'translate(-50%, -50%)', zIndex: -1, pointerEvents: 'none',
      WebkitMaskImage: mascara, maskImage: mascara,
    }}>
      <svg viewBox="-500 -500 1000 1000" className="vl-lateral" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}>
        {/* Cuatro líneas muy finas, de dentro afuera: una lisa suelta, bien metida en el círculo, y
            tres juntas (lisa, arcos que avanzan y puntos en sentido contrario) */}
        <circle r="225" stroke={`rgba(${DORADO},0.3)`} strokeWidth="0.5" {...linea} />
        <circle r="335" stroke={`rgba(${DORADO},0.36)`} strokeWidth="0.5" {...linea} />
        <circle className="vl-lateral-a" r="375" stroke={`rgba(${DORADO},0.5)`} strokeWidth="0.6" strokeDasharray="24 28" strokeLinecap="round" {...linea} />
        <circle className="vl-lateral-b" r="415" stroke={`rgba(${DORADO},0.55)`} strokeWidth="0.8" strokeDasharray="1 12" strokeLinecap="round" {...linea} />
      </svg>
      <style>{`
        @keyframes vl-lateral-gira { to { transform: rotate(360deg); } }
        @keyframes vl-lateral-respira { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.035); } }
        .vl-lateral { animation: vl-lateral-respira 11s ease-in-out infinite; }
        .vl-lateral-a { animation: vl-lateral-gira 70s linear infinite; }
        .vl-lateral-b { animation: vl-lateral-gira 95s linear infinite reverse; }
        @media (prefers-reduced-motion: reduce) {
          .vl-lateral, .vl-lateral-a, .vl-lateral-b { animation: none; }
        }
      `}</style>
    </div>
  );
}
