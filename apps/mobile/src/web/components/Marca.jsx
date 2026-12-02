// La ® de «Liderazgo Virtuoso®» siempre pequeña y arriba (superíndice), nunca del tamaño del texto:
// en títulos y etiquetas en mayúsculas una ® a tamaño completo pesa demasiado.
//   conR('Certificación en Liderazgo Virtuoso®') → ['Certificación en Liderazgo Virtuoso', <sup>®</sup>]
const estiloR = { fontSize: '0.42em', verticalAlign: 'super', lineHeight: 0, marginLeft: '0.06em', letterSpacing: 0, fontWeight: 'inherit' };

export function conR(texto) {
  if (typeof texto !== 'string' || !texto.includes('®')) return texto;
  const trozos = texto.split('®');
  return trozos.flatMap((t, i) => (i < trozos.length - 1 ? [t, <sup key={i} style={estiloR}>®</sup>] : [t]));
}
